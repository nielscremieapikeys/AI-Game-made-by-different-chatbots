# Module 12 - AAA Roads & Street Infrastructure

Branch: `graphics/module-12-roads` (started from `graphics/module-11-terrain` at `949e1f3`, which includes Modules 10 and 11).
All road, sidewalk, curb, bridge, marking, street-furniture rendering and road colliders live in `src/game/world/roads/`.
`src/game/world/roads.js` is a thin wrapper. The existing road topology (`layout.js`, `viceLayout.js`), the road point / lane system in `water.js` (`bA`), the traffic, signal, pedestrian and vehicle systems and the ground physics query in `vehiclePhysics.js` (`vA`) are unchanged and remain the single source of truth for gameplay.

## Module layout

| File | Responsibility |
|---|---|
| `quality.js` | `low` / `medium` / `high` tiers, 300 m road chunk size. |
| `classify.js` | Pure road class (`highway`, `bridge`, `mountain`, `arterial`, `street`), cross-section and the causeway deck arch. |
| `sampling.js` | Point sampling, lateral offsets, heading rotations for props. |
| `textures.js` | Procedural PBR canvas textures: asphalt (albedo/normal/roughness), sidewalk pavers, curb concrete, bridge concrete, paint wear, sign/decal atlas, glow sprite. |
| `materials.js` | Shared materials and the asphalt/sidewalk/curb/bridge shader injection (wetness, puddles, tyre wear, gutters, macro variation). |
| `meshBuilder.js` | `GeoWriter` per bucket and `RoadChunkStore`: 300 m chunks, frustum-culling meshes, static Rapier trimesh collider per chunk, disposal. |
| `primitives.js` | Curvature-following ribbons, walls/extrusions, flat quads/rects with terrain-following `yAt`, decals, discs, boxes, lifts and paint colours. |
| `geometry.js` | `buildRoadGeometry` and `buildJunctionGeometry`: pavement, sidewalks, curbs, shoulders, bridge deck/soffit/parapets/piers, guardrails, all pavement markings, decals, manholes. |
| `plan.js` | Deterministic street furniture plan (new streetlights, bus stops, meters, benches, bins, hydrants, utility boxes). |
| `furniture.js` | Instanced streetlights with lens and ground light pool, meters, benches, bins, hydrants, utility boxes, merged bus shelters, prop colliders. |
| `index.js` | `RoadSystem`: build, weather/night/quality hooks, marking-range LOD update, diagnostics, disposal. |

## Phase 1 - Road architecture

- **Fixed cross-section, new detail inside it**: the traffic system needs two lanes at +/-3 m and physics needs `halfTotal` (9 m with sidewalk, 6 m without). The road system keeps those widths exactly and changes only markings, surface treatment and furniture per class. Traffic lanes, `halfTotal`, the lane network, `surfaceAt` and collision stay valid without touching traffic, Robotaxi or vehicles.
- **Five road classes**:
  - `highway` (2 roads: `ring_a`, `ring_b`): 6 m half road, 1.6 m shoulders, double solid yellow centre, solid edge lines, W-beam guardrail with posts, alternating streetlights, no sidewalk.
  - `bridge` (1 road: `causeway`): raised deck (see below), concrete parapets, deck soffit, 13 piers, lamps, double yellow centre and edge lines.
  - `mountain` (1 road: `hill`): dashed yellow centre, edge lines, guardrails, lamps, terrain-following curves.
  - `arterial` (42 segments: `h1200_*`, `h1080_*`, `vc_v6_*`, `vc_v7_*`, `vc_h3_*`, `vc_v0_*`): 9 m half road, sidewalk to 9 m, teal bike lane (fill + line + bike decal), dashed yellow centre, bus stops and street furniture.
  - `street` (119 segments): sidewalk, parking bay ticks, dashed yellow centre, parking meters, benches, bins, hydrants, utility boxes.
- **Curves and transitions**: all ribbons, edge lines, centre lines, bike lanes, curbs and guardrails are built along the real road sample points, so they follow curves, hills and ramps. Title/width transitions at junctions are handled by the junction builder.
- **Junctions and roundabouts**: 20 grid junctions get a terrain-following (`yAt = heightAt`) asphalt pad, corner sidewalk fillets, curbs, four crosswalks with stop bars, straight and turn arrow decals, and for the roundabout a circular guide ring, circulating dashes and splitter island markings. Signal heads, poles, signs and the island itself stay with the existing traffic-signal system; its old stop lines and roundabout dashes were removed so pavement markings have one owner.
- **Bridges / elevated roads**: the causeway crosses a 3 m-high land isthmus in Module 11's `viceHeight`. `archCausewayRoad` raises only the causeway road sample heights by +2.3 m with smooth ramps (4-17 % and 83-96 % of the length). Module 11's terrain height field `xT` is untouched. `vA.heightAt` reads the live road points, so the player car (colliders), NPC traffic, Robotaxi and pedestrians all follow the ramps. The visual deck, soffit, parapets and piers end at the terrain, and the road chunk trimesh covers the deck.
- **Tunnels**: not supported. Module 11 has one single-valued height field and no overhang/cave collision; no road in Bayside needs a tunnel, so none is faked.
- **Chunking and LOD**: 56 chunks of 300 m; each chunk holds at most one mesh per bucket (`road`, `sidewalk`, `curb`, `bridge`, `metal`, `prop`, `marking`, `decal`), so 215 meshes total. Three.js frustum culling removes off-screen chunks. `RoadSystem.update(x, z)` hides marking and decal meshes beyond `markingRange` (240 / 420 / 720 m for low / medium / high). Quality switches also hide small furniture and light pools on low, and toggle shadow casting (high only).

## Phase 2 - PBR road materials

- **Procedural textures** (canvas, no external files): asphalt albedo with aggregate speckle, oil/wear patches, cracks and rectangular repair patches (deterministic hash noise, no visible tile repetition at the 6 m cross-section), matching tangent-space normal map and roughness map; sidewalk pavers with joints and normal detail; curb and bridge concrete; paint wear alpha; decal atlas (arrows, bike, parking, utility covers); lamp glow sprite. Textures are 512 px on medium/high and 256 px on low (11.4 MB / 2.9 MB texture bytes). The size is fixed when the system is constructed, because the game's quality setting is applied after world build; quality switching at runtime changes ranges, props and shadows.
- **Shared shader injection** (`materials.js`, one `MeshStandardMaterial` shader patch per paved material, shared uniforms `uWet`, `uRain`, `uTime`):
  - world-space macro and micro noise break up texture tiling;
  - tyre wear darkens two bands per lane at +/-2.2 m and +/-3.8 m (roads only);
  - gutter dirt near the curb edge (roads only);
  - puddles from noise plus gutter bias: wetness drives albedo darkening (up to 36 %), roughness drops toward 0.34 and puddles go to glossy 0.045, giving visible sky/reflection highlights in rain;
  - rain adds a small wet film even before full wetness; the shader is driven by the existing weather uniforms each frame (`RoadSystem.syncWeather`).
- MeshStandardMaterial keeps environment lighting, fog, direct light, shadows and tone mapping. Tyre marks are baked into the asphalt texture/albedo patches; no decal pass is added for them.

## Phase 3 - Road markings

All markings are geometry ribbons or quads built above their own pavement, so they follow curvature and slopes:

- Lane/edge lines and double or dashed yellow centre lines (dash 3 m, gap 5 m; mountain 2.4 m dashes).
- Stop bars on every approach at signalised junctions and at roundabout arms, plus straight and straight/left arrow decals.
- Pedestrian crosswalks (five bars per crossing) on all four arms of each grid junction; a crossing set on roundabout arms.
- Bicycle lanes on arterials: teal fill, white line and bike symbols (decal atlas) at intervals.
- Parking bay ticks along streets with sidewalks.
- Highway marking: double solid yellow, edge lines, no sidewalk.
- Manhole/utility covers and repair patches on streets.
- Roundabout guide ring and circulating dashes.

**No z-fighting**: road surface sits at `point.y + 0.04` (matching `vA`'s road offset); paint sits 0.012 m above the road top, decals 0.018 m, bike fill 0.006 m. Marking material uses `polygonOffsetFactor = -4`, decal material `-5`, alpha-tested paint wear with `transparent: false` and depth writes on. Tests verify every checked paint vertex lift is in [0.004, 0.03] and all offsets are negative.

## Phase 4 - Sidewalks & street infrastructure

- **Sidewalk, curb, shoulder**: 3 m paver sidewalks following `heightAt` along the terrain-blended band (`yAt`), 0.17 m lift, curb face and top strip at the road edge, 1.6 m asphalt shoulders on highways and the mountain road.
- **Furniture plan** (deterministic, avoids junctions, bus stops, the garage forecourt and the sea): 205 new streetlights, 7 bus stops, 206 parking meters, 160 benches, 160 bins, 161 hydrants, 84 utility boxes.
- **Instancing / batching**: streetlights (body + lens), meters, benches, bins, hydrants and boxes are `InstancedMesh` per kind; bus shelters are merged into the chunk `prop` meshes. New streetlights add a glow lens (emissive at night), a shadow-casting body on high, and an additive ground light pool (night only, low hides pools).
- **Traffic lights and signs**: kept from the existing system (poles, signal heads, street-name signs). The road system does not duplicate them.
- **Colliders**: bus shelters get static box colliders, utility boxes get static colliders; other small furniture is visual only (as before). Existing sign/light pole colliders are unchanged.

## Phase 5 - Terrain integration (Module 11)

- `heightAt(x, z)` / `ground.heightAt` and `surfaceAt(x, z)` are used for all sidewalk, curb, shoulder, terrain-following props and junction pads; `xT` is used directly only to compare and blend guardrail/bridge ends against the raw height field.
- Roads are built from the same road points the physics query samples, so the visible road lifts (0.04 m) match `vA`'s offset; sidewalks/curbs use `ground.heightAt`, which already blends terrain and road heights.
- Junction geometry uses per-vertex `heightAt`, so sloped approaches (hill, roundabout, causeway) stay on the terrain.
- Module 11's terrain shape, LOD, colliders, material and tests are not rewritten. `buildWorld.js` keeps the `terrain.js` import line for the terrain test. The old inline road IIFE was replaced by `new RoadSystem(...)` directly after `TerrainStreamer`.

## Phase 6 - Physics & gameplay

- One static Rapier trimesh collider per road chunk (52 chunks at 300 m; built from the rendered `road`, `sidewalk`, `curb`, `bridge`, `metal` and `prop` bucket vertices) plus prop colliders: 164 colliders total. Vehicles now feel the actual pavement, curbs, decks, guardrails and bridge geometry instead of only the height field.
- Existing vehicle handling, traffic, Robotaxi, pedestrians, signals and the `vA` ground query are unchanged. Because the added collider top matches the height field/road offset, vehicles drive across junctions, crossings and the causeway without bumps (verified by drive tests).
- Pedestrians keep using `heightAt`/sidewalk navigation; sidewalk colliders exist for walking and collisions.

## Phase 7 - Visual quality

`tools/smoke-roads.cjs` renders 19 scenarios in headless Chromium (SwiftShader software WebGL) with screenshots in `out/roads-preview/`:
day downtown street, signalised intersection, roundabout overview, sidewalk with bus shelter, Vice Coast Ocean Drive, ring highway, causeway from the shore, causeway deck view, sunset street, night street, night highway, rain/wet street, low/medium/high quality, gameplay drive across a junction, road collision rest, on-foot sidewalk walk, window resize 880x495.

Observations from the rendered screenshots:
- Asphalt reads as textured, slightly patchy pavement with visible lane paint, bike lanes, crosswalks, arrows and stop bars at the right scale; no z-fighting or floating paint seen.
- Junction crosswalks, arrows, stop bars, roundabout guide ring and splitter island read clearly.
- Sidewalk pavers, curbs, lamps, bus shelters, benches and bins look correct at pedestrian level.
- Night: new lamp lenses glow and cast warm ground pools on the road; signal heads and existing city lights still work.
- Rain: road darkens, puddles and wet sheen are visible; terrain/water regressions hold.
- Causeway: raised deck, parapets, piers and ramps read as a bridge; the deck view from the road is the strongest angle because the isthmus terrain sits only ~3 m under the deck.

## Phase 8 - Performance

- Geometry is batched per bucket/chunk (`GeoWriter`), furniture is instanced or merged, materials are shared, textures are generated once, and marking/decal meshes are hidden by distance in `update`. `update` allocates nothing per frame (it only reads cached chunk centres/radii and uniform values).
- Marking-range LOD runs every frame for 56 chunks; weather sync writes three uniform values.
- Screenshot run frame times are single-frame JS present + `gl.finish()` on **SwiftShader software WebGL**, not real GPU time. Real-GPU frame time could not be measured in the sandbox. See the verification section and `out/roads-preview/results.json`.
- Frame triangle totals on the same downtown view: low 3.95 M, medium 13.27 M, high 17.83 M (includes city, traffic, terrain and water; terrain alone 35,458 / 123,072 triangles visible on low / high); render calls 1,087 / 3,468 / 4,704. The road system's own base geometry is the same across tiers (208,484 triangles, 215 meshes, 56 chunks), while quality changes visible props, shadows, marking range and light pools. Single-frame software WebGL times across all 19 shots were 9.8-381 ms (mostly 12-90 ms).

## Phase 9 - Testing

- `tests/roads.test.mjs` (7 tests): classification/cross-section; geometry follows terrain; markings lift/polygon offsets; junctions/crosswalks/stop bars/arrows/roundabout; causeway bridge lift and deck height; furniture plan; decal/ribbon helpers. Existing 36 tests (data, vehicle, water, terrain) still pass: 43/43.
- `npm run typecheck` exit 0; `npm run build` OK.
- `tools/smoke-roads.cjs`: 19 scenarios, `errors: []`, every frame `gl.getError() === 0`; water reflection active on high, terrain rendered, low/medium/high switching and restore, night, rain/wet (wet 0.91, rain 1.0), gameplay drive across a junction (102.7 km/h, upright 1.0, x -272 to -214 through the junction at -240, car origin 0.05 m above the road surface), car resting on the road collider (0.047 m above the surface, upright 1.0), on-foot sidewalk walk (2.6 m, 0.04 m ground error), resize to 880x495. Single-frame software times 9.8-381 ms with `gl.finish()` (the 381 ms shot is the bus-shelter close-up with shadow work); real GPU time not measured.
- `tools/smoke-water.cjs` regression on the same build (`out/smoke-water-m12/`): all 9 water scenarios pass, `errors: []`.

## Known limitations

- **No tunnels**: the single height field cannot host overhangs; no tunnel geometry is generated.
- **Causeway bridge** is a raised deck (+2.3 m) over the existing 3 m isthmus, not a long water span; terrain under the deck is not carved (Module 11 shape untouched).
- **Texture resolution is fixed at startup** (512 medium/high, 256 low). Switching quality at runtime does not regenerate textures.
- **Tyre marks** are part of the asphalt albedo/wear, not separate decals.
- **Small furniture** (meters, benches, bins, hydrants) has no colliders. Bus shelters and utility boxes do.
- **Real-GPU frame time** and Vercel preview were not available in the sandbox; preview uses the Freebuff dev server. Software WebGL renders are not representative of GPU frame rates.
- Light pools are additive ground quads (no real per-lamp point lights), to keep draw calls and shading cost low.
- Existing traffic-signal stop lines and roundabout dashes were removed from `trafficSignals.js` because the road system now draws them.

## Integration requirements

- `buildWorld.js`: construct `new RoadSystem(scene, physics, ground, terrainQuality)` after `TerrainStreamer`; expose `roads` on the world object; call `roads.setNight(e)` in its night hook. Keep `xT`/`TerrainStreamer`/detail setup unchanged.
- `Game.js`: call `roads.setWeather(weather)` and `roads.setQuality(settings.quality)` from `applySettings`, `roads.syncWeather(weather)` and `roads.update(x, z)` each frame in `present`, and optionally expose `window.bayside.roads()` in debug mode.
- If `trafficSignals.js` is ever changed, keep stop lines/roundabout dashes out of it (owned by `RoadSystem`).
- No new environment variables, assets or build steps are needed. Textures are procedural; `public/assets` is unchanged.
