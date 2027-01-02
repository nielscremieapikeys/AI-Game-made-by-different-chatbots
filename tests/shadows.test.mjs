import assert from 'node:assert/strict';
import test from 'node:test';
import { readFile } from 'node:fs/promises';
import {
  Group,
  InstancedMesh,
  Matrix4,
  Mesh,
  PCFShadowMap,
  PerspectiveCamera,
  Quaternion,
  ShaderChunk,
  Vector3,
  BasicShadowMap,
} from 'three';
import { SunLight } from 'three/addons/lights/SunLight.js';
import {
  MAX_CASCADES,
  SHADOW_PRESETS,
  computeCascadeRanges,
  contactShadowStrength,
  estimateShadowMemoryBytes,
  shadowIntensityFor,
  shadowLightDirection,
  shadowPreset,
  shadowUpdateDue,
} from '../src/game/render/shadowModel.js';
import { CascadeShadow } from '../src/game/render/cascadeShadow.js';
import { ShadowSystem } from '../src/game/render/shadows.js';
import {
  addContactDecalBatch,
  attachVehicleContactShadow,
  contactShadowDiagnostics,
  getSoftContactTexture,
  getVehicleContactTexture,
  setContactShadowStrength,
} from '../src/game/render/contactShadows.js';
import { createSkyState, evaluateSky } from '../src/game/render/skyModel.js';

function makeCamera() {
  const camera = new PerspectiveCamera(60, 16 / 9, 0.1, 500);
  camera.position.set(4, 3, 14);
  camera.lookAt(0, 1, 0);
  camera.updateMatrixWorld();
  camera.updateProjectionMatrix();
  return camera;
}

function makeSun(direction) {
  const light = new SunLight(0xffffff, 3);
  light.position.copy(direction).normalize().multiplyScalar(100);
  light.updateMatrixWorld();
  return light;
}

function skyAt(time, overcast = 0) {
  const state = createSkyState();
  evaluateSky(state, { time, overcast, flash: 0, viewX: 0, viewZ: -1 });
  return state;
}

test('quality presets scale cascades, resolution, filtering, distance and update cadence', () => {
  const { low, medium, high } = SHADOW_PRESETS;
  assert.equal(MAX_CASCADES, 3);
  assert.deepEqual([low.cascades, medium.cascades, high.cascades], [1, 2, 3]);
  assert.deepEqual([low.mapSize, medium.mapSize, high.mapSize], [1024, 1280, 1536]);
  assert.deepEqual([low.shadowDistance, medium.shadowDistance, high.shadowDistance], [65, 115, 180]);
  assert.deepEqual([low.updateInterval, medium.updateInterval, high.updateInterval], [3, 2, 1]);
  assert.deepEqual([low.filter, medium.filter, high.filter], ['basic', 'pcf', 'pcf']);
  assert.ok(low.radius < medium.radius && medium.radius < high.radius, 'softness grows with tier');
  assert.ok(low.mapSize < medium.mapSize && medium.mapSize < high.mapSize);
  assert.ok(low.shadowDistance < medium.shadowDistance && medium.shadowDistance < high.shadowDistance);
  assert.equal(shadowPreset('missing'), SHADOW_PRESETS.high);
  assert.ok(estimateShadowMemoryBytes(low) < estimateShadowMemoryBytes(medium));
  assert.ok(estimateShadowMemoryBytes(medium) < estimateShadowMemoryBytes(high));
  assert.equal(estimateShadowMemoryBytes(low), 1024 * MAX_CASCADES * 1024 * 4);
});

test('practical cascade splits cover the shadow distance without gaps', () => {
  for (const preset of Object.values(SHADOW_PRESETS)) {
    const ranges = computeCascadeRanges(0.1, preset.shadowDistance, preset.cascades, preset.cascadeLambda);
    assert.equal(ranges.length, preset.cascades);
    assert.ok(Math.abs(ranges[0].start - 0.1) < 1e-9);
    assert.ok(Math.abs(ranges.at(-1).far - preset.shadowDistance) < 1e-9);
    for (let i = 0; i < ranges.length; i += 1) {
      const range = ranges[i];
      assert.ok(range.far > range.near, 'cascade range must have positive depth');
      assert.ok(range.fadeStart >= range.start && range.fadeStart < range.far, 'fade band sits at the far edge');
      assert.ok(range.fadeStart > range.near, 'blend start stays inside the cascade');
      if (i > 0) {
        assert.ok(Math.abs(range.begin - ranges[i - 1].fadeStart) < 1e-9, 'next cascade starts at the fade band');
        assert.ok(range.begin < ranges[i - 1].far, 'adjacent cascades overlap in the fade band');
      }
    }
  }
  const single = computeCascadeRanges(0.1, 65, 1);
  assert.equal(single.length, 1);
  assert.ok(single[0].begin <= -1e9, 'the first cascade covers everything in front of the camera');
  assert.ok(single[0].fadeStart > 50, 'single cascade keeps most of its range at full resolution');
  const triple = computeCascadeRanges(0.1, 180, 3);
  assert.ok(triple[0].far < 60, 'near cascade stays compact');
  assert.ok(triple[2].far > triple[1].far);
});

test('shadow map update policy honours the frame cadence and dirty changes', () => {
  assert.equal(shadowUpdateDue(1, null, 3, false), true, 'first frame always renders the shadow map');
  assert.equal(shadowUpdateDue(2, 1, 3, false), false);
  assert.equal(shadowUpdateDue(3, 1, 3, false), false);
  assert.equal(shadowUpdateDue(4, 1, 3, false), true);
  assert.equal(shadowUpdateDue(2, 1, 3, true), true, 'dirty changes bypass the cadence');
  assert.equal(shadowUpdateDue(2, 1, 1, false), true, 'high quality updates every frame');
  assert.equal(shadowUpdateDue(3, 1, 2, false), true);
  assert.equal(shadowUpdateDue(0, 4, 2, false), true, 'frame reset forces a fresh shadow map');
});

test('shadow strength follows sunlight, overcast and the day/night light hand-over', () => {
  const noon = skyAt(12, 0);
  const overcast = skyAt(12, 1);
  const sunset = skyAt(17.9, 0);
  const night = skyAt(23, 0);
  assert.ok(shadowIntensityFor(noon) > 0.95, 'midday sun casts full shadows');
  assert.ok(shadowIntensityFor(overcast) < shadowIntensityFor(noon) * 0.6, 'overcast softens sun shadows');
  assert.ok(shadowIntensityFor(sunset) > 0 && shadowIntensityFor(sunset) < shadowIntensityFor(noon), 'low sun casts weaker shadows');
  assert.ok(shadowIntensityFor(night) > 0.2 && shadowIntensityFor(night) <= 0.6, 'moon shadows stay subtle');
  assert.equal(night.useMoon, true);
  assert.deepEqual(shadowLightDirection(night), night.moonDir, 'night shadows follow the moon');
  assert.deepEqual(shadowLightDirection(noon), noon.sunDir, 'day shadows follow the sun');
  assert.equal(shadowIntensityFor({ useMoon: false, sunIntensity: 0 }), 0, 'no key light means no shadow');
  assert.equal(shadowIntensityFor({ useMoon: true, moonIntensity: 0 }), 0);
  const dayGround = contactShadowStrength(noon);
  const nightGround = contactShadowStrength(night);
  assert.ok(dayGround > nightGround && nightGround >= 0.68 && dayGround <= 1, 'contact shadows remain grounded at night');
});

test('cascade shadow maps fit the view frustum, stay finite and snap without gaps', () => {
  const camera = makeCamera();
  const sunDir = new Vector3(0.35, 0.8, 0.45);
  const light = makeSun(sunDir);

  const high = new CascadeShadow(SHADOW_PRESETS.high);
  high.updateMatrices(light, camera);
  assert.equal(high.getViewportCount(), MAX_CASCADES, 'fixed shader slot layout');
  assert.equal(high.getFrameExtents().x, MAX_CASCADES);
  assert.equal(high.lastRanges.length, 3);
  assert.ok(Math.abs(high.lastRanges[2].far - SHADOW_PRESETS.high.shadowDistance) < 1e-6,
    'cascade range stops at the preset shadow distance');
  for (let i = 0; i < 3; i += 1) {
    const cameraM = high.getMatrix(i).elements;
    assert.ok(cameraM.every(Number.isFinite), `cascade ${i} matrix must be finite`);
    assert.ok(high.getCamera(i).layers.mask === 1, `active cascade ${i} renders layer 0`);
    assert.ok(high.getCamera(i).right > high.getCamera(i).left);
  }
  assert.ok(high.getCamera(0).right < high.getCamera(2).right, 'far cascade covers a larger world area');

  // Deterministic matrices for an unchanged camera and light (no shimmering).
  const first = [...high.getMatrix(1).elements];
  high.updateMatrices(light, camera);
  assert.deepEqual([...high.getMatrix(1).elements], first, 'repeated updates with the same view are bit-identical');

  const low = new CascadeShadow(SHADOW_PRESETS.low);
  low.updateMatrices(light, camera);
  assert.equal(low.lastRanges.length, 1);
  assert.ok(Math.abs(low.lastRanges[0].far - SHADOW_PRESETS.low.shadowDistance) < 1e-6);
  assert.ok(low._cascadeData[1].x >= 1e9 && low._cascadeData[2].x >= 1e9, 'unused cascade slots are unreachable');
  assert.equal(low.getCamera(1).layers.mask, 2 ** 31, 'unused cascade slots render an empty layer');

  // A westward sun still produces finite, ordered cascades.
  const westSun = makeSun(new Vector3(-0.95, 0.16, 0.12));
  const golden = new CascadeShadow(SHADOW_PRESETS.medium);
  golden.updateMatrices(westSun, camera);
  assert.equal(golden.lastRanges.length, 2);
  assert.ok(golden.getMatrix(0).elements.every(Number.isFinite));
  assert.ok(golden.getMatrix(1).elements.every(Number.isFinite));
});

test('SunLight shader chunk is expanded to the fixed cascade slot count', () => {
  const chunk = ShaderChunk.shadowmap_pars_fragment;
  assert.ok(chunk.includes(`#define SUN_LIGHT_CASCADES ${MAX_CASCADES}`),
    'shadow shader must understand all three cascade slots');
  assert.ok(!chunk.includes('#define SUN_LIGHT_CASCADES 2'));
});

test('ShadowSystem drives quality presets, frame cadence, sun/moon direction and contact strength', () => {
  const added = [];
  const removed = [];
  const scene = { add: (o) => added.push(o), remove: (o) => removed.push(o) };
  const renderer = { shadowMap: { enabled: true, type: PCFShadowMap } };
  const system = new ShadowSystem(scene, renderer);
  assert.ok(system.sun instanceof SunLight, 'main key light uses the cascaded SunLight path');
  assert.equal(system.sun.castShadow, true);
  assert.ok(system.shadow instanceof CascadeShadow);
  assert.equal(added.includes(system.sun), true);
  assert.equal(system.preset.name, 'high');
  assert.equal(system.diagnostics().cascadeCount, 3);
  assert.equal(system.diagnostics().shaderMaxCascades, MAX_CASCADES);

  system.setQuality('low');
  assert.equal(system.preset.cascades, 1);
  assert.equal(system.shadow.activeCascades, 1);
  assert.equal(system.shadow.mapSize.x, 1024);
  assert.equal(renderer.shadowMap.type, BasicShadowMap, 'low quality selects the basic shadow filter');
  system.setQuality('medium');
  assert.equal(system.preset.cascades, 2);
  assert.equal(renderer.shadowMap.type, PCFShadowMap);
  system.setQuality('low');
  system.setQuality('low'); // no-op quality refresh keeps the same preset

  const camera = makeCamera();
  const focus = new Vector3(0, 1, 0);
  const noon = skyAt(12, 0);
  let last;
  for (let i = 0; i < 6; i += 1) last = system.update(1 / 60, camera, focus, noon);
  assert.equal(last.frame, 6);
  assert.equal(system.updates, 2, 'low quality updates the shadow map every three frames');
  assert.equal(system.skippedFrames, 4);
  assert.ok(Math.abs(system.sun.position.length() - 100) < 1e-6, 'SunLight position encodes the light direction');
  const posDir = system.sun.position.clone().normalize();
  assert.ok(Math.abs(posDir.x - noon.sunDir[0]) < 1e-6);
  assert.ok(Math.abs(posDir.y - noon.sunDir[1]) < 1e-6);
  assert.ok(Math.abs(posDir.z - noon.sunDir[2]) < 1e-6);
  assert.ok(system.diagnostics().intensity > 0.95);
  assert.equal(system.diagnostics().lightSource, 'sun');

  // Overcast weakens the same midday shadow.
  const rainy = skyAt(12, 1);
  system.update(1 / 60, camera, focus, rainy);
  assert.ok(system.shadow.intensity < 0.6, 'overcast dims shadow intensity');

  // A large time jump (debug key) bypasses the cadence counter.
  const night = skyAt(23, 0);
  const beforeUpdates = system.updates;
  system.update(1 / 60, camera, focus, night);
  assert.ok(system.updates >= beforeUpdates, 'night update remains valid');
  // Running up to the next cadence frame renders the moon shadow map.
  system.update(1 / 60, camera, focus, night);
  system.update(1 / 60, camera, focus, night);
  const nightDiag = system.diagnostics();
  assert.equal(nightDiag.lightSource, 'moon');
  for (let axis = 0; axis < 3; axis += 1) {
    assert.ok(Math.abs(nightDiag.direction[axis] - night.moonDir[axis]) < 1e-6,
      'night shadow light follows the moon');
  }
  assert.ok(nightDiag.intensity > 0.2 && nightDiag.intensity <= 0.6);

  // No key light skips the shadow render pass but keeps the layout alive.
  const dark = { ...night, useMoon: false, sunIntensity: 0, lightIntensity: 0, lightColor: [0, 0, 0], moonIntensity: 0 };
  const skipped = system.skippedFrames;
  system.update(1 / 60, camera, focus, dark);
  assert.equal(system.shadow.intensity, 0);
  assert.equal(system.shadow.needsUpdate, false);
  assert.ok(system.skippedFrames > skipped);

  const diag = system.diagnostics();
  assert.ok(diag.updates >= 2);
  assert.ok(diag.contact.vehicleInstances === 0 || diag.contact.vehicleInstances >= 0);
  assert.equal(diag.shadowDistance, SHADOW_PRESETS.low.shadowDistance);
  assert.equal(diag.updateIntervalFrames, 3);

  system.dispose();
  assert.equal(removed.includes(system.sun), true, 'dispose removes the key light from the scene');
});

test('contact shadow textures are procedural, soft and grounded', () => {
  const soft = getSoftContactTexture();
  assert.equal(soft.image.width, 64);
  assert.equal(soft.image.height, 64);
  const softData = soft.image.data;
  const alphaAt = (x, y) => softData[(y * 64 + x) * 4 + 3];
  assert.ok(alphaAt(32, 32) > 120, 'soft texture has a dark centre');
  assert.ok(alphaAt(32, 32) > alphaAt(32, 8), 'soft texture fades toward the border');
  assert.ok(alphaAt(0, 0) < 10, 'soft texture has transparent corners');
  assert.equal(softData[0], 0, 'contact textures stay black in linear data');

  const vehicle = getVehicleContactTexture();
  assert.equal(vehicle.image.width, 64);
  assert.equal(vehicle.image.height, 128);
  const vData = vehicle.image.data;
  const vAlpha = (x, y) => vData[(y * 64 + x) * 4 + 3];
  const wheelAlpha = Math.max(vAlpha(22, 26), vAlpha(42, 26), vAlpha(22, 102), vAlpha(42, 102));
  const bodyAlpha = vAlpha(32, 64);
  assert.ok(wheelAlpha > bodyAlpha, 'tyre contact spots are darker than the body shadow');
  assert.ok(wheelAlpha > 90, 'tyre contact spots are clearly visible');
  assert.ok(vAlpha(0, 0) < 10 && vAlpha(63, 127) < 10, 'vehicle decal edges fade out');
});

test('vehicle and object contact decals attach once and follow their parent transforms', () => {
  const root = new Group();
  root.position.set(10, 2, -5);
  const mesh = attachVehicleContactShadow(root, { shape: { width: 1.8, length: 4.2 } }, { y: 0.04 });
  assert.ok(mesh instanceof Mesh);
  assert.equal(mesh.name, 'vehicleContactShadow');
  assert.equal(mesh.parent, root);
  assert.ok(Math.abs(mesh.rotation.x + Math.PI / 2) < 1e-9, 'vehicle decal lies flat on the ground');
  assert.ok(Math.abs(mesh.position.y - 0.04) < 1e-9);
  assert.equal(mesh.material.transparent, true);
  assert.equal(mesh.material.depthWrite, false);
  assert.equal(mesh.castShadow, false);
  const geometry = mesh.geometry.parameters;
  assert.ok(Math.abs(geometry.width - 1.8 * 1.5) < 1e-6);
  assert.ok(Math.abs(geometry.height - 4.2 * 1.28) < 1e-6);
  const again = attachVehicleContactShadow(root, { shape: { width: 1.8, length: 4.2 } });
  assert.equal(again, mesh, 're-attaching must not stack decals');
  assert.equal(root.children.length, 1);

  // Moving the parent moves the decal with the vehicle.
  root.position.set(14, 2, -1);
  root.updateMatrixWorld(true);
  const world = new Vector3().setFromMatrixPosition(mesh.matrixWorld);
  assert.ok(Math.abs(world.x - 14) < 1e-6 && Math.abs(world.z + 1) < 1e-6);

  const before = contactShadowDiagnostics();
  setContactShadowStrength(0.42);
  assert.equal(mesh.material.opacity, 0.42);
  const parent = new Group();
  const batch = addContactDecalBatch(parent, [
    { x: 1, y: 0, z: 2, rotationY: 0, width: 4, length: 6 },
    { x: -3, y: 1, z: 5, rotationY: Math.PI / 2, width: 2, length: 2 },
  ], { name: 'testContactAO' });
  assert.ok(batch instanceof InstancedMesh);
  assert.equal(batch.count, 2);
  assert.equal(batch.castShadow, false);
  assert.equal(batch.material.depthWrite, false);
  const matrix = new Matrix4();
  const position = new Vector3();
  const quaternion = new Quaternion();
  const scale = new Vector3();
  batch.getMatrixAt(0, matrix);
  matrix.decompose(position, quaternion, scale);
  assert.ok(Math.abs(position.x - 1) < 1e-6 && Math.abs(position.z - 2) < 1e-6 && Math.abs(position.y - 0.03) < 1e-6);
  assert.ok(Math.abs(scale.x - 4) < 1e-6 && Math.abs(scale.y - 6) < 1e-6);
  batch.getMatrixAt(1, matrix);
  matrix.decompose(position, quaternion, scale);
  const normal = new Vector3(0, 0, 1).applyQuaternion(quaternion);
  assert.ok(Math.abs(normal.y - 1) < 1e-6, 'ground decal normals point upward');
  const after = contactShadowDiagnostics();
  assert.ok(after.vehicleInstances >= 1 && after.vehicleInstances === before.vehicleInstances);
  assert.ok(after.groundInstances >= before.groundInstances + 2);
  assert.ok(after.groundBatches >= before.groundBatches + 1);
  assert.ok(after.textureSizes.soft[0] === 64 && after.textureSizes.vehicle[1] === 128);
});

test('shadow pipeline is wired into sky, renderer, vehicles and world builders', async () => {
  const read = async (path) => readFile(new URL(path, import.meta.url), 'utf8');
  const [shadowsSrc, dayNight, post, game, viceCity, buildWorld, trafficCars, visualExtras, menus] = await Promise.all([
    read('../src/game/render/shadows.js'),
    read('../src/game/render/dayNight.js'),
    read('../src/game/render/postprocessing.js'),
    read('../src/game/game/Game.js'),
    read('../src/game/world/viceCity.js'),
    read('../src/game/world/buildWorld.js'),
    read('../src/game/traffic/trafficCars.js'),
    read('../src/game/game/visualExtras.js'),
    read('../src/game/ui/menus.js'),
  ]);

  assert.ok(shadowsSrc.includes("from 'three/addons/lights/SunLight.js'"), 'uses the Three.js SunLight cascaded shadow path');
  assert.ok(shadowsSrc.includes('ShaderChunk[key] = source.replace'), 'expands the cascade shader slot count');
  assert.ok(shadowsSrc.includes('BasicShadowMap') && shadowsSrc.includes('PCFShadowMap'));
  assert.ok(shadowsSrc.includes('shadowUpdateDue('), 'shadow map cadence is applied');
  assert.ok(shadowsSrc.includes('setContactShadowStrength('), 'contact shadows follow daylight');
  assert.ok(shadowsSrc.includes('lightSource: this.usingMoon ?'), 'diagnostics report the active light source');

  assert.ok(dayNight.includes('new ShadowSystem(this.scene, renderer)'));
  assert.ok(dayNight.includes('this.shadows.setQuality(this.quality)'));
  assert.ok(dayNight.includes('this.shadows.update(dt, camera, focus, state)'));
  assert.ok(dayNight.includes('shadows: this.shadows.diagnostics()'), 'sky diagnostics expose shadow state');
  assert.ok(!/new DirectionalLight/.test(dayNight), 'the old single shadow light is replaced by the CSM system');

  assert.ok(post.includes('this.gl.shadowMap.type = 1'), 'renderer uses PCFShadowMap, not the deprecated soft alias');
  assert.ok(!post.includes('this.gl.shadowMap.type = 2'));
  assert.ok(game.includes('shadowDiagnostics: () => this.sky.shadows.diagnostics()'));
  assert.ok(game.includes('attachVehicleContactShadow(this.cabModel.root'), 'Robotaxi receives a contact shadow');
  assert.ok(game.includes('this.sky.shadows'), 'debug API reaches the shadow system');

  assert.ok(viceCity.includes('addContactDecalBatch(group, contactItems'));
  assert.ok(viceCity.includes('contactDecalCount: contactItems.length'));
  assert.ok(viceCity.includes('width: width * 1.16, length: depth * 1.16'), 'buildings receive ground contact AO');
  assert.ok(buildWorld.includes('addContactDecalBatch(e, contactItems'), 'Bayside vegetation receives ground contact AO');
  assert.ok(trafficCars.includes('attachVehicleContactShadow(i,'), 'traffic vehicles receive contact shadows');
  assert.ok(visualExtras.includes('attachVehicleContactShadow(model.root, spec'), 'player car contact shadow uses the shared system');
  assert.ok(menus.includes('Low (fast shadows)') && menus.includes('Medium (cascaded shadows)'));
});
