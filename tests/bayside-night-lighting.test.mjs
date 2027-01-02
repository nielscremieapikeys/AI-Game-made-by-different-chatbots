import assert from 'node:assert/strict';
import test from 'node:test';
import { readFile } from 'node:fs/promises';

test('Bayside uses a bounded non-shadowing street-light pool from existing lamp positions', async () => {
  const source = await readFile(new URL('../src/game/world/buildWorld.js', import.meta.url), 'utf8');
  assert.match(source, /new PointLight\(0xffd5a5, 0, 40, 2\)/);
  assert.match(source, /Array\.from\(\{ length: 10 \}/);
  assert.match(source, /dynamicStreetLights\.length/);
  assert.match(source, /light\.position\.set\(lamp\[0\], lamp\[1\] \+ 5\.8, lamp\[2\]\)/);
  assert.match(source, /e\.streetLightingDiagnostics =/);
});

test('both city lighting pools receive the active gameplay focus', async () => {
  const game = await readFile(new URL('../src/game/game/Game.js', import.meta.url), 'utf8');
  const world = await readFile(new URL('../src/game/world/buildWorld.js', import.meta.url), 'utf8');
  assert.match(game, /this\.world\.setNight\(this\.sky\.night, s\)/);
  assert.match(game, /this\.world\.setNight\(this\.sky\.night, focus\)/);
  assert.match(game, /bayside: this\.world\.lightingDiagnostics\(\)/);
  assert.match(world, /lightingDiagnostics\(\)/);
});
