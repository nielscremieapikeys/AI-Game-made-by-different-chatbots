// Module 12 road & infrastructure quality tiers.
// Quality controls texture resolution (fixed at construction), shadow casting, street
// furniture visibility and how far road markings are drawn.
export const ROAD_CHUNK_SIZE = 300;

export const ROAD_QUALITY = {
  low: {
    name: 'low',
    textureSize: 256,
    markingRange: 240,
    props: false,
    pools: false,
    shadows: false,
  },
  medium: {
    name: 'medium',
    textureSize: 512,
    markingRange: 420,
    props: true,
    pools: true,
    shadows: false,
  },
  high: {
    name: 'high',
    textureSize: 512,
    markingRange: 720,
    props: true,
    pools: true,
    shadows: true,
  },
};

export function getRoadQuality(quality) {
  const name = typeof quality === 'string' ? quality : quality?.name;
  return ROAD_QUALITY[name] ?? ROAD_QUALITY.high;
}
