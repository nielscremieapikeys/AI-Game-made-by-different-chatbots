// Terrain module entry point (Module 11). The implementation lives in ./terrain/.
// Re-exports keep the recovered Bayside imports (`ej`, `tj`, `vj`, `yj`, `TerrainStreamer`)
// working for the world builder and for Module 10's terrain height dependency.
import { BufferGeometry, Float32BufferAttribute } from 'three';

export {
  TerrainStreamer,
  TERRAIN_CHUNK_SIZE,
  TERRAIN_WORLD_SIZE,
  TERRAIN_GRID,
  TERRAIN_QUALITY,
  TERRAIN_RELEASE_MARGIN,
  DETAIL_RELEASE_MARGIN,
  getTerrainQuality,
  urbanFlatMask,
  islandRelief,
  viceBeachDunes,
  slopeFromNormalY,
  terrainNoise,
  TERRAIN_TEXTURE_SIZE,
  TERRAIN_LAYERS,
  createTerrainTextures,
  getTerrainTextures,
  createLeafTexture,
  TERRAIN_LAYER_ORDER,
  terrainVertexPars,
  terrainVertexMain,
  terrainFragmentPars,
  terrainFragmentColor,
  terrainFragmentRoughness,
  terrainFragmentNormal,
  terrainShaderSource,
  createTerrainUniforms,
  createTerrainMaterial,
  terrainMaterialInfo,
  terrainVertexColor,
  terrainBiomeAt,
  cellHasTerrain,
  terrainCellCoords,
  buildTerrainGeometry,
  clusteredFoliage,
  createGrassGeometry,
  createFlowerGeometry,
  createShellGeometry,
  createDriftwoodGeometry,
  makeRockGeometry,
  planLandscape,
  createLandscapeDetail,
  LARGE_KINDS,
  SMALL_KINDS,
} from './terrain/index.js';
export { clusteredFoliage as yj } from './terrain/cluster.js';

/** Sidewalk/road surface offset used by the world builder. */
export var ej = 0.13;

/** Large-detail chunk size (metres) used by the recovered plant placement code. */
export var vj = 450;

/** Recovered road ribbon builder (points with smoothed terrain height). */
export function tj(e, t, n, r, i) {
  let a = [],
    o = [],
    s = [];
  for (let s = 0; s < e.length; s++) (a.push(e[s].x, e[s].y, e[s].z, t[s].x, t[s].y, t[s].z), o.push(r, n[s], i, n[s]));
  for (let t = 0; t < e.length - 1; t++) {
    let e = t * 2;
    s.push(e, e + 1, e + 2, e + 1, e + 3, e + 2);
  }
  let c = new BufferGeometry();
  return (
    c.setAttribute('position', new Float32BufferAttribute(a, 3)),
    c.setAttribute('uv', new Float32BufferAttribute(o, 2)),
    c.setIndex(s),
    c.computeVertexNormals(),
    c
  );
}
