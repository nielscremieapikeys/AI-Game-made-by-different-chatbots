# Module 15 — AAA streetscape and urban environment

**Status (2027-01-02): implemented and merged into `main` (revision 0.9.2).** Originally built on `graphics/module-15-streetscape-detail` and verified on `graphics/module-15-gameplay-qa` (both branches later removed); consolidated `main` passes 231/231 tests and production build. The browser smoke evidence below is historical to those branches; a fresh smoke on consolidated `main` and real-GPU review remain open.

## Scope and ownership

The module is an additive presentation layer over the existing Bayside/Vice Coast road graph. It does not replace the road, sidewalk, traffic-signal, pedestrian, vehicle-physics, weather, water, post-processing, building-kit, Vice City or interior systems.

- `streetscapeModel.js` owns deterministic placement and clearance rules.
- `streetscape.js` owns real Three.js geometry, materials, instancing, spatial LOD, diagnostics and disposal.
- `buildWorld.js` only connects the layer to the existing world and bounded street-light pool.
- `Game.js` passes the actual quality tier and exposes `streetscapeDiagnostics()`.

All visible Module 15 content is 3D geometry made from box, cylinder, sphere and torus primitives. There is no canvas, top-down or 2D replacement.

## Street and public-space detail

- Raised curb segments and separate gutter strips follow the existing road centreline, including 3D slope-aware segments on hills.
- Deterministic asphalt resurfacing patches, wear variation, manhole covers, drainage grates, inspection covers and reflective studs.
- Lane dashes, edge lines and real thin-box roundabout zebra stripes. Existing signalised crossing meshes are preserved rather than duplicated.
- Curb ramps and tactile pads are placed at both sidewalk edges of junction crossings, outside the carriageway.
- District profiles select different existing road/paver/concrete materials and furniture mixes for commercial, residential, industrial, harbor and intersection areas.

## Street furniture and placement

Implemented furniture families:

- benches and litter bins;
- traffic signs and street-name panels;
- bus shelters and stop panels;
- bicycle racks;
- utility cabinets and inspection covers;
- street lamps;
- bollards and protective barriers.

Placement is derived from stable road IDs, sample indices, sides and hashed seeds. It does not use `Math.random`, wall-clock time or restart-dependent state. Existing source lamps, palms, furniture and Vice Coast building footprints are avoidance inputs. Roads marked `sidewalk: false` do not receive sidewalk furniture or inspection covers.

Furniture remains outside the carriageway and pedestrian clearance corridors. Collision proxies are limited to safe large-object shapes (outer bus-shelter panel, cabinet, lamp pole and barrier); small visual props do not create route-blocking colliders.

## Materials, lighting and weather

The module reuses the existing road/asphalt/paver/concrete materials so the current rain-wetness and reflection hooks remain active. New prop materials use the central `pbrLibrary` with generated normal/roughness maps and preserved authored roughness, metalness and environment factors across quality changes.

New lamp heads follow the shared day/night level and are added to the existing bounded, shadowless light pool; no new unrestricted dynamic lights are created. Owned Module 15 materials are released on disposal without releasing shared library materials.

## Performance and LOD

- Shared unit geometries and `InstancedMesh` batches reduce geometry allocations and draw calls.
- Spatial base chunks are culled beyond the quality-dependent base radius.
- Near chunks add higher-frequency details; detail radius is 30 m low, 48 m medium and 72 m high. Base radii are 140 m, 220 m and 320 m respectively.
- Shadow casting follows the same visible chunks instead of submitting every street prop into the shadow pass.
- Diagnostics report placements, districts, kinds, visible chunks, draw calls, triangles, collision proxies, clearance validation and deterministic signature.

Node measurements on the real road graph produced approximately 142–156 draw calls and 72–84k visible Module 15 triangles in the tested views. Moving the focus far away produced zero visible base/detail chunks. These are CPU/scene measurements, not hardware GPU frame-time measurements.

## Verification actually run

- Baseline before edits: `npm test` — 130/130 passed.
- Final `npm test` — **140/140 passed** (130 existing + 10 new targeted tests).
- Final `npm run build` — passed, **92 modules**.
- Full gameplay smoke (`tools/smoke-cybercab.cjs`) on the deterministic runner — exit 0, `ready: true`, `errors: []`; vehicle transitions, steering, driving, autopilot, Robotaxi routes, traffic, weather, interiors, day/night and quality checks passed.
- Targeted Chromium/SwiftShader smoke (`tools/smoke-streetscape.cjs`) — exit 0, `ready: true`, `errors: []`; 5,658 placements, 142 draw calls, 80,072 visible triangles, 43 collision proxies, valid night/clearance diagnostics and representative Robotaxi/curb route checks.
- Browser LOD check — near focus: 6 base/2 detail chunks; far focus: 0/0; returning near restores 6/2. Clearance assertions report zero duplicate IDs, lane intrusions, junction violations and collider violations.
- Day and night in-game `snapshot()` frames were captured and visually inspected after priming the real presentation frame. The ordinary Playwright `page.screenshot()` path timed out under SwiftShader; the in-game snapshot path succeeded.

## Open checks and known limitations

- Native SwiftShader RAF remains unreliable in the default runner: the original full smoke timed out at its initial RAF wait, and a full render measured about 55 seconds for the first warm-up at 320×180 (about 3.6 seconds for the next render). The deterministic runner invokes the real game-frame callbacks manually, so the full gameplay smoke now passes without removing assertions; medium/high pass-order expectations were corrected to match Module 1. This is not a hardware-performance claim.
- Real-GPU visual quality, hardware frame time, memory and mobile performance have not been measured.
- Existing source buildings from the legacy Bayside building kit do not have a central footprint registry; avoidance is guaranteed for the registered Vice Coast footprints and road/pedestrian clearance, but legacy building overlap remains a visual review item.
- Small props intentionally rely on visual placement rather than individual collision proxies; large-object proxies are the bounded physics representation.

Historical verification note: `main`, production and the preview alias were not changed during the original Module 15 branch work. Module 15 is now part of consolidated `main` at `e14abe1`.
