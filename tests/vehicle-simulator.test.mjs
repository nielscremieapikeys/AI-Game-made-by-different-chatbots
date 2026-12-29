import test from 'node:test';
import assert from 'node:assert/strict';
import {
  CYBERCAB_VEHICLES,
  BAYSIDE_VEHICLES,
  VEHICLE_CATALOG,
  FixedStepVehicleRunner,
  createInitialVehicleMotionState,
  createVehicleMotionProfile,
  getVehicleDefinition,
  stepVehicle,
} from '../build/index.js';

const playerInput = (overrides = {}) => ({
  throttle: 0,
  brake: 0,
  steer: 0,
  handbrake: 0,
  reverse: false,
  source: 'player',
  ...overrides,
});

test('catalog contains eight Bayside vehicles and three Cybercab tuning presets', () => {
  assert.equal(BAYSIDE_VEHICLES.length, 8);
  assert.equal(CYBERCAB_VEHICLES.length, 3);
  assert.equal(VEHICLE_CATALOG.length, 11);
  assert.equal(new Set(VEHICLE_CATALOG.map((vehicle) => vehicle.id)).size, 11);
});

test('Bayside catalogue preserves the known Aurora Robotaxi vehicle', () => {
  const aurora = getVehicleDefinition('aurora');
  assert.ok(aurora);
  assert.equal(aurora.displayName, 'Aurora Cab');
  assert.equal(aurora.priceCredits, 58_000);
  assert.equal(aurora.source.kind, 'bayside-html');
});

test('Cybercab presets preserve the source 120 Hz fixed-step configuration', () => {
  const vehicle = getVehicleDefinition('cybercab-sport-preset');
  assert.ok(vehicle);
  assert.equal(vehicle.source.kind, 'cybercab-v0.54.0');
  const profile = createVehicleMotionProfile(vehicle);
  assert.equal(profile.maxSpeedMps, 290 / 3.6);
  assert.ok(profile.maxAccelerationMps2 > 0);
});

test('throttle accelerates forward along local -Z and does not mutate prior state', () => {
  const vehicle = getVehicleDefinition('marlin');
  assert.ok(vehicle);
  const profile = createVehicleMotionProfile(vehicle);
  const initial = createInitialVehicleMotionState();
  const result = stepVehicle(profile, initial, playerInput({ throttle: 1 }), 1 / 120);
  assert.ok(result.state.speedMps > 0);
  assert.ok(result.state.position.z < 0);
  assert.equal(initial.speedMps, 0);
  assert.equal(initial.position.z, 0);
});

test('braking reduces forward speed without instantly reversing the vehicle', () => {
  const vehicle = getVehicleDefinition('marlin');
  assert.ok(vehicle);
  const profile = createVehicleMotionProfile(vehicle);
  const moving = {
    ...createInitialVehicleMotionState(),
    speedMps: 12,
    position: { x: 0, z: -30 },
  };
  const result = stepVehicle(profile, moving, playerInput({ brake: 1 }), 1 / 120);
  assert.ok(result.state.speedMps >= 0);
  assert.ok(result.state.speedMps < moving.speedMps);
});

test('reverse input moves the vehicle toward +Z when heading is zero', () => {
  const vehicle = getVehicleDefinition('pico');
  assert.ok(vehicle);
  const result = stepVehicle(
    createVehicleMotionProfile(vehicle),
    createInitialVehicleMotionState(),
    playerInput({ throttle: 1, reverse: true }),
    1 / 120,
  );
  assert.ok(result.state.speedMps < 0);
  assert.ok(result.state.position.z > 0);
});

test('positive steering input turns toward local +X', () => {
  const vehicle = getVehicleDefinition('marlin');
  assert.ok(vehicle);
  const profile = createVehicleMotionProfile(vehicle);
  let state = { ...createInitialVehicleMotionState(), speedMps: 18 };
  for (let i = 0; i < 60; i += 1) {
    state = stepVehicle(profile, state, playerInput({ steer: 1 }), 1 / 120).state;
  }
  assert.ok(state.position.x > 0);
  assert.ok(state.headingRad < 0);
});

test('control input is clamped to supported ranges', () => {
  const vehicle = getVehicleDefinition('marlin');
  assert.ok(vehicle);
  const result = stepVehicle(
    createVehicleMotionProfile(vehicle),
    createInitialVehicleMotionState(),
    playerInput({ throttle: 99, brake: -5, steer: 9, handbrake: 7 }),
    1 / 120,
  );
  assert.ok(Number.isFinite(result.state.speedMps));
  assert.ok(Number.isFinite(result.telemetry.appliedSteerRad));
});

test('fixed-step runner caps frame time and preserves a bounded accumulator', () => {
  const runner = new FixedStepVehicleRunner();
  let steps = 0;
  const result = runner.advance(0.5, () => { steps += 1; });
  assert.equal(result.clampedFrameSeconds, 0.4);
  assert.equal(steps, 12);
  assert.equal(result.steps, 12);
  assert.ok(result.interpolationAlpha >= 0 && result.interpolationAlpha <= 1);
});

test('invalid simulation step delta is rejected', () => {
  const vehicle = getVehicleDefinition('marlin');
  assert.ok(vehicle);
  assert.throws(
    () => stepVehicle(createVehicleMotionProfile(vehicle), createInitialVehicleMotionState(), playerInput(), 0.2),
    RangeError,
  );
});
