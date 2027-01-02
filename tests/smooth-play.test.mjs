import test from 'node:test';
import assert from 'node:assert/strict';
import { Mesh, BoxGeometry, MeshBasicMaterial, Scene, Vector3, PerspectiveCamera } from 'three';
import { cullForMirror, skipInMirror, MIRROR_RANGE } from '../src/game/render/reflections/mirrorCulling.js';
import { warmUpRenderer } from '../src/game/render/warmUp.js';

const box = (size, x) => {
  const mesh = new Mesh(new BoxGeometry(size, size, size), new MeshBasicMaterial());
  mesh.position.x = x;
  return mesh;
};

test('the mirror skips only far or tiny distant things', () => {
  const eye = new Vector3();
  assert.equal(skipInMirror(new Vector3(MIRROR_RANGE + 50, 0, 0), 10, eye), true);
  assert.equal(skipInMirror(new Vector3(200, 0, 0), 20, eye), false);
  assert.equal(skipInMirror(new Vector3(100, 0, 0), 0.5, eye), true);
  assert.equal(skipInMirror(new Vector3(20, 0, 0), 0.5, eye), false);
  // A sky dome surrounds the camera, so it is never dropped.
  assert.equal(skipInMirror(new Vector3(), 4000, eye), false);
});

test('mirror culling restores visibility and leaves hidden meshes hidden', () => {
  const scene = new Scene();
  const near = box(4, 10);
  const far = box(4, MIRROR_RANGE + 100);
  const off = box(4, MIRROR_RANGE + 100);
  off.visible = false;
  scene.add(near, far, off);
  scene.updateMatrixWorld();
  const restore = cullForMirror(scene, new Vector3());
  assert.deepEqual([near.visible, far.visible, off.visible], [true, false, false]);
  restore();
  assert.deepEqual([near.visible, far.visible, off.visible], [true, true, false]);
});

test('warm-up draws every mesh once and puts the scene and renderer back', async () => {
  const scene = new Scene();
  const meshes = [box(1, 0), box(1, 1), box(1, 2)];
  meshes[1].visible = false;
  scene.add(...meshes);
  const drawn = new Set();
  const shadowMap = { autoUpdate: true };
  let target = null;
  const gl = {
    shadowMap,
    extensions: { has: () => true },
    compileAsync: async () => {},
    initTexture() {},
    getRenderTarget: () => target,
    setRenderTarget: (value) => { target = value; },
    render: () => meshes.forEach((mesh) => mesh.visible && drawn.add(mesh)),
  };
  const done = await warmUpRenderer(gl, scene, new PerspectiveCamera(), { geometryBatch: 2, yieldFrame: async () => {} });
  assert.equal(done, true);
  assert.equal(drawn.size, 3);
  assert.deepEqual(meshes.map((mesh) => [mesh.visible, mesh.frustumCulled]), [[true, true], [false, true], [true, true]]);
  assert.equal(target, null);
  assert.equal(shadowMap.autoUpdate, true);
});

test('a failing warm-up never blocks the game', async () => {
  const gl = { getRenderTarget: () => null, setRenderTarget() {}, extensions: { has: () => true }, compileAsync: () => { throw new Error('lost'); } };
  const warn = console.warn;
  console.warn = () => {};
  try {
    assert.equal(await warmUpRenderer(gl, new Scene(), new PerspectiveCamera()), false);
  } finally {
    console.warn = warn;
  }
});
