# AI Game Made by Different Chatbots

A shared 3D open-world driving/city game developed by multiple AI assistants. GitHub is the durable source of truth so work can continue across chat sessions and providers.

## Goal

Integrate the useful functionality of the Bayside Island Garage Edition and the Cybercab Robotaxi project into one coherent, standalone game. The two Cybercab ZIP files are two packages of the same 105-file runtime payload, not separate games.

## Current revision

**Project revision:** 0.0.4  
**Status:** Source audit published; initial TypeScript vehicle foundation implemented and tested. The browser game runtime is not yet complete or playable.

## Source documentation

- Architecture and owner authorisation: ARCHITECTURE.md
- Game specification: SPEC.md
- Source audit: docs/integration/SOURCE_AUDIT.md
- Feature integration matrix: docs/integration/UNIFIED_GAME_INTEGRATION_MATRIX.md
- AI contributor instructions: AGENTS.md
- Current project state: CURRENT_STATE.md
- Task board: TASKS.md
- Architecture decisions: DECISIONS.md
- Changelog: CHANGELOG.md

## Active source foundation

- src/contracts/vehicle.ts: shared vehicle/input/motion contracts.
- src/world/vehicle-catalog.ts: eight Bayside cars and three Cybercab tuning variants.
- src/world/cybercab-presets.ts: source-extracted Cybercab tuning data.
- src/world/data/cybercab/: source-preserved road layout, Robotaxi waypoint, expansion and signal placement literals.
- src/core/vehicles/vehicle-simulator.ts: first-pass fixed-step vehicle motion foundation.

This early simulator is not the final Cybercab four-wheel/tire/suspension model. See DEC-004 and the integration matrix for remaining work.

## Requirements

- Node.js 20 or later.
- npm.
- TypeScript 5.8.3 is pinned as a development dependency.

## Commands

    npm install
    npm run typecheck
    npm test
    npm run build
    npm run extract:cybercab-world -- --bundle <path-to-extracted-index-bundle.js>

The current build compiles the engine-independent TypeScript foundation. A browser renderer, asset loader, complete world, garage, NPCs and Robotaxi game loop are still under development.
