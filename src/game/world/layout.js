// Recovered from archive/Bayside Island Garage Edition.html (production bundle). Edit freely: this is now the source of truth.
import { e7 } from '../garage/parts.js';
import { VEHICLES } from '../vehicles/catalog.js';
import { VICE_DISCOVERIES, VICE_JUNCTIONS, VICE_ROADS, viceShore } from './viceLayout.js';
import { createVenueProgress } from '../interiors/venueRuntime.js';
export var a7 = 5600; // world edge length (m); covers the island and Vice Coast

export var o7 = { x0: -420, x1: 420, z0: 1209, z1: 1235 };
var s7 = [-240, -80, 80, 240];
var c7 = [960, 1080, 1200];
var l7 = (function () {
  let e = [],
    t = [],
    n = (t, n, r, i) => e.push({ id: t, name: n, points: [r, i], sidewalk: !0, startHeight: 3, endHeight: 3 }),
    r = { 960: `Upper Street`, 1080: `Harbor Street`, 1200: `Marine Drive` };
  for (let e of c7) {
    let t = e === 1200 ? [-420, ...s7, 420] : [...s7];
    for (let i = 0; i < t.length - 1; i++) {
      let a = t[i],
        o = t[i + 1],
        s = s7.includes(a) ? a + 9 : a,
        c = s7.includes(o) ? o - 9 : o;
      n(`h${e}_${i}`, r[e], [s, e], [c, e]);
    }
  }
  for (let e of s7)
    for (let t = 0; t < c7.length - 1; t++) n(`v${e}_${t}`, `Quay Cross Street`, [e, c7[t] + 9], [e, c7[t + 1] - 9]);
  for (let e of s7)
    for (let n of c7)
      t.push({
        x: e,
        z: n,
        open: { n: n > 960 || e === -80, s: n < 1200, e: n === 1200 || e < 240, w: n === 1200 || e > -240 },
      });
  return { roads: e, junctions: t };
})();
export var ROAD_GRID_NODES = [...l7.junctions, ...VICE_JUNCTIONS];
export var d7 = [
  ...l7.roads,
  ...VICE_ROADS,
  {
    // the ring is split at the East Shore junction where the Vice Causeway starts
    id: `ring_a`,
    name: `Island Ring Road`,
    sidewalk: !1,
    startHeight: 3,
    endHeight: 3,
    points: [
      [-420, 1200],
      [-480, 1200],
      [-600, 1140],
      [-760, 980],
      [-930, 700],
      [-1060, 350],
      [-1120, -100],
      [-1e3, -550],
      [-700, -880],
      [-300, -1060],
      [200, -1100],
      [650, -950],
      [960, -600],
      [1105, -230],
      [1110, -160],
      [1110, -109],
    ],
  },
  {
    id: `ring_b`,
    name: `Island Ring Road`,
    sidewalk: !1,
    startHeight: 3,
    endHeight: 3,
    points: [
      [1110, -91],
      [1110, -40],
      [1105, 60],
      [1080, 350],
      [900, 720],
      [700, 1020],
      [560, 1160],
      [480, 1200],
      [420, 1200],
    ],
  },
  {
    id: `hill`,
    name: `Hillside Climb`,
    sidewalk: !1,
    startHeight: 3,
    points: [
      [-80, 951],
      [-82, 900],
      [-120, 800],
      [-260, 640],
      [-330, 420],
      [-300, 200],
      [-420, 20],
      [-440, -180],
      [-330, -300],
      [-360, -480],
      [-480, -530],
      [-540, -450],
    ],
  },
];
export var f7 = [
  { x: -520, z: -430, h: 88, r: 360 },
  { x: -120, z: -720, h: 55, r: 300 },
  { x: 320, z: -350, h: 42, r: 330 },
  { x: -820, z: 260, h: 36, r: 260 },
  { x: 660, z: 80, h: 24, r: 300 },
];
export var p7 = { x: 160, z: 1128, width: 44, depth: 36, height: 8, doorX: -1, doorWidth: 11, doorHeight: 4.8 };
var m7 = { x: -40, z: 1203, heading: Math.PI / 2 };
export var h7 = [
  { id: `pier`, name: `Bayside Pier`, x: -200, z: 1240, radius: 18, reward: 1500 },
  { id: `viewpoint`, name: `Hillside Viewpoint`, x: -540, z: -450, radius: 30, reward: 3e3 },
  { id: `northcape`, name: `North Cape`, x: 200, z: -1100, radius: 40, reward: 2500 },
  { id: `eastroad`, name: `East Shore`, x: 1110, z: -100, radius: 40, reward: 2500 },
  ...VICE_DISCOVERIES,
  { id: `westroad`, name: `West Cliffs`, x: -1120, z: -100, radius: 40, reward: 2500 },
];
export function g7(e, t) {
  if (viceShore(e, t) > -20 && e > 1400) return `Vice Coast`;
  return t > 880 && Math.abs(e) < 520
    ? t > 1090
      ? `Oceanfront`
      : `Central District`
    : e > 600 && t > -500 && t < 600
      ? `East Port`
      : e < -600 && t > 500
        ? `Old Quay`
        : t < -100 || e < -200
          ? `Hillside`
          : `Island Interior`;
}
export function _7(e, t) {
  return {
    uid: e,
    modelId: t,
    ownedParts: [],
    setup: { paint: VEHICLES.find((e) => e.id === t).defaultPaint, finish: `metallic`, parts: { ...e7 }, condition: 1 },
  };
}
export function createSave() {
  return {
    version: 2,
    money: 65e3,
    cars: [_7(`car-1`, `marlin`), _7(`car-2`, `pico`)],
    activeCar: `car-1`,
    capacity: 3,
    discovered: [],
    deliveries: 0,
    time: 16.4,
    carPose: { x: m7.x, y: 3.1, z: m7.z, heading: m7.heading },
    footPose: null,
    settings: {
      quality: `high`,
      godRays: `high`,
      volume: 0.6,
      dayMinutes: 24,
      camera: 1,
      profile: `standard`,
      traffic: `normal`,
      wallpaper: `dark`,
      weather: `clear`,
      weatherQuality: `auto`,
    },
    history: [],
    stats: { rides: 0, fares: 0, earned: 0, stars: 0, done: [] },
    ledger: [],
    odometer: 0,
    topSpeed: 0,
    sprints: {},
    notes: ``,
    venueState: createVenueProgress(),
  };
}
