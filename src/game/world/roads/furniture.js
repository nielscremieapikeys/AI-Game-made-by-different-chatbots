// Module 12 street furniture: instanced streetlights, meters, benches, bins, hydrants and
// utility boxes, merged bus shelters plus their static Rapier colliders.
import {
  BoxGeometry,
  BufferAttribute,
  Color,
  CylinderGeometry,
  Group,
  InstancedMesh,
  Matrix4,
  MeshBasicMaterial,
  MeshStandardMaterial,
  PlaneGeometry,
  Quaternion,
  Vector3,
} from 'three';
import RAPIER from '@dimforge/rapier3d-compat';
import { mergeGeometries } from '../../core/geometry.js';

const UP = new Vector3(0, 1, 0);
const ONE = new Vector3(1, 1, 1);

function paint(geometry, color) {
  const g = geometry.index ? geometry.toNonIndexed() : geometry.clone();
  const c = new Color(color);
  const count = g.getAttribute('position').count;
  const arr = new Float32Array(count * 3);
  for (let i = 0; i < count; i++) {
    arr[i * 3] = c.r;
    arr[i * 3 + 1] = c.g;
    arr[i * 3 + 2] = c.b;
  }
  g.setAttribute('color', new BufferAttribute(arr, 3));
  if (!g.getAttribute('uv')) g.setAttribute('uv', new BufferAttribute(new Float32Array(count * 2), 2));
  return g;
}

function mergeParts(parts) {
  const list = parts.map(([geom, color]) => paint(geom, color));
  const merged = mergeGeometries(list, false);
  for (const g of list) g.dispose();
  return merged;
}

export function busStopGeometry() {
  return mergeParts([
    [new BoxGeometry(4.4, 0.1, 1.8).translate(0, 2.6, 0.05), 0x2e3539],
    [new BoxGeometry(4.2, 0.05, 1.6).translate(0, 2.53, 0.05), 0x485156],
    [new BoxGeometry(0.09, 2.55, 0.09).translate(-2.08, 1.275, -0.72), 0x343b40],
    [new BoxGeometry(0.09, 2.55, 0.09).translate(2.08, 1.275, -0.72), 0x343b40],
    [new BoxGeometry(0.09, 2.55, 0.09).translate(-2.08, 1.275, 0.8), 0x343b40],
    [new BoxGeometry(0.09, 2.55, 0.09).translate(2.08, 1.275, 0.8), 0x343b40],
    [new BoxGeometry(4.05, 1.85, 0.05).translate(0, 1.42, 0.8), 0x86aebb],
    [new BoxGeometry(0.05, 1.85, 1.4).translate(-2.05, 1.42, 0.05), 0x86aebb],
    [new BoxGeometry(0.05, 1.85, 1.4).translate(2.05, 1.42, 0.05), 0x86aebb],
    [new BoxGeometry(2.4, 0.08, 0.42).translate(0, 0.5, 0.42), 0x8a5a34],
    [new BoxGeometry(0.08, 0.5, 0.36).translate(-0.95, 0.25, 0.42), 0x2f3438],
    [new BoxGeometry(0.08, 0.5, 0.36).translate(0.95, 0.25, 0.42), 0x2f3438],
    [new CylinderGeometry(0.04, 0.05, 2.9, 8).translate(2.32, 1.45, 0.86), 0x3b4246],
    [new BoxGeometry(0.62, 0.62, 0.05).translate(2.32, 2.45, 0.86), 0x1f5fae],
    [new BoxGeometry(0.46, 0.1, 0.06).translate(2.32, 2.45, 0.855), 0xf2f2ee],
    [new BoxGeometry(0.32, 0.42, 0.05).translate(2.02, 1.5, 0.8), 0xe6e3d9],
  ]);
}

function lampBodyGeometry() {
  return mergeParts([
    [new CylinderGeometry(0.11, 0.17, 7.2, 10).translate(0, 3.6, 0), 0x343b40],
    [new BoxGeometry(0.5, 0.55, 0.5).translate(0, 0.275, 0), 0x2b3136],
    [new BoxGeometry(0.12, 0.13, 2.25).translate(0, 7.12, -1.0), 0x343b40],
    [new BoxGeometry(0.44, 0.17, 0.9).translate(0, 7.0, -2.05), 0x2b3136],
  ]);
}

function lampLensGeometry() {
  return new BoxGeometry(0.34, 0.06, 0.72).translate(0, 6.9, -2.05);
}

function meterGeometry() {
  return mergeParts([
    [new CylinderGeometry(0.035, 0.045, 1.12, 8).translate(0, 0.56, 0), 0x4a5157],
    [new CylinderGeometry(0.08, 0.1, 0.08, 8).translate(0, 0.04, 0), 0x33393d],
    [new BoxGeometry(0.22, 0.3, 0.17).translate(0, 1.27, 0), 0x2c3237],
    [new BoxGeometry(0.2, 0.09, 0.02).translate(0, 1.33, -0.09), 0x9fc3cf],
    [new BoxGeometry(0.25, 0.03, 0.2).translate(0, 1.44, 0), 0x3d5a70],
  ]);
}

function benchGeometry() {
  return mergeParts([
    [new BoxGeometry(1.9, 0.07, 0.52).translate(0, 0.47, 0), 0x8a5a34],
    [new BoxGeometry(1.9, 0.42, 0.06).translate(0, 0.78, 0.25), 0x8a5a34],
    [new BoxGeometry(0.08, 0.46, 0.5).translate(-0.78, 0.23, 0), 0x2f3438],
    [new BoxGeometry(0.08, 0.46, 0.5).translate(0.78, 0.23, 0), 0x2f3438],
    [new BoxGeometry(0.08, 0.5, 0.06).translate(-0.78, 0.72, 0.25), 0x2f3438],
    [new BoxGeometry(0.08, 0.5, 0.06).translate(0.78, 0.72, 0.25), 0x2f3438],
  ]);
}

function binGeometry() {
  return mergeParts([
    [new CylinderGeometry(0.28, 0.24, 0.82, 12).translate(0, 0.41, 0), 0x2e4a3d],
    [new CylinderGeometry(0.31, 0.31, 0.08, 12).translate(0, 0.85, 0), 0x232b28],
    [new CylinderGeometry(0.2, 0.2, 0.02, 10).translate(0, 0.9, 0), 0x15191a],
  ]);
}

function hydrantGeometry() {
  return mergeParts([
    [new CylinderGeometry(0.11, 0.14, 0.6, 10).translate(0, 0.32, 0), 0xb5352c],
    [new CylinderGeometry(0.14, 0.11, 0.12, 10).translate(0, 0.68, 0), 0xc94337],
    [new CylinderGeometry(0.05, 0.05, 0.08, 8).translate(0, 0.77, 0), 0x9c2a23],
    [new CylinderGeometry(0.055, 0.055, 0.36, 8).rotateZ(Math.PI / 2).translate(0, 0.45, 0), 0xa93028],
    [new CylinderGeometry(0.2, 0.22, 0.08, 10).translate(0, 0.04, 0), 0x6f7478],
  ]);
}

function boxGeometry() {
  return mergeParts([
    [new BoxGeometry(0.74, 1.12, 0.44).translate(0, 0.6, 0), 0x6f7a72],
    [new BoxGeometry(0.8, 0.06, 0.5).translate(0, 1.19, 0), 0x4a524e],
    [new BoxGeometry(0.6, 0.04, 0.02).translate(0, 0.9, -0.23), 0x2d3330],
    [new BoxGeometry(0.6, 0.04, 0.02).translate(0, 0.8, -0.23), 0x2d3330],
    [new BoxGeometry(0.82, 0.08, 0.52).translate(0, 0.04, 0), 0x565c58],
  ]);
}

function instanced(scene, geometry, material, placements, opts = {}) {
  if (!placements.length) return null;
  const mesh = new InstancedMesh(geometry, material, placements.length);
  const m = new Matrix4();
  const q = new Quaternion();
  const p = new Vector3();
  placements.forEach((pl, i) => {
    q.setFromAxisAngle(UP, pl.rot || 0);
    p.set(pl.x, pl.y, pl.z);
    m.compose(p, q, ONE);
    mesh.setMatrixAt(i, m);
  });
  mesh.instanceMatrix.needsUpdate = true;
  mesh.computeBoundingSphere();
  mesh.castShadow = !!opts.castShadow;
  mesh.receiveShadow = true;
  mesh.matrixAutoUpdate = false;
  mesh.name = opts.name || 'road-props';
  scene.add(mesh);
  return mesh;
}

function rotatedOffset(placement, lx, lz) {
  const c = Math.cos(placement.rot);
  const s = Math.sin(placement.rot);
  return [placement.x + lx * c + lz * s, placement.z - lx * s + lz * c];
}

/** Static colliders for bus shelters and utility boxes. */
export function addRoadPropColliders(physics, plan) {
  const colliders = [];
  const addBox = (cx, cy, cz, halfX, halfY, halfZ, rot) => {
    const desc = RAPIER.ColliderDesc.cuboid(halfX, halfY, halfZ)
      .setTranslation(cx, cy, cz)
      .setRotation(new Quaternion().setFromAxisAngle(UP, rot));
    colliders.push(physics.createCollider(desc));
  };
  for (const stop of plan.busStops) {
    const [bx, bz] = rotatedOffset(stop, 0, 0.8);
    addBox(bx, stop.y + 1.42, bz, 2.02, 0.92, 0.06, stop.rot);
    for (const side of [-1, 1]) {
      const [sx, sz] = rotatedOffset(stop, side * 2.05, 0.05);
      addBox(sx, stop.y + 1.42, sz, 0.06, 0.92, 0.68, stop.rot);
    }
    const [px, pz] = rotatedOffset(stop, 2.32, 0.86);
    addBox(px, stop.y + 1.45, pz, 0.07, 1.45, 0.07, stop.rot);
  }
  for (const box of plan.boxes) addBox(box.x, box.y + 0.6, box.z, 0.37, 0.56, 0.22, box.rot);
  return colliders;
}

export function buildRoadFurniture(scene, plan, materials, quality, textures) {
  const propsGroup = new Group();
  propsGroup.name = 'road-small-props';
  scene.add(propsGroup);
  const castShadow = !!quality.shadows;
  const kits = {
    meters: meterGeometry(),
    benches: benchGeometry(),
    bins: binGeometry(),
    hydrants: hydrantGeometry(),
    boxes: boxGeometry(),
  };
  const propMeshes = {};
  for (const kind in kits) {
    const mesh = instanced(propsGroup, kits[kind], materials.prop, plan[kind], { castShadow, name: `road-${kind}` });
    if (!mesh) kits[kind].dispose();
    else propMeshes[kind] = mesh;
  }

  const lamps = new Group();
  lamps.name = 'road-lamps';
  scene.add(lamps);
  const bodyGeo = lampBodyGeometry();
  const lensGeo = lampLensGeometry();
  const lampBody = instanced(scene, bodyGeo, materials.prop, plan.lamps, { castShadow, name: 'road-lamp-posts' });
  const lampLens = instanced(scene, lensGeo, materials.lampHead, plan.lamps, { castShadow: false, name: 'road-lamp-heads' });
  let poolMesh = null;
  if (plan.lamps.length) {
    const poolGeo = new PlaneGeometry(11, 11).rotateX(-Math.PI / 2);
    const pools = plan.lamps.map((l) => ({ ...l, y: l.poolY ?? l.y + 0.07 }));
    poolMesh = instanced(scene, poolGeo, materials.pool, pools, { castShadow: false, name: 'road-lamp-pools' });
    poolMesh.renderOrder = 1;
  }
  if (!lampBody) bodyGeo.dispose();
  if (!lampLens) lensGeo.dispose();

  return {
    group: propsGroup,
    lamps,
    propMeshes,
    lampBody,
    lampLens,
    poolMesh,
    geometries: [...Object.values(kits), bodyGeo, lensGeo],
  };
}
