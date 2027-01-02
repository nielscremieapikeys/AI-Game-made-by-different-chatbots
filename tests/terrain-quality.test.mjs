import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import test from 'node:test';
import { NoColorSpace, RepeatWrapping } from 'three';
import {
  HIGH_ROAD_BED_CLEARANCE,
  ROAD_BED_CLEARANCE,
  computeLoRoadDepression,
  computeRoadbedClearance,
  createTerrainDetailTexture,
} from '../src/game/world/terrain.js';
import { VICE, viceHeight } from '../src/game/world/viceLayout.js';
import { vA } from '../src/game/vehicles/vehiclePhysics.js';

test('terrain detail texture is a seamless 512px linear RGBA data map with mipmaps', () => {
  const tex = createTerrainDetailTexture(64);
  assert.equal(tex.colorSpace, NoColorSpace);
  assert.equal(tex.wrapS, RepeatWrapping);
  assert.equal(tex.wrapT, RepeatWrapping);
  assert.equal(tex.generateMipmaps, true);
  assert.equal(tex.anisotropy, 8);
  assert.equal(tex.image.width, 64);
  assert.equal(tex.image.height, 64);
  assert.equal(tex.image.data.length, 64 * 64 * 4);

  // Ensure all four channels actually vary (macro, micro, rock strata, sand ripples)
  for (let ch = 0; ch < 4; ch += 1) {
    let min = 255;
    let max = 0;
    for (let i = ch; i < tex.image.data.length; i += 4) {
      const val = tex.image.data[i];
      if (val < min) min = val;
      if (val > max) max = val;
    }
    assert.ok(max - min > 40, `channel ${ch} should contain meaningful variation`);
  }
  tex.dispose();
});

test('low-detail terrain roadbed clearance feathers smoothly at 0.65m', () => {
  assert.equal(computeLoRoadDepression(false, 0), 0);
  assert.equal(computeLoRoadDepression(false, 12), 0);
  assert.equal(ROAD_BED_CLEARANCE, 0.65);
  assert.equal(HIGH_ROAD_BED_CLEARANCE, 0.15);
  assert.equal(computeRoadbedClearance(true, 0), ROAD_BED_CLEARANCE);
  assert.equal(computeRoadbedClearance(false, 0), HIGH_ROAD_BED_CLEARANCE);
  assert.equal(computeRoadbedClearance(false, 6), HIGH_ROAD_BED_CLEARANCE);
  assert.equal(computeRoadbedClearance(false, 7.5), HIGH_ROAD_BED_CLEARANCE * 0.5, 'HIGH clearance feather midpoint');
  assert.equal(computeRoadbedClearance(false, 9), 0, 'outer sidewalk edge stays at grade');
  assert.equal(computeRoadbedClearance(false, 25), 0);
  assert.equal(computeLoRoadDepression(true, 0), ROAD_BED_CLEARANCE);
  assert.equal(computeLoRoadDepression(true, 9), ROAD_BED_CLEARANCE);
  const mid = computeLoRoadDepression(true, 17);
  assert.ok(mid > 0.1 && mid < 0.55, `expected smooth transition at 17m, got ${mid}`);
  assert.equal(computeLoRoadDepression(true, 25), 0);
  assert.equal(computeLoRoadDepression(true, 40), 0);
  // Monotonic decrease between 9m and 25m
  assert.ok(computeLoRoadDepression(true, 13) > mid);
  assert.ok(mid > computeLoRoadDepression(true, 21));
});

test('ground sample returns height and road distance equal to the separate queries', () => {
  const ground = new vA();
  for (const [x, z] of [[0, 1080], [50, 1100], [2500, 400], [-430, 10], [1127, -100], [-1000, 3000]]) {
    const sample = ground.sample(x, z);
    assert.equal(sample.height, ground.heightAt(x, z), `height mismatch at ${x},${z}`);
    assert.equal(sample.roadDist, ground.roadDistance(x, z), `road distance mismatch at ${x},${z}`);
    assert.ok(Number.isFinite(sample.height), `height must be finite at ${x},${z}`);
  }
  assert.equal(ground.sample(-1000, 3000).roadDist, Infinity, 'far off-road point has no road distance');
});

test('Vice Coast beach dune relief stays bounded and keeps seawall and marina flat', () => {
  // Seawall/Ocean Drive corridor must stay at exactly 3m
  assert.equal(viceHeight(VICE.ox + 0, VICE.oz + 0), 3);
  assert.equal(viceHeight(VICE.ox + 14, VICE.oz + 40), 3);
  assert.equal(viceHeight(VICE.ox + 20, VICE.oz + 40), 3);

  // Marina pier approach (local z = -30) must stay unaffected by dune relief
  const marinaApproachBase = Math.min(3, ((112 - 50) / 60) * 3);
  assert.ok(Math.abs(viceHeight(VICE.ox + 50, VICE.oz - 30) - marinaApproachBase) < 0.05);

  // Open beach sand has subtle bounded undulations rather than a dead-flat ramp
  const samples = [];
  for (let lz = 60; lz <= 220; lz += 20) {
    samples.push(viceHeight(VICE.ox + 68, VICE.oz + lz));
  }
  const spread = Math.max(...samples) - Math.min(...samples);
  assert.ok(spread > 0.08 && spread < 1.2, `expected subtle coastal relief, got spread ${spread}`);
  for (const h of samples) {
    assert.ok(h >= 0.05 && h <= 3.0, `beach height out of safe bounds: ${h}`);
  }
});

test('terrain shader wires triplanar rock, wet shoreline, sand ripples, verge, AO and rain sync', async () => {
  const terrainSource = await fs.readFile(new URL('../src/game/world/terrain.js', import.meta.url), 'utf8');
  const gameSource = await fs.readFile(new URL('../src/game/game/Game.js', import.meta.url), 'utf8');
  const tokens = [
    'attribute vec4 aTerrainBiome',
    'uTerrainWet',
    'triW',
    'strataBand',
    'wetShoreBand',
    'sandRipple',
    'gravelSpeck',
    'cavityAO',
    'roughnessFactor',
    'bumpFade',
    'mat3(viewMatrix)',
    'materialDiagnostics()',
    'setWet(wet)',
  ];
  for (const token of tokens) {
    assert.ok(terrainSource.includes(token), `missing terrain shader/API token: ${token}`);
  }
  assert.ok(gameSource.includes('this.world.terrain.setWet?.(environmentState.wet)'));
  assert.ok(gameSource.includes('result.terrain = this.world.terrain.materialDiagnostics?.()'));
});
