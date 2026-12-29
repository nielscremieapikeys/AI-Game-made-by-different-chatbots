# AI Game Made by Different Chatbots

A shared 3D open-world driving and city game developed by multiple AI assistants. GitHub is the durable source of truth so work can continue across chat sessions and providers.

## Goal

Integrate the useful functionality of the Bayside Island Garage Edition and the Cybercab Robotaxi project into one coherent, standalone game. The two Cybercab ZIP files are two packages of the same 105-file runtime payload, not separate games.

## Current revision

**Project revision:** 0.6.5  
**Status:** Playable unified Bayside/Vice Coast game with Cybercab vehicles, animated entry/exit and cockpit, Robotaxi/Taxi Mode, police response, full clear-source palm/lamp rendering, all twelve source curb pickup/drop-off zones and the connected Hotel Return Street. The first VIS-001 lighting pass adds rounded clouds, softer lighting/shadows and day/night-controlled Vice Coast GLB lamp emissives. Full visual-target work, source-faithful vehicle physics, city parity and real-GPU profiling remain in progress.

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

The CI workflow also installs Playwright/Chromium and runs `tools/smoke-cybercab.cjs`. The latest verified run (commit `fcf24d7`, GitHub Actions run https://github.com/nielscremieapikeys/AI-Game-made-by-different-chatbots/actions/runs/52617550312) passed 71/71 automated tests, the Vite production build (69 modules), and the full Chromium smoke with `ready: true` and `errors: []`. The smoke also verifies that Vice Coast streetlamp GLB emissives are off at midday and increase through sunset into night. Coverage includes player entry/exit/cockpit, Cybercab driving, Robotaxi and Taxi Mode lifecycles, police response, weather/reflections, all 145 Vice Coast roads/sidewalks, 60 signalised crossing approaches, three interiors, ten Robotaxi stop links and totems, twelve source curb zones, four full curb routes, and the static JSON.parse extractor fixture that verifies the bundle is never executed. See `CURRENT_STATE.md` for the exact commit and remaining limitations.

## Graphics update (0.6.5)

The first graphics pass is implemented in the existing renderer: rounded domain-warped cumulus clouds with softened horizon fade, a lower-cost reflection cloud path, shared cloud coverage for night-star visibility, softer PCF shadows, slightly stronger sky/environment fill, restrained colour saturation and day/night-controlled emissive bulbs in the Vice Coast Art Deco streetlamp GLB. This is not the end of VIS-001: real-GPU screenshots, frame-time measurements and further material, water, model and effects work remain open.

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

Remaining work includes the full Cybercab nonlinear tyre/suspension and powertrain model, physical curb bay markings and shelters, remaining road/district/building/venue parity, deeper NPC and pedestrian behaviour checks, hardware-accelerated art review and real-GPU performance profiling. Latest 0.6.5 branch preview (READY): https://ai-game-made-by-different-chatbots-rbaxwuz82.vercel.app (deployment `dpl_3jwuhqKvFJ4dPXowKrZhbfh41wPX`, source commit `62f14a61b79ca1da386d40c565f6b00d4c292b51`). This is a preview deployment only; the existing production alias and `main` remain unchanged. Do not treat source-presence or a successful build as proof that every original feature is complete.
