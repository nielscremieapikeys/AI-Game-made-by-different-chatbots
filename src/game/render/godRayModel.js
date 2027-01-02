// BAYSIDE - light shaft (god ray) strength model (Graphics Module 1).
//
// Pure JavaScript: no WebGL or Three.js objects, so every rule is unit-testable in Node.
// It turns the sky state (sun elevation, clock, overcast, haze) plus road wetness and the
// indoor flag into the strengths the GodRaysPass feeds to its shaders.

export const GOD_RAY_LEVELS = ['off', 'low', 'high'];

// Screen-space rays are used by both levels; 'high' adds the shadow-mapped volume march.
export const GOD_RAY_TUNING = Object.freeze({
  volumetricStrength: 0.9,
  radialStrength: 0.42,
  // Extinction per metre of the near-ground air in clear weather.
  clearDensity: 0.0065,
  // Metres above the player at which the air has thinned to 37%.
  heightFalloff: 24,
  // March length in metres, well inside the 180 m cascaded shadow distance of high graphics.
  maxDistance: 75,
  // Share of the unshadowed haze removed from the march: the scene fog already covers
  // uniform haze, so the march mainly adds what the shadows carve into beams.
  hazeBaseline: 0.55,
  // Henyey-Greenstein anisotropy and the isotropic share that stays visible off-axis.
  phaseG: 0.62,
  phaseFloor: 0.05,
  // Screen-space source: halo radius in screen heights, HDR luminance floor and ceiling.
  haloRadius: 0.21,
  sourceThreshold: 0.22,
  sourceCeiling: 3,
  rayLength: 0.92,
});

const CLEAR_FOG_DENSITY = 2.1e-4;
const RAIN_FOG_DENSITY = 9e-4;

function clamp01(value) {
  return value > 0 ? (value < 1 ? value : 1) : 0;
}

function smoothstep(edge0, edge1, x) {
  const t = clamp01((x - edge0) / (edge1 - edge0));
  return t * t * (3 - 2 * t);
}

export function normalizeGodRayLevel(value) {
  return value === 'off' || value === 'low' ? value : 'high';
}

// input: { elevation (sine of the sun altitude), time (hours), overcast, wetness,
//          fogDensity, indoor (0..1) }. Writes into `out` to avoid per-frame garbage.
export function evaluateGodRays(input = {}, out = {}) {
  const elevation = Number.isFinite(input.elevation) ? input.elevation : -1;
  const time = (((Number(input.time) || 0) % 24) + 24) % 24;
  const overcast = clamp01(Number(input.overcast) || 0);
  const wetness = clamp01(Number(input.wetness) || 0);
  const indoor = clamp01(Number(input.indoor) || 0);
  const fogDensity = Number.isFinite(input.fogDensity) ? input.fogDensity : CLEAR_FOG_DENSITY;

  // Fades in just before sunrise and out after sunset; a low sun gives long, strong shafts
  // while a high midday sun keeps only a restrained trace.
  const aboveHorizon = smoothstep(-0.045, 0.05, elevation);
  const lowSun = 1 - smoothstep(0.2, 0.75, elevation);
  const presence = aboveHorizon * (0.4 + 0.6 * lowSun);
  // Rain clouds remove the direct beam long before the sky is fully covered.
  const directSun = 1 - smoothstep(0.1, 0.7, overcast);
  // Humid morning air, wet ground after rain and weather haze all scatter more light.
  const mist = smoothstep(5.2, 6.4, time) * (1 - smoothstep(8.5, 10.5, time));
  const haze = clamp01((fogDensity - CLEAR_FOG_DENSITY) / (RAIN_FOG_DENSITY - CLEAR_FOG_DENSITY));
  const strength = presence * directSun * (1 - indoor);

  out.presence = presence;
  out.directSun = directSun;
  out.mist = mist;
  out.haze = haze;
  out.density = GOD_RAY_TUNING.clearDensity * (1 + 1.1 * mist + 0.8 * wetness + 0.8 * haze);
  out.volumetric = strength * GOD_RAY_TUNING.volumetricStrength;
  out.radial = strength * GOD_RAY_TUNING.radialStrength * (1 + 0.3 * mist + 0.25 * wetness);
  out.visible = strength > 0.002;
  return out;
}

// Shaft tint from the linear sun colour: keep its hue, normalise its brightness (the
// strength curve already covers that) and lift it slightly toward white.
export function shaftColor(sunColor, out = [0, 0, 0]) {
  const peak = Math.max(sunColor[0], sunColor[1], sunColor[2]);
  for (let i = 0; i < 3; i += 1) {
    const hue = peak > 1e-5 ? sunColor[i] / peak : 0;
    out[i] = peak > 1e-5 ? hue + (1 - hue) * 0.12 : 0;
  }
  return out;
}
