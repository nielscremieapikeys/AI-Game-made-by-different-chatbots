// Recovered from archive/Bayside Island Garage Edition.html (production bundle). Edit freely: this is now the source of truth.
import {
  BoxGeometry,
  ConeGeometry,
  CylinderGeometry,
  ExtrudeGeometry,
  Matrix4,
  Mesh,
  MeshPhysicalMaterial,
  MeshStandardMaterial,
  PlaneGeometry,
  Quaternion,
  Shape,
  Vector2,
  Vector3,
} from 'three';
import RAPIER from '@dimforge/rapier3d-compat';
import { loadModelPieces } from '../assets/modelPack.js';
import { S5, canvasTexture } from '../core/input.js';
import { VEHICLES } from '../vehicles/catalog.js';
import { _7, p7 } from './layout.js';
import { CarVisual } from '../vehicles/carVisual.js';
export function f9(e, t, n, r, i, a, o, s = 0) {
  return e.createCollider(
    RAPIER.ColliderDesc.cuboid(i, a, o)
      .setTranslation(t, n, r)
      .setRotation({ x: 0, y: Math.sin(s / 2), z: 0, w: Math.cos(s / 2) })
      .setFriction(0.3),
  );
}
export var p9 = class {
  batch;
  x;
  y;
  z;
  yaw;
  m = new Matrix4();
  constructor(e, t, n, r, i = 0) {
    ((this.batch = e),
      (this.x = t),
      (this.y = n),
      (this.z = r),
      (this.yaw = i),
      this.m.compose(
        new Vector3(t, n, r),
        new Quaternion().setFromAxisAngle(new Vector3(0, 1, 0), i),
        new Vector3(1, 1, 1),
      ));
  }
  geo(e, t, n, r, i, a = 0xffffff) {
    (t.translate(n, r, i), t.applyMatrix4(this.m), this.batch.add(e, t, a));
  }
  box(e, t, n, r, i, a, o, s = 0xffffff, c = 0) {
    let l = new BoxGeometry(t, n, r);
    (c > 0 &&
      (function (e, t, n, r, i) {
        let a = e.getAttribute(`uv`),
          o = [
            [r, n],
            [r, n],
            [t, r],
            [t, r],
            [t, n],
            [t, n],
          ];
        for (let e = 0; e < 6; e++)
          for (let t = 0; t < 4; t++) {
            let n = e * 4 + t;
            a.setXY(n, (a.getX(n) * o[e][0]) / i, (a.getY(n) * o[e][1]) / i);
          }
      })(l, t, n, r, c),
      this.geo(e, l, i, a, o, s));
  }
};
export var m9 = 3;
export var h9 = { oaks: [], palms: [], bushes: [] };
export function g9(e, t, n, r, i, a) {
  let o = _7(`parked`, t);
  o.setup.paint = n;
  let s = new CarVisual(
    VEHICLES.find((e) => e.id === t),
    o.setup,
    `low`,
  );
  (s.root.position.set(r, m9 + 0.05, i),
    (s.root.rotation.y = a),
    s.root.updateMatrixWorld(!0),
    s.root.traverse((t) => {
      if (!(t instanceof Mesh)) return;
      let n = t.material,
        r = n.transparent
          ? `glass`
          : n.metalness > 0.6
            ? `metal`
            : n instanceof MeshPhysicalMaterial
              ? `carpaint`
              : `plain`;
      e.batch.add(r, t.geometry.clone().applyMatrix4(t.matrixWorld), n.transparent ? `#3a5060` : n.color);
    }),
    s.dispose());
  let c = s.spec.shape;
  f9(e.world, r, m9 + 0.75, i, c.width / 2, 0.75, c.length / 2, a);
}
export var _9 = 12.8;
export var v9 = 3.2;
var y9 = (e, t) => t[Math.floor(e() * t.length)];
var b9 = [`#f1e3cd`, `#e8c3a0`, `#d9a58b`, `#c8d3c0`, `#b9cbd6`, `#efe7da`, `#e5b57c`, `#d8d2c4`];
var x9 = [`#f4f1ea`, `#e9e6df`, `#dfe3e4`, `#efe9dc`];
var S9 = [`#a4322c`, `#1f5c57`, `#24466e`, `#c58a2c`, `#5b3a63`];
var C9 = [`#a5553d`, `#8d4636`, `#5d6269`, `#b4694a`];
export function w9(e, t, n, r, i, a, o, s = `#10202e`, c = `#f3d9a4`) {
  let l = (function (e, t, n) {
      return S5(
        canvasTexture(1024, 160, 1, (r, i, a) => {
          ((r.fillStyle = t), r.fillRect(0, 0, i, a), (r.fillStyle = n));
          let o = 96;
          do ((r.font = `600 ${o}px "Trebuchet MS", "Segoe UI", sans-serif`), (o -= 4));
          while (r.measureText(e).width > i - 70 && o > 20);
          ((r.textAlign = `center`), (r.textBaseline = `middle`), r.fillText(e, i / 2, a / 2 + 4));
        }),
        !0,
        !1,
      );
    })(t, s, c),
    u = new MeshStandardMaterial({
      map: l,
      emissive: 0xffffff,
      emissiveMap: l,
      emissiveIntensity: 0.1,
      roughness: 0.5,
    });
  e.signs.push(u);
  let d = new Mesh(new PlaneGeometry(n, (n * 160) / 1024), u);
  (d.position.set(r, i, a), (d.rotation.y = o), e.scene.add(d));
}
export function T9(e, t, n, r, i, a = 0, o = 0) {
  let s = Math.cos(t.yaw),
    c = Math.sin(t.yaw);
  f9(e.world, t.x + a * s + o * c, t.y + r / 2, t.z - a * c + o * s, n / 2, r / 2, i / 2, t.yaw);
}
function E9(e, t, n, r, i, a) {
  let o = Math.max(2, Math.round(n / 0.9));
  for (let s = 0; s < o; s++) {
    let c = new BoxGeometry(n / o, 0.08, 1.5);
    (c.rotateX(0.36),
      e.geo(`plain`, c, -n / 2 + (n / o) * (s + 0.5), r + t() * 0.005, i + 0.68, s % 2 ? `#efe8d8` : a));
  }
}
export function eS(e, t, n, r) {
  let i = Math.max(1, Math.floor(n / 5)),
    a = n / i;
  for (let o = 0; o < i; o++) {
    let i = -n / 2 + a * (o + 0.5);
    (e.box(`glass`, a - 0.9, 2.5, 0.12, i, 1.45, r + 0.02, `#9fc0d0`),
      e.box(`plain`, a - 0.7, 0.3, 0.2, i, 0.15, r + 0.05, `#4a4540`),
      e.box(`metal`, 0.07, 2.5, 0.16, i, 1.45, r + 0.04, `#3a3d40`),
      E9(e, t, a - 0.6, 3.05, r, y9(t, S9)));
  }
}
export function tS(e, t, n, r, i) {
  let a = 3 + Math.floor(n() * 4),
    o = a * v9 + 0.6,
    s = y9(n, b9),
    c = n() < 0.55 ? `classic` : `modern`;
  (t.box(c, r, o - v9, i, 0, v9 + (o - v9) / 2, 0, s, _9),
    t.box(`plain`, r - 0.3, v9, i - 0.3, 0, v9 / 2, 0, `#d5cdbd`),
    t.box(`plain`, r + 0.5, 0.3, i + 0.5, 0, v9, 0, `#e9e3d6`),
    t.box(`plain`, r + 0.6, 0.35, i + 0.6, 0, o, 0, `#ded7c8`),
    t.box(`plain`, r, 0.7, 0.25, 0, o + 0.5, i / 2 - 0.12, s),
    t.box(`plain`, r, 0.7, 0.25, 0, o + 0.5, -i / 2 + 0.12, s),
    t.box(`plain`, 0.25, 0.7, i, r / 2 - 0.12, o + 0.5, 0, s),
    t.box(`plain`, 0.25, 0.7, i, -r / 2 + 0.12, o + 0.5, 0, s),
    eS(t, n, r - 0.8, i / 2 - 0.15));
  let l = n() < 0.7,
    u = Math.floor(r / v9);
  for (let e = 1; l && e < a; e++)
    for (let n = e % 2; n < u; n += 2) {
      let a = -r / 2 + (r / u) * (n + 0.5),
        o = e * v9 + 0.35;
      (t.box(`plain`, 2.5, 0.14, 1.1, a, o, i / 2 + 0.55, `#dcd6c9`),
        t.box(`metal`, 2.5, 0.05, 0.05, a, o + 1, i / 2 + 1.07, `#2c3236`));
      for (let e = 0; e <= 8; e++)
        t.box(`metal`, 0.04, 0.95, 0.04, a - 1.23 + e * 0.307, o + 0.5, i / 2 + 1.07, `#2c3236`);
    }
  ((function (e, t, n, r, i) {
    for (let a = 0; a < 2 + t() * 3; a++) {
      let a = 0.9 + t() * 1.6;
      e.box(`metal`, a, 0.6 + t() * 0.7, a * 0.8, (t() - 0.5) * (n - 4), i + 0.4, (t() - 0.5) * (r - 4), `#aeb2b4`);
    }
    e.box(`plain`, 2.6, 2.4, 2.6, -n / 2 + 2.4, i + 1.2, -r / 2 + 2.4, `#c9c4b8`);
  })(t, n, r, i, o),
    T9(e, t, r, o, i));
}
export function nS(e, t, n, r, i) {
  let a = (2 + Math.floor(n() * 2)) * v9,
    o = y9(n, b9);
  (t.box(`classic`, r, a, i, 0, a / 2, 0, o, _9),
    t.box(`plain`, r + 0.15, 0.5, i + 0.15, 0, 0.25, 0, `#8f877a`),
    t.box(`plain`, r + 0.35, 0.22, i + 0.35, 0, a, 0, `#eee8dc`));
  let s = 1.8 + n() * 1.4,
    c = new ExtrudeGeometry(new Shape([new Vector2(-i / 2 - 0.4, 0), new Vector2(i / 2 + 0.4, 0), new Vector2(0, s)]), {
      depth: r + 0.5,
      bevelEnabled: !1,
    });
  (c.translate(0, 0, -(r + 0.5) / 2), c.rotateY(Math.PI / 2));
  let l = c.getAttribute(`uv`);
  for (let e = 0; e < l.count; e++) l.setXY(e, l.getX(e) / 3, l.getY(e) / 3);
  (t.geo(`roof`, c, 0, a + 0.1, 0, y9(n, C9)),
    t.box(`plain`, 0.7, 1.6, 0.7, r * 0.28, a + s * 0.7, -i * 0.12, `#b58a70`));
  let u = -r / 2 + 1.5;
  (t.box(`plain`, 1.5, 2.6, 0.18, u, 1.3, i / 2 + 0.03, `#efe8da`),
    t.box(`plain`, 1.15, 2.35, 0.22, u, 1.18, i / 2 + 0.05, y9(n, S9)),
    t.box(`concrete`, 1.8, 0.18, 0.9, u, 0.09, i / 2 + 0.45, `#cfc9bd`),
    n() < 0.6 && E9(t, n, 2.2, 3, i / 2 - 0.05, y9(n, S9)),
    T9(e, t, r, a + 0.4, i));
}
export function rS(e, t, n, r, i) {
  let a = v9 * (6 + Math.floor(n() * 4)),
    o = v9 * 2;
  (t.box(`plain`, r, 6.4, i, 0, 3.2, 0, `#cfd3d4`),
    eS(t, n, r - 2, i / 2 + 0.02),
    t.box(`glassTower`, r - 3, a, i - 3, 0, 6.4 + a / 2, 0, `#c4d8e4`, _9),
    t.box(`glassTower`, r - 9, o, i - 9, 0, 6.4 + a + o / 2, 0, `#c4d8e4`, _9));
  for (let e = 6.4; e <= 6.4 + a; e += v9 * 2) t.box(`metal`, r - 2.7, 0.16, i - 2.7, 0, e, 0, `#dfe4e6`);
  for (let e of [-1, 1]) t.box(`metal`, 0.35, a, 0.35, e * (r / 2 - 1.5), 6.4 + a / 2, i / 2 - 1.5, `#e8ecee`);
  (t.box(`metal`, 0.15, 7, 0.15, 0, 6.4 + a + o + 3.5, 0, `#b9bfc2`),
    T9(e, t, r, 6.4, i),
    T9(e, t, r - 3, a + 6.4, i - 3));
}
export function iS(e, t, n, r, i) {
  let a = y9(n, x9);
  (t.box(`modern`, r, 3.6, i * 0.6, 0, 1.8, -i * 0.2, a, _9),
    t.box(`plain`, r + 1.2, 0.28, i * 0.6 + 1.2, 0, 3.75, -i * 0.2, `#f7f5ef`),
    t.box(`modern`, r * 0.62, v9, i * 0.45, -r * 0.14, 5.450000000000001, -i * 0.26, a, _9),
    t.box(`plain`, r * 0.62 + 1.4, 0.28, i * 0.45 + 1.4, -r * 0.14, 7.2, -i * 0.24, `#f7f5ef`),
    t.box(`glass`, r * 0.5, 2.6, 0.12, r * 0.14, 1.35, i * 0.1 + 0.05, `#a9c9d6`));
  for (let e = 0; e < 9; e++) t.box(`plain`, 0.12, v9, 0.14, -r * 0.45 + e * 0.3, v9 / 2, i * 0.1 + 0.08, `#8a6440`);
  (t.box(`concrete`, r * 0.7, 0.16, i * 0.34, 0, 0.08, i * 0.28, `#d9d3c6`),
    t.box(`water`, r * 0.42, 0.05, i * 0.2, r * 0.05, 0.18, i * 0.3, `#2fb4c2`),
    t.box(`plain`, r + 3, 1.1, 0.3, 0, 0.55, -i / 2 - 0.6, `#d8d0c0`),
    T9(e, t, r, 7, i * 0.6, 0, -i * 0.2));
}
export function aS(e, t, n, r, i, a) {
  let o = i * 0.55,
    s = -i / 2 + o / 2,
    c = -i / 2 + o;
  (t.box(`plain`, r, 4.4, o, 0, 2.2, s, y9(n, b9)),
    t.box(`plain`, r + 0.8, 0.3, o + 0.8, 0, 4.5, s, `#f0ebe0`),
    eS(t, n, r - 0.8, c),
    t.box(`concrete`, r, 0.14, i - o, 0, 0.07, c + (i - o) / 2, `#cbb89c`));
  let l = y9(n, S9);
  for (let e = -r / 2 + 2.2; e < r / 2 - 1.5; e += 3.8) {
    let r = c + 3.4 + n();
    (t.geo(`plain`, new CylinderGeometry(0.62, 0.62, 0.06, 12), e, 0.82, r, `#e8e4da`),
      t.geo(`metal`, new CylinderGeometry(0.05, 0.05, 2.6, 6), e, 1.3, r, `#888c90`),
      t.geo(`plain`, new ConeGeometry(1.5, 0.55, 8, 1, !0), e, 2.7, r, n() < 0.5 ? l : `#efe8d8`));
    for (let n of [-1, 1])
      (t.box(`plain`, 0.45, 0.08, 0.45, e + n * 0.95, 0.48, r, `#5a4634`),
        t.box(`plain`, 0.07, 0.55, 0.45, e + n * 1.18, 0.77, r, `#5a4634`));
  }
  let u = Math.cos(t.yaw),
    d = Math.sin(t.yaw),
    f = c + 0.3;
  (w9(e, a, Math.min(r * 0.7, 9), t.x + f * d, t.y + 3.75, t.z + f * u, t.yaw), T9(e, t, r, 4.4, o, 0, s));
}
export function oS(e, t, n, r, i, a) {
  let o = loadModelPieces(t);
  for (let t of o.pieces)
    for (let a of t.parts)
      e.batch.addColored(a.cls, a.geometry.clone().translate(t.pivot.x + n, t.pivot.y + r, t.pivot.z + i));
  f9(e.world, n, r + o.size.y / 2, i, o.size.x / 2 - 0.4, o.size.y / 2, o.size.z / 2 - 0.6);
  let s = new p9(e.batch, n, r, i + o.size.z / 2 + 3.2);
  (s.box(`plain`, 5.6, 0.45, 0.4, 0, 0.22, 0, `#e9e2d4`),
    s.box(`plain`, 5.2, 0.95, 0.22, 0, 0.92, 0, `#14222f`),
    w9(e, a, 5, n, r + 0.92, i + o.size.z / 2 + 3.33, 0, `#14222f`, `#ff9fd0`),
    f9(e.world, n, r + 0.7, i + o.size.z / 2 + 3.2, 2.8, 0.7, 0.2));
}
export var { x: sS, z: cS, width: lS, depth: uS, height: dS, doorX: fS, doorWidth: pS, doorHeight: mS } = p7;
export var hS = 3.08;
var gS = (e, t, n = 0) => ({ x: sS + e, y: hS + 0.02, z: cS + t, heading: n });
export var _S = [
  gS(-17, -11.5),
  gS(-10.5, -11.5),
  gS(-4, -11.5),
  gS(2.5, -11.5),
  gS(-17, -1, Math.PI / 2),
  gS(-17, 7, Math.PI / 2),
];
export var vS = gS(fS, 2);
export function yS(e, t) {
  return Math.abs(e - sS) < lS / 2 - 0.3 && Math.abs(t - cS) < uS / 2 - 0.3;
}
