# AI Game Made by Different Chatbots

A shared 3D open-world driving and city game developed by multiple AI assistants. GitHub is the durable source of truth so work can continue across chat sessions and providers.

## Goal

Integrate the useful functionality of the Bayside Island Garage Edition and the Cybercab Robotaxi project into one coherent, standalone game. The two Cybercab ZIP files are two packages of the same 105-file runtime payload, not separate games.

## Current revision

**Project revision:** 0.9.9 (live 3D Three.js loading film with staged camera cuts in Curb Pickup on consolidated `main`, 2027-01-02)  
**Main commit (verified code):** `c9207a0`  
**Status:** Playable unified Bayside/Vice Coast game. The loading screen now plays an original **fully 3D BAYSIDE film built live from code with Three.js**: four perspective-projected story worlds with animated characters, vehicles, ducks, rain, particles, real lights, camera drift, crossfades, film grain, letterbox and scene captions. No image, photo, still, video, font or audio assets are used by the player. The scenes are: a rider on the far pavement who hails the in-game gold Cybercab (the same `aurum_cab.glb` robotaxi model as in the game, seen from its front-left quarter across the street with the front reading slightly wider than the side), climbs in through its roof-hinged wing door and sits back as the car leaves, a robber with a jewelry bag running to a getaway car, an elderly couple feeding ducks on a park pond, and gamblers at four casino slot machines with a jackpot win. A startup/performance pass (`e57d6f0`, merged in `e14abe1`) streams initial terrain, bounds GLB decode concurrency and yields between models, and adapts internal render resolution to frame pacing without switching off graphics features. All integration work merged to `main` on 2027-01-02 includes the recovered Bayside runtime, Vice Coast, three Cybercab dealer GLBs, animated entry/exit and cockpit, police siren/lightbar, Robotaxi/Taxi Mode with the Cybercab/Bayside Pod fleet, ten source stops and ten pickup totems, twelve legal curb zones and the connected Hotel Return Street, six walkable venues, the shared CityPulse city state, the live 3D code-built loading film plus the archived seven original rendered scenes, terrain Phase 1, PBR materials, god rays, reflections, HDRI sky, cascaded shadows, GTAO with the horizon fix, vegetation, dynamic weather and the Module 15 streetscape layer. The startup preload fix (`cdf9587`) loads the model pack and Vice Coast assets once before staged startup. Source-faithful Cybercab tyre/suspension/powertrain physics, full source district/building parity, physical pickup-bay visuals and real-GPU visual and frame-time review remain open.

## Run the game

Requirements: Node.js 20 or later and npm.

```bash
npm ci
npm run dev
```

Open the Vite URL shown in the terminal. The running game uses Three.js and Rapier. Add `?debug` to the URL to expose the browser smoke-test diagnostics.

## Verification

```bash
npm test
npm run build
```

On 2027-01-02, `main` at `c9207a0` passed:

- `npm test`: **40 test files, 233/233 tests passed** (TypeScript build plus Node tests), including the six 3D WebGL film-loading tests (in-game Cybercab GLB normalization to 1.95 x 1.22 x 4.5 m, roof-hinged camera-side door, four wheels, knee rig, front-left-quarter camera across the street with a projection check that the front reads at least 5% wider on screen than the side, dolly framing on narrow screens, hail/climb-in/sit/departure beats, timeline continuity and player wiring), startup single-preload regression, startup-performance tests and adaptive-resolution tests.
- `npm run build`: **passed**; `filmCinematicPlayer` is its own chunk (73.48 kB / 27.76 kB gzip) next to a separate `GLTFLoader` chunk (52.22 kB / 15.18 kB gzip) and the shared Three.js module chunk.

A browser dev-server probe rendered the live WebGL 3D loading screen with **Curb Pickup** at 15% progress ("Core engine and interface"), the in-game Cybercab GLB loading with HTTP 200, no console errors or warnings and no failed requests (the probe slowed requestAnimationFrame so the cloud browser stayed responsive under software rendering); it also produced the refreshed preview image at `docs/cinematic/loading-film-preview.jpg`. Earlier short probes showed the caption advancing to **Jewelry Heist** at 25-33% loading. The full app run slowed down once the software-rendered game scene started, so loading completion and player disposal were not observed. All four 3D scenes and their key action moments were reviewed in the browser through temporary seek pages (removed), including the front-left-quarter angle, the closer same-side camera during the climb-in, the centred cabin view through the windscreen as the door starts closing, the fixed road camera on departure, hail, roof-hinged door, climb-in, seated pose, door close, departure and portrait dolly framing. The full Playwright smoke suite (`tools/smoke-cybercab.cjs`) was **not** re-run after this change. The CI workflow installs Playwright/Chromium and runs that smoke. Real-GPU profiling, real-GPU screenshots, hardware frame-time measurements, real low-end laptop measurements and a real phone-device check are still open.

## Loading film

The startup screen plays four original **3D story scenes built live from code with Three.js** by `src/loading/filmScenes.js` and `src/loading/scenes3d/`: **Curb Pickup** (the camera stands further down the near pavement on the opposite side of the street and looks back through a 12-degree long lens from the car's front-left quarter, so the front reads slightly wider than the side; on the far pavement a rider checks a phone, hails the in-game gold Cybercab as it parks across the street, walks around its nose, climbs in through the roof-hinged wing door with bent knees, tucks their feet and sits before the door closes and the car leaves), **Jewelry Heist** (a robber bursts out with a duffel bag, runs around the car and dives into the waiting getaway car, which then speeds off), **Afternoon at the Pond** (an elderly couple on a park bank tosses breadcrumbs to ducks and ducklings on the pond) and **Casino Lights** (four players at themed slot machines with 3D reels; one hits the JACKPOT with coins, confetti and raised arms). Each scene runs for 9 seconds with a 1.5-second crossfade (36-second loop) and renders at 24 fps pacing. All worlds, characters, props and vehicles are real 3D meshes built from primitives (rounded boxes, capsules, spheres, cylinders, cones, tori and instanced 3D block letters); Curb Pickup adds the game's own gold Cybercab (`aurum_cab.glb`, loaded with `GLTFLoader` in `scenes3d/cybercabAsset.js`), a 3D model with no textures, while keeping its primitive car as a fallback. For the angled view the hotel row, lamps, palms and wet-road reflections extend further down the block to the left, the BAYSIDE sign sits on the hotel at x=-15.3, and pavement behind the near sidewalk lets `frameCamera`'s `dolly` mode pull straight back on narrow screens without losing the angle. Lights, soft radial glows, particles and perspective cameras are all created in code. Scenes render to linear HDR targets and a composite pass crossfades them and applies ACES tone mapping and sRGB output. The player has a reduced-motion static frame per scene, caps DPR at 1.5 and pixels at about 2.3M, pulls the camera back on narrow screens, and falls back to the CSS gradient backdrop if WebGL is unavailable. The old JPEG stills and hero preload were removed in `a658f9e`, the 2D canvas scenes were replaced by the 3D worlds in `cf35213`, Curb Pickup gained the in-game Cybercab and articulated sit-in in `469bca9`, its front-left-quarter long-lens camera in `2492336`, and staged camera cuts (side camera during climb-in, cabin view through the windscreen as the door starts closing, fixed road camera on departure) in `c9207a0`. Film grain, vignette, letterbox bars, captions and the gold progress UI sit above the WebGL canvas. The earlier seven-scene Blender-rendered loading videos remain in the repository as archive assets but are no longer started by the game. Preview (updated in `2492336` with a real loading-screen capture at 15% Curb Pickup): `docs/cinematic/loading-film-preview.jpg`.

## Startup and adaptive rendering

The merge also includes the startup/performance pass (`e57d6f0`): initial terrain uses the normal streaming budget, Vice Coast GLB decoding uses 1–3 bounded workers with yields between models, legacy cinematic videos request metadata first, hidden tabs skip simulation/presentation updates, and `src/game/render/performanceScaling.js` adapts internal render resolution with hysteresis without disabling high-tier AO, bloom, reflections, weather, shadows or PBR materials. Details: `docs/performance/STARTUP_AND_ADAPTIVE_RESOLUTION.md`. Real low-end laptop measurements remain open.

## Graphics status

The merged graphics stack contains Module 1 (god rays), Module 2 (reflections), Module 3 (HDRI sky and atmosphere), Module 4 (cascaded shadows), Module 5 (GTAO ambient occlusion, including the horizon initialisation fix), Module 6 (procedural PBR materials), Module 8 (vegetation), Module 13 (dynamic weather) and Module 15 (streetscape), plus Phase 1 terrain. Module 9 added the six walkable venues. Module 7 (volumetrics) and Modules 10–12 (water/terrain/roads) exist only on retained branches; see the branch table below. The overall VIS-001 visual target remains IN PROGRESS until a real-GPU review is done.

## Repository state

`main` is the only active integration line. On 2027-01-02, `integration/bayside-cohesive` was merged into `main` and 33 merged or superseded branches were deleted; there are **0 open pull requests**.

Branches kept because they contain unique, unmerged work:

| Branch | Tip | Why it is kept |
|---|---|---|
| `agent/freebuff-world-graphics` | `ee44c4f` | Separate sky/water/weather/post-processing/vegetation/facade graphics upgrade. It conflicts with the graphics now on `main` in 10 files and needs manual integration. |
| `graphics/module-7-volumetrics` | `915705d` | Module 7 volumetrics is not part of `main`. |
| `graphics/module-12-roads` | `86f5764` | Cumulative Module 10 (water), Module 11 (terrain) and Module 12 (roads) work that is not part of `main`. |

The `module9-complete.zip` upload and the duplicate root `samenhang-bestanden.zip` upload were removed. The integration upload bundles are kept with provenance under `archive/integration-inputs/`; the original prototypes remain under `archive/`.

## Current implementation

- `src/game/`: active Bayside/Vice Coast runtime (world, vehicles, Robotaxi fleet, traffic, pedestrians, interiors, CityPulse, weather, rendering, UI, save).
- `src/loading/`: live 3D WebGL film player built on Three.js, timeline, 3D scene builders, building kit and the in-game Cybercab loader (`filmScenes.js`, `scenes3d/kit.js`, `scenes3d/cybercabAsset.js`, `scenes3d/{cybercabPickup,jewelryGetaway,parkPond,casinoFloor}.js`), original seven-scene video pipeline retained as archive, progressive module loader, loading bus and loading screen.
- `public/assets/bayside/`: Bayside model pack, textures and audio.
- `public/assets/cybercab/`: Cybercab GLB models, audio and Vice Coast world data.
- `public/assets/cinematic/`: the seven archived original Blender-rendered loading clips (MP4, WebM, JPG poster); the active 3D loading film uses no image, video, font or audio files, and Curb Pickup loads the game's own `public/assets/cybercab/models/aurum_cab.glb`.
- `src/contracts/`, `src/world/*.ts`, `src/core/`: earlier engine-independent TypeScript vehicle/data foundation. It remains tested reference material; it is not the active runtime vehicle controller.
- `archive/`: immutable source prototypes, integration uploads and provenance.
- `tools/`: world extraction, smoke runners, cinematic render/encode scripts and archive integration helpers.

The playable runtime includes Bayside Island and Vice Coast, driving, garage/dealership/workshop, traffic, pedestrians, signals, Robotaxi/Summon and the Robotaxi fleet, Taxi Mode, phone/HUD, weather, day/night, six walkable Vice Coast venues and the Cybercab integration described in `CURRENT_STATE.md`.

## Source documentation

- Architecture and owner authorisation: `ARCHITECTURE.md`
- Game specification: `SPEC.md`
- Source audit: `docs/integration/SOURCE_AUDIT.md`
- Feature integration matrix: `docs/integration/UNIFIED_GAME_INTEGRATION_MATRIX.md`
- AI contributor instructions: `AGENTS.md`
- Current project state: `CURRENT_STATE.md`
- Task board: `TASKS.md`
- Architecture decisions: `DECISIONS.md`
- Changelog: `CHANGELOG.md`
- Graphics module notes: `docs/graphics/`
- Visual target: `docs/visual-target/README.md`
- Loading cinematic pipeline: `docs/cinematic/README.md`
- Startup and adaptive rendering notes: `docs/performance/STARTUP_AND_ADAPTIVE_RESOLUTION.md`

## Remaining work

Remaining work includes the full Cybercab nonlinear tyre/suspension and powertrain model, physical curb bay markings and shelters, remaining road/district/building/venue parity, deeper NPC and pedestrian behaviour checks, a fresh full browser smoke on consolidated `main`, real-GPU visual review and hardware performance profiling. Do not treat source presence or a successful build as proof that every original feature is complete.
