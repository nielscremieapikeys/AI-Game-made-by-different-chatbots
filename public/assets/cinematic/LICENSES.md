# BAYSIDE original cinematic provenance

## Active photorealistic loading film (`film/`)

`film/01-coast-boulevard.jpg`, `film/02-neon-rain.jpg`, `film/03-golden-coast-aerial.jpg` and `film/04-cockpit-sunset.jpg` are original images generated for this project on 2027-01-02 with Freebuff's AI image generator, then resized locally to 2088×1128 high-quality JPEG. No stock footage, third-party photos, real brand logos or real license plates were supplied as inputs. Any signage or emblems are generic fictional set dressing. These stills are the active loading screen backdrop (DEC-036); `docs/cinematic/loading-film-preview.jpg` is a screenshot of the game's loading screen using the first still.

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
