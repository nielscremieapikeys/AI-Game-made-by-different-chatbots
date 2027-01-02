# Module 13 - Dynamic weather and atmosphere

**Status (2027-01-02): implemented and merged into `main` (revision 0.9.2).** Consolidated `main` passes 231/231 tests and the production build; the historical browser checks below remain the recorded smoke evidence, and real-GPU performance remains open.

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
- GTAO horizon fix: the former Module 5 occlusion bug that strongly darkened flat ground (also in clear weather under SwiftShader) was traced to equal horizon initialisation and fixed on `main` in commit `2871720` (`vec2(cosH0, -cosH0)`). See `BLACK_SQUARE_ARTIFACTS_INVESTIGATION.md`; real-GPU confirmation remains open.
- God rays: Module 1 is now merged into `main` and adds volumetric and screen-space light shafts. Module 7 volumetrics remains a separate retained branch and is not on `main`. Sun rays inside this module's sky shader remain the low-quality/fallback approximation.
- Rain is hidden indoors and under the garage roof only; other canopies and bridges do not block drops.
- Splashes use terrain height, so none appear on roofs or cars.
- Planar reflections cover road height only; walls darken and get smoother.
- Quality tiers cap particle and ray-sample counts; frame rate has not been measured on a real GPU.
