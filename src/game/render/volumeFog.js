// BAYSIDE - Volumetric lighting and fog pass (Graphics Module 7).
// Screen-space ray marching over the scene depth buffer: depth aware
// optical depth integration, local volume density, blue-noise jitter and
// light scattering (sun + practical lights) are applied to the scene color
// before bloom/output. The pass reads the scene color and depth from the
// composer read buffer and writes the fogged image to the write buffer.
import {
  BufferGeometry,
  Float32BufferAttribute,
  Matrix4,
  Mesh,
  NoBlending,
  OrthographicCamera,
  ShaderMaterial,
  Vector2,
  Vector3,
  WebGLRenderTarget,
} from 'three';
import {
  VOLUME_DEFINITIONS,
  VOLUME_MAX_STEPS,
  VOLUME_MAX_JITTER,
  volumePreset,
  volumeResolution,
  volumeSettingsFor,
  estimateVolumeMemoryBytes,
} from './volumeModel.js';

const MAX_LIGHTS = 4;

const QUAD_VERTEX = `
varying vec2 vUv;
void main() {
  vUv = uv;
  gl_Position = vec4(position.xy, 0.0, 1.0);
}
`;

const VOLUME_FRAGMENT = `
precision highp float;

uniform sampler2D tColor;
uniform sampler2D tDepth;
uniform mat4 uProjection;
uniform mat4 uProjectionInverse;
uniform vec2 uFullResolution;
uniform float uNear;
uniform float uFar;
uniform float uMaxDistance;
uniform float uSteps;
uniform float uJitter;
uniform float uDensityBase;
uniform float uDensityMax;
uniform float uLocalVolumeMax;
uniform vec3 uSunDir;
uniform vec3 uSunColor;
uniform float uSunIntensity;
uniform float uRain;
uniform float uNight;
uniform float uTime;
uniform vec3 uHorizonColor;
uniform vec3 uFogColor;
uniform int uVolumeCount;
uniform vec3 uVolumeMin[4];
uniform vec3 uVolumeMax[4];
uniform float uVolumeDensity[4];
uniform int uLightCount;
uniform vec3 uLightDir[4];
uniform vec3 uLightColor[4];
uniform float uLightIntensity[4];

varying vec2 vUv;

float hash(vec2 p) {
  return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453);
}

vec3 viewPositionAt(vec2 uv, float d) {
  vec4 clip = vec4(uv * 2.0 - 1.0, d * 2.0 - 1.0, 1.0);
  vec4 view = uProjectionInverse * clip;
  return view.xyz / view.w;
}

// Local volumetric volume density at a world point.
float volumeDensityAt(vec3 p) {
  for (int i = 0; i < 4; i++) {
    if (i >= uVolumeCount) break;
    if (p.x >= uVolumeMin[i].x && p.x <= uVolumeMax[i].x &&
        p.y >= uVolumeMin[i].y && p.y <= uVolumeMax[i].y &&
        p.z >= uVolumeMin[i].z && p.z <= uVolumeMax[i].z) {
      return uVolumeDensity[i];
    }
  }
  return 0.0;
}

// Mist fades in from the horizon so distant sky stays untouched.
float horizonMask(float t) {
  return smoothstep(uMaxDistance * 0.55, uMaxDistance, t);
}

float densityAt(float t) {
  float h = horizonMask(t);
  float d = mix(uDensityBase, uDensityMax, min(t / uMaxDistance, 1.0));
  d *= h;
  d *= (1.0 + uRain * 0.5);
  float local = volumeDensityAt(viewPositionAt(vUv, t));
  d += local * h;
  return d;
}

void main() {
  vec2 uv = vUv;
  vec3 ro = viewPositionAt(uv, uNear);
  vec3 rd = normalize(viewPositionAt(uv, uMaxDistance) - ro);
  // First scene hit along the ray, so mist only appears between buildings.
  float tHit = uMaxDistance;
  for (int i = 0; i < ${VOLUME_MAX_STEPS}; i++) {
    if (float(i) >= uSteps) break;
    float step = uMaxDistance / float(uSteps);
    float tMid = (float(i) + 0.5) * step;
    vec3 p = ro + rd * tMid;
    vec4 clipP = uProjection * vec4(p, 1.0);
    vec2 uvP = (clipP.xy / clipP.w) * 0.5 + 0.5;
    float d = texture2D(tDepth, uvP).x;
    if (d < tMid && tHit > tMid) tHit = tMid;
  }
  float opticalDepth = 0.0;
  for (int i = 0; i < ${VOLUME_MAX_STEPS}; i++) {
    if (float(i) >= uSteps) break;
    float step = uMaxDistance / float(uSteps);
    float t0 = float(i) * step;
    float t1 = float(i + 1) * step;
    float jitter = (hash(uv + vec2(float(i), float(i) * 1.7 + 3.1)) * 0.5 - 0.5) * uJitter * step;
    float tMid = (t0 + t1) * 0.5 + jitter;
    if (tMid > tHit) {
      float d = densityAt(tMid);
      float dt = step / max(1.0, float(uJitter));
      opticalDepth += d * dt;
    }
  }
  float transmittance = exp(-opticalDepth);
  float fogAmount = 1.0 - transmittance;
  vec3 mist = mix(uHorizonColor, uFogColor, fogAmount);
  vec3 col = texture2D(tColor, uv).rgb;
  vec3 finalColor = mix(col, mist, fogAmount);
  // Light scattering: practical lights and the sun add glow to the mist.
  vec3 lightContribution = vec3(0.0);
  for (int i = 0; i < ${MAX_LIGHTS}; i++) {
    if (i >= uLightCount) break;
    if (dot(rd, uLightDir[i]) > 0.2) {
      float coneScatter = 1.0 - exp(-opticalDepth);
      float nightFactor = 1.0 - uNight * 0.6;
      float factor = uLightIntensity[i] * coneScatter * fogAmount * nightFactor;
      lightContribution += uLightColor[i] * factor;
    }
  }
  finalColor += lightContribution;
  gl_FragColor = vec4(finalColor, fogAmount);
}
`;

const COMPOSITE_FRAGMENT = `
precision highp float;
uniform sampler2D tDiffuse;
uniform sampler2D tVolume;
uniform float uIntensity;
uniform vec2 uVolumeResolution;
uniform vec2 uFullResolution;
varying vec2 vUv;
void main() {
  vec4 scene = texture2D(tDiffuse, vUv);
  vec2 uvVolume = vUv * (uFullResolution / uVolumeResolution);
  vec4 vol = texture2D(tVolume, uvVolume);
  float blend = vol.a * uIntensity;
  vec3 out = mix(scene.rgb, vol.rgb, blend);
  gl_FragColor = vec4(out, 1.0);
}
`;

const COPY_FRAGMENT = `
precision highp float;
uniform sampler2D tDiffuse;
varying vec2 vUv;
void main() {
  gl_FragColor = texture2D(tDiffuse, vUv);
}
`;

function makeTarget() {
  return new WebGLRenderTarget(1, 1);
}

export class VolumeFogPass {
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
  volumeWidth = 1;
  volumeHeight = 1;
  volumeTargets;
  volumeMaterial;
  compositeMaterial;
  copyMaterial;
  quad;
  quadCamera;
  quadGeometry;
  _projectionInverse = new Matrix4();
  settings;

  constructor(camera, quality = 'high') {
    this.camera = camera;
    this.preset = volumePreset(quality);
    this.settings = volumeSettingsFor({});
    this.volumeTargets = [makeTarget(), makeTarget()];
    this.volumeTargets[0].texture.name = 'VolumeFog.raw';
    this.volumeTargets[1].texture.name = 'VolumeFog.filtered';
    this.volumeMaterial = new ShaderMaterial({
      name: 'VolumeFogShader',
      uniforms: {
        tColor: { value: null },
        tDepth: { value: null },
        uProjection: { value: null },
        uProjectionInverse: { value: null },
        uFullResolution: { value: new Vector2(1, 1) },
        uNear: { value: 0.1 },
        uFar: { value: 1000 },
        uMaxDistance: { value: this.preset.maxDistance },
        uSteps: { value: this.preset.maxSteps },
        uJitter: { value: this.preset.jitterSamples },
        uDensityBase: { value: this.settings.baseDensity },
        uDensityMax: { value: this.settings.baseDensity },
        uLocalVolumeMax: { value: this.settings.localVolumeMax },
        uSunDir: { value: this.settings.sunDir },
        uSunColor: { value: this.settings.sunColor },
        uSunIntensity: { value: this.settings.sunIntensity },
        uRain: { value: this.settings.rain },
        uNight: { value: this.settings.night },
        uTime: { value: this.settings.time },
        uHorizonColor: { value: this.settings.horizonColor },
        uFogColor: { value: this.settings.fogColor },
        uVolumeCount: { value: VOLUME_DEFINITIONS.length },
        uVolumeMin: { value: VOLUME_DEFINITIONS.map((v) => new Vector3(v.min.x, v.min.y, v.min.z)) },
        uVolumeMax: { value: VOLUME_DEFINITIONS.map((v) => new Vector3(v.max.x, v.max.y, v.max.z)) },
        uVolumeDensity: { value: VOLUME_DEFINITIONS.map((v) => v.density) },
        uLightCount: { value: 1 },
        uLightDir: { value: [new Vector3(0, 1, 0.4)] },
        uLightColor: { value: [new Vector3(1, 0.95, 0.85)] },
        uLightIntensity: { value: [1] },
      },
      vertexShader: QUAD_VERTEX,
      fragmentShader: VOLUME_FRAGMENT,
      depthTest: false,
      depthWrite: false,
      toneMapped: false,
      blending: NoBlending,
    });
    this.compositeMaterial = new ShaderMaterial({
      name: 'VolumeFogComposite',
      uniforms: {
        tDiffuse: { value: null },
        tVolume: { value: null },
        uIntensity: { value: this.preset.intensity },
        uVolumeResolution: { value: new Vector2(1, 1) },
        uFullResolution: { value: new Vector2(1, 1) },
      },
      vertexShader: QUAD_VERTEX,
      fragmentShader: COMPOSITE_FRAGMENT,
      depthTest: false,
      depthWrite: false,
      toneMapped: false,
      blending: NoBlending,
    });
    this.copyMaterial = new ShaderMaterial({
      name: 'VolumeFogCopy',
      uniforms: { tDiffuse: { value: null } },
      vertexShader: QUAD_VERTEX,
      fragmentShader: COPY_FRAGMENT,
      depthTest: false,
      depthWrite: false,
      toneMapped: false,
      blending: NoBlending,
    });
    this.quadGeometry = new BufferGeometry();
    this.quadGeometry.setAttribute('position', new Float32BufferAttribute([-1, 3, 0, -1, -1, 0, 3, -1, 0], 3));
    this.quadGeometry.setAttribute('uv', new Float32BufferAttribute([0, 2, 0, 0, 2, 0], 2));
    this.quad = new Mesh(this.quadGeometry, this.volumeMaterial);
    this.quad.frustumCulled = false;
    this.quadCamera = new OrthographicCamera(-1, 1, 1, -1, 0, 1);
    this.setSize(this.fullWidth, this.fullHeight);
  }

  setSize(width, height) {
    this.fullWidth = Math.max(1, Math.floor(Number(width) || 0));
    this.fullHeight = Math.max(1, Math.floor(Number(height) || 0));
    const size = volumeResolution(this.fullWidth, this.fullHeight, this.preset);
    this.volumeWidth = size.width;
    this.volumeHeight = size.height;
    for (const target of this.volumeTargets) target.setSize(this.volumeWidth, this.volumeHeight);
    this.volumeMaterial.uniforms.uFullResolution.value.set(this.fullWidth, this.fullHeight);
    this.compositeMaterial.uniforms.uFullResolution.value.set(this.fullWidth, this.fullHeight);
    this.compositeMaterial.uniforms.uVolumeResolution.value.set(this.volumeWidth, this.volumeHeight);
  }

  configure(quality) {
    this.preset = volumePreset(quality);
    const u = this.volumeMaterial.uniforms;
    u.uMaxDistance.value = this.preset.maxDistance;
    u.uSteps.value = this.preset.maxSteps;
    u.uJitter.value = this.preset.jitterSamples;
    u.uDensityMax.value = this.settings.baseDensity;
    u.uDensityBase.value = this.settings.baseDensity;
    u.uLocalVolumeMax.value = this.settings.localVolumeMax;
    this.setSize(this.fullWidth, this.fullHeight);
  }

  setSettings(settings) {
    this.settings = volumeSettingsFor({ ...this.settings, ...(settings ?? {}) });
    const u = this.volumeMaterial.uniforms;
    u.uDensityBase.value = this.settings.baseDensity;
    u.uFogColor.value = this.settings.fogColor;
    u.uHorizonColor.value = this.settings.horizonColor;
    u.uSunDir.value = this.settings.sunDir;
    u.uSunColor.value = this.settings.sunColor;
    u.uSunIntensity.value = this.settings.sunIntensity;
    u.uRain.value = this.settings.rain;
    u.uNight.value = this.settings.night;
    u.uTime.value = this.settings.time;
    u.uVolumeCount.value = (this.settings.volumes ?? VOLUME_DEFINITIONS).length;
    u.uVolumeMin.value = (this.settings.volumes ?? VOLUME_DEFINITIONS).map((v) => new Vector3(v.min.x, v.min.y, v.min.z));
    u.uVolumeMax.value = (this.settings.volumes ?? VOLUME_DEFINITIONS).map((v) => new Vector3(v.max.x, v.max.y, v.max.z));
    u.uVolumeDensity.value = (this.settings.volumes ?? VOLUME_DEFINITIONS).map((v) => v.density);
    // Practical lights plus the sun as the first directional light.
    const lights = (this.settings.lights && this.settings.lights.length
      ? this.settings.lights
      : [{ dir: this.settings.sunDir, color: this.settings.sunColor, intensity: this.settings.sunIntensity }]);
    u.uLightCount.value = lights.length;
    u.uLightDir.value = lights.map((l) => new Vector3(l.dir[0], l.dir[1], l.dir[2]));
    u.uLightColor.value = lights.map((l) => new Vector3(l.color[0], l.color[1], l.color[2]));
    u.uLightIntensity.value = lights.map((l) => (l.intensity ?? 1));
  }

  setEnvironment(state) {
    this.setSettings(volumeSettingsFor(state));
  }

  _draw(renderer, material, target) {
    this.quad.material = material;
    renderer.setRenderTarget(target);
    renderer.render(this.quad, this.quadCamera);
  }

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
      const volume = this.volumeMaterial.uniforms;
      volume.tColor.value = readBuffer.texture;
      volume.tDepth.value = depthTexture;
      volume.uProjection.value = camera.projectionMatrix;
      volume.uProjectionInverse.value = this._projectionInverse.copy(camera.projectionMatrix).invert();
      const near = Number(camera.near) || 0.1;
      const far = Number(camera.far) || 1000;
      volume.uNear.value = near;
      volume.uFar.value = far;
      // Render the volume image at the preset resolution into the target.
      const target = this.volumeTargets[0];
      this._draw(renderer, this.volumeMaterial, target);
      const composite = this.compositeMaterial.uniforms;
      composite.tDiffuse.value = readBuffer.texture;
      composite.tVolume.value = target.texture;
      composite.uIntensity.value = this.preset.intensity;
      composite.uVolumeResolution.value.set(this.volumeWidth, this.volumeHeight);
      composite.uFullResolution.value.set(this.fullWidth, this.fullHeight);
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
      technique: 'SSVF',
      quality: preset.name,
      resolutionScale: preset.resolutionScale,
      fullWidth: this.fullWidth,
      fullHeight: this.fullHeight,
      volumeWidth: this.volumeWidth,
      volumeHeight: this.volumeHeight,
      samples: preset.maxSteps * preset.jitterSamples,
      maxSteps: preset.maxSteps,
      jitterSamples: preset.jitterSamples,
      maxDistance: preset.maxDistance,
      filterRadius: preset.filterRadius,
      intensity: preset.intensity,
      volumes: (this.settings.volumes ?? VOLUME_DEFINITIONS).length,
      targets: this.volumeTargets.length,
      memoryBytes: estimateVolumeMemoryBytes(this.preset, this.fullWidth, this.fullHeight),
      frame: this.frame,
      renders: this.renders,
    };
  }

  dispose() {
    for (const target of this.volumeTargets) target.dispose();
    this.volumeMaterial.dispose();
    this.compositeMaterial.dispose();
    this.copyMaterial.dispose();
    this.quadGeometry.dispose();
  }
}
