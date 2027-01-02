# Visual target

Added 2026-12-29 at the project owner's request: **"this is the level of graphics I want."**

Status: **target captured; first lighting/cloud and PBR surface-material passes implemented; overall visual task IN PROGRESS.** The owner has authorized step-by-step implementation. This document remains the target and comparison checklist, not a claim that the full target has been achieved.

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

## Current state (baseline)

Captured 2026-12-29 from commit `e172780` in headless Chromium with SwiftShader (software rendering), quality `high`. A real GPU may look somewhat different.

| | |
|---|---|
| ![Bayside](current/01-bayside-drive.jpg) Bayside Oceanfront | ![Vice Coast](current/02-vice-drive.jpg) Vice Coast street |
| ![Marina](current/03-vice-marina-on-foot.jpg) Marina, on foot | ![Sunset](current/04-vice-sunset.jpg) Vice Coast, 19:00 |
| ![Cockpit](current/05-cockpit.jpg) First-person cockpit | |

Baseline observations: the translucent blue wedge in the Bayside Oceanfront view (01) was a courier-mission marker, not a rendering defect. The Vice Coast Art Deco streetlamp GLB's strong daytime glow is addressed in the first pass by day/night-controlled cloned emissive material. Other Bayside and street-light cases still need manual review.

## Gap and realistic ambition

The target images come from a native engine with very large art budgets. This game is Three.js/WebGL in a browser with mostly procedural geometry, so **parity is not a realistic goal**. The aim is to move clearly towards this art direction.

## Implementation progress

### First pass: sky, lighting and colour (0.6.5)

Implemented on the integration branch and browser-tested:

- Rounded, warped multi-scale cumulus forms with darker undersides and soft horizon/zenith fade.
- Cheaper environment-reflection cloud coverage and shared cloud masking for night stars.
- Day/night emissive control for the Vice Coast Art Deco streetlamp GLB's `M_Lamp_Glow` material.
- Softer PCF shadows, slightly increased sky/environment fill and a restrained saturation lift.

Verification: 71/71 tests, Vite production build (69 modules), and full Chromium gameplay smoke passed on commit `fcf24d7b18c719f88f24a77a1374993145e9e7d5` (Actions run [52617550312](https://github.com/nielscremieapikeys/AI-Game-made-by-different-chatbots/actions/runs/52617550312)). No screenshot artifact was captured in that run; visual comparison and performance measurement on a real GPU remain open.

### Second pass: PBR surface materials (0.6.6)

Implemented on the integration branch and browser-tested:

- Connected the recovered asphalt roughness texture to both the main road and roadside asphalt materials. Its 4×4 tiling matches the existing asphalt normal-map repeat.
- Added seeded broad and fine roughness variation for sidewalk pavers and concrete.
- Kept the current diffuse/albedo and normal maps. The new roughness maps remain in linear `NoColorSpace`, as required for PBR data channels.
- Added live material diagnostics and Chromium checks for roughness/normal maps on road, asphalt, paver and concrete.

Verification: 72/72 tests, Vite production build (69 modules), and full Chromium gameplay/material smoke passed on commit `652b1ac9f9af849da48c32c258610de72fb324da` (Actions run [52619912474](https://github.com/nielscremieapikeys/AI-Game-made-by-different-chatbots/actions/runs/52619912474)). Browser result: `ready: true`, `errors: []`. No screenshot artifact was captured; visual comparison and performance measurement on a real GPU remain open.

### Remaining graphics work, in order

1. Material extensions: wet/dirt variants, sand, weathered wood, richer facade materials and glossy car-paint reflection review.
2. Water: reflections, depth colour, shoreline foam and wakes.
3. Models: higher-detail cars, a better character with a skeletal rig, facade detail, varied buildings and vegetation. Use assets with a licence that allows redistribution.
4. Effects: dust, mud and water spray, distance haze.
5. Performance: LOD, instancing and streaming so the above stays playable; measure on real hardware.
