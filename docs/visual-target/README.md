# Visual target

Added 2026-12-29 at the project owner's request: **"this is the level of graphics I want."**

Status (2027-01-02, revision 0.9.8): **target captured; several graphics modules are now implemented and merged on `main`, and the loading screen uses a fully 3D story film built from code with Three.js (Curb Pickup uses the in-game gold Cybercab model seen from its front-left quarter across the street); overall visual task remains IN PROGRESS.** The owner has authorized step-by-step implementation. This document remains the target and comparison checklist, not a claim that the full target has been achieved.

## Reference images (supplied by the owner)

These are third-party images (GTA VI material and a modded GTA V screenshot, rights with Rockstar Games and the respective authors). They are here for art direction only. Never use them, or anything traced or extracted from them, as game textures, models, logos or branding. Game brands stay fictional. This repository is public; remove the files if a rights holder asks.

| Image | What to take from it |
|---|---|
| ![Dirt bikes and jetski](target/01-dirtbike-and-jetski.png) | Dust and spray particles, rough terrain and rocks, dense vegetation, reflective water with wakes, low-sun sky with volumetric clouds |
| ![Aerial view](target/02-aerial-city-freefall.png) | City density and variety seen from above, canals and bridges, long draw distance, aerial haze, soft shadows |
| ![Muddy off-road car](target/03-muddy-offroad-muscle-car.png) | Wet mud with reflections, tyre spray, dirt on paint, rich car materials and detail, overcast lighting |
| ![Street and dock](target/04-third-person-street-and-dock.png) | Believable human character, asphalt wear and road markings, clear turquoise water, weathered wood, lush planting |
| ![Sunny boulevard](target/05-sunny-boulevard-chase-cam.png) | Saturated sunny grade, big cumulus clouds, glossy car paint, detailed facades, street furniture, palms |

The images also show dirt bikes, a jetski, skydiving and off-road trucks. These are **not** confirmed as gameplay scope; only the graphics level was requested. Ask the owner before adding them.

Further references (link only, not copied): [official GTA VI screenshots](https://www.rockstargames.com/VI/media/screenshots), [GTA VI launch gallery](https://www.rockstargames.com/newswire/article/39ak81277255o9/explore-the-grand-theft-auto-vi-launch-gallery).

## Baseline screenshots

Captured 2026-12-29 from commit `e172780` in headless Chromium with SwiftShader (software rendering), quality `high`. A real GPU may look somewhat different.

| | |
|---|---|
| ![Bayside](current/01-bayside-drive.jpg) Bayside Oceanfront | ![Vice Coast](current/02-vice-drive.jpg) Vice Coast street |
| ![Marina](current/03-vice-marina-on-foot.jpg) Marina, on foot | ![Sunset](current/04-vice-sunset.jpg) Vice Coast, 19:00 |
| ![Cockpit](current/05-cockpit.jpg) First-person cockpit | |

Baseline observations: the translucent blue wedge in the Bayside Oceanfront view (01) was a courier-mission marker, not a rendering defect. The Vice Coast Art Deco streetlamp GLB's strong daytime glow was addressed by the first lighting pass. No fresh full visual capture set of consolidated `main` exists yet; the baseline images remain a reference point.

## Gap and realistic ambition

The target images come from a native engine with very large art budgets. This game is Three.js/WebGL in a browser with mostly procedural geometry, so **parity is not a realistic goal**. The aim is to move clearly towards this art direction.

## Implementation progress

Historical milestones (details in `CHANGELOG.md` and `docs/graphics/`):

- **0.6.5 (2026-12-29):** first lighting pass: rounded clouds, cheaper reflection-map clouds, day/night lamp emissives, softer shadows, restrained saturation.
- **0.6.6 (2026-12-29):** first PBR surface-material pass: asphalt roughness texture wired to road/asphalt, generated linear roughness for pavers and concrete.
- **0.6.7–0.6.9 (2026-12-29/30):** terrain Phase 1: packed data texture, triplanar rock, wet shoreline, biome transitions, 56/28 HIGH/LOW lattice, feathered roadbed clearance and conforming borders.
- **0.7.x (2026-12-30):** graphics Modules 1–6: god rays, HDRI sky and atmosphere, cascaded shadows, GTAO ambient occlusion, procedural PBR material library, reflections.
- **0.8.0 (2026-12-31):** Module 8 vegetation and Module 2 reflections modifications; **0.9.0/0.9.1 (2027-01-01/02):** Module 13 dynamic weather, Module 15 streetscape, cinematic loading, interactions; **GTAO horizon fix** applied on `main` in commit `2871720`.

Current state on `main` (2027-01-02, revision 0.9.8, code commit `2492336`):

- Merged and unit-tested: terrain Phase 1, Modules 1–6, Module 8 vegetation, Module 13 weather, Module 15 streetscape, six walkable venues, the fully 3D loading film (four live Three.js story worlds with lighting, particles, HDR targets, ACES tone mapping, crossfades and film UI; Curb Pickup shows the in-game gold Cybercab `aurum_cab.glb` from its front-left quarter across the street through a long lens, with a roof-hinged wing door, an articulated sit-in, an extended hotel row and dolly-back portrait framing; no image, video, font or audio files) and the startup/adaptive rendering pass (`e57d6f0`: streamed terrain, bounded GLB decode concurrency, adaptive internal render resolution).
- Verified in this pass: `npm test` 233/233 and `npm run build` on `2492336`; a real loading-screen probe (Curb Pickup at 15%, GLB HTTP 200, empty console), a temporary seek page and an overlay-layout replica confirmed all four 3D loading scenes, the front-left-quarter camera, the in-game Cybercab GLB load, the animated sit-in and the portrait framing. Browser loading completion was not observed because the cloud browser slowed once the full game scene started.
- Still open: real-GPU visual comparison for every module, before/after captures on hardware, frame-time and memory measurements, and the remaining gaps below. Module 7 volumetrics and Modules 10–12 exist only on retained branches, not on `main`.

### Remaining graphics work, in order

1. Real-GPU visual review at Low/Medium/High: sky, shadows, AO, reflections, PBR, weather, vegetation, streetscape, interiors and the 3D loading film; capture fresh comparison images, review motion at 60 fps and check on a physical phone.
2. Material extensions: richer wet/dirt variants, sand, weathered wood, facade detail and glossy car-paint reflection tuning.
3. Water and effects: shoreline foam, wakes, spray/dust and sand/wood variants (parts of water/weather/vegetation/streetscape already exist).
4. Models: higher-detail cars and a better rigged character, varied facades/buildings and source-faithful interior art where assets allow.
5. Performance: LOD, instancing, streaming and measured hardware frame time/draw calls/memory so the above stays playable.
