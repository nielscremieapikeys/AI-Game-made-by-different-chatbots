// Recovered from archive/Bayside Island Garage Edition.html (production bundle). Edit freely: this is now the source of truth.
import { VICE_PLACES } from '../world/viceLayout.js';
import { CYBERCAB_ROBOTAXI_STOPS, robotaxiRouteTarget } from './cybercabStops.js';
import { g7, p7 } from '../world/layout.js';
import { EC, lw, sw } from '../traffic/laneNetwork.js';
import { RoutePath, gw, hw, mw, planDrive } from '../traffic/driverModel.js';
import { Sw } from '../traffic/trafficSim.js';
export var Autopilot = class {
  route = null;
  s = 0;
  state = sw();
  last = { speed: 0, reason: `Off`, blocker: null, light: null };
  error = 0;
  arrived = !1;
  engage(e) {
    ((this.route = e), (this.s = 0), (this.state = sw()), (this.arrived = !1));
  }
  disengage(e) {
    ((this.route = null),
      (this.state = sw()),
      (this.last = { speed: 0, reason: `Off`, blocker: null, light: null }),
      e.release(`player`));
  }
  get remaining() {
    return this.route ? Math.max(0, this.route.length - this.s) : 0;
  }
  drive(e, t, n, r, i, a) {
    let o = this.route,
      { x: s, z: c } = t.position;
    this.s = o.project(s, c, this.s, 2, 8);
    let l = o.at(this.s + 0.2).dir,
      u = o.gearChange(this.s);
    u < o.length && u - this.s < 1 && Math.abs(t.speed) < 0.5 && ((this.s = u + 0.2), (l = o.at(this.s).dir));
    let d = t.spec.shape.length / 2;
    this.last = planDrive({
      id: `player`,
      route: o,
      s: this.s,
      speed: Math.abs(t.speed),
      halfLength: d,
      time: n,
      dt: e,
      actors: r,
      reservations: i,
      state: this.state,
      pace: Sw[a],
    });
    let f = lw(o, this.s, this.state.detour);
    this.error = Math.hypot(f.x - s, f.z - c);
    let p = o.length - this.s;
    p < 1.6 && Math.abs(t.speed) < 0.4 && (this.arrived = !0);
    let m = Math.abs(t.speed),
      h = l === 1 ? Math.min(12, Math.max(3.4, 2.4 + m * 0.6)) : 3,
      g = lw(o, this.s + h, this.state.detour),
      _ = Math.max(0, this.s + h - o.length),
      v = g.x + g.tx * g.dir * _,
      y = g.z + g.tz * g.dir * _,
      b = Math.sin(t.heading),
      x = Math.cos(t.heading),
      S = l === 1 ? t.spec.wheelbase / 2 : 0,
      C = v - (s - b * S),
      w = y - (c - x * S),
      T = Math.hypot(C, w) || 1,
      E = ((C * x - w * b) / T) * l,
      D = Math.atan((2 * t.spec.wheelbase * E) / T) * l,
      O = t.spec.maxSteer / (1 + (m / 17) ** 2),
      k = Math.max(-1, Math.min(1, D / O)),
      A = t.speed * l,
      j = this.last.speed;
    this.arrived ? (j = 0) : this.last.reason === `Arriving` && p > 1.2 && j < 1.2 && (j = 1.2);
    let M = 0,
      N = 0;
    if (j < 0.15) A > 0.8 && (N = Math.min(1, 0.3 + A * 0.2));
    else {
      let e = j - A;
      e > 0 ? (M = Math.min(0.75, 0.05 + e * 0.3)) : e < -0.5 && A > 0.9 && (N = Math.min(1, -e * 0.3));
    }
    return { forward: l === 1 ? M : N, back: l === 1 ? N : M, steer: k, handbrake: !1 };
  }
};
var ww = (e, t, n, r, i = !0) => ({ id: e, name: t, x: n, z: r, kind: `curb`, town: i });
var Tw = p7.x + p7.doorX;
var Ew = { id: `carpark`, name: `Garage car park`, x: 117, z: 1101.5, kind: `bay` };
export var PLACES = [
  { id: `garage`, name: `Bayside Garage`, x: Tw, z: 1130, kind: `garage` },
  Ew,
  ww(`pier`, `Bayside Pier`, -200, 1203),
  ww(`gelateria`, `Gelateria Luna`, -216, 1197),
  ww(`boathouse`, `The Boathouse`, -108, 1203),
  ww(`depot`, `Courier depot`, 40, 1203),
  ww(`osteria`, `Osteria Sole`, 48, 1197),
  ww(`surf`, `Surf Supply`, 290, 1197),
  ww(`marina`, `Cafe Marina`, -52, 1083),
  ww(`hotel`, `Grand Hotel`, -160, 1083),
  ww(`plaza`, `Office Plaza`, 20, 963),
  ww(`flats`, `Upper Street flats`, 160, 957),
  ww(`westflats`, `West Court`, -160, 957),
  ww(`houses`, `East Houses`, 180, 1083),
  { id: `viewpoint`, name: `Hillside Viewpoint`, x: -542, z: -452, kind: `end` },
  ww(`northcape`, `North Cape`, 200, -1097, !1),
  ww(`eastshore`, `East Shore`, 1107, -100, !1),
  ww(`westcliffs`, `West Cliffs`, -1118, -100, !1),
  ...VICE_PLACES.map((p) => ww(p.id, p.name, p.x, p.z)),
  ...CYBERCAB_ROBOTAXI_STOPS,
];
var tT = (e, t, n = 1, r) => ({ pts: e, limit: t, dir: n, gate: r });
var nT = { at: [Tw, 1190], watch: [Tw, 1199] };
var rT = (e) => Math.abs(e.x - p7.x) < p7.width / 2 && Math.abs(e.z - p7.z) < p7.depth / 2;
var iT = (e) => e.x > 98 && e.x < 136 && e.z > 1094 && e.z < 1125;
function aT(e, t) {
  if (rT(t)) {
    let n = e.places(150, 1197, 2)[0],
      r = [t.x, t.z];
    return Math.cos(t.heading) < 0
      ? {
          pieces: [
            tT(
              [r, [Tw, Math.max(1136, t.z + 4)], [Tw, 1187], ...EC([Tw, 1187], [0, 1], [169, 1197], [1, 0])],
              2.4,
              -1,
              nT,
            ),
            tT(
              [
                [169, 1197],
                [150, 1197],
              ],
              4,
            ),
          ],
          lane: n.lane,
          s: n.s,
        }
      : {
          pieces: [
            tT(
              [r, [Tw, Math.max(1138, t.z + 4)], [Tw, 1188], ...EC([Tw, 1188], [0, 1], [150, 1197], [-1, 0])],
              3.5,
              1,
              nT,
            ),
          ],
          lane: n.lane,
          s: n.s,
        };
  }
  if (iT(t)) {
    let n = e.places(83, 1104, 2)[0],
      r = [],
      i = [t.x, t.z];
    if (Math.cos(t.heading) < -0.5 && t.z < 1112) {
      let e = t.x + 6;
      (r.push(tT([i, [t.x, 1110], ...EC([t.x, 1110], [0, 1], [e, 1116], [1, 0])], 2.2, -1)), (i = [e, 1116]));
    }
    return (
      r.push(
        tT([i, [95, 1116], ...EC([95, 1116], [-1, 0], [83, 1104], [0, -1], 14, 0.5)], 3.5, 1, {
          at: [91, 1115],
          watch: [83, 1112],
        }),
      ),
      { pieces: r, lane: n.lane, s: n.s }
    );
  }
  let n = (function (e, t, n, r, i) {
    let a = Math.sin(r),
      o = Math.cos(r),
      s = e.places(t, n, i);
    return s.find((e) => e.tx * a + e.tz * o > 0.3) ?? s[0] ?? null;
  })(e, t.x, t.z, t.heading, 14);
  if (!n) return null;
  let r = e.lanes[n.lane],
    i = Math.min(r.len - 0.5, n.s + (n.dist > 0.8 ? 10 : 0.5)),
    a = [];
  if (n.dist > 0.8) {
    let n = e.pointAt(r, i);
    a.push(tT(EC([t.x, t.z], [Math.sin(t.heading), Math.cos(t.heading)], [n.x, n.z], [n.tx, n.tz]), 4));
  }
  return { pieces: a, lane: n.lane, s: i };
}
function oT(e) {
  let t = [];
  e.forEach((e, n) => {
    for (let r = 0; r < e.pts.length; r++) {
      let [i, a] = e.pts[r],
        [o, s] = e.pts[r - 1] ?? [i, a],
        c = r ? Math.max(1, Math.ceil(Math.hypot(i - o, a - s) / 2)) : 1;
      for (let e = 1; e <= c; e++) {
        let r = o + ((i - o) * e) / c,
          l = s + ((a - s) * e) / c,
          u = t[t.length - 1];
        (!u || Math.hypot(r - u.x, l - u.z) > 0.25) && t.push({ x: r, z: l, piece: n });
      }
    }
  });
  let n = e.map(() => []),
    r = 0;
  for (let e = t.length - 1; e >= 0; e--) {
    let i = t[e],
      a = t[e + 1];
    a && (r += Math.hypot(a.x - i.x, a.z - i.z));
    let o = Math.min(1, Math.max(0, (20 - r) / 15)),
      s = t[e - 1] ?? i,
      c = a ?? i,
      l = Math.hypot(c.x - s.x, c.z - s.z) || 1,
      u = 1.5 * o * o * (3 - 2 * o);
    n[i.piece].unshift([i.x - ((c.z - s.z) / l) * u, i.z + ((c.x - s.x) / l) * u]);
  }
  for (let t = e.length - 1; t >= 0; t--) n[t].length ? (e[t] = { ...e[t], pts: n[t] }) : e.splice(t, 1);
}
function sT(e, t) {
  let n = (t, n, r) => {
    let i = e.places(t, n, 3)[0];
    return { goals: [{ lane: i.lane, s: i.s }], tail: () => r, kerb: !1 };
  };
  if (t.kind === `garage`)
    return n(168, 1197, [tT([...EC([168, 1197], [-1, 0], [Tw, 1188], [0, -1]), [Tw, t.z]], 3.5)]);
  if (t.kind === `bay`)
    return n(83, 1122, [
      tT(
        [
          ...EC([83, 1122], [0, -1], [89, 1116], [1, 0]),
          [111, 1116],
          ...EC([111, 1116], [1, 0], [Ew.x, 1110], [0, -1]),
          [Ew.x, Ew.z],
        ],
        2.6,
      ),
    ]);
  const routeTarget = robotaxiRouteTarget(t);
  let r = e.places(routeTarget.x, routeTarget.z, t.kind === `end` ? 6 : 16);
  if (!r.length && t.bayCenter) r = e.places(t.x, t.z, 16);
  if (!r.length) {
    const n = e.places(routeTarget.x, routeTarget.z, 120)[0]
      ?? (t.bayCenter ? e.places(t.x, t.z, 120)[0] : null);
    if (!n) return null;
    r.push(n);
  }
  let i = r.filter((t) => e.lanes[t.lane].via === void 0);
  return (
    !i.length &&
      t.kind === `curb` &&
      (i = e
        .places(t.x, t.z, 60)
        .filter((t) => e.lanes[t.lane].via === void 0)
        .slice(0, 2)),
    {
      goals: (i.length ? i : r).map((n) => ({
        lane: n.lane,
        s: t.kind === `curb` ? Math.max(n.s, Math.min(16, e.lanes[n.lane].len - 1)) : n.s,
      })),
      tail: () => [],
      kerb: t.kind === `curb`,
    }
  );
}
export function cT(e, t, n) {
  let r = aT(e, t),
    i = sT(e, n);
  if (!r || !i) return null;
  let a = e.route(r, i.goals);
  if (!a) return null;
  let o = gw(e, a.lanes, r.s, a.goal.s),
    s = [...r.pieces, ...o, ...i.tail(a.goal)];
  if ((i.kerb && oT(s), !s.length)) return null;
  let c = new RoutePath(s);
  return { route: c, metres: c.length };
}
export function lT(e, t) {
  let n = aT(e, t);
  if (!n) return null;
  let r = e.lanes[n.lane],
    i = n.pieces.slice(),
    a = n.s,
    o = 32;
  for (let t = 0; t < 6; t++) {
    let t = Math.min(r.len, a + o);
    if ((t - a > 0.6 && i.push(mw(r, hw(r.pts, a, t))), (o -= t - a) <= 0 && r.via === void 0)) break;
    ((o = Math.max(o, 24)), (r = e.lanes[r.next[0]]), (a = 0));
  }
  oT(i);
  let s = new RoutePath(i);
  return { route: s, metres: s.length };
}
export function uT(e, t, n) {
  let r = sT(e, t);
  if (!r) return null;
  let i = null,
    a = 600;
  for (let o = 0; o < 60; o++) {
    let s = r.goals[o % r.goals.length],
      c = e.lanes[s.lane],
      l = s.s - (65 + n() * 110);
    for (let t = 0; t < 12 && (l < 8 || c.via !== void 0 || c.road === `turn`); t++) {
      let t = e.lanes.filter((e) => e.next.includes(c.id) && e.road !== `turn`);
      if (!t.length) break;
      ((c = t[Math.floor(n() * t.length)]), (l += c.len));
    }
    if (c.via !== void 0 || c.road === `turn`) continue;
    l = Math.max(2, Math.min(c.len - 8, l));
    let u = e.pointAt(c, l);
    if (Math.hypot(u.x - t.x, u.z - t.z) < 55) continue;
    let d = e.route({ lane: c.id, s: l }, r.goals);
    if (!(!d || d.metres >= a) && ((a = d.metres), (i = { x: u.x, z: u.z, heading: Math.atan2(u.tx, u.tz) }), a < 110))
      break;
  }
  return i;
}
export var MISSIONS = [
  { id: `firstcab`, text: `Take your first Robotaxi ride`, reward: 500, met: (e, t) => t === `robotaxi` },
  { id: `summon`, text: `Summon your car`, reward: 500, met: (e, t) => t === `summon` },
  { id: `auto`, text: `Let the autopilot drive you somewhere`, reward: 500, met: (e, t) => t === `autopilot` },
  { id: `park`, text: `Let the car park itself`, reward: 500, met: (e, t) => t === `park` },
  { id: `fare1`, text: `Carry your first Taxi Mode passenger`, reward: 1e3, met: (e) => e.stats.fares >= 1 },
  { id: `fare5`, text: `Carry five passengers`, reward: 4e3, met: (e) => e.stats.fares >= 5 },
  { id: `star`, text: `Earn a five-star rating`, reward: 1500, met: (e, t, n) => t === `fare` && n >= 5 },
];
export var fT = (e, t) => {
  let n = null,
    r = 45;
  for (let i of PLACES) {
    let a = Math.hypot(i.x - e, i.z - t);
    a < r && ((r = a), (n = i));
  }
  return n?.name ?? g7(e, t);
};
