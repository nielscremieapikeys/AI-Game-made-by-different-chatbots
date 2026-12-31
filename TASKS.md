# Development task board

Status values: TODO, IN PROGRESS, BLOCKED, REVIEW, DONE.

| ID | Priority | Status | Task | Acceptance |
|---|---|---|---|---|
| UNI-001 | Critical | DONE | Audit all three archive entries and compare the two Cybercab builds. | Static inventory, source comparison and audit report published. |
| UNI-002 | Critical | DONE | Extract Bayside vehicle catalogue and Cybercab tuning preset data. | Eight Bayside definitions and three Cybercab presets represented in source. |
| UNI-003 | High | DONE | Create initial shared vehicle contracts and fixed-step motion foundation. | Strict TypeScript check and 10 vehicle tests pass. |
| UNI-004 | Critical | DONE | Parse the six remaining Cybercab world JavaScript-literal schema values. | Static AST extractor writes road layout, Robotaxi waypoints, expansion sockets/connectors, traffic-rule token and supplemental signal poles; 6 tests pass. |
| UNI-005 | Critical | IN PROGRESS | Define canonical world axes and implement/test source-to-world/model transforms. | Tests for Cybercab world data, GLB local axes and project world basis. |
| UNI-006 | Critical | REVIEW | Extend vehicle motion into four-wheel suspension and nonlinear tyre-force simulation. | Port chassis, load transfer, suspension, tyre curves, steering, braking and surface response. |
| UNI-007 | High | REVIEW | Integrate collision, damage and breakable world props. | Separate vehicle damage ownership from world prop state; add regression tests. |
| UNI-008 | High | REVIEW | Implement garage catalogue, ownership, dealership, customisation and repair. | Preserve Bayside slots/finishes/upgrades; route transactions through one wallet service. |
| UNI-009 | Critical | TODO | Build a joined world dataset and road/lane/intersection graph. | Roads, districts, buildings, sidewalks, crosswalks, signals, curb stops and coast connect coherently. |
| UNI-010 | High | REVIEW | Implement traffic vehicles and vehicle AI controls. | NPC vehicles use shared simulation; obey lanes, signals, crosswalks and road rules. |
| UNI-011 | High | REVIEW | Implement pedestrian and on-foot systems. | Avatar, walkable sidewalks/interiors, obstacle avoidance and interaction points. |
| UNI-012 | High | REVIEW | Integrate Robotaxi/FSD summon, routing, stops, pickup/drop-off and Taxi Mode. | One Robotaxi state machine uses shared navigation and vehicle controls. |
| UNI-013 | High | REVIEW | Merge the phone, HUD, minimap, Reality View, live activity and in-car screen. | One state-driven UI preserves all unique actions/widgets. |
| UNI-014 | High | REVIEW | Integrate economy, missions, audio, weather and day/night. | One wallet; event-driven audio; environment state shared with renderer/handling. |
| UNI-015 | Critical | DONE | Build the 3D browser application and asset pipeline. | Clean checkout installs, builds, runs and loads world/vehicle assets. |
| UNI-016 | Critical | TODO | Complete browser integration, performance and regression testing. | Playable end-to-end game; measured frame time/memory; source features traced to matrix. |
| WAT-001 | Critical | DONE | Module 10: integrated AAA ocean and water system (branch `graphics/module-10-water`). | `src/game/render/water/` replaces legacy `TA` with Gerstner waves, planar reflection, depth-aware refraction, Fresnel/glitter, seabed colour, shoreline breakers/swash, pier foam, rain/storm/day-night and quality tiers; 27/27 tests, typecheck, build and 9-scenario headless Chromium water smoke pass (no WebGL errors). Real-GPU frame time and Vercel preview were not available in the sandbox. |
| TER-001 | Critical | DONE | Module 11: integrated AAA terrain and landscape system (branch `graphics/module-11-terrain`). | `src/game/world/terrain/` adds shared-height-field shaping (hills, cliffs, dunes), 200 m chunk LOD streamer with near-chunk Rapier trimesh colliders, four-layer procedural PBR material with slope/height/shore/urban blending and wetness, instanced large vegetation/rocks and streamed small ground detail with wind, quality tiers and weather hooks. 36/36 tests (9 terrain), typecheck, build and 16-scenario headless Chromium terrain smoke pass (no WebGL errors; screenshots and `results.json` in `out/terrain-preview/`). Real-GPU frame time and Vercel preview were not available in the sandbox. Details: `docs/graphics/TERRAIN.md`. |

| ROD-001 | Critical | DONE | Module 12: integrated AAA roads and street infrastructure system (branch `graphics/module-12-roads`). | `src/game/world/roads/` replaces the inline road builder while keeping the existing topology, lanes and `halfTotal`: five road classes, curvature-following road/sidewalk/curb geometry, terrain-following junctions and roundabout markings, crosswalks/stop bars/arrows/bike lanes/parking ticks/manholes, W-beam guardrails, raised causeway bridge deck (+2.3 m, piers/parapets), procedural PBR asphalt/sidewalk/curb/concrete with wet/puddle/tyre-wear shader, instanced/merged street furniture and streetlights with night glow and pools, 300 m chunk bucketing, marking LOD, Rapier trimesh road colliders, quality tiers and disposal. 43/43 tests (7 road), typecheck, build and 19-scenario headless Chromium road smoke pass (no WebGL errors; screenshots + `results.json` in `out/roads-preview/`); `tools/smoke-water.cjs` regression 9/9. Real-GPU frame time and Vercel preview were not available in the sandbox. Tunnels are not supported. Details: `docs/graphics/ROADS.md`. |

Do not mark an item DONE based only on documentation or a planned implementation. Update acceptance evidence when changing status.

**Revision 0.1.0 note:** UNI-006..008 and UNI-010..015 now exist in the running game through the recovered Bayside runtime (`src/game/`). REVIEW means the Bayside side is present but not individually re-tested, and Cybercab-specific capabilities are still to be merged.
