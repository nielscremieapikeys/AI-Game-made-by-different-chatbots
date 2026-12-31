# Architecture and integration decisions

## DEC-001 – One unified game, not three launchable prototypes

**Date:** 2026-12-29  
**Status:** Approved by owner

All useful gameplay and technical capabilities from the three archive entries are to be integrated into one shared runtime and player experience. Separate source provenance may remain in archives and data records; isolated game silos are not the target.

## DEC-002 – Cybercab ZIPs count as one runtime codebase

**Date:** 2026-12-29  
**Status:** Source-verified

After normalising the leading dist/ path, the Cybercab Fase-3 and v0.54.0 archives have 105 shared files with identical CRC32 values. Fase-3 additionally contains only START_GAME.bat and START_GAME.ps1. Integrate the runtime feature set once; preserve both archive versions as source provenance and packaging variants.

## DEC-003 – Preserve source-specific tuning before normalising runtime data

**Date:** 2026-12-29  
**Status:** Approved

Bayside uses legacy handling fields such as grip, drag, brakeForce, gear ratios and suspension stiffness/travel. Cybercab uses a more detailed chassis/suspension/tyre/steering/powertrain/aero/collision schema. These values must not be treated as interchangeable just because their names appear similar. Keep original values and create explicit adapters.

## DEC-004 – Initial vehicle simulation is a baseline, not the final physics port

**Date:** 2026-12-29  
**Status:** Implemented as an initial step

The current simulator is a deterministic first-pass longitudinal + bicycle model with a fixed-step runner. It supports unified vehicle inputs and a common motion state. It does not yet implement four independent wheel contacts, suspension forces, nonlinear tyre curves, load transfer, drivetrain shift logic, collision impulses, damage, or FSD path tracking. Those source capabilities remain required tasks.

The Cybercab preset adapter maps source torque, friction, steering and aero values into the first motion profile. The Bayside adapter uses a clearly marked provisional conversion because Bayside grip/drag fields do not share the Cybercab physical schema.

## DEC-005 – Fixed-step cadence follows the Cybercab source

**Date:** 2026-12-29  
**Status:** Implemented

Use 120 Hz fixed steps, a 0.1 second maximum accepted frame delta and no more than 12 substeps per rendered frame as the initial simulation clock defaults. These exact values are in the Cybercab bundle. Re-evaluate only with measured stability/performance evidence.

## DEC-006 – Preserve coordinate systems at boundaries

**Date:** 2026-12-29  
**Status:** Open implementation work

Source coordinate conventions differ. The earlier project scaffold uses Y-up and vehicle-local -Z forward. Cybercab's world data says +Z forward, while its GLB model metadata says +X forward, +Y up, +Z right. These should be converted with explicit, named transforms. No unverified global sign flip is allowed.

## DEC-007 – Shared system ownership

**Date:** 2026-12-29  
**Status:** Adopted design principle

- World owns geometry, placements, road topology and infrastructure data.
- Gameplay owns traffic-light state, NPC decisions, missions, taxi tasks and wallet/economy.
- Vehicle simulation owns vehicle dynamics, control state and damage state.
- Garage owns vehicle ownership, installed upgrades, appearance/customisation and repair transactions.
- Rendering owns presentation of world, vehicles, materials, lighting and effects.
- Shared contracts define cross-system communication where required.

A system may expose interfaces to other systems, but two systems should not independently own the same authoritative state.

## DEC-008 - The recovered Bayside runtime is the base of the unified game

**Date:** 2026-12-29
**Status:** Implemented

Bayside is by far the most complete playable source and its bundle keeps property/method names, so it could be converted back into modules (only 63 library symbols to map). Cybercab features are ported into this runtime instead of rebuilding everything from a blockout. World convention stays three.js Y-up, metres. Recovered code stays JavaScript; new, clean systems may be TypeScript.

## DEC-009 - One ocean module, quality-bounded off-screen passes

**Date:** 2026-12-30
**Status:** Implemented (Module 10, branch `graphics/module-10-water`)

The existing `TA` ocean is replaced by a single module in `src/game/render/water/`, exposed through the old `src/game/render/water.js` wrapper so `TA`, `EA` and `bA` keep working for world and vehicle code. The ocean uses its own mesh only (no second water plane) and follows existing sky/fog/weather/day-night state through shared uniforms. Planar reflection and depth-aware refraction are separate HDR targets that are always lower resolution than the main view; `low` renders neither, `medium` alternates the two passes after priming so a frame pays for one extra scene pass, and `high` renders both each frame. Shoreline depth and foam come from the existing terrain height function `xT` baked once into a 1024^2 texture and from the pier piling layout, not from duplicate world geometry. Debug hooks (`window.bayside.water()`, `renderOnce()`) and `tools/smoke-water.cjs` exist for repeatable headless checks.

## DEC-010 - One shared height field, chunk LOD terrain and instanced landscape detail

**Date:** 2026-12-31
**Status:** Implemented (Module 11, branch `graphics/module-11-terrain`)

Terrain shaping is added inside the existing `xT` height function through pure helpers in `src/game/world/terrain/shape.js`, so visual meshes, physics, roads, maps and the Module 10 seabed texture keep one height field. The Bayside city plateau stays flat and Vice Beach gets small dunes. Rendering lives only in `src/game/world/terrain/`; `src/game/world/terrain.js` is a compatibility wrapper keeping the old exports. A 28 x 28 grid of 200 m cells keeps a base mesh everywhere, a mid mesh in the middle distance and a dense near mesh plus Rapier trimesh collider near the player; near/mid geometry and colliders are released with an 80 m hysteresis margin and streaming is budget-limited. Materials use two 4-layer 256^2 procedural `DataArrayTexture`s (albedo+roughness, normal) and one `MeshStandardMaterial` shader injection for slope/height/shore/urban blending, anti-tiling and wetness; Module 10 water is not rewritten and reads the same `xT` for its seabed. Landscape detail is split into deterministic instanced large placements (10 kinds per 700 m chunk) and streamed 125 m small-detail chunks (6 kinds with wind), with tree/boulder colliders near roads and density scaled by `low`/`medium`/`high`. Quality is passed from `Game.applySettings` through `buildWorld` into the terrain and detail systems; weather wetness/rain/time are synced from the existing weather uniforms each frame. Debug hooks (`terrain()`, `heightAt()`, `surfaceAt()`, `renderOnce()`) and `tools/smoke-terrain.cjs` exist for repeatable headless checks.

## DEC-011 - Road rendering replaces the inline builder, markings owned by one system, causeway deck raised on road points only

**Date:** 2026-12-31
**Status:** Implemented (Module 12, branch `graphics/module-12-roads`)

All road, sidewalk, curb, bridge, marking and street-furniture rendering lives in `src/game/world/roads/` behind the `roads.js` wrapper, constructed in `buildWorld.js` after `TerrainStreamer`; the old inline road IIFE is removed. The road topology (`layout.js`, `viceLayout.js`), the `bA` road points and the `vA` ground query stay the single gameplay source. The cross-section widths are kept (road half 6 m, sidewalk to 9 m, shoulder to 7.6 m) because traffic lanes at +/-3 m, `halfTotal`, the lane network and collision depend on them; the five classes only change markings, surface treatment and furniture. Junction pads, sidewalks, curbs and props follow `heightAt(x, z)`, and all paint is built as curvature-following ribbons/decals lifted above its own road top with negative polygon offsets; stop lines and roundabout dashes were removed from `trafficSignals.js` so markings have one owner. The causeway bridge effect raises only the causeway road sample heights by +2.3 m with smooth ramps, leaving Module 11's `xT` height field untouched; player physics, traffic, Robotaxi and pedestrians follow the ramps through the existing live height query. Road collision is one static Rapier trimesh per 300 m road chunk built from rendered bucket vertices plus box colliders for bus shelters and utility boxes. Road textures are procedural canvas fixed at construction (512 px medium/high, 256 px low) because the quality setting is applied after world build; runtime quality switches marking range, small furniture visibility, light pools and shadows. Small furniture (meters, benches, bins, hydrants) stays visual only. Tunnels are not supported by the single height field. Debug hook `roads()`, `tests/roads.test.mjs` and `tools/smoke-roads.cjs` exist for repeatable headless checks.
