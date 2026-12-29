# Development Tasks

Statuses: TODO, IN PROGRESS, BLOCKED, REVIEW, DONE.

| ID | Priority | Status | Task | Dependencies |
|---|---|---|---|---|
| INT-001 | Critical | BLOCKED | Extract and inventory every file and feature in both Cybercab ZIP archives. | Local archive access |
| INT-002 | Critical | IN PROGRESS | Complete the source-to-game integration matrix with evidence for all three projects. | INT-001 |
| GAME-001 | High | REVIEW | Install dependencies and verify the initial Three.js + Rapier driving foundation. | Foundation branch |
| GAME-002 | High | TODO | Replace the prototype arcade body controller with a tested raycast-wheel vehicle model, retaining the current controller only as a debug fallback if useful. | GAME-001, INT-002 |
| WORLD-001 | High | TODO | Build accurate terrain, coastline, road graph, district boundaries and collision data based on source evidence. | INT-002 |
| AI-001 | High | TODO | Integrate traffic, pedestrian and robotaxi behaviour after the archive inventory is complete. | INT-002, GAME-002, WORLD-001 |
| GARAGE-001 | High | TODO | Integrate catalogue, ownership, dealership, customization, upgrades and repair workflows. | INT-002, vehicle contracts |
| UI-001 | Medium | TODO | Integrate phone applications, in-car UI, garage UI and all source-specific player-facing capabilities. | INT-002 |
| QA-001 | High | TODO | Add automated tests, browser smoke tests, collision checks and a repeatable performance profile. | Runtime and systems available |
| HANDOFF-001 | Medium | TODO | Keep AGENTS, CURRENT_STATE, TASKS, DECISIONS and CHANGELOG synchronised after every significant change. | Ongoing |

## Completion rule

A task is DONE only when the implementation exists in the repository and the stated verification has actually passed. Archive features remain BLOCKED or unverified until their source contents have been inspected.