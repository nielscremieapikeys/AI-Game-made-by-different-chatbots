// BAYSIDE - Volumetric lighting and fog model (Graphics Module 7).
// Pure JavaScript: quality presets, local volume definitions, depth based
// density evaluation and the settings snapshot the shader pass consumes.
// The pass itself lives in volumeFog.js and only reads these values.

export const VOLUME_QUALITY_ORDER = ['low', 'medium', 'high'];

// Presets grow with quality: low renders at half resolution with a small
// sample budget and cheap filtering, medium raises both, high stays at full
// resolution with the largest budget. Switching tiers only changes uniforms,
// so no shader recompilation is needed.
export const VOLUME_PRESETS = {
  low: {
    name: 'low',
    resolutionScale: 0.5,
    maxSteps: 4,
    jitterSamples: 1,
    maxDistance: 60,
    filterRadius: 0.5,
    intensity: 0.5,
  },
  medium: {
    name: 'medium',
    resolutionScale: 0.75,
    maxSteps: 8,
    jitterSamples: 2,
    maxDistance: 110,
    filterRadius: 1.0,
    intensity: 0.7,
  },
  high: {
    name: 'high',
    resolutionScale: 1.0,
    maxSteps: 16,
    jitterSamples: 4,
    maxDistance: 170,
    filterRadius: 1.5,
    intensity: 0.9,
  },
};

// Loop budgets baked into the shader; quality changes only the uniforms.
export const VOLUME_MAX_STEPS = 16;
export const VOLUME_MAX_JITTER = 4;

export function volumePreset(quality) {
  return VOLUME_PRESETS[quality] ?? VOLUME_PRESETS.high;
}

export function volumeSampleCount(preset) {
  return preset.maxSteps * preset.jitterSamples;
}

// Odd sizes round down and never fall below one texel.
export function volumeResolution(width, height, preset) {
  const w = Math.max(1, Math.floor(Number(width) || 0));
  const h = Math.max(1, Math.floor(Number(height) || 0));
  return {
    width: Math.max(1, Math.floor(w * preset.resolutionScale)),
    height: Math.max(1, Math.floor(h * preset.resolutionScale)),
  };
}

// Two RGBA targets hold the raw and filtered volume image at half res.
export function estimateVolumeMemoryBytes(preset, width, height) {
  const target = volumeResolution(width, height, preset);
  return target.width * target.height * 4 * 2;
}

// Local volumetric fog volumes: axis aligned world boxes with a density.
// They create local mist (canyons, harbor, tunnel) without fogging the sky
// dome, the ground or the city as a whole.
export const VOLUME_DEFINITIONS = [
  { id: 'cityCanyon', min: { x: -70, y: 0, z: -6 }, max: { x: 70, y: 24, z: -1 }, density: 0.0008 },
  { id: 'harbor', min: { x: -80, y: -4, z: 30 }, max: { x: -20, y: 6, z: 60 }, density: 0.0012 },
  { id: 'tunnel', min: { x: 20, y: 0, z: -8 }, max: { x: 30, y: 10, z: -1 }, density: 0.0015 },
];

export function volumeAt(x, y, z, volumes = VOLUME_DEFINITIONS) {
  for (const volume of volumes) {
    if (x >= volume.min.x && x <= volume.max.x &&
        y >= volume.min.y && y <= volume.max.y &&
        z >= volume.min.z && z <= volume.max.z) {
      return volume.density;
    }
  }
  return 0;
}

// Horizon mask: mist fades in from the horizon so distant sky is untouched
// and the transition looks natural instead of a hard edge.
export function volumeHorizon(distance, maxDistance) {
  const far = Number(maxDistance) || 170;
  const t = Math.max(0, Math.min(1, Math.max(0, Number(distance) || 0) / far));
  return smoothstep(0.55, 1.0, t);
}

function clampUnit(value) {
  return Math.max(0, Math.min(1, Number(value) || 0));
}

function clampColor(color) {
  const c = Array.isArray(color) ? color : [color?.r ?? 0, color?.g ?? 0, color?.b ?? 0];
  return [clampUnit(c[0]), clampUnit(c[1]), clampUnit(c[2])];
}

function smoothstep(edge0, edge1, x) {
  const t = Math.max(0, Math.min(1, (x - edge0) / (edge1 - edge0)));
  return t * t * (3 - 2 * t);
}

// Build the settings snapshot the shader pass consumes. Missing fields fall
// back to the sky/fog defaults used by the scene fog system.
export function volumeSettingsFor(state) {
  const s = state ?? {};
  const fogDensity = Number.isFinite(Number(s.fogDensity ?? s.baseDensity)) ? Number(s.fogDensity ?? s.baseDensity) : 0.0009;
  const night = clampUnit(s.night);
  const rain = clampUnit(s.rain);
  const fogColor = clampColor(s.fogColor ?? s.sceneFogColor);
  const horizonColor = clampColor(s.horizonColor ?? s.sceneHorizonColor);
  const sunDir = s.sunDir ? [Number(s.sunDir[0]), Number(s.sunDir[1]), Number(s.sunDir[2])] : [0, 1, 0.4];
  const sunIntensity = Number.isFinite(Number(s.sunIntensity)) ? Number(s.sunIntensity) : 1;
  const lights = Array.isArray(s.lights) ? s.lights : [];
  return {
    baseDensity: Math.max(0, fogDensity),
    maxDistance: Number.isFinite(Number(s.maxDistance)) ? Number(s.maxDistance) : 170,
    fogColor,
    horizonColor,
    rain,
    night,
    time: Number.isFinite(Number(s.time)) ? Number(s.time) : 0,
    sunDir,
    sunColor: clampColor(s.sunColor ?? s.sunColorVec ?? [1, 0.95, 0.85]),
    sunIntensity,
    lights,
    localVolumeMax: VOLUME_DEFINITIONS.reduce((sum, v) => sum + v.density, 0),
  };
}
