// BAYSIDE Graphics Module 15: real 3D streetscape geometry and instancing.
// Road/sidewalk meshes remain owned by buildWorld.js. This module adds flush
// road details, curbs/gutters, markings and street furniture without changing
// the road graph, traffic signals, pedestrian graph or vehicle controller.

import {
  BoxGeometry,
  Color,
  CylinderGeometry,
  Euler,
  Float32BufferAttribute,
  Group,
  InstancedMesh,
  Matrix4,
  MeshStandardMaterial,
  Quaternion,
  SphereGeometry,
  TorusGeometry,
  Vector3,
} from 'three';
import RAPIER from '@dimforge/rapier3d-compat';
import { pbrLibrary } from '../render/pbrMaterials.js';
import {
  STREETSCAPE_QUALITY,
  generateStreetscape,
  lodForPlacement,
  validateStreetscape,
} from './streetscapeModel.js';

const UP = new Vector3(0, 1, 0);
const FORWARD = new Vector3(0, 0, 1);
const WHITE = new Color(0xffffff);
const DETAIL_CHUNK_SIZE = 256;

function withWhiteVertexColors(geometry) {
  const count = geometry.getAttribute('position').count;
  const colors = new Float32Array(count * 3);
  colors.fill(1);
  geometry.setAttribute('color', new Float32BufferAttribute(colors, 3));
  return geometry;
}

// Shared unit geometry keeps instance count high while draw calls stay bounded.
// Color attributes are required by the recovered vertex-colored material kit.
const GEOMETRIES = Object.freeze({
  box: withWhiteVertexColors(new BoxGeometry(1, 1, 1)),
  cylinder8: withWhiteVertexColors(new CylinderGeometry(1, 1, 1, 8)),
  cylinder12: withWhiteVertexColors(new CylinderGeometry(1, 1, 1, 12)),
  cylinder16: withWhiteVertexColors(new CylinderGeometry(1, 1, 1, 16)),
  sphere: withWhiteVertexColors(new SphereGeometry(1, 10, 6)),
  torus: withWhiteVertexColors(new TorusGeometry(1, 0.12, 6, 18).rotateX(Math.PI / 2)),
});

function makePbrMaterial(preset, color, options = {}) {
  const material = new MeshStandardMaterial({
    color,
    roughness: options.roughness ?? 0.7,
    metalness: options.metalness ?? 0,
    envMapIntensity: options.envMapIntensity ?? 1,
    emissive: options.emissive ?? 0x000000,
    emissiveIntensity: options.emissiveIntensity ?? 0,
    transparent: options.transparent ?? false,
    opacity: options.opacity ?? 1,
  });
  pbrLibrary.enhance(material, preset, {
    maps: options.maps ?? ['normal', 'roughness'],
    applyFactors: false,
    applyEnv: options.applyEnv ?? true,
  });
  return material;
}

function createPalette(materials) {
  const required = ['road', 'asphalt', 'concrete', 'paver', 'plain', 'metal'];
  for (const name of required) {
    if (!materials[name]) throw new Error(`Streetscape requires the existing ${name} material`);
  }
  const lamp = makePbrMaterial('plastic', '#fff1d6', {
    roughness: 0.38,
    emissive: 0xffd9a0,
    emissiveIntensity: 0.05,
    maps: ['roughness'],
  });
  return {
    road: materials.road,
    asphalt: materials.asphalt,
    concrete: materials.concrete,
    paver: materials.paver,
    plain: materials.plain,
    metal: materials.metal,
    marking: makePbrMaterial('plastic', '#ffffff', { roughness: 0.58, maps: ['roughness'] }),
    wood: makePbrMaterial('wood', '#8b5a35'),
    rust: makePbrMaterial('rust', '#7b4b35'),
    steel: makePbrMaterial('brushedSteel', '#7f8a91'),
    plastic: makePbrMaterial('plastic', '#33434b'),
    glass: pbrLibrary.get('glass', { name: 'streetscape:glass' }),
    lamp,
  };
}

function matrixAt(x, y, z, yaw = 0, scale = 1) {
  return new Matrix4().compose(
    new Vector3(x, y, z),
    new Quaternion().setFromAxisAngle(UP, yaw),
    new Vector3(scale, scale, scale),
  );
}

function localMatrix(root, position, size, rotation = null) {
  const quaternion = rotation
    ? new Quaternion().setFromEuler(new Euler(rotation.x ?? 0, rotation.y ?? 0, rotation.z ?? 0))
    : new Quaternion();
  const local = new Matrix4().compose(
    new Vector3(position.x ?? 0, position.y ?? 0, position.z ?? 0),
    quaternion,
    new Vector3(size.x ?? 1, size.y ?? 1, size.z ?? 1),
  );
  return root.clone().multiply(local);
}

class BatchSet {
  constructor(parent, name, palette) {
    this.parent = parent;
    this.name = name;
    this.palette = palette;
    this.batches = new Map();
    this.meshes = [];
  }

  add(geometry, material, matrix, color = null, castShadow = true) {
    const resolvedMaterial = typeof material === 'string' ? this.palette[material] : material;
    if (!resolvedMaterial || !GEOMETRIES[geometry]) throw new Error(`Unknown streetscape batch material or geometry: ${material}/${geometry}`);
    const key = `${geometry}:${resolvedMaterial.uuid}:${castShadow ? 1 : 0}`;
    let batch = this.batches.get(key);
    if (!batch) {
      batch = { geometry: GEOMETRIES[geometry], material: resolvedMaterial, matrices: [], colors: [], castShadow };
      this.batches.set(key, batch);
    }
    batch.matrices.push(matrix.clone());
    batch.colors.push(color === null ? null : new Color(color));
  }

  build() {
    for (const [key, batch] of this.batches) {
      if (!batch.matrices.length) continue;
      const mesh = new InstancedMesh(batch.geometry, batch.material, batch.matrices.length);
      mesh.name = `${this.name}:${key}`;
      const colored = batch.colors.some(Boolean);
      batch.matrices.forEach((matrix, index) => {
        mesh.setMatrixAt(index, matrix);
        if (colored) mesh.setColorAt(index, batch.colors[index] ?? WHITE);
      });
      mesh.instanceMatrix.needsUpdate = true;
      if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
      mesh.castShadow = batch.castShadow && !batch.material.transparent;
      mesh.receiveShadow = true;
      mesh.computeBoundingSphere();
      mesh.userData.streetscapeBatch = true;
      this.parent.add(mesh);
      this.meshes.push(mesh);
    }
    this.batches.clear();
    return this.meshes;
  }

  dispose() {
    for (const mesh of this.meshes) mesh.dispose?.();
    this.meshes.length = 0;
  }
}

function box(set, root, material, position, size, color = null, rotation = null, castShadow = true) {
  set.add('box', material, localMatrix(root, position, size, rotation), color, castShadow);
}

function cylinder(set, root, material, position, radius, height, color = null, rotation = null, segments = 12, castShadow = true) {
  set.add(`cylinder${segments}`, material, localMatrix(
    root,
    position,
    { x: radius, y: height, z: radius },
    rotation,
  ), color, castShadow);
}

function torus(set, root, material, position, radius, color = null, rotation = null, castShadow = true) {
  set.add('torus', material, localMatrix(
    root,
    position,
    { x: radius, y: radius, z: radius },
    rotation,
  ), color, castShadow);
}

function sphere(set, root, material, position, radius, color = null, castShadow = true) {
  set.add('sphere', material, localMatrix(root, position, { x: radius, y: radius, z: radius }), color, castShadow);
}

function propRoot(item) {
  return matrixAt(item.x, item.y, item.z, item.yaw ?? 0, item.scale ?? 1);
}

function frontOfRoad(item) {
  // With yaw=atan2(tx,tz), local +X points opposite the positive road offset.
  return item.side >= 0 ? 1 : -1;
}

function outerOfRoad(item) {
  return -frontOfRoad(item);
}

function buildBench(item, base, detail) {
  const root = propRoot(item);
  const back = outerOfRoad(item) * 0.28;
  for (const z of [-0.65, 0.65]) {
    box(base, root, 'metal', { x: 0, y: 0.35, z }, { x: 0.13, y: 0.7, z: 0.13 }, '#30383c');
  }
  box(base, root, 'wood', { x: 0, y: 0.72, z: 0 }, { x: 0.58, y: 0.12, z: 1.8 }, '#8b5a35');
  box(base, root, 'wood', { x: back, y: 1.05, z: 0 }, { x: 0.1, y: 0.66, z: 1.8 }, '#8b5a35', { z: outerOfRoad(item) * 0.08 });
  for (const z of [-0.86, 0.86]) box(base, root, 'metal', { x: 0, y: 0.9, z }, { x: 0.55, y: 0.08, z: 0.08 }, '#30383c');
  for (const x of [-0.19, 0, 0.19]) box(detail, root, 'wood', { x, y: 0.795, z: 0 }, { x: 0.15, y: 0.035, z: 1.72 }, '#a87545');
  for (const y of [0.88, 1.08, 1.28]) box(detail, root, 'wood', { x: back, y, z: 0 }, { x: 0.055, y: 0.13, z: 1.72 }, '#a87545');
  for (const z of [-0.65, 0.65]) for (const x of [-0.19, 0.19]) {
    cylinder(detail, root, 'steel', { x, y: 0.79, z }, 0.025, 0.025, '#d5d9dc', { x: Math.PI / 2 }, 8, false);
  }
}

function buildBin(item, base, detail) {
  const root = propRoot(item);
  cylinder(base, root, 'metal', { x: 0, y: 0.55, z: 0 }, 0.38, 1.0, '#35434a', null, 12);
  cylinder(base, root, 'metal', { x: 0, y: 1.08, z: 0 }, 0.42, 0.08, '#53616a', null, 12);
  torus(detail, root, 'steel', { x: 0, y: 1.02, z: 0 }, 0.39, '#9aa7ad');
  for (let index = 0; index < 8; index++) {
    const angle = (index / 8) * Math.PI * 2;
    box(detail, root, 'metal', { x: Math.cos(angle) * 0.39, y: 0.55, z: Math.sin(angle) * 0.39 }, { x: 0.055, y: 0.68, z: 0.055 }, '#52616a', { y: -angle });
  }
  cylinder(detail, root, 'plastic', { x: 0, y: 1.14, z: 0 }, 0.12, 0.04, '#172126', null, 8, false);
}

function buildStreetSign(item, base, detail, traffic = false) {
  const root = propRoot(item);
  const front = frontOfRoad(item);
  cylinder(base, root, 'metal', { x: 0, y: 1.35, z: 0 }, 0.045, 2.7, '#68757c', null, 8);
  if (traffic) {
    cylinder(base, root, 'marking', { x: 0, y: 2.25, z: 0 }, 0.46, 0.055, item.accent ?? '#d6b36a', { z: Math.PI / 2 }, 16);
    cylinder(detail, root, 'plain', { x: front * 0.04, y: 2.25, z: 0 }, 0.31, 0.025, '#f2eee2', { z: Math.PI / 2 }, 16, false);
    box(detail, root, 'plain', { x: front * 0.065, y: 2.25, z: 0 }, { x: 0.018, y: 0.36, z: 0.09 }, '#b74b3e', null, false);
  } else {
    box(base, root, 'plastic', { x: 0, y: 2.65, z: 0 }, { x: 0.09, y: 0.55, z: 1.8 }, '#245c52');
    box(base, root, 'marking', { x: front * 0.055, y: 2.65, z: 0 }, { x: 0.018, y: 0.43, z: 1.62 }, '#f2eee2', null, false);
    for (const y of [2.52, 2.65, 2.78]) box(detail, root, 'plastic', { x: front * 0.07, y, z: 0 }, { x: 0.018, y: 0.055, z: 0.92 - (y - 2.52) * 1.5 }, '#245c52', null, false);
  }
  cylinder(detail, root, 'steel', { x: 0, y: 0.12, z: 0 }, 0.11, 0.24, '#aab4b8', null, 8, false);
}

function buildBusStop(item, base, detail) {
  const root = propRoot(item);
  const outer = outerOfRoad(item);
  const front = frontOfRoad(item);
  for (const x of [-0.48, 0.48]) for (const z of [-1.65, 1.65]) {
    box(base, root, 'metal', { x, y: 1.25, z }, { x: 0.09, y: 2.5, z: 0.09 }, '#53636b');
  }
  box(base, root, 'metal', { x: 0, y: 2.55, z: 0 }, { x: 1.25, y: 0.12, z: 3.8 }, '#53636b');
  box(base, root, 'glass', { x: outer * 0.52, y: 1.35, z: 0 }, { x: 0.055, y: 2.1, z: 3.35 }, null, null, false);
  for (const z of [-1.72, 1.72]) box(base, root, 'glass', { x: 0, y: 1.35, z }, { x: 0.95, y: 2.1, z: 0.055 }, null, null, false);
  box(base, root, 'wood', { x: 0, y: 0.58, z: 0 }, { x: 0.52, y: 0.12, z: 2.4 }, '#8b5a35');
  box(base, root, 'plastic', { x: front * 0.68, y: 2.05, z: 1.35 }, { x: 0.08, y: 0.62, z: 0.52 }, '#245c52');
  box(base, root, 'marking', { x: front * 0.73, y: 2.05, z: 1.35 }, { x: 0.018, y: 0.42, z: 0.36 }, '#f2eee2', null, false);
  for (const z of [-1.5, -0.75, 0, 0.75, 1.5]) box(detail, root, 'steel', { x: 0, y: 2.63, z }, { x: 1.18, y: 0.035, z: 0.045 }, '#aab4b8', null, false);
  for (const z of [-1.1, -0.55, 0, 0.55, 1.1]) box(detail, root, 'wood', { x: 0, y: 0.65, z }, { x: 0.46, y: 0.035, z: 0.38 }, '#a87545', null, false);
  for (const y of [0.45, 1.35, 2.25]) box(detail, root, 'metal', { x: outer * 0.56, y, z: 0 }, { x: 0.04, y: 0.055, z: 3.35 }, '#53636b', null, false);
  for (const y of [1.88, 2.05, 2.22]) box(detail, root, 'plastic', { x: front * 0.75, y, z: 1.35 }, { x: 0.018, y: 0.045, z: 0.25 }, '#245c52', null, false);
}

function buildBikeRack(item, base, detail) {
  const root = propRoot(item);
  for (const z of [-0.65, 0, 0.65]) {
    for (const x of [-0.35, 0.35]) cylinder(base, root, 'steel', { x, y: 0.45, z }, 0.035, 0.9, '#9aa7ad', null, 8);
    cylinder(base, root, 'steel', { x: 0, y: 0.9, z }, 0.035, 0.7, '#9aa7ad', { z: Math.PI / 2 }, 8);
    torus(detail, root, 'steel', { x: 0, y: 0.9, z }, 0.35, '#c3cdd1', { x: -Math.PI / 2 }, false);
  }
}

function buildUtility(item, base, detail) {
  const root = propRoot(item);
  const front = frontOfRoad(item);
  box(base, root, item.surfaceMaterial ?? 'concrete', { x: 0, y: 0.08, z: 0 }, { x: 1.1, y: 0.16, z: 0.8 }, '#b9bcbf');
  box(base, root, 'metal', { x: 0, y: 0.75, z: 0 }, { x: 0.85, y: 1.25, z: 0.65 }, '#66767d');
  box(base, root, 'plain', { x: front * 0.44, y: 0.75, z: 0 }, { x: 0.035, y: 1.05, z: 0.52 }, '#87959a');
  for (let index = 0; index < 4; index++) box(detail, root, 'plastic', { x: front * 0.47, y: 0.48 + index * 0.12, z: 0 }, { x: 0.018, y: 0.035, z: 0.32 }, '#26343a', null, false);
  cylinder(detail, root, 'steel', { x: front * 0.49, y: 0.78, z: 0.17 }, 0.035, 0.04, '#d5d9dc', { z: Math.PI / 2 }, 8, false);
}

function buildLamp(item, base, detail) {
  const root = propRoot(item);
  const front = frontOfRoad(item);
  cylinder(base, root, 'metal', { x: 0, y: 2.8, z: 0 }, 0.09, 5.6, '#53616a', null, 12);
  cylinder(base, root, 'metal', { x: front * 0.62, y: 5.45, z: 0 }, 0.055, 1.25, '#53616a', { z: Math.PI / 2 }, 8);
  box(base, root, 'lamp', { x: front * 1.25, y: 5.35, z: 0 }, { x: 0.55, y: 0.16, z: 0.32 }, '#fff1d6');
  cylinder(detail, root, 'steel', { x: 0, y: 0.16, z: 0 }, 0.16, 0.32, '#9aa7ad', null, 12, false);
  box(detail, root, 'metal', { x: front * 0.55, y: 5.12, z: 0 }, { x: 0.85, y: 0.055, z: 0.055 }, '#53616a', { z: -front * 0.45 }, false);
  box(detail, root, 'lamp', { x: front * 1.25, y: 5.25, z: 0 }, { x: 0.43, y: 0.035, z: 0.24 }, '#fff1d6', null, false);
}

function buildBollard(item, base, detail) {
  const root = propRoot(item);
  cylinder(base, root, 'metal', { x: 0, y: 0.45, z: 0 }, 0.11, 0.9, '#53616a', null, 12);
  sphere(base, root, 'metal', { x: 0, y: 0.9, z: 0 }, 0.11, '#53616a');
  cylinder(base, root, 'marking', { x: 0, y: 0.65, z: 0 }, 0.12, 0.12, item.accent ?? '#d6b36a', null, 12, false);
  torus(detail, root, 'steel', { x: 0, y: 0.18, z: 0 }, 0.13, '#aab4b8', null, false);
}

function buildBarrier(item, base, detail) {
  const root = propRoot(item);
  for (const z of [-0.8, 0.8]) box(base, root, 'metal', { x: 0, y: 0.55, z }, { x: 0.13, y: 1.1, z: 0.13 }, '#66767d');
  for (const y of [0.48, 0.88]) box(base, root, 'metal', { x: 0, y, z: 0 }, { x: 0.12, y: 0.16, z: 1.8 }, '#66767d');
  for (const z of [-0.55, 0, 0.55]) box(detail, root, 'marking', { x: frontOfRoad(item) * 0.07, y: 0.88, z }, { x: 0.018, y: 0.1, z: 0.28 }, item.accent ?? '#d6b36a', null, false);
  for (const z of [-0.8, 0.8]) box(detail, root, 'steel', { x: 0, y: 0.18, z }, { x: 0.42, y: 0.08, z: 0.18 }, '#aab4b8', null, false);
}

function buildInspectionCover(item, base, detail) {
  const root = propRoot(item);
  cylinder(base, root, item.surfaceMaterial ?? 'concrete', { x: 0, y: -0.005, z: 0 }, 0.55, 0.035, '#b9bcbf', null, 16, false);
  cylinder(base, root, 'metal', { x: 0, y: 0.025, z: 0 }, 0.46, 0.05, '#53616a', null, 16, false);
  torus(detail, root, 'steel', { x: 0, y: 0.055, z: 0 }, 0.38, '#9aa7ad', null, false);
  for (const angle of [0, Math.PI / 2, Math.PI, Math.PI * 1.5]) {
    box(detail, root, 'metal', { x: Math.cos(angle) * 0.22, y: 0.06, z: Math.sin(angle) * 0.22 }, { x: 0.28, y: 0.018, z: 0.045 }, '#26343a', { y: -angle }, false);
  }
}

function buildFurniture(item, base, detail) {
  switch (item.kind) {
    case 'bench': buildBench(item, base, detail); break;
    case 'bin': buildBin(item, base, detail); break;
    case 'streetSign': buildStreetSign(item, base, detail, false); break;
    case 'trafficSign': buildStreetSign(item, base, detail, true); break;
    case 'busStop': buildBusStop(item, base, detail); break;
    case 'bikeRack': buildBikeRack(item, base, detail); break;
    case 'utility': buildUtility(item, base, detail); break;
    case 'lamp': buildLamp(item, base, detail); break;
    case 'bollard': buildBollard(item, base, detail); break;
    case 'barrier': buildBarrier(item, base, detail); break;
    case 'inspectionCover': buildInspectionCover(item, base, detail); break;
    default: throw new Error(`Unknown streetscape furniture kind: ${item.kind}`);
  }
}

function buildRoadDetail(item, base, detail) {
  const root = matrixAt(item.x, item.y, item.z, item.yaw ?? 0, item.scale ?? 1);
  const material = item.material ?? 'metal';
  switch (item.kind) {
    case 'manhole':
      cylinder(base, root, material, { x: 0, y: 0, z: 0 }, 0.38, 0.035, '#35434a', null, 16, false);
      torus(detail, root, 'steel', { x: 0, y: 0.025, z: 0 }, 0.32, '#7f8a91', null, false);
      for (const angle of [0, Math.PI / 2]) box(detail, root, 'metal', { x: 0, y: 0.03, z: 0 }, { x: 0.52, y: 0.018, z: 0.045 }, '#26343a', { y: angle }, false);
      break;
    case 'drain':
      box(base, root, material, { x: 0, y: 0, z: 0 }, { x: 0.72, y: 0.045, z: 0.42 }, '#35434a', null, false);
      for (let index = 0; index < 6; index++) box(detail, root, 'steel', { x: -0.27 + index * 0.108, y: 0.035, z: 0 }, { x: 0.045, y: 0.025, z: 0.34 }, '#9aa7ad', null, false);
      break;
    case 'patch':
      box(base, root, material, { x: 0, y: 0, z: 0 }, { x: 2.4, y: 0.018, z: 3.8 }, item.color ?? '#ffffff', null, false);
      for (const z of [-1.1, 0.25, 1.25]) box(detail, root, 'asphalt', { x: 0.25, y: 0.018, z }, { x: 0.045, y: 0.012, z: 0.85 }, '#26343a', { y: 0.35 }, false);
      break;
    case 'inspection':
      cylinder(base, root, material, { x: 0, y: 0, z: 0 }, 0.42, 0.035, '#66767d', null, 16, false);
      torus(detail, root, 'steel', { x: 0, y: 0.025, z: 0 }, 0.34, '#aab4b8', null, false);
      for (const angle of [0, Math.PI / 2, Math.PI, Math.PI * 1.5]) cylinder(detail, root, 'steel', { x: Math.cos(angle) * 0.28, y: 0.035, z: Math.sin(angle) * 0.28 }, 0.025, 0.02, '#d5d9dc', null, 8, false);
      break;
    case 'stud':
      cylinder(base, root, 'marking', { x: 0, y: 0, z: 0 }, 0.055, 0.035, item.color ?? '#f2eee2', null, 8, false);
      sphere(detail, root, 'marking', { x: 0, y: 0.025, z: 0 }, 0.035, item.color ?? '#f2eee2', false);
      break;
    default: throw new Error(`Unknown streetscape road detail: ${item.kind}`);
  }
}

function buildMarking(item, base, detail) {
  const root = matrixAt(item.x, item.y, item.z, item.yaw ?? 0, 1);
  box(base, root, item.material ?? 'marking', { x: 0, y: 0, z: 0 }, item.size, item.color ?? '#f2eee2', null, false);
  if (item.kind === 'zebra') {
    for (const x of [-2.8, 2.8]) cylinder(detail, root, 'marking', { x, y: 0.025, z: 0 }, 0.035, 0.02, '#ffffff', null, 8, false);
  } else {
    for (const z of [-0.65, 0, 0.65]) cylinder(detail, root, 'marking', { x: 0, y: 0.025, z }, 0.025, 0.018, '#ffffff', null, 8, false);
  }
}

function buildCrossing(item, base, detail) {
  const root = matrixAt(item.x, item.y, item.z, item.yaw ?? 0, 1);
  if (item.kind === 'curbRamp') {
    box(base, root, item.material ?? 'concrete', { x: 0, y: 0, z: 0 }, item.size, item.color ?? '#c9c4b8', { x: -0.16 }, false);
    for (const x of [-1.15, 1.15]) box(detail, root, 'concrete', { x, y: 0.08, z: 0 }, { x: 0.12, y: 0.18, z: 1.25 }, '#b9bcbf', null, false);
  } else if (item.kind === 'tactile') {
    box(base, root, item.material ?? 'concrete', { x: 0, y: 0, z: 0 }, item.size, item.color ?? '#d6b36a', null, false);
    for (let x = -0.42; x <= 0.42; x += 0.28) for (let z = -0.25; z <= 0.25; z += 0.25) {
      cylinder(detail, root, 'concrete', { x, y: 0.04, z }, 0.045, 0.035, '#e0b84f', null, 8, false);
    }
  } else if (item.kind === 'zebra') {
    buildMarking(item, base, detail);
  } else {
    throw new Error(`Unknown streetscape crossing kind: ${item.kind}`);
  }
}

function buildCurb(item, base, detail) {
  const dx = item.end.x - item.start.x;
  const dy = item.end.y - item.start.y;
  const dz = item.end.z - item.start.z;
  const length = Math.hypot(dx, dy, dz);
  if (length < 0.01) return;
  const direction = new Vector3(dx, dy, dz).normalize();
  const root = new Matrix4().compose(
    new Vector3((item.start.x + item.end.x) / 2, (item.start.y + item.end.y) / 2, (item.start.z + item.end.z) / 2),
    new Quaternion().setFromUnitVectors(FORWARD, direction),
    new Vector3(1, 1, 1),
  );
  box(base, root, item.material ?? 'concrete', { x: 0, y: 0, z: 0 }, { x: item.width, y: item.height, z: length + 0.04 }, '#c9c4b8', null, false);
  box(base, root, item.gutterMaterial ?? 'asphalt', { x: item.side * 0.3, y: -0.075, z: 0 }, { x: 0.38, y: 0.025, z: length + 0.02 }, '#66767d', null, false);
  for (const z of [-length * 0.25, length * 0.25]) box(detail, root, 'plain', { x: 0, y: 0.01, z }, { x: item.width + 0.015, y: item.height + 0.01, z: 0.025 }, '#8d867a', null, false);
}

function addCollisionProxy(physics, item, localPosition, halfExtents) {
  if (!physics || !item.collider) return false;
  const root = propRoot(item);
  const world = localMatrix(root, localPosition, { x: 1, y: 1, z: 1 });
  const position = new Vector3().setFromMatrixPosition(world);
  const rotation = new Quaternion().setFromAxisAngle(UP, item.yaw ?? 0);
  const scale = item.scale ?? 1;
  physics.createCollider(
    RAPIER.ColliderDesc.cuboid(halfExtents.x * scale, halfExtents.y * scale, halfExtents.z * scale)
      .setTranslation(position.x, position.y, position.z)
      .setRotation(rotation),
  );
  return true;
}

function addFurnitureCollision(physics, item) {
  switch (item.kind) {
    case 'busStop':
      // Only the outer glass/back panel is solid; the walking side stays open.
      return addCollisionProxy(physics, item, { x: outerOfRoad(item) * 0.52, y: 1.1, z: 0 }, { x: 0.08, y: 1.1, z: 1.7 });
    case 'utility':
      return addCollisionProxy(physics, item, { x: 0, y: 0.75, z: 0 }, { x: 0.45, y: 0.65, z: 0.33 });
    case 'lamp':
      return addCollisionProxy(physics, item, { x: 0, y: 2.8, z: 0 }, { x: 0.11, y: 2.8, z: 0.11 });
    case 'barrier':
      return addCollisionProxy(physics, item, { x: 0, y: 0.55, z: 0 }, { x: 0.13, y: 0.55, z: 0.9 });
    default:
      return false;
  }
}

function chunkForItem(item) {
  const x = item.x ?? (item.start.x + item.end.x) / 2;
  const z = item.z ?? (item.start.z + item.end.z) / 2;
  return { x, z, key: `${Math.floor(x / DETAIL_CHUNK_SIZE)}:${Math.floor(z / DETAIL_CHUNK_SIZE)}` };
}

/**
 * Build the Module 15 scene layer.
 * @returns {{group:Group, diagnostics:Function, setNight:Function, update:Function, dispose:Function}}
 */
export function buildStreetscape({
  scene,
  physics,
  ground,
  materials,
  quality = 'high',
  junctions = [],
  roundabouts = [],
  existingProps = [],
  blocked = null,
  seed,
}) {
  if (!scene || !ground) throw new Error('buildStreetscape requires scene and ground');
  const palette = createPalette(materials);
  const ownedMaterials = [palette.marking, palette.wood, palette.rust, palette.steel, palette.plastic, palette.lamp];
  const group = new Group();
  group.name = 'bayside-streetscape-module-15';
  scene.add(group);

  const result = generateStreetscape(ground, {
    quality, junctions, roundabouts, existingProps, blocked, seed,
  });
  const chunks = new Map();
  const chunkFor = (item) => {
    const info = chunkForItem(item);
    let chunk = chunks.get(info.key);
    if (!chunk) {
      const chunkGroup = new Group();
      chunkGroup.name = `streetscape-detail:${info.key}`;
      chunkGroup.visible = false;
      group.add(chunkGroup);
      const baseGroup = new Group();
      baseGroup.name = `streetscape-base:${info.key}`;
      group.add(baseGroup);
      chunk = {
        key: info.key,
        group: chunkGroup,
        baseGroup,
        baseSet: new BatchSet(baseGroup, `streetscape-base:${info.key}`, palette),
        set: new BatchSet(chunkGroup, `streetscape-detail:${info.key}`, palette),
        items: [],
        center: { x: 0, z: 0 },
        radius: 0,
      };
      chunks.set(info.key, chunk);
    }
    chunk.items.push(item);
    return chunk;
  };

  let collisionProxies = 0;
  const addItem = (item, builder) => {
    const chunk = chunkFor(item);
    builder(item, chunk.baseSet, chunk.set);
    if (item.category === 'furniture' && item.collider && addFurnitureCollision(physics, item)) collisionProxies++;
  };

  for (const item of result.roadDetails) addItem(item, buildRoadDetail);
  for (const item of result.markings) addItem(item, buildMarking);
  for (const item of result.furniture) addItem(item, buildFurniture);
  for (const item of result.crossings) addItem(item, buildCrossing);
  for (const item of result.curbs) addItem(item, buildCurb);
  for (const chunk of chunks.values()) {
    chunk.baseSet.build();
    chunk.set.build();
    chunk.center.x = chunk.items.reduce((sum, item) => sum + chunkForItem(item).x, 0) / chunk.items.length;
    chunk.center.z = chunk.items.reduce((sum, item) => sum + chunkForItem(item).z, 0) / chunk.items.length;
    chunk.radius = chunk.items.reduce((radius, item) => {
      const info = chunkForItem(item);
      return Math.max(radius, Math.hypot(info.x - chunk.center.x, info.z - chunk.center.z) + 8);
    }, 0);
  }

  let currentFocus = null;
  let visibleDetailChunks = 0;
  let visibleBaseChunks = 0;
  let lastNight = 0;
  const activeQuality = () => pbrLibrary.quality;
  const update = (focus = null) => {
    currentFocus = focus ? { x: focus.x, z: focus.z } : null;
    const config = STREETSCAPE_QUALITY[activeQuality()] ?? STREETSCAPE_QUALITY.high;
    const baseRadius = config.baseRadius ?? 320;
    visibleDetailChunks = 0;
    visibleBaseChunks = 0;
    for (const chunk of chunks.values()) {
      const distance = currentFocus
        ? Math.hypot(chunk.center.x - currentFocus.x, chunk.center.z - currentFocus.z)
        : Infinity;
      const baseVisible = !currentFocus || distance - chunk.radius <= baseRadius;
      chunk.baseGroup.visible = baseVisible;
      if (baseVisible) visibleBaseChunks++;
      const visible = Boolean(currentFocus) && distance - chunk.radius <= config.detailRadius;
      chunk.group.visible = visible;
      if (visible) visibleDetailChunks++;
    }
    return visibleDetailChunks;
  };
  const setNight = (night) => {
    lastNight = Math.max(0, Math.min(1, Number(night) || 0));
    palette.lamp.emissiveIntensity = 0.05 + lastNight * 3.5;
  };
  const diagnostics = () => {
    const validation = validateStreetscape(result, ground, junctions);
    const qualityNow = activeQuality();
    let baseDrawCalls = 0;
    let detailDrawCalls = 0;
    let triangles = 0;
    const countTriangles = (meshes, visibleOnly = false) => {
      let count = 0;
      for (const mesh of meshes) {
        if (visibleOnly && !mesh.parent.visible) continue;
        const geometry = mesh.geometry;
        const perInstance = (geometry.index?.count ?? geometry.getAttribute('position').count) / 3;
        count += perInstance * mesh.count;
      }
      return count;
    };
    for (const chunk of chunks.values()) {
      if (chunk.baseGroup.visible) {
        baseDrawCalls += chunk.baseSet.meshes.length;
        triangles += countTriangles(chunk.baseSet.meshes, true);
      }
      detailDrawCalls += chunk.group.visible ? chunk.set.meshes.length : 0;
      if (chunk.group.visible) triangles += countTriangles(chunk.set.meshes, true);
    }
    return {
      module: 'STREETSCAPE_MODULE_15',
      seed: result.seed,
      quality: qualityNow,
      placementQuality: quality,
      signature: result.signature,
      counts: result.counts,
      placements: result.items.length + result.curbs.length,
      furniture: result.furniture.length,
      roadDetails: result.roadDetails.length,
      markings: result.markings.length,
      curbs: result.curbs.length,
      crossings: result.crossings.length,
      districts: result.counts.byDistrict,
      kinds: result.counts.byKind,
      detailChunks: chunks.size,
      visibleBaseChunks,
      visibleDetailChunks,
      baseRadius: (STREETSCAPE_QUALITY[qualityNow] ?? STREETSCAPE_QUALITY.high).baseRadius ?? 320,
      detailRadius: (STREETSCAPE_QUALITY[qualityNow] ?? STREETSCAPE_QUALITY.high).detailRadius,
      baseDrawCalls,
      detailDrawCalls,
      drawCalls: baseDrawCalls + detailDrawCalls,
      triangles: Math.round(triangles),
      collisionProxies,
      night: lastNight,
      focus: currentFocus ? { ...currentFocus } : null,
      validation,
      lodSample: result.furniture[0] ? lodForPlacement(result.furniture[0], currentFocus, qualityNow) : 'far',
    };
  };
  const dispose = () => {
    for (const chunk of chunks.values()) {
      chunk.baseSet.dispose();
      chunk.set.dispose();
    }
    scene.remove(group);
    chunks.clear();
    for (const material of ownedMaterials) pbrLibrary.release(material);
  };
  update(null);
  setNight(0);
  return { group, diagnostics, setNight, update, dispose, placements: result };
}
