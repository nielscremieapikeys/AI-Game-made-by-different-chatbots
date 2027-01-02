# Startup and low-end performance pass

## Goals

Keep the selected graphics feature tier intact while reducing avoidable startup bursts and allowing the renderer to adapt its internal pixel density to actual frame pacing. This is a practical fallback, not a promise that every integrated GPU can run every effect at native 1080p/60 FPS.

## Changes in this pass

- The opening terrain update now uses the normal streaming budget instead of forcing every high-detail terrain cell in the load radius to build in one synchronous burst. Nearby collision-ready cells still use the existing near-field rule; additional cells stream in as the player approaches.
- Vice Coast GLB loading is limited to one, two or three workers depending on reported CPU cores and device memory. Each completed model yields to the browser before the next decode, reducing CPU/decompression bursts on weaker devices.
- Cinematic videos request metadata first instead of aggressively preloading both active and upcoming clips in full.
- The renderer measures frame intervals and applies hysteretic adaptive render resolution. It lowers pixel density only after sustained slow frames and restores it more gradually when there is sustained headroom. It does not silently switch off high-tier AO, bloom, reflections, weather, shadows or PBR materials.
- The game avoids running its simulation/presentation update while the document is hidden; state persistence on tab hide remains in place.

## Culling decisions

### Frustum culling: keep and preserve

Three.js already frustum-culls renderable objects by default. The project already batches static Bayside geometry into spatial cells (260 metres), groups streetscape detail spatially, and computes bounds for many InstancedMesh batches. The handful of frustumCulled=false exceptions are deliberate full-sky or moving/particle-style batches. A second custom frustum system would duplicate renderer work; the current spatial batching is the useful part to preserve.

### Occlusion culling: not added

The world uses large merged and instanced batches, and a browser-side occlusion-query system would need extra proxy geometry, asynchronous query management and conservative handling of moving doors, vehicles, pedestrians, interiors and weather. It can cost more CPU/GPU work than it saves on this scene. Revisit only after GPU profiling shows overdraw from hidden city blocks is a dominant bottleneck and the batches can be culled at useful spatial granularity.

### Backface culling: retain existing defaults

Three.js materials use front-face rendering by default, so opaque standard meshes already benefit from backface culling. Double-sided rendering is retained for intentionally thin/two-sided content such as foliage cards, glass, umbrellas and the existing car-paint material path. A blanket override risks holes or disappearing surfaces and is not justified without material-by-material visual evidence.

## Other recommendations evaluated

- Object pooling: the pedestrian renderer now reuses its two transform objects and colour scratch object across frames instead of allocating them in every render call. The same hot loop uses squared distance thresholds rather than square roots. A broad entity pool is still deferred until profiling identifies more meaningful allocation churn.
- Heavy math: avoid speculative rewrites of readable calculations until profiling identifies a hot loop. Current broad-phase and spatial-grid systems already reduce unnecessary work.
- Web Workers: pathfinding/traffic workloads need profiling before moving them off-thread; transferring live Three.js/Rapier state would add synchronisation and copy costs.
- Draw-call batching and LOD: already used for static city geometry, streetscape details, vegetation and terrain.
- 2D dirty rectangles and sprite sheets: not a match for the active Three.js 3D renderer.
- CDN and text compression: the existing Vercel deployment is already the delivery path; adding a second CDN layer would duplicate infrastructure. Audit response headers before changing compression settings.
- KTX2/Basis texture conversion: valuable for GPU memory, but it requires a texture audit, conversion pipeline and runtime transcoder integration. Defer until texture-memory diagnostics identify the largest wins.

## Limits and verification

The adaptive controller uses whole-frame timing, not a hardware GPU timer. It is useful when rendering resolution is a major part of the frame cost, but it cannot fix a CPU-bound simulation by itself. A future GPU-timer pass should be considered only if real-device profiling shows the heuristic reducing resolution without recovering frame pacing.

Automated tests cover the adaptive controller, load concurrency policy, terrain streaming policy and the culling decisions. CI build and Chromium gameplay smoke must pass before merge. Real low-end laptop measurements (frame time, GPU time, memory and visual comparison at high quality) are still required before claiming that all low-end laptops can sustain a particular frame rate.

## Stutter pass (branch `performance/smooth-loading-and-gameplay`)

### What was changed

- **GPU warm-up behind the loading screen** (`src/game/render/warmUp.js`): compiles scene materials, uploads textures and mesh buffers in small groups, then draws one complete frame so shadow and post-processing shaders exist before the menu is usable.
- **Smaller loading blocks**: PBR texture sets are generated one per task and world building yields between its large phases.
- **Cheaper mirrors** (`reflections/mirrorCulling.js`): the planar mirrors skip meshes beyond 320 m and tiny meshes beyond 70 m.

### Measured (headless Chromium, SwiftShader software WebGL, high quality)

| | before | after |
|---|---|---|
| First title frame, new shader programs | 7 (2.8 s) | 0 (31 ms) |
| Worst frame just after pressing play | about 1.1 s | 68 ms |
| Draw calls per frame, Bayside street in play | about 3,300 | about 2,250 |
| Loading screen reports "Ready" | about 18 s | about 56-58 s |
| Game script without drawing, per frame | 1.3 ms | 1.5 ms (noise) |

"Ready" comes later because GPU work that used to freeze the first frames now runs before it. On software WebGL that work is very slow; before this change the first frames after "Ready" blocked for about 27 s there, after it about 21 s. **No real-GPU measurement exists**, so the real loading time, and whether stutter is gone on the player's hardware, are still unverified. Software WebGL also lacks `KHR_parallel_shader_compile`, which lets real browsers compile without blocking.

### Still open

- A few shader programs still compile on first use (night, rain, Vice Coast).
- The main view still issues about 1,300-2,200 draw calls and the shadow pass about 600; more batching is the next step.
