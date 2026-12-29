# ARCHITECTURE.md

## 1. Current owner authorization

**Effective 2026-12-29: the project is in full unified-game integration mode.**

The human owner has explicitly superseded the old documentation-only scope and legacy restrictions. The previous mandatory handoff rule and any earlier wording that prevented implementation or structural changes are no longer in force.

AI contributors are authorized to:
- Write gameplay and runtime code.
- Rebuild or replace the architecture.
- Add, edit, move, rename, replace, or remove files and directories.
- Change, merge, or redesign existing names, interfaces, contracts, schemas, and public APIs.
- Select or change programming languages, engines, build tools, physics systems, and libraries when justified by the unified-game requirements.
- Inspect, extract, copy, adapt, rewrite, and integrate source code and assets from all three archived prototypes.
- Replace the current folder layout with a better structure.

Do not treat version 0.0.1 documents, provisional defaults, or earlier restricted tasks as a veto on the current owner authorization. The owner has authorized the broad integration objective; contributors do not need separate permission for every implementation or refactoring decision within that objective.

## 2. Single project objective

Build one coherent, standalone, playable game that combines the relevant functionality of all three original game prototypes.

This must be one integrated experience with shared world, gameplay, vehicles, systems, presentation, and user experience. It must not be three independent games merely presented through one launcher.

The unified game should retain the full set of useful capabilities from the source projects. Overlapping systems should be reconciled into a coherent implementation without losing unique behaviours, options, modes, settings, or functionality.

## 3. Authoritative project state

- The latest committed state of the GitHub repository is the shared project state.
- Read the current branch and files before continuing work.
- Do not rely on private chat history as the only record of a technical decision or implementation status.
- Keep project documentation, task status, and known issues aligned with the actual code.
- When a change is committed, report its commit and the files it changed.
- A claim that something works must be backed by an actual build, run, or test appropriate to the change.

## 4. Prototype source material

The three original source files are:

1. `archive/Bayside Island Garage Edition.html`
2. `archive/Cybercab-Robotaxi-Fase3-Polished-Playable.zip`
3. `archive/Cybercab-Robotaxi-v0.54.0-production.zip`

Inspect the HTML source and fully inspect both ZIP archives, including their internal files, projects, scripts, assets, configuration, and documentation.

There is **no blanket ban** on reusing or importing material from `archive/`. Contributors may extract, reuse, port, adapt, directly integrate, or rewrite prototype code and assets according to technical suitability. Choose the most reliable approach for the final architecture.

The aim is to create one unified active project. Do not leave essential features available only in an isolated prototype that the final game cannot access.

Keep source attribution and provenance understandable when moving assets or code. Preserve original source archives when practical, but archive preservation must not block required integration work.

## 5. Integration principles

### Feature completeness

Create and maintain a source-to-unified-game integration inventory. Every meaningful feature discovered in each prototype must receive an explicit disposition, such as:
- Integrated as-is.
- Integrated after adaptation.
- Combined with another implementation.
- Reimplemented with equivalent or greater capability.
- Blocked pending investigation.

Do not silently omit a feature.

### Overlapping systems

When multiple prototypes implement the same category of system:
- Compare their actual behaviours and capabilities.
- Identify unique features, controls, modes, settings, data, and edge cases.
- Consolidate the system where practical.
- Preserve the union of useful capabilities in the unified implementation.
- Avoid retaining redundant internal implementations when one complete system can represent them.
- Record any unavoidable incompatibility and the chosen resolution.

A duplicate label does not prove duplicate functionality. Inspect before deciding.

### Architecture

The current `src/core/`, `src/world/`, `src/render/`, and `src/contracts/` layout is only an initial scaffold. Keep, reorganize, replace, or expand it based on the integrated game's needs.

Three.js + TypeScript and the current coordinate convention are candidates, not mandatory decisions. Validate them against the prototypes and the target game. Choose one consistent world-coordinate and unit convention for the final game and document conversions at system boundaries.

### Runtime integration

Design the final game around shared authoritative state and coordinated systems. The world, simulation, vehicles, NPCs, UI, and rendering should cooperate as parts of one game rather than as unrelated prototype subsystems.

Use explicit contracts where they improve multi-AI collaboration, but evolve those contracts freely when integration requires it.

## 6. Multi-AI collaboration

Any AI assistant may continue development from the repository.

At the beginning of a work session:
1. Read this document and `SPEC.md`.
2. Inspect the actual current branch, relevant files, and recent commits.
3. Review current task and project-status documents if present.
4. Identify what is already implemented before changing it.

While working:
- Work toward the unified-game objective.
- Use technical judgment; do not preserve legacy structure merely because it exists.
- Coordinate overlapping work through commits, branches, or pull requests where useful.
- Avoid overwriting uncommitted or concurrent work without checking it.
- Keep changes coherent and testable.

When handing off:
- Record completed work and exact files changed.
- Record current in-progress work and the next concrete action.
- Record build/test commands and their actual results.
- Record known bugs, incomplete integrations, and unresolved decisions.
- Push committed work so the next AI can retrieve it.

These are collaboration practices, not a restriction against broad implementation or refactoring.

## 7. Quality and verification

Build and test the game incrementally. Verify important integrations rather than relying on visual inspection or assumptions alone.

Priorities include:
- One playable, integrated experience.
- Functional completeness across all three prototypes.
- Consistent controls, world state, and player experience.
- Stable runtime and asset loading.
- Visual quality and performance.
- Clear, maintainable modules and contracts.
- Reproducible setup and build instructions.

## 8. Architecture decisions

Document major decisions and their reasoning, especially:
- Final engine, language, and build system.
- World-coordinate system and units.
- Physics and vehicle simulation.
- World composition and streaming.
- NPC and traffic architecture.
- UI and interaction model.
- Asset pipeline.
- Save/persistence and networking, if implemented.

Existing decisions may be revised as evidence from integration work becomes available. The current owner objective takes precedence over obsolete baseline assumptions.
