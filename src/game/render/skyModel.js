// BAYSIDE - HDRI sky, atmosphere, cloud and environment-light model (Graphics Module 3).
//
// Pure JavaScript: no WebGL or Three.js objects live here, so every rule can be
// unit-tested in Node. DayNightSky evaluates one SkyState per frame and publishes
// it into shader uniforms, the sun/hemisphere lights, scene fog and PMREM.

export const SKY_PI = Math.PI;

// Ordered day phases used by diagnostics, tests and documentation.
export const SKY_PHASES = ['sunrise', 'morning', 'midday', 'afternoon', 'sunset', 'blueHour', 'night'];

// ---- Small numeric helpers -------------------------------------------------

export function clamp(value, min, max) {
  return value < min ? min : value > max ? max : value;
}

export function clamp01(value) {
  return clamp(value, 0, 1);
}

export function lerp(a, b, t) {
  return a + (b - a) * t;
}

// Same Hermite curve as the recovered game's Ex(): works for edge0 > edge1 too.
export function smoothstep(edge0, edge1, x) {
  const t = clamp01((x - edge0) / (edge1 - edge0));
  return t * t * (3 - 2 * t);
}

export function srgbToLinear(c) {
  return c < 0.04045 ? c * 0.0773993808 : Math.pow(c * 0.9478672986 + 0.0521327014, 2.4);
}

export function hexToLinear(hex) {
  const value = typeof hex === 'number' ? hex : parseInt(hex.replace('#', ''), 16);
  return [
    srgbToLinear(((value >> 16) & 255) / 255),
    srgbToLinear(((value >> 8) & 255) / 255),
    srgbToLinear((value & 255) / 255),
  ];
}

// ---- Sky keyframes ---------------------------------------------------------

// Keyed by sun elevation (sin of the sun altitude angle, -1 .. 1). The table covers
// deep night, blue hour, civil twilight, sunrise/sunset, golden hour, morning/afternoon
// and noon. Colours are artist-graded (sRGB hex); the shader shapes them with physical
// Rayleigh/Mie single scattering so transitions stay natural and free of flat bands.
const RAW_SKY_PROFILES = [
  {
    name: 'deepNight', e: -1.0,
    zenith: '#050a17', horizon: '#0e1b31', sun: '#000000',
    cloudLit: '#1b2436', cloudShade: '#070b15', ground: '#070c16',
    light: 0, hemi: 0.62, turbidity: 0.85, rayleigh: 0.55, haze: 0.10, fogDensity: 0.00021,
  },
  {
    name: 'night', e: -0.55,
    zenith: '#060d1e', horizon: '#122142', sun: '#000000',
    cloudLit: '#1e2a40', cloudShade: '#080d19', ground: '#080d18',
    light: 0, hemi: 0.64, turbidity: 0.9, rayleigh: 0.65, haze: 0.12, fogDensity: 0.00022,
  },
  {
    name: 'blueHour', e: -0.28,
    zenith: '#0a1837', horizon: '#22365e', sun: '#0a0806',
    cloudLit: '#2c3c60', cloudShade: '#0c1428', ground: '#0a111f',
    light: 0, hemi: 0.67, turbidity: 1.05, rayleigh: 0.85, haze: 0.18, fogDensity: 0.00026,
  },
  {
    name: 'civilTwilight', e: -0.10,
    zenith: '#14284f', horizon: '#5b4460', sun: '#c45a2c',
    cloudLit: '#5c4c6a', cloudShade: '#181c32', ground: '#131a2c',
    light: 0, hemi: 0.64, turbidity: 1.35, rayleigh: 0.98, haze: 0.30, fogDensity: 0.00030,
  },
  {
    name: 'horizonSun', e: 0.0,
    zenith: '#27467a', horizon: '#e28457', sun: '#ff7b36',
    cloudLit: '#ffac78', cloudShade: '#3a3a58', ground: '#3d3b4a',
    light: 0.65, hemi: 0.58, turbidity: 1.6, rayleigh: 1.06, haze: 0.36, fogDensity: 0.00034,
  },
  {
    name: 'goldenHour', e: 0.18,
    zenith: '#1f4f99', horizon: '#dfb489', sun: '#ffb266',
    cloudLit: '#ffe3c2', cloudShade: '#5e627e', ground: '#75675a',
    light: 2.35, hemi: 0.76, turbidity: 1.3, rayleigh: 1.02, haze: 0.24, fogDensity: 0.00030,
  },
  {
    name: 'morningAfternoon', e: 0.45,
    zenith: '#2259a8', horizon: '#a2c7e6', sun: '#ffe8c6',
    cloudLit: '#f7f2ea', cloudShade: '#7f92b0', ground: '#666c74',
    light: 3.15, hemi: 0.95, turbidity: 1.05, rayleigh: 1.0, haze: 0.14, fogDensity: 0.00026,
  },
  {
    name: 'lateMorning', e: 0.75,
    zenith: '#1a52ac', horizon: '#93bbe1', sun: '#fff2dc',
    cloudLit: '#f6f8fa', cloudShade: '#8095b1', ground: '#666c74',
    light: 3.35, hemi: 1.03, turbidity: 0.98, rayleigh: 1.0, haze: 0.11, fogDensity: 0.00025,
  },
  {
    name: 'noon', e: 1.0,
    zenith: '#164dab', horizon: '#89b4de', sun: '#fff5e4',
    cloudLit: '#f6f8fb', cloudShade: '#8398b4', ground: '#676d75',
    light: 3.45, hemi: 1.08, turbidity: 0.95, rayleigh: 1.0, haze: 0.10, fogDensity: 0.00024,
  },
];

export const SKY_PROFILES = RAW_SKY_PROFILES.map((profile) => ({
  ...profile,
  zenithLinear: hexToLinear(profile.zenith),
  horizonLinear: hexToLinear(profile.horizon),
  sunLinear: hexToLinear(profile.sun),
  cloudLitLinear: hexToLinear(profile.cloudLit),
  cloudShadeLinear: hexToLinear(profile.cloudShade),
  groundLinear: hexToLinear(profile.ground),
}));

// ---- Quality tiers ---------------------------------------------------------

// Quality is applied through uniforms and PMREM cadence, never by recompiling the sky
// shader. Higher tiers add cloud octaves, a storm deck, cloud self-shadowing and a
// more frequent environment refresh.
export const SKY_QUALITY = {
  low: {
    name: 'low', shadowSize: 1024,
    cloudLayers: 2, cloudOctaves: 2, cirrusOctaves: 2, stormOctaves: 1, cloudSelfShadow: 0,
    envInterval: 0.34, envOvercastStep: 0.16, envCoverageStep: 0.10, envCooldown: 1.0,
  },
  medium: {
    name: 'medium', shadowSize: 1280,
    cloudLayers: 3, cloudOctaves: 3, cirrusOctaves: 2, stormOctaves: 2, cloudSelfShadow: 1,
    envInterval: 0.2, envOvercastStep: 0.12, envCoverageStep: 0.07, envCooldown: 0.6,
  },
  high: {
    name: 'high', shadowSize: 1536,
    cloudLayers: 3, cloudOctaves: 4, cirrusOctaves: 3, stormOctaves: 2, cloudSelfShadow: 1,
    envInterval: 0.1, envOvercastStep: 0.08, envCoverageStep: 0.05, envCooldown: 0.35,
  },
};

// ---- Shared atmosphere constants -------------------------------------------

export const MOON_COLOR = hexToLinear('#7d93c9');
const MOON_CLOUD_COLOR = [0.42, 0.52, 0.72];
export const FOG_DENSITY_RAIN = 0.0009; // FogExp2 density at full overcast (keeps 500 m readable)
export const FOG_DENSITY_MIST = 0.0048; // fog weather: about 200 m of useful sight
const BETA_R = [0.046, 0.108, 0.265]; // Rayleigh scattering (blue-weighted)
const BETA_M = [0.017, 0.019, 0.022]; // Mie / aerosol scattering (near neutral)
const TWILIGHT = [1.0, 0.45, 0.18]; // residual warm band while the sun is just below the horizon
const SCATTER_GAIN = 15.0;
const LUMA_R = 0.2126;
const LUMA_G = 0.7152;
const LUMA_B = 0.0722;
const WEATHER_LUMA = [0.3, 0.5, 0.2];

// ---- Sun / moon path -------------------------------------------------------

// Same solar arc as the recovered game: sunrise in the east (+X) at 06:00, noon high
// in the sky at 12:00, sunset in the west (-X) at 18:00. The moon follows the opposite
// arc so it rises at sunset and sets at sunrise.
export function computeSunPath(time, out = {}) {
  const wrapped = ((time % 24) + 24) % 24;
  const hourAngle = ((wrapped - 6) / 12) * SKY_PI;
  const altitude = Math.sin(hourAngle) * 1.05;
  const elevation = Math.sin(altitude);
  const cosAltitude = Math.cos(altitude);

  let sx = Math.cos(hourAngle) * cosAltitude;
  let sy = elevation;
  let sz = Math.max(0, Math.sin(hourAngle)) * cosAltitude * 0.85 + 0.12;
  const invSun = 1 / Math.hypot(sx, sy, sz);

  const moonAngle = hourAngle + SKY_PI;
  const moonAltitude = Math.sin(moonAngle) * 0.85;
  const cosMoon = Math.cos(moonAltitude);
  let mx = Math.cos(moonAngle) * cosMoon;
  let my = Math.sin(moonAltitude);
  let mz = Math.max(0, Math.sin(moonAngle)) * cosMoon * 0.7 + 0.1;
  const invMoon = 1 / Math.hypot(mx, my, mz);

  out.time = wrapped;
  out.hourAngle = hourAngle;
  out.altitude = altitude;
  out.elevation = elevation;
  out.moonElevation = my * invMoon;
  out.sunDir = out.sunDir || [0, 1, 0];
  out.moonDir = out.moonDir || [0, -1, 0];
  out.sunDir[0] = sx * invSun;
  out.sunDir[1] = sy * invSun;
  out.sunDir[2] = sz * invSun;
  out.moonDir[0] = mx * invMoon;
  out.moonDir[1] = my * invMoon;
  out.moonDir[2] = mz * invMoon;
  return out;
}

// Seven named moments of the shared day-night cycle.
export function phaseForTime(time) {
  const t = ((time % 24) + 24) % 24;
  if (t >= 5 && t < 7) return 'sunrise';
  if (t >= 7 && t < 11) return 'morning';
  if (t >= 11 && t < 14) return 'midday';
  if (t >= 14 && t < 17) return 'afternoon';
  if (t >= 17 && t < 18.6) return 'sunset';
  if (t >= 18.6 && t < 19.8) return 'blueHour';
  return 'night';
}

// ---- Physical atmosphere helpers (mirror the GLSL in postprocessing.js) ----

// Kasten & Young (1989) relative optical air mass. Rays at or below the horizon are
// clamped to the horizon value so twilight extinction stays finite and red-shifted.
export function airMass(cosZenith) {
  const c = clamp(cosZenith, 0.0, 1.0);
  const zenithDeg = (Math.acos(c) * 180) / SKY_PI;
  const m = 1 / (Math.max(c, 0) + 0.50572 * Math.pow(Math.max(96.07995 - zenithDeg, 0.001), -1.6364));
  return clamp(m, 1, 42);
}

export function rayleighPhase(mu) {
  return 0.0596831 * (1 + mu * mu);
}

export function miePhase(mu, g) {
  const g2 = g * g;
  const denom = Math.max(1 + g2 - 2 * g * mu, 0.0001);
  return (1 - g2) / (12.5663706 * denom * Math.sqrt(denom));
}

// Single-scattering tint and relative sun transmittance along one view ray.
export function skyScattering(state, dx, dy, dz, out) {
  const mSun = airMass(state.sunDir[1]);
  const mView = airMass(dy);
  const mu = dx * state.sunDir[0] + dy * state.sunDir[1] + dz * state.sunDir[2];
  const phaseR = rayleighPhase(mu);
  const phaseM = miePhase(mu, clamp(state.mieG, 0, 0.95));
  const gain = SCATTER_GAIN;
  for (let i = 0; i < 3; i += 1) {
    const betaR = BETA_R[i] * state.rayleigh;
    const betaM = BETA_M[i] * state.turbidity;
    const beta = betaR + betaM;
    const sunT = Math.exp(-beta * mSun);
    const viewT = Math.exp(-beta * mView);
    const scatter = (betaR * phaseR + betaM * phaseM) / beta;
    const twilight = state.turbidity * 0.055 * TWILIGHT[i];
    out[i] = scatter * (1 - viewT) * (sunT + twilight) * gain;
  }
  return out;
}

const scatterScratch = [0, 0, 0];

// JavaScript mirror of the GLSL skyBase() function. Used for the view-dependent fog
// colour so distant geometry fades into the same horizon radiance the dome draws.
export function skyBaseAt(state, dx, dy, dz, out) {
  const up = clamp(dy, 0, 1);
  const muRaw = dx * state.sunDir[0] + dy * state.sunDir[1] + dz * state.sunDir[2];
  const mu = Math.max(muRaw, 0);
  const muPow = Math.max(mu, 0.0001);
  const k = Math.pow(Math.max(up, 0.0001), 0.44);

  const palette = [0, 0, 0];
  for (let i = 0; i < 3; i += 1) {
    palette[i] = state.horizon[i] + (state.zenith[i] - state.horizon[i]) * k;
  }
  const phys = skyScattering(state, dx, dy, dz, scatterScratch);
  const palLum = palette[0] * LUMA_R + palette[1] * LUMA_G + palette[2] * LUMA_B;
  const physLum = Math.max(phys[0] * LUMA_R + phys[1] * LUMA_G + phys[2] * LUMA_B, 0.0001);
  const physMix = clamp(state.rayleigh * 0.42 * (1 - state.night * 0.85), 0, 0.6);
  const glow = Math.pow(muPow, 9) * 0.18 + Math.pow(muPow, 220) * 0.9;
  const hazeLuma = state.horizon[0] * LUMA_R + state.horizon[1] * LUMA_G + state.horizon[2] * LUMA_B;
  const hazeGlow = Math.pow(muPow, 6) * 0.22;
  const horizonBand = Math.exp(-up * lerp(9, 4, clamp01(state.haze)));
  const hazeMix = clamp(horizonBand * state.haze * 0.55, 0, 0.8);
  const below = smoothstep(0, 0.4, -dy);

  for (let i = 0; i < 3; i += 1) {
    const physTint = phys[i] * (palLum / physLum);
    let col = palette[i] + (physTint - palette[i]) * physMix;
    col += state.sunColor[i] * glow;
    const hazeCol = lerp(state.horizon[i], hazeLuma, 0.25) + state.sunColor[i] * hazeGlow;
    col += (hazeCol - col) * hazeMix;
    col += (state.groundColor[i] - col) * below;
    out[i] = col;
  }
  return out;
}

// Horizon radiance along the horizontal camera forward direction; this is the fog
// colour handed to scene.fog so standard PBR, terrain and water fade into the sky.
export function horizonFogColor(state, viewX, viewZ, out) {
  let x = viewX;
  let z = viewZ;
  const len = Math.hypot(x, z);
  if (len < 1e-5) {
    x = 0;
    z = -1;
  } else {
    x /= len;
    z /= len;
  }
  return skyBaseAt(state, x, 0, z, out);
}

// ---- State container -------------------------------------------------------

export function createSkyState() {
  return {
    time: 16.4,
    phase: 'afternoon',
    overcast: 0,
    mist: 0,
    flash: 0,
    night: 0,
    daylight: 1,
    elevation: 0,
    sunDir: [0, 1, 0],
    moonDir: [0, -1, 0],
    zenith: [0, 0, 0],
    horizon: [0, 0, 0],
    sunColor: [0, 0, 0],
    groundColor: [0, 0, 0],
    cloudLit: [0, 0, 0],
    cloudShade: [0, 0, 0],
    cloudRim: [0, 0, 0],
    cloudMoon: [0, 0, 0],
    hemiSky: [0, 0, 0],
    hemiGround: [0, 0, 0],
    fogColor: [0, 0, 0],
    lightColor: [1, 1, 1],
    lightIntensity: 0,
    useMoon: false,
    sunIntensity: 0,
    moonIntensity: 0,
    hemiIntensity: 1,
    environmentScale: 1,
    fogDensity: 0.0003,
    turbidity: 1,
    rayleigh: 1,
    haze: 0.2,
    mieG: 0.78,
    cloudCoverage: 0.34,
    cloudThreshold: 0.576,
    cloudLayers: 3,
    cloudOctaves: 4,
    cirrusOctaves: 3,
    stormOctaves: 2,
    cloudSelfShadow: 1,
    path: {
      time: 0, hourAngle: 0, altitude: 0, elevation: 0, moonElevation: 0,
      sunDir: [0, 1, 0], moonDir: [0, -1, 0],
    },
  };
}

// ---- Main evaluation -------------------------------------------------------

function applyWeatherGrey(color, mix, darken) {
  const luma = color[0] * WEATHER_LUMA[0] + color[1] * WEATHER_LUMA[1] + color[2] * WEATHER_LUMA[2];
  const keep = 1 - darken;
  color[0] = (color[0] + (luma * 0.72 - color[0]) * mix) * keep;
  color[1] = (color[1] + (luma * 0.76 - color[1]) * mix) * keep;
  color[2] = (color[2] + (luma * 0.83 - color[2]) * mix) * keep;
}

// Evaluates the complete sky, lighting, fog and cloud state for one frame.
// options: { time, overcast, flash, viewX, viewZ, weather: { cloudCover, overcast, mist, haze } }.
export function evaluateSky(state, options = {}) {
  const time = ((Number(options.time) || 0) % 24 + 24) % 24;
  const weather = options.weather ?? null;
  // Rain (options.overcast) and the weather type can both close the sky.
  const overcast = clamp01(Math.max(Number(options.overcast) || 0, Number(weather?.overcast) || 0));
  const mist = clamp01(Number(weather?.mist) || 0);
  const extraHaze = clamp01(Number(weather?.haze) || 0);
  const flash = clamp01(Number(options.flash) || 0);
  const viewX = Number.isFinite(options.viewX) ? options.viewX : 0;
  const viewZ = Number.isFinite(options.viewZ) ? options.viewZ : -1;

  const path = computeSunPath(time, state.path);
  state.time = time;
  state.phase = phaseForTime(time);
  state.overcast = overcast;
  state.mist = mist;
  state.flash = flash;
  for (let i = 0; i < 3; i += 1) {
    state.sunDir[i] = path.sunDir[i];
    state.moonDir[i] = path.moonDir[i];
  }

  const elevation = path.elevation;
  state.elevation = elevation;
  state.night = 1 - smoothstep(-0.08, 0.14, elevation);
  state.daylight = smoothstep(-0.06, 0.12, elevation);

  // Keyframe bracket with smooth Hermite interpolation (C1 continuous, no overshoot).
  let index = 0;
  while (index < SKY_PROFILES.length - 2 && elevation > SKY_PROFILES[index + 1].e) index += 1;
  const low = SKY_PROFILES[index];
  const high = SKY_PROFILES[index + 1];
  const rawT = clamp01((elevation - low.e) / (high.e - low.e));
  const t = rawT * rawT * (3 - 2 * rawT);

  for (let i = 0; i < 3; i += 1) {
    state.zenith[i] = low.zenithLinear[i] + (high.zenithLinear[i] - low.zenithLinear[i]) * t;
    state.horizon[i] = low.horizonLinear[i] + (high.horizonLinear[i] - low.horizonLinear[i]) * t;
    state.sunColor[i] = low.sunLinear[i] + (high.sunLinear[i] - low.sunLinear[i]) * t;
    state.cloudLit[i] = low.cloudLitLinear[i] + (high.cloudLitLinear[i] - low.cloudLitLinear[i]) * t;
    state.cloudShade[i] = low.cloudShadeLinear[i] + (high.cloudShadeLinear[i] - low.cloudShadeLinear[i]) * t;
    state.groundColor[i] = low.groundLinear[i] + (high.groundLinear[i] - low.groundLinear[i]) * t;
  }
  const baseLight = lerp(low.light, high.light, t);
  const baseHemi = lerp(low.hemi, high.hemi, t);
  const baseTurbidity = lerp(low.turbidity, high.turbidity, t);
  const baseRayleigh = lerp(low.rayleigh, high.rayleigh, t);
  const baseHaze = lerp(low.haze, high.haze, t);
  const baseFog = lerp(low.fogDensity, high.fogDensity, t);

  // Weather: overcast desaturates and cools the palette, thickens haze and closes the clouds.
  const greyMix = overcast * 0.85;
  applyWeatherGrey(state.zenith, greyMix, 0);
  applyWeatherGrey(state.horizon, greyMix, 0);
  applyWeatherGrey(state.sunColor, greyMix, 0);
  applyWeatherGrey(state.groundColor, greyMix, 0);
  applyWeatherGrey(state.cloudLit, overcast * 0.9, overcast * 0.3);
  applyWeatherGrey(state.cloudShade, overcast * 0.9, overcast * 0.08);

  state.turbidity = clamp(baseTurbidity + overcast * 1.4 + extraHaze * 0.6, 0.4, 4.0);
  state.rayleigh = baseRayleigh * (1 - 0.45 * overcast);
  state.haze = clamp01(baseHaze + overcast * 0.5 + extraHaze * 0.25);
  state.mieG = 0.78;

  // Cloud deck: coverage and shader threshold share one source of truth. The clear-sky
  // threshold sits above the mean of the cloud noise so fair weather leaves open blue
  // between separate cumulus masses instead of a closed grey blanket.
  const fairCover = Number.isFinite(weather?.cloudCover) ? clamp01(weather.cloudCover) : 0.34;
  const cloudCoverage = lerp(fairCover, 0.96, overcast);
  state.cloudCoverage = cloudCoverage;
  state.cloudThreshold = lerp(0.78, 0.18, cloudCoverage);

  // Directional daylight and moon fill. The sun fades out before it drops below the
  // horizon, then the moon (opposite arc) takes over as a soft blue key light.
  const sunAbove = smoothstep(-0.035, 0.05, elevation);
  const sunIntensity = baseLight * sunAbove * (1 - 0.76 * overcast) * (1 - 0.45 * mist);
  const moonVisibility = smoothstep(-0.02, -0.14, elevation);
  const moonIntensity = 0.68 * moonVisibility * (1 - 0.55 * overcast);
  const useMoon = elevation < -0.035;
  state.sunIntensity = sunIntensity;
  state.moonIntensity = moonIntensity;
  state.useMoon = useMoon;
  state.lightIntensity = useMoon ? moonIntensity : sunIntensity;
  const lightSource = useMoon ? MOON_COLOR : state.sunColor;
  for (let i = 0; i < 3; i += 1) state.lightColor[i] = lightSource[i];

  // Cloud rim (sun-side scattering) and moon-side cloud lighting.
  const rimStrength = (0.6 + 0.25 * (1 - state.night)) * (1 - 0.7 * overcast);
  const moonUp = smoothstep(-0.05, 0.08, path.moonDir[1]);
  const moonCloud = moonVisibility * moonUp * (1 - 0.5 * overcast) * 0.6;
  for (let i = 0; i < 3; i += 1) {
    state.cloudRim[i] = state.sunColor[i] * rimStrength;
    state.cloudMoon[i] = MOON_CLOUD_COLOR[i] * moonCloud;
  }

  // Ambient hemisphere light: sky tint blended toward white, ground bounce from keyframes.
  state.hemiIntensity = baseHemi;
  for (let i = 0; i < 3; i += 1) {
    state.hemiSky[i] = state.zenith[i] + (1 - state.zenith[i]) * 0.55;
    state.hemiGround[i] = state.groundColor[i];
  }

  // Aerial perspective: clear-weather fog + rain/thick-haze blend, always bounded so the
  // city keeps its depth instead of dissolving into an opaque wall of mist.
  state.fogDensity = lerp(baseFog + (FOG_DENSITY_RAIN - baseFog) * overcast, FOG_DENSITY_MIST, mist);
  state.environmentScale = 1 - 0.22 * overcast;

  horizonFogColor(state, viewX, viewZ, state.fogColor);
  if (mist > 0) applyWeatherGrey(state.fogColor, mist * 0.7, 0);
  return state;
}

// ---- PMREM refresh policy --------------------------------------------------

// env: { time, overcast, cloudCoverage, quality } describing the last captured environment.
// options: { force, cooldown } where cooldown (seconds) throttles weather-driven refreshes.
export function environmentNeedsRefresh(env, state, preset, options = {}) {
  const { force = false, cooldown = 0 } = options;
  if (force) return true;
  if (env.time === null || env.time === undefined) return true;
  if (env.quality !== preset.name) return true;

  const rawDelta = Math.abs(state.time - env.time);
  const wrapped = rawDelta % 24;
  const timeDelta = Math.min(wrapped, 24 - wrapped);
  const overcastDelta = Math.abs(state.overcast - (env.overcast ?? 0));
  const coverageDelta = Math.abs(state.cloudCoverage - (env.cloudCoverage ?? 0));
  const largeJump = timeDelta >= 1.0; // debug time jump / T key: refresh immediately

  if (timeDelta >= preset.envInterval && (cooldown <= 0 || largeJump)) return true;
  if (
    cooldown <= 0 &&
    (overcastDelta >= preset.envOvercastStep || coverageDelta >= preset.envCoverageStep)
  ) {
    return true;
  }
  return false;
}
