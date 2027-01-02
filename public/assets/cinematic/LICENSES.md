# BAYSIDE original cinematic provenance

## Active 3D code-built loading film

The active loading film is built live in real 3D from Three.js primitives by `src/loading/scenes3d/` and uses **no image, video, font or audio files** (DEC-039). The earlier AI-generated photorealistic JPEG stills under `public/assets/cinematic/film/` and their AI-generation provenance were removed in commit `a658f9e`, and the 2D Canvas scenes were replaced by the 3D worlds in `cf35213`; neither is part of the project or its loading screen. `docs/cinematic/loading-film-preview.jpg` is a screenshot of the game's own live 3D loading screen.

## Archived original Blender cinematic sequences

All seven motion clips in this directory are original, locally rendered
procedural Blender scenes. They are not stock footage, gameplay screenshots,
GTA material, film clips, watermarked images, or third-party video URLs.
The generator is `tools/cinematic/render_scenes.py`; the editable Blender
projects are in `tools/cinematic/blend/`.

The JPG files are fallback posters extracted from the finished MP4 videos.
They are never used as a replacement for normal video playback.

## Scene manifest

| Local file prefix | Scene | Original content |
|---|---|---|
| `01-island-arrival` | Island Arrival | Procedural island, coastal city, ocean, sunlight and aerial camera approach |
| `02-city-traffic` | City Traffic | Original intersection, independent vehicles, pedestrians and traffic signals |
| `03-beach-life` | Beach Life | Original sand, ocean, waves, palms, people, umbrellas and distant traffic |
| `04-rainy-downtown` | Rainy Downtown | Original night street, rain, wet asphalt, illuminated windows and vehicles |
| `05-night-traffic` | Night Traffic | Original night avenue, moving vehicles, light trails and illuminated skyline |
| `06-sports-car` | Sports Car | Original procedural sports car with a camera target following the vehicle |
| `07-coastal-highway` | Coastal Highway | Original coastal road, ocean, guardrail, vegetation and moving vehicle |

## License and external assets

These scenes and their derivatives were generated specifically for this
repository. No external models, images, fonts, music, video clips, or stock
footage are read by the generator. No third-party attribution is required for
the procedural source material. The rest of the game retains its own asset
licenses; this file covers only `public/assets/cinematic/`.

## Delivery format

The delivered files are 1920×1080, 24 FPS, 240 frames (10 seconds), muted,
H.264 MP4 plus VP9 WebM for each scene. `docs/cinematic/media-report.json`
records the actual ffprobe and decoded-motion checks after encoding.
