// Graphics Module 9 — data-driven catalog for Vice Coast venues.
// Pure data and geometry helpers only (no Three.js / DOM / Rapier) so Node tests
// can verify layout, economy, lighting and LOD rules without a browser.
import { VICE } from '../world/viceLayout.js';

export const INTERIORS_MODULE = 'INTERIORS_VENUES';
export const FLOOR_Y = 3;
export const DOOR_WIDTH = 3.4;
export const DOOR_HEIGHT = 3.05;
export const MAX_ACTIVE_LIGHTS = 4;
export const DETAIL_ZONE_RANGE = { low: 5.5, medium: 10.5, high: Infinity };
export const LIGHT_BUDGET = { low: 2, medium: 3, high: MAX_ACTIVE_LIGHTS };
export const VENUE_ORIGIN_Z = 6200;

const collider = (x, z, w, d, label, h = 1.1) => ({ x, z, w, d, h, label });
const zone = (id, x, z, extent) => ({ id, x, z, extent });
const light = (id, x, z, h, color, intensity, distance) => ({
  id, x, z, h, color, intensity, distance,
});
const interaction = (id, action, x, z, radius, extra = {}) => ({
  id, action, x, z, radius, cost: 0, ...extra,
});
const npc = (id, name, role, x, z, heading, extra = {}) => ({
  id, name, role, x, z, heading, idle: 'stand', ...extra,
});

export const PRODUCTS = {
  'linen-blazer': {
    id: 'linen-blazer',
    name: 'Linen Riviera Blazer',
    cost: 240,
    venueId: 'boutique-shop',
    description: 'Ivory linen blazer with brass buttons and a relaxed Ocean Drive cut.',
    wardrobeColor: 0xe6d8c2,
    ledgerLabel: 'Boutique — Linen Riviera Blazer',
  },
  'neon-wrap-dress': {
    id: 'neon-wrap-dress',
    name: 'Neon Wrap Dress',
    cost: 180,
    venueId: 'boutique-shop',
    description: 'Fluid magenta wrap dress cut for Miami nights.',
    wardrobeColor: 0xd9368f,
    ledgerLabel: 'Boutique — Neon Wrap Dress',
  },
  'deco-silk-scarf': {
    id: 'deco-silk-scarf',
    name: 'Deco Silk Scarf',
    cost: 90,
    venueId: 'boutique-shop',
    description: 'Hand-rolled teal silk scarf with a fan-motif border.',
    wardrobeColor: 0x1fa6a0,
    ledgerLabel: 'Boutique — Deco Silk Scarf',
  },
  'cubano-shake': {
    id: 'cubano-shake',
    name: 'Cubano & shake',
    cost: 18,
    venueId: 'neon-flamingo-diner',
    description: 'Pressed Cubano sandwich with a vanilla malted shake.',
    ledgerLabel: 'Neon Flamingo — Cubano & shake',
  },
  'key-lime-pie': {
    id: 'key-lime-pie',
    name: 'Key lime pie',
    cost: 9,
    venueId: 'neon-flamingo-diner',
    description: 'Chilled key lime pie with torched meringue.',
    ledgerLabel: 'Neon Flamingo — Key lime pie',
  },
  'sunset-breakfast': {
    id: 'sunset-breakfast',
    name: 'Sunset breakfast',
    cost: 14,
    venueId: 'neon-flamingo-diner',
    description: 'Cafe con leche, tostones and two eggs any style.',
    ledgerLabel: 'Neon Flamingo — Sunset breakfast',
  },
  'neon-fizz': {
    id: 'neon-fizz',
    name: 'Neon Fizz',
    cost: 22,
    venueId: 'neon-club',
    description: 'Citrus, sparkling water and a glow-stick spritz.',
    ledgerLabel: 'Neon Club — Neon Fizz',
  },
  'neon-drift': {
    id: 'neon-drift',
    name: 'Neon Drift session',
    cost: 5,
    venueId: 'coral-arcade',
    description: 'One credit on the Coral Arcade Neon Drift cabinet.',
    ledgerLabel: 'Coral Arcade — Neon Drift',
  },
  'vip-bottle-service': {
    id: 'vip-bottle-service',
    name: 'VIP mocktail service',
    cost: 180,
    venueId: 'neon-club',
    description: 'Reserved booth with premium alcohol-free mocktails and a fruit tray.',
    ledgerLabel: 'Neon Club — VIP mocktail service',
  },
};

export const VENUE_CATEGORY_LABELS = {
  hotel: 'Hotel',
  nightclub: 'Nightclub',
  boutique: 'Boutique',
  diner: 'Diner',
  garage: 'Garage',
  arcade: 'Arcade',
};

const DEFINITIONS = [
  {
    id: 'hotel-lobby',
    name: 'Oceanfront Hotel Lobby',
    shortName: 'Cavalier Hotel',
    category: 'hotel',
    archetype: 'hotel',
    style: 'Gilded Art Deco grand lobby',
    description:
      'A double-height terrazzo lobby with a brass reception desk, chandelier, piano lounge and elevator bank.',
    sourceBuilding: {
      index: 0, lx: -82.37, lz: -276.17, rot: 1.57, width: 23.17, depth: 16.75,
      height: 15.2, archetype: 'boutique_hotel', sourceName: null, portalOffset: 1.65,
    },
    room: { width: 34, depth: 24, height: 5.8, origin: { x: 6200, z: VENUE_ORIGIN_Z } },
    portalRadius: 4.6,
    theme: {
      floor: '#d8c8b4', floorPreset: 'ceramic', wall: '#eadcc6', wallLower: '#6f4034',
      ceiling: '#f3e8d4', trim: '#c9a15a', trimPreset: 'brass', wood: '#543426',
      fabric: '#7a263c', accent: '#e8b56a', metal: '#cdb27b', metalPreset: 'brass',
      glass: '#9fd4dd', glow: '#ffd28a', carpet: '#254b52',
      lighting: { practicalDay: 0.34, practicalNight: 1.08, emissiveDay: 0.48, emissiveNight: 1.35 },
    },
    zones: [
      zone('lounge', -9.5, 0, 4.6),
      zone('reception', -2.5, -8.6, 6.8),
      zone('piano', 10.5, -1.5, 3.4),
      zone('elevators', 12.0, -10.4, 4.5),
      zone('gallery', 13.8, 8.0, 4.0),
    ],
    lights: [
      light('chandelier', 0, -1.2, 4.75, 0xffd9a0, 42, 28),
      light('reception-sconce', -5.5, -10.2, 3.1, 0xffd2a0, 26, 18),
      light('lounge-lamp', -10.5, 2.8, 2.7, 0xffc890, 24, 16),
      light('piano-lamp', 10.5, -1.5, 2.9, 0xffe0b0, 22, 15),
      light('elevator-sconce', 11.5, -11.2, 3.2, 0xffcf9a, 20, 15),
      light('entry-sconce', 0, 10.8, 3.5, 0xffe2b8, 22, 15),
    ],
    interactions: [
      interaction('hotel-rest', 'hotel-rest', -5.5, -6.3, 2.8, {
        label: 'Check in & rest until 09:00', cost: 120, npcId: 'hotel-receptionist',
      }),
      interaction('hotel-tips', 'tip', 4.2, -6.7, 2.6, {
        label: 'Ask the concierge for local tips', npcId: 'hotel-concierge',
      }),
    ],
    npcs: [
      npc('hotel-receptionist', 'Aurora Vane', 'Receptionist', -5.5, -9.55, 0, {
        interactId: 'hotel-rest', idle: 'serve', seated: false,
        style: { jacket: 0x1f3a5c, shirt: 0xf2eadb, pants: 0x1b2230, skin: 0xd7a37e, hair: 0x3b2418, accent: 0xd4af37 },
      }),
      npc('hotel-concierge', 'Mateo Silva', 'Concierge', 4.2, -9.25, 0, {
        interactId: 'hotel-tips', idle: 'greet',
        style: { jacket: 0x6b2135, shirt: 0xf6efe2, pants: 0x22242b, skin: 0xb9825f, hair: 0x1c1612, accent: 0xd4af37 },
      }),
      npc('hotel-bellhop', 'Kit Moreau', 'Bellhop', 6.9, 2.1, -0.7, {
        idle: 'greet',
        style: { jacket: 0xb8913f, shirt: 0xf5efe0, pants: 0x2c3540, skin: 0x8f5f43, hair: 0x15110e, accent: 0xd4af37 },
      }),
      npc('hotel-guest-lounge', 'Ivy Laurent', 'Hotel guest', -7.0, -1.55, -Math.PI / 2, {
        idle: 'seated', seated: true, seatHeight: 0.48, ignoreCollision: true,
        style: { jacket: 0x2b6f6a, shirt: 0xf2e5d0, pants: 0x22242a, skin: 0xe1b08e, hair: 0x5a2e1d, accent: 0xe8b56a },
      }),
      npc('hotel-guest-piano', 'Noel Marchetti', 'Hotel guest', 12.9, -4.1, -1.1, {
        idle: 'listen',
        style: { jacket: 0x30323c, shirt: 0xe9e1d2, pants: 0x23252c, skin: 0xc99370, hair: 0x3b2b22, accent: 0xc9a15a },
      }),
    ],
    colliders: [
      collider(-5.5, -8.3, 9.8, 1.6, 'reception-desk', 1.15),
      collider(4.2, -8.5, 2.6, 0.9, 'concierge-desk', 1.1),
      collider(10.5, -1.5, 3.6, 2.7, 'grand-piano', 1.2),
      collider(-14.3, -0.5, 1.6, 4.8, 'lounge-sofa-west', 0.9),
      collider(-7.0, -0.5, 1.6, 4.8, 'lounge-sofa-east', 0.9),
      collider(-10.65, -0.5, 2.4, 1.4, 'coffee-table', 0.45),
      collider(-10.65, -4.2, 1.6, 1.5, 'lounge-chair-north', 0.85),
      collider(-10.65, 3.2, 1.6, 1.5, 'lounge-chair-south', 0.85),
      collider(0.2, -1.8, 2.8, 2.8, 'terrazzo-fountain', 1.05),
      collider(-15.6, -10.8, 1.8, 1.8, 'bronze-sculpture-nw', 1.8),
      collider(-15.6, 9.8, 1.8, 1.8, 'bronze-sculpture-sw', 1.8),
      collider(15.6, 9.8, 1.8, 1.8, 'bronze-sculpture-se', 1.8),
      collider(15.6, -10.8, 1.8, 1.8, 'bronze-sculpture-ne', 1.8),
      collider(6.4, 4.0, 1.3, 2.2, 'luggage-cart', 1.2),
      collider(16.2, -4.0, 0.9, 4.6, 'console-east', 0.95),
    ],
    tips: [
      'Try the Neon Flamingo Diner on Ocean Drive for a Cubano and a malted shake.',
      'The Neon Club opens its dance floor after dark. DJ Sol takes requests.',
      'If the Marlin needs service, Vice Coast Motor Works is just up the block.',
      'Avalon Tide has a linen blazer that suits a convertible afternoon.',
      'Coral Arcade trades prize tickets for the highest Neon Drift score.',
    ],
    marquee: { bg: '#f3e5cf', fg: '#3a231d', accent: '#c9a15a', style: 'deco' },
  },

  {
    id: 'neon-club',
    name: 'Neon Club',
    shortName: 'Neon Club',
    category: 'nightclub',
    archetype: 'nightclub',
    style: 'Electric Art Deco nightclub',
    description:
      'A deep neon club with a pulsing checker-light dance floor, DJ stage, long phosphorescent bar and velvet VIP booths.',
    sourceBuilding: {
      index: 1, lx: -82.37, lz: -245.72, rot: 1.57, width: 25.73, depth: 16.75,
      height: 25.7, archetype: 'neon_club', sourceName: null, portalOffset: 1.65,
    },
    room: { width: 36, depth: 26, height: 6.0, origin: { x: 6270, z: VENUE_ORIGIN_Z } },
    portalRadius: 4.6,
    theme: {
      floor: '#1b1730', floorPreset: 'ceramic', wall: '#17142a', wallLower: '#2a1f45',
      ceiling: '#110f20', trim: '#d7379b', trimPreset: 'chrome', wood: '#2a2030',
      fabric: '#5b1a78', accent: '#2ee6ff', metal: '#b8c2ce', metalPreset: 'brushedSteel',
      glass: '#5f3fb0', glow: '#ff43b6', carpet: '#201633',
      lighting: { practicalDay: 0.28, practicalNight: 1.2, emissiveDay: 0.8, emissiveNight: 1.85 },
    },
    zones: [
      zone('dance', -5.0, 0, 6.5),
      zone('stage', -5.0, -10.0, 5.5),
      zone('bar', 13.5, -2.0, 5.5),
      zone('vip', 12.0, 8.7, 4.8),
      zone('westBooths', -14.5, 0, 5.5),
      zone('entry', 0, 10.0, 3.8),
    ],
    lights: [
      light('dance-cyan', -5, 0, 5.0, 0x32e6ff, 38, 26),
      light('dance-pink', -2, 3, 4.8, 0xff3ea5, 28, 22),
      light('stage', -5, -9.5, 4.8, 0xff4fc3, 32, 22),
      light('bar', 11.5, -2, 3.9, 0xffb347, 26, 18),
      light('vip', 11.5, 8.8, 3.6, 0xa66bff, 26, 18),
      light('entry', 0, 11.2, 4.0, 0x39d9ff, 22, 16),
    ],
    interactions: [
      interaction('club-drink', 'drink', 10.25, -2.0, 2.7, {
        label: 'Order a Neon Fizz', cost: 22, productId: 'neon-fizz', npcId: 'club-bartender',
      }),
      interaction('club-track', 'club-track', -5.0, -7.0, 2.8, {
        label: 'Request the next track from DJ Sol', npcId: 'club-dj',
      }),
      interaction('club-vip', 'vip-booth', 8.2, 8.2, 2.7, {
        label: 'Reserve VIP mocktail service', cost: 180, productId: 'vip-bottle-service', npcId: 'club-host',
      }),
    ],
    npcs: [
      npc('club-bartender', 'Roxy Vega', 'Bartender', 14.2, -2.0, -Math.PI / 2, {
        interactId: 'club-drink', idle: 'serve',
        style: { jacket: 0x17171e, shirt: 0xff3ea5, pants: 0x15151c, skin: 0xb97d5b, hair: 0x1d1312, accent: 0x2ee6ff },
      }),
      npc('club-dj', 'DJ Sol', 'Resident DJ', -5.0, -11.1, 0, {
        interactId: 'club-track', idle: 'dj', ignoreCollision: true,
        style: { jacket: 0x14d5d0, shirt: 0x10121c, pants: 0x1a1b26, skin: 0x8d5b3e, hair: 0x0e0d12, accent: 0xff43b6 },
      }),
      npc('club-host', 'Vera Nyx', 'VIP Host', 8.6, 9.4, -Math.PI / 2, {
        interactId: 'club-vip', idle: 'greet',
        style: { jacket: 0x49207a, shirt: 0xf1d7ff, pants: 0x1b142d, skin: 0xe3b18f, hair: 0x2a1b2f, accent: 0x2ee6ff },
      }),
      npc('club-dancer-1', 'Mina', 'Dancer', -7.5, 1.2, 0.4, {
        idle: 'dance',
        style: { jacket: 0xd83e91, shirt: 0x2a2035, pants: 0x24202e, skin: 0xdca887, hair: 0x5b2a1e, accent: 0x2ee6ff },
      }),
      npc('club-dancer-2', 'Jax', 'Dancer', -4.2, -2.0, 1.2, {
        idle: 'dance',
        style: { jacket: 0x2a7fd4, shirt: 0x181a24, pants: 0x222331, skin: 0x9a6746, hair: 0x16110f, accent: 0xff43b6 },
      }),
      npc('club-dancer-3', 'Cleo', 'Dancer', -1.8, 1.8, -0.8, {
        idle: 'dance',
        style: { jacket: 0xf09f2f, shirt: 0x1e2030, pants: 0x242434, skin: 0xe7bc9b, hair: 0x8c5a2c, accent: 0xff43b6 },
      }),
      npc('club-dancer-4', 'Rin', 'Dancer', -8.2, -2.5, 0.1, {
        idle: 'dance',
        style: { jacket: 0x8e44d8, shirt: 0x1a1a26, pants: 0x20212e, skin: 0xc18c6a, hair: 0x1a1417, accent: 0x2ee6ff },
      }),
      npc('club-vip-guest-1', 'Sloane', 'VIP guest', 11.8, 10.05, Math.PI, {
        idle: 'seated', seated: true, seatHeight: 0.48, ignoreCollision: true,
        style: { jacket: 0x2e1e45, shirt: 0xf1d8e6, pants: 0x1b1a24, skin: 0xc99573, hair: 0x2c1a22, accent: 0xa66bff },
      }),
      npc('club-vip-guest-2', 'Dax', 'VIP guest', 14.8, 10.05, Math.PI, {
        idle: 'seated', seated: true, seatHeight: 0.48, ignoreCollision: true,
        style: { jacket: 0x1c3145, shirt: 0xd7e3ee, pants: 0x181b24, skin: 0x7d5137, hair: 0x100d0c, accent: 0x2ee6ff },
      }),
    ],
    colliders: [
      collider(-5.0, -10.6, 14.0, 4.6, 'dj-stage', 0.5),
      collider(12.0, -2.0, 1.7, 10.8, 'bar-counter', 1.15),
      collider(16.9, -2.0, 1.4, 11.2, 'back-bar', 1.1),
      collider(10.3, -6.4, 0.55, 0.55, 'bar-stool-1', 0.85),
      collider(10.3, -4.9, 0.55, 0.55, 'bar-stool-2', 0.85),
      collider(10.3, 1.1, 0.55, 0.55, 'bar-stool-3', 0.85),
      collider(10.3, 2.6, 0.55, 0.55, 'bar-stool-4', 0.85),
      collider(13.4, 10.1, 6.0, 2.2, 'vip-sofa', 0.95),
      collider(13.0, 8.3, 2.2, 1.1, 'vip-table', 0.5),
      collider(-16.3, -3.0, 1.7, 4.2, 'west-banquette-1', 0.95),
      collider(-14.0, -3.0, 1.6, 2.0, 'west-table-1', 0.55),
      collider(-16.3, 3.2, 1.7, 4.2, 'west-banquette-2', 0.95),
      collider(-14.0, 3.2, 1.6, 2.0, 'west-table-2', 0.55),
      collider(-12.3, -7.5, 1.2, 1.2, 'speaker-west', 2.4),
      collider(2.1, -7.5, 1.2, 1.2, 'speaker-east', 2.4),
    ],
    tracks: ['Midnight on Collins', 'Neon Tide', 'Coral Bassline'],
    marquee: { bg: '#120d24', fg: '#2ee6ff', accent: '#ff43b6', style: 'neon' },
  },

  {
    id: 'boutique-shop',
    name: 'Avalon Tide Boutique',
    shortName: 'Avalon Tide',
    category: 'boutique',
    archetype: 'boutique',
    style: 'Pastel Art Deco fashion boutique',
    description:
      'A blush-and-brass boutique with garment racks, mannequin displays, a shoe wall, fitting rooms and personal styling.',
    sourceBuilding: {
      index: 372, lx: -24.5, lz: -104.0, rot: 1.57, width: 24.0, depth: 20.0,
      height: 12.0, archetype: 'boutique_hotel', sourceName: 'AVALON TIDE', portalOffset: 6.4,
    },
    room: { width: 28, depth: 22, height: 4.8, origin: { x: 6340, z: VENUE_ORIGIN_Z } },
    portalRadius: 4.6,
    theme: {
      floor: '#f0e3d8', floorPreset: 'ceramic', wall: '#f7e8e3', wallLower: '#e8bcc6',
      ceiling: '#fff5ee', trim: '#d8b87c', trimPreset: 'brass', wood: '#b68b68',
      fabric: '#eb7fa6', accent: '#f3c56b', metal: '#e3c58c', metalPreset: 'brass',
      glass: '#f7d8e9', glow: '#ffb4d3', carpet: '#c95f87',
      lighting: { practicalDay: 0.42, practicalNight: 0.98, emissiveDay: 0.55, emissiveNight: 1.25 },
    },
    zones: [
      zone('leftRack', -11.5, -2.0, 5.0),
      zone('checkout', -9.0, -8.0, 4.0),
      zone('center', -2.2, 0.6, 3.8),
      zone('fitting', 8.0, -9.0, 4.0),
      zone('rightWall', 11.5, -2.5, 4.5),
      zone('frontDisplays', 0, 9.3, 7.0),
    ],
    lights: [
      light('chandelier', 0, 0.4, 3.95, 0xffd7e6, 34, 24),
      light('checkout', -9, -7.2, 3.0, 0xffe2cf, 24, 16),
      light('fitting', 8.2, -8.4, 3.0, 0xffd8ea, 22, 15),
      light('scarf-wall', 10.8, -3.6, 3.0, 0xffe4d4, 22, 15),
      light('entry', 0, 9.4, 3.1, 0xfff0e0, 24, 16),
      light('table', -2.5, 0.3, 2.9, 0xffefd8, 22, 14),
    ],
    interactions: [
      interaction('boutique-blazer', 'buy', -9.2, -5.7, 2.7, {
        label: 'Buy Linen Riviera Blazer', cost: 240, productId: 'linen-blazer', npcId: 'boutique-stylist',
      }),
      interaction('boutique-dress', 'buy', -2.5, 2.3, 2.6, {
        label: 'Buy Neon Wrap Dress', cost: 180, productId: 'neon-wrap-dress', npcId: 'boutique-clerk',
      }),
      interaction('boutique-scarf', 'buy', 11.4, -4.2, 2.5, {
        label: 'Buy Deco Silk Scarf', cost: 90, productId: 'deco-silk-scarf', objectLabel: 'Silk scarf display',
      }),
    ],
    npcs: [
      npc('boutique-stylist', 'Celeste Moreau', 'Personal stylist', -9.2, -8.45, 0, {
        interactId: 'boutique-blazer', idle: 'serve',
        style: { jacket: 0xe8cfd7, shirt: 0xfff4ee, pants: 0x2b2a36, skin: 0xe4b393, hair: 0x41261c, accent: 0xd8b87c },
      }),
      npc('boutique-clerk', 'Ines Duarte', 'Shop clerk', -0.9, 2.7, 0.55, {
        interactId: 'boutique-dress', idle: 'greet',
        style: { jacket: 0xce4f82, shirt: 0xf9eadf, pants: 0x262432, skin: 0xb97f5d, hair: 0x1a1310, accent: 0xf3c56b },
      }),
      npc('boutique-tailor', 'Monsieur Renard', 'Tailor', 8.2, -7.85, 0, {
        idle: 'inspect',
        style: { jacket: 0x343a49, shirt: 0xf2e7d8, pants: 0x21242d, skin: 0xd0a17f, hair: 0x6b6661, accent: 0xd8b87c },
      }),
      npc('boutique-shopper', 'Bianca', 'Shopper', 10.8, -0.8, Math.PI / 2, {
        idle: 'browse',
        style: { jacket: 0x2b8f8a, shirt: 0xf4e1cc, pants: 0x25262e, skin: 0x8f6044, hair: 0x2c1b15, accent: 0xffb4d3 },
      }),
    ],
    colliders: [
      collider(-9.2, -7.4, 4.6, 1.4, 'checkout-desk', 1.1),
      collider(-13.0, -2.0, 1.4, 8.6, 'left-garment-rack', 1.7),
      collider(13.0, -2.0, 1.4, 8.6, 'right-shoe-wall', 2.1),
      collider(-2.5, 0.0, 4.6, 2.4, 'central-display-table', 0.95),
      collider(8.2, -9.4, 6.6, 1.8, 'fitting-rooms', 2.4),
      collider(-8.6, 9.8, 5.2, 1.6, 'front-window-display-west', 0.55),
      collider(8.6, 9.8, 5.2, 1.6, 'front-window-display-east', 0.55),
      collider(11.3, 4.0, 1.6, 2.8, 'velvet-ottoman', 0.85),
      collider(-2.0, -10.0, 3.0, 1.0, 'mirror-console', 1.0),
    ],
    marquee: { bg: '#f8e5e0', fg: '#6a2a44', accent: '#d8b87c', style: 'boutique' },
  },

  {
    id: 'neon-flamingo-diner',
    name: 'Neon Flamingo Diner',
    shortName: 'Neon Flamingo',
    category: 'diner',
    archetype: 'restaurant',
    style: '1950s Miami chrome diner',
    description:
      'A mint-and-cherry chrome diner with counter stools, vinyl booths, a glowing jukebox and a working kitchen pass.',
    sourceBuilding: {
      index: 370, lx: -22.5, lz: -181.0, rot: 1.57, width: 20.0, depth: 16.0,
      height: 10.4, archetype: 'neon_diner', sourceName: 'NEON FLAMINGO DINER', portalOffset: 6.4,
    },
    room: { width: 32, depth: 22, height: 4.6, origin: { x: 6410, z: VENUE_ORIGIN_Z } },
    portalRadius: 4.6,
    theme: {
      floor: '#d9dfd2', floorPreset: 'ceramic', wall: '#c9e7d9', wallLower: '#e7b5ae',
      ceiling: '#fbf1df', trim: '#c6ced4', trimPreset: 'chrome', wood: '#a86d4e',
      fabric: '#c73245', accent: '#f2a7b8', metal: '#cdd5dc', metalPreset: 'chrome',
      glass: '#b7e1e7', glow: '#ff6f91', carpet: '#b93245',
      lighting: { practicalDay: 0.46, practicalNight: 0.94, emissiveDay: 0.62, emissiveNight: 1.28 },
    },
    zones: [
      zone('counter', -9.0, -4.5, 6.5),
      zone('kitchen', -3.5, -8.5, 4.5),
      zone('boothsNorth', 12.0, -4.0, 4.5),
      zone('boothsSouth', 12.0, 4.5, 4.5),
      zone('jukebox', 6.2, -8.2, 3.0),
      zone('windowSeats', -13.5, 3.8, 4.2),
      zone('entry', 0, 8.8, 4.0),
    ],
    lights: [
      light('counter-west', -11.5, -4.6, 2.85, 0xffd6a0, 26, 16),
      light('counter-east', -5.0, -4.6, 2.85, 0xffd6a0, 26, 16),
      light('center-fan', 0, 1.5, 3.55, 0xfff0d0, 26, 20),
      light('booths', 11.8, 0.2, 3.0, 0xffc890, 24, 16),
      light('jukebox', 6.0, -8.0, 2.5, 0xff4fa3, 18, 12),
      light('entry', 0, 9.4, 3.1, 0xffe4c0, 20, 15),
    ],
    interactions: [
      interaction('diner-cubano', 'meal', -7.8, -2.9, 2.4, {
        label: 'Order Cubano & shake', cost: 18, productId: 'cubano-shake', npcId: 'diner-waitress',
      }),
      interaction('diner-pie', 'meal', -13.0, -2.9, 2.4, {
        label: 'Order Key lime pie', cost: 9, productId: 'key-lime-pie', npcId: 'diner-waitress',
      }),
      interaction('diner-breakfast', 'meal', -2.3, -2.9, 2.4, {
        label: 'Order Sunset breakfast', cost: 14, productId: 'sunset-breakfast', npcId: 'diner-chef',
      }),
      interaction('diner-jukebox', 'jukebox', 6.2, -6.4, 2.5, {
        label: 'Play a track on the jukebox', objectLabel: 'Wurlitzer jukebox',
      }),
    ],
    npcs: [
      npc('diner-waitress', 'Flo Delgado', 'Waitress', -7.8, -6.65, 0, {
        interactId: 'diner-cubano', idle: 'serve',
        style: { jacket: 0x58b7a4, shirt: 0xfff3e6, pants: 0x58b7a4, skin: 0xc78f6c, hair: 0x2a1812, accent: 0xff6f91 },
      }),
      npc('diner-chef', 'Rico Salazar', 'Chef', -3.0, -8.9, 0, {
        interactId: 'diner-breakfast', idle: 'serve',
        style: { jacket: 0xf6f1e8, shirt: 0xe6e1d6, pants: 0x30323a, skin: 0xa77151, hair: 0x1a1310, accent: 0xc73245 },
      }),
      npc('diner-guest-1', 'Mabel', 'Diner guest', 9.9, -2.75, Math.PI / 2, {
        idle: 'seated', seated: true, seatHeight: 0.46, ignoreCollision: true,
        style: { jacket: 0x8e4d80, shirt: 0xf0dfd0, pants: 0x25232c, skin: 0xdcb08c, hair: 0x8a7d72, accent: 0xf2a7b8 },
      }),
      npc('diner-guest-2', 'Otis', 'Diner guest', 14.72, -1.65, -Math.PI / 2, {
        idle: 'seated', seated: true, seatHeight: 0.46, ignoreCollision: true,
        style: { jacket: 0x2f5c6e, shirt: 0xe8e4da, pants: 0x22242b, skin: 0x7f5438, hair: 0x171210, accent: 0xc6ced4 },
      }),
      npc('diner-guest-3', 'Tess', 'Diner guest', 9.9, 5.85, Math.PI / 2, {
        idle: 'seated', seated: true, seatHeight: 0.46, ignoreCollision: true,
        style: { jacket: 0xc9773a, shirt: 0xfff0df, pants: 0x262530, skin: 0xe5b797, hair: 0x5a3321, accent: 0xff6f91 },
      }),
      npc('diner-guest-4', 'Hank', 'Diner guest', 14.72, 6.95, -Math.PI / 2, {
        idle: 'seated', seated: true, seatHeight: 0.46, ignoreCollision: true,
        style: { jacket: 0x607c52, shirt: 0xefe7da, pants: 0x272930, skin: 0xb67f5c, hair: 0x3b2f28, accent: 0x58b7a4 },
      }),
      npc('diner-guest-5', 'Lola', 'Diner guest', -13.6, 4.62, 0, {
        idle: 'seated', seated: true, seatHeight: 0.45, ignoreCollision: true,
        style: { jacket: 0x2e8b8a, shirt: 0xf8e7d3, pants: 0x252730, skin: 0xc99370, hair: 0x281b16, accent: 0xf2a7b8 },
      }),
    ],
    colliders: [
      collider(-8.1, -5.3, 14.4, 1.5, 'diner-counter', 1.1),
      collider(-14.2, -3.65, 0.55, 0.55, 'stool-1', 0.78),
      collider(-12.0, -3.65, 0.55, 0.55, 'stool-2', 0.78),
      collider(-9.8, -3.65, 0.55, 0.55, 'stool-3', 0.78),
      collider(-5.8, -3.65, 0.55, 0.55, 'stool-4', 0.78),
      collider(-3.6, -3.65, 0.55, 0.55, 'stool-5', 0.78),
      collider(12.4, -6.5, 5.6, 2.9, 'booth-north-1', 1.25),
      collider(12.4, -2.2, 5.6, 2.9, 'booth-north-2', 1.25),
      collider(12.4, 2.1, 5.6, 2.9, 'booth-south-1', 1.25),
      collider(12.4, 6.4, 5.6, 2.9, 'booth-south-2', 1.25),
      collider(6.2, -8.6, 1.9, 1.1, 'jukebox', 2.1),
      collider(-13.6, 2.0, 2.2, 1.8, 'window-table-1', 0.8),
      collider(-13.6, 5.6, 2.2, 1.8, 'window-table-2', 0.8),
    ],
    jukeboxTracks: ['Flamingo Stomp', 'Mint Milkshake', 'Causeway Cruise', 'Last Call on Ocean'],
    marquee: { bg: '#f9e7dc', fg: '#b2213c', accent: '#25b8b0', style: 'diner' },
  },

  {
    id: 'vice-garage',
    name: 'Vice Coast Motor Works',
    shortName: 'Motor Works',
    category: 'garage',
    archetype: 'garage',
    style: 'Coastal performance workshop',
    description:
      'A working two-bay performance garage with raised sports car, tool chests, tire racks, parts desk and full repair service.',
    sourceBuilding: {
      index: 2, lx: -82.37, lz: -179.56, rot: 1.57, width: 29.76, depth: 16.75,
      height: 11.7, archetype: 'parking_garage', sourceName: null, portalOffset: 1.65,
    },
    room: { width: 34, depth: 26, height: 6.4, origin: { x: 6480, z: VENUE_ORIGIN_Z } },
    portalRadius: 4.6,
    theme: {
      floor: '#6f7678', floorPreset: 'concrete', wall: '#d4d0c4', wallLower: '#3e4d49',
      ceiling: '#343d3d', trim: '#c8a13c', trimPreset: 'paintedMetal', wood: '#8c603f',
      fabric: '#2e6d70', accent: '#f2b233', metal: '#aab3b9', metalPreset: 'brushedSteel',
      glass: '#a7d1dc', glow: '#ffb347', carpet: '#2c3b3d',
      lighting: { practicalDay: 0.5, practicalNight: 1.02, emissiveDay: 0.5, emissiveNight: 1.28 },
    },
    zones: [
      zone('bay1', -7.5, -1.8, 4.8),
      zone('bay2', 8.5, -5.2, 4.5),
      zone('serviceDesk', -13.0, -9.0, 4.2),
      zone('tireRack', 14.5, 3.4, 4.6),
      zone('workbench', -14.8, 3.2, 4.6),
      zone('center', 0, 3.0, 4.8),
      zone('entry', 0, 10.5, 4.0),
    ],
    lights: [
      light('bay1', -8.0, -2.0, 4.7, 0xe6f2ff, 36, 24),
      light('bay2', 8.6, -5.2, 4.7, 0xe6f2ff, 32, 22),
      light('center', 0, 3.5, 5.4, 0xfff1dd, 26, 22),
      light('service-desk', -13.0, -9.5, 3.3, 0xffd9a6, 22, 16),
      light('tire-rack', 14.0, 3.4, 3.8, 0xfff0d8, 20, 16),
      light('entry', 0, 11.4, 4.2, 0xdfeeff, 22, 17),
    ],
    interactions: [
      interaction('garage-repair', 'repair', -4.3, -2.0, 2.8, {
        label: 'Full repair & detail', npcId: 'garage-mechanic',
      }),
      interaction('garage-diagnostics', 'inspect', -13.2, -7.8, 2.5, {
        label: 'Ask for a vehicle inspection', npcId: 'garage-manager',
      }),
    ],
    npcs: [
      npc('garage-manager', 'Mara Voss', 'Service manager', -13.2, -10.75, 0, {
        interactId: 'garage-diagnostics', idle: 'serve',
        style: { jacket: 0x2d4c63, shirt: 0xf0ede3, pants: 0x2a3036, skin: 0xd6a483, hair: 0x7a3b25, accent: 0xf2b233 },
      }),
      npc('garage-mechanic', 'Tank Okafor', 'Lead mechanic', -4.9, -1.0, -Math.PI / 2, {
        interactId: 'garage-repair', idle: 'greet',
        style: { jacket: 0x355f70, shirt: 0xf2a233, pants: 0x2b333c, skin: 0x6f4931, hair: 0x120e0c, accent: 0xffb347 },
      }),
      npc('garage-mechanic-2', 'Nico Reyes', 'Mechanic', 6.1, -4.8, Math.PI / 2, {
        idle: 'inspect',
        style: { jacket: 0x4a5b4d, shirt: 0xe7e1d4, pants: 0x2c3238, skin: 0xb8835f, hair: 0x241914, accent: 0xf2b233 },
      }),
      npc('garage-customer', 'Walt', 'Customer', 4.8, 8.35, Math.PI, {
        idle: 'seated', seated: true, seatHeight: 0.46, ignoreCollision: true,
        style: { jacket: 0x6c5942, shirt: 0xe5dfd2, pants: 0x2a2c30, skin: 0xd0a585, hair: 0x9b9690, accent: 0x8d6a47 },
      }),
    ],
    colliders: [
      collider(-8.0, -2.2, 4.4, 5.8, 'lift-bay-one', 3.4),
      collider(8.6, -5.6, 2.6, 5.4, 'bay-two-car', 1.5),
      collider(-13.2, -9.6, 4.2, 1.4, 'service-desk', 1.1),
      collider(15.9, 3.4, 1.6, 6.8, 'tire-rack', 2.4),
      collider(-15.9, 3.2, 1.6, 6.8, 'workbench', 1.0),
      collider(-12.8, -2.0, 2.4, 1.2, 'tool-chest', 1.2),
      collider(-8.5, -12.0, 4.6, 1.1, 'parts-shelves', 2.2),
      collider(13.8, -10.2, 3.0, 2.2, 'oil-drums', 1.2),
      collider(5.4, 8.4, 3.2, 0.9, 'waiting-bench', 0.9),
    ],
    marquee: { bg: '#28383a', fg: '#f2b233', accent: '#e9eef0', style: 'garage' },
  },

  {
    id: 'coral-arcade',
    name: 'Coral Arcade',
    shortName: 'Coral Arcade',
    category: 'arcade',
    archetype: 'arcade',
    style: 'Neon boardwalk arcade',
    description:
      'A glowing seaside arcade packed with cabinets, pinball, air hockey, claw machines and a neon-prize counter.',
    sourceBuilding: {
      index: 8, lx: -82.37, lz: -105.06, rot: 1.57, width: 18.87, depth: 16.75,
      height: 8.2, archetype: 'boutique_hotel', sourceName: null, portalOffset: 1.65,
    },
    room: { width: 30, depth: 24, height: 5.0, origin: { x: 6550, z: VENUE_ORIGIN_Z } },
    portalRadius: 4.6,
    theme: {
      floor: '#1b1838', floorPreset: 'ceramic', wall: '#211d45', wallLower: '#2d255c',
      ceiling: '#110e26', trim: '#ff4fb0', trimPreset: 'paintedMetal', wood: '#3d2c58',
      fabric: '#5a2c9e', accent: '#34e7ff', metal: '#b9b6d6', metalPreset: 'brushedSteel',
      glass: '#6f5cff', glow: '#34e7ff', carpet: '#241a52',
      lighting: { practicalDay: 0.34, practicalNight: 1.22, emissiveDay: 0.86, emissiveNight: 1.92 },
    },
    zones: [
      zone('backCabinets', -8.3, -9.3, 5.2),
      zone('leftCabinets', -12.8, -2.2, 5.0),
      zone('rightGames', 12.8, -2.5, 5.2),
      zone('airHockey', 8.6, 1.4, 4.0),
      zone('heroCabinet', 4.8, 4.9, 3.0),
      zone('prize', 10.8, -8.8, 4.0),
      zone('party', 10.8, 8.8, 3.4),
      zone('entry', 0, 9.5, 4.0),
    ],
    lights: [
      light('center-neon', 0, 0.2, 4.25, 0xb05cff, 32, 24),
      light('hero-cabinet', 4.8, 4.4, 2.9, 0x2ee6ff, 24, 15),
      light('back-cabinets', -8.3, -8.6, 3.7, 0xff3ea5, 28, 18),
      light('pinball', 12.2, -5.0, 3.3, 0x59ff8a, 20, 14),
      light('prize-counter', 10.8, -8.4, 3.3, 0xffc04d, 24, 15),
      light('entry', 0, 10.2, 3.5, 0x7a8cff, 22, 16),
    ],
    interactions: [
      interaction('arcade-play', 'arcade-play', 4.8, 3.65, 2.6, {
        label: 'Play Neon Drift', cost: 5, productId: 'neon-drift', objectLabel: 'Neon Drift cabinet',
      }),
      interaction('arcade-prizes', 'arcade-prizes', 10.8, -6.9, 2.5, {
        label: 'Ask about prize tickets', npcId: 'arcade-attendant',
      }),
    ],
    npcs: [
      npc('arcade-attendant', 'Jules Park', 'Arcade attendant', 10.8, -9.95, 0, {
        interactId: 'arcade-prizes', idle: 'serve',
        style: { jacket: 0x5d3bb5, shirt: 0x34e7ff, pants: 0x1e2038, skin: 0xc99370, hair: 0x191520, accent: 0xff4fb0 },
      }),
      npc('arcade-champion', 'Theo', 'Neon Drift regular', 4.25, 4.15, 0.18, {
        idle: 'play',
        style: { jacket: 0xe6594c, shirt: 0xf4eadc, pants: 0x282b44, skin: 0x8a5a3c, hair: 0x16121a, accent: 0x34e7ff },
      }),
      npc('arcade-player-1', 'Bea', 'Player', -11.9, -3.0, -Math.PI / 2, {
        idle: 'play',
        style: { jacket: 0x25b6a6, shirt: 0xf1e9dd, pants: 0x252840, skin: 0xdea987, hair: 0x45281b, accent: 0xff4fb0 },
      }),
      npc('arcade-player-2', 'Kai', 'Player', -11.9, 0.4, -Math.PI / 2, {
        idle: 'play',
        style: { jacket: 0xf2a134, shirt: 0x23233a, pants: 0x22243a, skin: 0x9f6d4b, hair: 0x161219, accent: 0x34e7ff },
      }),
      npc('arcade-party-1', 'Suki', 'Party guest', 10.8, 10.05, Math.PI, {
        idle: 'seated', seated: true, seatHeight: 0.46, ignoreCollision: true,
        style: { jacket: 0xd84b91, shirt: 0xf6e2dc, pants: 0x23243c, skin: 0xe2af8e, hair: 0x2e1c25, accent: 0xff4fb0 },
      }),
      npc('arcade-party-2', 'Drew', 'Party guest', 10.8, 7.55, 0, {
        idle: 'seated', seated: true, seatHeight: 0.46, ignoreCollision: true,
        style: { jacket: 0x3e7bd6, shirt: 0xe6e8f2, pants: 0x1e2033, skin: 0xb27c5b, hair: 0x191513, accent: 0x34e7ff },
      }),
    ],
    colliders: [
      collider(-8.3, -9.9, 9.2, 1.4, 'back-cabinet-row', 2.1),
      collider(-13.85, -2.2, 1.5, 8.8, 'left-cabinet-row', 2.1),
      collider(13.8, -3.7, 1.6, 3.8, 'pinball-row', 2.0),
      collider(8.6, 1.4, 2.4, 4.2, 'air-hockey-table', 0.95),
      collider(4.8, 5.2, 1.2, 1.0, 'neon-drift-cabinet', 2.1),
      collider(10.8, -8.7, 5.0, 1.4, 'prize-counter', 1.1),
      collider(13.8, 3.0, 1.6, 1.7, 'claw-machine', 2.1),
      collider(10.8, 8.8, 4.4, 2.0, 'party-table', 0.85),
      collider(10.8, -11.1, 5.0, 0.8, 'prize-shelves', 2.2),
    ],
    marquee: { bg: '#1a153d', fg: '#34e7ff', accent: '#ff4fb0', style: 'arcade' },
  },
];

/** Resolve the source-building data into world-space facade + portal coordinates. */
export function resolveVenue(def) {
  const src = def.sourceBuilding;
  const bx = src.lx + VICE.ox;
  const bz = src.lz + VICE.oz;
  const halfDepth = src.depth / 2;
  const nx = Math.sin(src.rot);
  const nz = Math.cos(src.rot);
  const facade = { x: bx + nx * halfDepth, z: bz + nz * halfDepth };
  const portal = {
    x: bx + nx * (halfDepth + src.portalOffset),
    z: bz + nz * (halfDepth + src.portalOffset),
    heading: src.rot,
  };
  const origin = def.room.origin;
  const halfW = def.room.width / 2;
  const halfD = def.room.depth / 2;
  const localExit = { x: 0, z: halfD - 1.4 };
  const localSpawn = { x: 0, z: halfD - 3.2, heading: Math.PI };
  return {
    ...def,
    worldCenter: { x: bx, z: bz },
    facade,
    portal,
    halfWidth: halfW,
    halfDepth: halfD,
    spawn: {
      x: origin.x + localSpawn.x, y: FLOOR_Y, z: origin.z + localSpawn.z, heading: localSpawn.heading,
    },
    exit: {
      x: origin.x + localExit.x, y: FLOOR_Y, z: origin.z + localExit.z,
    },
    localSpawn,
    localExit,
  };
}

export const VENUES = DEFINITIONS.map(resolveVenue);
export const VENUE_BY_ID = new Map(VENUES.map((venue) => [venue.id, venue]));

/** Flat lookup of every venue interaction (ids are globally unique). */
export const VENUE_INTERACTIONS = new Map(
  VENUES.flatMap((venue) =>
    venue.interactions.map((item) => [
      item.id,
      { ...item, venueId: venue.id, venueName: venue.name },
    ]),
  ),
);

export function getVenue(id) {
  return VENUE_BY_ID.get(id) ?? null;
}

export function getVenueInteraction(id) {
  return VENUE_INTERACTIONS.get(id) ?? null;
}

export function getProduct(id) {
  return PRODUCTS[id] ?? null;
}

/** World-space helper for placing a local room point back in Vice Coast. */
export function localToWorld(venue, localX, localZ) {
  return { x: venue.room.origin.x + localX, z: venue.room.origin.z + localZ };
}

/** Local-space helper for mapping a world position into a hidden interior room. */
export function worldToLocal(venue, worldX, worldZ) {
  return { x: worldX - venue.room.origin.x, z: worldZ - venue.room.origin.z };
}

export function venueSummary() {
  return VENUES.map((venue) => ({
    id: venue.id,
    name: venue.name,
    category: venue.category,
    zoneCount: venue.zones.length,
    npcCount: venue.npcs.length,
    interactionCount: venue.interactions.length,
    colliderCount: venue.colliders.length,
  }));
}

export { collider, zone, light, interaction, npc };
