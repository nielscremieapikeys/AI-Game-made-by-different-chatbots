// BAYSIDE Graphics Module 15: deterministic streetscape placement model.
// Pure JavaScript: no Three.js, DOM, clock or Math.random in this file.
// World units are metres, Y is up, and road offsets use the same convention as
// buildWorld.js: positive offset = (-tangent.z, tangent.x) in X/Z.

import { g7 } from './layout.js';
import { VICE } from './viceLayout.js';

export const STREETSCAPE_SEED = 0x15a57a9e;
export const STREETSCAPE_QUALITY = Object.freeze({
  low: {
    detailRadius: 30,
    baseRadius: 140,
    furnitureSpacingScale: 1.45,
    roadDetailSpacingScale: 1.5,
    curbSpacingScale: 1.65,
    maxFurniture: 800,
    maxRoadDetails: 1600,
    maxMarkings: 1200,
    maxCurbs: 3000,
  },
  medium: {
    detailRadius: 48,
    baseRadius: 220,
    furnitureSpacingScale: 1.15,
    roadDetailSpacingScale: 1.2,
    curbSpacingScale: 1.25,
    maxFurniture: 760,
    maxRoadDetails: 1500,
    maxMarkings: 1200,
    maxCurbs: 2600,
  },
  high: {
    detailRadius: 72,
    baseRadius: 320,
    furnitureSpacingScale: 1,
    roadDetailSpacingScale: 1,
    curbSpacingScale: 1,
    maxFurniture: 1100,
    maxRoadDetails: 2200,
    maxMarkings: 1800,
    maxCurbs: 4000,
  },
});

// Each profile changes real surface/prop choices, not just a colour tint.
// The renderer maps material names to the existing wet/PBR material kit.
export const STREETSCAPE_DISTRICTS = Object.freeze({
  commercial: Object.freeze({
    roadMaterial: 'road', patchMaterial: 'asphalt', curbMaterial: 'concrete',
    sidewalkMaterial: 'paver', markingColor: '#f2eee2', accentColor: '#d6b36a',
    furnitureSpacing: 30, roadDetailSpacing: 15, markingSpacing: 13, curbSpacing: 15,
    allowBusStop: true,
    furniture: ['bench', 'bin', 'streetSign', 'trafficSign', 'busStop', 'bikeRack', 'utility', 'lamp', 'bollard'],
  }),
  residential: Object.freeze({
    roadMaterial: 'asphalt', patchMaterial: 'concrete', curbMaterial: 'concrete',
    sidewalkMaterial: 'paver', markingColor: '#e8e5da', accentColor: '#9eb18a',
    furnitureSpacing: 39, roadDetailSpacing: 19, markingSpacing: 18, curbSpacing: 19,
    allowBusStop: false,
    furniture: ['bench', 'bin', 'streetSign', 'lamp', 'bollard', 'barrier', 'utility'],
  }),
  industrial: Object.freeze({
    roadMaterial: 'concrete', patchMaterial: 'asphalt', curbMaterial: 'concrete',
    sidewalkMaterial: 'concrete', markingColor: '#e6c65c', accentColor: '#b36b45',
    furnitureSpacing: 34, roadDetailSpacing: 13, markingSpacing: 16, curbSpacing: 17,
    allowBusStop: false,
    furniture: ['utility', 'barrier', 'bollard', 'bin', 'lamp', 'inspectionCover'],
  }),
  harbor: Object.freeze({
    roadMaterial: 'asphalt', patchMaterial: 'concrete', curbMaterial: 'concrete',
    sidewalkMaterial: 'paver', markingColor: '#eee9d9', accentColor: '#5d9ca6',
    furnitureSpacing: 32, roadDetailSpacing: 14, markingSpacing: 15, curbSpacing: 16,
    allowBusStop: true,
    furniture: ['bollard', 'barrier', 'bench', 'bin', 'streetSign', 'busStop', 'lamp', 'bikeRack'],
  }),
  intersection: Object.freeze({
    roadMaterial: 'road', patchMaterial: 'asphalt', curbMaterial: 'concrete',
    sidewalkMaterial: 'paver', markingColor: '#f4f0e4', accentColor: '#e0b84f',
    furnitureSpacing: 28, roadDetailSpacing: 12, markingSpacing: 12, curbSpacing: 14,
    allowBusStop: true,
    furniture: ['trafficSign', 'streetSign', 'bollard', 'bin', 'bench', 'lamp'],
  }),
});

const ARM_DIRECTIONS = Object.freeze({
  n: Object.freeze({ x: 0, z: -1 }),
  s: Object.freeze({ x: 0, z: 1 }),
  e: Object.freeze({ x: 1, z: 0 }),
  w: Object.freeze({ x: -1, z: 0 }),
});

const PROP_RADII = Object.freeze({
  bench: 1.25, bin: 0.55, streetSign: 0.65, trafficSign: 0.65,
  busStop: 2.8, bikeRack: 1.25, utility: 0.85, lamp: 0.65,
  bollard: 0.4, barrier: 1.5, inspectionCover: 0.55,
});

const COLLIDER_KINDS = new Set(['busStop', 'utility', 'lamp', 'barrier']);

export function clamp(value, low, high) {
  return Math.max(low, Math.min(high, value));
}

export function hashString(value) {
  const text = String(value);
  let hash = 2166136261;
  for (let index = 0; index < text.length; index++) {
    hash = Math.imul(hash ^ text.charCodeAt(index), 16777619);
  }
  return hash >>> 0;
}

/** Small deterministic PRNG; every placement derives its own seed from its ID. */
export function createRandom(seed) {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) | 0;
    let value = state;
    value = Math.imul(value ^ (value >>> 15), value | 1);
    value ^= value + Math.imul(value ^ (value >>> 7), value | 61);
    return ((value ^ (value >>> 14)) >>> 0) / 4294967296;
  };
}

function randomFor(...parts) {
  return createRandom(hashString(parts.join('|')));
}

function qualityConfig(quality) {
  return STREETSCAPE_QUALITY[quality] ?? STREETSCAPE_QUALITY.high;
}

function junctionKey(junction) {
  return `${junction.x},${junction.z}`;
}

export function districtForPosition(x, z, road = null) {
  if (road?.district && STREETSCAPE_DISTRICTS[road.district]) return road.district;
  const region = g7(x, z);
  if (region === 'East Port') return 'industrial';
  if (region === 'Old Quay') return 'harbor';
  if (region === 'Hillside' || region === 'Island Interior') return 'residential';
  if (region === 'Vice Coast') {
    const localX = x - VICE.ox;
    const localZ = z - VICE.oz;
    if (localX > 8 || localZ > 390 || localZ < -390) return 'harbor';
    if (localX < -570) return 'industrial';
    if (localX > -300 && localZ > -250 && localZ < 300) return 'commercial';
    return 'residential';
  }
  return 'commercial';
}

export function profileFor(district, intersection = false) {
  return STREETSCAPE_DISTRICTS[intersection ? 'intersection' : district] ?? STREETSCAPE_DISTRICTS.commercial;
}

function roadDistances(points) {
  if (points.every((point) => Number.isFinite(point.s))) return points.map((point) => point.s);
  const distances = [0];
  for (let index = 1; index < points.length; index++) {
    distances.push(distances.at(-1) + Math.hypot(points[index].x - points[index - 1].x, points[index].z - points[index - 1].z));
  }
  return distances;
}

function roadTangents(points) {
  return points.map((point, index) => {
    if (Number.isFinite(point.tx) && Number.isFinite(point.tz)) return { tx: point.tx, tz: point.tz };
    const before = points[Math.max(0, index - 1)];
    const after = points[Math.min(points.length - 1, index + 1)];
    const tx = after.x - before.x;
    const tz = after.z - before.z;
    const length = Math.hypot(tx, tz) || 1;
    return { tx: tx / length, tz: tz / length };
  });
}

export function roadLength(road) {
  const points = road?.points ?? [];
  if (!points.length) return 0;
  return roadDistances(points).at(-1) ?? 0;
}

/** Interpolate a road sample without changing the authoritative road geometry. */
export function roadPointAt(road, distance) {
  const points = road?.points ?? [];
  if (!points.length) return null;
  const distances = roadDistances(points);
  const tangents = roadTangents(points);
  const length = distances.at(-1) ?? 0;
  const target = clamp(Number.isFinite(distance) ? distance : 0, 0, length);
  if (points.length === 1 || target <= 0) return { ...points[0], ...tangents[0], s: 0 };
  if (target >= length) return { ...points.at(-1), ...tangents.at(-1), s: length };

  let low = 0;
  let high = points.length - 1;
  while (low + 1 < high) {
    const middle = (low + high) >> 1;
    if (distances[middle] <= target) low = middle;
    else high = middle;
  }
  const a = points[low];
  const b = points[high];
  const aDistance = distances[low];
  const bDistance = distances[high];
  const t = clamp((target - aDistance) / Math.max(0.00001, bDistance - aDistance), 0, 1);
  const tx = tangents[low].tx * (1 - t) + tangents[high].tx * t;
  const tz = tangents[low].tz * (1 - t) + tangents[high].tz * t;
  const tangentLength = Math.hypot(tx, tz) || 1;
  return {
    x: a.x + (b.x - a.x) * t,
    y: (a.y ?? 3) + ((b.y ?? 3) - (a.y ?? 3)) * t,
    z: a.z + (b.z - a.z) * t,
    tx: tx / tangentLength,
    tz: tz / tangentLength,
    s: target,
  };
}

/** Convert a centreline point and signed sidewalk offset to a world position. */
export function offsetRoadPoint(point, offset) {
  if (!point) return null;
  return {
    ...point,
    x: point.x - point.tz * offset,
    z: point.z + point.tx * offset,
  };
}

export function distanceToJunctions(x, z, junctions = []) {
  let nearest = Infinity;
  for (const junction of junctions) {
    nearest = Math.min(nearest, Math.hypot(x - junction.x, z - junction.z));
  }
  return nearest;
}

function gridKey(x, z, cellSize) {
  return `${Math.floor(x / cellSize)}:${Math.floor(z / cellSize)}`;
}

function gridAdd(grid, item, cellSize = 8) {
  const key = gridKey(item.x, item.z, cellSize);
  if (!grid.has(key)) grid.set(key, []);
  grid.get(key).push(item);
}

function gridNear(grid, x, z, clearance, cellSize = 8) {
  const cellX = Math.floor(x / cellSize);
  const cellZ = Math.floor(z / cellSize);
  for (let dx = -1; dx <= 1; dx++) {
    for (let dz = -1; dz <= 1; dz++) {
      const entries = grid.get(`${cellX + dx}:${cellZ + dz}`) ?? [];
      for (const entry of entries) {
        const radius = (entry.radius ?? 0) + clearance;
        if (Math.hypot(x - entry.x, z - entry.z) < radius) return true;
      }
    }
  }
  return false;
}

function chooseKind(profile, random) {
  const kinds = profile.furniture;
  return kinds[Math.min(kinds.length - 1, Math.floor(random() * kinds.length))];
}

function makeId(roadId, sample, side, kind, suffix = '') {
  return `${roadId || 'junction'}:${sample}:${side}:${kind}${suffix ? `:${suffix}` : ''}`;
}

function pushUnique(target, ids, item) {
  if (ids.has(item.id)) return false;
  ids.add(item.id);
  target.push(item);
  return true;
}

function safeHeight(ground, x, z, fallback = 3) {
  const value = ground?.heightAt?.(x, z);
  return Number.isFinite(value) ? value : fallback;
}

/**
 * Generate all Module 15 placements from the existing road graph.
 * existingProps is an optional array of {x,z,kind,radius}; the renderer uses it
 * to avoid duplicating source lamps/furniture and nearby building footprints.
 */
export function generateStreetscape(ground, options = {}) {
  const quality = STREETSCAPE_QUALITY[options.quality] ? options.quality : 'high';
  const config = qualityConfig(quality);
  const seed = options.seed ?? STREETSCAPE_SEED;
  const junctions = options.junctions ?? [];
  const roundabouts = new Set((options.roundabouts ?? []).map(junctionKey));
  const existingGrid = new Map();
  const placedGrid = new Map();
  const ids = new Set();
  const furniture = [];
  const roadDetails = [];
  const markings = [];
  const curbs = [];
  const crossings = [];
  const existingProps = options.existingProps ?? [];
  for (const prop of existingProps) {
    // Large building footprints use a coarser index so neighbouring-cell
    // clearance checks also cover their full radius.
    if (Number.isFinite(prop?.x) && Number.isFinite(prop?.z)) gridAdd(existingGrid, prop, 32);
  }

  const counts = { furniture: 0, roadDetails: 0, markings: 0, curbs: 0, crossings: 0 };
  const addRoadDetail = (item) => {
    if (counts.roadDetails >= config.maxRoadDetails) return;
    if (pushUnique(roadDetails, ids, item)) counts.roadDetails++;
  };
  const addMarking = (item) => {
    if (counts.markings >= config.maxMarkings) return;
    if (pushUnique(markings, ids, item)) counts.markings++;
  };
  const addCrossing = (item) => {
    if (counts.crossings >= 1800) return;
    if (pushUnique(crossings, ids, item)) counts.crossings++;
  };
  const addCurb = (item) => {
    if (counts.curbs >= config.maxCurbs) return;
    if (pushUnique(curbs, ids, item)) counts.curbs++;
  };

  for (const road of ground?.roads ?? []) {
    const length = roadLength(road);
    if (length < 2 || road.points?.length < 2) continue;
    const roadId = road.def?.id ?? `road-${counts.roadDetails}`;
    const middle = roadPointAt(road, length * 0.5);
    const district = districtForPosition(middle.x, middle.z, road.def);
    const profile = profileFor(district);
    const roadRandom = randomFor(seed, roadId, 'road');
    const phase = roadRandom() * 0.35;

    const detailSpacing = profile.roadDetailSpacing * config.roadDetailSpacingScale;
    const detailCount = Math.max(1, Math.floor(length / detailSpacing));
    for (let index = 0; index < detailCount; index++) {
      const distance = Math.min(length - 0.01, ((index + 0.5 + phase) / detailCount) * length);
      const point = roadPointAt(road, distance);
      if (!point) continue;
      const random = randomFor(seed, roadId, 'detail', index);
      const roll = random();
      const nearJunction = distanceToJunctions(point.x, point.z, junctions) < 20;
      let kind = roll < 0.17 ? 'manhole' : roll < 0.35 ? 'drain' : roll < 0.58 ? 'patch' : roll < 0.72 ? 'inspection' : roll < 0.88 ? 'stud' : 'patch';
      if (nearJunction && kind === 'patch') kind = 'drain';
      if (road.def?.sidewalk === false && kind === 'inspection') kind = 'drain';
      const side = random() < 0.5 ? -1 : 1;
      let offset = (random() - 0.5) * 8.8;
      if (kind === 'drain') offset = side * (5.45 + random() * 0.22);
      if (kind === 'stud') offset = random() < 0.5 ? -5.15 : 5.15;
      if (kind === 'inspection') offset = side * (7.7 + random() * 0.35);
      const positioned = offsetRoadPoint(point, offset);
      const yaw = Math.atan2(point.tx, point.tz) + (random() - 0.5) * (kind === 'patch' ? 0.03 : 0.22);
      addRoadDetail({
        id: makeId(roadId, `detail-${index}`, side, kind),
        category: 'roadDetail', kind, district,
        x: positioned.x,
        y: point.y + (kind === 'stud' ? 0.078 : kind === 'inspection' ? 0.195 : 0.066),
        z: positioned.z,
        yaw, offset, side, roadId, distance,
        scale: 0.78 + random() * 0.42,
        material: kind === 'drain' || kind === 'manhole' || kind === 'inspection' ? 'metal' : profile.roadMaterial,
        color: kind === 'patch' ? profile.accentColor : '#ffffff',
        detail: kind === 'drain' || kind === 'stud' || kind === 'manhole',
      });
    }

    if (road.def?.sidewalk !== false) {
      const curbSpacing = profile.curbSpacing * config.curbSpacingScale;
      const curbCount = Math.max(1, Math.floor(length / curbSpacing));
      for (let index = 0; index < curbCount; index++) {
        const startDistance = Math.min(length - 0.02, ((index + phase) / curbCount) * length);
        const endDistance = Math.min(length, startDistance + Math.min(7.5, curbSpacing * 0.62));
        if (endDistance - startDistance < 1) continue;
        const startPoint = roadPointAt(road, startDistance);
        const endPoint = roadPointAt(road, endDistance);
        if (distanceToJunctions(startPoint.x, startPoint.z, junctions) < 10
          || distanceToJunctions(endPoint.x, endPoint.z, junctions) < 10) continue;
        for (const side of [-1, 1]) {
          const start = offsetRoadPoint(startPoint, side * 6.05);
          const end = offsetRoadPoint(endPoint, side * 6.05);
          addCurb({
            id: makeId(roadId, `curb-${index}`, side, 'curb'),
            category: 'curb', kind: 'curb', district, roadId,
            start: { x: start.x, y: startPoint.y + 0.13, z: start.z },
            end: { x: end.x, y: endPoint.y + 0.13, z: end.z },
            side, material: profile.curbMaterial, width: 0.22, height: 0.18,
            gutterMaterial: profile.patchMaterial,
          });
        }
      }
    }

    const markingSpacing = profile.markingSpacing * config.roadDetailSpacingScale;
    const markingCount = Math.max(1, Math.floor(length / markingSpacing));
    for (let index = 0; index < markingCount; index++) {
      const distance = Math.min(length - 0.01, ((index + 0.5 + phase) / markingCount) * length);
      const point = roadPointAt(road, distance);
      if (!point || distanceToJunctions(point.x, point.z, junctions) < 20) continue;
      const random = randomFor(seed, roadId, 'marking', index);
      const roll = random();
      const side = random() < 0.5 ? -1 : 1;
      const kind = roll < 0.58 ? 'laneDash' : roll < 0.82 ? 'edgeLine' : 'laneDash';
      const offset = kind === 'edgeLine' ? side * 5.22 : 0;
      const positioned = offsetRoadPoint(point, offset);
      const lengthAlongRoad = kind === 'edgeLine' ? 3.4 : 2.5 + random() * 1.4;
      addMarking({
        id: makeId(roadId, `marking-${index}`, side, kind),
        category: 'marking', kind, district, roadId,
        x: positioned.x, y: point.y + 0.071, z: positioned.z,
        yaw: Math.atan2(point.tx, point.tz), offset, side,
        size: { x: kind === 'edgeLine' ? 0.11 : 0.13, y: 0.026, z: lengthAlongRoad },
        material: 'marking', color: profile.markingColor,
      });
    }

    const furnitureSpacing = profile.furnitureSpacing * config.furnitureSpacingScale;
    const furnitureCount = road.def?.sidewalk === false ? 0 : Math.max(1, Math.floor(length / furnitureSpacing));
    for (let index = 0; index < furnitureCount; index++) {
      const distance = Math.min(length - 0.01, ((index + 0.5 + phase) / furnitureCount) * length);
      const point = roadPointAt(road, distance);
      if (!point) continue;
      const random = randomFor(seed, roadId, 'furniture', index);
      const sideRoll = random();
      const sides = sideRoll < 0.24 ? [-1, 1] : [sideRoll < 0.62 ? -1 : 1];
      for (const side of sides) {
        if (counts.furniture >= config.maxFurniture) break;
        const kind = chooseKind(profile, random);
        const baseOffset = kind === 'busStop' ? 8.45 : 8.2;
        const offset = side * (baseOffset + (random() - 0.5) * 0.14);
        const positioned = offsetRoadPoint(point, offset);
        const x = positioned.x;
        const z = positioned.z;
        const roadDistance = ground?.roadDistance?.(x, z) ?? Math.abs(offset);
        const junctionDistance = distanceToJunctions(x, z, junctions);
        const radius = PROP_RADII[kind] ?? 0.8;
        const existingClearance = kind === 'lamp' ? 6 : 2.4;
        const tooCloseToExisting = gridNear(existingGrid, x, z, existingClearance, 32);
        const tooCloseToFurniture = gridNear(placedGrid, x, z, radius + 0.65);
        const blocked = options.blocked?.(x, z, kind) ?? false;
        const minimumJunctionDistance = kind === 'busStop' ? 24 : 16;
        const hasCollider = COLLIDER_KINDS.has(kind);
        const colliderInset = kind === 'utility' ? 0.45 : kind === 'lamp' ? 0.12 : kind === 'barrier' ? 0.15 : 0;
        const clear = roadDistance >= 7.75
          && junctionDistance >= minimumJunctionDistance
          && (!hasCollider || roadDistance - colliderInset >= 7.7)
          && !tooCloseToExisting && !tooCloseToFurniture && !blocked
          && (kind !== 'busStop' || profile.allowBusStop);
        if (!clear) continue;
        const id = makeId(roadId, `furniture-${index}`, side, kind);
        const item = {
          id, category: 'furniture', kind, district, roadId,
          x, y: point.y + 0.17, z,
          yaw: Math.atan2(point.tx, point.tz) + (random() - 0.5) * 0.12,
          offset, side, distance, scale: 0.9 + random() * 0.2,
          radius, roadDistance, junctionDistance,
          material: kind === 'bench' || kind === 'busStop' ? 'wood' : kind === 'utility' || kind === 'barrier' ? 'metal' : 'plain',
          surfaceMaterial: profile.sidewalkMaterial,
          accent: profile.accentColor,
          collider: hasCollider,
          colliderInset,
          detail: true,
        };
        if (!pushUnique(furniture, ids, item)) continue;
        counts.furniture++;
        gridAdd(placedGrid, item);
      }
    }
  }

  // Junction approaches retain the existing signal/crossing logic. Module 15
  // adds physical curb ramps and tactile pads everywhere, and real 3D zebra
  // stripes at roundabouts where the legacy mesh deliberately has none.
  for (const junction of junctions) {
    const key = junctionKey(junction);
    const isRoundabout = roundabouts.has(key) || junction.roundabout === true;
    for (const [arm, direction] of Object.entries(ARM_DIRECTIONS)) {
      if (!junction.open?.[arm]) continue;
      const yaw = Math.atan2(direction.x, direction.z);
      const across = { x: -direction.z, z: direction.x };
      for (const side of [-1, 1]) {
        const sideName = side < 0 ? 'left' : 'right';
        const rampDistance = 7.5;
        const lateral = side * 7.5;
        const baseX = junction.x + direction.x * rampDistance + across.x * lateral;
        const baseZ = junction.z + direction.z * rampDistance + across.z * lateral;
        addCrossing({
          id: `junction:${key}:${arm}:curbRamp:${sideName}`, category: 'crossing', kind: 'curbRamp',
          district: 'intersection', roadId: `junction:${key}`, arm,
          x: baseX, y: safeHeight(ground, baseX, baseZ) + 0.18, z: baseZ, yaw,
          size: { x: 2.4, y: 0.12, z: 1.25 }, material: 'concrete', color: '#c9c4b8',
        });
        const tactileLateral = side * 8.35;
        const tactileX = junction.x + direction.x * rampDistance + across.x * tactileLateral;
        const tactileZ = junction.z + direction.z * rampDistance + across.z * tactileLateral;
        addCrossing({
          id: `junction:${key}:${arm}:tactile:${sideName}`, category: 'crossing', kind: 'tactile',
          district: 'intersection', roadId: `junction:${key}`, arm,
          x: tactileX, y: safeHeight(ground, tactileX, tactileZ) + 0.19, z: tactileZ, yaw,
          size: { x: 1.25, y: 0.045, z: 0.85 }, material: 'concrete', color: '#d6b36a',
        });
      }
      if (!isRoundabout) continue;
      const centreX = junction.x + direction.x * 7.5;
      const centreZ = junction.z + direction.z * 7.5;
      const centreY = safeHeight(ground, centreX, centreZ) + 0.075;
      for (let stripe = 0; stripe < 8; stripe++) {
        const acrossDistance = (stripe - 3.5) * 1.35;
        addCrossing({
          id: `junction:${key}:${arm}:zebra:${stripe}`, category: 'crossing', kind: 'zebra',
          district: 'intersection', roadId: `junction:${key}`, arm,
          x: centreX + across.x * acrossDistance, y: centreY, z: centreZ + across.z * acrossDistance,
          yaw, size: { x: 0.6, y: 0.026, z: 2.2 }, material: 'marking', color: '#f2eee2',
        });
      }
    }
  }

  const items = [...roadDetails, ...markings, ...furniture, ...crossings];
  const byKind = {};
  const byDistrict = {};
  for (const item of items) {
    byKind[item.kind] = (byKind[item.kind] ?? 0) + 1;
    byDistrict[item.district] = (byDistrict[item.district] ?? 0) + 1;
  }
  for (const item of curbs) {
    byKind[item.kind] = (byKind[item.kind] ?? 0) + 1;
    byDistrict[item.district] = (byDistrict[item.district] ?? 0) + 1;
  }
  return {
    seed, quality, items, furniture, roadDetails, markings, curbs, crossings,
    counts: {
      total: items.length + curbs.length,
      ...counts,
      byKind, byDistrict,
    },
    signature: hashString(items.map((item) => item.id).concat(curbs.map((item) => item.id)).join('|')),
  };
}

export function lodForPlacement(item, focus, quality = 'high') {
  if (!focus || !Number.isFinite(focus.x) || !Number.isFinite(focus.z)) return 'far';
  const config = qualityConfig(quality);
  const distance = Math.hypot(item.x - focus.x, item.z - focus.z);
  return distance <= config.detailRadius ? 'near' : 'far';
}

/** Independent clearance/duplicate checks used by unit and browser diagnostics. */
export function validateStreetscape(result, ground, junctions = []) {
  const ids = new Set();
  let duplicateIds = 0;
  let nonFinitePositions = 0;
  let laneIntrusions = 0;
  let junctionViolations = 0;
  let colliderViolations = 0;
  for (const item of result?.furniture ?? []) {
    if (ids.has(item.id)) duplicateIds++;
    ids.add(item.id);
    if (![item.x, item.y, item.z].every(Number.isFinite)) nonFinitePositions++;
    const roadDistance = ground?.roadDistance?.(item.x, item.z) ?? item.roadDistance ?? Infinity;
    const junctionDistance = distanceToJunctions(item.x, item.z, junctions);
    if (roadDistance < 6.5) laneIntrusions++;
    if (roadDistance < 7.7 || junctionDistance < 15) junctionViolations++;
    if (item.collider && roadDistance - (item.colliderInset ?? 0) < 7.7) colliderViolations++;
  }
  return {
    ok: duplicateIds === 0 && nonFinitePositions === 0 && laneIntrusions === 0
      && junctionViolations === 0 && colliderViolations === 0,
    duplicateIds, nonFinitePositions, laneIntrusions, junctionViolations, colliderViolations,
    furnitureCount: result?.furniture?.length ?? 0,
  };
}
