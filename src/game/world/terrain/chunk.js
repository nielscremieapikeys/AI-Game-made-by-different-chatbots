// Module 11 terrain chunk geometry.
// Builds one world-space chunk mesh from the shared height function ground.heightAt().
// Each vertex carries: position, normal (from height differences, so every LOD agrees on
// shading), macro biome vertex colour, and aBiome = (sand zone, shore factor, urban factor)
// used by the PBR material. A vertical skirt hides cracks between different LOD levels.
import { BufferAttribute, BufferGeometry, Color } from 'three';
import { Ex, a5, i5, wx } from '../../audio/audioEngine.js';
import { bT, yT } from '../../ui/mapDrawing.js';
import { inViceCity, onViceBeach } from '../viceLayout.js';
import { yA } from '../../vehicles/vehiclePhysics.js';
import { TERRAIN_CHUNK_SIZE, TERRAIN_WORLD_SIZE } from './quality.js';

const PALETTE = {
  grassDark: new Color('#54702c'),
  grassLight: new Color('#7f8a3c'),
  dryGrass: new Color('#9c8d55'),
  rock: new Color('#77716a'),
  rockDark: new Color('#4f4c48'),
  sand: new Color('#e2c995'),
  soil: new Color('#9d855d'),
  seabed: new Color('#8a7d5c'),
  urban: new Color('#aaa59a'),
};

// One pass computes the macro vertex colour and (optionally) the biome attribute, sharing
// the shoreline / beach / urban queries between them.
// Fast reject before the exact yA() scan over every road-grid node: most terrain vertices
// are nowhere near an urban pad.
function isUrbanAt(x, z) {
  if (x >= -255 && x <= 255 && z >= 945 && z <= 1215) return yA(x, z) || inViceCity(x, z);
  if (x >= 1710 && x <= 2585 && z >= -420 && z <= 505) return yA(x, z) || inViceCity(x, z);
  if (x >= 1095 && x <= 1125 && z >= -115 && z <= -85) return yA(x, z);
  return inViceCity(x, z);
}

function terrainSurfaceData(x, z, height, slope, out, biome) {
  const shore = yT(x, z);
  const beach = bT(x, z);
  const urban = isUrbanAt(x, z);
  const o = a5(x * 0.018, z * 0.018, 4);
  out.copy(PALETTE.grassDark).lerp(PALETTE.grassLight, wx(o * 1.8 + 0.5, 0, 1));
  out.lerp(PALETTE.dryGrass, Ex(0.1, 0.45, a5(x * 0.006 + 40, z * 0.006, 3)));
  out.lerp(PALETTE.rock, Ex(0.42, 0.72, slope + o * 0.2));
  if (beach > 0) out.lerp(PALETTE.sand, beach * (1 - Ex(60, 70, shore + o * 8)));
  if (beach < 1) {
    out.lerp(i5(x * 0.08, z * 0.08) > 0 ? PALETTE.rock : PALETTE.rockDark, (1 - beach) * (1 - Ex(14, 30, shore + o * 22)));
  }
  if (height < 0.75) out.lerp(PALETTE.soil, (1 - Ex(0.15, 0.75, height)) * beach);
  if (height < -0.6) out.lerp(PALETTE.seabed, Ex(0.6, 3, -height));
  if (urban) out.copy(PALETTE.urban);
  if (onViceBeach(x, z)) out.copy(PALETTE.sand);
  out.multiplyScalar(1 + i5(x * 0.21, z * 0.21) * 0.07);
  if (biome) {
    // Sand only near the shoreline (plus the whole Vice Beach strip), so low inland plains
    // inside the south angular sector do not turn into desert.
    const sandZone = onViceBeach(x, z) ? 1 : beach * (1 - Ex(55, 72, shore));
    biome[0] = urban ? 0 : Math.max(0, Math.min(1, sandZone));
    biome[1] = 1 - Ex(0, 42, shore);
    biome[2] = urban ? 1 : 0;
  }
  return out;
}

/** Macro biome colour recovered from the original terrain module, now a tint over PBR detail. */
export function terrainVertexColor(x, z, height, slope, out) {
  return terrainSurfaceData(x, z, height, slope, out, null);
}

/** aBiome = (sand/beach zone 0..1, shore factor 0..1, urban factor 0..1). */
export function terrainBiomeAt(x, z, out) {
  const urban = isUrbanAt(x, z);
  const shore = yT(x, z);
  const sandZone = onViceBeach(x, z) ? 1 : bT(x, z) * (1 - Ex(55, 72, shore));
  out[0] = urban ? 0 : Math.max(0, Math.min(1, sandZone));
  out[1] = 1 - Ex(0, 42, shore);
  out[2] = urban ? 1 : 0;
  return out;
}

/** Same cell filter as the recovered terrain streamer: skip cells that are deep ocean. */
export function cellHasTerrain(x0, z0, size = TERRAIN_CHUNK_SIZE) {
  for (let e = 0; e <= 4; e++) {
    for (let t = 0; t <= 4; t++) {
      if (yT(x0 + (e * size) / 4, z0 + (t * size) / 4) > -120) return true;
    }
  }
  return false;
}

export function terrainCellCoords(index, size = TERRAIN_CHUNK_SIZE) {
  const n = Math.round(TERRAIN_WORLD_SIZE / size);
  const cx = index % n;
  const cz = Math.floor(index / n);
  return { x0: -TERRAIN_WORLD_SIZE / 2 + cx * size, z0: -TERRAIN_WORLD_SIZE / 2 + cz * size };
}

/**
 * Build a terrain chunk geometry.
 * @param {object} opts { ground, x0, z0, size, segments, skirt, lod, withSkirt }
 * @returns {{ geometry, colliderPositions, colliderIndices, triangles, topTriangles, skirtTriangles, vertices, lod }}
 */
export function buildTerrainGeometry(opts) {
  const ground = opts.ground;
  const x0 = opts.x0;
  const z0 = opts.z0;
  const size = opts.size ?? TERRAIN_CHUNK_SIZE;
  const segments = Math.max(2, Math.round(opts.segments ?? 24));
  const skirtDepth = opts.skirt ?? 6;
  const withSkirt = opts.withSkirt !== false && skirtDepth > 0;
  const side = segments + 1;
  const spacing = size / segments;

  // One padding ring gives every border vertex an exact height-difference normal.
  const pad = segments + 3;
  const heights = new Float32Array(pad * pad);
  for (let gz = 0; gz < pad; gz++) {
    const z = z0 + (gz - 1) * spacing;
    for (let gx = 0; gx < pad; gx++) {
      const x = x0 + (gx - 1) * spacing;
      const h = ground.heightAt(x, z);
      heights[gz * pad + gx] = Number.isFinite(h) ? h : 0;
    }
  }

  const positions = [];
  const normals = [];
  const colors = [];
  const biomes = [];
  const color = new Color();
  const biome = [0, 0, 0];
  const indexOf = (ix, iz) => iz * side + ix;

  for (let iz = 0; iz < side; iz++) {
    const z = z0 + iz * spacing;
    for (let ix = 0; ix < side; ix++) {
      const x = x0 + ix * spacing;
      const gx = ix + 1;
      const gz = iz + 1;
      const h = heights[gz * pad + gx];
      const nx = heights[gz * pad + gx - 1] - heights[gz * pad + gx + 1];
      const nz = heights[(gz - 1) * pad + gx] - heights[(gz + 1) * pad + gx];
      const ny = 2 * spacing;
      const len = Math.hypot(nx, ny, nz) || 1;
      const normalY = ny / len;
      positions.push(x, h, z);
      normals.push(nx / len, normalY, nz / len);
      terrainSurfaceData(x, z, h, 1 - normalY, color, biome);
      colors.push(color.r, color.g, color.b);
      biomes.push(biome[0], biome[1], biome[2]);
    }
  }

  const indices = [];
  for (let iz = 0; iz < segments; iz++) {
    for (let ix = 0; ix < segments; ix++) {
      const n = indexOf(ix, iz);
      const r = n + 1;
      const a = n + side;
      const o = a + 1;
      indices.push(n, a, r, r, a, o);
    }
  }
  const topIndexCount = indices.length;
  const topTriangles = topIndexCount / 3;

  const pushCross = (i1, i2, i3, outX, outZ) => {
    const ax = positions[i1 * 3];
    const ay = positions[i1 * 3 + 1];
    const az = positions[i1 * 3 + 2];
    const e1x = positions[i2 * 3] - ax;
    const e1y = positions[i2 * 3 + 1] - ay;
    const e1z = positions[i2 * 3 + 2] - az;
    const e2x = positions[i3 * 3] - ax;
    const e2y = positions[i3 * 3 + 1] - ay;
    const e2z = positions[i3 * 3 + 2] - az;
    const cx = e1y * e2z - e1z * e2y;
    const cz = e1x * e2y - e1y * e2x;
    if (cx * outX + cz * outZ < 0) indices.push(i1, i3, i2);
    else indices.push(i1, i2, i3);
  };

  let skirtTriangles = 0;
  if (withSkirt) {
    const addBottom = (topIndex) => {
      const b = positions.length / 3;
      positions.push(positions[topIndex * 3], positions[topIndex * 3 + 1] - skirtDepth, positions[topIndex * 3 + 2]);
      normals.push(normals[topIndex * 3], normals[topIndex * 3 + 1], normals[topIndex * 3 + 2]);
      colors.push(colors[topIndex * 3], colors[topIndex * 3 + 1], colors[topIndex * 3 + 2]);
      biomes.push(biomes[topIndex * 3], biomes[topIndex * 3 + 1], biomes[topIndex * 3 + 2]);
      return b;
    };
    const addEdge = (a, b, outX, outZ) => {
      const aBot = addBottom(a);
      const bBot = addBottom(b);
      pushCross(a, b, bBot, outX, outZ);
      pushCross(a, bBot, aBot, outX, outZ);
      skirtTriangles += 2;
    };
    for (let ix = 0; ix < segments; ix++) addEdge(indexOf(ix, 0), indexOf(ix + 1, 0), 0, -1);
    for (let ix = 0; ix < segments; ix++) addEdge(indexOf(ix, segments), indexOf(ix + 1, segments), 0, 1);
    for (let iz = 0; iz < segments; iz++) addEdge(indexOf(0, iz), indexOf(0, iz + 1), -1, 0);
    for (let iz = 0; iz < segments; iz++) addEdge(indexOf(segments, iz), indexOf(segments, iz + 1), 1, 0);
  }

  const vertexCount = positions.length / 3;
  const positionArray = new Float32Array(positions);
  const indexArray = new Uint32Array(indices);
  const colliderIndices = new Uint32Array(topIndexCount);
  for (let i = 0; i < topIndexCount; i++) colliderIndices[i] = indices[i];

  const geometry = new BufferGeometry();
  geometry.setAttribute('position', new BufferAttribute(positionArray, 3));
  geometry.setAttribute('normal', new BufferAttribute(new Float32Array(normals), 3));
  geometry.setAttribute('color', new BufferAttribute(new Float32Array(colors), 3));
  geometry.setAttribute('aBiome', new BufferAttribute(new Float32Array(biomes), 3));
  geometry.setIndex(new BufferAttribute(indexArray, 1));
  geometry.computeBoundingSphere();
  geometry.computeBoundingBox();

  return {
    geometry,
    colliderPositions: positionArray,
    colliderIndices,
    triangles: topTriangles + skirtTriangles,
    topTriangles,
    skirtTriangles,
    vertices: vertexCount,
    lod: opts.lod ?? null,
  };
}
