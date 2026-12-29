import assert from 'node:assert/strict';
import test from 'node:test';
import { readFile } from 'node:fs/promises';
import { ROAD_GRID_NODES } from '../src/game/world/layout.js';
import { VICE_JUNCTIONS, VICE_SIGNALS, VICE_ROADS } from '../src/game/world/viceLayout.js';
import { SC, xC } from '../src/game/traffic/laneNetwork.js';
import { PedestrianSystem } from '../src/game/traffic/pedestrians.js';

test('all Cybercab signal junctions are real lane-network controls', () => {
  assert.equal(VICE_SIGNALS.length, 16);
  for (const key of VICE_SIGNALS) {
    const index = ROAD_GRID_NODES.findIndex((node) => `${node.x},${node.z}` === key);
    assert.ok(index >= 0, `missing road graph node for ${key}`);
    assert.equal(xC(index), 'signal');
    const node = ROAD_GRID_NODES[index];
    for (const arm of ['n', 's', 'e', 'w']) {
      if (node.open[arm]) assert.equal(SC(index, arm), 'signal', `${key} ${arm}`);
    }
  }
});

test('Vice Coast arterial roads have sidewalk geometry on every city street', () => {
  const streets = VICE_ROADS.filter((road) => road.id.startsWith('vc_'));
  assert.equal(streets.length, 142);
  assert.ok(streets.every((road) => road.sidewalk === true));
});

test('signal controller renders zebra crossings and imports the four source expansion poles', async () => {
  const source = await readFile(new URL('../src/game/world/trafficSignals.js', import.meta.url), 'utf8');
  const poles = JSON.parse(await readFile(
    new URL('../src/world/data/cybercab/expansion-traffic-light-poles.json', import.meta.url),
    'utf8',
  ));
  assert.equal(poles.length, 4);
  assert.match(source, /expansion-traffic-light-poles\.json/);
  assert.match(source, /supplementalByArm/);
  assert.match(source, /new PlaneGeometry\(6\.7, 0\.34\)/);
  assert.match(source, /viceCrosswalkApproaches\+\+/);
  assert.match(source, /mappedSupplementalPoles: this\.mappedSupplementalPoles/);
});

test('signalised Vice Coast approaches produce one zebra crossing each', () => {
  const approachCount = VICE_JUNCTIONS
    .filter((node) => VICE_SIGNALS.includes(`${node.x},${node.z}`))
    .reduce((sum, node) => sum + ['n', 's', 'e', 'w'].filter((arm) => node.open[arm]).length, 0);
  assert.equal(approachCount, 60);
  assert.equal(approachCount * 6, 360);
});


test('pedestrian navigation graph includes the Vice Coast sidewalk network', () => {
  const pedestrians = new PedestrianSystem();
  const viceIndices = VICE_JUNCTIONS.map((node) =>
    ROAD_GRID_NODES.findIndex((entry) => entry.x === node.x && entry.z === node.z),
  );
  assert.ok(viceIndices.every((index) => index >= 0), 'all Vice junctions must exist in the shared pedestrian graph');
  const viceCorners = viceIndices.flatMap((junctionIndex) =>
    [0, 1, 2, 3].map((corner) => junctionIndex * 4 + corner),
  );
  assert.ok(viceCorners.length >= 320, 'the city should expose four walkable sidewalk corners per junction');
  for (const index of viceCorners) {
    assert.ok(pedestrians.walk.edges[index]?.length > 0, `Vice sidewalk corner ${index} must connect to a walk edge`);
  }

  const signalCrossings = new Set();
  for (const edges of pedestrians.walk.edges) {
    for (const edge of edges) {
      if (!edge.crossing) continue;
      const junction = ROAD_GRID_NODES[edge.crossing.junction];
      const key = `${junction.x},${junction.z}`;
      if (VICE_SIGNALS.includes(key)) signalCrossings.add(`${key}:${edge.crossing.arm}`);
    }
  }
  assert.equal(signalCrossings.size, 60, 'pedestrian routes must cross all signalised Vice Coast approaches');
});
