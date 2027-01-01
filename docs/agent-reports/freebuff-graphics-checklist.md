# Freebuff graphics checklist — BAYSIDE wereldupgrade

Branch: `agent/freebuff-world-graphics` (vanaf `origin/main` `2871720`).
Datum: 2027-01-01.
Statuslegenda: `[x]` uitgevoerd en getest, `[!]` probleem of onvolledig, `[-]` niet van toepassing.

## A. Audit

- [x] **Huidige wereld visueel bekeken.** Baseline-opnames met de echte renderer op 480×270 (high): `baseline-vice-day`, `-facade`, `-beach`, `-sunset`, `-night`, `-rain`, `baseline-bayside-street`. Daarna stapsgewijs opnieuw bekeken (step1 t/m step11, QA-ronde 1, QA-ronde 2, final).
- [x] **Bestaande renderingpipeline onderzocht.** `RenderPass → GTAO (AmbientOcclusionPass) → Bloom (alleen high/ultra) → Output`. Gecontroleerd via `renderer.composer.passes` in de browser; `aoDiagnostics()` geeft `GTAO`. `gl.info` met handmatige `reset()` vóór de snapshot.
- [x] **Materialen geïnventariseerd.** `buildWorld.js` (klassieke/modern/glasgevels, dak, paver, weg, asfalt, beton, neon, ramen), `viceCity.js` (Art Deco GLB-materialen + generieke blokken), `terrain.js` (vertexkleuren + detailshader), `water.js`, `surfaceTextures.js`.
- [x] **Lichtbronnen onderzocht.** Zon + hemisfeer + maan in `dayNight.js`; emissieve ramen/neon/lantaarns in `buildWorld.js` en `viceCity.js`; straatlantaarn-pools (5 PointLights) in `viceCity.js` en nieuw in `buildWorld.js`; bestaande headlight-SpotLights in `Game.js` (niet gewijzigd).
- [x] **Schaduwsysteem onderzocht.** DirectionalLight-schaduw (PCF, 2048 baseline), bias `-3e-4`, normalBias `0.045`; luxe preset 4096. Schaduwbudget per kwaliteitspreset getest.
- [x] **Reflecties onderzocht.** Water-shader (eigen reflectie/glans), natte wegen via `weather.js` planar reflection (halve resolutie, nu preset-afhankelijk), PMREM-omgeving voor PBR-materialen.
- [x] **GTAO-integratie gecontroleerd zonder onnodige wijzigingen.** `ambientOcclusion.js` en `aoModel.js` zijn niet gewijzigd; de horizoncorrectie `vec2 cosH = vec2(cosH0, -cosH0);` staat er nog en de bestaande test slaagt. `postprocessing.js` is alleen aangepast voor kwaliteitspresets (MSAA, bloom, pixelratio) en houdt de GTAO-pass vóór bloom/output. In `visualExtras.js` is de oude AO-overschrijving verwijderd: `__bsGfx` doet nu alleen nog display-grade.
- [x] **Performancebaseline vastgelegd.** High, 480×270, SwiftShader: Bayside street 1137 draw calls / ±4,59M triangles; Vice ocean 366 calls / ±4,42M triangles. Geen echte GPU-frame-tijd beschikbaar.
- [x] **Belangrijkste grafische problemen geïdentificeerd.**
  1. Oude AO-pass verving GTAO (`ao.diagnostics` kapot).
  2. Gevels/gebouwen te vlak en te repetitief; geen raamdiepte/aterials.
  3. Asfalt/paver/terrein zonder geloofwaardige textuur en natte respons.
  4. Water vlak, weinig reflectie/foam; lucht en wolken te simpel.
  5. Nacht te donker, straatverlichting niet sfeervol; geen praktische lampen in Bayside.
  6. Zeer veel draw calls (286 terreincellen, 259 verkeersborden, losse lamp-meshes) en zware GLB-trianglecount.

## B. Wereldkwaliteit

- [x] **Gebouwen verbeterd.** Generieke Vice Coast-blokken kregen plint, verdiepingsbanden, vier hoekpijlen, luifel/balconstrook, dakopbouw en neon; hero-GLB's kregen een grondlaag (plint, band, hoekpijlen, luifel) zonder zwevende dakframes. Daken met dakinstallaties en betere dakmaterialen.
- [x] **Gevels verbeterd.** Procedurele geveltexturen voor classic/modern/glass: kozijnen, diepte, mullions, lekdorpels, vuil, diagonale reflectie; stucco/plaster normal- en roughness-maps; `envMapIntensity` en roughness per materiaal.
- [x] **Ramen en glas verbeterd.** Glas-materialen met lagere roughness/hogere metalness en PMREM-reflectie; Art Deco-ramen en generieke ramen nachtgestuurd emissief.
- [x] **Daken verbeterd.** Daktexturen + `roofNormal`/`roofRoughness`, dakranden en dakinstallaties/ventilatie op blokken en lage hero-panden.
- [x] **Wegen verbeterd.** Asfalt met aggregate, wielsporen, vuile goten, scheuren en versleten belijning; per-weg roughness-map.
- [x] **Asfalt verbeterd.** `asphaltNormal` en `asphaltRoughness` toegepast; geen overdreven glans op droog asfalt (droog gecontroleerd in `final-bayside-road` en `final-vice-road`).
- [x] **Trottoirs verbeterd.** Paver-textuur met voegen, kleurvariatie, vlekken, scheuren en paver-normal/roughness.
- [!] **Vegetatie verbeterd.** Niet aangepast in deze ronde: bestaande instanced palmen/struiken (met per-instance kleurvariatie) zijn behouden en visueel gecontroleerd. Verdere variatie in boomsoorten/bladmaterialen blijft een verbeterpunt.
- [x] **Water verbeterd.** Nieuwe shader met hemel-/wolkenreflectie, Fresnel, zonneglinstering, maanreflectie, subsurface scatter, verbeterde dag/nachtkleur en bredere kustfoam. `uniform float uCloud;` expliciet gedeclareerd (compileerfout opgelost en getest).
- [x] **Kustlijn verbeterd.** Natte kustband in terreinshader (donkerder + lagere roughness), grotere foam/roll-zone in water, beter zand met windribbels en kleurvlekken.
- [x] **Marina en havenomgeving gecontroleerd.** `final-bayside-marina` (Cafe Marina/Boathouse-omgeving), `final-bayside-beach` (promenade, pier, kustlijn, water) en `final-vice-beach`/`final-vice-ocean` bekeken. Er zijn geen aparte boot-assets toegevoegd; bestaande marina-bebouwing en kustlijn zijn beoordeeld.

## C. Rendering

- [x] **PBR-materialen gecontroleerd.** NormalMap + roughnessMap op stucco, dak, beton, paver en asfalt; glas/metaal/neon afgestemd; envMapIntensity per materiaal.
- [x] **Roughness gecontroleerd.** Procedurele roughness-maps (stucco, plaster, concrete, roof, paver, asphalt) en materiaalwaarden; natte wegen krijgen lagere roughness alleen bij regen (uniform `uWet`), met puddle-masker.
- [x] **Metallicwaarden gecontroleerd.** Asfalt/steen 0; glas ±0,6; chroom/brass hoger via `envMapIntensity`; geen metaalachtige stenen.
- [x] **Normal maps onderzocht.** `surfaceTextures.js` genereert deterministische, tileable normal- en roughness-maps (256²) met gedeelde bibliotheek en `tiled()`-klonen.
- [x] **Belichting verbeterd.** Eigen `skyShader.js` met `SKY_KEYS`, betere wolken/horizon/sterren/maanschijf, `uMoonDir`, maanintensiteit 1,0, sterkere nachthemi, betere fog, `environmentIntensity` 0,88/0,58; overcast-dag iets gedimd.
- [x] **Schaduwen verbeterd.** Bias/normalBias afgesteld, 2048 baseline, 1024 medium, 0 low, 4096 ultra; daadwerkelijk gemeten in browser (`shadow.size`).
- [x] **Reflecties verbeterd.** Waterreflectie inclusief wolken en glinstering; natte wegen met Fresnel/puddles en planar reflection; reflectietarget schaalt met preset (0,4 / 0,5 / 0,5 / 0,75).
- [x] **Sunrays/god rays waar technisch passend.** Crepuscular sun shafts als goedkope hoekmodulatie in de sky-dome (geen extra pass); alleen bij lage zon en niet bij zware overcast. Gecontroleerd in de westelijke zonsondergangopname; subtiel aanwezig.
- [x] **Bloom correct afgesteld.** Alleen actief bij high (0,18) en ultra (0,20), threshold 4,5, radius 0,35; volgorde GTAO → Bloom → Output bevestigd; low/medium hebben 3 passes zonder bloom.
- [x] **Exposure gecontroleerd.** `toneMappingExposure` 0,92 behouden; dag/zonsondergang/nacht/regen vergeleken op overbelichting; overcast hemisfeer verminderd (1 − 0,08·f) zodat regen niet uitgewassen oogt.
- [x] **Zwarte artefacten getest.** Geen zwarte vierkanten of AO-randartefacten in QA- en final-opnames; GTAO is de enige AO-pass. `errors []` in elke capture-run.
- [x] **Shaderstabiliteit gecontroleerd.** Water-shader compileert (`uCloud` gedeclareerd); alle scènes inclusief regen, ultra en kwaliteitswissels geven `errors []`; stability-probe met 5 locaties, preset-roundtrip en regen/droog-roundtrip: `errors []`.

## D. Omgevingen

- [x] **Dag getest.** `final-vice-day`, `final-bayside-street`, `final-bayside-hotel`, `final-bayside-road`, `final-vice-road`.
- [x] **Zonsondergang getest.** `final-vice-sunset`, eerdere `step11-vice-sunset-west` en `step10-vice-sunset-sun`.
- [x] **Nacht getest.** `final-vice-night`, `final-bayside-night`; warme straatlantaarns, verlichte ramen, maan- en hemelverlichting.
- [x] **Regen getest.** `final-vice-rain` (overcast lucht, regenstrepen, natte reflecties).
- [x] **Natte wegen gecontroleerd.** Regen-opname toont donkerder asfalt, puddles en reflecties van palmen/gebouwen; droog/clear-roundtrip in stability-probe zet `uWet` terug naar 0. Reflectie-intensiteit geclamped op 0,82.
- [x] **Water bij verschillende lichtomstandigheden getest.** Dag (`final-vice-ocean`, `final-vice-beach`, `final-bayside-beach`), zonsondergang/zonsondergang-sky, nacht (`final-bayside-night`) en regen (natte reflecties).
- [x] **Nachtverlichting gecontroleerd.** Vice: warme lampen + emissieve ramen; Bayside: nieuwe bounded pool van 5 PointLights (0xffd7a5, afstand 30, decay 2, nachtgestuurd) plus bestaande additieve lichtpoelen. Geen volledig zwarte scènes; linkerplein blijft bewust donkerder.

## E. Performance

- [x] **Draw calls gecontroleerd.** Bayside street high: 1137 → 768 (−32%). Vice day high: 420 (was 366–417 in vergelijkbare opnames; kleine toename door extra detail). Low Vice: 233. Meting: `gl.info.render.calls` na handmatige reset, inclusief schaduwpass.
- [x] **Instancing onderzocht.** Bestaande InstancedMesh voor vegetatie, props en Art Deco GLB-modules blijft; nieuwe lamp-glowpool is instanced; verkeersborden zijn per tekstuurtypegemerged (van 259 losse meshes naar één mesh per bordtype); 120 signaallamp-meshes blijven over (apart emissiebeheer).
- [x] **LOD gecontroleerd.** Alle 286 low-detail terreincellen zijn één gemergede mesh (1 draw call); bij laden wordt de vertex-slice van een cel 600 m onder de grond geduwd en bij unload hersteld; hi-detailcellen worden apart geladen. Stability-probe: 12–16 geladen hi-cellen na teleports, heen-en-terug naar Bayside blijft werken.
- [x] **Frustum culling gecontroleerd.** Vice Coast gebruikt ruimtelijke chunks; scene-inspectie toonde 1251 zichtbare meshes tegen 768 getekende calls (culling actief). Gemergede borden en terrein gebruiken bounding spheres.
- [x] **Shadow budget gecontroleerd.** Gemeten: low `castShadow=false`, medium 1024, high 2048, ultra 4096; schaduwcamera extents ongewijzigd. Ultra 4096 is bewust alleen voor de zwaarste preset.
- [x] **Reflectiebudget gecontroleerd.** Planar reflection alleen bij regen en niet bij low (`Game.js`-voorwaarde); targetresolutie 0,4/0,5/0,75 van drawing buffer per preset; geen reflectiepass bij clear.
- [x] **Texture memory gecontroleerd.** Geen grote bitmaps toegevoegd; alleen 256² procedurele data-maps. `gl.info.memory.textures`: 52–78 (was 62–65); stijging vooral door extra glas/voertuig/reflectiematerialen in close-ups. Exact GPU-geheugen is niet meetbaar op SwiftShader; schatting extra kaartmateriaal enkele MB's.
- [!] **Shaderkosten gecontroleerd.** Alleen SwiftShader beschikbaar; geen echte GPU-frame-tijd gemeten. De shaders gebruiken extra procedurele ruis (sky fbm, water fbm, terrein 4 detail-samples); op ware GPU niet geprofileerd. Draw calls/triangles zijn wel gemeten.
- [x] **Lage kwaliteitsinstelling getest.** `final-vice-low`: 233 calls / ±2,72M triangles, 3 passes (geen bloom), `aoPreset=low`, geen schaduwen, geen natte reflectie. Vergeleken met high (420 calls / ±4,66M).
- [x] **`npm test` geslaagd.** 34 tests, 34 pass, 0 fail (inclusief 8 nieuwe graphics-tests in `tests/world-graphics.test.mjs`).
- [x] **`npm run build` geslaagd.** Vite-build, 71 modules, `dist/assets/Game-C1vAa99t.js` (2.591,56 kB).

## F. Oplevering

- [x] **Browser-QA uitgevoerd.** Meerdere Chromium/Playwright-runs tegen de experimentele build (debug-handle alleen in `.experiments/gfx`, niet in de bron): baseline, step1–step11, QA-ronde 1, QA-ronde 2, final en stability-probe. Alle runs eindigden met `errors []`.
- [x] **Screenshots gecontroleerd.** Alle hieronder genoemde beelden zijn daadwerkelijk geopend en beoordeeld.
  - `.experiments/out/graphics/final-vice-day.png` — stad overdag
  - `final-vice-sunset.png` — stad bij zonsondergang
  - `final-vice-night.png` — stad 's nachts
  - `final-bayside-street.png` — straat met gebouwen
  - `final-vice-facade.png`, `final-bayside-hotel.png` — gevels/close-up
  - `final-vice-road.png`, `final-bayside-road.png` — wegoppervlak
  - `final-bayside-beach.png`, `final-vice-beach.png` — kustlijn
  - `final-vice-ocean.png`, `final-bayside-marina.png` — water/marina
  - `final-vice-rain.png` — regenachtige omgeving
  - `final-bayside-night.png` — nacht met straatverlichting
  - `final-vice-low.png`, `final-vice-medium.png`, `final-vice-ultra.png` — presets
  - Eerdere rondes: `qa1-*`, `qa2-*`, `step11-vice-sunset-west.png`, `baseline-*`.
- [x] **Minstens twee visuele verbeteringsrondes uitgevoerd.**
  - Ronde 1 (QA1, 15 scènes): bevindingen — helder wit lichtvlek-effect op de weg bleek een tijdelijke headlight-flash tijdens de opname (geen daglichtfout), zand te vlak, regenlucht te licht/uitgewassen, hero-dakframes oogden als steigers, zonsondergang-sky mooi maar rays nog niet zichtbaar.
  - Ronde 2: hero-trim teruggebracht tot grondlaag (geen zwevende frames), zand/vegetatiecontrast en natte kustband versterkt, overcast-hemisfeer gedimd, kustfoam verbreed, opname deterministisch gemaakt (`flash`/`lightsForced`/`wet` reset), regenreflectie geclamped. Daarna opnieuw bekeken in QA2 en de final-set; alle bovenstaande eindbeelden zijn na deze ronde gemaakt.
- [x] **Checklist volledig bijgewerkt.**
- [x] **Documentatie aangepast.** `docs/graphics/WORLD_GRAPHICS_UPGRADE.md`, `docs/agent-reports/freebuff-graphics-report.md`, deze checklist en screenshotkopieën in `docs/agent-reports/freebuff-graphics-screenshots/`.
- [x] **Eindrapport geschreven.** Zie `docs/agent-reports/freebuff-graphics-report.md`.

## Open punten / beperkingen

- Geen echte GPU/ANGLE-D3D11 in de werkomgeving; alle browser-QA draait op SwiftShader. Frame-tijden zijn daarom niet representatief en niet als snelheidswinst gerapporteerd.
- `src/game/game/Game.js`, `src/main.js`, `src/loading/**` en `src/game/interiors/**` zijn niet gewijzigd. Voor de Ultra-preset zijn wel `src/game/ui/menus.js` en `src/game/economy/save.js` aangepast (optic + persistentie); de schaduwmap-sync loopt via `dayNight.js`/`qualityPresets.js` zodat `Game.js` ongemoeid bleef.
- GTAO-kern (`ambientOcclusion.js`, `aoModel.js`) is niet gewijzigd; Ultra gebruikt daardoor de `high`-AO-preset.
- Resterende draw calls: 120 signaallamp-meshes (apart emissiebeheer), 40 hi-detail terreincellen rond de speler, 136 meshes in Vice Coast GLB's en 89 meshes voor de speler-auto. Verdere winst zit in het batchen van voertuigen en signaallampen.
- Vegetatie, boten/marina-assets en de grote lege zijgevels van enkele GLB's kunnen nog verder verbeterd worden.
