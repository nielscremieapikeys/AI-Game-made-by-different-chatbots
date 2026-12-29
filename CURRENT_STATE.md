# Current project state

**Project revision:** 0.1.0
**Updated:** 2026-12-29 (Claude)
**Phase:** Playable browser game on the recovered Bayside runtime; Cybercab integration next

## Run it
```
npm install
npm run dev            # http://127.0.0.1:5173  (add ?debug for window.bayside)
npm run build          # dist/
npm test               # TypeScript core + data tests (16)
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

## Not done yet
No Cybercab content is in the running game yet (world data, GLB models, audio, weather/police/HUD extras). See TASKS.md.

## Note on branch `integration/chatgpt-playable-foundation`
Its blockout world and placeholder vehicle were not merged (superseded by the full Bayside runtime). Its extracted Cybercab datasets (`public/data/cybercab/source-datasets.json`) are useful input for the next step.

## Immediate next action
Inventory the Cybercab runtime-only features, then bring its world (Ocean Drive / city data), GLB assets and audio into `src/game/` as a second district connected to the island by road.
