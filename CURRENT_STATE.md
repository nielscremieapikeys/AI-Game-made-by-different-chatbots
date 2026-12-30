# Current project state

**Project revision:** 0.2.0
**Updated:** 2026-12-30 (Module 10 ocean on branch `graphics/module-10-water`)
**Phase:** Playable browser game on the recovered Bayside runtime; Module 10 water integrated; Cybercab integration next

## Run it
```
npm install
npm run dev            # http://127.0.0.1:5173  (add ?debug for window.bayside)
npm run build          # dist/
npm test               # TypeScript core + data + ocean tests (27)
npm run build && SMOKE_SCRIPT=tools/smoke-play.cjs node tools/smoke.cjs   # headless browser check (needs Playwright + Chromium)
npm run build && node tools/smoke-water.cjs out/smoke-water               # headless ocean checks + screenshots (needs Playwright + Chromium)
```

## What works now
The complete Bayside Island Garage Edition game runs from editable modules in `src/game/` with npm `three@0.188.0` and Rapier: island world, driving, on foot, garage/collection/customisation/repair, dealership, traffic, pedestrians, signals, Robotaxi/Summon/Taxi Mode, Reality View, smartphone apps, economy/missions, day-night, rain, audio, saves. Controls ZQSD/WASD.

Verified 2026-12-29 (headless Chromium, software WebGL): boots without console errors; car accelerates to 111 km/h in gear 3; phone opens; on-foot mode works. Other listed features come from the source game and have **not** each been re-tested yet. Frame rate not measured (no GPU).

## Module 10 - Ocean & water (branch `graphics/module-10-water`)
The legacy `TA` ocean was replaced by `src/game/render/water/` behind the `src/game/render/water.js` wrapper (same `TA`/`EA`/`bA` exports). It renders one camera-centred mesh with 8 Gerstner waves + 4 detail waves, shared sky uniforms, planar reflection and depth-aware refraction targets, seabed-depth colouring, shoreline breakers/swash, pier/object foam rings, rain ripples and lightning flash. Quality follows the game setting: `low` adds no passes, `medium` uses reduced targets and alternates passes, `high` renders both half-resolution passes every frame. Details and limits: `docs/graphics/WATER.md`.
Verified 2026-12-30: `npm test` 27/27, `npm run typecheck` exit 0, `npm run build` OK; `tools/smoke-water.cjs` rendered 9 scenarios in headless Chromium (software WebGL) with no console errors and `gl.getError() === 0` at 1152x648, including low/medium/high switching and a 64 km/h gameplay drive. Real-GPU frame rate not measured. Vercel preview still needs credentials.

## Source layout
- `src/main.js` - preloads the model pack, then imports the game.
- `src/game/<domain>/*.js` - recovered Bayside source. **This is now the source of truth; do not regenerate it from the archive.** Many local identifiers are still minified; rename as you touch code.
- `public/assets/bayside/` - textures, audio and `models.bin` extracted from the HTML.
- `src/contracts`, `src/core`, `src/world/*.ts`, `src/index.ts` - earlier TypeScript vehicle/data foundation (ChatGPT). Tested, but **not used by the running game yet**.

## Vice Coast (new in 0.2.0)
`src/game/world/viceLayout.js` (land, roads, junctions, places) and `viceCity.js` (visuals, colliders). Adding roads/junctions there automatically feeds traffic, pedestrians, robotaxi, signals and maps.
Verified: causeway crossing at 140 km/h, autopilot drives to a Vice destination, no console errors.
Simplifications versus the Cybercab source: all streets are two-lane (source: up to four), the return street (x=-65.5) and the z=-370 street are omitted, every 2nd palm and 3rd lamp is placed, marina pier and interiors are not built yet.

## Not done yet
Cybercab vehicles (GLB models in `public/assets/cybercab/models/`, three tuning presets), Cybercab audio (`public/assets/cybercab/audio/`), police siren, weather sounds, venues/interiors, marina. See TASKS.md.

## Note on branch `integration/chatgpt-playable-foundation`
Its blockout world and placeholder vehicle were not merged (superseded by the full Bayside runtime). Its extracted Cybercab datasets (`public/data/cybercab/source-datasets.json`) are useful input for the next step.

## Immediate next action
Add the Cybercab vehicles to the dealership/robotaxi, then wire the Cybercab audio into `AudioEngine`, then venues/interiors.
