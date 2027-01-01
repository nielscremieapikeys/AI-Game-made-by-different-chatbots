# Current project state

## Loading & streaming system (2027-01-01; graphics/loading-streaming-system)
- Basis: `graphics/aaa-development` @ `81f0f474a2721dc4f46838532b926d6124bf07df`; werkbranch: `graphics/loading-streaming-system`. Er is geen vooraf gerenderde originele WebM/MP4-asset aangeleverd, dus de cinematic gebruikt de expliciet toegestane onafhankelijke Three.js-scèneplayer.
- Zes originele, geanimeerde scènes (island arrival, city life, waterfront, downtown night, street life, island finale) met eigen camera's, licht, procedural geometrie/DataTextures, absolute animatietijdlijnen, crossfades en loop. Geen gameplay-screenshots of gameplay-wereldcamera's. Vensters zijn instanced; cinematic-resources en WebGL-context worden disposed.
- `src/loading/progressive.js` laadt core, assets, world, render, actors en gameplay in dynamische batches met retries en event-loop yields. `Game.js` wacht op die loader en exporteert `gameReady`; `Game.start()` rapporteert echte initialisatiemijlpalen van 90% tot 99% en 100% pas na gereedmelding. De productiestart is gesplitst in een entry van circa 4–5 kB en een `Game`-chunk van 74,4 kB, met aparte Three.js-/Rapier-/gameplaychunks.
- Geverifieerd: `npm test` 135/135, `npm run typecheck`, `npm run build`, startup-smoke en `node tools/smoke-loading.cjs` (`ready: true`, `errors: []`). Browsercontroles dekken zichtbare cinematic tijdens laden, cleanup naar startmenu, assets, rijden, telefoon, walk, autopilot (3.396,6 m), Robotaxi-dispatch, dag/nacht, regen, save/load en garage. Apart geverifieerd: alle zes scènes/crossfade zonder browserfouten en `disposed: true`, finale CDP-screenshots visueel geïnspecteerd, WebGL-fallback/retry, vehicle entry/exit en Reality View via `present()`.
- Open beperkingen: geen real-GPU- of mobieltest en geen hardware-frame-time meting. Playwright-pagina-screenshots kunnen onder SwiftShader time-outen; de bestaande `tools/smoke-play.cjs` bereikte het rijden maar stopte bij zijn screenshot. De volledige `tools/smoke-cybercab.cjs` is in deze workspace niet opnieuw als één suite uitgevoerd. `main`, productie en de vaste preview-alias zijn niet gewijzigd.

**Project revision:** 0.9.1 (branch `graphics/aaa-development`)
**Updated:** 2027-01-02 (Graphics Module 2 – reflections, software-rendered browser check only)

**Phase:** Playable Bayside/Vice Coast runtime branched from `origin/integration/cybercab-player-vehicles` (`1351998`, preserving full `main` history @ `f77fd26` and all 256 commits from PR #2) with **Phase 1 AAA Terrain & Landscape** implemented: 512×512 seamless linear-space (`NoColorSpace`) packed RGBA terrain data texture, slope-based triplanar rock strata, coastal sand wind ripples, wet shoreline capillary darkening & sheen, feathered urban/beach/gravel-verge biome transitions, baked local concavity AO, smooth feathered `lo`-cell road depression (eliminating the 1.4 m cliff seam), subtle Vice Beach coastal dune relief outside seawall/marina, distance-faded micro-normal perturbation, and rain-wetness shader sync. Both LODs now apply a feathered roadbed clearance (LOW 0.65 m over a 9–25 m taper, HIGH 0.15 m over 6–9 m) to positions, normals, AO, biome colours and wet-shore height. The lattice uses 56 HIGH segments and 28 LOW segments; HIGH edges facing LOW cells conform exactly to the LOW border, with live boundary refresh on cell load/unload and collider-safe base caching. The HIGH-LOW road-centre transition is 0.50 m instead of 1.4 m.

## Graphics Module 15 – AAA streetscape and urban environment (2026-12-31)
- Implemented on `graphics/module-15-streetscape-detail` from base `graphics/aaa-development` commit `81f0f474a2721dc4f46838532b926d6124bf07df`: deterministic real-3D road details, curbs/gutters, markings and roundabout zebra geometry; commercial, residential, industrial, harbor and intersection profiles; benches, bins, signs, bus stops, bike racks, utility cabinets, lamps, bollards and barriers.
- `streetscapeModel.js` owns seeded placement and clearance; `streetscape.js` owns instanced 3D geometry, PBR materials, spatial base/detail LOD, diagnostics and disposal. Existing road/lane/pedestrian graphs and weather hooks remain authoritative. `buildWorld.js` integration is additive and avoids existing source props; `Game.js` only passes the actual quality tier and exposes diagnostics.
- `npm test`: **140/140 passed** (130 existing + 10 new targeted tests). `npm run build`: passed (92 modules).
- Targeted Chromium smoke on the original Module 15 branch: `ready: true`, `errors: []`; measured 5,658 placements, 142 draw calls, 80,072 visible triangles, 43 safe collision proxies, night state and representative Robotaxi/curb routes. Day/night in-game snapshots were captured and inspected.
- Gameplay QA on `graphics/module-15-gameplay-qa` from remote head `5cdabb2cb75a685bf2828c0c5973720f36f6fd2d`: deterministic real-frame smoke control fixed the headless RAF race without removing assertions. Full `tools/smoke-cybercab.cjs` now exits 0 with `ready: true` and `errors: []`, including driving, transitions, Robotaxi routes, traffic, weather, interiors and quality checks. Targeted streetscape smoke also exits 0 with clearance and near/far LOD checks (6/2 -> 0/0 -> 6/2 chunks). `npm test` remains 140/140 and `npm run build` passes 92 modules. Native SwiftShader RAF/first-render performance and real-GPU review remain open; no Kilo-owned files, `main` or production were changed.

## Graphics Module 2 – reflections (2026-12-31)
- Implemented on `graphics/aaa-development`: local reflection probe for glossy and metallic materials (medium/high), wet-ground screen-space reflections (high), planar road mirror (medium/high) and planar sea mirror (high). Details: [docs/graphics/REFLECTIONS.md](docs/graphics/REFLECTIONS.md).
- Checked 2027-01-02: `npm run build` passed, `npm test` 142/142, and a SwiftShader browser check showed no console errors (rain on low/medium/high, clear on high).
- The road mirror now also covers flat raised roads.
- Not checked: real-GPU visuals and performance, artefacts in motion.

## Graphics Module 1 – God rays and sun shafts (2026-12-31)
- Implemented on `graphics/aaa-development`: volumetric + screen-space light shafts using scene depth and the Module 4 cascaded shadows; details in [docs/graphics/GOD_RAYS.md](docs/graphics/GOD_RAYS.md).
- `npm test` 130/130, `npm run build` passed, headless SwiftShader shader/render check without errors.
- Not checked: real-GPU quality or frame time, mobile. The full browser smoke test was not run on the merged state (before the merge it failed in this environment at the driver-door assertion, also without these changes).

## Module 13 - Dynamic weather (2027-01-01, branch `integrations/module-13-weather`)
- Built on `a92124e` (modules 3, 4, 5, 6, 8, 9). Modules 1, 2, 7, 10, 11, 12 are not on this branch. See `docs/graphics/WEATHER.md`.

## Graphics Module 8 - Vegetation (2026-12-31, branch `graphics/module-8-vegetation`)
- `npm test` 127/127, `npm run build` passed, `tools/smoke-cybercab.cjs` at 320x180 under SwiftShader passed (`ready: true`, `errors: []`), 0 trunks inside structures or on the carriageway.
- Not checked: real-GPU quality and frame rate, Vercel preview. See `docs/graphics/VEGETATION.md`.

## Graphics Module 6 – Advanced PBR materials verification (2026-12-30)
- Implemented on `graphics/aaa-development`: a deterministic pure-JS procedural PBR texture synthesizer (`src/game/render/pbrTextures.js`, new; 21 tileable texture families, albedo sRGB / normal-roughness-metalness linear `NoColorSpace`, full mipmaps, anisotropy 4/8/16) and a central material library (`src/game/render/pbrMaterials.js`, new; 34 presets, colour variants, `get()` cache, in-place `enhance()` preserving authored maps/emissives, `setQuality()` with old-set disposal, `dispose()`, `diagnostics()`, `createCarPaint()`). Details: [docs/graphics/PBR_MATERIALS.md](docs/graphics/PBR_MATERIALS.md).
- Integration: Bayside kit roads/asphalt/paver/concrete get generated roughness (grain, joints, cracks, patches) while keeping photo/canvas normals; `classic`/`plain`/`modern`/`roof`/`metal` and vegetation/rock get generated normal/roughness/metalness; Vice City walls/trim/furniture, Vice interiors floor/walls/brass/wood/fabrics, Vice Marina timber/rust/chrome/hull/glass/buoy and vehicle paint/trim/tyres/leather/fabric/wheels all use the shared library. Terrain shader and LOD systems untouched; Module 2 still analysis-only.
- `npm test`: **117/117 passed** (110 existing + 7 new tests in `tests/pbr-materials.test.mjs`).
- `npm run build`: passed (80 modules).
- Browser smoke (`SMOKE_SCRIPT=tools/smoke-cybercab.cjs`, built `dist/`, Chrome Headless Shell 145, **SwiftShader software WebGL**, 320×180): passed with `ready: true` and `errors: []` (exit 0), about 20 minutes wall time under SwiftShader (part of it while a leftover debug browser was still running). Module 6 assertions verified linear normal/roughness data, presets in use (asphalt, stucco, roofTile, brushedSteel, bark, foliage, wood, glass, carPaint), ≥20 enhanced and >0 created materials, tier sizes 128/256/512 px with anisotropy 4/8/16, strictly increasing texture memory, ≥10 cached texture sets per tier and re-applied 512 px roughness maps on high; all existing gameplay, sky, shadow, contact-shadow, AO, garage, interior, traffic and performance checks passed. A separate debug run on the same build measured the smoke scene's library at 18 texture sets: 3.50 MB (low), 14.00 MB (medium), 56.00 MB (high).
- Texture memory/performance (Node, all 34 presets: 21 sets / 51 textures incl. 4/3 mip estimate): low 4.25 MB (~1.1 s synthesis), medium 17.00 MB (~1.7 s), high 68.00 MB (~5.3 s); startup builds only requested types; old tier sets are disposed on quality switch.
- Not checked: real-GPU visual quality/frame time and before/after screenshots. No `aoMap` channel (no `uv1` on batched world geometry; GTAO + contact decals cover AO); triplanar stays terrain-only. `main` and production are untouched.

## Graphics Module 5 – Advanced ambient occlusion verification (2026-12-30)
- Implemented on `graphics/aaa-development`: a GTAO screen-space pass (`src/game/render/ambientOcclusion.js`, new) with horizon-based slice integration, quadratic ray stepping, depth-reconstructed normals, thickness rejection, depth-aware bilateral denoise and depth-aware bilinear upsample/composite. It replaces the old high-only half-resolution AO hook in `__bsGfx()`. Presets live in pure `src/game/render/aoModel.js` (new): low half-res/8 samples/1 denoise, medium 0.75-res/15 samples/1 denoise, high full-res/24 samples/2 denoise, with radius, thickness, intensity, distance fade and target memory scaling per tier.
- Post chain (`postprocessing.js`): composer now runs on low/medium/high; order is scene → AO → bloom (high only) → output/tone mapping, so AO precedes bloom and tone mapping. Both ping-pong targets carry a depth texture; composer disposal frees passes and depth textures; `aoDiagnostics()` is exposed through `window.bayside.aoDiagnostics()`, `skyDiagnostics().ao` and `window.bayside.renderFrame()`. `__bsGfx()` now only patches the output grade.
- `npm test`: **110/110 passed** (105 existing + 5 new tests in `tests/ambient-occlusion.test.mjs`).
- `npm run build`: passed (78 modules).
- Headless Chromium smoke (`SMOKE_SCRIPT=tools/smoke-cybercab.cjs`, built `dist/`, Chrome Headless Shell 145, **SwiftShader software WebGL**, 320×180 viewport, about 12 minutes wall time): passed with `ready: true` and `errors: []`. Module 5 assertions covered one rendered frame per tier: low 160×90 target / 8 samples (2×4) / radius 0.55 / 1 denoise pass / `scene → ao → output`; medium 240×135 / 15 samples (3×5) / radius 0.85 / `scene → ao → output`; high 320×180 full resolution / 24 samples (4×6) / radius 1.2 / 2 denoise passes / `scene → ao → bloom → output`; every tier executed its AO pass (renders ≥ 1), memory and resolution scale monotonically, and no shader/console errors occurred. All existing gameplay, sky, shadow, contact-shadow, garage, interior, traffic and performance checks passed.
- Not checked: real-GPU visual quality or frame time, before/after screenshots, and hardware review of AO at Low/Medium/High and at interiors/garages. AO is recomputed every rendered frame because the scene is dynamic; no static-frame skip is used. Auxiliary phone thumbnails (`RealityView` feeds/studio and `carPicture()`) bypass the post chain and get no GTAO. Module 2 remains analysis only. `main` and production are untouched. VIS-001 remains IN PROGRESS.

## Graphics Module 4 – Advanced shadows verification (2026-12-30)
- Implemented on `graphics/aaa-development`: Three.js r188 `SunLight` cascaded shadow maps behind a project `CascadeShadow` (1/2/3 active cascades, fixed 3-slot shader layout, practical splits, fade bands, texel snapping), sun/moon direction and strength driven by the Module 3 sky state, per-tier update cadence with dirty bypass and zero-light skip, procedural vehicle/ground contact-shadow decals, and low/medium/high presets that change cascade count, map size, shadow distance, filtering, PCF radius and update frequency. Details: [docs/graphics/SHADOWS.md](docs/graphics/SHADOWS.md).
- `npm test`: **105/105 passed** (95 existing + 10 new tests in `tests/shadows.test.mjs`).
- `npm run build`: passed (76 modules).
- Headless Chromium smoke (`SMOKE_SCRIPT=tools/smoke-cybercab.cjs`, built `dist/`, Chrome Headless Shell 145, **SwiftShader software WebGL**, 320×180 viewport, 249 s wall time): passed with `ready: true` and `errors: []`. Module 4 assertions verified the low/medium/high presets (cascade count 1/2/3, map size 1024/1280/1536, distance 65/115/180 m, update cadence 3/2/1 frames, filter basic/pcf, renderer shadow-map type 0/1), contact decals (player + Robotaxi vehicle instances, ground instances and at least two world batches), midday `lightSource: 'sun'`, and night `lightSource: 'moon'` with the shadow direction dot > 0.99 against the moon and < -0.5 against the sun. The existing sky, weather, garage, traffic and quality checks also passed. The 249 s is a software-rendering suite time, not a GPU frame time.
- Not checked: real-GPU visual quality, cascade blend edges and frame time. Contact decals are flat planes and do not conform to steep slopes. Module 2 is still analysis only. `main` and production are untouched.

## Graphics Module 3 – HDRI sky & atmosphere verification (2026-12-30)
- Implemented on `graphics/aaa-development`: a procedural HDRI-style sky (nine keyframes shaped by Rayleigh/Mie single scattering), seven day phases on the existing clock, three cloud layers with a rain storm deck, moon/stars, view-dependent bounded aerial-perspective fog, lightning flash, and PMREM environment lighting refreshed by time, weather, quality and cooldown. Details and constants: [docs/graphics/SKY_ATMOSPHERE.md](docs/graphics/SKY_ATMOSPHERE.md).
- `npm test`: **95/95 passed** (82 existing + 13 new tests in `tests/sky-atmosphere.test.mjs`).
- `npm run build`: passed (70 modules).
- Headless Chromium smoke (`SMOKE_SCRIPT=tools/smoke-cybercab.cjs`): passed, `ready: true`, `errors: []`. New assertions cover the seven phases, PMREM refresh behaviour, rain/drying sky coupling (overcast, coverage, fog density, sun dimming), bounded fog density and the low/medium/high uniform presets (cloud layers/octaves, self-shadow, shadow size, bloom restore). The local run used a temporary 320x180 viewport runner for SwiftShader speed; the committed runner and CI config are unchanged.
- Visual check: 640x360 WebGL frames captured in headless Chromium (SwiftShader) through the debug `snapshot()` and inspected: Bayside noon/afternoon/sunrise/sunset/blue hour/night/rain and Vice Coast sunset. Not checked: morning 09:00, low/medium quality frames, real-GPU visual review, real-GPU frame time. The cloud-browser preview timed out on interaction because the software-rendered scene kept its main thread busy.
- Node CPU measurement: `evaluateSky()` 0.0035 ms per call (200,000 iterations); `horizonFogColor()` 0.0014 ms.
- Not changed: `main`, production/Vercel, gameplay systems, `weather.js`, Module 1 sun-shaft hooks (preserved in the dome shader) and Module 2 (still analysis only in `docs/graphics/REFLECTIONS.md`).

## Phase 1 terrain final polish verification (2026-12-30)
- `npm test`: **82/82 passed** (including new roadbed, normal-smoothness, memory/triangle and `vA.sample()` checks).
- `npm run build`: passed (69 modules).
- Node measurement on the shared CPU: init 1.17 s, streaming 16 HIGH cells 275 ms, average HIGH load 10.2 ms, 487,648 visible terrain triangles, 22.0 MB geometry/base cache with 16 HIGH cells. These are CPU/memory measurements, not GPU frame times.
- Verified LOW roadbed samples across all 168 roads and HIGH roadbed samples at the East Shore/Causeway junction stay below road surfaces; shared-border normals stay within 5.14° in the streaming scenario.
- GitHub-only session: no Vercel deployment and no real-GPU visual review were performed.

## Phase 1 LOD verification (2026-12-30)
- `npm test`: **80/80 passed** (including 4 new behaviour tests in `tests/terrain-lod.test.mjs`).
- `npm run build`: passed (69 modules).
- Verified shared LOW/HIGH borders in flat road, road-depression taper, hillside, Vice Beach wet shoreline, load/unload and Bayside/Vice Coast streaming scenarios: positions, normals, colours and biome weights match without gaps or height steps; existing colliders are not recreated during neighbour boundary refreshes.
- GitHub-only session: no Vercel deployment was checked. Real-GPU visual review of LOD transitions remains recommended when a preview is available.

## Phase 1 verification (2026-12-29)
- `npm test`: **76/76 passed** (including 4 new tests in `tests/terrain-quality.test.mjs` and a Windows CRLF-safe regex fix in `tests/sky-lighting.test.mjs`).
- `npm run build`: passed (69 modules, 1.54 s).
- Live local WebGL check (`http://127.0.0.1:5173/?debug` in `webview_browser`): game booted, loaded Oceanfront and rendered cleanly with zero console errors reported; observed next-phase targets directly in screenshot:
  - Phase 2 target: `asphaltRoughness.jpg` 4×4 repeat produces visible horizontal wavy blotches on the road.
  - Phase 13/15 target: dark horizontal shadow band across foreground road right behind spawn car.
- **Note:** Automated Playwright `window.bayside.*` teleport/diagnostics checks could not run locally (no Playwright binary installed; `webview_browser` runs isolated JS worker without `window`). Real-GPU review of Hillside slopes and Vice Beach shoreline remains recommended on the Vercel Preview.

**Visual target:** the owner's reference images and five baseline screenshots are in [docs/visual-target](docs/visual-target/README.md). The lighting/cloud pass, PBR road/sidewalk pass, and Phase 1 terrain/landscape pass are implemented; the overall target remains in progress.

## Run it
```
npm install
npm run dev            # http://127.0.0.1:5173  (add ?debug for window.bayside)
npm run build          # dist/
npm test               # TypeScript core + data and Cybercab tests (95)
npm run build && SMOKE_SCRIPT=tools/smoke-play.cjs node tools/smoke.cjs   # headless browser check (needs Playwright + Chromium)
```

## What works now
The complete Bayside Island Garage Edition game runs from editable modules in `src/game/` with npm `three@0.188.0` and Rapier: island world, driving, on foot, garage/collection/customisation/repair, dealership, traffic, pedestrians, signals, Robotaxi/Summon/Taxi Mode, Reality View, smartphone apps, economy/missions, day-night, rain, audio, saves. Controls ZQSD/WASD.

Verified on 2026-12-29 by GitHub Actions run https://github.com/nielscremieapikeys/AI-Game-made-by-different-chatbots/actions/runs/52605986221, commit `e172780daad9056a2191ea4dcb7d4298b2f50666`: `npm test` passed 65/65; Vite production build passed (69 modules); full Playwright Chromium smoke passed with `ready: true` and an empty browser error list. Coverage includes player entry/exit and cockpit hands, three dealer GLBs, Cybercab driving, Robotaxi/Taxi Mode journeys, police siren/lightbar, day/sunset/night, weather/reflections, 145 Vice Coast road segments and 145 sidewalk segments, 60 signalised crossing approaches, all three interiors, ten source Robotaxi stops and pickup totems, all twelve source curb pickup/drop-off zones, four full curb route tests including both Hotel Return Street directions, and the static JSON.parse extractor fixture. Hardware-accelerated frame time and real-GPU profiling remain unmeasured.

## Source layout
- `src/main.js` - preloads the model pack, then imports the game.
- `src/game/<domain>/*.js` - recovered Bayside source. **This is now the source of truth; do not regenerate it from the archive.** Many local identifiers are still minified; rename as you touch code.
- `public/assets/bayside/` - textures, audio and `models.bin` extracted from the HTML.
- `src/contracts`, `src/core`, `src/world/*.ts`, `src/index.ts` - earlier TypeScript vehicle/data foundation (ChatGPT). Tested, but **not used by the running game yet**.

## Vice Coast (new in 0.2.0)
`src/game/world/viceLayout.js` (land, roads, junctions, places) and `viceCity.js` (visuals, colliders). Adding roads/junctions there automatically feeds traffic, pedestrians, robotaxi, signals and maps.
Verified: causeway crossing at 140 km/h, autopilot drives to a Vice destination, no console errors.
Simplifications versus the Cybercab source: all streets are two-lane (source: up to four), the return street (x=-65.5) and the z=-370 street are omitted. Every clear source palm and street-lamp placement is now visually instanced; Rapier collision proxies remain sampled to keep static physics bounded. The marina pier includes a sloped boardwalk, four finger piers, six moored launches, six practical dock lights and gentle swell-driven boat motion. The hotel lobby, nightclub and boutique are walkable interiors with Rapier collision.

## Cybercab vehicle and emergency-lighting integration (0.4.0 work branch)

Implemented on `integration/cybercab-player-vehicles`:
- Preloads the Aurum cab, Miami sedan and coastal SUV GLB assets through the existing Vice Coast asset pipeline.
- Adds three dealership catalogue entries: Aurum GT, Coastal Cyber SUV and Miami Police Interceptor.
- Adapts the source GLB axis basis and fits each model to the chassis dimensions before display.
- Reuses the existing Bayside/Rapier vehicle controller and animated wheel rig for player-owned Cybercab vehicles.
- Uses the same Aurum GLB asset for the autonomous Robotaxi visual.
- Routes the shared EV, tyre, wind, brake, traffic, weather, impact, Robotaxi and police siren cues to the supplied Cybercab OGG assets.
- Adds a J-key police siren toggle for the police interceptor; the siren uses the source wail/yelp loops and drives an alternating red/blue roof lightbar.
- Adds automated tests for axis conversion, model fitting, wheel-mesh isolation, catalogue mappings, 28 audio files, the police lightbar and real Rapier vehicle updates.

Verified by GitHub Actions on 2026-12-29: 43/43 automated tests pass; Vite production build passes (65 modules); Playwright headless Chromium confirms all three dealer GLBs load, Aurum GT purchase/driving reaches ~15 m/s on Marine Drive, the Robotaxi renders the shared Aurum GLB with four visible animated wheel assemblies, and the police interceptor can be bought after expanding the garage, driven and toggled with J. The police siren and alternating red/blue lightbar switch off correctly. The same browser run checks day/sunset/night sky profiles, night-adaptive bloom, bounded streetlight pools in both cities, six warm marina practical lights, six moored boats animated against the swell, dense near-field ocean mesh, and entry/exit in all three interiors (hotel lobby, nightclub and boutique); an actual Bayside-to-Vice Coast autopilot route gains progress, stays within the route corridor and cancels cleanly; Robotaxi summons and reaches the curb, boards the on-foot player, routes to Courier Depot, records the fare debit and ride history, and exits back to walking mode; rain activates droplets, wet-road shader uniforms and a real planar reflection pass; the wet surface begins drying after clearing rain; and pedestrian navigation connectivity includes all 60 Vice Coast signalised approaches. No console/network errors were reported. Manual hardware-accelerated visual review of GLB orientation/scale, first-person visibility, Robotaxi door animation and room art direction remains open. Screenshots are optional in CI because SwiftShader readback can stall.

## Cybercab Robotaxi pickup totems (0.6.3)

- Placed the existing `cybercab_pickup_totem.glb` at each of the ten source-authored passenger waiting-area centres.
- Preserved each source wait-area rotation and beacon colour; the colour is applied per instance.
- All ten totems render in one InstancedMesh batch, avoiding ten independently managed model trees.
- The city diagnostics and Chromium smoke assert that the source stop count and rendered totem count are both ten.

## Cybercab curb zones and Hotel Return Street (0.6.4)

- Integrated all twelve curb pickup/drop-off zones from the extracted source dataset, preserving names, road IDs, headings, legal curb polylines, matching sidewalk polylines, RHT metadata and lengths.
- Transformed every curb and sidewalk point into Vice Coast using the shared world offset.
- Added nearest-source-curb matching with interpolation on the curb and corresponding sidewalk segment; overlapping specific Neon Club and Bayside Diner bays win ties over longer continuous curb strips.
- Robotaxi Summon and passenger booking use the closest valid source curb when the player is within the source pickup radius. Taxi Mode uses nearby source curbs for non-dedicated stop locations.
- Added the missing Hotel Return Street and connected both ends to the top/bottom cross streets as real junctions, bringing the Vice Coast road and sidewalk segment count from 142 to 145.
- Browser smoke checks all twelve curb-to-road links and four full routes: Neon Club, Bayside Diner, northbound return curb and southbound return curb.

## Repeatable Cybercab world extraction (0.6.4)

- Extended `tools/extract-cybercab-world.mjs` to statically parse `JSON.parse('...')` declarations when the argument is a literal string.
- Added source variable `ob` to the extractor manifest as `curb-pickup-zones.json` (12 records).
- Added a fixture test with a deliberate `throw` statement to prove the extractor parses source with the TypeScript AST without executing the bundle.

## Source Cybercab Robotaxi stops (0.6.2)

- Added all ten source-authored Robotaxi stop records from `src/world/data/cybercab/robotaxi-stops.json` to the phone's selectable destination list.
- Transformed the source metre coordinates into Vice Coast by applying the shared world offset; source +Z forward/+Y up conventions are already compatible, so no additional rotation is applied.
- Preserved source names, headings, zone types, bay dimensions, beacon colours, served building IDs and passenger wait-area geometry.
- Taxi Mode spawns passengers at the source-authored waiting-area centre where available; legacy destinations retain their lane-side fallback.
- Robotaxi route planning prefers the source-defined bay centre and falls back to the stop coordinate when that bay cannot be snapped to a lane.
- Browser smoke verifies all ten stops snap to the Vice Coast road graph and three representative full routes are connected.
- The separate 12 curb pickup/drop-off zones in the broader source dataset, beyond these ten dedicated route-stop records, remain to be integrated.

## Cybercab per-axle suspension adapter (0.6.1)

- Preserves the extracted source suspension records for sportsCar, SUV and policeInterceptor without editing their SI values.
- Maps front/rear spring and bump/rebound damping rates to Rapier using chassis-mass normalization.
- Because the active Rapier chassis is a simplified single-body/raycast approximation, applies a documented 1.5 spring-rate calibration and square-root damping scale; this is not yet a full source-faithful suspension/tyre simulation.
- Tests compare the active source records to the archived source preset and verify the effective Rapier settings; all three models complete the physics regression.

## Full source vegetation and street-lamp rendering (0.6.1)

- All clear source palm and street-lamp placements from `public/assets/cybercab/vice.json` are now rendered through InstancedMesh batches.
- Source palm species select their corresponding palm visual variant and preserve source height/rotation.
- Static Rapier collider proxies remain sampled (every second palm and every third lamp); the visual dataset is not thinned.
- CI verifies source species coverage and a browser smoke verifies the resulting city loads without console/network errors.

## Player vehicle entry/exit and first-person cockpit (0.5.9)\n\n- Added a timed, obstacle-aware entry/exit state machine for the player-owned vehicle; F now triggers an animated door transition rather than instantly hiding/showing the avatar.\n- The player walks to the selected door, the panel opens, the avatar moves into the driver seat with a blended alternating gait/seated pose, the panel closes, and the first-person driver hands pivot with the steering wheel. Exit runs the reverse sequence and requires the car to be stopped.\n- Added matching driver/passenger door pivots to the procedural vehicle model and a first-person cockpit view that reveals the dashboard and visible driver arms/hands.\n- Automated coverage includes deterministic transition tests and Chromium assertions for entry, door motion, walk gait, exit, re-entry and first-person cockpit visibility.\n- Verified by CI on commit `2cf8b86c0790763a89969b03494d136accc7ee8d`: 52/52 tests, Vite production build and full Playwright Chromium smoke pass.\n\n## Vercel deployments

- Existing production URL: https://ai-game-made-by-different-chatbots.vercel.app (production alias left unchanged).
- Latest verified 0.6.4 branch preview: https://ai-game-made-by-different-chatbots-nm5sbv1gu.vercel.app
- Preview deployment ID: `dpl_58eajq4mckVjJ6AhYUSXxTYEBp16`, state `READY`, target `preview`.
- Preview commit: `e172780daad9056a2191ea4dcb7d4298b2f50666`, branch `integration/cybercab-player-vehicles`.
- The HTML page, JavaScript entry and stylesheet each returned HTTP 200.
- `main` and the existing production alias remain unchanged.

## VIS-001 first lighting pass (0.6.5)

The first graphics pass moves the scene towards the owner's reference direction without replacing the existing Three.js/Rapier game:

- The visible sky uses warped, rounded multi-scale cumulus masses, darker undersides and a soft fade near the horizon and zenith.
- Environment-map reflections use a cheaper cloud path so reflective surfaces do not repeat the full visible-camera noise cost. The night-star mask uses the same calculated cloud coverage.
- Vice Coast's Art Deco streetlamp GLB contains the source material `M_Lamp_Glow` with emissive strength 14. Runtime instances clone that material, turn its emissive intensity off at midday and scale it with the shared night level. The cached source GLB material is not mutated.
- Shadow filtering is softened, sky fill and environment light are slightly increased, and output saturation receives a restrained 1.035 multiplier.

**Verification on commit `fcf24d7b18c719f88f24a77a1374993145e9e7d5`:** GitHub Actions run https://github.com/nielscremieapikeys/AI-Game-made-by-different-chatbots/actions/runs/52617550312 passed 71/71 automated tests, the Vite production build (69 modules), and the full Playwright Chromium smoke with `ready: true` and `errors: []`. The browser smoke now also checks that the Vice Coast lamp glow is zero at midday and increases at sunset/night.

**Still open:** no before/after screenshot artifact was produced in that CI run because screenshot readback remains disabled for the SwiftShader runner. Review on a real GPU, visual comparison to the owner's references, measured frame time, and further materials/water/models/effects work are still required. VIS-001 must remain IN PROGRESS.

**Latest 0.6.6 branch preview:** https://ai-game-made-by-different-chatbots-kp8b5tvtw.vercel.app (READY, deployment `dpl_B6U1QUTzmuaQqY5PkvPBD9F4k35F`, source commit `652b1ac9f9af849da48c32c258610de72fb324da`). This is a preview only; the production alias and `main` are unchanged.

## VIS-001 PBR surface-material pass (0.6.6)

- Connected the existing `asphaltRoughness.jpg` data texture to both the main road and asphalt materials, using four repeats to match the asphalt normal-map tiling.
- Added deterministic grayscale roughness canvases for paver sidewalks and concrete, with broad surface variation plus fine grain. These textures remain in Three.js `NoColorSpace`; roughness data is not sRGB colour data.
- Preserved the existing albedo and normal maps for roads, asphalt, pavers and concrete. Materials remain shared in the existing world material kit.
- Added `surfaceMaterialDiagnostics()` and extended the Chromium smoke to check all four materials for roughness and normal maps, linear roughness-map colour space, and the asphalt repeat scale.

**Verification on commit `652b1ac9f9af849da48c32c258610de72fb324da`:** GitHub Actions PR run https://github.com/nielscremieapikeys/AI-Game-made-by-different-chatbots/actions/runs/52619912474 passed 72/72 automated tests, the Vite production build (69 modules), and full Playwright Chromium smoke with `ready: true` and `errors: []`. The browser smoke includes the live roughness/normal map material assertions.

**Still open:** the CI run did not capture before/after screenshots. Real-GPU visual comparison, roughness appearance review under different times/weather, frame-time measurement, sand/wood/wet variants and remaining models/effects work are still required. VIS-001 remains IN PROGRESS.

**Latest 0.6.6 branch preview:** https://ai-game-made-by-different-chatbots-kp8b5tvtw.vercel.app (READY, deployment `dpl_B6U1QUTzmuaQqY5PkvPBD9F4k35F`, source commit `652b1ac9f9af849da48c32c258610de72fb324da`). Preview only; production and `main` unchanged.

## Remaining work
Manual hardware-accelerated review of GLB orientation/materials, wheel alignment, cockpit proportions, water/material appearance, pickup totem scale/grounding, physical bay markings and shelter/awning art; source-faithful four-wheel tyre forces, load transfer, anti-roll bars, bump stops and powertrain/steering integration; full street/district/building/venue parity; and measured real-GPU frame time/draw calls/memory. CI uses software WebGL and cannot certify real-GPU performance.

## Note on branch `integration/chatgpt-playable-foundation`
Its blockout world and placeholder vehicle were not merged (superseded by the full Bayside runtime). Its extracted Cybercab datasets (`public/data/cybercab/source-datasets.json`) are useful input for the next step.

## Immediate next action
Perform a manual hardware-accelerated visual review of vehicle GLBs, water, marina and interiors, then measure frame time, draw calls, memory and asset loading on a real GPU. The CI runner uses software WebGL and cannot certify hardware performance.
