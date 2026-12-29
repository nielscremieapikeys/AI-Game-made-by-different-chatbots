# Current project state

**Project revision:** 0.5.8
**Updated:** 2026-12-29 (ChatGPT integration branch)
**Phase:** Playable Bayside/Vice Coast runtime; Cybercab vehicles, full Robotaxi and Taxi Mode passenger lifecycles, police siren, night graphics, both-city street lighting, marina practical lighting, gently animated moored boats, denser near-field ocean tessellation and three walkable Vice Coast interiors verified in headless browser on `integration/cybercab-player-vehicles`; public Vercel test site is live; manual visual review and full source-world/performance integration remain open

## Run it
```
npm install
npm run dev            # http://127.0.0.1:5173  (add ?debug for window.bayside)
npm run build          # dist/
npm test               # TypeScript core + data and Cybercab tests (47)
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
Simplifications versus the Cybercab source: all streets are two-lane (source: up to four), the return street (x=-65.5) and the z=-370 street are omitted, every 2nd palm and 3rd street lamp is placed. The marina pier now includes a sloped boardwalk, four finger piers, six moored launches, six practical dock lights and gentle swell-driven boat motion. The hotel lobby, nightclub and boutique are walkable interiors with Rapier collision.

## Cybercab vehicle and emergency-lighting integration (0.4.0 work branch)

Implemented on `integration/cybercab-player-vehicles`:
- Preloads the Aurum cab, Miami sedan and coastal SUV GLB assets through the existing Vice Coast asset pipeline.
- Adds three dealership catalogue entries: Aurum GT, Coastal Cyber SUV and Miami Police Interceptor.
- Adapts the source GLB axis basis and fits each model to the chassis dimensions before display.
- Reuses the existing Bayside/Rapier vehicle controller and animated wheel rig for player-owned Cybercab vehicles.
- Uses the same Aurum GLB asset for the autonomous Robotaxi visual.
- Routes the shared EV, tyre, wind, brake, traffic, weather, impact, Robotaxi and police siren cues to the supplied Cybercab OGG assets.
- Adds a J-key police siren toggle for the police interceptor; the siren uses the source wail/yelp loops and drives an alternating red/blue roof lightbar.
- Adds automated tests for axis conversion, model fitting, wheel-mesh isolation, catalogue mappings, 28 audio files, the police lightbar and real Rapier vehicle updates.

Verified by GitHub Actions on 2026-12-29: 43/43 automated tests pass; Vite production build passes (65 modules); Playwright headless Chromium confirms all three dealer GLBs load, Aurum GT purchase/driving reaches ~15 m/s on Marine Drive, the Robotaxi renders the shared Aurum GLB with four visible animated wheel assemblies, and the police interceptor can be bought after expanding the garage, driven and toggled with J. The police siren and alternating red/blue lightbar switch off correctly. The same browser run checks day/sunset/night sky profiles, night-adaptive bloom, bounded streetlight pools in both cities, six warm marina practical lights, six moored boats animated against the swell, dense near-field ocean mesh, and entry/exit in all three interiors (hotel lobby, nightclub and boutique); an actual Bayside-to-Vice Coast autopilot route gains progress, stays within the route corridor and cancels cleanly; Robotaxi summons and reaches the curb, boards the on-foot player, routes to Courier Depot, records the fare debit and ride history, and exits back to walking mode; rain activates droplets, wet-road shader uniforms and a real planar reflection pass; the wet surface begins drying after clearing rain; and pedestrian navigation connectivity includes all 60 Vice Coast signalised approaches. No console/network errors were reported. Manual hardware-accelerated visual review of GLB orientation/scale, first-person visibility, Robotaxi door animation and room art direction remains open. Screenshots are optional in CI because SwiftShader readback can stall.

## Vercel test deployment (0.5.8)
- Public test site: https://ai-game-made-by-different-chatbots.vercel.app
- Vercel deployment: `dpl_HxXmrT7PiQ1rk2Y4M8fUHRbUYax7`, state `READY`.
- Source: `integration/cybercab-player-vehicles` at commit `a9c0b8827fe7ffd1cdcb4af302d1ad878cc1d88e`.
- Dedicated project `ai-game-made-by-different-chatbots`; the previous Bayside Vercel projects and GitHub `main` were not changed. The repository is not connected through Vercel Git integration, so new revisions are deployed manually after CI passes.

## Remaining work
Manual hardware-accelerated visual review/refinement of Cybercab GLB orientation, materials, wheel alignment, first-person visibility and Robotaxi door animation; deeper source-faithful Cybercab sidewalk/crosswalk/signal/curb-stop integration; additional venues and marina/coastal detail; and measured real-GPU frame time. Automated headless browser regression now covers the complete Robotaxi and Taxi Mode passenger/fare lifecycles, the 142 Vice Coast road segments, all 60 signalised crossing approaches, weather/reflections and all three interiors. See TASKS.md.

## Note on branch `integration/chatgpt-playable-foundation`
Its blockout world and placeholder vehicle were not merged (superseded by the full Bayside runtime). Its extracted Cybercab datasets (`public/data/cybercab/source-datasets.json`) are useful input for the next step.

## Immediate next action
Perform a manual hardware-accelerated visual review of vehicle GLBs, water, marina and interiors, then measure frame time, draw calls, memory and asset loading on a real GPU. The CI runner uses software WebGL and cannot certify hardware performance.
