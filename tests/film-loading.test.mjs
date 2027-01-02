import test from 'node:test';
import assert from 'node:assert/strict';
import { access, readFile } from 'node:fs/promises';
import {
  FILM_DURATION,
  FILM_FADE_SECONDS,
  FILM_SCENES,
  getFilmDiagnostics,
  getFilmFrame,
} from '../src/loading/filmTimeline.js';
import { FILM_SCENE_BUILDERS, buildFilmScene } from '../src/loading/filmScenes.js';
import { FILM_REDUCED_FRAMES } from '../src/loading/filmCinematicPlayer.js';
import { createLoadingScreen } from '../src/loading/loadingScreen.js';
import * as THREE from 'three';
import { CYBERCAB_DIMENSIONS, createFilmCybercab } from '../src/loading/scenes3d/cybercabAsset.js';
import { createPerson, setLeg } from '../src/loading/scenes3d/kit.js';

function fakeRootWithCaption() {
  const elements = new Map();
  const make = (id) => ({
    id,
    hidden: false,
    textContent: '',
    style: {},
    dataset: {},
    classList: { values: new Set(), add(value) { this.values.add(value); } },
  });
  for (const id of [
    '#loading-screen', '#cinematic', '#loading-phase', '#loading-caption',
    '#loading-detail', '#loading-percent', '#loading-progress', '#loading-retry',
  ]) {
    elements.set(id, make(id));
  }
  return {
    elements,
    querySelector(selector) { return elements.get(selector) ?? null; },
  };
}

function sceneStats(scene) {
  const geometryTypes = new Set();
  let meshes = 0;
  let lights = 0;
  scene.traverse((object) => {
    if (object.isMesh || object.isInstancedMesh) {
      meshes += 1;
      if (object.geometry) geometryTypes.add(object.geometry.type);
    }
    if (object.isLight) lights += 1;
  });
  return { meshes, lights, geometryTypes };
}

function worldSnapshot(scene) {
  scene.updateMatrixWorld(true);
  const points = [];
  scene.traverse((object) => {
    if (object.isMesh || object.isInstancedMesh) {
      const matrix = object.matrixWorld.elements;
      points.push(`${matrix[12].toFixed(2)},${matrix[13].toFixed(2)},${matrix[14].toFixed(2)}`);
    }
  });
  return points;
}

test('3D loading film defines four requested story scenes built as Three.js worlds', () => {
  assert.equal(FILM_SCENES.length, 4);
  assert.deepEqual(
    FILM_SCENES.map((scene) => scene.id),
    ['cybercab-pickup', 'jewelry-getaway', 'park-ducks', 'casino-floor'],
  );
  assert.equal(new Set(FILM_SCENES.map((scene) => scene.name)).size, 4);
  assert.equal(FILM_DURATION, FILM_SCENES.length * FILM_SCENES[0].duration);
  for (const scene of FILM_SCENES) {
    assert.equal(typeof FILM_SCENE_BUILDERS[scene.id], 'function', `${scene.id} needs a 3D scene builder`);
    assert.ok(scene.name.length > 3, 'every scene has a film title');
    assert.ok(scene.caption.length > 24, 'every scene has a story caption');
    assert.match(scene.accent, /^#[0-9a-f]{6}$/i);
    assert.ok(scene.duration >= 8);
    assert.ok(Math.abs(scene.pan.x) > 0.5, 'each scene drifts like a moving film camera');
    assert.equal('src' in scene, false, 'scenes must not reference image or video files');
    const reduced = FILM_REDUCED_FRAMES[scene.id];
    assert.ok(reduced > 0.4 && reduced < 0.85, 'each scene has a meaningful static reduced-motion frame');

    const built = buildFilmScene(scene.id);
    assert.equal(built.kind, '3d');
    assert.equal(built.scene.isScene, true, `${scene.id} must build a Three.js scene`);
    assert.equal(built.camera.isPerspectiveCamera, true, `${scene.id} needs a perspective 3D camera`);
    assert.equal(typeof built.update, 'function');
    // Telephoto lengths are allowed (the across-the-street pickup uses a long lens).
    assert.ok(built.camera.fov >= 10 && built.camera.fov <= 60, 'cinematic perspective field of view');
    const stats = sceneStats(built.scene);
    assert.ok(stats.meshes > 60, `${scene.id} should have a rich 3D set (got ${stats.meshes} meshes)`);
    assert.ok(stats.lights >= 1, `${scene.id} needs real lights`);
    for (const type of ['BoxGeometry', 'SphereGeometry', 'RoundedBoxGeometry']) {
      assert.ok(stats.geometryTypes.has(type), `${scene.id} should use ${type} primitives`);
    }
    assert.ok(built.camera.position.length() > 0);
  }
});

test('3D scenes animate geometry and camera in real perspective at multiple moments', () => {
  for (const scene of FILM_SCENES) {
    const built = buildFilmScene(scene.id);
    const positions = [];
    const cameraPositions = [];
    for (const progress of [0.05, 0.3, 0.6, 0.9]) {
      built.update({ time: progress * scene.duration, progress, aspect: 16 / 9 });
      positions.push(worldSnapshot(built.scene));
      cameraPositions.push(built.camera.position.toArray().map((value) => value.toFixed(2)).join(','));
    }
    let objectsThatMoved = 0;
    for (let index = 0; index < positions[0].length; index += 1) {
      if (positions[0][index] !== positions[3][index]) objectsThatMoved += 1;
    }
    assert.ok(objectsThatMoved > 0, `${scene.id} must animate 3D objects during the scene`);
    assert.ok(new Set(cameraPositions).size >= 2, `${scene.id} must move the 3D camera`);
    assert.ok(Math.abs(Number(cameraPositions[0].split(',')[2]) - Number(cameraPositions[3].split(',')[2])) > 0.01
      || Math.abs(Number(cameraPositions[0].split(',')[0]) - Number(cameraPositions[3].split(',')[0])) > 0.01,
      `${scene.id} camera drift must be visible`);

    // Narrow/portrait displays pull the camera back to keep the story in frame.
    built.update({ time: 0, progress: 0.5, aspect: 16 / 9 });
    const landscapeZ = built.camera.position.z;
    built.update({ time: 0, progress: 0.5, aspect: 9 / 16 });
    assert.ok(built.camera.position.z > landscapeZ + 1, `${scene.id} should frame the action on portrait screens`);
    assert.ok(Math.abs(built.camera.aspect - 9 / 16) < 1e-6);
  }
});

test('3D story scenes use primitives only and contain the requested actions without image or video assets', async () => {
  const files = [
    '../src/loading/filmScenes.js',
    '../src/loading/scenes3d/kit.js',
    '../src/loading/scenes3d/cybercabPickup.js',
    '../src/loading/scenes3d/jewelryGetaway.js',
    '../src/loading/scenes3d/parkPond.js',
    '../src/loading/scenes3d/casinoFloor.js',
  ];
  const sources = await Promise.all(files.map((file) => readFile(new URL(file, import.meta.url), 'utf8')));
  const all = sources.join('\n');
  assert.doesNotMatch(all, /\.(png|jpe?g|webp|gif|mp4|webm|mov|glb|gltf|hdr|exr)\b/i, 'scene code must not reference image or video files');
  assert.doesNotMatch(all, /new\s+Image\s*\(|createElement\(\s*['"]img['"]\s*\)|TextureLoader|CanvasTexture|getContext\(\s*['"]2d['"]/);
  const assetSource = await readFile(new URL('../src/loading/scenes3d/cybercabAsset.js', import.meta.url), 'utf8');
  assert.match(assetSource, /GLTFLoader/);
  assert.match(assetSource, /aurum_cab\.glb/, 'the film loads the same Cybercab GLB as the in-game robotaxi');
  assert.match(assetSource, /CYBERCAB_MODEL_URL = '\.\/assets\/cybercab\/models\/aurum_cab\.glb'/);
  assert.equal((assetSource.match(/loadAsync\(/g) || []).length, 1, 'only the one in-game Cybercab GLB is loaded');
  assert.doesNotMatch(assetSource, /\.(png|jpe?g|webp|gif|mp4|webm|mov|gltf|hdr|exr)\b/i);
  assert.match(all, /createFilmCybercab\(/);
  assert.match(all, /from 'three'/);
  assert.match(all, /RoundedBoxGeometry/);
  assert.match(all, /new THREE\.PerspectiveCamera/);
  assert.match(all, /createPerson\(/);
  assert.match(all, /addBlockText\(/);
  assert.match(all, /cybercab/i);
  assert.match(all, /JEWELERS/);
  assert.match(all, /JACKPOT/);
  assert.match(all, /createDuck/);
  assert.match(all, /createSlotMachine/);
  assert.match(all, /makeRain/);
  await assert.rejects(access(new URL('../public/assets/cinematic/film', import.meta.url)),
    'the old photo stills folder must be gone');
  await assert.rejects(access(new URL('../src/loading/scenes', import.meta.url)),
    'the old 2D canvas scene folder must be gone');
});

function fakeCybercabTemplate() {
  const root = new THREE.Group();
  root.name = 'Cybercab_Root';
  const gold = new THREE.MeshStandardMaterial({ name: 'M_Cybercab_GoldPaint' });
  const glass = new THREE.MeshStandardMaterial({ name: 'M_Cybercab_Glass', transparent: true, opacity: 0.58 });
  const front = new THREE.MeshStandardMaterial({ name: 'M_Cybercab_FrontLED', emissive: 0xffffff });
  const rear = new THREE.MeshStandardMaterial({ name: 'M_Cybercab_RearLED', emissive: 0xff1f3a });
  const addGroupMesh = (name, size, position, material) => {
    const group = new THREE.Group();
    group.name = name;
    group.position.set(...position);
    group.add(new THREE.Mesh(new THREE.BoxGeometry(...size), material));
    root.add(group);
    return group;
  };
  addGroupMesh('Cybercab_Body', [4.44, 1.06, 1.86], [0.02, 0.86, 0], gold);
  addGroupMesh('CabinGlass', [1.72, 0.3, 1.6], [0.2, 1.25, 0], glass);
  addGroupMesh('FrontLED', [0.04, 0.1, 1.2], [2.25, 0.76, 0], front);
  addGroupMesh('RearLED', [0.04, 0.1, 1.2], [-2.2, 0.76, 0], rear);
  // Same node names and axes as aurum_cab.glb: Door_L sits on source -Z.
  for (const [name, z] of [['Door_L', -0.872], ['Door_R', 0.872]]) {
    const door = new THREE.Group();
    door.name = name;
    door.position.set(0.91, 0.86, z);
    const side = Math.sign(z);
    const skin = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.86, 0.12), gold);
    skin.position.set(-0.76, -0.25, side * 0.02);
    const window = new THREE.Mesh(new THREE.BoxGeometry(1.2, 0.36, 0.1), glass);
    window.position.set(-0.76, 0.2, side * 0.05);
    door.add(skin, window);
    root.add(door);
  }
  for (const [name, x, z] of [
    ['Wheel_FL', 1.36, -0.815], ['Wheel_FR', 1.36, 0.815],
    ['Wheel_RL', -1.36, -0.815], ['Wheel_RR', -1.36, 0.815],
  ]) {
    addGroupMesh(name, [0.7, 0.7, 0.24], [x, 0.355, z], gold);
  }
  return root;
}

test('Curb Pickup uses the in-game Cybercab model, a roof-hinged door, a front-left quarter view and an animated sit-in from across the street', () => {
  assert.deepEqual(CYBERCAB_DIMENSIONS, { width: 1.95, height: 1.22, length: 4.5 });
  const template = fakeCybercabTemplate();
  const model = createFilmCybercab(template);
  assert.ok(model, 'the game Cybercab template must normalize');
  assert.equal(model.hasGameModel, true);
  assert.equal(model.wheels.length, 4);
  assert.equal(model.frontLights.length, 1);
  assert.equal(model.rearLights.length, 1);

  const bounds = new THREE.Box3().setFromObject(model.group);
  const size = bounds.getSize(new THREE.Vector3());
  assert.ok(Math.abs(size.x - 4.5) < 0.01, `Cybercab length should be 4.5 m, got ${size.x}`);
  assert.ok(Math.abs(size.y - 1.22) < 0.01, `Cybercab height should be 1.22 m, got ${size.y}`);
  assert.ok(Math.abs(size.z - 1.95) < 0.01, `Cybercab width should be 1.95 m, got ${size.z}`);
  assert.ok(Math.abs(bounds.min.y) < 0.01, 'Cybercab tyres must rest on the road at y=0');

  // The camera-side Door_L mesh is moved onto a roof-edge pivot for a gull-wing lift.
  const cameraDoor = model.doors.find((door) => door.name === 'Door_L');
  assert.ok(cameraDoor, 'Door_L must exist');
  const rawLeftDoor = model.group.getObjectByName('Door_L');
  assert.notEqual(rawLeftDoor, cameraDoor.node);
  assert.equal(rawLeftDoor.parent, cameraDoor.node);
  assert.ok(cameraDoor.node.position.y > 1, 'door hinge sits at the roof edge');
  assert.ok(cameraDoor.node.position.z > 0.6, 'Door_L is on the camera side of the car');
  const materials = new Set();
  model.group.traverse((node) => {
    if (!node.isMesh) return;
    for (const material of (Array.isArray(node.material) ? node.material : [node.material])) materials.add(material);
  });
  assert.ok([...materials].every((material) => material.userData.filmEnvironment === true),
    'only the Cybercab material clones receive the studio environment');

  // Hinged knee rig used by the sit-in animation.
  const rig = createPerson();
  setLeg(rig, 'right', { forward: 1.25, bend: 2.35 });
  assert.ok(Math.abs(rig.legR.rotation.x + 1.25) < 1e-6);
  assert.ok(Math.abs(rig.kneeR.rotation.x - 2.35) < 1e-6);
  assert.ok(rig.kneeL && rig.kneeR, 'both legs have knees');

  const built = buildFilmScene('cybercab-pickup');
  const rider = built.scene.getObjectByName('film-rider');
  const car = built.scene.getObjectByName('film-cybercab');
  assert.ok(rider && car, 'scene exposes the named car and rider groups');

  // The camera stands on the opposite pavement, further down the street ahead
  // of the car, and looks diagonally back at its front-left quarter.
  built.update({ time: 0.8, progress: 0.2, aspect: 16 / 9 });
  assert.ok(built.camera.position.z > 6, 'camera must sit on the opposite side of the street');
  assert.ok(built.camera.position.x > car.position.x + CYBERCAB_DIMENSIONS.length / 2 + 15,
    'camera must stand further down the street, ahead of the car nose');
  const view = built.camera.getWorldDirection(new THREE.Vector3());
  assert.ok(view.x < -0.75 && view.z < -0.25 && view.z > -0.75,
    'camera must look diagonally back at the car from across the street');
  assert.ok(rider.position.z < -5.5, 'rider waits on the far pavement');
  const waitingKnee = rider.getObjectByName('person-kneeR').rotation.x;
  assert.ok(Math.abs(waitingKnee) < 0.1, 'knees are straight while waiting');

  assert.equal(typeof built.attachCybercab, 'function');
  assert.equal(built.attachCybercab(template), true);
  assert.equal(built.hasInGameCybercab(), true);
  assert.equal(built.attachCybercab(template), false, 'the in-game Cybercab must attach only once');

  built.update({ time: 4.4, progress: 0.49, aspect: 16 / 9 });
  built.scene.updateMatrixWorld(true);
  const carCenter = new THREE.Box3().setFromObject(car).getCenter(new THREE.Vector3());
  assert.ok(carCenter.z < -3.5, 'car is parked on the far side of the street');
  assert.ok(built.camera.position.z - carCenter.z > 9, 'camera views the car from across the street');
  // Front-left quarter framing: the front face reads slightly wider on screen
  // than the receding camera-side flank.
  built.camera.updateMatrixWorld(true);
  const halfLength = CYBERCAB_DIMENSIONS.length / 2;
  const halfWidth = CYBERCAB_DIMENSIONS.width / 2;
  const projectX = (x, z) => new THREE.Vector3(x, 0.6, z).project(built.camera).x;
  const nearFront = projectX(car.position.x + halfLength, car.position.z + halfWidth);
  const farFront = projectX(car.position.x + halfLength, car.position.z - halfWidth);
  const rearNear = projectX(car.position.x - halfLength, car.position.z + halfWidth);
  const frontExtent = Math.abs(farFront - nearFront);
  const sideExtent = Math.abs(nearFront - rearNear);
  assert.ok(frontExtent > sideExtent * 1.05,
    `the front must read larger than the side (${frontExtent.toFixed(3)} vs ${sideExtent.toFixed(3)})`);
  const glbDoor = car.getObjectByName('Door_L');
  const doorPivot = glbDoor.parent;
  assert.ok(doorPivot.rotation.x < -1.5, 'camera-side door lifts open');
  const openDoor = new THREE.Box3().setFromObject(glbDoor);
  assert.ok(openDoor.max.y > 1.25, 'the open door rises above the roof');
  assert.ok(openDoor.max.z - carCenter.z > 1, 'the open door reaches outward toward the street');

  // Rider walks around the nose to the camera-side door, steps in and sits.
  built.update({ time: 3.2, progress: 0.52, aspect: 16 / 9 });
  assert.ok(rider.position.z > -3.3, 'rider walks around the front to the street-side door');
  built.update({ time: 6.5, progress: 0.72, aspect: 16 / 9 });
  assert.ok(rider.position.y < -0.1, 'rider lowers into the seat of the low cabin');
  assert.ok(rider.position.z < -3.6 && rider.position.z > -4.2, 'rider sits inside the car');
  const legR = rider.getObjectByName('person-legR');
  const kneeR = rider.getObjectByName('person-kneeR');
  assert.ok(legR.rotation.x < -1.1, 'thighs swing forward into the footwell');
  assert.ok(kneeR.rotation.x > 2.2, 'knees fold so the feet stay inside');

  const seatedX = rider.position.x;
  built.update({ time: 8.6, progress: 0.96, aspect: 16 / 9 });
  assert.equal(rider.visible, true, 'rider stays visible in the departing car');
  assert.ok(rider.position.x > seatedX + 2, 'seated rider travels with the departing car');
  assert.ok(car.position.x > 5, 'Cybercab drives off to the right');
  assert.ok(Math.abs(doorPivot.rotation.x) < 0.05, 'door closes before departure');
});

test('film timeline loops and crossfades without a motion jump at the cut', () => {
  assert.equal(getFilmFrame(0).scene.id, FILM_SCENES[0].id);
  assert.equal(getFilmFrame(0, { initial: true }).localTime, 0);
  assert.equal(getFilmFrame(FILM_DURATION).scene.id, FILM_SCENES[0].id);
  assert.equal(getFilmFrame(-1).scene.id, FILM_SCENES.at(-1).id);

  const first = FILM_SCENES[0];
  const transition = getFilmFrame(first.duration - 0.5);
  assert.equal(transition.transition.active, true);
  assert.ok(transition.transition.mix > 0 && transition.transition.mix < 1);
  assert.equal(transition.nextScene.id, FILM_SCENES[1].id);
  assert.ok(transition.nextLocalTime > 0);

  const justBeforeCut = getFilmFrame(first.duration - 0.01);
  const justAfterCut = getFilmFrame(first.duration + 0.01);
  assert.equal(justAfterCut.scene.id, FILM_SCENES[1].id);
  assert.equal(justAfterCut.transition.active, false);
  assert.ok(Math.abs(justBeforeCut.nextLocalTime - justAfterCut.localTime) < 0.05,
    'incoming scene animation continues across the scene cut');
  assert.ok(Math.abs(justAfterCut.localTime - FILM_FADE_SECONDS) < 0.05);
  assert.equal(getFilmDiagnostics(first.duration + 1).scene, FILM_SCENES[1].id);
  assert.equal(getFilmDiagnostics(0).sceneCount, 4);
});

test('loading screen shows captions and the film player uses WebGL 3D instead of 2D or media', async () => {
  const root = fakeRootWithCaption();
  const screen = createLoadingScreen(root);
  screen.scene({
    id: 'jewelry-getaway',
    name: 'Jewelry Heist',
    caption: 'A thief bursts out with a duffel bag and dives into the waiting getaway car.',
  });
  assert.equal(root.elements.get('#loading-screen').dataset.scene, 'jewelry-getaway');
  assert.equal(root.elements.get('#loading-caption').textContent, 'Jewelry Heist');
  assert.equal(root.elements.get('#loading-detail').textContent,
    'A thief bursts out with a duffel bag and dives into the waiting getaway car.');
  screen.fallback('Film unavailable');
  assert.equal(root.elements.get('#loading-screen').classList.values.has('is-fallback'), true);
  assert.equal(root.elements.get('#cinematic').hidden, false);
  assert.equal(root.elements.get('#loading-detail').textContent, 'Film unavailable');

  const player = await readFile(new URL('../src/loading/filmCinematicPlayer.js', import.meta.url), 'utf8');
  assert.match(player, /import \* as THREE from 'three'/);
  assert.match(player, /new THREE\.WebGLRenderer/);
  assert.match(player, /createElement\('canvas'\)/);
  assert.match(player, /cinematic-canvas/);
  assert.match(player, /buildFilmScene/);
  assert.match(player, /WebGLRenderTarget/);
  assert.match(player, /mixAmount/);
  assert.match(player, /dispose\(\)/);
  assert.match(player, /prefers-reduced-motion/);
  assert.match(player, /forceContextLoss/);
  assert.match(player, /PMREMGenerator/);
  assert.match(player, /loadCybercabTemplate/);
  assert.match(player, /applyEnvironment/);
  assert.match(player, /attachCybercab/);
  assert.match(player, /assets:\s*\{\s*cybercab:/);
  assert.doesNotMatch(player, /getContext\(\s*['"]2d['"]\s*\)|createElement\('img'\)|new Image|\.(jpe?g|png|webp|mp4|webm)['"]/i);
  assert.doesNotMatch(player, /buildWorld|viceCity|viceInteriors|Game\.js/);

  const main = await readFile(new URL('../src/main.js', import.meta.url), 'utf8');
  assert.match(main, /startFilmCinematic/);
  assert.match(main, /import\('\.\/loading\/filmCinematicPlayer\.js'\)/);
  assert.doesNotMatch(main, /startVideoCinematic/);

  const css = await readFile(new URL('../src/styles/loading.css', import.meta.url), 'utf8');
  assert.match(css, /\.cinematic-canvas/);
  assert.match(css, /film-grain/);
  assert.match(css, /prefers-reduced-motion/);
  assert.match(css, /box-shadow:inset 0 18px 0/);

  const html = await readFile(new URL('../index.html', import.meta.url), 'utf8');
  assert.match(html, /id="loading-caption"/);
  assert.match(html, /Live 3D code film/);
  assert.match(html, /Curb Pickup/);
  assert.match(html, /<style>[\s\S]*#loading-screen\{[\s\S]*background:#04090f/);
  assert.doesNotMatch(html, /assets\/cinematic\/film\//);
  assert.doesNotMatch(html, /rel="preload" as="image"/);
});
