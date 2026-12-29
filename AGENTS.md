# AI Contributor Guide

This repository is a shared game project. GitHub is the durable source of truth across ChatGPT, Claude, Grok, Gemini and other contributors.

## Current objective

Build one coherent, playable 3D open-world driving and city simulation from the three original project sources listed in `archive/README.md`. Preserve the union of useful functionality; similar names do not prove that two systems behave identically.

## Required start-of-session checks

1. Fetch the latest `main` and inspect recent commits.
2. Read `ARCHITECTURE.md`, `SPEC.md`, `CURRENT_STATE.md`, `TASKS.md` and relevant decision records.
3. Inspect the actual source and current code before claiming a feature exists.
4. Check for local or uncommitted changes before switching branches or replacing files.

## Implementation standards

- Prefer an integrated implementation over disconnected prototype silos.
- Reuse or port original code/assets when technically useful and rights permit; record provenance and licence information.
- Do not silently discard a unique feature because another prototype has a similarly named system.
- Keep gameplay state authoritative and render meshes as presentation.
- Use fixed-step physics and frame-rate-independent presentation.
- Keep shared contracts coherent and update all consumers when changing them.
- Use the existing BAYSIDE Developer Suite ownership map as a guide, not as a prohibition on cross-system integration.
- Do not invent test results, inspected files, or completed features.

## Handoff

Before ending a work session, update `CURRENT_STATE.md`, `TASKS.md`, `DECISIONS.md` and `CHANGELOG.md`. Include exact files, commit SHA, build/test commands actually run, known issues and one concrete next action.

## Build commands

- `npm install`
- `npm run dev`
- `npm run typecheck`
- `npm run build`