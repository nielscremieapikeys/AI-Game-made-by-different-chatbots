// Recovered from archive/Bayside Island Garage Edition.html (production bundle). Edit freely: this is now the source of truth.
import { VICE_SIGNALS } from '../world/viceLayout.js';
import { ROAD_GRID_NODES } from '../world/layout.js';
export var environmentState = { wet: 0 };
var _C = (e, t) => `${e},${t}`;
var vC = new Set([_C(-80, 960), _C(80, 1080)]);
var yC = new Set([_C(-80, 1080), _C(-80, 1200), _C(80, 1200), _C(-240, 1080), ...VICE_SIGNALS]);
var bC = { [_C(80, 960)]: [`s`], [_C(-240, 1200)]: [`n`], [_C(240, 1200)]: [`n`], [_C(240, 1080)]: [`w`] };
export var xC = (e) => {
  let t = _C(ROAD_GRID_NODES[e].x, ROAD_GRID_NODES[e].z);
  return vC.has(t) ? `roundabout` : yC.has(t) ? `signal` : `plain`;
};
export var SC = (e, t) => {
  let n = _C(ROAD_GRID_NODES[e].x, ROAD_GRID_NODES[e].z);
  return vC.has(n) ? `yield` : yC.has(n) ? `signal` : bC[n]?.includes(t) ? `stop` : `none`;
};
var CC = 30;
export function wC(e, t, n) {
  let r = (((e + t * 7) % CC) + CC) % CC,
    i = n === `n` || n === `s` ? r : (r + CC / 2) % CC;
  return i < 10 ? `green` : i < 13 ? `amber` : `red`;
}
export function TC(e, t, n) {
  let r = (((e + t * 7) % CC) + CC) % CC;
  return CC - (n === `n` || n === `s` ? r : (r + CC / 2) % CC);
}
export function EC(e, t, n, r, i = 12, a = 0.45) {
  let o = Math.hypot(n[0] - e[0], n[1] - e[1]) * a,
    s = [e[0] + t[0] * o, e[1] + t[1] * o],
    c = [n[0] - r[0] * o, n[1] - r[1] * o],
    l = [];
  for (let t = 0; t <= i; t++) {
    let r = t / i,
      a = 1 - r;
    l.push([0, 1].map((t) => a * a * a * e[t] + 3 * a * a * r * s[t] + 3 * a * r * r * c[t] + r * r * r * n[t]));
  }
  return l;
}
function ew(e, t = 2) {
  for (let n = 0; n < t; n++) {
    let t = [e[0]];
    for (let n = 0; n < e.length - 1; n++) {
      let r = e[n],
        i = e[n + 1];
      t.push(
        [r[0] * 0.75 + i[0] * 0.25, r[1] * 0.75 + i[1] * 0.25],
        [r[0] * 0.25 + i[0] * 0.75, r[1] * 0.25 + i[1] * 0.75],
      );
    }
    (t.push(e[e.length - 1]), (e = t));
  }
  return e;
}
export function tw(e, t = 2) {
  let n = [e[0]];
  for (let r = 1; r < e.length; r++) {
    let i = e[r - 1],
      a = e[r],
      o = Math.max(1, Math.ceil(Math.hypot(a[0] - i[0], a[1] - i[1]) / t));
    for (let e = 1; e <= o; e++) n.push([i[0] + ((a[0] - i[0]) * e) / o, i[1] + ((a[1] - i[1]) * e) / o]);
  }
  return n;
}
var nw = { n: [0, -1], s: [0, 1], e: [1, 0], w: [-1, 0] };
function rw(e, t, n) {
  let r = ROAD_GRID_NODES[e],
    [i, a] = nw[t],
    o = n ? i : -i,
    s = n ? a : -a;
  return [r.x + i * 9 - s * 3, r.z + a * 9 + o * 3];
}
function iw(e, t, n) {
  let r = ROAD_GRID_NODES[e],
    i = (e) => Math.atan2(-nw[e][1], nw[e][0]),
    a = i(t) + 0.75,
    o = i(n) - 0.75;
  for (; o < a;) o += Math.PI * 2;
  for (; o - a >= Math.PI * 2;) o -= Math.PI * 2;
  let s = [rw(e, t, !1)],
    c = Math.max(1, Math.ceil((o - a) / 0.3));
  for (let e = 0; e <= c; e++) {
    let t = a + ((o - a) * e) / c;
    s.push([r.x + Math.cos(t) * 7, r.z - Math.sin(t) * 7]);
  }
  return (s.push(rw(e, n, !0)), ew(s));
}
export var LaneNetwork = class {
  lanes = [];
  conflicts = new Map();
  merges = new Map();
  circles = new Set();
  constructor(e) {
    let t = (e, t, n) => {
        let r = {
          id: this.lanes.length,
          road: e,
          pts: t,
          len: (function (e) {
            let t = 0;
            for (let n = 1; n < e.length; n++) t += Math.hypot(e[n][0] - e[n - 1][0], e[n][1] - e[n - 1][1]);
            return t;
          })(t),
          limit: n,
          next: [],
        };
        return (this.lanes.push(r), r);
      },
      n = [];
    for (let r of e.roads) {
      let e = r.def.id.startsWith(`ring`) || r.def.id === `causeway` ? 19.4 : 13.9,
        i = r.points.map((e) => [e.x - e.tz * 3, e.z + e.tx * 3]),
        a = r.points.map((e) => [e.x + e.tz * 3, e.z - e.tx * 3]).reverse();
      n.push({ fwd: t(r.def.id, i, e), back: t(r.def.id, a, e) });
    }
    let r = (e, t, n) => Math.hypot(e[0] - t[0], e[1] - t[1]) < n,
      i = (e, t) => {
        let n = t ? e[e.length - 2] : e[0],
          r = t ? e[e.length - 1] : e[1],
          i = Math.hypot(r[0] - n[0], r[1] - n[1]) || 1;
        return [(r[0] - n[0]) / i, (r[1] - n[1]) / i];
      },
      a = this.lanes.slice();
    for (let e of a)
      for (let t of a) {
        if (e.road === t.road || !r(e.pts[e.pts.length - 1], t.pts[0], 2.5)) continue;
        let n = i(e.pts, !0),
          a = i(t.pts, !1);
        n[0] * a[0] + n[1] * a[1] > 0.5 && e.next.push(t.id);
      }
    ROAD_GRID_NODES.forEach((e, n) => {
      let o = [`n`, `s`, `e`, `w`].filter((t) => e.open[t]),
        s = xC(n) === `roundabout`,
        c = [];
      for (let l of o) {
        let u = a.find((e) => r(e.pts[e.pts.length - 1], rw(n, l, !1), 3));
        if (!u) throw Error(`no lane into junction ${e.x},${e.z} from ${l}`);
        u.end = { junction: n, arm: l, control: SC(n, l) };
        for (let d of o) {
          if (l === d && !s) continue;
          let o = a.find((e) => r(e.pts[0], rw(n, d, !0), 3));
          if (!o) throw Error(`no lane out of junction ${e.x},${e.z} to ${d}`);
          let f = u.pts[u.pts.length - 1],
            p = o.pts[0],
            m = s ? iw(n, l, d) : EC(f, i(u.pts, !0), p, i(o.pts, !1));
          s && ((m[0] = f), (m[m.length - 1] = p));
          let h = nw[l][0] + nw[d][0] === 0 && nw[l][1] + nw[d][1] === 0,
            g = t(`j${n}`, m, s ? 6 : h ? 12 : 8);
          ((g.via = n), g.next.push(o.id), u.next.push(g.id), c.push({ lane: g, from: l }));
        }
      }
      for (let e of c) {
        let t = new Set(),
          n = tw(e.lane.pts, 1);
        for (let i of c) {
          if (e.from === i.from) continue;
          let a = tw(i.lane.pts, 1);
          n.some((e) => a.some((t) => r(e, t, 2.8))) && t.add(i.lane.id);
        }
        this.conflicts.set(e.lane.id, t);
      }
      if (s)
        for (let t of c) {
          this.circles.add(t.lane.id);
          let n = tw(t.lane.pts, 1).find(([t, n]) => Math.hypot(t - e.x, n - e.z) <= 7.4) ?? t.lane.pts[0];
          for (let e of c) {
            let i = 0,
              a = tw(e.lane.pts, 1);
            for (let o = 0; o < a.length; o++)
              if ((o && (i += Math.hypot(a[o][0] - a[o - 1][0], a[o][1] - a[o - 1][1])), r(a[o], n, 1.6))) {
                this.merges.set(`${e.lane.id}:${t.lane.id}`, i);
                break;
              }
          }
        }
    });
    let o = n[e.roads.findIndex((e) => e.def.id === `hill`)],
      s = e.roads.find((e) => e.def.id === `hill`).points.at(-1),
      c = (e, t) => [s.x + s.tx * e + s.tz * t, s.z + s.tz * e - s.tx * t],
      l = t(
        `turn`,
        ew(
          [o.fwd.pts.at(-1), c(3, -5.5), c(7, -6.5), c(10.5, -2.5), c(9.5, 3), c(4.5, 5.5), c(-1, 4), o.back.pts[0]],
          3,
        ),
        4,
      );
    (o.fwd.next.push(l.id), l.next.push(o.back.id));
    for (let e of [-420, 420]) {
      let n = a.find((t) => t.road.startsWith(`h1200`) && Math.abs(t.pts.at(-1)[0] - e) < 0.5),
        r = a.find((t) => t.road.startsWith(`h1200`) && Math.abs(t.pts[0][0] - e) < 0.5),
        [o, s] = i(n.pts, !0),
        c = n.pts.at(-1),
        l = (t, n) => [e + o * t + s * n, 1200 + s * t - o * n],
        u = t(`turn`, ew([c, l(3, -4.8), l(7, -5), l(9.5, -2), l(8.5, 2.5), l(4.5, 4.6), l(0, 3.6), r.pts[0]], 3), 4);
      ((u.gate = { at: c, watch: [e + o * 5, r.pts[0][1]] }), n.next.push(u.id), u.next.push(r.id));
    }
  }
  isRoundabout(e) {
    return this.circles.has(e);
  }
  passes(e, t) {
    return this.merges.get(`${e}:${t}`) ?? -1;
  }
  conflict(e, t) {
    return this.conflicts.get(e)?.has(t) ?? !1;
  }
  pointAt(e, t) {
    let n = Math.max(0, t);
    for (let t = 1; t < e.pts.length; t++) {
      let r = e.pts[t - 1],
        i = e.pts[t],
        a = Math.hypot(i[0] - r[0], i[1] - r[1]);
      if (a > 0 && (n <= a || t === e.pts.length - 1)) {
        let e = Math.min(1, n / a);
        return {
          x: r[0] + (i[0] - r[0]) * e,
          z: r[1] + (i[1] - r[1]) * e,
          tx: (i[0] - r[0]) / a,
          tz: (i[1] - r[1]) / a,
        };
      }
      n -= a;
    }
    return { x: e.pts[0][0], z: e.pts[0][1], tx: 0, tz: 1 };
  }
  places(e, t, n) {
    let r = [];
    for (let i of this.lanes) {
      if (i.via !== void 0 || i.road === `turn`) continue;
      let a = null,
        o = 0;
      for (let r = 1; r < i.pts.length; r++) {
        let s = i.pts[r - 1],
          c = i.pts[r],
          l = c[0] - s[0],
          u = c[1] - s[1],
          d = l * l + u * u || 1,
          f = Math.sqrt(d),
          p = Math.min(1, Math.max(0, ((e - s[0]) * l + (t - s[1]) * u) / d)),
          m = s[0] + l * p,
          h = s[1] + u * p,
          g = Math.hypot(e - m, t - h);
        (g <= n && (!a || g < a.dist) && (a = { lane: i.id, s: o + f * p, dist: g, x: m, z: h, tx: l / f, tz: u / f }),
          (o += f));
      }
      a && r.push(a);
    }
    return r.sort((e, t) => e.dist - t.dist);
  }
  route(e, t) {
    let n = null,
      r = this.lanes[e.lane];
    for (let i of t)
      if (i.lane === e.lane && i.s > e.s + 4) {
        let t = (i.s - e.s) / r.limit;
        (!n || t < n.cost) && (n = { lanes: [i.lane], goal: i, metres: i.s - e.s, cost: t });
      }
    let i = new Map(),
      a = new Map(),
      o = [],
      s = (e, t, n) => {
        t >= (i.get(e) ?? 1 / 0) || (i.set(e, t), a.set(e, n), o.push(e));
      };
    for (let t of r.next) s(t, (r.len - e.s) / r.limit, -1);
    for (; o.length;) {
      let e = 0;
      for (let t = 1; t < o.length; t++) i.get(o[t]) < i.get(o[e]) && (e = t);
      let t = o.splice(e, 1)[0],
        n = this.lanes[t],
        r = i.get(t);
      for (let e of n.next) s(e, r + n.len / n.limit, t);
    }
    for (let r of t) {
      let t = i.get(r.lane);
      if (t === void 0) continue;
      let o = t + r.s / this.lanes[r.lane].limit;
      if (n && o >= n.cost) continue;
      let s = [r.lane],
        c = a.get(r.lane);
      for (; c !== -1;) (s.unshift(c), (c = a.get(c)));
      (s.unshift(e.lane),
        (n = {
          lanes: s,
          goal: r,
          metres: s.reduce((e, t) => e + this.lanes[t].len, 0) - e.s - (this.lanes[r.lane].len - r.s),
          cost: o,
        }));
    }
    return n;
  }
};
export var ow = class {
  net;
  held = new Map();
  waiting = new Map();
  clock = 0;
  constructor(e) {
    this.net = e;
  }
  tick(e) {
    this.clock += e;
    for (let [e, t] of this.waiting) this.clock - t.seen > 0.3 && this.waiting.delete(e);
  }
  holds(e, t) {
    return this.held.get(e)?.connector === t;
  }
  progress(e, t) {
    let n = this.held.get(e);
    n && (n.progress = t);
  }
  request(e, t) {
    if (this.holds(e, t)) return !0;
    let n = this.waiting.get(e);
    ((n && n.connector === t) || this.waiting.set(e, (n = { connector: t, since: this.clock, seen: this.clock })),
      (n.seen = this.clock));
    let r = this.net.isRoundabout(t);
    for (let [n, i] of this.held)
      if (n !== e) {
        if (r) {
          let e = this.net.passes(i.connector, t);
          if (e >= 0 && i.progress < e + 6) return !1;
        } else if (this.net.conflict(t, i.connector)) return !1;
      }
    for (let [i, a] of this.waiting)
      if (
        !(i === e || a.since >= n.since) &&
        (r ? this.clock - a.since > 10 && this.net.passes(t, a.connector) >= 0 : this.net.conflict(t, a.connector))
      )
        return !1;
    return (this.held.set(e, { connector: t, progress: -5 }), this.waiting.delete(e), !0);
  }
  release(e) {
    (this.held.delete(e), this.waiting.delete(e));
  }
};
export var sw = () => ({ stopped: 0, stopDone: -1, heldFrom: 0, heldExit: -1, detour: null });
export var cw = 4.4;
export function lw(e, t, n) {
  let r = e.at(t);
  if (!n || t <= n.from || t >= n.to) return r;
  let i = Math.min(1, (t - n.from) / n.ramp, (n.to - t) / 8),
    a = cw * i * i * (3 - 2 * i);
  return { ...r, x: r.x + r.tz * a, z: r.z - r.tx * a };
}
export var uw = 2.6;
