# Visual target

Added 2026-12-29 at the project owner's request: **"this is the level of graphics I want."**

Status: **target only. Nothing described here is implemented.** Do not start visual implementation from this document until the owner asks for it.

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

Observed while capturing, not yet investigated: a large translucent blue wedge covers the right side of the Bayside Oceanfront view (01); street lamps glow strongly in daylight (02, 05).

## Gap and realistic ambition

The target images come from a native engine with very large art budgets. This game is Three.js/WebGL in a browser with mostly procedural geometry, so **parity is not a realistic goal**. The aim is to move clearly towards this art direction.

Candidate work, in rough order of visible gain per effort (not planned or started):

1. Lighting and grade: physically based sky with cumulus clouds, image-based ambient light, filmic tone mapping, better shadows, ambient occlusion, fix daytime lamp glow.
2. Materials: detailed asphalt, sidewalk, sand and wood textures; glossy car paint with environment reflections; wet and dirty variants.
3. Water: reflections, depth colour, shoreline foam, wakes.
4. Models: higher-detail cars, a better character with a skeletal rig, facade detail, varied buildings, vegetation. Needs assets with a licence that allows redistribution.
5. Effects: dust, mud and water spray, distance haze.
6. Performance: LOD, instancing and streaming so the above stays playable; measure on real hardware.
