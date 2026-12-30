// Quality tiers for the ocean. They follow the game's existing low / medium / high setting
// and bound the two off-screen passes (reflection + refraction) on weaker GPUs.

export const WATER_QUALITY = Object.freeze({
  low: Object.freeze({
    name: 'low',
    geometry: Object.freeze({
      segments: 192,
      nearRadius: 144,
      nearStep: 10,
      midRadius: 300,
      midStep: 20,
      farRadius: 9000,
      growth: 1.08,
    }),
    reflection: null,
    refraction: null,
    detail: 0.55,
  }),
  medium: Object.freeze({
    name: 'medium',
    geometry: Object.freeze({
      segments: 256,
      nearRadius: 176,
      nearStep: 6,
      midRadius: 336,
      midStep: 12,
      farRadius: 9000,
      growth: 1.075,
    }),
    reflection: Object.freeze({ scale: 0.4, maxWidth: 960 }),
    refraction: Object.freeze({ scale: 0.34, maxWidth: 800 }),
    // Medium alternates the two off-screen passes (reflection on even frames, refraction on odd
    // frames) so a frame pays for one extra scene pass instead of two. Each keeps a full pass on
    // the first frame after a quality change, so the textures are never empty.
    passCycle: 2,
    detail: 0.8,
  }),
  high: Object.freeze({
    name: 'high',
    geometry: Object.freeze({
      segments: 384,
      nearRadius: 224,
      nearStep: 4,
      midRadius: 400,
      midStep: 8,
      farRadius: 9000,
      growth: 1.07,
    }),
    reflection: Object.freeze({ scale: 0.5, maxWidth: 1280 }),
    refraction: Object.freeze({ scale: 0.5, maxWidth: 1024 }),
    passCycle: 1,
    detail: 1,
  }),
});

export function getWaterQuality(name) {
  return WATER_QUALITY[name] ?? WATER_QUALITY.high;
}

/** Target size for an off-screen pass, derived from the drawing buffer. Never smaller than 64 px. */
export function waterPassSize(drawingWidth, drawingHeight, pass) {
  if (!pass) return { width: 0, height: 0 };
  const w = Math.max(1, Math.round(drawingWidth));
  const h = Math.max(1, Math.round(drawingHeight));
  const width = Math.max(64, Math.min(pass.maxWidth, Math.round(w * pass.scale)));
  const height = Math.max(48, Math.round((width * h) / w));
  return { width, height };
}
