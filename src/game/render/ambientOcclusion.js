// BAYSIDE - Advanced ambient occlusion (Graphics Module 5).
// Screen-space Ground Truth Ambient Occlusion (Activision GTAO, horizon-based
// slice integration with quadratic ray stepping). It runs after the scene pass
// and before bloom/output, using the scene depth buffer. Normals are
// reconstructed from depth so no second geometry pass is needed. Raw AO is
// denoised with a depth-aware bilateral filter and upsampled with depth-aware
// bilinear weights, so edges keep their shape without halos.
import {
  BufferGeometry,
  Float32BufferAttribute,
  HalfFloatType,
  Matrix4,
  Mesh,
  NearestFilter,
  NoBlending,
  OrthographicCamera,
  ShaderMaterial,
  Vector2,
  WebGLRenderTarget,
} from 'three';
import {
  AO_MAX_DIRECTIONS,
  AO_MAX_STEPS,
  aoPreset,
  aoResolution,
  aoSampleCount,
  estimateAoMemoryBytes,
} from './aoModel.js';

const QUAD_VERTEX = `
varying vec2 vUv;
void main() {
  vUv = uv;
  gl_Position = vec4(position.xy, 0.0, 1.0);
}`;

const AO_FRAGMENT = `
precision highp float;

uniform sampler2D tDepth;
uniform mat4 uProjection;
uniform mat4 uProjectionInverse;
uniform vec2 uFullResolution;
uniform float uRadius;
uniform float uThickness;
uniform float uScale;
uniform float uDirections;
uniform float uSteps;
uniform float uDepthBias;

varying vec2 vUv;

float ign(vec2 p) {
  return fract(52.9829189 * fract(dot(p, vec2(0.06711056, 0.00583715))));
}

vec3 viewPositionAt(vec2 uv, float d) {
  vec4 clip = vec4(uv * 2.0 - 1.0, d * 2.0 - 1.0, 1.0);
  vec4 view = uProjectionInverse * clip;
  return view.xyz / view.w;
}

// Best neighbour on each axis keeps normals stable at silhouettes instead of
// blending foreground and background depth into a false slope.
vec3 reconstructNormal(vec2 uv, vec3 center, float centerDepth) {
  vec2 texel = 1.0 / uFullResolution;
  float dL = texture2D(tDepth, uv - vec2(texel.x, 0.0)).x;
  float dR = texture2D(tDepth, uv + vec2(texel.x, 0.0)).x;
  float dD = texture2D(tDepth, uv - vec2(0.0, texel.y)).x;
  float dU = texture2D(tDepth, uv + vec2(0.0, texel.y)).x;
  float dx = abs(dR - centerDepth) < abs(dL - centerDepth) ? dR : dL;
  float dy = abs(dU - centerDepth) < abs(dD - centerDepth) ? dU : dD;
  vec2 ox = abs(dR - centerDepth) < abs(dL - centerDepth) ? vec2(texel.x, 0.0) : vec2(-texel.x, 0.0);
  vec2 oy = abs(dU - centerDepth) < abs(dD - centerDepth) ? vec2(0.0, texel.y) : vec2(0.0, -texel.y);
  vec3 px = viewPositionAt(uv + ox, dx);
  vec3 py = viewPositionAt(uv + oy, dy);
  vec3 n = normalize(cross(px - center, py - center));
  if (dot(n, -center) < 0.0) n = -n;
  return n;
}

void main() {
  float centerD = texture2D(tDepth, vUv).x;
  if (centerD >= 0.999999) {
    gl_FragColor = vec4(1.0);
    return;
  }
  vec3 P = viewPositionAt(vUv, centerD);
  vec3 N = reconstructNormal(vUv, P, centerD);
  vec3 V = normalize(-P);
  // Nudge the shaded point toward the camera so depth quantisation does not
  // turn coplanar neighbours into false occluders on grazing surfaces.
  vec3 biasedP = P + V * (abs(P.z) * uDepthBias);
  vec4 clipP = uProjection * vec4(biasedP, 1.0);

  float rot = 6.28318530718 * ign(gl_FragCoord.xy + vec2(19.19, 7.77));
  vec3 tangent = vec3(cos(rot), sin(rot), 0.0);
  vec3 bitangent = vec3(-tangent.y, tangent.x, 0.0);
  mat3 kernel = mat3(tangent, bitangent, vec3(0.0, 0.0, 1.0));
  float stepJitter = ign(gl_FragCoord.xy + vec2(47.0, 13.0));

  float invDirs = 1.0 / uDirections;
  float invSteps = 1.0 / uSteps;
  float ao = 0.0;

  for (int i = 0; i < ${AO_MAX_DIRECTIONS}; i++) {
    if (float(i) >= uDirections) break;
    float sliceAngle = float(i) * 3.14159265359 * invDirs;
    vec3 sampleDir = kernel * vec3(cos(sliceAngle), sin(sliceAngle), 0.0);
    vec4 clipDir = uProjection * vec4(sampleDir, 0.0) * uRadius;
    vec3 sliceBitangent = normalize(cross(sampleDir, V));
    vec3 sliceTangent = cross(sliceBitangent, V);

    vec3 projN = N - sliceBitangent * dot(N, sliceBitangent);
    float projNLen = length(projN);
    projN /= max(projNLen, 0.0001);
    float nSin = dot(projN, sliceTangent);
    float nCos = clamp(dot(projN, V), 0.0, 1.0);
    float angleN = (nSin >= 0.0 ? 1.0 : -1.0) * acos(nCos);
    float cosH0 = dot(V, cross(projN, sliceBitangent));
    vec2 cosH = vec2(cosH0, -cosH0);

    for (int j = 0; j < ${AO_MAX_STEPS}; j++) {
      if (float(j) >= uSteps) break;
      float t = (float(j) + stepJitter) * invSteps;
      float sampleDist = t * t;
      vec4 clipOffset = clipDir * sampleDist;

      vec4 clipPlus = clipP + clipOffset;
      vec2 uvPlus = (clipPlus.xy / clipPlus.w) * 0.5 + 0.5;
      if (uvPlus.x > 0.0 && uvPlus.x < 1.0 && uvPlus.y > 0.0 && uvPlus.y < 1.0) {
        float sd = texture2D(tDepth, uvPlus).x;
        if (sd < 0.999999) {
          vec3 delta = viewPositionAt(uvPlus, sd) - biasedP;
          float len = length(delta);
          float sH = dot(V, delta) / max(len, 0.0001);
          float distFac = min(len / uRadius, 1.0);
          if (abs(delta.z) < uThickness) {
            cosH.x = mix(max(cosH.x, sH), cosH.x, distFac * distFac);
          }
        }
      }

      vec4 clipMinus = clipP - clipOffset;
      vec2 uvMinus = (clipMinus.xy / clipMinus.w) * 0.5 + 0.5;
      if (uvMinus.x > 0.0 && uvMinus.x < 1.0 && uvMinus.y > 0.0 && uvMinus.y < 1.0) {
        float sd = texture2D(tDepth, uvMinus).x;
        if (sd < 0.999999) {
          vec3 delta = viewPositionAt(uvMinus, sd) - biasedP;
          float len = length(delta);
          float sH = dot(V, delta) / max(len, 0.0001);
          float distFac = min(len / uRadius, 1.0);
          if (abs(delta.z) < uThickness) {
            cosH.y = mix(max(cosH.y, sH), cosH.y, distFac * distFac);
          }
        }
      }
    }

    // Closed-form cosine-weighted inner integral for each horizon (GTAO eq. 7).
    float hPos = acos(clamp(cosH.y, -1.0, 1.0));
    float hNeg = -acos(clamp(cosH.x, -1.0, 1.0));
    float termPos = -cos(2.0 * hPos - angleN) + nCos + 2.0 * hPos * nSin;
    float termNeg = -cos(2.0 * hNeg - angleN) + nCos + 2.0 * hNeg * nSin;
    ao += projNLen * (termPos + termNeg) * 0.25;
  }

  ao = clamp(ao * invDirs, 0.0, 1.0);
  ao = pow(ao, uScale);
  gl_FragColor = vec4(vec3(ao), 1.0);
}`;

const DENOISE_FRAGMENT = `
precision highp float;

uniform sampler2D tAO;
uniform sampler2D tDepth;
uniform vec2 uTexel;
uniform float uRadius;
uniform float uNear;
uniform float uFar;
uniform float uDepthTolerance;

varying vec2 vUv;

float ign(vec2 p) {
  return fract(52.9829189 * fract(dot(p, vec2(0.06711056, 0.00583715))));
}

float linearDepth(float d) {
  float z = d * 2.0 - 1.0;
  return (2.0 * uNear * uFar) / (uFar + uNear - z * (uFar - uNear));
}

void main() {
  float centerL = linearDepth(texture2D(tDepth, vUv).x);
  float sum = texture2D(tAO, vUv).r * 2.0;
  float total = 2.0;
  float rot = 6.28318530718 * ign(gl_FragCoord.xy);
  for (int i = 0; i < 8; i++) {
    float fi = float(i);
    float r = sqrt((fi + 0.5) / 8.0) * uRadius;
    float a = fi * 2.39996323 + rot;
    vec2 uv = vUv + vec2(cos(a), sin(a)) * r * uTexel;
    float sAO = texture2D(tAO, uv).r;
    float sL = linearDepth(texture2D(tDepth, uv).x);
    float rel = abs(sL - centerL) / max(centerL, 0.05);
    float w = exp(-rel * uDepthTolerance);
    sum += sAO * w;
    total += w;
  }
  gl_FragColor = vec4(vec3(sum / max(total, 0.0001)), 1.0);
}`;

const COMPOSITE_FRAGMENT = `
precision highp float;

uniform sampler2D tDiffuse;
uniform sampler2D tAO;
uniform sampler2D tDepth;
uniform vec2 uAOResolution;
uniform vec2 uAOTexel;
uniform float uNear;
uniform float uFar;
uniform float uIntensity;
uniform float uMaxDistance;
uniform float uDepthTolerance;
uniform float uFogDensity;

varying vec2 vUv;

float linearDepth(float d) {
  float z = d * 2.0 - 1.0;
  return (2.0 * uNear * uFar) / (uFar + uNear - z * (uFar - uNear));
}

void main() {
  vec4 color = texture2D(tDiffuse, vUv);
  float centerD = texture2D(tDepth, vUv).x;
  if (centerD >= 0.999999) {
    gl_FragColor = color;
    return;
  }
  float centerZ = linearDepth(centerD);
  vec2 coord = vUv * uAOResolution - 0.5;
  vec2 base = floor(coord);
  vec2 f = fract(coord);

  // Depth-aware bilinear upsample: each of the four AO texels is weighted by
  // how closely its scene depth matches the full-resolution centre depth.
  float sum = 0.0;
  float total = 0.0;
  for (int y = 0; y < 2; y++) {
    for (int x = 0; x < 2; x++) {
      vec2 o = vec2(float(x), float(y));
      vec2 wxy = mix(1.0 - f, f, o);
      float bw = wxy.x * wxy.y;
      vec2 auv = clamp((base + o + 0.5) * uAOTexel, vec2(0.0001), vec2(0.9999));
      float sZ = linearDepth(texture2D(tDepth, auv).x);
      float rel = abs(sZ - centerZ) / max(centerZ, 0.05);
      float w = bw * max(exp(-rel * uDepthTolerance), 0.0001);
      sum += texture2D(tAO, auv).r * w;
      total += w;
    }
  }
  float ao = total > 0.0001 ? sum / total : 1.0;
  float farFade = 1.0 - smoothstep(uMaxDistance * 0.6, uMaxDistance, centerZ);
  // Occlusion happens before fog scatters light in front of it (Module 13).
  float fogDepth = centerZ * uFogDensity;
  farFade *= exp(-fogDepth * fogDepth);
  ao = mix(1.0, ao, uIntensity * farFade);
  gl_FragColor = vec4(color.rgb * ao, color.a);
}`;

function makeTarget() {
  const target = new WebGLRenderTarget(1, 1, {
    type: HalfFloatType,
    depthBuffer: false,
  });
  target.texture.minFilter = NearestFilter;
  target.texture.magFilter = NearestFilter;
  target.texture.generateMipmaps = false;
  return target;
}

function clampUnit(value, fallback) {
  const n = Number(value);
  return Number.isFinite(n) ? Math.max(0, Math.min(1, n)) : fallback;
}

export class AmbientOcclusionPass {
  camera;
  preset;
  enabled = true;
  needsSwap = true;
  clear = false;
  renderToScreen = false;
  frame = 0;
  renders = 0;
  fullWidth = 1;
  fullHeight = 1;
  aoWidth = 1;
  aoHeight = 1;
  aoTargets;
  aoMaterial;
  denoiseMaterial;
  compositeMaterial;
  copyMaterial;
  quad;
  quadCamera;
  quadGeometry;
  _projectionInverse = new Matrix4();

  constructor(camera, quality = 'high') {
    this.camera = camera;
    this.preset = aoPreset(quality);
    this.aoTargets = [makeTarget(), makeTarget()];
    this.aoTargets[0].texture.name = 'AmbientOcclusion.raw';
    this.aoTargets[1].texture.name = 'AmbientOcclusion.denoised';

    this.aoMaterial = new ShaderMaterial({
      name: 'GTAOShader',
      uniforms: {
        tDepth: { value: null },
        uProjection: { value: null },
        uProjectionInverse: { value: null },
        uFullResolution: { value: new Vector2(1, 1) },
        uRadius: { value: this.preset.radius },
        uThickness: { value: this.preset.thickness },
        uScale: { value: this.preset.scale },
        uDirections: { value: this.preset.directions },
        uSteps: { value: this.preset.steps },
        uDepthBias: { value: this.preset.depthBias },
      },
      vertexShader: QUAD_VERTEX,
      fragmentShader: AO_FRAGMENT,
      depthTest: false,
      depthWrite: false,
      toneMapped: false,
      blending: NoBlending,
    });

    this.denoiseMaterial = new ShaderMaterial({
      name: 'GTAODenoise',
      uniforms: {
        tAO: { value: null },
        tDepth: { value: null },
        uTexel: { value: new Vector2(1, 1) },
        uRadius: { value: this.preset.denoiseRadius },
        uNear: { value: 0.1 },
        uFar: { value: 1000 },
        uDepthTolerance: { value: this.preset.depthTolerance },
      },
      vertexShader: QUAD_VERTEX,
      fragmentShader: DENOISE_FRAGMENT,
      depthTest: false,
      depthWrite: false,
      toneMapped: false,
      blending: NoBlending,
    });

    this.compositeMaterial = new ShaderMaterial({
      name: 'GTAOComposite',
      uniforms: {
        tDiffuse: { value: null },
        tAO: { value: null },
        tDepth: { value: null },
        uAOResolution: { value: new Vector2(1, 1) },
        uAOTexel: { value: new Vector2(1, 1) },
        uNear: { value: 0.1 },
        uFar: { value: 1000 },
        uIntensity: { value: this.preset.intensity },
        uMaxDistance: { value: this.preset.maxDistance },
        uDepthTolerance: { value: this.preset.depthTolerance },
        uFogDensity: { value: 0 },
      },
      vertexShader: QUAD_VERTEX,
      fragmentShader: COMPOSITE_FRAGMENT,
      depthTest: false,
      depthWrite: false,
      toneMapped: false,
      blending: NoBlending,
    });

    this.copyMaterial = new ShaderMaterial({
      name: 'GTAOCopy',
      uniforms: { tDiffuse: { value: null } },
      vertexShader: QUAD_VERTEX,
      fragmentShader: `
precision highp float;
uniform sampler2D tDiffuse;
varying vec2 vUv;
void main() { gl_FragColor = texture2D(tDiffuse, vUv); }`,
      depthTest: false,
      depthWrite: false,
      toneMapped: false,
      blending: NoBlending,
    });

    this.quadGeometry = new BufferGeometry();
    this.quadGeometry.setAttribute('position', new Float32BufferAttribute([-1, 3, 0, -1, -1, 0, 3, -1, 0], 3));
    this.quadGeometry.setAttribute('uv', new Float32BufferAttribute([0, 2, 0, 0, 2, 0], 2));
    this.quad = new Mesh(this.quadGeometry, this.aoMaterial);
    this.quad.frustumCulled = false;
    this.quadCamera = new OrthographicCamera(-1, 1, 1, -1, 0, 1);
    this.setSize(this.fullWidth, this.fullHeight);
  }

  configure(quality) {
    this.preset = aoPreset(quality);
    const u = this.aoMaterial.uniforms;
    u.uRadius.value = this.preset.radius;
    u.uThickness.value = this.preset.thickness;
    u.uScale.value = this.preset.scale;
    u.uDirections.value = this.preset.directions;
    u.uSteps.value = this.preset.steps;
    u.uDepthBias.value = this.preset.depthBias;
    const d = this.denoiseMaterial.uniforms;
    d.uRadius.value = this.preset.denoiseRadius;
    d.uDepthTolerance.value = this.preset.depthTolerance;
    const c = this.compositeMaterial.uniforms;
    c.uIntensity.value = this.preset.intensity;
    c.uMaxDistance.value = this.preset.maxDistance;
    c.uDepthTolerance.value = this.preset.depthTolerance;
    this.setSize(this.fullWidth, this.fullHeight);
    return this;
  }

  setSize(width, height) {
    this.fullWidth = Math.max(1, Math.floor(Number(width) || 0));
    this.fullHeight = Math.max(1, Math.floor(Number(height) || 0));
    const size = aoResolution(this.fullWidth, this.fullHeight, this.preset);
    this.aoWidth = size.width;
    this.aoHeight = size.height;
    for (const target of this.aoTargets) target.setSize(this.aoWidth, this.aoHeight);
    this.aoMaterial.uniforms.uFullResolution.value.set(this.fullWidth, this.fullHeight);
    const aoTexel = this.denoiseMaterial.uniforms.uTexel.value;
    aoTexel.set(1 / this.aoWidth, 1 / this.aoHeight);
    this.compositeMaterial.uniforms.uAOResolution.value.set(this.aoWidth, this.aoHeight);
    this.compositeMaterial.uniforms.uAOTexel.value.set(1 / this.aoWidth, 1 / this.aoHeight);
  }

  setCamera(camera) {
    this.camera = camera;
  }

  _draw(renderer, material, target) {
    this.quad.material = material;
    renderer.setRenderTarget(target);
    renderer.render(this.quad, this.quadCamera);
  }

  // Composer pass entry point. Reads colour + depth from readBuffer and writes
  // the AO-multiplied colour to writeBuffer (the composer then swaps buffers).
  render(renderer, writeBuffer, readBuffer) {
    this.frame += 1;
    const camera = this.camera;
    const depthTexture = readBuffer?.depthTexture;
    const previousTarget = renderer.getRenderTarget();
    const previousAutoClear = renderer.autoClear;
    try {
      if (!camera || !depthTexture || !writeBuffer) {
        // No scene depth available: pass the unmodified colour through.
        this.copyMaterial.uniforms.tDiffuse.value = readBuffer?.texture ?? null;
        renderer.autoClear = false;
        this._draw(renderer, this.copyMaterial, writeBuffer ?? null);
        return;
      }
      const projection = camera.projectionMatrix;
      const ao = this.aoMaterial.uniforms;
      ao.tDepth.value = depthTexture;
      ao.uProjection.value = projection;
      ao.uProjectionInverse.value = this._projectionInverse.copy(projection).invert();
      const near = Number(camera.near) || 0.1;
      const far = Number(camera.far) || 1000;
      this.denoiseMaterial.uniforms.tDepth.value = depthTexture;
      this.denoiseMaterial.uniforms.uNear.value = near;
      this.denoiseMaterial.uniforms.uFar.value = far;
      const composite = this.compositeMaterial.uniforms;
      composite.tDiffuse.value = readBuffer.texture;
      composite.tDepth.value = depthTexture;
      composite.uNear.value = near;
      composite.uFar.value = far;
      composite.uFogDensity.value = this.scene?.fog?.density ?? 0;

      renderer.autoClear = false;
      this._draw(renderer, this.aoMaterial, this.aoTargets[0]);

      let readIndex = 0;
      for (let pass = 0; pass < this.preset.denoisePasses; pass += 1) {
        const writeIndex = 1 - readIndex;
        const denoise = this.denoiseMaterial.uniforms;
        denoise.tAO.value = this.aoTargets[readIndex].texture;
        this._draw(renderer, this.denoiseMaterial, this.aoTargets[writeIndex]);
        readIndex = writeIndex;
      }

      composite.tAO.value = this.aoTargets[readIndex].texture;
      this._draw(renderer, this.compositeMaterial, writeBuffer);
      this.renders += 1;
    } finally {
      renderer.setRenderTarget(previousTarget);
      renderer.autoClear = previousAutoClear;
    }
  }

  diagnostics() {
    const preset = this.preset;
    return {
      enabled: this.enabled,
      technique: 'GTAO',
      quality: preset.name,
      resolutionScale: preset.resolutionScale,
      fullWidth: this.fullWidth,
      fullHeight: this.fullHeight,
      aoWidth: this.aoWidth,
      aoHeight: this.aoHeight,
      samples: aoSampleCount(preset),
      directions: preset.directions,
      steps: preset.steps,
      radius: preset.radius,
      thickness: preset.thickness,
      intensity: preset.intensity,
      scale: preset.scale,
      denoisePasses: preset.denoisePasses,
      denoiseRadius: preset.denoiseRadius,
      depthBias: preset.depthBias,
      maxDistance: preset.maxDistance,
      colorTarget: 'scene',
      depthSource: 'sceneDepthTexture',
      normalSource: 'depthReconstruction',
      upsampling: 'depthAwareBilinear',
      targets: this.aoTargets?.length ?? 0,
      memoryBytes: estimateAoMemoryBytes(preset, this.fullWidth, this.fullHeight),
      frame: this.frame,
      renders: this.renders,
    };
  }

  dispose() {
    for (const target of this.aoTargets) target.dispose();
    this.aoMaterial.dispose();
    this.denoiseMaterial.dispose();
    this.compositeMaterial.dispose();
    this.copyMaterial.dispose();
    this.quadGeometry.dispose();
  }
}

// Kept for callers that only need a numeric strength for tests/tools.
export function aoBlendFactor(preset, aoValue, viewDistance = 0) {
  const far = 1 - Math.max(0, Math.min(1, (viewDistance - preset.maxDistance * 0.6) / (preset.maxDistance * 0.4)));
  const strength = clampUnit(preset.intensity * far, 0);
  return 1 + (clampUnit(aoValue, 1) - 1) * strength;
}
