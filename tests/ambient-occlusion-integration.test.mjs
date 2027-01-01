import assert from 'node:assert/strict';
import test from 'node:test';
import { readFile } from 'node:fs/promises';
import { AO_PRESETS, aoPreset, aoResolution, aoSampleCount, estimateAoMemoryBytes, depthEdgeWeight } from '../src/game/render/aoModel.js';
import { aoBlendFactor } from '../src/game/render/ambientOcclusion.js';

test('GTAO presets scale samples, quality and memory', () => {
  assert.deepEqual([aoSampleCount(AO_PRESETS.low),aoSampleCount(AO_PRESETS.medium),aoSampleCount(AO_PRESETS.high)],[8,15,24]);
  assert.deepEqual(aoResolution(1920,1080,AO_PRESETS.low),{width:960,height:540});
  assert.deepEqual(aoResolution(1920,1080,AO_PRESETS.medium),{width:1440,height:810});
  assert.deepEqual(aoResolution(1920,1080,AO_PRESETS.high),{width:1920,height:1080});
  assert.ok(estimateAoMemoryBytes(AO_PRESETS.low,1920,1080)<estimateAoMemoryBytes(AO_PRESETS.high,1920,1080));
  assert.equal(aoPreset('unknown'),AO_PRESETS.high);
});

test('depth-aware AO rejects distant samples and fades at distance', () => {
  assert.equal(depthEdgeWeight(AO_PRESETS.high,10,10),1);
  assert.ok(depthEdgeWeight(AO_PRESETS.high,10,12)<0.05);
  assert.equal(aoBlendFactor(AO_PRESETS.high,0,AO_PRESETS.high.maxDistance*2),1);
});

test('the two-sided horizon integration fix is present in the shader', async () => {
  const source=await readFile(new URL('../src/game/render/ambientOcclusion.js',import.meta.url),'utf8');
  assert.match(source,/vec2 cosH = vec2\(cosH0, -cosH0\)/);
  assert.match(source,/class AmbientOcclusionPass/);
});

test('the GTAO pass has depth input and is ordered before bloom/output', async () => {
  const source=await readFile(new URL('../src/game/render/postprocessing.js',import.meta.url),'utf8');
  assert.match(source,/import \{ AmbientOcclusionPass \} from '\.\/ambientOcclusion\.js'/);
  assert.match(source,/new DepthTexture\(1, 1\)/);
  assert.ok(source.indexOf('composer.addPass(ao)') < source.indexOf('new UnrealBloomPass'));
  assert.ok(source.indexOf('new UnrealBloomPass') < source.indexOf('new oO()'));
});
