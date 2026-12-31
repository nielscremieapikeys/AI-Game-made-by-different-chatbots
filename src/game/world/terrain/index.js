// Module 11 - Advanced Terrain & Landscape Rendering: public exports.
export {
  TERRAIN_CHUNK_SIZE,
  TERRAIN_WORLD_SIZE,
  TERRAIN_GRID,
  TERRAIN_QUALITY,
  TERRAIN_RELEASE_MARGIN,
  DETAIL_RELEASE_MARGIN,
  getTerrainQuality,
} from './quality.js';
export {
  urbanFlatMask,
  islandRelief,
  viceBeachDunes,
  slopeFromNormalY,
  terrainNoise,
} from './shape.js';
export {
  TERRAIN_TEXTURE_SIZE,
  TERRAIN_LAYERS,
  createTerrainTextures,
  getTerrainTextures,
  createLeafTexture,
} from './textures.js';
export {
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
} from './material.js';
export {
  terrainVertexColor,
  terrainBiomeAt,
  cellHasTerrain,
  terrainCellCoords,
  buildTerrainGeometry,
} from './chunk.js';
export {
  clusteredFoliage,
  yj,
} from './cluster.js';
export {
  createGrassGeometry,
  createFlowerGeometry,
  createShellGeometry,
  createDriftwoodGeometry,
  makeRockGeometry,
  planLandscape,
  createLandscapeDetail,
  LARGE_KINDS,
  SMALL_KINDS,
} from './landscape.js';
export { TerrainStreamer } from './streamer.js';
