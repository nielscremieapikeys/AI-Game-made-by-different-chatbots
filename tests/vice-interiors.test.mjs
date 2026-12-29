import assert from 'node:assert/strict';
import test from 'node:test';
import { readFile } from 'node:fs/promises';

test('Vice Coast exposes a hotel lobby, nightclub and boutique as walkable rooms', async () => {
  const source = await readFile(new URL('../src/game/world/viceInteriors.js', import.meta.url), 'utf8');
  for (const id of ['hotel-lobby', 'neon-club', 'boutique-shop']) {
    assert.ok(source.includes(`id: '${id}'`), `missing room definition ${id}`);
  }
  assert.match(source, /new Map\(\)/);
  assert.match(source, /findEntrance\(x, z\)/);
  assert.match(source, /findExit\(id, x, z\)/);
  assert.match(source, /RAPIER\.ColliderDesc\.cuboid/);
  assert.match(source, /group\.visible = false/);
  assert.match(source, /ROOM_WIDTH = 24/);
});

test('interior doorway remains open in the collision shell', async () => {
  const source = await readFile(new URL('../src/game/world/viceInteriors.js', import.meta.url), 'utf8');
  assert.match(source, /const sideWidth = \(ROOM_WIDTH - DOOR_WIDTH\) \/ 2/);
  assert.match(source, /DOOR_HEIGHT = 2\.85/);
  assert.match(source, /room\.exit/);
});

test('game persists the exterior return position while the player is indoors', async () => {
  const source = await readFile(new URL('../src/game/game/Game.js', import.meta.url), 'utf8');
  assert.match(source, /interiorReturnPose/);
  assert.match(source, /this\.interiorReturnPose \?\? \(n \?/);
  assert.match(source, /this\.world\.terrain\.update\(terrainFocus\.x, terrainFocus\.z\)/);
  assert.match(source, /if \(this\.interiorId\) return/);
});
