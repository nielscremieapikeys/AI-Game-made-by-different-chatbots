# Eindrapport — BAYSIDE wereldgraphics, licht, materialen en performance

Branch: `agent/freebuff-world-graphics` (vanaf `origin/main` `2871720`).
Bijbehorende checklist: `docs/agent-reports/freebuff-graphics-checklist.md`.
Technische details: `docs/graphics/WORLD_GRAPHICS_UPGRADE.md`.
Screenshots: `docs/agent-reports/freebuff-graphics-screenshots/` (kopieën van de final-opnames).

## Wat is visueel veranderd

- **Gebouwen en gevels:** geveltexturen met kozijnen, raamdiepte, mullions, lekdorpels, vuil en reflectie; stucco/plaster normal- en roughness-maps. Generieke Vice Coast-blokken kregen plint, verdiepingsbanden, hoekpijlen, luifel, dakopbouw en neon. Hero-GLB's kregen een grondlaag-trim. Daken kregen betere materialen en dakinstallaties.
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

## Opgeloste problemen

- Oude AO-pass in `visualExtras.js` verving GTAO en brak `aoDiagnostics()`; nu alleen display-grade.
- Water-shader compilefout (`uCloud` niet gedeclareerd) opgelost.
- Zeer veel draw calls door 286 losse terreincellen en 259 losse verkeersborden; gemerged.
- Hero-trim die als zwevende steigers rond getrapte GLB-daken oogde; teruggebracht tot een grondlaag.
- Opname-artefact (felle witte vlek op de weg) geïdentificeerd als tijdelijke headlight-flash; capture-harness reset deze nu.
- Regenlucht te licht/uitgewassen en zand te vlak; in ronde 2 gecorrigeerd.
- GTAO-horizoncorrectie (`vec2 cosH = vec2(cosH0, -cosH0);`) is behouden; bestaande test slaagt.

## Performanceoptimalisaties (gemeten)

- Bayside street high: **1137 → 768 draw calls (−32%)**; triangles 4,59M → 4,65M door extra detail.
- Terrein: 286 low-detail meshes → 1 gemergede mesh met per-cel vertex-sink; hi-cellen laden/unladen correct (12–16 cellen in stability-probe).
- Verkeersborden: 259 losse meshes → één mesh per bordtype.
- Lamp-glowpool is instanced; Bayside kreeg een bounded pool van 5 PointLights.
- Presets: low 233 calls / 2,72M tris, 3 passes, geen schaduw/bloom/natte reflectie; medium 405 calls / 4,65M tris, 1024-schaduw; high 420 calls / 4,66M tris, 2048; ultra 418 calls / 4,64M tris, 4096-schaduw, reflectieschaal 0,75.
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

Daarnaast zijn QA-ronde 1 (`qa1-*`), QA-ronde 2 (`qa2-*`), de westelijke zonsondergang (`step11-vice-sunset-west.png`) en de baseline-opnames bekeken.

## Geslaagde tests

- `npm test`: **34 tests, 34 pass, 0 fail** (inclusief 8 nieuwe graphics-tests).
- `npm run build`: **geslaagd** (71 modules).
- Browser-QA: alle capture-runs en de stability-probe eindigden met `errors []`. Stability-probe testte 5 locaties (Bayside, Vice, heuvels, oceaan, terug naar Bayside), preset-roundtrip medium → low → ultra → high en regen → droog.

## Wat nog verbeterd kan worden

- Geen echte GPU beschikbaar (SwiftShader); frame-tijden en GPU-geheugen zijn niet gemeten. De hogere shaderkosten (procedurele ruis) moeten op echte hardware worden geprofileerd.
- Resterende draw calls: 120 signaallamp-meshes, 89 speler-auto-meshes, 136 Vice Coast GLB-meshes en 40 hi-detail terreincellen.
- Vegetatie is niet aangepast (bestaande variatie behouden); boten/marina-assets en enkele lege GLB-zijgevels kunnen verder worden uitgewerkt.
- `Game.js`, `main.js`, `loading/**` en `interiors/**` zijn niet gewijzigd. Voor Ultra zijn alleen `ui/menus.js` en `economy/save.js` aangepast.
