// Recovered from archive/Bayside Island Garage Edition.html (production bundle). Edit freely: this is now the source of truth.
import {
  BoxGeometry,
  CylinderGeometry,
  Mesh,
  MeshPhysicalMaterial,
  MeshStandardMaterial,
  PointLight,
  TorusGeometry,
} from 'three';
import { e5 } from '../audio/audioEngine.js';
import { e7, t7 } from '../garage/parts.js';
import { VEHICLES, r7 } from '../vehicles/catalog.js';
import { _7 } from './layout.js';
import { _S, cS, dS, f9, fS, hS, lS, mS, p9, pS, sS, uS, w9 } from './buildingKit.js';
export var Garage = class {
  door;
  doorCollider;
  lights = [];
  openness = 0;
  constructor(e) {
    let { batch: t, world: n, scene: r } = e,
      i = new p9(t, sS, 3, cS),
      a = `#d9dbdc`,
      o = `#23282d`,
      s = (e, t, r, i, a, o) => f9(n, sS + i, 3 + a, cS + o, e / 2, t / 2, r / 2),
      c = (e, t, n, r, a, o, c, l = `plain`, u = !0) => {
        (i.box(l, e, t, n, r, a, o, c, l === `concrete` ? 4 : 0), u && s(e, t, n, r, a, o));
      };
    (i.box(`concrete`, lS, 0.1, uS, 0, hS - 3 - 0.05, 0, `#c2c5c7`, 6), s(lS, 0.5, uS, 0, hS - 3 - 0.25, 0));
    let l = (e, t, n, r, a = `#e8c24a`) => i.box(`plain`, e, 0.012, t, n, 0.09, r, a);
    (_S.forEach((e) => {
      let t = e.x - sS,
        n = e.z - cS,
        r = e.heading !== 0;
      for (let e of [-1, 1]) l(r ? 5.6 : 0.1, r ? 0.1 : 5.6, t + (r ? 0 : e * 3), n + (r ? e * 3 : 0));
    }),
      l(0.14, 13, fS - 4.6, 11),
      l(0.14, 13, fS + 4.6, 11),
      i.geo(`plain`, new CylinderGeometry(3.9, 4, 0.02, 48), fS, 0.09, 2, `#2b3137`),
      i.geo(`lamp`, new TorusGeometry(4.05, 0.035, 6, 64).rotateX(Math.PI / 2), fS, 0.11, 2, `#8fd8ff`),
      c(lS, dS, 0.5, 0, dS / 2, -uS / 2, a, `concrete`),
      c(0.5, dS, uS, -lS / 2, dS / 2, 0, a, `concrete`),
      c(0.5, dS, uS, lS / 2, dS / 2, 0, a, `concrete`));
    let u = lS / 2 + fS - pS / 2,
      d = lS / 2 - fS - pS / 2;
    for (let [e, t] of [
      [u, -lS / 2 + u / 2],
      [d, lS / 2 - d / 2],
    ]) {
      (c(e, 1, 0.5, t, 0.5, uS / 2, o), c(e, dS - 5.2, 0.5, t, 5.2 + (dS - 5.2) / 2, uS / 2, o));
      for (let n = 0; n <= 4; n++) i.box(`metal`, 0.14, 4.2, 0.3, t - e / 2 + (e * n) / 4, 3.1, uS / 2, `#2c3237`);
      let n = new Mesh(
        new BoxGeometry(e - 0.2, 4.2, 0.06),
        new MeshPhysicalMaterial({
          color: 0xbfe0ee,
          transparent: !0,
          opacity: 0.18,
          roughness: 0.02,
          metalness: 0.3,
          depthWrite: !1,
        }),
      );
      (n.position.set(sS + t, 6.1, cS + uS / 2), r.add(n), s(e, 4.2, 0.5, t, 3.1, uS / 2));
    }
    c(pS, dS - mS, 0.5, fS, mS + (dS - mS) / 2, uS / 2, o);
    for (let e of [-1, 1]) i.box(`lamp`, 0.12, mS, 0.12, fS + e * (pS / 2 + 0.15), mS / 2, uS / 2 + 0.3, `#8fd8ff`);
    (c(lS + 1.2, 0.4, uS + 1.2, 0, dS + 0.2, 0, `#353b41`, `metal`),
      i.box(`plain`, lS + 1.4, 0.5, 0.2, 0, dS - 0.1, uS / 2 + 0.62, `#c9473d`));
    for (let e = -15; e <= 15; e += 10) i.box(`metal`, 3, 0.5, 5, e, dS + 0.65, -3, `#9aa1a6`);
    w9(e, `BAYSIDE  ISLAND GARAGE`, 17, sS + fS, 9.55, cS + uS / 2 + 0.28, 0, `#0c1a26`, `#ffffff`);
    for (let e = -18; e <= 18; e += 7.2)
      (i.box(`lamp`, 0.35, 0.08, 26, e, dS - 0.18, 0, `#f4fbff`),
        i.box(`metal`, 0.18, 0.35, uS - 1, e + 3.6, dS - 0.25, 0, `#4a5157`));
    (i.box(`plain`, 30, 2.2, 0.1, -6, 3.4, -uS / 2 + 0.32, `#1b2a38`),
      i.box(`lamp`, 30, 0.07, 0.12, -6, 4.55, -uS / 2 + 0.34, `#8fd8ff`),
      w9(e, `THE COLLECTION`, 9, sS - 6, 6.4, cS - uS / 2 + 0.4, 0, `#1b2a38`, `#f3d9a4`));
    for (let e of [-1, 1]) {
      c(0.35, 3.8, 0.45, 15 + e * 1.9, 1.9, -9, `#c9473d`, `metal`);
      for (let t of [-1, 1]) i.box(`metal`, 1.3, 0.12, 0.18, 15 + e * 1.15, 0.45, -9 + t * 0.7, `#2c3237`);
    }
    (i.box(`metal`, 4.2, 0.2, 0.3, 15, 3.9, -9, `#c9473d`),
      c(1.2, 1, 7, lS / 2 - 1, 0.5, -8, `#59636b`, `metal`),
      i.box(`plain`, 1.3, 0.08, 7.1, lS / 2 - 1, 1.05, -8, `#8a6440`));
    for (let e = 0; e < 3; e++) {
      c(0.9, 1.5, 1.5, lS / 2 - 0.85, 0.75, -1 + e * 1.8, `#b8352e`, `metal`);
      for (let t = 0; t < 4; t++)
        i.box(`metal`, 0.05, 0.05, 1.2, lS / 2 - 1.33, 0.35 + t * 0.33, -1 + e * 1.8, `#d5d9dc`);
    }
    i.box(`plain`, 0.08, 2, 6, lS / 2 - 0.32, 2.6, -8, `#2b3238`);
    for (let e = 0; e < 24; e++)
      i.box(
        `metal`,
        0.08,
        0.35 + (e % 4) * 0.12,
        0.08,
        lS / 2 - 0.4,
        2.3 + (e % 3) * 0.35,
        -10.6 + e * 0.22,
        `#c6cbce`,
      );
    for (let e = 0; e < 3; e++) {
      i.box(`metal`, 1, 0.08, 5.4, lS / 2 - 0.9, 0.5 + e * 1.05, 10, `#3a4046`);
      for (let t = 0; t < 6; t++)
        i.geo(`plain`, new TorusGeometry(0.3, 0.14, 8, 18), lS / 2 - 0.9, 0.98 + e * 1.05, 7.7 + t * 0.92, `#15161a`);
    }
    (s(1.1, 3, 5.6, lS / 2 - 0.9, 1.5, 10),
      i.geo(`metal`, new CylinderGeometry(0.55, 0.55, 1.8, 14).rotateZ(Math.PI / 2), 9, 0.8, -uS / 2 + 1.1, `#2e5f86`),
      c(3.2, 0.5, 1.1, 14, 0.35, 13.5, `#31414f`),
      i.box(`plain`, 3.2, 0.7, 0.3, 14, 0.85, 14, `#31414f`),
      i.box(`plain`, 1.4, 0.45, 0.8, 14, 0.25, 11.9, `#8a6440`),
      (this.door = new Mesh(
        new BoxGeometry(pS, mS, 0.18),
        new MeshStandardMaterial({ color: 9279133, metalness: 0.8, roughness: 0.38 }),
      )));
    for (let e = 1; e < 9; e++) {
      let t = new Mesh(
        new BoxGeometry(pS, 0.05, 0.22),
        new MeshStandardMaterial({ color: 4212300, metalness: 0.7, roughness: 0.5 }),
      );
      ((t.position.y = -mS / 2 + (mS * e) / 9), this.door.add(t));
    }
    ((this.door.castShadow = !0),
      this.door.position.set(sS + fS, 3 + mS / 2, cS + uS / 2),
      r.add(this.door),
      (this.doorCollider = f9(n, sS + fS, 3 + mS / 2, cS + uS / 2, pS / 2, mS / 2, 0.2)));
    for (let [e, t] of [
      [-12, -7],
      [12, -7],
      [-9, 8],
      [11, 8],
    ]) {
      let n = new PointLight(0xeaf4ff, 0, 30, 1.6);
      (n.position.set(sS + e, 9.4, cS + t), r.add(n), this.lights.push(n));
    }
  }
  get doorOpen() {
    return this.openness;
  }
  update(e, t, n, r = t, i = n) {
    let a = (e, t) => Math.hypot(e - (sS + fS), t - (cS + uS / 2)) < 22,
      o = a(t, n) || a(r, i);
    ((this.openness += (+!!o - this.openness) * e5(3.2, e)),
      (this.door.position.y = 3 + mS / 2 + this.openness * (mS - 0.35)),
      (this.door.scale.y = 1 - this.openness * 0.86),
      this.doorCollider.setEnabled(this.openness < 0.82));
    let s = Math.hypot(t - sS, n - cS) < 70;
    for (let e of this.lights) e.intensity = s ? 36 : 0;
  }
};
export var xS = { 3: 15e3, 4: 3e4, 5: 5e4 };
export var SS = (e) => `$${Math.round(e).toLocaleString(`en-US`)}`;
var CS = (e, t) => e.cars.find((e) => e.uid === t);
var wS = (e, t) => ({ ok: !1, message: `You need ${SS(e - t.balance)} more.` });
export function TS(e, t) {
  return { ...e, paint: t.paint ?? e.paint, finish: t.finish ?? e.finish, parts: { ...e.parts, ...t.parts } };
}
export function ES(e, t) {
  let n = 0;
  ((t.paint && t.paint !== e.setup.paint) || (t.finish && t.finish !== e.setup.finish)) && (n += 900);
  for (let [r, i] of Object.entries(t.parts ?? {}))
    i === e.setup.parts[r] || i === e7[r] || e.ownedParts.includes(i) || (n += t7(i)?.price ?? 0);
  return n;
}
export function eC(e, t, n, r) {
  let i = CS(e, n);
  if (!i) return { ok: !1, message: `That car is not in your collection.` };
  for (let [e, t] of Object.entries(r.parts ?? {}))
    if (t7(t)?.slot !== e) return { ok: !1, message: `That part does not fit.` };
  let a = ES(i, r);
  if (!t.trySpend(a)) return wS(a, t);
  for (let e of Object.values(r.parts ?? {}))
    (t7(e)?.price ?? 0) > 0 && !i.ownedParts.includes(e) && i.ownedParts.push(e);
  return ((i.setup = TS(i.setup, r)), { ok: !0, message: a ? `Fitted for ${SS(a)}.` : `Fitted.` });
}
export function tC(e, t, n) {
  let r = VEHICLES.find((e) => e.id === n);
  if (!r) return { ok: !1, message: `Unknown model.` };
  if (e.cars.length >= e.capacity) return { ok: !1, message: `The garage is full. Expand it or sell a car.` };
  if (!t.trySpend(r.price)) return wS(r.price, t);
  let i = e.cars.length + 1;
  for (; CS(e, `car-${i}`);) i++;
  return (e.cars.push(_7(`car-${i}`, n)), { ok: !0, message: `${r.name} added to your collection.` });
}
export function nC(e) {
  let t = e.ownedParts.reduce((e, t) => e + (t7(t)?.price ?? 0), 0),
    n = r7(e.modelId).price * 0.65 + t * 0.35;
  return Math.round(n * (0.5 + 0.5 * e.setup.condition));
}
export function rC(e, t, n) {
  let r = CS(e, n);
  if (!r) return { ok: !1, message: `That car is not in your collection.` };
  if (e.cars.length <= 1) return { ok: !1, message: `You cannot sell your only car.` };
  if (e.activeCar === n) return { ok: !1, message: `Switch to another car before selling this one.` };
  let i = nC(r);
  return ((e.cars = e.cars.filter((e) => e.uid !== n)), t.add(i), { ok: !0, message: `Sold for ${SS(i)}.` });
}
export function iC(e) {
  return Math.ceil((1 - e.setup.condition) * r7(e.modelId).price * 0.12);
}
export function aC(e, t, n) {
  let r = CS(e, n);
  if (!r) return { ok: !1, message: `That car is not in your collection.` };
  let i = iC(r);
  return i === 0
    ? { ok: !1, message: `Nothing to repair.` }
    : t.trySpend(i)
      ? ((r.setup.condition = 1), { ok: !0, message: `Repaired for ${SS(i)}.` })
      : wS(i, t);
}
export function oC(e, t) {
  let n = xS[e.capacity];
  return e.capacity >= 6 || n === void 0
    ? { ok: !1, message: `The garage is at full size.` }
    : t.trySpend(n)
      ? (e.capacity++, { ok: !0, message: `Garage expanded to ${e.capacity} places.` })
      : wS(n, t);
}
