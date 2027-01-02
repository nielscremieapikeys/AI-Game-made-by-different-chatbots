# God rays and sun shafts (Graphics Module 1)

**Status (2027-01-02): implemented and merged into `main` (revision 0.9.2).** Consolidated `main` passes 213/213 tests and the production build; real-GPU verification remains open.

## Technique
Two complementary layers, computed by `GodRaysPass` (`src/game/render/godRays.js`) and added by the output shader in linear HDR, before tone mapping:

1. **Volume march** (High): each half-resolution pixel (capped near 960×540) takes 32 jittered steps along its view ray and reads the sun's cascaded shadow maps (Module 4), so trees, buildings and cars cut beams into the haze. A 4×4 depth-aware resolve removes the jitter.
2. **Screen-space radial scattering** (Medium and High): bright sky around the sun, masked by scene depth, is blurred toward the sun at quarter resolution in three passes. Cheap, and reaches past the march.

The pass runs straight after the scene pass (before GTAO), where the current frame's depth is in `readBuffer`, and never swaps buffers.

Rejected: screen-space only (no beams once the sun leaves the frame or hides fully) and a froxel/3D-volume solution (much more memory and complexity for this renderer).

## Behaviour
`godRayModel.js` derives strength from the sky state: strongest with a low sun, weak at noon, gone under heavy cloud and below the horizon; denser in morning mist, rain and wet weather; faded out indoors. Moon shadows are never used.

## Quality and fallback
| Graphics | Result |
|---|---|
| High | volume march + radial (menu "Light shafts: High"), or radial only ("Low") |
| Medium | radial only |
| Low, or the shader fails | painted sky bands from Module 3 |

"Light shafts: Off" removes every variant. Without a PCF shadow depth texture the volume march is skipped.

## Verification status
Unit tests (`tests/god-rays.test.mjs`, 13 tests), the production build and a headless Chromium (SwiftShader) shader/render check passed on the original branch; `tests/god-rays.test.mjs` is part of the 213-test suite passing on consolidated `main` at `cdf9587`. **Not verified:** real-GPU frame time, visual quality on hardware, mobile devices.

## Tuning
All constants are in `GOD_RAY_TUNING`.
