// Graphics Module 9 — pure venue runtime rules.
// Owns persistence shape, door/lod/light decisions and interaction economy without
// importing Three.js, Rapier or any DOM/browser global. The renderer and Game.js
// consume these helpers so Node tests exercise the exact same rules as the browser.
import {
  DETAIL_ZONE_RANGE,
  DOOR_WIDTH,
  LIGHT_BUDGET,
  PRODUCTS,
  VENUES,
  VENUE_BY_ID,
  VENUE_INTERACTIONS,
  getProduct,
} from './venueCatalog.js';

export const DOOR_OPEN_ANGLE = 1.52;
export const DOOR_OPEN_RANGE = 3.7;
export const DOOR_CLOSE_RANGE = 4.9;
export const WINDOW_NIGHT_THRESHOLD = 0.45;
export const ARCADE_PRIZE_TICKETS = 25;
export const VENUE_PROGRESS_VERSION = 1;

const WARDROBE_PRODUCTS = new Set(
  Object.values(PRODUCTS).filter((product) => product.venueId === 'boutique-shop').map((product) => product.id),
);
const COUNT_KEYS = [
  'meals',
  'drinks',
  'vipBookings',
  'restStays',
  'repairs',
  'inspections',
  'arcadePlays',
  'arcadeHighScore',
  'arcadeTickets',
  'arcadePrizes',
  'clubTrackIndex',
  'jukeboxTrackIndex',
  'tipIndex',
  'totalSpent',
];

const clamp01 = (value) => Math.max(0, Math.min(1, Number(value) || 0));
const count = (value, min = 0, max = 1e9) => {
  const numeric = Number(value);
  if (!Number.isFinite(numeric)) return min;
  return Math.max(min, Math.min(max, Math.round(numeric)));
};
const htmlEscape = (value) =>
  String(value)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;');

export function createVenueProgress() {
  return {
    version: VENUE_PROGRESS_VERSION,
    visits: {},
    interactions: {},
    wardrobe: [],
    wardrobeEquipped: null,
    meals: 0,
    drinks: 0,
    vipBookings: 0,
    restStays: 0,
    repairs: 0,
    inspections: 0,
    arcadePlays: 0,
    arcadeHighScore: 0,
    arcadeTickets: 0,
    arcadePrizes: 0,
    clubTrackIndex: 0,
    jukeboxTrackIndex: 0,
    tipIndex: 0,
    totalSpent: 0,
  };
}

/** Strict but forgiving validator used by save.js and every runtime call. */
export function normalizeVenueProgress(raw) {
  const out = createVenueProgress();
  if (!raw || typeof raw !== 'object') return out;

  const visits = raw.visits && typeof raw.visits === 'object' ? raw.visits : {};
  for (const venue of VENUES) {
    const value = count(visits[venue.id] ?? 0);
    if (value > 0) out.visits[venue.id] = Math.min(value, 1e6);
  }

  const interactions = raw.interactions && typeof raw.interactions === 'object' ? raw.interactions : {};
  for (const id of VENUE_INTERACTIONS.keys()) {
    const value = count(interactions[id] ?? 0);
    if (value > 0) out.interactions[id] = Math.min(value, 1e6);
  }

  if (Array.isArray(raw.wardrobe)) {
    for (const id of raw.wardrobe) {
      if (typeof id === 'string' && WARDROBE_PRODUCTS.has(id) && !out.wardrobe.includes(id)) {
        out.wardrobe.push(id);
      }
    }
  }
  out.wardrobeEquipped =
    typeof raw.wardrobeEquipped === 'string' && out.wardrobe.includes(raw.wardrobeEquipped)
      ? raw.wardrobeEquipped
      : out.wardrobe.length
        ? out.wardrobe[out.wardrobe.length - 1]
        : null;

  for (const key of COUNT_KEYS) {
    const max = key === 'totalSpent' ? 1e12 : 1e9;
    out[key] = count(raw[key] ?? 0, 0, max);
  }
  out.arcadeHighScore = Math.min(out.arcadeHighScore, 1e9);
  return out;
}

/** Ensures save.venueState exists and is normalised, returning the live object. */
export function ensureVenueProgress(save) {
  if (!save.venueState || typeof save.venueState !== 'object') {
    save.venueState = createVenueProgress();
    return save.venueState;
  }
  save.venueState = normalizeVenueProgress(save.venueState);
  return save.venueState;
}

export function recordVenueVisit(save, venueId) {
  if (!VENUE_BY_ID.has(venueId)) return 0;
  const progress = ensureVenueProgress(save);
  progress.visits[venueId] = (progress.visits[venueId] ?? 0) + 1;
  return progress.visits[venueId];
}

export function equippedWardrobeColor(progress) {
  const normalized = normalizeVenueProgress(progress);
  const product = getProduct(normalized.wardrobeEquipped);
  return product?.wardrobeColor ?? null;
}

export function restUntilMorning() {
  return 9;
}

/** Repair price scales with damage, rounded to $5, with a $50 minimum. */
export function repairCost(condition) {
  const value = Math.max(0.1, Math.min(1, Number(condition) || 0.1));
  if (value >= 0.999) return 0;
  return Math.max(50, Math.ceil(((1 - value) * 480) / 5) * 5);
}

/**
 * Door proximity state with hysteresis. `manual` can latch a door open/closed;
 * normal automatic doors clear `manual` and open/close by distance.
 */
export function nextDoorState({
  open = false,
  manual = null,
  distance = Infinity,
  openRange = DOOR_OPEN_RANGE,
  closeRange = DOOR_CLOSE_RANGE,
}) {
  if (manual === 'open') return { open: true, manual };
  if (manual === 'closed') return { open: false, manual };
  if (!open && distance <= openRange) return { open: true, manual: null };
  if (open && distance >= closeRange) return { open: false, manual: null };
  return { open, manual };
}

export function advanceDoorAngle(current, open, dt, rate = 7.5) {
  const target = open ? DOOR_OPEN_ANGLE : 0;
  const step = Math.max(0, Math.min(0.25, Number(dt) || 0));
  const next = current + (target - current) * Math.min(1, step * rate);
  if (Math.abs(target - next) < 0.002) return target;
  return next;
}

/** Micro-detail visibility per zone for the active quality tier. */
export function lodDetailVisible(zone, playerLocal, quality, active = true) {
  if (!active) return false;
  const range = DETAIL_ZONE_RANGE[quality] ?? DETAIL_ZONE_RANGE.high;
  if (!Number.isFinite(range)) return true;
  return Math.hypot(playerLocal.x - zone.x, playerLocal.z - zone.z) <= zone.extent + range;
}

/** Pick the nearest room lights up to the tier budget. */
export function selectActiveLightIndices(lights, playerX, playerZ, quality) {
  const budget = LIGHT_BUDGET[quality] ?? LIGHT_BUDGET.high;
  const ranked = lights
    .map((light, index) => ({ index, distance: Math.hypot(playerX - light.x, playerZ - light.z) }))
    .sort((a, b) => a.distance - b.distance || a.index - b.index);
  return ranked.slice(0, Math.min(budget, ranked.length)).map((entry) => entry.index);
}

export function practicalLightIntensity(light, night, active) {
  if (!active) return 0;
  const level = clamp01(night);
  return light.intensity * (0.32 + 0.68 * level);
}

export function windowBackdropMode(night) {
  return clamp01(night) >= WINDOW_NIGHT_THRESHOLD ? 'night' : 'day';
}

export function detailRange(quality) {
  return DETAIL_ZONE_RANGE[quality] ?? DETAIL_ZONE_RANGE.high;
}

export function lightBudget(quality) {
  return LIGHT_BUDGET[quality] ?? LIGHT_BUDGET.high;
}

function lookupInteraction(interactionOrId) {
  const id = typeof interactionOrId === 'string' ? interactionOrId : interactionOrId?.id;
  return VENUE_INTERACTIONS.get(id) ?? null;
}

/**
 * Structured offer for prompts and tests. `enabled` reflects whether pressing E
 * can succeed right now; disabled offers still explain what is missing.
 */
export function getVenueOffer(interactionOrId, save) {
  const interaction = lookupInteraction(interactionOrId);
  if (!interaction) return null;
  const venue = VENUE_BY_ID.get(interaction.venueId);
  const progress = normalizeVenueProgress(save?.venueState);
  const product = interaction.productId ? PRODUCTS[interaction.productId] ?? null : null;
  const npcDef = interaction.npcId ? venue?.npcs.find((npc) => npc.id === interaction.npcId) ?? null : null;
  const npcName = npcDef?.name ?? null;
  const car = save?.cars?.find((candidate) => candidate.uid === save?.activeCar) ?? null;
  const condition = clamp01(car?.setup?.condition ?? 1);
  const money = Number.isFinite(save?.money) ? save.money : 0;
  const objectLabel = interaction.objectLabel ?? product?.name ?? venue?.shortName ?? 'counter';

  let action = interaction.action;
  let cost = Number.isFinite(interaction.cost) ? interaction.cost : product?.cost ?? 0;
  let baseHeading = interaction.label;
  let detail = '';
  let enabled = true;
  let reason = '';

  switch (action) {
    case 'buy': {
      if (!product) {
        enabled = false;
        reason = 'Unavailable';
        break;
      }
      cost = product.cost;
      baseHeading = `Buy ${product.name} — $${cost}`;
      if (progress.wardrobe.includes(product.id)) {
        enabled = false;
        reason = 'Owned';
        detail = 'Already in your wardrobe';
      } else if (money < cost) {
        enabled = false;
        reason = `Need $${(cost - money).toLocaleString('en-US')} more`;
      } else {
        detail = product.description;
      }
      break;
    }
    case 'repair': {
      cost = repairCost(condition);
      baseHeading = cost > 0 ? `Full repair & detail — $${cost}` : 'Full repair & detail';
      if (cost === 0) {
        enabled = false;
        reason = 'Condition already 100%';
        detail = 'No repair needed';
      } else if (money < cost) {
        enabled = false;
        reason = `Need $${(cost - money).toLocaleString('en-US')} more`;
      } else {
        detail = `Current condition ${Math.round(condition * 100)}%`;
      }
      break;
    }
    case 'hotel-rest': {
      cost = Number.isFinite(interaction.cost) ? interaction.cost : 120;
      baseHeading = `Check in & rest until 09:00 — $${cost}`;
      detail = `Current time ${formatClock(save?.time ?? 16.4)}`;
      if (money < cost) {
        enabled = false;
        reason = `Need $${(cost - money).toLocaleString('en-US')} more`;
      }
      break;
    }
    case 'meal':
    case 'drink':
    case 'vip-booth': {
      if (product) {
        cost = product.cost;
        baseHeading = `${action === 'drink' ? 'Order' : action === 'vip-booth' ? 'Reserve' : 'Order'} ${product.name} — $${cost}`;
        detail = product.description;
      }
      if (money < cost) {
        enabled = false;
        reason = `Need $${(cost - money).toLocaleString('en-US')} more`;
      }
      break;
    }
    case 'arcade-play': {
      cost = product?.cost ?? 5;
      baseHeading = `Play Neon Drift — $${cost}`;
      detail = `High score ${progress.arcadeHighScore.toLocaleString('en-US')} · ${progress.arcadeTickets} prize tickets`;
      if (money < cost) {
        enabled = false;
        reason = `Need $${(cost - money).toLocaleString('en-US')} more`;
      }
      break;
    }
    case 'arcade-prizes': {
      cost = 0;
      baseHeading = `Redeem ${ARCADE_PRIZE_TICKETS} prize tickets (${progress.arcadeTickets} available)`;
      if (progress.arcadeTickets < ARCADE_PRIZE_TICKETS) {
        enabled = false;
        reason = `Need ${ARCADE_PRIZE_TICKETS - progress.arcadeTickets} more tickets`;
      } else {
        detail = 'Choose a Coral Arcade enamel pin';
      }
      break;
    }
    case 'inspect': {
      cost = 0;
      baseHeading = 'Ask for a vehicle inspection';
      detail = `Current condition ${Math.round(condition * 100)}%`;
      break;
    }
    case 'tip': {
      cost = 0;
      baseHeading = 'Ask the concierge for local tips';
      break;
    }
    case 'club-track': {
      cost = 0;
      const tracks = venue?.tracks ?? [];
      const nextTrack = tracks[progress.clubTrackIndex % Math.max(1, tracks.length)] ?? '';
      baseHeading = 'Request the next track';
      detail = nextTrack ? `Up next: ${nextTrack}` : '';
      break;
    }
    case 'jukebox': {
      cost = 0;
      const tracks = venue?.jukeboxTracks ?? [];
      const nextTrack = tracks[progress.jukeboxTrackIndex % Math.max(1, tracks.length)] ?? '';
      baseHeading = 'Play a track on the jukebox';
      detail = nextTrack ? `Up next: ${nextTrack}` : '';
      break;
    }
    default:
      break;
  }

  const heading = npcName ? `${npcName}: ${baseHeading}` : baseHeading;
  const prompt = enabled
    ? `<kbd>E</kbd> ${htmlEscape(heading)}`
    : `<kbd>E</kbd> ${htmlEscape(heading)} <span class="dim">(${htmlEscape(reason)})</span>`;

  return {
    id: interaction.id,
    interaction,
    venueId: interaction.venueId,
    action,
    cost,
    enabled,
    affordable: money >= cost,
    reason,
    detail,
    heading,
    prompt,
    npcId: interaction.npcId ?? null,
    npcName,
    productId: interaction.productId ?? null,
    productName: product?.name ?? null,
    objectLabel,
  };
}

export function formatClock(time) {
  if (!Number.isFinite(time)) return '09:00';
  const wrapped = ((time % 24) + 24) % 24;
  const hours = Math.floor(wrapped);
  const minutes = Math.floor((wrapped - hours) * 60 + 0.0001);
  return `${String(hours).padStart(2, '0')}:${String(minutes).padStart(2, '0')}`;
}

function addLedger(save, label, amount, now) {
  if (!Array.isArray(save.ledger)) save.ledger = [];
  save.ledger.unshift({ label, amount, at: now });
  if (save.ledger.length > 40) save.ledger.length = 40;
}

/**
 * Apply a venue interaction to the save. Only mutates on success; failures
 * return `{ ok: false, reason, message }` without charging or incrementing.
 */
export function performVenueInteraction(save, interactionOrId, context = {}) {
  const interaction = lookupInteraction(interactionOrId);
  const now = Number.isFinite(context.now) ? context.now : Date.now();
  if (!interaction) {
    return { ok: false, reason: 'unknown', cost: 0, message: 'That counter is closed right now.' };
  }
  if (!save || typeof save !== 'object') {
    return { ok: false, reason: 'invalid-save', cost: 0, message: 'No wallet available.' };
  }
  const venue = VENUE_BY_ID.get(interaction.venueId);
  const progress = ensureVenueProgress(save);
  const product = interaction.productId ? PRODUCTS[interaction.productId] ?? null : null;
  const car = save.cars?.find((candidate) => candidate.uid === save.activeCar) ?? null;
  const carName = context.carName ?? car?.modelId ?? 'vehicle';
  const npcName = interaction.npcId ? venue?.npcs.find((npc) => npc.id === interaction.npcId)?.name : null;
  const money = Number.isInteger(save.money) ? save.money : 0;

  const fail = (reason, message, cost = 0) => ({ ok: false, reason, cost, message, interactionId: interaction.id });
  const insufficient = (cost) =>
    fail(
      'insufficient',
      `Insufficient funds: ${interaction.label} costs $${cost.toLocaleString('en-US')} and you have $${money.toLocaleString('en-US')}.`,
      cost,
    );
  const touch = () => {
    progress.interactions[interaction.id] = (progress.interactions[interaction.id] ?? 0) + 1;
  };
  const pay = (amount, label) => {
    if (!Number.isInteger(amount) || amount < 0 || money < amount) return false;
    save.money = money - amount;
    progress.totalSpent += amount;
    if (amount > 0) addLedger(save, label, -amount, now);
    return true;
  };
  const success = (cost, message, extra = {}) => {
    touch();
    return {
      ok: true,
      interactionId: interaction.id,
      venueId: interaction.venueId,
      action: interaction.action,
      cost,
      message,
      effects: [],
      product: product ? { id: product.id, name: product.name, color: product.wardrobeColor ?? null } : null,
      ...extra,
    };
  };

  switch (interaction.action) {
    case 'buy': {
      if (!product) return fail('unknown', 'That item is not for sale.');
      if (progress.wardrobe.includes(product.id)) {
        return fail('owned', `${product.name} is already in your wardrobe.`);
      }
      const cost = product.cost;
      if (money < cost) return insufficient(cost);
      if (!pay(cost, product.ledgerLabel)) return insufficient(cost);
      progress.wardrobe.push(product.id);
      progress.wardrobeEquipped = product.id;
      return success(cost, `Purchased ${product.name} for $${cost}. It is now equipped.`, {
        effects: [{ type: 'wardrobe', productId: product.id, color: product.wardrobeColor }],
      });
    }
    case 'hotel-rest': {
      const cost = Number.isFinite(interaction.cost) ? interaction.cost : 120;
      if (money < cost) return insufficient(cost);
      if (!pay(cost, `${venue?.shortName ?? 'Hotel'} — Room rest`)) return insufficient(cost);
      const time = restUntilMorning();
      save.time = time;
      progress.restStays += 1;
      return success(cost, `Checked in at ${venue?.shortName ?? 'the hotel'} and rested until 09:00. (-$${cost})`, {
        effects: [{ type: 'time', time }],
      });
    }
    case 'meal': {
      if (!product) return fail('unknown', 'The kitchen is closed.');
      const cost = product.cost;
      if (money < cost) return insufficient(cost);
      if (!pay(cost, product.ledgerLabel)) return insufficient(cost);
      progress.meals += 1;
      const server = npcName ?? 'The kitchen';
      return success(cost, `${server} serves your ${product.name}. (-$${cost})`);
    }
    case 'drink': {
      if (!product) return fail('unknown', 'The bar is closed.');
      const cost = product.cost;
      if (money < cost) return insufficient(cost);
      if (!pay(cost, product.ledgerLabel)) return insufficient(cost);
      progress.drinks += 1;
      const server = npcName ?? 'The bartender';
      return success(cost, `${server} pours a ${product.name}. (-$${cost})`);
    }
    case 'vip-booth': {
      if (!product) return fail('unknown', 'VIP service is unavailable.');
      const cost = product.cost;
      if (money < cost) return insufficient(cost);
      if (!pay(cost, product.ledgerLabel)) return insufficient(cost);
      progress.vipBookings += 1;
      return success(cost, `${npcName ?? 'The host'} seats you at the velvet VIP booth with a tray of premium alcohol-free mocktails. (-${cost})`);
    }
    case 'inspect': {
      progress.inspections += 1;
      const condition = clamp01(car?.setup?.condition ?? 1);
      const pct = Math.round(condition * 100);
      const summary =
        condition >= 0.95
          ? 'detailed and road-ready'
          : condition >= 0.7
            ? 'minor wear; a detail service is recommended'
            : 'significant wear; book a full repair';
      return success(0, `${npcName ?? 'The manager'} inspects the ${carName}: ${pct}% condition — ${summary}.`);
    }
    case 'repair': {
      const condition = clamp01(car?.setup?.condition ?? 1);
      const cost = repairCost(condition);
      if (cost === 0) {
        return fail('pristine', `The ${carName} is already in perfect condition. No repair needed.`);
      }
      if (money < cost) return insufficient(cost);
      if (!pay(cost, `${venue?.shortName ?? 'Garage'} — Full repair & detail`)) return insufficient(cost);
      if (car?.setup) car.setup.condition = 1;
      progress.repairs += 1;
      return success(cost, `${npcName ?? 'The mechanic'} completes the full repair & detail on the ${carName}. Condition restored to 100%. (-$${cost})`, {
        effects: [{ type: 'vehicle-condition', uid: save.activeCar ?? null, condition: 1 }],
      });
    }
    case 'tip': {
      const tips = venue?.tips ?? [];
      if (!tips.length) return fail('unknown', 'The concierge has no tips right now.');
      const index = progress.tipIndex % tips.length;
      progress.tipIndex = (index + 1) % tips.length;
      return success(0, `Concierge tip: ${tips[index]}`);
    }
    case 'club-track': {
      const tracks = venue?.tracks ?? [];
      if (!tracks.length) return fail('unknown', 'The DJ is between sets.');
      const index = progress.clubTrackIndex % tracks.length;
      progress.clubTrackIndex = (index + 1) % tracks.length;
      return success(0, `${npcName ?? 'The DJ'} queues “${tracks[index]}”. The lights pulse to the new beat.`);
    }
    case 'jukebox': {
      const tracks = venue?.jukeboxTracks ?? [];
      if (!tracks.length) return fail('unknown', 'The jukebox is out of order.');
      const index = progress.jukeboxTrackIndex % tracks.length;
      progress.jukeboxTrackIndex = (index + 1) % tracks.length;
      return success(0, `The Wurlitzer spins up “${tracks[index]}”.`);
    }
    case 'arcade-play': {
      const cost = product?.cost ?? 5;
      if (money < cost) return insufficient(cost);
      if (!pay(cost, product?.ledgerLabel ?? 'Coral Arcade — Neon Drift')) return insufficient(cost);
      const plays = progress.arcadePlays;
      const score = 5200 + ((plays * 1733 + (progress.arcadeHighScore % 997) * 7) % 4300);
      const tickets = Math.max(1, Math.floor(score / 250));
      const isHighScore = score > progress.arcadeHighScore;
      progress.arcadePlays += 1;
      progress.arcadeHighScore = Math.max(progress.arcadeHighScore, score);
      progress.arcadeTickets += tickets;
      const headline = isHighScore
        ? `Neon Drift: ${score.toLocaleString('en-US')} — new high score! +${tickets} prize tickets. (-$${cost})`
        : `Neon Drift: ${score.toLocaleString('en-US')} — +${tickets} prize tickets. High score ${progress.arcadeHighScore.toLocaleString('en-US')}. (-$${cost})`;
      return success(cost, headline, { effects: [{ type: 'arcade', score, tickets }] });
    }
    case 'arcade-prizes': {
      if (progress.arcadeTickets < ARCADE_PRIZE_TICKETS) {
        return fail(
          'tickets',
          `You need ${ARCADE_PRIZE_TICKETS} prize tickets for a Coral Arcade enamel pin. You have ${progress.arcadeTickets}.`,
        );
      }
      progress.arcadeTickets -= ARCADE_PRIZE_TICKETS;
      progress.arcadePrizes += 1;
      return success(0, `Redeemed ${ARCADE_PRIZE_TICKETS} prize tickets for a Coral Arcade enamel pin. (${progress.arcadeTickets} tickets left)`);
    }
    default:
      return fail('unknown', 'That counter is closed right now.');
  }
}

export { DOOR_WIDTH };
