// Module 11 large-scale terrain shaping.
// Pure functions: the existing height function xT() in ui/mapDrawing.js calls these so the
// visual mesh, physics, roads, maps and the Module 10 seabed texture all use one height field.
import { Ex, a5, i5 } from '../../audio/audioEngine.js';

// The old city plateau near the south shore (garage, quay, hotel strip) stays flat so
// every building and road keeps its original ground level.
export function urbanFlatMask(x, z, shoreDistance) {
  const sx = Math.max(Math.abs(x) - 460, 0);
  const sz = Math.max(905 - z, 0);
  return (1 - Ex(0, 150, Math.hypot(sx, sz))) * Ex(42, 64, shoreDistance);
}

/**
 * Extra relief for the island: eroded ridges and gullies inland, and rocky cliff bands on
 * non-beach coasts. It is zero at the waterline (shoreDistance <= 2) so the shoreline stays
 * at sea level, and zero on the flat city plateau.
 */
export function islandRelief(x, z, shoreDistance, beach, urbanFlat) {
  if (shoreDistance <= 2) return 0;
  const inland = Ex(70, 235, shoreDistance);
  const ridge = 1 - Math.abs(i5(x * 0.0085 + 4.3, z * 0.0085 - 2.1));
  const ridge2 = 1 - Math.abs(i5(x * 0.021 - 7.7, z * 0.019 + 3.3));
  let h = (ridge - 0.62) * 13 * inland + (ridge2 - 0.6) * 4.4 * Ex(35, 135, shoreDistance);
  h += a5(x * 0.014 + 12, z * 0.014 - 5, 3) * 2.5 * Ex(24, 115, shoreDistance);
  // Rocky cliff band: steeper and taller where the coast is not a sandy beach.
  const cliff = (1 - beach) * Ex(2, 18, shoreDistance) * (1 - Ex(48, 118, shoreDistance));
  const cliffNoise = 0.7 + 0.65 * (0.5 + 0.5 * i5(x * 0.03 + 1.7, z * 0.03 - 9.2));
  h += cliff * 5.6 * cliffNoise;
  return h * (1 - urbanFlat);
}

/** Low dunes on the Vice Coast beach (east of the sea wall), fading at the waterline and the wall. */
export function viceBeachDunes(x, z, shoreDistance) {
  if (shoreDistance <= 4) return 0;
  const mask = Ex(5, 28, shoreDistance) * (1 - Ex(78, 98, shoreDistance));
  return (a5(x * 0.035 + 3.1, z * 0.035 - 1.7, 3) * 0.52 + i5(x * 0.09, z * 0.09) * 0.16) * mask;
}

/** Normalised steepness from a surface normal (0 flat, 1 vertical). */
export function slopeFromNormalY(normalY) {
  return 1 - Math.min(1, Math.max(0, normalY));
}

/** Cheap 2D fbm-like value used for pure placement helpers. */
export function terrainNoise(x, z) {
  return a5(x, z, 4);
}
