import assert from 'node:assert/strict';
import test from 'node:test';
import {
  HIGH_ROAD_BED_CLEARANCE,
  ROAD_BED_CLEARANCE,
  TERRAIN_LOD,
  TerrainStreamer,
  computeLoRoadDepression,
  computeRoadbedClearance,
} from '../src/game/world/terrain.js';
import { vA } from '../src/game/vehicles/vehiclePhysics.js';

const HI = TERRAIN_LOD.hiSegments;
const LO = TERRAIN_LOD.loSegments;
const HI_MID = HI / 2;

function createHarness() {
  const ground = new vA();
  const scene = {
    objects: new Set(),
    add(object) {
      this.objects.add(object);
    },
    remove(object) {
      this.objects.delete(object);
    },
  };
  let created = 0;
  let removed = 0;
  const world = {
    createCollider() {
      created += 1;
      return { id: created };
    },
    removeCollider() {
      removed += 1;
    },
  };
  const terrain = new TerrainStreamer(scene, world, ground, {
    isTexture: true,
    image: { width: 1, height: 1 },
  });
  return {
    ground,
    scene,
    terrain,
    colliderCount: () => created,
    removedColliderCount: () => removed,
  };
}

function edgeVertex(side, k, segments) {
  const count = segments + 1;
  if (side === 'west') return k * count;
  if (side === 'east') return k * count + segments;
  if (side === 'south') return k;
  if (side === 'north') return segments * count + k;
  throw new Error(`unknown side ${side}`);
}

function vertexData(geometry, vertex) {
  return {
    position: [
      geometry.getAttribute('position').getX(vertex),
      geometry.getAttribute('position').getY(vertex),
      geometry.getAttribute('position').getZ(vertex),
    ],
    normal: [
      geometry.getAttribute('normal').getX(vertex),
      geometry.getAttribute('normal').getY(vertex),
      geometry.getAttribute('normal').getZ(vertex),
    ],
    color: [
      geometry.getAttribute('color').getX(vertex),
      geometry.getAttribute('color').getY(vertex),
      geometry.getAttribute('color').getZ(vertex),
    ],
    biome: [
      geometry.getAttribute('aTerrainBiome').getX(vertex),
      geometry.getAttribute('aTerrainBiome').getY(vertex),
      geometry.getAttribute('aTerrainBiome').getZ(vertex),
      geometry.getAttribute('aTerrainBiome').getW(vertex),
    ],
  };
}

function sampleEdge(geometry, side, t, segments) {
  const scaled = Math.min(1, Math.max(0, t)) * segments;
  const segment = Math.min(segments - 1, Math.floor(scaled));
  const f = scaled - segment;
  const a = vertexData(geometry, edgeVertex(side, segment, segments));
  const b = vertexData(geometry, edgeVertex(side, segment + 1, segments));
  const lerp = (left, right) => left + (right - left) * f;
  const position = a.position.map((value, index) => lerp(value, b.position[index]));
  let nx = lerp(a.normal[0], b.normal[0]);
  let ny = lerp(a.normal[1], b.normal[1]);
  let nz = lerp(a.normal[2], b.normal[2]);
  const inv = 1 / Math.hypot(nx, ny, nz);
  nx *= inv;
  ny *= inv;
  nz *= inv;
  return {
    position,
    normal: [nx, ny, nz],
    color: a.color.map((value, index) => lerp(value, b.color[index])),
    biome: a.biome.map((value, index) => lerp(value, b.biome[index])),
  };
}

function assertClose(actual, expected, tolerance, message) {
  assert.ok(
    Math.abs(actual - expected) <= tolerance,
    `${message}: expected ${expected}, got ${actual} (difference ${Math.abs(actual - expected)})`,
  );
}

function assertSharedEdge(leftGeometry, leftSide, leftSegments, rightGeometry, rightSide, rightSegments, label) {
  const samples = new Set();
  for (let i = 0; i <= 240; i += 1) samples.add(i / 240);
  for (let i = 0; i <= LO; i += 1) samples.add(i / LO);
  for (let i = 0; i <= HI; i += 1) samples.add(i / HI);
  for (const t of [...samples].sort((a, b) => a - b)) {
    const left = sampleEdge(leftGeometry, leftSide, t, leftSegments);
    const right = sampleEdge(rightGeometry, rightSide, t, rightSegments);
    assertClose(left.position[0], right.position[0], 3e-4, `${label} position[0] at t=${t}`);
    assertClose(left.position[1], right.position[1], 1e-4, `${label} height at t=${t}`);
    assertClose(left.position[2], right.position[2], 3e-4, `${label} position[2] at t=${t}`);
    for (let axis = 0; axis < 3; axis += 1) {
      // Coincident vertices are bit-identical; between them the HIGH edge uses
      // two extra normalised samples per LOW segment.
      assertClose(left.normal[axis], right.normal[axis], 1e-3, `${label} normal[${axis}] at t=${t}`);
      assertClose(left.color[axis], right.color[axis], 2e-4, `${label} colour[${axis}] at t=${t}`);
    }
    for (let channel = 0; channel < 4; channel += 1) {
      assertClose(left.biome[channel], right.biome[channel], 2e-4, `${label} biome[${channel}] at t=${t}`);
    }
  }
}

function assertCoincidentVertices(leftGeometry, leftSide, leftSegments, rightGeometry, rightSide, rightSegments, pairs, label) {
  for (const [leftK, rightK] of pairs) {
    const left = vertexData(leftGeometry, edgeVertex(leftSide, leftK, leftSegments));
    const right = vertexData(rightGeometry, edgeVertex(rightSide, rightK, rightSegments));
    assert.deepEqual(left.position, right.position, `${label} position at ${leftK}/${rightK}`);
    assert.deepEqual(left.normal, right.normal, `${label} normal at ${leftK}/${rightK}`);
    assert.deepEqual(left.color, right.color, `${label} colour at ${leftK}/${rightK}`);
    assert.deepEqual(left.biome, right.biome, `${label} biome at ${leftK}/${rightK}`);
  }
}

const MID_PAIRS = [[0, 0], [HI_MID, LO / 2], [HI, LO]];

const HI_VERTICES = HI + 1;

function renderedHeightAt(terrain, x, z, useHigh) {
  const cellX = Math.floor((x + 2800) / 200);
  const cellZ = Math.floor((z + 2800) / 200);
  const cell = terrain.cellAt(cellX, cellZ);
  if (!cell) return null;
  const geometry = useHigh ? cell.hi?.geometry : cell.lo.geometry;
  if (!geometry) return null;
  const segments = useHigh ? HI : LO;
  const count = segments + 1;
  const step = 200 / segments;
  const fx = Math.min(segments - 1e-7, Math.max(0, (x - cell.x0) / step));
  const fz = Math.min(segments - 1e-7, Math.max(0, (z - cell.z0) / step));
  const gx = Math.floor(fx);
  const gz = Math.floor(fz);
  const u = fx - gx;
  const v = fz - gz;
  const position = geometry.getAttribute('position');
  const a = gz * count + gx;
  const b = a + 1;
  const c = a + count;
  const d = c + 1;
  const ya = position.getY(a);
  const yb = position.getY(b);
  const yc = position.getY(c);
  const yd = position.getY(d);
  if (u + v <= 1) return ya + (yb - ya) * u + (yc - ya) * v;
  return yb * (u + v - 1) + yc * (1 - u) + yd * (1 - v);
}

function lowRenderedHeightAt(terrain, x, z) {
  return renderedHeightAt(terrain, x, z, false);
}

function highRenderedHeightAt(terrain, x, z) {
  return renderedHeightAt(terrain, x, z, true);
}

function assertBoundaryNormalSmoothness(terrain, label) {
  const count = HI + 1;
  let worstAngle = 0;
  let compared = 0;
  for (const cell of terrain.cells) {
    if (!cell.hi) continue;
    const geometry = cell.hi.geometry;
    const normal = geometry.getAttribute('normal');
    const sides = [
      { dx: -1, dz: 0, edge: (k) => k * count, inner: (k) => k * count + 1 },
      { dx: 1, dz: 0, edge: (k) => k * count + HI, inner: (k) => k * count + HI - 1 },
      { dx: 0, dz: -1, edge: (k) => k, inner: (k) => count + k },
      { dx: 0, dz: 1, edge: (k) => HI * count + k, inner: (k) => (HI - 1) * count + k },
    ];
    for (const side of sides) {
      const neighbour = terrain.neighbor(cell, side.dx, side.dz);
      if (!neighbour || neighbour.hi) continue;
      for (let k = 0; k <= HI; k += 1) {
        const edge = side.edge(k);
        const inner = side.inner(k);
        const dot = Math.max(-1, Math.min(1,
          normal.getX(edge) * normal.getX(inner)
          + normal.getY(edge) * normal.getY(inner)
          + normal.getZ(edge) * normal.getZ(inner),
        ));
        const angle = (Math.acos(dot) * 180) / Math.PI;
        if (angle > worstAngle) worstAngle = angle;
        compared += 1;
      }
    }
  }
  assert.ok(compared > 0, `${label} must contain HIGH-LOW border normals to compare`);
  assert.ok(worstAngle < 7, `${label} boundary normal jump must stay below 7 degrees, got ${worstAngle.toFixed(2)}`);
  return { worstAngle, compared };
}

function assertAllLoadedBorders(terrain, label) {
  let highHighPairs = 0;
  let highLowPairs = 0;
  for (const cell of terrain.cells) {
    if (!cell.hi) continue;
    const normal = cell.hi.geometry.getAttribute('normal');
    const position = cell.hi.geometry.getAttribute('position');
    for (let i = 0; i < normal.count; i += 11) {
      const length = Math.hypot(normal.getX(i), normal.getY(i), normal.getZ(i));
      assert.ok(Math.abs(length - 1) < 1e-3, `${label} ${cell.key} normal ${i} must stay unit length`);
      assert.ok(normal.getY(i) > 0.2, `${label} ${cell.key} normal ${i} must point upward`);
      assert.ok(Number.isFinite(position.getY(i)), `${label} ${cell.key} height ${i} must be finite`);
    }
    for (const [dx, dz, ownSide, neighbourSide] of [
      [1, 0, 'east', 'west'],
      [0, 1, 'north', 'south'],
    ]) {
      const neighbour = terrain.neighbor(cell, dx, dz);
      if (!neighbour) continue;
      if (neighbour.hi) {
        assertSharedEdge(
          cell.hi.geometry,
          ownSide,
          HI,
          neighbour.hi.geometry,
          neighbourSide,
          HI,
          `${label} HIGH-HIGH ${cell.key}/${neighbour.key}`,
        );
        highHighPairs += 1;
      } else {
        assertSharedEdge(
          cell.hi.geometry,
          ownSide,
          HI,
          neighbour.lo.geometry,
          neighbourSide,
          LO,
          `${label} HIGH-LOW ${cell.key}/${neighbour.key}`,
        );
        highLowPairs += 1;
      }
    }
  }
  return { highHighPairs, highLowPairs };
}

test('HIGH edges follow LOW geometry, normals, colours and biome data across flat, road and hillside borders', () => {
  const { ground, terrain } = createHarness();

  const cases = [
    {
      label: 'Marine Drive vertical border',
      lowCell: terrain.cellAt(13, 19),
      highCell: terrain.cellAt(14, 19),
      lowSide: 'east',
      highSide: 'west',
    },
    {
      label: 'Marine Drive horizontal road border',
      lowCell: terrain.cellAt(14, 19),
      highCell: terrain.cellAt(14, 20),
      lowSide: 'north',
      highSide: 'south',
    },
    {
      label: 'Hillside vertical border',
      lowCell: terrain.cellAt(11, 11),
      highCell: terrain.cellAt(12, 11),
      lowSide: 'east',
      highSide: 'west',
    },
  ];

  for (const entry of cases) {
    assert.ok(entry.lowCell && entry.highCell, `${entry.label} cells must exist`);
    terrain.load(entry.highCell);
    const highGeo = entry.highCell.hi.geometry;
    const lowGeo = entry.lowCell.lo.geometry;

    assertSharedEdge(highGeo, entry.highSide, HI, lowGeo, entry.lowSide, LO, entry.label);
    assertCoincidentVertices(
      highGeo,
      entry.highSide,
      HI,
      lowGeo,
      entry.lowSide,
      LO,
      MID_PAIRS,
      entry.label,
    );

    // Every HIGH boundary vertex lies on the LOW polyline, not only the three shared vertices.
    for (let k = 0; k <= HI; k += 1) {
      const t = k / HI;
      const high = sampleEdge(highGeo, entry.highSide, t, HI);
      const low = sampleEdge(lowGeo, entry.lowSide, t, LO);
      assertClose(high.position[1], low.position[1], 6e-5, `${entry.label} boundary vertex ${k}`);
    }
    terrain.unload(entry.highCell);
  }

  // The Marine Drive border covers no clearance, partial clearance and full roadbed clearance.
  const marineLow = terrain.cellAt(13, 19).lo.geometry;
  const heights = [0, LO / 2, LO].map((gz) => vertexData(marineLow, edgeVertex('east', gz, LO)).position[1]);
  const base = [1000, 1100, 1200].map((z) => ground.heightAt(0, z));
  assertClose(heights[0], base[0], 1e-4, 'far road border must have no roadbed clearance');
  const partialDrop = base[1] - heights[1];
  const fullDrop = base[2] - heights[2];
  assertClose(partialDrop, computeLoRoadDepression(true, ground.roadDistance(0, 1100)), 1e-4, 'partial roadbed clearance');
  assert.ok(partialDrop > 0.01 && partialDrop < ROAD_BED_CLEARANCE, `expected partial roadbed clearance, got ${partialDrop}`);
  assertClose(fullDrop, ROAD_BED_CLEARANCE, 1e-4, 'road-centre border must carry the full roadbed clearance');

  const hillsideLow = terrain.cellAt(11, 11).lo.geometry;
  const hillsideHeights = Array.from({ length: LO + 1 }, (_, k) => vertexData(
    hillsideLow,
    edgeVertex('east', k, LO),
  ).position[1]);
  assert.ok(Math.max(...hillsideHeights) > 60, 'hillside case must exercise high terrain');
});

test('Vice Beach HIGH and LOW borders stay continuous through the wet shoreline zone', () => {
  const { terrain } = createHarness();
  const lowCell = terrain.cellAt(26, 15);
  const highCell = terrain.cellAt(26, 16);
  assert.ok(lowCell && highCell, 'Vice Beach shoreline cells must exist');

  terrain.load(highCell);
  const highGeo = highCell.hi.geometry;
  const lowGeo = lowCell.lo.geometry;
  assertSharedEdge(highGeo, 'south', HI, lowGeo, 'north', LO, 'Vice Beach shoreline');
  assertCoincidentVertices(highGeo, 'south', HI, lowGeo, 'north', LO, MID_PAIRS, 'Vice Beach shoreline');

  const shorelineHeights = Array.from({ length: 241 }, (_, i) => sampleEdge(highGeo, 'south', i / 240, HI).position[1]);
  assert.ok(
    shorelineHeights.some((height) => height > 0.05 && height < 0.8),
    'edge must contain wet-shore heights between the waterline and the capillary band limit',
  );
  assert.ok(shorelineHeights.some((height) => height < -0.5), 'edge must continue into the seabed');
});

test('loading and unloading a neighbour switches both HIGH borders between conformed and full resolution without new colliders', () => {
  const { ground, terrain, scene, colliderCount, removedColliderCount } = createHarness();
  const west = terrain.cellAt(13, 19);
  const east = terrain.cellAt(14, 19);
  assert.ok(west && east);
  const westLowEdge = west.lo.geometry;
  const eastLowEdge = east.lo.geometry;

  // LOW-LOW: every shared LOW vertex is already exact.
  assertCoincidentVertices(
    westLowEdge,
    'east',
    LO,
    eastLowEdge,
    'west',
    LO,
    Array.from({ length: LO + 1 }, (_, k) => [k, k]),
    'LOW-LOW',
  );

  terrain.load(east);
  assert.equal(terrain.loadedCells, 1);
  assert.equal(colliderCount(), 1);
  assertSharedEdge(east.hi.geometry, 'west', HI, westLowEdge, 'east', LO, 'HIGH-LOW after loading east');
  assertCoincidentVertices(
    east.hi.geometry,
    'west',
    HI,
    westLowEdge,
    'east',
    LO,
    MID_PAIRS,
    'HIGH-LOW after loading east',
  );

  const sharedMidpoint = edgeVertex('west', HI_MID, HI);
  const conformedEast = east.hi.geometry.getAttribute('position').getY(sharedMidpoint);
  const baseHeight = ground.heightAt(0, 1100);
  const expectedMidDrop = computeLoRoadDepression(true, ground.roadDistance(0, 1100));
  assertClose(baseHeight - conformedEast, expectedMidDrop, 1e-4, 'road-facing HIGH edge must conform to the LOW clearance');
  assert.ok(baseHeight - conformedEast > 0.01, 'partial roadbed clearance must be visible on the border');

  // Inside the full-clearance road zone the border drops by the LOW clearance,
  // while the next HIGH row uses the smaller HIGH roadbed clearance. This bounds
  // the interior transition to the difference between both clearances.
  const roadK = Math.round((80 / 200) * HI);
  const roadZ = 1000 + (roadK / HI) * 200;
  const roadEdgeVertex = edgeVertex('west', roadK, HI);
  const roadBase = ground.heightAt(0, roadZ);
  const roadEdgeY = east.hi.geometry.getAttribute('position').getY(roadEdgeVertex);
  assertClose(roadBase - roadEdgeY, ROAD_BED_CLEARANCE, 1e-4, 'road-centre border clearance');
  const interiorVertex = roadK * HI_VERTICES + 1;
  const interiorX = 200 / HI;
  const interiorY = east.hi.geometry.getAttribute('position').getY(interiorVertex);
  const expectedInteriorY = ground.heightAt(interiorX, roadZ)
    - computeRoadbedClearance(false, ground.roadDistance(interiorX, roadZ));
  assertClose(interiorY, expectedInteriorY, 1e-4, 'first HIGH interior row must use the HIGH roadbed clearance');
  const expectedRise = ROAD_BED_CLEARANCE - HIGH_ROAD_BED_CLEARANCE;
  const interiorRise = interiorY - roadEdgeY;
  assertClose(interiorRise, expectedRise, 1e-4, 'HIGH interior road transition must equal the clearance difference');
  assert.ok(interiorRise > 0.2 && interiorRise < ROAD_BED_CLEARANCE,
    `HIGH interior road transition must stay smaller than the LOW clearance, got ${interiorRise}`);
  const edgeNormalY = east.hi.geometry.getAttribute('normal').getY(roadEdgeVertex);
  const interiorNormalY = east.hi.geometry.getAttribute('normal').getY(interiorVertex);
  assert.ok(edgeNormalY > 0.9 && interiorNormalY > 0.9, 'road-facing edge and first interior row must keep upward normals');

  terrain.load(west);
  assert.equal(terrain.loadedCells, 2);
  assert.equal(colliderCount(), 2, 'refreshing existing boundaries must not recreate colliders');
  assertSharedEdge(east.hi.geometry, 'west', HI, west.hi.geometry, 'east', HI, 'HIGH-HIGH after loading west');
  assertCoincidentVertices(
    east.hi.geometry,
    'west',
    HI,
    west.hi.geometry,
    'east',
    HI,
    Array.from({ length: HI + 1 }, (_, k) => [k, k]),
    'HIGH-HIGH after loading west',
  );
  const restoredEast = east.hi.geometry.getAttribute('position').getY(sharedMidpoint);
  const expectedHighMid = baseHeight - computeRoadbedClearance(false, ground.roadDistance(0, 1100));
  assertClose(restoredEast, expectedHighMid, 1e-4, 'HIGH-HIGH midpoint must restore the full-resolution HIGH height');
  assert.ok(restoredEast - conformedEast > 0.01, 'HIGH-HIGH refresh must lift the previously conformed edge');

  const loadedWestMesh = west.hi;
  terrain.unload(west);
  assert.equal(terrain.loadedCells, 1);
  assert.equal(colliderCount(), 2, 'unloading must not create a replacement collider');
  assert.equal(removedColliderCount(), 1);
  assert.equal(west.hi, null);
  assert.equal(west.lo.visible, true);
  assert.equal(scene.objects.has(loadedWestMesh), false);
  assertSharedEdge(east.hi.geometry, 'west', HI, west.lo.geometry, 'east', LO, 'HIGH-LOW after unloading west');
  assertCoincidentVertices(
    east.hi.geometry,
    'west',
    HI,
    west.lo.geometry,
    'east',
    LO,
    MID_PAIRS,
    'HIGH-LOW after unloading west',
  );
  assertClose(
    east.hi.geometry.getAttribute('position').getY(sharedMidpoint),
    conformedEast,
    1e-5,
    'unloading must restore the exact conformed height',
  );

  // With both orthogonal neighbours HIGH and only the diagonal LOW, all three
  // HIGH cells must still meet the single LOW corner at the exact same point.
  const corner = createHarness();
  const northEast = corner.terrain.cellAt(14, 19);
  const northWest = corner.terrain.cellAt(13, 19);
  const southEast = corner.terrain.cellAt(14, 18);
  const southWestLow = corner.terrain.cellAt(13, 18);
  assert.ok(northEast && northWest && southEast && southWestLow, 'diagonal corner cells must exist');
  corner.terrain.load(northEast);
  corner.terrain.load(northWest);
  corner.terrain.load(southEast);
  const lowCorner = vertexData(southWestLow.lo.geometry, edgeVertex('north', LO, LO));
  const highCorners = [
    vertexData(northEast.hi.geometry, edgeVertex('south', 0, HI)),
    vertexData(northWest.hi.geometry, edgeVertex('south', HI, HI)),
    vertexData(southEast.hi.geometry, edgeVertex('north', 0, HI)),
  ];
  for (const data of highCorners) {
    assert.deepEqual(data, lowCorner, 'HIGH corners around a diagonal LOW cell must match the LOW corner');
  }
});

test('all loaded cell borders stay seamless after streaming across Bayside and Vice Coast', () => {
  const { terrain } = createHarness();

  terrain.update(50, 1100, 999);
  assert.ok(terrain.loadedCells > 0, 'Bayside must load HIGH cells');
  const bayside = assertAllLoadedBorders(terrain, 'Bayside');
  assert.ok(bayside.highLowPairs > 0 || bayside.highHighPairs > 0, 'Bayside must contain loaded borders');
  assertBoundaryNormalSmoothness(terrain, 'Bayside');

  terrain.update(2500, 300, 999);
  assert.ok(terrain.loadedCells > 0, 'Vice Coast must load HIGH cells');
  const vice = assertAllLoadedBorders(terrain, 'Vice Coast');
  assert.ok(vice.highLowPairs > 0 || vice.highHighPairs > 0, 'Vice Coast must contain loaded borders');
  assertBoundaryNormalSmoothness(terrain, 'Vice Coast');

  terrain.update(50, 1100, 999);
  assertAllLoadedBorders(terrain, 'Bayside return');
  assertBoundaryNormalSmoothness(terrain, 'Bayside return');

  const diagnostics = terrain.materialDiagnostics();
  assert.equal(diagnostics.loadedCells, terrain.loadedCells);
  assert.equal(diagnostics.terrainCells, terrain.cells.length);
  assert.ok(diagnostics.boundaryRefreshes > 0, 'streaming must refresh conformed boundaries');
});

test('LOW roadbed stays below road surfaces and diagnostics report LOD memory and triangle cost', () => {
  const { ground, terrain } = createHarness();
  let checked = 0;
  let worstMargin = -Infinity;
  let worstAt = null;

  for (const road of ground.roads) {
    for (let i = 0; i < road.points.length - 1; i += 1) {
      const from = road.points[i];
      const to = road.points[i + 1];
      const dx = to.x - from.x;
      const dz = to.z - from.z;
      const length = Math.hypot(dx, dz) || 1;
      const nx = -dz / length;
      const nz = dx / length;
      const steps = Math.max(1, Math.round(length / 8));
      for (let s = 0; s < steps; s += 1) {
        const u = (s + 0.5) / steps;
        const rx = from.x + dx * u;
        const rz = from.z + dz * u;
        const roadY = from.y + (to.y - from.y) * u + 0.04;
        for (const offset of [-6, 0, 6]) {
          const x = rx + nx * offset;
          const z = rz + nz * offset;
          const cell = terrain.cellAt(Math.floor((x + 2800) / 200), Math.floor((z + 2800) / 200));
          if (!cell) continue;
          const lowY = lowRenderedHeightAt(terrain, x, z);
          if (lowY === null) continue;
          const margin = lowY - roadY;
          if (margin > worstMargin) {
            worstMargin = margin;
            worstAt = { road: road.def.id, x, z, offset, lowY, roadY };
          }
          assert.ok(
            margin <= 0.005,
            `LOW terrain pokes above ${road.def.id} at (${x.toFixed(1)}, ${z.toFixed(1)}), offset ${offset}: ${margin.toFixed(3)} m`,
          );
          checked += 1;
        }
      }
    }
  }
  assert.ok(checked > 5000, `expected broad roadbed coverage, checked ${checked}`);
  assert.ok(worstMargin < 0, `all sampled LOW roadbed points must stay below road surfaces; worst ${worstMargin} at ${JSON.stringify(worstAt)}`);

  // The East Shore / Causeway junction is the worst HIGH road overlap. Load that
  // cell and verify that its HIGH roadbed clearance keeps every sample below the road.
  const junctionCell = terrain.cellAt(19, 13);
  assert.ok(junctionCell, 'East Shore junction HIGH cell must exist');
  terrain.load(junctionCell);
  let highChecked = 0;
  let worstHighMargin = -Infinity;
  for (const road of ground.roads) {
    for (let i = 0; i < road.points.length - 1; i += 1) {
      const from = road.points[i];
      const to = road.points[i + 1];
      const dx = to.x - from.x;
      const dz = to.z - from.z;
      const length = Math.hypot(dx, dz) || 1;
      const nx = -dz / length;
      const nz = dx / length;
      const steps = Math.max(1, Math.round(length / 4));
      for (let s = 0; s <= steps; s += 1) {
        const u = s / steps;
        const rx = from.x + dx * u;
        const rz = from.z + dz * u;
        if (rx < junctionCell.x0 + 12 || rx > junctionCell.x0 + 188) continue;
        if (rz < junctionCell.z0 + 12 || rz > junctionCell.z0 + 188) continue;
        const roadY = from.y + (to.y - from.y) * u + 0.04;
        for (const offset of [-6, 0, 6]) {
          const x = rx + nx * offset;
          const z = rz + nz * offset;
          if (x < junctionCell.x0 + 12 || x > junctionCell.x0 + 188) continue;
          if (z < junctionCell.z0 + 12 || z > junctionCell.z0 + 188) continue;
          const highY = highRenderedHeightAt(terrain, x, z);
          if (highY === null) continue;
          const margin = highY - roadY;
          if (margin > worstHighMargin) worstHighMargin = margin;
          assert.ok(
            margin <= 0.005,
            `HIGH terrain pokes above ${road.def.id} at (${x.toFixed(1)}, ${z.toFixed(1)}), offset ${offset}: ${margin.toFixed(3)} m`,
          );
          highChecked += 1;
        }
      }
    }
  }
  assert.ok(highChecked > 100, `expected HIGH junction roadbed samples, checked ${highChecked}`);
  assert.ok(worstHighMargin < 0, `HIGH roadbed must stay below the junction road, worst ${worstHighMargin}`);
  terrain.unload(junctionCell);

  const before = terrain.materialDiagnostics();
  assert.equal(before.hiSegments, 56);
  assert.equal(before.loSegments, 28);
  assertClose(before.highStep, 200 / 56, 1e-9, 'high lattice step');
  assertClose(before.lowStep, 200 / 28, 1e-9, 'low lattice step');
  assert.equal(before.roadBedClearance, ROAD_BED_CLEARANCE);
  assert.equal(before.highRoadBedClearance, HIGH_ROAD_BED_CLEARANCE);
  assert.equal(before.lowTrianglesPerCell, LO * LO * 2);
  assert.equal(before.highTrianglesPerCell, HI * HI * 2);
  assert.equal(before.loadedCells, 0);
  assert.equal(before.renderedTriangles, terrain.cells.length * before.lowTrianglesPerCell);
  assert.ok(before.geometryBytes > 5_000_000, `expected measurable low geometry memory, got ${before.geometryBytes}`);

  const hiGeoBytes = HI_VERTICES * HI_VERTICES * 52 + HI * HI * 2 * 12;
  const hiBaseBytes = HI_VERTICES * HI_VERTICES * 52;
  const cell = terrain.cellAt(14, 19);
  terrain.load(cell);
  const loaded = terrain.materialDiagnostics();
  assert.equal(loaded.loadedCells, 1);
  assert.equal(
    loaded.renderedTriangles - before.renderedTriangles,
    before.highTrianglesPerCell - before.lowTrianglesPerCell,
    'loading one HIGH cell replaces one LOW cell triangle count',
  );
  assert.equal(loaded.geometryBytes - before.geometryBytes, hiGeoBytes + hiBaseBytes, 'HIGH geometry plus base cache bytes');

  terrain.unload(cell);
  const unloaded = terrain.materialDiagnostics();
  assert.equal(unloaded.loadedCells, 0);
  assert.equal(unloaded.renderedTriangles, before.renderedTriangles, 'unloading must restore LOW triangle count');
  assert.equal(unloaded.geometryBytes, before.geometryBytes, 'unloading must release HIGH geometry and base cache');
});
