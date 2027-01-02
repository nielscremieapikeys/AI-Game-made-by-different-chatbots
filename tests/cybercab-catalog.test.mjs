import assert from 'node:assert/strict';
import test from 'node:test';
import { VEHICLES, r7 } from '../src/game/vehicles/catalog.js';

const EXPECTED_CYBERCABS = [
  ['cybercab-sport', 'aurum_cab', 'sportsCar', 'Sports'],
  ['cybercab-suv', 'traffic_suv_coastal', 'suv', 'SUV'],
  ['cybercab-police', 'traffic_sedan_miami', 'policeInterceptor', 'Police'],
];

test('all three Cybercab presets are present in the shared dealership catalogue', () => {
  for (const [id, assetModel, sourcePresetId, category] of EXPECTED_CYBERCABS) {
    const vehicle = r7(id);
    assert.ok(VEHICLES.includes(vehicle));
    assert.equal(vehicle.assetModel, assetModel);
    assert.equal(vehicle.sourcePresetId, sourcePresetId);
    assert.equal(vehicle.category, category);
    assert.equal(vehicle.electric, true);
    assert.equal(vehicle.gears.length, 1);
    assert.ok(vehicle.mass > 1000);
    assert.ok(vehicle.wheelbase > 2);
    assert.ok(vehicle.shape.length > 4);
    assert.ok(vehicle.shape.width > 1.8);
    assert.ok(vehicle.shape.cabin.roof > 1);
    const highestBodyPoint = Math.max(...vehicle.shape.top.map((point) => point[1]));
    assert.ok(
      vehicle.shape.cabin.roof - highestBodyPoint >= 0.24 - 1e-9,
      'roof-to-body clearance must preserve the Rapier rounded-collider bevel',
    );
  }
});

test('the Cybercab police interceptor is distinguishable and has a dedicated lightbar flag', () => {
  assert.equal(r7('cybercab-police').police, true);
  assert.equal(r7('cybercab-sport').police, undefined);
  assert.equal(r7('cybercab-suv').police, undefined);
});

test('all Cybercab catalogue identifiers are unique', () => {
  const ids = VEHICLES.map((vehicle) => vehicle.id);
  assert.equal(new Set(ids).size, ids.length);
});
