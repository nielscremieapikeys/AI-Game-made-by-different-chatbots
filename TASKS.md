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
| UNI-009 | Critical | IN PROGRESS | Build a joined world dataset and road/lane/intersection graph. | Roads, districts, buildings, sidewalks, crosswalks, signals, curb stops and coast connect coherently. |
| UNI-010 | High | REVIEW | Implement traffic vehicles and vehicle AI controls. | NPC vehicles use shared simulation; obey lanes, signals, crosswalks and road rules. |
| UNI-011 | High | REVIEW | Implement pedestrian and on-foot systems. | Avatar, walkable sidewalks/interiors, obstacle avoidance and interaction points. |
| UNI-012 | High | REVIEW | Integrate Robotaxi/FSD summon, routing, stops, pickup/drop-off and Taxi Mode. | One Robotaxi state machine uses shared navigation and vehicle controls. |
| UNI-013 | High | REVIEW | Merge the phone, HUD, minimap, Reality View, live activity and in-car screen. | One state-driven UI preserves all unique actions/widgets. |
| UNI-014 | High | REVIEW | Integrate economy, missions, audio, weather and day/night. | One wallet; event-driven audio; environment state shared with renderer/handling. |
| UNI-015 | Critical | DONE | Build the 3D browser application and asset pipeline. | Clean checkout installs, builds, runs and loads world/vehicle assets. |
| UNI-016 | Critical | IN PROGRESS | Complete browser integration, performance and regression testing. | Playable end-to-end game; measured frame time/memory; source features traced to matrix. |
| UNI-017 | High | IN PROGRESS | Integrate Cybercab sports, SUV and police GLBs with the Bayside dealership and Robotaxi. | Three source GLBs load; dealership previews and ownership work; player cars use the shared vehicle controller; Robotaxi uses the shared Aurum model; regression tests and Playwright gameplay smoke test pass. |
| UNI-018 | High | DONE | Integrate the Cybercab police siren and alternating emergency lightbar. | J-key toggle works only for the police interceptor; supplied wail/yelp loops are mapped; red/blue lightbar alternates and dims when off; automated and browser tests pass. |
| UNI-019 | High | DONE | Build walkable Vice Coast interiors with collision, furniture and portal interactions. | Hotel lobby, nightclub and boutique are independently accessible; Rapier walls/floor constrain walking; E enters and exits; exterior return pose survives save; browser smoke test passes. |
| UNI-020 | High | REVIEW | Improve ocean surface tessellation, marina lighting and vessel motion. | Dense near-field water mesh preserves short waves; six marina lights follow the day/night cycle; six moored boats respond to the swell; automated and browser smoke checks pass; hardware visual review remains open. |
| UNI-021 | High | DONE | Publish a public Vercel test deployment from the verified integration branch. | Dedicated Vercel project is READY at the public game URL; the deployment records the verified commit; existing Bayside projects and `main` remain unchanged. |

Do not mark an item DONE based only on documentation or a planned implementation. Update acceptance evidence when changing status.

**Revision 0.5.4 note:** UNI-009 and UNI-016 are IN PROGRESS: the Vice Coast road/lane graph, sidewalks, signalised zebra crossings, causeway, marina and three walkable interiors are integrated, but full source-world fidelity and broad end-to-end/performance coverage remain. UNI-017 remains IN PROGRESS pending manual hardware-accelerated review of GLB orientation/materials, first-person visibility, wheel alignment and Robotaxi door animation. UNI-018 (police siren/lightbar) and UNI-019 (three walkable interiors) are DONE. GitHub Actions passed 43/43 automated tests, Vite production build (65 modules) and Playwright headless Chromium checks for Cybercab dealership/purchase/driving, Robotaxi Aurum model and wheel rig, siren on/off, day/sunset/night profiles, adaptive bloom, street-light pools in both cities, marina practical lights, animated moored boats, dense near-field ocean mesh, and hotel/club/boutique entry/exit. The smoke test also verifies the Bayside-to-Vice Coast autopilot route progresses and cancels, rain wets roads and drives the real reflection pass/particles, roads begin drying when cleared, and the shared pedestrian graph covers all 60 Vice Coast signalised crossing approaches. No browser console or network errors. The dedicated Vercel test deployment is READY at https://ai-game-made-by-different-chatbots.vercel.app from commit `4cbaad9`.

**Revision 0.1.0 note:** UNI-006..008 and UNI-010..015 now exist in the running game through the recovered Bayside runtime (`src/game/`). REVIEW means the Bayside side is present but not individually re-tested, and Cybercab-specific capabilities are still to be merged.
