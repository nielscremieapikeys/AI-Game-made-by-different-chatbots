# AI Game Made by Different Chatbots

A shared 3D open-world driving and city game developed by multiple AI assistants. GitHub is the durable source of truth so work can continue across chat sessions and providers.

## Goal

Integrate the useful functionality of the Bayside Island Garage Edition and the Cybercab Robotaxi project into one coherent, standalone game. The two Cybercab ZIP files are two packages of the same 105-file runtime payload, not separate games.

## Current revision

**Project revision:** 0.6.9  
**Status:** Playable unified Bayside/Vice Coast game with Cybercab vehicles, animated entry/exit and cockpit, Robotaxi/Taxi Mode, police response, full clear-source palm/lamp rendering, all twelve source curb pickup/drop-off zones and the connected Hotel Return Street. The first VIS-001 lighting pass adds rounded clouds, softer lighting/shadows and day/night-controlled Vice Coast GLB lamp emissives. The first PBR material pass adds linear roughness variation to roads, asphalt, paver sidewalks and concrete while preserving existing normal/albedo maps. Phase 1 terrain adds packed detail shading, triplanar rock, wet shoreline, biome/AO variation, a 56/28-segment HIGH/LOW lattice, LOD-specific feathered roadbed clearance (0.65 m LOW, 0.15 m HIGH), seamless HIGH/LOW borders and live load/unload refresh. Full visual-target work, Phase 2 asphalt, water/models/effects, source-faithful vehicle physics, city parity and real-GPU profiling remain in progress.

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

The CI workflow also installs Playwright/Chromium and runs `tools/smoke-cybercab.cjs`. The latest verified material pass (commit `652b1ac9f9af849da48c32c258610de72fb324da`, GitHub Actions PR run https://github.com/nielscremieapikeys/AI-Game-made-by-different-chatbots/actions/runs/52619912474) passed **72/72 automated tests**, the Vite production build (69 modules), and the full Chromium smoke with `ready: true` and `errors: []`. The smoke checks Vice Coast streetlamp emissives across midday/sunset/night, plus live roughness/normal map presence and linear roughness colour space for roads, asphalt, paver sidewalks and concrete. Coverage includes player entry/exit/cockpit, Cybercab driving, Robotaxi and Taxi Mode lifecycles, police response, weather/reflections, all 145 Vice Coast roads/sidewalks, 60 signalised crossing approaches, three interiors, ten Robotaxi stop links and totems, twelve source curb zones, four full curb routes, and the static JSON.parse extractor fixture that verifies the bundle is never executed. See `CURRENT_STATE.md` for the exact commit and remaining limitations.

## Graphics update (0.6.6)

Two VIS-001 passes are now in the existing renderer. The lighting pass adds rounded cumulus clouds, cheaper reflection-map clouds, softer PCF shadows, more sky fill, restrained saturation and day/night-controlled Vice Coast streetlamp GLB emissives. The material pass connects the recovered asphalt roughness texture to road/asphalt materials and generates deterministic linear-space roughness maps for pavers and concrete, preserving existing albedo and normal maps. The overall target is still IN PROGRESS: richer wet/dirt/sand/wood variants, water, models, effects, real-GPU screenshots and frame-time measurements remain open.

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

Remaining work includes the full Cybercab nonlinear tyre/suspension and powertrain model, physical curb bay markings and shelters, remaining road/district/building/venue parity, deeper NPC and pedestrian behaviour checks, hardware-accelerated art review and real-GPU performance profiling. Latest 0.6.6 branch preview (READY): https://ai-game-made-by-different-chatbots-kp8b5tvtw.vercel.app (deployment `dpl_B6U1QUTzmuaQqY5PkvPBD9F4k35F`, source commit `652b1ac9f9af849da48c32c258610de72fb324da`). This is a preview deployment only; the existing production alias and `main` remain unchanged. Do not treat source-presence or a successful build as proof that every original feature is complete.
