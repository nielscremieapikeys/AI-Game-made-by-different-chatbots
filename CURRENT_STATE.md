# Current Project State

**Updated:** 2026-12-29  
**Project revision:** 0.1.1 foundation + source audit  
**Branch:** `integration/chatgpt-playable-foundation`  
**Main base:** `6c83d28d9081bf75433ea5fde4c1ff1f0699a1be`  
**Latest work:** see the current feature-branch HEAD and draft PR #1.

## What exists

- Three original archives remain in `archive/`: one standalone Bayside HTML and two Cybercab ZIP packages.
- The owner has authorised complete integration, architecture changes and gameplay implementation.
- BAYSIDE Developer Suite source material contains eight skills: core, architect, vehicle engineering, garage, AI gameplay, world builder, visual realism and QA/performance.
- The active branch now has a Vite + TypeScript + Three.js + Rapier runtime foundation, an initial vehicle controller, island blockout, HUD, CI workflow and archive audit tooling.

## Source audit (GitHub Actions run 52428131270)

The audit completed successfully. Its downloadable artifact contains the full path inventory, CRC32 values, feature evidence, selected text sources and a generated report.

| Source | Audit result | Important findings |
|---|---|---|
| Bayside Island Garage Edition HTML | 9,931,659-byte self-contained page; inspected statically | One large inline application script; Three.js r188 marker; vehicle driving, garage/collection, customization, Robotaxi/FSD, Taxi Mode, Reality View, traffic/pedestrian references, phone UI, map/HUD, economy/job feedback and embedded audio references |
| Cybercab Fase 3 ZIP | 107 files; 36,372,123 uncompressed bytes | Production web build with one 6,956,119-byte main bundle, world data, road/lane schema, robotaxi stops/curb pickup zones, garage/customization references, phone/trip UI, venue/interior interactions, GLB/PNG/OGG/WASM assets |
| Cybercab v0.54 ZIP | 105 files; 36,368,963 uncompressed bytes | Same game build and assets as Fase 3, with paths at archive root |

### Cybercab archive comparison

After normalising the Fase 3 `dist/` prefix:
- 105 paths are shared.
- All 105 shared files have identical CRC32 checksums.
- There are no differing shared files.
- Fase 3 additionally contains `START_GAME.bat` and `START_GAME.ps1`.

Treat the Cybercab ZIPs as two packages of the same game, not as two separate implementations with different gameplay.

### Cybercab asset inventory

Per archive: 16 GLB paths (including duplicate paths for the Cybercab model), 43 PNG files, 31 OGG files, 8 JavaScript files, 5 WASM files, one HTML entry point and one JSON audio manifest.

The audited model categories include the Cybercab, player avatar, traffic sedan/SUV, Art Deco buildings, palms, beach/seawall/curb/streetlamp props. Texture categories include asphalt, concrete, façade stone, sand, sidewalk, stucco, terrazzo, marble, brass, walnut, palms and lounge velvet. Audio includes EV motor/regen/tire/wind, drift, impacts, traffic pass-by, police siren, FSD, robotaxi pickup/dropoff, ambience, rain/thunder and music.

## Important source conventions

- Cybercab world schema explicitly expects right `+X`, up `+Y`, forward `+Z`.
- Current unified vehicle controller uses local forward `-Z`.
- Use a tested conversion adapter at the Cybercab data boundary; never silently mix these directions.
- The Cybercab code is a minified production bundle, not a clean original TypeScript source tree. Reimplement extracted behaviour in maintainable modules where appropriate.

## Implemented in this branch

- Vite + TypeScript browser application shell.
- Three.js r188 renderer foundation with shadows, tone mapping, fog and follow camera.
- Rapier 3D physics world.
- Initial dynamic rigid-body vehicle controller with throttle, braking/reverse, lateral grip, steering and speed limits.
- Basic island blockout with five provisional district zones, road segments, placeholder buildings and vegetation.
- ZQSD-position keyboard controls, handbrake, reset and speed/gear/district HUD.
- CI workflow for typecheck/production build and reproducible archive inventory.
- Evidence-backed source integration matrix.

This remains a foundation, not a complete prototype merge. Garage, full raycast-wheel dynamics, Robotaxi/FSD, Taxi Mode, NPC traffic, pedestrians, phone apps, full world assets/interiors, weather, audio and save/load are not yet integrated.

## Verification

- GitHub Actions run 52427864504 passed the source audit, TypeScript check and Vite production build before the latest security/version and matrix documentation updates.
- The audit run 52428131270 passed after extending inspection to files under `dist/`.
- Vite 7.0.0 was identified by `npm audit` as affected by a critical advisory. The package has been updated to patched Vite 7.3.8; the post-upgrade build is awaiting CI verification.
- No browser manual playtest, handling validation, screenshot review or performance benchmark has been run.
- A successful production build proves compilation/bundling, not that the vehicle feels correct or the game is fully playable.

## Immediate next actions

1. Confirm the Vite 7.3.8 CI run is green and commit the generated `package-lock.json`.
2. Continue source-level review of the extracted Bayside and Cybercab application bundles; turn the audit evidence into system-specific contracts.
3. Build the Cybercab world-data importer and coordinate conversion tests.
4. Replace the generic rigid-body car with a tested wheel/suspension vehicle simulation.
5. Integrate the source vehicle model, then road/world assets after provenance/licence review.
6. Implement traffic, Robotaxi, garage/customization, phone/Reality View, venues/interiors, weather/audio and persistence in that order.
