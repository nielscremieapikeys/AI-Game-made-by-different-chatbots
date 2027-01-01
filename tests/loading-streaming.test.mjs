import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import {
  CINEMATIC_DURATION,
  CINEMATIC_SCENES,
  getCinematicFrame,
  getCinematicDiagnostics,
} from '../src/loading/cinematicTimeline.js';
import { loadGameplayModules, LOADING_STAGES } from '../src/loading/progressive.js';
import { createLoadingScreen } from '../src/loading/loadingScreen.js';
import { reportLoading, subscribeLoading } from '../src/loading/loadingBus.js';

function fakeNamespace(item) {
  const namespace = {};
  for (const name of item.names) {
    const [exported, local] = Array.isArray(name) ? name : [name, name];
    namespace[exported] = { id: item.id, local };
  }
  return namespace;
}

function fakeScreen() {
  const elements = new Map();
  const make = (id) => ({
    id,
    hidden: false,
    textContent: '',
    style: {},
    dataset: {},
    classList: { values: new Set(), add(value) { this.values.add(value); } },
  });
  for (const id of ['#loading-screen', '#cinematic', '#loading-phase', '#loading-detail', '#loading-percent', '#loading-progress', '#loading-retry']) {
    elements.set(id, make(id));
  }
  return {
    elements,
    querySelector(selector) { return elements.get(selector) ?? null; },
  };
}

test('cinematic timeline contains six distinct animated scenes and a seamless loop', () => {
  assert.equal(CINEMATIC_SCENES.length, 6);
  assert.equal(new Set(CINEMATIC_SCENES.map((scene) => scene.id)).size, 6);
  assert.ok(CINEMATIC_SCENES.every((scene) => scene.duration >= 10));
  assert.equal(getCinematicFrame(0).scene.id, 'island-arrival');
  assert.equal(getCinematicFrame(10).scene.id, 'city-life');
  assert.equal(getCinematicFrame(CINEMATIC_DURATION).scene.id, 'island-arrival');
  assert.equal(getCinematicFrame(-1).scene.id, 'island-finale');
  const transition = getCinematicFrame(9.5);
  assert.equal(transition.transition.active, true);
  assert.equal(transition.nextLocalTime, 0, 'incoming scene must not jump at the cut');
  assert.ok(transition.transition.mix > 0 && transition.transition.mix < 1);
  assert.deepEqual(getCinematicFrame(9.5), getCinematicFrame(9.5));
  assert.equal(getCinematicDiagnostics(20).scene, 'waterfront');
});

test('progressive loader maps every dependency and reports real loaded counts', async () => {
  const calls = [];
  const progress = [];
  let yields = 0;
  const result = await loadGameplayModules({
    loadModule: async (item) => {
      calls.push(item.id);
      return fakeNamespace(item);
    },
    yieldFrame: async () => { yields += 1; },
    onProgress: (event) => progress.push(event),
  });
  const expected = LOADING_STAGES.flatMap((stage) => stage.modules).reduce((count, item) => count + item.names.length, 0);
  assert.equal(Object.keys(result).length, expected);
  assert.equal(calls.length, LOADING_STAGES.flatMap((stage) => stage.modules).length);
  assert.equal(progress.at(-1).loaded, progress.at(-1).total);
  assert.equal(progress.at(-1).progress, 0.9);
  assert.ok(yields >= LOADING_STAGES.length);
  assert.ok(calls.indexOf('three') < calls.indexOf('build-world'));
  assert.ok(calls.indexOf('build-world') < calls.indexOf('traffic-sim'));
  assert.ok(calls.indexOf('traffic-sim') < calls.indexOf('robotaxi-service'));
});

test('progressive loader retries a failed batch without hiding the final error', async () => {
  let attempts = 0;
  const result = await loadGameplayModules({
    retries: 1,
    yieldFrame: async () => {},
    loadModule: async (item) => {
      if (item.id === 'input' && attempts++ === 0) throw new Error('temporary network failure');
      return fakeNamespace(item);
    },
  });
  assert.equal(attempts, 2);
  assert.equal(result.InputManager.local, 'InputManager');
  await assert.rejects(
    loadGameplayModules({
      retries: 0,
      yieldFrame: async () => {},
      loadModule: async (item) => {
        if (item.id === 'input') throw new Error('offline');
        return fakeNamespace(item);
      },
    }),
    /Could not load input: offline/,
  );
});

test('loading bus delivers progress and loading screen completes only after ready', () => {
  const root = fakeScreen();
  const screen = createLoadingScreen(root);
  const events = [];
  const unsubscribe = subscribeLoading((event) => events.push(event));
  reportLoading({ phase: 'world', label: 'Building districts', progress: 0.5, detail: 'World batch' });
  unsubscribe();
  assert.equal(events.length, 1);
  screen.update(events[0]);
  assert.equal(root.elements.get('#loading-percent').textContent, '50%');
  assert.equal(root.elements.get('#loading-progress').style.width, '50%');
  screen.fallback('WebGL unavailable');
  assert.equal(root.elements.get('#cinematic').hidden, true);
  assert.ok(root.elements.get('#loading-screen').classList.values.has('is-fallback'));
  screen.complete();
  assert.equal(root.elements.get('#loading-screen').hidden, true);
  assert.equal(root.elements.get('#loading-percent').textContent, '100%');
  assert.equal(screen.isComplete, true);
});

test('cinematic renderer is independent of gameplay world modules and disposes resources', async () => {
  const source = await readFile(new URL('../src/loading/cinematicPlayer.js', import.meta.url), 'utf8');
  assert.match(source, /new THREE\.WebGLRenderer/);
  assert.match(source, /renderTransition/);
  assert.match(source, /dispose\(\)/);
  assert.match(source, /makeIslandScene/);
  assert.match(source, /makeCityScene/);
  assert.match(source, /makeWaterfrontScene/);
  assert.match(source, /makeNightScene/);
  assert.doesNotMatch(source, /buildWorld|viceCity|viceInteriors|Game\.js/);
  const game = await readFile(new URL('../src/game/game/Game.js', import.meta.url), 'utf8');
  assert.match(game, /loadGameplayModules/);
  assert.match(game, /export const gameReady/);
  assert.doesNotMatch(game, /^import \{ buildWorld \}/m);
});
