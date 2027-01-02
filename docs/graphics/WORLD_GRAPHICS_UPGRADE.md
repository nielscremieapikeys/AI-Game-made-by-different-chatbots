# WORLD GRAPHICS UPGRADE — technische documentatie

Branch: `agent/freebuff-world-graphics`.
Scope: `src/game/world/buildWorld.js`, `terrain.js`, `viceCity.js`, `trafficSignals.js`, grafische systemen onder `src/game/render/**` (GTAO-kern ongemoeid), `src/game/game/visualExtras.js`, plus preset-opties in `src/game/ui/menus.js` en `src/game/economy/save.js`.

## Nieuwe en aangepaste modules

| Bestand | Rol |
| --- | --- |
| `src/game/render/frameHooks.js` | Kleine updatebus (`onFrame`, `runFrameHooks`, `clearFrameHooks`). `DayNightSky.update` roept de hooks aan met camera, focus, night, sunDir, tijd en overcast. |
| `src/game/render/surfaceTextures.js` | Deterministische procedurele 256² data-maps: `stucco`, `plaster`, `concrete`, `roof`, `paver`, `asphalt` normal/roughness, `grainNormal` en sinds ronde 2 `foliageNormal`/`foliageRoughness` (bladruis via `leafNoise`). `tiled()` deelt beelddata met eigen repeat; `disposeSurfaceTextures()` ruimt op. |
| `src/game/render/skyShader.js` | `SKY_KEYS`, `MOON_DIRECTION`, `SKY_FRAGMENT`: gelaagde fbm-wolken, horizon-haze, zonneschijf, maanschijf/halo, sterren met twinkeling, storm/overcast-demping, crepuscule lichtstralen en dithering. |
| `src/game/render/qualityPresets.js` | Presets `low`, `medium`, `high`, `ultra` (pixelratio, MSAA, bloom, schaduwmap, reflectieschaal) en actieve `qualityState`. |
| `src/game/render/dayNight.js` | Gebruikt eigen sky-shader/keys, `uMoonDir`, frameHooks, `environmentIntensity` 0,88/0,58, schaduwbias `-3e-4`/normalBias `0.045`, overcast-demping en schaduwmap-sync met de actieve preset. |
| `src/game/render/water.js` | Nieuwe watershader: wolkenreflectie via `uCloud` (uniform gedeclareerd), fresnel, zonneglinstering, maanreflectie, subsurface scatter, bredere kustfoam/rolls, dag/nachtkleur. |
| `src/game/render/weather.js` | Puddle-masker (3 ruislagen), Schlick-achtige natte reflectie, lagere wet-roughness per oppervlaktetype, reflectietarget geschaald met `reflectionScale` van de preset, reflectie-intensiteit geclamped op 0,82. |
| `src/game/render/postprocessing.js` | `setQuality` gebruikt de presets voor MSAA, bloom (alleen high/ultra), pixelratio en roept `setActiveQuality`; GTAO-pass blijft vóór bloom/output. Ronde 2: read-only `window.__bsRenderer` alleen bij `?debug`/`?gpuprofile` voor het profileringsharnas. |
| `src/game/game/visualExtras.js` | `__bsGfx` vervangt de GTAO-pass niet langer; doet alleen display-grade (kleur/contrast/vignette). |
| `src/game/world/terrain.js` | Low-detailcellen gemerged tot 1 mesh met per-cel vertex-sink bij laden; shader met 4 detail-samples, zand/rots/vegetatiemaskers, windribbels, natte kustband, rotsstrata en roughness-aanpassing. |
| `src/game/world/buildWorld.js` | Procedurele gevels/wegen/paver/roughness-maps, bounded PointLight-pool van 5 lampen via frameHooks, lamp-posities voor de pool. Ronde 2: foliage-maps op bladmaterialen, eik/den/struikvarianten (`oakLeavesA/B`, `pineA/B` met `pineGeom` en vertexkleurgradiënt, `bushA/B`), gemengde palmen (`palmTall`/`palmLean`/`palmGroup`). |
| `src/game/world/viceCity.js` | Art Deco GLB-materialen verrijkt (normal/roughness, envMapIntensity), nachtgestuurde emissives, extra detail op generieke blokken, grondlaag-trim op hero-GLB's, bounded pool van 5 PointLights, `diagnostics()`. Ronde 2: `heroFacadeTextures()` + `facadePanel()` zetten gemergede bovenbouw-gevelpanelen (`HeroFacade`, dag/emissief) op alle vier zijden van hero-GLB's. |
| `src/game/world/trafficSignals.js` | Verkeersborden per type gemerged tot één mesh per tekstuur (was 259 losse meshes). |
| `src/game/ui/menus.js`, `src/game/economy/save.js` | Ultra-optie in het graphics-menu en opslagvalidatie. |
| `tools/graphics-profile.cjs` | Profileringsharnas voor echte GPU: meet per scène/preset frame-tijden, draw calls, triangles, shaderprogramma's, passes en de unmasked WebGL-renderer; markeert software-renderers als `hardware GPU: false`. |
| `tests/world-graphics.test.mjs` | 11 tests voor presets, frameHooks, sky-data, post-processing/GTAO, water, weather, wereldmers/terrein/borden, menu/opslag, vegetatie (foliage-maps/varianten), hero-gevelpanelen en het profileringsharnas. |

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
| **Ronde 2 (2027-01-02)** Vice day — low | 242 (was 233) | 2.698.040 | 3 | uit | low |
| **Ronde 2** Vice day — high | 429 (was 420) | 4.636.202 | 4 | 2048 | high |
| **Ronde 2** Vice day — ultra | 428 (was 418) | 4.635.178 | 4 | 4096 | high |
| **Ronde 2** Bayside street — high | 825 (was 768) | 4.832.981 | 4 | 2048 | high |
| **Ronde 2** Bayside park — high | 592 | 2.679.218 | 4 | 2048 | high |
| **Ronde 2** Bayside hills — high | 299 | 450.896 | 4 | 2048 | high |

De trianglestijging in ronde 1 komt door extra werelddetail (gevels, dakopbouw, hero-trim) en bevat ook schaduwpassen. Ronde 2 voegt in Vice +9 calls toe (vier gemergede facade-meshes en extra vegetatie) en in Bayside street +57 calls (extra variant-instanced bomen/struiken/palmen; de panelen staan alleen in Vice). Er is geen GPU-snelheidswinst geclaimd; alleen draw calls/triangles zijn direct gemeten.

## Ronde 2 — vegetatie en hero-GLB-gevels (2027-01-02)

- **Vegetatie:** `leafNoise` levert tileable `foliageNormal` en `foliageRoughness` (256²) voor `leafMat()` en low-detail palmen. Eikenvarianten `oakLeavesA/B` verschillen in bladerdek (38 vs 30 blobs, andere spreiding/straal); dennen `pineA/B` gebruiken een nieuwe `pineGeom(seed, tiers, baseRadius, step, spread)`-functie met per-laag vertexkleurgradiënt en 6/7 etages; struiken `bushA/B` verschillen in blob-aantal en vorm. Op avenues is 22% van de palmen `palmLean` of `palmGroup` (groep 0,72 schaal); het GLB-palmblad kreeg roughness 0,87 en `envMapIntensity` 0,55. De varianten blijven InstancedMesh-batches per type.
- **Hero-GLB-zijgevels:** per hero-gebouw (artdeco_hotel_colony, cavalier, palms_plaza, club_vice) komen vier panelen op de brede bovenbouwzone: `panelH = min(height - 5.0, 8.0)` en alleen als `panelH > 2.4`; vanaf `GROUND + 4.06`, met 0,4 m inspringing en 0,06 m offset. `heroFacadeTextures()` tekent 8×7 bays per tegel in dag- en emissieve variant (kozijnen, glas, mullions, lekdorpels, vuil, zonneschermen, verlichte ramen); `facadeMaterial` heet `HeroFacade`, gebruikt stucco-normal/roughness, `roughness` 0,84, `envMapIntensity` 0,8 en emissive-intensiteit 0,02. Panelen casten geen schaduw en worden per chunk in de bestaande merge-loop gebundeld; de begane grond blijft het GLB-model. Zo ontstaan geen zwevende panelen bij getrapte daken en blijft de bestaande begane-grond-detailering zichtbaar.
- **Controle:** opnames `round2-vice-day`, `round2-vice-facade`, `round2-vice-sunset`, `round2-vice-night`, `round2-vice-rain`, `round2-vice-low`, `round2-vice-ultra`, `round2-bayside-hotel`, `round2-bayside-street`, `round2-bayside-beach`, `round2-bayside-park`, `round2-bayside-hills` zijn gemaakt met de echte renderer (480×270, high tenzij anders vermeld) en allemaal bekeken; `errors []`. Bij het eerste gebruik bleek `sm` buiten de materiaal-IIFE niet te bestaan (`ReferenceError`); opgelost met een eigen `fol = surfaceTextures()` in de vegetatie-IIFE.

## Profilering op een echte GPU

De werkomgeving heeft geen hardware-GPU: `/dev/dri` ontbreekt en Chromium meldt met standaardflags, `--use-angle=gl` én `--use-angle=vulkan` steeds `ANGLE (Google, Vulkan 1.3.0 (SwiftShader Device (Subzero) (0x0000C0DE)), SwiftShader driver)` (log: `.experiments/out/graphics-gpu-check.log`). Echte-GPU-frame-tijden zijn daardoor niet gemeten en er worden geen GPU-snelheden geclaimd.

Harnas voor een machine met hardware-GPU:

```bash
npm run build
HEADED=1 node tools/graphics-profile.cjs            # 1280×720, 120 frames, alle presets/scènes
# of bijvoorbeeld:
PRESETS=low,high SCENES=vice-day,vice-ocean,vice-rain,bayside-park,bayside-hills HEADED=1 node tools/graphics-profile.cjs
```

Het harnas start een statische server op `dist/`, opent `/?debug&gpuprofile`, schakelt per scène/preset kwaliteit en weer om, laat het weer stabiliseren, meet frame-intervallen via `requestAnimationFrame` (mediaan/gemiddeld/p95/fps) en één volledige frame draw calls/triangles (`info.autoReset = false`), shaderprogramma-aantal, textures en passes. Het drukt de unmasked renderer af, controleert `EXT_disjoint_timer_query_webgl2` en zet `hardware GPU: false` + een waarschuwing wanneer een software-renderer actief is. Resultaat naar `.experiments/out/graphics/gpu-profile.json` (of `OUT=...`).

Lokale werkingstest van het harnas (SwiftShader, 320×180, 3 frames, warmup 1, scènes `vice-day`, presets low/high): low 3605 ms/frame, 294 calls, 2.759.942 tris, 65 programma's, 3 passes; high 4022 ms/frame, 471 calls, 4.659.717 tris, 81 programma's, 4 passes; `hardware GPU: false`. Deze getallen tonen alleen aan dat het harnas werkt; ze zijn niet representatief voor hardware.

## Belangrijkste oplossingen

- **Dubbele AO / kapotte diagnostiek:** `__bsGfx` verving de GTAO-pass door een oude AO-pass. Nu alleen kleurgrading; `aoDiagnostics()` geeft `GTAO`.
- **Water-shader compilefout:** `uCloud` werd gebruikt zonder declaratie; `uniform float uCloud;` toegevoegd, alle runs `errors []`.
- **Terrein-drawcalls:** 286 losse low-meshes → 1 gemergede mesh; per cel wordt de vertex-slice bij laden 600 m omlaag gezet en bij unload hersteld. Stability-probe bevestigt laden/unladen (12–16 hi-cellen) zonder gaten.
- **Verkeersborden:** 259 losse plane-meshes → één gemergede mesh per bordtype.
- **Zwevende hero-dakframes:** eerste trimversie oogde als steigers rond getrapte GLB-daken; teruggebracht tot een grondlaag (plint, band, hoekpijlen, luifel).
- **Opname-artefact:** de felle witte vlek op de weg in vroege opnames bleek de tijdelijke headlight-flash (`this.flash`) van de speler-auto, niet een materiaal- of belichtingsfout. De capture-harness reset nu `flash`, `lightsForced` en natte uniformen per scène.

## Nog te verbeteren

- Echte-GPU-profilering (frame-tijd, GPU-geheugen) ontbreekt; alleen SwiftShader beschikbaar. Het harnas (`tools/graphics-profile.cjs`) staat klaar voor een machine met GPU.
- 120 signaallamp-meshes, 89 speler-auto-meshes en 136 Vice Coast GLB-meshes zijn nog losse draw calls.
- Boten/marina-objecten kunnen verder worden uitgewerkt; vegetatie en de lege bovenbouw-zijgevels van hero-GLB's zijn in ronde 2 aangepakt.
- GTAO-kern is niet gewijzigd; ultra gebruikt de high-AO-preset.
