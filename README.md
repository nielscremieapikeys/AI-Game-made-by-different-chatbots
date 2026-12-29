# AI Game Made by Different Chatbots

A shared 3D open-world driving and city game developed by multiple AI assistants. GitHub is the durable source of truth so work can continue across chat sessions and providers.

## Goal

Integrate the useful functionality of the Bayside Island Garage Edition and the Cybercab Robotaxi project into one coherent, standalone game. The two Cybercab ZIP files are two packages of the same 105-file runtime payload, not separate games.

## Current revision

**Project revision:** 0.5.0  
**Status:** Playable browser game based on the recovered Bayside runtime, with Cybercab player vehicles, Robotaxi GLB, night graphics and police siren integrated on the active development branch. Manual visual review and several source-world systems are still in progress.

## Run the game

Requirements: Node.js 20 or later and npm.

```bash
npm ci
npm run dev
```

Open the Vite URL shown in the terminal. The running game uses Three.js and Rapier. Add `?debug` to the URL to expose the browser smoke-test diagnostics.

## Verification

```bash
npm test
npm run build
```

The CI workflow also installs Playwright/Chromium and runs `tools/smoke-cybercab.cjs`. That browser check covers dealer previews, Cybercab purchase/driving, Robotaxi rendering, day/sunset/night profiles, bounded night lighting in both city areas, and police siren/lightbar interaction.

## Current implementation

- `src/game/`: recovered Bayside runtime, now the source of truth for the playable game.
- `public/assets/bayside/`: Bayside model pack, textures and audio.
- `public/assets/cybercab/`: Cybercab GLB models, audio and Vice Coast world data.
- `src/contracts/`, `src/core/`, `src/world/*.ts`: earlier engine-independent TypeScript vehicle/data foundation. It remains a reference and testable foundation; it is not yet the active runtime vehicle controller.
- `archive/`: immutable source prototypes and provenance.

The playable runtime currently includes Bayside Island, Vice Coast, driving, garage/dealership, traffic, pedestrians, Robotaxi/Summon, phone/HUD, weather, day/night, three walkable Vice Coast interiors (hotel lobby, nightclub and boutique), and the Cybercab integration described in `CURRENT_STATE.md`.

## Source documentation

- Architecture and owner authorisation: `ARCHITECTURE.md`
- Game specification: `SPEC.md`
- Source audit: `docs/integration/SOURCE_AUDIT.md`
- Feature integration matrix: `docs/integration/UNIFIED_GAME_INTEGRATION_MATRIX.md`
- AI contributor instructions: `AGENTS.md`
- Current project state: `CURRENT_STATE.md`
- Task board: `TASKS.md`
- Architecture decisions: `DECISIONS.md`
- Changelog: `CHANGELOG.md`

## Remaining work

The current active branch still needs hardware-accelerated visual review of vehicle orientation/materials/wheels, Robotaxi doors and night presentation; deeper integration of Cybercab sidewalks, crosswalks, signals, building interiors and marina data; full traffic/pedestrian/Robotaxi regression; and measured performance on a real GPU. Do not treat source-presence or a successful build as proof that every original feature is complete.
