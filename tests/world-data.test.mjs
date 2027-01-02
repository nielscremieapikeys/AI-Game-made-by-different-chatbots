import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, resolve } from 'node:path';

const here = dirname(fileURLToPath(import.meta.url));
const dataDir = resolve(here, '../src/world/data/cybercab');
const read = (name) => JSON.parse(readFileSync(resolve(dataDir, name), 'utf8'));

const roadLayout = read('main-road-layout.json');
const stops = read('robotaxi-stops.json');
const sockets = read('expansion-sockets.json');
const connectors = read('expansion-connectors.json');
const trafficRule = read('traffic-rule.json');
const poles = read('expansion-traffic-light-poles.json');
const curbZones = read('curb-pickup-zones.json');
const manifest = read('manifest.json');

test('Cybercab main road layout retains source centerline, lanes and markings', () => {
  assert.equal(roadLayout.centerline.type, 'centripetal_catmull_rom');
  assert.ok(roadLayout.centerline.controlPoints.length > 50);
  assert.ok(Array.isArray(roadLayout.lanes));
  assert.ok(roadLayout.markings.some((marking) => marking.id === 'mk_center'));
});

test('Cybercab Robotaxi waypoint data has ten unique stops', () => {
  assert.equal(stops.length, 10);
  assert.equal(new Set(stops.map((stop) => stop.id)).size, 10);
  assert.ok(stops.some((stop) => stop.id === 'stop_neon_club_dropoff'));
  assert.ok(stops.every((stop) => Number.isFinite(stop.position.x) && Number.isFinite(stop.position.z)));
});

test('expansion sockets and connectors preserve the same five source IDs', () => {
  assert.equal(sockets.length, 5);
  assert.equal(connectors.length, 5);
  assert.deepEqual(sockets.map((entry) => entry.id), connectors.map((entry) => entry.id));
  assert.ok(sockets.some((entry) => entry.id === 'exp_causeway_north'));
});

test('Cybercab traffic-rule token is preserved as source metadata', () => {
  assert.equal(trafficRule, 'RHT');
});

test('expansion signal poles attach to two expansion intersections', () => {
  assert.equal(poles.length, 4);
  assert.deepEqual(new Set(poles.map((pole) => pole.intersectionId)), new Set(['exp_side_south', 'exp_side_north']));
});

test('world-data manifest identifies static AST extraction and source axes', () => {
  assert.equal(manifest.datasets.length, 7);
  assert.match(manifest.extractionMethod, /never executed/);
  assert.match(manifest.coordinateMetadata.sourceWorld, /\+Z forward/);
  assert.match(manifest.coordinateMetadata.conversion, /No coordinate conversion/);
});


test('curb pickup/drop-off zones are part of the repeatable AST extraction', () => {
  assert.equal(curbZones.length, 12);
  assert.equal(new Set(curbZones.map((zone) => zone.id)).size, 12);
  assert.ok(curbZones.every((zone) => zone.curbPoints.length >= 2 && zone.sidewalkPoints.length === zone.curbPoints.length));
  assert.ok(manifest.datasets.some((dataset) =>
    dataset.variable === 'ob' && dataset.file === 'curb-pickup-zones.json' && dataset.recordsOrKeys === 12,
  ));
});
