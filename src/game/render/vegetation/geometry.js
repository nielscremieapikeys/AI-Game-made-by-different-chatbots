// Procedural trees, shrubs, hedges and ground plants.
// Vertex attribute `vegWind` = (branch sway weight, leaf flutter weight, branch phase, translucency).
import { BufferAttribute, BufferGeometry, Color, IcosahedronGeometry, Vector3 } from 'three';
import { SPECIES } from './config.js';
import { mulberry32 } from './random.js';

const UP = new Vector3(0, 1, 0);
const TAU = Math.PI * 2;

class Builder {
  constructor() { this.p = []; this.n = []; this.u = []; this.c = []; this.w = []; this.i = []; }
  vertex(pos, normal, u, v, color, wind) {
    this.p.push(pos.x, pos.y, pos.z);
    this.n.push(normal.x, normal.y, normal.z);
    this.u.push(u, v);
    this.c.push(color.r, color.g, color.b);
    this.w.push(wind[0], wind[1], wind[2], wind[3]);
    return this.p.length / 3 - 1;
  }
  tri(a, b, c) { this.i.push(a, b, c); }
  quad(a, b, c, d) { this.i.push(a, b, c, a, c, d); }

  /** Tapered tube along `points`; `sway` gives the branch weight at each point. */
  tube(points, radii, sides, color, sway, phase, ring = null) {
    const rows = [];
    let length = 0;
    for (let s = 0; s < points.length; s++) {
      if (s) length += points[s].distanceTo(points[s - 1]);
      const axis = points[Math.min(s + 1, points.length - 1)].clone().sub(points[Math.max(s - 1, 0)]).normalize();
      const side = Math.abs(axis.y) > 0.96 ? new Vector3(1, 0, 0) : new Vector3().crossVectors(UP, axis).normalize();
      const other = new Vector3().crossVectors(axis, side);
      const tone = ring ? ring(s) : color;
      const row = [];
      for (let k = 0; k <= sides; k++) {
        const a = (k / sides) * TAU;
        const normal = side.clone().multiplyScalar(Math.cos(a)).addScaledVector(other, Math.sin(a));
        const pos = points[s].clone().addScaledVector(normal, radii[s]);
        row.push(this.vertex(pos, normal, k / sides, length / 1.6, tone, [sway[s], 0, phase, 0]));
      }
      rows.push(row);
    }
    for (let s = 0; s < rows.length - 1; s++) {
      for (let k = 0; k < sides; k++) this.quad(rows[s][k], rows[s][k + 1], rows[s + 1][k + 1], rows[s + 1][k]);
    }
  }

  /** Textured foliage card. Normals point out of the crown for soft, rounded lighting. */
  card(center, size, normal, spin, color, sway, phase, crownCentre, translucency = 1) {
    const face = normal.clone().normalize();
    const side = Math.abs(face.y) > 0.96 ? new Vector3(1, 0, 0) : new Vector3().crossVectors(UP, face).normalize();
    const up = new Vector3().crossVectors(face, side);
    const a = side.clone().multiplyScalar(Math.cos(spin)).addScaledVector(up, Math.sin(spin)).multiplyScalar(size / 2);
    const b = new Vector3().crossVectors(face, a);
    const corners = [[-1, -1], [1, -1], [1, 1], [-1, 1]];
    const ids = corners.map(([sx, sy]) => {
      const pos = center.clone().addScaledVector(a, sx).addScaledVector(b, sy);
      const n = pos.clone().sub(crownCentre).add(new Vector3(0, size * 0.35, 0)).normalize();
      return this.vertex(pos, n, (sx + 1) / 2, (sy + 1) / 2, color, [sway, 1, phase, translucency]);
    });
    this.quad(...ids);
  }

  build() {
    if (!this.i.length) return null;
    const g = new BufferGeometry();
    g.setAttribute('position', new BufferAttribute(new Float32Array(this.p), 3));
    g.setAttribute('normal', new BufferAttribute(new Float32Array(this.n), 3));
    g.setAttribute('uv', new BufferAttribute(new Float32Array(this.u), 2));
    g.setAttribute('color', new BufferAttribute(new Float32Array(this.c), 3));
    g.setAttribute('vegWind', new BufferAttribute(new Float32Array(this.w), 4));
    g.setIndex(this.i);
    g.computeBoundingBox();
    g.computeBoundingSphere();
    return g;
  }
}

const shade = (hex, k) => new Color(hex).multiplyScalar(k);
const randomDir = (rand) => {
  const y = rand() * 2 - 1, a = rand() * TAU, r = Math.sqrt(1 - y * y);
  return new Vector3(Math.cos(a) * r, y, Math.sin(a) * r);
};

/** A clump of cards around `at`; inner and lower cards are darker (baked crown occlusion). */
function cluster(b, rand, spec, at, radius, cards, size, sway, phase, crown) {
  for (let k = 0; k < cards; k++) {
    const offset = randomDir(rand).multiplyScalar(radius * Math.cbrt(rand()));
    const pos = at.clone().add(offset);
    const rel = pos.clone().sub(crown);
    const outer = Math.min(1, Math.hypot(rel.x / spec.crown[0], rel.y / spec.crown[1], rel.z / spec.crown[0]));
    const k2 = 0.55 + outer * 0.42 + Math.max(0, rel.y / spec.crown[1]) * 0.18 + (rand() - 0.5) * 0.2;
    const color = shade(spec.leafColor, k2);
    color.r *= 0.92 + rand() * 0.18;
    const facing = offset.clone().normalize().add(rel.normalize()).add(randomDir(rand).multiplyScalar(0.8));
    b.card(pos, size * (0.8 + rand() * 0.45), facing, rand() * TAU, color, sway, phase, crown);
  }
}

function trunkPath(rand, height, lean, steps) {
  const points = [new Vector3(0, -0.15, 0)];
  const bendX = (rand() - 0.5) * lean, bendZ = (rand() - 0.5) * lean;
  for (let s = 1; s <= steps; s++) {
    const t = s / steps;
    points.push(new Vector3(bendX * t * t + (rand() - 0.5) * 0.08, height * t, bendZ * t * t + (rand() - 0.5) * 0.08));
  }
  return points;
}

function broadTree(spec, rand, lod, leafKeep) {
  const wood = new Builder(), leaves = new Builder();
  const birch = spec.leaf === 'small';
  const crown = new Vector3(0, spec.crownY, 0);
  const steps = lod ? 3 : 7;
  const height = spec.crownY + spec.crown[1] * 0.45;
  const path = trunkPath(rand, height, birch ? 1.1 : 0.7, steps);
  const radii = path.map((_, s) => spec.trunk * (s === 0 ? 1.55 : Math.max(0.22, 1 - (s / steps) * 0.75)));
  const ring = birch && !lod ? (s) => shade(spec.bark, s % 3 === 1 ? 0.34 : 1) : null;
  wood.tube(path, radii, lod ? 5 : 9, new Color(spec.bark), path.map(() => 0), 0, ring);

  const branches = lod ? 4 : birch ? 9 : 8;
  for (let i = 0; i < branches; i++) {
    const t = 0.42 + 0.55 * ((i + rand() * 0.6) / branches);
    const start = path[Math.min(steps - 1, Math.floor(t * steps))].clone().lerp(path[Math.min(steps, Math.floor(t * steps) + 1)], (t * steps) % 1);
    const angle = i * 2.39996 + rand() * 0.7; // golden angle: no visible whorls
    const reach = spec.crown[0] * (0.55 + rand() * 0.4);
    const end = new Vector3(Math.cos(angle) * reach, crown.y + (t - 0.7) * spec.crown[1] * 1.8 + (rand() - 0.3), Math.sin(angle) * reach);
    const mid = start.clone().lerp(end, 0.55).add(new Vector3(0, reach * 0.14, 0));
    const phase = rand();
    wood.tube([start, mid, end], [spec.trunk * 0.38, spec.trunk * 0.22, 0.025], lod ? 3 : 6, new Color(spec.bark), [0, 0.35, 1], phase);
    if (!lod) {
      for (let j = 0; j < 2; j++) {
        const from = start.clone().lerp(mid, 0.6 + j * 0.5);
        const tip = from.clone().add(randomDir(rand).multiplyScalar(reach * 0.45)).add(new Vector3(0, 0.35, 0));
        wood.tube([from, tip], [spec.trunk * 0.12, 0.015], 4, new Color(spec.bark), [0.3, 1], phase);
        cluster(leaves, rand, spec, tip, spec.crown[0] * 0.27, Math.round((birch ? 8 : 9) * leafKeep), birch ? 0.85 : 1.15, 1, phase, crown);
      }
    }
    cluster(leaves, rand, spec, end, spec.crown[0] * (lod ? 0.42 : 0.33), Math.round((lod ? 7 : 12) * leafKeep), lod ? (birch ? 1.5 : 2.0) : (birch ? 0.9 : 1.2), 0.9, phase, crown);
  }
  // Fill the top and centre so the crown has no hole.
  const top = new Vector3(0, crown.y + spec.crown[1] * 0.55, 0);
  cluster(leaves, rand, spec, top, spec.crown[0] * 0.5, Math.round((lod ? 9 : 24) * leafKeep), lod ? 1.9 : 1.15, 0.8, rand(), crown);
  cluster(leaves, rand, spec, crown, spec.crown[0] * 0.55, Math.round((lod ? 6 : 18) * leafKeep), lod ? 2.1 : 1.3, 0.3, rand(), crown);
  return { wood: wood.build(), leaves: leaves.build() };
}

function pineTree(spec, rand, lod, leafKeep, umbrella) {
  const wood = new Builder(), leaves = new Builder();
  const steps = lod ? 3 : 7;
  const height = umbrella ? spec.crownY : spec.height - 0.4;
  const path = trunkPath(rand, height, umbrella ? 1.4 : 0.25, steps);
  const radii = path.map((_, s) => spec.trunk * (s === 0 ? 1.5 : Math.max(0.12, 1 - (s / steps) * (umbrella ? 0.55 : 0.9))));
  wood.tube(path, radii, lod ? 5 : 9, new Color(spec.bark), path.map(() => 0), 0);
  const crown = new Vector3(path[steps].x * 0.6, spec.crownY, path[steps].z * 0.6);
  const branches = umbrella ? (lod ? 6 : 11) : lod ? 12 : 30;
  for (let i = 0; i < branches; i++) {
    const t = i / (branches - 1);
    const angle = i * 2.39996 + rand() * 0.5;
    const y = umbrella ? height * (0.68 + t * 0.3) : 1.7 + t * (height - 2.1) + (rand() - 0.5) * 0.35;
    const reach = umbrella ? spec.crown[0] * (0.5 + rand() * 0.5) : spec.crown[0] * (1 - t * 0.82) * (0.8 + rand() * 0.35);
    const along = Math.min(steps - 1e-3, (y / height) * steps);
    const start = path[Math.floor(along)].clone().lerp(path[Math.floor(along) + 1], along % 1);
    const end = new Vector3(start.x + Math.cos(angle) * reach, umbrella ? spec.crownY + (rand() - 0.2) * 0.9 : y - reach * 0.22, start.z + Math.sin(angle) * reach);
    const phase = rand();
    wood.tube([start, end], [spec.trunk * 0.24 * (1 - t * 0.6), 0.02], lod ? 3 : 5, new Color(spec.bark), [0, 1], phase);
    const pads = lod ? 2 : 4;
    for (let k = 1; k <= pads; k++) {
      const at = start.clone().lerp(end, 0.25 + 0.75 * (k / pads));
      const count = Math.max(1, Math.round((lod ? 2 : 3) * leafKeep));
      for (let q = 0; q < count; q++) {
        const pos = at.clone().add(new Vector3((rand() - 0.5) * 0.6, (rand() - 0.5) * (umbrella ? 0.5 : 0.22), (rand() - 0.5) * 0.6));
        const size = (umbrella ? 1.35 : 0.75 + reach * 0.32) * (lod ? 1.55 : 1) * (0.85 + rand() * 0.3);
        const color = shade(spec.leafColor, 0.65 + (k / pads) * 0.4 + t * 0.12 + (rand() - 0.5) * 0.16);
        const facing = new Vector3((rand() - 0.5) * 0.9, 1, (rand() - 0.5) * 0.9);
        leaves.card(pos, size, facing, rand() * TAU, color, k / pads, phase, crown, 0.45);
      }
    }
  }
  if (!umbrella) {
    for (let q = 0; q < (lod ? 3 : 6); q++) {
      const facing = new Vector3(Math.cos(q * 2.1), 0.35, Math.sin(q * 2.1));
      leaves.card(new Vector3(path[steps].x, height - 0.15 - q * 0.09, path[steps].z), 0.85, facing, rand() * TAU, new Color(spec.leafColor), 0.5, rand(), crown, 0.45);
    }
  }
  return { wood: wood.build(), leaves: leaves.build() };
}

export function createTreeGeometry(name, variant = 0, lod = 0, leafKeep = 1) {
  const spec = SPECIES[name];
  const rand = mulberry32(1009 + Object.keys(SPECIES).indexOf(name) * 101 + variant * 37);
  return spec.family === 'pine'
    ? pineTree(spec, rand, lod, leafKeep, name === 'stonepine')
    : broadTree(spec, rand, lod, leafKeep);
}

function blob(b, rand, centre, rx, ry, color) {
  const g = new IcosahedronGeometry(1, 0); // already non-indexed
  const pos = g.getAttribute('position');
  const seen = new Map();
  for (let i = 0; i < pos.count; i++) {
    const v = new Vector3().fromBufferAttribute(pos, i);
    const key = v.toArray().map((x) => x.toFixed(2)).join();
    if (!seen.has(key)) seen.set(key, 0.82 + rand() * 0.36);
    const k = seen.get(key);
    const p = new Vector3(v.x * rx * k, v.y * ry * k, v.z * rx * k).add(centre);
    const normal = v.clone().setY(v.y + 0.35).normalize();
    b.i.push(b.vertex(p, normal, 0, 0, color.clone().multiplyScalar(0.72 + Math.max(0, v.y) * 0.4), [0, 0, 0, 0.6]));
  }
  g.dispose();
}

/** Opaque low-poly silhouette used beyond the mid range (no alpha, no overdraw). */
export function createFarTreeGeometry(name) {
  const spec = SPECIES[name];
  const rand = mulberry32(77 + name.length);
  const b = new Builder();
  const leaf = new Color(spec.leafColor).multiplyScalar(0.82);
  const top = spec.family === 'pine' && name !== 'stonepine' ? 2.4 : spec.crownY - 0.8;
  b.tube([new Vector3(0, 0, 0), new Vector3(0, top, 0)], [spec.trunk, spec.trunk * 0.6], 3, new Color(spec.bark).multiplyScalar(0.8), [0, 0], 0);
  if (name === 'spruce') {
    for (const [y, r, h] of [[2.0, 2.2, 3.6], [4.2, 1.7, 3.3], [6.4, 1.1, 3.0]]) {
      const tip = b.vertex(new Vector3(0, y + h, 0), UP, 0, 0, leaf, [0, 0, 0, 0.4]);
      const rim = [];
      for (let k = 0; k <= 7; k++) {
        const a = (k / 7) * TAU;
        rim.push(b.vertex(new Vector3(Math.cos(a) * r, y, Math.sin(a) * r), new Vector3(Math.cos(a), 0.6, Math.sin(a)).normalize(), 0, 0, leaf.clone().multiplyScalar(0.75), [0, 0, 0, 0.4]));
      }
      for (let k = 0; k < 7; k++) b.tri(tip, rim[k + 1], rim[k]);
    }
  } else if (name === 'stonepine') {
    blob(b, rand, new Vector3(0, spec.crownY + 0.1, 0), spec.crown[0], spec.crown[1], leaf);
  } else {
    blob(b, rand, new Vector3(0, spec.crownY, 0), spec.crown[0] * 0.95, spec.crown[1] * 0.95, leaf);
    blob(b, rand, new Vector3(spec.crown[0] * 0.3, spec.crownY + spec.crown[1] * 0.45, -spec.crown[0] * 0.2), spec.crown[0] * 0.6, spec.crown[1] * 0.55, leaf);
  }
  return b.build();
}

export function createShrubGeometry(variant = 0, leafKeep = 1) {
  const rand = mulberry32(311 + variant);
  const b = new Builder();
  const spec = { leafColor: variant ? '#6b8f34' : '#4a7a2e', crown: [0.95, 0.7] };
  const crown = new Vector3(0, 0.55, 0);
  cluster(b, rand, spec, crown, 0.62, Math.round(46 * leafKeep), 0.6, 0.35, rand(), crown);
  for (let i = 0; i < 5; i++) {
    const a = i * 2.4;
    cluster(b, rand, spec, new Vector3(Math.cos(a) * 0.55, 0.35 + rand() * 0.45, Math.sin(a) * 0.55), 0.25, Math.round(6 * leafKeep), 0.45, 0.7, rand(), crown);
  }
  return b.build();
}

/** 1.6 m clipped hedge segment along local X; neighbours overlap into a continuous row. */
export function createHedgeGeometry(leafKeep = 1) {
  const rand = mulberry32(523);
  const b = new Builder();
  const crown = new Vector3(0, 0.35, 0);
  const count = Math.round(96 * leafKeep);
  for (let i = 0; i < count; i++) {
    const pos = new Vector3((rand() - 0.5) * 1.55, 0.1 + rand() * 0.82, (rand() - 0.5) * 0.62);
    const outward = new Vector3((rand() - 0.5) * 0.5, pos.y - 0.45, pos.z * 2.4).add(randomDir(rand).multiplyScalar(0.5));
    const color = shade('#3f6d2b', 0.6 + pos.y * 0.45 + rand() * 0.2);
    b.card(pos, 0.38 + rand() * 0.14, outward, rand() * TAU, color, 0.12, rand(), crown, 0.6);
  }
  return b.build();
}

/** One blade: three segments, curving over, narrowing to a point. */
function blade(b, rand, base, height, width, lean, angle, color) {
  const dir = new Vector3(Math.cos(angle), 0, Math.sin(angle));
  const side = new Vector3(-dir.z, 0, dir.x);
  const rows = [];
  const phase = rand();
  for (let s = 0; s <= 2; s++) {
    const t = s / 3;
    const centre = base.clone().addScaledVector(dir, lean * t * t).add(new Vector3(0, height * t * (1 - 0.2 * t), 0));
    const normal = new Vector3(0, 1, 0).addScaledVector(dir, 0.35).normalize();
    const tone = color.clone().multiplyScalar(0.55 + t * 0.75);
    const wind = [t * t, t, phase, t];
    rows.push([
      b.vertex(centre.clone().addScaledVector(side, -width * (1 - t * 0.7)), normal, 0, t, tone, wind),
      b.vertex(centre.clone().addScaledVector(side, width * (1 - t * 0.7)), normal, 1, t, tone, wind),
    ]);
  }
  const tipAt = base.clone().addScaledVector(dir, lean).add(new Vector3(0, height * 0.8, 0));
  const tip = b.vertex(tipAt, UP, 0.5, 1, color.clone().multiplyScalar(1.35), [1, 1, phase, 1]);
  for (let s = 0; s < 2; s++) b.quad(rows[s][0], rows[s][1], rows[s + 1][1], rows[s + 1][0]);
  b.tri(rows[2][0], rows[2][1], tip);
}

export function createGrassClump(kind) {
  const meadow = kind === 'meadow';
  const rand = mulberry32(meadow ? 901 : 907);
  const b = new Builder();
  const blades = meadow ? 13 : 16;
  for (let i = 0; i < blades; i++) {
    const a = rand() * TAU, r = Math.sqrt(rand()) * (meadow ? 0.3 : 0.45);
    const base = new Vector3(Math.cos(a) * r, 0, Math.sin(a) * r);
    const height = meadow ? 0.34 + rand() * 0.34 : 0.09 + rand() * 0.09;
    const color = new Color(meadow ? '#718c36' : '#5d8430').offsetHSL((rand() - 0.5) * 0.05, 0, (rand() - 0.5) * 0.08);
    blade(b, rand, base, height, meadow ? 0.014 : 0.018, height * (0.25 + rand() * 0.6), rand() * TAU, color);
  }
  return b.build();
}

export function createFern() {
  const rand = mulberry32(601);
  const b = new Builder();
  for (let i = 0; i < 9; i++) {
    const angle = i * 2.39996;
    const color = new Color('#3f7230').offsetHSL((rand() - 0.5) * 0.04, 0, (rand() - 0.5) * 0.08);
    blade(b, rand, new Vector3(0, 0.02, 0), 0.45 + rand() * 0.25, 0.085, 0.55 + rand() * 0.2, angle, color);
  }
  return b.build();
}

/** White-petalled so the per-instance colour decides the flower species. */
export function createFlower() {
  const rand = mulberry32(701);
  const b = new Builder();
  for (let i = 0; i < 6; i++) {
    const x = (rand() - 0.5) * 0.45, z = (rand() - 0.5) * 0.45, h = 0.16 + rand() * 0.18;
    blade(b, rand, new Vector3(x, 0, z), h, 0.008, 0.02, rand() * TAU, new Color('#6f9440'));
    const centre = new Vector3(x + 0.015, h * 0.82, z);
    const mid = b.vertex(centre.clone().add(new Vector3(0, 0.012, 0)), UP, 0.5, 0.5, new Color(1.6, 1.3, 0.35), [0.6, 0, 0, 1]);
    const rim = [];
    for (let k = 0; k <= 5; k++) {
      const a = (k / 5) * TAU;
      rim.push(b.vertex(centre.clone().add(new Vector3(Math.cos(a) * 0.045, 0, Math.sin(a) * 0.045)), UP, 0, 0, new Color(2.2, 2.2, 2.2), [0.6, 0.5, 0, 1]));
    }
    for (let k = 0; k < 5; k++) b.tri(mid, rim[k + 1], rim[k]);
  }
  return b.build();
}

/** Fallen leaves and low broadleaf plants lying just above the soil. */
export function createLitter() {
  const rand = mulberry32(809);
  const b = new Builder();
  for (let i = 0; i < 9; i++) {
    const c = new Vector3((rand() - 0.5) * 0.9, 0.025 + rand() * 0.025, (rand() - 0.5) * 0.9);
    const a = rand() * TAU, len = 0.06 + rand() * 0.07;
    const color = new Color(rand() < 0.45 ? '#8a6a34' : rand() < 0.5 ? '#6d5a2c' : '#4d6e2b');
    const d = new Vector3(Math.cos(a) * len, 0, Math.sin(a) * len);
    const s = new Vector3(-d.z, 0, d.x).multiplyScalar(0.55);
    const ids = [c.clone().sub(d), c.clone().add(s), c.clone().add(d), c.clone().sub(s)]
      .map((p) => b.vertex(p, UP, 0, 0, color, [0, 0, 0, 0.3]));
    b.quad(...ids);
  }
  return b.build();
}
