# Changelog

> Historical entries below 0.9.9 describe earlier states or parallel branches that existed when they were written. Those branches are merged into `main` or retired; see `CURRENT_STATE.md` and `DECISIONS.md` for the current state. Branch names, preview URLs and "main untouched" statements in older entries are historical records only.

## [0.9.9] - 2027-01-02 (main – staged camera cuts in the Curb Pickup loading scene)

### Changed
- `src/loading/scenes3d/cybercabPickup.js`: the Curb Pickup camera now cuts in three stages on top of the front-left quarter view: a closer camera on the same side of the street while the rider climbs in (`0.61 <= p < 0.745`), a centred cabin camera aimed through the windscreen with the dash screen slightly visible once the door starts closing (`0.745 <= p < 0.84`), and a fixed road camera behind the car as it drives away (`p >= 0.84`). The thresholds follow the existing animation; all action beats are unchanged.

### Verification
- `npm test`: **233/233 passed** across 40 files; `npm run build`: passed on `c9207a0` (`filmCinematicPlayer` 73.48 kB / 27.76 kB gzip, separate `GLTFLoader` chunk 52.22 kB / 15.18 kB gzip).
- Browser: seek frames at progress 0.65, 0.76 and 0.9 confirmed the side camera, the cabin view through the windscreen with the dash screen visible and the fixed road camera. Full Chromium smoke, real-GPU 60 fps review, browser loading completion/disposal and physical phone review remain open.

## [0.9.8] - 2027-01-02 (main – front-left-quarter camera for the Curb Pickup loading scene)

### Changed
- `src/loading/scenes3d/cybercabPickup.js`: the Curb Pickup camera moves further down the near pavement on the opposite side of the street (`base ≈ [25.2, 2.85, 6.95]`, `target ≈ [-0.5, 2.2, -4.3]`, FOV 12 long lens, light drift) and looks back at the in-game gold Cybercab from its front-left quarter, so the front face reads slightly wider on screen than the receding side (about 11% wider in the test projection).
- `src/loading/scenes3d/kit.js`: `frameCamera` gains a `dolly` option that scales the camera straight back along its view line on narrow/portrait screens; Curb Pickup uses `dolly: true` so portrait framing keeps the angle. Existing scenes keep their old pull-back.
- Curb Pickup street set extended to the left for the new sight line: six more hotel façades (x ≈ -15.3 to -42.8), four more lamp posts (halo-only without a PointLight, keeping 8 lights) plus the two existing extra ones, three more palms, 140 m road/sidewalks/rails, a 96 m parking line, 22 lane dashes per line, 22 wet-road reflection strips and a ground plaza behind the near pavement for the portrait dolly. The BAYSIDE sign moves to the hotel at x = -15.3, y = 4.2.
- `tests/film-loading.test.mjs`: camera assertions now require a diagonal front-left-quarter view from across the street, a camera ahead of the car's nose and a projected front face at least 5% wider than the side; the FOV test accepts 10–60.

### Verification
- `npm test`: **233/233 passed** across 40 files (including the 6 updated film tests); `npm run build`: passed on `2492336` (`filmCinematicPlayer` 73.18 kB / 27.66 kB gzip, separate `GLTFLoader` chunk 52.22 kB / 15.18 kB gzip).
- Browser: a real loading-screen probe rendered Curb Pickup at 15% (“Core engine and interface”), the Cybercab GLB loaded with HTTP 200, with no console errors/warnings and no failed requests; requestAnimationFrame was slowed in the probe so the cloud browser stayed responsive under software rendering. Its 1024×693 capture refreshed `docs/cinematic/loading-film-preview.jpg`. Temporary seek and overlay-layout pages (removed) confirmed 609 meshes / 8 lights, the front-left-quarter angle at 16:9 and under the loading overlay, arrival, phone wait, hail, roof-hinged door, climb-in, seated pose, door close, departure and the dolly-back portrait view (324×576). Full Chromium smoke, real-GPU 60 fps review, browser loading completion/disposal and physical phone review remain open.

## [0.9.7] - 2027-01-02 (main – in-game gold Cybercab and sit-in animation in the Curb Pickup loading scene)

### Added
- `src/loading/scenes3d/cybercabAsset.js`: loads `public/assets/cybercab/models/aurum_cab.glb` with `GLTFLoader` (the same gold Cybercab GLB as the in-game robotaxi), clones and normalizes it to 1.95 x 1.22 x 4.5 m, re-hinges `Door_L` on a roof-edge pivot at (0.82, 1.06, 0.78) for a gull-wing lift, keeps the four wheels separate, collects LED materials and flags material clones for a studio environment map.
- Curb Pickup across-the-street staging: camera on the near pavement (z > 8, FOV 34) watching the far lane and far pavement with hotel towers, a BAYSIDE sign, lamps, palms and wet-road reflections; the primitive car remains as a fallback until the GLB is ready or if loading fails.
- `kit.js` knee joints (`kneeL`/`kneeR`), `setLeg(rig, side, { forward, bend, out })`, knee bend in `poseWalk` and named rig parts (`person-body`, `person-head`, `person-armL/R`, `person-legL/R`, `person-kneeL/R`).
- Rider acting: waits with a phone, hails with a raised arm, walks around the nose of the car to the camera-side door, turns to the car, climbs in with folded knees and a ducked head, tucks the feet into the footwell (`forward 1.45`, `bend 2.8`, `SEATED_SCALE 0.74`, `SEATED_Y -0.24`), stays visible while seated, glances toward the camera, the wing door closes and the car leaves to the right.

### Changed
- `filmCinematicPlayer.js`: `loadCybercabTemplate()` starts with the film; `attachCybercab`/`hasInGameCybercab` wiring on scene switch; a `PMREMGenerator` studio environment (`createEnvironment()`, `applyEnvironment(scene)`) is applied only to Cybercab material clones (`material.userData.filmEnvironment`), keeping the street dark; `diagnostics().assets.cybercab` (`in-game-cybercab` or `fallback`) and per-scene `cybercab` status; environment target disposal.
- Curb Pickup's reduced-motion frame is now 0.72 (seated rider with the door open); the film caption mentions hailing the gold Cybercab across the street; refreshed `docs/cinematic/loading-film-preview.jpg` with a real loading-screen capture at 8% Curb Pickup.

### Verification
- `npm test`: **233/233 passed** across 40 files (6 tests in `tests/film-loading.test.mjs`, including the new in-game Cybercab/knee/sit-in/across-street test; the primitive-only check now permits exactly the one `aurum_cab.glb` reference and keeps excluding image, video and other model files); `npm run build`: passed on `469bca9` (`filmCinematicPlayer` 72.26 kB / 27.41 kB gzip, separate `GLTFLoader` chunk 52.22 kB / 15.18 kB gzip).
- Browser: dev-server loading screen showed Curb Pickup at 8%, the Cybercab GLB loaded with HTTP 200, and the caption advanced to Jewelry Heist at 25–33% with no console errors or warnings in short probes; a temporary seek page (removed) confirmed `assets.cybercab: 'in-game-cybercab'`, 408 meshes / 8 lights in Curb Pickup, the roof-hinged door, the animated climb-in and seated pose, shoe heights staying above the car trim when seated, and no regression in Jewelry Heist or Afternoon at the Pond. The cloud browser slowed down once the software-rendered game scene started, so loading completion and player disposal were not observed. Full Chromium smoke, real-GPU 60 fps review, physical phone check and real low-end laptop measurements remain open.

## [0.9.6] - 2027-01-02 (main – live 3D Three.js story loading film)

### Added
- `src/loading/scenes3d/kit.js`: 3D scene-building kit with Three.js primitives (boxes, rounded boxes, spheres, cylinders, cones, capsules, tori, octahedra), an articulated person rig with pivoted arms/legs and heads, instanced 3D block-letter signs, a sky-gradient dome, soft radial-falloff glow billboards, blob shadows, rain lines, palm trees and a portrait-aware perspective camera framer.
- Four real 3D world builders: `cybercabPickup.js` (dusk waterfront street, neon hotel windows, pod-shaped cybercab with a gull-wing door and seats, waiting/hailing/entering rider, headlight spotlight), `jewelryGetaway.js` (JEWELERS storefront with 3D sign, lit display windows, alarm beacon, rainy street, robber with duffel bag, muscle-style getaway car, tire smoke), `parkPond.js` (sunny pond with lily pads, reeds, stones, ripples, benches, flowers, trees, an elderly couple toss looping breadcrumbs and five ducks plus three ducklings) and `casinoFloor.js` (neon casino room, hanging lamps, four themed slot machines with spinning 3D reel drums, four players, JACKPOT wall sign and topper, coin and confetti fountain, winner arms-up turn).
- `FilmCinematicPlayer` WebGL pipeline: linear HDR render targets (half-float when available, 2× MSAA), a fullscreen composite shader with smoothstep crossfades, ACES tone mapping, sRGB conversion and vignette; 24 fps pacing, camera drift, reduced-motion static poses, capped DPR/pixels, context-loss handling, diagnostics and full GPU/geometry/material disposal.

### Changed
- Replaced the 2D canvas scenes and removed `src/loading/scenes/` (sceneKit and four canvas drawers). The film remains asset-free: no image, photo, still, video, font or audio file is loaded.
- `src/main.js` loads the 3D film player on demand so the entry chunk stays small; film player builds as its own `filmCinematicPlayer` chunk beside the shared Three.js chunk.
- Updated loading copy to “Live 3D code film · Color · 24 FPS” and “LIVE 3D · BUILT IN CODE”; `loadingScreen.js` and `main.js` fallback text refer to the 3D film; refreshed `docs/cinematic/loading-film-preview.jpg` with a real screenshot of the 3D loading screen.

### Verification
- `npm test`: **232/232 passed** across 40 files (5 rewritten film tests cover Three.js scene builders, perspective cameras, moving geometry/camera across progress values, portrait framing, primitive-only/no-media checks, removed 2D scenes and stills, timeline continuity, and WebGL player wiring); `npm run build`: passed on `cf35213`.
- Browser dev-server preview: WebGL 3D loading screen rendered with `webgl-3d`, half-float targets, 2 MSAA, Curb Pickup scene and labels at 8–16%; caption advanced to Afternoon at the Pond at 93% loading; no console errors or warnings. All four 3D scenes and key beats were inspected via a temporary seek page (removed before commit). Full Chromium smoke, real-GPU 60 fps review, loading completion/disposal in the browser, physical phone check and real low-end laptop measurements remain open.

## [0.9.5] - 2027-01-02 (main – fully code-drawn animated story loading film)

### Added
- `src/loading/filmScenes.js`, `src/loading/scenes/sceneKit.js` and four scene modules (`cybercabPickup.js`, `jewelryGetaway.js`, `parkPond.js`, `casinoFloor.js`) that draw the loading film live on a 1920×1080 canvas.
- Four story scenes: **Curb Pickup** (rider waits, hails an arriving cybercab, door opens, rider enters), **Jewelry Heist** (robber bursts out of a jeweller with a duffel bag, getaway car pulls up, he grabs the open door and the car speeds off), **Afternoon at the Pond** (elderly couple tosses breadcrumbs to ducks and ducklings in a park pond) and **Casino Lights** (four players at different slot machines; one hits 7-7-7 JACKPOT with coins, confetti and raised arms).
- Shared timeline with 9-second scenes, 1.5-second crossfades and a 36-second loop; two stacked canvas layers, timeline-driven camera drift, per-scene reduced-motion static frames, capped pixel budget/DPR, resize and visibility handling, diagnostics and full disposal; CSS gradient fallback without canvas.

### Changed
- Removed the photorealistic JPEG loading stills (`public/assets/cinematic/film/`), their hero preload and image poster fallback. The player now loads zero media files and uses no image assets.
- `index.html` and `src/main.js` copy now describes the live code film (`Curb Pickup` default caption, “Live code film” format label); `loadingScreen.js` fallback uses the CSS backdrop.
- Updated `docs/cinematic/loading-film-preview.jpg` to a screenshot of the new live loading screen; docs revision advanced to 0.9.5.

### Verification
- `npm test`: **232/232 passed** across 40 files (5 code-drawn film tests covering scene definitions, mock-canvas drawing at six moments per scene, no-media checks, removed stills folder, timeline/crossfades and wiring); `npm run build`: passed on `a658f9e`.
- Browser dev-server preview: live canvas loading screen rendered at 51% progress with the film scene, caption **Curb Pickup** and progress UI; console had no entries. All four scenes and key action moments were reviewed in a temporary local canvas inspection page (removed before commit). Full Chromium smoke, real-GPU 60 fps review, real phone-device check and real low-end laptop measurements remain open.

## [0.9.4] - 2027-01-02 (main – merge startup/adaptive rendering pass with photorealistic loading film)

### Added
- `src/game/render/performanceScaling.js`: hysteretic adaptive internal render resolution driven by whole-frame timing; restores resolution gradually and never turns off high-tier AO, bloom, reflections, weather, shadows or PBR materials.
- `tests/performance-scaling.test.mjs` (5 tests), `tests/startup-performance.test.mjs` (9 tests) and `docs/performance/STARTUP_AND_ADAPTIVE_RESOLUTION.md` (from `e57d6f0`).

### Changed
- Startup terrain uses the normal streaming budget instead of one synchronous high-detail burst; Vice Coast GLB decode concurrency is bounded to 1–3 workers with yields between models; archived cinematic videos request metadata first instead of eagerly preloading full clips.
- Hidden browser tabs skip per-frame simulation/presentation updates; pedestrian hot-loop range checks reuse scratch objects.
- `e57d6f0` merged with the photorealistic loading film (`1ed2fbe`) in merge commit `e14abe1`; docs revision advanced to 0.9.4.

### Verification
- Merged `main` at `e14abe1`: `npm test` **231/231 passed** across 40 files; `npm run build`: passed.
- Browser loading preview recorded on `1ed2fbe` remains applicable (film code unchanged by the merge): photorealistic first still at 2088×1128, caption advanced to Neon Rain, Ready reached. Full Chromium smoke, real-GPU motion review and real low-end laptop frame-time/GPU-time/memory measurements remain open.

## [0.9.3] - 2027-01-02 (main – photorealistic loading film)

### Added
- Four original photorealistic film stills in `public/assets/cinematic/film/` at 2088×1128 JPEG: Coastline at Golden Hour, Neon Rain, Marina at Magic Hour and Chasing the Sun; provenance recorded in `public/assets/cinematic/LICENSES.md`.
- `src/loading/filmTimeline.js` and `filmCinematicPlayer.js`: 6.5-second scenes, 1.6-second crossfade, seamless 26-second loop, two stacked image layers, timeline-driven camera drift/zoom that continues across the cut, `prefers-reduced-motion` static framing, error fallback, diagnostics and full disposal.
- Film loading UI: scene title and caption, film-grain/vignette/letterbox treatment, gold progress styling, critical inline styles in `index.html` and a preload for the first still to avoid a white flash.
- `tests/film-loading.test.mjs` (4 tests) and browser preview shot `docs/cinematic/loading-film-preview.jpg`.

### Changed
- `src/main.js` now starts `startFilmCinematic`; `loadingScreen.js` shows the active film title/caption and uses the first photorealistic still as its poster fallback.
- The original seven-scene Blender-rendered loading videos and their player (`videoCinematicPlayer.js`, `cinematicTimeline.js`) remain in the repository as archived original sequences; they are no longer the active startup visual.

### Verification
- On `1ed2fbe`: `npm test`: **217/217 passed** across 38 files; `npm run build`: passed. Superseded for current totals by the merged 0.9.4 entry above.
- Browser dev-server preview: first film still loaded at 2088×1128 and rendered with the film UI at 23% progress; caption advanced to Neon Rain and loading reached 100% / Ready. One favicon 404 and SwiftShader ReadPixels warnings appeared; no film errors. Full smoke suite (`tools/smoke-cybercab.cjs`) and real-GPU motion review were not run in this pass.

## [0.9.2] - 2027-01-02 (main – consolidated unified runtime and repository cleanup)

### Integrated
- Merged `integration/bayside-cohesive` (tip `541b2b3`) into `main` (merge commits `6a1322d`, `3d2b349`; cleanup commit `5c6e168`; verified code commit `cdf9587`).
- CityPulse shared city state drives time/weather conditions, pedestrian activity, street lights, ride pricing, yielding sirens and hotel concierge tips (`src/game/city/cityPulse.js`).
- Selectable Robotaxi fleet: two-seat Cybercab (0.9 fare multiplier) and four-seat Bayside Pod (1.0 multiplier) with capacities, wait estimates and booking quotes (`src/game/robotaxi/fleet.js`); stable fare quotes and concierge tips from the follow-up fixes.
- Six walkable venues (hotel lobby, nightclub, boutique, diner, garage, arcade) from Module 9 on the Module 8 baseline.
- Cinematic loading with seven original Blender-rendered scenes (MP4, WebM, JPG posters) and the progressive loader/loading bus/loading screen (`src/loading/`). This supersedes the earlier real-time Three.js loading scenes.
- Graphics stack on `main`: terrain Phase 1, Module 1 god rays, Module 2 reflections, Module 3 HDRI sky, Module 4 cascaded shadows, Module 5 GTAO (including the horizon initialisation fix from commit `2871720`), Module 6 PBR materials, Module 8 vegetation, Module 13 dynamic weather and Module 15 streetscape.
- Documentation refreshed for the consolidated state (`README`, `CURRENT_STATE`, `TASKS`, `SPEC`, `ARCHITECTURE`, `AGENTS`, integration matrix, graphics notes and visual target).

### Changed
- `main` is the only active integration line; older branch references in docs are marked historical.
- `GTAO` investigation updated: the `vec2(cosH0, -cosH0)` fix is applied on `main`; the earlier real-time loading design is recorded as historical in DEC-028 and superseded by DEC-031.
- Decisions added: DEC-031 (rendered cinematic loading), DEC-032 (consolidation and branch rules), DEC-033 (CityPulse and Robotaxi fleet), DEC-034 (GTAO fix), DEC-035 (single startup asset preload).

### Removed
- `module9-complete.zip` (commit `e9c5b00`): superseded by six-venue interiors in `src/game/interiors/`.
- Duplicate root `samenhang-bestanden.zip` (commit `5c6e168`): identical copy retained at `archive/integration-inputs/samenhang-bestanden-latest.zip`.
- 33 merged or superseded remote branches after triple checks; 6 open pull requests closed automatically, now 0 open. Retained unique branches: `agent/freebuff-world-graphics`, `graphics/module-7-volumetrics`, `graphics/module-12-roads`.

### Fixed
- Startup asset loading no longer duplicates the model-pack and Vice Coast preloads (`cdf9587`); added `tests/startup-single-preload.test.mjs`.

### Verification
- On `main` at `cdf9587`: `npm test` passed **213/213** tests across 37 files; `npm run build` passed.
- Fresh full browser smoke on consolidated `main` was not run in this pass. Earlier software-WebGL smoke evidence from merged/retired branches is recorded in the entries below; real-GPU review and frame-time profiling remain open.

## [0.9.1] - 2027-01-02 (graphics/aaa-development – Graphics Module 2: reflection fixes)

### Changed
- The wet-road mirror follows flat raised roads instead of working only at street level.
- The reflection probe uses the widest shadow cascade, so its shadows do not depend on the probe's view depth.

### Verification
- `npm run build` passed; `npm test` passed 142/142 (7 new in `tests/reflections.test.mjs`).
- SwiftShader browser check: no console errors in rain on low/medium/high and in clear weather on high.
- Not checked: real GPU, performance, artefacts in motion.

## [0.9.0] - 2027-01-01 (graphics/loading-streaming-system)

### Added
- Independent six-scene real-time Three.js cinematic player with original procedural island, city, waterfront, night and street-life compositions, animated cameras/objects, crossfades and seamless looping. No gameplay screenshots or copied video/assets.
- Loading UI with BAYSIDE branding, gold accents, real percentage/phase text, WebGL fallback and retry. Cinematic renderer, textures, instances, render targets, listeners and context are disposed on completion.
- `src/loading/progressive.js`: dependency-ordered dynamic imports for core, assets, world, render, actors and gameplay, with retries, real loaded-count progress and event-loop yields. `Game.js` exports `gameReady` and reports staged `Game.start()` milestones; a debug `present()` hook supports deterministic presentation smoke tests.
- `tests/loading-streaming.test.mjs` and `tools/smoke-loading.cjs`.

### Changed
- `src/main.js`, `index.html`, `src/styles/loading.css`: cinematic/loading bootstrap without changing the existing start menu or gameplay systems.
- `src/game/game/Game.js`: heavy static imports moved into the staged loader; initialization order and gameplay methods are preserved. The production entry is approximately 4–5 kB and the Game chunk 74.4 kB instead of one 2.76 MB Game chunk.
- Documentation: DEC-028, CURRENT_STATE, TASKS and this entry.

### Verification
- `npm test`: 135/135 passed; `npm run typecheck`: passed; `npm run build`: passed.
- Startup smoke and `node tools/smoke-loading.cjs`: `ready: true`, `errors: []`; loading overlay/cinematic cleanup, assets, driving, phone, walk, autopilot, Robotaxi dispatch, day/night and rain verified.
- All six cinematic scenes and crossfade rendered without browser errors; cleanup reported `disposed: true`. Final CDP screenshots were captured and visually inspected. WebGL-disabled fallback/retry, save/load (`12345` after reload), garage, vehicle entry/exit and Reality View also passed.

### Limitations
- No real-GPU/mobile visual or frame-time measurement. Playwright page screenshots can time out under SwiftShader; the existing `tools/smoke-play.cjs` stopped at its screenshot after successful driving. The full `tools/smoke-cybercab.cjs` suite was not rerun as one suite in this workspace. No prerecorded WebM/MP4 was supplied; the independent real-time renderer is the implemented fallback allowed by the request. `main`, production and the fixed preview alias were not changed.

## [0.9.1] - 2026-12-31 (graphics/module-15-gameplay-qa – Gameplay verification)

### Changed
- `tools/smoke.cjs`: optional deterministic RAF queue for smoke scripts that opt in; initialization polling no longer depends on native RAF.
- `tools/smoke-cybercab.cjs`: real `Game.frame` presentation pumps replace racy headless RAF waits without removing assertions; medium/high pass-order expectations now include Module 1 god rays before AO.
- `tools/smoke-streetscape.cjs`: interval initialization, explicit clearance/LOD checks and presentation-prime day/night snapshots.

### Verification
- Full `tools/smoke-cybercab.cjs`: exit 0, `ready: true`, `errors: []`; vehicle transitions, steering, driving, autopilot, Robotaxi, traffic, weather, interiors, day/night and quality checks passed.
- Targeted `tools/smoke-streetscape.cjs`: exit 0; 5,658 placements, 142 draw calls, 80,072 visible triangles, 43 collision proxies; clearance passed and browser LOD changed from 6/2 near chunks to 0/0 far chunks and back to 6/2.
- `npm test`: **140/140 passed**; `npm run build`: passed (92 modules).
- Native SwiftShader RAF and first-render performance remain documented limitations. No Kilo-owned files, `main`, production or preview alias were changed.

## [0.9.0] - 2026-12-31 (graphics/module-15-streetscape-detail – Graphics Module 15: AAA streetscape)

### Added
- `src/game/world/streetscapeModel.js`: deterministic seeded placement, district profiles, road sampling, clearance validation and spatial LOD radii.
- `src/game/world/streetscape.js`: real 3D curbs/gutters, asphalt repairs, manholes/drains/inspection covers, markings and roundabout zebra geometry; benches, bins, traffic/street signs, bus shelters, bike racks, utility cabinets, lamps, bollards and barriers using instanced primitives and spatial base/detail chunks.
- `tests/streetscape.test.mjs` (10 tests) and `tools/smoke-streetscape.cjs` for deterministic placement, geometry, clearance, quality, PBR and browser diagnostics.
- `docs/graphics/STREETSCAPE.md` and DEC-028.

### Changed
- `buildWorld.js`: limited additive Module 15 integration, existing-prop avoidance and bounded street-light pool reuse; no road/lane/pedestrian graph rewrite.
- `Game.js`: passes the actual quality tier and exposes `streetscapeDiagnostics()`.
- `pbrMaterials.js`: optional preservation of authored material factors and release of library-owned materials; existing defaults are unchanged.

### Verification
- `npm test`: **140/140 passed**; `npm run build`: passed (92 modules).
- Targeted Chromium/SwiftShader smoke: `ready: true`, `errors: []`; 5,658 placements, 142 draw calls, 80,072 visible triangles in the measured view, valid clearance diagnostics and representative Robotaxi/curb route checks. Day/night in-game snapshots were inspected.
- Full `tools/smoke-cybercab.cjs` did not complete: default runs timed out at the initial RAF wait and the extended timer-wrapper run was stopped without a result. Real-GPU visual/frame-time review remains open. No `main`, production website or preview-alias changes were made.

## [0.8.0] - 2026-12-31 (graphics/aaa-development – Graphics Module 2: reflections)

### Added
- `src/game/render/reflections/` (7 modules): local reflection probe (cube capture + PMREM) for glossy and metallic materials, planar sea mirror, screen-space reflections for wet ground, rain ripples and per-quality presets. Details: `docs/graphics/REFLECTIONS.md`.
- `reflectionDiagnostics()` in the debug API.

### Changed
- `weather.js`: wet surfaces take their reflections through the material's own environment lighting (Fresnel and roughness) instead of a separate mix on the final colour; the road mirror now uses the shared `PlanarMirror` with mipmaps.
- `water.js`: the sea can sample a planar mirror (high quality).
- `Game.js`: the main view is drawn through `renderWorld`, which runs the reflection passes.

### Verification
- On the base before Modules 4–6 (`69eb30f`): `npm run build` passed (78 modules), `npm test` passed 95/95 (existing tests only; none covers the new code).
- Combined with Modules 1 and 4–6: **not built and not tested**.
- Not tested: no new tests, no browser run or shader compile, no visual check, no performance measurement (testing stopped at the owner's request).

## [0.7.4] - 2026-12-31 (graphics/aaa-development – Graphics Module 1: god rays and sun shafts)

### Added
- `src/game/render/godRayModel.js` and `godRays.js`: depth-occluded screen-space radial scattering plus a half-resolution volume march through the cascaded sun shadows; strength follows sun height, cloud, mist, rain and indoor state.
- "Light shafts" setting (Off / Low / High, saved; also in the phone settings) and `godRayDiagnostics()`; `tests/god-rays.test.mjs`; `docs/graphics/GOD_RAYS.md`.

### Changed
- `postprocessing.js`: pass installed after the scene pass on Medium/High, composite in the output shader before tone mapping; painted sky bands remain only as fallback (`uSkyShafts` in `dayNight.js`).
- `Game.js`, `menus.js`, `layout.js`, `save.js`: setting and per-frame update.

### Verification
- `npm test` 130/130, `npm run build` OK, headless Chromium (SwiftShader) shader check without errors. No real-GPU visual or performance test.

## [0.9.0] - 2027-01-01 (integrations/module-13-weather - Module 13: dynamic weather & atmosphere)

- Six weather types with staged transitions and a dynamic mode; gusting wind; rain streaks and splashes; wet surfaces with puddles and drying; wind-driven clouds, sky glow, fog (ambient occlusion now fades inside it), ocean rain rings, weather audio; Low-Ultra quality setting.
- Base: `integrations/module-9-on-module-8` @ `a92124e`. Details and limits: `docs/graphics/WEATHER.md`.

## [0.8.0] - 2026-12-31 (graphics/module-8-vegetation - Graphics Module 8: vegetation & foliage)

- New module `src/game/render/vegetation/`: five tree species with three LOD tiers, hedges, shrubs, streamed grass and undergrowth, weather-driven wind, translucency, collider/road/paving exclusion.
- Replaces the card-based oak, pine and bush meshes; positions and colliders are unchanged. Palms sway with the same wind.
- Details and limits: `docs/graphics/VEGETATION.md`.

## [0.7.3] - 2026-12-30 (graphics/aaa-development – Graphics Module 6: advanced PBR materials)

### Added
- **Procedural PBR texture synthesizer:** `src/game/render/pbrTextures.js` (new, pure JS, no DOM/assets) generates deterministic, exactly tileable RGBA8 `DataTexture` sets from periodic value noise, fBm, ridged noise and analytical running-bond/joint/plank patterns. 21 texture families cover asphalt (grain, wear, cracks, repair patches), concrete (pores, form seams, stains), pavers, stucco/plaster, roof tiles, brick, stone, brushed metal, painted metal, rust, wood, bark, foliage, rock, rubber, leather, fabric, ceramic tile, sand, gravel and car-paint clearcoat orange peel. Maps: albedo (sRGB only), normal/roughness/metalness (linear `NoColorSpace`), with `RepeatWrapping`, full mipmaps, linear filters and tier anisotropy 4/8/16. Deterministic seeds per type; no `Math.random()`.
- **Central PBR material library:** `src/game/render/pbrMaterials.js` (new) exports `PbrMaterialLibrary`, the shared `pbrLibrary` singleton, `PBR_PRESETS` (34 surface presets including colour variants for wood, metal, paint and plastic), `PBR_FINISHES` (gloss/metallic/matte/pearl) and `PBR_QUALITY` (low 128 px / 4x, medium 256 px / 8x, high 512 px / 16x). `get()` creates cached library-owned standard/physical materials; `enhance()` adds generated maps/factors to existing materials in place while preserving authored `map`, `emissiveMap`, vertex colours, alpha and custom shader hooks. Texture sets are shared across presets and colour variants; materials are cached without duplicate entries for display names.
- **Resource management:** `setQuality()` re-points every registered material to the new tier and disposes the previous tier's texture sets immediately; `dispose()` releases all cached textures and library-owned materials; `diagnostics()` reports tier, set/texture counts, mip-inclusive texture bytes/MB, created/enhanced material counts, presets and types in use.
- **Vehicle paint factory:** `createCarPaint(color, finish)` builds the existing clearcoat/sheen/iridescence finishes through the library with subtle orange-peel clearcoat normal and roughness maps. Wheel finishes, leather seats/gloves and fabric sleeves use library variants (wheel and underside material clones removed).
- **Tests/smoke:** `tests/pbr-materials.test.mjs` (7 tests) covers determinism, tileability, colour spaces, filters/mipmaps/anisotropy, all texture families, preset/material properties, caching/colour variants, enhance preservation, quality switching, disposal/reuse and source integration. `tools/smoke-cybercab.cjs` reads `surfaceMaterialDiagnostics().pbr` and `pbrDiagnostics()` per tier and asserts presets in use, linear normal data, 128/256/512 sizes, 4/8/16 anisotropy, growing texture memory and re-applied 512 px maps on high.

### Changed
- `src/game/world/buildWorld.js`: Bayside kit materials enhanced with generated maps (road/asphalt/paver/concrete roughness with grain/joints/cracks/patches while keeping photo/canvas normals and albedo; `classic`/`plain` stucco, `modern` facade panel, `roof` roof tile, `metal` brushed steel); palm/oak trunks get bark; palm/oak leaves, pine and bushes get foliage; rocks get rock relief. Legacy roughness-map lines and normal-scale contract remain in place for existing tests.
- `src/game/world/viceCity.js`: walls get stucco normal/roughness (day/night window atlas untouched), trim gets stone detail, instanced terrace furniture gets painted plastic detail.
- `src/game/world/viceInteriors.js`: floor ceramic tile, walls/ceiling plaster, brass trim brushed metal, wood grain, dark furniture plastic, velvet/rug weave and leaf detail added in place.
- `src/game/world/viceMarina.js`: local materials replaced by shared library materials: timber/plank/dark wood/deck with wood grain, weathered rusted steel, chrome, clearcoated hull/cabin paint, physical glass and painted plastic buoys (emissive boat light kept).
- `src/game/vehicles/carVisual.js`: paint goes through `createCarPaint`, trim/tyres/calipers/leather/fabric/wheels use the library; shared `n9` black trim is double-sided instead of cloned.
- `src/game/game/Game.js`: `pbrLibrary.setQuality(save.settings.quality)` before world build and in `applySettings({ quality })`; new `pbrDiagnostics()`; `surfaceMaterialDiagnostics()` adds `normalColorSpace`, roughness/normal sizes and repeats, `pbrPreset`, `pbrQuality` and a `pbr` summary block while keeping all existing fields.
- `src/game/world/terrain.js`, the terrain shader and all LOD systems are intentionally untouched. Module 2 remains analysis-only; no conflicting files changed.
- Docs: new `docs/graphics/PBR_MATERIALS.md`, DEC-025, this entry, `CURRENT_STATE.md`, `TASKS.md`.

### Verification
- `npm test`: **117/117 passed** (110 existing + 7 new tests in `tests/pbr-materials.test.mjs`).
- `npm run build`: passed (80 modules; +2 new modules).
- Browser smoke (`SMOKE_SCRIPT=tools/smoke-cybercab.cjs`, built `dist/`, Chrome Headless Shell 145, **SwiftShader software WebGL**, 320×180 viewport): passed with `ready: true` and `errors: []` (exit 0), about 20 minutes wall time under SwiftShader (part of it while a leftover debug browser was still running). Module 6 assertions verified linear normal/roughness data, presets in use (asphalt, stucco, roofTile, brushedSteel, bark, foliage, wood, glass, carPaint), ≥20 enhanced and >0 created materials, tier sizes 128/256/512 px with anisotropy 4/8/16, strictly increasing texture memory, ≥10 cached texture sets per tier and re-applied 512 px roughness maps on high; all existing gameplay, sky, shadow, contact-shadow, AO, garage, interior, traffic and performance checks passed. A separate debug run on the same build measured the smoke scene's library at 18 texture sets: 3.50 MB (low), 14.00 MB (medium), 56.00 MB (high).
- Node measurements (all 34 presets requested, 21 texture sets / 51 textures, RGBA8 with 4/3 mip estimate): low 128 px = 4.25 MB (~1.1 s synthesis), medium 256 px = 17.00 MB (~1.7 s), high 512 px = 68.00 MB (~5.3 s). Startup only builds the types the game's materials request; the previous tier's sets are disposed on switch. These are CPU synthesis/byte estimates, not GPU frame time.
- Not verified: real-GPU visual quality, before/after screenshots and hardware frame time. SwiftShader confirms shader compilation, console cleanliness, material wiring and data/tier behaviour only. No `aoMap` channel is attached (world geometry lacks `uv1`; GTAO/contact decals cover AO). Triplanar stays terrain-only. Module 2 remains analysis-only. `main` and production are untouched.

## [0.7.2] - 2026-12-30 (graphics/aaa-development – Graphics Module 5: advanced ambient occlusion)

### Added
- **Ground Truth Ambient Occlusion (GTAO):** `src/game/render/ambientOcclusion.js` (new) adds an `AmbientOcclusionPass` that replaces the old half-resolution depth-only AO hook. It implements horizon-based slice integration with a closed-form cosine integral (Activision GTAO, Eq. 7), quadratic ray stepping, per-axis best-neighbour normal reconstruction from scene depth (no extra geometry pass), thickness rejection against halos, an 8-tap depth-aware bilateral denoise, depth-aware bilinear upsampling/composite and a distance fade (`maxDistance`). AO is blended as `mix(1.0, ao, intensity * farFade)` and multiplied into the scene colour, so it never darkens the whole scene or the sky.
- **Quality presets (`src/game/render/aoModel.js`, new, pure JS):** low = 0.5 resolution scale, 2 directions × 4 steps (8 ray samples), radius 0.55 m, thickness 1.0 m, intensity 0.65, 1 denoise pass, fade 42–70 m; medium = 0.75, 3 × 5 (15), 0.85 m, 1.6 m, 0.8, 1 pass, 66–110 m; high = 1.0 (full), 4 × 6 (24), 1.2 m, 2.2 m, 0.9, 2 denoise passes, 90–150 m. Loop bounds are compile-time constants and tiers change uniforms only, so switching quality does not recompile the AO shader.
- **Tests and smoke:** `tests/ambient-occlusion.test.mjs` (5 tests) covers preset scaling, target resolution/memory, depth-edge weights, pass configuration/resize/dispose, shader content and post-chain wiring. `tools/smoke-cybercab.cjs` renders a frame per tier and asserts AO settings, pass order, resolution/memory scaling and executed AO passes; it also preserves all Module 1-4 checks.

### Changed
- `src/game/render/postprocessing.js`: the composer is now used on low/medium/high so AO can run on every tier. Pass order is scene → AO → (high only: bloom) → output, so AO runs before bloom and tone mapping. Both ping-pong composer targets receive a `DepthTexture` (the scene pass alternates targets), `EffectComposer.dispose()` disposes all passes and depth textures, and `aoDiagnostics()` reports AO settings/state. Low/medium keep MSAA 2/4 and skip bloom; high keeps MSAA 4 + bloom.
- `src/game/game/visualExtras.js`: removed the old `softAO`/`tAO`/`uAoTexel` half-resolution AO pass insertion and its AO render target/depth texture hook. `__bsGfx()` now only appends the existing contrast/saturation/vignette grade to the output shader (idempotent via `BAYSIDE_OUTPUT_GRADE`).
- `src/game/game/Game.js`: `aoDiagnostics()` and `renderFrame()` debug APIs; `skyDiagnostics().ao` embeds AO diagnostics.
- `src/game/ui/menus.js`: quality labels now read "Low (fast shadows) · light AO", "Medium (cascaded shadows) · AO" and "High (full shadows and bloom) · full AO" (old prefixes preserved).
- Docs: new `docs/graphics/AMBIENT_OCCLUSION.md`, DEC-024, this entry, `CURRENT_STATE.md`, `TASKS.md`; `docs/graphics/REFLECTIONS.md` post-chain note updated.

### Verification
- `npm test`: **110/110 passed** (105 existing + 5 new tests in `tests/ambient-occlusion.test.mjs`).
- `npm run build`: passed (78 modules).
- Headless Chromium smoke (`SMOKE_SCRIPT=tools/smoke-cybercab.cjs`, built `dist/`, Chrome Headless Shell 145, **SwiftShader software WebGL**, 320×180 viewport, about 12 minutes wall time): passed with `ready: true` and `errors: []`. Module 5 assertions rendered one frame per tier and verified: low 160×90 AO target, 8 samples (2×4), radius 0.55, 1 denoise pass, order `scene → ao → output`; medium 240×135, 15 samples (3×5), radius 0.85, order `scene → ao → output`; high 320×180 (full resolution), 24 samples (4×6), radius 1.2, 2 denoise passes, order `scene → ao → bloom → output`; AO resolution and target memory increase monotonically; every tier executed its AO pass (renders ≥ 1) with no shader or console errors. All existing gameplay, sky, shadow, contact-shadow, garage, interior, traffic and performance checks passed. The ~12 minutes is a software-rendering suite time, not a GPU frame time.
- Not verified: real-GPU visual quality, before/after screenshots, real-GPU frame time, and visual review of AO on Low/Medium/High and at interior/garage viewpoints on hardware. The auxiliary phone thumbnail captures (`RealityView.refreshFeed/refreshStudio` and `Game.carPicture()`) call `WebGLRenderer.render()` directly and bypass the post chain, so they do not receive screen-space GTAO. Module 2 remains analysis-only. `main` and production are untouched. VIS-001 remains IN PROGRESS pending real-GPU review.

## [0.7.1] - 2026-12-30 (graphics/aaa-development – Graphics Module 4: advanced shadows)

### Added
- **Cascaded sunlight shadows (CSM):** `src/game/render/cascadeShadow.js` (new) implements a configurable `CascadeShadow extends LightShadow` (adapted from the Three.js r188 `SunLightShadow` addon): up to 3 cascades in a fixed atlas, practical split ranges with a 10% fade band between cascades, frustum fitting in light space, texel snapping and skipping of unused cascade slots. `src/game/render/shadows.js` (new) wraps a Three.js r188 `SunLight` with that shadow and expands `ShaderChunk.shadowmap_pars_fragment` from `SUN_LIGHT_CASCADES 2` to `MAX_CASCADES = 3` once at module load, so one shader layout serves every quality tier without per-material defines or recompiles on cascade-count changes.
- **Dynamic sun and moon shadows:** `shadowModel.js` (new, pure JS) supplies presets, practical cascade splits, update cadence, `shadowLightDirection()` and `shadowIntensityFor()`. The key light follows the Module 3 sky state each frame: sun direction by day, `moonDir` at night, colour/intensity from the active key light, and shadow intensity that fades near the horizon, in overcast and at night. With no key light the shadow pass is skipped. Shadow-map updates use `shadow.autoUpdate = false` and a per-tier frame cadence (every 1/2/3 frames), bypassed by a dirty state (first frame, quality change, large light jump, recovery from a skip).
- **Contact shadows:** `src/game/render/contactShadows.js` (new) builds two deterministic pure-JS `DataTexture` decals (no DOM, no assets): a 64×64 soft radial ground texture and a 64×128 vehicle texture with a soft body falloff plus four darker tyre contact spots. Vehicle decals (child mesh `vehicleContactShadow`, plane at ground height, `depthWrite: false`, polygon offset) attach idempotently to the player car (via the existing `__bsBlob` hook), every traffic car and the Robotaxi. Instanced ground-AO batches add contact shadows under Bayside vegetation and rocks and under Vice Coast buildings, palms, street lamps, café furniture and Robotaxi pickup totems. Strength follows `contactShadowStrength(state)` (0.68 at night to 1.0 in full daylight) and tier opacity.
- **Quality presets:** low = 1 cascade, 1024 map, 65 m, `BasicShadowMap`, radius 1, every 3 frames; medium = 2 cascades, 1280, 115 m, `PCFShadowMap`, radius 2.5, every 2 frames; high = 3 cascades, 1536, 180 m, `PCFShadowMap`, radius 4, every frame. Atlas width is always `mapSize × 3`; per-tier bias/normal bias tuned against acne.
- `tests/shadows.test.mjs` (10 tests) and Module 4 assertions in `tools/smoke-cybercab.cjs`.

### Changed
- `src/game/render/dayNight.js`: owns a `ShadowSystem` instead of a `DirectionalLight`; `this.sun` is now the CSM `SunLight`; `setQuality()` applies the shadow preset; `update()` drives shadows from the sky state and focus; `diagnostics()` adds `shadowCascades`/`shadows`; `dispose()` frees shadow resources.
- `src/game/render/postprocessing.js`: `renderer.shadowMap.type = 1` (`PCFShadowMap`) instead of the deprecated `PCFSoftShadowMap` (2).
- `src/game/render/skyModel.js`: `SKY_QUALITY.shadowSize` values now 1024/1280/1536 to match the cascade map sizes.
- `src/game/game/Game.js`: Robotaxi contact shadow; `shadowDiagnostics()` debug API.
- `src/game/game/visualExtras.js`, `src/game/traffic/trafficCars.js`: `__bsBlob` delegates to the shared contact shadow; traffic cars get contact shadows.
- `src/game/world/viceCity.js`, `src/game/world/buildWorld.js`: contact-AO instanced batches; `contactDecalCount` in city diagnostics.
- `src/game/ui/menus.js`: quality labels "Low (fast shadows)", "Medium (cascaded shadows)", "High (full shadows and bloom)".
- Existing tests updated: `tests/sky-lighting.test.mjs` expects `shadowMap.type = 1` and the `ShadowSystem` wiring; `tests/sky-atmosphere.test.mjs` expects the new shadow sizes; `tools/smoke-cybercab.cjs` checks the three shadow presets, night moon direction and contact decals.
- Docs: new `docs/graphics/SHADOWS.md`, DEC-023, this entry and state/task notes.

### Verification
- `npm test`: **105/105 passed** (95 existing + 10 new tests in `tests/shadows.test.mjs`).
- `npm run build`: passed (76 modules).
- Headless Chromium smoke (`SMOKE_SCRIPT=tools/smoke-cybercab.cjs`, built `dist/`, Chrome Headless Shell 145, **SwiftShader software WebGL**, 320×180 viewport, 249 s wall time): passed with `ready: true` and `errors: []`. Module 4 assertions verified the low/medium/high presets (cascade count 1/2/3, map size 1024/1280/1536, distance 65/115/180 m, update cadence 3/2/1 frames, filter basic/pcf, renderer shadow-map type 0/1), contact decals (player + Robotaxi vehicle instances, ground instances and at least two world batches), midday `lightSource: 'sun'`, and night `lightSource: 'moon'` with the shadow direction dot > 0.99 against the moon and < -0.5 against the sun. The existing sky, weather, garage, traffic and quality checks also passed. The 249 s is a software-rendering suite time, not a GPU frame time.
- Not verified: real-GPU rendering, frame time or visual shadow quality. Contact decals are flat planes and do not bend on steep slopes; switching between low and medium/high changes the filter family and causes a one-time material update. Module 2 remains analysis-only (`docs/graphics/REFLECTIONS.md`).

## [0.7.0] - 2026-12-30 (graphics/aaa-development – Graphics Module 3: HDRI sky & atmosphere)

### Added
- **HDRI-style sky and atmosphere (`src/game/render/skyModel.js`, new):** pure-JS sky model with nine artist-graded keyframes (deep night, night, blue hour, civil twilight, horizon sun, golden hour, morning/afternoon, late morning, noon), Hermite blending by sun elevation, Kasten-Young air mass, Rayleigh/Henyey-Greenstein Mie phase functions, sun-path transmittance, twilight residual, moon colour and `FOG_DENSITY_RAIN = 0.0009`. `evaluateSky()` publishes the full per-frame state; measured **0.0035 ms per call** in Node (200,000 iterations).
- **Seven day phases** from the shared clock: sunrise, morning, midday, afternoon, sunset, blueHour, night; sun arc (east 06:00, west 18:00) and opposite moon arc.
- **Layered clouds:** high cirrus, warped cumulus/altocumulus with directional self-shadowing, and a low storm deck during overcast, each with its own projection, drift, scale and lighting. Coverage 0.34..0.96 maps to one shader threshold (0.78..0.18); clear weather leaves open blue between cumulus masses.
- **Night sky:** moon disc/halo, two small star layers with hash early-exit and cloud occlusion, soft blue moon key light.
- **Environment lighting:** PMREM captures of a dedicated sky mesh using the cheap two-sample cloud path (`uDisc = 0`, `uFlash = 0`); refresh policy by time, weather, quality and cooldown with midnight-wrap handling and disposal of the previous target.
- **Quality tiers low/medium/high** applied only through uniforms and presets (cloud layers, cumulus/cirrus/storm octaves, self-shadowing, shadow map size, PMREM cadence); the sky shader is never recompiled for a tier change.
- `tests/sky-atmosphere.test.mjs` (13 tests) and Module 3 assertions in `tools/smoke-cybercab.cjs`.

### Changed
- Rewrote `src/game/render/dayNight.js` around `skyModel.js` and a uniform-driven `DayNightSky` with `setQuality`, PMREM policy, sun/moon/hemisphere lights, view-dependent fog, `diagnostics()` and `dispose()`.
- `src/game/render/postprocessing.js`: new shared sky library `dO` (`skyAirMass`, Rayleigh/Mie phases, `skyScattering`, `skyBase`) and dome shader `fO` (sun shafts, solar disc, moon, three cloud layers, storm deck, lightning, stars, dither); `pO` re-exports `SKY_PROFILES`; OutputPass adds a final dither.
- `src/game/render/water.js`: uses the shared `dO` uniforms and `skyBase`; removed the duplicate `uniform float uNight`.
- `src/game/game/Game.js`: graphics quality drives `sky.setQuality`; `skyDiagnostics()` spreads the atmosphere state; debug `snapshot()` added and `renderSky()` now syncs weather overcast/flash.
- Aerial perspective: `scene.fog` remains `FogExp2`; fog colour equals the horizon radiance along the camera forward direction (JS mirror `horizonFogColor`) and density is bounded (clear 2.1e-4..3.4e-4, rain 9e-4 = ~18% at 500 m); lightning never bakes into fog.
- Daytime keyframes deepened and saturated before ACES (`noon` zenith `#164dab`, horizon `#89b4de`; `afternoon` zenith `#2259a8`, horizon `#a2c7e6`). In the 15:30 Bayside check the mean upper-sky colour moved from (174,193,205) to (145,175,198) and blue-pixel count (b-r>30) from 3,290 to 5,175 sampled pixels; at noon it is (135,168,197).
- Docs: new `docs/graphics/SKY_ATMOSPHERE.md`, DEC-022, this entry and board/state notes.

### Verification
- `npm test`: **95/95 passed** (82 existing + 13 new sky/atmosphere tests).
- `npm run build`: passed (70 modules).
- Headless Chromium smoke (`SMOKE_SCRIPT=tools/smoke-cybercab.cjs`): passed with `ready: true` and `errors: []`. Module 3 assertions verified the seven phases, PMREM refresh on time changes and no refresh in steady state, rain/drying sky coupling (overcast 1 -> 0.44, coverage 0.96 -> 0.61, fog 9.0e-4 -> 5.3e-4), bounded fog (<= 1e-3), sun dimming under rain (3.40 -> 0.81 at midday), and low/medium/high uniforms (layers 2/3/3, cumulus octaves 2/3/4, shadow 0/1024/2048, self-shadow 0/1/1) with bloom restored on high. The local run used a temporary 320x180 viewport runner to keep SwiftShader frame times practical; the committed runner (`tools/smoke.cjs`, 960x540) and CI are unchanged.
- Visual check: real WebGL frames rendered in headless Chromium (SwiftShader) at 640x360 through the debug `snapshot()` (WebGL canvas PNG, because Playwright's compositor screenshot stalls on this backend) and inspected: Bayside noon, afternoon, sunrise, sunset, blue hour, night and rain (midday); Vice Coast sunset at (2453, -60). Not viewed: morning 09:00, low/medium quality frames, real-GPU rendering. The paid cloud-browser preview could not be evaluated because the software-rendered scene starved its interaction commands. No real-GPU frame time or profiling was measured.

## [0.6.9] - 2026-12-30 (graphics/aaa-development – Phase 1 terrain final polish)

### Changed
- **Terrain roadbed and LOD tuning:** Replaced the fixed 1.4 m LOW road depression with LOD-specific feathered roadbed clearance: 0.65 m for LOW cells (9–25 m taper) and 0.15 m for HIGH cells within the 6 m carriageway, fading out by 9 m so outer sidewalk edges meet the terrain at grade. Both LODs now use the clearance consistently for positions, normals, concavity AO, biome colours and wet-shore height. The HIGH-LOW interior transition at a road crossing drops from 1.4 m to 0.50 m.
- Changed the LOW lattice from 14 to 28 segments per 200 m cell while keeping HIGH at 56 segments (56 = 2 × 28). The finer LOW lattice reduces the worst raw road overlap from 1.21 m to 0.55 m and keeps all sampled LOW and HIGH roadbed points below the road surface.
- Added live LOD diagnostics to `materialDiagnostics()`: `highStep`, `lowStep`, `roadBedClearance`, `highRoadBedClearance`, `lowTrianglesPerCell`, `highTrianglesPerCell`, `renderedTriangles` and `geometryBytes`.
- Added a single-query `vA.sample(x, z)` ground sampler (height and road distance) and used it for terrain cell generation; `heightAt()` and `roadDistance()` return the same values through it.

### Added
- Behaviour checks in `tests/terrain-lod.test.mjs` for LOD-specific clearance, HIGH-LOW normal transitions (measured maximum 5.14° in the streaming scenario, test limit 7°), all-road LOW roadbed coverage, HIGH East Shore/Causeway junction coverage, and geometry memory/triangle diagnostics. Added a `vA.sample()` equivalence test in `tests/terrain-quality.test.mjs`.

### Verification
- `npm test`: 82/82 passed.
- `npm run build`: passed (69 modules).
- Node measurement on the shared CPU (not GPU frame time): terrain init 1.17 s, streaming 16 HIGH cells 275 ms, average HIGH cell load 10.2 ms, 487,648 visible terrain triangles, 22.0 MB terrain geometry/base cache with 16 HIGH cells loaded.
- GitHub branch `graphics/aaa-development` only; no Vercel deployment and no real-GPU visual check were performed.

## [0.6.8] - 2026-12-30 (graphics/aaa-development – Phase 1 LOD seams)

### Changed
- **Terrain LOD seams (Phase 1 finalization):** Reworked `src/game/world/terrain.js` so LOW cells apply the road depression consistently to positions, normals, concavity AO, biome colours and wet-shore height. HIGH cells keep full resolution in their interior and on HIGH-HIGH borders, while every HIGH edge facing a LOW cell now copies the exact LOW edge geometry, normals, colours and `aTerrainBiome` values, including X/Z coordinates and shared corner vertices.
- Raised the HIGH lattice to 56 segments so it is an exact multiple of the 14-segment LOW lattice; each LOW edge segment spans four HIGH segments and shared vertices coincide without sub-millimetre kinks.
- Added live boundary refresh on `load()` / `unload()`: existing HIGH neighbours conform or reset to their cached base when a neighbour switches LOD, without rebuilding colliders. Corners follow LOW when any adjacent or diagonal cell is LOW.
- Replaced constant-true fields in `materialDiagnostics()` with measured fields (`shaderWired`, `hiSegments`, `loSegments`, `terrainCells`, `loadedCells`, `boundaryRefreshes`).

### Added
- `tests/terrain-lod.test.mjs` (4 behaviour tests using real cell geometry): exact HIGH-LOW/HIGH-HIGH/LOW-LOW shared vertices, dense edge sampling for heights, normals, colours and biome data, road-distance depression cases, hillside heights, Vice Beach wet shoreline continuity, load/unload transitions, collider counts and full streaming across Bayside and Vice Coast.

### Verification
- `npm test`: 80/80 passed (76 existing + 4 new terrain LOD tests).
- `npm run build`: passed (69 modules).
- GitHub branch `graphics/aaa-development` only; no Vercel deployment was checked.
- Note: this entry also records the previously undocumented renderer commit `f042003` (pow(0) NaN guard and bloom input sanitisation in `postprocessing.js` / `water.js`).

## [0.6.7] - 2026-12-29 (graphics/aaa-development – Phase 1)

### Changed
- **Terrain & Landscape (Phase 1):** Upgraded `src/game/world/terrain.js` with a 512×512 seamless linear-space (`NoColorSpace`) packed RGBA terrain data texture, per-vertex `aTerrainBiome` attribute, feathered grass/scrub/sand/rock/urban/gravel-verge transitions (replacing hard vertex `copy()` snaps), baked local concavity AO, slope-based triplanar rock strata, coastal sand wind ripples, wet shoreline capillary darkening & glossy low roughness, distance-faded world-to-view-space micro-normal perturbation, and dynamic rain wetness sync (`setWet()`).
- Smoothly feathered low-detail terrain cell road depression between 9 m and 25 m (eliminating the hard 1.4 m cliff step at 20 m).
- Added subtle bounded coastal berm/dune relief to Vice Beach in `src/game/world/viceLayout.js` while keeping Ocean Drive, the seawall, waterline edge, and Marina pier approach flat.
- Simplified `src/game/world/buildWorld.js` terrain initialization and wired `terrain.setWet()` + `terrain` diagnostics into `src/game/game/Game.js` (`surfaceMaterialDiagnostics()`).

### Fixed
- Fixed Windows CRLF line-ending test failure in `tests/sky-lighting.test.mjs` using a whitespace-agnostic regex.

### Added
- `tests/terrain-quality.test.mjs` (4 tests covering packed RGBA terrain data map, smooth LOD road taper, bounded Vice Beach dune relief, and terrain shader/API wiring).

### Verification
- `npm test`: 76/76 passed.
- `npm run build`: passed (69 modules).
- Live local WebGL check (`http://127.0.0.1:5173/?debug`): loaded and rendered Oceanfront with zero console errors reported; automated Playwright `window.bayside.*` teleport checks and real-GPU Hillside/Vice Beach visual audit remain open.

## [0.6.6] - 2026-12-29

### Changed
- Connected the recovered `asphaltRoughness.jpg` PBR data texture to both road and asphalt materials, tiled 4×4 to align with the existing asphalt normal maps.
- Added deterministic linear-space roughness canvases for sidewalk pavers and concrete, combining broad surface response variation and fine grain.
- Kept the existing albedo and normal maps intact; materials remain shared in the existing world material kit.
- Added live `surfaceMaterialDiagnostics()` and a Chromium regression for roughness/normal map presence, linear roughness colour space, and asphalt tiling.
- Updated the VIS-001 task/architecture/visual-target records and the PR description.

### Verification
- GitHub Actions PR run: https://github.com/nielscremieapikeys/AI-Game-made-by-different-chatbots/actions/runs/52619912474
- Verified implementation commit: `652b1ac9f9af849da48c32c258610de72fb324da`.
- `npm test`: 72/72 passed.
- `npm run build`: passed; Vite transformed 69 modules.
- Full Playwright Chromium smoke passed with `ready: true` and `errors: []`, including live checks for road, asphalt, paver and concrete roughness/normal maps and non-sRGB roughness data.
- Latest branch preview: https://ai-game-made-by-different-chatbots-kp8b5tvtw.vercel.app (**READY**, deployment `dpl_B6U1QUTzmuaQqY5PkvPBD9F4k35F`). Preview only; production was not changed.

### Remaining limitations
- CI screenshot capture was not enabled, so no before/after screenshot artifact is attached.
- Real-GPU appearance/frame-time review remains open, as do richer wet/dirt/sand/wood variants, water, models and effects.

## [0.6.5] - 2026-12-29

### Changed
- Replaced the stretched sky cloud field with warped, rounded multi-scale cumulus forms, darker undersides and a soft horizon/zenith fade.
- Added a lower-cost environment-map cloud branch and reduced sun-ray/haze noise cost; night stars now use the same cloud-coverage mask.
- Cloned the Vice Coast Art Deco streetlamp GLB's `M_Lamp_Glow` material and made its emissive intensity follow the shared day/night value without modifying the cached GLB.
- Softened shadow filtering, slightly increased sky/environment fill and applied a restrained 1.035 output saturation lift.
- Extended the full Chromium smoke to assert that Vice Coast lamp emissives are off at midday and increase at sunset/night.

### Verification
- GitHub Actions run: https://github.com/nielscremieapikeys/AI-Game-made-by-different-chatbots/actions/runs/52617550312
- Verified commit: `fcf24d7b18c719f88f24a77a1374993145e9e7d5`.
- `npm test`: 71/71 passed.
- `npm run build`: passed; Vite transformed 69 modules.
- Full Playwright Chromium smoke passed with `ready: true` and `errors: []`, including all existing gameplay checks and the new day/sunset/night streetlamp-emissive regression.
- Vercel branch preview: https://ai-game-made-by-different-chatbots-rbaxwuz82.vercel.app (**READY**, deployment `dpl_3jwuhqKvFJ4dPXowKrZhbfh41wPX`, source commit `62f14a61b79ca1da386d40c565f6b00d4c292b51`). Production was not changed.

### Remaining limitations
- CI screenshot capture was not enabled, so no before/after screenshot artifact is attached to this release.
- Real-GPU visual review, frame-time profiling, full material/water/model/effects work and broader VIS-001 acceptance remain open.

## [0.6.4] - 2026-12-29

### Added
- Imported all twelve source Cybercab curb pickup/drop-off zones, preserving their curb and sidewalk polylines, headings, road IDs and RHT metadata.
- Added nearest legal source-curb matching with corresponding sidewalk interpolation. Dedicated Neon Club and Bayside Diner bays take precedence over overlapping long curb strips.
- Robotaxi Summon and passenger booking now use nearby source curb zones; Taxi Mode snaps ordinary passenger offers to a source curb.
- Added the Hotel Return Street and its two connected junctions, bringing the Vice Coast road/sidewalk graph from 142 to 145 segments.
- Extended the static TypeScript-AST world extractor to support literal `JSON.parse` string datasets, including source variable `ob`.
- Added an extractor fixture with an intentional `throw` line to prove that source bundles are parsed and never executed.

### Verification
- GitHub Actions: https://github.com/nielscremieapikeys/AI-Game-made-by-different-chatbots/actions/runs/52605986221
- Verified runtime commit: `e172780daad9056a2191ea4dcb7d4298b2f50666`.
- `npm test`: 65/65 passed.
- `npm run build`: passed; Vite transformed 69 modules.
- Full Playwright Chromium smoke passed with `ready: true` and an empty browser error list. It covers the existing gameplay suite, 145 Vice Coast roads/sidewalks, ten Robotaxi stop links and totems, all twelve curb-zone lane links, four full curb routes including both return-street directions, and the JSON.parse extractor fixture.
- Vercel preview: https://ai-game-made-by-different-chatbots-nm5sbv1gu.vercel.app (READY, deployment `dpl_58eajq4mckVjJ6AhYUSXxTYEBp16`); HTML, JavaScript and CSS returned HTTP 200. Existing production alias was not replaced.

### Remaining limitations
- Physical curb bay markings, shelters/awnings and manual visual verification remain open.
- Full source-faithful Cybercab tyre forces, load transfer, anti-roll bars, bump stops, powertrain/steering and real-GPU profiling remain open.
- Full source district/building/venue parity and broader NPC/pedestrian behaviour validation remain in progress.

## [0.6.3] - 2026-12-29

### Added
- Rendered the existing Cybercab pickup-totem GLB at each of the ten source Robotaxi passenger waiting areas.
- Applied each source stop's beacon colour as per-instance tint and preserved the waiting-area rotation.
- Used a shared InstancedMesh batch for all ten totems.
- Added a live city diagnostic and Chromium assertion verifying all ten pickup totems are present.

### Verification
- GitHub Actions: https://github.com/nielscremieapikeys/AI-Game-made-by-different-chatbots/actions/runs/52577655692
- Verified runtime commit: `0978362e6c49145df3f424a895eea417b984f442`.
- `npm test`: 59/59 passed.
- `npm run build`: passed; Vite transformed 68 modules.
- Full Playwright Chromium smoke passed, including the ten source stop lane links, three full Robotaxi routes and an assertion for ten rendered pickup totems, with no browser console/network errors.
- Dedicated Vercel preview is READY at https://ai-game-made-by-different-chatbots-jlzvknf17.vercel.app (deployment `dpl_AwDCd6LUdVgyPemdmLavMDmSSL5T`, preview commit `aa70569ecc5d92dfa6356ba3e2ca493349f81dd2`); HTML, JavaScript and CSS each returned HTTP 200. Production alias was not changed.

### Remaining limitations
- The separate 12 curb pickup/drop-off zones in the wider source dataset are not yet integrated.
- Physical bay markings, shelters and manual visual verification of the GLB totem scale/grounding remain open.
- Full source-faithful Cybercab tyre forces, load transfer, anti-roll bars, bump stops, powertrain/steering and real-GPU profiling remain open.

## [0.6.2] - 2026-12-29

### Added
- Integrated all ten source-authored Cybercab Robotaxi stops as selectable destinations in the existing phone/Robotaxi destination list.
- Transformed source coordinates into Vice Coast using the shared world offset while preserving source heading, zone type, bay dimensions, beacon colour, served building, and passenger waiting-area metadata.
- Taxi Mode now places passengers at the source-authored waiting-area centre for these stops instead of using a generic roadside offset.
- Robotaxi destination routing now prefers each source stop's bay centre, with a fallback to the stop coordinate when a bay cannot be snapped to a lane.
- Added tests for all ten stop records, unique IDs, coordinate conversion, passenger waiting areas, bay geometry, preserved metadata, and route-target selection.
- Added browser smoke assertions that all ten stops snap to the live Vice Coast road graph and three representative source routes complete.

### Verification
- GitHub Actions: https://github.com/nielscremieapikeys/AI-Game-made-by-different-chatbots/actions/runs/52575223094
- Verified runtime commit: `82e093fee7a2cf9bc975fa62d02f8d677cbc0a77`.
- `npm test`: 59/59 passed.
- `npm run build`: passed; Vite transformed 68 modules.
- Full Playwright Chromium smoke passed with `ready: true` and no browser console/network errors. Existing Cybercab driving, entry/exit, cockpit hands, Robotaxi/Taxi Mode, police, weather/reflections, roads, signals and interiors remained covered.
- Vercel preview: https://ai-game-made-by-different-chatbots-inzbln2od.vercel.app (READY, deployment `dpl_35P9fHNnjC6iGQR7vFzv5UYAQ4ET`); HTML, JavaScript and CSS returned HTTP 200. Existing production alias was not changed.

### Remaining limitations
- The source dataset also contains 12 separate curb pickup/drop-off zones that are not yet wired into runtime; this change integrates the ten dedicated Robotaxi route-stop records.
- Stop beacon/shelter visuals still need a manual art pass.
- Full source-faithful Cybercab tyre forces, load transfer, anti-roll bars, bump stops, powertrain/steering and real-GPU profiling remain open.

## [0.6.1] - 2026-12-29

### Added
- Rendered all clear source palm and street-lamp placements in Vice Coast through InstancedMesh batches rather than dropping every second palm and two-thirds of lamps.
- Mapped source palm species to the available tall, leaning and cluster palm visual variants while preserving source height and rotation.
- Preserved per-axle front/rear Cybercab source suspension records for the sports, SUV and police presets and mapped their SI spring/damper rates into the active Rapier controller with a documented calibration scale.
- Added regression coverage for exact source suspension-data preservation, effective Rapier spring/damping values, source palm species and full-density city placement assertions.

### Verification
- GitHub Actions run: https://github.com/nielscremieapikeys/AI-Game-made-by-different-chatbots/actions/runs/52571065307
- Verified commit: `4c857f584e1d703d92a8acc9244349fda0ce95f1`.
- `npm test`: 54/54 passed.
- `npm run build`: passed; Vite transformed 66 modules.
- Full Playwright Chromium smoke: passed with `ready: true` and an empty console/network error list. It exercised Cybercab dealer previews and driving, player door entry/exit and cockpit steering hands, Robotaxi/Taxi Mode passenger journeys, police siren/lightbar, day/sunset/night, wet-road reflections, city lighting, 142 Vice Coast road/sidewalk segments, 60 signalised crossing approaches and all three interiors.

### Remaining limitations
- The active vehicle controller is still not the complete source Cybercab model: nonlinear B-C-E tyre forces, load sensitivity, relaxation length, anti-roll-bar forces, bump stops, load transfer, full powertrain and speed-sensitive steering still need integration.
- Real-GPU visual review and performance profiling have not been performed.
- A READY Vercel preview (`https://ai-game-made-by-different-chatbots-maqlhv0v5.vercel.app`) was deployed from branch commit `e4f217b1e235b96d16011ab33c3d135aba48d139`; its HTML, JavaScript and CSS all returned HTTP 200. The existing production alias was left unchanged.

## [0.5.9] - 2026-12-29

### Added
- Added pivot-linked driver hands which rotate with the steering wheel in first-person; Chromium asserts the controller wheel angle, rendered steering wheel response and hand-to-wheel synchronization.
- Added timed player-car entry and exit animations with obstacle-aware door-side selection, animated door panels, and smooth avatar movement between the door and driver seat.
- Added a procedural alternating walk gait that blends into the seated limb pose, plus visible driver arms/hands around the steering wheel in the existing first-person cockpit view.
- Reused the existing third-person and first-person camera modes; first-person hides the exterior GLB shell so the cockpit remains visible.
- Added deterministic transition unit tests and Chromium gameplay smoke checks for repeated enter/exit and cockpit visibility.

### Verification
- GitHub Actions on commit `2cf8b86c0790763a89969b03494d136accc7ee8d`: typecheck passed; 52/52 automated tests passed; Vite production build passed; full Chromium gameplay smoke passed, including walk-gait alternation, animated door entry/exit, repeated re-entry and first-person cockpit checks. A follow-up verifies pivot-linked driver hands respond to steering. Existing Robotaxi/Taxi Mode lifecycle, traffic, weather, lighting and interior regressions also passed. Vercel production target is READY at the public test URL from the same commit.

# Changelog

## [0.5.0] - 2026-12-29

### Added
- Added three accessible Vice Coast interiors: Oceanfront Hotel Lobby, Neon Club and Ocean Drive Boutique.
- Added separate furnished interior scenes with marble/wood/velvet materials, counters, seating, display racks, dance floor details and local lighting.
- Added Rapier floor and wall colliders plus a deliberately open doorway in each room.
- Added visible exterior neon portal frames; E enters and exits, restoring the exact saved exterior player position.
- Kept exterior terrain streaming, road traffic and world discoveries anchored to the outside world while the player explores an interior.

### Verification
- GitHub Actions CI passed: `npm test` 36/36 and `npm run build` succeeded.
- Playwright headless Chromium entered and exited all three interiors and confirmed each room visibility/active state and exterior return position.
- Existing Cybercab dealership, driving, Robotaxi, police siren, day/night, bloom and city lighting checks also passed.
- Browser reported no console/network errors.
- Interior art direction and portal placement still need manual review on a hardware-accelerated device.

## [0.4.0] - 2026-12-29

### Added
- Added directional atmospheric sun shafts, a richer twinkling night-star layer and cloud-aware ray attenuation to the sky shader.
- Made bloom strength and threshold adapt to the day/night level.
- Added bounded, shadowless dynamic street-light pools to Bayside and Vice Coast that track the nearest existing lamp placements.
- Added Cybercab police siren audio mappings and a J-key toggle restricted to the police interceptor.
- Added alternating red/blue emergency-light animation and a matching in-game controls hint.
- Kept the Robotaxi's four original wheel assemblies animated around the shared Aurum GLB exterior.
- Expanded the Playwright smoke test to cover the police purchase/siren toggle, day/sunset/night, bloom and both city lighting pools.

### Verification
- GitHub Actions CI passed: `npm test` 33/33 and `npm run build` succeeded (Vite transformed 62 modules).
- Playwright headless Chromium passed: three Cybercab dealer models loaded; Aurum GT was bought and accelerated to ~15 m/s; Robotaxi Aurum GLB and four-wheel rig rendered; police interceptor was purchased after a real garage expansion and its siren/lightbar toggled on and off.
- Day, sunset and night sky profiles, night-adaptive bloom and local street-light pools in both cities passed browser assertions.
- Browser reported no console/network errors.
- Manual hardware-accelerated visual review of GLB materials/orientation, first-person visibility, Robotaxi door animation and night lighting remains open.

## [0.3.0] - 2026-12-29

### Added
- Routed EV motor, regenerative brake, tyre/wind, traffic pass-by, weather, impact, suspension and Robotaxi cue audio mappings to the original Cybercab OGG assets.
- Added a file-presence regression test for 26 Cybercab audio mappings and a Playwright browser smoke test for dealership previews, purchase, player driving and Robotaxi model use.
- Added three Cybercab catalogue vehicles backed by the Aurum cab, Miami sedan and coastal SUV GLB assets.
- Added a shared GLB adapter for the Cybercab-to-Bayside model-axis conversion, ground alignment and chassis-size fitting.
- Reused the Aurum GLB for the autonomous Robotaxi visual while retaining the existing Robotaxi route/interaction state machine.
- Added a police interceptor roof lightbar and automated tests for model normalization and catalogue mappings.
- Added GitHub Actions CI for npm tests and the Vite browser build on main and integration branches.

### Verification status
- GitHub Actions CI passed: `npm test` 23/23 and `npm run build` succeeded (Vite transformed 62 modules).
- Playwright headless Chromium passed: all three Cybercab dealer previews load, Aurum GT purchase succeeds, player vehicle accelerates to ~15 m/s on Marine Drive, and the autonomous Robotaxi renders the shared Aurum GLB. No console or network errors were reported.
- Manual visual review of GLB orientation, wheel/door animations, first-person visibility and police lightbar day/night presentation remains open.

## [0.2.0] - 2026-12-29

### Added
- **Vice Coast**, the Cybercab city, in the same world as Bayside Island: causeway from the East Shore, 80 junctions, ~140 road segments, 382 buildings (Art Deco models along Ocean Drive, neon, lit windows at night), palms, lamps, café terraces, beach and sea wall.
- Traffic, pedestrians, signals, minimap, phone map, Robotaxi destinations and two discoveries cover Vice Coast automatically.
- Cybercab models and audio copied to `public/assets/cybercab/`; `tools/build-vice-data.py` produces `vice.json`.

### Changed
- World enlarged from 3.6 km to 5.6 km; Island Ring Road split at the causeway junction.

## [0.1.0] - 2026-12-29

### Added
- **First playable build.** The full Bayside game recovered from its production bundle into ~50 ES modules (`src/game/`), using npm `three` and Rapier, with Vite.
- Bayside textures, audio and model pack extracted to `public/assets/bayside/`.
- Headless browser smoke test (`tools/smoke.cjs`, `tools/smoke-play.cjs`).

### Fixed
- Regenerated `src/world/data/cybercab/*.json` with the existing extractor; `main-road-layout.json` on main was invalid JSON (one test failed).

### Changed
- `tsc` now writes to `build/` (Vite owns `dist/`).

## [0.0.4] - 2026-12-29

### Added
- Added a static TypeScript-AST extractor for six Cybercab JavaScript-literal world schema values; the source application bundle is not executed.
- Preserved the Cybercab main road layout, 10 Robotaxi route stops, five expansion sockets, five connectors, traffic-rule token and four supplemental traffic-light poles as source JSON data.
- Added a world-data manifest and repeatable extraction instructions.
- Added six automated tests for extracted source-world data and reference integrity.
- Updated the source audit, feature matrix, task board and project handoff state.

### Verification
- npm test: passed, 16/16 tests.

## [0.0.3] - 2026-12-29

### Added
- Published a source audit for the Bayside HTML game and both Cybercab ZIP packages.
- Compared both Cybercab ZIPs: 105 normalised runtime files are identical; Fase-3 adds two Windows launch scripts.
- Added the source-to-runtime integration matrix with evidence and unresolved work recorded per system.
- Added AGENTS.md, CURRENT_STATE.md, TASKS.md and DECISIONS.md for cross-AI continuity.
- Added a strict TypeScript project baseline and npm build/typecheck/test commands.
- Added shared vehicle contracts and a source-backed catalogue containing all eight Bayside vehicle definitions.
- Extracted all three Cybercab tuning presets into the active source tree.
- Added a deterministic first-pass bicycle/longitudinal vehicle simulator and fixed-step runner.
- Added 10 automated tests covering catalogue data, motion, input bounds and fixed-step limits.

### Verification
- tsc --noEmit -p tsconfig.json: passed.
- npm test: passed, 10/10 tests.

### Limitations
- The browser game is not yet playable from this revision.
- The current vehicle simulator is a first-pass model, not the full Cybercab four-wheel physics port.
- Full browser regression, asset visual review and audio auditioning remain pending.

## [0.0.2] - 2026-12-29

### Changed
- Superseded the documentation-only 0.0.1 scope with the owner's explicit authorization to build one unified game from all three archived source entries.
- Replaced legacy architecture restrictions with broad authority to refactor the repository, redesign architecture, change interfaces and implement gameplay.
- Replaced the reference-only archive policy with a source-material policy permitting inspection, extraction, reuse, adaptation and integration of prototype code and assets.
- Updated the project specification to require a complete feature inventory and an integration disposition for every relevant feature from every source.
- Clarified that overlapping systems must preserve the union of useful capabilities.

## [0.0.1] - 2026-12-29

### Added
- Created the initial documentation-only repository baseline and source directories.

### Historical context
- The original documentation-only and prototype-isolation restrictions were superseded by version 0.0.2.
