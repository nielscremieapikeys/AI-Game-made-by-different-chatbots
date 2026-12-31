// Module 11 terrain quality tiers and LOD ranges.
// A cell is 200 m. It keeps a cheap base mesh everywhere, a mid-detail mesh in the
// middle distance and a dense collision mesh close to the player.
export const TERRAIN_CHUNK_SIZE = 200;
export const TERRAIN_WORLD_SIZE = 5600;
export const TERRAIN_GRID = Math.round(TERRAIN_WORLD_SIZE / TERRAIN_CHUNK_SIZE);

export const TERRAIN_QUALITY = {
  low: {
    name: 'low',
    baseSegments: 5,
    midSegments: 12,
    nearSegments: 22,
    nearRange: 170,
    midRange: 380,
    skirt: 7,
    castShadow: false,
    smallRange: 60,
    smallChunkSize: 125,
    grassDensity: 0.45,
    flowerDensity: 0.35,
    detailBudget: 1,
  },
  medium: {
    name: 'medium',
    baseSegments: 6,
    midSegments: 18,
    nearSegments: 32,
    nearRange: 220,
    midRange: 470,
    skirt: 7,
    castShadow: false,
    smallRange: 100,
    smallChunkSize: 125,
    grassDensity: 0.75,
    flowerDensity: 0.7,
    detailBudget: 1,
  },
  high: {
    name: 'high',
    baseSegments: 8,
    midSegments: 24,
    nearSegments: 44,
    nearRange: 280,
    midRange: 560,
    skirt: 8,
    castShadow: true,
    smallRange: 150,
    smallChunkSize: 125,
    grassDensity: 1,
    flowerDensity: 1,
    detailBudget: 1,
  },
};

export function getTerrainQuality(quality) {
  const name = typeof quality === 'string' ? quality : quality?.name;
  return TERRAIN_QUALITY[name] ?? TERRAIN_QUALITY.high;
}

/** Release a near-detail mesh and its collider only after the cell is this far outside the range. */
export const TERRAIN_RELEASE_MARGIN = 80;
/** Extra distance a streamed ground-detail chunk stays alive (hidden) before disposal. */
export const DETAIL_RELEASE_MARGIN = 170;
