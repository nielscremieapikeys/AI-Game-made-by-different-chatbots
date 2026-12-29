# Technical Decisions

## ADR-001 — Initial web stack

**Date:** 2026-12-29  
**Status:** Accepted for the first foundation slice; subject to revision after the two Cybercab archives are inspected.

- Use TypeScript, Vite and Three.js for the first browser runtime.
- Pin Three.js and its types to 0.188.0. The Bayside HTML source fragment inspected in the previous session exposed a Three.js revision marker of 188.
- Use `@dimforge/rapier3d-compat` 0.21.0 for browser physics. The package embeds its WebAssembly payload for broader bundler compatibility.
- Re-evaluate the stack against the actual Cybercab source once those archives are extracted.

## ADR-002 — Initial vehicle controller

**Date:** 2026-12-29  
**Status:** Temporary foundation

The first runtime uses a dynamic Rapier chassis body with engine impulses, braking, lateral grip and yaw steering. This establishes input-to-physics-to-render data flow and a testable driving loop. It is not a complete suspension or raycast-wheel vehicle model. A dedicated wheel-based controller is a high-priority follow-up.

## ADR-003 — Initial world blockout

**Date:** 2026-12-29  
**Status:** Temporary foundation

The current island is an approximately 2.9 km circular blockout with five provisional district zones. Roads, buildings and vegetation are placeholders. Replace their layout and scale with source-backed world data after the prototypes have been inspected.

## ADR-004 — Feature parity evidence

**Date:** 2026-12-29  
**Status:** Accepted

A feature is not considered integrated just because a similar feature exists elsewhere. Each source feature needs a source reference, capability description, target system and evidence-backed status in the integration matrix.