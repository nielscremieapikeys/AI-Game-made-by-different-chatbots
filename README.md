# AI Game Made by Different Chatbots

A shared 3D open-world driving and city game developed by multiple AI assistants. GitHub is the durable source of truth so work can continue across chat sessions and providers.

## Goal

Integrate the useful functionality of the Bayside Island Garage Edition and the Cybercab Robotaxi project into one coherent, standalone game. The two Cybercab ZIP files are two packages of the same 105-file runtime payload, not separate games.

## Current revision

**Project revision:** 0.9.2 (consolidated `main`, 2027-01-02)  
**Main commit (verified):** `cdf958707e8475529b9c4d48bcb091af3210b7af`  
**Status:** Playable unified Bayside/Vice Coast game. All integration work merged to `main` on 2027-01-02 includes the recovered Bayside runtime, Vice Coast, three Cybercab dealer GLBs, animated entry/exit and cockpit, police siren/lightbar, Robotaxi/Taxi Mode with the Cybercab/Bayside Pod fleet, ten source stops and ten pickup totems, twelve legal curb zones and the connected Hotel Return Street, six walkable venues, the shared CityPulse city state, cinematic loading with seven original rendered scenes, terrain Phase 1, PBR materials, god rays, reflections, HDRI sky, cascaded shadows, GTAO with the horizon fix, vegetation, dynamic weather and the Module 15 streetscape layer. The startup preload fix (`cdf9587`) loads the model pack and Vice Coast assets once before staged startup. Source-faithful Cybercab tyre/suspension/powertrain physics, full source district/building parity, physical pickup-bay visuals and real-GPU visual and frame-time review remain open.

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

On 2027-01-02, consolidated `main` at `cdf9587` passed:

- `npm test`: **37 test files, 213/213 tests passed** (TypeScript build plus Node tests), including the startup single-preload regression.
- `npm run build`: **passed**.

The CI workflow installs Playwright/Chromium and runs `tools/smoke-cybercab.cjs`. A full browser smoke has **not** been re-run on this consolidated `main` in the latest documentation pass. Earlier browser evidence (software WebGL/SwiftShader, `ready: true`, `errors: []`) was recorded on the integration branches that are now merged; see `CHANGELOG.md` and `CURRENT_STATE.md` for the exact historical runs and limits. Real-GPU profiling, real-GPU screenshots and hardware frame-time measurements are still open.

## Graphics status

The merged graphics stack contains Module 1 (god rays), Module 2 (reflections), Module 3 (HDRI sky and atmosphere), Module 4 (cascaded shadows), Module 5 (GTAO ambient occlusion, including the horizon initialisation fix), Module 6 (procedural PBR materials), Module 8 (vegetation), Module 13 (dynamic weather) and Module 15 (streetscape), plus Phase 1 terrain. Module 9 added the six walkable venues. Module 7 (volumetrics) and Modules 10–12 (water/terrain/roads) exist only on retained branches; see the branch table below. The overall VIS-001 visual target remains IN PROGRESS until a real-GPU review is done.

## Repository state

`main` is the only active integration line. On 2027-01-02, `integration/bayside-cohesive` was merged into `main` and 33 merged or superseded branches were deleted; there are **0 open pull requests**.

Branches kept because they contain unique, unmerged work:

| Branch | Tip | Why it is kept |
|---|---|---|
| `agent/freebuff-world-graphics` | `ee44c4f` | Separate sky/water/weather/post-processing/vegetation/facade graphics upgrade. It conflicts with the graphics now on `main` in 10 files and needs manual integration. |
| `graphics/module-7-volumetrics` | `915705d` | Module 7 volumetrics is not part of `main`. |
| `graphics/module-12-roads` | `86f5764` | Cumulative Module 10 (water), Module 11 (terrain) and Module 12 (roads) work that is not part of `main`. |

The `module9-complete.zip` upload and the duplicate root `samenhang-bestanden.zip` upload were removed. The integration upload bundles are kept with provenance under `archive/integration-inputs/`; the original prototypes remain under `archive/`.

## Current implementation

- `src/game/`: active Bayside/Vice Coast runtime (world, vehicles, Robotaxi fleet, traffic, pedestrians, interiors, CityPulse, weather, rendering, UI, save).
- `src/loading/`: seven-scene original video cinematic player, progressive module loader, loading bus and loading screen.
- `public/assets/bayside/`: Bayside model pack, textures and audio.
- `public/assets/cybercab/`: Cybercab GLB models, audio and Vice Coast world data.
- `public/assets/cinematic/`: seven original Blender-rendered loading clips (MP4, WebM, JPG poster).
- `src/contracts/`, `src/world/*.ts`, `src/core/`: earlier engine-independent TypeScript vehicle/data foundation. It remains tested reference material; it is not the active runtime vehicle controller.
- `archive/`: immutable source prototypes, integration uploads and provenance.
- `tools/`: world extraction, smoke runners, cinematic render/encode scripts and archive integration helpers.

The playable runtime includes Bayside Island and Vice Coast, driving, garage/dealership/workshop, traffic, pedestrians, signals, Robotaxi/Summon and the Robotaxi fleet, Taxi Mode, phone/HUD, weather, day/night, six walkable Vice Coast venues and the Cybercab integration described in `CURRENT_STATE.md`.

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
- Graphics module notes: `docs/graphics/`
- Visual target: `docs/visual-target/README.md`
- Loading cinematic pipeline: `docs/cinematic/README.md`

## Remaining work

Remaining work includes the full Cybercab nonlinear tyre/suspension and powertrain model, physical curb bay markings and shelters, remaining road/district/building/venue parity, deeper NPC and pedestrian behaviour checks, a fresh full browser smoke on consolidated `main`, real-GPU visual review and hardware performance profiling. Do not treat source presence or a successful build as proof that every original feature is complete.
