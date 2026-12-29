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

Three.js + TypeScript remains a strong candidate because both source projects embed Three.js, but the final engine, renderer, physics approach and build pipeline may evolve based on measured needs. Do not treat the original 0.0.1 scaffold as a permanent technical constraint.

The active TypeScript foundation currently uses:
- Node.js 20+ and npm for tooling.
- Strict TypeScript.
- Engine-independent vehicle contracts/simulation code.
- Cybercab source preset data retained in its original shape.

## 5. Units and coordinate conventions

The early scaffold proposed Y-up, 1 unit = 1 metre, vehicle-local -Z forward. Cybercab source data states metres, right-handed, +X right, +Y up and +Z forward. The Cybercab GLB model metadata separately describes +X forward, +Y up and +Z right. The final project must choose one canonical world basis and implement explicit tested transforms for source world data and model-local axes.

Do not perform implicit axis swaps or sign flips.

## 6. Implementation quality

- Keep source data and adapter assumptions distinguishable.
- Use deterministic simulation steps for physics.
- Keep authoritative world/gameplay state outside rendering objects.
- Maintain clear ownership of wallet, vehicle damage, garage upgrades, traffic signals and environment state.
- Build and test incrementally.
- Verify browser playability and performance before calling the game complete.

## 7. Current implementation boundary

Revision 0.0.3 contains the source audit, feature matrix, a shared vehicle contract/catalogue, Cybercab source tuning presets and a first-pass bicycle/longitudinal vehicle simulator with unit tests.

It does not yet contain a complete browser game, final renderer, joined world, four-wheel tyre/suspension solver, garage UI, NPC traffic, pedestrians, Robotaxi route state machine or full integrated phone/HUD. These remain explicit tasks.
