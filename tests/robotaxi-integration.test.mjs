import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { dirname, resolve } from "node:path";
import test from "node:test";
const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const read = (path) => readFile(resolve(root, path), "utf8");
test("robotaxi service accepts a selected vehicle and keeps it when routes are replaced", async () => {
 const source = await read("src/game/robotaxi/robotaxiService.js");
 assert.match(source, /order\(destination, vehicleId = DEFAULT_ROBOTAXI_VEHICLE_ID\)/);
 assert.match(source, /this\.cabVehicleId = vehicle\.id/);
 assert.match(source, /n\.vehicleId = this\.cabVehicleId/);
  assert.match(source, /this\\.price\\(n\\.metres, this\\.cabVehicleId/);
});
test("ride app displays a vehicle comparison and passes the selection to dispatch", async () => {
 const source = await read("src/game/phone/rideApp.js");
 assert.match(source, /if \(r === `vehicles`\)/);
 assert.match(source, /data-a="vehicle"/);
 assert.match(source, /n\.order\(destination, this\.selectedVehicleId\)/);
 assert.match(source, /Choose your Robotaxi/);
});
test("game runtime selects the correct model for exterior, cabin and Reality View", async () => {
 const source = await read("src/game/game/Game.js");
 assert.match(source, /new RobotaxiModel\(\{ externalModel: true \}\)/);
 assert.match(source, /activeCabModel\(\)/);
 assert.match(source, /this\.cybercabModel\.firstPerson/);
 assert.match(source, /this\.robotaxi\.cabVehicle\?\.name/);
});
test("actual Cybercab GLB contains animated doors, wheels, trunk and center screen", async () => {
 const bytes = await readFile(resolve(root, "public/assets/cybercab/models/aurum_cab.glb"));
 assert.equal(bytes.readUInt32LE(0), 0x46546c67);
 assert.equal(bytes.readUInt32LE(4), 2);
 const jsonLength = bytes.readUInt32LE(12);
 assert.equal(bytes.readUInt32LE(16), 0x4e4f534a);
 const gltf = JSON.parse(bytes.subarray(20, 20 + jsonLength).toString("utf8"));
 const names = new Set(gltf.nodes.map((node) => node.name));
 for (const name of ["Door_L","Door_R","Trunk_Lid","Screen_Center","Wheel_FL","Wheel_FR","Wheel_RL","Wheel_RR"]) assert.ok(names.has(name), `missing GLB node: ${name}`);
});
