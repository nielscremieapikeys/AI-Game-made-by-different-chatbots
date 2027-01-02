# Advanced shadows (Graphics Module 4)

**Status (2027-01-02): implemented and merged into `main` (revision 0.9.2).** Originally built on `graphics/aaa-development` from base `69eb30f`; consolidated `main` passes 217/217 tests and the production build.
Code: `src/game/render/shadowModel.js` (new, pure JS), `cascadeShadow.js` (new), `shadows.js` (new),
`contactShadows.js` (new), `dayNight.js`, `postprocessing.js`, `game/Game.js`, `world/viceCity.js`,
`world/buildWorld.js`, `traffic/trafficCars.js`, `game/visualExtras.js`, `ui/menus.js`.

## 1. What the system does

- **Dynamic sun/moon shadows.** The single old directional shadow light is replaced by a Three.js
  r188 `SunLight` cascaded shadow map (CSM). Direction, colour, intensity and shadow strength follow
  the shared sky state from Module 3 on every frame: long shadows at sunrise/sunset, short at noon,
  soft and faint in overcast. At night the key light hands over to the moon and the shadow direction
  follows the moon arc; the sun never casts night shadows.
- **Cascades.** Near the player the closest cascade has full per-cascade texel density; each next
  cascade covers a larger view-frustum slice with a 10% fade band that blends into the next cascade.
  Cascade cameras are fitted to the view frustum in light space and snapped to their texel grid, so
  camera motion does not shimmer or flicker.
- **Filtering.** Medium and high use PCF (`PCFShadowMap`, Vogel disk + interleaved gradient noise in
  Three r188) with a soft kernel radius; low uses `BasicShadowMap` for the fastest path. Bias and
  normal bias are tuned per tier to avoid acne and peter-panning.
- **Contact shadows.** A procedural vehicle decal (soft body outline plus four darker tyre contact
  spots) is a child of every vehicle root: the player car, all traffic cars and the Robotaxi, so it
  follows driving, suspension motion and animations. A single instanced batch per world adds soft
  ground contact AO under Bayside vegetation and Vice Coast buildings, palms, street lamps, café
  furniture and Robotaxi pickup totems. Contact decals stay visible at night and in rain where
  ambient occlusion keeps objects grounded.
- **World shadows.** Buildings, foliage, traffic vehicles, Robotaxi, the player car, pedestrians,
  traffic signals, street furniture and the garage door keep their existing `castShadow` flags and
  now render through the cascaded system. Terrain and roads receive shadows. Streaming terrain cells
  reuse the shared terrain material, so new cells immediately shadow correctly. Reflections/reality
  capture passes temporarily disable the global shadow pass as before; the shadow system keeps its
  own per-frame cadence.
- **Quality presets.** `low`, `medium` and `high` differ in active cascade count, per-cascade map
  resolution, shadow distance, filter, PCF radius and update frequency (see table).

## 2. Technical approach

### 2.1 Data flow

```
skyModel.js (Module 3)
  evaluateSky(state, ...)  -> sun/moon direction, lightColor, lightIntensity, useMoon, overcast, daylight
DayNightSky.update()
  -> sky.uniforms, hemisphere light, fog, PMREM
  -> ShadowSystem.update(dt, camera, focus, state)
       -> SunLight.position = shadowLightDirection(state) * 100   (Three SunLight has no target)
       -> SunLight.color / intensity = state light
       -> shadow.intensity = shadowIntensityFor(state)            (0 by day/night hand-over)
       -> shadow.needsUpdate per frame cadence / dirty jump
       -> setContactShadowStrength(preset.contactOpacity * contactShadowStrength(state))
Game.applySettings(quality)
  -> sky.setQuality(quality) -> ShadowSystem.setQuality(quality)
       -> CascadeShadow.configure(preset): cascades, mapSize, shadowDistance, radius, bias
       -> renderer.shadowMap.type = preset.filter === 'basic' ? BasicShadowMap : PCFShadowMap
shadows.js module load
  -> ShaderChunk.shadowmap_pars_fragment: '#define SUN_LIGHT_CASCADES 2' -> MAX_CASCADES = 3
```

### 2.2 Cascades and shader slot layout

Three r188 core already implements SunLight cascaded shadow sampling, but its shader chunk hard-codes
`SUN_LIGHT_CASCADES 2`. `shadows.js` expands that constant to `MAX_CASCADES = 3` once before any
material compiles. The cascade atlas therefore always has three slots, so a quality switch never
recompiles every material for a different cascade count.

- `CascadeShadow` (`cascadeShadow.js`, adapted from Three r188 `SunLightShadow`, MIT) supplies
  `MAX_CASCADES` viewport entries to `WebGLLights` and `WebGLShadowMap`.
- Active cascades (1/2/3 depending on preset) get real frustum-fit orthographic cameras on layer 0,
  practical split ranges from `computeCascadeRanges()` and texel-snapped projection bounds.
- Unused slots for low/medium get unreachable cascade ranges (`1e9`), identity matrices and a
  projection tiny enough that no scene geometry intersects it. They consume an atlas tile but no
  shader variant and no visible draws.
- Practical splits: `uniform = near + (far-near) * i/n`, `log = near * (far/near)^(i/n)`, mixed by
  the preset's `cascadeLambda`. Each cascade fades over its last 10% into the next cascade's result.
- Shadow distance is clamped to `min(preset.shadowDistance, viewCamera.far, CascadeShadow.camera.far)`.

### 2.3 Quality presets

| Setting | low | medium | high |
|---|---|---|---|
| Active cascades | 1 | 2 | 3 |
| Cascade map size (per cascade) | 1024 | 1280 | 1536 |
| Atlas size (3 fixed slots) | 3072×1024 | 3840×1280 | 4608×1536 |
| Depth atlas memory (32-bit) | 12.6 MB | 19.7 MB | 28.3 MB |
| Shadow distance | 65 m | 115 m | 180 m |
| Filter | `BasicShadowMap` | `PCFShadowMap` | `PCFShadowMap` |
| PCF radius (`shadow.radius`) | 1 | 2.5 | 4 |
| Bias / normal bias | -0.0006 / 0.055 | -0.0004 / 0.045 | -0.0003 / 0.04 |
| Shadow map update interval | every 3 frames | every 2 frames | every frame |
| Contact decal opacity | 0.42 | 0.46 | 0.50 |

WebGLShadowMap shrinks the atlas automatically when `mapSize × 3` exceeds the GPU max texture size.

### 2.4 Update policy and stability

- `shadow.autoUpdate = false`; `shadow.needsUpdate` is set only when `shadowUpdateDue()` allows it.
- Dirty events bypass the cadence: first frame, quality change, a large sun/moon direction jump
  (debug time key), and returning from a skipped (zero-light) interval.
- When `shadow.intensity <= 0.001` the shadow-map pass is skipped (`skippedFrames` increments) while
  the light and shader layout stay alive, so no program recompiles happen.
- Cascade cameras are texel-snapped in light space (`Math.round(center / texel) * texel`), so a
  moving camera or a steady sun renders a stable shadow map without shimmer. Repeated updates with
  identical inputs are bit-identical (tested).
- Shadow strength: `sunIntensity / 2.4` by day (fades near the horizon and in overcast), `0.7 *
  moonIntensity` at night. Overcast at noon drops shadow intensity below 0.6.
- `weather.reflect()` and `realityView.shot()` set `renderer.shadowMap.autoUpdate = false` for their
  extra render; the global shadow pass is skipped there and the pending `needsUpdate` remains for
  the main render.

### 2.5 Contact shadows

`contactShadows.js` generates two deterministic linear RGBA `DataTexture`s in pure JS (no DOM, no
external assets):

- **Soft radial texture (64×64):** alpha `(1 - smoothstep(0.08, 1, r))^1.7 * 0.62`, black RGB.
  Used for one shared `MeshBasicMaterial` (transparent, `depthWrite: false`, polygon offset -3,
  `toneMapped: false`) on instanced ground batches.
- **Vehicle texture (64×128):** rounded-rectangle body falloff (max alpha 0.34) plus four tyre
  contact ellipses at ±31% width and ±60% length (max alpha 0.7), border faded to zero. Used for a
  single shared material on per-vehicle `PlaneGeometry(width*1.5, length*1.28)` children named
  `vehicleContactShadow` at y = 0.03/0.04. `attachVehicleContactShadow()` is idempotent and is called
  for the player car (`__bsBlob` now delegates to it), every traffic vehicle and the Robotaxi.
  Cloning the player/Robotaxi model for the garage/reality studio preview also clones the decal, so
  those views stay grounded.
- **Ground batches:** `addContactDecalBatch(parent, items)` creates one `InstancedMesh` per world:
  - Bayside (`buildWorld.js`): palm trunks, oak trunks, pines, bushes and rocks, radius scaled by
    placement scale (clamped 0.5–5 m), one `baysideContactAO` batch.
  - Vice Coast (`viceCity.js`): building footprint halos (`width*1.16 × depth*1.16`), palms, street
    lamps, café chairs/tables/benches/umbrellas, and Robotaxi pickup totems, one `viceContactAO`
    batch. `cityDiagnostics().contactDecalCount` reports the placement count.
- Strength (`setContactShadowStrength`) is `preset.contactOpacity * contactShadowStrength(state)`,
  where `contactShadowStrength` ranges from 0.68 at night to 1.0 in full daylight.

## 3. Integration points and module boundaries

- **Module 3 (HDRI sky):** `DayNightSky` owns the `ShadowSystem`; `this.sun` points at the CSM
  `SunLight`. Sun/moon direction, colour, intensity and overcast come from `skyModel.evaluateSky`.
  The sky shader is unchanged. `sky.diagnostics()` adds `shadowCascades` and a nested `shadows`
  object; `window.bayside.shadowDiagnostics()` exposes it directly in `?debug`.
- **Module 1 (god rays):** the in-dome sun shafts in `postprocessing.js` are untouched; they read
  `uSunDir`, `uCloud`, etc. No shadow resources conflict.
- **Module 2 (reflections):** only analysis exists in `docs/graphics/REFLECTIONS.md`. The weather
  planar mirror keeps its own pass and shadow-pass suppression; the new system is compatible with
  a future local probe/SSR pass because it does not add global shader overrides beyond the fixed
  cascade slot count.
- **Vehicles and physics:** no physics changes. Contact decals are visual children only.
- **Garage and preview scenes:** `carPicture()`, `RealityView.refreshStudio()` and the
  `garageUi` preview keep their own studio directional lights (no shadow casters), so the SunLight
  path only runs in the main world scene; cloned models carry their contact decals.
- **Weather/night:** rain/overcast lowers shadow intensity and thickens fog through the sky state;
  at night shadow direction switches to the moon and shadow intensity becomes subtle.
- **Menus:** graphics quality labels now read "Low (fast shadows)", "Medium (cascaded shadows)" and
  "High (full shadows and bloom)".
- **Existing tests updated:** `tests/sky-lighting.test.mjs` now expects `shadowMap.type = 1` (PCF,
  because `PCFSoftShadowMap` is deprecated since r186) and checks the `ShadowSystem` wiring instead
  of `this.sun.shadow.radius = 3`; `tests/sky-atmosphere.test.mjs` expects shadow sizes
  1024/1280/1536; `tools/smoke-cybercab.cjs` verifies the new presets, night moon direction and
  contact decal counts.

## 4. Performance notes

- One shadow-map pass per active update; low updates every 3 frames, medium every 2, high every
  frame. Zero-light intervals skip the pass entirely. Shadows are not rendered during weather mirror
  or reality-view captures.
- No per-material shader patching and no shader recompiles when changing cascade count or map size:
  the cascade array is fixed at 3 slots and the atlas is recreated per preset. Changing the filter
  family (low ↔ medium/high) toggles `renderer.shadowMap.type`, which Three handles with its normal
  material update.
- Contact shadows add one instanced mesh per world (Bayside foliage, Vice Coast objects) and one
  plane child per vehicle; textures are two small procedural data textures (64×64 and 64×128).
- **Not measured:** real-GPU frame time or profiling. The software WebGL smoke run (SwiftShader) is
  not representative of GPU frame time. A software-rendering smoke run is reported in
  `CHANGELOG.md` / `CURRENT_STATE.md` with its environment clearly marked.

## 5. Files

| File | Change |
|---|---|
| `src/game/render/shadowModel.js` | New pure model: presets, practical splits, update cadence, sun/moon direction, shadow and contact strength, memory estimate |
| `src/game/render/cascadeShadow.js` | New configurable 3-slot CSM `LightShadow` with frustum fit, fade bands, texel snapping and inactive-slot skipping |
| `src/game/render/shadows.js` | New `ShadowSystem`: SunLight CSM, shader slot expansion, quality presets, frame cadence, diagnostics, dispose |
| `src/game/render/contactShadows.js` | New procedural contact textures, idempotent vehicle decals, instanced ground contact AO batches and diagnostics |
| `src/game/render/dayNight.js` | Owns `ShadowSystem`, drives it from sky state, exposes shadow diagnostics, disposes it |
| `src/game/render/skyModel.js` | `SKY_QUALITY.shadowSize` now mirrors the CSM map sizes (1024 / 1280 / 1536) |
| `src/game/render/postprocessing.js` | `renderer.shadowMap.type = PCFShadowMap` (1) instead of deprecated 2 |
| `src/game/game/Game.js` | Robotaxi contact shadow, `shadowDiagnostics()` debug API |
| `src/game/game/visualExtras.js` | `__bsBlob` delegates to the shared vehicle contact shadow |
| `src/game/traffic/trafficCars.js` | Contact shadow attached to every traffic vehicle |
| `src/game/world/viceCity.js` | Instanced contact AO for buildings, palms, lamps, furniture and totems + diagnostics count |
| `src/game/world/buildWorld.js` | Instanced contact AO for Bayside vegetation |
| `src/game/ui/menus.js` | Updated quality labels |
| `tests/shadows.test.mjs` | New 10-test suite (presets, splits, cadence, light hand-over, CSM fitting/snapping, shader slot patch, ShadowSystem behaviour, contact textures/decals, pipeline wiring) |
| `tests/sky-lighting.test.mjs`, `tests/sky-atmosphere.test.mjs`, `tools/smoke-cybercab.cjs` | Updated shadow expectations and added Module 4 smoke assertions |

## 6. Verification

- Current consolidated `main` (2027-01-02, `1ed2fbe`): `npm test` **217/217 passed** and `npm run build`
  **passed**. The detailed counts and smoke run below are the historical verification on the original
  branch before consolidation.
- `npm test`: **105/105 passed** (95 existing + 10 new tests in `tests/shadows.test.mjs`).
- `npm run build`: passed (76 modules).
- Headless Chromium smoke (`SMOKE_SCRIPT=tools/smoke-cybercab.cjs`, built `dist/`, Chrome Headless Shell 145, **SwiftShader software WebGL**, 320×180 viewport, 249 s wall time): passed with `ready: true` and `errors: []`. Module 4 assertions verified the low/medium/high presets (cascade count 1/2/3, map size 1024/1280/1536, distance 65/115/180 m, update cadence 3/2/1 frames, filter basic/pcf, renderer shadow-map type 0/1), contact decals (player + Robotaxi vehicle instances, ground instances and at least two world batches), midday `lightSource: 'sun'`, and night `lightSource: 'moon'` with the shadow direction dot > 0.99 against the moon and < -0.5 against the sun. The existing sky, weather, garage, traffic and quality checks also passed. The 249 s is a software-rendering suite time, not a GPU frame time.
- Not verified: real-GPU visual review, real-GPU frame time, and a screenshot comparison of shadow edges/cascades on hardware. VIS-001 remains IN PROGRESS until a real-GPU review is performed.
