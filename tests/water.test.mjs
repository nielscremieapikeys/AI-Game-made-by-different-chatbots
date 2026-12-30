import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, resolve } from 'node:path';
import {
  Color,
  DataTexture,
  PerspectiveCamera,
  Scene,
  Vector3,
  Vector4,
} from 'three';
import {
  DETAIL_WAVES,
  GRAVITY,
  MAX_FOAM_SOURCES,
  Ocean,
  SEABED_SIZE,
  VERTEX_WAVE_COUNT,
  WAVES,
  WATER_QUALITY,
  WIND_ANGLE,
  addFoamSource,
  buildSeabedData,
  createPierFoamSources,
  createPlanarReflection,
  createRefractionTarget,
  createSeabedTexture,
  createWaterGeometry,
  getWaterQuality,
  linearizeDepth,
  maxGerstnerCompression,
  mirrorView,
  oceanFragmentShader,
  oceanVertexShader,
  packFoamSources,
  sampleOceanSurface,
  sampleSeabedData,
  waveDamping,
  waterPassSize,
  waterRingRadii,
  waveParameters,
} from '../src/game/render/water/index.js';
import { EA, TA, bA, createWaterGeometry as legacyGeometry } from '../src/game/render/water.js';
import { xT } from '../src/game/ui/mapDrawing.js';

const here = dirname(fileURLToPath(import.meta.url));
const root = resolve(here, '..');
const read = (rel) => readFileSync(resolve(root, rel), 'utf8');

test('ocean geometry has dense near-field rings, a continuous horizon and upward-facing triangles', () => {
  const geometry = createWaterGeometry();
  const positions = geometry.getAttribute('position');
  const indices = geometry.getIndex();
  const radii = waterRingRadii();

  assert.equal(legacyGeometry, createWaterGeometry, 'legacy water.js export should point at the new builder');
  assert.ok(positions.count > 40000, 'near-field ocean needs enough vertices for short Gerstner waves');
  assert.ok(indices.count > 200000, 'the radial mesh stays connected');
  assert.equal(positions.count, radii.length * WATER_QUALITY.high.geometry.segments);
  assert.ok(radii[1] <= WATER_QUALITY.high.geometry.nearStep + 1e-6, 'first detailed ring starts near the player');
  assert.ok(Math.abs(radii[radii.length - 1] - 9000) < 1e-6, 'mesh reaches the horizon');
  for (let i = 2; i < 10; i++) {
    assert.ok(Math.abs(radii[i] - radii[i - 1] - 4) < 1e-6, 'near rings keep four-metre radial spacing');
  }
  for (let i = 1; i < radii.length; i++) assert.ok(radii[i] > radii[i - 1], 'ring radii strictly increase');

  // Check triangle winding on a sample of non-degenerate triangles (ring 0 is the centre fan).
  const segs = WATER_QUALITY.high.geometry.segments;
  let checked = 0;
  for (let tri = segs * 6; tri < indices.count && checked < 400; tri += 6 * 97) {
    const ia = indices.getX(tri);
    const ib = indices.getX(tri + 1);
    const ic = indices.getX(tri + 2);
    const ax = positions.getX(ia), az = positions.getZ(ia);
    const bx = positions.getX(ib), bz = positions.getZ(ib);
    const cx = positions.getX(ic), cz = positions.getZ(ic);
    const ny = (bz - az) * (cx - ax) - (bx - ax) * (cz - az);
    assert.ok(ny > 0, `triangle ${tri} must face +Y`);
    checked++;
  }
  assert.ok(checked > 50);
  geometry.dispose();
});

test('quality tiers scale geometry and limit off-screen passes', () => {
  const low = getWaterQuality('low');
  const medium = getWaterQuality('medium');
  const high = getWaterQuality('high');
  assert.equal(low.reflection, null);
  assert.equal(low.refraction, null);
  assert.ok(medium.reflection && medium.refraction);
  assert.ok(high.reflection && high.refraction);
  const counts = [low, medium, high].map((q) => createWaterGeometry(q.geometry).getAttribute('position').count);
  assert.ok(counts[0] < counts[1] && counts[1] < counts[2], 'vertex budget grows with quality');
  assert.ok(high.name === 'high' && low.name === 'low' && medium.name === 'medium');
  assert.ok(getWaterQuality('unknown').name === 'high', 'unknown tiers fall back to high');
  assert.ok(low.detail < medium.detail && medium.detail < high.detail);

  const drawing = { width: 1920, height: 1080 };
  for (const q of [low, medium, high]) {
    for (const pass of [q.reflection, q.refraction]) {
      const size = waterPassSize(drawing.width, drawing.height, pass);
      if (!pass) {
        assert.equal(size.width, 0);
        continue;
      }
      assert.ok(size.width >= 64 && size.width <= pass.maxWidth);
      assert.ok(Math.abs(size.width / size.height - 1920 / 1080) < 0.05, 'pass keeps aspect ratio');
    }
  }
});

test('Gerstner spectrum is physically bounded, deterministic and weather-aware', () => {
  assert.equal(WAVES.length, 8);
  assert.equal(VERTEX_WAVE_COUNT, 6);
  assert.equal(DETAIL_WAVES.length, 4);
  for (const w of WAVES) {
    assert.ok(w.wavelength > 0 && w.amplitude > 0 && w.steepness > 0);
    assert.ok(Math.abs(w.omega - Math.sqrt(GRAVITY * w.k)) < 1e-9, 'deep-water dispersion');
    assert.ok(Number.isFinite(w.dirX) && Number.isFinite(w.dirZ));
    assert.ok(Math.abs(Math.hypot(w.dirX, w.dirZ) - 1) < 1e-9);
  }
  const calm = waveParameters(0);
  const storm = waveParameters(1);
  assert.deepEqual(waveParameters(5), storm, 'storm input clamps to 1');
  assert.ok(storm.waveScale > calm.waveScale && storm.whitecap > calm.whitecap);
  assert.ok(maxGerstnerCompression(storm) < 1, 'Gerstner sum never folds over');
  assert.ok(maxGerstnerCompression(calm) < maxGerstnerCompression(storm));

  let worst = 0;
  let maxHeightCalm = 0;
  let maxHeightStorm = 0;
  for (let i = 0; i < 200; i++) {
    const x = -2750 + ((i * 7919) % 5500);
    const z = -2750 + ((i * 104729) % 5500);
    const time = i * 0.37;
    const calmSample = sampleOceanSurface(x, z, time, { waveScale: calm.waveScale, choppiness: calm.choppiness });
    const stormSample = sampleOceanSurface(x, z, time, { waveScale: storm.waveScale, choppiness: storm.choppiness });
    for (const s of [calmSample, stormSample]) {
      assert.ok(Number.isFinite(s.height) && Number.isFinite(s.x) && Number.isFinite(s.z));
      assert.ok(Number.isFinite(s.crest) && Number.isFinite(s.jacobian));
      assert.ok(Math.abs(Math.hypot(s.normal.x, s.normal.y, s.normal.z) - 1) < 1e-6);
      assert.ok(s.normal.y > 0, 'wave normal points up');
    }
    maxHeightCalm = Math.max(maxHeightCalm, Math.abs(calmSample.height));
    maxHeightStorm = Math.max(maxHeightStorm, Math.abs(stormSample.height));
    worst = Math.max(worst, Math.abs(calmSample.jacobian - 1));
  }
  assert.ok(maxHeightCalm > 0.2 && maxHeightCalm < 1.2, 'calm sea has gentle swell');
  assert.ok(maxHeightStorm > maxHeightCalm * 1.3, 'storm amplifies waves');
  assert.ok(worst > 0.001, 'waves are not flat');
  // Deterministic and periodic in time through the phase constants.
  assert.deepEqual(sampleOceanSurface(12, 34, 5, { waveScale: 1 }), sampleOceanSurface(12, 34, 5, { waveScale: 1 }));
  assert.ok(Math.abs(sampleOceanSurface(0, 0, 0).height) <= 1.05, 'origin height stays within the amplitude sum');
  assert.ok(WIND_ANGLE > 0);
  assert.ok(waveDamping(0) === 0 && waveDamping(10) === 1 && waveDamping(1.3) > 0.2);
});

test('seabed depth field preserves shoreline depth and stays finite', () => {
  const size = 256;
  const data = buildSeabedData(xT, size, 5600);
  assert.equal(data.length, size * size);
  for (let i = 0; i < data.length; i += 997) assert.ok(Number.isFinite(data[i]));

  const at = (x, z) => sampleSeabedData(data, size, 5600, x, z);
  assert.ok(at(0, 3000) < -15, 'open ocean is deep');
  assert.ok(Math.abs(at(0, 1300)) < 0.6, 'waterline stays near sea level');
  assert.ok(at(2600, 20) < -1 && at(2600, 20) > -8, 'Vice Coast harbour is shallow water');
  assert.ok(at(0, 0) >= 0, 'island interior is dry land');
  assert.equal(at(9000, 9000), -22, 'outside the world reads as deep ocean');
  assert.ok(Math.abs(at(-200, 1382) - xT(-200, 1382)) < 0.35, 'pier end keeps its seabed depth');

  // Water band accuracy against the exact terrain function.
  let maxWaterError = 0;
  for (let i = 0; i < 120; i++) {
    const x = -2750 + ((i * 3571) % 5500);
    const z = -2750 + ((i * 71237) % 5500);
    const exact = xT(x, z);
    if (exact > -14 && exact < 0.5) {
      maxWaterError = Math.max(maxWaterError, Math.abs(at(x, z) - exact));
    }
  }
  assert.ok(maxWaterError < 0.8, `water-band seabed error should stay small (got ${maxWaterError.toFixed(3)})`);

  const texture = createSeabedTexture(xT, { size: 32, worldSize: 5600 });
  assert.ok(texture instanceof DataTexture);
  assert.equal(texture.image.width, 32);
  assert.equal(texture.image.height, 32);
  texture.dispose();
  assert.equal(SEABED_SIZE, 1024);
});

test('foam emitters follow the pier and only the nearest are packed for the shader', () => {
  const sources = createPierFoamSources();
  assert.ok(sources.length > 40, 'pier pilings and deck edges produce many emitters');
  for (const s of sources) {
    assert.ok(Number.isFinite(s.x) && Number.isFinite(s.z));
    assert.ok(Math.abs(s.x + 200) <= 5, 'emitters sit around the Bayside Pier');
    assert.ok(s.z >= 1236 && s.z <= 1384);
    assert.ok(s.radius > 0 && s.strength > 0 && s.strength <= 1);
  }
  addFoamSource(sources, -260, 1340, 2, 0.8);
  assert.ok(sources.some((s) => s.x === -260 && s.z === 1340));
  const before = sources.length;
  addFoamSource(sources, Number.NaN, 0, 1, 1);
  assert.equal(sources.length, before, 'invalid emitters are ignored');

  const packed = new Float32Array(MAX_FOAM_SOURCES * 4);
  const count = packFoamSources(sources, -200, 1382, packed, MAX_FOAM_SOURCES, 320);
  assert.equal(count, MAX_FOAM_SOURCES);
  let previous = -1;
  for (let i = 0; i < count; i++) {
    const x = packed[i * 4], z = packed[i * 4 + 1];
    const d = Math.hypot(x + 200, z - 1382);
    assert.ok(d >= previous - 1e-9, 'nearest emitters come first');
    assert.ok(d <= 120, 'distant emitters are filtered');
    previous = d;
  }
  const farCount = packFoamSources(sources, 2700, 1200, packed, MAX_FOAM_SOURCES, 320);
  assert.equal(farCount, 0);
  assert.equal(packed[3], 0, 'unused slots are zeroed');
});

test('planar reflection mirrors the camera across sea level and clips below the surface', () => {
  const camera = new PerspectiveCamera(60, 16 / 9, 0.15, 6000);
  camera.position.set(3, 10, 20);
  camera.lookAt(0, 0, 0);
  camera.updateMatrixWorld();
  const view = mirrorView(camera, 0);
  assert.ok(Math.abs(view.position.x - 3) < 1e-9 && Math.abs(view.position.y + 10) < 1e-9 && Math.abs(view.position.z - 20) < 1e-9);
  assert.ok(view.up.y < 0, 'mirrored up vector flips vertically');
  assert.ok(view.target.y < 0, 'mirrored camera looks up from below the surface toward the reflected horizon');

  const reflection = createPlanarReflection({ planeY: 0 });
  assert.equal(reflection.update(camera), true, 'camera above water reflects');
  const matrix = reflection.textureMatrix;
  for (const e of matrix.elements) assert.ok(Number.isFinite(e), 'texture matrix must be finite');
  const point = new Vector4(0, 0, 0, 1).applyMatrix4(matrix);
  assert.ok(point.w > 0, 'water plane in front of the mirror camera projects with w > 0');
  const u = point.x / point.w;
  const v = point.y / point.w;
  assert.ok(u > -0.5 && u < 1.5 && v > -0.5 && v < 1.5, 'projected UV is on/near screen');
  const pm = reflection.camera.projectionMatrix.elements;
  for (const e of pm) assert.ok(Number.isFinite(e), 'oblique projection matrix stays finite');

  const underwater = new PerspectiveCamera();
  underwater.position.set(0, -0.5, 0);
  underwater.updateMatrixWorld();
  assert.equal(reflection.update(underwater), false, 'camera below sea level does not reflect');
  reflection.dispose();
});

test('refraction target helper linearises depth monotonically and owns a depth texture', () => {
  const near = 0.15, far = 6000;
  const nearZ = linearizeDepth(0, near, far);
  const midZ = linearizeDepth(0.5, near, far);
  const farZ = linearizeDepth(1, near, far);
  assert.ok(nearZ < midZ && midZ < farZ, 'depth increases with buffer value');
  for (const z of [nearZ, midZ, farZ]) assert.ok(Number.isFinite(z) && z > 0);
  assert.ok(Math.abs(nearZ - near) < 0.5);
  const target = createRefractionTarget();
  target.setSize(640, 360);
  assert.equal(target.target.width, 640);
  assert.equal(target.target.height, 360);
  assert.ok(target.depthTexture && target.depthTexture.isDepthTexture);
  target.dispose();
});

test('shaders share sky uniforms and guard all pow/divide operations', () => {
  assert.ok(oceanVertexShader.includes('VERTEX') === false);
  assert.ok(oceanVertexShader.includes('uSeabed') && oceanVertexShader.includes('uWaveScale'));
  assert.ok(oceanFragmentShader.includes('uSunDir'));
  assert.ok(oceanFragmentShader.includes('uZenith'));
  assert.ok(oceanFragmentShader.includes('uHorizon'));
  assert.ok(oceanFragmentShader.includes('uSunColor'));
  assert.ok(oceanFragmentShader.includes('uNight'));
  assert.ok(oceanFragmentShader.includes('uReflection') && oceanFragmentShader.includes('uRefraction'));
  assert.ok(oceanFragmentShader.includes('uFoamSources[16]'));
  assert.ok(oceanFragmentShader.includes('#include <tonemapping_fragment>'));
  assert.ok(oceanFragmentShader.includes('#include <colorspace_fragment>'));
  assert.ok(!/pow\(\s*0\.0/.test(oceanFragmentShader), 'no pow(0) NaN sources');
  const powBases = [];
  for (let i = 0; i < oceanFragmentShader.length; i++) {
    if (!oceanFragmentShader.startsWith('pow(', i)) continue;
    let depth = 0;
    const start = i + 4;
    let j = start;
    for (; j < oceanFragmentShader.length; j++) {
      const ch = oceanFragmentShader[j];
      if (ch === '(') depth++;
      else if (ch === ')') depth--;
      else if (ch === ',' && depth === 0) break;
    }
    powBases.push(oceanFragmentShader.slice(start, j));
  }
  assert.ok(powBases.length >= 4, 'shader should contain the expected pow calls');
  for (const base of powBases) {
    assert.ok(/max\(/.test(base) || /clamp\(/.test(base), `pow base must be guarded: ${base}`);
  }
  // Every uniform used by the shaders is provided by Ocean.
  const sky = {
    sunDir: new Vector3(0.3, 0.8, 0.2).normalize(),
    overcast: 0,
    flash: 0,
    uniforms: {
      uSunDir: { value: new Vector3(0.3, 0.8, 0.2).normalize() },
      uZenith: { value: new Color('#1f62bd') },
      uHorizon: { value: new Color('#b6d6f0') },
      uSunColor: { value: new Color('#fff4e0') },
      uNight: { value: 0 },
      uTime: { value: 0 },
    },
  };
  const ocean = new Ocean(new Scene(), sky, { quality: 'low' });
  for (const [name, source] of [['vertex', oceanVertexShader], ['fragment', oceanFragmentShader]]) {
    const declared = [...source.matchAll(/uniform\s+\w+\s+(\w+)(\[\d+\])?\s*;/g)].map((m) => m[1]);
    for (const uniform of new Set(declared)) {
      assert.ok(uniform in ocean.uniforms, `${name} uniform ${uniform} must be provided by Ocean`);
    }
  }
  ocean.dispose();
});

test('Ocean integrates with sky uniforms, weather, quality tiers and foam sources', () => {
  const scene = new Scene();
  const sunDir = new Vector3(0.35, 0.8, 0.25).normalize();
  const sky = {
    sunDir,
    overcast: 0,
    flash: 0,
    uniforms: {
      uSunDir: { value: new Vector3(0, 1, 0) },
      uZenith: { value: new Color('#1f62bd') },
      uHorizon: { value: new Color('#b6d6f0') },
      uSunColor: { value: new Color('#fff4e0') },
      uNight: { value: 0 },
      uTime: { value: 0 },
    },
  };
  const ocean = new Ocean(scene, sky, { quality: 'high', foamSources: createPierFoamSources() });
  assert.ok(scene.children.includes(ocean.mesh));
  assert.equal(ocean.uniforms.uSunDir, sky.uniforms.uSunDir, 'sky uniforms are shared by reference');
  assert.equal(ocean.material.transparent, true);
  assert.equal(ocean.material.premultipliedAlpha, true);
  assert.equal(ocean.material.depthWrite, false);
  assert.ok(ocean.mesh.renderOrder < 0, 'ocean renders before other transparent effects');
  assert.equal(ocean.info().quality, 'high');
  assert.equal(ocean.info().reflection.enabled, true);
  assert.equal(ocean.info().refraction.enabled, true);

  const camera = new PerspectiveCamera(60, 16 / 9, 0.15, 6000);
  camera.position.set(-197, 16, 1322);
  camera.lookAt(-200, 0, 1360);
  camera.updateMatrixWorld();
  const fog = { color: new Color('#9fb3c8'), density: 0.0006 };
  ocean.update(camera, fog, { dt: 0.05, rain: 0, quality: 'high' });
  assert.ok(Math.abs(ocean.time - 0.05) < 1e-9);
  assert.ok(Math.abs(ocean.uniforms.uWaveTime.value - 0.05) < 1e-9);
  assert.ok(ocean.uniforms.uWaveScale.value === 1);
  assert.equal(ocean.uniforms.uFogColor.value.getHex(), fog.color.getHex());
  assert.equal(ocean.uniforms.uFogDensity.value, 0.0006);
  assert.deepEqual(sky.uniforms.uSunDir.value.toArray(), sunDir.toArray());
  assert.ok(ocean.uniforms.uFoamCount.value === MAX_FOAM_SOURCES);
  for (const v of ocean.uniforms.uFoamSources.value) {
    for (const n of v.toArray()) assert.ok(Number.isFinite(n));
  }
  assert.equal(Math.abs(ocean.mesh.position.x % 4), 0);
  assert.equal(Math.abs(ocean.mesh.position.z % 4), 0);

  ocean.update(camera, fog, { dt: 0.05, rain: 1, flash: 0.7, quality: 'high' });
  assert.ok(ocean.uniforms.uWaveScale.value > 1.4, 'rain builds heavier seas');
  assert.equal(ocean.uniforms.uRain.value, 1);
  assert.equal(ocean.uniforms.uFlash.value, 0.7);
  const h = ocean.heightAt(-180, 1340);
  assert.ok(Number.isFinite(h));
  assert.ok(ocean.heightAt(-200, 1350) === 0 || Number.isFinite(ocean.heightAt(-200, 1350)));

  const highVerts = ocean.info().geometry.vertices;
  ocean.setQuality('low');
  assert.equal(ocean.info().quality, 'low');
  assert.equal(ocean.info().reflection.enabled, false);
  assert.equal(ocean.info().refraction.enabled, false);
  assert.ok(ocean.info().geometry.vertices < highVerts, 'low tier uses fewer vertices');
  assert.ok(ocean.uniforms.uDetail.value < 1);
  ocean.update(camera, fog, { dt: 0.016, rain: 0, quality: 'low' });
  assert.equal(ocean.uniforms.uHasReflection.value, 0, 'low tier never enables the reflection pass');
  ocean.addFoamSource(0, 0, 1, 1);
  ocean.setQuality('medium');
  assert.equal(ocean.info().quality, 'medium');
  assert.ok(ocean.info().geometry.vertices > ocean.info().geometry.vertices / 2);

  ocean.dispose();
  assert.ok(!scene.children.includes(ocean.mesh));
});

test('medium quality alternates off-screen passes while high renders both every frame', () => {
  const scene = new Scene();
  const sunDir = new Vector3(0.3, 0.8, 0.2).normalize();
  const sky = {
    sunDir,
    overcast: 0,
    flash: 0,
    uniforms: {
      uSunDir: { value: sunDir.clone() },
      uZenith: { value: new Color('#1f62bd') },
      uHorizon: { value: new Color('#b6d6f0') },
      uSunColor: { value: new Color('#fff4e0') },
      uNight: { value: 0 },
      uTime: { value: 0 },
    },
  };
  const ocean = new Ocean(scene, sky, { quality: 'medium' });
  const camera = new PerspectiveCamera(60, 16 / 9, 0.15, 6000);
  camera.position.set(-197, 16, 1322);
  camera.lookAt(-200, 0, 1360);
  camera.updateMatrixWorld();
  let renders = 0;
  const renderer = {
    shadowMap: { autoUpdate: true },
    getRenderTarget: () => null,
    setRenderTarget: () => {},
    render: () => {
      renders++;
    },
    getDrawingBufferSize: (v) => v.set(1280, 720),
  };

  ocean.prepare(renderer, scene, camera);
  assert.equal(renders, 2, 'first medium frame primes both passes');
  assert.equal(ocean.info().reflection.active, true);
  assert.equal(ocean.info().refraction.active, true);
  assert.ok(ocean.info().reflection.width >= 64 && ocean.info().reflection.width <= 960);
  ocean.prepare(renderer, scene, camera);
  assert.equal(renders, 3, 'medium alternates: one pass on the second frame');
  ocean.prepare(renderer, scene, camera);
  assert.equal(renders, 4, 'medium alternates: the other pass on the third frame');
  ocean.prepare(renderer, scene, camera);
  assert.equal(renders, 5);
  assert.equal(ocean.info().reflection.active, true, 'previous reflection stays bound between updates');
  assert.equal(ocean.info().refraction.active, true, 'previous refraction stays bound between updates');
  assert.equal(renderer.shadowMap.autoUpdate, true, 'shadow auto update is restored after passes');

  ocean.setQuality('high');
  ocean.prepare(renderer, scene, camera);
  assert.equal(renders, 7, 'high renders both passes every frame');
  ocean.prepare(renderer, scene, camera);
  assert.equal(renders, 9);
  ocean.setQuality('low');
  ocean.prepare(renderer, scene, camera);
  assert.equal(renders, 9, 'low renders no extra passes');
  assert.equal(ocean.uniforms.uHasReflection.value, 0);
  assert.equal(ocean.uniforms.uHasRefraction.value, 0);
  ocean.dispose();
});

test('world and game integrate the ocean module (legacy exports, passes and quality hook)', () => {
  const buildWorld = read('src/game/world/buildWorld.js');
  const game = read('src/game/game/Game.js');
  assert.ok(buildWorld.includes("import { EA, TA, createPierFoamSources } from '../render/water.js'"));
  assert.ok(buildWorld.includes('ocean: new TA(e, n, { foamSources: createPierFoamSources() })'));
  assert.ok(game.includes('this.world.ocean.update(l, this.scene.fog, {'));
  assert.ok(game.includes('this.world.ocean.prepare(this.renderer.gl, this.scene, l)'));
  assert.ok(game.includes('this.world?.ocean?.setQuality(t)'));
  assert.ok(game.indexOf('this.weather.reflect(this.renderer.gl, this.scene, l)') <
    game.indexOf('this.world.ocean.prepare(this.renderer.gl, this.scene, l)'), 'reflection previews precede ocean passes');
  assert.ok(game.indexOf('this.world.ocean.prepare(this.renderer.gl, this.scene, l)') <
    game.indexOf('this.renderer.render()'), 'ocean passes precede the main render');
  assert.ok(game.includes('renderOnce: () =>'), 'debug single-frame hook exists for headless water checks');
  assert.equal(EA, 0.04);
  assert.equal(TA, Ocean);
  const road = bA({ points: [[0, 0], [100, 0], [200, 40]], sidewalk: true, startHeight: 3, endHeight: 3 });
  assert.ok(road.points.length > 10);
  assert.equal(road.halfTotal, 9);
  for (const p of road.points) assert.ok(Number.isFinite(p.x) && Number.isFinite(p.y) && Number.isFinite(p.z));
});
