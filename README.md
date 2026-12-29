# AI Game Made by Different Chatbots

A shared 3D open-world driving and city game developed by multiple AI assistants. GitHub is the durable source of truth so work can continue across chat sessions and providers.

## Goal

Integrate the useful functionality of the Bayside Island Garage Edition and the Cybercab Robotaxi project into one coherent, standalone game. The two Cybercab ZIP files are two packages of the same 105-file runtime payload, not separate games.

## Current revision

**Project revision:** 0.6.4  
**Status:** Playable Bayside/Vice Coast game with Cybercab vehicles, animated player entry/exit and cockpit, Robotaxi/Taxi Mode, police response, full clear-source palm/lamp rendering, a calibrated per-axle suspension adapter, ten Robotaxi stops and ten beacon-coloured pickup totems, all twelve source curb pickup/drop-off zones, and the connected Hotel Return Street. Full source physics fidelity, remaining city parity, hardware visual review and GPU profiling remain in progress.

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

The CI workflow also installs Playwright/Chromium and runs `tools/smoke-cybercab.cjs`. The latest verified run passed 65/65 automated tests, the Vite production build (69 modules), and the full Chromium smoke with `ready: true` and no browser errors. Coverage includes player entry/exit/cockpit, Cybercab driving, Robotaxi and Taxi Mode lifecycles, police response, weather/reflections, all 145 Vice Coast roads/sidewalks, 60 signalised crossing approaches, three interiors, ten Robotaxi stop links and totems, twelve source curb zones, four full curb routes, and the static JSON.parse extractor fixture that verifies the bundle is never executed. See `CURRENT_STATE.md` for the exact commit and remaining limitations.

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

Remaining work includes the full Cybercab nonlinear tyre/suspension and powertrain model, physical curb bay markings and shelters, remaining road/district/building/venue parity, deeper NPC and pedestrian behaviour checks, hardware-accelerated art review and real-GPU performance profiling. Latest 0.6.4 preview (READY): https://ai-game-made-by-different-chatbots-nm5sbv1gu.vercel.app (deployment `dpl_58eajq4mckVjJ6AhYUSXxTYEBp16`, commit `e172780daad9056a2191ea4dcb7d4298b2f50666`). HTML, JavaScript and CSS all returned HTTP 200. The existing production alias and `main` remain unchanged. Do not treat source-presence or a successful build as proof that every original feature is complete.
