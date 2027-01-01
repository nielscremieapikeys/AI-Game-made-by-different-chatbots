// Rendering front-end of the weather system (Module 13). The simulation lives in
// ../weather/weatherModel.js; this class turns its state into rain, splashes, wet
// surfaces and the planar road reflection. Recovered wet-shader and mirror code is kept.
import {
  DataTexture,
  HalfFloatType,
  Matrix4,
  PerspectiveCamera,
  Plane,
  Vector2,
  Vector3,
  Vector4,
  WebGLRenderTarget,
} from 'three';
import { environmentState } from '../traffic/laneNetwork.js';
import { WeatherModel } from '../weather/weatherModel.js';
import { resolveWeatherQuality } from '../weather/weatherQuality.js';
import { Precipitation } from './precipitation.js';
import { RAIN_RIPPLE_GLSL } from './rainGlsl.js';

const ROAD_MIRROR_Y = 3.065;
const WET_NOISE_GLSL = `
float wetHash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float wetNoise(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  return mix(mix(wetHash(i), wetHash(i + vec2(1, 0)), f.x), mix(wetHash(i + vec2(0, 1)), wetHash(i + 1.0), f.x), f.y);
}
`;

/**
 * Patch a standard material so it darkens, smooths, puddles and reflects when wet.
 * `gloss` (0..1) scales smoothness and reflection, `darken` the water darkening.
 */
export function patchWetShader(shader, uniforms, gloss, darken) {
  Object.assign(shader.uniforms, uniforms);
  shader.vertexShader = shader.vertexShader
    .replace(
      '#include <common>',
      `#include <common>
varying vec3 vWetPos;
varying float vWetUp;`,
    )
    .replace(
      '#include <project_vertex>',
      `#include <project_vertex>
vec4 wetWorld = vec4(transformed, 1.0);
vec3 wetNormal = objectNormal;
#ifdef USE_INSTANCING
  wetWorld = instanceMatrix * wetWorld;
  wetNormal = mat3(instanceMatrix) * wetNormal;
#endif
vWetPos = (modelMatrix * wetWorld).xyz;
vWetUp = normalize(mat3(modelMatrix) * wetNormal).y;`,
    );
  shader.fragmentShader = shader.fragmentShader
    .replace(
      '#include <common>',
      `#include <common>
uniform float uWet; uniform float uPuddle; uniform float uRain; uniform float uTime;
uniform float uRipple; uniform float uMirror;
uniform sampler2D uReflection; uniform mat4 uMirrorMatrix; uniform vec4 uDry;
varying vec3 vWetPos; varying float vWetUp;
${WET_NOISE_GLSL}
${RAIN_RIPPLE_GLSL}`,
    )
    .replace(
      '#include <color_fragment>',
      `#include <color_fragment>
float wetOpen = (vWetPos.x > uDry.x && vWetPos.z > uDry.y && vWetPos.x < uDry.z && vWetPos.z < uDry.w) ? 0.0 : 1.0;
float wetFlat = smoothstep(0.6, 0.9, vWetUp) * wetOpen;
float puddle = 0.0;
if (uPuddle > 0.001 && wetFlat > 0.0) {
  puddle = smoothstep(0.56, 0.74, wetNoise(vWetPos.xz * 0.23) * 0.7 + wetNoise(vWetPos.xz * 0.9) * 0.3)
    * smoothstep(0.02, 0.6, uPuddle);
}
float wetHere = max(uWet, puddle) * wetFlat;
// Walls take a thinner film that runs down in streaks.
float wetSide = uWet * (1.0 - smoothstep(0.25, 0.6, abs(vWetUp))) * wetOpen;
float wetStreak = 0.55 + 0.45 * wetNoise(vec2((vWetPos.x + vWetPos.z) * 2.1, vWetPos.y * 0.35));
diffuseColor.rgb *= 1.0 - wetHere * ${darken.toFixed(2)} * (0.8 + 0.2 * puddle) - wetSide * wetStreak * ${(darken * 0.55).toFixed(3)};`,
    )
    .replace(
      '#include <roughnessmap_fragment>',
      `#include <roughnessmap_fragment>
roughnessFactor = mix(roughnessFactor, mix(${(0.85 - 0.6 * gloss).toFixed(2)}, ${(0.85 - 0.8 * gloss).toFixed(2)}, puddle), wetHere);
roughnessFactor = mix(roughnessFactor, min(roughnessFactor, ${(0.62 - 0.3 * gloss).toFixed(2)}), wetSide * wetStreak);`,
    )
    .replace(
      '#include <normal_fragment_maps>',
      `#include <normal_fragment_maps>
vec2 wetRings = vec2(0.0);
if (puddle * uRain * uRipple > 0.01 && length(vWetPos - cameraPosition) < 45.0) {
  wetRings = rainRipple(vWetPos.xz, uTime) * puddle * uRain * wetFlat;
  normal = normalize(normal + mat3(viewMatrix) * vec3(wetRings.x, 0.0, wetRings.y));
}`,
    )
    .replace(
      '#include <opaque_fragment>',
      `
float flatHere = 1.0 - smoothstep(0.12, 0.35, abs(vWetPos.y - ${ROAD_MIRROR_Y.toFixed(3)}));
if (uMirror > 0.5 && wetHere > 0.01 && flatHere > 0.0) {
  vec4 m = uMirrorMatrix * vec4(vWetPos, 1.0);
  vec2 ripple = vec2(wetNoise(vWetPos.xz * 3.1 + uTime * 2.3), wetNoise(vWetPos.zx * 2.7 - uTime * 2.0)) - 0.5;
  vec2 at = m.xy / m.w + ripple * mix(0.03, 0.008, puddle) * (0.3 + uRain) + wetRings * 0.02;
  vec3 seen = texture2D(uReflection, clamp(at, 0.001, 0.999)).rgb;
  float grazing = 1.0 - clamp(normalize(cameraPosition - vWetPos).y, 0.0, 1.0);
  float amount = wetHere * flatHere * ${gloss.toFixed(2)} * mix(0.14, 0.72, puddle) * (0.25 + 0.75 * grazing * grazing);
  outgoingLight = mix(outgoingLight, seen, clamp(amount, 0.0, 0.8));
}
#include <opaque_fragment>`,
    );
  return shader;
}

const own = (object, key) => Object.prototype.hasOwnProperty.call(object, key);

export var Weather = class {
  uniforms = {
    uWet: { value: 0 },
    uPuddle: { value: 0 },
    uRain: { value: 0 },
    uTime: { value: 0 },
    uRipple: { value: 1 },
    uMirror: { value: 0 },
    uReflection: { value: null },
    uMirrorMatrix: { value: new Matrix4() },
    uDry: { value: new Vector4() },
    uEye: { value: new Vector3() },
  };
  target = new WebGLRenderTarget(1, 1, { type: HalfFloatType });
  mirror = new PerspectiveCamera();
  blank = new DataTexture(new Uint8Array([0, 0, 0, 255]), 1, 1);
  wetted = new Map();
  qualitySetting = 'auto';
  quality = resolveWeatherQuality('auto');
  appliedSetting = undefined;
  pending = 0;
  disposed = false;

  constructor(scene, dryBox = [0, 0, 0, 0], { heightAt, model = new WeatherModel(), random } = {}) {
    this.model = model;
    this.uniforms.uDry.value.set(...dryBox);
    this.uniforms.uReflection.value = this.target.texture;
    this.blank.needsUpdate = true;
    this.precipitation = new Precipitation(scene, { dryBox: this.uniforms.uDry.value, heightAt, random });
  }

  // ---- Public API ---------------------------------------------------------

  get rain() {
    return this.model.params.rain;
  }

  get flash() {
    return this.model.flash;
  }

  get struck() {
    return this.model.struck;
  }

  get drops() {
    return this.precipitation.streaks;
  }

  getState() {
    return {
      ...this.model.getState(),
      quality: this.quality.name,
      qualitySetting: this.qualitySetting,
    };
  }

  setWeather(type, options) {
    return this.model.setWeather(type, options);
  }

  setTransitionDuration(seconds) {
    return this.model.setTransitionDuration(seconds);
  }

  setWind(wind) {
    return this.model.setWind(wind);
  }

  clearWind() {
    this.model.clearWind();
  }

  setQuality(setting = 'auto', graphicsQuality = 'high') {
    this.qualitySetting = setting;
    this.quality = resolveWeatherQuality(setting, graphicsQuality);
    this.precipitation.setQuality(this.quality);
    this.uniforms.uRipple.value = this.quality.ripples;
    return this.quality;
  }

  /** What the sky model and sky shader need. */
  skyInput() {
    const { params, wind } = this.model;
    return {
      cloudCover: params.cloudCover,
      overcast: params.overcast,
      mist: params.mist,
      haze: params.haze,
      shafts: params.shafts,
      windX: wind.dirX * wind.strength,
      windZ: wind.dirZ * wind.strength,
      cloudRays: this.quality.cloudRays,
    };
  }

  /**
   * Advance the simulation. `setting` is the saved weather choice: it is applied
   * once when it changes, so API calls are not overwritten every frame.
   */
  update(dt, { setting, daylight = 1 } = {}) {
    if (setting !== undefined && setting !== this.appliedSetting) {
      const first = this.appliedSetting === undefined;
      this.appliedSetting = setting;
      this.model.setWeather(setting, { immediate: first });
      if (first) this.model.soak();
    }
    this.model.update(dt, { daylight });
    environmentState.wet = this.model.wetness;
    this.daylight = daylight;
    this.pending = Math.min(this.pending + dt, 0.25);
    this.uniforms.uTime.value = (this.uniforms.uTime.value + dt) % 600;
  }

  follow(eye, { sheltered = false } = {}) {
    const u = this.uniforms;
    u.uWet.value = environmentState.wet;
    u.uPuddle.value = this.model.puddles;
    u.uRain.value = this.rain;
    u.uEye.value.copy(eye);
    const { wind } = this.model;
    this.precipitation.update(this.pending, {
      eye,
      rain: this.rain,
      windX: wind.dirX * wind.strength,
      windZ: wind.dirZ * wind.strength,
      daylight: this.daylight,
      sheltered,
    });
    this.pending = 0;
  }

  wetten(material, gloss, darken) {
    if (!material || this.wetted.has(material)) return;
    const previous = {
      compile: own(material, 'onBeforeCompile') ? material.onBeforeCompile : null,
      key: own(material, 'customProgramCacheKey') ? material.customProgramCacheKey : null,
    };
    this.wetted.set(material, previous);
    material.onBeforeCompile = (shader, renderer) => {
      previous.compile?.call(material, shader, renderer);
      patchWetShader(shader, this.uniforms, gloss, darken);
    };
    const base = previous.key?.call(material) ?? previous.compile?.toString() ?? '';
    material.customProgramCacheKey = () => `wet13:${gloss}:${darken}:${base}`;
    material.needsUpdate = true;
  }

  reflect(renderer, scene, camera) {
    camera.updateMatrixWorld();
    const eye = new Vector3().setFromMatrixPosition(camera.matrixWorld);
    const surface = Math.max(environmentState.wet, this.model.puddles);
    if (surface < 0.02 || eye.y <= ROAD_MIRROR_Y || Math.abs(eye.y - ROAD_MIRROR_Y) > 40) return;
    const buffer = renderer.getDrawingBufferSize(new Vector2());
    const width = Math.max(1, Math.floor(buffer.x / 2));
    const height = Math.max(1, Math.floor(buffer.y / 2));
    if (this.target.width !== width || this.target.height !== height) this.target.setSize(width, height);

    const up = new Vector3(0, 1, 0);
    const onPlane = new Vector3(eye.x, ROAD_MIRROR_Y, eye.z);
    const rotation = new Matrix4().extractRotation(camera.matrixWorld);
    const look = new Vector3(0, 0, -1).applyMatrix4(rotation).add(eye);
    const mirror = this.mirror;
    mirror.position.set(eye.x, 2 * ROAD_MIRROR_Y - eye.y, eye.z);
    mirror.up.set(0, 1, 0).applyMatrix4(rotation).reflect(up);
    mirror.lookAt(look.x, 2 * ROAD_MIRROR_Y - look.y, look.z);
    mirror.far = camera.far;
    mirror.updateMatrixWorld();
    mirror.projectionMatrix.copy(camera.projectionMatrix);
    this.uniforms.uMirrorMatrix.value
      .set(0.5, 0, 0, 0.5, 0, 0.5, 0, 0.5, 0, 0, 0.5, 0.5, 0, 0, 0, 1)
      .multiply(mirror.projectionMatrix)
      .multiply(mirror.matrixWorldInverse);

    // Oblique near plane: nothing below the road leaks into the reflection.
    const plane = new Plane().setFromNormalAndCoplanarPoint(up, onPlane).applyMatrix4(mirror.matrixWorldInverse);
    const clip = new Vector4(plane.normal.x, plane.normal.y, plane.normal.z, plane.constant);
    const m = mirror.projectionMatrix.elements;
    const corner = new Vector4((Math.sign(clip.x) + m[8]) / m[0], (Math.sign(clip.y) + m[9]) / m[5], -1, (1 + m[10]) / m[14]);
    clip.multiplyScalar(2 / clip.dot(corner));
    m[2] = clip.x;
    m[6] = clip.y;
    m[10] = clip.z + 1;
    m[14] = clip.w;

    const previousTarget = renderer.getRenderTarget();
    const autoShadows = renderer.shadowMap.autoUpdate;
    const { streaks, splashes } = this.precipitation;
    const streaksVisible = streaks.visible;
    const splashesVisible = splashes.visible;
    renderer.shadowMap.autoUpdate = false;
    this.precipitation.hide();
    this.uniforms.uMirror.value = 0;
    this.uniforms.uReflection.value = this.blank;
    renderer.setRenderTarget(this.target);
    renderer.render(scene, mirror);
    renderer.setRenderTarget(previousTarget);
    renderer.shadowMap.autoUpdate = autoShadows;
    streaks.visible = streaksVisible;
    splashes.visible = splashesVisible;
    this.uniforms.uReflection.value = this.target.texture;
    this.uniforms.uMirror.value = 1;
  }

  done() {
    this.uniforms.uMirror.value = 0;
  }

  /** Back to clear, dry weather. */
  reset(type = 'clear') {
    this.model.reset(type);
    this.appliedSetting = undefined;
    this.pending = 0;
    environmentState.wet = 0;
    this.uniforms.uWet.value = this.uniforms.uPuddle.value = this.uniforms.uRain.value = 0;
    this.precipitation.hide();
  }

  dispose() {
    if (this.disposed) return;
    this.disposed = true;
    for (const [material, previous] of this.wetted) {
      if (previous.compile) material.onBeforeCompile = previous.compile;
      else delete material.onBeforeCompile;
      if (previous.key) material.customProgramCacheKey = previous.key;
      else delete material.customProgramCacheKey;
      material.needsUpdate = true;
    }
    this.wetted.clear();
    this.precipitation.dispose();
    this.target.dispose();
    this.blank.dispose();
    environmentState.wet = 0;
  }
};
