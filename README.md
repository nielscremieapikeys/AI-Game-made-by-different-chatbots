# AI Game Made by Different Chatbots

A shared 3D open-world driving and city game developed by multiple AI assistants. GitHub is the durable source of truth so work can continue across chat sessions and providers.

## Goal

Integrate the useful functionality of the Bayside Island Garage Edition and the Cybercab Robotaxi project into one coherent, standalone game. The two Cybercab ZIP files are two packages of the same 105-file runtime payload, not separate games.

## Current revision

**Project revision:** 0.9.4 (photorealistic loading film + startup/adaptive rendering pass on consolidated `main`, 2027-01-02)  
**Main commit (verified merge):** `e14abe1`  
**Status:** Playable unified Bayside/Vice Coast game. The loading screen now plays an original photorealistic BAYSIDE film with four 2088×1128 stills, slow camera drift, crossfades, film grain, letterbox, scene captions and a poster fallback. A startup/performance pass (`e57d6f0`, merged in `e14abe1`) streams initial terrain, bounds GLB decode concurrency and yields between models, and adapts internal render resolution to frame pacing without switching off graphics features. All integration work merged to `main` on 2027-01-02 includes the recovered Bayside runtime, Vice Coast, three Cybercab dealer GLBs, animated entry/exit and cockpit, police siren/lightbar, Robotaxi/Taxi Mode with the Cybercab/Bayside Pod fleet, ten source stops and ten pickup totems, twelve legal curb zones and the connected Hotel Return Street, six walkable venues, the shared CityPulse city state, the photorealistic loading film plus the archived seven original rendered scenes, terrain Phase 1, PBR materials, god rays, reflections, HDRI sky, cascaded shadows, GTAO with the horizon fix, vegetation, dynamic weather and the Module 15 streetscape layer. The startup preload fix (`cdf9587`) loads the model pack and Vice Coast assets once before staged startup. Source-faithful Cybercab tyre/suspension/powertrain physics, full source district/building parity, physical pickup-bay visuals and real-GPU visual and frame-time review remain open.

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

On 2027-01-02, merged `main` at `e14abe1` passed:

- `npm test`: **40 test files, 231/231 tests passed** (TypeScript build plus Node tests), including the film-loading tests, startup single-preload regression, startup-performance tests and adaptive-resolution tests.
- `npm run build`: **passed**.

A browser preview of the dev server (run on `1ed2fbe`; the merge does not change the loading film code) showed the photorealistic loading film at 23% progress with the first still loaded at 2088×1128, then advancing its caption to Neon Rain and reaching 100% / Ready. The full Playwright smoke suite (`tools/smoke-cybercab.cjs`) was **not** re-run after this change. The CI workflow installs Playwright/Chromium and runs that smoke. Real-GPU profiling, real-GPU screenshots, hardware frame-time measurements and real low-end laptop measurements are still open.

## Loading film

The startup screen uses `src/loading/filmCinematicPlayer.js` and `filmTimeline.js` to play four original photorealistic film stills from `public/assets/cinematic/film/`: **Coastline at Golden Hour**, **Neon Rain**, **Marina at Magic Hour** and **Chasing the Sun**. Each frame holds for 6.5 seconds with a 1.6-second crossfade (26-second loop), slow timeline-driven camera drift, grain, vignette, letterbox bars, captions and a gold progress display. A reduced-motion preference keeps the framing still; a failed still falls back to the first photorealistic poster. The earlier seven-scene Blender-rendered loading videos remain in the repository as archive assets but are no longer started by the game. Preview: `docs/cinematic/loading-film-preview.jpg`.

## Startup and adaptive rendering

The merge also includes the startup/performance pass (`e57d6f0`): initial terrain uses the normal streaming budget, Vice Coast GLB decoding uses 1–3 bounded workers with yields between models, legacy cinematic videos request metadata first, hidden tabs skip simulation/presentation updates, and `src/game/render/performanceScaling.js` adapts internal render resolution with hysteresis without disabling high-tier AO, bloom, reflections, weather, shadows or PBR materials. Details: `docs/performance/STARTUP_AND_ADAPTIVE_RESOLUTION.md`. Real low-end laptop measurements remain open.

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
- `src/loading/`: photorealistic film player and timeline, original seven-scene video pipeline retained as archive, progressive module loader, loading bus and loading screen.
- `public/assets/bayside/`: Bayside model pack, textures and audio.
- `public/assets/cybercab/`: Cybercab GLB models, audio and Vice Coast world data.
- `public/assets/cinematic/`: four photorealistic loading film stills under `film/`, plus the seven archived original Blender-rendered loading clips (MP4, WebM, JPG poster).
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
- Startup and adaptive rendering notes: `docs/performance/STARTUP_AND_ADAPTIVE_RESOLUTION.md`

## Remaining work

Remaining work includes the full Cybercab nonlinear tyre/suspension and powertrain model, physical curb bay markings and shelters, remaining road/district/building/venue parity, deeper NPC and pedestrian behaviour checks, a fresh full browser smoke on consolidated `main`, real-GPU visual review and hardware performance profiling. Do not treat source presence or a successful build as proof that every original feature is complete.
