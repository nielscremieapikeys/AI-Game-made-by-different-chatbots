// Recovered from archive/Bayside Island Garage Edition.html (production bundle). Edit freely: this is now the source of truth.
import { BufferGeometry, Float32BufferAttribute, OrthographicCamera } from 'three';
import { seededRandom } from '../audio/audioEngine.js';
import { ROAD_GRID_NODES } from '../world/layout.js';
import { TC, xC } from './laneNetwork.js';
export var PedestrianSystem = class {
  list = [];
  walk = (function () {
    let e = [],
      t = [],
      n = ROAD_GRID_NODES.map((n) => {
        let r = (r, i) => (e.push([n.x + r * 7.5, n.z + i * 7.5]), t.push([]), e.length - 1);
        return { nw: r(-1, -1), ne: r(1, -1), sw: r(-1, 1), se: r(1, 1) };
      }),
      r = (e, n, r) => {
        (t[e].push({ to: n, crossing: r }), t[n].push({ to: e, crossing: r }));
      };
    return (
      ROAD_GRID_NODES.forEach((e, t) => {
        let i = n[t];
        for (let [n, a, o] of [
          [`n`, i.nw, i.ne],
          [`s`, i.sw, i.se],
          [`w`, i.nw, i.sw],
          [`e`, i.ne, i.se],
        ])
          e.open[n] ? xC(t) !== `roundabout` && r(a, o, { junction: t, arm: n }) : r(a, o);
        let a = (t, n) =>
            ROAD_GRID_NODES.map((e, t) => ({ q: e, k: t }))
              .filter(({ q: r }) => (n ? r.x === e.x && r.z > e.z : r.z === e.z && r.x > e.x && t > 0))
              .sort((e, n) => (t ? e.q.x - n.q.x : e.q.z - n.q.z))[0],
          o = e.open.e ? a(1, 0) : void 0,
          s = e.open.s ? a(0, 1) : void 0;
        (o && (r(i.ne, n[o.k].nw), r(i.se, n[o.k].sw)), s && (r(i.sw, n[s.k].nw), r(i.se, n[s.k].ne)));
      }),
      { nodes: e, edges: t }
    );
  })();
  random = seededRandom(3301);
  count = 46;
  level = 1;
  paceScale = 1;
  isOut(person) { return (person.look * 0.618034) % 1 < this.level; }
  constructor() {
    for (let e = 0; e < this.count; e++) {
      let t = Math.floor(this.random() * this.walk.nodes.length),
        n = this.walk.edges[t].filter((e) => !e.crossing);
      if (!n.length) continue;
      let r = n[Math.floor(this.random() * n.length)].to,
        i = this.walk.nodes[t],
        a = this.walk.nodes[r],
        o = this.random() * Math.hypot(a[0] - i[0], a[1] - i[1]),
        s = {
          id: `ped${e}`,
          from: t,
          to: r,
          s: o,
          x: i[0],
          z: i[1],
          vx: 0,
          vz: 0,
          heading: 0,
          pace: 1.1 + this.random() * 0.5,
          waiting: !1,
          held: 0,
          dodge: 0,
          look: e,
        };
      (this.place(s), this.list.push(s));
    }
  }
  place(e) {
    let t = this.walk.nodes[e.from],
      n = this.walk.nodes[e.to],
      r = Math.hypot(n[0] - t[0], n[1] - t[1]) || 1,
      i = ((e.look % 5) - 2) * 0.28,
      a = (n[0] - t[0]) / r,
      o = (n[1] - t[1]) / r;
    ((e.x = t[0] + a * e.s - o * i), (e.z = t[1] + o * e.s + a * i), (e.heading = Math.atan2(a, o)));
  }
  canCross(e, t, n) {
    let r = ROAD_GRID_NODES[e.junction],
      i = e.arm === `e` ? 1 : e.arm === `w` ? -1 : 0,
      a = e.arm === `s` ? 1 : e.arm === `n` ? -1 : 0,
      o = r.x + i * 7.5,
      s = r.z + a * 7.5;
    return xC(e.junction) === `signal`
      ? TC(t, e.junction, e.arm) < 8.5 || TC(t, e.junction, e.arm) > 17
        ? !1
        : !n.some((e) => Math.hypot(e.x - o, e.z - s) < 6)
      : !n.some((e) => {
          let t = Math.hypot(e.x - o, e.z - s),
            n = -((e.x - o) * e.vx + (e.z - s) * e.vz) / (t || 1);
          return t < 6 || (t < 28 && n > 1);
        });
  }
  step(e, t, n, focus) {
    for (let r of this.list) {
      const out = this.isOut(r);
      if (r.hidden === undefined || (focus && Math.hypot(r.x - focus.x, r.z - focus.z) > 110)) r.hidden = !out;
      let i = r.x,
        a = r.z;
      for (let e of n) {
        let t = r.x - e.x,
          n = r.z - e.z,
          i = Math.hypot(t, n),
          a = Math.hypot(e.vx, e.vz);
        i < 2.5 + a * 0.45 && a > 3.5 && (t * e.vx + n * e.vz) / (i * a || 1) > 0.8 && (r.dodge = 0.7);
      }
      let o = this.walk.nodes[r.from],
        s = this.walk.nodes[r.to],
        c = Math.hypot(s[0] - o[0], s[1] - o[1]),
        l = this.walk.edges[r.from].find((e) => e.to === r.to);
      r.waiting = !!l?.crossing && r.s < 0.6 && !this.canCross(l.crossing, t, n);
      let u = n.some(
        (e) =>
          Math.hypot(e.x - r.x, e.z - r.z) < 1.5 &&
          Math.hypot(e.vx, e.vz) < 1 &&
          (e.x - r.x) * Math.sin(r.heading) + (e.z - r.z) * Math.cos(r.heading) > 0,
      );
      if (
        ((r.held = u ? r.held + e : 0),
        r.dodge <= 0 && !r.waiting && (!u || r.held > 1.5) && (r.s += r.pace * this.paceScale * e),
        r.s >= c)
      ) {
        let e = r.from;
        r.from = r.to;
        let t = this.walk.edges[r.from].filter((t) => t.to !== e);
        (t.length || (t = this.walk.edges[r.from]), (r.to = t[Math.floor(this.random() * t.length)].to), (r.s = 0));
      }
      if ((this.place(r), r.dodge > 0)) {
        r.dodge -= e;
        let t = Math.min(1, r.dodge * 3, (0.7 - r.dodge) * 6) * 1.6;
        ((r.x += Math.cos(r.heading) * t), (r.z -= Math.sin(r.heading) * t));
      }
      ((r.vx = (r.x - i) / e), (r.vz = (r.z - a) / e));
    }
  }
  actors(e, t, n) {
    return this.list
      .filter((r) => !r.hidden && Math.abs(r.x - e) < n && Math.abs(r.z - t) < n)
      .map((e) => ({
        id: e.id,
        kind: `person`,
        x: e.x,
        z: e.z,
        vx: e.dodge > 0 ? 0 : e.vx,
        vz: e.dodge > 0 ? 0 : e.vz,
        half: 0.3,
        waiting: e.waiting,
      }));
  }
};
export var CD = {
  name: `CopyShader`,
  uniforms: { tDiffuse: { value: null }, opacity: { value: 1 } },
  vertexShader: `

		varying vec2 vUv;

		void main() {

			vUv = uv;
			gl_Position = projectionMatrix * modelViewMatrix * vec4( position, 1.0 );

		}`,
  fragmentShader: `

		uniform float opacity;

		uniform sampler2D tDiffuse;

		varying vec2 vUv;

		void main() {

			vec4 texel = texture2D( tDiffuse, vUv );
			gl_FragColor = opacity * texel;


		}`,
};
export var RenderPassBase = class {
  constructor() {
    ((this.isPass = !0), (this.enabled = !0), (this.needsSwap = !0), (this.clear = !1), (this.renderToScreen = !1));
  }
  setSize() {}
  render() {
    console.error(`THREE.Pass: .render() must be implemented in derived pass.`);
  }
  dispose() {}
};
export var TD = new OrthographicCamera(-1, 1, 1, -1, 0, 1);
export var ED = new (class extends BufferGeometry {
  constructor() {
    (super(),
      this.setAttribute(`position`, new Float32BufferAttribute([-1, 3, 0, -1, -1, 0, 3, -1, 0], 3)),
      this.setAttribute(`uv`, new Float32BufferAttribute([0, 2, 0, 0, 2, 0], 2)));
  }
})();
