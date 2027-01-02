# Advanced ambient occlusion (Graphics Module 5)

**Status (2027-01-02): implemented and merged into `main` (revision 0.9.2).** Originally built on `graphics/aaa-development` from base `85b7203` (Module 4); consolidated `main` passes 213/213 tests and the production build. **Update:** the horizon initialisation bug found during the black-square investigation was fixed on `main` in commit `2871720` (`vec2 cosH = vec2(cosH0, -cosH0)`); see `BLACK_SQUARE_ARTIFACTS_INVESTIGATION.md`.
Code: `src/game/render/aoModel.js` (new, pure JS), `src/game/render/ambientOcclusion.js` (new),
`src/game/render/postprocessing.js`, `src/game/game/visualExtras.js`, `src/game/game/Game.js`,
`src/game/ui/menus.js`.

## 1. Technique choice

The project already had a small depth-only AO hack inside `__bsGfx()` in `visualExtras.js`: it rendered
a half-resolution 16-tap horizon estimate with a normal guessed from depth, then multiplied it into the
**output** shader after bloom, only on the `high` tier. It had no normal pass, no edge-aware
reconstruction, no thickness control and no preset; low/medium had no AO at all.

That code is replaced by a project **GTAO (Ground Truth Ambient Occlusion)** pass:

- Horizon-based slice integration (Activision GTAO, Eq. 7) with the normal projected into each slice
  and a closed-form cosine-weighted integral. This gives correct contact darkening in corners, creases
  and where walls meet floors without flattening lit surfaces.
- **Quadratic ray stepping** (`t²`) marches samples toward the radius boundary, so near-field contacts
  get more samples than distant ones. The three.js r188 TSL `GTAONode` uses the same model.
- **Depth-derived normals** with best-neighbour reconstruction on each axis: no extra geometry/normal
  render pass, and silhouettes do not blend foreground and background depth into false slopes.
- **Thickness rejection** (`abs(delta.z) < thickness`) stops thin foreground objects from producing
  dark halos on the background behind them.
- **Depth-aware bilateral denoise** (8-tap rotated Poisson spiral, depth-edge weight) removes the
  stochastic rotation noise.
- **Depth-aware bilinear upsampling** in the composite: each of the four AO texels is weighted by how
  closely its scene depth matches the full-resolution centre depth. Low/medium AO therefore stay sharp
  at geometry edges instead of bleeding across them.
- **Distance fade** (`maxDistance`) returns AO to 1 for far geometry, preventing far-field shimmer and
  over-darkening.
- **Subtle blend**: `ao = mix(1.0, ao, intensity * farFade)` and final colour `= scene * ao`. The
  scene is never uniformly darkened; only locally occluded pixels lose indirect light. Sky pixels
  (depth at far plane) and objects beyond `maxDistance` are untouched.

SSAO and HBAO-style alternatives were rejected: plain SSAO has more noise and less accurate contact
darkening, and Three.js r188 has no WebGL `GTAOPass` (only the WebGPU/TSL `GTAONode`), so the pass is
implemented directly against the existing `WebGLRenderer` and `EffectComposer`.

## 2. What is implemented

### 2.1 Render order

```
scene pass (HalfFloat target, MSAA 2 low / 4 medium+high, depthTexture on both ping-pong targets)
  -> AmbientOcclusionPass (GTAO + denoise + multiply into next buffer; swaps buffers)
  -> UnrealBloomPass (high only)
  -> OutputPass (tone mapping, sRGB, dither, grade patch) -> screen
```

AO runs **before bloom and output/tone mapping**, so bloom and tone mapping see the occluded scene.
It is present on low, medium and high. Low/medium now use the composer as well (previously they
rendered straight to the canvas) because AO needs a depth texture and a post chain.

`__bsGfx()` in `visualExtras.js` no longer adds an AO pass or uniforms. It only appends the existing
contrast, saturation and vignette grade to the output shader (idempotent via the `BAYSIDE_OUTPUT_GRADE`
marker). `EffectComposer.dispose()` now disposes every pass and both scene depth textures, so quality
switches and teardown do not leak render targets or materials.

### 2.2 AO pass internals

`AmbientOcclusionPass` (`ambientOcclusion.js`) owns:

- Two ping-pong RGBA16F targets at the AO resolution (no depth buffer, nearest filtering).
- Three full-screen `ShaderMaterial`s: `GTAOShader`, `GTAODenoise`, `GTAOComposite`, plus a bypass copy
  material used only if a scene depth texture is missing.
- A private full-screen triangle geometry and orthographic camera (no shared addon geometry).
- Per-frame camera uniforms: projection, inverted projection (preallocated matrix, no per-frame
  allocation), near/far. Each rendered frame increments `frame` and `renders`.

AO resolution is derived from the full drawing buffer (already includes pixel ratio):
`floor(width * resolutionScale)` with a minimum of one texel. `setSize()` resizes both targets and all
texel/resolution uniforms; `dispose()` releases both targets, all four materials and the geometry.

The shaders are compiled once per material. Quality tiers change only uniforms (`uDirections`,
`uSteps`, `uRadius`, `uThickness`, `uScale`, `uIntensity`, `uDenoiseRadius`, `uMaxDistance`,
`uDepthTolerance`); the loops have fixed compile-time bounds (`AO_MAX_DIRECTIONS = 4`,
`AO_MAX_STEPS = 6`) with uniform-driven `break`, so changing quality does not recompile the AO shader.
Quality switching still rebuilds the composer (one-time allocation, matching the existing bloom/render
target design).

### 2.3 Quality presets

| Setting | low | medium | high |
|---|---|---|---|
| AO resolution scale | 0.5 (half) | 0.75 | 1.0 (full) |
| Slice directions × steps | 2 × 4 | 3 × 5 | 4 × 6 |
| Ray samples (both sides per step) | 8 | 15 | 24 |
| World radius | 0.55 m | 0.85 m | 1.2 m |
| Depth thickness | 1.0 m | 1.6 m | 2.2 m |
| Intensity blend | 0.65 | 0.8 | 0.9 |
| AO pow scale | 0.9 | 1.0 | 1.1 |
| Denoise passes / radius | 1 / 1.0 texel | 1 / 1.15 texel | 2 / 1.3 texels |
| Distance fade start–end | 42–70 m | 66–110 m | 90–150 m |
| Depth bias / edge tolerance | 0.0005 / 40 | 0.0005 / 40 | 0.0005 / 40 |
| Scene MSAA (composer target) | 2 | 4 | 4 |
| Bloom | off | off | on |
| Post pass order | scene → ao → output | scene → ao → output | scene → ao → bloom → output |
| AO memory (1920×1080, 2×RGBA16F) | 8.3 MB | 18.7 MB | 33.2 MB |

When Module 1 god rays are enabled, the medium/high order is `scene -> godRays -> ao -> output` (high also inserts `bloom` before `output`); low remains `scene -> ao -> output`. The gameplay smoke asserts this cross-module order.

Low keeps GPU load minimal (half-res, 8 samples, 1 denoise pass); high adds full resolution, 24
samples, a larger radius and a second denoise pass for the cleanest contact detail.

### 2.4 Update policy and stability

- AO is recomputed every rendered frame. The world (traffic, vehicles, pedestrians, clouds, water,
  weather particles) and player camera move continuously, so caching AO on unchanged camera matrices
  would leave stale occlusion; there is no safe static-frame skip in the normal gameplay path.
- Spatial kernel rotation and step jitter come from interleaved gradient noise. There is no temporal
  rotation, so there is no TAA ghosting; the depth-aware bilateral denoise removes the sparkle.
- Depth bias nudges the shaded point toward the camera proportionally to view depth (XeGTAO-style) to
  avoid self-occlusion on grazing surfaces. Thickness rejection and depth-aware upsampling avoid
  halos around thin geometry and at silhouettes.
- The AO composite multiplies only the scene colour buffer. It never touches the PMREM environment
  target (the sky is rendered separately into `envTarget`), the weather planar mirror target, contact
  shadow decals/textures, or the shadow atlas. Transparent materials (glass, contact decals, rain) are
  already blended into the scene colour when AO runs; they receive only subtle local darkening and
  emissive/neon surfaces are not specially excluded. Sky pixels are skipped, so atmospheric gradients
  keep their exact values.

## 3. Integration with existing graphics

- **Module 1 (god rays / sun shafts):** the in-dome sun shafts in `postprocessing.js` are untouched.
  They are part of the sky dome (scene pass) and AO skips far-plane sky pixels, so shafts are not
  darkened. No AO uniform or resource conflicts with them.
- **Module 2 (reflections):** merged into `main`; see `docs/graphics/REFLECTIONS.md`. Its history
  pass sits right after the scene pass and ahead of GTAO, and reflections are composited inside the
  material shaders, so AO also darkens wet reflections. The road mirror and probe render into their own
  targets; the pass order `scene → ao → bloom → output` in `uO.setQuality()` remains the insertion point.
- **Module 3 (HDRI sky & atmosphere):** the sky dome, clouds, moon/stars, fog and lightning live in
  the scene pass. AO reads scene depth, so the sky dome (at the far plane) returns 1.0 and fogged
  distant geometry fades out by `maxDistance`. PMREM environment lighting is unchanged, so materials
  keep their colour response; AO only modulates the final screen-space scene colour.
- **Module 4 (advanced shadows):** cascaded sun/moon shadows, PCF and world shadows are in the scene
  pass and unaffected. Contact-shadow decals stay in place (their materials are untouched). AO adds
  geometric contact darkening on top of the shadow maps; it does not replace or dim the shadow pass,
  and the shadow-map cadence and diagnostics are unchanged.
- **Bloom / postprocessing:** AO now runs before bloom so highlights bloom from the occluded image.
  Tone mapping, sRGB transfer, dither and the existing grade remain in the output pass.
- **Scenes:** all gameplay views rendered through the main renderer are covered, including Bayside
  and Vice Coast streets, buildings, vegetation, vehicles, interiors and the garage preview (the
  garage panel previews a `CarVisual` placed in the main world scene). The two tiny auxiliary phone
  captures (`RealityView.refreshFeed/refreshStudio` and `Game.carPicture()`) call
  `WebGLRenderer.render()` directly into the canvas to draw a scissored thumbnail; they bypass the
  main post chain and therefore do not receive screen-space GTAO. They keep their contact-shadow
  decals. This avoids allocating a second post chain every thumbnail frame.
- **Menus:** labels now read "Low (fast shadows) · light AO", "Medium (cascaded shadows) · AO" and
  "High (full shadows and bloom) · full AO"; the previous text remains as a prefix.
- **Debug API:** `window.bayside.aoDiagnostics()` returns the AO config/state; `skyDiagnostics().ao`
  embeds the same object; `window.bayside.renderFrame()` renders one frame synchronously (used by the
  smoke test to compile/execute each tier's AO pass).

## 4. Performance notes

- Passes per frame: scene + AO compute + 1–2 denoise + composite + (high only) bloom + output. No
  geometry/normal prepass; normals are reconstructed from depth. Low AO is half-resolution with 8 ray
  samples and one denoise; high is full-resolution with 24 samples and two denoise passes.
- Uniform-driven loops mean no shader recompiles when changing quality. The composer is rebuilt on a
  tier change; old passes and depth targets are disposed.
- **Not measured:** real-GPU frame time or profiling. SwiftShader software rendering in the headless
  smoke is not representative of GPU frame time. AO target memory estimates are calculated (two
  RGBA16F targets at the tier resolution), not measured GPU allocations.

## 5. Files

| File | Change |
|---|---|
| `src/game/render/aoModel.js` | New pure model: quality presets, max loop bounds, target resolution, memory estimate, depth-edge weight helpers |
| `src/game/render/ambientOcclusion.js` | New `AmbientOcclusionPass`: GTAO shader, depth-aware denoise, depth-aware upsample/composite, resize, uniforms, diagnostics, dispose |
| `src/game/render/postprocessing.js` | Composer for all tiers; AO pass after scene and before bloom/output; depth textures on both ping-pong targets; dispose passes/depth textures; `aoDiagnostics()`; `renderFrame`-supporting debug API lives in `Game.js` |
| `src/game/game/visualExtras.js` | Removed the old half-res AO hook and AO uniforms; `__bsGfx()` now only patches the output grade |
| `src/game/game/Game.js` | `aoDiagnostics()`, `renderFrame()`, `skyDiagnostics().ao` |
| `src/game/ui/menus.js` | Quality labels mention AO while keeping the existing prefixes |
| `tests/ambient-occlusion.test.mjs` | New 5-test suite: presets/sample/memory rules, edge weights, pass configuration/resize/dispose, shader content, post-chain wiring |
| `tools/smoke-cybercab.cjs` | Renders a frame per tier and asserts low/medium/high AO settings, pass order, resolution scaling, memory scaling and executed renders |

## 6. Verification

- Current consolidated `main` (2027-01-02, `cdf9587`): `npm test` **213/213 passed** and `npm run build`
  **passed**, including the GTAO horizon fix. The detailed counts and smoke run below are the historical
  verification on the original branch before consolidation; real-GPU review remains open.
- `npm test`: **110/110 passed** (105 existing + 5 new tests in `tests/ambient-occlusion.test.mjs`).
- `npm run build`: passed (78 modules).
- Headless Chromium smoke (`SMOKE_SCRIPT=tools/smoke-cybercab.cjs`, built `dist/`, Chrome Headless
  Shell 145, **SwiftShader software WebGL**, 320×180 viewport, about 12 minutes wall time): passed
  with `ready: true` and `errors: []`. The script rendered one real frame per tier and asserted:
  low 160×90 target / 8 samples (2×4) / radius 0.55 / 1 denoise pass / `scene → ao → output`;
  medium 240×135 / 15 samples (3×5) / radius 0.85 / `scene → ao → output`; high 320×180 full
  resolution / 24 samples (4×6) / radius 1.2 / 2 denoise passes / `scene → ao → bloom → output`;
  monotonic target resolution and memory; and `renders >= 1` on every tier with no shader compile
  errors or console errors. All existing gameplay, sky, shadow, contact-shadow, garage, interior,
  traffic and quality checks passed. The ~12 minutes is a software-rendering suite time, not a GPU
  frame time.
- Not verified: real-GPU visual quality, before/after screenshots, real-GPU frame time, and visual
  review of AO at Low/Medium/High and at interior/garage viewpoints on hardware. VIS-001 remains IN
  PROGRESS until a real-GPU review is done.
