# Advanced PBR materials (Graphics Module 6)

**Status (2027-01-02): implemented and merged into `main` (revision 0.9.2).** Originally built on `graphics/aaa-development` from base `060e623` (Module 5); consolidated `main` passes 233/233 tests and the production build.
Code: `src/game/render/pbrTextures.js` (new, pure JS), `src/game/render/pbrMaterials.js` (new),
`src/game/world/buildWorld.js`, `src/game/world/viceCity.js`, `src/game/world/viceInteriors.js`,
`src/game/world/viceMarina.js`, `src/game/vehicles/carVisual.js`, `src/game/game/Game.js`,
`tools/smoke-cybercab.cjs`, `tests/pbr-materials.test.mjs` (new).

## 1. Why a new library, and what it does not replace

Before Module 6 the materials were a mix of hand-written `MeshStandardMaterial` / `MeshPhysicalMaterial`
instances, canvas-generated albedo/roughness maps in `buildWorld.js`, photo JPG normal/roughness maps in
`assets/textures.js`, and small local material objects in Vice Coast, the interiors, the marina and the car
builder. There was no shared PBR texture cache, no procedural micro-normal/roughness source, no per-tier
texture budget and no disposal path.

Module 6 adds one central library (`PbrMaterialLibrary`) and one procedural texture synthesizer. It does
**not** add a second material path for existing content: the old hand-authored maps and materials are kept
and enhanced in place where they already carry unique information:

- Facade atlas maps with lit/unlit windows (`classic`, `modern`, `viceCity` walls) keep their `map` and
  `emissiveMap`; generated normal and roughness maps are added on top.
- Road, asphalt, paver and concrete keep their existing albedo and photo/canvas normal maps and get a
  generated tileable roughness map with grain, pores, joints, cracks and repair patches.
- Roof tiles keep their canvas albedo map and get generated tile/roughness maps.
- Emissive materials (lamps, neon, interior glow, boat lights) are not overwritten.
- Terrain (`terrain.js`) is **not** touched: its packed linear RGBA detail texture, triplanar slope rock,
  sand ripples, wet shoreline, biome transitions, LOD conformity and shader program cache key stay exactly
  as delivered in Phase 1 and Modules 3-5.

No new dependencies, render passes, render targets or shader programs were introduced by Module 6.

## 2. Procedural texture synthesis (`pbrTextures.js`)

All generated maps are deterministic tileable `DataTexture`s built in pure JavaScript. They need no DOM,
canvas, image decode or network request, so the same functions run in the browser and in Node tests.

- **Periodic value noise** on an integer lattice with wrap-around at the period boundary.
- **fBm** (multi-octave summed noise, gain 0.5, octave periods doubling) and **ridged noise**
  (`1 - |2n - 1|`) for grain, weathering, pores, veins, cracks, wood rings and bark ridges.
  `tileNoise` accepts separate periods for u and v, which gives directional anisotropy (brushed metal
  streaks, wood grain along the plank, weave, sand ripples).
- **Analytical tile patterns** for pavers, roof tiles, bricks, ceramic tiles and wood planks: running
  bond offsets, mortar/joint grooves, per-cell hash tone so every brick/paver/tile differs.
- **Height to tangent-space normal**: central differences on the wrapped height field (so normals are
  seamless too), encoded as `(-dx, -dy, 1)` normalised into RGB. The per-type strength is fixed in
  `NORMAL_STRENGTH`.
- **Roughness / metalness maps** store the scalar in RGB; albedo maps store sRGB bytes.
- **Deterministic seeds** per type (`SEEDS` in `pbrTextures.js`); there is no `Math.random()` anywhere.

Every texture uses `RepeatWrapping` on S and T, `LinearMipmapLinearFilter` minification,
`LinearFilter` magnification, `generateMipmaps = true`, RGBA8 `UnsignedByteType`, and the tier's
anisotropy (4 / 8 / 16). Repeat defaults are shared per type in `PBR_TEXTURE_REPEAT`
(for example asphalt and paver `[4, 4]`, stucco/roof `[4, 4]`, wood `[1, 2]`, fabric `[6, 6]`).

Colour management:

| Map | Colour space | Notes |
|---|---|---|
| Albedo (`brick`, `stone`, `rust`, `wood`, `ceramic`, `sand`, `gravel`) | `SRGBColorSpace` | Colour data; stone/wood use neutral brightness so material/vertex colour tints them |
| Normal, roughness, metalness | `NoColorSpace` (`''`) | Linear data maps, never sRGB-decoded by the shader |

### 2.1 Texture families

| Type | Maps | Content |
|---|---|---|
| `asphalt` | normal, roughness | Aggregate grain at two frequencies, coarse wear, ridged crack network, repair-patch mask (slightly smoother) |
| `concrete` | normal, roughness | Fine cement grain, pores, formwork seams, stains |
| `paver` | normal, roughness | 4x4 running-bond pavers, joint grooves, per-paver tone, grain |
| `stucco` | normal, roughness | Plaster grain, coarse undulation and crossing trowel marks (also used by the `plaster` preset) |
| `roofTile` | normal, roughness | 6x5 overlapping scalloped roof tiles, per-tile tone and grooves |
| `brick` | albedo, normal, roughness | 8x4 running-bond terracotta bricks, per-brick colour/tone variation, recessed mortar |
| `stone` | albedo, normal, roughness | Warped veining and mottled grain; light neutral albedo for tinting |
| `brushedMetal` | normal, roughness, metalness | Directional brushed streaks, scratches, high metalness with variation |
| `paintedMetal` | normal, roughness | Orange-peel paint surface, subtle wear, paint-chip roughness spots (also used for `plastic`, `facadePanel`) |
| `rust` | albedo, normal, roughness, metalness | Rust-patch mask, flakes, pitting; metalness drops inside rust, albedo shifts to oxide brown/orange |
| `wood` | albedo, normal, roughness | 4 planks, anisotropic grain, rings, knots, plank seams; neutral grain albedo multiplied by wood colour tints |
| `bark` | normal, roughness | Vertical ridged bark and cracks |
| `foliage` | normal, roughness | Fine leaf veins/cells (combined with existing leaf alpha canvases) |
| `rock` | normal, roughness | Strata, ridged cracks, grain |
| `rubber` | normal, roughness | Fine rubber grain with tread-like bands |
| `leather` | normal, roughness | Grain, pores, wrinkles |
| `fabric` | normal, roughness | Woven warp/weft grid, thread grain, folds |
| `ceramic` | albedo, normal, roughness | 4x4 glazed tiles, bevel, grout, per-tile tone |
| `sand` | albedo, normal, roughness | Wind ripples, grain, warm sand albedo (preset available; terrain shader still owns world sand) |
| `gravel` | albedo, normal, roughness | Pebble cells, edges, grey albedo (preset available; terrain shader still owns world gravel) |
| `carPaint` | normal, roughness | Fine orange-peel clearcoat normal (subtle `clearcoatNormalMap`) and flake roughness variation |

## 3. Material library (`pbrMaterials.js`)

`PbrMaterialLibrary` owns three caches:

- `textureSets`: one procedural texture set per `type + quality + repeat`. All presets that share a type
  (for example `stucco`/`plaster`, `wood`/`timber`/`plank`/`darkWood`/`walnut`/`deck`, `brushedSteel`/
  `aluminium`/`chrome`/`brass`, `paintedMetal`/`plastic`/`facadePanel`) reuse the same textures.
- `materials`: library-created materials keyed by preset + options (excluding display `name`), so repeated
  requests return the same material; a different colour creates a separate material that still shares
  the generated maps.
- `records`: every material the library manages, whether it was created by `get()` or enhanced in place
  by `enhance()`. A `Map<Material, record>` guarantees a material is registered once.

### 3.1 Presets and colour variants

`PBR_PRESETS` defines 34 surface presets, including:
`asphalt`, `concrete`, `paver`, `stucco`, `plaster`, `roofTile`, `brick`, `stone`, `ceramic`,
`facadePanel`, `paintedMetal`, `plastic`, `brushedSteel`, `aluminium`, `chrome`, `brass`, `rust`,
`wood`, `timber`, `plank`, `darkWood`, `walnut`, `deck`, `bark`, `foliage`, `rock`, `sand`, `gravel`,
`rubber`, `leather`, `fabric`, `glass`, `water`, `carPaint`.

A preset carries roughness/metalness, optional colour, normal scale, env-map intensity, which maps a
created material receives, optional physical parameters, and optional albedo/clearcoat-normal routing.
Colour variants are just option overrides (`lib.get('paintedMetal', { color: 0x162c42 })`), which keeps the
texture cache shared. `PBR_FINISHES` (`gloss`, `metallic`, `matte`, `pearl`) feeds `createCarPaint()`.

### 3.2 `get()` vs `enhance()`

- `get(preset, options)` creates a library-owned `MeshStandardMaterial` or `MeshPhysicalMaterial`
  (`glass`, `water`, `carPaint`), applies maps, factors, environment intensity and userData
  (`pbrPreset`, `pbrType`, `pbrQuality`), and caches it.
- `enhance(material, preset, options)` updates an existing material in place. It preserves the existing
  `map`, `emissiveMap`, colour, vertex colours, alpha settings and custom `onBeforeCompile` hooks.
  `maps` selects which generated maps are attached (for example `['roughness']` for roads so the existing
  normal maps stay; `['normal', 'roughness']` for facades so window atlases stay). Albedo is applied to
  an enhanced material only with `applyAlbedo: true`. A shared material enhanced once is not duplicated per
  mesh or per chunk.

### 3.3 Quality tiers (`PBR_QUALITY`)

| Tier | Texture size | Anisotropy | Texture sets at once | Notes |
|---|---|---|---|---|
| `low` | 128 px | 4 | current tier only | Cheap sampling, limited texture memory, reduced micro detail |
| `medium` | 256 px | 8 | current tier only | Normal + roughness micro detail, 4x low memory per map |
| `high` | 512 px | 16 | current tier only | Full grain, wear, joints, pores; maximum practical anisotropy |

`Game.start()` calls `pbrLibrary.setQuality(save.settings.quality)` before building the world so the
world is created directly at the saved tier. `Game.applySettings({ quality })` calls
`pbrLibrary.setQuality(t)` alongside `sky.setQuality` and `renderer.setQuality`. A tier switch re-applies
the new texture set and factors to every registered material (world, vegetation, Vice City, interiors,
marina, car trim, wheels, paint, interior leather, etc.), then disposes the previous tier's texture sets.
Switching quality does not rebuild geometry, does not change draw calls and does not recompile shaders
(only texture bindings/UV transforms and factor uniforms change).

Library-created materials are shared singletons and **must not be cloned** by consumers; `clone()` would
keep stale texture references after a tier switch. If a consumer needs a different colour or side, it
asks `get()` for that variant (the car builder uses this for wheel finishes and interior leather and no
longer clones `n9` for the underside).

### 3.4 Resource management

- `dispose()` disposes every cached texture and every library-owned material and clears all caches; it is
  safe to call repeatedly and the library can be reused afterwards.
- `setQuality()` disposes texture sets that are no longer referenced by any record after re-pointing.
- `enhance()` never disposes user-owned materials or user-owned maps.
- `diagnostics()` reports `quality`, `textureSize`, `anisotropy`, `textureSets`, `textures`,
  `textureBytes`, `textureMemoryMB` (RGBA8 with 4/3 mipmap estimate), `createdMaterials`,
  `enhancedMaterials`, `materials`, `presetsUsed`, `types` and build counters.

## 4. Integration in the game

| Area | What Module 6 adds | What stays |
|---|---|---|
| Bayside kit (`buildWorld.js`) | Road/asphalt/paver/concrete roughness maps with grain, joints, cracks and patches; stucco normal/roughness for `classic`; facade-panel detail for `modern`; stucco for `plain`; roof-tile normal/roughness for `roof`; brushed steel normal/roughness/metalness for `metal` | Canvas albedo maps, lit-window emissive maps, photo/canvas normal maps, required legacy roughness-map calls, animated window/lamp/neon emissives |
| Vegetation (`buildWorld.js`) | Bark for palm/oak trunks, foliage normal/roughness for palm leaves, oak leaves, pine and bushes, rock relief for boulders | Leaf alphaTest canvases, vertex/instance colour variation, instancing, shadows, contact decals |
| Vice Coast (`viceCity.js`) | Stucco facade detail, stone trim detail, painted/plastic furniture detail | Vertex-coloured walls with day/night window atlas, neon emissive shader, hero GLBs, instancing, lamp pool |
| Interiors (`viceInteriors.js`) | Ceramic tile floor, plaster walls/ceiling, brushed brass trim, wood grain, plastic dark furniture, woven velvet/rugs, foliage leaf detail | Room shells, geometry, lighting, collision, glow/neon materials |
| Marina (`viceMarina.js`) | Library-created timber/plank/dark wood/deck with grain, weathered rusted steel, chrome, clearcoated painted hull/cabin, physical glass, plastic buoys | Boat, pier, light animation and collision code; emissive boat light |
| Vehicles (`carVisual.js`) | `createCarPaint` for gloss/metallic/matte/pearl (clearcoat, sheen/iridescence retained, orange-peel clearcoat normal map), rubber tyres, chrome/aluminium trim, painted-metal brake calipers, leather seats/gloves, fabric sleeves, library wheel finishes | Vehicle shapes, body geometry, door rig, wheel animation, paint/finish names, customisation options, exterior GLB path, physics, lights |
| Game (`Game.js`) | Quality wiring (`pbrLibrary.setQuality`), `pbrDiagnostics()`, richer `surfaceMaterialDiagnostics()` (`normalColorSpace`, sizes, repeats, preset, quality, and `pbr` block) | Existing diagnostics fields and APIs |

### 4.1 Integration with the other graphics modules

- **Module 1 (god rays / sun shafts):** unchanged; the world materials keep receiving direct sun and the
  existing shaft pass is not touched. New normal/roughness maps alter how direct sunlight catches
  micro-surfaces but add no passes.
- **Module 2 (reflections):** merged into `main` and documented in `docs/graphics/REFLECTIONS.md`. It
  uses the standard Three.js PBR reflectance (`roughness`, `metalness`, `envMapIntensity`) of these
  materials through the local probe, planar mirrors and wet-ground screen-space reflections, without a
  second material system.
- **Module 3 (HDRI sky / atmosphere / PMREM):** every preset sets `envMapIntensity` and physical glass /
  chrome / car paint / wet surfaces respond to the PMREM environment by day and night. Albedo, normal and
  roughness maps are neutral to the sky state; day/night change comes from lighting and preserved emissive
  maps.
- **Module 4 (shadows):** all meshes remain in the same shadow casters/receivers; the PBR maps do not
  change shadow casting, CSM setup or contact-shadow decals. Shadowed areas now show normal/roughness
  surface detail instead of flat colour.
- **Module 5 (GTAO):** GTAO runs before bloom/output on the composer as before; AO multiplies the shaded
  scene, so micro-normal/roughness variation remains visible inside AO-occluded contacts. No extra
  material or depth pass was added.
- **Weather / rain:** `weather.wetten()` still attaches its wetness/puddle shader to `road`, `asphalt`,
  `paver`, `concrete`, `plain` and `roof`; generated roughness maps feed its wetness response (roughness
  drops in wet/puddle areas) without interfering with its `onBeforeCompile` hook. `enhance()` is applied
  before wetting and never overwrites that hook.
- **Terrain / LOD:** untouched; terrain sand, gravel, grass, rock and shoreline transitions, triplanar
  rock and LOD seam tests remain exactly as before. Sand, gravel and rock presets exist in the library for
  future non-terrain props, but world terrain still uses its own shader.

## 5. Performance and texture memory

Measured in Node with all 34 presets requested (21 texture sets, 51 textures; includes mip estimate
`size * size * 4 * 4/3` per texture; excludes existing JPG/canvas maps):

| Tier | Texture sets | Textures | Estimated texture memory | Node generation time (all presets) |
|---|---|---|---|---|
| low (128 px) | 21 | 51 | 4.25 MB | ~1.1 s |
| medium (256 px) | 21 | 51 | 17.00 MB | ~1.7 s |
| high (512 px) | 21 | 51 | 68.00 MB | ~5.3 s |

These are CPU synthesis and byte estimates, not a GPU frame-time benchmark. At startup the game only
generates the types its materials actually request, and textures are generated lazily per type, so the
real startup cost is a subset of the table. Every texture set is shared between all presets/colour
variants of that type and colour variants never duplicate textures; only the current tier's sets remain
resident after a quality switch.

Costs deliberately avoided: no new render passes or render targets, no extra draw calls (materials stay
shared per batch/chunk/instanced mesh), no extra geometry, no per-frame texture uploads, no new
dependencies. Anisotropy is capped by the WebGL2 maximum automatically by Three.js; high requests 16, the
highest useful value for oblique roads and facades. Generated maps are RGBA8 with mipmaps; a packed
single-channel format could reduce memory further but would need a custom shader/unpack path and was
not necessary for the current budget.

## 6. Tests and verification

- Current consolidated `main` (2027-01-02, `469bca9`): `npm test` **233/233 passed** and `npm run build`
  **passed**. The detailed counts and browser run below are the historical verification on the original
  branch before consolidation.
- `tests/pbr-materials.test.mjs` (7 tests):
  - determinism of generated bytes; colour spaces (`albedo` = `SRGBColorSpace`, all data maps =
    `NoColorSpace`); wrap/filters/mipmaps/anisotropy/repeat/size; per-channel variation for every type;
  - tile-boundary continuity of roughness maps and blue-dominant normal maps;
  - preset coverage and valid types; physical glass/car paint, matte pearl/gloss finishes, sRGB brick
    albedo, metalness map on brushed steel, cached `get()`;
  - material/texture caching, colour-variant sharing, in-place enhance preserving map/emissive/colour,
    tier switching (128 → 256 → 512, anisotropy 4 → 8 → 16, grown memory, freed old sets), disposal spies
    and reuse after dispose;
  - source integration checks for world, buildings, interiors, marina and vehicles, plus preservation of
    the legacy roughness-map and normalScale contracts.
- Existing 110 tests stay green (terrain detail texture, terrain LOD, sky/lighting, shadows, AO, smoke
  contracts, vehicle physics/customisation, interiors, Vice Coast, etc.): **117/117 pass**.
- `npm run build`: passed (80 modules; +2 new modules).
- Browser smoke (`tools/smoke-cybercab.cjs`, built `dist/`, Chrome Headless Shell 145, **SwiftShader
  software WebGL**, 320x180): passed with `ready: true`, `errors: []` and exit 0 (about 20 minutes wall
  time, partly contended by a leftover debug browser). A debug run on the same build measured the smoke
  scene's library at 18 texture sets: 3.50 MB (low), 14.00 MB (medium), 56.00 MB (high).
  Module 6 assertions read `surfaceMaterialDiagnostics()` and `pbrDiagnostics()` per tier and check data
  colour spaces, active presets, enhanced/created material counts, tier sizes 128/256/512, anisotropy
  4/8/16, monotonic texture memory, cached set reuse and re-applied 512 px roughness on `high`.

### 6.1 Not verified / limitations

- **Real-GPU visual review and frame time were not performed here.** SwiftShader confirms shader
  compilation, console cleanliness, material wiring and data sizes, not visual quality or hardware speed.
  A hardware pass should compare dry/wet roads, facades, marina wood/rust/glass, car paint finishes and
  interiors at day/night and on low/medium/high.
- No screenshot/before-after artifact was produced for Module 6.
- `aoMap` is not attached to the new materials: generated AO/cavity information would need a second UV
  channel (`uv1`) which most batched world geometry does not carry; screen-space occlusion is covered by
  Module 5 GTAO and the existing contact decals.
- Triplanar mapping remains terrain-only (the world props, buildings and vehicles have usable UVs);
  generic triplanar material shaders would add shader cost and were not needed here.
- Procedural albedo is used for brick/stone/rust/wood/ceramic/sand/gravel presets, while existing
  canvas/photo/canvas albedo atlases are retained for the built world. The generated `brick` preset exists
  in the library and is covered by tests but is not yet assigned to specific Bayside/Vice buildings (the
  existing facades use vertex-coloured stucco atlases; replacing those would change the authored look).
- Module 2 reflections are now merged into `main`; see `docs/graphics/REFLECTIONS.md` for its own real-GPU and motion-ghosting limits.
- Terrain shader and LOD systems were intentionally left unchanged; no seams were introduced.
