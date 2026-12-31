// Module 8 - vegetation configuration. Pure data (metres), no three.js imports.
export const SPECIES = Object.freeze({
  oak:    { family: 'broad', leaf: 'broad',  height: 8.2,  trunk: 0.30, crown: [3.3, 2.5], crownY: 5.2, leafColor: '#5c8630', bark: '#5d4a39', stiffness: 0.8 },
  linden: { family: 'broad', leaf: 'broad',  height: 8.6,  trunk: 0.26, crown: [2.5, 3.0], crownY: 5.4, leafColor: '#6f9a36', bark: '#675646', stiffness: 1.0 },
  birch:  { family: 'broad', leaf: 'small',  height: 9.0,  trunk: 0.19, crown: [1.9, 3.0], crownY: 5.9, leafColor: '#93ad42', bark: '#d9d4c6', stiffness: 1.45 },
  spruce: { family: 'pine',  leaf: 'needle', height: 9.6,  trunk: 0.28, crown: [2.4, 4.0], crownY: 5.4, leafColor: '#3d6440', bark: '#4f3d2f', stiffness: 0.7 },
  stonepine: { family: 'pine', leaf: 'needle', height: 8.4, trunk: 0.27, crown: [3.2, 1.3], crownY: 7.0, leafColor: '#47682f', bark: '#7a5440', stiffness: 0.85 },
});
export const TREE_VARIANTS = 2;

export const VEGETATION_QUALITY = Object.freeze({
  low: {
    nearTree: 32, midTree: 120, band: 8, leafKeep: 0.6,
    groundRadius: 28, groundFade: 10, grassSpacing: 1.25, shrubs: 0.5, nearShadows: true, midShadows: false, buildBudget: 1,
  },
  medium: {
    nearTree: 55, midTree: 190, band: 12, leafKeep: 0.8,
    groundRadius: 46, groundFade: 14, grassSpacing: 0.9, shrubs: 0.8, nearShadows: true, midShadows: true, buildBudget: 1,
  },
  high: {
    nearTree: 80, midTree: 260, band: 16, leafKeep: 1,
    groundRadius: 68, groundFade: 20, grassSpacing: 0.72, shrubs: 1, nearShadows: true, midShadows: true, buildBudget: 1,
  },
});
export const vegetationPreset = (name) => VEGETATION_QUALITY[name] ?? VEGETATION_QUALITY.high;

export const GROUND_CHUNK = 24;   // streamed grass / undergrowth cell
export const TREE_CELL = 40;      // spatial hash for near / mid tree pools
export const FAR_CHUNK = 800;     // static far-LOD batches
export const ROAD_MARGIN = 0.9;   // ground cover keeps this far from a road or sidewalk edge
export const SHRUB_ROAD_MARGIN = 2.2;
