import assert from 'node:assert/strict';
import test from 'node:test';
import {
  VEHICLE_ENTRY_DURATION,
  VEHICLE_EXIT_DURATION,
  vehicleTransitionFrame,
} from '../src/game/vehicles/vehicleInteraction.js';

test('vehicle entry opens the door, moves the player to the seat, then closes it', () => {
  const start = vehicleTransitionFrame('enter', 0);
  const open = vehicleTransitionFrame('enter', VEHICLE_ENTRY_DURATION * 0.28);
  const seated = vehicleTransitionFrame('enter', VEHICLE_ENTRY_DURATION * 0.88);
  const finish = vehicleTransitionFrame('enter', VEHICLE_ENTRY_DURATION);
  assert.equal(start.pathProgress, 0);
  assert.equal(start.doorOpen, 0);
  assert.ok(open.doorOpen > 0.9);
  assert.ok(seated.pathProgress > 0.9);
  assert.ok(seated.seatProgress > 0.9);
  assert.equal(finish.doorOpen, 0);
  assert.equal(finish.visible, false);
  assert.equal(finish.done, true);
});

test('vehicle exit starts seated, leaves through the open door and ends outside', () => {
  const start = vehicleTransitionFrame('exit', 0);
  const door = vehicleTransitionFrame('exit', VEHICLE_EXIT_DURATION * 0.3);
  const outside = vehicleTransitionFrame('exit', VEHICLE_EXIT_DURATION * 0.9);
  const finish = vehicleTransitionFrame('exit', VEHICLE_EXIT_DURATION);
  assert.equal(start.pathProgress, 0);
  assert.equal(start.seatProgress, 1);
  assert.equal(start.visible, true);
  assert.ok(door.doorOpen > 0.9);
  assert.ok(outside.pathProgress > 0.9);
  assert.ok(outside.seatProgress < 0.1);
  assert.equal(finish.doorOpen, 0);
  assert.equal(finish.done, true);
});

test('transition progress is clamped for negative and oversized elapsed time', () => {
  assert.equal(vehicleTransitionFrame('enter', -5).progress, 0);
  assert.equal(vehicleTransitionFrame('exit', 100).progress, 1);
});

test('unknown transition kinds are rejected', () => {
  assert.throws(() => vehicleTransitionFrame('board', 0), TypeError);
});

test('entry and exit durations stay inside the intended animation window', () => {
  assert.ok(VEHICLE_ENTRY_DURATION >= 1.5 && VEHICLE_ENTRY_DURATION <= 2.5);
  assert.ok(VEHICLE_EXIT_DURATION >= 1.5 && VEHICLE_EXIT_DURATION <= 2.5);
});
