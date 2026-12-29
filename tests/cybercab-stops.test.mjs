import assert from 'node:assert/strict';
import test from 'node:test';
import sourceStops from '../src/world/data/cybercab/robotaxi-stops.json' with { type: 'json' };
import { VICE } from '../src/game/world/viceLayout.js';
import { PLACES } from '../src/game/robotaxi/autopilot.js';
import {
  CYBERCAB_ROBOTAXI_STOPS,
  robotaxiRouteTarget,
  taxiPassengerSpawn,
} from '../src/game/robotaxi/cybercabStops.js';

test('all ten source Robotaxi stops are exposed as unique Vice Coast destinations', () => {
  assert.equal(sourceStops.length, 10);
  assert.equal(CYBERCAB_ROBOTAXI_STOPS.length, 10);

  const stopIds = CYBERCAB_ROBOTAXI_STOPS.map((stop) => stop.id);
  assert.equal(new Set(stopIds).size, sourceStops.length);

  for (const stop of CYBERCAB_ROBOTAXI_STOPS) {
    assert.ok(PLACES.some((place) => place.id === stop.id), `${stop.id} missing from Robotaxi destinations`);
    assert.equal(stop.kind, 'curb');
    assert.equal(stop.town, true);
  }
});

test('source stop coordinates and bay geometry use the shared Vice Coast world offset', () => {
  for (const source of sourceStops) {
    const stop = CYBERCAB_ROBOTAXI_STOPS.find((candidate) => candidate.sourceStopId === source.id);
    assert.ok(stop, `missing transformed stop ${source.id}`);

    assert.equal(stop.x, source.position.x + VICE.ox);
    assert.equal(stop.z, source.position.z + VICE.oz);
    assert.deepEqual(stop.sourcePosition, {
      ...source.position,
      x: source.position.x + VICE.ox,
      z: source.position.z + VICE.oz,
    });
    assert.deepEqual(stop.bayCenter, {
      ...source.bayCenter,
      x: source.bayCenter.x + VICE.ox,
      z: source.bayCenter.z + VICE.oz,
    });
    assert.deepEqual(stop.bayDimensions, source.bayDimensions);
  }
});

test('source stop passenger waiting areas, heading and beacon metadata are preserved', () => {
  for (const source of sourceStops) {
    const stop = CYBERCAB_ROBOTAXI_STOPS.find((candidate) => candidate.sourceStopId === source.id);
    assert.equal(stop.name, source.name);
    assert.equal(stop.zoneType, source.zoneType);
    assert.equal(stop.heading, source.headingRad);
    assert.equal(stop.laneId, source.laneId);
    assert.equal(stop.splineSide, source.splineSide);
    assert.equal(stop.splineT, source.splineT);
    assert.equal(stop.sourceDistanceMeters, source.distanceMeters);
    assert.equal(stop.beaconColor, source.beaconColor);
    assert.equal(stop.servesId, source.servesId ?? null);
    assert.deepEqual(stop.passengerWaitArea, {
      ...source.passengerWaitArea,
      center: {
        ...source.passengerWaitArea.center,
        x: source.passengerWaitArea.center.x + VICE.ox,
        z: source.passengerWaitArea.center.z + VICE.oz,
      },
    });
  }
});

test('Taxi Mode uses a source waiting-area centre and keeps a safe fallback for other places', () => {
  const stop = CYBERCAB_ROBOTAXI_STOPS[1];
  const pose = taxiPassengerSpawn(stop, { x: 1, z: 2, heading: 3 });
  assert.equal(pose.x, stop.passengerWaitArea.center.x);
  assert.equal(pose.z, stop.passengerWaitArea.center.z);
  assert.equal(pose.heading, stop.passengerWaitArea.rotationY);

  const fallback = { x: 1, z: 2, heading: 3 };
  assert.equal(taxiPassengerSpawn(PLACES.find((place) => place.id === 'depot'), fallback), fallback);
});

test('Robotaxi route endpoints prefer the source-defined bay centre', () => {
  for (const stop of CYBERCAB_ROBOTAXI_STOPS) {
    assert.deepEqual(robotaxiRouteTarget(stop), {
      x: stop.bayCenter.x,
      z: stop.bayCenter.z,
    });
  }
  assert.deepEqual(robotaxiRouteTarget(PLACES.find((place) => place.id === 'depot')), {
    x: PLACES.find((place) => place.id === 'depot').x,
    z: PLACES.find((place) => place.id === 'depot').z,
  });
});
