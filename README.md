# AI Game Made by Different Chatbots

A single game project developed collaboratively by multiple AI assistants. GitHub is the shared source of truth so any assistant can continue from the latest committed project state without relying on another assistant's chat history.

## Main objective

Combine the functionality, gameplay, systems, code, and useful assets from **all three original game prototypes** into one coherent, playable game.

The goal is one integrated game, not three separate games placed behind one launcher. When prototypes contain overlapping systems, consolidate them while retaining the full set of useful capabilities and options.

## Owner authorization

**The project owner has authorized a full integration and architecture reset (2026-12-29).**

Earlier documentation-only limits and legacy restrictions are superseded. AI contributors working on this integration may freely inspect, extract, reuse, adapt, merge, rewrite, move, rename, replace, add, or remove project files and interfaces as technically needed to build the unified game. Gameplay implementation is authorized.

There is no blanket prohibition on using code or assets from `archive/`. Choose the soundest integration method and document important decisions.

## Original game sources

All three source prototypes currently stored in `archive/` must be examined:

1. `archive/Bayside Island Garage Edition.html`
2. `archive/Cybercab-Robotaxi-Fase3-Polished-Playable.zip`
3. `archive/Cybercab-Robotaxi-v0.54.0-production.zip`

Inspect ZIP contents fully. Do not assume the filenames describe every system inside them. Build an inventory that maps every relevant feature from every source to the unified game.

## Working principles

- Preserve the union of useful functionality from all three prototypes.
- Do not discard a feature merely because another prototype has a feature with a similar name.
- Where systems overlap, consolidate implementation while keeping distinct capabilities, behaviours, settings, and player-facing options.
- Choose and evolve the architecture based on what the integrated game actually needs.
- Existing folder boundaries, names, interfaces, stack choices, and documents are starting material, not permanent constraints.
- Keep the project buildable and testable as it grows.
- Record current status, decisions, known issues, and next actions so another AI can continue.

## Current repository layout

The source layout may evolve during integration:

```text
.
├── ARCHITECTURE.md
├── CHANGELOG.md
├── README.md
├── SPEC.md
├── archive/
│   ├── Bayside Island Garage Edition.html
│   ├── Cybercab-Robotaxi-Fase3-Polished-Playable.zip
│   ├── Cybercab-Robotaxi-v0.54.0-production.zip
│   └── README.md
└── src/
    ├── contracts/
    ├── core/
    ├── render/
    └── world/
```

## Current technical direction

Three.js + TypeScript is a candidate direction, not a mandatory lock. Inspect the prototypes and choose the stack and architecture that best support a unified, maintainable, performant game. The existing Y-up / metre-scale convention is also open to revision if integration work demonstrates a better consistent choice.

## Start here

1. Read `SPEC.md` for the unified-game objective.
2. Read `ARCHITECTURE.md` for the current integration direction and collaboration expectations.
3. Inspect all three source prototypes.
4. Check the latest GitHub state before making changes.
5. Update project status and handoff information as work progresses.

The human owner defines the product goal. AI contributors have broad technical autonomy to implement that goal.
