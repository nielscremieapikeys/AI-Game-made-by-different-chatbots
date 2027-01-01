// Rules of the reflection system (Graphics Module 2). Pure logic only; shader
// compilation and the look of the reflections need a browser.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  ROAD_MIRROR_HEIGHT,
  isCameraCut,
  isReflectiveMaterial,
  planReflections,
  roadMirrorHeight,
  seaMirrorStrength,
} from '../src/game/render/reflections/config.js';

const ground = (heightAt, roadDist = 0) => ({
  heightAt,
  sample: (x, z) => ({ height: heightAt(x, z), roadDist }),
});

test('road mirror follows a flat raised road', () => {
  assert.equal(roadMirrorHeight(ground(() => 9), 0, 0), 9.065);
});

test('road mirror keeps street level on slopes, off the road and at street height', () => {
  assert.equal(roadMirrorHeight(ground((x) => 9 + x * 0.05), 0, 0), ROAD_MIRROR_HEIGHT);
  assert.equal(roadMirrorHeight(ground(() => 9, 40), 0, 0), ROAD_MIRROR_HEIGHT);
  assert.equal(roadMirrorHeight(ground(() => 3.02), 0, 0), ROAD_MIRROR_HEIGHT);
  assert.equal(roadMirrorHeight(null, 0, 0), ROAD_MIRROR_HEIGHT);
});

test('planning uses the road height of the frame', () => {
  const view = { quality: 'high', wet: 1, cameraY: 12, focusY: 10 };
  assert.equal(planReflections(view).roadMirror, false);
  assert.equal(planReflections({ ...view, roadY: 9.065 }).roadMirror, true);
});

test('low quality renders no extra passes and dry roads need no mirror', () => {
  const low = planReflections({ quality: 'low', wet: 1, cameraY: 5, focusY: 3, seaVisible: true, hasHistory: true });
  assert.deepEqual(
    [low.probe, low.roadMirror, low.seaMirror, low.ssr],
    [false, false, false, false],
  );
  assert.equal(planReflections({ quality: 'high', wet: 0, cameraY: 5, focusY: 3 }).roadMirror, false);
});

test('rain fades the sea mirror', () => {
  assert.equal(seaMirrorStrength(0), 1);
  assert.equal(seaMirrorStrength(1), 0);
});

test('only glossy or metallic materials get the probe', () => {
  const material = (values) => ({ isMeshStandardMaterial: true, envMap: null, ...values });
  assert.equal(isReflectiveMaterial(material({ roughness: 0.1 })), true);
  assert.equal(isReflectiveMaterial(material({ roughness: 0.9, metalness: 1 })), false);
  assert.equal(isReflectiveMaterial(material({ roughness: 0.35 })), false);
});

test('a jump of the camera discards the reflected history', () => {
  const pose = (x) => ({ position: [x, 0, 0], forward: [0, 0, 1] });
  assert.equal(isCameraCut(pose(0), pose(1)), false);
  assert.equal(isCameraCut(pose(0), pose(30)), true);
});
