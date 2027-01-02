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
import { FILM_SCENE_DRAWERS, drawFilmScene } from '../src/loading/filmScenes.js';
import { FILM_REDUCED_FRAMES } from '../src/loading/filmCinematicPlayer.js';
import { createLoadingScreen } from '../src/loading/loadingScreen.js';

function mockContext() {
  const counts = new Map();
  const gradient = { addColorStop() {} };
  const bump = (name) => counts.set(name, (counts.get(name) ?? 0) + 1);
  const target = {};
  const ctx = new Proxy(target, {
    get(object, property) {
      if (property in object) return object[property];
      if (property === 'createLinearGradient' || property === 'createRadialGradient') {
        return () => {
          bump(property);
          return gradient;
        };
      }
      if (property === 'measureText') return () => ({ width: 12 });
      return () => bump(String(property));
    },
    set(object, property, value) {
      object[property] = value;
      return true;
    },
  });
  return { ctx, counts };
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

test('code-drawn loading film defines the four requested story scenes', () => {
  assert.equal(FILM_SCENES.length, 4);
  assert.deepEqual(
    FILM_SCENES.map((scene) => scene.id),
    ['cybercab-pickup', 'jewelry-getaway', 'park-ducks', 'casino-floor'],
  );
  assert.equal(new Set(FILM_SCENES.map((scene) => scene.name)).size, 4);
  assert.equal(FILM_DURATION, FILM_SCENES.length * FILM_SCENES[0].duration);
  for (const scene of FILM_SCENES) {
    assert.equal(typeof FILM_SCENE_DRAWERS[scene.id], 'function', `${scene.id} needs a live canvas drawer`);
    assert.ok(scene.name.length > 3, 'every scene has a film title');
    assert.ok(scene.caption.length > 24, 'every scene has a story caption');
    assert.match(scene.accent, /^#[0-9a-f]{6}$/i);
    assert.ok(scene.duration >= 8);
    assert.ok(Math.abs(scene.pan.x) > 0.5, 'each scene drifts like a moving film camera');
    assert.equal('src' in scene, false, 'scenes must not reference image or video files');
    const reduced = FILM_REDUCED_FRAMES[scene.id];
    assert.ok(reduced > 0.4 && reduced < 0.85, 'each scene has a meaningful static reduced-motion frame');
  }
});

test('every story scene draws animated frames from code at multiple moments', () => {
  for (const scene of FILM_SCENES) {
    const { ctx, counts } = mockContext();
    for (const progress of [0, 0.18, 0.42, 0.68, 0.9, 1]) {
      drawFilmScene(ctx, scene.id, { time: progress * scene.duration, progress });
    }
    const totalCalls = [...counts.values()].reduce((sum, value) => sum + value, 0);
    assert.ok(totalCalls > 900, `${scene.id} should draw rich layered frames (got ${totalCalls} draw calls)`);
    assert.ok(counts.get('fill') > 100, `${scene.id} should fill shapes`);
    assert.ok(counts.get('stroke') > 25, `${scene.id} should stroke outlines`);
    assert.ok(counts.get('save') > 30, `${scene.id} should use layered canvas state`);
  }
});

test('code-drawn story scenes contain the requested actions without media assets', async () => {
  const files = [
    '../src/loading/filmScenes.js',
    '../src/loading/scenes/sceneKit.js',
    '../src/loading/scenes/cybercabPickup.js',
    '../src/loading/scenes/jewelryGetaway.js',
    '../src/loading/scenes/parkPond.js',
    '../src/loading/scenes/casinoFloor.js',
  ];
  const sources = await Promise.all(files.map((file) => readFile(new URL(file, import.meta.url), 'utf8')));
  const all = sources.join('\n');
  assert.doesNotMatch(all, /\.(png|jpe?g|webp|gif|mp4|webm|mov)\b/i, 'scene code must not load image or video files');
  assert.doesNotMatch(all, /new\s+Image\s*\(|createElement\(\s*['"]img['"]\s*\)/);
  assert.match(all, /cybercab/i);
  assert.match(all, /JEWELERS/);
  assert.match(all, /drawDuck\(/);
  assert.match(all, /JACKPOT/);
  assert.match(all, /drawSlotMachine\(/);
  await assert.rejects(access(new URL('../public/assets/cinematic/film', import.meta.url)),
    'the old photo stills folder must be gone');
});

test('canvas film timeline loops and crossfades without a motion jump at the cut', () => {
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

test('loading screen shows story captions and the player uses canvas instead of media', async () => {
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
  assert.match(player, /createElement\('canvas'\)/);
  assert.match(player, /cinematic-canvas/);
  assert.match(player, /drawFilmScene/);
  assert.match(player, /dispose\(\)/);
  assert.match(player, /prefers-reduced-motion/);
  assert.doesNotMatch(player, /createElement\('img'\)|new Image|\.(jpe?g|png|webp|mp4|webm)['"]/i);
  assert.doesNotMatch(player, /buildWorld|viceCity|viceInteriors|Game\.js/);

  const main = await readFile(new URL('../src/main.js', import.meta.url), 'utf8');
  assert.match(main, /startFilmCinematic/);
  assert.doesNotMatch(main, /startVideoCinematic/);

  const css = await readFile(new URL('../src/styles/loading.css', import.meta.url), 'utf8');
  assert.match(css, /\.cinematic-canvas/);
  assert.match(css, /film-grain/);
  assert.match(css, /prefers-reduced-motion/);
  assert.match(css, /box-shadow:inset 0 18px 0/);

  const html = await readFile(new URL('../index.html', import.meta.url), 'utf8');
  assert.match(html, /id="loading-caption"/);
  assert.match(html, /Live code film/);
  assert.match(html, /Curb Pickup/);
  assert.match(html, /<style>[\s\S]*#loading-screen\{[\s\S]*background:#04090f/);
  assert.doesNotMatch(html, /assets\/cinematic\/film\//);
  assert.doesNotMatch(html, /rel="preload" as="image"/);
});
