# Development task board

**Updated:** 2027-01-02 (project revision 0.9.3, consolidated `main` @ `1ed2fbe`)

Status values: TODO, IN PROGRESS, BLOCKED, REVIEW, DONE. This board describes the state of `main`; past branch notes are preserved in `CHANGELOG.md`.

| ID | Priority | Status | Task | Acceptance / current evidence |
|---|---|---|---|---|
| UNI-001 | Critical | DONE | Audit all three archive entries and compare the two Cybercab builds. | Static inventory and audit in `docs/integration/SOURCE_AUDIT.md`. |
| UNI-002 | Critical | DONE | Extract Bayside vehicle catalogue and Cybercab tuning preset data. | Eight Bayside definitions and three Cybercab presets in the source tree and tests. |
| UNI-003 | High | DONE | Create shared vehicle contracts and fixed-step motion foundation. | TypeScript check and vehicle-simulator tests pass; foundation is reference code, not the active runtime controller. |
| UNI-004 | Critical | DONE | Extract the six Cybercab JavaScript-literal world schema values without executing the bundle. | Static AST extractor writes all datasets; extractor and world-data tests pass. |
| UNI-005 | Critical | DONE | Define canonical world axes and implement/test source-to-world/model transforms. | Cybercab world data, GLB axis conversion and model fitting have tests (`world-data`, `cybercab-model`, `robotaxi-model-selection`). |
| UNI-006 | Critical | IN PROGRESS | Port Cybercab nonlinear four-wheel suspension, tyre forces, load transfer and powertrain. | Per-axle spring/damper data mapped with documented calibration; nonlinear tyre curves, load transfer, anti-roll bars, bump stops, steering and powertrain parity remain open. |
| UNI-007 | High | REVIEW | Integrate collision, damage and breakable world props. | Rapier collisions and vehicle impact behaviour exist; separate damage ownership and breakable-prop regression remain open. |
| UNI-008 | High | DONE | Implement garage catalogue, ownership, dealership and repair. | Runtime garage/dealership/workshop flows are present and exercised by unit and historical browser checks. |
| UNI-009 | Critical | IN PROGRESS | Build a joined world dataset and road/lane/intersection graph. | Bayside/Vice Coast graph has 145 road/sidewalk segments, 60 signalised crossings, 10 stops and 12 curb zones; full Cybercab 27-road/79-district/79-intersection parity remains open. |
| UNI-010 | High | REVIEW | Implement traffic vehicles and AI controls. | Runtime lane-following traffic with reservations, junction rules and yielding; broader Cybercab fleet behaviour validation remains open. |
| UNI-011 | High | REVIEW | Implement pedestrian and on-foot systems. | Player walking, entry/exit, pedestrians and CityPulse night/rain behaviour exist; deeper source NPC animation parity remains open. |
| UNI-012 | High | DONE | Integrate Robotaxi/FSD, Taxi Mode, stops, curbs and pickup totems. | Summon, boarding, routes, fare/history, exit, Taxi Mode lifecycle, 10 stops, 10 totems, 12 curbs and 4 routes covered by tests and earlier browser smoke. |
| UNI-013 | High | REVIEW | Integrate phone, HUD, minimap, Reality View and in-car UI. | Runtime UI present; one state-driven cross-app regression review remains open. |
| UNI-014 | High | REVIEW | Integrate economy, missions, audio, weather and day/night. | Runtime systems exist and CityPulse shares environment state; human audio-mix and full regression review remain open. |
| UNI-015 | Critical | DONE | Build the 3D browser application and asset pipeline. | Clean checkout installs, builds and loads the game; startup preloads each asset pack once (`tests/startup-single-preload.test.mjs`); `npm run build` passed on `main` @ `1ed2fbe`. |
| UNI-016 | Critical | IN PROGRESS | Complete browser integration, performance and regression testing. | Playable end-to-end game and 217 passing tests; browser preview confirmed the film loading screen and Ready state; fresh full browser smoke on consolidated `main` and real-GPU frame-time/memory measurements remain open. |
| UNI-017 | High | IN PROGRESS | Integrate Cybercab sports, SUV and police GLBs with dealership and Robotaxi. | Three GLBs, dealer entries, player controller and shared Robotaxi GLB tested; manual hardware visual review and wheel/cockpit alignment remain open. |
| UNI-018 | High | DONE | Integrate Cybercab police siren and alternating emergency lightbar. | Police-only J toggle, wail/yelp audio and red/blue lightbar covered by tests and earlier browser smoke; CityPulse siren yielding added. |
| UNI-019 | High | DONE | Build walkable Vice Coast interiors with collision, furniture and interactions. | Six venues (hotel lobby, nightclub, boutique, diner, garage, arcade) implemented and unit-tested; earlier browser entry/exit evidence exists. |
| UNI-020 | High | REVIEW | Improve ocean surface tessellation, marina lighting and vessel motion. | Dense near-field water mesh, six marina lights and six swell-driven boats exist; real-GPU review remains open. |
| UNI-021 | High | DONE | Publish a public test deployment from a verified integration branch. | Historical deployment existed for earlier branch; consolidation did not deploy or change production. |
| UNI-022 | High | DONE | Add animated player-vehicle entry/exit and first-person cockpit. | Obstacle-aware door transitions, walk gait, seated pose, cockpit and steering hands covered by unit/browser tests. |
| UNI-023 | High | DONE | Render full valid Vice Coast palm and street-lamp placements. | All clear source palms and lamps are instanced; species variants and sampled colliders tested. |
| UNI-024 | High | DONE | Integrate all ten source Robotaxi stops, wait areas and parking bays. | Stops selectable, transformed, metadata retained and lane graph snapping tested. |
| UNI-025 | High | DONE | Render beacon-coloured pickup totems at all source stop waiting areas. | Ten totems instance-batched and tinted; tests and earlier smoke verify count. |
| UNI-026 | High | DONE | Integrate all twelve curb zones and connect Hotel Return Street. | Curb/sidewalk polylines, nearest-curb selection, both return-street junctions and four routes covered. |
| UNI-027 | High | DONE | Add the shared CityPulse city state. | Time/weather conditions drive traffic, pedestrians, lights, prices, sirens and concierge tips; 5 tests in `tests/city-pulse.test.mjs`. |
| UNI-028 | High | DONE | Add the selectable Robotaxi fleet (Cybercab and Bayside Pod). | Fleet capacities, fare multipliers, wait estimates and phone quotes covered by `tests/robotaxi-fleet.test.mjs` and integration tests. |
| UNI-029 | High | DONE | Add original rendered loading scenes and progressive startup. | Seven original MP4/WebM scenes and progressive loader covered by `tests/loading-streaming.test.mjs` and `tests/cinematic-original.test.mjs`; retained as archive pipeline; active startup uses UNI-039. |
| UNI-030 | Critical | DONE | Fix the GTAO black-square artefact. | Horizon init fix (`vec2(cosH0, -cosH0)`) applied on `main` in `2871720`; proof and patch in `docs/graphics/`. |
| UNI-031 | High | REVIEW | Integrate graphics modules 1–6, 8, 13, 15 and terrain Phase 1 into `main`. | Code and 217-test suite pass; real-GPU visual review, screenshots and hardware profiling remain open. |
| UNI-032 | High | DONE | Replace real-time loading scenes with seven original rendered Blender cinematics. | MP4/WebM/poster assets, provenance and static tests present; DEC-031 supersedes DEC-028. |
| UNI-033 | High | REVIEW | Module 15 streetscape and Module 8 vegetation in the unified runtime. | Deterministic placement, LOD, clearance and unit tests pass; real-GPU cost and legacy-building overlap review remain open. |
| UNI-034 | High | TODO | Manual integration decision for retained graphics branches. | Compare `agent/freebuff-world-graphics`, `graphics/module-7-volumetrics` and `graphics/module-12-roads` against `main`; merge only unique compatible work. |
| UNI-035 | Critical | DONE | Consolidate branches and documentation on GitHub. | `integration/bayside-cohesive` merged; 33 branches removed after triple checks; 0 open PRs; all docs updated on `main`. |
| UNI-036 | Critical | TODO | Run a fresh full browser smoke on consolidated `main`. | `tools/smoke-cybercab.cjs`, `tools/smoke-loading.cjs` and relevant checks pass with `ready: true`, `errors: []` on current `main`. |
| UNI-037 | High | TODO | Real-GPU visual and performance review. | Hardware screenshots at all quality tiers, frame time, draw calls and memory measured and recorded; resolve remaining visual-target gaps. |
| UNI-038 | High | IN PROGRESS | Complete source world, district, building, venue and vehicle parity. | Full Cybercab source layout/archetype coverage, physical pickup bays/shelters and source-faithful vehicle dynamics traced in the matrix. |
| UNI-039 | High | DONE | Replace the active loading screen with a photorealistic film look. | Four original 2088×1128 film stills, 6.5 s scenes with 1.6 s crossfades, camera drift, grain/vignette/letterbox, captions, critical inline CSS, hero preload, poster fallback and reduced-motion handling; 4 tests in `tests/film-loading.test.mjs`; browser preview confirmed the film frame, caption change and Ready state; full smoke/real-GPU motion review remain open. |
