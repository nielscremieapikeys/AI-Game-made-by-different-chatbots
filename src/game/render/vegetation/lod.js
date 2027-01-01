// Distance LOD. Neighbouring tiers overlap in a band where they dither complementarily.
const smooth = (a, b, x) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};

/** Fade ranges per tree tier: [fadeInStart, fadeInEnd, fadeOutStart, fadeOutEnd] in metres. */
export function treeLodRanges(preset) {
  const { nearTree: n, midTree: m, band: b } = preset;
  return {
    near: [-2, -1, n - b, n],
    mid: [n - b, n, m - b * 2, m],
    far: [m - b * 2, m, 1e6, 1e6 + 1],
  };
}

/** Share of pixels a tier keeps at `distance` (mirrors the shader). */
export function tierCoverage(range, distance) {
  return Math.max(0, smooth(range[0], range[1], distance) - smooth(range[2], range[3], distance));
}

/** Ground cover chunk keys wanted around a position. */
export function chunksInRadius(x, z, radius, size) {
  const out = [];
  for (let cx = Math.floor((x - radius) / size); cx <= Math.floor((x + radius) / size); cx++) {
    for (let cz = Math.floor((z - radius) / size); cz <= Math.floor((z + radius) / size); cz++) {
      const dx = Math.max(cx * size - x, 0, x - (cx + 1) * size);
      const dz = Math.max(cz * size - z, 0, z - (cz + 1) * size);
      const distance = Math.hypot(dx, dz);
      if (distance <= radius) out.push({ key: `${cx}:${cz}`, cx, cz, distance });
    }
  }
  return out.sort((a, b) => a.distance - b.distance);
}
