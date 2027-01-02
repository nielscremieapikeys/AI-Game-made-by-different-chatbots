# Source audit: three archived inputs

**Audit date:** 2026-12-29  
**Audit mode:** static source and archive inspection; original game scripts were not executed as part of this audit.  
**Current status (2027-01-02):** this is the historical source audit. All six JavaScript-literal datasets are now extracted, and the current runtime state is recorded in `CURRENT_STATE.md`, `TASKS.md` and `docs/integration/UNIFIED_GAME_INTEGRATION_MATRIX.md` (revision 0.9.8, `main` at `2492336`, live 3D code-built WebGL loading film with the in-game Cybercab in Curb Pickup from its front-left quarter across the street).

## Executive findings

There are three source files in archive/, but they do not represent three independent runtime codebases:

1. Bayside Island Garage Edition.html is a standalone HTML game containing its own embedded application code and assets.
2. Cybercab-Robotaxi-Fase3-Polished-Playable.zip is a packaged Cybercab build with a dist/ root and two Windows launch helpers.
3. Cybercab-Robotaxi-v0.54.0-production.zip contains the production packaging of the same Cybercab runtime build.

The two Cybercab archives were compared after normalising the Fase-3 archive's leading dist/ directory. All 105 shared paths have identical CRC32 values. The Fase-3 archive contains only two additional files: START_GAME.bat and START_GAME.ps1. The production archive has no unique runtime files in that comparison. Therefore, the unified game should integrate the Cybercab runtime capability set once and retain the two archive variants as provenance/packaging records, rather than treating the two ZIPs as separate games.

## Archive inventory

| Source | Archive size | Entries | Uncompressed bytes | Findings |
|---|---:|---:|---:|---|
| Bayside Island Garage Edition.html | 9,931,659 bytes | 1 standalone HTML | 9,931,659 | One HTML document with a single embedded module script and bundled runtime code. |
| Cybercab-Robotaxi-Fase3-Polished-Playable.zip | 21,777,569 bytes | 107 | 36,372,123 | Same Cybercab runtime plus two Windows launch helpers. |
| Cybercab-Robotaxi-v0.54.0-production.zip | 22,211,078 bytes | 105 | 36,368,963 | Production packaging of the same 105-file runtime payload. |

A previous static audit reported 215 inventoried entries, 21 text source files selected for review (26,980,645 extracted text bytes), 73 keyword-evidence records, and zero archive-read warnings. Keyword hit counts are search aids only. They are not proof that a feature works at runtime.

## Cybercab archive comparison

- 105 normalised file paths are shared.
- 105/105 shared paths have identical CRC32 values.
- Fase-3-only files: START_GAME.bat and START_GAME.ps1.
- Production-only files: none.
- Main application bundle: index-ZQQV1x2t.js (6,956,119 bytes).
- Both builds include the same index.html, main bundle, 16 GLB models, 43 PNG images/textures, 31 OGG audio files, eight JavaScript runtime/helper files and five WASM decoder files.

## Bayside Island Garage Edition: confirmed source data

The standalone HTML contains a vehicle catalogue (n7) with eight source-defined vehicles and tuning data:

| ID | Display name | Category | Price credits | Mass | Layout | Engine torque | Wheelbase | Wheel radius |
|---|---|---|---:|---:|---|---:|---:|---:|
| marlin | Marlin GT | Sports | 52,000 | 1,420 kg | RWD | 430 Nm | 2.62 m | 0.34 m |
| stiletto | Stiletto R | Supercar | 185,000 | 1,510 kg | AWD | 700 Nm | 2.68 m | 0.35 m |
| corsair | Quayside Corsair 68 | Classic | 28,000 | 1,620 kg | RWD | 440 Nm | 2.90 m | 0.35 m |
| pico | Pico Hatch | Hatchback | 14,000 | 1,080 kg | FWD | 200 Nm | 2.45 m | 0.31 m |
| ridgeback | Ridgeback 4x4 | SUV | 46,000 | 2,250 kg | AWD | 560 Nm | 2.85 m | 0.41 m |
| dockhand | Dockhand Pickup | Pickup | 32,000 | 2,050 kg | RWD | 500 Nm | 3.30 m | 0.39 m |
| aurora | Aurora Cab | SUV | 58,000 | 1,900 kg | AWD | 400 Nm | 2.85 m | 0.36 m |
| comet | Comet 08 Roadster | Sports | 74,000 | 1,240 kg | RWD | 370 Nm | 2.35 m | 0.32 m |

The source also contains these directly evidenced capabilities and data families:

- Manual driving with ZQSD and WASD controls.
- Garage, dealership and workshop flow; vehicle ownership/collection; purchase, sale and repair paths.
- Customisation slots for wheels, tyres, spoiler, body kit, tint, lights, interior, engine, brakes and suspension.
- Paint/finish options including gloss, metallic, matte and pearl.
- An Aurora Cab Robotaxi vehicle, an FSD-start interaction, navigation target logic and curb-stop selection code.
- Taxi Mode and a Reality View presentation surface, described in the HTML's game metadata.
- Traffic and pedestrian references, phone UI, HUD/minimap/speed display, mission/economy strings, collision and interior references.
- Island road names including Island Ring Road, East Road, West Road and Island Interior.
- Weather/rain and time-of-day references, plus embedded sound effects.

Some of those are evidenced by code paths, identifiers or UI structures rather than a verified playable test. Their full behaviour still needs runtime regression checks after integration.

## Cybercab: confirmed source data

### Vehicle simulation and rig

The Cybercab bundle contains a custom vehicle simulation rather than only a static car mesh. Source evidence includes:

- A 120 Hz fixed timestep (fixedDeltaSeconds: 1/120), maximum frame delta of 0.1 s and a 12-step cap.
- Chassis mass, dimensions, inertia scales and centre-of-mass data.
- Front/rear suspension spring rates, bump/rebound damping, anti-roll bars and bump stops.
- Tyre friction coefficient, load sensitivity, lateral/longitudinal B-C-E curve parameters, rolling resistance, wheel inertia, relaxation length and handbrake grip multipliers.
- Speed-sensitive steering angles/rates, return rate, counter-steer assistance and input deadzone.
- Powertrain layout, peak torque/power, forward/reverse speed, regenerative braking, service brake, handbrake and auto-hold values.
- Aerodynamic drag/downforce, collision response and surface grip settings.
- A rig contract with Root, Cybercab_Body, Wheel_FL, Wheel_FR, Wheel_RL and Wheel_RR node names.
- Player/FSD input-source values in the vehicle input sanitisation path.

The three source presets are sportsCar, suv and policeInterceptor. They share the same Cybercab GLB path in the source metadata; they are tuning presets, not proof of three separate vehicle meshes. The source preset JSON has been copied into the unified source tree without executing the original bundle.

### World data

The bundle embeds an oceanDriveLayout dataset, version 1.1.0, with source metadata stating metres, right-handed, +X right, +Y up and +Z forward. Static JSON extraction identified these datasets:

| Data family | Records / keys |
|---|---:|
| Roads | 27 |
| Districts | 79 |
| Intersections | 79 |
| Traffic-signal pole/head placements | 312 |
| Crosswalks | 316 |
| Sidewalk segments | 312 |
| Buildings | 368 |
| Interior templates | 10 |
| Street furniture placements | 928 |
| Palm/foliage placements | 1,347 (plus a 355-entry referenced set) |
| Streetlamp placements | 995 (plus a 237-entry referenced set) |
| Curb pickup/drop-off zones | 12 |
| Base building definitions | 14 |

The six remaining schema-bound JavaScript literals were subsequently extracted without executing the application bundle. They are preserved under `src/world/data/cybercab/` using `tools/extract-cybercab-world.mjs` and the TypeScript compiler AST. This includes the main road layout, Robotaxi route stops, expansion sockets/connectors, traffic-rule token and supplemental signal poles.

### Additional JavaScript-literal extraction

The initial JSON.parse pass did not cover six schema-bound values because they are literal JavaScript declarations in the bundle. They have now been extracted statically:

| Bundle variable | Output file | Extracted records/keys |
|---|---|---:|
| `Vm` | `src/world/data/cybercab/main-road-layout.json` | 11 root keys, including centerline, lanes and markings |
| `eb` | `src/world/data/cybercab/robotaxi-stops.json` | 10 stops |
| `rb` | `src/world/data/cybercab/expansion-sockets.json` | 5 sockets |
| `ib` | `src/world/data/cybercab/expansion-connectors.json` | 5 connectors |
| `sb` | `src/world/data/cybercab/traffic-rule.json` | `RHT` token |
| `ab` | `src/world/data/cybercab/expansion-traffic-light-poles.json` | 4 supplemental signal poles |

`tools/extract-cybercab-world.mjs` uses the TypeScript AST to read static literal syntax (objects, arrays, strings, numbers, booleans and null). It rejects unsupported expressions rather than evaluating code. The source bundle is never executed by this extraction tool. Each output is accompanied by `manifest.json`; the data folder README documents the repeatable extraction command.

The 10 extracted Robotaxi route stops supplement the 12 curb pickup/drop-off zones extracted from the JSON.parse dataset. The four supplemental signal poles belong to two expansion intersections and supplement the larger signal-placement set.

### Models, textures and audio

The archive inventory includes 16 GLB models, 43 PNG images/textures, 31 OGG audio files, and Draco/Basis JavaScript/WASM decoders. Model families include the Cybercab, traffic sedan/SUV, player avatar, Art Deco buildings, palms and street props. Texture families include asphalt, concrete, facade stone, sand, sidewalk, stucco, terrazzo, marble, brass, velvet and walnut.

The audio manifest identifies EV motor hum/whine, tyre roll/drift, wind, suspension thumps, FSD engage/disengage, collision sounds, police siren, traffic pass-bys, Robotaxi pickup/drop-off, coastal/lounges ambience, rain/thunder and music. File presence and manifest descriptions are confirmed; audio quality and runtime playback are not yet auditioned.

### Presentation/UI evidence

The Cybercab index.html defines a start overlay, canvas viewport, HUD, minimap/speed information, cash/audio controls, phone drawer, live-activity pill, venue cards and an in-car screen layout. The application bundle contains a Reality/FSD/Robotaxi-related feature vocabulary and phone/vehicle UI code. The exact end-to-end availability of every UI action still requires browser testing.

## Coordinate-system conflict to resolve

The earlier project scaffold proposed Y-up, +X east, north -Z and vehicle-local forward -Z. Cybercab's world dataset states +Z forward/north, while its model metadata describes a different local convention for the glTF vehicle model (+X forward, +Y up, +Z right). These are different spaces, not necessarily contradictory if transformed at asset/data boundaries.

The new game must choose one canonical world convention, preserve source data conventions as metadata, and implement/test explicit transforms. Do not mix world coordinates, vehicle-local axes, GLB axes and any Unreal export axes without a named transform.

## Audit limitations and remaining work

1. The source archive manifests and selected text files were inspected statically. Original game scripts were not executed in this audit.
2. The two Cybercab archives have matching runtime payloads, but all 16 models, 43 PNGs and 31 OGG files have not yet been visually inspected or auditioned one by one.
3. All six JavaScript-literal world datasets have since been extracted with the static AST extractor; the extraction outputs and tests are present under `src/world/data/cybercab/` and `tests/cybercab-extractor.test.mjs` / `tests/world-data.test.mjs`.
4. Bayside's standalone HTML embeds a large bundled Three.js application. The integrated runtime now exists on `main`, but a fresh full behaviour-by-behaviour browser regression on consolidated `main` is still open.
5. This audit itself makes no completed-game claim; see `CURRENT_STATE.md` for the implemented runtime and its open limits. The runtime passes 233 tests and the production build (including the startup/performance and adaptive-resolution pass from `e57d6f0`, the live 3D Three.js loading film from `cf35213`, its in-game Cybercab upgrade in `469bca9` and the front-left-quarter camera in `2492336`), and a real loading-screen probe, a temporary seek page and an overlay-layout replica confirmed the four live 3D loading scenes, the Cybercab GLB load, the front-left-quarter angle, the animated sit-in and the portrait framing, but a full browser smoke, real-GPU verification, a physical phone check, browser loading completion and real low-end laptop measurements remain incomplete.

This report separates source facts from provisional adapters. Update it when additional archive data is parsed or runtime tests are completed.
