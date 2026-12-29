# SPEC.md

## 1. Project status

- **Project:** AI Game Made by Different Chatbots
- **Specification revision:** 0.0.2
- **Revision date:** 2026-12-29
- **Phase:** Unified-game integration authorized
- **Product owner:** Human repository owner

This specification supersedes the limited, documentation-only scope of version 0.0.1.

## 2. Main objective

Create one new, coherent, standalone, playable game by combining the functionality and useful content of all three original game prototypes stored in `archive/`.

The result must be one integrated game, not three independent games that happen to share a launcher or menu.

The unified game must preserve the complete set of useful features found across all source projects. The work includes functionality, systems, gameplay, code, and assets where appropriate.

## 3. Source projects

All three source projects must be inspected in full:

1. `archive/Bayside Island Garage Edition.html`
2. `archive/Cybercab-Robotaxi-Fase3-Polished-Playable.zip`
3. `archive/Cybercab-Robotaxi-v0.54.0-production.zip`

For each source:
- Inspect all code, assets, configuration, documentation, and internal archive contents.
- Identify every user-facing feature and important technical system.
- Record how each feature is implemented and what it depends on.
- Map each relevant feature to its destination in the unified game.

Do not infer the contents of a ZIP from its filename. Inspect it.

## 4. Functional completeness and duplication

### Preserve the union of capabilities

Every meaningful capability from each prototype must be accounted for. The unified game should contain the union of useful functionality across all three sources.

### Handle overlaps without losing features

If two or three prototypes contain overlapping systems, do not discard one merely because a similar system exists.

Compare their behaviour and preserve the useful capabilities of each. Consolidate them into one coherent implementation where practical. The final system may offer selectable modes, configurations, behaviours, or options when the sources provide meaningful alternatives.

For example, overlapping vehicle, garage, phone, NPC, traffic, navigation, world, rendering, or UI systems should be examined for differences before integration.

Keep an integration inventory with a disposition for every discovered feature:
- Integrated.
- Integrated with adaptation.
- Combined with another feature.
- Reimplemented.
- Blocked or unresolved, with a reason.

A feature is not complete merely because a similarly named feature exists.

## 5. Game direction

The current working direction is a 3D open-world driving and city simulation with the combined experiences and systems discovered in the three prototypes.

The exact final genre description, world design, player progression, game modes, and feature priorities should be derived from a thorough inspection of the source projects and then documented as integration decisions.

## 6. Technology and architecture

There is no mandatory legacy technology stack or folder layout.

Three.js + TypeScript is a candidate, not an absolute requirement. The implementation team may select, retain, or change:
- Engine and rendering technology.
- Programming language.
- Build system and package manager.
- Physics and vehicle simulation.
- Input and camera systems.
- UI framework.
- Asset and world pipelines.
- Persistence, networking, and tooling.

Choose technology based on the combined game's needs, the source projects, compatibility, performance, maintainability, and the ability for multiple AI contributors to continue development.

The existing source folders are scaffolding only. Reorganize or replace them when useful.

## 7. Prototype reuse and assets

The archived prototypes are source material for the new game.

There is no blanket prohibition on:
- Inspecting or extracting archive contents.
- Reusing, importing, copying, modifying, or porting prototype code.
- Reusing or converting prototype assets.
- Reorganizing source code into the new architecture.
- Replacing prototype systems with integrated implementations.

Use sound engineering judgment when deciding whether to reuse code directly or rewrite it. Track provenance and licensing considerations for external assets and dependencies. Keep the final game self-contained and reproducible.

## 8. Unified-game requirements

The final result must:
- Start as one game.
- Present one coherent player experience.
- Use one coordinated world and shared game state.
- Integrate the relevant systems from all three sources.
- Retain distinct functionality from overlapping systems.
- Avoid disconnected prototype silos.
- Be buildable and playable from the documented setup.
- Have a documented architecture that future AI contributors can understand.

## 9. Multi-AI development

Multiple AI chatbots will develop the same game at different times. GitHub is the shared source of truth.

Every contributor should be able to inspect the repository and continue from its actual state without access to earlier conversations.

Maintain:
- Current project status.
- Feature integration inventory.
- Task list and progress.
- Architecture and technical decisions.
- Known bugs and incomplete work.
- Reproducible setup, build, and test instructions.
- A concrete next action for the next contributor.

Contributors have broad technical autonomy to modify the repository in service of this specification.

## 10. Completion criteria

The unified-game integration is complete when:
- All three prototypes have been inspected.
- All relevant functionality has been inventoried.
- Every inventoried feature has a documented disposition.
- Unique functionality from all sources is represented in the unified game.
- Overlapping systems retain the union of useful capabilities.
- The result is one playable, integrated game.
- Build and runtime checks have been performed and reported.
- Documentation accurately describes the implemented game.
- Another AI can continue development from GitHub alone.

Do not report incomplete, untested, or merely planned functionality as complete.
