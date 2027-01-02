import assert from 'node:assert/strict';
import test from 'node:test';
import { AdaptiveResolutionController } from '../src/game/render/performanceScaling.js';

test('adaptive resolution ignores invalid samples and stabilises at the native scale', () => {
  const controller = new AdaptiveResolutionController();
  assert.equal(controller.sample(0), false);
  assert.equal(controller.sample(Number.NaN), false);
  assert.equal(controller.sample(Number.POSITIVE_INFINITY), false);
  assert.equal(controller.sample(500), false);
  for (let i = 0; i < 180; i += 1) controller.sample(16.7);
  assert.equal(controller.scale, 1);
  assert.equal(controller.diagnostics().adjustments, 0);
});

test('sustained slow frames lower pixel density without changing graphics features', () => {
  const controller = new AdaptiveResolutionController();
  let changed = false;
  for (let i = 0; i < 420; i += 1) changed = controller.sample(26) || changed;
  assert.equal(changed, true);
  assert.ok(controller.scale < 1);
  assert.ok(controller.scale >= 0.58);
  assert.ok(controller.diagnostics().averageFrameMs > 20);
});

test('adaptive resolution never falls below its configured floor', () => {
  const controller = new AdaptiveResolutionController({ minScale: 0.7, reduceBy: 0.1, slowFramesToReduce: 10 });
  for (let i = 0; i < 800; i += 1) controller.sample(40);
  assert.equal(controller.scale, 0.7);
});

test('sustained frame-time headroom gradually restores resolution', () => {
  const controller = new AdaptiveResolutionController({ initialScale: 0.7 });
  let changed = false;
  for (let i = 0; i < 300; i += 1) changed = controller.sample(11) || changed;
  assert.equal(changed, true);
  assert.ok(controller.scale > 0.7);
  assert.ok(controller.scale <= 1);
});

test('graphics preset changes reset adaptive resolution to its full-quality baseline', () => {
  const controller = new AdaptiveResolutionController({ slowFramesToReduce: 10 });
  for (let i = 0; i < 100; i += 1) controller.sample(40);
  assert.ok(controller.scale < 1);
  controller.reset();
  assert.equal(controller.scale, 1);
  assert.equal(controller.diagnostics().samples, 0);
});
