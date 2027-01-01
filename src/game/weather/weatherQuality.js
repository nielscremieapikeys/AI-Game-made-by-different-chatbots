// Module 13 - weather quality tiers. `streaks` and `splashes` are draw counts into
// buffers allocated once for ultra, so switching tiers allocates nothing.
export const WEATHER_QUALITY = Object.freeze({
  low: Object.freeze({ name: 'low', streaks: 1200, splashes: 0, ripples: 0, cloudRays: 0 }),
  medium: Object.freeze({ name: 'medium', streaks: 2600, splashes: 160, ripples: 1, cloudRays: 3 }),
  high: Object.freeze({ name: 'high', streaks: 4600, splashes: 360, ripples: 1, cloudRays: 5 }),
  ultra: Object.freeze({ name: 'ultra', streaks: 8000, splashes: 640, ripples: 1, cloudRays: 8 }),
});

export const WEATHER_QUALITY_SETTINGS = ['auto', 'low', 'medium', 'high', 'ultra'];

/** `auto` (and unknown values) follow the graphics preset. */
export function resolveWeatherQuality(setting, graphicsQuality = 'high') {
  return WEATHER_QUALITY[setting] ?? WEATHER_QUALITY[graphicsQuality] ?? WEATHER_QUALITY.high;
}
