// Pure road centreline sampling helpers shared by road markings, bridges and furniture.

/** Point on the centreline at arc length s (interpolated). */
export function samplePoint(points, s) {
  if (!points || !points.length) return null;
  const first = points[0];
  const last = points[points.length - 1];
  if (s <= (first.s ?? 0)) return { ...first };
  if (s >= (last.s ?? 0)) return { ...last };
  let lo = 0;
  let hi = points.length - 1;
  while (hi - lo > 1) {
    const mid = (lo + hi) >> 1;
    if ((points[mid].s ?? 0) <= s) lo = mid;
    else hi = mid;
  }
  const a = points[lo];
  const b = points[hi];
  const span = (b.s ?? 0) - (a.s ?? 0) || 1;
  const t = Math.max(0, Math.min(1, (s - (a.s ?? 0)) / span));
  let tx = a.tx + (b.tx - a.tx) * t;
  let tz = a.tz + (b.tz - a.tz) * t;
  const tl = Math.hypot(tx, tz) || 1;
  tx /= tl;
  tz /= tl;
  return {
    x: a.x + (b.x - a.x) * t,
    y: a.y + (b.y - a.y) * t,
    z: a.z + (b.z - a.z) * t,
    tx,
    tz,
    s,
  };
}

/** Evenly resampled centreline slice from s0 to s1 (inclusive). */
export function sliceByS(points, s0, s1, step = 2) {
  const out = [];
  const len = points[points.length - 1].s ?? 0;
  const a = Math.max(0, Math.min(s0, s1));
  const b = Math.min(len, Math.max(s0, s1));
  if (b - a < 1e-6) return out;
  const n = Math.max(1, Math.ceil((b - a) / step));
  for (let i = 0; i <= n; i++) out.push(samplePoint(points, a + ((b - a) * i) / n));
  return out;
}

/** World point at lateral offset `off` (positive = left of travel direction). */
export function lateralPoint(p, off, lift = 0) {
  return { x: p.x - p.tz * off, y: p.y + lift, z: p.z + p.tx * off };
}

/** World lateral vector for a tangent. */
export function lateralVector(p) {
  return { x: -p.tz, z: p.tx };
}

/**
 * Y rotation that maps local +X to the road tangent and local +Z to the lateral
 * direction `side` (positive side -> +Z, negative side -> -Z after the PI turn).
 * Furniture is built with its road-facing side toward local -Z.
 */
export function headingRotation(p, side = 1) {
  return Math.atan2(-p.tz, p.tx) + (side < 0 ? Math.PI : 0);
}
