# Original BAYSIDE cinematic renders

**Status (2027-01-02):** the seven rendered scenes, posters and media report are present on `main` and used by the loading screen through `src/loading/videoCinematicPlayer.js`. This replaces the earlier real-time loading scenes (DEC-031).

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
