# Module 13 - Dynamic weather and atmosphere

## Layout
| File | Role |
|---|---|
| `src/game/weather/weatherTypes.js` | Type registry (data only). |
| `src/game/weather/weatherModel.js` | Pure simulation: transitions, dynamic mode, wind and gusts, wetness, puddles, lightning. |
| `src/game/weather/weatherQuality.js` | Low / Medium / High / Ultra budgets (`auto` follows graphics). |
| `src/game/render/weather.js` | `Weather`: public API, wet-surface shader patch, road mirror, disposal. |
| `src/game/render/precipitation.js` | Instanced rain streaks and pooled ground splashes. |
| `src/game/render/rainGlsl.js` | Raindrop rings shared by puddles and ocean. |

Types: `clear`, `partlyCloudy`, `overcast`, `lightRain`, `heavyRain`, `fog`; setting `dynamic` changes them automatically. Old saves with `rain` load as `heavyRain`. Key **G** cycles through them.

## API
`weather.getState()`, `setWeather(type, { duration, immediate })`, `setTransitionDuration(s)`, `setWind({ strength, direction })`, `clearWind()`, `setQuality(setting, graphicsQuality)`, `update(dt, { setting, daylight })`, `follow(eye, { sheltered })`, `reset()`, `dispose()`.

New type: call `registerWeatherType({ id, label, cloudCover, overcast, rain, mist, haze, wind, gust, shafts, next })`.

## Connections
- Sky: cloud cover, overcast, mist and haze enter `evaluateSky`; the dome gets wind drift, fog blend and a few-sample crepuscular glow (no extra render pass).
- `environmentState.wet` keeps driving tyre grip, braking and AI speed as before.
- Ambient occlusion fades out inside fog (no visible change in clear weather).
- Vegetation, ocean chop and audio (drizzle / downpour crossfade, wind) read the same wind and rain.

## Limits
- Pre-existing, not changed: the Module 5 occlusion pass strongly darkens flat ground in SwiftShader, also in clear weather on the base commit. Not checked on a real GPU.
- Sun rays are a sky-shader approximation, not volumetric light; Module 1 and Module 7 are not on this branch.
- Rain is hidden indoors and under the garage roof only; other canopies and bridges do not block drops.
- Splashes use terrain height, so none appear on roofs or cars.
- Planar reflections cover road height only; walls darken and get smoother.
- Quality tiers cap particle and ray-sample counts; frame rate has not been measured on a real GPU.
