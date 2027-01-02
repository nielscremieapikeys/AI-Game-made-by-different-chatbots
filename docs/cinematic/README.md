# Original BAYSIDE cinematic renders

**Status (2027-01-02, revision 0.9.4):** the active loading screen plays the **photorealistic loading film** (`public/assets/cinematic/film/`, `src/loading/filmCinematicPlayer.js`, `filmTimeline.js`; DEC-036). The seven rendered Blender scenes, posters and media report described below remain on `main` as the original archived sequence and legacy `videoCinematicPlayer.js` pipeline (DEC-031); `src/main.js` no longer starts them.

## Active photorealistic loading film

| Order | Scene title | Still file | Caption |
|---|---|---|---|
| 01 | Coastline at Golden Hour | `film/01-coast-boulevard.jpg` | A midnight-teal coupe runs the palm-lined shore boulevard. |
| 02 | Neon Rain | `film/02-neon-rain.jpg` | Wet art-deco streets glow around the city robotaxi. |
| 03 | Marina at Magic Hour | `film/03-golden-coast-aerial.jpg` | The causeway and marina under a burning coastal sky. |
| 04 | Chasing the Sun | `film/04-cockpit-sunset.jpg` | Behind the wheel as the boulevard rolls into sunset. |

- Four original 2088×1128 high-quality JPEG stills, generated for this project (provenance in `public/assets/cinematic/LICENSES.md`).
- Timeline: 6.5 s per still, 1.6 s crossfade, 26 s seamless loop. Two stacked image layers crossfade while a shared clock drives slow zoom and pan; motion continues through crossfades and scene cuts. `prefers-reduced-motion` keeps a static framing.
- Loading UI: film grain, vignette, letterbox bars, brand title, scene caption, gold progress bar, critical inline styles and a preloaded hero still; failed stills fall back to the first photorealistic poster.
- Verified in the browser preview on the dev server (at `1ed2fbe`; the later merge does not change the film code): first still loaded at 2088×1128 and rendered at 23% progress, caption advanced to Neon Rain, and loading reached 100% / Ready. Unit coverage: `tests/film-loading.test.mjs` (4 tests) within the 231-test suite on merged `main` at `e14abe1`.

![Photorealistic loading film preview](loading-film-preview.jpg)

## Original rendered Blender sequence (archived pipeline)

The sections below document the archived DEC-031 rendered video pipeline and its seven original scenes. It remains in the repository and passes its legacy tests, but the active loading screen uses the photorealistic film above.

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
