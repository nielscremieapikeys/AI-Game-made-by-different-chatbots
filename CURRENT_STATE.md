# Current project state

**Project revision:** 0.9.3  
**Updated:** 2027-01-02  
**Active branch:** `main` at `1ed2fbe`  
**Status:** Consolidated playable Bayside/Vice Coast runtime. Unit tests and production build pass. A fresh full browser smoke and real-GPU review on the consolidated `main` remain open.

## Consolidation of 2027-01-02

- `integration/bayside-cohesive` was merged into `main` (merge commits `6a1322d` and `3d2b349`; cleanup commit `5c6e168`; latest verified code commit `1ed2fbe`, photorealistic loading film). The merged line includes CityPulse, the selectable Robotaxi fleet (Cybercab and Bayside Pod), stable fare quotes, concierge tips and yielding sirens, six venues, cinematic loading, weather, streetscape, vegetation and the graphics modules 1–6.
- `module9-complete.zip` was removed in `e9c5b00` (superseded by the interiors already in `src/game/interiors/`).
- The duplicate root `samenhang-bestanden.zip` was removed in `5c6e168`; the identical file is kept as `archive/integration-inputs/samenhang-bestanden-latest.zip`.
- 33 remote branches were removed after checking they were ancestors of `main`, identical in tree to an older integrated state, or provably superseded. Six open pull requests closed automatically with their head branches; there are 0 open pull requests.
- Commit `cdf9587` fixes duplicated startup asset loading: the model pack and Vice Coast assets preload once before the staged game import; covered by `tests/startup-single-preload.test.mjs`.
- Commit `1ed2fbe` replaces the active startup video montage with a photorealistic loading film (four original 2088×1128 stills in `public/assets/cinematic/film/`, timeline-driven camera drift, crossfades, film grain, letterbox, captions and poster fallback).
- Retained branches with unique unmerged work: `agent/freebuff-world-graphics` (`ee44c4f`), `graphics/module-7-volumetrics` (`915705d`) and `graphics/module-12-roads` (`86f5764`).

## What is implemented

### Runtime and gameplay

- `src/game/`: Bayside Island and Vice Coast world, Rapier vehicle controller, player entry/exit animation and first-person cockpit, traffic, pedestrians, traffic signals, crosswalks, garage/dealership/workshop, customisation, economy, missions, phone, HUD, minimap, Reality View, save/load, day/night, audio and weather. Controls: ZQSD/WASD; **G** cycles weather; **E** enters/exits venues; **J** toggles the police siren in the police interceptor.
- Cybercab content: three dealer GLBs (Aurum GT, Coastal Cyber SUV, Miami Police Interceptor), shared Aurum GLB for the Robotaxi, Cybercab audio cues, police wail/yelp loops and alternating roof lightbar. All ten source Robotaxi stops, ten pickup totems, twelve source curb pickup/drop-off zones and the Hotel Return Street are integrated (145 Vice Coast road/sidewalk segments, 60 signalised crossing approaches).
- Robotaxi/Taxi Mode: summon, pickup/boarding, routes, fare debit/history, passenger exit, automatic Taxi Mode offers, ratings, job reset and cancellation. The fleet in `src/game/robotaxi/fleet.js` offers the two-seat **Cybercab** (0.9 fare multiplier) and four-seat **Bayside Pod** (1.0 multiplier), with wait-time estimates and fare quotes.
- CityPulse (`src/game/city/cityPulse.js`): one shared city state for time and weather, consumed by traffic, pedestrians, lights, fares, sirens and the hotel concierge. Pedestrian activity changes smoothly without popping; sirens yield; ride pricing uses one quote; concierge tips match the current conditions.
- Six walkable venues (`src/game/interiors/`, `src/game/world/viceInteriors.js`): Oceanfront Hotel Lobby, Neon Club, Avalon Tide Boutique, Neon Flamingo Diner, Vice Coast Motor Works (garage) and Coral Arcade. They include collisions, NPCs, doors, interactions, LOD, lighting budgets, persistent visits, purchases, check-in, arcade prizes and wardrobe colours. The source blueprint generator in `src/game/interiors/architecture.ts` and `integration.ts` covers the extracted source building records but is not a renderer for all 382 source interiors.

### Loading and startup

- `src/loading/filmCinematicPlayer.js` and `filmTimeline.js` play the photorealistic BAYSIDE loading film: **Coastline at Golden Hour**, **Neon Rain**, **Marina at Magic Hour** and **Chasing the Sun**. The four original 2088×1128 JPEG stills live in `public/assets/cinematic/film/`; provenance is in `public/assets/cinematic/LICENSES.md`.
- Each still holds for 6.5 s with a 1.6 s crossfade (26 s seamless loop). Two stacked image layers crossfade while a timeline-driven camera drift pans and zooms each frame; motion continues through the crossfade so there is no jump at the cut. Film grain, vignette, letterbox bars, the gold progress UI and a scene caption/title sit above the stills. `prefers-reduced-motion` keeps a static framing; a failed still triggers the first photorealistic poster fallback.
- `index.html` carries critical inline loading styles and a hero-image preload so the screen is dark and readable before the CSS module loads. `loadingScreen.js` shows the active film title and caption, updates progress and drives retry/error states.
- `src/loading/progressive.js` loads gameplay modules in dependency-ordered stages with retries, real loaded counts and event-loop yields. `loadingBus.js`, `loadingScreen.js` and `src/main.js` report real progress, show a fallback/retry state and complete only after `gameReady`. Startup preloads the model pack and Vice Coast assets once (`cdf9587`, tested by `tests/startup-single-preload.test.mjs`).
- The earlier real-time Three.js loading scenes (DEC-028) and the seven Blender-rendered video scenes (DEC-031, `videoCinematicPlayer.js`, `cinematicTimeline.js`, `public/assets/cinematic/*.mp4/webm/jpg`) remain in the repository as archived original sequences; `src/main.js` no longer starts them. Active loading is documented in DEC-036.

### Graphics and world

- Terrain Phase 1: packed terrain data texture, triplanar rock, sand ripples, wet shoreline, biome transitions, local concavity AO, 56/28 HIGH/LOW lattice, feathered roadbed clearance, conforming HIGH/LOW borders and live load/unload refresh.
- Module 1 god rays, Module 2 reflections (local probe, planar mirrors, screen-space reflections), Module 3 HDRI sky and atmosphere, Module 4 cascaded shadows and contact shadows, Module 5 GTAO ambient occlusion, Module 6 procedural PBR material library.
- Module 8 vegetation (trees, shrubs, hedges, grass, wind, LOD, exclusion), Module 13 dynamic weather (six weather types, dynamic mode, wind, rain, puddles, wet surfaces, fog, lightning, audio), Module 15 deterministic 3D streetscape (curbs, markings, street furniture, shelters, lamps, LOD, safe collision proxies).
- GTAO horizon initialisation fix (`vec2 cosH = vec2(cosH0, -cosH0)`) is applied on `main` (commit `2871720`); the investigation and patch are in `docs/graphics/BLACK_SQUARE_ARTIFACTS_INVESTIGATION.md` and `docs/graphics/gtao-horizon-fix.patch`.
- Not on `main`: Module 7 volumetrics, Modules 10–12 water/terrain/roads, and the separate world/graphics upgrade on `agent/freebuff-world-graphics`.

## Verification

Run on `main` at `1ed2fbe` on 2027-01-02:

- `npm test`: **38 test files, 217 tests, 217 passed, 0 failed** (including 4 film-loading tests in `tests/film-loading.test.mjs`).
- `npm run build`: **passed**.
- Browser dev-server preview: the loading screen showed the photorealistic first still (2088×1128 loaded), real progress reached 23% and the UI overlays rendered; after the film advanced, the caption changed to Neon Rain and loading reached 100% / Ready. One 404 (no favicon) and SwiftShader ReadPixels warnings appeared in the console; no film asset or script errors occurred. Preview image: `docs/cinematic/loading-film-preview.jpg`.

Not run in this pass:

- Full Chromium smoke (`tools/smoke-cybercab.cjs` / `tools/smoke-loading.cjs`). The last recorded browser smoke runs were on earlier integration branches before the merge (see `CHANGELOG.md` and the module docs); `tools/smoke.cjs` supports deterministic real-frame pumping (`SMOKE_NATIVE_RAF=1` uses native RAF).
- Full Chromium smoke suite (`tools/smoke-cybercab.cjs`).
- Real-GPU visual review, before/after screenshots on hardware and frame-time/memory profiling. CI and earlier checks used SwiftShader software WebGL.
- Real-time 60 fps motion review of the loading film on a hardware GPU; the browser preview ran under software WebGL.

## Known limitations and open work

- The active Rapier vehicle controller is not a full port of the Cybercab 120 Hz four-wheel model: nonlinear tyre curves, load transfer, anti-roll bars, bump stops, full powertrain and steering calibration remain open. Per-axle source spring/damper data is mapped with an explicit calibration.
- Source world parity is partial: the joined Bayside/Vice Coast runtime keeps the Bayside/Vice Coast graph and uses extracted Cybercab stops, curbs, signals and prop data, but the full 27-road/79-district/79-intersection source layout, all building archetypes and all source interiors are not yet reproduced one-for-one.
- Physical pickup-bay markings, shelters/awnings and final art passes remain open. All 382 source interior blueprints are not rendered; six venues are walkable.
- Real-GPU visual quality, performance, mobile review, audio mix and human visual inspection remain open.
- The loading film uses four still photographs with digital camera drift, not live 3D or video streams; its loop is 26 seconds and its source frames are 2088×1128.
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
