import assert from "node:assert/strict";
import test from "node:test";
import {
  DEFAULT_ROBOTAXI_VEHICLE_ID,
  ROBOTAXI_VEHICLES,
  calculateRobotaxiFare,
  estimateRobotaxiWaitMinutes,
  getRobotaxiVehicle,
  getRobotaxiVehicleOptions,
} from "../src/game/robotaxi/fleet.js";

test("robotaxi fleet exposes Cybercab and Bayside Pod with distinct capacities", () => {
  assert.deepEqual(ROBOTAXI_VEHICLES.map((vehicle) => vehicle.id), ["cybercab", "bayside-pod"]);
  assert.equal(getRobotaxiVehicle("cybercab").seats, 2);
  assert.equal(getRobotaxiVehicle("bayside-pod").seats, 4);
  assert.equal(getRobotaxiVehicle("missing").id, DEFAULT_ROBOTAXI_VEHICLE_ID);
});

test("Bayside Pod keeps the legacy fare and Cybercab has its own game fare", () => {
  const distance = 500;
  assert.equal(calculateRobotaxiFare(distance, "bayside-pod"), Math.round(25 + distance * 0.2));
  assert.ok(calculateRobotaxiFare(distance, "cybercab") < calculateRobotaxiFare(distance, "bayside-pod"));
});

test("vehicle options expose availability, dispatch ETA and optional trip fare", () => {
  const options = getRobotaxiVehicleOptions(850, 510);
  assert.equal(options.length, 2);
  for (const option of options) {
    assert.equal(option.available, true);
    assert.equal(option.waitMinutes, estimateRobotaxiWaitMinutes(510));
    assert.equal(option.pickupMetres, 510);
    assert.ok(Number.isFinite(option.fare));
  }
  const higherCityFare = getRobotaxiVehicleOptions(850, 510, 1.25);
  assert.ok(higherCityFare[0].fare > options[0].fare);
  const noDestination = getRobotaxiVehicleOptions(null, 510);
  assert.equal(noDestination.every((option) => option.fare === null), true);
  assert.equal(getRobotaxiVehicleOptions(850, null).every((option) => !option.available), true);
});

test("wait estimates are finite, ceil to minutes and reject invalid distances", () => {
  assert.equal(estimateRobotaxiWaitMinutes(0), 1);
  assert.equal(estimateRobotaxiWaitMinutes(510), 1);
  assert.equal(estimateRobotaxiWaitMinutes(520), 2);
  assert.equal(estimateRobotaxiWaitMinutes(Number.NaN), null);
  assert.equal(estimateRobotaxiWaitMinutes(-1), null);
});
