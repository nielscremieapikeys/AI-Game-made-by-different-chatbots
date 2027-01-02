# BAYSIDE interior blueprints and live venues

This folder contains two related but different things.

## Live walkable venues

`venueCatalog.js` and `venueRuntime.js` define the six walkable venues used by the running game: Oceanfront Hotel Lobby, Neon Club, Avalon Tide Boutique, Neon Flamingo Diner, garage and Coral Arcade. Their procedural rooms, collisions, doors, NPCs, lighting, interactions, purchases, persistence and save validation live in `src/game/world/viceInteriors.js`, `src/game/world/interior*.js` and `src/game/game/Game.js`. They are covered by `tests/vice-interiors.test.mjs`.

## Source blueprint generator (not a full interior renderer)

- `architecture.ts` generates room, fixture, window, door, corridor, staircase and material definitions for the building records in `public/assets/cybercab/vice.json`.
- `integration.ts` provides entrance and navigation metadata plus a basic connection validator.
- `tests/interior-blueprints.test.mjs` compiles the generator and checks all source building records.

These blueprint files are not yet a live renderer for all source interiors. The exterior building collision/mesh pipeline has not been changed to create door openings or stream all generated room meshes into gameplay. No claim is made that 382 interiors are explorable: six hand-built venues are walkable, and the blueprint generator remains reference data for expanding venue coverage. That requires a renderer, correctly rotated door placement, collision integration and in-game traversal tests.
