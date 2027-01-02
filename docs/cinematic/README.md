# BAYSIDE loading film and archived cinematics

**Status (2027-01-02, revision 0.9.5):** the active loading screen plays a **fully code-drawn animated film** (`src/loading/filmCinematicPlayer.js`, `filmTimeline.js`, `filmScenes.js`, `src/loading/scenes/`; DEC-038). No image, still or video files are used by the player. The seven rendered Blender scenes, posters and media report described below remain on `main` as the original archived sequence and legacy `videoCinematicPlayer.js` pipeline (DEC-031); `src/main.js` no longer starts them.

## Active code-drawn story film

| Order | Scene title | Canvas module | Story action |
|---|---|---|---|
| 01 | Curb Pickup | `scenes/cybercabPickup.js` | A rider waits, checks a phone, hails an arriving cybercab; the gull-wing door opens and the rider steps inside. |
| 02 | Jewelry Heist | `scenes/jewelryGetaway.js` | A robber bursts out of the jeweller with a canvas duffel bag, runs to a muscle-style getaway car that pulls up with an open door, dives in and the car speeds off. |
| 03 | Afternoon at the Pond | `scenes/parkPond.js` | An elderly couple on a sunny park bank tosses breadcrumbs to ducks and ducklings on the pond. |
| 04 | Casino Lights | `scenes/casinoFloor.js` | Four players at different slot machines; one hits 7-7-7 JACKPOT with coins, confetti and raised arms. |

- Every frame is drawn live in Canvas 2D on a 1920×1080 stage. Shared helpers live in `src/loading/scenes/sceneKit.js`: gradients, glows, clipped shapes, inverse-kinematics limbs, heads, torsos and sparkles. There are no image, video, font or audio assets; the old JPEG stills and hero preload were removed in `a658f9e`.
- Timeline: 9 s per scene, 1.5 s crossfade, 36 s seamless loop. Two stacked `<canvas>` layers crossfade while a shared clock drives slow zoom/pan; scene motion continues through the crossfade and across the cut. `prefers-reduced-motion` draws a fixed representative frame per scene.
- Player: capped DPR (1.5×) and pixel budget (~2.5M), resize/visibility handling, `diagnostics()`, `dispose()` and a CSS gradient fallback when Canvas 2D is unavailable. Cover framing places the story actions near the horizontal centre so narrow screens keep the pickup, heist, couple/ducks and jackpot visible.
- Verified: live browser preview rendered the canvas loading screen at 51% with caption **Curb Pickup** and empty console; all four scenes and key beats were inspected via a temporary local canvas page (removed). Unit coverage: `tests/film-loading.test.mjs` (5 tests) within the 232-test suite on `main` at `a658f9e`. Full Chromium smoke, real-GPU 60 fps review and a physical phone check remain open.

![Code-drawn loading film preview](loading-film-preview.jpg)

## Original rendered Blender sequence (archived pipeline)

The sections below document the archived DEC-031 rendered video pipeline and its seven original scenes. It remains in the repository and passes its legacy tests, but the active loading screen uses the code-drawn film above.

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
