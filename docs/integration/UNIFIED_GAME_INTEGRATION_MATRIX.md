# Unified Game Integration Matrix

**Status:** Initial evidence-backed matrix; incomplete.  
**Date:** 2026-12-29

This document intentionally separates verified evidence from assumptions. It is not a claim that all three prototypes have been fully audited.

## Source register

| ID | Source | Repository size | Inspection status |
|---|---|---:|---|
| SRC-01 | `archive/Bayside Island Garage Edition.html` | 9,931,659 bytes | Partial source-fragment inspection |
| SRC-02 | `archive/Cybercab-Robotaxi-Fase3-Polished-Playable.zip` | 21,777,569 bytes | Archive internals not inspected |
| SRC-03 | `archive/Cybercab-Robotaxi-v0.54.0-production.zip` | 22,211,078 bytes | Archive internals not inspected |

## Evidence from SRC-01

The inspected HTML fragment and its embedded descriptive metadata visibly refer to:

- A 3D island driving game.
- Vehicle summoning and driving.
- Robotaxi / self-driving behaviour and an FSD action.
- Taxi Mode.
- Reality View.
- Traffic and pedestrians.
- Vehicle collection and customization.
- Garage UI.
- In-game phone UI.
- Speed, gear, cash, map and interaction HUD elements.
- Keyboard controls described as ZQSD or WASD.
- A bundled Three.js revision marker of 188.

This list is only a partial inventory. It must be checked against the complete file and mapped to implementation sections before any item is marked fully understood.

## Cybercab source evidence

The two ZIP files are present in GitHub, but their internal contents were not extracted in this development environment. No specific internal feature is marked verified for SRC-02 or SRC-03.

The following are therefore investigation categories, not claims about the contents of those archives:

- Vehicle definitions and handling.
- Robotaxi and autonomous driving.
- Camera and player controls.
- Garage and vehicle ownership.
- NPC and traffic behaviour.
- World geometry and streaming.
- UI and phone applications.
- Rendering, materials, lighting and post-processing.
- Audio, missions, economy and progression.
- Asset licences and dependency manifests.

## Integration matrix

| Capability area | SRC-01 Bayside HTML | SRC-02 Fase 3 ZIP | SRC-03 v0.54 ZIP | Unified-game destination | Status |
|---|---|---|---|---|---|
| Manual driving | Referenced by source metadata and controls UI | Unknown | Unknown | `src/world/VehicleSimulation.ts` (initial controller) | Partial foundation |
| Robotaxi / FSD | FSD action and robotaxi metadata visible | Unknown | Unknown | Future `src/ai/robotaxi/` | Blocked pending ZIP audit |
| Taxi Mode | Referenced by source metadata | Unknown | Unknown | Future gameplay / mission system | Blocked pending ZIP audit |
| Traffic / pedestrians | Referenced by source metadata | Unknown | Unknown | Future `src/ai/traffic/` and pedestrian system | Blocked pending ZIP audit |
| Garage / collection | Garage UI and collection/customization metadata visible | Unknown | Unknown | Future `src/garage/` | Partial source evidence |
| Vehicle customization | Referenced by source metadata | Unknown | Unknown | Future garage + vehicle contracts | Blocked pending ZIP audit |
| Phone UI | Phone UI structure visible in HTML fragment | Unknown | Unknown | Future `src/ui/phone/` | Partial source evidence |
| Reality View | UI element visible in HTML fragment | Unknown | Unknown | Future camera / vehicle presentation | Partial source evidence |
| World / island | Island game described in source metadata | Unknown | Unknown | `src/world/` | Initial placeholder blockout |
| Rendering / shaders | Bundled Three.js revision 188 and post-processing code fragment visible | Unknown | Unknown | `src/render/` | Initial renderer only |
| HUD / map | Speed, gear, cash and map elements visible | Unknown | Unknown | `src/ui/` | Basic speed/gear/district HUD |
| Audio | Not verified | Unknown | Unknown | Future audio system | Not inspected |
| Missions / economy | Cash/job UI references visible; complete rules not verified | Unknown | Unknown | Future gameplay/economy system | Not inspected |

## Required audit procedure

For each ZIP archive:
1. Extract the archive without modifying the original.
2. Record every path, size and file type.
3. Identify package manifests, source entry points and build configuration.
4. Find each system boundary and all imports.
5. Inventory gameplay capabilities, UI states, assets and controls.
6. Compare Fase 3 with v0.54 at file and feature level.
7. For every feature, record source evidence, differences, dependencies, target module and integration status.

## Status vocabulary

- **Verified:** directly supported by inspected source code or assets.
- **Partial:** some direct evidence exists, but the complete system is not audited.
- **Unknown:** archive contents or relevant source has not been inspected.
- **Integrated:** implemented in the unified project and verified.
- **Blocked:** waiting for source access, licence review or a technical dependency.

Never convert Unknown or Partial into Integrated without evidence.