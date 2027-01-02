import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { dirname, resolve } from "node:path";
import test from "node:test";
const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const read = (path) => readFile(resolve(root, path), "utf8");
test("RobotaxiModel supports a procedural Pod and the normalized Aurum Cybercab", async () => {
 const source = await read("src/game/vehicles/robotaxiModel.js");
 assert.match(source, /constructor\(\{ externalModel = true \} = \{\}\)/);
 assert.match(source, /legacy\.visible = !external/);
 assert.match(source, /createCybercabModel\('aurum_cab'/);
 assert.match(source, /getObjectByName\('Door_L'\)/);
 assert.match(source, /getObjectByName\('Screen_Center'\)/);
});
test("preloader loads Aurum before game startup", async () => {
 const source = await read("src/game/world/viceData.js");
 assert.match(source, /'aurum_cab'/);
 assert.match(source, /viceAssets\.models\.set\(name, gltf\.scene\)/);
});
