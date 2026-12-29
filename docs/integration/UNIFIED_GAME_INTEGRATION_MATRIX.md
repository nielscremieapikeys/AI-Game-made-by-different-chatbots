# Unified-game integration matrix

**Revision:** 0.3.0  
**Audit basis:** static source audit dated 2026-12-29  
**Goal:** one integrated game containing the useful capabilities from Bayside and the single shared Cybercab runtime payload.

## How to read this matrix

- Confirmed source means the data, code path, asset, UI structure or identifier is present in the inspected source. It does not automatically mean the feature has passed a runtime test.
- Implemented baseline means a new unified-game implementation currently exists in src/ and is covered by repository tests.
- Needs runtime validation means the source feature is identified but still needs to be exercised in the integrated game.
- The Fase-3 and v0.54.0 Cybercab ZIPs are treated as two packages of the same runtime: 105 normalised shared files have identical CRC32 values. Their package-only delta is the two Fase-3 start scripts.

## Source-to-runtime mapping

| ID | System / capability | Bayside HTML | Cybercab Fase-3 | Cybercab v0.54.0 | Unified destination | Required integration / preservation rule | Status |
|---|---|---|---|---|---|---|---|
| INT-001 | Vehicle catalogue | 8 named cars and detailed handling values | Shared Cybercab preset data | Same presets | src/world/vehicle-catalog.ts, src/contracts/vehicle.ts | Keep all eight Bayside vehicles and all three Cybercab tuning presets. Do not mistake presets for separate meshes. | Implemented baseline |
| INT-002 | Vehicle chassis data | Mass, wheelbase, track, wheel size, COM height | Full chassis dimensions/inertia | Same | src/contracts/vehicle.ts, src/world/cybercab-presets.ts | Keep source-specific values and units; never overwrite one schema with the other. | Implemented baseline |
| INT-003 | Powertrain | Torque, redline, gear ratios, final drive, drivetrain | Torque/power, top speed, reverse, regen and brake torque | Same | Future src/core/vehicles/powertrain/ | Preserve combustion/geared and EV/direct-drive behaviour as distinct configurations. | Source confirmed; integration pending |
| INT-004 | Suspension | Spring stiffness and travel per vehicle | Front/rear spring/damping/anti-roll/bump-stop data | Same | Future src/core/vehicles/suspension/ | Retain all per-vehicle suspension values; adapt legacy stiffness/travel without claiming equivalent semantics. | Source confirmed; integration pending |
| INT-005 | Tyre model | Per-vehicle grip tuning factor | Friction coefficient, load sensitivity, B-C-E curves, rolling resistance, relaxation length and handbrake grip | Same | Future src/core/vehicles/tires/ | Port Cybercab's nonlinear model and preserve Bayside grip factors as separate legacy calibration inputs. | Source confirmed; integration pending |
| INT-006 | Steering | Per-car maximum steer angle | Speed-sensitive steering, rates, return and counter-steer assist | Same | src/core/vehicles/vehicle-simulator.ts and future steering module | Unified input API; keep source tuning and add validated speed-sensitive response. | First-pass bicycle model implemented; full steering port pending |
| INT-007 | Fixed-step simulation | Existing game loop/vehicle stepping | 120 Hz, 0.1 s max frame delta, 12 substeps | Same | src/core/vehicles/vehicle-simulator.ts | Use deterministic fixed steps; retain Cybercab timing limits as source-backed defaults. | Implemented baseline |
| INT-008 | Model/rig binding | Procedural car shapes and car visual definitions | Cybercab GLB rig: Root, Cybercab_Body, four wheel bones | Same | Future src/render/vehicles/ | Keep rig names in an asset binding profile; do not hardcode one rig for other cars. | Source confirmed; integration pending |
| INT-009 | Manual driving input | ZQSD/WASD controls | Sanitised throttle/brake/steer/handbrake input | Same | Future src/input/ + vehicle controls | Preserve AZERTY and WASD mappings; input source must distinguish player and AI. | Source confirmed; integration pending |
| INT-010 | Reverse and braking | Reverse/gear and brake-related tuning | Reverse torque/speed, service brake, handbrake and auto-hold | Same | Future powertrain/brake modules | Preserve distinct reverse, service braking, parking/auto-hold and handbrake functions. | Source confirmed; integration pending |
| INT-011 | Vehicle collision/damage | Collision and damage references | Chassis collision response plus breakable props and impact impulse code | Same | Future src/core/vehicles/damage/ and world physics | Keep vehicle damage distinct from destructible environment props; connect via collision events. | Source confirmed; integration pending |
| INT-012 | Vehicle catalogue prices/ownership | Purchase/sell/repair paths and 8 prices | Cash HUD / vehicle presentation | Same | Future src/gameplay/economy/ and src/gameplay/garage/ | One canonical ownership and transaction service; only one wallet owner. | Source confirmed; integration pending |
| INT-013 | Garage/dealership/workshop | Garage, dealership, workshop and vehicle collection | Garage/valet building and vehicle presentation references | Same | Future src/gameplay/garage/ | Build one garage with catalogue, ownership, purchase, sale, repair, valet and customisation functions. | Source confirmed; integration pending |
| INT-014 | Customisation | Paint finishes, wheels, tyres, spoiler, kit, tint, lights, interior, engine, brakes, suspension | Vehicle/paint/material and in-car UI hooks | Same | Future garage customisation + renderer material adapter | Garage owns installed parts/finish data; rendering only presents it; physics consumes validated upgrades. | Source confirmed; integration pending |
| INT-015 | Robotaxi/FSD | Aurora Cab, FSD start action, navigation target and curb-stop selection code | FSD input source, FSD audio cues, Robotaxi pick-up/drop-off sounds/UI/data | Same | Future src/gameplay/robotaxi/ | Preserve summon, autonomous control, passenger pickup/drop-off and route task flow as one subsystem. | Source confirmed; end-to-end behaviour pending |
| INT-016 | Taxi Mode / fares | Taxi Mode named in HTML metadata and mission/economy logic | Pickup/drop-off locations, phone and cash UI | Same | Future src/gameplay/taxi/ + economy | Keep fare/job progression and integrate with one wallet and one navigation service. | Source confirmed; full loop pending |
| INT-017 | Navigation / route graph | Island route and navigation target references | 27 roads, 79 districts, 79 intersections, route/curb data | Same | Future src/world/roads/ and src/world/navigation/ | Merge road graphs and connect world regions. Preserve lane counts, speed limits, directions and intersection links. | Data partly extracted; remaining JS literals pending |
| INT-018 | Curb pickup/drop-off | Curb stop selection code | 12 curb pickup/drop-off zones | Same | Future src/world/transport-stops/ + Robotaxi | Keep explicit legal stopping zones and link them to roads/sidewalks. | Source confirmed; integration pending |
| INT-019 | Traffic signals | Traffic/signal references | 79 signalised intersections, 312 poles/heads and phase timings | Same | World placement + gameplay signal-state service + renderer | World owns placement, gameplay owns phase state, renderer owns visuals. | Source confirmed; integration pending |
| INT-020 | Crosswalks / sidewalks | Pedestrian/road references | 316 crosswalks, 312 sidewalk segments | Same | Future src/world/pedestrian-infrastructure/ | Preserve geometry and road associations for NPC pathing and player navigation. | Data extracted; integration pending |
| INT-021 | Traffic vehicles | Traffic-system references | Sedan/SUV GLBs and vehicle simulation/collision systems | Same | Future src/gameplay/traffic/ and vehicle systems | NPC traffic vehicles should use the shared vehicle model with AI control profiles. | Source confirmed; behaviour pending |
| INT-022 | Pedestrians / player avatar | Pedestrian references | Player avatar GLB and pedestrian code references | Same | Future src/gameplay/pedestrians/ | Preserve on-foot presentation and pedestrian population; validate actual AI/animation states. | Source confirmed; behaviour pending |
| INT-023 | Buildings / districts | Island locations, garage and interior references | 368 building records, 79 districts and 14 base building definitions | Same | Future src/world/buildings/ and src/world/districts/ | Build one joined world database; preserve building IDs, footprints, archetypes, entrances and district membership. | Data extracted; geometry/runtime pending |
| INT-024 | Building interiors | Garage/workshop/store interior references | 10 interior templates with rooms, walls, navigation and bounds | Same | Future src/world/interiors/ | Integrate walkable interiors with shared doorway/interaction contracts. | Data extracted; runtime pending |
| INT-025 | Street furniture / props | Island environment props | 928 street furniture records; multiple prop archetypes | Same | Future src/world/props/ | Keep placement, variant, rotation, surface and collision metadata. | Data extracted; runtime pending |
| INT-026 | Vegetation | Island environmental vegetation | 1,347 foliage placements and a 355-entry referenced palm set | Same | Future src/world/vegetation/ | Combine plant varieties and placements without duplicating alternate references. | Data extracted; runtime pending |
| INT-027 | Street lighting | Lighting and night references | 995 lamp placements and a 237-entry referenced set | Same | Future src/world/lighting/ | Preserve lamp styles, position, emitter height, colour temperature and lumen values. | Data extracted; runtime pending |
| INT-028 | Coastline / ocean / beach | Island/ocean setting | Beach wall, beach/ocean settings, sand/dune/waterline and lifeguard settings | Same | Future src/world/coast/ + src/render/water/ | World defines shape/extents; renderer owns water appearance and effects. | Source data extracted; merge pending |
| INT-029 | Phone UI | Large phone shell, navigation and app references | Phone drawer, app UI and in-car touchscreen | Same | Future src/ui/phone/ | One phone with all unique applications and controls, not two overlapping phone implementations. | Source confirmed; runtime integration pending |
| INT-030 | HUD / minimap / speed | Cash, speed, gear, condition bars and minimap | HUD, minimap, speed, cash, audio controls and live activity | Same | Future src/ui/hud/ | One HUD layout that retains all useful widgets and adapts to driving/on-foot states. | Source confirmed; integration pending |
| INT-031 | Reality View / live activity | Reality View screen | Live Activity pill and vehicle progress UI | Same | Future src/ui/vehicle-status/ | Merge presentation concepts while retaining their distinct monitoring functions. | Source confirmed; runtime integration pending |
| INT-032 | Economy / missions | Money, buying/selling/repair and mission strings | Cash display, Robotaxi stops and fare/task-related data | Same | Future src/gameplay/economy/ and src/gameplay/missions/ | One wallet and transaction ledger; garage and taxi systems request transactions rather than editing balance directly. | Source confirmed; full rules pending |
| INT-033 | Weather / day-night | Time, weather and rain references | Daylight/dawn/golden-hour/neon-twilight/vice-night lighting presets, wet surfaces and rain audio | Same | Future src/gameplay/environment/ + src/render/atmosphere/ | One environment clock/weather state feeds world, rendering, handling and audio. | Source confirmed; behaviour pending |
| INT-034 | PBR materials / textures | Embedded materials and procedural visual systems | 43 PNG texture files across asphalt, concrete, stone, sand, sidewalk, stucco, terrazzo, wood, marble, brass and fabric | Same | Future src/assets/materials/ + render adapters | Preserve material channels and use consistent colour-space/texture conventions. | Asset inventory confirmed; visual review pending |
| INT-035 | Lighting / shadows / post | Existing lighting and shadow helpers | Day presets, sun/hemisphere lighting, fog and shadow configuration | Same | Future src/render/lighting/ and post-processing | Consolidate the strongest source rendering techniques and profile GPU cost. | Source confirmed; browser validation pending |
| INT-036 | Audio | Embedded sound data/effects | 31 OGG files and a manifest for EV, traffic, FSD, collisions, ambience, rain and music | Same | Future src/audio/ | One event-driven audio mixer; preserve distinct sound cues and ambience. | Manifest/assets inventoried; listening/runtime pending |
| INT-037 | Asset decoding | Embedded runtime libraries | Draco and Basis JS/WASM decoders | Same | Future src/render/assets/ or asset pipeline | Keep only the decoder versions required by the chosen renderer and models. | Source confirmed; dependency audit pending |
| INT-038 | Runtime launch/setup | Single standalone HTML | Fase-3 BAT/PowerShell wrappers; production HTML and bundle | Same | package.json, app entry and run instructions | Provide one reproducible developer start/build flow; preserve useful original scripts only as provenance. | New TS build foundation implemented; browser app pending |
| INT-039 | Save / persistence | Save/load references in source | No complete save contract verified in current static audit | Same | Future src/gameplay/persistence/ | Inspect actual source behaviours and implement one unified save schema. | Needs deeper source/runtime verification |
| INT-040 | World coordinate systems | Earlier project scaffold proposed Y-up / forward -Z; source-specific behaviour needs testing | World dataset +Z forward; GLB model metadata +X forward, +Y up, +Z right; UE export axes differ | Same | Future src/contracts/coordinates.ts or engine adapter | Establish one canonical world basis and explicit transforms for each source/world/model/export convention. | Conflict identified; conversion tests pending |

## First implementation baseline

The current source tree adds:
- src/contracts/vehicle.ts: vehicle/source/input/motion contracts.
- src/world/vehicle-catalog.ts: eight Bayside vehicles and three Cybercab tuning variants.
- src/world/cybercab-presets.ts: extracted source tuning data for all three Cybercab presets.
- src/core/vehicles/vehicle-simulator.ts: deterministic first-pass bicycle/longitudinal simulator and fixed-step runner.
- Tests for catalogue contents, motion direction, throttle, braking, steering, input sanitisation and fixed-step bounds.

This simulator is deliberately not described as a completed port of Cybercab's four-wheel suspension, nonlinear tyre model, damage solver, collision system or autonomous driving. Those features remain separate integration work.

## Next implementation order

1. Extract the remaining Cybercab JavaScript-literal world datasets and verify all coordinate transforms.
2. Complete the shared vehicle model: four-wheel suspension, tyre forces, load transfer, friction circles, braking, regen, handbrake, collision and damage.
3. Port the Bayside garage catalogue/ownership/customisation and connect its upgrades to vehicle physics/material data.
4. Build the joined world graph (roads, lanes, intersections, sidewalks, districts, building footprints and curb stops).
5. Implement traffic, pedestrians, Robotaxi/FSD and Taxi Mode against the same navigation and vehicle-control interfaces.
6. Integrate the phone, HUD, Reality View/live activity, economy, audio, weather and visual pipeline.
7. Run browser-based integration/regression and performance tests; verify the game is playable from a clean checkout.
