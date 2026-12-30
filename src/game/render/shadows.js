// BAYSIDE - Advanced shadow system (Graphics Module 4).
// Drives the Three.js r188 SunLight cascaded shadow maps (CSM) with quality
// presets, texel-snapped stable cascades, day/night/weather light coupling and a
// frame-cadence shadow-map update policy. Contact shadows are updated here too.
import { BasicShadowMap, PCFShadowMap, ShaderChunk, Vector3 } from 'three';
import { SunLight } from 'three/addons/lights/SunLight.js';
import { CascadeShadow } from './cascadeShadow.js';
import { contactShadowDiagnostics, setContactShadowStrength } from './contactShadows.js';
import {
  MAX_CASCADES,
  estimateShadowMemoryBytes,
  shadowIntensityFor,
  shadowLightDirection,
  shadowPreset,
  shadowUpdateDue,
  contactShadowStrength,
} from './shadowModel.js';

let cascadeChunkInstalled = false;

// Three r188 core already implements SunLight cascaded shadow sampling, but its
// shader chunk hard-codes two cascades. Expand the constant to MAX_CASCADES once
// before any material compiles. Every tier then uses the same uniform layout;
// tiers with fewer active cascades leave the extra atlas slots unreachable.
export function installCascadeShaderChunk() {
  if (cascadeChunkInstalled) return;
  cascadeChunkInstalled = true;
  const key = 'shadowmap_pars_fragment';
  const source = ShaderChunk[key];
  if (typeof source === 'string' && source.includes('#define SUN_LIGHT_CASCADES 2')) {
    ShaderChunk[key] = source.replace(
      '#define SUN_LIGHT_CASCADES 2',
      `#define SUN_LIGHT_CASCADES ${MAX_CASCADES}`,
    );
  }
}

export class ShadowSystem {
  scene;
  renderer;
  sun;
  shadow;
  preset;
  frame = 0;
  lastUpdateFrame = null;
  updates = 0;
  skippedFrames = 0;
  dirty = true;
  usingMoon = false;
  _hasUpdate = false;
  _wasSkipped = false;
  _lastDirection = new Vector3(0, 1, 0);
  _lastUpdatedDirection = new Vector3(0, 1, 0);
  _directionScratch = new Vector3();
  _lastQuality = null;

  constructor(scene, renderer) {
    this.scene = scene;
    this.renderer = renderer;
    installCascadeShaderChunk();
    const preset = shadowPreset('high');
    const light = new SunLight(0xffffff, 3);
    light.name = 'sun';
    light.castShadow = true;
    // Replace the default two-cascade addon shadow with our configurable CSM.
    try {
      light.shadow?.dispose?.();
    } catch {
      // The addon shadow has no allocated GPU resources before the first render.
    }
    this.shadow = new CascadeShadow(preset);
    this.shadow.autoUpdate = false;
    this.shadow.needsUpdate = true;
    light.shadow = this.shadow;
    this.sun = light;
    this.preset = preset;
    this._lastQuality = preset.name;
    if (scene && typeof scene.add === 'function') scene.add(light);
    this.applyRendererFilter(preset);
  }

  applyRendererFilter(preset) {
    const shadowMap = this.renderer?.shadowMap;
    if (!shadowMap) return;
    const type = preset.filter === 'basic' ? BasicShadowMap : PCFShadowMap;
    if (shadowMap.type !== type) shadowMap.type = type;
  }

  setQuality(quality) {
    const preset = shadowPreset(quality);
    this.preset = preset;
    this.shadow.configure(preset);
    this.shadow.autoUpdate = false;
    this.applyRendererFilter(preset);
    this.dirty = true;
    this.lastUpdateFrame = null;
    this._wasSkipped = false;
    this._lastQuality = preset.name;
    return this;
  }

  // Called every frame from DayNightSky.update after the sky state is evaluated.
  update(dt, camera, focus, state) {
    this.frame += 1;
    const direction = shadowLightDirection(state);
    this._lastDirection.set(direction[0], direction[1], direction[2]);
    if (this._lastDirection.lengthSq() < 1e-8) this._lastDirection.set(0, 1, 0);
    else this._lastDirection.normalize();
    this.usingMoon = !!state?.useMoon;

    // SunLight shines from its position toward the origin; the shader light
    // direction points toward the light, so the position is the sun/moon direction.
    this.sun.color.setRGB(state.lightColor[0], state.lightColor[1], state.lightColor[2]);
    this.sun.intensity = state.lightIntensity;
    this.sun.position.copy(this._lastDirection).multiplyScalar(100);
    this.sun.updateMatrixWorld();
    this.shadow.intensity = shadowIntensityFor(state);

    const directionJump = this._directionScratch
      .copy(this._lastDirection)
      .sub(this._lastUpdatedDirection)
      .lengthSq() > 1e-6;
    const skipMap = this.shadow.intensity <= 0.001;
    if (skipMap) {
      // No direct key light: keep the shader layout, skip the shadow render pass.
      this.shadow.needsUpdate = false;
      this.skippedFrames += 1;
      this._wasSkipped = true;
    } else {
      const dirty = this.dirty || !this._hasUpdate || this._wasSkipped || directionJump;
      if (shadowUpdateDue(this.frame, this.lastUpdateFrame, this.preset.updateInterval, dirty)) {
        this.shadow.needsUpdate = true;
        this.lastUpdateFrame = this.frame;
        this._lastUpdatedDirection.copy(this._lastDirection);
        this.updates += 1;
        this.dirty = false;
        this._hasUpdate = true;
        this._wasSkipped = false;
      } else {
        this.shadow.needsUpdate = false;
        this.skippedFrames += 1;
      }
    }

    setContactShadowStrength(
      this.preset.contactOpacity * contactShadowStrength(state),
    );
    return this;
  }

  diagnostics() {
    const preset = this.preset;
    return {
      quality: preset.name,
      enabled: this.sun.castShadow,
      lightSource: this.usingMoon ? 'moon' : 'sun',
      cascadeCount: preset.cascades,
      shaderMaxCascades: MAX_CASCADES,
      cascadeSlots: MAX_CASCADES,
      mapSize: preset.mapSize,
      atlasWidth: preset.mapSize * MAX_CASCADES,
      atlasHeight: preset.mapSize,
      shadowDistance: preset.shadowDistance,
      filter: preset.filter,
      rendererShadowMapType: this.renderer?.shadowMap?.type ?? null,
      radius: preset.radius,
      bias: preset.bias,
      normalBias: preset.normalBias,
      updateIntervalFrames: preset.updateInterval,
      updates: this.updates,
      skippedFrames: this.skippedFrames,
      frame: this.frame,
      lastUpdateFrame: this.lastUpdateFrame,
      intensity: this.shadow.intensity,
      direction: this._lastDirection.toArray(),
      memoryBytes: estimateShadowMemoryBytes(preset),
      mapAllocated: !!this.shadow.map,
      mapWidth: this.shadow.map?.width ?? 0,
      mapHeight: this.shadow.map?.height ?? 0,
      autoUpdate: this.shadow.autoUpdate,
      needsUpdate: this.shadow.needsUpdate,
      contact: contactShadowDiagnostics(),
    };
  }

  dispose() {
    if (this.scene && typeof this.scene.remove === 'function') this.scene.remove(this.sun);
    this.shadow?.dispose?.();
    try {
      this.sun?.dispose?.();
    } catch {
      // Already disposed above.
    }
  }
}

// Expand the cascade shader slot count as soon as the module is loaded, before
// any material can compile.
installCascadeShaderChunk();
