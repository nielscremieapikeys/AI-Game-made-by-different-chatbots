// Render quality tiers shared by the post-processing composer, shadow setup and
// weather reflections. Kept free of GL code so tests can inspect it directly.

export const QUALITY_PRESETS = {
  low: {
    name: `low`,
    pixelRatio: 1,
    msaa: 2,
    bloom: false,
    bloomStrength: 0,
    shadowSize: 0,
    reflectionScale: 0.4,
  },
  medium: {
    name: `medium`,
    pixelRatio: 1.25,
    msaa: 4,
    bloom: false,
    bloomStrength: 0,
    shadowSize: 1024,
    reflectionScale: 0.5,
  },
  high: {
    name: `high`,
    pixelRatio: 1.5,
    msaa: 4,
    bloom: true,
    bloomStrength: 0.18,
    shadowSize: 2048,
    reflectionScale: 0.5,
  },
  ultra: {
    name: `ultra`,
    pixelRatio: 2,
    msaa: 4,
    bloom: true,
    bloomStrength: 0.2,
    shadowSize: 4096,
    reflectionScale: 0.75,
  },
};

export const DEFAULT_QUALITY = `high`;

export function normalizeQuality(quality) {
  return QUALITY_PRESETS[quality] ? quality : DEFAULT_QUALITY;
}

export function qualityPreset(quality) {
  return QUALITY_PRESETS[normalizeQuality(quality)];
}

// Active tier, read by systems that Game.applySettings does not call directly
// (for example the day/night shadow map). The renderer updates this in setQuality.
export const qualityState = { name: DEFAULT_QUALITY };

export function setActiveQuality(quality) {
  qualityState.name = normalizeQuality(quality);
  return qualityState.name;
}
