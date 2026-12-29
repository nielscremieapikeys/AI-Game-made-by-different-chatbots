import assert from 'node:assert/strict';
import test from 'node:test';
import { createWaterGeometry } from '../src/game/render/water.js';

test('ocean mesh keeps dense four-metre near-field rings and a continuous far horizon', () => {
  const geometry = createWaterGeometry();
  const positions = geometry.getAttribute('position');
  const indices = geometry.getIndex();

  assert.ok(positions.count > 70000, 'near-field water needs enough vertices to represent short waves');
  assert.ok(indices.count > 400000, 'the radial ocean mesh should remain fully connected');
  assert.equal(positions.count % 512, 0, 'every radial ring should use 512 angular segments');

  const radiusAt = (index) => Math.hypot(positions.getX(index), positions.getZ(index));
  assert.ok(Math.abs(radiusAt(512) - 4) < 0.001, 'first detailed ring should be four metres from the player');
  assert.ok(Math.abs(radiusAt(1024) - 8) < 0.001, 'near-field radial spacing should remain four metres');
  assert.ok(Math.abs(radiusAt(positions.count - 1) - 9000) < 1, 'ocean mesh should reach the distant horizon');

  geometry.dispose();
});
