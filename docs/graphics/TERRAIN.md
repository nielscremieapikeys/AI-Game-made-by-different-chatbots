# Module 11 - Advanced Terrain & Landscape Rendering

Branch: `graphics/module-11-terrain` (started from `graphics/module-10-water` at `8e90cf1`, which includes Module 10).
All terrain rendering, terrain LOD, terrain collision and landscape detail live in `src/game/world/terrain/`.
`src/game/world/terrain.js` is a thin compatibility wrapper that keeps the old `TerrainStreamer`, `ej`, `vj`, `tj` and `yj` exports. No second terrain system exists.

## Module layout

| File | Responsibility |
|---|---|
| `quality.js` | `low` / `medium` / `high` tiers, 200 m chunk constants, release margins. |
| `shape.js` | Pure shaping helpers added to the shared island height field: inland ridge/gully relief, non-beach cliff band, flat city plateau mask, Vice Beach dunes. |
| `textures.js` | Procedural PBR array textures (grass, soil, sand, rock) and leaf-cluster alpha texture. |
| `material.js` | `MeshStandardMaterial` shader injection: four-layer PBR blending, slope/height/shore/urban masks, normal mapping, wetness and anti-tiling. |
| `chunk.js` | Chunk mesh builder: padded height grid, normals, vertex colours, `aBiome` attribute, vertical skirts and collider index subset. |
| `cluster.js` | Volumetric leaf-card cluster builder for tree crowns and bushes. |
| `landscape.js` | Deterministic large vegetation/rock plan, instanced chunk meshes, streamed small ground detail, colliders, wind shader. |
| `streamer.js` | `TerrainStreamer`: cell grid, three-level LOD, streaming budget, Rapier near-chunk trimeshes, weather/quality hooks, diagnostics. |
| `index.js` | Public exports. |

## Phase 1 - Terrain architecture and shared height field

The world height function `xT(x, z)` in `src/game/ui/mapDrawing.js` stays the single source of truth for visual terrain, vehicle/player physics, road placement, maps and the Module 10 seabed texture. Module 11 adds only pure helpers in `shape.js` inside `xT`:

- **Island relief**: eroded ridges, secondary ridges, gully noise and a rocky cliff band. All terms are zero at the waterline (`shoreDistance <= 2`) and blend out at the beach and on the city plateau. Highest point is about 111 m in the north-west hill area (e.g. `(-550, -400)`).
- **Coastal cliffs**: steeper 5.6 m-scale cliff band on non-beach coasts; sandy south shore and Vice Beach stay gentle.
- **City plateau**: `urbanFlatMask` keeps the old Bayside city/quay/hotel strip flat at its original level so existing buildings, roads and colliders do not move.
- **Vice Beach dunes**: low 0.5 m dune relief on the Vice Coast beach strip between the sea wall and the waterline; quay and water depths are unchanged.

**LOD and streaming**

- 28 x 28 grid of 200 m cells; 263 cells contain terrain; base mesh exists for every cell.
- Three mesh levels: **base** (always present), **mid** (middle distance) and **near** (dense mesh and the only collision source). Each level has vertical skirts whose winding always faces outward, hiding cracks between neighbouring LOD rings.
- Near colliders are Rapier trimeshes built from the near mesh top surface only (skirt vertices excluded, `FIX_INTERNAL_EDGES`, friction 0.8). A collider is released with its near mesh once the cell is more than `nearRange + 80 m` away; mid geometry is released after `midRange + 80 m`, so threshold flicker does not rebuild meshes.
- Streaming is budget-limited (default one chunk build per `update`, nearest first). `terrain.update(x, z)` is called from the existing game loop around the active vehicle on foot or in a car.
- Debug height helpers: `window.bayside.terrain()` returns LOD, collider, material and landscape counters; `heightAt(x, z)` and `surfaceAt(x, z)` return the shared ground values.

| Tier | Base seg. | Mid seg. | Near seg. | Near range | Mid range | Skirt | Near shadows | Small detail range | Grass density |
|---|---|---|---|---|---|---|---|---|---|
| `low` | 5 | 12 | 22 | 170 m | 380 m | 7 m | off | 60 m | 0.45 |
| `medium` | 6 | 18 | 32 | 220 m | 470 m | 7 m | off | 100 m | 0.75 |
| `high` | 8 | 24 | 44 | 280 m | 560 m | 8 m | on | 150 m | 1.0 |

## Phase 2 - PBR terrain materials

- **Procedural PBR textures**: two 256 x 256 x 4-layer `DataArrayTexture`s, generated once at startup from periodic noise (no external images, no atlas seams). Albedo is sRGB RGBA with roughness in alpha; the normal map is RGBA tangent-space. Total texture memory is **2,097,152 bytes** for all four layers.
- **Four layers**: grass (blades + dry patches), soil (damp earth + pebbles), sand (wind ripples + flecks), rock (strata + cracks). Each layer has its own world-space tile scale and normal strength.
- **Blending masks** (`terrainWeights` in `material.js`):
  - slope -> rock (`smoothstep` on slope plus macro noise);
  - height -> rock on high ridges, grass fading near peaks;
  - shore and beach zone -> sand, restricted to the actual shore band plus Vice Beach (low inland plains in the south angular sector no longer become sand);
  - coastal cliffs -> extra rock on steep non-beach slopes;
  - urban biome -> concrete/packed ground blend under streets; grass/soil minus urban mask;
  - macro noise breaks up every boundary so transitions are irregular.
- **Macro/micro variation**: vertex colours from `terrainVertexColor` tint grass/sand/rock zones; macro fbm modulates brightness; a rotated, larger-scale second texture sample breaks up tiling on grass and soil (42% mix).
- **Normal mapping**: tangent frame built from the terrain normal and world up; layer normals are blended and rotated into world space, then view space, and weakened slightly by wetness.
- **Wetness**: coastal spray wetness near the waterline plus weather `uWet`/`uRain` from the sky/weather uniforms. Wet ground darkens albedo (up to 30%) and drops roughness toward 0.2-0.32; rain adds a small extra film. `Game.present` also keeps its original wet darkening scalar.
- **Lighting**: standard Three.js `MeshStandardMaterial` path keeps environment lighting, fog, direct sun/moon, shadows, tone mapping and colour management. No custom lighting model is introduced.

## Phase 3 - Landscape detail

**Large placements** (`planLandscape`, deterministic, seed 99 in-game):

- 10 kinds: `palmTall`, `palmLean`, `palmGroup` (from the existing palm model pack with vertex colours), `oakTrunk` + `oakLeaves` (alpha-tested leaf-card crown), `pine` (layered cone tiers), `bushA`, `bushB`, `rockA`, `rockB` (deformed icosahedra).
- About 12,500 placements in the current seed: ~1,750 pines, ~2,580 oaks (trunk + crown), ~4,180 bushes, ~1,200 rocks/boulders, ~200 palms/casuarina clusters, plus the original boulevard/garden trees from the street-furniture lists (`h9`).
- Placements keep the original boulevard lines, add a coastal palm belt, inland trees, cliff boulders and hilltop outcrops; all avoid roads, existing building list footprints and each other. Positions sample the shared height function, so vegetation sits on terrain and road edges.
- Instanced by 700 m chunk and kind (124 `InstancedMesh` groups), each with per-instance rotation, non-uniform vertical scale, scale range roughly 0.55-4.7x and per-instance colour shade. Rocks use warm sandstone/basalt greys; pebbles and shells have their own materials.
- Road-side trees and large boulders get cylinder colliders (~380 total).

**Streamed small detail**:

- 125 m chunks generated on demand around the player (budget one chunk per terrain update, disposed 170 m after leaving range).
- Six kinds: grass tufts (8 blades, wind sway), dry oats, five-petal wildflowers, pebbles, shells and driftwood.
- Placement rules by biome and slope: meadow grass and flowers avoid roads, Vice city/beach sand, low beach strip and shallow slopes; oats, shells, pebbles and driftwood concentrate on beaches.
- Density and range follow the terrain tier (`smallRange` 60/100/150 m, grass density 0.45/0.75/1.0). At the meadow test spot `high` produces about 9,300 small instances across in-range chunks.
- Wind: vertex shader sway driven by shared `uWindTime` (from the weather time uniform), anchored by instance world position; no per-frame allocations.

## Phase 4 - Terrain and water integration

- Module 10 is **not rewritten**. `src/game/render/water.js` and `src/game/render/water/` keep their public API (`TA`, `EA`, `bA`) and pass structure.
- The ocean seabed texture is built from the same `xT` height function, so the new island relief, cliffs and Vice Beach dunes are automatically reflected in the water depth field; no duplicate height data exists.
- The shoreline stays at sea level (`xT ~ 0` at `shoreDistance ~ 0`; water depth goes negative offshore). Shallow-water and wet-sand colours meet at the waterline; the terrain shader adds coastal wetness near sea level and the ocean's depth refraction/swash covers the edge.
- Beaches: Bayside south shore remains the gentle sandy profile; Vice Beach gets dune relief and dune grass; non-beach coasts get steeper rocky slopes and boulders. No gaps were found in validation renders (shoreline close-up, rocky coast, Vice Beach, sunset, night, rain, low/medium/high).
- Weather: `terrain.setWeather` / `terrain.syncWeather` read `uWet`, `uRain`, `uTime` from the existing weather uniforms; storms therefore darken and gloss the terrain in the same frame as the ocean and sky. Module 10's reflection and refraction passes render the same terrain meshes (when their LOD rings are visible) at their reduced target resolution.

## Phase 5 - Lighting and atmosphere

- Direct sunlight, sunset and night use the existing scene lights and environment map through `MeshStandardMaterial`; no baked lighting or day-only path.
- Near terrain casts shadows on `high` only; base/mid and low/medium near meshes receive shadows without casters, keeping shadow-pass geometry bounded. Landscape trees/rocks cast shadows on `high`.
- Fog, rain streaks, overcast sky and lightning are existing systems; terrain receives fog and reacts to rain/wetness through the material uniforms. Night validation shows the terrain darkening with moon/sky ambient while the city and lamps remain lit.

## Phase 6 - Performance design

- **Chunk LOD** with three levels and skirts: view-dependent per-cell selection from player distance, not per-frame geometry rebuilds.
- **Frustum culling** is left to Three.js per chunk mesh (each cell / large chunk / small chunk is its own bounded mesh).
- **Instanced vegetation** in grouped `InstancedMesh` objects (hundreds to a few thousand instances per draw), per-instance matrices and colours.
- **Efficient geometry**: near cell 44 segments (45 x 45 top vertices, ~4,112 triangles with skirts), mid 24 segments, base 8 segments; only near builds colliders. Vertex/index buffers are generated with typed arrays and no per-frame allocations in the update path (only reused scratch vectors and preallocated need lists).
- **Texture memory**: 2.0 MiB total for the four PBR layers, generated once and shared by every chunk; leaf texture 128 x 128 RGBA (64 KiB).
- **Shadow optimization**: only high-tier near meshes cast terrain shadows; shadow maps are already skipped in Module 10's reflection/refraction passes.
- **Draw calls**: terrain LOD adds one draw call per visible cell mesh; landscape adds one per large chunk/kind and one per visible small chunk/kind (seed 99: 124 large meshes total; 15-22 visible small meshes near the player in test shots). The base game itself contributes hundreds of static/batched draws.
- **Memory management**: base geometries persist; mid/near geometry is disposed on release and near colliders are removed from Rapier; small chunks dispose geometry/materials/meshes 170 m outside range; quality switch rebuilds base meshes and releases near/mid/colliders.

## Quality tiers

The tier is chosen by the existing graphics setting in `Game.applySettings` and forwarded to `world.terrain.setQuality(quality)`. `buildWorld.js` receives the quality string and constructs the streamer and landscape detail with it.

| Tier | Visible terrain tris (coast overview) | Near / mid / base cells | Colliders | Frame draw calls (coast overview) | Frame triangles incl. water passes & world |
|---|---|---|---|---|---|
| `low` | 33,522 | 6 / 12 / 245 | 6 | 165 | 0.79 M |
| `medium` | 60,456 | 8 / 17 / 238 | 8 | 480 | 2.58 M |
| `high` | 121,920 | 14 / 13 / 236 | 15 | 672 | 3.51 M |

(Totals from the headless software-WebGL run at the same coast overview camera; frame triangles include the ocean's reflection/refraction scene passes on medium/high. The `high` table was measured with the ocean module active, so its frame triangle total is ~3.5 M, while a high frame at the rainy meadow reaches ~16.2 M because the full city/hillside scene is in view.)

## Integration points

- `src/game/ui/mapDrawing.js`: `xT` now applies `islandRelief` with `urbanFlatMask` before its final shore clamp; imports the pure helpers from `terrain/shape.js`. No other height function exists.
- `src/game/world/viceLayout.js`: `viceHeight` adds `viceBeachDunes` on the beach strip (imported from `terrain/shape.js`); quay and water depths unchanged.
- `src/game/world/buildWorld.js`: accepts the quality string (a legacy boolean/undefined still maps to `low`/`high`), creates `new TerrainStreamer(e, t, a, terrainQuality)`, removes the old inline vegetation block and attaches `createLandscapeDetail(e, t, a, terrainQuality)` via `terrain.attachDetail(...)` after the street-furniture lists `h9` are filled. Existing `world.ground`, road helpers and return shape are unchanged.
- `src/game/world/terrain.js`: compatibility exports `TerrainStreamer`, `ej = 0.13`, `vj = 450`, `tj`, `yj = clusteredFoliage`, plus all new module exports.
- `src/game/game/Game.js`: passes the quality string to `buildWorld`; calls `terrain.setWeather(this.weather)` at start; calls `terrain.syncWeather(this.weather)` after `weather.follow` and before `ocean.update`; calls `terrain.setQuality(quality)` in `applySettings` next to `ocean.setQuality`; adds debug hooks `terrain()`, `heightAt(x, z)`, `surfaceAt(x, z)`. `renderOnce()` still returns `ocean.info()`.
- Module 10 compatibility: water tests and smoke still pass; the ocean wrapper and `ocean.prepare`/`update` calls are untouched. The terrain shader uses only standard Three.js injection slots in `MeshStandardMaterial`.

## Verification

See the delivery notes at the end of this file for the latest measured run. Automated checks:

- `tests/terrain.test.mjs`: 9 tests covering shaping (shoreline, cliffs, hills, city flat, Vice dunes), chunk geometry (normals, top-only collider indices, skirts, outward winding, LOD triangle growth), material injection strings and uniforms, procedural textures (four distinct layers, finite data, memory size), quality tiers and streamer LOD/collider release, deterministic landscape plan (species mix, road clearance, scale variety, collision counts), detail geometry (lightweight, finite, varied, deterministic rocks), vertex colours/biome masks/shoreline, and source-level integration contracts with water/Game/buildWorld.
- `npm test`: TypeScript build + all existing and new tests.
- `npm run typecheck`, `npm run build`.
- `tools/smoke-terrain.cjs`: headless Chromium (Playwright, SwiftShader software WebGL) built `dist/` run with day coast, hills overlook, meadow detail, rocky coast, shoreline close-up, Vice Beach, sunset, night hills, night coast, low/medium/high quality, gameplay drive, rain/wet meadow, window resize and on-foot walking. Each shot checks `gl.getError() === 0`, terrain triangles > 0, LOD ordering, collider presence, hill/cliff/shoreline heights, wetness, drive speed, resize dimensions and on-foot movement + ground contact. Screenshots and `results.json` are written to `out/terrain-preview/` (ignored by git).
- `tools/smoke-water.cjs` is re-run to confirm Module 10 still works on the new terrain.

### Measured results (software WebGL, final run 2026-12-31)

Environment: Playwright Chromium headless, SwiftShader (software WebGL), built `dist/` (Game chunk 2,615.06 kB, gzip 969.61 kB), viewport 1152 x 648 (resize scenario 880 x 495). The sandbox has **no real GPU**: `frameMs` is JS `present()` + `gl.finish()` on SwiftShader, so it is a software-WebGL estimate and **not** a real-GPU frame time. `warmMs` is the first frame after a quality switch (includes software shader compilation: 2.9 s for `low`, 2.1 s for `medium`); steady frames are listed below. Teleport is a synchronous re-stream with budget 999 (colliders + near/mid + all in-range small chunks); normal play streams one chunk per update.

| Scenario | Quality | Steady frame ms (SwiftShader) | Draw calls | Frame tris (all passes) | Terrain tris | Near/Mid/Base | Colliders | Small detail instances | Sync teleport ms |
|---|---|---|---|---|---|---|---|---|---|
| 01 day coast | high | 18.3 | 672 | 3,506,829 | 121,920 | 14/13/236 | 15 | 1,487 | 26.5 |
| 02 hills overlook | high | 23.9 | 1,600 | 9,194,461 | 128,832 | 12/26/225 | 12 | 5,656 | 588.5 |
| 03 meadow detail | high | 19.6 | 1,757 | 12,023,451 | 126,528 | 12/24/227 | 14 | 9,340 | 358.8 |
| 04 rocky coast | high | 12.5 | 618 | 1,103,299 | 112,128 | 11/15/237 | 11 | 3,690 | 422.4 |
| 05 shoreline close | high | 12.5 | 718 | 3,389,491 | 117,312 | 12/16/235 | 12 | 935 | 539.7 |
| 06 Vice Beach | high | 78.7 | 1,633 | 12,353,394 | 115,584 | 11/18/234 | 11 | 886 | 505.8 |
| 07 sunset coast | high | 14.9 | 1,091 | 4,324,615 | 122,496 | 13/17/233 | 13 | 948 | 529.9 |
| 08 night hills | high | 26.3 | 1,517 | 4,847,730 | 127,104 | 13/21/229 | 16 | 1,976 | 488.6 |
| 08b night coast | high | 6.3 | 388 | 3,341,657 | 123,072 | 14/14/235 | 16 | 1,977 | - |
| 09 low quality | low | 4.4 | 165 | 789,836 | 33,522 | 6/12/245 | 6 | 230 | 96.1 |
| 10 medium quality | medium | 7.7 | 480 | 2,582,816 | 60,456 | 8/17/238 | 8 | 705 | 196.9 |
| 11 high restored | high | 14.1 | 672 | 3,510,365 | 123,072 | 14/14/235 | 14 | 935 | 438.1 |
| 12 gameplay coast drive | high | 41.7 | 3,223 | 12,431,639 | 119,616 | 12/18/233 | 16 | 1,607 | - |
| 13 rain/wet meadow | high | 22.9 | 2,305 | 16,160,583 | 128,832 | 12/26/225 | 12 | 7,327 | 525.7 |
| 14 resize 880x495 | high | 23.6 | 2,240 | 16,031,887 | 128,832 | 12/26/225 | 12 | 7,327 | - |
| 15 on-foot meadow | high | 75.0 | 2,287 | 16,065,679 | 128,832 | 12/26/225 | 12 | 7,327 | - |

All 16 scenarios passed with `errors: []`, every frame `gl.getError() === 0`, and no console or page errors. Other checks that passed:

- LOD ordering: terrain triangles low 33,522 < medium 60,456 < high 121,920; frame triangles 0.79 M < 2.58 M < 3.51 M; low has no water passes, medium/high have reflection + refraction active; high restores after switching back.
- Terrain heights: hill teleport reaches the elevated hill area (> 70 m check passed; highest shaping point ~111 m), rocky coast cliff height 13.1 m with waterline within 0.6 m of 0 and offshore below -0.1 m, shoreline close-up waterline within 0.5 m of 0 and offshore below -0.1 m, Vice Beach dune height check passed.
- Landscape: 124 large instanced meshes, 12,523 large placements, 378 tree/boulder colliders; meadow `high` renders 9,340 small instances across 17 streamed chunks (24 visible small meshes).
- Weather/wetness: rain scenario reached wet 0.92 and rain > 0.6 after 8 s of rain; the material darkens and glosses as seen in `13-rain-wet-meadow.png`.
- Gameplay: coast drive passed speed > 10 km/h and upright > 0.7 on Ocean Drive; on-foot player walked 3.29 m in the meadow with 0.01 m height error against the terrain collider.
- Resize: canvas and drawing buffer resized to 880 x 495, rendered without GL errors, and the next 1152 x 648 scenario rendered normally.
- Visual review: 16 screenshots in `out/terrain-preview/` (day coast, hills, meadow, rocky coast, shoreline close-up, Vice Beach, sunset, night hills, night coast, low/medium/high, drive, rain, resize, on-foot) were checked for terrain coverage, shoreline meeting, vegetation and rock colour, wetness and night readability. Rocks were darkened from white to sandstone/basalt greys after the first visual pass; the meadow cameras were moved above ground after a first pass placed them inside the hill.
- **Module 10 regression** (`tools/smoke-water.cjs out/smoke-water-m11`, same build): all 9 water scenarios passed with `errors: []` and `gl.getError() === 0`; reflection/refraction active on medium/high and off on low; `05-rain-storm` waveScale 1.55; `09-gameplay-chase` rendered 16.58 M frame triangles across all passes. All 11 water tests still pass in `npm test`.
- Final check run: `npm test` 36/36 pass, `npm run typecheck` exit 0, `npm run build` OK with the same bundle hash `Game-BJSkFXF3.js` used for both smoke runs.

## Known limitations

- **No real-GPU performance measurement**: the cloud sandbox only exposes software WebGL (SwiftShader). Real frame rate on target hardware is not measured. High-tier shots with full ocean passes + shadows reach ~9-16 M triangles per frame including all passes, and the base Bayside world still contributes many draw calls; weak GPUs should use `medium` or `low`.
- **No geomorphing**: LOD changes swap meshes; vertical skirts hide cracks, but a small silhouette pop is possible when a cell switches level. Hysteresis (80 m release margin) prevents thrashing.
- **Height field is 2D**: no overhangs or caves; cliffs are steep slopes from `xT`.
- **Landscape art style**: pines, rocks and leaf cards are stylised low-poly geometry built to match the existing Bayside look, not scanned/nanite assets. Grass density is moderate (about 540 tufts per 125 m chunk at `high`).
- **Streaming cost**: small detail chunks are generated synchronously, one per terrain update; a fast teleport or a new chunk boundary can cost tens of milliseconds on the CPU (`teleportMs` in the results includes full synchronous re-streaming of near/mid/small chunks and colliders; normal play spreads it one chunk per frame).
- **Shadows**: terrain casts shadows only on `high` near meshes; mid/base rings never cast, so far hillside shadows are not present.
- **Old wet darkening**: `Game.present` still applies the original `1 - 0.22 * wet` scalar to the terrain material colour in addition to the shader's wet darkening. It was kept to avoid touching the validated water/weather path; it makes heavy rain slightly darker than shader-only wetness.
- **Vercel preview** remains blocked by missing `VERCEL_TOKEN` credentials in the workspace (same as Module 10).
