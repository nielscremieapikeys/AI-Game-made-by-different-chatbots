// Pure reflection policy: quality presets, per-frame planning and material
// classification. It has no renderer access, so it can be unit tested in Node.

/** Height of the flat street-level road surface that the planar wet-road mirror reflects. */
export const ROAD_MIRROR_HEIGHT = 3.065;

/** Road surfaces lie this far above the ground height the world reports. */
const ROAD_SURFACE_LIFT = 0.065;

/**
 * Height for the wet-road mirror around a point. Flat raised roads get their
 * own height; slopes and places away from a road keep the street level.
 */
export function roadMirrorHeight(ground, x, z, { reach = 4, flatness = 0.08, roadRange = 12 } = {}) {
  if (!ground?.sample) return ROAD_MIRROR_HEIGHT;
  const { height, roadDist } = ground.sample(x, z);
  if (!(roadDist <= roadRange)) return ROAD_MIRROR_HEIGHT;
  const flat = [[reach, 0], [-reach, 0], [0, reach], [0, -reach]].every(
    ([dx, dz]) => Math.abs(ground.heightAt(x + dx, z + dz) - height) < flatness,
  );
  if (!flat) return ROAD_MIRROR_HEIGHT;
  const surface = height + ROAD_SURFACE_LIFT;
  return Math.abs(surface - ROAD_MIRROR_HEIGHT) < 0.12 ? ROAD_MIRROR_HEIGHT : surface;
}

/** Sea level. Matches `EA` in water.js. */
export const SEA_LEVEL = 0.04;

/** Rain roughens the sea; a planar mirror image fades out between these rain levels. */
export const SEA_MIRROR_RAIN_FADE = Object.freeze([0.35, 0.85]);

export const REFLECTION_PRESETS = Object.freeze({
  // Sky environment only (the previous behaviour of the game).
  low: Object.freeze({
    name: 'low',
    probe: false,
    roadMirror: false,
    seaMirror: false,
    ssr: false,
    rainRipples: false,
  }),
  // Local probe and the wet-road planar mirror.
  medium: Object.freeze({
    name: 'medium',
    probe: true,
    probeSize: 128,
    probeFar: 140,
    probeRadius: 70,
    probeInterval: 2,
    roadMirror: true,
    mirrorScale: 0.5,
    seaMirror: false,
    ssr: false,
    rainRipples: true,
  }),
  // Adds screen-space reflections for wet ground and a planar sea mirror.
  high: Object.freeze({
    name: 'high',
    probe: true,
    probeSize: 256,
    probeFar: 220,
    probeRadius: 90,
    probeInterval: 1,
    roadMirror: true,
    mirrorScale: 0.5,
    seaMirror: true,
    seaMirrorScale: 0.35,
    ssr: true,
    ssrSteps: 28,
    rainRipples: true,
  }),
});

export function presetFor(quality) {
  return REFLECTION_PRESETS[quality] ?? REFLECTION_PRESETS.low;
}

export function smoothstep(edge0, edge1, x) {
  const t = Math.min(1, Math.max(0, (x - edge0) / (edge1 - edge0)));
  return t * t * (3 - 2 * t);
}

/** How strongly the planar sea image may show for a given rain level. */
export function seaMirrorStrength(rain) {
  return 1 - smoothstep(SEA_MIRROR_RAIN_FADE[0], SEA_MIRROR_RAIN_FADE[1], rain);
}

/**
 * Decides which reflection passes a frame needs. Every planar mirror costs an
 * extra scene render, so mirrors only run where their surfaces can be seen.
 */
export function planReflections({
  quality,
  wet = 0,
  rain = 0,
  cameraY = 0,
  focusY = 0,
  roadY = ROAD_MIRROR_HEIGHT,
  seaVisible = false,
  hasHistory = false,
}) {
  const preset = presetFor(quality);
  const wetEnough = wet >= 0.02;

  const seaHeight = cameraY - SEA_LEVEL;
  const seaStrength =
    preset.seaMirror && seaVisible && seaHeight > 0.5 && seaHeight < 90 ? seaMirrorStrength(rain) : 0;

  const roadHeight = cameraY - roadY;
  const roadMirror =
    preset.roadMirror &&
    wetEnough &&
    roadHeight > 0 &&
    roadHeight <= 40 &&
    // With screen-space reflections available, the mirror is only worth a
    // render when the player is near the street level it reflects.
    (!preset.ssr || Math.abs(focusY - roadY) < 6);

  return {
    preset,
    probe: preset.probe,
    roadMirror,
    roadY,
    seaMirror: seaStrength > 0.001,
    seaStrength,
    ssr: preset.ssr && wetEnough && hasHistory,
  };
}

/**
 * Materials glossy or metallic enough to show a recognisable local reflection.
 * Rough surfaces keep the plain sky environment, and materials that bring their
 * own environment map are left alone.
 */
export function isReflectiveMaterial(material) {
  if (!material || material.isMeshStandardMaterial !== true || material.envMap) return false;
  const roughness = material.roughness ?? 1;
  const metalness = material.metalness ?? 0;
  const glossyCoat = (material.clearcoat ?? 0) >= 0.5 && (material.clearcoatRoughness ?? 0) <= 0.2;
  if (!(roughness <= 0.4 || glossyCoat)) return false;
  return (
    glossyCoat ||
    metalness >= 0.3 ||
    roughness <= 0.2 ||
    material.transparent === true ||
    (material.transmission ?? 0) > 0
  );
}

/** True when the view changed too much for last frame's image to be reprojected. */
export function isCameraCut(previous, current, { distance = 6, angle = 0.61 } = {}) {
  if (!previous || !current) return true;
  const [px, py, pz] = previous.position;
  const [cx, cy, cz] = current.position;
  if (Math.hypot(cx - px, cy - py, cz - pz) > distance) return true;
  const dot =
    previous.forward[0] * current.forward[0] +
    previous.forward[1] * current.forward[1] +
    previous.forward[2] * current.forward[2];
  return Math.acos(Math.min(1, Math.max(-1, dot))) > angle;
}

/**
 * Cheap visibility test for the sea: samples a fan of ground points in front of
 * the camera and reports whether any of them is water.
 */
export function seaInView(position, forward, isWater, { distances = [6, 18, 40, 80, 160], spread = 0.8 } = {}) {
  const heading = Math.atan2(forward[0], forward[2]);
  if (isWater(position[0], position[2])) return true;
  for (const distance of distances) {
    for (const offset of [0, -spread / 2, spread / 2, -spread, spread]) {
      const angle = heading + offset;
      if (isWater(position[0] + Math.sin(angle) * distance, position[2] + Math.cos(angle) * distance)) return true;
    }
  }
  return false;
}
