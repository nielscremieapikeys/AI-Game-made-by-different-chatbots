import assert from 'node:assert/strict';
import test from 'node:test';
import sourceStops from '../src/world/data/cybercab/robotaxi-stops.json' with { type: 'json' };
import sourceCurbZones from '../src/world/data/cybercab/curb-pickup-zones.json' with { type: 'json' };
import { VICE } from '../src/game/world/viceLayout.js';
import { PLACES } from '../src/game/robotaxi/autopilot.js';
import {
  CYBERCAB_CURB_ZONES,
  CYBERCAB_ROBOTAXI_STOPS,
  nearestCybercabCurbPlace,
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


test('all twelve source curb pickup/drop-off zones are preserved and offset into Vice Coast', () => {
  assert.equal(sourceCurbZones.length, 12);
  assert.equal(CYBERCAB_CURB_ZONES.length, 12);
  assert.equal(new Set(CYBERCAB_CURB_ZONES.map((zone) => zone.id)).size, 12);

  for (const source of sourceCurbZones) {
    const zone = CYBERCAB_CURB_ZONES.find((candidate) => candidate.id === source.id);
    assert.ok(zone, `missing curb zone ${source.id}`);
    assert.equal(zone.roadId, source.roadId);
    assert.equal(zone.name, source.name);
    assert.equal(zone.headingRad, source.headingRad);
    assert.equal(zone.lengthMeters, source.lengthMeters);
    assert.equal(zone.trafficRule, 'RHT');
    assert.deepEqual(zone.startPos, {
      ...source.startPos,
      x: source.startPos.x + VICE.ox,
      z: source.startPos.z + VICE.oz,
    });
    assert.deepEqual(zone.endPos, {
      ...source.endPos,
      x: source.endPos.x + VICE.ox,
      z: source.endPos.z + VICE.oz,
    });
    assert.deepEqual(zone.curbPoints, source.curbPoints.map((point) => ({
      ...point, x: point.x + VICE.ox, z: point.z + VICE.oz,
    })));
    assert.deepEqual(zone.sidewalkPoints, source.sidewalkPoints.map((point) => ({
      ...point, x: point.x + VICE.ox, z: point.z + VICE.oz,
    })));
  }
});

test('dedicated Neon Club and Bayside Diner curb bays override their overlapping long curb strips', () => {
  for (const id of ['od_curb_neon_club_dropoff', 'od_curb_bayside_diner']) {
    const source = sourceCurbZones.find((zone) => zone.id === id);
    const sample = source.curbPoints[Math.floor(source.curbPoints.length / 2)];
    const destination = nearestCybercabCurbPlace(sample.x + VICE.ox, sample.z + VICE.oz, 0.25);
    assert.equal(destination?.curbPickupZoneId, id);
    assert.ok(destination.sidewalkPosition);
    assert.equal(destination.sourceRoadId, source.roadId);
  }
});

test('the two source return-street curb strips remain independently selectable', () => {
  for (const id of ['ret_curb_nb_01', 'ret_curb_sb_01']) {
    const source = sourceCurbZones.find((zone) => zone.id === id);
    const sample = source.curbPoints[Math.floor(source.curbPoints.length / 2)];
    const destination = nearestCybercabCurbPlace(sample.x + VICE.ox, sample.z + VICE.oz, 0.25);
    assert.equal(destination?.curbPickupZoneId, id);
    assert.equal(destination.sourceRoadId, 'return_street');
  }
});

test('curb matching refuses positions outside the source legal-stop corridors', () => {
  assert.equal(nearestCybercabCurbPlace(VICE.ox + 900, VICE.oz + 900, 2), null);
});
