// Recovered from archive/Bayside Island Garage Edition.html (production bundle). Edit freely: this is now the source of truth.
import { seededRandom } from '../audio/audioEngine.js';
import { RoutePath, _w, bw, gw, mw, yw } from './driverModel.js';
export var TrafficSim = class {
  net;
  reservations;
  agents = [];
  random = seededRandom(911);
  spawnLanes;
  nextId = 0;
  timer = 0;
  density = `normal`;
  crowd = 1;
  siren = null;
  constructor(e, t) {
    ((this.net = e),
      (this.reservations = t),
      (this.spawnLanes = e.lanes
        .filter((e) => e.via === void 0 && e.road !== `turn` && e.road !== `hill` && e.len > 20)
        .map((e) => e.id)));
  }
  extend(e) {
    let t = e.route.pieces.slice(),
      n = !1;
    for (; t.length > 2;) {
      let r = t[0],
        i = 0;
      for (let e = 1; e < r.pts.length; e++)
        i += Math.hypot(r.pts[e][0] - r.pts[e - 1][0], r.pts[e][1] - r.pts[e - 1][1]);
      if (e.s < i + 20) break;
      (t.shift(),
        (e.s -= i),
        e.state.heldExit >= 0 && ((e.state.heldExit -= i), (e.state.heldFrom -= i)),
        e.state.detour && ((e.state.detour.from -= i), (e.state.detour.to -= i)),
        (n = !0));
    }
    let r = e.route.length - e.s;
    for (n && (r = new RoutePath(t, !0).length - e.s); r < 90;) {
      let e = t[t.length - 1].lane,
        i = e.next.filter((e) => this.net.lanes[e].road !== `turn`),
        a = i.filter(
          (e) =>
            this.net.lanes[e].road !== `hill` && !this.net.lanes[e].next.some((e) => this.net.lanes[e].road === `hill`),
        );
      (a.length && this.random() < 0.85 && (i = a), i.length || (i = e.next));
      let o = this.net.lanes[i[Math.floor(this.random() * i.length)]];
      (t.push(mw(o)), (r += o.len), (n = !0));
    }
    n && (e.route = new RoutePath(t, !0));
  }
  spawn(e, t, n, r) {
    for (let i = 0; i < 20; i++) {
      let i = this.net.lanes[this.spawnLanes[Math.floor(this.random() * this.spawnLanes.length)]],
        a = 4 + this.random() * (i.len - 12),
        o = this.net.pointAt(i, a),
        s = Math.hypot(o.x - e, o.z - t);
      if (
        s < r ||
        s > 260 ||
        n.some((e) => Math.hypot(e.x - o.x, e.z - o.z) < 14) ||
        this.agents.some((e) => Math.hypot(e.x - o.x, e.z - o.z) < 14)
      )
        continue;
      let c = new RoutePath(gw(this.net, [i.id], 0, i.len), !0),
        l = _w(`car${this.nextId++}`, c, a, 2.2, !0, Math.floor(this.random() * 1e3));
      return ((l.v = 6), this.extend(l), this.agents.push(l), !0);
    }
    return !1;
  }
  remove(e) {
    (this.reservations.release(this.agents[e].id), this.agents.splice(e, 1));
  }
  clear() {
    for (; this.agents.length;) this.remove(0);
  }
  step(e, t, n, r, i) {
    let a = Math.round(bw[this.density] * this.crowd);
    for (let t = this.agents.length - 1; t >= 0 && this.agents.length > a; t--)
      (this.agents.length > bw[this.density] || Math.hypot(this.agents[t].x - n, this.agents[t].z - r) > 150) && this.remove(t);
    if (((this.timer -= e), this.timer <= 0)) {
      this.timer = 0.4;
      let e = this.agents.length === 0;
      for (let t = this.agents.length; t < a && this.spawn(n, r, i, e ? 35 : 110) && e; t++);
    }
    for (let a = this.agents.length - 1; a >= 0; a--) {
      let o = this.agents[a],
        s = Math.hypot(o.x - n, o.z - r);
      s > 300 || (o.stuck > 45 && s > 60) || o.stuck > 120
        ? this.remove(a)
        : ((o.yielding = !!this.siren && Math.hypot(o.x - this.siren.x, o.z - this.siren.z) < 40),
          yw(o, e, t, i, this.reservations, 0.9),
          this.extend(o));
    }
  }
};
export var Sw = { chill: 0.82, standard: 1, brisk: 1.12 };
