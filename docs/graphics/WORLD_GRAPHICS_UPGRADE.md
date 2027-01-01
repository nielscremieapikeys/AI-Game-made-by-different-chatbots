# WORLD GRAPHICS UPGRADE — technische documentatie

Branch: `agent/freebuff-world-graphics`.
Scope: `src/game/world/buildWorld.js`, `terrain.js`, `viceCity.js`, `trafficSignals.js`, grafische systemen onder `src/game/render/**` (GTAO-kern ongemoeid), `src/game/game/visualExtras.js`, plus preset-opties in `src/game/ui/menus.js` en `src/game/economy/save.js`.

## Nieuwe en aangepaste modules

| Bestand | Rol |
| --- | --- |
| `src/game/render/frameHooks.js` | Kleine updatebus (`onFrame`, `runFrameHooks`, `clearFrameHooks`). `DayNightSky.update` roept de hooks aan met camera, focus, night, sunDir, tijd en overcast. |
| `src/game/render/surfaceTextures.js` | Deterministische procedurele 256² data-maps: `stucco`, `plaster`, `concrete`, `roof`, `paver`, `asphalt` normal/roughness en `grainNormal`. `tiled()` deelt beelddata met eigen repeat; `disposeSurfaceTextures()` ruimt op. |
| `src/game/render/skyShader.js` | `SKY_KEYS`, `MOON_DIRECTION`, `SKY_FRAGMENT`: gelaagde fbm-wolken, horizon-haze, zonneschijf, maanschijf/halo, sterren met twinkeling, storm/overcast-demping, crepuscule lichtstralen en dithering. |
| `src/game/render/qualityPresets.js` | Presets `low`, `medium`, `high`, `ultra` (pixelratio, MSAA, bloom, schaduwmap, reflectieschaal) en actieve `qualityState`. |
| `src/game/render/dayNight.js` | Gebruikt eigen sky-shader/keys, `uMoonDir`, frameHooks, `environmentIntensity` 0,88/0,58, schaduwbias `-3e-4`/normalBias `0.045`, overcast-demping en schaduwmap-sync met de actieve preset. |
| `src/game/render/water.js` | Nieuwe watershader: wolkenreflectie via `uCloud` (uniform gedeclareerd), fresnel, zonneglinstering, maanreflectie, subsurface scatter, bredere kustfoam/rolls, dag/nachtkleur. |
| `src/game/render/weather.js` | Puddle-masker (3 ruislagen), Schlick-achtige natte reflectie, lagere wet-roughness per oppervlaktetype, reflectietarget geschaald met `reflectionScale` van de preset, reflectie-intensiteit geclamped op 0,82. |
| `src/game/render/postprocessing.js` | `setQuality` gebruikt de presets voor MSAA, bloom (alleen high/ultra), pixelratio en roept `setActiveQuality`; GTAO-pass blijft vóór bloom/output. |
| `src/game/game/visualExtras.js` | `__bsGfx` vervangt de GTAO-pass niet langer; doet alleen display-grade (kleur/contrast/vignette). |
| `src/game/world/terrain.js` | Low-detailcellen gemerged tot 1 mesh met per-cel vertex-sink bij laden; shader met 4 detail-samples, zand/rots/vegetatiemaskers, windribbels, natte kustband, rotsstrata en roughness-aanpassing. |
| `src/game/world/buildWorld.js` | Procedurele gevels/wegen/paver/roughness-maps, bounded PointLight-pool van 5 lampen via frameHooks, lamp-posities voor de pool. |
| `src/game/world/viceCity.js` | Art Deco GLB-materialen verrijkt (normal/roughness, envMapIntensity), nachtgestuurde emissives, extra detail op generieke blokken, grondlaag-trim op hero-GLB's, bounded pool van 5 PointLights, `diagnostics()`. |
| `src/game/world/trafficSignals.js` | Verkeersborden per type gemerged tot één mesh per tekstuur (was 259 losse meshes). |
| `src/game/ui/menus.js`, `src/game/economy/save.js` | Ultra-optie in het graphics-menu en opslagvalidatie. |
| `tests/world-graphics.test.mjs` | 8 tests voor presets, frameHooks, sky-data, post-processing/GTAO, water, weather, wereldmers/terrein/borden en menu/opslag. |

## Kwaliteitspresets

| Preset | Pixelratio (max) | MSAA | Bloom | Schaduwmap | Reflectieschaal | GTAO | Natte reflectie |
| --- | --- | --- | --- | --- | --- | --- | --- |
| low | 1 | 2× | uit | 0 (geen schaduw) | 0,4 | low | uit (Game.js) |
| medium | 1,25 | 4× | uit | 1024 | 0,5 | medium | aan indien regen |
| high (standaard) | 1,5 | 4× | aan, 0,18 | 2048 | 0,5 | high | aan indien regen |
| ultra | 2 | 4× | aan, 0,20 | 4096 | 0,75 | high (GTAO-kern ongemoeid) | aan indien regen |

Standaard blijft `high` (zoals in `layout.js`), niet de zwaarste preset. `Game.applySettings` kent alleen de oude 0/1024/2048-mapping voor schaduwen; `DayNightSky.update` leest daarom `qualityState` en zet de schaduwmap alsnog op 4096 voor ultra. `save.js` accepteert nu `ultra` zodat de keuze bewaard blijft.

Gemeten in de browser (480×270, SwiftShader, `gl.info` na reset):

| Scenario | Calls | Triangles | Passes | Schaduw | AO-preset |
| --- | --- | --- | --- | --- | --- |
| Vice day — low | 233 | 2.717.000 | 3 | uit | low |
| Vice day — medium | 405 | 4.650.864 | 3 | 1024 | medium |
| Vice day — high | 420 | 4.655.162 | 4 | 2048 | high |
| Vice day — ultra | 418 | 4.639.250 | 4 | 4096 | high |
| Bayside street — high (voor → na) | 1137 → 768 | 4,59M → 4,65M | 4 | 2048 | high |
| Vice ocean — high (voor → na) | 366 → 368 | 4,42M → 4,52M | 4 | 2048 | high |

De trianglestijging komt door extra werelddetail (gevels, dakopbouw, hero-trim) en bevat ook schaduwpassen. Er is geen GPU-snelheidswinst geclaimd; de draw-callwinst is direct gemeten.

## Belangrijkste oplossingen

- **Dubbele AO / kapotte diagnostiek:** `__bsGfx` verving de GTAO-pass door een oude AO-pass. Nu alleen kleurgrading; `aoDiagnostics()` geeft `GTAO`.
- **Water-shader compilefout:** `uCloud` werd gebruikt zonder declaratie; `uniform float uCloud;` toegevoegd, alle runs `errors []`.
- **Terrein-drawcalls:** 286 losse low-meshes → 1 gemergede mesh; per cel wordt de vertex-slice bij laden 600 m omlaag gezet en bij unload hersteld. Stability-probe bevestigt laden/unladen (12–16 hi-cellen) zonder gaten.
- **Verkeersborden:** 259 losse plane-meshes → één gemergede mesh per bordtype.
- **Zwevende hero-dakframes:** eerste trimversie oogde als steigers rond getrapte GLB-daken; teruggebracht tot een grondlaag (plint, band, hoekpijlen, luifel).
- **Opname-artefact:** de felle witte vlek op de weg in vroege opnames bleek de tijdelijke headlight-flash (`this.flash`) van de speler-auto, niet een materiaal- of belichtingsfout. De capture-harness reset nu `flash`, `lightsForced` en natte uniformen per scène.

## Nog te verbeteren

- Echte GPU-profilering (frame-tijd, GPU-geheugen) ontbreekt; alleen SwiftShader beschikbaar.
- 120 signaallamp-meshes, 89 speler-auto-meshes en 136 Vice Coast GLB-meshes zijn nog losse draw calls.
- Vegetatie, boten/marina-objecten en de resterende lege GLB-zijgevels kunnen verder worden uitgewerkt.
- GTAO-kern is niet gewijzigd; ultra gebruikt de high-AO-preset.
