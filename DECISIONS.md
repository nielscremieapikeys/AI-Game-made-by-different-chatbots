# Architecture and integration decisions

> Historical decisions are kept as written. Branch names in older entries refer to historical GitHub branches; since 2027-01-02 the consolidated line is `main` (see DEC-032).

## DEC-001 – One unified game, not three launchable prototypes

**Date:** 2026-12-29  
**Status:** Approved by owner

All useful gameplay and technical capabilities from the three archive entries are to be integrated into one shared runtime and player experience. Separate source provenance may remain in archives and data records; isolated game silos are not the target.

## DEC-002 – Cybercab ZIPs count as one runtime codebase

**Date:** 2026-12-29  
**Status:** Source-verified

After normalising the leading dist/ path, the Cybercab Fase-3 and v0.54.0 archives have 105 shared files with identical CRC32 values. Fase-3 additionally contains only START_GAME.bat and START_GAME.ps1. Integrate the runtime feature set once; preserve both archive versions as source provenance and packaging variants.

## DEC-003 – Preserve source-specific tuning before normalising runtime data

**Date:** 2026-12-29  
**Status:** Approved

Bayside uses legacy handling fields such as grip, drag, brakeForce, gear ratios and suspension stiffness/travel. Cybercab uses a more detailed chassis/suspension/tyre/steering/powertrain/aero/collision schema. These values must not be treated as interchangeable just because their names appear similar. Keep original values and create explicit adapters.

## DEC-004 – Initial vehicle simulation is a baseline, not the final physics port

**Date:** 2026-12-29  
**Status:** Implemented as an initial step

The current simulator is a deterministic first-pass longitudinal + bicycle model with a fixed-step runner. It supports unified vehicle inputs and a common motion state. It does not yet implement four independent wheel contacts, suspension forces, nonlinear tyre curves, load transfer, drivetrain shift logic, collision impulses, damage, or FSD path tracking. Those source capabilities remain required tasks.

The Cybercab preset adapter maps source torque, friction, steering and aero values into the first motion profile. The Bayside adapter uses a clearly marked provisional conversion because Bayside grip/drag fields do not share the Cybercab physical schema.

## DEC-005 – Fixed-step cadence follows the Cybercab source

**Date:** 2026-12-29  
**Status:** Implemented

Use 120 Hz fixed steps, a 0.1 second maximum accepted frame delta and no more than 12 substeps per rendered frame as the initial simulation clock defaults. These exact values are in the Cybercab bundle. Re-evaluate only with measured stability/performance evidence.

## DEC-006 – Preserve coordinate systems at boundaries

**Date:** 2026-12-29  
**Status:** Open implementation work

Source coordinate conventions differ. The earlier project scaffold uses Y-up and vehicle-local -Z forward. Cybercab's world data says +Z forward, while its GLB model metadata says +X forward, +Y up, +Z right. These should be converted with explicit, named transforms. No unverified global sign flip is allowed.

## DEC-007 – Shared system ownership

**Date:** 2026-12-29  
**Status:** Adopted design principle

- World owns geometry, placements, road topology and infrastructure data.
- Gameplay owns traffic-light state, NPC decisions, missions, taxi tasks and wallet/economy.
- Vehicle simulation owns vehicle dynamics, control state and damage state.
- Garage owns vehicle ownership, installed upgrades, appearance/customisation and repair transactions.
- Rendering owns presentation of world, vehicles, materials, lighting and effects.
- Shared contracts define cross-system communication where required.

A system may expose interfaces to other systems, but two systems should not independently own the same authoritative state.

## DEC-008 - The recovered Bayside runtime is the base of the unified game

**Date:** 2026-12-29
**Status:** Implemented

Bayside is by far the most complete playable source and its bundle keeps property/method names, so it could be converted back into modules (only 63 library symbols to map). Cybercab features are ported into this runtime instead of rebuilding everything from a blockout. World convention stays three.js Y-up, metres. Recovered code stays JavaScript; new, clean systems may be TypeScript.


## DEC-009 – Bound dynamic city street lights to the player vicinity

**Date:** 2026-12-29  
**Status:** Implemented and browser-tested

Streetlamp meshes remain instanced. Real-time point lights are limited to a small local pool (10 for Bayside and 12 for Vice Coast) and reposition to the nearest placed lamps around the current player focus. These lights do not cast shadows. This gives nearby streets real light falloff without creating hundreds of simultaneous dynamic lights. Source lamp placement datasets remain the placement authority.

## DEC-010 – Police siren state belongs to the active police vehicle

**Date:** 2026-12-29  
**Status:** Implemented and browser-tested

The police siren is a player-controlled state available only while driving the Cybercab police interceptor. The audio engine owns playback of the two supplied siren loops; the vehicle visual owns alternating red/blue roof-light emissive state. The J-key toggles the authoritative gameplay state, and replacing the active vehicle resets it.


## DEC-011 – Interior scenes use isolated coordinates with exterior portal entry

**Date:** 2026-12-29  
**Status:** Implemented and browser-tested

The first Vice Coast interiors (hotel lobby, nightclub, boutique) are separate rendered/collider scenes in an isolated coordinate region. Exterior portal frames provide entry/exit interaction points. The active player remains in foot mode; room floor/wall colliders constrain the Walker controller. While indoors, terrain streaming and world traffic remain focused on the saved exterior pose. Saves persist the exterior return position so reloading cannot strand the player in an unloaded interior.

## DEC-012 – Source suspension values require an explicit Rapier chassis adapter

**Date:** 2026-12-29  
**Status:** Implemented as a calibrated interim adapter; full source physics port remains open

- Keep the extracted Cybercab source records unchanged on each matching catalogue entry.
- Convert SI spring and damping rates to Rapier's mass-scaled wheel-controller inputs by dividing by chassis mass.
- The active Rapier vehicle is a simplified single-body/raycast approximation, not the original full chassis/tyre simulation. A 1.5 spring-rate scale and a square-root damping scale are therefore applied at the adapter boundary to keep the simplified chassis supported.
- This calibration is deliberately documented and tested separately from the exact source records. It must not be described as a source-faithful four-wheel physics port.
- The full port still needs independent compression/droop behaviour, anti-roll forces, bump stops, load transfer, nonlinear tyre curves, relaxation length, source steering response and powertrain logic.


## DEC-013 – Cybercab Robotaxi stops use source-authored bays and passenger waiting areas

**Date:** 2026-12-29  
**Status:** Implemented and browser-tested for the ten dedicated Robotaxi route-stop records

- The source and runtime both use metre coordinates with +Z forward and +Y up. Convert these stop positions into Vice Coast by applying the shared `VICE.ox` / `VICE.oz` world offset only; do not add an extra rotation.
- Keep the source stop position as the user-facing destination coordinate and prefer its source `bayCenter` as the route planner's vehicle endpoint, falling back to the stop coordinate if the bay cannot be snapped to the lane graph.
- Use the source `passengerWaitArea.center` for Taxi Mode passenger placement when present; legacy destinations keep their existing lane-side fallback.
- Preserve the source bay dimensions, heading, beacon colour, zone type and served-place metadata for future stop rendering and parking behaviour.
- The separate 12 curb pickup/drop-off zones in the broader source data are not interchangeable with these ten route stops and remain a separate integration task.


## DEC-014 – Render Robotaxi pickup totems as one tinted instance batch

**Date:** 2026-12-29  
**Status:** Implemented and browser-tested for all ten dedicated Robotaxi route stops

- Use the existing `cybercab_pickup_totem.glb` rather than a new placeholder or procedural stand-in.
- Place each totem at the source-authored passenger waiting-area centre and apply its source waiting-area rotation.
- Use the source beacon colour as an instance tint.
- Keep the ten totems in an InstancedMesh batch to avoid ten separately managed model trees.
- Future shelter/awning meshes and bay-ground markings remain separate work and must not be inferred from the totem mesh alone.


## DEC-015 – Legal Robotaxi curb zones are distinct from route stops

**Date:** 2026-12-29  
**Status:** Implemented and browser-tested for all twelve source curb pickup/drop-off zones

- Keep the twelve source curb pickup/drop-off zones separate from the ten dedicated Robotaxi route stops. They are different source data structures with different purposes.
- Preserve the source curb and sidewalk polylines, road IDs, headings, lengths and right-hand-traffic metadata. Transform source metres by the shared Vice Coast world offset only.
- Resolve a player's pickup position by projecting onto each legal source curb polyline and interpolating the corresponding sidewalk position. Use the source curb as the vehicle endpoint and the matching sidewalk point for pedestrian waiting.
- Prefer short/dedicated curb pockets when source zones overlap at a comparable distance, so Neon Club and Bayside Diner drop-offs are not absorbed by long continuous curb strips.
- Robotaxi Summon and booking use the nearest source curb within their configured pickup radius; Taxi Mode snaps ordinary passenger offers to a nearby source curb.
- Add the missing Hotel Return Street as a real road with connected endpoint junctions. Do not treat it as a visual-only lane line.
- The twelve source zones are runtime-connected. Physical bay markings and shelter/awning art remain separate visual work.

## DEC-016 – Static JSON.parse datasets remain non-executable during extraction

**Date:** 2026-12-29  
**Status:** Implemented and fixture-tested

- The TypeScript-AST extractor may parse `JSON.parse` only when its sole argument is a static string literal.
- Parse the string with the JSON parser after AST validation; reject dynamic expressions and unsupported call shapes.
- Never evaluate or import the source application bundle. A regression fixture includes an intentional `throw` statement and confirms extraction succeeds without executing the bundle.
- Record the extracted `ob` dataset in the manifest as `curb-pickup-zones.json` with twelve source records.

## DEC-017 – Keep visible clouds and environment-reflection clouds on separate quality paths

**Date:** 2026-12-29  
**Status:** Implemented and browser-tested

The visible player-camera sky uses warped three-octave cloud fields to produce rounded multi-scale cumulus shapes. Environment-map renders use a cheaper single-noise cloud coverage path; the visible cloud path is reserved for the camera where its detail is directly visible. Sun-ray and haze noise also use the inexpensive noise function. Both paths write a shared `cloudCover` value so night-star visibility remains consistent with the rendered cloud layer.

The Vice Coast Art Deco streetlamp GLB's `M_Lamp_Glow` material is cloned at instancing time. The clone retains its original emissive intensity in `userData`, starts at zero emissive intensity and scales with the day/night level. Do not mutate the cached source GLB material: multiple world instances and model consumers share the cached asset.

The implementation and runtime smoke test are verified at commit `fcf24d7b18c719f88f24a77a1374993145e9e7d5`; GitHub Actions run https://github.com/nielscremieapikeys/AI-Game-made-by-different-chatbots/actions/runs/52617550312 passed. Real-GPU visual and performance review remain open.

## DEC-018 – Treat surface roughness maps as linear PBR data and share them by material

**Date:** 2026-12-29  
**Status:** Implemented and browser-tested

The road and asphalt materials reuse the recovered `asphaltRoughness.jpg` map at the same 4×4 repeat as their asphalt normal map. Sidewalk pavers and concrete use deterministic seeded CanvasTextures for broad and fine roughness variation. These are data maps and must remain in Three.js `NoColorSpace`; do not apply sRGB conversion to roughness values. Keep the existing albedo and normal maps and reuse the material-kit instances instead of allocating per-mesh maps.

The implementation and runtime material diagnostics are verified at commit `652b1ac9f9af849da48c32c258610de72fb324da`; GitHub Actions PR run https://github.com/nielscremieapikeys/AI-Game-made-by-different-chatbots/actions/runs/52619912474 passed 72/72 tests, production build and full Chromium smoke. Real-GPU visual and performance review remain open.

## DEC-019 – Terrain uses packed linear multi-channel data map and feathered biome/LOD transitions

**Date:** 2026-12-29  
**Status:** Implemented on `graphics/aaa-development` (Phase 1)

- Replace the 256×256 single-channel terrain detail noise with a 512×512 seamless periodic RGBA `DataTexture` in `NoColorSpace` (`R` = macro fBm, `G` = fine micro-grain, `B` = ridged rock/pebble height, `A` = directional sand wind ripples) with mipmaps and 8× anisotropy.
- Inject triplanar rock strata, sand ripples, capillary wet shoreline band, crushed-gravel road verge, biome-specific roughness (`0.16–0.99`), distance-faded micro-normal perturbation (`mat3(viewMatrix)`), and baked local concavity AO via a per-vertex `aTerrainBiome` attribute.
- Feather `lo`-cell road depression smoothly between 9 m and 25 m instead of dropping 1.4 m abruptly at 20 m, preventing distant trench seams along roads.
- Add subtle bounded coastal berm/dune relief to Vice Beach (`viceHeight`) strictly outside the seawall (`lx > 22`), waterline (`d > 8`), and marina pier approach (`|lz + 30| > 14`).
- Branch `graphics/aaa-development` was created from `origin/integration/cybercab-player-vehicles` (`1351998`, strict descendant of `main` @ `f77fd26`) so all 256 commits from PR #2 remain intact without overwriting `main` or PR #2.

## DEC-020 – HIGH/LOW terrain LOD boundaries conform to the LOW lattice

**Date:** 2026-12-30  
**Status:** Implemented on `graphics/aaa-development` (Phase 1 finalization)

- LOW cells keep the feathered `computeLoRoadDepression` offset and now evaluate it once into padded heights before computing positions, normals, concavity AO, biome colours and wet-shore height. HIGH cells remain undepressed at full resolution in their interior and on HIGH-HIGH borders.
- Use 56 HIGH segments and 14 LOW segments per 200 m cell. Because 56 = 4 × 14, every LOW edge vertex coincides with a HIGH edge vertex and each LOW boundary segment spans exactly four HIGH segments; this removes sub-millimetre kinks that occurred with the old 50/14 split.
- HIGH cells cache their base X/Y/Z, normals, colours and biome attributes. Each HIGH side facing a LOW cell copies sampled LOW boundary positions (including X/Z), normalised normals, colours and biome/AO weights; shared corners follow a LOW source whenever any adjacent or diagonal cell is LOW. Cases without a LOW source restore the cached base values.
- Cell coordinates come from a global lattice so shared X/Z values are bit-identical across HIGH cells. Boundary refresh is triggered from `load()` and `unload()` via a 4-side + 4-corner constraint signature and only touches existing HIGH neighbours; Rapier colliders stay built once from the full-resolution base surface and are not rebuilt on neighbour updates.
- Behaviour tests in `tests/terrain-lod.test.mjs` verify exact coincident vertices, dense edge continuity (position, height, normals, colour, biome/AO), road distances 0–40+ m, hillside heights, Vice Beach wet shoreline, load/unload switching, collider counts and streaming across Bayside and Vice Coast.


## DEC-021 – LOD-specific roadbed clearance and 56/28 terrain lattice

**Date:** 2026-12-30  
**Status:** Implemented on `graphics/aaa-development` (Phase 1 terrain final polish)

- Supersede the fixed 1.4 m LOW depression from DEC-020. Measured raw LOW road overlap was 1.21 m at 14 LOW segments and 0.55 m at 28 LOW segments; HIGH raw overlap peaked at 0.086 m at the East Shore/Causeway junction. A fixed 1.4 m depression was therefore three times larger than needed and produced a 1.4 m HIGH edge-to-interior ramp.
- Use 56 HIGH segments and 28 LOW segments per 200 m cell (56 = 2 × 28). Every LOW edge vertex still coincides with a HIGH edge vertex, now with two HIGH segments per LOW segment.
- Apply `computeRoadbedClearance`: LOW clearance 0.65 m, feathered from full clearance at 9 m to zero at 25 m; HIGH clearance 0.15 m, full within the 6 m carriageway and zero by 9 m so the outer sidewalk edge meets the terrain at grade. Both LODs feed the clearance into padded heights before computing positions, normals, concavity AO, biome colours and wet-shore height. `computeLoRoadDepression` remains as a LOW-only compatibility alias.
- HIGH-LOW edges still copy LOW geometry, normals, colours and biome weights exactly. At a road centre the conformed edge sits 0.65 m below the undepressed road grade while the first HIGH row sits 0.15 m below it, so the interior transition is 0.50 m over 3.57 m. Measured maximum normal angle between a LOW-facing edge and the first HIGH row was 5.14°; the behaviour test caps it at 7°.
- Add `vA.sample(x, z)` to compute terrain height and nearest-road distance in one `near()` query. `heightAt()` and `roadDistance()` delegate to it and are tested for exact equality. Terrain build uses the combined query and reuses pad road distances, reducing init time while supporting the finer LOW lattice.
- Extend `materialDiagnostics()` with measured steps, clearances, per-cell triangle counts, currently rendered triangles and geometry/base-cache bytes. Node CPU measurement with 16 HIGH cells loaded: init 1.17 s, streaming 275 ms, average HIGH load 10.2 ms, 487,648 visible triangles, 22.0 MB. These are not real-GPU frame-time measurements.
- Tests cover all 168 roads for LOW roadbed overlap, the worst HIGH junction, normal smoothness, memory/triangle accounting, shared vertices, load/unload switching, collider counts and Bayside/Vice Coast streaming.

## DEC-022 – HDRI sky: keyframe palette shaped by single scattering with a JS mirror for fog

**Date:** 2026-12-30  
**Status:** Implemented on `graphics/aaa-development` (Graphics Module 3)

- Keep the dynamic sky fully procedural in the existing Three.js dome instead of loading an external HDRI image: nine artist-graded keyframes by sun elevation (`deepNight .. noon`, blue hour included) live in `src/game/render/skyModel.js`; the shared shader library `dO` shapes them with Rayleigh/Henyey-Greenstein Mie single scattering, Kasten-Young air mass, sun-path transmittance and a twilight residual. Day keyframes are stored deep and saturated before ACES, because the output pass compresses and desaturates highlights.
- `skyModel.js` is pure JS (no three.js) so every rule is unit-testable; `evaluateSky` costs ~0.0035 ms per frame. `DayNightSky.update` publishes the state into uniforms, sun/moon/hemisphere lights, `scene.fog` and the PMREM policy; `Game.present` feeds `weather.rain`/`weather.flash` into `sky.overcast`/`sky.flash` and `applySettings` feeds the quality tier. No second day/night cycle exists.
- `skyBaseAt`/`horizonFogColor` mirror the GLSL `skyBase()` exactly and set `scene.fog.color` to the horizon radiance along the camera forward direction, so `FogExp2` materials (PBR, terrain, roads) fade into the visible sky. Fog density stays bounded (clear 2.1e-4..3.4e-4, rain max 9e-4 = ~18% at 500 m) so buildings keep depth in rain.
- Clouds are three independently projected layers (cirrus, warped cumulus with uniform-switched self-shadowing, storm deck during overcast). Coverage `0.34..0.96` maps to one shader threshold `0.78..0.18`; clear weather sits above the mean of the cloud noise so open blue remains between cumulus. PMREM captures call the same material with `uDisc = 0` (two-sample cloud path, no stars/disc, no flash).
- Quality tiers low/medium/high change shadows, cloud layers/octaves, self-shadowing and PMREM cadence through uniforms and presets only (`SKY_QUALITY`), never by recompiling the sky shader. PMREM captures are throttled by `environmentNeedsRefresh` (time interval, overcast/coverage steps, cooldown, quality force, midnight wrap, >= 1 h jumps bypass the cooldown); the previous target is disposed after each capture.
- Compatibility: existing test-visible strings/semantics (`sunShafts`, `cloudWarpA`, `cloudBody`, `cloudCover = cloudBody`, `1.08 + 0.2 * f`, `Tx(0.8, 0.48, this.night)`, `this.sun.shadow.radius = 3`) are preserved; `dO` is shared with `water.js` and is the intended base for Module 2 reflection probes/SSR, while Module 1 screen-space god rays can reuse the preserved in-dome sun-shaft uniforms and sun direction.

## DEC-023 – Cascaded SunLight shadow maps with a fixed 3-slot layout and procedural contact decals

**Date:** 2026-12-30  
**Status:** Implemented on `graphics/aaa-development` (Graphics Module 4)

- Replace the single `DirectionalLight` shadow with Three.js r188 `SunLight` CSM wrapped by a project `CascadeShadow` (`src/game/render/cascadeShadow.js`, adapted from the r188 `SunLightShadow` addon). One key light serves sun and moon; `ShadowSystem` drives position, colour, intensity and shadow strength from `skyModel.evaluateSky` each frame. At night the key light follows `state.moonDir`; the sun never casts night shadows.
- Expand the r188 shader constant `SUN_LIGHT_CASCADES` from 2 to `MAX_CASCADES = 3` once at module load (`ShaderChunk.shadowmap_pars_fragment`). The atlas always has 3 viewport slots; low/medium leave unused slots with unreachable ranges and a projection that no geometry intersects. This avoids per-material defines and shader recompiles when the tier changes cascade count.
- Quality presets differ in cascades, map size, shadow distance, filter, PCF radius, bias and update cadence: low 1/1024/65 m/`BasicShadowMap`/radius 1/every 3 frames; medium 2/1280/115 m/`PCFShadowMap`/radius 2.5/every 2 frames; high 3/1536/180 m/`PCFShadowMap`/radius 4/every frame. `renderer.shadowMap.type` is set to the non-deprecated r188 constants 0 and 1.
- Stability: cascade cameras fit the view frustum in light space, practical splits with a 10% fade band, texel-snapped bounds, per-shadow `autoUpdate = false` with `needsUpdate` from `shadowUpdateDue`, and dirty bypass on first frame, quality change, large light-vector jump and recovery from a skip. Zero-light intervals skip the shadow pass without touching the shader layout.
- Contact shadows use pure-JS `DataTexture` decals so no DOM or assets are needed: a 64x64 soft radial texture for instanced ground AO batches and a 64x128 vehicle texture with body falloff plus four tyre contact spots. Vehicle decals are children of the vehicle root (player, traffic, Robotaxi) so they follow movement and animation; the garage/preview clones inherit them. One batch per world covers Bayside vegetation and Vice Coast buildings, palms, lamps, furniture and pickup totems. Strength follows `contactShadowStrength(state)` (0.68 at night to 1.0 in daylight) and the tier opacity.
- Known limits: quality switching between low and medium/high changes the renderer shadow filter type, so Three invalidates materials once at that switch; contact decals are flat ground-projected planes and do not conform to steep slopes. Real-GPU frame time and visual review were not measured; only Node behaviour tests and a software-rendered (SwiftShader) browser smoke can confirm correctness in this environment.

## DEC-024 – Ground Truth Ambient Occlusion pass with depth-derived normals and per-tier resolution/sample budgets

**Date:** 2026-12-30  
**Status:** Implemented on `graphics/aaa-development` (Graphics Module 5)

- Replace the recovered high-only `softAO` hook in `visualExtras.js` (half-res 16-tap depth guess applied after bloom in the output shader) with a dedicated GTAO pass (`src/game/render/ambientOcclusion.js`, new). The technique is Activision GTAO horizon-based slice integration with the same quadratic ray stepping and closed-form cosine integral used by the r188 TSL `GTAONode`; Three.js r188 has no WebGL `GTAOPass`, and depth-derived normals avoid a second geometry/normal prepass.
- The pass reads scene colour + depth from the composer read buffer, renders AO (and 1-2 depth-aware bilateral denoise passes) into two ping-pong RGBA16F targets, then writes `scene * mix(1, ao, intensity * farFade)` into the write buffer. Both composer ping-pong targets get a `DepthTexture`, because the scene pass alternates targets after each swapping pass. AO runs on every quality tier and before bloom/output so downstream effects see the occluded image.
- Quality presets in pure `src/game/render/aoModel.js`: low 0.5 scale / 2x4 samples / 0.55 m radius / 1 denoise pass / 0.65 intensity / 42-70 m fade; medium 0.75 / 3x5 / 0.85 m / 1 pass / 0.8 / 66-110 m; high 1.0 / 4x6 / 1.2 m / 2 passes / 0.9 / 90-150 m. Shader loops use fixed maximum bounds with uniform-driven `break`, so tier switches are uniform-only and never recompile the AO material.
- Stability and anti-darkening: per-axis best-neighbour normal reconstruction, XeGTAO-style depth bias, thickness rejection, depth-aware denoise and depth-aware bilinear upsampling, distance fade, sky/far-plane early-out and blend-by-intensity. AO multiplies only the main scene colour buffer; PMREM, the weather planar mirror, shadow atlas and contact-shadow decals keep their own passes/resources.
- Composer disposal now disposes every pass and both depth textures. Quality switching rebuilds the composer once per switch (existing bloom/render-target design). AO is recomputed every rendered frame because traffic, vehicles, weather, sky and camera are dynamic; no cached static-frame skip is used.
- Known limits: real-GPU visual quality and frame time were not measured; only Node tests and a SwiftShader browser smoke (about 12 minutes suite time) verify execution and wiring. Auxiliary phone thumbnail renders (`RealityView.refreshFeed/refreshStudio`, `Game.carPicture()`) call the WebGL renderer directly and bypass the post chain, so they do not receive screen-space GTAO. VIS-001 remains IN PROGRESS pending real-GPU review.

## DEC-025 – Deterministic procedural DataTexture PBR sets with a cached get/enhance library and old-tier disposal

**Date:** 2026-12-30  
**Status:** Implemented on `graphics/aaa-development` (Graphics Module 6)

- Generate PBR support maps in pure JS (`pbrTextures.js`) as deterministic, tileable RGBA8 `DataTexture`s using periodic value noise, fBm, ridged noise and analytical brick/paver/tile/plank patterns. No DOM/canvas, no assets, no dependencies; the same code runs in Node tests and the browser. Albedo maps use `SRGBColorSpace`; normal/roughness/metalness stay linear (`NoColorSpace`). All maps use repeat wrapping, full mipmaps, linear filters and tier anisotropy (4/8/16).
- Keep one central library (`PbrMaterialLibrary`, singleton `pbrLibrary`) with `get(preset, options)` for new cached standard/physical materials and `enhance(material, preset, options)` for existing materials. `enhance` only adds generated maps/factors and never replaces authored albedo/emissive maps, vertex colours or `onBeforeCompile`, so roads keep their photo normals, facades keep day/night window atlases, and `weather.wetten()` keeps working. Colour variants share the same texture maps. Library materials are shared, not cloned (the only vehicle clone, `n9`, was removed by making `n9` double-sided), so `setQuality()` can safely re-point all registered materials and immediately dispose the previous tier's sets.
- Quality tiers: low 128 px / 4x, medium 256 px / 8x, high 512 px / 16x; tier switches update texture bindings and factors only (no geometry rebuild, no draw-call increase, no shader recompile). `Game.start()` selects the saved tier before world construction; `applySettings({ quality })` switches it alongside sky/renderer quality.
- Scope limits: `aoMap` is not attached because batched world geometry has no `uv1`; AO is supplied by Module 5 GTAO and contact decals. Triplanar mapping stays terrain-only (props/buildings/vehicles have usable UVs). `terrain.js` and its LOD/shader systems are deliberately untouched. Generated `brick` exists and is tested but is not forced onto the existing vertex-coloured facade atlases. Module 2 reflections remain analysis-only.
- Verification: Node tests (117/117) and Vite build (80 modules) pass; browser smoke runs in headless Chromium SwiftShader (software rendering) with per-tier PBR diagnostics. Real-GPU visual quality and frame time are not verified.

## DEC-026 – God rays: cascade-shadowed volume march plus depth-masked radial scattering

- High graphics marches half-resolution view rays through the cascaded sun shadow maps and adds quarter-resolution radial scattering; Medium uses the radial layer only; Low keeps the painted sky bands.
- The pass sits directly after the scene pass (before GTAO) so it always reads the current depth, and the output shader composites it in linear HDR before tone mapping.
- No new dependencies and no change to shadows, AO or gameplay.

## DEC-027 – Reflections combine a local probe, planar mirrors and screen-space tracing

**Date:** 2026-12-31  
**Status:** Implemented on `graphics/aaa-development` (Graphics Module 2), checked in a software-rendered browser only

- No single technique fits all surfaces: curved glossy materials use a local cube probe (PMREM, same layout as the sky environment), the sea and flat roads use planar mirrors, and wet ground elsewhere uses screen-space tracing of the previous frame. The sky environment stays the fallback.
- Reflected light on wet ground replaces the material's environment radiance, so Fresnel and roughness set its strength; no mirror layer is added on top of the final colour.
- The history pass is inserted into the composer at run time, so `postprocessing.js` is not edited by this module.
- Quality tiers switch passes on and off with uniforms; material shaders are not rebuilt on a tier change.
- The history pass sits right after the scene pass, ahead of the light-shaft and GTAO passes (Modules 1 and 5), where the read buffer still holds the scene depth. The copied colour therefore has no AO or light shafts, and AO also darkens wet reflections.

## DEC-028 – Independent real-time cinematic with staged startup

**Date:** 2027-01-01
**Status:** Historical. The staged dynamic loader and loading bus remain current; the real-time Three.js cinematic renderer was later replaced by seven rendered video scenes (DEC-031).

- No original prerecorded WebM/MP4 asset was supplied. Use the request's permitted independent Three.js scene player rather than screenshots, a slideshow or a camera through the gameplay world. Six original scenes own their geometry, materials, lights, cameras and absolute animation timelines; transitions use two render targets and a crossfade shader.
- Start the cinematic independently of gameplay and keep it audio-free for autoplay compatibility. Provide a CSS fallback and retry when WebGL cannot initialize. Stop rendering and dispose renderer targets, procedural textures, geometries, materials, instances, listeners and the context when gameplay is ready.
- Replace the monolithic static gameplay import graph with dependency-ordered dynamic batches: core, assets, world, render, actors and gameplay. Retry a failed batch once, yield between batches, and report progress from actual loaded module counts. Reserve the final initialization milestones for physics/save, world/districts, rendering, gameplay and final checks; report 100% only after `Game.start()` resolves.
- Preserve the existing gameplay methods and initialization order. The initial entry and Game chunk are deliberately small; Three.js, Rapier and domain modules remain separate production chunks. Do not change `main`, production or the fixed preview alias as part of this branch.
- Verification evidence is recorded in CHANGELOG 0.9.0. Real-GPU/mobile visual review and hardware frame-time measurement remain open; SwiftShader screenshot readback is not treated as a gameplay assertion.

## DEC-030 – Module 15 streetscape is an additive, deterministic 3D world layer

**Date:** 2026-12-31
**Status:** Implemented on `graphics/module-15-streetscape-detail`

- The authoritative road, lane, junction, pedestrian and collision graphs remain owned by the existing world/gameplay systems. Module 15 only reads `ground.roads` and adds presentation geometry; it does not rewrite roads, traffic signals or vehicle physics.
- Placement uses hashed per-item PRNG seeds and stable road/junction ordering. Commercial, residential, industrial, harbor and intersection profiles select different existing PBR surface materials and furniture mixes. Roads without sidewalks do not receive sidewalk furniture or inspection covers.
- Furniture stays outside the carriageway and pedestrian clearance corridors. Large-object collision proxies are limited to safe outer-side/back/pole/cabinet shapes; small visual props do not create route-blocking colliders. Existing source lamps, palms, furniture and Vice Coast building footprints are avoidance inputs.
- All new visible content is real Three.js 3D geometry built from shared box/cylinder/sphere/torus primitives. There is no canvas or top-down replacement. Spatial base chunks are distance-culled and near chunks add detail; instancing keeps the material/geometry batches bounded.
- Existing road/asphalt/paver/concrete materials retain the weather and reflection hooks. New prop materials use the central PBR library with authored roughness/metalness/env factors preserved across quality changes. New lamp heads follow the shared night level and join the existing bounded light pool.
- Junction ramps and tactile pads are placed at both sidewalk edges of a crossing. Roundabout zebra bars are real thin boxes, long along traffic and repeated across the carriageway; legacy signal/crossing meshes are not duplicated or removed.

## DEC-029 – Gameplay smoke uses deterministic real-frame control

**Date:** 2026-12-31
**Status:** Implemented on `graphics/module-15-gameplay-qa`

- Headless SwiftShader can delay or withhold native RAF callbacks, and automatic game frames can race manual `advance()` calls during vehicle transitions. The original full smoke therefore failed before its gameplay assertions were meaningful.
- Smoke scripts that need deterministic gameplay opt in through `module.exports.manualRaf`. `tools/smoke.cjs` then queues real `Game.frame` callbacks and exposes a manual pump; gameplay still uses the existing `advance()` API, and presentation pumps temporarily disable drawing only to avoid an unnecessary full render. Explicit `renderSky()`, `renderFrame()` and `snapshot()` checks remain intact.
- Initialization and drive-mode waits use interval polling rather than RAF-dependent `waitForFunction` defaults. Native RAF remains available with `SMOKE_NATIVE_RAF=1` for separate browser diagnosis.
- Module 1 god rays belong between `scene` and AO on medium/high; low keeps `scene -> ao -> output`. The full smoke assertions were corrected to this documented cross-module order without removing AO execution or ordering checks.
- No Kilo-owned world/building/interior files or game source files were changed for this QA repair.

## DEC-031 – Loading cinematic uses seven original pre-rendered scenes

**Date:** 2027-01-02
**Status:** Historical for active startup; the seven rendered scenes remain archived. Active loading uses DEC-036.

- The loading screen plays seven original, muted, Blender-rendered 1080p24 scenes (island arrival, city traffic, beach life, rainy downtown, night traffic, sports car, coastal highway) through `src/loading/videoCinematicPlayer.js` and `src/loading/cinematicTimeline.js`. Assets live in `public/assets/cinematic/` as MP4, WebM and JPG poster; provenance is in `public/assets/cinematic/LICENSES.md` and `docs/cinematic/`.
- The player uses two video elements, MP4-first selection with WebM fallback, crossfades, visibility handling and `dispose()` when gameplay is ready. The loading screen reports real phases, keeps retry/fallback behaviour and completes only after `gameReady`.
- The progressive module loader, loading bus and loading screen from DEC-028 remain. This decision supersedes only the earlier independent real-time Three.js scene renderer; the historical code and measurements are recorded in `CHANGELOG.md`.

## DEC-032 – Consolidate integration work on `main` and keep only unique branches

**Date:** 2027-01-02
**Status:** Implemented (`main`; cleanup commit `5c6e168`, current verified code commit `cdf9587`)

- `main` is the single active integration line. `integration/bayside-cohesive` (tip `541b2b3`) was merged into `main`; the consolidated line includes CityPulse, the selectable Robotaxi fleet, cinematic loading, six venues, weather, streetscape, vegetation and graphics Modules 1–6.
- Branches are deleted only after three checks: ancestry in `main`, identical tree/content to an older integrated state where applicable, and comparison of unique commits/files against the current runtime. Merged or superseded branches are deleted; 33 were removed and 6 open pull requests closed automatically on 2027-01-02, leaving 0 open PRs.
- Branches with unique unmerged work are retained: `agent/freebuff-world-graphics` (conflicts with current graphics on 10 files), `graphics/module-7-volumetrics` and `graphics/module-12-roads`. Merging them is a future manual decision; never delete unmerged unique work.
- Integration uploads are archived under `archive/integration-inputs/`. The superseded `module9-complete.zip` and the duplicate root `samenhang-bestanden.zip` were removed; the latest upload stays as `archive/integration-inputs/samenhang-bestanden-latest.zip`.

## DEC-033 – CityPulse is the single shared city condition state; Robotaxi fleet has two vehicle classes

**Date:** 2027-01-02
**Status:** Implemented on `main`

- `src/game/city/cityPulse.js` derives one city state from clock time, rain, mist and wetness, and communicates changes once (silently during loading). Traffic, pedestrians, lights, ride prices, sirens and the hotel concierge read the same state: pedestrians reduce activity without popping, ride pricing uses one quote, sirens yield, and concierge tips match current conditions.
- `src/game/robotaxi/fleet.js` defines two selectable Robotaxi classes: the two-seat Cybercab (0.9 fare multiplier) and the four-seat Bayside Pod (1.0 multiplier, legacy fare). Wait estimates ceil to whole minutes and booking quotes expose availability, ETA and optional trip fare.
- Source fare/stop data is preserved; the fleet shares the single Robotaxi service, wallet and navigation path. Tests live in `tests/city-pulse.test.mjs`, `tests/robotaxi-fleet.test.mjs` and `tests/robotaxi-integration.test.mjs`.

## DEC-034 – GTAO horizon initialisation fix is applied on `main`

**Date:** 2027-01-02
**Status:** Implemented on `main` (commit `2871720`)

- The black-square/weave pattern in GTAO was proven to come from both horizon directions starting at `cosH0` in `src/game/render/ambientOcclusion.js` (`AO_FRAGMENT`). The corrected initialisation is `vec2 cosH = vec2(cosH0, -cosH0)`.
- The fix is applied on `main`; the investigation record, patch and verification notes are in `docs/graphics/BLACK_SQUARE_ARTIFACTS_INVESTIGATION.md` and `docs/graphics/gtao-horizon-fix.patch`. Software-rendered checks show the pattern gone; a real-GPU confirmation remains open.

## DEC-035 – Startup preloads each asset pack once

**Date:** 2027-01-02
**Status:** Implemented on `main` (commit `cdf9587`)

- `src/main.js` preloads the shared model pack and Vice Coast asset pack once, before the progressive game import, and relies on the preload state inside the game instead of loading the same packs again. This removes duplicated startup requests and work under the loading screen.
- `tests/startup-single-preload.test.mjs` checks that each preload is called once and that the game receives the preloaded assets. On `main` at `cdf9587`, `npm test` passed 213/213 tests and `npm run build` passed.

## DEC-036 – Loading film uses photorealistic stills with timeline-driven camera drift

**Date:** 2027-01-02
**Status:** Superseded for active startup by DEC-039 (via DEC-038); JPEG stills and hero preload removed in `a658f9e`

- The active loading screen plays four original photorealistic film stills (2088×1128 JPEG) from `public/assets/cinematic/film/`: Coastline at Golden Hour, Neon Rain, Marina at Magic Hour and Chasing the Sun. They were generated specifically for the project; no stock footage or third-party inputs are used.
- `src/loading/filmTimeline.js` defines 6.5-second scenes and a 1.6-second smoothstep crossfade in a seamless 26-second loop. `filmCinematicPlayer.js` uses two stacked `<img>` layers and drives slow zoom/pan from the same clock. Scene-local motion continues through the crossfade and across the cut, so there is no jump. `prefers-reduced-motion` uses static 1.035 framing; an image error triggers the photorealistic poster fallback; `dispose()` cancels frames, removes listeners and image layers.
- The loading UI adds film grain, a vignette, letterbox bars, a serif scene caption, an uppercase credit line, refined progress styling, critical inline CSS and a hero-image preload to avoid a white flash before styles load. The loading screen updates its title and caption from the active film scene.
- The earlier seven-scene Blender video player and MP4/WebM assets (DEC-031) stay in the repository as archived original sequences and keep their legacy tests, but `src/main.js` no longer starts them.
- Verification: on `main` at `1ed2fbe`, `npm test` passed 217/217 tests across 38 files and `npm run build` passed; after the `e57d6f0` merge, merged `main` at `e14abe1` passes 231/231 across 40 files. Browser preview confirmed the first still at 2088×1128, real progress, caption advance to Neon Rain and Ready state. A full smoke suite and real-GPU motion review remain open.

## DEC-037 – Stream startup work and adapt render resolution instead of disabling features

**Date:** 2027-01-02
**Status:** Implemented on `main` (commit `e57d6f0`, merged at `e14abe1`)

- Terrain at startup uses the normal streaming budget so only nearby collision-ready cells build synchronously; the remaining load radius streams in as the player approaches. Vice Coast GLB decoding uses 1–3 workers based on CPU cores and device memory, with a yield between completed models. Archived cinematic clips request metadata first rather than aggressively preloading full videos. Hidden tabs skip simulation/presentation updates while keeping state persistence on tab hide.
- `src/game/render/performanceScaling.js` measures frame intervals and applies hysteretic adaptive internal render resolution: it lowers pixel density only after sustained slow frames and restores it gradually after sustained headroom. It never disables high-tier AO, bloom, reflections, weather, shadows or PBR materials. It is a whole-frame heuristic, not a hardware GPU timer.
- Culling decisions: keep Three.js frustum culling and spatial batching; do not add browser occlusion-query proxies; retain intentional double-sided materials and default backface culling. Object pooling, speculative math rewrites, Web Workers, KTX2/Basis conversion and extra CDN layers are deferred until profiling shows they are needed.
- Verification: 14 new tests in `tests/performance-scaling.test.mjs` and `tests/startup-performance.test.mjs`; merged `main` passes 231/231 tests across 40 files and the production build. Real low-end laptop frame-time/GPU-time/memory measurements remain open. Details: `docs/performance/STARTUP_AND_ADAPTIVE_RESOLUTION.md`.

## DEC-038 – Loading film is drawn live from code as animated story scenes (superseded)

> Superseded by DEC-039 (`cf35213`). Kept as history: the 2D Canvas scenes were replaced by real 3D Three.js worlds.



**Date:** 2027-01-02
**Status:** Superseded for active startup by DEC-039; 2D scene modules removed in `cf35213`

- The user required real animated narrative scenes, not photo stills, made entirely from code. The four active scenes are: a rider who waits, hails an arriving cybercab and steps inside; a robber who comes out of a jewelry shop with a duffel bag and dives into a getaway car that pulls up and speeds off; an elderly couple feeding bread to ducks in a park pond; and gamblers at several slot machines in a casino, with one hitting a jackpot.
- Every frame is drawn procedurally in Canvas 2D on a 1920×1080 stage: `scenes/sceneKit.js` provides clipping, round rects, gradients, glows, inverse-kinematics limbs, heads, torsos and stars; `cybercabPickup.js`, `jewelryGetaway.js`, `parkPond.js` and `casinoFloor.js` draw the scenes, characters, vehicles, particles, rain, reels and lighting. No image, still, video, font or audio asset is loaded by the player; the JPEG still folder and hero preload are removed.
- `filmTimeline.js` defines 9-second scenes and 1.5-second smoothstep crossfades in a 36-second loop. `filmCinematicPlayer.js` uses two stacked `<canvas>` layers and a shared clock: the outgoing canvas stays opaque underneath while the incoming canvas fades in on top; at the cut the incoming slot is promoted and scene progress continues without a jump. Camera drift pans/zooms slightly; story progress advances from 0 to 1 over the scene duration.
- The player caps DPR at 1.5 and total pixels at ~2.5M, handles resize and visibility changes, exposes `diagnostics()` and disposes frames/listeners. `prefers-reduced-motion` draws a fixed representative key frame per scene; if Canvas 2D is unavailable, `loadingScreen.js` shows the CSS gradient fallback. Narrow screens use cover framing with story actions placed near the horizontal centre.
- The archived Blender video pipeline (DEC-031) and the superseded JPEG still pipeline (DEC-036) stay in repository history only where useful as archives/tests; `src/main.js` starts the code-drawn player.
- Verification: 5 tests in `tests/film-loading.test.mjs` (four requested story scene ids, mock-canvas rich drawing at six progress moments per scene, no-media/source checks, removed stills folder, timeline/crossfade continuity, loading fallback/wiring) inside a 232/232 suite across 40 files; `npm run build` passes on `a658f9e`. Browser preview rendered the live loading screen with empty console; all four scenes and action beats were inspected in a temporary local canvas page (removed). Full Chromium smoke, real-GPU 60 fps motion review, physical phone check and real low-end laptop measurements remain open.

## DEC-039 – Loading film is fully 3D, built live from code with Three.js

**Date:** 2027-01-02
**Status:** Implemented on `main` (commit `cf35213`); Curb Pickup extended by DEC-040 (`469bca9`); Curb Pickup camera re-aimed by DEC-041 (`2492336`); supersedes DEC-038 and DEC-036

- The user required the loading film to be fully 3D, not 2D. The four story scenes stay the same: a rider hails an arriving pod-shaped cybercab and steps in through a gull-wing door; a robber with a duffel bag runs out of a JEWELERS shop, crosses in front of the getaway car and dives in as it pulls away; an elderly couple tosses breadcrumbs to ducks and ducklings on a sunny park pond; four gamblers play themed slot machines until DIAMOND hits 7-7-7 JACKPOT with coins, confetti and raised arms.
- Everything is real perspective 3D geometry built at runtime with the existing Three.js `0.188.0` dependency: `scenes3d/kit.js` supplies primitives (boxes, rounded boxes, spheres, cylinders, cones, capsules, tori, octahedra), instanced 3D block-letter signs, a sky-gradient dome, soft radial-falloff glow billboards, blob shadows, rain, trees and an articulated person rig. `scenes3d/{cybercabPickup,jewelryGetaway,parkPond,casinoFloor}.js` build the worlds, characters, vehicles, particles, lighting and animated beats. No image, photo, still, video, font or audio asset is loaded.
- `filmCinematicPlayer.js` owns one WebGL canvas and renders the active and outgoing scenes into linear HDR `WebGLRenderTarget`s (half-float when supported, 2× MSAA); a fullscreen composite shader performs smoothstep crossfades, ACES tone mapping, sRGB output and a subtle vignette. A shared 36 s clock keeps 9 s scenes and 1.5 s crossfades with no jump at the cut, throttles to 24 fps pacing, and drives camera drift and continued scene action through the crossfade. `faceHalos()` keeps glow billboards camera-facing.
- `prefers-reduced-motion` renders a fixed representative 3D pose per scene. The player caps DPR at 1.5 and total pixels at about 2.3M, pulls the camera back on portrait/narrow frames, handles visibility/context loss, exposes `diagnostics()` and disposes geometries, materials, targets and the context. If WebGL is unavailable, `loadingScreen.js` shows the CSS gradient backdrop. `src/main.js` loads the player dynamically so the entry chunk stays small. The old 2D scene modules (`src/loading/scenes/`) were removed.
- Verification: 5 rewritten tests in `tests/film-loading.test.mjs` (Three.js scene builders with real `Scene`/`Camera`/≥60 meshes and Box/Sphere/RoundedBox primitives; animated objects and camera at multiple progress moments; portrait camera fit; action/physics naming and no-media/no-2D checks; removed 2D scenes and stills; timeline continuity; WebGL player wiring) within the 232/232 suite across 40 files; `npm run build` passes on `cf35213`. Browser dev-server preview showed the WebGL 3D loading screen (Curb Pickup at 8–16%, caption advanced to Afternoon at the Pond at 93%, no console errors or warnings); all four scenes and action beats were inspected through a temporary seek page (removed). Full Chromium smoke, real-GPU 60 fps review, browser loading completion/disposal, physical phone check and real low-end laptop measurements remain open.

## DEC-040 – Curb Pickup shows the in-game Cybercab from across the street with an articulated sit-in

**Date:** 2027-01-02
**Status:** Implemented on `main` (commit `469bca9`); extends DEC-039; camera angle revised by DEC-041 (`2492336`); camera choreography extended by DEC-042 (`c9207a0`)

- The owner asked that the loading film stay fully 3D, but that the first scene use the Tesla Cybercab from the game, show the passenger climbing in and sitting down with a clear animation, and look across the street.
- Model: Curb Pickup loads the game's own `public/assets/cybercab/models/aurum_cab.glb` (2.9 MB, 9 nodes, 12 untextured materials) with `GLTFLoader` via `scenes3d/cybercabAsset.js`. `createFilmCybercab` clones it, normalizes it to the in-game robotaxi size (width 1.95 m, height 1.22 m, length 4.5 m), turns it to film +X forward, keeps `Wheel_FL/FR/RL/RR` separate for spinning and keeps both doors. The old primitive car stays as a fallback while loading or on load failure.
- Door: the source `Door_L` already sits on the camera side (+Z in film space), so it is detached from its belt-line transform and re-parented under a roof-edge pivot (`roofDoor` at (0.82, 1.06, 0.78) in car-local space). It swings to -2.05 rad about X (up and outward toward the street), reads as a gull-wing door, and closes before departure; `Door_R` stays shut. Keeping the +X-forward turn on the fitted inner group keeps the pivot axis aligned with the car.
- Look: a code-built PMREM studio environment gives the gold paint and glass reflections; only Cybercab material clones carry `userData.filmEnvironment` and `applyEnvironment(scene)` assigns the environment map to them, while road, buildings and sidewalk keep the dark evening look. The camera stands on the pavement across the street (base about [0.15, 2.45, 8.35], target about [0.10, 1.82, -4.15], FOV 34) with the road in the foreground and the hotel row and BAYSIDE sign behind the far-lane car.
- Animation: the kit rig gained knee joints and `setLeg`; `poseWalk` bends knees. The rider waits with a phone on the far pavement, hails with a raised arm, walks around the nose to the camera-side door, turns in, climbs with bent knees and a ducked head, tucks the feet into the footwell (`forward 1.45`, `bend 2.8`, `SEATED_SCALE 0.74`, `SEATED_Y -0.24`) so the shoes stay above the sill, remains visible while seated, looks toward the camera, and travels with the car after the door closes.
- Verification: 6 tests in `tests/film-loading.test.mjs` within the 233/233 suite across 40 files; `npm run build` passes on `469bca9`. Browser seek-page inspection confirmed GLB attachment (`in-game-cybercab`), the roof-hinged door lifting above the roof and outward, the rider stepping in and sitting inside, and the departure; Jewelry Heist and Afternoon at the Pond showed no regression from the knee rig. The browser loading screen showed Curb Pickup at 8% with the gold car and HTTP 200 for the GLB; the full app run slowed down in the cloud browser once the software-rendered game scene began, so loading completion/disposal, full Chromium smoke, real-GPU 60 fps review, physical phone check and real low-end laptop measurements remain open.

## DEC-042 – Staged camera cuts in Curb Pickup during entry, door close and departure

**Date:** 2027-01-02
**Status:** Implemented on `main` (commit `c9207a0`); extends DEC-040 and DEC-041

- The owner asked that the camera change as the passenger gets in: closer and on the same side of the street as the car while climbing in; centred in the cabin and aimed through the windscreen (with the dash screen slightly visible) once the door starts closing; and a fixed camera on the road behind the car as it drives away.
- Thresholds follow the existing animation: `p < 0.61` keeps the front-left quarter view; `0.61 <= p < 0.745` uses a closer camera on the far side (`carX + 1.6, 1.35, CAR_Z - 2.35` looking at the door); `0.745 <= p < 0.84` places the camera inside the cabin (`carX - 0.9, 0.95, CAR_Z` looking forward to `carX + 5, 0.55, CAR_Z`); `p >= 0.84` switches to a fixed road camera (`-8.5, 2.0, CAR_Z - 0.2` looking toward `10, 0.6, CAR_Z - 0.2`).
- The cuts are hard switches at the animation boundaries; all action beats, the door hinge, the sit-in and the departure are unchanged. The other three scenes and their tests are untouched.
- Verification: `npm test` 233/233 and `npm run build` pass on `c9207a0` (`filmCinematicPlayer` 73.48 kB / 27.76 kB gzip). Seek frames at progress 0.65, 0.76 and 0.9 confirmed the side camera, the cabin view through the windscreen with the dash screen visible and the fixed road camera. Full Chromium smoke, real-GPU 60 fps review, browser loading completion/disposal and physical phone review remain open.

## DEC-041 – Curb Pickup camera re-aimed to a front-left quarter view from across the street

**Date:** 2027-01-02
**Status:** Implemented on `main` (commit `2492336`); revises the camera of DEC-040

- The owner asked that the Curb Pickup camera stay across the street but sit further along it, so the car is seen from its front-left corner with the front face reading a bit larger than the side.
- Camera: `PerspectiveCamera` FOV 12 (long lens) on the near pavement/opposite side at `base ≈ [25.2 + (p - 0.48) * 0.5, 2.85 + (p - 0.5) * 0.07, 6.95]`, target `[-0.5 + (p - 0.5) * 0.32, 2.2, -4.3]`, small zoom drift `-0.015 * sin(pπ)`. The view line makes about a 24° angle from the car's forward axis, so the camera sees the front-left quarter: the front face projects about 11% wider than the side at the test aspect and the nose points slightly toward the camera. All action beats, the door hinge, the sit-in and the departure are unchanged.
- Street set: because the view now looks down the block to the left, the hotel row extends six façades further (x ≈ -15.3 to -42.8, 3×3 window grids to limit mesh count), with four extra lamp posts built with `addStreetLamp(x, z, armDir, lit = false)` (glow bulb and halo only, no PointLight, so the scene keeps 8 lights), three extra palms, 140 m road/sidewalk/curb/rail length, a 96 m parking line, 22 lane dashes per line, 22 wet-road reflection strips, 64 rail posts and a 160 × 44 m ground plaza behind the near pavement so the dolly-back portrait camera never sees the backdrop edge. The BAYSIDE sign moved to `[-15.3, 4.2, frontZ + 0.14]` and stays readable from the new camera.
- `kit.js` `frameCamera` gains `{ dolly = false }`: with `dolly: true`, the narrow/portrait fit pulls the camera straight back along the view direction (uniform scale on the camera-to-target vector) instead of only pushing it along +Z, so portrait framing keeps the same front-left-quarter angle. Other scenes keep the default.
- Verification: the camera test now requires a diagonal view vector, a camera well ahead of the car nose on the opposite side and a projected front extent at least 5% wider than the side; the FOV range is 10–60 and the portrait camera test passes with the dolly. `node --test tests/film-loading.test.mjs` 6/6, full `npm test` 233/233, `npm run build` passes on `2492336` (`filmCinematicPlayer` 73.18 kB / 27.66 kB gzip, `GLTFLoader` 52.22 kB / 15.18 kB gzip); Curb Pickup scene diagnostics: 609 meshes, 8 lights, `assets.cybercab: 'in-game-cybercab'`. A real dev-server loading-screen probe (requestAnimationFrame slowed so the cloud browser stayed responsive under software rendering) rendered Curb Pickup at 15% with `aurum_cab.glb` HTTP 200 and an empty console, and its 1024×693 capture became `docs/cinematic/loading-film-preview.jpg`. Frame-by-frame seek checks covered arrival, phone wait, hail, door opening, climb-in, seated pose, door close, departure and 324×576 portrait dolly framing, with an overlay-layout replica confirming the car nose and hailing rider stay visible under the title. Full Chromium smoke, real-GPU 60 fps motion review, browser loading completion/disposal and physical phone review remain open.
