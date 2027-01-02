# Unified Game Specification

## 1. Product objective

Build one coherent, standalone, playable 3D open-world driving/city game by integrating all useful capabilities from:

1. archive/Bayside Island Garage Edition.html
2. archive/Cybercab-Robotaxi-Fase3-Polished-Playable.zip
3. archive/Cybercab-Robotaxi-v0.54.0-production.zip

The two Cybercab ZIPs are packaging variants of the same runtime payload (105 normalised shared files, identical CRC32). Preserve their source provenance, but do not build two copies of the same Cybercab game.

## 2. Feature completeness

Every meaningful feature discovered in each source must be represented in docs/integration/UNIFIED_GAME_INTEGRATION_MATRIX.md with its source evidence, intended unified destination and completion status.

Overlapping systems should be consolidated without losing distinct behaviours, modes, options, settings, assets or gameplay. A duplicate label does not prove duplicate functionality. Compare the implementation before deciding how to merge it.

## 3. Product capabilities

The unified game is expected to integrate, at minimum, the source capabilities documented in the integration matrix:
- Manual vehicle driving and a varied vehicle catalogue.
- Shared vehicle dynamics, damage/collision and model rig integration.
- Garage, dealership, ownership, purchase/sale, repairs, customisation and upgrades.
- Robotaxi summon/FSD, passenger pickup/drop-off and Taxi Mode.
- Road/lane/intersection graph, traffic signals, NPC traffic and pedestrians.
- Island/coastal environment, districts, buildings, interiors, sidewalks, crosswalks, foliage and street props.
- Phone, HUD, minimap, speed/cash indicators, Reality View/live activity and in-car screen.
- Economy/missions, weather/day-night, audio and rendering/visual effects.

## 4. Technical direction

The playable runtime uses Three.js `0.188.0` and Rapier `0.19.3` in JavaScript ES modules under `src/game/`, built with Vite. Loading lives in `src/loading/`; the active entry is `src/main.js`. Startup plays a fully 3D BAYSIDE film of four story scenes (in-game gold Cybercab pickup seen from its front-left quarter across the street with the front reading slightly wider than the side, jewelry heist and getaway, elderly couple feeding ducks in the park, casino slot players and jackpot) built live from Three.js primitives with perspective cameras, lighting and particles, rendered through HDR targets with ACES tone mapping and crossfades, followed by the progressive gameplay loader. Curb Pickup loads the game's own `aurum_cab.glb` Cybercab model (no textures) in place of its primitive fallback car. The loading player uses no image, video, font or audio files. A startup performance pass (`e57d6f0`) streams initial terrain, bounds GLB decode concurrency, requests metadata first for archived videos and adapts internal render resolution to frame pacing without disabling high-tier graphics features.

The earlier TypeScript foundation (`src/contracts/`, `src/world/*.ts`, `src/core/vehicles/vehicle-simulator.ts`) remains tested reference data and a first-pass deterministic simulator. It is not the active runtime vehicle controller. Source preset data stays in its original shape with explicit conversions at boundaries.

## 5. Units and coordinate conventions

The early scaffold proposed Y-up, 1 unit = 1 metre, vehicle-local -Z forward. Cybercab source data states metres, right-handed, +X right, +Y up and +Z forward. The Cybercab GLB model metadata separately describes +X forward, +Y up and +Z right. The running project uses explicit tested transforms for source world data, GLB model axes and the game world; conversions must stay named and tested.

Do not perform implicit axis swaps or sign flips.

## 6. Implementation quality

- Keep source data and adapter assumptions distinguishable.
- Use deterministic simulation steps for physics.
- Keep authoritative world/gameplay state outside rendering objects.
- Maintain clear ownership of wallet, vehicle damage, garage upgrades, traffic signals and environment state.
- Build and test incrementally.
- Verify browser playability and performance before calling the game complete.

## 7. Current implementation boundary

Revision 0.9.9 (2027-01-02, `main` at `c9207a0`) is a playable Bayside/Vice Coast game with Bayside Island and Vice Coast, driving, garage/dealership/workshop, traffic, pedestrians, signals, Robotaxi/Taxi Mode with the Cybercab and Bayside Pod fleet, six walkable venues, CityPulse shared city state, a live 3D loading film in which Curb Pickup uses the in-game gold Cybercab model seen from its front-left quarter across the street through a long lens (front reading slightly wider than the side, extended hotel row, dolly pull-back on narrow screens) with staged camera cuts during entry, door close and departure, save/load, weather/day-night, audio, and the merged graphics stack (terrain Phase 1, Modules 1–6, 8, 13 and 15). The repository passes `npm test` (233/233 across 40 files) and `npm run build`. A real loading-screen probe, a temporary scene-seek page and an overlay-layout replica confirmed the four live 3D WebGL loading scenes, the in-game Cybercab GLB load, the front-left-quarter camera, the roof-hinged door, the animated climb-in and seated pose and the portrait framing; the full smoke suite, real-GPU review, phone-device check, real low-end laptop measurements and browser loading completion after the loading film remain open.

Still incomplete and tracked in `TASKS.md` and the integration matrix: the full source-faithful Cybercab four-wheel tyre/suspension/powertrain model, full source world/district/building/interior parity, physical pickup-bay markings and shelters, a fresh full browser smoke on consolidated `main`, and real-GPU visual and frame-time verification. Module 7 volumetrics and Modules 10–12 water/terrain/roads are not on `main`; they remain on retained branches.
