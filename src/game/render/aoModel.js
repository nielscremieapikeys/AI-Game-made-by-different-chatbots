// BAYSIDE - Ambient occlusion model (Graphics Module 5).
// Pure JavaScript: quality presets, resolution and memory rules, and the
// depth-edge weighting mirror used by the GTAO shader and its unit tests.

export const AO_QUALITY_ORDER = ['low', 'medium', 'high'];

// Ray-marching work scales with directions * steps (each step probes both
// sides of the slice). Low renders at half resolution with a tiny radius; high
// renders full resolution, larger radius and a second denoise pass.
export const AO_PRESETS = {
  low: {
    name: 'low',
    resolutionScale: 0.5,
    directions: 2,
    steps: 4,
    radius: 0.55,
    thickness: 1.0,
    scale: 0.9,
    intensity: 0.65,
    denoiseRadius: 1.0,
    denoisePasses: 1,
    depthBias: 0.0005,
    depthTolerance: 40,
    maxDistance: 70,
  },
  medium: {
    name: 'medium',
    resolutionScale: 0.75,
    directions: 3,
    steps: 5,
    radius: 0.85,
    thickness: 1.6,
    scale: 1.0,
    intensity: 0.8,
    denoiseRadius: 1.15,
    denoisePasses: 1,
    depthBias: 0.0005,
    depthTolerance: 40,
    maxDistance: 110,
  },
  high: {
    name: 'high',
    resolutionScale: 1.0,
    directions: 4,
    steps: 6,
    radius: 1.2,
    thickness: 2.2,
    scale: 1.1,
    intensity: 0.9,
    denoiseRadius: 1.3,
    denoisePasses: 2,
    depthBias: 0.0005,
    depthTolerance: 40,
    maxDistance: 150,
  },
};

// Upper bounds baked into the shader loops. Quality changes only uniforms, so
// switching tiers never recompiles the AO material.
export const AO_MAX_DIRECTIONS = 4;
export const AO_MAX_STEPS = 6;

export function aoPreset(quality) {
  return AO_PRESETS[quality] ?? AO_PRESETS.high;
}

export function aoSampleCount(preset) {
  return preset.directions * preset.steps;
}

// AO render-target size for a full-resolution drawing buffer. Odd sizes round
// down and never fall below one texel.
export function aoResolution(width, height, preset) {
  const w = Math.max(1, Math.floor(Number(width) || 0));
  const h = Math.max(1, Math.floor(Number(height) || 0));
  return {
    width: Math.max(1, Math.floor(w * preset.resolutionScale)),
    height: Math.max(1, Math.floor(h * preset.resolutionScale)),
  };
}

// Two ping-pong RGBA16F render targets hold the raw and denoised AO.
export function estimateAoMemoryBytes(preset, width, height) {
  const target = aoResolution(width, height, preset);
  return target.width * target.height * 8 * 2;
}

// Relative linear-depth difference used for edge-aware denoise and upsampling.
export function relativeDepthDifference(center, sample) {
  return Math.abs(sample - center) / Math.max(center, 0.05);
}

// Depth-edge weight (0..1) shared with the denoise/upsample shaders.
export function depthEdgeWeight(preset, center, sample) {
  return Math.exp(-relativeDepthDifference(center, sample) * preset.depthTolerance);
}
