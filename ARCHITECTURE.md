# ARCHITECTURE.md

> **MANDATORY AI HANDOFF RULE:** Every future AI contributor MUST return and apply only the diffs explicitly requested by the human owner. Do not make unrelated edits, broad rewrites, speculative additions, or scope expansions. Do not rename, move, delete, replace, or change any existing file name, folder name, exported symbol, class, function, type, interface, event, schema, or public contract without the human owner's explicit permission for that exact change. When a requested change appears to require such a change, stop and explain the proposed change instead of making it.

## 1. Purpose

This document defines the technical boundaries and collaboration rules for the repository. The repository is the shared source of truth for the human owner and all participating AI assistants.

The initial baseline is documentation-only. It does not authorize implementation of gameplay systems.

## 2. Authority and source of truth

- The committed version on the default branch is the authoritative shared project state.
- `SPEC.md` defines intended game behaviour, scope, constraints, and product decisions.
- This document defines technical architecture and dependency boundaries.
- Approved declarations in `src/contracts/` define shared public interfaces and data contracts.
- Source code implements the approved specification and contracts; it does not silently redefine them.
- `CHANGELOG.md` records notable repository changes.
- `archive/` is reference-only and is never part of the application.

When two documents or contracts conflict, do not guess which one wins. Report the conflict and request an owner decision. A newer commit does not, by itself, authorize an AI to change an established public contract.

## 3. Current technical baseline

The following values are provisional until explicitly approved by the human owner:

| Concern | Current default |
|---|---|
| Game type | 3D open-world driving / city simulation |
| Language | TypeScript |
| 3D engine | Three.js |
| Module style | ES modules |
| Coordinate system | Right-handed, Y-up |
| World scale | 1 unit = 1 metre |
| North direction | World -Z |
| Vehicle forward | Local -Z |

Do not add libraries, physics engines, build tools, networking layers, persistence systems, or runtime frameworks without an explicit request or approval.

## 4. Directory responsibilities

### `src/contracts/`

Contains approved, implementation-independent public contracts shared between systems and AI contributors. Examples may eventually include entity identifiers, world-space data shapes, events, commands, and service interfaces.

Rules:
- Keep contracts small, explicit, and stable.
- Prefer types and interface declarations over runtime implementation.
- Do not introduce duplicate representations of the same concept.
- A contract change is a compatibility change and requires explicit owner approval.
- Do not put Three.js scene objects or renderer-specific types in domain contracts.

### `src/core/`

Reserved for foundational runtime-independent systems, shared utilities, lifecycle orchestration, and common primitives.

Rules:
- Must not depend on rendering implementation.
- Must not import files from `archive/`.
- Must not become a dumping ground for game-specific features.
- Shared public shapes should be declared in `src/contracts/`.

### `src/world/`

Reserved for the authoritative world and simulation model: world data, spatial organisation, domain entities, and future simulation systems.

Rules:
- World state is authoritative; rendering is a representation of that state.
- Must not import from `src/render/`.
- Must not import files from `archive/`.
- Must not depend on Three.js scene graph objects as its domain model.
- Cross-system communication must use approved contracts, commands, or events.

### `src/render/`

Reserved for presentation: Three.js scene setup, cameras, meshes, materials, lighting, post-processing, and visual adapters.

Rules:
- Rendering reads world state through approved contracts or adapters.
- Renderer objects must not become the authoritative game state.
- Must not import files from `archive/`.
- Must not silently change simulation behaviour.

### `archive/`

Contains old prototypes and other reference-only material when the owner adds them.

Rules:
- No file in this directory may be imported, required, dynamically loaded, bundled, or used as a runtime dependency.
- Do not add `archive/` to TypeScript path aliases, build roots, test discovery paths, or runtime asset manifests.
- Do not copy prototype code into `src/` automatically.
- A prototype may be inspected for ideas, but any reuse must be rewritten deliberately in the approved architecture and explicitly requested by the owner.
- Keep an archive entry's origin and purpose documented when known.

## 5. Dependency direction

The intended dependency direction is:

```text
             src/contracts
              ↑    ↑    ↑
              |    |    |
           src/core  src/world  src/render
                         ↑          |
                         └─ reads through approved contracts/adapters
```

Rules:
- `src/contracts/` has no runtime dependency on other source modules.
- `src/core/` may depend on approved contracts.
- `src/world/` may depend on core and contracts, but never render.
- `src/render/` may depend on core and contracts. Any access to world data must be through approved contracts or explicit adapters, not private implementation details.
- Avoid circular dependencies.
- No production source directory may depend on `archive/`.

A future composition/bootstrap layer may connect the systems, but it must be designed and approved before it is introduced.

## 6. Coordinate and unit conventions

Until changed by the owner, use the conventions in `SPEC.md`:

- Right-handed world coordinate system.
- +Y is up.
- +X is east.
- -Z is north.
- One world unit equals one metre.
- Vehicle-local forward is -Z.
- Use metres, seconds, and kilograms for physical quantities.
- Use radians for angles in code and APIs unless a boundary explicitly documents a conversion.
- Do not mix local-space and world-space values without making the space explicit in names or types.

Any change to these conventions is a project-wide compatibility change and requires explicit approval.

## 7. Contracts and naming stability

- Public names are stable once merged to the default branch.
- Do not create aliases to work around an unapproved rename.
- Do not change parameter order, optionality, units, coordinate space, event meaning, or serialization shape without approval.
- Prefer additive, backward-compatible changes when possible, but additive changes still need to be within the requested scope.
- Document units and coordinate space for every public numeric field where ambiguity is possible.
- Keep one canonical definition for each shared concept.

## 8. Multi-AI collaboration protocol

Before editing, each AI contributor must:

1. Read this file, `SPEC.md`, `CHANGELOG.md`, and the relevant contracts.
2. Inspect the current implementation rather than assuming an earlier chat summary is current.
3. Identify the exact files and symbols in scope.
4. State assumptions and any conflict with the source of truth.
5. Produce only the requested diff.

After editing, each contributor must:

1. List the exact files changed.
2. Explain each requested change briefly.
3. Report checks actually run and their results; never claim an unrun test passed.
4. Identify any unresolved risk or decision.
5. Avoid unrelated formatting or cleanup changes.

The human owner approves scope, architecture decisions, contract changes, and merges. AI-generated suggestions are not approvals.

## 9. Change management

- Use small, focused commits.
- Keep changes reviewable and isolated by responsibility.
- Do not overwrite another contributor's work without inspecting the latest branch state.
- Do not force-push or rewrite shared history unless explicitly instructed.
- Update `CHANGELOG.md` for meaningful baseline, architecture, contract, or feature changes.
- Do not mark a feature as implemented until its code and relevant verification exist.

## 10. Initial implementation status

At version 0.0.1:
- Architecture and collaboration rules are documented.
- The core, world, render, and contracts directories are reserved.
- No gameplay implementation exists in this baseline.
- No archived prototype is present or imported.
- Build tooling and automated tests have not yet been selected or configured.
