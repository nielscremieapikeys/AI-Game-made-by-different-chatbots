// BAYSIDE - God rays and sun shafts (Graphics Module 1).
//
// Two complementary techniques, composited in linear HDR before tone mapping:
//  1. Volume march (quality 'high'): each half-resolution pixel steps along its view ray
//     and asks the sun's cascaded shadow map whether that bit of air is lit, so trees,
//     buildings and cars cut real beams into the haze.
//  2. Screen-space rays ('low' and 'high'): the bright sky around the sun, masked by scene
//     depth, is blurred radially toward the sun. This also reaches past the march.
// Both are filtered with scene depth, and the OutputPass upsamples the result with the
// full-resolution depth so silhouettes stay crisp. No temporal noise: nothing flickers.
import {
  HalfFloatType,
  LinearFilter,
  Matrix4,
  NearestFilter,
  ShaderMaterial,
  Vector2,
  Vector3,
  Vector4,
  WebGLRenderTarget,
} from 'three';
import { FullScreenQuad } from 'three/addons/postprocessing/Pass.js';
import { GOD_RAY_TUNING, evaluateGodRays, normalizeGodRayLevel, shaftColor } from './godRayModel.js';
import { MAX_CASCADES } from './shadowModel.js';

const VOLUME_STEPS = 32;
const BLUR_SAMPLES = 8;
const BLUR_PASSES = 3;
// Cap for the half-resolution buffers, so 1.5x pixel ratios do not quadruple the cost.
const MAX_HALF_PIXELS = 960 * 540;

const VERTEX = 'varying vec2 vUv; void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }';

const VOLUME_FRAGMENT = `
uniform sampler2D tDepth;
uniform sampler2DShadow tShadow;
uniform mat4 uProjectionInverse;
uniform mat4 uCameraWorld;
uniform mat4 uShadowMatrix[SHADOW_CASCADES];
uniform vec4 uCascade[SHADOW_CASCADES];
uniform vec2 uShadowFade;
uniform vec3 uSunDirection;
uniform float uDensity;
uniform float uGroundHeight;
uniform float uHeightFalloff;
uniform float uMaxDistance;
uniform float uPhaseG;
uniform float uPhaseFloor;
uniform float uShadowBias;
uniform float uHazeBaseline;
varying vec2 vUv;

// 4x4 ordered jitter: the 4x4 filter in the resolve pass averages it out exactly.
float bayer2(vec2 a) { a = floor(a); return fract(a.x / 2.0 + a.y * a.y * 0.75); }
float bayer4(vec2 a) { return bayer2(0.5 * a) * 0.25 + bayer2(a); }

// Same cascade choice as three's sun shadow lookup: the first cascade whose view depth
// range [begin, end) holds the sample. Unused slots start at 1e9 and never match.
float sunVisibility(vec3 worldPosition, float viewDepth) {
  for (int i = 0; i < SHADOW_CASCADES; i++) {
    if (viewDepth >= uCascade[i].x && viewDepth < uCascade[i].y) {
      vec4 clip = uShadowMatrix[i] * vec4(worldPosition, 1.0);
      vec3 coord = clip.xyz / clip.w;
      if (coord.z > 1.0) return 1.0;
      float lit = texture(tShadow, vec3(coord.xy, coord.z + uShadowBias));
      // Fade toward the end of the shadow distance instead of leaving an edge in the haze.
      return mix(lit, 1.0, smoothstep(uShadowFade.x, uShadowFade.y, viewDepth));
    }
  }
  return 1.0;
}

void main() {
  float depth = texture2D(tDepth, vUv).x;
  vec4 viewH = uProjectionInverse * vec4(vUv * 2.0 - 1.0, depth * 2.0 - 1.0, 1.0);
  vec3 viewPosition = viewH.xyz / viewH.w;
  float sceneDistance = length(viewPosition);
  vec3 worldDirection = normalize(mat3(uCameraWorld) * (viewPosition / max(sceneDistance, 1e-4)));
  vec3 origin = uCameraWorld[3].xyz;
  float marchLength = depth >= 0.999999 ? uMaxDistance : min(sceneDistance, uMaxDistance);
  float stepLength = marchLength / float(GOD_RAY_STEPS);
  float jitter = bayer4(gl_FragCoord.xy);
  // View depth per metre along this ray, for picking the shadow cascade.
  float depthPerMetre = -viewPosition.z / max(sceneDistance, 1e-4);
  float transmittance = 1.0;
  float scattered = 0.0;
  for (int i = 0; i < GOD_RAY_STEPS; i++) {
    float travelled = (float(i) + jitter) * stepLength;
    vec3 samplePosition = origin + worldDirection * travelled;
    float height = max(samplePosition.y - uGroundHeight, 0.0);
    float segment = exp(-uDensity * exp(-height / uHeightFalloff) * stepLength);
    scattered += transmittance * (1.0 - segment) * sunVisibility(samplePosition, travelled * depthPerMetre);
    transmittance *= segment;
  }
  scattered = max(scattered - uHazeBaseline * (1.0 - transmittance), 0.0);
  // Henyey-Greenstein forward scattering, normalised to 1 when looking into the sun.
  float mu = dot(worldDirection, uSunDirection);
  float side = max(1.0 + uPhaseG * uPhaseG - 2.0 * uPhaseG * mu, 1e-4);
  float phase = mix(pow((1.0 - uPhaseG) * (1.0 - uPhaseG) / side, 1.5), 1.0, uPhaseFloor);
  gl_FragColor = vec4(scattered * phase, -viewPosition.z, 0.0, 1.0);
}`;

const MASK_FRAGMENT = `
uniform sampler2D tScene;
uniform sampler2D tDepth;
uniform vec2 uFullTexel;
uniform vec2 uSunUV;
uniform float uAspect;
uniform float uHaloRadius;
uniform float uThreshold;
uniform float uCeiling;
varying vec2 vUv;

// Bright sky only: geometry writes black, which is what cuts the rays.
float skyLight(vec2 uv) {
  if (texture2D(tDepth, uv).x < 0.999999) return 0.0;
  float luminance = dot(texture2D(tScene, uv).rgb, vec3(0.2126, 0.7152, 0.0722));
  // A NaN or negative HDR sample must never smear along a whole ray.
  luminance = luminance > 0.0 ? min(luminance, uCeiling) : 0.0;
  return max(luminance - uThreshold, 0.0);
}

void main() {
  vec2 toSun = (vUv - uSunUV) * vec2(uAspect, 1.0);
  float halo = exp(-dot(toSun, toSun) / (2.0 * uHaloRadius * uHaloRadius));
  float source = 0.0;
  if (halo > 0.002) {
    source = 0.25 * (skyLight(vUv + uFullTexel * vec2(-1.0, -1.0)) + skyLight(vUv + uFullTexel * vec2(1.0, -1.0))
      + skyLight(vUv + uFullTexel * vec2(-1.0, 1.0)) + skyLight(vUv + uFullTexel * vec2(1.0, 1.0)));
  }
  gl_FragColor = vec4(source * halo, 0.0, 0.0, 1.0);
}`;

const BLUR_FRAGMENT = `
uniform sampler2D tSource;
uniform vec2 uSunUV;
uniform float uStepScale;
uniform float uDecay;
varying vec2 vUv;

void main() {
  vec2 delta = (uSunUV - vUv) * (uStepScale / float(GOD_RAY_SAMPLES));
  vec2 uv = vUv;
  float weight = 1.0;
  float sum = 0.0;
  float total = 0.0;
  for (int i = 0; i < GOD_RAY_SAMPLES; i++) {
    // Samples leaving the screen fade to nothing, so no streaks smear off the edges.
    vec2 edge = min(uv, 1.0 - uv);
    sum += texture2D(tSource, uv).r * clamp(min(edge.x, edge.y) / 0.04, 0.0, 1.0) * weight;
    total += weight;
    weight *= uDecay;
    uv += delta;
  }
  gl_FragColor = vec4(sum / total, 0.0, 0.0, 1.0);
}`;

const RESOLVE_FRAGMENT = `
uniform sampler2D tDepth;
uniform sampler2D tVolume;
uniform sampler2D tRadial;
uniform vec2 uVolumeTexel;
uniform vec2 uCameraRange;
uniform float uUseVolume;
uniform float uVolumeStrength;
uniform float uRadialStrength;
varying vec2 vUv;

void main() {
  float depth = texture2D(tDepth, vUv).x;
  float sceneZ = uCameraRange.x * uCameraRange.y / (uCameraRange.y - depth * (uCameraRange.y - uCameraRange.x));
  float shaft = 0.0;
  if (uUseVolume > 0.5) {
    float sum = 0.0;
    float total = 0.0;
    for (int x = 0; x < 4; x++) {
      for (int y = 0; y < 4; y++) {
        vec2 s = texture2D(tVolume, vUv + (vec2(float(x), float(y)) - 2.0) * uVolumeTexel).rg;
        float w = max(0.0, 1.0 - abs(s.g - sceneZ) / (0.05 * sceneZ + 0.25)) + 1e-4;
        sum += s.r * w;
        total += w;
      }
    }
    shaft = sum / total * uVolumeStrength;
  }
  // Screen-space rays: less air between the camera and nearby surfaces, so less glow on them.
  float air = mix(0.15, 1.0, smoothstep(3.0, 80.0, sceneZ));
  shaft += texture2D(tRadial, vUv).r * uRadialStrength * air;
  gl_FragColor = vec4(shaft, sceneZ, 0.0, 1.0);
}`;

function smoothstep(edge0, edge1, x) {
  const t = Math.min(1, Math.max(0, (x - edge0) / (edge1 - edge0)));
  return t * t * (3 - 2 * t);
}

function material(name, fragmentShader, uniforms, defines = {}) {
  return new ShaderMaterial({
    name,
    defines,
    uniforms,
    vertexShader: VERTEX,
    fragmentShader,
    depthTest: false,
    depthWrite: false,
  });
}

function target(filter) {
  return new WebGLRenderTarget(1, 1, {
    type: HalfFloatType,
    depthBuffer: false,
    minFilter: filter,
    magFilter: filter,
  });
}

// EffectComposer pass. It only writes its own buffers; the OutputPass composites them
// through the uniforms passed in as `output`.
export class GodRaysPass {
  isGodRaysPass = true;
  enabled = true;
  needsSwap = false;
  renderToScreen = false;
  level = 'high';
  failed = false;
  failureReason = '';
  sun = null;
  groundHeight = 0;
  indoor = 0;
  moonlit = false;
  seen = false;
  color = [1, 1, 1];
  strength = evaluateGodRays({});
  sunDirection = new Vector3(0, 1, 0);
  stats = {
    active: false,
    volumetric: false,
    radial: false,
    shadowBound: false,
    depthBound: false,
    facing: 0,
    sunScreen: [0.5, 0.5],
    radialStrength: 0,
    frames: 0,
  };

  constructor(camera, output) {
    this.camera = camera;
    this.output = output;
    this._view = new Vector3();
    this._checked = new Set();
    this.volumeTarget = target(NearestFilter);
    this.radialTargets = [target(LinearFilter), target(LinearFilter)];
    this.resolveTarget = target(NearestFilter);
    this.volumeMaterial = material('BaysideGodRayVolume', VOLUME_FRAGMENT, {
      tDepth: { value: null },
      tShadow: { value: null },
      uProjectionInverse: { value: new Matrix4() },
      uCameraWorld: { value: new Matrix4() },
      uShadowMatrix: { value: Array.from({ length: MAX_CASCADES }, () => new Matrix4()) },
      uCascade: { value: Array.from({ length: MAX_CASCADES }, () => new Vector4()) },
      uShadowFade: { value: new Vector2(1e9, 2e9) },
      uSunDirection: { value: new Vector3() },
      uDensity: { value: GOD_RAY_TUNING.clearDensity },
      uGroundHeight: { value: 0 },
      uHeightFalloff: { value: GOD_RAY_TUNING.heightFalloff },
      uMaxDistance: { value: GOD_RAY_TUNING.maxDistance },
      uPhaseG: { value: GOD_RAY_TUNING.phaseG },
      uPhaseFloor: { value: GOD_RAY_TUNING.phaseFloor },
      uShadowBias: { value: -0.0006 },
      uHazeBaseline: { value: GOD_RAY_TUNING.hazeBaseline },
    }, { GOD_RAY_STEPS: VOLUME_STEPS, SHADOW_CASCADES: MAX_CASCADES });
    this.maskMaterial = material('BaysideGodRayMask', MASK_FRAGMENT, {
      tScene: { value: null },
      tDepth: { value: null },
      uFullTexel: { value: new Vector2(1, 1) },
      uSunUV: { value: new Vector2(0.5, 0.5) },
      uAspect: { value: 1 },
      uHaloRadius: { value: GOD_RAY_TUNING.haloRadius },
      uThreshold: { value: GOD_RAY_TUNING.sourceThreshold },
      uCeiling: { value: GOD_RAY_TUNING.sourceCeiling },
    });
    this.blurMaterial = material('BaysideGodRayBlur', BLUR_FRAGMENT, {
      tSource: { value: null },
      uSunUV: this.maskMaterial.uniforms.uSunUV,
      uStepScale: { value: 1 },
      uDecay: { value: 1 },
    }, { GOD_RAY_SAMPLES: BLUR_SAMPLES });
    this.resolveMaterial = material('BaysideGodRayResolve', RESOLVE_FRAGMENT, {
      tDepth: { value: null },
      tVolume: { value: this.volumeTarget.texture },
      tRadial: { value: this.radialTargets[1].texture },
      uVolumeTexel: { value: new Vector2(1, 1) },
      uCameraRange: { value: new Vector2(0.1, 1000) },
      uUseVolume: { value: 0 },
      uVolumeStrength: { value: 0 },
      uRadialStrength: { value: 0 },
    });
    this.quad = new FullScreenQuad(this.volumeMaterial);
    this.fullWidth = 1;
    this.fullHeight = 1;
  }

  setLevel(level) {
    this.level = normalizeGodRayLevel(level);
    if (this.level === 'off') this.output.uShaftsOn.value = 0;
  }

  // Composer sizes are in device pixels.
  setSize(width, height) {
    this.fullWidth = Math.max(1, Math.floor(width));
    this.fullHeight = Math.max(1, Math.floor(height));
    const scale = Math.min(0.5, Math.sqrt(MAX_HALF_PIXELS / (this.fullWidth * this.fullHeight)));
    const halfWidth = Math.max(1, Math.round(this.fullWidth * scale));
    const halfHeight = Math.max(1, Math.round(this.fullHeight * scale));
    this.volumeTarget.setSize(halfWidth, halfHeight);
    this.resolveTarget.setSize(halfWidth, halfHeight);
    for (const radial of this.radialTargets) radial.setSize(Math.max(1, halfWidth >> 1), Math.max(1, halfHeight >> 1));
    this.resolveMaterial.uniforms.uVolumeTexel.value.set(1 / halfWidth, 1 / halfHeight);
    this.maskMaterial.uniforms.uFullTexel.value.set(1 / this.fullWidth, 1 / this.fullHeight);
  }

  // Once per frame, before rendering.
  // input: { sky: DayNightSky state, sun: the cascaded-shadow sun light,
  //          sunDirection: Vector3, wetness, indoors, groundHeight, dt }
  update(input) {
    const indoorTarget = input.indoors ? 1 : 0;
    const blend = this.seen ? Math.min(1, (input.dt || 0) * 3) : 1;
    this.indoor += (indoorTarget - this.indoor) * blend;
    this.seen = true;
    const sky = input.sky;
    evaluateGodRays({
      elevation: sky.elevation,
      time: sky.time,
      overcast: sky.overcast,
      fogDensity: sky.fogDensity,
      wetness: input.wetness,
      indoor: this.indoor,
    }, this.strength);
    shaftColor(sky.sunColor, this.color);
    this.moonlit = !!sky.useMoon;
    this.sun = input.sun;
    this.sunDirection.copy(input.sunDirection);
    this.groundHeight = input.groundHeight;
  }

  fail(reason) {
    this.failed = true;
    this.failureReason = reason;
    this.output.uShaftsOn.value = 0;
    console.warn(`Bayside light shafts disabled: ${reason}`);
  }

  draw(renderer, shader, destination) {
    this.quad.material = shader;
    renderer.setRenderTarget(destination);
    this.quad.render(renderer);
    if (this._checked.has(shader)) return;
    this._checked.add(shader);
    const program = renderer.properties?.get(shader)?.currentProgram;
    if (program?.diagnostics?.runnable === false) this.fail(`${shader.name} did not link on this GPU`);
  }

  // Projects the sun (a direction, so infinitely far) into screen space.
  projectSun() {
    const view = this._view.copy(this.sunDirection).transformDirection(this.camera.matrixWorldInverse);
    const facing = -view.z;
    const p = this.camera.projectionMatrix.elements;
    if (facing <= 0.02) return { facing, u: 0.5, v: 0.5, weight: 0 };
    const u = 0.5 + 0.5 * (p[0] * view.x + p[8] * view.z) / facing;
    const v = 0.5 + 0.5 * (p[5] * view.y + p[9] * view.z) / facing;
    // Rays fade as the sun leaves the screen or turns to the side of the camera.
    const outside = Math.hypot(Math.max(0, Math.abs(u - 0.5) - 0.5) * this.camera.aspect,
      Math.max(0, Math.abs(v - 0.5) - 0.5));
    return { facing, u, v, weight: smoothstep(0.02, 0.35, facing) * (1 - smoothstep(0, 0.6, outside)) };
  }

  render(renderer, writeBuffer, readBuffer) {
    const stats = this.stats;
    const output = this.output;
    output.uShaftsOn.value = 0;
    stats.active = stats.volumetric = stats.radial = false;
    stats.radialStrength = 0;
    if (this.level === 'off' || this.failed || !this.strength.visible) return;
    const depth = readBuffer.depthTexture;
    stats.depthBound = !!depth;
    if (!depth) return;

    const camera = this.camera;
    const shadow = this.sun?.castShadow ? this.sun.shadow : null;
    const shadowMap = shadow?.map?.depthTexture ?? null;
    // sampler2DShadow needs the comparison depth texture of PCF shadows, and the march
    // needs the cascade layout of the sun's CascadeShadow. At night the map holds moon
    // shadows, which must not cut sun beams.
    stats.shadowBound = !!(shadowMap?.compareFunction && shadow._cascadeData && shadow.getMatrix);
    const volumetric = this.level === 'high' && stats.shadowBound && !this.moonlit;
    const screen = this.projectSun();
    const radialStrength = this.strength.radial * screen.weight;
    const radial = radialStrength > 0.001;
    stats.facing = screen.facing;
    stats.sunScreen[0] = screen.u;
    stats.sunScreen[1] = screen.v;
    if (!volumetric && !radial) return;

    if (volumetric) {
      const u = this.volumeMaterial.uniforms;
      u.tDepth.value = depth;
      u.tShadow.value = shadowMap;
      u.uProjectionInverse.value.copy(camera.projectionMatrixInverse);
      u.uCameraWorld.value.copy(camera.matrixWorld);
      for (let i = 0; i < MAX_CASCADES; i += 1) {
        u.uShadowMatrix.value[i].copy(shadow.getMatrix(i));
        u.uCascade.value[i].copy(shadow._cascadeData[i]);
      }
      const reach = shadow.shadowDistance ?? GOD_RAY_TUNING.maxDistance;
      u.uShadowFade.value.set(reach * 0.85, reach);
      u.uMaxDistance.value = Math.min(GOD_RAY_TUNING.maxDistance, reach);
      u.uSunDirection.value.copy(this.sunDirection);
      u.uDensity.value = this.strength.density;
      u.uGroundHeight.value = this.groundHeight;
      this.draw(renderer, this.volumeMaterial, this.volumeTarget);
    }

    if (radial) {
      const mask = this.maskMaterial.uniforms;
      mask.tScene.value = readBuffer.texture;
      mask.tDepth.value = depth;
      mask.uSunUV.value.set(screen.u, screen.v);
      mask.uAspect.value = camera.aspect;
      // Mask into buffer 0, then three hierarchical blurs: 8 x 8 x 8 = 512 effective samples.
      // With an odd pass count the result always lands in buffer 1.
      this.draw(renderer, this.maskMaterial, this.radialTargets[0]);
      const blur = this.blurMaterial.uniforms;
      let scale = GOD_RAY_TUNING.rayLength;
      for (let pass = 0; pass < BLUR_PASSES; pass += 1) {
        blur.tSource.value = this.radialTargets[pass % 2].texture;
        blur.uStepScale.value = scale;
        blur.uDecay.value = pass === 0 ? 0.92 : 1;
        this.draw(renderer, this.blurMaterial, this.radialTargets[(pass + 1) % 2]);
        scale /= BLUR_SAMPLES;
      }
    }

    const resolve = this.resolveMaterial.uniforms;
    resolve.tDepth.value = depth;
    resolve.uCameraRange.value.set(camera.near, camera.far);
    resolve.uUseVolume.value = volumetric ? 1 : 0;
    resolve.uVolumeStrength.value = volumetric ? this.strength.volumetric : 0;
    resolve.uRadialStrength.value = radial ? radialStrength : 0;
    this.draw(renderer, this.resolveMaterial, this.resolveTarget);
    if (this.failed) return;

    output.tShafts.value = this.resolveTarget.texture;
    output.tShaftDepth.value = depth;
    output.uShaftTexel.value.set(1 / this.resolveTarget.width, 1 / this.resolveTarget.height);
    output.uShaftRange.value.set(camera.near, camera.far);
    output.uShaftColor.value.fromArray(this.color);
    output.uShaftsOn.value = 1;
    stats.active = true;
    stats.volumetric = volumetric;
    stats.radial = radial;
    stats.radialStrength = radialStrength;
    stats.frames += 1;
  }

  diagnostics() {
    const stats = this.stats;
    return {
      level: this.level,
      failed: this.failed,
      failureReason: this.failureReason,
      ...stats,
      sunScreen: [...stats.sunScreen],
      volumetricStrength: stats.volumetric ? this.strength.volumetric : 0,
      modelRadial: this.strength.radial,
      modelVolumetric: this.strength.volumetric,
      density: this.strength.density,
      color: [...this.color],
      indoor: this.indoor,
      halfSize: [this.resolveTarget.width, this.resolveTarget.height],
      quarterSize: [this.radialTargets[0].width, this.radialTargets[0].height],
    };
  }

  dispose() {
    this.volumeTarget.dispose();
    this.resolveTarget.dispose();
    for (const radial of this.radialTargets) radial.dispose();
    for (const shader of [this.volumeMaterial, this.maskMaterial, this.blurMaterial, this.resolveMaterial]) {
      shader.dispose();
    }
    this.output.tShafts.value = null;
    this.output.tShaftDepth.value = null;
    this.output.uShaftsOn.value = 0;
  }
}
