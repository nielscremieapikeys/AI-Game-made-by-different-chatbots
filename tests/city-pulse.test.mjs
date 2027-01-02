import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { CityPulse, cityConditions } from '../src/game/city/cityPulse.js';
import { PedestrianSystem } from '../src/game/traffic/pedestrians.js';

test('time and weather give every system one consistent answer', () => {
  const noon = cityConditions({ hour: 12 });
  const rush = cityConditions({ hour: 17.5 });
  const dead = cityConditions({ hour: 3, night: 1 });
  const storm = cityConditions({ hour: 12, rain: 1, wet: 1 });
  const fog = cityConditions({ hour: 12, mist: 1 });
  assert.ok(rush.trafficLevel > noon.trafficLevel && dead.trafficLevel < noon.trafficLevel * 0.6);
  assert.ok(storm.walkLevel < noon.walkLevel && storm.walkPace > 1 && storm.umbrellas === 1);
  assert.equal(noon.umbrellas, 0);
  assert.ok(!noon.headlights && dead.headlights && storm.headlights && fog.headlights);
  assert.ok(fog.drivePace < 0.75);
  assert.ok(storm.fare > noon.fare && dead.fare > noon.fare && rush.fare > noon.fare);
  for (let hour = 0; hour < 24; hour += 0.25) {
    const s = cityConditions({ hour });
    assert.ok(s.trafficLevel >= 0.3 && s.trafficLevel <= 1.35 && s.walkLevel > 0 && s.walkLevel <= 1);
  }
});

test('changes are announced once and loading is silent', () => {
  const pulse = new CityPulse();
  assert.equal(pulse.update(1, { rain: 1 }), null);
  const heard = [];
  for (const rain of [1, 0, 0, 0, 0.9, 0.12, 0.9]) {
    for (let i = 0; i < 20; i++) {
      const news = pulse.update(1, { rain });
      if (news) heard.push(news);
    }
  }
  assert.equal(heard.length, 2, heard.join(' | '));
});

test('pedestrians stay home without vanishing in front of you', () => {
  const people = new PedestrianSystem();
  people.step(0.1, 0, [], { x: 1e5, z: 1e5 });
  assert.ok(people.list.every((p) => !p.hidden));
  const near = people.list[7];
  people.level = 0.1;
  people.step(0.1, 0.1, [], { x: near.x, z: near.z });
  assert.equal(near.hidden, false, 'nobody disappears while watched');
  people.step(0.1, 0.2, [], { x: 1e5, z: 1e5 });
  assert.ok(people.list.filter((p) => !p.hidden).length < people.list.length * 0.25);
  assert.ok(people.actors(0, 0, 1e6).length < people.list.length);
});

test('the game wires every consumer to the shared pulse', () => {
  const read = (p) => fs.readFileSync(new URL(`../src/game/${p}`, import.meta.url), 'utf8');
  const game = read('game/Game.js');
  for (const wire of ['this.updateCity(e)', 'this.traffic.crowd', 'this.people.level', 'environmentState.pace', 'this.trafficView.setLights', 'this.peopleView.rain', 'fareFactor']) {
    assert.ok(game.includes(wire), wire);
  }
  assert.ok(read('robotaxi/robotaxiService.js').includes('fareFactor'));
  assert.ok(read('traffic/driverModel.js').includes('environmentState.pace'));
});


test('one ride price, a yielding siren and live concierge tips', async () => {
  const read = (p) => fs.readFileSync(new URL(`../src/game/${p}`, import.meta.url), 'utf8');
  const { cityTip } = await import('../src/game/city/cityPulse.js');
  assert.match(cityTip(cityConditions({ rain: 1 })), /pouring/);
  assert.match(cityTip(cityConditions({ mist: 1 })), /fog/i);
  assert.match(cityTip(cityConditions({ hour: 12 })), /Lovely/);

  const app = read('phone/rideApp.js');
  assert.ok(app.includes('e.price(') && !app.includes('pT('), 'the app quotes the charged price');
  assert.ok(read('robotaxi/robotaxiService.js').includes('this.cabFare ?? this.price('));
  assert.ok(read('traffic/driverModel.js').includes('e.yielding'));
  assert.ok(read('game/Game.js').includes('this.traffic.siren ='));
});
