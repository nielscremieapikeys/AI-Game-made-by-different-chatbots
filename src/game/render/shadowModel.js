// BAYSIDE - Advanced shadow model (Graphics Module 4).
// Pure JavaScript: no WebGL or Three.js objects live here, so every rule can be
// unit-tested in Node. shadows.js and cascadeShadow.js consume these presets and
// helpers to drive the Three.js SunLight cascaded shadow maps.

export const MAX_CASCADES = 3; // must match the SUN_LIGHT_CASCADES shader define in shadows.js
export const CASCADE_FADE = 0.1; // fraction of a cascade's depth range blended into the next one

// Quality tiers differ in active cascade count, per-cascade map resolution,
// shadow distance, PCF kernel radius, bias and shadow-map update cadence.
export const SHADOW_PRESETS = {
  low: {
    name: 'low',
    cascades: 1,
    mapSize: 1024,
    shadowDistance: 65,
    filter: 'basic',
    radius: 1,
    bias: -0.0006,
    normalBias: 0.055,
    updateInterval: 3,
    cascadeLambda: 0.6,
    contactOpacity: 0.42,
  },
  medium: {
    name: 'medium',
    cascades: 2,
    mapSize: 1280,
    shadowDistance: 115,
    filter: 'pcf',
    radius: 2.5,
    bias: -0.0004,
    normalBias: 0.045,
    updateInterval: 2,
    cascadeLambda: 0.65,
    contactOpacity: 0.46,
  },
  high: {
    name: 'high',
    cascades: 3,
    mapSize: 1536,
    shadowDistance: 180,
    filter: 'pcf',
    radius: 4,
    bias: -0.0003,
    normalBias: 0.04,
    updateInterval: 1,
    cascadeLambda: 0.7,
    contactOpacity: 0.5,
  },
};

export function shadowPreset(quality = 'high') {
  return SHADOW_PRESETS[quality] ?? SHADOW_PRESETS.high;
}

// Practical split scheme (averaged uniform and logarithmic splits) for the active
// cascades. Each entry covers [blendStart, far); the fade band of a cascade
// overlaps the start of the next cascade so both can be sampled while blending.
export function computeCascadeRanges(
  cameraNear,
  shadowDistance,
  cascades,
  lambda = 0.65,
  fade = CASCADE_FADE,
) {
  const count = Math.max(1, Math.min(MAX_CASCADES, Math.round(Number(cascades) || 1)));
  const near = Math.max(1e-3, Number(cameraNear) || 0.1);
  const far = Math.max(near, Number(shadowDistance) || near);
  const mix = Math.max(0, Math.min(1, Number.isFinite(lambda) ? lambda : 0.65));
  const blend = Math.max(0, Math.min(0.45, Number.isFinite(fade) ? fade : CASCADE_FADE));

  const splits = [near];
  for (let i = 1; i < count; i += 1) {
    const amount = i / count;
    const uniform = near + (far - near) * amount;
    const logarithmic = near * Math.pow(far / near, amount);
    splits.push(uniform + (logarithmic - uniform) * mix);
  }
  splits.push(far);

  const ranges = [];
  for (let i = 0; i < count; i += 1) {
    const start = splits[i];
    const end = splits[i + 1];
    const fadeStart = end - blend * (end - start);
    const blendStart = i === 0 ? start : ranges[i - 1].fadeStart;
    ranges.push({
      index: i,
      start,
      near: blendStart,
      blendStart,
      far: end,
      fadeStart,
      begin: i === 0 ? -1e10 : blendStart,
    });
  }
  return ranges;
}

// Shadow map update cadence: dirty changes (first frame, quality switch, large
// sun/moon direction jump) bypass the counter; otherwise update every N frames.
export function shadowUpdateDue(frame, lastFrame, interval, dirty = false) {
  if (dirty) return true;
  if (lastFrame === null || lastFrame === undefined) return true;
  if (frame < lastFrame) return true;
  const every = Math.max(1, Math.round(Number(interval) || 1));
  return frame - lastFrame >= every;
}

// Direction of the key light that should cast shadows: the sun by day, the moon
// after the sun-key hand-over at night. Night shadows never follow the sun.
export function shadowLightDirection(state) {
  if (!state) return [0, 1, 0];
  return state.useMoon ? state.moonDir : state.sunDir;
}

// Shadow darkness driven by the directional key intensity. Sun shadows weaken
// toward sunset and in overcast; moon shadows stay subtle and blue.
export function shadowIntensityFor(state) {
  if (!state) return 0;
  if (state.useMoon) {
    return Math.max(0, Math.min(1, (Number(state.moonIntensity) || 0) * 0.7));
  }
  const sun = Number(state.sunIntensity) || 0;
  if (!Number.isFinite(sun) || sun <= 0) return 0;
  return Math.max(0, Math.min(1, sun / 2.4));
}

// Ambient contact occlusion stays visible through the night; sunlight and rain
// only add a small amount of grounding contrast.
export function contactShadowStrength(state) {
  const daylight = Number(state?.daylight);
  const overcast = Number(state?.overcast) || 0;
  const day = Number.isFinite(daylight) ? Math.max(0, Math.min(1, daylight)) : 1;
  return Math.max(0.68, Math.min(1, 0.68 + 0.27 * day + 0.05 * overcast));
}

// Screenshot-independent estimate of the cascade atlas depth texture memory.
// The atlas always has MAX_CASCADES slots so the shader layout never changes;
// unused cascade slots are inactive and draw no geometry.
export function estimateShadowMemoryBytes(preset) {
  const p = typeof preset === 'string' ? shadowPreset(preset) : preset || shadowPreset('high');
  return p.mapSize * MAX_CASCADES * p.mapSize * 4;
}

export function activeCascadeSlots(preset) {
  const p = typeof preset === 'string' ? shadowPreset(preset) : preset || shadowPreset('high');
  return p.cascades;
}
