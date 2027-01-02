import assert from 'node:assert/strict';
import test from 'node:test';
import { readFile } from 'node:fs/promises';
import {
  DETAIL_ZONE_RANGE,
  DOOR_HEIGHT,
  DOOR_WIDTH,
  FLOOR_Y,
  INTERIORS_MODULE,
  LIGHT_BUDGET,
  MAX_ACTIVE_LIGHTS,
  PRODUCTS,
  VENUES,
  VENUE_BY_ID,
  VENUE_INTERACTIONS,
  getProduct,
  getVenue,
  getVenueInteraction,
  localToWorld,
  venueSummary,
  worldToLocal,
} from '../src/game/interiors/venueCatalog.js';
import {
  ARCADE_PRIZE_TICKETS,
  DOOR_CLOSE_RANGE,
  DOOR_OPEN_ANGLE,
  DOOR_OPEN_RANGE,
  WINDOW_NIGHT_THRESHOLD,
  advanceDoorAngle,
  createVenueProgress,
  detailRange,
  equippedWardrobeColor,
  formatClock,
  getVenueOffer,
  lightBudget,
  lodDetailVisible,
  nextDoorState,
  normalizeVenueProgress,
  performVenueInteraction,
  practicalLightIntensity,
  recordVenueVisit,
  repairCost,
  restUntilMorning,
  selectActiveLightIndices,
  windowBackdropMode,
} from '../src/game/interiors/venueRuntime.js';
import { createSave } from '../src/game/world/layout.js';

const LEGACY_VENUES = ['hotel-lobby', 'neon-club', 'boutique-shop'];
const NEW_VENUES = ['neon-flamingo-diner', 'vice-garage', 'coral-arcade'];
const ALL_VENUES = [...LEGACY_VENUES, ...NEW_VENUES];
const ACTIONS = new Set([
  'buy', 'hotel-rest', 'meal', 'drink', 'vip-booth', 'inspect', 'repair',
  'tip', 'club-track', 'jukebox', 'arcade-play', 'arcade-prizes',
]);

const freshSave = (overrides = {}) => {
  const save = createSave();
  save.money = 1000;
  save.time = 16.4;
  save.activeCar = save.cars[0].uid;
  save.cars[0].setup.condition = 0.5;
  Object.assign(save, overrides);
  return save;
};

test('venue catalog keeps the three original interiors and adds diner, garage and arcade', () => {
  assert.equal(INTERIORS_MODULE, 'INTERIORS_VENUES');
  assert.equal(VENUES.length, 6);
  assert.deepEqual(VENUES.map((venue) => venue.id), ALL_VENUES);
  for (const id of ALL_VENUES) assert.ok(getVenue(id), `missing venue ${id}`);
  assert.equal(getVenue('does-not-exist'), null);
  const summary = venueSummary();
  assert.equal(summary.length, 6);
  for (const row of summary) {
    assert.ok(row.zoneCount >= 5, `${row.id} should define LOD zones`);
    assert.ok(row.npcCount >= 4, `${row.id} should be staffed with NPCs`);
    assert.ok(row.interactionCount >= 2, `${row.id} should expose interactions`);
    assert.ok(row.colliderCount >= 9, `${row.id} should collide with furniture`);
  }
  const categories = new Set(VENUES.map((venue) => venue.category));
  assert.deepEqual([...categories].sort(), ['arcade', 'boutique', 'diner', 'garage', 'hotel', 'nightclub']);
});

test('each venue is a complete, distinct room with materials, lighting and day/night theme', () => {
  const origins = new Set();
  const portals = new Set();
  for (const venue of VENUES) {
    const { room, theme } = venue;
    assert.ok(room.width >= 28 && room.depth >= 22, `${venue.id} room should be spacious`);
    assert.ok(room.height >= 4.6, `${venue.id} needs volume`);
    const originKey = `${room.origin.x},${room.origin.z}`;
    assert.ok(!origins.has(originKey), `${venue.id} origin overlaps another room`);
    origins.add(originKey);
    const portalKey = `${venue.portal.x.toFixed(1)},${venue.portal.z.toFixed(1)}`;
    assert.ok(!portals.has(portalKey), `${venue.id} portal overlaps another entrance`);
    portals.add(portalKey);
    // Theme covers every material family with valid hex colours.
    for (const key of ['floor', 'wall', 'wallLower', 'ceiling', 'trim', 'wood', 'fabric', 'accent', 'metal', 'glass', 'glow', 'carpet']) {
      assert.match(theme[key], /^#[0-9a-f]{6}$/i, `${venue.id} theme.${key}`);
    }
    const lighting = theme.lighting;
    assert.ok(lighting.practicalDay > 0 && lighting.practicalNight > lighting.practicalDay);
    assert.ok(lighting.emissiveDay > 0 && lighting.emissiveNight > lighting.emissiveDay);
    assert.match(venue.marquee.bg, /^#[0-9a-f]{6}$/i);
    assert.match(venue.marquee.fg, /^#[0-9a-f]{6}$/i);
    assert.match(venue.marquee.accent, /^#[0-9a-f]{6}$/i);
    assert.ok(venue.description.length > 40);
    assert.ok(venue.style.length > 10);
    // World/local helpers agree.
    const world = localToWorld(venue, 1.5, -2.5);
    assert.deepEqual(worldToLocal(venue, world.x, world.z), { x: 1.5, z: -2.5 });
    assert.ok(Math.hypot(venue.portal.x - room.origin.x, venue.portal.z - room.origin.z) > 20,
      'portal is outside on the street frontage');
    assert.ok(Number.isFinite(venue.facade.x) && Number.isFinite(venue.facade.z));
  }
  // Distinct palettes: no two venues share the same floor colour.
  assert.equal(new Set(VENUES.map((venue) => venue.theme.floor)).size, 6);
});

test('lighting, zone and interaction tables are valid', () => {
  for (const venue of VENUES) {
    assert.ok(venue.lights.length >= 5 && venue.lights.length <= 6, `${venue.id} light count`);
    const lightIds = new Set();
    for (const light of venue.lights) {
      assert.ok(!lightIds.has(light.id));
      lightIds.add(light.id);
      assert.ok(Number.isInteger(light.color));
      assert.ok(light.intensity > 0 && light.distance > 0);
      assert.ok(light.h > 1.5 && light.h < venue.room.height);
      assert.ok(Math.abs(light.x) < venue.room.width / 2 && Math.abs(light.z) < venue.room.depth / 2);
    }
    const zoneIds = new Set();
    for (const zone of venue.zones) {
      assert.ok(!zoneIds.has(zone.id), `duplicate zone ${zone.id}`);
      zoneIds.add(zone.id);
      assert.ok(zone.extent > 1);
      assert.ok(Math.abs(zone.x) < venue.room.width / 2 && Math.abs(zone.z) < venue.room.depth / 2);
    }
    const npcIds = new Set(venue.npcs.map((npc) => npc.id));
    for (const npc of venue.npcs) {
      assert.ok(npc.name.split(' ').length >= 1);
      assert.ok(npc.role.length > 2);
      assert.ok(Number.isFinite(npc.heading));
      assert.ok(npc.style && Number.isInteger(npc.style.jacket) && Number.isInteger(npc.style.skin));
      if (npc.interactId) assert.ok(venue.interactions.some((item) => item.id === npc.interactId));
    }
    for (const item of venue.interactions) {
      assert.ok(ACTIONS.has(item.action), `${item.id} unknown action ${item.action}`);
      assert.ok(item.radius >= 2 && item.radius <= 3.2);
      assert.ok(Math.abs(item.x) < venue.room.width / 2 && Math.abs(item.z) < venue.room.depth / 2);
      if (item.productId) {
        const product = getProduct(item.productId);
        assert.ok(product, `${item.id} product`);
        assert.equal(product.venueId, venue.id, `${item.id} product should belong to its venue`);
        assert.equal(item.cost, product.cost, `${item.id} cost mirrors catalog product`);
      }
      if (item.npcId) assert.ok(npcIds.has(item.npcId), `${item.id} npc ${item.npcId}`);
    }
    for (const collider of venue.colliders) {
      assert.ok(collider.w > 0 && collider.d > 0 && collider.h > 0, `${venue.id} collider ${collider.label}`);
      assert.ok(Math.abs(collider.x) + collider.w / 2 <= venue.room.width / 2 + 0.001,
        `${collider.label} stays inside the room width`);
      assert.ok(Math.abs(collider.z) + collider.d / 2 <= venue.room.depth / 2 + 0.001,
        `${collider.label} stays inside the room depth`);
      assert.ok(collider.h < venue.room.height);
    }
  }
  assert.equal(ALL_VENUES.length, VENUES.length);
  for (const productId of Object.keys(PRODUCTS)) {
    const product = PRODUCTS[productId];
    assert.ok(VENUE_BY_ID.has(product.venueId));
    assert.ok(product.cost > 0);
    assert.ok(product.ledgerLabel.includes('—'), 'ledger labels use an em dash, not mojibake');
    assert.ok(!/â|Ã/.test(product.ledgerLabel));
  }
});

test('furniture colliders never overlap and every interaction and exit is reachable on foot', () => {
  const step = 0.2;
  const clearance = 0.34;
  for (const venue of VENUES) {
    const { width: W, depth: D } = venue.room;
    for (let i = 0; i < venue.colliders.length; i += 1) {
      for (let j = i + 1; j < venue.colliders.length; j += 1) {
        const a = venue.colliders[i];
        const b = venue.colliders[j];
        const overlap =
          a.x - a.w / 2 < b.x + b.w / 2 - 1e-6 &&
          a.x + a.w / 2 > b.x - b.w / 2 + 1e-6 &&
          a.z - a.d / 2 < b.z + b.d / 2 - 1e-6 &&
          a.z + a.d / 2 > b.z - b.d / 2 + 1e-6;
        assert.equal(overlap, false, `${venue.id}: ${a.label} overlaps ${b.label}`);
      }
    }
    const nx = Math.round(W / step);
    const nz = Math.round(D / step);
    const blocked = new Uint8Array(nx * nz);
    for (let iz = 0; iz < nz; iz += 1) {
      for (let ix = 0; ix < nx; ix += 1) {
        const x = -W / 2 + (ix + 0.5) * step;
        const z = -D / 2 + (iz + 0.5) * step;
        let cell = x < -W / 2 + 0.45 || x > W / 2 - 0.45 || z < -D / 2 + 0.45 || z > D / 2 - 0.45;
        if (!cell) {
          for (const c of venue.colliders) {
            if (Math.abs(x - c.x) < c.w / 2 + clearance && Math.abs(z - c.z) < c.d / 2 + clearance) {
              cell = true;
              break;
            }
          }
        }
        blocked[iz * nx + ix] = cell ? 1 : 0;
      }
    }
    const spawn = { x: 0, z: D / 2 - 3.2 };
    const si = Math.floor((spawn.x + W / 2) / step);
    const sj = Math.floor((spawn.z + D / 2) / step);
    assert.equal(blocked[sj * nx + si], 0, `${venue.id} spawn is blocked`);
    const seen = new Uint8Array(nx * nz);
    const queue = [si + sj * nx];
    seen[si + sj * nx] = 1;
    for (let head = 0; head < queue.length; head += 1) {
      const index = queue[head];
      const ix = index % nx;
      const iz = (index - ix) / nx;
      for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const ax = ix + dx;
        const az = iz + dz;
        if (ax < 0 || az < 0 || ax >= nx || az >= nz) continue;
        const next = az * nx + ax;
        if (seen[next] || blocked[next]) continue;
        seen[next] = 1;
        queue.push(next);
      }
    }
    const reachable = (x, z, radius) => {
      const ix = Math.floor((x + W / 2) / step);
      const iz = Math.floor((z + D / 2) / step);
      const span = Math.ceil(radius / step);
      for (let dz = -span; dz <= span; dz += 1) {
        for (let dx = -span; dx <= span; dx += 1) {
          const ax = ix + dx;
          const az = iz + dz;
          if (ax < 0 || az < 0 || ax >= nx || az >= nz || !seen[az * nx + ax]) continue;
          const cx = -W / 2 + (ax + 0.5) * step;
          const cz = -D / 2 + (az + 0.5) * step;
          if (Math.hypot(cx - x, cz - z) <= radius) return true;
        }
      }
      return false;
    };
    for (const item of venue.interactions) {
      assert.ok(reachable(item.x, item.z, item.radius - 0.2), `${venue.id}: interaction ${item.id} unreachable`);
    }
    assert.ok(reachable(0, D / 2 - 1.4, 0.6), `${venue.id}: exit door unreachable from spawn`);
    // The entrance/spawn is world-space and maps to the local spawn helpers.
    assert.equal(venue.spawn.x, venue.room.origin.x);
    assert.equal(venue.spawn.y, FLOOR_Y);
    assert.equal(venue.spawn.z, venue.room.origin.z + D / 2 - 3.2);
    assert.equal(venue.exit.z, venue.room.origin.z + D / 2 - 1.4);
  }
  assert.ok(DOOR_WIDTH >= 3 && DOOR_HEIGHT >= 2.9);
  assert.equal(MAX_ACTIVE_LIGHTS, 4);
});

test('venue progress persistence is validated and forgiving', () => {
  const empty = createVenueProgress();
  assert.deepEqual(
    normalizeVenueProgress(null),
    empty,
    'missing progress normalises to a fresh record',
  );
  assert.equal(empty.version, 1);
  const dirty = {
    visits: { 'hotel-lobby': 3, 'neon-club': -2, 'fake-venue': 9, 'coral-arcade': '4.6' },
    interactions: { 'diner-cubano': 2, 'bogus-counter': 50 },
    wardrobe: ['linen-blazer', 'linen-blazer', 'not-a-product', 'deco-silk-scarf'],
    wardrobeEquipped: 'not-owned',
    meals: 4.4,
    drinks: '2',
    arcadeTickets: -10,
    totalSpent: 1234.7,
    clubTrackIndex: 99,
  };
  const clean = normalizeVenueProgress(dirty);
  assert.deepEqual(clean.visits, { 'hotel-lobby': 3, 'coral-arcade': 5 });
  assert.deepEqual(clean.interactions, { 'diner-cubano': 2 });
  assert.deepEqual(clean.wardrobe, ['linen-blazer', 'deco-silk-scarf']);
  assert.equal(clean.wardrobeEquipped, 'deco-silk-scarf');
  assert.equal(clean.meals, 4);
  assert.equal(clean.drinks, 2);
  assert.equal(clean.arcadeTickets, 0);
  assert.equal(clean.totalSpent, 1235);
  assert.equal(clean.clubTrackIndex, 99);
  assert.equal(clean.arcadePrizes, 0);

  const save = createSave();
  assert.deepEqual(save.venueState, createVenueProgress());
  assert.equal(recordVenueVisit(save, 'boutique-shop'), 1);
  assert.equal(recordVenueVisit(save, 'boutique-shop'), 2);
  assert.equal(recordVenueVisit(save, 'nope'), 0);
  assert.equal(save.venueState.visits['boutique-shop'], 2);

  save.venueState.wardrobe = ['linen-blazer', 'neon-wrap-dress'];
  save.venueState.wardrobeEquipped = 'linen-blazer';
  assert.equal(equippedWardrobeColor(save.venueState), PRODUCTS['linen-blazer'].wardrobeColor);
  save.venueState.wardrobeEquipped = null;
  assert.equal(equippedWardrobeColor(save.venueState), PRODUCTS['neon-wrap-dress'].wardrobeColor);
  assert.equal(equippedWardrobeColor(createVenueProgress()), null);
});

test('runtime timing, door, LOD and light helpers follow their contracts', () => {
  assert.equal(restUntilMorning(), 9);
  assert.equal(formatClock(9), '09:00');
  assert.equal(formatClock(16.4), '16:24');
  assert.equal(formatClock(-0.5), '23:30');
  assert.equal(formatClock(NaN), '09:00');

  assert.equal(repairCost(1), 0);
  assert.equal(repairCost(0.9999), 0);
  assert.equal(repairCost(0.99), 50);
  assert.equal(repairCost(0.5), 240);
  assert.equal(repairCost(0.5) % 5, 0);
  assert.equal(repairCost(0.1), 435);
  assert.ok(repairCost(0.25) > repairCost(0.75), 'worse condition costs more');

  // Door hysteresis with latch support.
  assert.deepEqual(nextDoorState({ distance: 10 }), { open: false, manual: null });
  assert.deepEqual(nextDoorState({ distance: 3 }), { open: true, manual: null });
  assert.deepEqual(nextDoorState({ open: true, distance: 4.2 }), { open: true, manual: null });
  assert.deepEqual(nextDoorState({ open: true, distance: 5.2 }), { open: false, manual: null });
  assert.deepEqual(nextDoorState({ manual: 'open', distance: 50 }), { open: true, manual: 'open' });
  assert.deepEqual(nextDoorState({ manual: 'closed', distance: 0.5 }), { open: false, manual: 'closed' });
  assert.ok(DOOR_OPEN_RANGE < DOOR_CLOSE_RANGE);
  // Door swing advances quickly at 60 Hz and settles exactly on target.
  let angle = 0;
  for (let i = 0; i < 60; i += 1) angle = advanceDoorAngle(angle, true, 1 / 60);
  assert.ok(Math.abs(angle - DOOR_OPEN_ANGLE) < 1e-6, 'door reaches full open angle');
  for (let i = 0; i < 60; i += 1) angle = advanceDoorAngle(angle, false, 1 / 60);
  assert.equal(angle, 0);
  assert.ok(advanceDoorAngle(0, true, 0) === 0);

  // Backdrop day/night switch.
  assert.equal(WINDOW_NIGHT_THRESHOLD, 0.45);
  assert.equal(windowBackdropMode(0), 'day');
  assert.equal(windowBackdropMode(0.44), 'day');
  assert.equal(windowBackdropMode(0.45), 'night');
  assert.equal(windowBackdropMode(1), 'night');

  // Light budgets shrink with quality and pick the closest fixtures.
  assert.deepEqual(LIGHT_BUDGET, { low: 2, medium: 3, high: 4 });
  assert.equal(lightBudget('low'), 2);
  assert.equal(lightBudget('ultra'), MAX_ACTIVE_LIGHTS);
  const lights = [
    { x: 10, z: 0 }, { x: 1, z: 0 }, { x: 5, z: 0 }, { x: 20, z: 0 }, { x: 2, z: 0 },
  ];
  assert.deepEqual(selectActiveLightIndices(lights, 0, 0, 'low'), [1, 4]);
  assert.deepEqual(selectActiveLightIndices(lights, 0, 0, 'medium'), [1, 4, 2]);
  assert.deepEqual(selectActiveLightIndices(lights, 0, 0, 'high'), [1, 4, 2, 0]);
  assert.equal(practicalLightIntensity({ intensity: 40 }, 0, true), 40 * 0.32);
  assert.equal(practicalLightIntensity({ intensity: 40 }, 1, true), 40);
  assert.equal(practicalLightIntensity({ intensity: 40 }, 1, false), 0);

  // LOD detail zones.
  assert.equal(detailRange('low'), DETAIL_ZONE_RANGE.low);
  assert.equal(detailRange('medium'), DETAIL_ZONE_RANGE.medium);
  assert.equal(detailRange('high'), Infinity);
  const zone = { id: 'z', x: 0, z: 0, extent: 4 };
  assert.equal(lodDetailVisible(zone, { x: 8, z: 0 }, 'low', true), true);
  assert.equal(lodDetailVisible(zone, { x: 12, z: 0 }, 'low', true), false);
  assert.equal(lodDetailVisible(zone, { x: 12, z: 0 }, 'medium', true), true);
  assert.equal(lodDetailVisible(zone, { x: 500, z: 0 }, 'high', true), true);
  assert.equal(lodDetailVisible(zone, { x: 0, z: 0 }, 'high', false), false);
});

test('boutique purchases charge the wallet, unlock wardrobe colours and block repeat buys', () => {
  const save = freshSave({ money: 300 });
  const offer = getVenueOffer('boutique-blazer', save);
  assert.equal(offer.enabled, true);
  assert.equal(offer.cost, 240);
  assert.equal(offer.npcName, 'Celeste Moreau');
  assert.match(offer.prompt, /^<kbd>E<\/kbd> Celeste Moreau: Buy Linen Riviera Blazer/);
  assert.match(offer.prompt, /\$240/);

  const before = save.venueState.totalSpent;
  const result = performVenueInteraction(save, 'boutique-blazer', { now: 123 });
  assert.equal(result.ok, true);
  assert.equal(result.cost, 240);
  assert.equal(save.money, 60);
  assert.equal(save.venueState.totalSpent, before + 240);
  assert.deepEqual(save.venueState.wardrobe, ['linen-blazer']);
  assert.equal(save.venueState.wardrobeEquipped, 'linen-blazer');
  assert.deepEqual(result.effects, [{ type: 'wardrobe', productId: 'linen-blazer', color: 0xe6d8c2 }]);
  assert.equal(save.ledger[0].amount, -240);
  assert.equal(save.ledger[0].label, 'Boutique — Linen Riviera Blazer');

  const owned = getVenueOffer('boutique-blazer', save);
  assert.equal(owned.enabled, false);
  assert.equal(owned.reason, 'Owned');
  const repeat = performVenueInteraction(save, 'boutique-blazer');
  assert.equal(repeat.ok, false);
  assert.equal(repeat.reason, 'owned');
  assert.equal(save.money, 60, 'repeat purchases never charge');

  const broke = freshSave({ money: 20 });
  const poor = getVenueOffer('boutique-blazer', broke);
  assert.equal(poor.enabled, false);
  assert.match(poor.reason, /Need \$220 more/);
  assert.match(poor.prompt, /Need \$220 more/);
  const failed = performVenueInteraction(broke, 'boutique-blazer');
  assert.equal(failed.ok, false);
  assert.equal(failed.reason, 'insufficient');
  assert.equal(broke.money, 20);
  assert.equal(broke.venueState.totalSpent, 0);
  assert.equal(broke.ledger.length, 0);
  assert.deepEqual(broke.venueState.wardrobe, []);

  // Switching outfit re-equips an owned product.
  const rich = freshSave({ money: 1000 });
  assert.equal(performVenueInteraction(rich, 'boutique-blazer').ok, true);
  assert.equal(performVenueInteraction(rich, 'boutique-scarf').ok, true);
  assert.equal(rich.venueState.wardrobeEquipped, 'deco-silk-scarf');
  assert.equal(equippedWardrobeColor(rich.venueState), 0x1fa6a0);
  assert.equal(rich.money, 1000 - 240 - 90);
  assert.equal(rich.venueState.totalSpent, 330);
});

test('hotel check-in rests until 09:00 and the concierge rotates tips', () => {
  const save = freshSave({ money: 200, time: 22.5 });
  const offer = getVenueOffer('hotel-rest', save);
  assert.equal(offer.enabled, true);
  assert.match(offer.heading, /Check in & rest until 09:00 — \$120/);
  assert.match(offer.detail, /Current time 22:30/);
  const rest = performVenueInteraction(save, 'hotel-rest');
  assert.equal(rest.ok, true);
  assert.equal(save.money, 80);
  assert.equal(save.time, 9);
  assert.equal(save.venueState.restStays, 1);
  assert.deepEqual(rest.effects, [{ type: 'time', time: 9 }]);
  assert.match(rest.message, /rested until 09:00/);

  const broke = freshSave({ money: 50, time: 22.5 });
  assert.equal(getVenueOffer('hotel-rest', broke).enabled, false);
  const denied = performVenueInteraction(broke, 'hotel-rest');
  assert.equal(denied.ok, false);
  assert.equal(broke.money, 50);
  assert.equal(broke.time, 22.5);
  assert.equal(broke.venueState.restStays, 0);

  const tips = VENUE_BY_ID.get('hotel-lobby').tips;
  const first = performVenueInteraction(save, 'hotel-tips');
  assert.equal(first.ok, true);
  assert.equal(first.cost, 0);
  assert.match(first.message, /Concierge tip:/);
  const second = performVenueInteraction(save, 'hotel-tips');
  assert.notEqual(second.message, first.message);
  assert.equal(save.venueState.tipIndex, 2 % tips.length);
  for (let i = 0; i < tips.length; i += 1) performVenueInteraction(save, 'hotel-tips');
  assert.equal(save.venueState.tipIndex, 2 % tips.length);
});

test('diner meals, club drinks/VIP and track requests apply economy and counters', () => {
  const save = freshSave({ money: 500 });
  const mealOffer = getVenueOffer('diner-cubano', save);
  assert.equal(mealOffer.enabled, true);
  assert.equal(mealOffer.npcName, 'Flo Delgado');
  assert.match(mealOffer.prompt, /Order Cubano &amp; shake — \$18/);
  assert.match(mealOffer.detail, /Pressed Cubano/);
  const meal = performVenueInteraction(save, 'diner-cubano', { now: 7 });
  assert.equal(meal.ok, true);
  assert.equal(meal.cost, 18);
  assert.match(meal.message, /Flo Delgado serves your Cubano & shake/);
  assert.equal(save.venueState.meals, 1);
  assert.equal(performVenueInteraction(save, 'diner-breakfast').ok, true);
  assert.equal(save.venueState.meals, 2);
  assert.equal(save.money, 500 - 18 - 14);

  const drink = performVenueInteraction(save, 'club-drink');
  assert.equal(drink.ok, true);
  assert.match(drink.message, /Roxy Vega pours a Neon Fizz/);
  assert.equal(save.venueState.drinks, 1);
  assert.equal(save.money, 500 - 18 - 14 - 22);

  const vipOffer = getVenueOffer('club-vip', save);
  assert.match(vipOffer.heading, /Reserve VIP mocktail service — \$180/);
  const vip = performVenueInteraction(save, 'club-vip');
  assert.equal(vip.ok, true);
  assert.equal(save.money, 500 - 18 - 14 - 22 - 180);
  assert.equal(save.venueState.vipBookings, 1);
  assert.match(vip.message, /Vera Nyx seats you at the velvet VIP booth with a tray of premium alcohol-free mocktails/);
  assert.equal(save.venueState.totalSpent, 234);

  const poor = freshSave({ money: 5 });
  assert.equal(performVenueInteraction(poor, 'club-vip').ok, false);
  assert.equal(poor.money, 5);
  assert.equal(poor.venueState.vipBookings, 0);

  const tracks = VENUE_BY_ID.get('neon-club').tracks;
  const trackOffer = getVenueOffer('club-track', save);
  assert.match(trackOffer.detail, new RegExp(tracks[0]));
  const t1 = performVenueInteraction(save, 'club-track');
  assert.equal(t1.ok, true);
  assert.match(t1.message, new RegExp(tracks[0]));
  assert.equal(performVenueInteraction(save, 'club-track').ok, true);
  assert.equal(save.venueState.clubTrackIndex, 2);
  performVenueInteraction(save, 'club-track');
  assert.equal(save.venueState.clubTrackIndex, 0);

  const jukeboxTracks = VENUE_BY_ID.get('neon-flamingo-diner').jukeboxTracks;
  assert.match(getVenueOffer('diner-jukebox', save).detail, new RegExp(jukeboxTracks[0]));
  const j1 = performVenueInteraction(save, 'diner-jukebox');
  assert.equal(j1.ok, true);
  assert.match(j1.message, new RegExp(jukeboxTracks[0]));
  assert.equal(save.venueState.jukeboxTrackIndex, 1);
});

test('garage inspection and repair scale with the active vehicle condition', () => {
  const save = freshSave({ money: 1000 });
  const inspectOffer = getVenueOffer('garage-diagnostics', save);
  assert.equal(inspectOffer.enabled, true);
  assert.match(inspectOffer.detail, /Current condition 50%/);
  const inspect = performVenueInteraction(save, 'garage-diagnostics', { carName: 'Marlin GT' });
  assert.equal(inspect.ok, true);
  assert.equal(inspect.cost, 0);
  assert.match(inspect.message, /Mara Voss inspects the Marlin GT: 50% condition/);
  assert.equal(save.venueState.inspections, 1);
  assert.equal(save.money, 1000);

  const expected = repairCost(0.5);
  assert.equal(expected, 240);
  const repairOffer = getVenueOffer('garage-repair', save);
  assert.equal(repairOffer.enabled, true);
  assert.equal(repairOffer.cost, expected);
  assert.match(repairOffer.prompt, /Tank Okafor: Full repair &amp; detail — \$240/);
  const repair = performVenueInteraction(save, 'garage-repair', { now: 42, carName: 'Marlin GT' });
  assert.equal(repair.ok, true);
  assert.equal(repair.cost, 240);
  assert.equal(save.money, 760);
  assert.equal(save.cars[0].setup.condition, 1);
  assert.equal(save.venueState.repairs, 1);
  assert.deepEqual(repair.effects, [{ type: 'vehicle-condition', uid: save.activeCar, condition: 1 }]);
  assert.match(repair.message, /Condition restored to 100%/);
  assert.equal(save.ledger[0].label, 'Motor Works — Full repair & detail');
  assert.equal(save.ledger[0].amount, -240);

  const pristine = getVenueOffer('garage-repair', save);
  assert.equal(pristine.enabled, false);
  assert.equal(pristine.reason, 'Condition already 100%');
  const again = performVenueInteraction(save, 'garage-repair');
  assert.equal(again.ok, false);
  assert.equal(again.reason, 'pristine');
  assert.equal(save.money, 760);

  const broke = freshSave({ money: 100 });
  broke.cars[0].setup.condition = 0.5;
  const refused = performVenueInteraction(broke, 'garage-repair');
  assert.equal(refused.ok, false);
  assert.equal(refused.cost, 240);
  assert.equal(broke.money, 100);
  assert.equal(broke.cars[0].setup.condition, 0.5);
  assert.equal(broke.venueState.repairs, 0);
});

test('arcade plays pay out prize tickets that redeem for the enamel pin', () => {
  const save = freshSave({ money: 100 });
  const playOffer = getVenueOffer('arcade-play', save);
  assert.equal(playOffer.enabled, true);
  assert.equal(playOffer.cost, 5);
  assert.match(playOffer.prompt, /Play Neon Drift — \$5/);
  assert.match(playOffer.detail, /High score 0 · 0 prize tickets/);

  const first = performVenueInteraction(save, 'arcade-play');
  assert.equal(first.ok, true);
  assert.equal(first.cost, 5);
  assert.equal(save.money, 95);
  assert.equal(save.venueState.arcadePlays, 1);
  assert.ok(save.venueState.arcadeHighScore > 0);
  assert.ok(save.venueState.arcadeTickets > 0);
  assert.equal(first.effects[0].type, 'arcade');
  assert.equal(first.effects[0].score, save.venueState.arcadeHighScore);
  assert.match(first.message, /new high score/);

  const prizeOffer = getVenueOffer('arcade-prizes', save);
  assert.equal(prizeOffer.enabled, false);
  assert.match(prizeOffer.reason, /Need \d+ more tickets/);
  const early = performVenueInteraction(save, 'arcade-prizes');
  assert.equal(early.ok, false);
  assert.equal(early.reason, 'tickets');
  assert.equal(save.venueState.arcadePrizes, 0);

  let plays = 1;
  while (save.venueState.arcadeTickets < ARCADE_PRIZE_TICKETS && save.venueState.arcadePlays < 40) {
    const result = performVenueInteraction(save, 'arcade-play');
    assert.equal(result.ok, true);
    plays += 1;
  }
  assert.ok(save.venueState.arcadeTickets >= ARCADE_PRIZE_TICKETS, 'enough plays earn 25 tickets');
  assert.equal(save.venueState.arcadePlays, plays);
  const ticketsBefore = save.venueState.arcadeTickets;
  const redeemOffer = getVenueOffer('arcade-prizes', save);
  assert.equal(redeemOffer.enabled, true);
  assert.match(redeemOffer.heading, /Redeem 25 prize tickets/);
  const redeem = performVenueInteraction(save, 'arcade-prizes');
  assert.equal(redeem.ok, true);
  assert.equal(redeem.cost, 0);
  assert.equal(save.venueState.arcadeTickets, ticketsBefore - ARCADE_PRIZE_TICKETS);
  assert.equal(save.venueState.arcadePrizes, 1);
  assert.match(redeem.message, /Coral Arcade enamel pin/);

  const broke = freshSave({ money: 3 });
  const brokeOffer = getVenueOffer('arcade-play', broke);
  assert.equal(brokeOffer.enabled, false);
  assert.match(brokeOffer.reason, /Need \$2 more/);
  assert.equal(performVenueInteraction(broke, 'arcade-play').ok, false);
  assert.equal(broke.money, 3);

  const unknown = performVenueInteraction(save, 'not-a-counter');
  assert.equal(unknown.ok, false);
  assert.equal(unknown.reason, 'unknown');
  assert.equal(getVenueOffer('not-a-counter', save), null);
  assert.equal(getVenueInteraction('not-a-counter'), null);
  assert.equal(VENUE_INTERACTIONS.size, VENUES.reduce((sum, venue) => sum + venue.interactions.length, 0));
});

test('Vice Coast venues are fully rebuilt around the shared kit and runtime', async () => {
  const source = await readFile(new URL('../src/game/world/viceInteriors.js', import.meta.url), 'utf8');
  assert.match(source, /export function buildViceInteriors\(scene, physics, ground\)/);
  assert.match(source, /VENUES/);
  assert.match(source, /createVenueKit/);
  assert.match(source, /buildShell/);
  assert.match(source, /buildDoorway/);
  assert.match(source, /setDoorSwing/);
  assert.match(source, /new Map\(\)/);
  assert.match(source, /findEntrance\(x, z\)/);
  assert.match(source, /findExit\(id, x, z\)/);
  assert.match(source, /RAPIER\.ColliderDesc\.cuboid/);
  assert.match(source, /group\.visible = false/);
  assert.match(source, /room\.exit/);
  assert.match(source, /selectActiveLightIndices/);
  assert.match(source, /lodDetailVisible/);
  assert.match(source, /performVenueInteraction/);
  assert.match(source, /marqueeTexture/);
  assert.doesNotMatch(source, /ROOM_WIDTH = 24/);
  for (const id of ['hotel-lobby', 'neon-club', 'boutique-shop', 'neon-flamingo-diner', 'vice-garage', 'coral-arcade']) {
    assert.ok(source.includes(`'${id}'`), `missing furnisher wiring for ${id}`);
  }
});

test('furnishers populate every catalog LOD zone and avoid vegetation or wind systems', async () => {
  const files = [
    'interiorHotel.js', 'interiorClub.js', 'interiorBoutique.js',
    'interiorDiner.js', 'interiorGarage.js', 'interiorArcade.js', 'interiorKit.js', 'viceInteriors.js',
  ];
  const corpus = [];
  for (const file of files) {
    const source = await readFile(new URL(`../src/game/world/${file}`, import.meta.url), 'utf8');
    corpus.push(source);
    assert.doesNotMatch(
      source,
      /\b(buildPalm|palmTree|grassBlade|shrubs?|foliageInstances?|windUniforms?|volumeFog|volumeModel)\b/,
      `${file} must not add vegetation, wind, fog or Module 7/8 rendering`,
    );
  }
  const furnisherSource = await Promise.all(
    ['interiorHotel.js', 'interiorClub.js', 'interiorBoutique.js', 'interiorDiner.js', 'interiorGarage.js', 'interiorArcade.js']
      .map((file) => readFile(new URL(`../src/game/world/${file}`, import.meta.url), 'utf8')),
  );
  VENUES.forEach((venue, index) => {
    const source = furnisherSource[index];
    for (const zone of venue.zones) {
      assert.ok(source.includes(`k.zone('${zone.id}')`), `${venue.id} furnisher should fill LOD zone ${zone.id}`);
    }
    assert.ok(source.includes(`furnish`), `${venue.id} exports a furnisher`);
    assert.match(source, /signTexture\(/, `${venue.id} should include signage`);
    assert.match(source, /windowBay|backdrop|window/, `${venue.id} should include windows/backdrops`);
  });
  assert.ok(corpus.every((source) => source.length > 500));
});

test('Game.js wires interior runtime, prompts, day/night, LOD and wardrobe purchases', async () => {
  const source = await readFile(new URL('../src/game/game/Game.js', import.meta.url), 'utf8');
  assert.match(source, /interiorReturnPose/);
  assert.match(source, /this\.interiorReturnPose \?\? \(n \?/);
  assert.match(source, /this\.world\.terrain\.update\(terrainFocus\.x, terrainFocus\.z\)/);
  assert.match(source, /if \(this\.interiorId\) return/);
  assert.match(source, /this\.viceInteriors\.setNight\(this\.sky\.night\)/);
  assert.match(source, /this\.viceInteriors\.update\(u, this\.simTime, this\.walker\.position\)/);
  assert.match(source, /this\.viceInteriors\?\.setQuality\(t\)/);
  assert.match(source, /this\.viceInteriors\.nearestOffer\(/);
  assert.match(source, /runVenueInteraction\(/);
  assert.match(source, /recordVenueVisit\(this\.save, id\)/);
  assert.match(source, /equippedWardrobeColor\(/);
  assert.match(source, /setWardrobeColor\(/);
});

test('save validation normalises persisted venue progress', async () => {
  const { validateSave } = await import('../src/game/economy/save.js');
  const raw = createSave();
  raw.venueState = {
    visits: { 'coral-arcade': 4 },
    wardrobe: ['linen-blazer', 'bogus'],
    wardrobeEquipped: 'linen-blazer',
    arcadeTickets: 31,
    arcadeHighScore: 9100,
  };
  const result = validateSave(JSON.parse(JSON.stringify(raw)));
  assert.equal(result.ok, true);
  const loaded = result.data;
  assert.equal(loaded.venueState.visits['coral-arcade'], 4);
  assert.deepEqual(loaded.venueState.wardrobe, ['linen-blazer']);
  assert.equal(loaded.venueState.wardrobeEquipped, 'linen-blazer');
  assert.equal(loaded.venueState.arcadeTickets, 31);
  assert.equal(loaded.venueState.arcadeHighScore, 9100);
  assert.equal(loaded.venueState.version, 1);

  const legacy = JSON.parse(JSON.stringify(raw));
  delete legacy.venueState;
  const migratedResult = validateSave(legacy);
  assert.equal(migratedResult.ok, true);
  const migrated = migratedResult.data;
  assert.deepEqual(migrated.venueState, createVenueProgress());
});
