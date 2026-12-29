# Instructions for AI contributors

This repository is the shared source of truth for one unified game. Work from the current GitHub state, not from assumptions or private chat history.

## Mission

Build one coherent, standalone, playable game by integrating the useful capabilities from:
- archive/Bayside Island Garage Edition.html
- archive/Cybercab-Robotaxi-Fase3-Polished-Playable.zip
- archive/Cybercab-Robotaxi-v0.54.0-production.zip

The two Cybercab ZIPs contain the same 105 normalised runtime files (identical CRC32); the Fase-3 ZIP adds two Windows launch helpers. Treat them as two packaging/release records of one runtime, not as two separate games.

## Required start-of-task procedure

1. Read README.md, ARCHITECTURE.md, SPEC.md, CURRENT_STATE.md, TASKS.md and relevant DECISIONS.md entries.
2. Fetch/pull the latest main and inspect recent commits before editing.
3. Inspect the actual files and tests involved. Do not assume a report proves implementation.
4. Check docs/integration/SOURCE_AUDIT.md and docs/integration/UNIFIED_GAME_INTEGRATION_MATRIX.md for source evidence and unresolved items.

## Development rules

- Owner-authorised full architecture, gameplay and prototype integration work is in scope.
- Do not preserve an old interface or folder merely because it existed in version 0.0.1. Change it when the integrated game needs a better design.
- Preserve unique useful functionality when overlapping source systems are consolidated.
- Keep source-specific tuning units and coordinate conventions explicit. Convert at boundaries; do not silently reinterpret fields.
- Keep system ownership clear: world owns placement; gameplay owns state and decisions; rendering owns presentation; garage owns ownership and customisation records; vehicle simulation owns vehicle dynamics and damage state.
- Use small, coherent commits, but do not avoid necessary cross-system changes solely to keep a diff tiny.
- Do not overwrite another contributor's uncommitted or newly pushed work. Re-fetch before publishing.
- Do not put secret keys, credentials or private tokens in the repository.

## Verification and reporting

- Run npm test for TypeScript build and unit tests after changing the vehicle core. Run relevant builds/tests for other subsystems as they are added.
- Report only checks that were actually run, with their result.
- Distinguish source evidence, implemented code, runtime-tested behaviour and assumptions.
- Do not claim the entire game is playable until a browser build is launched and its core loop is verified.
- Update CURRENT_STATE.md, TASKS.md, DECISIONS.md and CHANGELOG.md as meaningful work is completed.
- Push committed work and include exact commit hashes and file links in the handoff.
