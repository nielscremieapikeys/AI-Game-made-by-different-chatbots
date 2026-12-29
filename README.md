# AI Game Made by Different Chatbots

A shared 3D open-world driving and city game developed by multiple AI assistants. GitHub is the durable source of truth so work can continue across chat sessions and providers.

## Goal

Integrate the useful functionality of the Bayside Island Garage Edition and the Cybercab Robotaxi project into one coherent, standalone game. The two Cybercab ZIP files are two packages of the same 105-file runtime payload, not separate games.

## Current revision

**Project revision:** 0.6.3  
**Status:** Playable Bayside/Vice Coast game with Cybercab vehicles, animated player entry/exit and cockpit, Robotaxi/Taxi Mode, police response, full clear-source palm/lamp rendering, a calibrated per-axle suspension adapter, ten official Robotaxi stops and ten beacon-coloured pickup totems. Full source physics fidelity, remaining curb/world parity, hardware visual review and GPU profiling remain in progress.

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

The CI workflow also installs Playwright/Chromium and runs `tools/smoke-cybercab.cjs`. The latest verified run passed 59/59 automated tests, the Vite production build (68 modules), and the full Chromium smoke with no console/network errors. Coverage includes player entry/exit/cockpit, Cybercab driving, Robotaxi and Taxi Mode lifecycles, police response, weather/reflections, all 142 Vice Coast roads/sidewalks, 60 signalised crossing approaches, three interiors, all ten source Robotaxi stop lane links three full routes to source bays and ten rendered pickup totems. See `CURRENT_STATE.md` for the exact commit and remaining limitations.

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

Remaining work includes the full Cybercab nonlinear tyre/suspension and powertrain model, the separate 12 curb pickup/drop-off zones and remaining road/district/building/venue parity, deeper NPC and pedestrian behaviour checks, hardware-accelerated art review and real-GPU performance profiling. Latest 0.6.3 preview (READY): https://ai-game-made-by-different-chatbots-jlzvknf17.vercel.app (deployment `dpl_AwDCd6LUdVgyPemdmLavMDmSSL5T`, built from `aa70569ecc5d92dfa6356ba3e2ca493349f81dd2`; runtime code was verified at `0978362e6c49145df3f424a895eea417b984f442`). HTML, JavaScript and CSS all returned HTTP 200. The existing production alias and `main` remain unchanged. Do not treat source-presence or a successful build as proof that every original feature is complete.
