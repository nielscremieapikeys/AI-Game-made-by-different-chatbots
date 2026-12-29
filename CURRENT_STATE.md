# Current project state

**Project revision:** 0.0.3  
**Updated:** 2026-12-29  
**Phase:** Source integration + vehicle foundation

## Product goal

One coherent, standalone 3D open-world driving/city game integrating all useful capabilities from Bayside Island Garage Edition and the Cybercab Robotaxi runtime. The two Cybercab ZIPs are the same normalised runtime build, with two Fase-3 launch helpers as packaging-only additions.

## Source audit status

- Bayside standalone HTML source statically inspected; its source catalogue contains eight named vehicles with handling data.
- Both Cybercab ZIP inventories statically inspected and compared. All 105 shared normalised files have matching CRC32 values. Fase-3 additionally contains START_GAME.bat and START_GAME.ps1.
- Cybercab bundle tuning presets sportsCar, suv and policeInterceptor extracted into the active source tree.
- Cybercab world data includes 27 roads, 79 districts, 79 intersections, 368 building records, 10 interior templates, 312 signal heads/poles, 316 crosswalks, 312 sidewalk segments, 928 furniture placements, 1,347 foliage placements, 995 streetlamps and 12 curb pickup/drop-off zones.
- Some source world schema values are JavaScript object/array literals and have not yet been parsed into standalone data files.
- Original scripts have not been executed during the static audit. Full browser regression of the original games and combined runtime remains outstanding.

See docs/integration/SOURCE_AUDIT.md and docs/integration/UNIFIED_GAME_INTEGRATION_MATRIX.md.

## Implemented in revision 0.0.3

- Strict TypeScript project configuration and npm scripts.
- Shared vehicle/source/input/motion contracts.
- Eight Bayside vehicle definitions.
- Three Cybercab tuning-preset variants, preserving the embedded Three.js tuning objects.
- A first-pass deterministic bicycle/longitudinal vehicle simulator.
- A fixed-step runner using the Cybercab source cadence (120 Hz, 0.1 s frame-delta cap, 12 max substeps).
- Ten Node tests covering catalogue contents, source presets, acceleration, braking, reverse, steering, input sanitisation, fixed-step bounds and invalid delta rejection.

## Verification performed locally

- tsc --noEmit -p tsconfig.json: passed.
- npm test: passed, 10 tests.
- TypeScript 5.8.3 is pinned in package.json. The package lock could not be generated in this environment because npm registry access was unavailable.

No Three.js browser renderer or playable browser application has been added yet. No full 4-wheel simulation, suspension/tyre force solver, damage integration, NPC traffic, Robotaxi route controller, garage UI or combined world runtime is claimed as complete.

## Current limitations

- The first-pass vehicle simulator is an integration foundation. It is not a full port of the Cybercab four-wheel physics implementation.
- Bayside grip/drag fields do not have the same proven semantics as Cybercab tyre friction and aerodynamic fields. The Bayside motion adapter is therefore labelled provisional.
- Source coordinate conventions differ: the prior project scaffold uses vehicle-local -Z forward, Cybercab world data says +Z forward and the Cybercab GLB model metadata says +X forward. Explicit transforms and tests are required.
- Binary GLB/PNG/OGG assets have been inventoried but not all have been visually inspected or auditioned.

## Immediate next action

Parse the remaining Cybercab world-schema JS literals, create source-preserving world data files, and add transform tests. Then extend the vehicle simulator toward the original 4-wheel suspension/tyre/collision model before connecting garage, traffic and Robotaxi systems.
