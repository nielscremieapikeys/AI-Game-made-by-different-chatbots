// Recovered from archive/Bayside Island Garage Edition.html (production bundle). Edit freely: this is now the source of truth.
import { normalizeWeatherSetting } from '../weather/weatherTypes.js';
import { WEATHER_QUALITY_SETTINGS } from '../weather/weatherQuality.js';
import { Vector3 } from 'three';
import { E5, e7 } from '../garage/parts.js';
import { VEHICLES } from '../vehicles/catalog.js';
import { _7, createSave } from '../world/layout.js';
import { normalizeVenueProgress } from '../interiors/venueRuntime.js';
var y7 = (e, t, n = -1 / 0, r = 1 / 0) =>
  typeof e == `number` && Number.isFinite(e) ? Math.min(r, Math.max(n, e)) : t;
var b7 = (e) => (e && typeof e == `object` ? e : {});
function x7(e, t) {
  let n = b7(e);
  return [n.x, n.y, n.z, n.heading].every((e) => typeof e == `number` && Number.isFinite(e))
    ? { x: y7(n.x, 0, -2750, 2750), y: y7(n.y, 3, -2, 300), z: y7(n.z, 0, -2750, 2750), heading: y7(n.heading, 0) }
    : { ...t };
}
export function validateSave(e) {
  let t = b7(e);
  if (t.version !== 1 && t.version !== 2) return { ok: !1, reason: `unsupported version ${String(t.version)}` };
  if (typeof t.money != `number` || !Number.isInteger(t.money) || t.money < 0)
    return { ok: !1, reason: `invalid money` };
  if (!Array.isArray(t.cars) || t.cars.length === 0) return { ok: !1, reason: `no cars` };
  let n = [];
  for (let e of t.cars) {
    let t = b7(e);
    if (typeof t.uid != `string` || !VEHICLES.some((e) => e.id === t.modelId))
      return { ok: !1, reason: `unknown vehicle ${String(t.modelId)}` };
    if (n.some((e) => e.uid === t.uid)) return { ok: !1, reason: `duplicate vehicle id` };
    let r = _7(t.uid, t.modelId),
      i = b7(t.setup),
      a = b7(i.parts);
    for (let e of Object.keys(e7)) typeof a[e] == `string` && (r.setup.parts[e] = a[e]);
    (typeof i.paint == `string` && /^#[0-9a-f]{6}$/i.test(i.paint) && (r.setup.paint = i.paint),
      E5.includes(i.finish) && (r.setup.finish = i.finish),
      (r.setup.condition = y7(i.condition, 1, 0.1, 1)),
      (r.ownedParts = Array.isArray(t.ownedParts) ? t.ownedParts.filter((e) => typeof e == `string`) : []),
      n.push(r));
  }
  let r = createSave(),
    i = b7(t.settings),
    a = b7(t.stats),
    o = (e) => Math.round(y7(e, 0, 0)),
    s = [`summon`, `autopilot`, `park`, `robotaxi`, `fare`],
    c = (Array.isArray(t.history) ? t.history : [])
      .map(b7)
      .filter((e) => s.includes(e.kind) && typeof e.from == `string` && typeof e.to == `string`)
      .slice(0, 30)
      .map((e) => ({
        kind: e.kind,
        from: e.from,
        to: e.to,
        metres: y7(e.metres, 0, 0),
        seconds: y7(e.seconds, 0, 0),
        money: y7(e.money, 0),
        stars: y7(e.stars, 0, 0, 5),
        at: y7(e.at, 0),
      }));
  return {
    ok: !0,
    data: {
      version: 2,
      money: t.money,
      cars: n,
      activeCar: n.some((e) => e.uid === t.activeCar) ? t.activeCar : n[0].uid,
      capacity: Math.round(y7(t.capacity, 3, Math.min(6, Math.max(3, n.length)), 6)),
      discovered: Array.isArray(t.discovered) ? [...new Set(t.discovered.filter((e) => typeof e == `string`))] : [],
      deliveries: Math.round(y7(t.deliveries, 0, 0)),
      time: y7(t.time, r.time, 0, 24),
      carPose: x7(t.carPose, r.carPose),
      footPose: t.footPose ? x7(t.footPose, r.carPose) : null,
      settings: {
        quality: [`low`, `medium`, `high`].includes(i.quality) ? i.quality : r.settings.quality,
        godRays: [`off`, `low`, `high`].includes(i.godRays) ? i.godRays : r.settings.godRays,
        volume: y7(i.volume, r.settings.volume, 0, 1),
        dayMinutes: y7(i.dayMinutes, r.settings.dayMinutes, 0, 240),
        camera: Math.round(y7(i.camera, r.settings.camera, 0, 3)),
        profile: [`chill`, `standard`, `brisk`].includes(i.profile) ? i.profile : `standard`,
        traffic: [`off`, `light`, `normal`].includes(i.traffic) ? i.traffic : `normal`,
        wallpaper: i.wallpaper === `light` ? `light` : `dark`,
        weather: normalizeWeatherSetting(i.weather),
        weatherQuality: WEATHER_QUALITY_SETTINGS.includes(i.weatherQuality) ? i.weatherQuality : `auto`,
      },
      history: c,
      ledger: (Array.isArray(t.ledger) ? t.ledger : [])
        .map(b7)
        .filter((e) => typeof e.label == `string`)
        .slice(0, 40)
        .map((e) => ({ label: e.label, amount: y7(e.amount, 0), at: y7(e.at, 0) })),
      odometer: y7(t.odometer, 0, 0),
      topSpeed: y7(t.topSpeed, 0, 0, 150),
      sprints: Object.fromEntries(Object.entries(b7(t.sprints)).filter((e) => typeof e[1] == `number` && e[1] > 0)),
      notes: typeof t.notes == `string` ? t.notes.slice(0, 2e3) : ``,
      venueState: normalizeVenueProgress(t.venueState),
      stats: {
        rides: o(a.rides),
        fares: o(a.fares),
        earned: o(a.earned),
        stars: y7(a.stars, 0, 0),
        done: Array.isArray(a.done) ? a.done.filter((e) => typeof e == `string`) : [],
      },
    },
  };
}
var C7 = new Vector3();
export function w7(e, t, n, r, i, a) {
  let o = (2 * Math.PI * i) / 4,
    s = Math.max(a - 2 * i, 0),
    c = Math.PI / 4;
  (C7.copy(t), (C7[r] = 0), C7.normalize());
  let l = (0.5 * o) / (o + s),
    u = 1 - C7.angleTo(e) / c;
  return Math.sign(C7[n]) === 1 ? u * l : s / (o + s) + l + l * (1 - u);
}
