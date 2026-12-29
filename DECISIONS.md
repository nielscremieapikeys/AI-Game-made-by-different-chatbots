# Technical Decisions

## ADR-001 — Initial web stack

**Date:** 2026-12-29  
**Status:** Accepted for the first foundation slice; reassess only if source review reveals a material limitation.

- Use TypeScript, Vite and Three.js for the browser runtime.
- Pin Three.js and its types to 0.188.0. Both inspected source projects contain a Three.js r188 marker.
- Use `@dimforge/rapier3d-compat` 0.21.0 for browser physics.
- Split Three.js and Rapier into separate production chunks to improve loading and caching.

## ADR-002 — Vehicle controller evolution

**Date:** 2026-12-29  
**Status:** Temporary foundation

The first runtime uses a dynamic Rapier chassis body with engine impulses, braking, lateral grip and yaw steering. This establishes the input-to-physics-to-render pipeline. It is not a raycast-wheel/suspension model. A wheel-based controller is a high-priority task and must be validated for braking, reverse, steering, grip, stability and collisions.

## ADR-003 — Initial world blockout

**Date:** 2026-12-29  
**Status:** Temporary foundation

The current island is an approximately 2.9 km circular blockout with five provisional district zones. Roads, buildings and vegetation are placeholders. Replace their layout and scale with source-backed world data after conversion tests.

## ADR-004 — Cybercab source deduplication

**Date:** 2026-12-29  
**Status:** Accepted based on archive audit run 52428131270

After removing the Fase 3 archive's leading `dist/` path prefix, all 105 shared paths between the Fase 3 and v0.54 packages have identical CRC32 checksums. Fase 3 has only two additional Windows launch scripts. Treat them as two distributions of the same Cybercab implementation, not separate gameplay sources. Do not duplicate the same feature work.

## ADR-005 — Coordinate-system boundary

**Date:** 2026-12-29  
**Status:** Accepted pending implementation tests

Cybercab's embedded world schema validates right +X, up +Y and forward +Z. The unified vehicle controller uses local forward -Z. Keep the unified runtime convention and implement an explicit, tested adapter for Cybercab route/lane/heading and vehicle-local data. Never apply an unverified global transform to every asset.

## ADR-006 — Asset provenance

**Date:** 2026-12-29  
**Status:** Accepted

The Cybercab archives include GLB models, PNG textures, OGG audio and decoder binaries. Record each asset's source path and known licence/ownership. Reuse assets only when rights are sufficiently clear; otherwise create an original/fictitious replacement that preserves the gameplay role.

## ADR-007 — Vite security patch

**Date:** 2026-12-29  
**Status:** In progress until post-upgrade CI is green

The initial Vite 7.0.0 dependency was reported as critical by npm audit. GHSA-p4f5-76q4-ffq7 / CVE-2026-140097 affects Vite 7.0.0 through 7.3.7 when the dev server is network-exposed with `--host` / `server.host`. The branch upgrades to patched Vite 7.3.8 and removes the explicit `--host 0.0.0.0` default. See the [GitHub advisory](https://github.com/vitejs/vite/security/advisories/GHSA-p4f5-76q4-ffq7).
