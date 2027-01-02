# Eindrapport — BAYSIDE wereldgraphics, licht, materialen en performance

Branch: `agent/freebuff-world-graphics` (vanaf `origin/main` `2871720`).
Bijbehorende checklist: `docs/agent-reports/freebuff-graphics-checklist.md`.
Technische details: `docs/graphics/WORLD_GRAPHICS_UPGRADE.md`.
Screenshots: `docs/agent-reports/freebuff-graphics-screenshots/` (kopieën van de final-opnames en de round2-opnames).
Ronde 2 (2027-01-02): vegetatie, lege hero-GLB-gevels en profileringsharnas toegevoegd.

## Wat is visueel veranderd

- **Gebouwen en gevels:** geveltexturen met kozijnen, raamdiepte, mullions, lekdorpels, vuil en reflectie; stucco/plaster normal- en roughness-maps. Generieke Vice Coast-blokken kregen plint, verdiepingsbanden, hoekpijlen, luifel, dakopbouw en neon. Hero-GLB's kregen een grondlaag-trim. Daken kregen betere materialen en dakinstallaties.
- **Hero-GLB-zijgevels (ronde 2):** elk hero-gebouw in Vice Coast kreeg vier procedurele bovenbouw-gevelpanelen (vanaf 4,06 m boven de grond, maximaal 8 m hoog, binnen de daklijn, 0,4 m inspringing) met een gedeelde dag-/emissieve `HeroFacade`-textuur: kozijnen, glas, mullions, lekdorpels, vuil, zonneschermen en 's nachts verlichte ramen. De begane grond blijft het originele GLB; de panelen zijn per chunk gemerged en casten geen schaduw.
- **Vegetatie (ronde 2):** nieuwe blad-normal/roughness-maps (`foliageNormal`, `foliageRoughness`), twee eikenvarianten (`oakLeavesA/B`), twee dennenvarianten met procedurele `pineGeom`-opbouw en vertexkleurgradiënt (`pineA/B`), twee struikvarianten (`bushA/B`), en gemengde palmen (`palmTall`/`palmLean`/`palmGroup`) met aparte schaal en materiaalafstelling voor het GLB-palmblad.
- **Wegen en trottoirs:** asfalt met aggregate, wielsporen, goten, scheuren en versleten belijning; paver-texturen met voegen, vlekken en scheuren; normal- en roughness-maps op beide.
- **Terrein en kust:** zand met kleurvlekken en windribbels, natte kustband met lagere roughness, laagjes rotsstrata op hellingen, gevarieerdere grasvlakken.
- **Water:** nieuwe shader met wolkenreflectie, Fresnel, zonneglinstering, maanreflectie, subsurface scatter en bredere kustfoam.
- **Weer:** regen geeft donkerder nat asfalt, puddles en reflecties van bomen/gebouwen; overcast-lucht is donkerder en minder uitgewassen; regenreflectie-intensiteit is geclamped.
- **Lucht en licht:** nieuwe procedurele hemel met gelaagde wolken, horizon-haze, sterren, maan en halo, dithering en subtiele lichte stralen bij lage zon. Sterkere maan- en nachthemi, betere fog, warme straatlantaarn-pools in zowel Vice Coast als Bayside, nachtgestuurde ramen/neon/lampen.

## Aangepaste renderingtechnieken en shaders

- **Post-processing:** GTAO blijft de enige AO-pass. `postprocessing.js` gebruikt nu presets voor MSAA, bloom (alleen high/ultra), pixelratio en schaduwbudget; volgorde `RenderPass → GTAO → Bloom → Output`.
- **Sky-shader** (`skyShader.js`, nieuw): fbm-wolken, stormdemping, sterren, maan, crepuscule lichtstralen.
- **Water-shader** (`water.js`): `uCloud` toegevoegd, hemel-/wolkenreflectie, fresnel, zon/maan-glinstering, SSS, foam.
- **Weer-shader** (`weather.js`): puddle-veld, Schlick-achtige reflectie, lagere wet-roughness, reflectietarget per preset.
- **Terrein-shader** (`terrain.js`): 4 detail-samples, zand/rots/vegetatiemaskers, ribbels, natte kustband, strata, roughness-aanpassing.
- **PBR-verbeteringen:** gedeelde procedurele normal/roughness-maps (`surfaceTextures.js`), `envMapIntensity` en roughness/metalness afgestemd op glas, stuc, dak, steen en asfalt.
- **Frame-hooks** (`frameHooks.js`, nieuw): camera/nacht-updates voor wereldmodules zonder `Game.js` te wijzigen.
- **Foliage-maps (ronde 2):** `leafNoise` in `surfaceTextures.js` genereert tileable blad-normal- en roughness-maps voor loofbomen, struiken en low-detail palmen.
- **Hero-geveltexturen (ronde 2):** `heroFacadeTextures()` in `viceCity.js` tekent een dag- en emissieve canvas (8×7 bays per herhaling) plus stucco-maps; `facadePanel()` zet UV-geschaalde vlakken op alle vier zijden, gemerged in de chunk-batch.
- **Profileringshaak (ronde 2):** `postprocessing.js` zet alleen bij `?debug` of `?gpuprofile` een read-only `window.__bsRenderer` neer voor `tools/graphics-profile.cjs`; de rendering zelf verandert niet.

## Opgeloste problemen

- Oude AO-pass in `visualExtras.js` verving GTAO en brak `aoDiagnostics()`; nu alleen display-grade.
- Water-shader compilefout (`uCloud` niet gedeclareerd) opgelost.
- Zeer veel draw calls door 286 losse terreincellen en 259 losse verkeersborden; gemerged.
- Hero-trim die als zwevende steigers rond getrapte GLB-daken oogde; teruggebracht tot een grondlaag.
- Opname-artefact (felle witte vlek op de weg) geïdentificeerd als tijdelijke headlight-flash; capture-harness reset deze nu.
- Regenlucht te licht/uitgewassen en zand te vlak; in ronde 2 gecorrigeerd.
- GTAO-horizoncorrectie (`vec2 cosH = vec2(cosH0, -cosH0);`) is behouden; bestaande test slaagt.
- Starterfout in ronde 2 (`ReferenceError: sm is not defined` in `buildWorld.js`): de vegetatie gebruikte `sm` buiten de materiaal-scope. Opgelost met `fol = surfaceTextures()` in de vegetatie-IIFE; daarna alle round2-opnames met `errors []`.

## Performanceoptimalisaties (gemeten)

- Bayside street high: **1137 → 768 draw calls (−32%)**; triangles 4,59M → 4,65M door extra detail.
- Terrein: 286 low-detail meshes → 1 gemergede mesh met per-cel vertex-sink; hi-cellen laden/unladen correct (12–16 cellen in stability-probe).
- Verkeersborden: 259 losse meshes → één mesh per bordtype.
- Lamp-glowpool is instanced; Bayside kreeg een bounded pool van 5 PointLights.
- Presets (ronde 1): low 233 calls / 2,72M tris, 3 passes, geen schaduw/bloom/natte reflectie; medium 405 calls / 4,65M tris, 1024-schaduw; high 420 calls / 4,66M tris, 2048; ultra 418 calls / 4,64M tris, 4096-schaduw, reflectieschaal 0,75.
- Presets (ronde 2, 480×270, high): Vice day low 242 calls / 2.698.040 tris, high 429 calls / 4.636.202 tris, ultra 428 calls / 4.635.178 tris; Bayside street high 825 calls / 4.832.981 tris; Bayside park 592 / 2.679.218; Bayside hills 299 / 450.896. De stijging t.o.v. ronde 1 is +9 calls in Vice (vier gemergede facade-meshes + extra vegetatie) en +57 in Bayside street (extra variant-instanced bomen/struiken/palmen). Geen GPU-snelheidswinst geclaimd.
- Textures: geen grote bitmaps; alleen 256² procedurele data-maps. Texture-objecten 52–78 (was 62–65); exact GPU-geheugen niet meetbaar op SwiftShader.

## Werkende kwaliteitspresets

`low`, `medium`, `high` en `ultra` zijn in de browser getest en hebben aantoonbaar effect op schaduwmap, bloom, MSAA, GTAO-preset (low/medium/high), pixelratio en reflectieresolutie. `ultra` is toegevoegd aan het graphics-menu en aan de save-validatie. Standaard blijft `high`. Ultra gebruikt de `high`-AO-preset omdat de GTAO-kern niet is gewijzigd.

## Gecontroleerde screenshots

Alle final-beelden zijn geopend en beoordeeld (zie `docs/agent-reports/freebuff-graphics-screenshots/`):

- `final-vice-day.png` — stad overdag
- `final-vice-sunset.png` — stad bij zonsondergang
- `final-vice-night.png` — stad 's nachts
- `final-bayside-street.png` — straat met gebouwen
- `final-vice-facade.png`, `final-bayside-hotel.png` — gevels/close-up
- `final-vice-road.png`, `final-bayside-road.png` — wegoppervlak
- `final-bayside-beach.png`, `final-vice-beach.png` — kustlijn
- `final-vice-ocean.png`, `final-bayside-marina.png` — water/marina-omgeving
- `final-vice-rain.png` — regen
- `final-bayside-night.png` — nachtverlichting Bayside
- `final-vice-low.png`, `final-vice-medium.png`, `final-vice-ultra.png` — presets

Round 2 (nieuwe vegetatie en hero-gevelpanelen; alle twaalf geopend en beoordeeld):

- `round2-vice-day.png`, `round2-vice-facade.png`, `round2-vice-sunset.png`, `round2-vice-night.png`, `round2-vice-rain.png` — hero-gevelpanelen dag/zonsondergang/nacht/regen
- `round2-vice-low.png`, `round2-vice-ultra.png` — presets met de nieuwe panelen
- `round2-bayside-hotel.png`, `round2-bayside-street.png`, `round2-bayside-beach.png`, `round2-bayside-park.png`, `round2-bayside-hills.png` — palmen, eiken, dennen en struiken

Daarnaast zijn QA-ronde 1 (`qa1-*`), QA-ronde 2 (`qa2-*`), de westelijke zonsondergang (`step11-vice-sunset-west.png`) en de baseline-opnames bekeken.

## Geslaagde tests

- `npm test`: **37 tests, 37 pass, 0 fail** (inclusief 11 graphics-tests; ronde 2 voegde tests toe voor foliage-maps/varianten, hero-gevelpanelen en het profileringsharnas).
- `npm run build`: **geslaagd** (ronde 2: `dist/assets/Game-BlQW0au4.js`, 2.595,85 kB; `dist/assets/index-q-FbRKou.js`, 694,51 kB).
- Browser-QA: alle capture-runs (inclusief step12–step14 en de twaalf round2-opnames) en de stability-probe eindigden met `errors []`. Stability-probe testte 5 locaties (Bayside, Vice, heuvels, oceaan, terug naar Bayside), preset-roundtrip medium → low → ultra → high en regen → droog.
- Profileringsharnas lokaal getest op de productiebuild: `node tools/graphics-profile.cjs` werkt en herkent de software-renderer (`hardware GPU: false`); de gemeten 3605/4022 ms per frame (low/high, 320×180, 3 frames) zijn SwiftShader-cijfers en geen GPU-meting.

## Wat nog verbeterd kan worden

- **Echte-GPU-profilering staat open.** Deze VM heeft geen hardware-GPU (`/dev/dri` ontbreekt); Chromium gebruikt met standaardflags, ANGLE-GL en ANGLE-Vulkan steeds SwiftShader (`ANGLE (Google, Vulkan 1.3.0 (SwiftShader Device (Subzero) (0x0000C0DE)), SwiftShader driver)`). Frame-tijden en GPU-geheugen zijn daarom niet op hardware gemeten. Het harnas staat klaar: op een machine met GPU `npm run build && HEADED=1 node tools/graphics-profile.cjs` (zie `docs/graphics/WORLD_GRAPHICS_UPGRADE.md`); het rapport vermeldt de unmasked renderer en zet `hardware=false` bij software.
- Resterende draw calls: 120 signaallamp-meshes, 89 speler-auto-meshes, 136 Vice Coast GLB-meshes en 40 hi-detail terreincellen. Ronde 2 voegde +9 calls toe in Vice high (429) en +57 in Bayside street high (825) door de nieuwe panelen en vegetatievarianten.
- Boten/marina-assets zijn nog niet uitgebreid; vegetatie en de lege bovenbouw-zijgevels van de hero-GLB's zijn in ronde 2 aangepakt en visueel gecontroleerd.
- `Game.js`, `main.js`, `loading/**` en `interiors/**` zijn niet gewijzigd. Voor Ultra zijn alleen `ui/menus.js` en `economy/save.js` aangepast.
