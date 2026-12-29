# AI Game Made by Different Chatbots

A shared, version-controlled source of truth for a game developed collaboratively by multiple AI assistants and its human owner.

## Project status

**Version:** 0.0.1  
**Baseline date:** 2026-12-29  
**Status:** Documentation and architecture baseline only. No gameplay implementation is included.

## Start here

1. Read [ARCHITECTURE.md](ARCHITECTURE.md) before proposing or changing code.
2. Read [SPEC.md](SPEC.md) for the current game definition and provisional defaults.
3. Read [CHANGELOG.md](CHANGELOG.md) for recorded repository changes.
4. Treat `src/contracts/` as the home of approved public interfaces and shared data contracts.
5. Treat `archive/` as reference material only. Nothing in it may be imported or used as a runtime dependency.

## Current project defaults

The genre, stack, and coordinate system are provisional defaults, not final owner-approved decisions:

- **Genre:** 3D open-world driving / city simulation.
- **Stack:** Three.js + TypeScript.
- **Coordinates:** right-handed, Y-up; 1 world unit = 1 metre; north = -Z; vehicle-local forward = -Z.

See [SPEC.md](SPEC.md) for the complete definitions and unresolved decisions.

## Collaboration rule

Every AI assistant must obey the mandatory handoff rule at the top of [ARCHITECTURE.md](ARCHITECTURE.md). Work only on the requested scope, preserve established names and contracts, and provide reviewable diffs. The human owner is the final authority for decisions and merges.

## Repository layout

```text
.
├── ARCHITECTURE.md
├── CHANGELOG.md
├── README.md
├── SPEC.md
├── archive/
│   └── README.md
└── src/
    ├── contracts/
    │   └── README.md
    ├── core/
    │   └── .gitkeep
    ├── render/
    │   └── .gitkeep
    └── world/
        └── .gitkeep
```

This baseline intentionally contains no gameplay code, package manifest, runtime entry point, or prototype imports.
