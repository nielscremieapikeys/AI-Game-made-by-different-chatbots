import assert from 'node:assert/strict';
import fs from 'node:fs';
import test from 'node:test';
import { getViceModelLoadConcurrency } from '../src/game/world/viceData.js';

const read = (path) => fs.readFileSync(new URL(path, import.meta.url), 'utf8');
const game = read('../src/game/game/Game.js');
const viceAssets = read('../src/game/world/viceData.js');
const cinematic = read('../src/loading/videoCinematicPlayer.js');
const meshBatch = read('../src/game/core/meshBatch.js');
const streetscape = read('../src/game/world/streetscape.js');
const pbr = read('../src/game/render/pbrMaterials.js');
const vegetationMaterials = read('../src/game/render/vegetation/materials.js');
const trafficCars = read('../src/game/traffic/trafficCars.js');

test('low memory and dual-core systems decode one GLB at a time', () => {
  assert.equal(getViceModelLoadConcurrency(2, 4), 1);
  assert.equal(getViceModelLoadConcurrency(4, 4), 1);
});

test('mainstream laptops use two concurrent decoders and higher-end laptops cap at three', () => {
  assert.equal(getViceModelLoadConcurrency(4, 8), 2);
  assert.equal(getViceModelLoadConcurrency(8, 16), 3);
});

test('initial spawn streams nearby high-detail terrain instead of forcing the entire radius at once', () => {
  assert.match(game, /this\.world\.terrain\.update\(t\.x, t\.z\)/);
  assert.match(game, /this\.world\.terrain\.update\(e\.x, e\.z\)/);
  assert.doesNotMatch(game, /this\.world\.terrain\.update\(t\.x, t\.z, 999\)/);
});

test('hidden browser tabs skip per-frame game presentation and simulation', () => {
  assert.match(game, /requestAnimationFrame\(\(e\) => this\.frame\(e\)\);[\s\S]*?if \(document\.hidden\) return;/);
});

test('Vice Coast model decoding is bounded and yields between completed models', () => {
  assert.match(viceAssets, /VICE_MODEL_LOAD_CONCURRENCY_MAX = 3/);
  assert.match(viceAssets, /getViceModelLoadConcurrency\(\)/);
  assert.match(viceAssets, /await new Promise\(\(resolve\) => setTimeout\(resolve, 0\)\)/);
  assert.doesNotMatch(viceAssets, /\.\.\.MODEL_NAMES\.map/);
});

test('cinematic clips request metadata first instead of eagerly preloading whole videos', () => {
  assert.match(cinematic, /video\.preload = 'metadata'/);
});

test('frustum culling already has spatially bounded world batches and deliberate per-instance bounds', () => {
  assert.match(meshBatch, /BATCH_CELL = 260/);
  assert.match(meshBatch, /new Mesh\(i, t\.materials\[n\]\)/);
  assert.match(streetscape, /mesh\.computeBoundingSphere\(\)/);
  assert.match(streetscape, /streetscape-detail:/);
});

test('pedestrian render hot loop reuses scratch transforms and avoids square roots for range checks', () => {
  assert.match(trafficCars, /renderRoot = new Object3D\(\)/);
  assert.match(trafficCars, /renderPart = new Object3D\(\)/);
  assert.match(trafficCars, /renderColor = new Color\(\)/);
  assert.match(trafficCars, /dx \* dx \+ dz \* dz > 19600/);
  assert.match(trafficCars, /s\.vx \* s\.vx \+ s\.vz \* s\.vz > 0\.04/);
});
test('double-sided materials remain intentional for two-sided vegetation and paint', () => {
  assert.match(vegetationMaterials, /side: parameters\.side \?\? material\.side \?\? DoubleSide/);
  assert.match(pbr, /createCarPaint\(/);
  assert.match(pbr, /side: DoubleSide/);
});
