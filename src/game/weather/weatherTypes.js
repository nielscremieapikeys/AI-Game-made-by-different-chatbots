// Module 13 - weather type registry. Pure data: add a type here (or with
// registerWeatherType) and the model, sky, precipitation, audio and menus pick it
// up without changes to their core code.

/** Blendable parameters, all 0..1. Every type must define each of them. */
export const WEATHER_PARAMS = ['cloudCover', 'overcast', 'rain', 'mist', 'haze', 'wind', 'gust', 'shafts'];

const TYPES = new Map();

export function registerWeatherType(definition) {
  const { id, label, next = {} } = definition ?? {};
  if (!id || !label) throw new Error('A weather type needs an id and a label');
  for (const key of WEATHER_PARAMS) {
    const value = definition[key];
    if (!(value >= 0 && value <= 1)) throw new Error(`Weather type "${id}" needs ${key} between 0 and 1`);
  }
  TYPES.set(id, Object.freeze({ ...definition, next: Object.freeze({ ...next }) }));
  return TYPES.get(id);
}

// `next` holds the relative odds used by dynamic weather.
registerWeatherType({
  id: 'clear', label: 'Clear skies',
  cloudCover: 0.22, overcast: 0, rain: 0, mist: 0, haze: 0, wind: 0.22, gust: 0.35, shafts: 0.35,
  next: { partlyCloudy: 8, fog: 1 },
});
registerWeatherType({
  id: 'partlyCloudy', label: 'Partly cloudy',
  cloudCover: 0.52, overcast: 0.1, rain: 0, mist: 0, haze: 0.05, wind: 0.36, gust: 0.45, shafts: 1,
  next: { clear: 5, overcast: 4 },
});
registerWeatherType({
  id: 'overcast', label: 'Overcast',
  cloudCover: 0.88, overcast: 0.68, rain: 0, mist: 0.03, haze: 0.2, wind: 0.42, gust: 0.4, shafts: 0.12,
  next: { partlyCloudy: 4, lightRain: 4, fog: 1 },
});
registerWeatherType({
  id: 'lightRain', label: 'Light rain',
  cloudCover: 0.9, overcast: 0.82, rain: 0.35, mist: 0.02, haze: 0.3, wind: 0.5, gust: 0.5, shafts: 0,
  next: { overcast: 5, heavyRain: 3 },
});
registerWeatherType({
  id: 'heavyRain', label: 'Heavy rain',
  cloudCover: 0.97, overcast: 1, rain: 1, mist: 0, haze: 0.45, wind: 0.82, gust: 0.75, shafts: 0,
  next: { lightRain: 1 },
});
registerWeatherType({
  id: 'fog', label: 'Fog',
  cloudCover: 0.55, overcast: 0.42, rain: 0, mist: 1, haze: 0.55, wind: 0.08, gust: 0.15, shafts: 0.3,
  next: { clear: 2, partlyCloudy: 3, overcast: 1 },
});

/** Value stored in settings when the weather evolves by itself. */
export const DYNAMIC_WEATHER = 'dynamic';

const ALIASES = { rain: 'heavyRain' }; // saves and tools written before Module 13

export function normalizeWeatherType(id) {
  const key = ALIASES[id] ?? id;
  return TYPES.has(key) ? key : null;
}

/** Valid settings value: a type id, or `dynamic`; anything else becomes `clear`. */
export function normalizeWeatherSetting(value) {
  return value === DYNAMIC_WEATHER ? value : (normalizeWeatherType(value) ?? 'clear');
}

export function weatherType(id) {
  return TYPES.get(normalizeWeatherType(id)) ?? null;
}

export function weatherTypeIds() {
  return [...TYPES.keys()];
}

export function weatherLabel(value) {
  return value === DYNAMIC_WEATHER ? 'Changing weather' : (weatherType(value)?.label ?? 'Clear skies');
}

/** Cycle order for the keyboard shortcut: every type, then dynamic. */
export function nextWeatherSetting(current) {
  const order = [...weatherTypeIds(), DYNAMIC_WEATHER];
  return order[(order.indexOf(normalizeWeatherSetting(current)) + 1) % order.length];
}
