# BAYSIDE loading film and archived cinematics

**Status (2027-01-02, revision 0.9.9):** the active loading screen plays a **fully 3D animated film built from code with Three.js** (`src/loading/filmCinematicPlayer.js`, `filmTimeline.js`, `filmScenes.js`, `src/loading/scenes3d/`; DEC-039, DEC-040, DEC-041). No image, still, video, font or audio files are used by the player; its only external asset is the game's own 3D Cybercab `aurum_cab.glb`, loaded in Curb Pickup. The seven rendered Blender scenes, posters and media report described below remain on `main` as the original archived sequence and legacy `videoCinematicPlayer.js` pipeline (DEC-031); `src/main.js` no longer starts them.

## Active 3D story film

| Order | Scene title | 3D builder | Story action |
|---|---|---|---|
| 01 | Curb Pickup | `scenes3d/cybercabPickup.js`, `scenes3d/cybercabAsset.js` | At dusk the camera stands further down the near pavement on the opposite side of the street and looks back through a 12-degree long lens from the car's front-left quarter, so the front reads slightly wider than the side; it then cuts to a closer same-side camera while the rider climbs in, to a centred cabin camera through the windscreen as the door starts closing, and to a fixed road camera behind the car as it leaves: a rider waits on the far pavement, checks a phone and hails the in-game gold Cybercab (`aurum_cab.glb`, the same robotaxi model as in the game) as it glides in and parks across the road. Its camera-side wing door lifts on a roof-edge hinge; the rider walks around the nose, climbs in with bent knees, tucks their feet and sits visibly inside before the door closes and the car pulls away to the right. |
| 02 | Jewelry Heist | `scenes3d/jewelryGetaway.js` | In the rain a robber bursts out of the JEWELERS shop with a beige duffel bag, runs around the nose of a low getaway coupe, dives in and the car launches with red tail lights, smoke and spray. |
| 03 | Afternoon at the Pond | `scenes3d/parkPond.js` | An elderly silver-haired couple on a sunny park bank tosses breadcrumbs; five ducks (mallard, white, brown) and three ducklings bob on the lily-pad pond with ripples, reeds, trees and a bench. |
| 04 | Casino Lights | `scenes3d/casinoFloor.js` | Four players stand at four themed slot machines (LAGOON, NEON, DIAMOND, LUCKY) with spinning 3D reel drums; DIAMOND locks 7-7-7, the JACKPOT sign and topper flare, coins and confetti burst and the winner turns with raised arms. |

- Every frame is real 3D geometry created at runtime with Three.js `0.188.0` from primitive meshes: boxes, rounded boxes, spheres, cylinders, cones, capsules, tori, octahedra and instanced 3D block-letter signs. `src/loading/scenes3d/kit.js` provides the shared building blocks: articulated people with pivoted capsule limbs, vehicles, sky-gradient dome, soft radial-falloff glow billboards and blob shadows, rain, trees, floating particles and portrait-aware camera framing. Curb Pickup replaces its primitive fallback car with the game's own gold Cybercab `aurum_cab.glb` (2.9 MB, no textures), normalized to 1.95 x 1.22 x 4.5 m, with `Door_L` re-hinged at the roof edge and a code-built PMREM studio environment applied only to the car materials; the rider rig has knee joints for the climb-in and seated pose. For the angled view the hotel row extends six façades further left with four halo-only lamps and three more palms, the BAYSIDE sign sits on the hotel at x=-15.3, and a ground plaza behind the near pavement supports the `dolly` pull-back in `frameCamera` for portrait screens. There are no image, video, font or audio assets; the old JPEG stills were removed in `a658f9e`, the 2D Canvas scenes were replaced in `cf35213`, Curb Pickup gained the in-game Cybercab and articulated sit-in in `469bca9`, and its front-left-quarter long-lens camera arrived in `2492336`.
- Rendering: the player draws the outgoing and incoming worlds into linear HDR render targets (half-float when supported, 2× MSAA) and a fullscreen composite shader crossfades them with ACES tone mapping, sRGB output and a subtle vignette. Timeline: 9 s per scene, 1.5 s crossfade, 36 s seamless loop at 24 fps pacing; a shared clock drives slow camera drift and scene action continues through the crossfade and cut. `prefers-reduced-motion` renders a fixed representative 3D pose per scene.
- Player: capped DPR (1.5×) and pixel budget (~2.3M), resize/visibility handling, context-loss handling, `diagnostics()`, full disposal of geometries/materials/targets/context and a CSS gradient fallback when WebGL is unavailable. Portrait screens pull the camera back so the pickup, heist, couple/ducks and jackpot stay in frame; Curb Pickup uses `frameCamera`'s `dolly` mode to pull straight back along the view line and keep its front-left-quarter angle. The player is loaded on demand so the entry chunk stays small; film output is its own `filmCinematicPlayer` chunk beside the shared Three.js chunk.
- Verified: a real dev-server loading-screen probe rendered the WebGL 3D film with **Curb Pickup** at 15% progress (“Core engine and interface”), loaded the Cybercab GLB with HTTP 200, with no console errors, warnings or failed requests (requestAnimationFrame was slowed in the probe so the cloud browser stayed responsive under software rendering); the 15% Curb Pickup frame is the preview image below. Earlier short probes showed the caption advancing to **Jewelry Heist** at 25–33% loading. The cloud browser slowed down once the full software-rendered game scene started, so loading completion and player disposal were not observed. All four scenes and key beats were inspected through temporary seek and overlay-layout pages (removed), including the front-left-quarter angle, arrival, phone wait, hail, roof-hinged door, walk around the nose, climb-in, seated pose with tucked feet, door close, departure and the dolly-back portrait view (324×576); diagnostics reported `assets.cybercab: 'in-game-cybercab'`, 609 meshes / 8 lights for Curb Pickup. Unit coverage: `tests/film-loading.test.mjs` (6 tests, including the front-left-quarter projection check that the front reads at least 5% wider on screen than the side and the portrait dolly) within the 233-test suite on `main` at `c9207a0`; `npm run build` passes (`filmCinematicPlayer` 73.48 kB / 27.76 kB gzip, separate `GLTFLoader` chunk 52.22 kB / 15.18 kB gzip). Full Chromium smoke, real-GPU 60 fps review, browser loading completion/disposal and a physical phone check remain open.

![Live 3D loading film preview: Curb Pickup at 15% from the front-left quarter](loading-film-preview.jpg)

## Original rendered Blender sequence (archived pipeline)

The sections below document the archived DEC-031 rendered video pipeline and its seven original scenes. It remains in the repository and passes its legacy tests, but the active loading screen uses the live 3D film above.

## Source of truth

`tools/cinematic/render_scenes.py` builds all geometry, materials, lights,
animation and cameras procedurally with Blender 5.x. It reads no external
assets. The seven editable projects are saved as `.blend` files under
`tools/cinematic/blend/`.

| Scene ID | File prefix | Composition |
|---|---|---|
| `island-arrival` | `01-island-arrival` | Aerial approach over an original island and coastal city |
| `city-traffic` | `02-city-traffic` | Busy intersection with independent traffic and pedestrians |
| `beach-life` | `03-beach-life` | Beach foreground, ocean waves, palms, people and distant cars |
| `rainy-downtown` | `04-rainy-downtown` | Rainy night street with wet reflections and illuminated windows |
| `night-traffic` | `05-night-traffic` | Night avenue, moving traffic, light trails and skyline |
| `sports-car` | `06-sports-car` | Original sports car with dynamic tracking camera |
| `coastal-highway` | `07-coastal-highway` | Coastal road, ocean, vegetation and moving vehicle |

## Render

Set `BLENDER` to a local Blender 5.x executable. From the repository root:

```bash
for scene in island-arrival city-traffic beach-life rainy-downtown night-traffic sports-car coastal-highway; do
  "$BLENDER" --background --factory-startup \
    --python tools/cinematic/render_scenes.py -- \
    --scene "$scene" --start 1 --end 240 \
    --output "${TMPDIR:-/tmp}/bayside-original-frames"
done
```

The generator writes 1920×1080 PNG frames at 24 FPS, 240 frames per scene.
Use a new output directory when changing the scene; existing frames are not
overwritten. A single preview can be rendered with `--start 120 --end 120`.

## Encode and verify

```bash
python tools/cinematic/encode_videos.py \
  --frames "${TMPDIR:-/tmp}/bayside-original-frames" \
  --output public/assets/cinematic \
  --ffmpeg /path/to/ffmpeg --ffprobe /path/to/ffprobe
```

The encoder refuses incomplete frame sequences. It creates H.264 MP4, VP9
WebM and an MP4-derived JPG poster for every scene. It then checks decoding,
codec, dimensions, frame rate, duration, pixel format and decoded frame
hashes. The resulting measurements are written to
`docs/cinematic/media-report.json`.

## Playback in the loading screen

`src/loading/videoCinematicPlayer.js` uses two muted video elements and the timeline in `src/loading/cinematicTimeline.js` to crossfade and loop the seven scenes. It prefers MP4 with WebM fallback, keeps JPG posters as the fallback visual, and calls `dispose()` when gameplay is ready. The timeline and provenance are covered by `tests/loading-streaming.test.mjs` and `tests/cinematic-original.test.mjs`; `public/assets/cinematic/LICENSES.md` records provenance.

The videos are muted and are played by the existing native video player with
MP4-first selection, WebM fallback, deferred preload, crossfades and cleanup.
