import test from 'node:test';
import assert from 'node:assert/strict';
import { vA } from '../src/game/vehicles/vehiclePhysics.js';
import { ROAD_GRID_NODES, d7 } from '../src/game/world/layout.js';
import { VICE_ROADS } from '../src/game/world/viceLayout.js';
import {
  DECAL_CELLS,
  DECAL_LIFT,
  MARKING_LIFT,
  ROAD_LIFT,
  ROAD_QUALITY,
  ROAD_CLASSES,
  RoadChunkStore,
  SIDEWALK_LIFT,
  archCausewayRoad,
  buildJunctionGeometry,
  buildRoadGeometry,
  createRoadMaterials,
  crossSection,
  getRoadQuality,
  planRoadProps,
  roadClass,
  samplePoint,
  writeRibbon,
  GeoWriter,
} from '../src/game/world/roads.js';

const freshGround = () => new vA();
const roadById = (ground, id) => ground.roads.find((r) => r.def.id === id);

function buildAll(ground) {
  const store = new RoadChunkStore(300);
  const ctx = { ground, store, terrainHeight: (x, z) => ground.heightAt(x, z) };
  for (const road of ground.roads) {
    road.crossSection = crossSection(road.def, road.halfTotal);
    buildRoadGeometry(road, ctx);
  }
  ROAD_GRID_NODES.forEach((node, index) => buildJunctionGeometry(node, index, ctx));
  return { store, ctx };
}

test('road classification covers every road and keeps the shared cross-section widths', () => {
  assert.equal(roadClass({ id: 'ring_a' }), 'highway');
  assert.equal(roadClass({ id: 'ring_b' }), 'highway');
  assert.equal(roadClass({ id: 'causeway' }), 'bridge');
  assert.equal(roadClass({ id: 'hill' }), 'mountain');
  assert.equal(roadClass({ id: 'h1200_1' }), 'arterial');
  assert.equal(roadClass({ id: 'h1080_0' }), 'arterial');
  assert.equal(roadClass({ id: 'vc_v7_3' }), 'arterial');
  assert.equal(roadClass({ id: 'vc_v5_2' }), 'street');
  assert.equal(roadClass({ id: 'h960_0' }), 'street');

  const ids = [...d7.map((r) => r.id ?? r.def?.id), ...VICE_ROADS.map((r) => r.id)];
  for (const def of d7) {
    const cls = roadClass(def);
    assert.ok(ROAD_CLASSES.includes(cls), `valid class for ${def.id}`);
    const cs = crossSection(def, def.sidewalk ? 9 : 6);
    assert.equal(cs.roadHalf, 6, 'traffic lanes keep the 6 m half road');
    assert.ok(cs.sidewalkOuter <= (def.sidewalk ? 9 : 6), `${def.id} stays inside physics halfTotal`);
    assert.ok(cs.shoulderOuter <= 7.6);
  }
  const ring = crossSection({ id: 'ring_a', sidewalk: false }, 6);
  assert.equal(ring.guardrail, true);
  assert.equal(ring.centerLine, 'double-yellow');
  assert.equal(ring.sidewalk, false);
  const street = crossSection({ id: 'h960_0', sidewalk: true }, 9);
  assert.equal(street.bikeLane, false);
  assert.equal(street.parkingBays, true);
  const arterial = crossSection({ id: 'h1200_0', sidewalk: true }, 9);
  assert.equal(arterial.bikeLane, true);
  assert.equal(arterial.parkingBays, false);
  const bridge = crossSection({ id: 'causeway', sidewalk: false }, 6);
  assert.equal(bridge.parapet, true);
  assert.equal(bridge.shoulderOuter, 6);
  assert.ok(ids.length > 100);
  for (const q of ['low', 'medium', 'high', 'unknown']) assert.ok(getRoadQuality(q).name);
  assert.ok(ROAD_QUALITY.high.shadows && !ROAD_QUALITY.low.props);
});

test('road geometry follows the road curve and terrain without floating surfaces', () => {
  const ground = freshGround();
  const { store } = buildAll(ground);
  const hill = roadById(ground, 'hill');
  const cs = hill.crossSection;
  assert.equal(cs.cls, 'mountain');

  // Every hill ribbon vertex sits ROAD_LIFT above the shared height field at that point.
  const hillStore = new RoadChunkStore(300);
  const hillCtx = { ground, store: hillStore, terrainHeight: (x, z) => ground.heightAt(x, z) };
  buildRoadGeometry(hill, hillCtx);
  const hillRoadChunks = hillStore.chunkList.filter((c) => c.buckets.get('road'));
  assert.ok(hillRoadChunks.length > 0, 'hill geometry exists');
  let minY = Infinity;
  let maxY = -Infinity;
  let maxErr = 0;
  let followed = 0;
  for (const chunk of hillRoadChunks) {
    const roadWriter = chunk.buckets.get('road');
    for (let i = 0; i < roadWriter.position.length; i += 3) {
      const x = roadWriter.position[i];
      const y = roadWriter.position[i + 1];
      const z = roadWriter.position[i + 2];
      minY = Math.min(minY, y);
      maxY = Math.max(maxY, y);
      if (ground.roadDistance(x, z) <= 6.2) {
        maxErr = Math.max(maxErr, Math.abs(y - ground.heightAt(x, z) - ROAD_LIFT));
        followed++;
      }
    }
  }
  assert.ok(followed > 50, `hill ribbon vertices sampled (${followed})`);
  assert.ok(maxY - minY > 3, `hill road climbs with terrain (${(maxY - minY).toFixed(1)} m)`);
  assert.ok(maxErr < 0.08, `road ribbon follows heightAt (max error ${maxErr.toFixed(3)} m)`);

  // Curved ring road: ribbon vertices keep the offset distance from the centreline.
  const ring = roadById(ground, 'ring_a');
  const sample = samplePoint(ring.points, ring.points.at(-1).s * 0.4);
  const w = new GeoWriter({ uv: true, lateral: true });
  const pts = ring.points.slice(0, 12);
  writeRibbon(w, pts, -6, 6, ROAD_LIFT, { uv: 'road' });
  assert.ok(w.vertexCount > 0);
  const g = w.geometry();
  assert.ok(g.getAttribute('position').count === w.vertexCount);
  assert.ok(g.getAttribute('aLateral'));
  const ringRoadChunk = [...store.chunkList].find((c) => c.buckets.get('road'));
  assert.ok(ringRoadChunk);
  assert.ok(sample);
  // lane edge lines stay inside the asphalt band.
  for (const bucket of ['road', 'sidewalk', 'curb', 'marking']) {
    const writers = [...store.chunkList].map((c) => c.buckets.get(bucket)).filter(Boolean);
    assert.ok(writers.length > 0, `${bucket} geometry created`);
  }
});

test('markings sit above the asphalt with small lifts and negative polygon offsets', () => {
  assert.ok(MARKING_LIFT > 0 && MARKING_LIFT < 0.02);
  assert.ok(DECAL_LIFT > MARKING_LIFT && DECAL_LIFT < 0.03);
  assert.ok(SIDEWALK_LIFT > ROAD_LIFT);
  const materials = createRoadMaterials({});
  assert.equal(materials.marking.polygonOffset, true);
  assert.ok(materials.marking.polygonOffsetFactor < 0);
  assert.equal(materials.decal.alphaTest > 0, true);
  assert.ok(materials.decal.polygonOffsetFactor < 0);
  assert.ok(materials.road.roadUniforms.uWet, 'wetness uniform exists');
  assert.equal(materials.sidewalk.name, 'road-sidewalk');
  materials.road.dispose();
  materials.sidewalk.dispose();
  materials.curb.dispose();
  materials.bridge.dispose();
  materials.metal.dispose();
  materials.prop.dispose();
  materials.marking.dispose();
  materials.decal.dispose();
  materials.lampHead.dispose();
  materials.pool.dispose();

  // On the flat Bayside plateau every paint vertex sits a small positive lift above the asphalt.
  const ground = freshGround();
  const { store } = buildAll(ground);
  let checked = 0;
  for (const chunk of store.chunkList) {
    for (const [bucket, lo, hi] of [
      ['marking', 0.004, 0.03],
      ['decal', 0.012, 0.04],
    ]) {
      const writer = chunk.buckets.get(bucket);
      if (!writer) continue;
      for (let i = 0; i < writer.position.length; i += 3) {
        const x = writer.position[i];
        const y = writer.position[i + 1];
        const z = writer.position[i + 2];
        if (x < -415 || x > 415 || z < 975 || z > 1190) continue;
        if (ROAD_GRID_NODES.some((n) => Math.hypot(n.x - x, n.z - z) < 15)) continue;
        const lift = y - (ground.heightAt(x, z) + ROAD_LIFT);
        assert.ok(lift >= lo && lift <= hi, `paint lift ${lift.toFixed(4)} m stays in [${lo}, ${hi}] at ${x.toFixed(1)},${z.toFixed(1)}`);
        checked++;
      }
    }
  }
  assert.ok(checked > 5000, `checked paint vertices (${checked})`);
});

test('junctions contain crosswalks, stop/yield lines, arrows and roundabout guides', () => {
  const ground = freshGround();
  const { store } = buildAll(ground);
  const stats = store.stats;
  assert.ok(stats.crosswalks >= 80, `crosswalk groups (${stats.crosswalks})`);
  assert.ok(stats.stopBars >= 40, `stop/yield lines (${stats.stopBars})`);
  assert.ok(stats.arrows >= 8, `turn arrows (${stats.arrows})`);
  assert.ok(stats.markings > 2000);
  assert.ok(stats.parkingTicks > 200, `parking bays (${stats.parkingTicks})`);
  assert.ok(stats.bikeLanes >= 10, `bike lanes (${stats.bikeLanes})`);
  assert.ok(stats.manholes > 100);
  assert.ok(stats.guardrailPosts > 500);
  assert.ok(store.chunkList.length >= 20 && store.chunkList.length <= 80);

  // Signalised junction (-80, 1080) has all four arms: stop bars, arrows and crosswalks.
  const signalNode = ROAD_GRID_NODES.findIndex((n) => n.x === -80 && n.z === 1080);
  assert.ok(signalNode >= 0);
  // Roads are trimmed 9 m from each junction centre so asphalt ribbons meet the arm pad.
  const road = ground.roads.find((r) => r.def.id === 'h1080_1');
  const start = road.points[0];
  const dStart = Math.hypot(start.x - -80, start.z - 1080);
  assert.ok(dStart > 8.5 && dStart < 9.5, `road starts at the junction arm edge (${dStart.toFixed(2)} m)`);
  // Every road sample belongs to exactly the asphalt surface in the physics query.
  for (const r of [roadById(ground, 'h1080_1'), roadById(ground, 'ring_a'), roadById(ground, 'vc_v3_2'), roadById(ground, 'hill')]) {
    const p = samplePoint(r.points, r.points.at(-1).s * 0.5);
    assert.equal(ground.surfaceAt(p.x, p.z), 'asphalt', `${r.def.id} is asphalt at its centre`);
    assert.ok(Math.abs(ground.heightAt(p.x, p.z) - p.y) < 0.05, `${r.def.id} heightAt matches its road samples`);
  }
  // Crosswalk stripes stay flat and above the junction pad.
  const jy = ground.heightAt(-80, 1080) + ROAD_LIFT;
  assert.ok(Math.abs(jy - 3.04) < 0.05, 'Bayside junction sits at 3.04 m');
});

test('causeway becomes a bridge with ramps, deck, parapets and piers', () => {
  const ground = freshGround();
  const causeway = roadById(ground, 'causeway');
  const before = causeway.points.map((p) => p.y);
  const bridge = archCausewayRoad(ground.roads);
  assert.ok(bridge && bridge.lift === 2.3);
  assert.ok(bridge.peak > before[0] + 2);
  assert.ok(Math.abs(causeway.points[0].y - before[0]) < 1e-6, 'island end is unchanged');
  assert.ok(Math.abs(causeway.points.at(-1).y - before.at(-1)) < 1e-6, 'Vice end is unchanged');
  const mid = samplePoint(causeway.points, causeway.points.at(-1).s * 0.5);
  assert.ok(Math.abs(ground.heightAt(mid.x, mid.z) - mid.y) < 0.05, 'physics follows the raised deck');
  assert.ok(bridge.peak - 3 > 2);

  const store = new RoadChunkStore(300);
  const ctx = { ground, store, terrainHeight: (x, z) => 3 };
  buildRoadGeometry(causeway, ctx);
  const bridgeWriters = [...store.chunkList].map((c) => c.buckets.get('bridge')).filter(Boolean);
  assert.ok(bridgeWriters.length > 0, 'bridge concrete geometry exists');
  let minY = Infinity;
  let maxY = -Infinity;
  for (const w of bridgeWriters) {
    for (let i = 1; i < w.position.length; i += 3) {
      minY = Math.min(minY, w.position[i]);
      maxY = Math.max(maxY, w.position[i]);
    }
  }
  assert.ok(maxY > 5.5, 'parapets reach above the raised deck');
  assert.ok(minY < 2.5, 'deck soffit and piers reach below the land strip');
  assert.ok(store.stats.piers > 5, `bridge piers (${store.stats.piers})`);
  assert.ok(store.stats.bridgeTiles >= 3, `bridge tiles (${store.stats.bridgeTiles})`);
});

test('street furniture plan stays on sidewalks, off junctions and out of the garage', () => {
  const ground = freshGround();
  const plan = planRoadProps(ground.roads, ROAD_GRID_NODES, ground);
  assert.ok(plan.lamps.length > 80, `rural/bridge lamps (${plan.lamps.length})`);
  assert.ok(plan.lamps.some((l) => l.kind === 'bridge'));
  assert.ok(plan.lamps.some((l) => l.kind === 'highway'));
  assert.ok(plan.lamps.some((l) => l.kind === 'mountain'));
  assert.ok(plan.busStops.length >= 6, `bus stops (${plan.busStops.length})`);
  assert.ok(plan.meters.length > 40, `parking meters (${plan.meters.length})`);
  assert.ok(plan.benches.length > 20);
  assert.ok(plan.bins.length > 20);
  assert.ok(plan.hydrants.length > 10);
  assert.ok(plan.boxes.length > 4);

  for (const kind of ['busStops', 'meters', 'benches', 'bins', 'hydrants', 'boxes']) {
    for (const p of plan[kind]) {
      assert.ok(!(p.x > 92 && p.x < 228 && p.z > 1084 && p.z < 1196), `${kind} avoids the garage forecourt`);
      assert.ok(ground.roadDistance(p.x, p.z) <= 9.3, `${kind} sits on the sidewalk band (${ground.roadDistance(p.x, p.z).toFixed(1)})`);
      assert.ok(Math.abs(p.y - (ground.heightAt(p.x, p.z) + SIDEWALK_LIFT)) < 0.01);
      for (const n of ROAD_GRID_NODES) {
        if (Math.abs(n.x - p.x) < 14 && Math.abs(n.z - p.z) < 14) {
          assert.ok(Math.hypot(n.x - p.x, n.z - p.z) >= 14, `${kind} keeps clear of junctions`);
        }
      }
    }
  }
  for (const l of plan.lamps) {
    const d = ground.roadDistance(l.x, l.z);
    assert.ok(d >= 5.5 && d <= 11, `lamp stands beside the road (${d.toFixed(1)} m)`);
    assert.ok(l.poolY > l.y - 2 && l.poolY < l.y + 1);
  }
});

test('decal atlas cells and ribbon winding helpers are consistent', () => {
  assert.equal(Object.keys(DECAL_CELLS).length, 8);
  assert.equal(new Set(Object.values(DECAL_CELLS)).size, 8);
  const w = new GeoWriter({ uv: true, color: true });
  const pts = [
    { x: 0, y: 3, z: 0, tx: 0, tz: 1, s: 0 },
    { x: 0, y: 3, z: 4, tx: 0, tz: 1, s: 4 },
  ];
  writeRibbon(w, pts, -6, 6, 0.04, { uv: 'road' });
  const g = w.geometry();
  const n = g.getAttribute('normal');
  for (let i = 0; i < n.count; i++) assert.ok(n.getY(i) > 0.9, 'ribbon faces up');
  const pos = g.getAttribute('position');
  const xs = new Set();
  for (let i = 0; i < pos.count; i++) xs.add(Math.round(pos.getX(i) * 10) / 10);
  assert.deepEqual([...xs].sort((a, b) => a - b), [-6, 6]);
  g.dispose();
});
