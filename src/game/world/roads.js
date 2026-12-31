// Module 12 - AAA Roads & Infrastructure: public module entry point.
export { RoadSystem } from './roads/index.js';
export { ROAD_CHUNK_SIZE, ROAD_QUALITY, getRoadQuality } from './roads/quality.js';
export { ROAD_CLASSES, roadClass, crossSection, archCausewayRoad, smoothStep } from './roads/classify.js';
export { samplePoint, sliceByS, lateralPoint, lateralVector, headingRotation } from './roads/sampling.js';
export {
  ROAD_LIFT,
  SHOULDER_LIFT,
  SIDEWALK_LIFT,
  MARKING_LIFT,
  DECAL_LIFT,
  DECAL_CELLS,
  WHITE,
  YELLOW,
  GREEN,
  DARK,
  writeRibbon,
  writeWall,
  writeFlatQuad,
  writeRect,
  writeDecalQuad,
  writeDisk,
  writeBoxAligned,
} from './roads/primitives.js';
export { GeoWriter, RoadChunkStore, BUCKETS, COLLIDABLE_BUCKETS, SHADOW_BUCKETS } from './roads/meshBuilder.js';
export { buildRoadGeometry, buildJunctionGeometry } from './roads/geometry.js';
export { planRoadProps, BUS_STOPS } from './roads/plan.js';
export { createRoadMaterials, roadMaterialInfo, ROAD_FRAGMENT_ROUGHNESS } from './roads/materials.js';
export { createRoadTextures } from './roads/textures.js';
