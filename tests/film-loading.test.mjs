import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import {
  FILM_DURATION,
  FILM_FADE_SECONDS,
  FILM_SCENES,
  getFilmDiagnostics,
  getFilmFrame,
} from '../src/loading/filmTimeline.js';
import { createLoadingScreen } from '../src/loading/loadingScreen.js';

const publicRoot = new URL('../public/', import.meta.url);

function jpegDimensions(bytes) {
  let offset = 2;
  while (offset + 9 < bytes.length) {
    if (bytes[offset] !== 0xff) {
      offset += 1;
      continue;
    }
    const marker = bytes[offset + 1];
    if (marker === 0xd8 || marker === 0xd9) {
      offset += 2;
      continue;
    }
    const length = (bytes[offset + 2] << 8) | bytes[offset + 3];
    const isStartOfFrame = marker >= 0xc0 && marker <= 0xcf && ![0xc4, 0xc8, 0xcc].includes(marker);
    if (isStartOfFrame) {
      const height = (bytes[offset + 5] << 8) | bytes[offset + 6];
      const width = (bytes[offset + 7] << 8) | bytes[offset + 8];
      return { width, height };
    }
    offset += 2 + length;
  }
  return null;
}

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

test('photorealistic loading film exposes four distinct high-resolution original stills', async () => {
  assert.equal(FILM_SCENES.length, 4);
  assert.equal(new Set(FILM_SCENES.map((scene) => scene.id)).size, 4);
  assert.equal(new Set(FILM_SCENES.map((scene) => scene.src)).size, 4);
  for (const scene of FILM_SCENES) {
    assert.match(scene.src, /^\.\/assets\/cinematic\/film\/\d\d-[a-z-]+\.jpg$/);
    assert.ok(scene.name.length > 3, 'every still has a film title');
    assert.ok(scene.caption.length > 16, 'every still has a film caption');
    assert.match(scene.accent, /^#[0-9a-f]{6}$/i);
    assert.ok(scene.duration >= 5);
    assert.ok(Math.abs(scene.pan.x) > 0.5, 'each still drifts like a moving film camera');
    const bytes = await readFile(new URL(scene.src.replace('./', ''), publicRoot));
    assert.ok(bytes.length > 300_000, `${scene.id} must be a high-resolution still`);
    assert.deepEqual([...bytes.subarray(0, 2)], [0xff, 0xd8], `${scene.id} must be a real JPEG`);
    const size = jpegDimensions(bytes);
    assert.ok(size && size.width >= 2000 && size.height >= 1000,
      `${scene.id} should be at least 2000x1000 (got ${size?.width}x${size?.height})`);
  }
});

test('photorealistic film timeline loops and crossfades without a motion jump at the cut', () => {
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
    'incoming camera drift continues across the scene cut');
  assert.ok(Math.abs(justAfterCut.localTime - FILM_FADE_SECONDS) < 0.05);
  assert.equal(getFilmDiagnostics(first.duration + 1).scene, FILM_SCENES[1].id);
  assert.equal(getFilmDiagnostics(0).sceneCount, 4);
});

test('loading screen shows film captions and uses the photorealistic poster as fallback', () => {
  const root = fakeRootWithCaption();
  const screen = createLoadingScreen(root);
  screen.scene({
    id: 'neon-rain',
    name: 'Neon Rain',
    caption: 'Wet art-deco streets glow around the city robotaxi.',
  });
  assert.equal(root.elements.get('#loading-screen').dataset.scene, 'neon-rain');
  assert.equal(root.elements.get('#loading-caption').textContent, 'Neon Rain');
  assert.equal(root.elements.get('#loading-detail').textContent, 'Wet art-deco streets glow around the city robotaxi.');
  screen.fallback('Film frame failed');
  assert.equal(root.elements.get('#loading-screen').classList.values.has('is-fallback'), true);
  assert.equal(root.elements.get('#cinematic').hidden, false);
  assert.match(root.elements.get('#cinematic').style.backgroundImage, /assets\/cinematic\/film\/01-coast-boulevard\.jpg/);
  assert.equal(root.elements.get('#loading-detail').textContent, 'Film frame failed');
});

test('loading wires the independent film player and cinematic CSS treatment', async () => {
  const player = await readFile(new URL('../src/loading/filmCinematicPlayer.js', import.meta.url), 'utf8');
  assert.match(player, /dispose\(\)/);
  assert.match(player, /prefers-reduced-motion/);
  assert.match(player, /cinematic-still/);
  assert.doesNotMatch(player, /buildWorld|viceCity|viceInteriors|Game\.js/);

  const main = await readFile(new URL('../src/main.js', import.meta.url), 'utf8');
  assert.match(main, /startFilmCinematic/);
  assert.doesNotMatch(main, /startVideoCinematic/);

  const css = await readFile(new URL('../src/styles/loading.css', import.meta.url), 'utf8');
  assert.match(css, /\.cinematic-still/);
  assert.match(css, /film-grain/);
  assert.match(css, /prefers-reduced-motion/);
  assert.match(css, /box-shadow:inset 0 18px 0/);

  const html = await readFile(new URL('../index.html', import.meta.url), 'utf8');
  assert.match(html, /id="loading-caption"/);
  assert.match(html, /70MM/);
  assert.match(html, /rel="preload" as="image" href="\.\/assets\/cinematic\/film\/01-coast-boulevard\.jpg"/);
  assert.match(html, /<style>[\s\S]*#loading-screen\{[\s\S]*background:#04090f/);
});
