# Changelog

## [Unreleased] - 2026-12-30 - Module 10: Advanced Ocean & Water Rendering

### Added
- New ocean module `src/game/render/water/`: 8-wave Gerstner sea plus 4 detail waves, analytic normals, Schlick Fresnel, sun/moon specular glitter, planar reflection (mirrored camera with oblique clipping, HDR target), depth-aware refraction (colour + depth target, rejected samples in front of water), seabed-driven depth colour and subsurface scattering, shoreline swash, rolling breakers, weather whitecaps, foam rings around pier pilings/edges, rain ripples and lightning flash.
- Quality tiers `low` (no extra passes, 25,728 triangles), `medium` (reduced passes, alternating after the first frame, 45,056 triangles) and `high` (half-resolution reflection + refraction every frame, 96,000 triangles) wired to the existing graphics setting.
- `tests/water.test.mjs` (11 tests), `tools/smoke-water.cjs` headless water verification and `window.bayside.water()` / `window.bayside.renderOnce()` debug hooks.
- `docs/graphics/WATER.md` with the system, shader and quality overview.

### Changed
- `src/game/render/water.js` is now a compatibility wrapper around the new module (keeps `TA`, `EA`, `bA` exports); `buildWorld.js` adds pier foam emitters, `Game.js` calls `ocean.update` and `ocean.prepare` each frame and syncs quality/weather.
- The ocean follows the existing sky, fog, day/night, rain/storm and lightning systems through shared uniforms.

### Verification
- `npm test`: 27/27 pass. `npm run typecheck`: exit 0. `npm run build`: succeeds.
- Headless Chromium (software WebGL): 9 water scenarios (day, pier/shore, sunset, night Vice Coast, rain, low/medium/high, gameplay chase) rendered without console errors or `gl.getError()`. Real-GPU frame time not measured.

## [0.2.0] - 2026-12-29

### Added
- **Vice Coast**, the Cybercab city, in the same world as Bayside Island: causeway from the East Shore, 80 junctions, ~140 road segments, 382 buildings (Art Deco models along Ocean Drive, neon, lit windows at night), palms, lamps, café terraces, beach and sea wall.
- Traffic, pedestrians, signals, minimap, phone map, Robotaxi destinations and two discoveries cover Vice Coast automatically.
- Cybercab models and audio copied to `public/assets/cybercab/`; `tools/build-vice-data.py` produces `vice.json`.

### Changed
- World enlarged from 3.6 km to 5.6 km; Island Ring Road split at the causeway junction.

## [0.1.0] - 2026-12-29

### Added
- **First playable build.** The full Bayside game recovered from its production bundle into ~50 ES modules (`src/game/`), using npm `three` and Rapier, with Vite.
- Bayside textures, audio and model pack extracted to `public/assets/bayside/`.
- Headless browser smoke test (`tools/smoke.cjs`, `tools/smoke-play.cjs`).

### Fixed
- Regenerated `src/world/data/cybercab/*.json` with the existing extractor; `main-road-layout.json` on main was invalid JSON (one test failed).

### Changed
- `tsc` now writes to `build/` (Vite owns `dist/`).

## [0.0.4] - 2026-12-29

### Added
- Added a static TypeScript-AST extractor for six Cybercab JavaScript-literal world schema values; the source application bundle is not executed.
- Preserved the Cybercab main road layout, 10 Robotaxi route stops, five expansion sockets, five connectors, traffic-rule token and four supplemental traffic-light poles as source JSON data.
- Added a world-data manifest and repeatable extraction instructions.
- Added six automated tests for extracted source-world data and reference integrity.
- Updated the source audit, feature matrix, task board and project handoff state.

### Verification
- npm test: passed, 16/16 tests.

## [0.0.3] - 2026-12-29

### Added
- Published a source audit for the Bayside HTML game and both Cybercab ZIP packages.
- Compared both Cybercab ZIPs: 105 normalised runtime files are identical; Fase-3 adds two Windows launch scripts.
- Added the source-to-runtime integration matrix with evidence and unresolved work recorded per system.
- Added AGENTS.md, CURRENT_STATE.md, TASKS.md and DECISIONS.md for cross-AI continuity.
- Added a strict TypeScript project baseline and npm build/typecheck/test commands.
- Added shared vehicle contracts and a source-backed catalogue containing all eight Bayside vehicle definitions.
- Extracted all three Cybercab tuning presets into the active source tree.
- Added a deterministic first-pass bicycle/longitudinal vehicle simulator and fixed-step runner.
- Added 10 automated tests covering catalogue data, motion, input bounds and fixed-step limits.

### Verification
- tsc --noEmit -p tsconfig.json: passed.
- npm test: passed, 10/10 tests.

### Limitations
- The browser game is not yet playable from this revision.
- The current vehicle simulator is a first-pass model, not the full Cybercab four-wheel physics port.
- Full browser regression, asset visual review and audio auditioning remain pending.

## [0.0.2] - 2026-12-29

### Changed
- Superseded the documentation-only 0.0.1 scope with the owner's explicit authorization to build one unified game from all three archived source entries.
- Replaced legacy architecture restrictions with broad authority to refactor the repository, redesign architecture, change interfaces and implement gameplay.
- Replaced the reference-only archive policy with a source-material policy permitting inspection, extraction, reuse, adaptation and integration of prototype code and assets.
- Updated the project specification to require a complete feature inventory and an integration disposition for every relevant feature from every source.
- Clarified that overlapping systems must preserve the union of useful capabilities.

## [0.0.1] - 2026-12-29

### Added
- Created the initial documentation-only repository baseline and source directories.

### Historical context
- The original documentation-only and prototype-isolation restrictions were superseded by version 0.0.2.
