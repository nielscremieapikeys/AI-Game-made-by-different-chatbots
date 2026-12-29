import assert from 'node:assert/strict';
import test from 'node:test';
import RAPIER from '@dimforge/rapier3d-compat';
import { VEHICLES } from '../src/game/vehicles/catalog.js';
import { VehiclePhysics } from '../src/game/vehicles/vehiclePhysics.js';

const DEFAULT_SETUP = {
  paint: '#c7d4df',
  finish: 'metallic',
  condition: 1,
  parts: {
    wheels: 'wheels.five',
    tyres: 'tyres.street',
    spoiler: 'spoiler.none',
    kit: 'kit.stock',
    tint: 'tint.clear',
    lights: 'lights.halogen',
    interior: 'interior.black',
    engine: 'engine.0',
    brakes: 'brakes.stock',
    suspension: 'suspension.stock',
  },
};

test('Cybercab Rapier wheel controllers remain valid during actual physics updates', { timeout: 20000 }, async () => {
  await RAPIER.init();

  for (const id of ['cybercab-sport', 'cybercab-suv', 'cybercab-police']) {
    const spec = VEHICLES.find((vehicle) => vehicle.id === id);
    assert.ok(spec, `missing catalogue vehicle: ${id}`);

    const world = new RAPIER.World({ x: 0, y: -9.81, z: 0 });
    world.createCollider(
      RAPIER.ColliderDesc.cuboid(200, 0.5, 200).setTranslation(0, -0.5, 0),
    );

    let vehicle;
    try {
      vehicle = new VehiclePhysics(
        world,
        spec,
        { ...DEFAULT_SETUP, parts: { ...DEFAULT_SETUP.parts } },
        0,
        1.15,
        0,
        0,
        () => 'asphalt',
      );

      // The game chassis is Y-up and +Z-forward. Rapier defaults to +X-forward,
      // so lock both axes explicitly and guard against accidental API regressions.
      assert.equal(vehicle.vc.indexUpAxis, 1, `${id} must use local +Y as up`);
      assert.equal(vehicle.vc.indexForwardAxis, 2, `${id} must use local +Z as forward`);
      assert.equal(vehicle.wheels.length, 4, `${id} must expose four independently simulated wheels`);

      for (let frame = 0; frame < 180; frame += 1) {
        vehicle.update(1 / 120, {
          forward: 1,
          back: 0,
          steer: 0,
          handbrake: false,
        });
        world.step();
      }

      assert.ok(Number.isFinite(vehicle.speed), `${id} produced a non-finite speed`);
      assert.ok(vehicle.speed > 1, `${id} did not accelerate under throttle (speed=${vehicle.speed})`);
    } finally {
      vehicle?.dispose();
      world.free();
    }
  }
});
