import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { loadBuildingData, generateInterior } from '../build/game/interiors/architecture.js';
import { getBuildingEntrance, generateCompleteBuilding } from '../build/game/interiors/integration.js';

const vice = JSON.parse(await readFile(new URL('../public/assets/cybercab/vice.json', import.meta.url), 'utf8'));

test('interior blueprint generator covers every building in the source city dataset', () => {
  const buildings = loadBuildingData(vice);
  assert.equal(buildings.length, vice.buildings.length);
  assert.equal(buildings.length, 382, 'source dataset should keep its 382 building records');
  const counts = new Map();
  const designs = buildings.map((building, index) => {
    counts.set(building.archetype, (counts.get(building.archetype) ?? 0) + 1);
    const design = generateInterior(building.archetype, index, building.position, building.width, building.depth, building.height);
    assert.ok(design.rooms.length > 0, `building ${index} has at least one designed room`);
    assert.ok(design.rooms.every((room) => room.size.every((dimension) => Number.isFinite(dimension) && dimension > 0)));
    return design;
  });
  assert.equal(designs.length, 382);
  assert.equal(counts.size, 12, 'all twelve source archetypes are represented');
});

test('entrance metadata and path generation produce finite coordinates', () => {
  const building = loadBuildingData(vice)[0];
  const entrance = getBuildingEntrance('test-building', building.position, building.archetype, building.width, building.depth);
  assert.ok(entrance.exteriorDoor.every(Number.isFinite));
  const result = generateCompleteBuilding(0, building.position, building.archetype, building.width, building.depth, building.height);
  assert.ok(result.navigationPath.length >= 2);
  assert.ok(result.navigationPath.every((point) => point.every(Number.isFinite)));
});
