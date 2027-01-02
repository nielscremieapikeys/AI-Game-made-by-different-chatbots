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
    assert.ok(built.camera.fov >= 25 && built.camera.fov <= 60, 'cinematic perspective field of view');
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

test('3D story scenes use primitives only and contain the requested actions without media assets', async () => {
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
  assert.doesNotMatch(all, /\.(png|jpe?g|webp|gif|mp4|webm|mov|glb|gltf|hdr|exr)\b/i, 'scene code must not reference media files');
  assert.doesNotMatch(all, /new\s+Image\s*\(|createElement\(\s*['"]img['"]\s*\)|TextureLoader|CanvasTexture|getContext\(\s*['"]2d['"]/);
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
