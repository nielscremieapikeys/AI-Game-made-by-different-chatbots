# Current project state

**Project revision:** 0.9.6  
**Updated:** 2027-01-02  
**Active branch:** `main` at `cf35213`  
**Status:** Consolidated playable Bayside/Vice Coast runtime with the fully 3D code-built WebGL loading film and the startup/adaptive rendering pass. Unit tests and production build pass. A fresh full browser smoke, real-GPU review, real phone-device check and real low-end laptop measurements remain open.

## Branch performance/smooth-loading-and-gameplay

Not merged into `main`. Adds a GPU warm-up before the menu, splits long loading blocks and culls the planar mirrors. 236 tests and the build pass; real-GPU frame time and loading time are unmeasured (`docs/performance/STARTUP_AND_ADAPTIVE_RESOLUTION.md`).

## Consolidation of 2027-01-02

- `integration/bayside-cohesive` was merged into `main` (merge commits `6a1322d` and `3d2b349`; cleanup commit `5c6e168`; verified merge commit `e14abe1` combining the initial loading film `1ed2fbe` and startup/adaptive pass `e57d6f0`; later code commits `a658f9e` (code-drawn 2D scenes) and `cf35213` (live 3D Three.js scenes); latest verified code commit `cf35213`). The merged line includes CityPulse, the selectable Robotaxi fleet (Cybercab and Bayside Pod), stable fare quotes, concierge tips and yielding sirens, six venues, cinematic loading, weather, streetscape, vegetation and the graphics modules 1–6.
- `module9-complete.zip` was removed in `e9c5b00` (superseded by the interiors already in `src/game/interiors/`).
- The duplicate root `samenhang-bestanden.zip` was removed in `5c6e168`; the identical file is kept as `archive/integration-inputs/samenhang-bestanden-latest.zip`.
- 33 remote branches were removed after checking they were ancestors of `main`, identical in tree to an older integrated state, or provably superseded. Six open pull requests closed automatically with their head branches; there are 0 open pull requests.
- Commit `cdf9587` fixes duplicated startup asset loading: the model pack and Vice Coast assets preload once before the staged game import; covered by `tests/startup-single-preload.test.mjs`.
- Commit `1ed2fbe` replaced the startup video montage with photorealistic JPEG loading stills; commit `a658f9e` removed those stills and introduced four live 2D canvas story scenes; commit `cf35213` replaced the 2D scenes with four fully 3D Three.js worlds (cybercab pickup, jewelry heist and getaway, park ducks with elderly couple, casino slot players and jackpot).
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

- `src/loading/filmCinematicPlayer.js`, `filmTimeline.js`, `filmScenes.js` and `src/loading/scenes3d/` (kit plus four scene builders) play a fully 3D, code-built BAYSIDE loading film on Three.js `0.188.0`. Four perspective 3D story worlds are rendered live: **Curb Pickup** (a pod-shaped cybercab arrives with a roof sensor, the rider hails it, a gull-wing door opens and the rider steps into the lit cabin), **Jewelry Heist** (a robber with a beige duffel bag runs out of a JEWELERS storefront in the rain, crosses in front of the getaway car and dives in; the car launches with tire smoke), **Afternoon at the Pond** (an elderly silver-haired couple tosses breadcrumbs to mallard, white and brown ducks plus ducklings on a lily-pad pond with rippling water, trees, bench and parked lamp) and **Casino Lights** (four players at themed LAGOON, NEON, DIAMOND and LUCKY slot machines with spinning 3D reel symbols; the DIAMOND machine locks 7-7-7, a large JACKPOT sign and topper flare, coins and confetti burst and the winner turns to the camera with raised arms).
- Every frame is real 3D geometry assembled from Three.js primitives: boxes, rounded boxes, spheres, cylinders, cones, capsules, tori, octahedra and instanced 3D block-letter signs; articulated people use capsule limbs, pivoted shoulders/hips, heads, hair and clothing, and vehicles use pod/rounded bodies with cylinder wheels and moving doors. Procedural soft light glows use a radial-falloff shader on camera-facing billboards (no textures). No image, video, font or audio asset is loaded. Scenes render into linear HDR render targets (half-float when supported, 2× MSAA) and a fullscreen shader crossfades outgoing/incoming scenes and applies ACES tone mapping, sRGB conversion and a subtle vignette.
- Timeline: 9 s per scene, 1.5 s smoothstep crossfade, 36 s seamless loop, 24 fps pacing. A shared clock drives slow 3D camera drift and continued motion through the crossfade and cut. `prefers-reduced-motion` renders a fixed representative 3D pose per scene. `filmCinematicPlayer.js` caps DPR at 1.5 and pixels at about 2.3M, handles resize/visibility/context loss, exposes `diagnostics()` and disposes geometries, materials, targets, listeners and the WebGL context. Narrow screens pull the perspective camera back to keep the story action in frame. If WebGL is unavailable, `loadingScreen.js` shows the CSS gradient backdrop. `index.html` carries critical inline loading styles (no hero image); the 3D player is loaded on demand so the entry chunk stays small. The JPEG stills were removed in `a658f9e`; the 2D canvas scenes were replaced in `cf35213`.
- `src/loading/progressive.js` loads gameplay modules in dependency-ordered stages with retries, real loaded counts and event-loop yields. `loadingBus.js`, `loadingScreen.js` and `src/main.js` report real progress, show a fallback/retry state and complete only after `gameReady`. Startup preloads the model pack and Vice Coast assets once (`cdf9587`, tested by `tests/startup-single-preload.test.mjs`).
- Startup/performance pass (`e57d6f0`): initial terrain uses the normal streaming budget instead of one synchronous high-detail burst; Vice Coast GLB decoding uses 1–3 workers depending on CPU cores/device memory and yields between models; archived cinematic videos request metadata first; hidden tabs skip per-frame simulation/presentation. `src/game/render/performanceScaling.js` adapts internal render resolution with hysteresis (lower after sustained slow frames, gradual restore) without switching off high-tier AO, bloom, reflections, weather, shadows or PBR materials. Real low-end laptop frame-time/GPU-time measurements remain open.
- The earlier real-time Three.js loading scenes (DEC-028) and the seven Blender-rendered video scenes (DEC-031, `videoCinematicPlayer.js`, `cinematicTimeline.js`, `public/assets/cinematic/*.mp4/webm/jpg`) remain in the repository as archived original sequences; `src/main.js` no longer starts them. Active loading is documented in DEC-039 (superseding DEC-038 and DEC-036).

### Graphics and world

- Terrain Phase 1: packed terrain data texture, triplanar rock, sand ripples, wet shoreline, biome transitions, local concavity AO, 56/28 HIGH/LOW lattice, feathered roadbed clearance, conforming HIGH/LOW borders and live load/unload refresh.
- Module 1 god rays, Module 2 reflections (local probe, planar mirrors, screen-space reflections), Module 3 HDRI sky and atmosphere, Module 4 cascaded shadows and contact shadows, Module 5 GTAO ambient occlusion, Module 6 procedural PBR material library.
- Module 8 vegetation (trees, shrubs, hedges, grass, wind, LOD, exclusion), Module 13 dynamic weather (six weather types, dynamic mode, wind, rain, puddles, wet surfaces, fog, lightning, audio), Module 15 deterministic 3D streetscape (curbs, markings, street furniture, shelters, lamps, LOD, safe collision proxies).
- GTAO horizon initialisation fix (`vec2 cosH = vec2(cosH0, -cosH0)`) is applied on `main` (commit `2871720`); the investigation and patch are in `docs/graphics/BLACK_SQUARE_ARTIFACTS_INVESTIGATION.md` and `docs/graphics/gtao-horizon-fix.patch`.
- Not on `main`: Module 7 volumetrics, Modules 10–12 water/terrain/roads, and the separate world/graphics upgrade on `agent/freebuff-world-graphics`.

## Verification

Run on `main` at `cf35213` on 2027-01-02:

- `npm test`: **40 test files, 232 tests, 232 passed, 0 failed** (including 5 3D loading-film tests in `tests/film-loading.test.mjs` covering scene builders, real Three.js perspectives, animated meshes/cameras at four progress moments per scene, portrait camera fit, primitive-only sources, no-media checks, removed 2D scenes/stills, timeline continuity and WebGL player wiring; 14 startup-performance/adaptive-resolution tests in `tests/startup-performance.test.mjs` and `tests/performance-scaling.test.mjs`, and the startup single-preload regression).
- `npm run build`: **passed**; film player output is a separate `filmCinematicPlayer` chunk (64.18 kB / 24.10 kB gzip) next to the shared Three.js module chunk.
- Browser dev-server preview: the loading screen rendered the live WebGL 3D film with the **Curb Pickup** scene and 3D labels at 8–16% progress, then advanced the caption to **Afternoon at the Pond** at 93% loading (phase “Physics and save data ready”) with no console errors or warnings. The player reported `webgl-3d`, half-float targets, 2× MSAA and 272–417 draw calls per scene. All four 3D scenes and their key action moments (hailing/entering, heist run around the car/entry, bread toss/ducks, slot spins/jackpot arms-up) were inspected through a temporary seek hook and removed page in the browser. Preview image: `docs/cinematic/loading-film-preview.jpg`.

Not run in this pass:

- Full Chromium smoke (`tools/smoke-cybercab.cjs` / `tools/smoke-loading.cjs`). The last recorded browser smoke runs were on earlier integration branches before the merge (see `CHANGELOG.md` and the module docs); `tools/smoke.cjs` supports deterministic real-frame pumping (`SMOKE_NATIVE_RAF=1` uses native RAF).
- Real-GPU visual review, before/after screenshots on hardware and frame-time/memory profiling. CI and earlier checks used SwiftShader software WebGL.
- Real-time 60 fps motion review of the 3D loading film on a hardware GPU and an on-device phone check; the WebGL preview ran in the cloud browser under software rendering. Loading completion and player disposal after 93% were not observed in this pass because the cloud browser slowed down at the final game stage.
- Real low-end laptop measurements (frame time, GPU time, memory and high-quality visual comparison) for the adaptive rendering pass.

## Known limitations and open work

- The active Rapier vehicle controller is not a full port of the Cybercab 120 Hz four-wheel model: nonlinear tyre curves, load transfer, anti-roll bars, bump stops, full powertrain and steering calibration remain open. Per-axle source spring/damper data is mapped with an explicit calibration.
- Source world parity is partial: the joined Bayside/Vice Coast runtime keeps the Bayside/Vice Coast graph and uses extracted Cybercab stops, curbs, signals and prop data, but the full 27-road/79-district/79-intersection source layout, all building archetypes and all source interiors are not yet reproduced one-for-one.
- Physical pickup-bay markings, shelters/awnings and final art passes remain open. All 382 source interior blueprints are not rendered; six venues are walkable.
- Real-GPU visual quality, performance, mobile review, audio mix and human visual inspection remain open.
- The loading film uses stylised low-poly 3D worlds built live from Three.js primitives, not photorealistic assets or encoded video; each scene is 9 seconds in a 36-second loop. Browser verification covered the cloud desktop preview and fixed seek frames of all four scenes, not real-time 60 fps motion, loading completion after 93%, or a physical phone.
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
