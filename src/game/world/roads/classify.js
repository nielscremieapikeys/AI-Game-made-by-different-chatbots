// Pure road classification, cross-section and causeway bridge helpers (no rendering).
// The traffic system keeps two lanes at +/-3 m and the physics query keeps halfTotal
// (9 m with sidewalk, 6 m without). These helpers only choose markings and furniture
// inside that same fixed cross-section, so existing traffic and collision stay valid.

export const ROAD_CLASSES = ['highway', 'bridge', 'mountain', 'arterial', 'street'];

/** Classify a road definition ({ id, name }) or a plain id string. */
export function roadClass(def) {
  const id = (typeof def === 'string' ? def : def?.id) ?? '';
  if (id === 'causeway') return 'bridge';
  if (id === 'hill') return 'mountain';
  if (id.startsWith('ring')) return 'highway';
  if (!id) return 'street';
  if (id === 'h1200' || id.startsWith('h1200_') || id.startsWith('h1080_')) return 'arterial';
  if (id.startsWith('vc_v6_') || id.startsWith('vc_v7_')) return 'arterial';
  if (id.startsWith('vc_h3_') || id.startsWith('vc_v0_')) return 'arterial';
  return 'street';
}

/** Cross-section widths and marking/furniture options for one road. */
export function crossSection(def, halfTotal) {
  const cls = roadClass(def);
  const sidewalk = !!def?.sidewalk;
  const roadHalf = 6;
  const outer = Math.max(roadHalf, halfTotal ?? (sidewalk ? 9 : 6));
  const bridge = cls === 'bridge';
  const bikeLane = cls === 'arterial' && sidewalk;
  const parkingBays = cls === 'street' && sidewalk;
  const highway = cls === 'highway' || bridge;
  return {
    cls,
    sidewalk,
    roadHalf,
    halfTotal: outer,
    sidewalkOuter: sidewalk ? outer : roadHalf,
    shoulderOuter: sidewalk || bridge ? roadHalf : 7.6,
    centerLine: highway ? 'double-yellow' : 'dashed-yellow',
    bikeLane,
    parkingBays,
    edgeOffset: highway && !sidewalk ? 5.55 : 5.8,
    bikeInner: 4.55,
    bikeFill: [4.64, 5.75],
    parking: [4.95, 5.72],
    guardrail: (cls === 'highway' || cls === 'mountain') && !sidewalk,
    parapet: bridge,
    bridge,
  };
}

export function smoothStep(edge0, edge1, x) {
  const t = Math.max(0, Math.min(1, (x - edge0) / (edge1 - edge0)));
  return t * t * (3 - 2 * t);
}

/**
 * Raise the causeway road deck over the low isthmus so it reads as a real bridge with a
 * deck, piers and parapets. Only the road sample heights change; the Module 11 terrain
 * height field (xT) is untouched. `vA.heightAt` reads these live point heights, so player
 * physics, traffic, Robotaxi and pedestrians all follow the ramps.
 */
export function archCausewayRoad(roads, lift = 2.3) {
  const road = roads.find((r) => r.def?.id === 'causeway');
  if (!road || !road.points || road.points.length < 2) return null;
  const pts = road.points;
  const len = pts[pts.length - 1].s || 1;
  let peak = -Infinity;
  for (const p of pts) {
    const t = p.s / len;
    const rise = smoothStep(0.04, 0.17, t) * (1 - smoothStep(0.83, 0.96, t));
    p.y += lift * rise;
    if (p.y > peak) peak = p.y;
  }
  return { id: 'causeway', lift, peak, length: len };
}
