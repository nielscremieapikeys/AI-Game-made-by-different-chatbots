// Recovered from archive/Bayside Island Garage Edition.html (production bundle). Edit freely: this is now the source of truth.
import { VICE, VICE_LAND, onViceBeach, viceHeight, viceShore } from '../world/viceLayout.js';
import { Ex, Tx, a5, i5, t5, wx } from '../audio/audioEngine.js';
import { f7 } from '../world/layout.js';
import { islandRelief, urbanFlatMask } from '../world/terrain/shape.js';
var hT = {
  timer: `<circle cx="12" cy="13" r="8"/><path d="M12 13l3-4M9 2h6M12 2v3"/>`,
  calc: `<rect x="5" y="2.5" width="14" height="19" rx="2.5"/><path d="M8 6.5h8M8.5 11.5h.1M12 11.5h.1M15.5 11.5h.1M8.5 15h.1M12 15h.1M15.5 15h.1M8.5 18.3h.1M12 18.3h.1M15.5 18.3h.1"/>`,
  camera: `<path d="M3 8h4l2-3h6l2 3h4v11H3z"/><circle cx="12" cy="13" r="3.6"/>`,
  help: `<path d="M8.5 9a3.5 3.5 0 1 1 5 3.200c-1 .5-1.500 1.2-1.500 2.3M12 18.5h.1"/>`,
  map: `<path d="M3 6l6-2.5 6 2.5 6-2.5v14.500l-6 2.500-6-2.500-6 2.500zM9 3.500v14.500M15 6v14.500"/>`,
  car: `<path d="M4 16v-4l2.5-5h11l2.5 5v4zM4 12h16M7 16v2.500M17 16v2.500M7.500 14h.1M16.500 14h.1"/>`,
  photos: `<rect x="3" y="4" width="18" height="16" rx="3"/><circle cx="8.5" cy="9.5" r="1.8"/><path d="M4 18l5.500-5 4 3.500 3-2.500 4 4"/>`,
  stats: `<path d="M4 20V11M10 20V4M16 20v-7M22 20H2"/>`,
  trophy: `<path d="M7 3h10v6a5 5 0 0 1-10 0zM7 5H4c0 3 1 4.500 3.200 5M17 5h3c0 3-1 4.500-3.200 5M12 14v4M8 21h8M10 18h4"/>`,
  taxi: `<path d="M4 17v-4l2.500-5h11l2.500 5v4zM4 13h16M10 8V5h4v3M7 17v2M17 17v2"/>`,
  gear: `<circle cx="12" cy="12" r="3.200"/><path d="M12 2.500v3M12 18.500v3M2.500 12h3M18.500 12h3M5.300 5.300l2.100 2.100M16.600 16.600l2.100 2.100M5.300 18.700l2.100-2.100M16.600 7.400l2.100-2.100"/>`,
  version: `<path d="M19.500 9A8 8 0 0 0 5 8M4.500 15A8 8 0 0 0 19 16M5 3.500V8h4.500M19 20.500V16h-4.500"/>`,
  bag: `<path d="M5 8h14l-1 13H6zM8.500 10V7a3.500 3.500 0 0 1 7 0v3"/>`,
  wallet: `<rect x="3" y="6" width="18" height="14" rx="3"/><path d="M5 6l10-3 1.500 3M15 13h6"/>`,
  calendar: `<rect x="3.500" y="5" width="17" height="16" rx="2.500"/><path d="M3.500 10h17M8 2.500v4M16 2.500v4"/>`,
  notes: `<path d="M6 3h12v18H6zM9 8h6M9 12h6M9 16h3.500"/>`,
  lights: `<path d="M10 6c-5 0-7 3-7 6s2 6 7 6zM14 8h7M14 12h7M14 16h7"/>`,
  horn: `<path d="M4 10v4h3l8 5V5l-8 5zM18 9c1.500 1.700 1.500 4.300 0 6"/>`,
  summon: `<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="2.200"/><path d="M3.500 10.500h6.300M14.200 10.500h6.300M12 14.200V21"/>`,
  park: `<rect x="4" y="4" width="16" height="16" rx="4"/><path d="M9.500 17V7h3.200a3 3 0 0 1 0 6H9.500"/>`,
  pin: `<path d="M12 21s-6.500-6.500-6.500-11.500a6.500 6.500 0 0 1 13 0C18.500 14.500 12 21 12 21z"/><circle cx="12" cy="9.500" r="2"/>`,
  search: `<circle cx="10.500" cy="10.500" r="6.500"/><path d="M15.500 15.500L21 21"/>`,
  back: `<path d="M15 4l-8 8 8 8"/>`,
  close: `<path d="M5 5l14 14M19 5L5 19"/>`,
  menu: `<path d="M4 7h16M4 12h16M4 17h16"/>`,
  locate: `<path d="M20 4L4 11l7 2 2 7z"/>`,
  play: `<path d="M7 4l13 8-13 8z"/>`,
  pause: `<path d="M8 5v14M16 5v14"/>`,
  prev: `<path d="M18 5L8 12l10 7zM6 5v14"/>`,
  next: `<path d="M6 5l10 7-10 7zM18 5v14"/>`,
  doorL: `<path d="M16 3H9a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h7zM10 11v3M7 8L3 11"/>`,
  doorR: `<path d="M8 3h7a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H8zM14 11v3M17 8l4 3"/>`,
  trunk: `<path d="M3 17v-3l3-1 3-4h7l4 5v3zM3 14l-1-6M2 8l7-2M7 17v2M17 17v2"/>`,
  trash: `<path d="M4 7h16M9 7V4h6v3M6.500 7l1 14h9l1-14"/>`,
};
export var gT = (e, t = 24) =>
  `<svg width="${t}" height="${t}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${hT[e] ?? ``}</svg>`;
var _T = Math.PI / 2;
export function vT(e) {
  let t = t5(e - _T),
    n = Math.exp(-((t / 0.6) ** 2)),
    r = a5(Math.cos(e) * 3.1 + 5, Math.sin(e) * 3.1 + 5, 4) * 230,
    i = 130 * Math.exp(-((t / 0.28) ** 2));
  return 1430 + r * (1 - n) - i + Math.sin(e * 38) * 6;
}
const islandShore = (e, t) => vT(Math.atan2(t, e)) - Math.hypot(e, t);
/** Signed distance to the nearest shore of either landmass (positive on land). */
export function yT(e, t) {
  return Math.max(islandShore(e, t), viceShore(e, t));
}
export function bT(e, t) {
  if (viceShore(e, t) > islandShore(e, t)) return onViceBeach(e, t) ? 1 : 0;
  return 1 - Ex(0.42, 0.62, Math.abs(t5(Math.atan2(t, e) - _T)));
}
export function xT(e, t) {
  if (viceShore(e, t) > islandShore(e, t)) return viceHeight(e, t);
  let n = yT(e, t),
    r = bT(e, t);
  if (n <= 0) return Math.max(-22, n * Tx(0.2, 0.045, r));
  let i = 3 * wx(n / 65, 0, 1) ** 1.15,
    a = Tx(wx(n / 18, 0, 1) * 7 + wx((n - 18) / 200, 0, 1) * 4, i, r);
  a += a5(e * 0.0042, t * 0.0042, 4) * 11 * Ex(60, 260, n);
  let o = 0;
  for (let n of f7) {
    let r = ((e - n.x) ** 2 + (t - n.z) ** 2) / (n.r * n.r * 0.5);
    r < 9 && (o += n.h * Math.exp(-r));
  }
  (o > 0 && (a += o * (1 + i5(e * 0.011, t * 0.011) * 0.14) * Ex(40, 320, n)),
    (a += islandRelief(e, t, n, r, urbanFlatMask(e, t, n))),
    (a = Math.max(a, Math.min(1.5, n * 0.05))));
  let s = Math.max(Math.abs(e) - 460, 0),
    c = Math.max(905 - t, 0),
    l = (1 - Ex(0, 150, Math.hypot(s, c))) * Ex(42, 64, n);
  return Tx(a, 3, l);
}
export function ST(e, t, n, r, i = 2.2) {
  let a = 1 / 0,
    o = -1 / 0,
    s = 1 / 0,
    c = -1 / 0;
  for (let [t, n] of e) ((a = Math.min(a, t)), (o = Math.max(o, t)), (s = Math.min(s, n)), (c = Math.max(c, n)));
  let l = Math.min(i, r.w / Math.max(60, o - a), r.h / Math.max(60, c - s));
  return { scale: l, cx: (a + o) / 2 - (r.x + r.w / 2 - t / 2) / l, cz: (s + c) / 2 - (r.y + r.h / 2 - n / 2) / l };
}
export function drawIslandMap(e, t, n, r, i, a) {
  let o = (e) => t / 2 + (e - i.cx) * i.scale,
    s = (e) => n / 2 + (e - i.cz) * i.scale;
  ((e.fillStyle = `#0c1118`), e.fillRect(0, 0, t, n), (e.fillStyle = `#1c1e22`), e.beginPath());
  for (let t = 0; t <= 360; t++) {
    let n = (t / 360) * Math.PI * 2,
      r = vT(n);
    e.lineTo(o(Math.cos(n) * r), s(Math.sin(n) * r));
  }
  e.fill();
  e.fillRect(o(VICE.ox + VICE_LAND.x0), s(VICE.oz + VICE_LAND.z0), (VICE_LAND.x1 - VICE_LAND.x0) * i.scale, (VICE_LAND.z1 - VICE_LAND.z0) * i.scale);
  e.lineCap = e.lineJoin = `round`;
  let c = (t) => {
    (e.beginPath(), t.forEach(([t, n], r) => (r ? e.lineTo(o(t), s(n)) : e.moveTo(o(t), s(n)))), e.stroke());
  };
  ((e.strokeStyle = `#4a4e55`), (e.lineWidth = Math.max(1.5, 11 * i.scale)));
  for (let e of r.roads) c(e.points.map((e) => [e.x, e.z]));
  a.path &&
    a.path.length > 1 &&
    ((e.strokeStyle = `rgba(0,0,0,0.5)`),
    (e.lineWidth = 8),
    c(a.path),
    (e.strokeStyle = a.pathColor ?? `#ffffff`),
    (e.lineWidth = 5),
    c(a.path));
  for (let t of a.pins ?? []) {
    let n = o(t.x),
      r = s(t.z);
    if (
      ((e.fillStyle = `#ffffff`),
      e.beginPath(),
      e.arc(n, r - 14, 8, Math.PI * 0.82, Math.PI * 2.18),
      e.lineTo(n, r),
      e.fill(),
      (e.fillStyle = `#17181b`),
      e.beginPath(),
      e.arc(n, r - 14, 3, 0, Math.PI * 2),
      e.fill(),
      t.label)
    ) {
      e.font = `600 12px system-ui, sans-serif`;
      let i = e.measureText(t.label).width + 18;
      ((e.fillStyle = `rgba(20,21,24,0.92)`),
        e.beginPath(),
        e.roundRect(n - i / 2, r - 48, i, 22, 7),
        e.fill(),
        (e.fillStyle = `#ffffff`),
        (e.textAlign = `center`),
        e.fillText(t.label, n, r - 33));
    }
  }
  for (let t of a.cars ?? [])
    (e.save(),
      e.translate(o(t.x), s(t.z)),
      e.rotate(Math.atan2(Math.cos(t.heading), Math.sin(t.heading))),
      (e.fillStyle = t.color),
      e.beginPath(),
      e.roundRect(-13, -7, 26, 14, 6),
      e.fill(),
      (e.fillStyle = `#10151c`),
      e.fillRect(-6, -5, 11, 10),
      e.restore());
  a.me &&
    ((e.fillStyle = `rgba(47,134,255,0.25)`),
    e.beginPath(),
    e.arc(o(a.me.x), s(a.me.z), 17, 0, Math.PI * 2),
    e.fill(),
    (e.fillStyle = `#ffffff`),
    e.beginPath(),
    e.arc(o(a.me.x), s(a.me.z), 8, 0, Math.PI * 2),
    e.fill(),
    (e.fillStyle = `#2f86ff`),
    e.beginPath(),
    e.arc(o(a.me.x), s(a.me.z), 5.5, 0, Math.PI * 2),
    e.fill());
}
export function makeCanvas(e, t) {
  let n = document.createElement(`canvas`);
  ((n.width = e * 2), (n.height = t * 2), (n.className = `mapcanvas`));
  let r = n.getContext(`2d`);
  return (r.scale(2, 2), { el: n, g: r, w: e, h: t });
}
export var TT = [
  { id: `sprint`, name: `0-100`, icon: `timer`, color: `#ff9f2e,#e86a0c` },
  { id: `calc`, name: `Calculator`, icon: `calc`, color: `#6d737c,#373b42` },
  { id: `camera`, name: `Camera`, icon: `camera`, color: `#4a5568,#1d222c` },
  { id: `help`, name: `Help`, icon: `help`, color: `#2ec5ff,#1668e3` },
  { id: `map`, name: `Map`, icon: `map`, color: `#57d18a,#1d8f6a` },
  { id: `car`, name: `My Car`, icon: `car`, color: `#6fb2ff,#2f6fd6` },
  { id: `photos`, name: `Photos`, icon: `photos`, color: `#ff7aa8,#9a5cf0` },
  { id: `stats`, name: `Stats`, icon: `stats`, color: `#f25f5c,#a4243b` },
  { id: `rewards`, name: `Rewards`, icon: `trophy`, color: `#ffd23f,#e09000` },
  { id: `ride`, name: `Robotaxi`, icon: `taxi`, color: `#24262b,#07080a` },
  { id: `settings`, name: `Settings`, icon: `gear`, color: `#aab2bc,#5f6873` },
  { id: `version`, name: `Version`, icon: `version`, color: `#5b8def,#2c4fb8` },
];
export var ET = [
  { id: `dealer`, name: `Dealership`, icon: `bag`, color: `#2aa7ff,#0565d8` },
  { id: `wallet`, name: `Wallet`, icon: `wallet`, color: `#343a46,#12151b` },
  { id: `calendar`, name: `Calendar`, icon: `calendar`, color: `#ff6b61,#d32f2f` },
  { id: `notes`, name: `Notes`, icon: `notes`, color: `#ffe066,#e0a800` },
];
export var eE = (e) => e.replace(/[&<>"]/g, (e) => ({ '&': `&amp;`, '<': `&lt;`, '>': `&gt;`, '"': `&quot;` })[e]);
export var tE = (e) => `${String(e.getHours()).padStart(2, `0`)}:${String(e.getMinutes()).padStart(2, `0`)}`;
export var nE = (e, t = !0) =>
  `<button class="tile" data-a="open" data-v="${e.id}"><i style="background:linear-gradient(160deg,${e.color})"${e.id === `ride` ? ` class="gold"` : ``}>${gT(e.icon, 30)}</i>${t ? `<span>${e.name}</span>` : ``}</button>`;
