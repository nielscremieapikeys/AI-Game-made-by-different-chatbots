import assert from 'node:assert/strict';
import test from 'node:test';
import { readFileSync } from 'node:fs';
import RAPIER from '@dimforge/rapier3d-compat';
import { VEHICLES } from '../src/game/vehicles/catalog.js';
import {
  CYBERCAB_RAPIER_DAMPING_SCALE,
  CYBERCAB_RAPIER_SPRING_SCALE,
  VehiclePhysics,
} from '../src/game/vehicles/vehiclePhysics.js';

const sourcePresetText = readFileSync(
  new URL('../src/world/cybercab-presets.ts', import.meta.url),
  'utf8',
);
const sourcePresetStart = sourcePresetText.indexOf('export const CYBERCAB_PRESETS = ') +
  'export const CYBERCAB_PRESETS = '.length;
const sourcePresetEnd = sourcePresetText.indexOf(' as const;', sourcePresetStart);
const SOURCE_PRESETS = JSON.parse(sourcePresetText.slice(sourcePresetStart, sourcePresetEnd));

test('active Cybercab suspension adapters exactly preserve the extracted source presets', () => {
  for (const spec of VEHICLES.filter((vehicle) => vehicle.sourcePresetId)) {
    const source = SOURCE_PRESETS[spec.sourcePresetId]?.threejs?.suspension;
    assert.ok(source, `missing source suspension preset for ${spec.id}`);
    assert.deepEqual(spec.sourceSuspension, source, `${spec.id} suspension data drifted from source`);
  }
});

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
        0, // Static equilibrium pose on the fixture floor for the source spring rates.
        0,
        0,
        () => 'asphalt',
      );

      // The game chassis is Y-up and +Z-forward. Rapier defaults to +X-forward,
      // so lock both axes explicitly and guard against accidental API regressions.
      assert.equal(vehicle.vc.indexUpAxis, 1, `${id} must use local +Y as up`);
      assert.equal(vehicle.vc.indexForwardAxis, 2, `${id} must use local +Z as forward`);
      assert.equal(vehicle.wheels.length, 4, `${id} must expose four independently simulated wheels`);

      const sourceSuspension = spec.sourceSuspension;
      assert.ok(sourceSuspension, `${id} must carry its source suspension tune`);
      const frontRate = (sourceSuspension.front.springRateNpm / spec.mass) * CYBERCAB_RAPIER_SPRING_SCALE;
      const rearRate = (sourceSuspension.rear.springRateNpm / spec.mass) * CYBERCAB_RAPIER_SPRING_SCALE;
      const frontCompression = (sourceSuspension.front.bumpDampingNspm / spec.mass) * CYBERCAB_RAPIER_DAMPING_SCALE;
      const rearCompression = (sourceSuspension.rear.bumpDampingNspm / spec.mass) * CYBERCAB_RAPIER_DAMPING_SCALE;
      assert.ok(Math.abs(vehicle.vc.wheelSuspensionStiffness(0) - frontRate) < 1e-4);
      assert.ok(Math.abs(vehicle.vc.wheelSuspensionStiffness(1) - frontRate) < 1e-4);
      assert.ok(Math.abs(vehicle.vc.wheelSuspensionStiffness(2) - rearRate) < 1e-4);
      assert.ok(Math.abs(vehicle.vc.wheelSuspensionStiffness(3) - rearRate) < 1e-4);
      assert.ok(Math.abs(vehicle.vc.wheelSuspensionCompression(0) - frontCompression) < 1e-4);
      assert.ok(Math.abs(vehicle.vc.wheelSuspensionCompression(2) - rearCompression) < 1e-4);
      assert.ok(Math.abs(
        vehicle.vc.wheelSuspensionRestLength(0) - sourceSuspension.restLengthM,
      ) < 1e-6);
      assert.ok(Math.abs(
        vehicle.vc.wheelMaxSuspensionTravel(0) -
        Math.max(sourceSuspension.maxCompressionM, sourceSuspension.maxDroopM),
      ) < 1e-6);

      // Allow the vehicle to settle from the same spawn height used by the game,
      // then verify sustained powered movement rather than a below-ground spawn.
      let allWheelContactFrames = 0;
      let minChassisY = Number.POSITIVE_INFINITY;
      let maxChassisY = Number.NEGATIVE_INFINITY;
      for (let frame = 0; frame < 360; frame += 1) {
        vehicle.update(1 / 120, {
          forward: 1,
          back: 0,
          steer: 0,
          handbrake: false,
        });
        if ([0, 1, 2, 3].every((index) => vehicle.vc.wheelIsInContact(index))) {
          allWheelContactFrames += 1;
        }
        minChassisY = Math.min(minChassisY, vehicle.position.y);
        maxChassisY = Math.max(maxChassisY, vehicle.position.y);
        world.step();
      }

      assert.ok(Number.isFinite(vehicle.speed), `${id} produced a non-finite speed`);
      const wheelDiagnostics = vehicle.wheels.map((wheel, index) => ({
        index,
        contact: vehicle.vc.wheelIsInContact(index),
        suspensionLength: vehicle.vc.wheelSuspensionLength(index),
        stiffness: vehicle.vc.wheelSuspensionStiffness(index),
        compression: vehicle.vc.wheelSuspensionCompression(index),
        positionY: wheel.y,
        engineForce: vehicle.vc.wheelEngineForce(index),
        brake: vehicle.vc.wheelBrake(index),
        frictionSlip: vehicle.vc.wheelFrictionSlip(index),
        suspensionForce: vehicle.vc.wheelSuspensionForce(index),
        maxSuspensionForce: vehicle.vc.wheelMaxSuspensionForce(index),
        forwardImpulse: vehicle.vc.wheelForwardImpulse(index),
        sideImpulse: vehicle.vc.wheelSideImpulse(index),
        hardPoint: (() => { const p = vehicle.vc.wheelHardPoint(index); return [p.x, p.y, p.z]; })(),
        contactPoint: (() => { const p = vehicle.vc.wheelContactPoint(index); return [p.x, p.y, p.z]; })(),
        contactNormal: (() => { const p = vehicle.vc.wheelContactNormal(index); return [p.x, p.y, p.z]; })(),
      }));
      assert.ok(
        vehicle.speed > 1,
        `${id} did not accelerate under throttle (speed=${vehicle.speed}, chassisY=${vehicle.position.y}, minY=${minChassisY}, maxY=${maxChassisY}, allWheelContactFrames=${allWheelContactFrames}, bodyMass=${vehicle.body.mass()}, wheels=${JSON.stringify(wheelDiagnostics)})`,
      );
    } finally {
      vehicle?.dispose();
      world.free();
    }
  }
});
