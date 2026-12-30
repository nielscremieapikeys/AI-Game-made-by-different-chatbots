// BAYSIDE ocean system (Module 10).
// One camera-centred mesh, Gerstner waves, planar reflections, depth-aware refraction,
// seabed-driven colour/foam and weather/day-night integration.
import {
  Color,
  FrontSide,
  Matrix4,
  Mesh,
  ShaderMaterial,
  Vector2,
  Vector3,
  Vector4,
} from 'three';
import { a7 } from '../../world/layout.js';
import { xT } from '../../ui/mapDrawing.js';
import { createWaterGeometry } from './geometry.js';
import { getWaterQuality, waterPassSize } from './quality.js';
import { SEABED_SIZE, createSeabedTexture } from './seabed.js';
import { buildOceanShaders } from './shaders.js';
import { WAVES, sampleOceanSurface, waveDamping, waveParameters } from './waves.js';
import { createPlanarReflection } from './reflection.js';
import { createRefractionTarget } from './refraction.js';
import { MAX_FOAM_SOURCES, addFoamSource, packFoamSources } from './foam.js';

const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
const finiteOr = (v, fallback) => (Number.isFinite(v) ? v : fallback);

export class Ocean {
  /**
   * @param {import('three').Scene} scene
   * @param {{ uniforms?: Record<string, {value: unknown}>, sunDir?: Vector3, overcast?: number, flash?: number }} sky
   * @param {{ quality?: 'low'|'medium'|'high', seaLevel?: number, foamSources?: Array<{x:number,z:number,radius:number,strength:number}> }} [options]
   */
  constructor(scene, sky, options = {}) {
    this.scene = scene;
    this.sky = sky;
    this.planeY = finiteOr(options.seaLevel, 0);
    this.time = 0;
    this.rain = 0;
    this.storm = 0;
    this._lastTick = null;
    this.foamSources = [...(options.foamSources ?? [])];
    this._foamScratch = new Float32Array(MAX_FOAM_SOURCES * 4);
    this._size = new Vector2(1, 1);

    const sharedUniforms = sky?.uniforms ?? {};
    const seabedTexture = createSeabedTexture(xT, { size: SEABED_SIZE, worldSize: a7 });

    this.uniforms = {
      ...sharedUniforms,
      uWaveTime: { value: 0 },
      uWaveScale: { value: 1 },
      uChoppiness: { value: 1 },
      uWindAngle: { value: 0 },
      uRain: { value: 0 },
      uOvercast: { value: 0 },
      uFlash: { value: 0 },
      uMoonDir: sharedUniforms.uMoonDir ?? { value: new Vector3(0, -1, 0) },
      uSeabed: { value: seabedTexture },
      uWorldSize: { value: a7 },
      uSeabedSize: { value: SEABED_SIZE },
      uFogColor: { value: new Color(0xbfd8ee) },
      uFogDensity: { value: 3e-4 },
      uReflection: { value: null },
      uReflMatrix: { value: new Matrix4() },
      uHasReflection: { value: 0 },
      uRefraction: { value: null },
      uSceneDepth: { value: null },
      uHasRefraction: { value: 0 },
      uResolution: { value: new Vector2(1, 1) },
      uRefractionStrength: { value: 1 },
      uCameraNear: { value: 0.15 },
      uCameraFar: { value: 5000 },
      uFoamSources: {
        value: Array.from({ length: MAX_FOAM_SOURCES }, () => new Vector4(0, 0, 0, 0)),
      },
      uFoamCount: { value: 0 },
      uDetail: { value: 1 },
    };

    const { vertexShader, fragmentShader } = buildOceanShaders();
    this.material = new ShaderMaterial({
      name: 'BaysideOcean',
      uniforms: this.uniforms,
      vertexShader,
      fragmentShader,
      transparent: true,
      premultipliedAlpha: true,
      depthWrite: false,
      side: FrontSide,
    });

    const initial = getWaterQuality(options.quality ?? 'high');
    this._qualityKey = initial.name;
    this._geometryConfig = initial.geometry;
    this.quality = initial;
    this._passFrame = 0;
    this._passesPrimed = false;

    this.mesh = new Mesh(createWaterGeometry(initial.geometry), this.material);
    this.mesh.name = 'ocean';
    this.mesh.frustumCulled = false;
    this.mesh.renderOrder = -1; // before rain/glow transparent objects so they stay on top
    scene.add(this.mesh);

    this.uniforms.uDetail.value = initial.detail;
    this.uniforms.uRefractionStrength.value = initial.refraction ? 1 : 0;

    this.reflection = createPlanarReflection({ planeY: this.planeY });
    this.refraction = createRefractionTarget();

    this._syncSky();
  }

  setQuality(name) {
    const next = getWaterQuality(name);
    if (next.name === this._qualityKey) return this.quality;
    this._qualityKey = next.name;
    this.quality = next;
    this._passFrame = 0;
    this._passesPrimed = false;
    this.uniforms.uDetail.value = next.detail;
    this.uniforms.uRefractionStrength.value = next.refraction ? 1 : 0;
    if (this._geometryConfig !== next.geometry) {
      const geometry = createWaterGeometry(next.geometry);
      this.mesh.geometry.dispose();
      this.mesh.geometry = geometry;
      this._geometryConfig = next.geometry;
    }
    return this.quality;
  }

  addFoamSource(x, z, radius = 1.5, strength = 1) {
    return addFoamSource(this.foamSources, x, z, radius, strength);
  }

  setFoamSources(sources) {
    this.foamSources = [...sources];
  }

  _syncSky() {
    const shared = this.sky?.uniforms;
    if (!shared || !this.sky?.sunDir) return;
    if (shared.uSunDir?.value?.copy) shared.uSunDir.value.copy(this.sky.sunDir);
  }

  /**
   * Per-frame update. Pass dt/rain/quality from the game loop (the old update(camera, fog)
   * signature still works and uses a wall clock).
   */
  update(camera, fog, options = {}) {
    if (!camera) return;
    let dt = options.dt;
    if (Number.isFinite(dt)) {
      dt = clamp(dt, 0, 0.1);
      this._lastTick = null;
    } else {
      const now = (typeof performance !== 'undefined' ? performance.now() : Date.now()) * 0.001;
      dt = this._lastTick === null ? 0 : clamp(now - this._lastTick, 0, 0.1);
      this._lastTick = now;
    }
    this.time = (this.time + dt) % 3600;

    if (options.quality) this.setQuality(options.quality);

    const rawRain = finiteOr(options.rain, finiteOr(this.sky?.overcast, 0));
    this.rain = clamp(rawRain, 0, 1);
    this.storm = clamp(finiteOr(options.storm, this.rain), 0, 1);
    const params = waveParameters(this.storm);
    const waveScale = params.waveScale * clamp(finiteOr(options.waveScale, 1), 0.3, 2);

    this._syncSky();
    const u = this.uniforms;
    u.uWaveTime.value = this.time;
    u.uWaveScale.value = waveScale;
    u.uChoppiness.value = params.choppiness;
    u.uWindAngle.value = finiteOr(options.windAngle, 0);
    u.uRain.value = this.rain;
    u.uOvercast.value = clamp(finiteOr(options.overcast, finiteOr(this.sky?.overcast, this.rain)), 0, 1);
    u.uFlash.value = clamp(
      finiteOr(options.flash, finiteOr(this.sky?.flash, finiteOr(this.sky?.uniforms?.uFlash?.value, 0))),
      0,
      2,
    );
    if (Number.isFinite(camera.near)) u.uCameraNear.value = camera.near;
    if (Number.isFinite(camera.far)) u.uCameraFar.value = camera.far;

    if (fog) {
      if (fog.color && u.uFogColor.value.copy) u.uFogColor.value.copy(fog.color);
      if (Number.isFinite(fog.density)) u.uFogDensity.value = fog.density;
    }

    const snap = 4;
    this.mesh.position.set(
      Math.round(camera.position.x / snap) * snap,
      this.planeY,
      Math.round(camera.position.z / snap) * snap,
    );

    const count = packFoamSources(
      this.foamSources,
      camera.position.x,
      camera.position.z,
      this._foamScratch,
      MAX_FOAM_SOURCES,
      320,
    );
    u.uFoamCount.value = count;
    for (let i = 0; i < MAX_FOAM_SOURCES; i++) {
      const o = i * 4;
      u.uFoamSources.value[i].set(
        this._foamScratch[o],
        this._foamScratch[o + 1],
        this._foamScratch[o + 2],
        this._foamScratch[o + 3],
      );
    }
  }

  /**
   * Render the off-screen reflection and refraction passes. Call once per frame after
   * update() and before the main scene render. Disabled tiers skip both passes.
   */
  prepare(renderer, scene, camera) {
    if (!renderer || !scene || !camera) return;
    const u = this.uniforms;
    const size = renderer.getDrawingBufferSize(this._size);
    const width = Math.max(1, Math.floor(size.x));
    const height = Math.max(1, Math.floor(size.y));
    u.uResolution.value.set(width, height);
    if (Number.isFinite(camera.near)) u.uCameraNear.value = camera.near;
    if (Number.isFinite(camera.far)) u.uCameraFar.value = camera.far;

    const passes = this.quality;
    const cycle = passes.passCycle ?? 1;
    const phase = this._passFrame;
    // First frame after a quality change renders both passes; after that passCycle 2 alternates.
    const both = !this._passesPrimed || cycle <= 1;
    const runReflection = Boolean(passes.reflection) && (both || phase === 0);
    const runRefraction = Boolean(passes.refraction) && (both || phase === 1);

    if (!passes.reflection) {
      u.uHasReflection.value = 0;
      u.uReflection.value = null;
    } else if (runReflection) {
      const dims = waterPassSize(width, height, passes.reflection);
      this.reflection.setSize(dims.width, dims.height);
      const ok = this.reflection.render(renderer, scene, camera, [this.mesh]);
      u.uHasReflection.value = ok ? 1 : 0;
      u.uReflection.value = ok ? this.reflection.target.texture : null;
      if (ok) u.uReflMatrix.value.copy(this.reflection.textureMatrix);
    }

    if (!passes.refraction) {
      u.uHasRefraction.value = 0;
      u.uRefraction.value = null;
      u.uSceneDepth.value = null;
    } else if (runRefraction) {
      const dims = waterPassSize(width, height, passes.refraction);
      this.refraction.setSize(dims.width, dims.height);
      this.refraction.render(renderer, scene, camera, [this.mesh]);
      u.uHasRefraction.value = 1;
      u.uRefraction.value = this.refraction.target.texture;
      u.uSceneDepth.value = this.refraction.depthTexture;
    }

    if (passes.reflection || passes.refraction) {
      if (both) this._passesPrimed = true;
      this._passFrame = cycle > 1 ? (phase + 1) % cycle : 0;
    }
  }

  /** CPU wave height at a world position (useful for floating objects and tests). */
  heightAt(x, z) {
    const depth = -xT(x, z);
    if (depth <= 0.02) return 0;
    const sample = sampleOceanSurface(x, z, this.time, {
      waveScale: this.uniforms.uWaveScale.value,
      choppiness: this.uniforms.uChoppiness.value,
      damping: waveDamping(depth),
      maxWaves: 6,
    });
    return sample.height;
  }

  info() {
    const u = this.uniforms;
    const geometry = this.mesh.geometry;
    const index = geometry.getIndex();
    return {
      quality: this.quality.name,
      time: this.time,
      rain: this.rain,
      waveScale: u.uWaveScale.value,
      waveCount: WAVES.length,
      foamSources: this.foamSources.length,
      activeFoamSources: u.uFoamCount.value,
      reflection: {
        enabled: Boolean(this.quality.reflection),
        active: u.uHasReflection.value > 0.5,
        width: this.reflection.target.width,
        height: this.reflection.target.height,
      },
      refraction: {
        enabled: Boolean(this.quality.refraction),
        active: u.uHasRefraction.value > 0.5,
        width: this.refraction.target.width,
        height: this.refraction.target.height,
      },
      geometry: {
        vertices: geometry.getAttribute('position').count,
        triangles: index ? index.count / 3 : 0,
      },
    };
  }

  dispose() {
    this.scene.remove(this.mesh);
    this.mesh.geometry.dispose();
    this.material.dispose();
    this.uniforms.uSeabed.value.dispose();
    this.reflection.dispose();
    this.refraction.dispose();
  }
}

export { WAVES };
