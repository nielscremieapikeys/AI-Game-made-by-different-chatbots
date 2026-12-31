import assert from 'node:assert/strict';
import test from 'node:test';
import { readFile } from 'node:fs/promises';
import {
  InstancedMesh,
  MeshStandardMaterial,
  Scene,
} from 'three';
import { vA } from '../src/game/vehicles/vehiclePhysics.js';
import { ROAD_GRID_NODES } from '../src/game/world/layout.js';
import { xC } from '../src/game/traffic/laneNetwork.js';
import {
  STREETSCAPE_DISTRICTS,
  generateStreetscape,
  lodForPlacement,
  offsetRoadPoint,
  roadPointAt,
  validateStreetscape,
} from '../src/game/world/streetscapeModel.js';
import { buildStreetscape } from '../src/game/world/streetscape.js';
import { PbrMaterialLibrary } from '../src/game/render/pbrMaterials.js';

const ground = new vA();
const roundabouts = ROAD_GRID_NODES.filter((_, index) => xC(index) === 'roundabout');
const high = generateStreetscape(ground, {
  quality: 'high', junctions: ROAD_GRID_NODES, roundabouts,
});

function mockMaterials() {
  return Object.fromEntries(['road', 'asphalt', 'concrete', 'paver', 'plain', 'metal'].map((name) => [
    name,
    new MeshStandardMaterial({ vertexColors: true }),
  ]));
}

test('streetscape placement is deterministic across restarts and input order is stable', () => {
  const again = generateStreetscape(ground, {
    quality: 'high', junctions: ROAD_GRID_NODES, roundabouts,
  });
  assert.equal(again.signature, high.signature);
  assert.deepEqual(again.counts, high.counts);
  assert.deepEqual(again.furniture.map((item) => item.id), high.furniture.map((item) => item.id));
  assert.deepEqual(again.roadDetails.map((item) => item.id), high.roadDetails.map((item) => item.id));
  assert.ok(high.signature > 0);
});

test('road sampling interpolates simple roads and preserves the world offset convention', () => {
  const road = {
    points: [
      { x: 0, y: 3, z: 0 },
      { x: 10, y: 5, z: 0 },
      { x: 20, y: 7, z: 0 },
    ],
  };
  const middle = roadPointAt(road, 15);
  assert.equal(middle.x, 15);
  assert.equal(middle.y, 6);
  assert.equal(middle.z, 0);
  assert.equal(middle.tx, 1);
  assert.equal(middle.tz, 0);
  const offset = offsetRoadPoint(middle, 2);
  assert.equal(offset.x, 15);
  assert.equal(offset.z, 2);
  assert.equal(roadPointAt(road, -10).x, 0);
  assert.equal(roadPointAt(road, 100).x, 20);
});

test('all street identities and required real-world detail families are generated', () => {
  const kinds = new Set([...high.items, ...high.curbs].map((item) => item.kind));
  for (const kind of [
    'manhole', 'drain', 'patch', 'inspection', 'stud', 'laneDash', 'edgeLine', 'zebra',
    'curb', 'curbRamp', 'tactile', 'bench', 'bin', 'trafficSign', 'streetSign', 'busStop',
    'bikeRack', 'utility', 'lamp', 'bollard', 'barrier',
  ]) assert.ok(kinds.has(kind), `missing ${kind}`);
  for (const district of ['commercial', 'residential', 'industrial', 'harbor', 'intersection']) {
    assert.ok(high.counts.byDistrict[district] > 0, `missing district ${district}`);
    assert.ok(STREETSCAPE_DISTRICTS[district]);
  }
  assert.notEqual(STREETSCAPE_DISTRICTS.industrial.roadMaterial, STREETSCAPE_DISTRICTS.commercial.roadMaterial);
  assert.ok(high.crossings.filter((item) => item.kind === 'zebra').length >= 6);
});

test('furniture stays outside lanes and pedestrian clearance with safe collision proxies', () => {
  const validation = validateStreetscape(high, ground, ROAD_GRID_NODES);
  assert.equal(validation.ok, true, JSON.stringify(validation));
  assert.equal(validation.duplicateIds, 0);
  assert.equal(validation.laneIntrusions, 0);
  assert.equal(validation.junctionViolations, 0);
  assert.equal(validation.colliderViolations, 0);
  for (const item of high.furniture) {
    assert.ok(item.roadDistance >= 7.7, `${item.id} is too close to the carriageway`);
    assert.ok(item.junctionDistance >= 15, `${item.id} is too close to a junction`);
    if (item.collider) assert.ok(item.roadDistance - item.colliderInset >= 7.7);
  }
  const broken = structuredClone(high);
  broken.furniture[0].x = ground.roads[0].points[0].x;
  broken.furniture[0].z = ground.roads[0].points[0].z;
  assert.equal(validateStreetscape(broken, ground, ROAD_GRID_NODES).ok, false);
});

test('LOD distances are deterministic and increase with quality', () => {
  const item = { x: 10, z: 20 };
  assert.equal(lodForPlacement(item, { x: 10, z: 20 }, 'low'), 'near');
  assert.equal(lodForPlacement(item, { x: 100, z: 20 }, 'low'), 'far');
  assert.equal(lodForPlacement(item, { x: 55, z: 20 }, 'low'), 'far');
  assert.equal(lodForPlacement(item, { x: 55, z: 20 }, 'high'), 'near');
  assert.equal(lodForPlacement(item, null, 'high'), 'far');
});

test('renderer creates real instanced 3D geometry, bounded batches and working night/LOD state', () => {
  const scene = new Scene();
  const colliders = [];
  const physics = { createCollider: (description) => { colliders.push(description); return description; } };
  const streetscape = buildStreetscape({
    scene,
    physics,
    ground,
    materials: mockMaterials(),
    quality: 'low',
    junctions: ROAD_GRID_NODES,
    roundabouts,
  });
  try {
    const meshes = [];
    scene.traverse((object) => { if (object.isMesh) meshes.push(object); });
    assert.ok(meshes.length > 0);
    assert.ok(meshes.some((mesh) => mesh instanceof InstancedMesh));
    for (const mesh of meshes) {
      assert.ok(mesh.geometry.getAttribute('position'));
      assert.notEqual(mesh.geometry.type, 'PlaneGeometry', 'streetscape must not be a 2D replacement');
    }
    streetscape.update({ x: 0, z: 1100 });
    const near = streetscape.diagnostics();
    assert.ok(near.placements > 1000);
    assert.ok(near.triangles > 0);
    assert.ok(near.drawCalls > 0 && near.drawCalls < 250, `unexpected draw calls ${near.drawCalls}`);
    assert.equal(near.collisionProxies, colliders.length);
    assert.equal(near.validation.ok, true);
    assert.ok(near.visibleBaseChunks > 0);
    assert.ok(near.visibleDetailChunks >= 0);
    streetscape.update({ x: 5000, z: 5000 });
    assert.equal(streetscape.diagnostics().visibleBaseChunks, 0);
    assert.equal(streetscape.diagnostics().visibleDetailChunks, 0);
    streetscape.setNight(1);
    assert.equal(streetscape.diagnostics().night, 1);
  } finally {
    streetscape.dispose();
  }
  assert.equal(scene.children.includes(streetscape.group), false);
});

test('the application passes the real quality tier into placement generation', async () => {
  const [game, world] = await Promise.all([
    readFile(new URL('../src/game/game/Game.js', import.meta.url), 'utf8'),
    readFile(new URL('../src/game/world/buildWorld.js', import.meta.url), 'utf8'),
  ]);
  assert.ok(game.includes('this.save.settings.quality !== `low`, this.save.settings.quality'));
  assert.ok(world.includes("qualityName = 'high'"));
  assert.ok(world.includes('quality: qualityName'));
});

test('roads without sidewalks do not receive floating furniture or inspection covers', () => {
  const roads = new Map(ground.roads.map((road) => [road.def.id, road]));
  for (const item of high.furniture) {
    assert.notEqual(roads.get(item.roadId)?.def.sidewalk, false, item.id);
  }
  for (const item of high.roadDetails.filter((entry) => entry.kind === 'inspection')) {
    assert.notEqual(roads.get(item.roadId)?.def.sidewalk, false, item.id);
  }
});

test('junction ramps stay on sidewalks and roundabout zebra bars follow traffic', () => {
  const directions = { n: { x: 0, z: -1 }, s: { x: 0, z: 1 }, e: { x: 1, z: 0 }, w: { x: -1, z: 0 } };
  const junctions = new Map(ROAD_GRID_NODES.map((junction) => [`${junction.x},${junction.z}`, junction]));
  for (const item of high.crossings.filter((entry) => entry.kind === 'curbRamp' || entry.kind === 'tactile')) {
    const junction = junctions.get(item.roadId.slice('junction:'.length));
    assert.ok(junction, item.id);
    const direction = directions[item.arm];
    const dx = item.x - junction.x;
    const dz = item.z - junction.z;
    const along = dx * direction.x + dz * direction.z;
    const lateral = Math.abs(dx * -direction.z + dz * direction.x);
    assert.ok(Math.abs(along - 7.5) < 0.0001, item.id);
    assert.ok(lateral >= 7.4, `${item.id} is in the carriageway`);
  }
  const zebraGroups = new Map();
  for (const item of high.crossings.filter((entry) => entry.kind === 'zebra')) {
    assert.ok(item.size.z > item.size.x, 'zebra bars must be long along traffic');
    const key = `${item.roadId}:${item.arm}`;
    zebraGroups.set(key, (zebraGroups.get(key) ?? 0) + 1);
  }
  assert.ok(zebraGroups.size > 0);
  for (const count of zebraGroups.values()) assert.equal(count, 8);
});

test('PBR enhance can preserve authored factors and owned materials can be released', () => {
  const library = new PbrMaterialLibrary('low');
  const material = new MeshStandardMaterial({ roughness: 0.38, metalness: 0.2, envMapIntensity: 1.7 });
  library.enhance(material, 'plastic', { maps: ['roughness'], applyFactors: false });
  assert.equal(material.roughness, 0.38);
  assert.equal(material.metalness, 0.2);
  assert.equal(material.envMapIntensity, 1.7);
  library.setQuality('medium');
  assert.equal(material.roughness, 0.38);
  assert.equal(material.envMapIntensity, 1.7);
  const owned = library.get('wood');
  assert.equal(library.release(owned), true);
  assert.equal(library.records.has(owned), false);
  assert.equal(library.release(owned), false);
  material.dispose();
  library.dispose();
});
