// The planar mirrors are small, soft images. Drawing every far-away or tiny
// object into them costs as much CPU as the main view, for nothing visible.
import { Sphere } from 'three';

export const MIRROR_RANGE = 320;
const SMALL_RADIUS = 1.5;
const SMALL_RANGE = 70;

const sphere = new Sphere();

/** True when a world-space bounding sphere contributes nothing worth drawing. */
export function skipInMirror(center, radius, eye, range = MIRROR_RANGE) {
  const distance = center.distanceTo(eye) - radius;
  return distance > range || (radius < SMALL_RADIUS && distance > SMALL_RANGE);
}

/** Hides what the mirror can do without. Returns a function that restores it. */
export function cullForMirror(scene, eye, range = MIRROR_RANGE) {
  const hidden = [];
  scene.traverseVisible((object) => {
    if (!object.isMesh || !object.frustumCulled) return;
    const source = object.isInstancedMesh ? object : object.geometry;
    if (!source.boundingSphere) source.computeBoundingSphere();
    sphere.copy(source.boundingSphere).applyMatrix4(object.matrixWorld);
    if (skipInMirror(sphere.center, sphere.radius, eye, range)) hidden.push(object);
  });
  for (const object of hidden) object.visible = false;
  return () => {
    for (const object of hidden) object.visible = true;
  };
}
