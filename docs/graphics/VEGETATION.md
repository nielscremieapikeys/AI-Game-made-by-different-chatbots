# Graphics Module 8 - Vegetation & foliage

**Status (2027-01-02): implemented and merged into `main` (revision 0.9.2).** Originally built on `graphics/module-8-vegetation` from `graphics/aaa-development` (`5652940`); consolidated `main` passes 231/231 tests and the production build. Module 7 (volumetrics), Modules 10–12 and the separate `agent/freebuff-world-graphics` upgrade are not part of `main`; see `docs/integration/UNIFIED_GAME_INTEGRATION_MATRIX.md` and `TASKS.md`.

## Layout (`src/game/render/vegetation/`)
| File | Role |
| --- | --- |
| `config.js` | species, quality tiers, distances |
| `wind.js` | weather-driven strength, direction, gust travel, phase |
| `lod.js` | complementary dithered tier ranges, chunk selection |
| `exclusion.js` | collider and paving footprints |
| `placement.js` | species assignment, hedge detection, ground scatter |
| `textures.js` | generated leaf / needle cards with coverage-preserving mips |
| `geometry.js` | trees (near, mid, far), shrubs, hedges, grass, ferns, flowers, litter |
| `materials.js` | MeshStandardMaterial patch: wind, LOD dither, translucency, wetness, shadow depth |
| `VegetationSystem.js` | instance pools, far batches, streaming, diagnostics |
| `worldAdapter.js` | binding to terrain, roads and Rapier |

## Integration points
- `buildWorld.js` still decides where oaks, pines and bushes stand and still creates their colliders. It now returns those positions (`world.vegetation`) and the paved rectangles instead of drawing the old card meshes. Rocks and palms are drawn as before.
- `Game.js`: `buildVegetation()` after all collider-creating systems, `updateVegetation()` per frame, `setQuality`, and `window.bayside.vegetationDiagnostics()` / `advanceWind(s)`.
- Palms (Bayside and Vice Coast) get the wind shader.
- Ground cover uses camera layer 1, so mirror and phone cameras skip it.

## LOD and budgets
Low / medium / high: detailed trees to 32 / 55 / 80 m, mid to 120 / 190 / 260 m, opaque low-poly beyond; ground cover radius 28 / 46 / 68 m; at most one ground chunk is built per frame.

## Measured (headless Chromium, SwiftShader, 480x270, high, against the base branch)
| View | Draw calls | Triangles (thousands) | Software frame ms |
| --- | --- | --- | --- |
| town | 313 -> 347 | 1478 -> 1983 | 473 -> 506 |
| forest | 1159 -> 1232 | 6042 -> 6336 | 996 -> 1286 |
| meadow | 1229 -> 1272 | 6198 -> 7323 | 1005 -> 1437 |

Software timings only indicate relative cost. No real-GPU measurement has been made. Ground chunk generation averaged about 8 ms, worst 50 ms.

## Known limits
- No ground cover or new planting inside the paved Vice Coast blocks; Vice Coast gains wind on its palms only.
- Translucency is an approximation and ignores shadowing, so shaded leaves can receive a little sun tint.
- Far trees are simple silhouettes; palms have no new LOD.
- Grass on steep slopes follows the terrain function, not the exact rendered triangles.
