import assert from 'node:assert/strict';
import test from 'node:test';
import { fO, pO } from '../src/game/render/postprocessing.js';

test('sky shader contains directional atmospheric sun shafts', () => {
  assert.match(fO, /sunAngle/);
  assert.match(fO, /sunRayBands/);
  assert.match(fO, /sunShafts/);
  assert.match(fO, /sunRayNoise/);
  assert.match(fO, /uSunDir/);
  assert.match(fO, /uNight/);
});

test('night sky has animated stars with varied brightness', () => {
  assert.match(fO, /starTwinkle/);
  assert.match(fO, /starTone/);
  assert.match(fO, /uNight/);
});

test('sky lighting keyframes are sorted and cover twilight through daytime', () => {
  assert.ok(pO.length >= 6);
  for (let index = 1; index < pO.length; index += 1) {
    assert.ok(pO[index].e > pO[index - 1].e, 'sky keyframes must be sorted');
  }
  assert.ok(pO[0].e < 0);
  assert.ok(pO.at(-1).e >= 1);
  assert.ok(pO.some((keyframe) => keyframe.light === 0));
  assert.ok(pO.some((keyframe) => keyframe.light >= 3));
});
