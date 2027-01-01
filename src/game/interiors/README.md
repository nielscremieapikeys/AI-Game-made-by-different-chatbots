# BAYSIDE interior blueprints

This folder contains the archive's archetype-driven interior design data and exterior entrance/path metadata.

## Current integration boundary

- `architecture.ts` generates room, fixture, window, door, corridor, staircase and material definitions for the building records in `public/assets/cybercab/vice.json`.
- `integration.ts` provides entrance and navigation metadata plus a basic connection validator.
- `tests/interior-blueprints.test.mjs` compiles the generator and checks all source building records.

These files are now part of the tested codebase, but they are **not yet a live 3D interior renderer**. The current exterior building collision/mesh pipeline has not been changed to create door openings or stream these generated room meshes into gameplay. No claim is made that 382 interiors are currently explorable. That requires a separate renderer, correctly rotated door placement, collision integration, and in-game traversal tests.
