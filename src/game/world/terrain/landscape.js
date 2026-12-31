// Module 11 landscape detail: instanced coastal vegetation, trees, bushes, rocks, boulders,
// grass, flowers, sea oats, pebbles, shells and driftwood.
// Large vegetation/rock placements are deterministic and grouped into 700 m instanced
// chunks (frustum-culled by Three). Small ground detail is generated per 125 m chunk and
// streamed around the player with distance-based visibility and disposal.
import {
  BufferAttribute,
  BufferGeometry,
  Color,
  ConeGeometry,
  CylinderGeometry,
  DoubleSide,
  IcosahedronGeometry,
  InstancedMesh,
  Matrix4,
  MeshStandardMaterial,
  Quaternion,
  Vector3,
} from 'three';
import RAPIER from '@dimforge/rapier3d-compat';
import { loadModelPieces } from '../../assets/modelPack.js';
import { Ex, a5, i5, seededRandom } from '../../audio/audioEngine.js';
import { mergeGeometries } from '../../core/geometry.js';
import { h9 } from '../buildingKit.js';
import { h7, o7, p7 } from '../layout.js';
import { bT, yT } from '../../ui/mapDrawing.js';
import { inViceCity, onViceBeach } from '../viceLayout.js';
import { clusteredFoliage } from './cluster.js';
import { createLeafTexture } from './textures.js';
import {
  DETAIL_RELEASE_MARGIN,
  TERRAIN_CHUNK_SIZE,
  TERRAIN_QUALITY,
  TERRAIN_WORLD_SIZE,
  getTerrainQuality,
} from './quality.js';

const UP = new Vector3(0, 1, 0);
const TAU = Math.PI * 2;
const LARGE_CHUNK = 700;
const LARGE_KINDS = ['palmTall', 'palmLean', 'palmGroup', 'oakTrunk', 'oakLeaves', 'pine', 'bushA', 'bushB', 'rockA', 'rockB'];
const SMALL_KINDS = ['grass', 'oats', 'flower', 'pebble', 'shell', 'driftwood'];

// ---------------------------------------------------------------------------
// Geometry builders (no DOM, deterministic)
// ---------------------------------------------------------------------------

export function createGrassGeometry(seed = 1, options = {}) {
  const blades = options.blades ?? 8;
  const height = options.height ?? 0.82;
  const spread = options.spread ?? 0.52;
  const widthBase = options.width ?? 0.07;
  const segments = 2;
  const rng = seededRandom(seed);
  const positions = [];
  const normals = [];
  const colors = [];
  const indices = [];
  const baseColor = options.baseColor ?? [0.17, 0.27, 0.075];
  const tipColor = options.tipColor ?? [0.36, 0.48, 0.17];
  for (let b = 0; b < blades; b++) {
    const yaw = rng() * TAU;
    const dist = Math.sqrt(rng()) * spread;
    const bx = Math.cos(yaw) * dist;
    const bz = Math.sin(yaw) * dist;
    const dir = yaw + (rng() - 0.5) * 1.3;
    const dx = Math.cos(dir);
    const dz = Math.sin(dir);
    const sx = -dz;
    const sz = dx;
    const bladeH = height * (0.62 + rng() * 0.55);
    const bend = 0.12 + rng() * 0.34;
    const width = widthBase * (0.75 + rng() * 0.55);
    const first = positions.length / 3;
    for (let s = 0; s <= segments; s++) {
      const t = s / segments;
      const halfW = Math.max(0.004, width * (1 - t * 0.94) * 0.5);
      const cx = bx + dx * bend * t * t * bladeH;
      const cz = bz + dz * bend * t * t * bladeH;
      const cy = t * bladeH;
      positions.push(cx - sx * halfW, cy, cz - sz * halfW, cx + sx * halfW, cy, cz + sz * halfW);
      normals.push(0, 1, 0, 0, 1, 0);
      const r = baseColor[0] + (tipColor[0] - baseColor[0]) * t;
      const g = baseColor[1] + (tipColor[1] - baseColor[1]) * t;
      const bl = baseColor[2] + (tipColor[2] - baseColor[2]) * t;
      colors.push(r, g, bl, r, g, bl);
    }
    for (let s = 0; s < segments; s++) {
      const a = first + s * 2;
      const c = a + 1;
      const d = a + 2;
      const e = a + 3;
      indices.push(a, d, c, c, d, e);
    }
  }
  const geometry = new BufferGeometry();
  geometry.setAttribute('position', new BufferAttribute(new Float32Array(positions), 3));
  geometry.setAttribute('normal', new BufferAttribute(new Float32Array(normals), 3));
  geometry.setAttribute('color', new BufferAttribute(new Float32Array(colors), 3));
  geometry.setIndex(new BufferAttribute(new Uint16Array(indices), 1));
  geometry.computeBoundingSphere();
  return geometry;
}

export function createFlowerGeometry(seed = 21) {
  const rng = seededRandom(seed);
  const positions = [];
  const normals = [];
  const colors = [];
  const indices = [];
  const addQuad = (p1, p2, p3, p4, color) => {
    const base = positions.length / 3;
    for (const p of [p1, p2, p3, p4]) {
      positions.push(p[0], p[1], p[2]);
      normals.push(0, 1, 0);
      colors.push(color[0], color[1], color[2]);
    }
    indices.push(base, base + 1, base + 2, base, base + 2, base + 3);
  };
  const stemH = 0.26 + rng() * 0.16;
  const green = [0.16, 0.3, 0.08];
  addQuad([-0.012, 0, 0], [0.012, 0, 0], [0.006, stemH, 0], [-0.006, stemH, 0], green);
  addQuad([0, 0, -0.012], [0, 0, 0.012], [0, stemH, 0.006], [0, stemH, -0.006], green);
  const petals = 5;
  const petalColor = [0.92, 0.9, 0.86];
  for (let i = 0; i < petals; i++) {
    const a = (i / petals) * TAU + rng() * 0.2;
    const len = 0.085 + rng() * 0.035;
    const wide = 0.042 + rng() * 0.02;
    const ca = Math.cos(a);
    const sa = Math.sin(a);
    const px = -sa;
    const pz = ca;
    const y = stemH + 0.015;
    addQuad(
      [0, y, 0],
      [ca * len * 0.5 + px * wide, y + 0.03, sa * len * 0.5 + pz * wide],
      [ca * len, y + 0.012, sa * len],
      [ca * len * 0.5 - px * wide, y + 0.03, sa * len * 0.5 - pz * wide],
      petalColor,
    );
  }
  const geometry = new BufferGeometry();
  geometry.setAttribute('position', new BufferAttribute(new Float32Array(positions), 3));
  geometry.setAttribute('normal', new BufferAttribute(new Float32Array(normals), 3));
  geometry.setAttribute('color', new BufferAttribute(new Float32Array(colors), 3));
  geometry.setIndex(new BufferAttribute(new Uint16Array(indices), 1));
  geometry.computeBoundingSphere();
  return geometry;
}

export function createShellGeometry() {
  const positions = [];
  const normals = [];
  const indices = [];
  const segments = 7;
  positions.push(0, 0.035, 0);
  normals.push(0, 1, 0);
  for (let i = 0; i <= segments; i++) {
    const a = -1.05 + (i / segments) * 2.1;
    const r = 0.14 * (0.86 + 0.14 * Math.cos((i / segments - 0.5) * Math.PI));
    positions.push(Math.sin(a) * r, 0.015 - Math.cos(a) * 0.015, Math.cos(a) * r);
    normals.push(0, 1, 0);
  }
  for (let i = 1; i <= segments; i++) indices.push(0, i, i + 1);
  const geometry = new BufferGeometry();
  geometry.setAttribute('position', new BufferAttribute(new Float32Array(positions), 3));
  geometry.setAttribute('normal', new BufferAttribute(new Float32Array(normals), 3));
  geometry.setIndex(new BufferAttribute(new Uint16Array(indices), 1));
  geometry.computeBoundingSphere();
  return geometry;
}

export function createDriftwoodGeometry(seed = 61) {
  const rng = seededRandom(seed);
  const geometry = new CylinderGeometry(0.055, 0.11, 1.9, 7, 5).toNonIndexed();
  geometry.rotateZ(Math.PI / 2);
  const pos = geometry.getAttribute('position');
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const z = pos.getZ(i);
    const kx = Math.sin(x * 1.7) * 0.1 + (rng() - 0.5) * 0.015;
    const kz = Math.sin(x * 2.3 + 0.7) * 0.08 + (rng() - 0.5) * 0.015;
    pos.setXYZ(i, x, y * 0.9 + kx * 0.5, z + kz);
  }
  geometry.computeVertexNormals();
  geometry.computeBoundingSphere();
  return geometry;
}

export function makeRockGeometry(seed = 8) {
  const rng = seededRandom(seed);
  const geo = new IcosahedronGeometry(1, 1);
  const pos = geo.getAttribute('position');
  const size = new Map();
  for (let i = 0; i < pos.count; i++) {
    const key = `${pos.getX(i).toFixed(3)},${pos.getY(i).toFixed(3)},${pos.getZ(i).toFixed(3)}`;
    let s = size.get(key);
    if (s === undefined) {
      s = 0.65 + rng() * 0.65;
      size.set(key, s);
    }
    pos.setXYZ(i, pos.getX(i) * s, pos.getY(i) * s * 0.72, pos.getZ(i) * s);
  }
  geo.computeVertexNormals();
  geo.computeBoundingSphere();
  return geo;
}

function makePineGeometry(seed = 5) {
  const rng = seededRandom(seed);
  const parts = [];
  for (let n = 0; n < 6; n++) {
    const cone = new ConeGeometry(2.5 - n * 0.34, 2.3, 11, 1, true);
    const pos = cone.getAttribute('position');
    for (let i = 0; i < pos.count; i++) {
      if (pos.getY(i) < 0) {
        const s = 0.7 + rng() * 0.5;
        pos.setXYZ(i, pos.getX(i) * s, pos.getY(i) + (rng() - 0.5) * 0.6, pos.getZ(i) * s);
      }
    }
    cone.translate(0, 2.2 + n * 1.05, 0);
    cone.computeVertexNormals();
    parts.push(cone);
  }
  return mergeGeometries(parts);
}


function modelGeometry(name) {
  const pieces = loadModelPieces(name).pieces;
  const parts = [];
  for (const piece of pieces) {
    for (const part of piece.parts) {
      const g = part.geometry.clone();
      g.deleteAttribute('uv');
      g.deleteAttribute('glow');
      g.translate(piece.pivot.x, piece.pivot.y, piece.pivot.z);
      parts.push(g);
    }
  }
  return mergeGeometries(parts);
}

// ---------------------------------------------------------------------------
// Deterministic large vegetation / rock placement plan
// ---------------------------------------------------------------------------

/**
 * Plan all large landscape placements (palms, oaks, pines, bushes, rocks, boulders).
 * Pure with respect to rendering: only needs the ground height/road helper.
 * Returns [{ kind, x, y, z, rot, scale, sy, color:[r,g,b], collide }].
 */
export function planLandscape(ground, options = {}) {
  const rng = seededRandom(options.seed ?? 99);
  const out = [];
  const add = (kind, x, y, z, scale, rot, shade = 0.18, collide = 0, sy = 1) => {
    const f = 1 - shade + rng() * shade * 2;
    out.push({
      kind,
      x,
      y,
      z,
      rot,
      scale,
      sy,
      color: [f * (1 + (rng() - 0.5) * shade), f, f * (1 - shade / 2)],
      collide,
    });
  };
  const palm = (x, z, chooseVariant = true) => {
    const y = ground.heightAt(x, z);
    const s = 0.8 + rng() * 0.35;
    const rot = rng() * TAU;
    const kind = chooseVariant ? ['palmTall', 'palmLean', 'palmGroup'][Math.floor(rng() * 3)] : 'palmTall';
    add(kind, x, y - 0.1, z, s * 0.85, rot, 0.1, 0.28 * s, 1.12);
  };
  const oak = (x, z, collide = false) => {
    const y = ground.heightAt(x, z);
    const s = 0.75 + rng() * 0.6;
    const rot = rng() * TAU;
    add('oakTrunk', x, y - 0.15, z, s, rot, 0.1, collide ? 0.3 * s : 0, 1.2);
    add('oakLeaves', x, y - 0.15, z, s, rot, 0.24, 0, 1.08);
  };
  const bush = (x, z, kind = null) => {
    const y = ground.heightAt(x, z);
    add(kind ?? (rng() < 0.5 ? 'bushA' : 'bushB'), x, y - 0.1, z, 0.55 + rng() * 0.75, rng() * TAU, 0.22, 0, 0.85);
  };
  const rock = (x, z, scale, kind = null, collide = 0, palette = 0) => {
    const y = ground.heightAt(x, z);
    const f = 0.8 + rng() * 0.34;
    out.push({
      kind: kind ?? (rng() < 0.5 ? 'rockA' : 'rockB'),
      x,
      y: y + scale * (0.05 + rng() * 0.18),
      z,
      rot: rng() * TAU,
      scale,
      sy: 0.78 + rng() * 0.42,
      // Warm sandstone/basalt greys in linear space; raw white read as painted foam in sunlight.
      color: palette ? [f * 0.38, f * 0.335, f * 0.275] : [f * 0.29, f * 0.3, f * 0.32],
      collide,
    });
  };

  // 1. Original coastal boulevard and garden plants from the street-furniture pass.
  for (let x = o7.x0 + 6; x < o7.x1; x += 17) {
    if (Math.abs(x + 200) > 12) palm(x + (rng() - 0.5) * 4, 1231 + (rng() - 0.5) * 2, false);
  }
  for (let x = -405; x < 420; x += 22) {
    if ([-240, -80, 80, 240].some((a) => Math.abs(x - a) < 13)) continue;
    if (x > p7.x - 45 && x < p7.x + 45) continue;
    palm(x, 1190.2, false);
    oak(x, 1070.4, true);
    oak(x, 969.8, true);
  }
  for (const [x, z] of h9.oaks) oak(x, z, true);
  for (const [x, z] of h9.palms) palm(x, z, true);
  for (const [x, z] of h9.bushes) bush(x, z);

  // 2. Coastal palms along the southern beach belt.
  for (let i = 0; i < 90; i++) {
    const x = -640 + rng() * 1280;
    const z = 1242 + rng() * 50;
    const n = yT(x, z);
    if (n > 28 && n < 80 && Math.abs(x + 200) > 14 && Math.abs(x) > 40 && ground.roadDistance(x, z) > 14) {
      palm(x, z, true);
    }
  }

  // 3. Original inland scatter (trees on hills, pine forest, oaks, bushes, shore rocks).
  let trees = 0;
  let bushes = 0;
  let rocks = 0;
  for (let i = 0; i < 60000 && (trees < 4200 || bushes < 2600 || rocks < 900); i++) {
    const x = (rng() - 0.5) * 3200;
    const z = (rng() - 0.5) * 3200;
    const n = yT(x, z);
    if (n < 4 || (Math.abs(x) < 455 && z > 895)) continue;
    const roadD = ground.roadDistance(x, z);
    if (roadD < 10 || h7.some((p) => Math.hypot(x - p.x, z - p.z) < 20) || (x > 930 && x < 1060 && z > 60 && z < 250)) continue;
    const beach = bT(x, z);
    const h = ground.heightAt(x, z);
    if (n < 45) {
      if (beach < 0.3 && rocks < 900) {
        const s = 0.6 + rng() ** 2 * 3.2;
        rock(x, z, s, null, roadD < 14 && s > 1.4 ? Math.min(1.8, s * 0.5) : 0, 1);
        rocks++;
      }
    } else if ((beach > 0.4 && n < 75) || (a5(x * 0.0055 + 11, z * 0.0055, 3) > 0.04 && trees < 4200)) {
      if (h > 26 || a5(x * 0.003, z * 0.003 + 8, 2) > 0.1) {
        const s = 0.65 + rng() * 0.75;
        add('pine', x, h - 0.3, z, s, rng() * 6, 0.22, roadD < 14 ? 0.35 * s : 0, 1.15);
        trees++;
      } else {
        oak(x, z, roadD < 14);
        trees++;
      }
    } else if (rng() < 0.08 && trees < 4200) {
      oak(x, z, roadD < 14);
      trees++;
    } else if (bushes < 2600) {
      bush(x, z);
      bushes++;
    }
  }

  // 4. Module 11 coastal cliff boulders and hilltop rock outcrops.
  let boulders = 0;
  for (let i = 0; i < 7000 && boulders < 320; i++) {
    const x = (rng() - 0.5) * 3050;
    const z = (rng() - 0.5) * 3050;
    const n = yT(x, z);
    if (n < 3 || n > 62) continue;
    if (bT(x, z) > 0.42) continue;
    const roadD = ground.roadDistance(x, z);
    if (roadD < 11) continue;
    const h = ground.heightAt(x, z);
    if (h < 0.5 || h > 64) continue;
    const slope =
      Math.abs(ground.heightAt(x + 2.2, z) - ground.heightAt(x - 2.2, z)) * 0.25 +
      Math.abs(ground.heightAt(x, z + 2.2) - ground.heightAt(x, z - 2.2)) * 0.25;
    if (slope < 0.32 && a5(x * 0.02 + 5, z * 0.02, 2) < 0.12) continue;
    const s = 1.1 + rng() * 3.6;
    rock(x, z, s, i % 2 ? 'rockA' : 'rockB', roadD < 16 ? Math.min(2.2, 0.55 * s) : 0, 1);
    boulders++;
  }
  let outcrops = 0;
  for (let i = 0; i < 3000 && outcrops < 170; i++) {
    const x = (rng() - 0.5) * 3000;
    const z = (rng() - 0.5) * 3000;
    const n = yT(x, z);
    if (n < 70) continue;
    const h = ground.heightAt(x, z);
    if (h < 30 || h > 130) continue;
    const roadD = ground.roadDistance(x, z);
    if (roadD < 12) continue;
    const s = 0.9 + rng() * 2.8;
    rock(x, z, s, i % 2 ? 'rockA' : 'rockB', roadD < 16 ? Math.min(1.8, 0.5 * s) : 0, 0);
    outcrops++;
  }

  return out;
}

// ---------------------------------------------------------------------------
// Instanced streaming detail
// ---------------------------------------------------------------------------

function windMaterial(material, timeUniform, strength = 0.3) {
  material.onBeforeCompile = (shader) => {
    shader.uniforms.uWindTime = timeUniform;
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nuniform float uWindTime;')
      .replace(
        '#include <begin_vertex>',
        `#include <begin_vertex>
  #ifdef USE_INSTANCING
    vec3 wAnchor = instanceMatrix[3].xyz;
  #else
    vec3 wAnchor = vec3(0.0);
  #endif
  float wSway = sin(uWindTime * 1.7 + wAnchor.x * 0.21 + wAnchor.z * 0.17) * 0.65
    + sin(uWindTime * 3.3 + wAnchor.x * 0.47 + wAnchor.z * 0.29) * 0.35;
  float wBend = max(position.y, 0.0);
  wBend *= wBend;
  transformed.x += wSway * wBend * ${strength.toFixed(3)};
  transformed.z += wSway * wBend * ${(strength * 0.6).toFixed(3)};`,
      );
  };
  material.customProgramCacheKey = () => `bayside-terrain-wind-${strength}`;
  return material;
}

function disposeChunkMeshes(scene, chunk) {
  for (const entry of chunk.meshes) {
    scene.remove(entry.mesh);
    entry.mesh.dispose();
  }
  chunk.meshes.length = 0;
}

function chunkKey(cx, cz) {
  return cx * 1024 + cz;
}

/**
 * Build the landscape detail layer. Needs the scene, Rapier world and ground helper.
 * Quality follows terrain quality ranges / densities.
 */
export function createLandscapeDetail(scene, physics, ground, options = {}) {
  const qualityName = typeof options.quality === 'string' ? options.quality : options.quality?.name;
  let quality = getTerrainQuality(qualityName);
  const seed = options.seed ?? 2027;
  const windTime = { value: 0 };
  const leafTexture = createLeafTexture(128, 41);

  const palmMaterial = new MeshStandardMaterial({
    vertexColors: true,
    roughness: 0.9,
    envMapIntensity: 0.5,
    side: DoubleSide,
  });
  const barkMaterial = new MeshStandardMaterial({ color: 6047026, roughness: 0.95, envMapIntensity: 0.4 });
  const leafMaterial = new MeshStandardMaterial({
    map: leafTexture,
    alphaTest: 0.45,
    side: DoubleSide,
    roughness: 0.9,
    envMapIntensity: 0.5,
  });
  const pineMaterial = new MeshStandardMaterial({
    color: 3362865,
    side: DoubleSide,
    flatShading: true,
    roughness: 0.93,
    envMapIntensity: 0.4,
  });
  const rockMaterial = new MeshStandardMaterial({
    color: 0xffffff,
    roughness: 1,
    flatShading: true,
    envMapIntensity: 0.35,
  });
  const grassMaterial = windMaterial(
    new MeshStandardMaterial({
      vertexColors: true,
      roughness: 0.92,
      side: DoubleSide,
      envMapIntensity: 0.3,
    }),
    windTime,
    0.34,
  );
  const oatsMaterial = windMaterial(
    new MeshStandardMaterial({
      vertexColors: true,
      roughness: 0.9,
      side: DoubleSide,
      envMapIntensity: 0.3,
    }),
    windTime,
    0.5,
  );
  const flowerMaterial = windMaterial(
    new MeshStandardMaterial({
      vertexColors: true,
      roughness: 0.86,
      side: DoubleSide,
      envMapIntensity: 0.3,
    }),
    windTime,
    0.18,
  );
  const pebbleMaterial = new MeshStandardMaterial({ color: 0x8a8172, roughness: 0.92, flatShading: true });
  const shellMaterial = new MeshStandardMaterial({
    color: 0xf1e6d4,
    roughness: 0.5,
    side: DoubleSide,
    envMapIntensity: 0.7,
  });
  const driftwoodMaterial = new MeshStandardMaterial({ color: 0xb8a88f, roughness: 0.96, flatShading: true });

  const geometries = {
    palmTall: modelGeometry('palmTall'),
    palmLean: modelGeometry('palmLean'),
    palmGroup: modelGeometry('palmGroup'),
    oakTrunk: new CylinderGeometry(0.18, 0.34, 3.4, 7).translate(0, 1.7, 0),
    oakLeaves: clusteredFoliage(seededRandom(3), 38, 2.7, 2.2, 4.6, 2.2),
    pine: makePineGeometry(5),
    bushA: clusteredFoliage(seededRandom(4), 12, 0.9, 0.55, 0.55, 1.1),
    bushB: clusteredFoliage(seededRandom(14), 10, 1.05, 0.62, 0.6, 1.15),
    rockA: makeRockGeometry(8),
    rockB: makeRockGeometry(18),
  };
  const materialFor = {
    palmTall: palmMaterial,
    palmLean: palmMaterial,
    palmGroup: palmMaterial,
    oakTrunk: barkMaterial,
    oakLeaves: leafMaterial,
    pine: pineMaterial,
    bushA: leafMaterial,
    bushB: leafMaterial,
    rockA: rockMaterial,
    rockB: rockMaterial,
  };
  const shadowFor = {
    palmTall: true,
    palmLean: true,
    palmGroup: true,
    oakTrunk: true,
    oakLeaves: true,
    pine: true,
    bushA: false,
    bushB: false,
    rockA: true,
    rockB: true,
  };

  const smallDefinitions = {
    grass: {
      geometry: createGrassGeometry(seed + 1, { blades: 8, height: 0.82, spread: 0.54 }),
      material: grassMaterial,
      shadow: false,
    },
    oats: {
      geometry: createGrassGeometry(seed + 2, {
        blades: 7,
        height: 1.2,
        spread: 0.36,
        width: 0.05,
        baseColor: [0.3, 0.3, 0.14],
        tipColor: [0.58, 0.54, 0.28],
      }),
      material: oatsMaterial,
      shadow: false,
    },
    flower: { geometry: createFlowerGeometry(seed + 3), material: flowerMaterial, shadow: false },
    pebble: {
      geometry: new IcosahedronGeometry(0.13, 0).scale(1, 0.55, 0.82),
      material: pebbleMaterial,
      shadow: false,
    },
    shell: { geometry: createShellGeometry(), material: shellMaterial, shadow: false },
    driftwood: { geometry: createDriftwoodGeometry(seed + 4), material: driftwoodMaterial, shadow: true },
  };

  const dummy = new Matrix4();
  const position = new Vector3();
  const rotation = new Quaternion();
  const scaleVec = new Vector3();
  const color = new Color();

  const buildInstanced = (def, list) => {
    const mesh = new InstancedMesh(def.geometry, def.material, list.length);
    for (let i = 0; i < list.length; i++) {
      const p = list[i];
      position.set(p.x, p.y, p.z);
      rotation.setFromAxisAngle(UP, p.rot);
      const s = p.scale;
      const sy = p.sy ?? 1;
      scaleVec.set(s, s * sy, s);
      dummy.compose(position, rotation, scaleVec);
      mesh.setMatrixAt(i, dummy);
      color.setRGB(p.color[0], p.color[1], p.color[2]);
      mesh.setColorAt(i, color);
    }
    mesh.instanceMatrix.needsUpdate = true;
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
    mesh.castShadow = def.shadow;
    mesh.receiveShadow = true;
    mesh.matrixAutoUpdate = false;
    mesh.computeBoundingSphere();
    scene.add(mesh);
    return mesh;
  };

  // Large placements, grouped per 700 m chunk and kind.
  const placements = planLandscape(ground, { seed: 99 + (seed % 7) });
  const grouped = new Map();
  const colliders = [];
  for (const p of placements) {
    const cx = Math.floor((p.x + TERRAIN_WORLD_SIZE / 2) / LARGE_CHUNK);
    const cz = Math.floor((p.z + TERRAIN_WORLD_SIZE / 2) / LARGE_CHUNK);
    const key = chunkKey(cx, cz);
    let chunk = grouped.get(key);
    if (!chunk) grouped.set(key, (chunk = new Map()));
    let list = chunk.get(p.kind);
    if (!list) chunk.set(p.kind, (list = []));
    list.push(p);
    if (p.collide > 0) {
      colliders.push(
        physics.createCollider(RAPIER.ColliderDesc.cylinder(1.5, p.collide).setTranslation(p.x, p.y + 1.5, p.z)),
      );
    }
  }
  const largeMeshes = [];
  for (const chunk of grouped.values()) {
    for (const [kind, list] of chunk) {
      const def = { geometry: geometries[kind], material: materialFor[kind], shadow: shadowFor[kind] };
      const mesh = buildInstanced(def, list);
      largeMeshes.push({ mesh, kind });
    }
  }

  const smallChunks = new Map();
  let smallMeshes = 0;
  let totalSmallInstances = 0;

  const place = (list, kind, x, y, z, scale, rot, r, g, b, sy = 1) => {
    list.push({ kind, x, y, z, scale, rot, sy, color: [r, g, b] });
  };

  const groundHeight = (x, z) => {
    const h = ground.heightAt(x, z);
    return Number.isFinite(h) ? h : 0;
  };
  const groundRise = (x, z, h) => {
    const d = 1.15;
    return (
      (Math.abs(groundHeight(x + d, z) - h) +
        Math.abs(groundHeight(x - d, z) - h) +
        Math.abs(groundHeight(x, z + d) - h) +
        Math.abs(groundHeight(x, z - d) - h)) *
      0.25 /
      d
    );
  };

  const buildSmallChunk = (cx, cz) => {
    const size = quality.smallChunkSize;
    const x0 = -TERRAIN_WORLD_SIZE / 2 + cx * size;
    const z0 = -TERRAIN_WORLD_SIZE / 2 + cz * size;
    const rng = seededRandom(((cx * 73856093) ^ (cz * 19349663) ^ seed) >>> 0);
    const list = [];
    const density = quality.grassDensity;

    // Grass tufts in meadows, verges and hill slopes.
    const grassTarget = Math.round(540 * density);
    let grassCount = 0;
    for (let i = 0; i < grassTarget * 3.2 && grassCount < grassTarget; i++) {
      const x = x0 + rng() * size;
      const z = z0 + rng() * size;
      const h = groundHeight(x, z);
      if (h < 1.35 || h > 84) continue;
      if (inViceCity(x, z) || onViceBeach(x, z)) continue;
      if (ground.roadDistance(x, z) < 9.4) continue;
      if (bT(x, z) > 0.52 && h < 6.4) continue;
      if (a5(x * 0.013 + 3.1, z * 0.013 - 2.3, 3) < -0.24) continue;
      if (groundRise(x, z, h) > 0.62) continue;
      const s = 0.72 + rng() * 0.78;
      const dry = rng();
      place(
        list,
        'grass',
        x,
        h - 0.03,
        z,
        s,
        rng() * TAU,
        0.82 + dry * 0.26,
        0.92 + rng() * 0.16,
        0.62 + dry * 0.28,
        0.78 + rng() * 0.5,
      );
      grassCount++;
    }

    // Wildflowers scattered inside the grassland.
    const flowerTarget = Math.round(72 * quality.flowerDensity);
    let flowerCount = 0;
    for (let i = 0; i < flowerTarget * 5 && flowerCount < flowerTarget; i++) {
      const x = x0 + rng() * size;
      const z = z0 + rng() * size;
      const h = groundHeight(x, z);
      if (h < 1.6 || h > 72) continue;
      if (inViceCity(x, z) || onViceBeach(x, z)) continue;
      if (ground.roadDistance(x, z) < 9.6) continue;
      if (bT(x, z) > 0.45) continue;
      if (a5(x * 0.02 + 9, z * 0.02 - 4, 2) < -0.05) continue;
      if (groundRise(x, z, h) > 0.5) continue;
      const palette = [
        [1.0, 0.94, 0.84],
        [1.0, 0.82, 0.3],
        [0.98, 0.56, 0.72],
        [0.72, 0.62, 1.0],
      ][Math.floor(rng() * 4)];
      place(list, 'flower', x, h, z, 0.7 + rng() * 0.6, rng() * TAU, palette[0], palette[1], palette[2]);
      flowerCount++;
    }

    // Tall sea oats on the coastal dunes (island beach and Vice Beach).
    const oatsTarget = Math.round(120 * density);
    let oatsCount = 0;
    for (let i = 0; i < oatsTarget * 4 && oatsCount < oatsTarget; i++) {
      const x = x0 + rng() * size;
      const z = z0 + rng() * size;
      const h = groundHeight(x, z);
      if (h < 0.25 || h > 3.8) continue;
      const beach = onViceBeach(x, z) || bT(x, z) > 0.55;
      if (!beach) continue;
      if (ground.roadDistance(x, z) < 10.5) continue;
      if (groundRise(x, z, h) > 0.55) continue;
      const gold = rng();
      place(
        list,
        'oats',
        x,
        h - 0.02,
        z,
        0.78 + rng() * 0.72,
        rng() * TAU,
        0.92 + gold * 0.22,
        0.88 + gold * 0.14,
        0.68 + gold * 0.16,
        0.82 + rng() * 0.35,
      );
      oatsCount++;
    }

    // Pebbles and small stones along the waterline and on rocky shores.
    const pebbleTarget = Math.round(48 * density);
    let pebbleCount = 0;
    for (let i = 0; i < pebbleTarget * 4 && pebbleCount < pebbleTarget; i++) {
      const x = x0 + rng() * size;
      const z = z0 + rng() * size;
      const h = groundHeight(x, z);
      if (h < -0.35 || h > 2.9) continue;
      if (!(bT(x, z) > 0.4 || onViceBeach(x, z) || h < 0.9)) continue;
      if (ground.roadDistance(x, z) < 9.2 && h > 0.9) continue;
      const t = rng();
      place(
        list,
        'pebble',
        x,
        h + 0.015,
        z,
        0.4 + rng() * 1.25,
        rng() * TAU,
        0.62 + t * 0.3,
        0.6 + t * 0.28,
        0.55 + t * 0.24,
        0.6 + rng() * 0.5,
      );
      pebbleCount++;
    }

    // Shells on sandy beaches.
    const shellTarget = Math.round(22 * density);
    let shellCount = 0;
    for (let i = 0; i < shellTarget * 5 && shellCount < shellTarget; i++) {
      const x = x0 + rng() * size;
      const z = z0 + rng() * size;
      const h = groundHeight(x, z);
      if (h < 0.08 || h > 2.7) continue;
      if (!(onViceBeach(x, z) || bT(x, z) > 0.55)) continue;
      if (ground.roadDistance(x, z) < 10) continue;
      const t = rng();
      place(
        list,
        'shell',
        x,
        h + 0.012,
        z,
        0.75 + rng() * 0.9,
        rng() * TAU,
        0.94,
        0.84 + t * 0.12,
        0.78 + t * 0.16,
        0.8 + rng() * 0.4,
      );
      shellCount++;
    }

    // A few pieces of driftwood on the upper beach.
    let driftCount = 0;
    for (let i = 0; i < 6 && driftCount < 2; i++) {
      const x = x0 + rng() * size;
      const z = z0 + rng() * size;
      const h = groundHeight(x, z);
      if (h < 0.25 || h > 2.6) continue;
      if (!(onViceBeach(x, z) || bT(x, z) > 0.6)) continue;
      if (ground.roadDistance(x, z) < 11) continue;
      const t = rng();
      place(list, 'driftwood', x, h + 0.07, z, 0.75 + rng() * 0.8, rng() * TAU, 0.68 + t * 0.2, 0.62 + t * 0.18, 0.52 + t * 0.14, 1);
      driftCount++;
    }

    const byKind = new Map();
    for (const p of list) {
      let arr = byKind.get(p.kind);
      if (!arr) byKind.set(p.kind, (arr = []));
      arr.push(p);
    }
    const meshes = [];
    for (const [kind, arr] of byKind) {
      const mesh = buildInstanced(smallDefinitions[kind], arr);
      meshes.push({ mesh, kind });
    }
    return {
      key: chunkKey(cx, cz),
      cx,
      cz,
      x0,
      z0,
      size,
      meshes,
      instances: list.length,
    };
  };

  const addSmallChunk = (cx, cz) => {
    const chunk = buildSmallChunk(cx, cz);
    smallChunks.set(chunk.key, chunk);
    smallMeshes += chunk.meshes.length;
    totalSmallInstances += chunk.instances;
    return chunk;
  };

  const update = (focusX, focusZ, budget = 1) => {
    if (!Number.isFinite(focusX) || !Number.isFinite(focusZ)) return;
    const size = quality.smallChunkSize;
    const range = quality.smallRange;
    let visibleMeshes = 0;
    for (const [key, chunk] of smallChunks) {
      const dx = Math.max(chunk.x0 - focusX, 0, focusX - chunk.x0 - size);
      const dz = Math.max(chunk.z0 - focusZ, 0, focusZ - chunk.z0 - size);
      const dist = Math.hypot(dx, dz);
      if (dist > range + DETAIL_RELEASE_MARGIN) {
        smallMeshes -= chunk.meshes.length;
        totalSmallInstances -= chunk.instances;
        disposeChunkMeshes(scene, chunk);
        smallChunks.delete(key);
        continue;
      }
      const show = dist < range;
      for (const entry of chunk.meshes) entry.mesh.visible = show;
      if (show) visibleMeshes += chunk.meshes.length;
    }
    let remaining = budget;
    const cluster = range + size * 0.75;
    const minCx = Math.max(0, Math.floor((focusX - cluster + TERRAIN_WORLD_SIZE / 2) / size));
    const maxCx = Math.min(Math.floor(TERRAIN_WORLD_SIZE / size) - 1, Math.floor((focusX + cluster + TERRAIN_WORLD_SIZE / 2) / size));
    const minCz = Math.max(0, Math.floor((focusZ - cluster + TERRAIN_WORLD_SIZE / 2) / size));
    const maxCz = Math.min(Math.floor(TERRAIN_WORLD_SIZE / size) - 1, Math.floor((focusZ + cluster + TERRAIN_WORLD_SIZE / 2) / size));
    for (let cz = minCz; cz <= maxCz; cz++) {
      for (let cx = minCx; cx <= maxCx; cx++) {
        const x0 = -TERRAIN_WORLD_SIZE / 2 + cx * size;
        const z0 = -TERRAIN_WORLD_SIZE / 2 + cz * size;
        const dx = Math.max(x0 - focusX, 0, focusX - x0 - size);
        const dz = Math.max(z0 - focusZ, 0, focusZ - z0 - size);
        if (Math.hypot(dx, dz) >= range) continue;
        const key = chunkKey(cx, cz);
        if (!smallChunks.has(key)) {
          if (remaining <= 0) continue;
          remaining--;
          addSmallChunk(cx, cz);
        }
      }
    }
    smallVisibleMeshes = visibleMeshes;
  };

  let smallVisibleMeshes = 0;

  return {
    scenes: scene,
    windTime,
    update,
    setTime(t) {
      windTime.value = t;
    },
    setQuality(q) {
      const next = typeof q === 'string' ? TERRAIN_QUALITY[q] : q;
      if (!next || next.name === quality.name) return;
      quality = getTerrainQuality(next.name);
      for (const chunk of smallChunks.values()) disposeChunkMeshes(scene, chunk);
      smallChunks.clear();
      smallMeshes = 0;
      totalSmallInstances = 0;
      smallVisibleMeshes = 0;
    },
    info() {
      const byKind = {};
      for (const p of placements) byKind[p.kind] = (byKind[p.kind] ?? 0) + 1;
      return {
        largeMeshes: largeMeshes.length,
        largePlacements: placements.length,
        largeKinds: byKind,
        colliders: colliders.length,
        smallRange: quality.smallRange,
        smallChunks: smallChunks.size,
        smallMeshes,
        smallVisibleMeshes,
        smallInstances: totalSmallInstances,
        windTime: windTime.value,
      };
    },
    dispose() {
      for (const { mesh } of largeMeshes) {
        scene.remove(mesh);
        mesh.dispose();
      }
      for (const chunk of smallChunks.values()) disposeChunkMeshes(scene, chunk);
      smallChunks.clear();
      for (const collider of colliders) physics.removeCollider(collider, false);
      colliders.length = 0;
      for (const g of Object.values(geometries)) g.dispose();
      for (const def of Object.values(smallDefinitions)) def.geometry.dispose();
      for (const m of [palmMaterial, barkMaterial, leafMaterial, pineMaterial, rockMaterial, grassMaterial, oatsMaterial, flowerMaterial, pebbleMaterial, shellMaterial, driftwoodMaterial]) m.dispose();
      leafTexture.dispose();
    },
  };
}

export { LARGE_KINDS, SMALL_KINDS, TERRAIN_CHUNK_SIZE };
