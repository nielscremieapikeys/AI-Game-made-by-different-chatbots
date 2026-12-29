# AI Game Made by Different Chatbots

One shared 3D open-world driving game developed by multiple AI assistants. GitHub is the shared source of truth.

## Current direction

Build one integrated game from all three original sources in `archive/`. The current branch contains the first runnable application foundation: Three.js rendering, Rapier physics setup, an initial arcade rigid-body vehicle controller, a simple island blockout and a driving HUD.

The foundation is not yet a full prototype merge. The two Cybercab ZIP archives still require complete extraction and source-level inspection.

## Development setup

Requirements: Node.js 22.12+ and npm.

- Install: `npm install`
- Run locally: `npm run dev`
- Type check: `npm run typecheck`
- Production build: `npm run build`

Controls use physical keyboard codes for AZERTY: ZQSD (WASD positions), Space for handbrake and R to reset the vehicle.

## Project files

- `ARCHITECTURE.md` — integration architecture and owner authorization.
- `SPEC.md` — unified-game specification.
- `AGENTS.md` — instructions for AI contributors.
- `CURRENT_STATE.md` — evidence-backed implementation status.
- `TASKS.md` — prioritized development backlog.
- `DECISIONS.md` — technical decision records.
- `docs/integration/UNIFIED_GAME_INTEGRATION_MATRIX.md` — source inventory and integration mapping.
- `archive/` — original prototype sources.

## Important status note

A file in the backlog is not implemented just because it has been planned. A system is complete only after code exists and its required checks have passed.