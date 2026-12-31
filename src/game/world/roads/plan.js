// Deterministic street furniture planning (pure). Places new highway / mountain / bridge
// streetlights, bus stops, parking meters, benches, bins, hydrants and utility boxes on
// the existing road graph without touching junctions, the garage forecourt or the sea.
import { crossSection } from './classify.js';
import { ROAD_LIFT, SIDEWALK_LIFT } from './primitives.js';
import { headingRotation, lateralPoint, samplePoint } from './sampling.js';

/** Bus stops on arterial roads: [fraction along road, lateral side]. */
export const BUS_STOPS = {
  h1200_0: [[0.55, -1]],
  h1200_4: [[0.5, -1]],
  h1080_0: [[0.55, -1]],
  h1080_4: [[0.5, -1]],
  vc_v7_1: [[0.55, -1]],
  vc_v7_5: [[0.5, 1]],
  vc_v7_7: [[0.5, -1]],
  vc_v6_3: [[0.55, 1]],
};

const STREET_PROPS = [
  ['meters', (cs) => cs.cls === 'street', 46, 21, 6.55],
  ['benches', (cs) => cs.cls === 'street' || cs.cls === 'arterial', 92, 40, 8.25],
  ['bins', (cs) => cs.cls === 'street' || cs.cls === 'arterial', 92, 44, 8.35],
  ['hydrants', (cs) => cs.cls === 'street' || cs.cls === 'arterial', 130, 30, 6.6],
  ['boxes', (cs) => cs.cls === 'street', 230, 70, 8.3],
];

export function planRoadProps(roads, nodes, ground) {
  const out = {
    lamps: [],
    busStops: [],
    meters: [],
    benches: [],
    bins: [],
    hydrants: [],
    boxes: [],
  };
  const nodeClear = (x, z, margin = 15) => {
    for (let i = 0; i < nodes.length; i++) {
      const n = nodes[i];
      if (Math.abs(n.x - x) < margin && Math.abs(n.z - z) < margin && Math.hypot(n.x - x, n.z - z) < margin) {
        return false;
      }
    }
    return true;
  };
  const blocked = (x, z) => x > 92 && x < 228 && z > 1084 && z < 1196;
  const nearStop = (x, z, margin = 9) =>
    out.busStops.some((b) => Math.abs(b.x - x) < margin && Math.abs(b.z - z) < margin && Math.hypot(b.x - x, b.z - z) < margin);

  for (const road of roads) {
    const cs = road.crossSection ?? crossSection(road.def, road.halfTotal);
    const pts = road.points;
    if (!pts || pts.length < 2) continue;
    const len = pts[pts.length - 1].s;
    if (!(len > 24)) continue;

    if (cs.cls === 'highway' || cs.cls === 'mountain' || cs.cls === 'bridge') {
      const step = cs.cls === 'bridge' ? 34 : 44;
      let side = 1;
      for (let s = step * 0.5; s < len - 8; s += step) {
        const p = samplePoint(pts, s);
        const off = cs.cls === 'bridge' ? 6.32 : cs.roadHalf + 1.95;
        const q = lateralPoint(p, off * side);
        const y = cs.cls === 'bridge' ? p.y + 0.99 : ground.heightAt(q.x, q.z);
        out.lamps.push({
          x: q.x,
          y,
          poolY: cs.cls === 'bridge' ? p.y + ROAD_LIFT + 0.07 : y + 0.07,
          z: q.z,
          rot: headingRotation(p, side),
          road: road.def.id,
          kind: cs.cls,
        });
        side = -side;
      }
    }

    if (!cs.sidewalk) continue;

    const stops = BUS_STOPS[road.def.id];
    if (stops) {
      for (const [frac, side] of stops) {
        const s = Math.max(14, Math.min(len - 14, len * frac));
        const p = samplePoint(pts, s);
        const q = lateralPoint(p, side * 7.7);
        if (!nodeClear(q.x, q.z, 20) || blocked(q.x, q.z)) continue;
        out.busStops.push({
          x: q.x,
          y: ground.heightAt(q.x, q.z) + SIDEWALK_LIFT,
          z: q.z,
          rot: headingRotation(p, side),
          side,
          road: road.def.id,
          s,
        });
      }
    }

    for (const [kind, allowed, step, start, offset] of STREET_PROPS) {
      if (!allowed(cs)) continue;
      let side = 1;
      for (let s = start; s < len - 10; s += step) {
        const p = samplePoint(pts, s);
        const q = lateralPoint(p, side * offset);
        if (!nodeClear(q.x, q.z, 15) || blocked(q.x, q.z) || nearStop(q.x, q.z, 9)) {
          side = -side;
          continue;
        }
        out[kind].push({
          x: q.x,
          y: ground.heightAt(q.x, q.z) + SIDEWALK_LIFT,
          z: q.z,
          rot: headingRotation(p, side),
          road: road.def.id,
        });
        side = -side;
      }
    }
  }
  return out;
}
