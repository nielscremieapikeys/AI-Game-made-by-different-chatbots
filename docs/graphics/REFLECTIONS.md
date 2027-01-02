# Realistic reflections (Graphics Module 2)

**Status (2027-01-02): implemented and merged into `main` (revision 0.9.2), checked in a software-rendered browser only.**
Consolidated `main` passes 233/233 tests and the build; not yet checked on a real GPU. See [Verification](#verification).

## What each surface uses

The sky environment (PMREM of the sky dome, `render/dayNight.js`) stays the fallback everywhere.

| Surface | low | medium | high |
|---|---|---|---|
| Car paint and glass, windows, glass towers, metal | sky | local probe (128) | local probe (256) |
| Wet road, asphalt, paver, concrete, plain, roof | sky, water film | + planar road mirror | + screen-space reflections |
| Sea | analytic sky | analytic sky | + planar mirror, fading out in heavy rain |
| Rain ripples on wet ground | no | yes | yes |

## Why a combination

- **Local probe** for curved glossy surfaces. They need surroundings from every direction, including
  what is off screen; screen-space reflections would leave holes and a mirror plane cannot fit them.
  A cube capture near the player is prefiltered with the same PMREM layout as the sky, so roughness,
  clearcoat and metalness keep working through three.js's own shading.
- **Planar mirrors** for the sea and the road: flat, large, and they show off-screen buildings
  correctly. The road mirror takes the height of the flat road under the player (street level 3.065
  otherwise). One plane cannot cover slopes, so:
- **Screen-space reflections** for wet ground at any height. The trace reprojects into the previous
  frame's colour and depth, blurs by roughness, fades at screen edges and falls back to probe or sky.
- On wet ground the reflected light replaces the material's environment light, so the existing
  Fresnel and roughness response decides its strength. Nothing is added on top as a mirror layer.

## Code

All new code is in `src/game/render/reflections/`.

| File | Contents |
|---|---|
| `index.js` | `ReflectionSystem`: per-frame plan, probe capture, mirrors, quality changes, diagnostics |
| `config.js` | Presets and pure rules (which passes run, which materials qualify, camera cuts, sea in view) |
| `probe.js` | Cube capture, one face per step, double-buffered PMREM |
| `planar.js` | Oblique-clipped planar mirror with mipmaps |
| `history.js` | Composer pass keeping half-resolution colour and linear depth for the next frame |
| `shaders.js` | Probe lookup, wet-ground radiance, rain ripples, screen-space trace |
| `materials.js` | Gives glossy and metallic materials the probe as they appear |

Hooks in existing files: `game/Game.js` (`renderWorld`, `reflectionDiagnostics`), `render/weather.js`
(`wetten` and `reflect`), `render/water.js` (sea mirror uniforms).
`render/postprocessing.js` is not changed: the history pass is inserted after the scene pass at run time.

## Alongside the other graphics modules

- Post chain: scene pass, history (this module, `high` only), light shafts (Module 1, medium and
  high), GTAO (Module 5), bloom (high only), output. The history pass sits right after the scene
  pass because the read buffer still holds the scene depth there, so reflected images carry no
  light shafts or AO.
- Module 5 reserved the slot after the AO composite for SSR and probe compositing. This module
  composites inside the material shaders instead, so AO also darkens wet reflections.
- Cascaded shadows (Module 4) pick a cascade by view depth and are fitted to the main camera. While
  the probe renders, every depth uses the widest cascade, so probe shadows are coarser but no longer
  depend on the probe's view depth. Mirrors keep the normal selection.

## Cost (expected, not measured)

- Every probe face and every mirror draws the scene again. A probe map completes every 7 frames on
  `high` and every 14 on `medium`.
- `high` with wet ground: a half-resolution history copy, and up to 28 trace steps plus 5 refinement
  steps for each wet pixel.
- `low`: no extra passes. Wet materials carry the new shader code with the lookups switched off.

## Verification

Current consolidated `main` (2027-01-02, `469bca9`): `npm test` **233/233 passed** and `npm run build`
**passed**, including 7 reflection tests in `tests/reflections.test.mjs`. The browser run below was
performed on the historical branch before consolidation.

On `1e2ae72` plus the changes of 2027-01-02:

- `npm run build`: passed.
- `npm test`: 142/142 passed, including 7 tests in `tests/reflections.test.mjs` for the pure rules
  (mirror height, planning, material choice, camera cuts).
- Headless Chromium with SwiftShader (software WebGL), 320×180 and 480×270: shaders compiled and the
  game rendered without console errors on `low`, `medium` and `high` in rain and on `high` in clear
  weather. The sea mirror rendered in clear weather. A temporary view of the raw road mirror on a
  raised road showed sky, the car and trees mirrored in the right place.

**Not done:** no real-GPU run, so no frame times or GPU load; no check for ghosting, flicker or
screen-edge artefacts in motion; strengths have not been tuned on a real display.

## Known limits

- Screen-space reflections are one frame behind and only know what was on screen; elsewhere the
  probe and sky take over.
- The probe's parallax is approximate and the player's vehicle is not part of it (it would reflect
  itself). The road mirror does show the vehicle.
- The road mirror covers street level and flat raised roads. On slopes, wet ground relies on the
  screen-space trace (`high`) or the sky.
- AO darkens wet reflections. Fixing that needs a change in the AO module.
- Reflected images carry no light shafts.
- Thresholds and strengths are first estimates.
