# Realistic reflections (Graphics Module 2)

**Status (2026-12-30): analysis only. No reflection code has been changed yet.**
Branch `graphics/aaa-development`, analysed at `8f372cf`.

## What reflects today (from reading the code)

| Surface | Current technique | Limitation |
|---|---|---|
| PBR materials (cars, glass, metal, terrain) | `scene.environment`: PMREM of the sky dome only (`render/dayNight.js`), refreshed when time moves more than 0.25 h or overcast changes more than 0.2 | No buildings, trees or vehicles appear in these reflections |
| Wet road, asphalt, paver, concrete, plain, roof | Half-resolution planar mirror (`render/weather.js`, `reflect` / `wetten`), off on quality `low` | One fixed height, y = 3.065: surfaces more than about 0.35 m from it get no mirror image |
| Sea | Custom shader (`render/water.js`) reflecting an analytic sky | No shoreline, buildings or boats |
| Pools and fountain | `MeshStandardMaterial` with the sky environment | Sky only |
| Terrain | Lower roughness when wet (`world/terrain.js`, `setWet`) | Sky only |

Post chain on every tier: scene pass (half float; MSAA 2 on low, 4 on medium/high), GTAO pass
(Module 5, before bloom), bloom (high only), output. `medium` and `low` also use the composer.
There is no screen-space reflection pass.

## Planned approach (not implemented)

1. **Local environment probe.** A cube capture near the player, updated one face at a time and
   prefiltered for roughness, so cars, glass and metal show their surroundings from any camera angle.
2. **Screen-space reflections.** For wet roads, pavements and other glossy surfaces, blurred by
   roughness and fading to the probe at screen edges.
3. **Planar reflection.** For the sea, which is flat and large.
4. **Quality tiers** that follow the existing low / medium / high setting.

The fixed-height road mirror stays until its replacement is shown to be better.

## Files and coordination

- New code goes under `src/game/render/reflections/`.
- Shared files that will need small hooks: `render/postprocessing.js`, `render/weather.js`,
  `render/water.js`, `game/Game.js`. Other contributors (God Rays and Sun Shafts) should expect
  changes there. Module 5 now occupies the slot between the scene pass and bloom; SSR/probe
  compositing must run after the AO composite pass.

## Verification so far

The 82 existing tests passed on the unmodified `8f372cf` in a local stand-in setup: library copies
taken from the archived build and TypeScript 6.0.3, not `npm ci`. No build with Vite, no visual
check and no performance measurement yet.
