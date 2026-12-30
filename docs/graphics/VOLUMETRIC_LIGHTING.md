# Volumetric lighting & fog (Graphics Module 7)

**Status (2026-12-30):** implemented on branch `graphics/module-7-volumetrics`.
Base: `5652940` (Module 6). New code: `src/game/render/volumeModel.js`, `src/game/render/volumeFog.js`,
`tests/volume-fog.test.mjs`. Shared hook-ups: `src/game/render/postprocessing.js`, `src/game/game/Game.js`.

## 1. What the system does

- **Depth-aware volumetric fog.** A new post-chain pass (`VolumeFogPass`) ray marches over the
  scene depth buffer. It integrates an optical depth with a Beer-Lambert style density field and
  writes a mist color plus a fog amount into the composite, so the scene is blended toward the
  horizon color and fog color only beyond the horizon fade.
- **Natural horizon transition.** `horizonMask` ramps mist in over the last 45% of the march, so
  distant sky and ground are untouched and there is no hard edge.
- **Depth awareness.** The pass first finds the first scene hit along each view ray
  (`tHit`), so mist only appears in the space between buildings and does not fog through
  geometry.
- **Local volumes.** `VOLUME_DEFINITIONS` (city canyon, harbor, tunnel boxes) add local density
  through `volumeDensityAt`; they create mist in specific places without fogging the whole city.
- **Variable density.** Density grows with distance (`mix(base, max, t/maxDistance)`) and increases
  with rain (`* (1 + rain * 0.5)`).
- **Volumetric lighting.** Light scattering is added around the sun and practical lights: when a
  light direction is in the view hemisphere the light contributes to the fog image
  (`uLightDir`, `uLightColor`, `uLightIntensity`), and night reduces the light contribution.
- **Day/night and weather integration.** `Game.js` pushes the sky fog, horizon, sun, night and
  weather (rain) state into the pass every frame via `volumeFog.setEnvironment(...)`.
- **Existing systems stay untouched.** Module 1 god rays/sun shafts (dome shader), Module 2
  (analysis-only), Module 3 sky/PMREM, Module 4 shadows, Module 5 GTAO and Module 6 PBR run
  unchanged. The new pass is inserted into the existing composer chain only.

## 2. Techniques chosen and rejected

Chosen (fits the existing WebGL pipeline and GPU budget):

- **Screen-space ray marching (SSVF-like)** over the scene depth buffer. Reuses the scene color and
  depth already produced by the scene pass, needs no new geometry pass, no 3D texture and no
  temporal reprojection.
- **Depth-aware optical depth integration** (transmittance `exp(-opticalDepth)`) with blue-noise
  style hash jitter per step, so banding is reduced.
- **Horizon fade** so mist appears gradually from the horizon instead of a hard edge.
- **Local volume density** from world-space box tests (no extra render targets).

Rejected:

- **Froxel-based volumetric fog:** needs a full 3D render target and per-volume ray marching; too
  heavy for this codebase and not needed for the requested look.
- **Temporal reprojection:** would introduce ghosting/flicker with this simple pass chain.
- **Bilateral filtering:** cost is not justified by the current look; the sample budget is already
  quality tiered.

## 3. Architecture and data flow

```text
Game frame (Game.js)
  sky.update(...) -> scene.fog (density/color), sky uniforms
  renderer.volumeFog?.setEnvironment({ fogDensity, fogColor, horizonColor,
                                        rain, night, time, sunDir, sunColor })
  -> VolumeFogPass.setSettings() updates shader uniforms only (no recompile)

postprocessing.js uO.setQuality(quality)
  -> scene pass (sO) -> AO pass (AmbientOcclusionPass)
  -> VolumeFogPass (new, after AO, before bloom/output)
  -> bloom (high only) -> output pass
  passOrder: scene -> ao -> volume -> (bloom) -> output

VolumeFogPass.render(renderer, writeBuffer, readBuffer)
  -> binds tColor = readBuffer.texture and tDepth = readBuffer.depthTexture
  -> renders the volume image at the preset resolution into a small target
  -> composite blends the volume image over the scene color (mix with vol.a * intensity)
```

The volume image is rendered at the preset resolution scale (low 0.5, medium 0.75, high 1.0) into
two small RGBA targets; the composite upsamples it back to full resolution.

## 4. Quality presets

| tier   | resolutionScale | maxSteps | jitterSamples | maxDistance | filterRadius | intensity | volume resolution (1920x1080) |
| ------ | ---------------- | -------- | ------------- | ----------- | ------------ | --------- | ----------------------------- |
| low    | 0.5              | 4        | 1             | 60          | 0.5          | 0.5       | 960x540                        |
| medium | 0.75             | 8        | 2             | 110         | 1.0          | 0.7       | 1440x810                      |
| high   | 1.0              | 16       | 4             | 170         | 1.5          | 0.9       | 1920x1080                     |

Switching tiers only changes uniforms, so no shader recompilation happens.

## 5. Integration with Modules 1-6

- Module 1 (god rays/sun shafts): untouched; the dome shader keeps producing shafts.
- Module 2 (reflections): untouched; Module 2 remains analysis-only.
- Module 3 (HDRI sky & atmosphere): the volume pass reads the scene fog color/density and the sky
  horizon color; the existing sky/fog system still drives `scene.fog`.
- Module 4 (shadows): untouched; shadow resolution and lighting are not modified.
- Module 5 (GTAO): untouched; the volume pass runs after the AO pass in the chain.
- Module 6 (PBR): untouched; materials are not modified.

## 6. Performance notes

- The volume pass adds exactly one extra render pass (the volume image at half/0.75/full
  resolution scale) with two small RGBA targets.
- Low renders the volume image at half resolution; medium at 0.75; high at full resolution.
- No temporal reprojection and no froxel volume means the pass cost is a bounded number of
  screen-space samples per pixel (maxSteps x jitterSamples, max 64 for high).

## 7. Tests

`tests/volume-fog.test.mjs` covers preset monotonicity, sample counts, resolution and memory
estimates, local volumes, horizon fade, settings snapshot (fog, rain, night, lights), pass
configuration/resize/uniform updates/dispose, and source assertions for the shader and the
post-chain wiring.

## 8. Remaining limitations

- No temporal reprojection (no ghosting control yet).
- No froxel volume data; local volumes are box tests.
- Light shafts through geometry openings are approximated by light-cone scattering in the fog;
  the Module 1 god rays remain the primary shaft system.
- Verification so far is Node unit tests plus a Vite build (no WebGL context available here).
  The headless Chromium used by the browser smoke cannot start in this environment (missing
  system library `libglib-2.0.so.0`), so the smoke and shader-compilation check were not executed;
  real-GPU frame time and visual review still need a hardware check.
