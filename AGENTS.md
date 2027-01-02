# Instructions for AI contributors

This repository is the shared source of truth for one unified game. Work from the current GitHub state, not from assumptions or private chat history.

## Mission

Build one coherent, standalone, playable game by integrating the useful capabilities from:
- archive/Bayside Island Garage Edition.html
- archive/Cybercab-Robotaxi-Fase3-Polished-Playable.zip
- archive/Cybercab-Robotaxi-v0.54.0-production.zip

The two Cybercab ZIPs contain the same 105 normalised runtime files (identical CRC32); the Fase-3 ZIP adds two Windows launch helpers. Treat them as two packaging/release records of one runtime, not as two separate games.

## Current repository state (2027-01-02)

- `main` is the single active integration line (project revision 0.9.5). It passes `npm test` (232/232) and `npm run build`.
- Only three other branches are retained because they contain unique, unmerged work: `agent/freebuff-world-graphics`, `graphics/module-7-volumetrics` and `graphics/module-12-roads`. There are 0 open pull requests.
- Older documents and changelog entries mention branches that were merged or deleted on 2027-01-02. Treat those names as historical references, not active branches.
- Integration uploads live under `archive/integration-inputs/`. Root upload zips were removed after duplicate/superseded checks.
- Update `README.md`, `CURRENT_STATE.md`, `TASKS.md`, `DECISIONS.md`, `CHANGELOG.md` and the relevant `docs/` files when meaningful work is completed.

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

- Run `npm test` (TypeScript build and all Node tests) and `npm run build` after changes. Run the relevant browser smoke when changing loading, rendering or gameplay; state clearly when a browser smoke was not run.
- Report only checks that were actually run, with their result.
- Distinguish source evidence, implemented code, runtime-tested behaviour and assumptions.
- Do not claim the entire game is playable until a browser build is launched and its core loop is verified.
- Update CURRENT_STATE.md, TASKS.md, DECISIONS.md and CHANGELOG.md as meaningful work is completed.
- Push committed work and include exact commit hashes and file links in the handoff.
