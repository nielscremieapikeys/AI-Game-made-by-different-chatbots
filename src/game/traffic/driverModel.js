// Recovered from archive/Bayside Island Garage Edition.html (production bundle). Edit freely: this is now the source of truth.
import { cw, environmentState, lw, sw, tw, uw, wC } from './laneNetwork.js';
export function planDrive(e) {
  let { route: t, s: n, speed: r, state: i } = e,
    a = n + e.halfLength,
    o = t.speedAt(n) * e.pace * (e.yielding ? 0.15 : 1) * (1 - 0.18 * environmentState.wet) * (environmentState.pace ?? 1),
    s = `Cruising`,
    c = null,
    l = null;
  t.speedAt(n) < 3 && t.length - n < 30 && (s = `Arriving`);
  let u = (e, t, n = null) => {
    e < o && ((o = Math.max(0, e)), (s = t), (c = n));
  };
  (i.heldExit >= 0 && e.reservations.progress(e.id, n - i.heldFrom),
    i.heldExit >= 0 && n - e.halfLength > i.heldExit && (e.reservations.release(e.id), (i.heldExit = -1)));
  let d = t.stops.find((e) => e.s > a - 1.2);
  if (d) {
    let n = d.s - 0.5 - a;
    d.control === `signal` && (l = wC(e.time, d.junction, d.arm));
    let o = e.reservations.holds(e.id, d.connector);
    if (!(o && n < 0.3) && n < 45) {
      let a = ``;
      (l === `red`
        ? (a = `Stopping for red light`)
        : l === `amber` && n > (r * r) / 10 && (a = `Stopping for amber light`),
        d.control === `stop` &&
          i.stopDone !== d.connector &&
          ((a = `Stop sign`),
          (i.stopped = n < 1.6 && Math.abs(r) < 0.3 ? i.stopped + e.dt : 0),
          i.stopped > 0.8 && ((i.stopDone = d.connector), (i.stopped = 0), (a = ``))));
      let s = Math.max(7, (r * r) / (2 * uw) + 5);
      if (!a && n < s) {
        let n = t.at(d.exit + e.halfLength + 2),
          r = e.actors.some(
            (t) =>
              t.kind === `vehicle` &&
              t.id !== e.id &&
              Math.hypot(t.vx, t.vz) < 0.5 &&
              Math.hypot(t.x - n.x, t.z - n.z) < 3.5,
          );
        !o && (r || !e.reservations.request(e.id, d.connector))
          ? (a =
              d.control === `yield` ? `Giving way at roundabout` : r ? `Waiting for the exit to clear` : `Giving way`)
          : ((i.heldExit = d.exit), (i.heldFrom = d.s));
      }
      a && (o && (e.reservations.release(e.id), (i.heldExit = -1)), u(Math.sqrt(2 * uw * Math.max(0, n - 0.3)), a));
    }
  }
  for (let n of t.gates) {
    let t = n.s - a;
    t < -0.3 ||
      t > 14 ||
      (e.actors.some((t) => {
        if (t.kind !== `vehicle` || t.id === e.id) return !1;
        let r = n.watch[0] - t.x,
          i = n.watch[1] - t.z,
          a = Math.hypot(r, i);
        return a < 9 || (a < 34 && (t.vx * r + t.vz * i) / a > 1.5);
      }) &&
        u(Math.sqrt(2 * uw * Math.max(0, t - 0.2)), `Waiting for a gap`));
  }
  i.detour && n > i.detour.to && (i.detour = null);
  let f = Math.min(t.length - n + 6, Math.max(24, 12 + r * 4)),
    p = [];
  for (let e = 0; e <= f; e += 1.5) {
    let r = lw(t, n + e, i.detour),
      a = Math.max(0, n + e - t.length);
    p.push({ x: r.x + r.tx * a, z: r.z + r.tz * a, tx: r.tx * r.dir, tz: r.tz * r.dir, d: e });
  }
  for (let t of e.actors)
    if (t.id !== e.id && !(Math.abs(t.x - p[0].x) > f + 6 || Math.abs(t.z - p[0].z) > f + 6))
      for (let n of t.kind === `person` ? [0, 1.2] : [0]) {
        let i = t.x + t.vx * n,
          a = t.z + t.vz * n,
          o = p[0],
          s = 1 / 0;
        for (let e of p) {
          let t = Math.hypot(i - e.x, a - e.z);
          t < s && ((s = t), (o = e));
        }
        let c = t.kind === `vehicle` ? 2.1 : t.kind === `person` ? (t.waiting ? 1.3 : 2.2) : t.half + 1,
          l = o.d - e.halfLength - t.half;
        if (s > c || o.d < e.halfLength * (t.kind === `person` ? 0.9 : 0.6)) continue;
        let d = t.vx * o.tx + t.vz * o.tz;
        if (t.kind === `vehicle` && d < -1 && s > 1.2) continue;
        let f = Math.max(0, d),
          m = l - 1.8,
          h = f + (m - r * 0.9) * 0.6,
          g = Math.min(Math.sqrt(f * f + 8 * Math.max(0, m)), Math.max(0, h));
        u(
          m < 0.3 ? 0 : g,
          t.kind === `person`
            ? `Yielding to pedestrian`
            : t.kind === `vehicle`
              ? `Following the vehicle ahead`
              : `Obstacle ahead`,
          t,
        );
      }
  let m = c;
  if (m && !i.detour && (m.parked || m.kind === `object`)) {
    let r = t.project(m.x, m.z, n + 8, 8, f),
      o = r - m.half - a,
      s = r + m.half + e.halfLength + 10,
      c = t.at(r).lane !== void 0 && t.at(r).lane.via === void 0,
      l = t.stops.some((e) => e.s > n - 2 && e.s < s + 4);
    if (c && !l && o > 4.5 && s < t.length - 4) {
      let r = { from: n + 0.3, to: s, ramp: Math.min(10, Math.max(5, o)) };
      e.actors.some((r) => {
        if (r.id === e.id || r === m || r.kind !== `vehicle`) return !1;
        for (let e = n - 8; e < s + 22; e += 3) {
          let n = t.at(Math.max(0, e));
          if (Math.hypot(r.x - (n.x + n.tz * cw), r.z - (n.z - n.tx * cw)) < 3) return !0;
        }
        return !1;
      }) || (i.detour = r);
    }
  }
  return (
    i.detour && (s = s === `Cruising` ? `Going round a parked vehicle` : s),
    { speed: o, reason: s, blocker: c, light: l }
  );
}
var fw = 2.4;
export var RoutePath = class {
  pieces;
  x = [];
  z = [];
  s = [];
  dirs = [];
  laneOf = [];
  vmax = [];
  stops = [];
  gates = [];
  length;
  constructor(e, t = !1) {
    this.pieces = e;
    let n = [],
      r = [];
    for (let t of e) {
      let e = tw(t.pts, 2),
        i = Math.max(0, this.s.length - 1);
      for (let [r, i] of e) {
        let e = this.x.length,
          a = e ? Math.hypot(r - this.x[e - 1], i - this.z[e - 1]) : 0;
        (e && a < 0.05) ||
          (this.x.push(r),
          this.z.push(i),
          this.s.push(e ? this.s[e - 1] + a : 0),
          this.dirs.push(t.dir),
          this.laneOf.push(t.lane),
          n.push(t.limit));
      }
      r.push([this.s[i] ?? 0, this.s[this.s.length - 1] ?? 0]);
    }
    ((this.length = this.s[this.s.length - 1] ?? 0),
      e.forEach((e, t) => {
        if (!e.gate) return;
        let n = r[t][0],
          i = 1 / 0;
        for (let a = 0; a < this.s.length; a++) {
          if (this.s[a] < r[t][0] || this.s[a] > r[t][1]) continue;
          let o = Math.hypot(this.x[a] - e.gate.at[0], this.z[a] - e.gate.at[1]);
          o < i && ((i = o), (n = this.s[a]));
        }
        this.gates.push({ s: n, watch: e.gate.watch });
      }),
      e.forEach((t, n) => {
        let i = t.lane?.end,
          a = e[n + 1]?.lane;
        i && a?.via !== void 0 && this.stops.push({ s: r[n][1], exit: r[n + 1][1], ...i, connector: a.id });
      }));
    let i = this.x.length,
      a = n.slice();
    for (let e = 1; e < i - 1; e++) {
      let t = Math.max(0, e - 2),
        n = Math.min(i - 1, e + 2),
        r = this.x[e] - this.x[t],
        o = this.z[e] - this.z[t],
        s = this.x[n] - this.x[e],
        c = this.z[n] - this.z[e],
        l = Math.hypot(r, o),
        u = Math.hypot(s, c);
      if (l < 0.1 || u < 0.1 || this.dirs[t] !== this.dirs[n]) continue;
      let d = Math.abs(Math.atan2(r * c - o * s, r * s + o * c)) / ((l + u) / 2);
      d > 1e-4 && (a[e] = Math.min(a[e], Math.max(2.2, Math.sqrt(fw / d))));
    }
    i && !t && (a[i - 1] = 0);
    for (let e = 0; e < i - 1; e++) this.dirs[e] !== this.dirs[e + 1] && (a[e] = 0);
    for (let e = i - 2; e >= 0; e--) a[e] = Math.min(a[e], Math.sqrt(a[e + 1] ** 2 + 4 * (this.s[e + 1] - this.s[e])));
    this.vmax = a;
  }
  index(e) {
    let t = 0,
      n = this.s.length - 1;
    for (; n - t > 1;) {
      let r = (t + n) >> 1;
      this.s[r] <= e ? (t = r) : (n = r);
    }
    return t;
  }
  at(e) {
    let t = this.index(e),
      n = Math.min(this.s.length - 1, t + 1),
      r = this.s[n] - this.s[t] || 1,
      i = Math.min(1, Math.max(0, (e - this.s[t]) / r)),
      a = this.x[n] - this.x[t],
      o = this.z[n] - this.z[t],
      s = Math.hypot(a, o) || 1;
    return {
      x: this.x[t] + a * i,
      z: this.z[t] + o * i,
      tx: a / s,
      tz: o / s,
      dir: this.dirs[n],
      lane: this.laneOf[n],
    };
  }
  speedAt(e) {
    let t = this.index(e),
      n = Math.min(this.s.length - 1, t + 1);
    return e >= this.length
      ? (this.vmax[this.vmax.length - 1] ?? 0)
      : this.vmax[t] === 0 && e > this.s[t] + 0.05 && t > 0 && this.dirs[t] !== this.dirs[n]
        ? 1.5
        : Math.sqrt(this.vmax[n] ** 2 + 4 * Math.max(0, this.s[n] - e)) < this.vmax[t]
          ? Math.sqrt(this.vmax[n] ** 2 + 4 * Math.max(0, this.s[n] - e))
          : this.vmax[t];
  }
  project(e, t, n, r = 4, i = 14) {
    let a = n,
      o = 1 / 0;
    for (let s = this.index(Math.max(0, n - r)); s < this.s.length - 1 && this.s[s] <= n + i; s++) {
      let n = this.x[s + 1] - this.x[s],
        r = this.z[s + 1] - this.z[s],
        i = n * n + r * r || 1,
        c = Math.min(1, Math.max(0, ((e - this.x[s]) * n + (t - this.z[s]) * r) / i)),
        l = Math.hypot(e - this.x[s] - n * c, t - this.z[s] - r * c);
      l < o && ((o = l), (a = this.s[s] + (this.s[s + 1] - this.s[s]) * c));
    }
    return a;
  }
  gearChange(e) {
    for (let t = this.index(e); t < this.s.length - 1; t++) if (this.dirs[t] !== this.dirs[t + 1]) return this.s[t];
    return this.length;
  }
};
export var mw = (e, t = e.pts) => ({ pts: t, limit: e.limit, dir: 1, lane: e, gate: e.gate });
export function hw(e, t, n) {
  let r = [],
    i = 0;
  for (let a = 1; a < e.length; a++) {
    let o = e[a - 1],
      s = e[a],
      c = Math.hypot(s[0] - o[0], s[1] - o[1]),
      l = (e) => [o[0] + ((s[0] - o[0]) * (e - i)) / (c || 1), o[1] + ((s[1] - o[1]) * (e - i)) / (c || 1)];
    (i + c >= t && i <= n && (r.length || r.push(l(Math.max(i, t))), r.push(l(Math.min(i + c, n)))), (i += c));
  }
  return r;
}
export function gw(e, t, n, r) {
  return t
    .map((i, a) => {
      let o = e.lanes[i],
        s = a === 0 ? n : 0,
        c = a === t.length - 1 ? r : o.len;
      return mw(o, s > 0 || c < o.len ? hw(o.pts, s, c) : o.pts);
    })
    .filter((e) => e.pts.length > 1);
}
export function _w(e, t, n, r, i, a = 0) {
  let o = t.at(n),
    s = Math.atan2(o.tx * o.dir, o.tz * o.dir);
  return {
    id: e,
    route: t,
    s: n,
    v: 0,
    x: o.x,
    z: o.z,
    heading: s,
    px: o.x,
    pz: o.z,
    ph: s,
    half: r,
    state: sw(),
    reason: ``,
    braking: !1,
    stuck: 0,
    roam: i,
    look: a,
  };
}
export var vw = (e) => ({
  id: e.id,
  kind: `vehicle`,
  x: e.x,
  z: e.z,
  vx: Math.sin(e.heading) * e.v,
  vz: Math.cos(e.heading) * e.v,
  half: e.half,
});
export function yw(e, t, n, r, i, a = 1) {
  ((e.px = e.x), (e.pz = e.z), (e.ph = e.heading));
  let o = planDrive({
      id: e.id,
      route: e.route,
      s: e.s,
      speed: e.v,
      halfLength: e.half,
      time: n,
      dt: t,
      actors: r,
      reservations: i,
      state: e.state,
      pace: a,
    }),
    s = Math.max(-7, Math.min(2.2, (o.speed - e.v) * 2.5));
  ((e.braking = s < -1.2 || (o.speed < 0.2 && e.v < 0.2)),
    (e.v = Math.max(0, e.v + s * t)),
    o.speed < 0.05 && e.v < 0.25 && (e.v = 0),
    e.route.length - e.s < 2 && e.route.length - e.s > 0.05 && e.v < 0.5 && o.reason === `Arriving` && (e.v = 0.6),
    (e.s = Math.min(e.route.length, e.s + e.v * t)),
    (e.reason = o.reason),
    (e.stuck = e.v < 0.2 ? e.stuck + t : 0));
  let c = e.route.gearChange(e.s);
  c < e.route.length && c - e.s < 0.8 && e.v < 0.7 && (e.s = c + 0.15);
  let l = lw(e.route, e.s, e.state.detour),
    u = e.route.at(e.s).dir,
    d = (t) => lw(e.route, Math.max(0, Math.min(e.route.length, e.s + t)), e.state.detour),
    f = d(-2.2),
    p = d(2.2),
    m = d(-1.6),
    h = d(1.6),
    g = Math.atan2(l.tx * l.dir, l.tz * l.dir);
  f.dir === u &&
    p.dir === u &&
    Math.hypot(p.x - f.x, p.z - f.z) > 1 &&
    (g = Math.atan2((p.x - f.x) * u, (p.z - f.z) * u));
  let _ = Math.atan2(Math.sin(g - e.heading), Math.cos(g - e.heading)),
    v = (e.v * t) / 3.5;
  e.heading += Math.max(-v, Math.min(v, _ * Math.min(1, t * 10)));
  let y = m.dir === u && h.dir === u;
  ((e.x = y ? (m.x + 2 * l.x + h.x) / 4 : l.x), (e.z = y ? (m.z + 2 * l.z + h.z) / 4 : l.z));
}
export var bw = { off: 0, light: 10, normal: 22 };
