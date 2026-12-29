import assert from 'node:assert/strict';
import test from 'node:test';
import { Box3, BoxGeometry, Group, Mesh, MeshStandardMaterial, Vector3 } from 'three';
import { normalizeCybercabModel } from '../src/game/vehicles/cybercabModel.js';

test('Cybercab model axes and bounds are fitted to the game vehicle basis', () => {
  const source = new Group();
  const body = new Mesh(new BoxGeometry(4.5, 1.5, 2), new MeshStandardMaterial({ color: 0xffffff }));
  body.name = 'VehicleBody';
  source.add(body);

  const normalized = normalizeCybercabModel(source, { width: 2, height: 1.5, length: 4.5 });
  assert.ok(normalized);

  const bounds = new Box3().setFromObject(normalized);
  const size = bounds.getSize(new Vector3());
  assert.ok(Math.abs(size.x - 2) < 1e-5, `expected width 2, got ${size.x}`);
  assert.ok(Math.abs(size.y - 1.5) < 1e-5, `expected height 1.5, got ${size.y}`);
  assert.ok(Math.abs(size.z - 4.5) < 1e-5, `expected length 4.5, got ${size.z}`);
  assert.ok(Math.abs(bounds.min.y) < 1e-5, 'vehicle must sit on local ground level');
});

test('wheel meshes can be omitted when the shared game wheel rig is used', () => {
  const source = new Group();
  const body = new Mesh(new BoxGeometry(4.5, 1.5, 2), new MeshStandardMaterial());
  body.name = 'VehicleBody';
  const wheel = new Mesh(new BoxGeometry(0.5, 0.5, 0.25), new MeshStandardMaterial());
  wheel.name = 'Wheel_Front_Left';
  wheel.position.set(1.25, -0.5, 0.75);
  source.add(body, wheel);

  const normalized = normalizeCybercabModel(
    source,
    { width: 2, height: 1.5, length: 4.5 },
    { hideWheelMeshes: true },
  );
  assert.ok(normalized);
  assert.equal(normalized.getObjectByName('Wheel_Front_Left').visible, false);
  assert.equal(source.getObjectByName('Wheel_Front_Left').visible, true);
  assert.notEqual(
    normalized.getObjectByName('VehicleBody').geometry,
    source.getObjectByName('VehicleBody').geometry,
    'the normalized instance must own its geometry',
  );
});
