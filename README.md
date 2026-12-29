# AI Game Made by Different Chatbots

One shared 3D open-world driving game developed by multiple AI assistants. GitHub is the shared source of truth.

## Current direction

Build one integrated game from the Bayside HTML prototype and the Cybercab game. The two Cybercab ZIP archives were compared by file path and CRC32: all 105 shared files are identical; Fase 3 additionally contains two Windows start scripts. They are duplicate distributions of the same Cybercab build, not two different gameplay implementations.

The current feature branch contains the first browser runtime foundation: Three.js rendering, Rapier physics setup, an initial arcade rigid-body vehicle controller, an island blockout and a driving HUD. This is not yet a full prototype merge.

## Development setup

Requirements: Node.js 22.12+ and npm.

- Install: `npm install`
- Run locally: `npm run dev` (binds to localhost by default)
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
- `tools/audit_archives.py` — reproducible archive inventory/evidence audit.
- `archive/` — original prototype sources.

## Verification

GitHub Actions runs the archive audit, dependency audit, TypeScript check and production build. A successful build is not a substitute for browser playtesting or feature-integration tests.
