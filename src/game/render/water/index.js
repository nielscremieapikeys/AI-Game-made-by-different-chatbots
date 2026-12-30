// Public surface of the BAYSIDE water module (Module 10).
export { Ocean } from './ocean.js';
export { Ocean as TA } from './ocean.js';
export {
  WATER_GEOMETRY_DEFAULTS,
  createWaterGeometry,
  waterRingRadii,
} from './geometry.js';
export {
  DETAIL_WAVES,
  GRAVITY,
  VERTEX_WAVE_COUNT,
  WAVES,
  WAVE_SPECS,
  WIND_ANGLE,
  maxGerstnerCompression,
  sampleOceanSurface,
  waveDamping,
  waveParameters,
} from './waves.js';
export { WATER_QUALITY, getWaterQuality, waterPassSize } from './quality.js';
export {
  SEABED_SIZE,
  buildSeabedData,
  createSeabedTexture,
  sampleSeabedData,
} from './seabed.js';
export {
  MAX_FOAM_SOURCES,
  addFoamSource,
  createPierFoamSources,
  packFoamSources,
} from './foam.js';
export { createPlanarReflection, mirrorView } from './reflection.js';
export { createRefractionTarget, linearizeDepth } from './refraction.js';
export { buildOceanShaders, oceanFragmentShader, oceanVertexShader } from './shaders.js';
