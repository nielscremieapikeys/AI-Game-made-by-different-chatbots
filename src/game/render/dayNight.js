// Bayside sky, atmosphere and day-night driver (Graphics Module 3).
// Recovered from archive/Bayside Island Garage Edition.html and refactored into the
// HDRI-style sky system: physical scattering shader, layered clouds, moon/stars,
// weather-driven overcast, bounded aerial perspective and PMREM environment lighting.
// All renderer-independent maths lives in skyModel.js so it can be unit-tested.
import {
  BackSide,
  Color,
  FogExp2,
  HemisphereLight,
  Mesh,
  PMREMGenerator,
  Scene,
  ShaderMaterial,
  SphereGeometry,
  Vector2,
  Vector3,
} from 'three';
import { Tx } from '../audio/audioEngine.js';
import { fO } from './postprocessing.js';
import { ShadowSystem } from './shadows.js';
import {
  SKY_QUALITY,
  createSkyState,
  environmentNeedsRefresh,
  evaluateSky,
} from './skyModel.js';

function setColor(target, source) {
  target.r = source[0];
  target.g = source[1];
  target.b = source[2];
}

export var DayNightSky = class {
  scene;
  time = 16.4;
  dayMinutes = 24;
  night = 0;
  overcast = 0;
  flash = 0;
  weather = null; // Module 13: { cloudCover, overcast, mist, haze, shafts, windX, windZ, cloudRays }
  quality = 'high';
  qualityPreset = SKY_QUALITY.high;
  sunDir = new Vector3(0, 1, 0);
  moonDir = new Vector3(0, -1, 0);
  uniforms = {
    // Shared scattering inputs (dO) - also used by the ocean shader through spread uniforms.
    uSunDir: { value: new Vector3(0, 1, 0) },
    uMoonDir: { value: new Vector3(0, -1, 0) },
    uZenith: { value: new Color() },
    uHorizon: { value: new Color() },
    uSunColor: { value: new Color() },
    uGroundColor: { value: new Color() },
    uNight: { value: 0 },
    uDaylight: { value: 1 },
    uTurbidity: { value: 1 },
    uHaze: { value: 0.12 },
    uRayleigh: { value: 1 },
    uMieG: { value: 0.78 },
    // Dome-only inputs (fO).
    uTime: { value: 0 },
    uCloud: { value: 0.5 },
    uDisc: { value: 1 },
    uCloudCoverage: { value: 0.34 },
    uOvercast: { value: 0 },
    uFlash: { value: 0 },
    uCloudLit: { value: new Color() },
    uCloudShade: { value: new Color() },
    uCloudRim: { value: new Color() },
    uCloudMoon: { value: new Color() },
    uCloudLayers: { value: 3 },
    uCloudOctaves: { value: 4 },
    uCirrusOctaves: { value: 3 },
    uStormOctaves: { value: 2 },
    uCloudSelfShadow: { value: 1 },
    // Painted sky bands: the light-shaft fallback when GodRaysPass is not running.
    uSkyShafts: { value: 1 },
    uCloudDrift: { value: new Vector2() },
    uShafts: { value: 1 },
    uCloudRays: { value: 0 },
    uMist: { value: 0 },
    uFogTint: { value: new Color() },
  };
  shadows;
  sun;
  hemi = new HemisphereLight(0xbfd8ff, 7036748, 1);
  dome;
  material;
  envMesh;
  envScene = new Scene();
  pmrem;
  envTarget = null;
  envTime = -99;
  envOvercast = 0;
  envCoverage = -1;
  envQuality = null;
  envCooldown = 0;
  envRefreshCount = 0;
  forceEnvRefresh = false;
  shadowExtent = 70;
  state = createSkyState();
  _forward = new Vector3(0, 0, -1);
  _lightDir = new Vector3(0, 1, 0);
  _envInfo = { time: -99, overcast: 0, cloudCoverage: -1, quality: null };

  constructor(scene, renderer) {
    this.scene = scene;
    const material = new ShaderMaterial({
      uniforms: this.uniforms,
      vertexShader: `varying vec3 vDir; void main(){ vDir = position; vec4 p = projectionMatrix * modelViewMatrix * vec4(position,1.0); gl_Position = p.xyww; }`,
      fragmentShader: fO,
      side: BackSide,
      depthWrite: false,
    });
    this.material = material;
    const geometry = new SphereGeometry(1000, 48, 24);
    this.dome = new Mesh(geometry, material);
    this.dome.frustumCulled = false;
    this.dome.renderOrder = -10;
    this.scene.add(this.dome);
    this.envMesh = new Mesh(geometry, material);
    this.envScene.add(this.envMesh);
    this.pmrem = new PMREMGenerator(renderer);
    this.shadows = new ShadowSystem(this.scene, renderer);
    this.sun = this.shadows.sun;
    this.setQuality('high');
    this.scene.add(this.hemi);
    this.scene.fog = new FogExp2(0xbfd8ee, 3e-4);
  }

  // Legacy helper kept for callers that only pass a shadow-map size. New code
  // uses setQuality(), which drives the complete cascade preset.
  setShadowQuality(size) {
    if (size > 0 && Number.isFinite(size) && this.sun) {
      this.sun.shadow.mapSize?.set?.(size, size);
      this.sun.shadow.map?.dispose?.();
      this.sun.shadow.map = null;
      if (this.shadows) this.shadows.dirty = true;
    }
  }

  // Quality tiers change shadows (cascades, resolution, filtering, distance and
  // update cadence), cloud layer/octave budgets and PMREM cadence through presets
  // and uniforms only - the sky shader is never recompiled for a tier change.
  setQuality(quality) {
    const preset = SKY_QUALITY[quality] ?? SKY_QUALITY.high;
    this.quality = preset.name;
    this.qualityPreset = preset;
    this.shadows.setQuality(this.quality);
    const u = this.uniforms;
    u.uCloudLayers.value = preset.cloudLayers;
    u.uCloudOctaves.value = preset.cloudOctaves;
    u.uCirrusOctaves.value = preset.cirrusOctaves;
    u.uStormOctaves.value = preset.stormOctaves;
    u.uCloudSelfShadow.value = preset.cloudSelfShadow;
    this.forceEnvRefresh = true;
  }

  refreshEnvironment() {
    const u = this.uniforms;
    const flash = u.uFlash.value;
    // Capturing with uDisc = 0 selects the cheap environment cloud path; flash is
    // excluded so a lightning stroke never bakes into the reflections.
    u.uDisc.value = 0;
    u.uFlash.value = 0;
    const next = this.pmrem.fromScene(this.envScene, 0, 0.1, 2000);
    u.uFlash.value = flash;
    u.uDisc.value = 1;
    const previous = this.envTarget;
    this.envTarget = next;
    this.scene.environment = next.texture;
    previous?.dispose();
    this.envTime = this.state.time;
    this.envOvercast = this.state.overcast;
    this.envCoverage = this.state.cloudCoverage;
    this.envQuality = this.qualityPreset.name;
    this.envCooldown = this.qualityPreset.envCooldown;
    this.forceEnvRefresh = false;
    this.envRefreshCount += 1;
  }

  update(dt, camera, focus) {
    if (this.dayMinutes > 0) this.time = (this.time + (dt * 24) / (this.dayMinutes * 60)) % 24;
    this.envCooldown = Math.max(0, this.envCooldown - dt);

    // View direction drives the horizon fog colour so distant geometry fades into the
    // sky in front of the camera instead of a fixed average tint.
    camera.getWorldDirection(this._forward);
    const state = this.state;
    evaluateSky(state, {
      time: this.time,
      overcast: this.overcast,
      flash: this.flash,
      weather: this.weather,
      viewX: this._forward.x,
      viewZ: this._forward.z,
    });

    this.night = state.night;
    this.sunDir.set(state.sunDir[0], state.sunDir[1], state.sunDir[2]);
    this.moonDir.set(state.moonDir[0], state.moonDir[1], state.moonDir[2]);

    const u = this.uniforms;
    setColor(u.uZenith.value, state.zenith);
    setColor(u.uHorizon.value, state.horizon);
    setColor(u.uSunColor.value, state.sunColor);
    setColor(u.uGroundColor.value, state.groundColor);
    setColor(u.uCloudLit.value, state.cloudLit);
    setColor(u.uCloudShade.value, state.cloudShade);
    setColor(u.uCloudRim.value, state.cloudRim);
    setColor(u.uCloudMoon.value, state.cloudMoon);
    u.uSunDir.value.set(state.sunDir[0], state.sunDir[1], state.sunDir[2]);
    u.uMoonDir.value.set(state.moonDir[0], state.moonDir[1], state.moonDir[2]);
    u.uTime.value = (u.uTime.value + dt) % 3600;
    u.uNight.value = state.night;
    u.uDaylight.value = state.daylight;
    u.uTurbidity.value = state.turbidity;
    u.uHaze.value = state.haze;
    u.uRayleigh.value = state.rayleigh;
    u.uMieG.value = state.mieG;
    u.uCloud.value = state.cloudThreshold;
    u.uCloudCoverage.value = state.cloudCoverage;
    u.uOvercast.value = state.overcast;
    u.uFlash.value = state.flash;
    const weather = this.weather;
    if (weather) {
      // Clouds travel downwind: move the noise lookup the opposite way.
      const drift = u.uCloudDrift.value;
      drift.set((drift.x - weather.windX * dt * 0.008) % 512, (drift.y - weather.windZ * dt * 0.008) % 512);
    }
    u.uShafts.value = weather?.shafts ?? 1;
    u.uCloudRays.value = weather?.cloudRays ?? 0;
    u.uMist.value = state.mist;
    setColor(u.uFogTint.value, state.fogColor);

    // Cascaded sun / moon key light: direction, colour, shadow strength and
    // update cadence are all synced from the shared sky state.
    this.shadows.update(dt, camera, focus, state);

    // Soft sky fill, ground bounce and lightning flash in the hemisphere light.
    const f = state.overcast;
    this.hemi.intensity = state.hemiIntensity * (1.08 + 0.2 * f) + state.flash * 2.6;
    setColor(this.hemi.color, state.hemiSky);
    setColor(this.hemi.groundColor, state.hemiGround);

    // Aerial perspective fog (FogExp2 for PBR materials and terrain; the ocean shader
    // reads the same colour/density from scene.fog).
    const fog = this.scene.fog;
    fog.color.setRGB(state.fogColor[0], state.fogColor[1], state.fogColor[2]);
    fog.density = state.fogDensity;

    this.dome.position.copy(camera.position);

    // PMREM environment refresh: throttled by time, weather and quality so reflective
    // surfaces always match the visible sky without running extra passes every frame.
    const envInfo = this._envInfo;
    envInfo.time = this.envTime;
    envInfo.overcast = this.envOvercast;
    envInfo.cloudCoverage = this.envCoverage;
    envInfo.quality = this.envQuality;
    const force = this.forceEnvRefresh === true;
    const refresh = environmentNeedsRefresh(envInfo, state, this.qualityPreset, {
      force,
      cooldown: this.envCooldown,
    });
    if (refresh) this.refreshEnvironment();
    this.scene.environmentIntensity = Tx(0.8, 0.48, this.night) * state.environmentScale;
  }

  diagnostics() {
    const u = this.uniforms;
    return {
      quality: this.quality,
      phase: this.state.phase,
      sunElevation: this.state.elevation,
      daylight: u.uDaylight.value,
      moonDirection: this.moonDir.toArray(),
      overcast: this.state.overcast,
      cloudCoverage: this.state.cloudCoverage,
      cloudThreshold: this.state.cloudThreshold,
      cloudLayers: u.uCloudLayers.value,
      cloudOctaves: u.uCloudOctaves.value,
      cirrusOctaves: u.uCirrusOctaves.value,
      stormOctaves: u.uStormOctaves.value,
      cloudSelfShadow: u.uCloudSelfShadow.value,
      turbidity: this.state.turbidity,
      rayleigh: this.state.rayleigh,
      haze: this.state.haze,
      fogDensity: this.scene.fog.density,
      fogColor: this.scene.fog.color.toArray(),
      environmentIntensity: this.scene.environmentIntensity,
      environmentRefreshes: this.envRefreshCount,
      environmentTime: this.envTime,
      environmentQuality: this.envQuality,
      environmentTargetWidth: this.envTarget?.width ?? 0,
      shadowSize: this.sun.castShadow ? this.sun.shadow.mapSize.x : 0,
      shadowCascades: this.shadows.diagnostics().cascadeCount,
      shadows: this.shadows.diagnostics(),
      daylightIntensity: this.state.sunIntensity,
      moonIntensity: this.state.moonIntensity,
      hemiIntensity: this.hemi.intensity,
    };
  }

  dispose() {
    this.scene.remove(this.dome, this.sun, this.hemi);
    this.shadows.dispose();
    this.envScene.remove(this.envMesh);
    this.envTarget?.dispose();
    this.envTarget = null;
    this.pmrem.dispose();
    this.dome.geometry.dispose();
    this.material.dispose();
  }
};
export var hO = `bayside-island-garage`;
export var gO = `save`;
export function _O(e) {
  return new Promise((t, n) => {
    ((e.onsuccess = () => t(e.result)), (e.onerror = () => n(e.error)));
  });
}
