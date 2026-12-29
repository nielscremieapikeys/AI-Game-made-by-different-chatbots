// Recovered from archive/Bayside Island Garage Edition.html (production bundle). Edit freely: this is now the source of truth.
import {
  BoxGeometry,
  BufferGeometry,
  CatmullRomCurve3,
  CircleGeometry,
  CylinderGeometry,
  Float32BufferAttribute,
  Group,
  LatheGeometry,
  Mesh,
  MeshPhysicalMaterial,
  MeshStandardMaterial,
  TorusGeometry,
  TubeGeometry,
  Vector2,
  Vector3,
} from 'three';
import { T7 } from './carVisual.js';
export var EO = new MeshPhysicalMaterial({
  color: 0xf4f6fb,
  metalness: 0.35,
  roughness: 0.14,
  clearcoat: 1,
  clearcoatRoughness: 0.03,
  side: 2,
});
export var ek = new MeshStandardMaterial({ color: 724241, roughness: 0.4, metalness: 0.5, side: 2 });
export var tk = new MeshPhysicalMaterial({
  color: 1319999,
  roughness: 0.03,
  metalness: 0.45,
  clearcoat: 1,
  transparent: !0,
  opacity: 0.42,
  side: 2,
  depthWrite: !1,
});
export var nk = new MeshStandardMaterial({
  color: 793651,
  roughness: 0.08,
  transparent: !0,
  opacity: 0.16,
  side: 2,
  depthWrite: !1,
});
var rk = new MeshStandardMaterial({ color: 1052690, roughness: 0.85 });
export var ik = new MeshStandardMaterial({ color: 0xe6e1d6, roughness: 0.6 });
export var ak = new MeshStandardMaterial({ color: 3488583, roughness: 0.5, metalness: 0.15 });
export var ok = new MeshStandardMaterial({ color: 1315860, roughness: 0.7 });
export var sk = new MeshStandardMaterial({ color: 2501428, metalness: 0.85, roughness: 0.32 });
export var ck = new MeshStandardMaterial({ color: 0xc7ccd6, metalness: 0.9, roughness: 0.26 });
export var lk = new MeshStandardMaterial({ color: 8017462, roughness: 0.45, metalness: 0.15 });
export var uk = new MeshStandardMaterial({ color: 10803, emissive: 54015, emissiveIntensity: 1.25 });
var dk = [
  [-2.15, 0.88, 0.84, 0.84, 0.83],
  [-1.75, 0.98, 0.95, 0.98, 0.9],
  [-1.2, 0.99, 0.96, 1.27, 0.74],
  [-0.6, 0.99, 0.95, 1.47, 0.64],
  [0, 0.99, 0.93, 1.51, 0.63],
  [0.45, 0.99, 0.92, 1.43, 0.65],
  [1, 0.99, 0.9, 1.15, 0.78],
  [1.45, 0.98, 0.87, 0.88, 0.93],
  [1.85, 0.95, 0.78, 0.78, 0.9],
  [2.15, 0.8, 0.62, 0.62, 0.76],
];
function fk(e, t) {
  let n = dk.length,
    r = 1;
  for (; r < n - 1 && dk[r][0] < e;) r++;
  let i = (e) => (dk[e + 1][t] - dk[e][t]) / (dk[e + 1][0] - dk[e][0]),
    a = (e) => {
      let t = i(Math.max(0, e - 1)),
        r = i(Math.min(n - 2, e));
      return t * r <= 0 ? 0 : (2 * t * r) / (t + r);
    },
    [o, s] = [dk[r - 1], dk[r]],
    c = s[0] - o[0],
    l = Math.min(1, Math.max(0, (e - o[0]) / c)),
    u = l * l,
    d = u * l;
  return (2 * d - 3 * u + 1) * o[t] + (d - 2 * u + l) * c * a(r - 1) + (3 * u - 2 * d) * s[t] + (d - u) * c * a(r);
}
export function pk(e) {
  let t = fk(e, 2),
    n = 0.27 + 0.14 * Math.max(0, (Math.abs(e) - 1.9) / 0.25);
  for (let t of [1.45, -1.45]) {
    let r = Math.abs(e - t);
    r < 0.45 && (n = Math.max(n, 0.38 + Math.sqrt(0.2025 - r * r)));
  }
  return { width: fk(e, 1), belt: t, top: Math.max(t, fk(e, 3)), roof: fk(e, 4), floor: Math.min(n, t - 0.08) };
}
function mk(e, t) {
  let n = Math.max(2, Math.ceil((t - e) / 0.05)),
    r = Array.from({ length: n + 1 }, (r, i) => e + ((t - e) * i) / n);
  for (let n of [-1.9, -1, 1, 1.9]) n > e && n < t && r.push(n);
  return r.sort((e, t) => e - t);
}
export function hk(e) {
  return (t) => {
    let n = pk(t),
      r = n.belt - 0.09;
    return [
      [e * (n.width - 0.09), n.floor],
      [e * n.width, Math.min(n.floor + 0.1, r)],
      [e * n.width, r],
      [e * n.width * 0.95, n.belt],
    ];
  };
}
export var gk = (e) => (t) => {
  let n = pk(t);
  return [
    [e * n.width * 0.95, n.belt],
    [e * n.roof, n.top],
  ];
};
export var _k = (e) => {
  let t = pk(e);
  return [
    [t.roof, t.top],
    [-t.roof, t.top],
  ];
};
export var vk = (e) => {
  let t = pk(e);
  return [
    [t.width * 0.95, t.belt],
    [-t.width * 0.95, t.belt],
  ];
};
export var yk = (e) => {
  let t = pk(e),
    n = t.width - 0.09,
    r = 0.27 + 0.14 * Math.max(0, (Math.abs(e) - 1.9) / 0.25);
  return [
    [n, t.floor],
    [0.71, t.floor],
    [0.71, r],
    [-0.71, r],
    [-0.71, t.floor],
    [-n, t.floor],
  ];
};
export function bk(e, t, n, r, i = 0, a = 0) {
  let o = mk(e, t),
    s = o.map(n),
    c = [],
    l = [];
  for (let e = 0; e < s[0].length - 1; e++) {
    let t = c.length / 3;
    s.forEach((n, r) => {
      for (let [t, s] of [n[e], n[e + 1]]) c.push(t, s - i, o[r] - a);
      if (r) {
        let e = t + (r - 1) * 2,
          n = t + r * 2;
        l.push(e, n, e + 1, n, n + 1, e + 1);
      }
    });
  }
  let u = new BufferGeometry();
  return (
    u.setAttribute(`position`, new Float32BufferAttribute(c, 3)),
    u.setIndex(l),
    u.computeVertexNormals(),
    new Mesh(u, r)
  );
}
export function xk(e, t, n, r, i, a = ek, o = 0, s = 0) {
  let c = (e) => n(e).map(([e, t]) => [e + r[0], t + r[1]]),
    l = new Group();
  l.add(bk(e, t, n, i, o, s), bk(e, t, c, a, o, s));
  for (let r of [0, n(e).length - 1]) l.add(bk(e, t, (e) => [n(e)[r], c(e)[r]], i, o, s));
  for (let r of [e, t]) {
    let e = n(r),
      t = c(r),
      a = [];
    for (let n = 1; n < e.length; n++)
      for (let [i, c] of [e[n - 1], t[n - 1], e[n], e[n], t[n - 1], t[n]]) a.push(i, c - o, r - s);
    let u = new BufferGeometry();
    (u.setAttribute(`position`, new Float32BufferAttribute(a, 3)), u.computeVertexNormals(), l.add(new Mesh(u, i)));
  }
  return l;
}
export var Sk = 0.11;
export function Ck(e, t, n, r, i, a, o) {
  let s = new Mesh(new BoxGeometry(e, t, n), r);
  return (s.position.set(i, a, o), s);
}
export function wk(e, t, n, r, i, a = 0, o = 0) {
  return new Mesh(
    new TubeGeometry(
      new CatmullRomCurve3(
        mk(e, t).map((e) => {
          let [t, r] = n(e);
          return new Vector3(t, r - a, e - o);
        }),
      ),
      80,
      r / 2,
      6,
    ),
    i,
  );
}
export var Tk = (e) => (t) => {
  let n = pk(t);
  return [e * (n.width + 0.003), n.belt - 0.09];
};
export var Ek = (e) => (t) => {
  let n = pk(t);
  return [e * n.roof, n.top];
};
export function eA(e, t, n, r) {
  let i = new Vector3(...e),
    a = new Vector3(...t),
    o = Ck(n, n, i.distanceTo(a) + n * 0.5, r, 0, 0, 0);
  return (
    o.position.copy(i).add(a).multiplyScalar(0.5),
    o.quaternion.setFromUnitVectors(new Vector3(0, 0, 1), a.sub(i).normalize()),
    o
  );
}
export var tA = 0.7;
export var nA = 0.52;
export var rA = -1.75;
export var iA = -1.25;
export var aA = 0.6;
export function oA(e) {
  let t = new Group(),
    n = new Group(),
    r = new Mesh(
      new LatheGeometry(
        [
          [0.27, -0.11],
          [0.345, -0.113],
          [0.37, -0.09],
          [0.377, 0],
          [0.37, 0.09],
          [0.345, 0.113],
          [0.27, 0.11],
        ].map(([e, t]) => new Vector2(e, t)),
        56,
      ).rotateZ(Math.PI / 2),
      rk,
    ),
    i = (t, n, r, i) => {
      let a = new Mesh(new CylinderGeometry(t, t, n, 48).rotateZ(Math.PI / 2), r);
      return ((a.position.x = e * i), a);
    },
    a = (t, n, r, i) => {
      let a = new Mesh(new TorusGeometry(t, n, 10, 56).rotateY(Math.PI / 2), r);
      return ((a.position.x = e * i), a);
    };
  n.add(r, i(0.272, 0.17, sk, 0), a(0.262, 0.018, ck, 0.108), a(0.232, 0.006, uk, 0.092));
  for (let t = 0; t < 5; t++) {
    let r = (t / 5) * Math.PI * 2;
    for (let t of [-1, 1]) {
      let i = r + t * 0.09,
        a = r + t * 0.2;
      n.add(
        eA(
          [e * 0.112, Math.sin(i) * 0.05, Math.cos(i) * 0.05],
          [e * 0.104, Math.sin(a) * 0.255, Math.cos(a) * 0.255],
          0.032,
          ck,
        ),
      );
    }
  }
  return (n.add(i(0.072, 0.05, ck, 0.105), a(0.044, 0.006, uk, 0.132)), t.add(n), { pivot: t, spin: n });
}
export function sA(e, t) {
  let n = new Group(),
    r = new Mesh(new CylinderGeometry(0.446, 0.446, 0.27, 32, 1, !0, 0, Math.PI).rotateZ(Math.PI / 2), ek);
  r.position.x = e * 0.845;
  let i = new Mesh(new CircleGeometry(0.446, 32, 0, Math.PI).rotateY(Math.PI / 2), ek);
  return ((i.position.x = e * 0.71), n.add(r, i), n.position.set(0, 0.38, t), n);
}
export function cA(e, t, n, r, i, a, o) {
  let s = new Mesh(new T7(e, t, n, 3, Math.min(e, t, n) * 0.4), r);
  return (s.position.set(i, a, o), s);
}
export function lA(e) {
  let t = new Group(),
    n = new Group(),
    r = new Group(),
    i = Math.sign(e);
  t.position.x = e;
  for (let e of [1, -1])
    t.add(Ck(0.035, 0.04, 0.46, sk, e * 0.16, 0.32, -0.28), Ck(0.035, 0.08, 0.04, sk, e * 0.16, 0.37, -0.09));
  (n.position.set(0, 0.385, -0.52),
    (n.rotation.x = -0.15),
    n.add(cA(0.42, 0.11, 0.54, ik, 0, 0, 0.27), cA(0.36, 0.09, 0.16, ik, 0, 0.035, 0.45)),
    r.position.set(0, 0.43, -0.52),
    (r.rotation.x = -0.36),
    r.add(
      cA(0.4, 0.62, 0.11, ik, 0, 0.31, 0),
      cA(0.32, 0.2, 0.09, ik, 0, 0.16, 0.04),
      cA(0.34, 0.16, 0.08, ik, 0, 0.47, 0.035),
    ));
  for (let e of [1, -1]) {
    n.add(cA(0.11, 0.15, 0.56, ak, e * 0.235, 0.02, 0.28), Ck(0.008, 0.008, 0.44, uk, e * 0.178, 0.064, 0.28));
    let t = cA(0.11, 0.46, 0.19, ak, e * 0.228, 0.25, 0.04);
    ((t.rotation.y = -e * 0.22),
      r.add(t, cA(0.1, 0.2, 0.14, ak, e * 0.205, 0.5, 0.025), Ck(0.022, 0.09, 0.022, ck, e * 0.06, 0.64, -0.01)));
  }
  for (let e of [0.14, 0.27, 0.38]) n.add(Ck(0.32, 0.006, 0.008, ak, 0, 0.057, e));
  for (let e of [0.3, 0.37]) r.add(Ck(0.3, 0.008, 0.006, ak, 0, e, 0.057));
  let a = new Group();
  return (
    a.position.set(0, 0.71, 0.005),
    (a.rotation.x = 0.16),
    a.add(cA(0.27, 0.14, 0.11, ak, 0, 0, 0), cA(0.18, 0.08, 0.04, ik, 0, 0, 0.05)),
    r.add(a, eA([i * 0.16, 0.56, 0.09], [-i * 0.16, 0.06, 0.09], 0.02, sk)),
    t.add(n, r),
    t
  );
}
export function uA(e, t, n, r) {
  let i = new Vector3(...e),
    a = new Vector3(...t),
    o = cA(n, n, i.distanceTo(a) + n * 0.5, r, 0, 0, 0);
  return (
    o.position.copy(i).add(a).multiplyScalar(0.5),
    o.quaternion.setFromUnitVectors(new Vector3(0, 0, 1), a.sub(i).normalize()),
    o
  );
}
