// Foam emitters for structures that stand in the water (pier pilings, docks, hulls).
// The shader loops over a fixed-size uniform array, so every frame we only send the
// nearest emitters to the camera.

export const MAX_FOAM_SOURCES = 16;

/** Foam rings around the pilings and deck edges of the Bayside Pier. */
export function createPierFoamSources() {
  const sources = [];
  const pierX = -200;
  const pierEnd = 1382;
  const pierStart = 1238;
  // Piling pairs (matching the world builder: z = 1244..1382 step 9, x = -200 +/- 3.8).
  for (let z = 1244; z <= pierEnd; z += 9) {
    sources.push({ x: pierX - 3.8, z, radius: 1.6, strength: 0.95 });
    sources.push({ x: pierX + 3.8, z, radius: 1.6, strength: 0.95 });
  }
  // Weaker wash along the deck edges between the pilings.
  for (let z = pierStart; z <= pierEnd; z += 4.5) {
    sources.push({ x: pierX - 4.1, z, radius: 1.9, strength: 0.45 });
    sources.push({ x: pierX + 4.1, z, radius: 1.9, strength: 0.45 });
  }
  // Foam breaking around the far end of the deck.
  for (let x = pierX - 4; x <= pierX + 4.01; x += 2) {
    sources.push({ x, z: pierEnd + 0.4, radius: 1.7, strength: 0.7 });
  }
  return sources;
}

export function addFoamSource(sources, x, z, radius = 1.5, strength = 1) {
  if (![x, z, radius, strength].every(Number.isFinite)) return sources;
  sources.push({ x, z, radius: Math.max(0.2, radius), strength: Math.min(1, Math.max(0, strength)) });
  return sources;
}

/**
 * Pick the nearest emitters and pack them as vec4(x, z, radius, strength).
 * Writes into `out` (Float32Array of maxCount * 4) and returns the active count.
 */
export function packFoamSources(sources, x, z, out, maxCount = MAX_FOAM_SOURCES, maxDistance = 320) {
  const ranked = [];
  const limitSq = maxDistance * maxDistance;
  for (let i = 0; i < sources.length; i++) {
    const s = sources[i];
    const dx = s.x - x;
    const dz = s.z - z;
    const d2 = dx * dx + dz * dz;
    if (d2 <= limitSq) ranked.push({ s, d2, i });
  }
  ranked.sort((a, b) => a.d2 - b.d2 || a.i - b.i);
  const count = Math.min(maxCount, ranked.length);
  for (let i = 0; i < maxCount; i++) {
    const o = i * 4;
    if (i < count) {
      const s = ranked[i].s;
      out[o] = s.x;
      out[o + 1] = s.z;
      out[o + 2] = s.radius;
      out[o + 3] = s.strength;
    } else {
      out[o] = 0;
      out[o + 1] = 0;
      out[o + 2] = 0;
      out[o + 3] = 0;
    }
  }
  return count;
}
