// Module 12 road geometry builders (pure, no DOM): asphalt ribbons, shoulders, sidewalks,
// curbs, guardrails, bridge deck/parapets/piers, curved markings, junction pads,
// crosswalks, stop/yield lines, turn arrows and roundabout guide markings.
import { crossSection } from './classify.js';
import { samplePoint, sliceByS, lateralPoint } from './sampling.js';
import { SC, xC } from '../../traffic/laneNetwork.js';
import {
  DECAL_CELLS,
  DARK,
  DECAL_LIFT,
  GREEN,
  MARKING_LIFT,
  ROAD_LIFT,
  SHOULDER_LIFT,
  SIDEWALK_LIFT,
  WHITE,
  YELLOW,
  writeBoxAligned,
  writeDecalQuad,
  writeDisk,
  writeRect,
  writeRibbon,
  writeWall,
} from './primitives.js';

const ARM_DIRS = [
  ['n', 0, -1],
  ['s', 0, 1],
  ['e', 1, 0],
  ['w', -1, 0],
];

export function buildRoadGeometry(road, ctx) {
  const pts = road.points;
  if (!pts || pts.length < 2) return null;
  const cs = road.crossSection ?? crossSection(road.def, road.halfTotal);
  road.crossSection = cs;
  const store = ctx.store;
  const ground = ctx.ground;
  const stats = store.stats;
  const n = pts.length;
  const len = pts[n - 1].s;
  if (!(len > 1)) return cs;

  for (let i0 = 0; i0 < n - 1; i0 += 40) {
    const i1 = Math.min(n - 1, i0 + 40);
    const tile = pts.slice(i0, i1 + 1);
    const mid = tile[Math.floor(tile.length / 2)];
    const roadW = store.writerAt(mid.x, mid.z, 'road');
    writeRibbon(roadW, tile, -cs.roadHalf, cs.roadHalf, ROAD_LIFT, { uv: 'road' });

    if (!cs.sidewalk && !cs.bridge) {
      for (const r of [-1, 1]) {
        const a = Math.min(r * cs.roadHalf, r * cs.shoulderOuter);
        const b = Math.max(r * cs.roadHalf, r * cs.shoulderOuter);
        writeRibbon(roadW, tile, a, b, SHOULDER_LIFT, { uv: 'road' });
      }
    }

    if (cs.sidewalk) {
      const swW = store.writerAt(mid.x, mid.z, 'sidewalk');
      const curbW = store.writerAt(mid.x, mid.z, 'curb');
      for (const r of [-1, 1]) {
        const a = Math.min(r * cs.roadHalf, r * cs.sidewalkOuter);
        const b = Math.max(r * cs.roadHalf, r * cs.sidewalkOuter);
        writeRibbon(swW, tile, a, b, SIDEWALK_LIFT, { uv: 'sidewalk', lateral: false });
        writeWall(curbW, tile, r * cs.roadHalf, ROAD_LIFT - 0.005, SIDEWALK_LIFT, { face: 'road', uvScale: 2 });
        writeWall(curbW, tile, r * cs.sidewalkOuter, -0.4, SIDEWALK_LIFT, { face: 'out', uvScale: 2 });
      }
    }

    if (cs.bridge) {
      const bw = store.writerAt(mid.x, mid.z, 'bridge');
      writeRibbon(bw, tile, -6.55, 6.55, -0.85, { uv: 'bridge', lateral: false, up: false });
      for (const r of [-1, 1]) {
        writeWall(bw, tile, r * 6.55, -0.85, ROAD_LIFT - 0.02, { face: 'out', uvScale: 3 });
        writeWall(bw, tile, r * 6.15, ROAD_LIFT - 0.02, 0.99, { face: 'road', uvScale: 2.5 });
        const a = Math.min(r * 6.15, r * 6.5);
        const b = Math.max(r * 6.15, r * 6.5);
        writeRibbon(bw, tile, a, b, 0.99, { uv: 'bridge', lateral: false });
        writeWall(bw, tile, r * 6.5, -0.05, 0.99, { face: 'out', uvScale: 2.5 });
      }
      stats.bridgeTiles++;
    }

    if (cs.guardrail) {
      const mw = store.writerAt(mid.x, mid.z, 'metal');
      const sA = tile[0].s;
      const sB = tile[tile.length - 1].s;
      for (const r of [-1, 1]) {
        const off = r * 7.35;
        writeWall(mw, tile, off - 0.04, 0.44, 0.74, { face: 'road', uvScale: 2 });
        writeWall(mw, tile, off + 0.04, 0.44, 0.74, { face: 'out', uvScale: 2 });
        writeRibbon(mw, tile, off - 0.04, off + 0.04, 0.74, { uv: 'world3', lateral: false });
        for (let k = Math.ceil(sA / 4); k * 4 <= sB; k++) {
          const p = samplePoint(pts, k * 4);
          const q = lateralPoint(p, off);
          writeBoxAligned(mw, q.x, p.y + 0.36, q.z, p.tx, p.tz, -p.tz, p.tx, 0.06, 0.08, 0.42, { color: WHITE });
          stats.guardrailPosts++;
        }
      }
    }

    const markW = store.writerAt(mid.x, mid.z, 'marking');
    const paintLift = ROAD_LIFT + MARKING_LIFT;
    for (const r of [-1, 1]) {
      const off = r * cs.edgeOffset;
      writeRibbon(markW, tile, off - 0.06, off + 0.06, paintLift, { uv: 'paint', color: WHITE, lateral: false });
    }
    if (cs.centerLine === 'double-yellow') {
      for (const r of [-1, 1]) {
        const off = r * 0.16;
        writeRibbon(markW, tile, off - 0.055, off + 0.055, paintLift, { uv: 'paint', color: YELLOW, lateral: false });
      }
    }
    if (cs.bikeLane) {
      for (const r of [-1, 1]) {
        const a = Math.min(r * cs.bikeFill[0], r * cs.bikeFill[1]);
        const b = Math.max(r * cs.bikeFill[0], r * cs.bikeFill[1]);
        writeRibbon(markW, tile, a, b, ROAD_LIFT + 0.006, { uv: 'paint', color: GREEN, lateral: false });
        const off = r * cs.bikeInner;
        writeRibbon(markW, tile, off - 0.06, off + 0.06, paintLift, { uv: 'paint', color: WHITE, lateral: false });
      }
    }
  }

  if (cs.bikeLane) stats.bikeLanes++;
  if (cs.centerLine === 'dashed-yellow') {
    const dash = cs.cls === 'mountain' ? 2.4 : 3.0;
    const gap = cs.cls === 'mountain' ? 5.5 : 6.0;
    for (let s = 4; s + dash <= len - 3; s += dash + gap) {
      const sub = sliceByS(pts, s, s + dash, 1.5);
      if (sub.length < 2) continue;
      const mid = sub[Math.floor(sub.length / 2)];
      writeRibbon(store.writerAt(mid.x, mid.z, 'marking'), sub, -0.07, 0.07, ROAD_LIFT + MARKING_LIFT, {
        uv: 'paint',
        color: YELLOW,
        lateral: false,
      });
      stats.markings++;
    }
  }

  if (cs.parkingBays) {
    for (let s = 16; s <= len - 8; s += 6.6) {
      const p = samplePoint(pts, s);
      const half = (cs.parking[1] - cs.parking[0]) / 2;
      const lat = (cs.parking[0] + cs.parking[1]) / 2;
      for (const r of [-1, 1]) {
        const q = lateralPoint(p, r * lat);
        const y = ground.heightAt(q.x, q.z) + ROAD_LIFT + MARKING_LIFT;
        writeRect(store.writerAt(q.x, q.z, 'marking'), q.x, y, q.z, p.tx, p.tz, -p.tz, p.tx, 0.055, half, {
          uv: 'worldPaint',
          color: WHITE,
        });
        stats.parkingTicks++;
      }
    }
  }

  if (cs.bikeLane) {
    for (let s = 22; s <= len - 14; s += 38) {
      const p = samplePoint(pts, s);
      for (const dir of [1, -1]) {
        const off = dir > 0 ? -5.2 : 5.2;
        const q = lateralPoint(p, off);
        const y = ground.heightAt(q.x, q.z) + ROAD_LIFT + DECAL_LIFT;
        writeDecalQuad(
          store.writerAt(q.x, q.z, 'decal'),
          q.x,
          y,
          q.z,
          p.tx * dir,
          p.tz * dir,
          1.15,
          0.5,
          DECAL_CELLS.bike,
        );
        stats.decals++;
      }
    }
  }

  for (let k = 0, s = 20; s <= len - 12; s += 44, k++) {
    const p = samplePoint(pts, s);
    const off = (k % 2 ? 1 : -1) * 2.5;
    const q = lateralPoint(p, off);
    const y = ground.heightAt(q.x, q.z) + ROAD_LIFT + 0.01;
    writeDisk(store.writerAt(q.x, q.z, 'marking'), q.x, y, q.z, 0.36, 12, DARK);
    stats.manholes++;
  }

  if (cs.bridge) {
    const terrainAt = ctx.terrainHeight;
    for (let s = 18; s <= len - 14; s += 26) {
      const p = samplePoint(pts, s);
      const top = p.y + ROAD_LIFT - 0.85;
      const terrain = terrainAt ? terrainAt(p.x, p.z) : p.y - 2;
      const base = terrain - 0.4;
      const colTop = top - 0.55;
      if (colTop - base < 0.15) continue;
      const bw = store.writerAt(p.x, p.z, 'bridge');
      const rx = -p.tz;
      const rz = p.tx;
      writeBoxAligned(bw, p.x, top - 0.275, p.z, p.tx, p.tz, rx, rz, 0.55, 3.7, 0.275, { color: WHITE });
      for (const r of [-1, 1]) {
        const q = lateralPoint(p, r * 3.0);
        const h = (colTop - base) / 2;
        writeBoxAligned(bw, q.x, (colTop + base) / 2, q.z, p.tx, p.tz, rx, rz, 0.46, 0.5, h, { color: WHITE });
      }
      stats.piers++;
    }
  }
  return cs;
}

export function buildJunctionGeometry(node, index, ctx) {
  const store = ctx.store;
  const ground = ctx.ground;
  const stats = store.stats;
  const gy = ground.heightAt(node.x, node.z);
  const jy = gy + ROAD_LIFT;
  const sy = gy + SIDEWALK_LIFT;
  const isRound = xC(index) === 'roundabout';

  const yAt = (x, z) => ground.heightAt(x, z);
  const paintLift = ROAD_LIFT + MARKING_LIFT;
  writeRect(store.writerAt(node.x, node.z, 'road'), node.x, jy, node.z, 0, 1, 1, 0, 6, 6, {
    uv: 'road',
    yAt,
    yLift: ROAD_LIFT,
  });

  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      const cx = node.x + sx * 7.5;
      const cz = node.z + sz * 7.5;
      writeRect(store.writerAt(cx, cz, 'sidewalk'), cx, sy, cz, 0, 1, 1, 0, 1.5, 1.5, {
        uv: 'sidewalk',
        yAt,
        yLift: SIDEWALK_LIFT,
      });
    }
  }

  for (const [name, dx, dz] of ARM_DIRS) {
    if (!node.open[name]) {
      const cx = node.x + dx * 7.5;
      const cz = node.z + dz * 7.5;
      writeRect(store.writerAt(cx, cz, 'sidewalk'), cx, sy, cz, dx, dz, -dz, dx, 1.5, 6, {
        uv: 'sidewalk',
        yAt,
        yLift: SIDEWALK_LIFT,
      });
      continue;
    }
    const ax = node.x + dx * 7.5;
    const az = node.z + dz * 7.5;
    writeRect(store.writerAt(ax, az, 'road'), ax, jy, az, dx, dz, -dz, dx, 1.5, 6, {
      uv: 'road',
      yAt,
      yLift: ROAD_LIFT,
    });

    const mx = node.x + dx * 7.7;
    const mz = node.z + dz * 7.7;
    const mw = store.writerAt(mx, mz, 'marking');
    const wy = ground.heightAt(mx, mz) + ROAD_LIFT + MARKING_LIFT;
    for (let lat = -5.1; lat <= 5.11; lat += 1.02) {
      const cx = mx - dz * lat;
      const cz = mz + dx * lat;
      writeRect(mw, cx, wy, cz, dx, dz, -dz, dx, 1.15, 0.275, {
        uv: 'worldPaint',
        color: WHITE,
        yAt,
        yLift: paintLift,
      });
      stats.markings++;
    }
    stats.crosswalks++;

    const control = SC(index, name);
    const ux = -dx;
    const uz = -dz;
    const rx = -uz;
    const rz = ux;
    if (control === 'signal' || control === 'stop') {
      const cx = node.x + dx * 10.6 + rx * 2.95;
      const cz = node.z + dz * 10.6 + rz * 2.95;
      const y = ground.heightAt(cx, cz) + ROAD_LIFT + MARKING_LIFT;
      writeRect(store.writerAt(cx, cz, 'marking'), cx, y, cz, dx, dz, -dz, dx, 0.24, 2.55, {
        uv: 'worldPaint',
        color: WHITE,
        yAt,
        yLift: paintLift,
      });
      stats.stopBars++;
      stats.markings++;
    } else if (control === 'yield') {
      const y = ground.heightAt(node.x + dx * 10.5, node.z + dz * 10.5) + ROAD_LIFT + MARKING_LIFT;
      for (let lat = 0.7; lat <= 5.3; lat += 0.85) {
        const cx = node.x + dx * 10.5 + rx * lat;
        const cz = node.z + dz * 10.5 + rz * lat;
        writeRect(store.writerAt(cx, cz, 'marking'), cx, y, cz, dx, dz, -dz, dx, 0.28, 0.22, {
          uv: 'worldPaint',
          color: WHITE,
          yAt,
          yLift: paintLift,
        });
        stats.markings++;
      }
      stats.stopBars++;
    }
    if (control === 'signal') {
      const lx = uz;
      const lz = -ux;
      const leftArm = ARM_DIRS.find(([, ax2, az2]) => ax2 === lx && az2 === lz)?.[0];
      const cell = leftArm && node.open[leftArm] ? DECAL_CELLS.straightLeft : DECAL_CELLS.straight;
      const dist = 17.5;
      const cx = node.x + dx * dist + rx * 3.0;
      const cz = node.z + dz * dist + rz * 3.0;
      const y = ground.heightAt(cx, cz) + ROAD_LIFT + DECAL_LIFT;
      writeDecalQuad(store.writerAt(cx, cz, 'decal'), cx, y, cz, ux, uz, 1.65, 0.62, cell);
      stats.decals++;
      stats.arrows++;
    }
  }

  if (isRound) {
    const count = 18;
    for (let i = 0; i < count; i++) {
      const a = (i / count) * Math.PI * 2;
      const cx = node.x + Math.cos(a) * 6.6;
      const cz = node.z + Math.sin(a) * 6.6;
      const tx = -Math.sin(a);
      const tz = Math.cos(a);
      const y = ground.heightAt(cx, cz) + ROAD_LIFT + MARKING_LIFT;
      writeRect(store.writerAt(cx, cz, 'marking'), cx, y, cz, tx, tz, -tz, tx, 0.55, 0.06, {
        uv: 'worldPaint',
        color: WHITE,
        yAt,
        yLift: paintLift,
      });
      stats.markings++;
    }
  }
  return { x: node.x, z: node.z, jy, sy, roundabout: isRound };
}
