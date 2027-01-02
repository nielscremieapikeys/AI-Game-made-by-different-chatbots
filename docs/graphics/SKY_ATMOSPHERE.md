# HDRI sky and atmosphere (Graphics Module 3)

**Status (2027-01-02): implemented and merged into `main` (revision 0.9.2).** Originally built on `graphics/aaa-development` from base `832f8f0`; consolidated `main` passes 217/217 tests and the production build.
Code: `src/game/render/skyModel.js` (new, pure JS), `src/game/render/dayNight.js` (rewritten),
`src/game/render/postprocessing.js` (sky shader library), `src/game/render/water.js` (shared sky
library), `src/game/game/Game.js` (quality + diagnostics).

## 1. What the system does

- One dynamic, physically shaped sky dome replaces the old flat-gradient sky. It has no external
  HDRI file: every frame is evaluated from the shared game clock, weather and camera direction.
- Nine artist-graded keyframes (deep night, night, blue hour, civil twilight, horizon sun, golden
  hour, morning/afternoon, late morning, noon) are blended by sun elevation with a C1 Hermite curve.
- The shader shapes that palette with Rayleigh/Mie single scattering (Kasten-Young air mass,
  Rayleigh and Henyey-Greenstein phase functions, sun-path transmittance, twilight residual).
- Seven day phases are derived from the same clock: `sunrise` 05:00-07:00, `morning` 07:00-11:00,
  `midday` 11:00-14:00, `afternoon` 14:00-17:00, `sunset` 17:00-18:36, `blueHour` 18:36-19:48,
  `night` otherwise. There is no second day/night cycle.
- Clouds: three independently projected layers (high cirrus, warped cumulus/altocumulus with
  directional self-shadowing, low storm deck during overcast), driven by the same weather signal
  (`weather.rain`). Cloud coverage `0.34 .. 0.96` and shader threshold `0.78 .. 0.18` share one
  source of truth. Clear weather leaves open blue sky between separate cumulus masses.
- Night: moon (opposite arc) as soft blue key light with an anti-aliased disc/halo, two small star
  layers with hash early-exit and cloud occlusion, twinkle through `uTime`.
- Weather: overcast desaturates and cools the palette, raises turbidity/haze, lowers Rayleigh,
  covers the sky, dims the sun key (to 24% at full overcast) and raises the soft sky fill.
  Lightning (`weather.flash`) lights the dome, the cloud deck and the hemisphere light; it is
  excluded from the PMREM capture and never baked into fog colour.
- Aerial perspective: `scene.fog` stays `FogExp2`; fog colour is the horizon radiance in the
  camera's forward direction (JS mirror of the dome's `skyBase`), so distant buildings and terrain
  fade into the sky in front of the camera. Density is bounded: clear `2.1e-4 .. 3.4e-4`, rain
  `9.0e-4` (`FOG_DENSITY_RAIN`). With `FogExp2`, 500 m in full rain is ~18% fog and 300 m is ~7%,
  so the city keeps depth while the far horizon dissolves.
- Environment light: PMREM of the sky dome drives `scene.environment` for PBR materials, metal,
  car paint, glass and the sea. Captures use a cheap two-sample cloud path (`uDisc = 0`) and are
  throttled by time, weather, quality and a cooldown.

## 2. Technical approach

### 2.1 Data flow

```
skyModel.js (pure JS, no three.js)
  evaluateSky(state, {time, overcast, flash, viewX, viewZ})
      -> sun/moon directions, colours, intensities, cloud threshold, fog colour, fog density
DayNightSky.update(dt, camera, focus)
      -> uniforms (dO + fO), sun/moon key light, hemisphere light, scene.fog, dome position
      -> environmentNeedsRefresh(...) -> refreshEnvironment() (PMREM, old target disposed)
  sky shader (fO) and ocean shader (dO + skyBase) read the same uniforms
  Game.present(): sky.overcast = weather.rain, sky.flash = weather.flash
  Game.applySettings(): sky.setQuality('low' | 'medium' | 'high')
```

Scattering constants (betas, gain, twilight residual, moon colour) live in `skyModel.js` and are
mirrored one-to-one in the GLSL of `postprocessing.js`.

### 2.2 Atmosphere and dome

| Stage | Implementation |
|---|---|
| Air mass | Kasten & Young (1989), `skyAirMass(cosZenith)`, clamped to `[0,1]` zenith cosine (horizon max 37.9, clamp 42) |
| Rayleigh | phase `0.0596831 * (1 + mu^2)`, betas `(0.046, 0.108, 0.265) * uRayleigh` |
| Mie | Henyey-Greenstein `g = uMieG = 0.78`, betas `(0.017, 0.019, 0.022) * uTurbidity` |
| Transmittance | `exp(-beta * airMass)` along sun and view ray; sun-path reddening at low sun |
| Twilight | residual warm term `0.055 * (1, 0.45, 0.18) * uTurbidity` while the sun is near/below the horizon |
| Palette | keyframes mixed by sun elevation; vertical gradient `mix(horizon, zenith, pow(max(up, 1e-4), 0.44))` |
| Physical shaping | scattering tint luminance-matched to the palette and mixed at `clamp(uRayleigh * 0.42 * (1 - 0.85 * uNight), 0, 0.6)` |
| Sun glow | `uSunColor * (pow(mu, 9) * 0.18 + pow(mu, 220) * 0.9)`; anti-aliased solar disc added by the dome only |
| Horizon haze | `hazeCol = mix(uHorizon, luma(uHorizon), 0.25) + uSunColor * pow(mu, 6) * 0.22`, band `exp(-up * mix(9, 4, uHaze))`, strength `haze * 0.55` |
| Ground bounce | below the eye line the dome falls to `uGroundColor` with `smoothstep(0, 0.4, -d.y)` so PMREM and the ocean reflection see plausible ground light |
| Anti-banding | per-pixel triangular dither in the dome (`±1 LSB`, camera only); second dither in the OutputPass |

Daytime keyframes are deliberately deep and saturated *before* tone mapping because the ACES
output pass compresses and desaturates highlights; e.g. noon zenith `#164dab`, horizon `#89b4de`,
afternoon zenith `#2259a8`, horizon `#a2c7e6`. Night keyframes stay dark (`#050a17` zenith,
`#0e1b31` horizon at deep night; `#060d1e` / `#122142` at night).

### 2.3 Sun, moon and light hand-over

- Sun path: `hourAngle = ((h - 6) / 12) * PI`, altitude `sin(hourAngle) * 1.05`, elevation
  `sin(altitude)`; sunrise in the east (+X) at 06:00, noon high, sunset in the west (-X) at 18:00.
- Moon path: opposite hour angle with its own tilt (`0.85` altitude, `0.7` depth); moonrise at
  sunset, high at midnight, moonset at sunrise.
- `night = 1 - smoothstep(-0.08, 0.14, elevation)`, `daylight = smoothstep(-0.06, 0.12, elevation)`.
- Sun key: `baseLight * smoothstep(-0.035, 0.05, elevation) * (1 - 0.76 * overcast)`.
- Moon key: `0.68 * smoothstep(-0.02, -0.14, elevation) * (1 - 0.55 * overcast)`; it takes over
  when `elevation < -0.035`, with `MOON_COLOR = #7d93c9` (linear).
- Hemisphere fill: `hemiIntensity * (1.08 + 0.2 * overcast) + flash * 2.6`; sky tint is the
  zenith colour blended 55% toward white, ground colour from the keyframes.
- Shadow: existing directional shadow map, texel-snapped to the focus, `radius = 3`; low quality
  switches the shadow map off, medium 1024², high 2048².

### 2.4 Clouds

| Layer | Projection / motion | Detail | Shading |
|---|---|---|---|
| High cirrus | `d.xz / (y + 0.32)`, rotated 0.82/-0.57, scaled `(1.05, 2.45)`, drift `(0.0016, -0.0009)` | domain warp + `uCirrusOctaves` (2/2/3) | 72-100% `uCloudLit`, rim toward sun, moon tint, horizon veil |
| Cumulus / altocumulus | `d.xz / (y + 0.24) * 1.18`, drift `(0.0025, -0.0007)`, puffs drift separately | two-scale domain-warped fBm (`uCloudOctaves` 2/3/4), soft edge `mix(0.13, 0.08, overcast)` | directional self-shadow toward the sun (uniform switch `uCloudSelfShadow`), sun-facing tops lit, deep cores shaded, rim `pow(s, 6)` + `pow(s, 24)`, moon-side light |
| Storm deck (overcast only) | `d.xz / (y + 0.085)` rotated 0.866/0.5, `* 0.62`, faster drift `(-0.0052, 0.0021)` | `uStormOctaves` (1/2/2), threshold `mix(0.86, 0.30, smoothstep(0.05, 0.95, overcast))` | darker mix of shade/lit, lightning brightens (`uFlash`) |

- All layers fade out near the horizon (`smoothstep(0.012, 0.22, d.y)`) and blend into a horizon
  veil, so clouds never cut a hard line at the skyline.
- Cloud colours: keyframe `cloudLit`/`cloudShade`, plus `uCloudRim` (sun-side) and `uCloudMoon`.
  Weather greys and darkens the lit colour (`-30%` at full overcast) and grey-mixes the shade.
- Stars are multiplied by `(1 - cloudCover)` where `cloudCover` is the combined coverage of the
  visible layers, so clouds occlude stars.
- The PMREM environment path (`uDisc < 0.5`) replaces the three layers with two noise samples
  scaled by the same `uCloud` threshold and similar colours.

### 2.5 Environment lighting (PMREM)

- `DayNightSky` keeps a tiny `envScene` with a second mesh that shares the dome geometry and
  material. `refreshEnvironment()` calls `pmrem.fromScene(envScene, 0, 0.1, 2000)` with
  `uDisc = 0` and `uFlash = 0`, assigns `scene.environment = target.texture`, and disposes the
  previous render target. Target width is 256 on every tier.
- `scene.environmentIntensity = Tx(0.8, 0.48, night) * (1 - 0.22 * overcast)`.
- Refresh policy (`environmentNeedsRefresh`, unit tested):
  1. first capture, forced capture (quality change) or quality tier change;
  2. time drift ≥ `envInterval` once the cooldown has elapsed, or immediately for a jump ≥ 1 h
     (debug/time-key changes); the 24 h wrap is handled (`23.98 -> 00.02` is a 0.04 h drift);
  3. at cooldown 0: overcast change ≥ `envOvercastStep` or cloud coverage change ≥ `envCoverageStep`.
  Cooldown starts at `envCooldown` after each capture and is decremented by frame time.

### 2.6 Quality tiers (uniforms only, no shader recompiles)

| Setting | shadow map | cloud layers | cumulus octaves | cirrus octaves | storm octaves | self-shadow | envInterval (h) | envOvercastStep | envCoverageStep | envCooldown (s) |
|---|---|---|---|---|---|---|---|---|---|---|
| low | off (0) | 2 (no storm deck) | 2 | 2 | 1 | 0 | 0.34 | 0.16 | 0.10 | 1.0 |
| medium | 1024² | 3 | 3 | 2 | 2 | 1 | 0.20 | 0.12 | 0.07 | 0.6 |
| high (default) | 2048² | 3 | 4 | 3 | 2 | 1 | 0.10 | 0.08 | 0.05 | 0.35 |

`Game.applySettings` routes the graphics quality setting to `sky.setQuality(t)`, which writes the
uniforms, calls `setShadowQuality(preset.shadowSize)` and requests one forced environment capture.
The shader loops keep constant bounds and break on a uniform (`if (float(i) >= octaves) break;`).

## 3. Integration points and module boundaries

- **Weather** (`render/weather.js`, unchanged): `Game.present()` copies `weather.rain` and
  `weather.flash` into `sky.overcast` / `sky.flash`. Rain ramps up/down in about 4 s; the sky
  follows the same signal, so overcast, storm deck, fog density/colour, sun dimming and cloud
  colours move together with rain, wetness and the planar road mirror.
- **Water** (`render/water.js`): uses the shared `dO` library and uniforms spread from the sky,
  calls `skyBase(r)` for reflections and reads `uFogColor`/`uFogDensity` from `scene.fog`.
  A duplicate `uniform float uNight` declaration was removed.
- **Terrain, materials, city**: all use `scene.fog` (`FogExp2`), sun/hemisphere lights and
  `scene.environment`; no per-material changes were needed. Night filters still receive
  `this.sky.night` through `renderer.setNight`, `world.setNight`, `vice.setNight`, `viceMarina.setNight`.
- **Module 1 (God Rays & Sun Shafts)**: now implemented and merged into `main` (see
  `docs/graphics/GOD_RAYS.md`); its pass uses the sun direction, cloud threshold and scene depth after
  the scene pass and before AO. The in-dome sun-shaft term (`sunShafts`, `sunRayBands`,
  `sunRayFalloff`, `hazeVariation`) remains in `fO` as low-quality/fallback rendering.
- **Module 2 (Reflections, `docs/graphics/REFLECTIONS.md`)**: now merged into `main`. Its local probe,
  planar mirrors and screen-space reflections reuse `skyBase`/`dO` uniforms, the `skyDiagnostics()` state
  and the PMREM target managed by `DayNightSky.refreshEnvironment()`; the hooks in
  `postprocessing.js`, `weather.js`, `water.js` and `Game.js` keep the same public API.
- **Debug API** (`?debug`): `time(h)`, `renderSky()` (now also syncs overcast/flash from the
  weather model), `skyDiagnostics()`, `snapshot()` (renders one frame and returns the WebGL canvas
  as a PNG data URL; used for software-GL visual checks because Playwright's compositor
  screenshot stalls on SwiftShader).

## 4. Performance notes

- `evaluateSky` JS cost: **0.0035 ms per call** (3.5 µs; 200,000 iterations on the shared VM CPU).
  `horizonFogColor` alone: 0.0014 ms per call.
- Quality changes never recompile the sky shader (no `defines`, no `needsUpdate`).
- Uniform-bounded cloud octaves: 2/3/4 for cumulus, 2/2/3 for cirrus, 1/2/2 for storm (storm deck
  only exists when overcast > 0.04).
- Star layers exit on the first hash for ~99.7% of sky cells; stars and the sun disc are skipped in
  the PMREM path; PMREM clouds use two noise samples instead of three full layers.
- PMREM captures are throttled by the policy above (typically ≤ 10 per game hour on high, far fewer
  on low) and are never run per frame in steady state.
- No new render passes, render targets, textures or dependencies were added; the PMREM target is
  reused and the old one disposed on every refresh.
- **Not measured:** real-GPU frame time or profiling. The software-GL Chromium runs used for visual
  checks are not representative of GPU frame time.

## 5. Files

| File | Change |
|---|---|
| `src/game/render/skyModel.js` | New pure model: keyframes, quality presets, sun/moon path, phases, scattering helpers, `skyBaseAt`/`horizonFogColor`, `evaluateSky`, `environmentNeedsRefresh`, `FOG_DENSITY_RAIN`, `MOON_COLOR` |
| `src/game/render/postprocessing.js` | `dO` sky library (shared uniforms, `skyAirMass`, phases, `skyScattering`, `skyBase`), `fO` dome (sun shafts, disc, moon, three cloud layers, storm deck, lightning, stars, dither), `pO` re-export of `SKY_PROFILES`, dither in the output pass |
| `src/game/render/dayNight.js` | Rewritten `DayNightSky`: uniforms, quality tiers, PMREM capture/policy/dispose, sun/moon/hemi lights, fog, dome follow, `diagnostics()`, `dispose()` |
| `src/game/render/water.js` | Removed duplicate `uniform float uNight`; uses the shared `dO` uniforms |
| `src/game/game/Game.js` | `applySettings` → `sky.setQuality(t)`; `skyDiagnostics()` spreads `sky.diagnostics()`; debug `snapshot()`; `renderSky()` syncs weather overcast/flash |
| `tests/sky-atmosphere.test.mjs` | New: 13 tests (phases, sun/moon paths, continuity, palette, weather, fog bounds, horizon fog colour, air mass, PMREM policy, quality presets, shader/wiring markers, micro-benchmark) |
| `tools/smoke-cybercab.cjs` | Extended browser smoke: 7 phases, PMREM refresh behaviour, rain/drying sky coupling, bounded fog, quality tier uniforms and restores |

## 6. Verification

- Current consolidated `main` (2027-01-02, `1ed2fbe`): `npm test` **217/217 passed** and `npm run build`
  **passed**. The detailed counts and visual checks below are the historical verification on the original
  branch before consolidation.
- `npm test`: 95/95 passed (82 existing + 13 new tests in `tests/sky-atmosphere.test.mjs`).
- `npm run build`: passed (70 modules).
- Headless Chromium smoke (`tools/smoke-cybercab.cjs`): passed, `ready: true`, `errors: []`.
  It checks the seven phases, PMREM refresh per time change and steady-state throttling,
  rain/drying sky coupling (overcast 1 -> 0.44, coverage 0.96 -> 0.61, fog 9.0e-4 -> 5.3e-4),
  bounded fog, sun dimming in rain (3.40 -> 0.81 at midday) and the low/medium/high uniforms.
  The local run used a temporary 320x180 viewport runner because of SwiftShader frame times; the
  committed runner (`tools/smoke.cjs`, 960x540) and CI config are unchanged.
- Visual check: real WebGL frames at 640x360 in headless Chromium (SwiftShader), captured through
  the debug `snapshot()` and inspected: Bayside noon, afternoon, sunrise, sunset, blue hour, night
  and rain (midday); Vice Coast sunset at (2453, -60). Not viewed: morning 09:00, low/medium
  quality frames, real-GPU rendering. The paid cloud-browser preview could not be evaluated
  because the software-rendered scene starved its interaction commands.
- Not measured: real-GPU frame time or profiling. See `CHANGELOG.md` (entry `0.7.0`) and
  `CURRENT_STATE.md` for the full record.
