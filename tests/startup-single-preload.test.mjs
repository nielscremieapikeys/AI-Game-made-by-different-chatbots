import assert from 'node:assert/strict';
import fs from 'node:fs';
import { test } from 'node:test';

const main = fs.readFileSync(new URL('../src/main.js', import.meta.url), 'utf8');
const progressive = fs.readFileSync(new URL('../src/loading/progressive.js', import.meta.url), 'utf8');

test('startup preloads the shared models only through the progressive module loader', () => {
  assert.doesNotMatch(main, /preloadModelPack|preloadViceAssets/);
  assert.match(progressive, /await module\.preloadModelPack\(\)/);
  assert.match(progressive, /await module\.preloadViceAssets\(\)/);
});

test('startup subscribes to loading progress before importing the game runtime', () => {
  const subscribeAt = main.indexOf('subscribeLoading(');
  const gameImportAt = main.indexOf("import('./game/game/Game.js')");
  assert.ok(subscribeAt >= 0, 'loading progress listener should be registered');
  assert.ok(gameImportAt > subscribeAt, 'loading progress listener must be registered before Game.js starts');
  assert.match(main, /progress: 0\.08 \+ 0\.92 \* normalized/);
});
