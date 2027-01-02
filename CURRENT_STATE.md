# Current project state

**Project revision:** 0.9.5  
**Updated:** 2027-01-02  
**Active branch:** `main` at `a658f9e`  
**Status:** Consolidated playable Bayside/Vice Coast runtime with the fully code-drawn animated loading film and the startup/adaptive rendering pass. Unit tests and production build pass. A fresh full browser smoke, real-GPU review, real phone-device check and real low-end laptop measurements remain open.

## Consolidation of 2027-01-02

- `integration/bayside-cohesive` was merged into `main` (merge commits `6a1322d` and `3d2b349`; cleanup commit `5c6e168`; verified merge commit `e14abe1` combining the initial loading film `1ed2fbe` and startup/adaptive pass `e57d6f0`; latest verified code commit `a658f9e` with the code-drawn loading film). The merged line includes CityPulse, the selectable Robotaxi fleet (Cybercab and Bayside Pod), stable fare quotes, concierge tips and yielding sirens, six venues, cinematic loading, weather, streetscape, vegetation and the graphics modules 1–6.
- `module9-complete.zip` was removed in `e9c5b00` (superseded by the interiors already in `src/game/interiors/`).
- The duplicate root `samenhang-bestanden.zip` was removed in `5c6e168`; the identical file is kept as `archive/integration-inputs/samenhang-bestanden-latest.zip`.
- 33 remote branches were removed after checking they were ancestors of `main`, identical in tree to an older integrated state, or provably superseded. Six open pull requests closed automatically with their head branches; there are 0 open pull requests.
- Commit `cdf9587` fixes duplicated startup asset loading: the model pack and Vice Coast assets preload once before the staged game import; covered by `tests/startup-single-preload.test.mjs`.
- Commit `1ed2fbe` replaced the startup video montage with photorealistic JPEG loading stills; commit `a658f9e` removes those stills and replaces them with four live, code-drawn canvas story scenes (cybercab pickup, jewelry heist and getaway, park ducks with elderly couple, casino slot players and jackpot).
- Commit `e57d6f0` (merged by `e14abe1`) adds the startup/performance pass: terrain streams with the normal update budget, Vice Coast GLB decode concurrency is bounded to 1–3 workers with yields, legacy cinematic videos request metadata first, hidden tabs skip simulation/presentation, and render resolution adapts with hysteresis while preserving graphics features (`docs/performance/STARTUP_AND_ADAPTIVE_RESOLUTION.md`).
- Retained branches with unique unmerged work: `agent/freebuff-world-graphics` (`ee44c4f`), `graphics/module-7-volumetrics` (`915705d`) and `graphics/module-12-roads` (`86f5764`).

## What is implemented

### Runtime and gameplay

- `src/game/`: Bayside Island and Vice Coast world, Rapier vehicle controller, player entry/exit animation and first-person cockpit, traffic, pedestrians, traffic signals, crosswalks, garage/dealership/workshop, customisation, economy, missions, phone, HUD, minimap, Reality View, save/load, day/night, audio and weather. Controls: ZQSD/WASD; **G** cycles weather; **E** enters/exits venues; **J** toggles the police siren in the police interceptor.
- Cybercab content: three dealer GLBs (Aurum GT, Coastal Cyber SUV, Miami Police Interceptor), shared Aurum GLB for the Robotaxi, Cybercab audio cues, police wail/yelp loops and alternating roof lightbar. All ten source Robotaxi stops, ten pickup totems, twelve source curb pickup/drop-off zones and the Hotel Return Street are integrated (145 Vice Coast road/sidewalk segments, 60 signalised crossing approaches).
- Robotaxi/Taxi Mode: summon, pickup/boarding, routes, fare debit/history, passenger exit, automatic Taxi Mode offers, ratings, job reset and cancellation. The fleet in `src/game/robotaxi/fleet.js` offers the two-seat **Cybercab** (0.9 fare multiplier) and four-seat **Bayside Pod** (1.0 multiplier), with wait-time estimates and fare quotes.
- CityPulse (`src/game/city/cityPulse.js`): one shared city state for time and weather, consumed by traffic, pedestrians, lights, fares, sirens and the hotel concierge. Pedestrian activity changes smoothly without popping; sirens yield; ride pricing uses one quote; concierge tips match the current conditions.
- Six walkable venues (`src/game/interiors/`, `src/game/world/viceInteriors.js`): Oceanfront Hotel Lobby, Neon Club, Avalon Tide Boutique, Neon Flamingo Diner, Vice Coast Motor Works (garage) and Coral Arcade. They include collisions, NPCs, doors, interactions, LOD, lighting budgets, persistent visits, purchases, check-in, arcade prizes and wardrobe colours. The source blueprint generator in `src/game/interiors/architecture.ts` and `integration.ts` covers the extracted source building records but is not a renderer for all 382 source interiors.

### Loading and startup

- `src/loading/filmCinematicPlayer.js`, `filmTimeline.js`, `filmScenes.js` and `src/loading/scenes/` play a fully code-drawn animated BAYSIDE loading film. Four story scenes render live on a 1920×1080 canvas stage: **Curb Pickup** (a rider waits and hails an arriving cybercab, the door opens and the rider steps inside), **Jewelry Heist** (a robber bursts out of a jeweler with a duffel bag, runs to a muscle-style getaway car and dives in as it pulls away), **Afternoon at the Pond** (an elderly couple tosses breadcrumbs to ducks and ducklings on a park pond) and **Casino Lights** (four players at different slot machines; one hits JACKPOT 7-7-7 with coins and confetti).
- Each scene runs 9 s with a 1.5 s crossfade (36 s seamless loop). Two stacked `<canvas>` layers crossfade while a timeline-driven camera drift pans and zooms; scene motion continues through the crossfade and across the cut. The scenes are drawn from gradients, shapes, inverse-kinematics limbs, particles, rain, light glows and animated slot reels—no image, video, font or audio files. Internal resolution is capped (~2.5M pixels) with a 1.5× DPR ceiling, and the cover framing keeps the actions near the horizontal centre for narrow screens.
- `prefers-reduced-motion` draws a fixed representative frame per scene. `filmCinematicPlayer.js` handles resize, visibility changes, diagnostics and full disposal; a missing canvas 2D context falls back to the CSS gradient backdrop. `index.html` carries critical inline loading styles (no hero image), and `loadingScreen.js` shows the active story title/caption, progress and retry/error states. The old JPEG stills and their preload/poster fallback were removed in `a658f9e`.
- `src/loading/progressive.js` loads gameplay modules in dependency-ordered stages with retries, real loaded counts and event-loop yields. `loadingBus.js`, `loadingScreen.js` and `src/main.js` report real progress, show a fallback/retry state and complete only after `gameReady`. Startup preloads the model pack and Vice Coast assets once (`cdf9587`, tested by `tests/startup-single-preload.test.mjs`).
- Startup/performance pass (`e57d6f0`): initial terrain uses the normal streaming budget instead of one synchronous high-detail burst; Vice Coast GLB decoding uses 1–3 workers depending on CPU cores/device memory and yields between models; archived cinematic videos request metadata first; hidden tabs skip per-frame simulation/presentation. `src/game/render/performanceScaling.js` adapts internal render resolution with hysteresis (lower after sustained slow frames, gradual restore) without switching off high-tier AO, bloom, reflections, weather, shadows or PBR materials. Real low-end laptop frame-time/GPU-time measurements remain open.
- The earlier real-time Three.js loading scenes (DEC-028) and the seven Blender-rendered video scenes (DEC-031, `videoCinematicPlayer.js`, `cinematicTimeline.js`, `public/assets/cinematic/*.mp4/webm/jpg`) remain in the repository as archived original sequences; `src/main.js` no longer starts them. Active loading is documented in DEC-038 (superseding DEC-036).

### Graphics and world

- Terrain Phase 1: packed terrain data texture, triplanar rock, sand ripples, wet shoreline, biome transitions, local concavity AO, 56/28 HIGH/LOW lattice, feathered roadbed clearance, conforming HIGH/LOW borders and live load/unload refresh.
- Module 1 god rays, Module 2 reflections (local probe, planar mirrors, screen-space reflections), Module 3 HDRI sky and atmosphere, Module 4 cascaded shadows and contact shadows, Module 5 GTAO ambient occlusion, Module 6 procedural PBR material library.
- Module 8 vegetation (trees, shrubs, hedges, grass, wind, LOD, exclusion), Module 13 dynamic weather (six weather types, dynamic mode, wind, rain, puddles, wet surfaces, fog, lightning, audio), Module 15 deterministic 3D streetscape (curbs, markings, street furniture, shelters, lamps, LOD, safe collision proxies).
- GTAO horizon initialisation fix (`vec2 cosH = vec2(cosH0, -cosH0)`) is applied on `main` (commit `2871720`); the investigation and patch are in `docs/graphics/BLACK_SQUARE_ARTIFACTS_INVESTIGATION.md` and `docs/graphics/gtao-horizon-fix.patch`.
- Not on `main`: Module 7 volumetrics, Modules 10–12 water/terrain/roads, and the separate world/graphics upgrade on `agent/freebuff-world-graphics`.

## Verification

Run on `main` at `a658f9e` on 2027-01-02:

- `npm test`: **40 test files, 232 tests, 232 passed, 0 failed** (including 5 code-drawn loading-film tests in `tests/film-loading.test.mjs`, 14 startup-performance/adaptive-resolution tests in `tests/startup-performance.test.mjs` and `tests/performance-scaling.test.mjs`, and the startup single-preload regression).
- `npm run build`: **passed**.
- Browser dev-server preview: the loading screen rendered the live code-drawn canvas film at 51% progress with the **Curb Pickup** scene, caption and progress UI; the console had no entries. All four scenes and their key action moments (waiting/hailing/entering, heist run/getaway entry, bread toss/ducks, slot spins/jackpot arms-up) were reviewed in a temporary local canvas inspection page that was removed before commit. Preview image: `docs/cinematic/loading-film-preview.jpg`.

Not run in this pass:

- Full Chromium smoke (`tools/smoke-cybercab.cjs` / `tools/smoke-loading.cjs`). The last recorded browser smoke runs were on earlier integration branches before the merge (see `CHANGELOG.md` and the module docs); `tools/smoke.cjs` supports deterministic real-frame pumping (`SMOKE_NATIVE_RAF=1` uses native RAF).
- Real-GPU visual review, before/after screenshots on hardware and frame-time/memory profiling. CI and earlier checks used SwiftShader software WebGL.
- Real-time 60 fps motion review of the loading film on a hardware GPU and an on-device phone check; the canvas preview ran in the cloud browser under software rendering.
- Real low-end laptop measurements (frame time, GPU time, memory and high-quality visual comparison) for the adaptive rendering pass.

## Known limitations and open work

- The active Rapier vehicle controller is not a full port of the Cybercab 120 Hz four-wheel model: nonlinear tyre curves, load transfer, anti-roll bars, bump stops, full powertrain and steering calibration remain open. Per-axle source spring/damper data is mapped with an explicit calibration.
- Source world parity is partial: the joined Bayside/Vice Coast runtime keeps the Bayside/Vice Coast graph and uses extracted Cybercab stops, curbs, signals and prop data, but the full 27-road/79-district/79-intersection source layout, all building archetypes and all source interiors are not yet reproduced one-for-one.
- Physical pickup-bay markings, shelters/awnings and final art passes remain open. All 382 source interior blueprints are not rendered; six venues are walkable.
- Real-GPU visual quality, performance, mobile review, audio mix and human visual inspection remain open.
- The loading film uses stylised 2D canvas animation drawn live from code, not photorealistic 3D or encoded video; each scene is 9 seconds in a 36-second loop. Browser verification covered a desktop-sized cloud preview and fixed canvas frames, not real-time 60 fps motion or a physical phone.
- Adaptive render resolution only responds to whole-frame pacing, not a hardware GPU timer; it cannot fix a CPU-bound simulation and is not yet measured on real low-end laptops (`docs/performance/STARTUP_AND_ADAPTIVE_RESOLUTION.md`).
- Retained branches still need a manual merge decision: `agent/freebuff-world-graphics`, `graphics/module-7-volumetrics`, `graphics/module-12-roads`.

## Source documentation

- [README](README.md)
- [Architecture](ARCHITECTURE.md)
- [Specification](SPEC.md)
- [Task board](TASKS.md)
- [Decisions](DECISIONS.md)
- [Changelog](CHANGELOG.md)
- [Integration matrix](docs/integration/UNIFIED_GAME_INTEGRATION_MATRIX.md)
- [Source audit](docs/integration/SOURCE_AUDIT.md)
- [Graphics notes](docs/graphics/)
- [Visual target](docs/visual-target/README.md)
- [Cinematic pipeline](docs/cinematic/README.md)
