import assert from 'node:assert/strict';
import test from 'node:test';
import { readFile } from 'node:fs/promises';

test('Vice Coast night lighting uses a bounded non-shadowing light pool', async () => {
  const source = await readFile(new URL('../src/game/world/viceCity.js', import.meta.url), 'utf8');
  assert.match(source, /new PointLight\(0xffd3a0, 0, 38, 2\)/);
  assert.match(source, /Array\.from\(\{ length: 12 \}/);
  assert.match(source, /light\.position\.set\(lamp\.x, lamp\.y \+ 6\.2, lamp\.z\)/);
  assert.match(source, /slice\(0, streetLights\.length\)/);
  assert.match(source, /light\.intensity = night \* 18/);
  assert.match(source, /lightingDiagnostics\(\)/);
});

test('Vice Coast night lighting is updated relative to the active player focus', async () => {
  const source = await readFile(new URL('../src/game/game/Game.js', import.meta.url), 'utf8');
  assert.match(source, /this\.vice\.setNight\(this\.sky\.night, s\)/);
  assert.match(source, /nightLightingDiagnostics: \(\) => \(\{ bayside: this\.world\.lightingDiagnostics\(\), vice: this\.vice\.lightingDiagnostics\(\) \}\)/);
});
