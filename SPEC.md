# SPEC.md

## 1. Document status

- **Specification version:** 0.0.1
- **Baseline date:** 2026-12-29
- **Status:** Initial draft; project defaults below are provisional.
- **Owner:** Human repository owner.

This file is the canonical product-level specification. An AI assistant must not treat a provisional default as final approval.

## 2. Game overview

**Working description:** A 3D open-world driving and city simulation.

The intended experience is a navigable 3D environment in which the player can drive through a connected world. The exact setting, progression, vehicle roster, economy, missions, pedestrians, traffic simulation, and city-building scope have not yet been approved in this baseline.

This description is a starting point for aligning contributors, not permission to implement gameplay.

## 3. Genre and camera

| Field | Current default | Status |
|---|---|---|
| Primary genre | 3D open-world driving / city simulation | Provisional |
| World | Connected 3D environment | Provisional |
| Camera | Third-person driving camera as an initial target | Provisional |
| Player focus | Driving and exploring | Provisional |
| Platforms | Desktop browser as a possible first target | Unconfirmed |
| Multiplayer | Not specified | Undecided |

## 4. Technology

| Area | Current default | Status |
|---|---|---|
| Language | TypeScript | Provisional |
| 3D engine | Three.js | Provisional |
| Module system | ES modules | Provisional |
| Build tool | Not selected | Undecided |
| Physics engine | Not selected | Undecided |
| Input library | Not selected | Undecided |
| UI framework | Not selected | Undecided |
| Persistence | Not selected | Undecided |
| Networking | Not selected | Undecided |
| Automated testing | Not configured | Undecided |

Do not install or introduce a dependency merely because it is common in similar projects. Wait for a task or owner decision.

## 5. Coordinate system and units

The following convention is the provisional canonical coordinate system:

- **Handedness:** right-handed.
- **Up axis:** +Y.
- **East:** +X.
- **North:** -Z.
- **World scale:** 1 unit = 1 metre.
- **Vehicle-local forward:** -Z.
- **Vehicle-local right:** +X.
- **Vehicle-local up:** +Y.
- **Length:** metres.
- **Time:** seconds.
- **Mass:** kilograms.
- **Angles:** radians in code and contracts.

The coordinate convention must be used consistently by world data, rendering adapters, physics integrations, imported assets, and tools. Convert external asset conventions at the boundary; do not silently change the project's world convention.

If a future physics implementation requires gravity, the expected Earth-like default is a downward acceleration along -Y. The actual physics engine and value remain unselected.

## 6. Architectural constraints

1. `src/contracts/` defines approved shared interfaces and data shapes.
2. `src/core/` contains foundational, renderer-independent code.
3. `src/world/` owns authoritative world and simulation state.
4. `src/render/` presents the world and must not own authoritative gameplay state.
5. `archive/` is reference-only and must never be imported or loaded by runtime code.
6. No circular dependencies between source layers.
7. Do not introduce gameplay code until the owner requests a specific implementation task.
8. Do not change established public names or interfaces without explicit owner approval.

See `ARCHITECTURE.md` for the detailed dependency rules and AI handoff protocol.

## 7. Prototype policy

Existing standalone prototypes may be added under `archive/` for inspection and historical reference only.

- Prototypes are not part of the new application.
- They must not be imported, bundled, executed, or loaded by `src/`.
- Their folder structure and implementation do not define the new architecture.
- Reuse is not automatic. Any desired behaviour must be specified and implemented deliberately in the new source structure after owner approval.
- Never overwrite the canonical implementation with an archived prototype.

## 8. Scope of version 0.0.1

Included:
- Repository documentation.
- Initial directory boundaries.
- AI collaboration and handoff rules.
- Provisional game, stack, and coordinate defaults.

Not included:
- Gameplay code.
- Player controller or vehicle physics.
- World generation or city content.
- Rendering implementation.
- AI agents, NPCs, or traffic.
- UI, menus, missions, economy, or save systems.
- Build configuration, runtime entry point, or test suite.
- Prototype imports or prototype-derived runtime code.

## 9. Definition of done for the initial baseline

The 0.0.1 baseline is acceptable when:
- The required directories exist in version control.
- The architecture, specification, and changelog are committed.
- The mandatory AI handoff rule is visible at the top of `ARCHITECTURE.md`.
- The archive policy explicitly prohibits imports and runtime dependencies.
- No gameplay implementation has been introduced.

## 10. Open decisions

The following require explicit owner decisions before they become fixed requirements:
- Final game title and precise genre boundaries.
- Whether city-building is a core mechanic or only environmental context.
- Target platforms and minimum hardware.
- Final engine and language confirmation.
- Build tool and package manager.
- Physics engine and simulation requirements.
- Input, camera, UI, audio, save, and networking approaches.
- Multiplayer requirements, if any.
- World dimensions, streaming strategy, and content pipeline.
- Visual quality and performance targets.

## 11. Change policy

Update this file when the owner approves a product-level decision. Record meaningful changes in `CHANGELOG.md`. AI contributors must not resolve an open decision by silently choosing an implementation.
