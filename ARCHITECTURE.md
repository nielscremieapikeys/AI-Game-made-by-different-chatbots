# ARCHITECTURE.md

## 1. Current owner authorization

**Effective 2026-12-29: the project is in full unified-game integration mode.**

The human owner has explicitly superseded the old documentation-only scope and legacy restrictions. The previous mandatory handoff rule and any earlier wording that prevented implementation or structural changes are no longer in force.

AI contributors are authorized to:
- Write gameplay and runtime code.
- Rebuild or replace the architecture.
- Add, edit, move, rename, replace, or remove files and directories.
- Change, merge, or redesign existing names, interfaces, contracts, schemas, and public APIs.
- Select or change programming languages, engines, build tools, physics systems, and libraries when justified by the unified-game requirements.
- Inspect, extract, copy, adapt, rewrite, and integrate source code and assets from all three archived prototypes.
- Replace the current folder layout with a better structure.

Do not treat version 0.0.1 documents, provisional defaults, or earlier restricted tasks as a veto on the current owner authorization. The owner has authorized the broad integration objective; contributors do not need separate permission for every implementation or refactoring decision within that objective.

## 2. Single project objective

Build one coherent, standalone, playable game that combines the relevant functionality of all three original game prototypes.

This must be one integrated experience with shared world, gameplay, vehicles, systems, presentation, and user experience. It must not be three independent games merely presented through one launcher.

The unified game should retain the full set of useful capabilities from the source projects. Overlapping systems should be reconciled into a coherent implementation without losing unique behaviours, options, modes, settings, or functionality.

## 3. Authoritative project state

- The latest committed state of the GitHub repository is the shared project state.
- Read the current branch and files before continuing work.
- Do not rely on private chat history as the only record of a technical decision or implementation status.
- Keep project documentation, task status, and known issues aligned with the actual code.
- When a change is committed, report its commit and the files it changed.
- A claim that something works must be backed by an actual build, run, or test appropriate to the change.

## 4. Prototype source material

The three original source files are:

1. `archive/Bayside Island Garage Edition.html`
2. `archive/Cybercab-Robotaxi-Fase3-Polished-Playable.zip`
3. `archive/Cybercab-Robotaxi-v0.54.0-production.zip`

Inspect the HTML source and fully inspect both ZIP archives, including their internal files, projects, scripts, assets, configuration, and documentation.

There is **no blanket ban** on reusing or importing material from `archive/`. Contributors may extract, reuse, port, adapt, directly integrate, or rewrite prototype code and assets according to technical suitability. Choose the most reliable approach for the final architecture.

The aim is to create one unified active project. Do not leave essential features available only in an isolated prototype that the final game cannot access.

Historical integration uploads are archived under `archive/integration-inputs/`. They are provenance and integration inputs, not active runtime dependencies.

Keep source attribution and provenance understandable when moving assets or code. Preserve original source archives when practical, but archive preservation must not block required integration work.

## 5. Integration principles

### Feature completeness

Create and maintain a source-to-unified-game integration inventory. Every meaningful feature discovered in each prototype must receive an explicit disposition, such as:
- Integrated as-is.
- Integrated after adaptation.
- Combined with another implementation.
- Reimplemented with equivalent or greater capability.
- Blocked pending investigation.

Do not silently omit a feature.

### Overlapping systems

When multiple prototypes implement the same category of system:
- Compare their actual behaviours and capabilities.
- Identify unique features, controls, modes, settings, data, and edge cases.
- Consolidate the system where practical.
- Preserve the union of useful capabilities in the unified implementation.
- Avoid retaining redundant internal implementations when one complete system can represent them.
- Record any unavoidable incompatibility and the chosen resolution.

A duplicate label does not prove duplicate functionality. Inspect before deciding.

### Architecture

The playable runtime lives in `src/game/` as JavaScript ES modules using Three.js `0.188.0` and Rapier `0.19.3`, built with Vite from `src/main.js`. Loading and startup live in `src/loading/` (video cinematic player, progressive module loader, loading bus and screen). The earlier `src/core/`, `src/world/*.ts`, `src/contracts/` TypeScript tree is a tested reference foundation, not the active runtime controller. Keep or replace any layout when the integrated game needs it.

One world-coordinate and unit convention applies in the runtime, with explicit tested transforms at source-data and GLB boundaries. Conversions must stay named and tested.

### Runtime integration

Design the final game around shared authoritative state and coordinated systems. The world, simulation, vehicles, NPCs, UI, and rendering should cooperate as parts of one game rather than as unrelated prototype subsystems.

Use explicit contracts where they improve multi-AI collaboration, but evolve those contracts freely when integration requires it.

## 6. Multi-AI collaboration

Any AI assistant may continue development from the repository.

At the beginning of a work session:
1. Read this document and `SPEC.md`.
2. Inspect the actual current branch, relevant files, and recent commits.
3. Review current task and project-status documents if present.
4. Identify what is already implemented before changing it.

While working:
- Work toward the unified-game objective.
- Use technical judgment; do not preserve legacy structure merely because it exists.
- Coordinate overlapping work through commits, branches, or pull requests where useful.
- Avoid overwriting uncommitted or concurrent work without checking it.
- Keep changes coherent and testable.

When handing off:
- Record completed work and exact files changed.
- Record current in-progress work and the next concrete action.
- Record build/test commands and their actual results.
- Record known bugs, incomplete integrations, and unresolved decisions.
- Push committed work so the next AI can retrieve it.

These are collaboration practices, not a restriction against broad implementation or refactoring.

## 7. Quality and verification

Build and test the game incrementally. Verify important integrations rather than relying on visual inspection or assumptions alone.

Priorities include:
- One playable, integrated experience.
- Functional completeness across all three prototypes.
- Consistent controls, world state, and player experience.
- Stable runtime and asset loading.
- Visual quality and performance.
- Clear, maintainable modules and contracts.
- Reproducible setup and build instructions.

## 8. Architecture decisions

Document major decisions and their reasoning, especially:
- Final engine, language, and build system.
- World-coordinate system and units.
- Physics and vehicle simulation.
- World composition and streaming.
- NPC and traffic architecture.
- UI and interaction model.
- Asset pipeline.
- Save/persistence and networking, if implemented.

Existing decisions may be revised as evidence from integration work becomes available. The current owner objective takes precedence over obsolete baseline assumptions.

## 9. Current architecture snapshot (2027-01-02)

- `src/main.js`: preloads the model pack and Vice Coast assets, runs the live 3D loading film, then imports the game in progressive stages and exposes `gameReady`.
- `src/game/`: active game. Key subsystems: `world/` (Bayside/Vice Coast, terrain, streetscape, interiors, signals), `vehicles/` (Rapier controller, Cybercab GLBs, cockpit), `robotaxi/` (stops, curbs, autopilot, service, fleet), `city/cityPulse.js` (shared time/weather/pricing/pedestrian state), `traffic/`, `render/` (graphics Modules 1–6, 8, weather/rain helpers, water), `weather/` (Module 13 model/quality/types), `interiors/` (venue catalog/runtime and source blueprints), `phone/`, `ui/`, `garage/`, `economy/`, `audio/`, `assets/`.
- `src/loading/`: active live 3D WebGL loading film (`filmCinematicPlayer.js`, `filmTimeline.js`, `filmScenes.js`, `scenes3d/kit.js`, `scenes3d/cybercabAsset.js` and `scenes3d/{cybercabPickup,jewelryGetaway,parkPond,casinoFloor}.js`). Curb Pickup loads the in-game Cybercab GLB (`aurum_cab.glb`), normalizes it to 1.95 x 1.22 x 4.5 m, re-hinges its camera-side door at the roof edge and gets a rendered studio environment map (PMREM) on the car materials only; the rider rig has knee joints for the climb-in and seated pose, and the camera sits further down the near pavement across the street with a 12-degree long lens from the car's front-left quarter so the front reads wider than the side; narrow screens use `frameCamera`'s `dolly` pull-back to keep that angle; staged camera cuts then move to a same-side camera during climb-in, a centred cabin camera through the windscreen as the door closes and a fixed road camera on departure. Legacy rendered-video pipeline retained as archive (`videoCinematicPlayer.js`, `cinematicTimeline.js`), `progressive.js`, `loadingBus.js`, `loadingScreen.js`.
- `public/assets/`: Bayside pack, Cybercab models/audio/data and the archived seven original cinematic clips with posters; the active 3D loading film is built from code with no image, video, font or audio files; its only asset is the game's own `cybercab/models/aurum_cab.glb` Cybercab in Curb Pickup.
- `src/contracts/`, `src/world/*.ts`, `src/core/`: TypeScript reference contracts, catalogues, source presets and first-pass simulator.
- Graph and data: `src/game/world/viceLayout.js`, `laneNetwork.js`, `src/world/data/cybercab/`.
- Startup performance: `src/game/render/performanceScaling.js` adapts internal render resolution to frame pacing; terrain streams with its normal budget, GLB decode concurrency is bounded and yields between models, hidden tabs skip simulation/presentation, and legacy cinematic videos request metadata first (`docs/performance/STARTUP_AND_ADAPTIVE_RESOLUTION.md`).
- Tests: 40 files under `tests/`, 233 tests; `npm test` and `npm run build` pass on `main` at `c9207a0`. A real loading-screen probe, a temporary seek page and an overlay-layout replica confirmed the four live 3D loading scenes, the front-left-quarter camera, the in-game Cybercab sit-in and the portrait dolly framing; the cloud browser did not reach game-ready/disposal, and real-GPU, real phone-device, real low-end laptop and full-smoke verification remain tracked in `TASKS.md`.
