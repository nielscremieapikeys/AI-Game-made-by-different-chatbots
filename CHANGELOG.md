# Changelog

## [Unreleased] - 2026-12-31 - Module 12: AAA Roads & Street Infrastructure

### Added
- New road module `src/game/world/roads/` (11 files + wrapper `roads.js`): road classification (`highway`, `bridge`, `mountain`, `arterial`, `street`), curvature-following road/sidewalk/curb/shoulder geometry, 20 terrain-following junctions with crosswalks, stop bars and arrow decals, roundabout markings, causeway bridge deck/soffit/parapets/piers, W-beam guardrails, and all pavement markings (edge, double/dashed centre, bike lanes with decals, parking ticks, manholes, repair patches).
- Procedural PBR road materials (canvas at 512 px medium/high, 256 px low): asphalt albedo/normal/roughness, paver sidewalk, curb and bridge concrete, paint wear alpha, decal atlas, lamp glow. One shared `MeshStandardMaterial` shader patch adds world-space macro variation, tyre wear bands, gutter dirt, wet darkening, puddle roughness and rain response driven by the existing weather uniforms.
- Street infrastructure: 205 new instanced streetlights (lens glow and additive ground pools at night, shadows on high), 7 merged bus shelters, 206 parking meters, 160 benches, 160 bins, 161 hydrants and 84 utility boxes planned around junctions, bus stops and the garage forecourt.
- `RoadChunkStore`: 300 m chunks grouped by material bucket (56 chunks, 215 meshes, 208,484 triangles), frustum-cullable meshes, one static Rapier trimesh collider per road chunk (52) plus 112 prop colliders, marking/decal distance LOD, quality tiers and full disposal.
- `tests/roads.test.mjs` (7 tests), `tools/smoke-roads.cjs` (19 headless scenarios with screenshots and `results.json`), debug hook `window.bayside.roads()`.
- `docs/graphics/ROADS.md` with architecture, shading, markings, furniture, physics, performance, testing, limits and integration notes.

### Changed
- `buildWorld.js`: the inline road-building IIFE is replaced by `new RoadSystem(scene, physics, ground, terrainQuality)` after `TerrainStreamer`; the world exposes `roads` and the night hook calls `roads.setNight`.
- `Game.js`: forwards weather and quality to the road system, calls `roads.syncWeather` and `roads.update(x, z)` each frame, and adds `roads()` to the debug API.
- `trafficSignals.js`: old stop lines and roundabout dashes removed; the road system now owns all pavement markings. Signals, poles, signs and the roundabout island are unchanged.
- Causeway road heights are arched by +2.3 m (road points only; Module 11 height field `xT` untouched), so player cars, traffic, Robotaxi and pedestrians climb the bridge ramps through the existing live height query.

### Verification
- `npm test`: 43/43 pass (36 existing + 7 road tests). `npm run typecheck`: exit 0. `npm run build`: OK, Game chunk 2,648.90 kB (gzip 981.41 kB).
- `tools/smoke-roads.cjs` (Playwright Chromium headless, SwiftShader software WebGL, 1152x648, built `dist/`): 19/19 scenarios, `errors: []`, every frame `gl.getError() === 0`, screenshots and `results.json` in `out/roads-preview/`. Covers day street, signal junction, roundabout, bus shelter sidewalk, Vice Coast Ocean Drive, ring highway, causeway shore and deck views, sunset, night street and highway, rain/wet (wet 0.91, rain 1.0), low/medium/high tiers and restore (frame triangles 3.95 M / 13.27 M / 17.83 M; calls 1,087 / 3,468 / 4,704), gameplay drive across a junction (102.7 km/h, upright 1.0), road collision rest (0.047 m above surface), on-foot sidewalk walk (2.6 m, 0.04 m ground error) and resize to 880x495. Single-frame software times 9.8-381 ms with `gl.finish()`. Real-GPU frame time not measured.
- `tools/smoke-water.cjs` regression on the same build (`out/smoke-water-m12/`): all 9 water scenarios pass, `errors: []`.

## [Unreleased] - 2026-12-31 - Module 11: Advanced Terrain & Landscape Rendering

### Added
- New terrain module `src/game/world/terrain/` (9 files): shared height-field shaping, 3-level LOD chunk streamer with Rapier near-chunk trimesh colliders, four-layer procedural PBR material, and instanced landscape detail.
- `shape.js`: inland ridge/gully relief, non-beach coastal cliff band, flat city plateau mask and Vice Beach dunes added to the single shared height function `xT`, so mesh, physics, roads, maps and the Module 10 seabed all use one height field.
- Procedural 4 x 256^2 PBR layer textures (`DataArrayTexture`: albedo + roughness, normal; 2,097,152 bytes) for grass, soil, sand and rock. Material blends by slope, height, shore/beach zone, coastal cliff and urban masks, with macro/micro variation, rotated anti-tiling sample, world-space normal mapping and coastal/rain wetness.
- Landscape detail: 10 large kinds (3 palm variants, oak trunk + leaf-card crown, pine, 2 bushes, 2 rocks) planned deterministically (~12,500 placements), instanced per 700 m chunk (124 `InstancedMesh` groups), plus streamed 125 m small-detail chunks (grass, oats, flowers, pebbles, shells, driftwood) with wind sway and density by quality. Road-side trees and boulders get collider capsules.
- Terrain quality tiers `low` / `medium` / `high` wired to the existing graphics setting: segment counts, near/mid ranges, cast shadows and small-detail range all scale.
- `tests/terrain.test.mjs` (9 tests), `tools/smoke-terrain.cjs` (16 headless scenarios with screenshots and `results.json`), debug hooks `window.bayside.terrain()`, `heightAt(x, z)` and `surfaceAt(x, z)`.
- `docs/graphics/TERRAIN.md` with architecture, shading, landscape, quality tiers, integration and limits.

### Changed
- `src/game/world/terrain.js` is now a compatibility wrapper around the new module (keeps `TerrainStreamer`, `ej`, `vj`, `tj`, `yj`).
- `buildWorld.js` accepts the quality string, drops the old inline vegetation block and attaches landscape detail through `terrain.attachDetail(...)` after the street-furniture plant lists are ready.
- `Game.js` passes quality to `buildWorld`, syncs terrain weather/wetness each frame before `ocean.update`, forwards quality changes and adds the debug hooks. Module 10 water code is not rewritten; its seabed and tests stay compatible.
- `viceLayout.js` adds beach dunes; the Bayside city plateau keeps its original flat ground level.

### Verification
- `npm test`: 36/36 pass (27 existing + 9 terrain tests). `npm run typecheck`: exit 0. `npm run build`: OK, Game chunk 2,615.06 kB (gzip 969.61 kB).
- `tools/smoke-terrain.cjs` (Playwright Chromium headless, SwiftShader software WebGL, 1152x648, built `dist/`): 16/16 scenarios pass with `errors: []`, every frame `gl.getError() === 0`, screenshots + `results.json` in `out/terrain-preview/`. Covers coast, hills (> 70 m), meadow detail, rocky cliff coast, shoreline close-up, Vice Beach, sunset, night hills/coast, low/medium/high tiers, vehicle drive, rain/wet (wet 0.92), resize to 880x495 and on-foot walking (3.29 m, 0.01 m ground error). Steady single-frame software times 4.4-78.7 ms with `gl.finish()`; terrain visible triangles 33,522 / 60,456 / 121,920 for low/medium/high. Real-GPU frame time not measured.
- `tools/smoke-water.cjs` regression on the new terrain: 9/9 water scenarios pass, `errors: []`, `gl.getError() === 0`, reflection/refraction active on medium/high, gameplay chase 16.6 M frame triangles. All 11 water tests still pass.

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
