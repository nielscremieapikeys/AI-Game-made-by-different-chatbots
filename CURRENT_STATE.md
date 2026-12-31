# Current project state

**Project revision:** 0.2.0
**Updated:** 2026-12-31 (Module 12 roads on branch `graphics/module-12-roads`)
**Phase:** Playable browser game on the recovered Bayside runtime; Modules 10 (water), 11 (terrain) and 12 (roads & infrastructure) integrated; Module 13 next

## Run it
```
npm install
npm run dev            # http://127.0.0.1:5173  (add ?debug for window.bayside)
npm run build          # dist/
npm test               # TypeScript core + data + ocean + terrain + road tests (43)
npm run build && SMOKE_SCRIPT=tools/smoke-play.cjs node tools/smoke.cjs   # headless browser check (needs Playwright + Chromium)
npm run build && node tools/smoke-water.cjs out/smoke-water               # headless ocean checks + screenshots (needs Playwright + Chromium)
npm run build && node tools/smoke-terrain.cjs out/terrain-preview         # 16 headless terrain checks + screenshots + results.json
npm run build && node tools/smoke-roads.cjs out/roads-preview             # 19 headless road checks + screenshots + results.json
```

## What works now
The complete Bayside Island Garage Edition game runs from editable modules in `src/game/` with npm `three@0.188.0` and Rapier: island world, driving, on foot, garage/collection/customisation/repair, dealership, traffic, pedestrians, signals, Robotaxi/Summon/Taxi Mode, Reality View, smartphone apps, economy/missions, day-night, rain, audio, saves. Controls ZQSD/WASD.

Verified 2026-12-29 (headless Chromium, software WebGL): boots without console errors; car accelerates to 111 km/h in gear 3; phone opens; on-foot mode works. Other listed features come from the source game and have **not** each been re-tested yet. Frame rate not measured (no GPU).

## Module 10 - Ocean & water (branch `graphics/module-10-water`)
The legacy `TA` ocean was replaced by `src/game/render/water/` behind the `src/game/render/water.js` wrapper (same `TA`/`EA`/`bA` exports). It renders one camera-centred mesh with 8 Gerstner waves + 4 detail waves, shared sky uniforms, planar reflection and depth-aware refraction targets, seabed-depth colouring, shoreline breakers/swash, pier/object foam rings, rain ripples and lightning flash. Quality follows the game setting: `low` adds no passes, `medium` uses reduced targets and alternates passes, `high` renders both half-resolution passes every frame. Details and limits: `docs/graphics/WATER.md`.
Verified 2026-12-30: `npm test` 27/27, `npm run typecheck` exit 0, `npm run build` OK; `tools/smoke-water.cjs` rendered 9 scenarios in headless Chromium (software WebGL) with no console errors and `gl.getError() === 0` at 1152x648, including low/medium/high switching and a 64 km/h gameplay drive. Real-GPU frame rate not measured. Vercel preview still needs credentials.

## Module 11 - Terrain & landscape (branch `graphics/module-11-terrain`)
The terrain system lives in `src/game/world/terrain/` behind the `src/game/world/terrain.js` compatibility wrapper (same `TerrainStreamer`, `ej`, `vj`, `tj`, `yj` exports). Terrain shaping is added to the single shared height function `xT` in `mapDrawing.js` through pure helpers in `shape.js` (inland ridges/gullies, non-beach cliffs, flat city plateau, Vice Beach dunes), so visual terrain, physics, roads, maps and Module 10's seabed share one height field. Chunks are 200 m cells with base, mid and near LOD meshes plus skirts; near cells own Rapier trimesh colliders; near/mid geometry and colliders are released with an 80 m margin and builds are budget-limited. The PBR `MeshStandardMaterial` blends four procedural 256^2 PBR layers (grass, soil, sand, rock; 2.0 MiB total) by slope, height, shore/beach and urban masks, with anti-tiling, world-space normals and coastal/rain wetness. Landscape detail is deterministic instanced large vegetation/rocks (10 kinds, ~12,500 placements, 124 chunk meshes, tree/boulder colliders) plus streamed 125 m small-detail chunks (grass, oats, flowers, pebbles, shells, driftwood with wind). Quality follows the game setting (`low`/`medium`/`high`), weather wetness/rain/time are synced each frame, and Module 10 water was not rewritten. Details and limits: `docs/graphics/TERRAIN.md`.
Verified 2026-12-31: `npm test` 36/36 (9 terrain tests), `npm run typecheck` exit 0, `npm run build` OK; `tools/smoke-terrain.cjs` passed 16/16 headless Chromium scenarios (software WebGL) with no console errors, no `gl.getError()`, screenshots and `results.json` in `out/terrain-preview/`, including low/medium/high switching, rain wetness, window resize (880x495), coast drive and on-foot walk on terrain (0.01 m ground error); `tools/smoke-water.cjs` passed all 9 scenarios on the new terrain. Real-GPU frame rate not measured; Vercel preview still needs credentials.

## Module 12 - Roads & street infrastructure (branch `graphics/module-12-roads`)
The road system lives in `src/game/world/roads/` behind the `src/game/world/roads.js` wrapper and replaces the old inline road-building code in `buildWorld.js`. It keeps the existing road topology, lane widths and `halfTotal` so traffic, Robotaxi, vehicle handling, the `vA` ground query and Modules 10/11 are untouched. Five road classes (`highway`, `bridge`, `mountain`, `arterial`, `street`) control markings and furniture: curvature-following asphalt, paver sidewalks with curbs and shoulders, terrain-following junctions with crosswalks, stop bars and arrows, roundabout markings, a +2.3 m raised causeway deck with parapets, soffit and piers, and W-beam guardrails. All pavement markings (edge, double/dashed centre, bike lanes with decals, parking ticks, manholes) are built as lifted ribbons/decals with negative polygon offsets. Materials are procedural PBR canvas textures (512 px medium/high, 256 px low) with a shared wet/puddle/tyre-wear/gutter shader patch driven by the weather uniforms. Furniture: 205 new instanced streetlights with night lens glow and ground light pools, 7 merged bus shelters, 206 meters, 160 benches, 160 bins, 161 hydrants, 84 utility boxes (low quality hides small props and pools; high adds shadows). Rendering is chunked in 300 m buckets (56 chunks, 215 meshes, 208,484 triangles) with marking/decal distance LOD; road collision is 52 static Rapier trimesh chunks plus 112 prop colliders. Tunnels are not supported by the single height field. Details and limits: `docs/graphics/ROADS.md`.
Verified 2026-12-31: `npm test` 43/43 (7 road tests), `npm run typecheck` exit 0, `npm run build` OK; `tools/smoke-roads.cjs` passed 19/19 headless Chromium scenarios (software WebGL) with no console errors, no `gl.getError()`, screenshots and `results.json` in `out/roads-preview/`, including day/sunset/night/rain, low/medium/high, gameplay drive across a junction, road collision rest, on-foot sidewalk walk, resize 880x495; `tools/smoke-water.cjs` regression passed 9/9. Real-GPU frame rate not measured; Vercel preview still needs credentials.

## Source layout
- `src/main.js` - preloads the model pack, then imports the game.
- `src/game/<domain>/*.js` - recovered Bayside source. **This is now the source of truth; do not regenerate it from the archive.** Many local identifiers are still minified; rename as you touch code.
- `public/assets/bayside/` - textures, audio and `models.bin` extracted from the HTML.
- `src/contracts`, `src/core`, `src/world/*.ts`, `src/index.ts` - earlier TypeScript vehicle/data foundation (ChatGPT). Tested, but **not used by the running game yet**.

## Vice Coast (new in 0.2.0)
`src/game/world/viceLayout.js` (land, roads, junctions, places) and `viceCity.js` (visuals, colliders). Adding roads/junctions there automatically feeds traffic, pedestrians, robotaxi, signals and maps.
Verified: causeway crossing at 140 km/h, autopilot drives to a Vice destination, no console errors.
Simplifications versus the Cybercab source: all streets are two-lane (source: up to four), the return street (x=-65.5) and the z=-370 street are omitted, every 2nd palm and 3rd lamp is placed, marina pier and interiors are not built yet.

## Not done yet
Cybercab vehicles (GLB models in `public/assets/cybercab/models/`, three tuning presets), Cybercab audio (`public/assets/cybercab/audio/`), police siren, weather sounds, venues/interiors, marina. See TASKS.md.

## Note on branch `integration/chatgpt-playable-foundation`
Its blockout world and placeholder vehicle were not merged (superseded by the full Bayside runtime). Its extracted Cybercab datasets (`public/data/cybercab/source-datasets.json`) are useful input for the next step.

## Immediate next action
Continue with Module 13 as requested; the pending Bayside items remain Cybercab vehicles/audio, venues/interiors and marina.
