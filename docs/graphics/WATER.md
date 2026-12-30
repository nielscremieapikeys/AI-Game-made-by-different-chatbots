# Module 10 - Advanced Ocean & Water Rendering

Branch: `graphics/module-10-water` (started from `main` at `f77fd26`).
All ocean rendering lives in `src/game/render/water/`; the old `src/game/render/water.js` is now a thin
compatibility wrapper around it. No other water system exists in the game.

## Module layout

| File | Responsibility |
|---|---|
| `waves.js` | Gerstner wave set (8 primary + 4 detail waves), wind direction, storm scaling (`waveParameters`), shallow-water damping, CPU surface sampler used by gameplay/tests. |
| `geometry.js` | One camera-centred radial mesh with dense near rings and wide far rings; horizon stays closed. |
| `quality.js` | `low` / `medium` / `high` tiers (mesh density, pass resolution, pass cadence, detail). |
| `seabed.js` | 1024^2 HalfFloat seabed height texture derived from the world terrain function `xT`, with extra refinement in the water band; used for depth, colour and shoreline effects. |
| `foam.js` | Foam emitters (pier pilings, deck edges), nearest-16 packing per frame. |
| `reflection.js` | Planar reflection: mirrored camera, oblique near plane, HDR target, texture matrix. |
| `refraction.js` | Scene colour + depth texture rendered without the ocean, for depth-aware refraction. |
| `shaders.js` | GLSL vertex/fragment shaders built from the wave constants. |
| `ocean.js` | `Ocean` class: uniforms, per-frame update, off-screen passes, quality switching, diagnostics. |
| `index.js` | Public exports (`Ocean`, `TA`, `EA`, helpers). |

## Rendering pipeline

1. `ocean.update(camera, fog, { dt, rain, quality, overcast, flash })` advances wave time, weather sea
   state, fog, camera-centred mesh snapping and foam emitters. Sky uniforms (`uSunDir`, `uZenith`,
   `uHorizon`, `uSunColor`, `uNight`, ...) are shared with the existing sky by reference.
2. `ocean.prepare(renderer, scene, camera)` renders the off-screen passes:
   - **Planar reflection**: mirrored camera below the sea plane, oblique near plane clips below-surface
     geometry, ocean mesh hidden, half-float HDR target, shadows are not re-rendered.
   - **Refraction**: main camera, ocean mesh hidden, HDR colour + depth texture.
3. The ocean mesh blends in the main scene (`transparent`, alpha-blended premultiplied output,
   `depthWrite: false`, `renderOrder = -1`), then the game's existing bloom/tonemapping/colour-space
   output runs unchanged.

## Shading features

- **Waves**: 8 overlapping Gerstner waves with amplitude, wavelength, steepness, direction and phase
  variation; 4 short detail waves add small-scale facets; choppiness and amplitude grow with storm/rain;
  waves flatten smoothly in shallow water and never exceed a bounded crest compression. Normals are
  analytic from the Gerstner derivatives, with a derivative-based roughness term.
- **Fresnel & specular**: Schlick Fresnel from the wave normal and view vector; broad sun glitter lobe
  scaled with weather roughness and distance, kept alive at low sun elevations so sunsets get a sun
  path; separate moon glint at night; sun/sky radiance sampled through the shared sky uniforms
  (`skyRadiance`) with lightning flash support.
- **Reflection**: planar reflection texture sampled through the mirror camera texture matrix, distorted
  by the wave normal; analytic sky reflection is always added; without a reflection pass (`low`) the
  sky-only reflection takes over. Reflection strength follows Fresnel and grazing distance.
- **Refraction**: wave-normal distortion of the refracted scene colour; scene depth is linearised and
  compared with the water surface depth, rejecting samples that land on geometry in front of the water
  (piers, posts, shore) so no dry pixels leak into the water. Falls back to pure water colour without a
  refraction pass.
- **Depth-dependent water**: seabed depth from the texture drives absorption (red first, then green),
  shallow turquoise to deep blue scattering, subsurface tint on wave crests facing the sun, sand
  visibility in the shallows and a smooth waterline alpha so the shore edge is soft.
- **Shoreline**: swash foam band at the moving waterline, rolling breaker bands that travel shoreward in
  the surf zone, weather-driven whitecaps on compressed crests, foam rings around pier pilings/edges
  from the 16 nearest emitters, rain-drop ring ripples and foam.
- **Weather & day/night**: rain/storm raises wave scale, choppiness, whitecaps and roughness and lowers
  specular sharpness; overcast dims the sun; night darkens water, keeps city/sky reflection and adds
  moon glint; lightning flash brightens the water via `uFlash`; scene fog colour/density is applied.
- **Robustness**: every `pow` base is guarded with `max`/`clamp`, divisions are guarded, NaN/negative
  colours are sanitised, and outputs are clamped before tonemapping.

## Quality tiers

| Tier | Mesh triangles | Reflection | Refraction | Notes |
|---|---|---|---|---|
| `low` | 25,728 | off | off | 192 segments, detail 0.55, analytic sky reflection only, no extra passes. |
| `medium` | 45,056 | 40% (max 960 px) | 34% (max 800 px) | 256 segments, detail 0.8; after the first frame the two passes alternate (one extra scene pass per frame). |
| `high` | 96,000 (48,384 verts) | 50% (max 1280 px) | 50% (max 1024 px) | 384 segments, detail 1; both passes every frame. |

Shadow maps are not re-rendered in the reflection/refraction passes. The tier follows the game's existing
quality setting through `ocean.setQuality(quality)`.

## Integration

- `src/game/world/buildWorld.js`: `new TA(e, n, { foamSources: createPierFoamSources() })` (legacy export
  name kept so the rest of the game is unchanged).
- `src/game/game/Game.js`: per-frame `ocean.update(...)`, `ocean.prepare(...)` before
  `this.renderer.render()`, `ocean.setQuality(...)` in settings, `window.bayside.water()` diagnostics and
  `window.bayside.renderOnce()` for single-frame headless checks (`?debug`).
- `src/game/render/water.js` still exports `TA`, `EA = 0.04` and `bA` (used by vehicle physics).

## Verification (2026-12-30)

- `npm test`: 27/27 pass (16 existing + 11 water tests in `tests/water.test.mjs`).
- `npm run typecheck`: exit 0.
- `npm run build`: succeeds (Game chunk ~2.59 MB, gzip ~960 kB).
- `tools/smoke-water.cjs` (Playwright Chromium headless, SwiftShader, 1152x648, built `dist/`):
  9 scenarios - day overview, pier/shore, sunset, night Vice Coast, rain storm, low/medium/high quality,
  gameplay chase with driving (64.4 km/h) - all rendered with `gl.getError() === 0`, reflection and
  refraction active on medium/high and disabled on low, no console or page errors.
- One-time seabed texture build measured ~0.34 s in Node.

## Known limitations

- Frame rate and frame times are not measured on a real GPU (the test environment only has software
  WebGL). On `high` the scene is rendered three times per frame (reflection, refraction, main), at half
  resolution for the two auxiliary passes; `medium` halves the extra passes per frame; `low` adds none
  but keeps a dense-enough mesh for desktop use. Very weak GPUs should use `medium` or `low`.
- Water physics is still driven by the game's existing ocean/vehicle code; `Ocean.heightAt` is available
  for CPU wave queries but the vehicle buoyancy was not changed.
- The Vercel preview requires Vercel credentials that are not present in the workspace; see the final
  hand-off message.
