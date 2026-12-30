import assert from 'node:assert/strict';
import test from 'node:test';
import { TERRAIN_LOD, TerrainStreamer } from '../src/game/world/terrain.js';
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
      assertClose(left.normal[axis], right.normal[axis], 2e-4, `${label} normal[${axis}] at t=${t}`);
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

function assertAllLoadedBorders(terrain, label) {
  let highHighPairs = 0;
  let highLowPairs = 0;
  for (const cell of terrain.cells) {
    if (!cell.hi) continue;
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

  // The Marine Drive border covers no depression, partial depression and full depression.
  const marineLow = terrain.cellAt(13, 19).lo.geometry;
  const heights = [0, 7, 14].map((gz) => vertexData(marineLow, edgeVertex('east', gz, LO)).position[1]);
  const base = [1000, 1100, 1200].map((z) => ground.heightAt(0, z));
  assertClose(heights[0], base[0], 1e-4, 'far road border must have no depression');
  const partialDrop = base[1] - heights[1];
  const fullDrop = base[2] - heights[2];
  assert.ok(partialDrop > 0.2 && partialDrop < 1.2, `expected partial road depression, got ${partialDrop}`);
  assertClose(fullDrop, 1.4, 1e-4, 'road-centre border must carry the full depression');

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
  assert.ok(baseHeight - conformedEast > 0.2, 'road-facing HIGH edge must conform to the LOW depression');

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
  assertClose(restoredEast, baseHeight, 1e-4, 'HIGH-HIGH midpoint must restore the undepressed full-resolution height');
  assert.ok(restoredEast - conformedEast > 0.2, 'HIGH-HIGH refresh must lift the previously conformed edge');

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

  terrain.update(2500, 300, 999);
  assert.ok(terrain.loadedCells > 0, 'Vice Coast must load HIGH cells');
  const vice = assertAllLoadedBorders(terrain, 'Vice Coast');
  assert.ok(vice.highLowPairs > 0 || vice.highHighPairs > 0, 'Vice Coast must contain loaded borders');

  terrain.update(50, 1100, 999);
  assertAllLoadedBorders(terrain, 'Bayside return');

  const diagnostics = terrain.materialDiagnostics();
  assert.equal(diagnostics.loadedCells, terrain.loadedCells);
  assert.equal(diagnostics.terrainCells, terrain.cells.length);
  assert.ok(diagnostics.boundaryRefreshes > 0, 'streaming must refresh conformed boundaries');
});
