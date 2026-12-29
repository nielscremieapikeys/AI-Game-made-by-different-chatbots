# Development Tasks

Statuses: TODO, IN PROGRESS, BLOCKED, REVIEW, DONE.

| ID | Priority | Status | Task | Dependencies |
|---|---|---|---|---|
| SEC-001 | Critical | IN PROGRESS | Upgrade Vite to patched 7.3.8, use localhost-only dev server defaults, commit lockfile and verify npm audit/build. | CI |
| INT-001 | Critical | REVIEW | Inventory all files in all three archives and compare the two Cybercab builds. Audit run 52428131270 passed; all 105 shared Cybercab paths are CRC-identical. | Audit artifact |
| INT-002 | Critical | IN PROGRESS | Complete source-level feature extraction and evidence-backed integration mapping from Bayside HTML and the single unique Cybercab build. | INT-001 |
| WORLD-001 | High | TODO | Parse Cybercab world data into a typed schema and build a tested +Z to -Z coordinate conversion boundary. | INT-002 |
| GAME-001 | High | REVIEW | Verify initial Three.js + Rapier build; add browser smoke/physics checks and visual inspection. Build passed before the Vite patch. | SEC-001 |
| GAME-002 | High | TODO | Implement/test a wheel and suspension vehicle model; retain arcade controller as optional fallback if useful. | GAME-001, INT-002 |
| ASSET-001 | High | TODO | Review asset provenance/licences and integrate approved vehicle, building, traffic, foliage, prop and texture assets. | INT-001 |
| AI-001 | High | TODO | Integrate traffic, pedestrian and Robotaxi/FSD behaviour using the shared world/road data. | WORLD-001, GAME-002 |
| GARAGE-001 | High | TODO | Integrate garage, ownership, collection, paint/material variants, wheels, upgrades and repair workflows. | INT-002, GAME-002 |
| UI-001 | Medium | TODO | Integrate phone applications, booking/fare, Reality View/FSD HUD, trip UI and source-specific player-facing capabilities. | INT-002 |
| VENUE-001 | Medium | TODO | Integrate venue/interior types and interactions (showroom, hotel, club, café, lounge, garage, save/rest actions). | WORLD-001, ASSET-001 |
| AUDIO-001 | Medium | TODO | Integrate the source audio manifest, vehicle audio, traffic feedback, robotaxi cues, ambience, weather and music after provenance review. | ASSET-001 |
| QA-001 | High | TODO | Add automated tests, browser smoke tests, collision checks, control regression and repeatable performance profile. | Runtime and systems available |
| HANDOFF-001 | Medium | IN PROGRESS | Keep AGENTS, CURRENT_STATE, TASKS, DECISIONS and CHANGELOG synchronised after every significant change. | Ongoing |

## Completion rule

A task is DONE only when the implementation exists in the repository and the stated verification has actually passed. Archive inspection, code compilation, browser playtesting and feature integration are separate evidence levels; do not report one as another.
