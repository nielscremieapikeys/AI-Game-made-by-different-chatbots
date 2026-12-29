# Current project state

**Project revision:** 0.3.0
**Updated:** 2026-12-29 (ChatGPT integration branch)
**Phase:** Playable Bayside runtime; Cybercab vehicle/audio integration and browser verification in progress on `integration/cybercab-player-vehicles`

## Run it
```
npm install
npm run dev            # http://127.0.0.1:5173  (add ?debug for window.bayside)
npm run build          # dist/
npm test               # TypeScript core + data and Cybercab tests (22)
npm run build && SMOKE_SCRIPT=tools/smoke-play.cjs node tools/smoke.cjs   # headless browser check (needs Playwright + Chromium)
```

## What works now
The complete Bayside Island Garage Edition game runs from editable modules in `src/game/` with npm `three@0.188.0` and Rapier: island world, driving, on foot, garage/collection/customisation/repair, dealership, traffic, pedestrians, signals, Robotaxi/Summon/Taxi Mode, Reality View, smartphone apps, economy/missions, day-night, rain, audio, saves. Controls ZQSD/WASD.

Verified 2026-12-29 (headless Chromium, software WebGL): boots without console errors; car accelerates to 111 km/h in gear 3; phone opens; on-foot mode works. Other listed features come from the source game and have **not** each been re-tested yet. Frame rate not measured (no GPU).

## Source layout
- `src/main.js` - preloads the model pack, then imports the game.
- `src/game/<domain>/*.js` - recovered Bayside source. **This is now the source of truth; do not regenerate it from the archive.** Many local identifiers are still minified; rename as you touch code.
- `public/assets/bayside/` - textures, audio and `models.bin` extracted from the HTML.
- `src/contracts`, `src/core`, `src/world/*.ts`, `src/index.ts` - earlier TypeScript vehicle/data foundation (ChatGPT). Tested, but **not used by the running game yet**.

## Vice Coast (new in 0.2.0)
`src/game/world/viceLayout.js` (land, roads, junctions, places) and `viceCity.js` (visuals, colliders). Adding roads/junctions there automatically feeds traffic, pedestrians, robotaxi, signals and maps.
Verified: causeway crossing at 140 km/h, autopilot drives to a Vice destination, no console errors.
Simplifications versus the Cybercab source: all streets are two-lane (source: up to four), the return street (x=-65.5) and the z=-370 street are omitted, every 2nd palm and 3rd lamp is placed, marina pier and interiors are not built yet.

## Cybercab vehicle integration (0.3.0 work branch)

Implemented on `integration/cybercab-player-vehicles`:
- Preloads the Aurum cab, Miami sedan and coastal SUV GLB assets through the existing Vice Coast asset pipeline.
- Adds three dealership catalogue entries: Aurum GT, Coastal Cyber SUV and Miami Police Interceptor.
- Adapts the source GLB axis basis and fits each model to the chassis dimensions before display.
- Reuses the existing Bayside/Rapier vehicle controller and animated wheel rig for player-owned Cybercab vehicles.
- Uses the same Aurum GLB asset for the autonomous Robotaxi visual.
- Routes the shared EV, tyre, wind, brake, traffic, weather, impact and Robotaxi cue mappings to the supplied Cybercab OGG assets.
- Adds automated tests for axis conversion, model fitting, wheel-mesh isolation and catalogue mappings.

Still pending real-browser verification: visual orientation/scale of each GLB, showroom previews, first-person visibility, wheel alignment while driving, Robotaxi door/wheel animation and the police lightbar under day/night lighting. A Playwright test now exercises the dealer, purchase, player driving and Robotaxi model path; the CI run is pending. The Robotaxi keeps its previous interaction rig hidden for compatibility; the Aurum exterior is the new visible model.

## Not done yet
Police siren behavior, venues/interiors and marina; browser verification and refinement of the new Cybercab GLB integration are still pending. See TASKS.md.

## Note on branch `integration/chatgpt-playable-foundation`
Its blockout world and placeholder vehicle were not merged (superseded by the full Bayside runtime). Its extracted Cybercab datasets (`public/data/cybercab/source-datasets.json`) are useful input for the next step.

## Immediate next action
Complete the Playwright browser checks, correct any GLB orientation/handling/Robotaxi issues, then add police siren behavior and continue with venues/interiors.
