// Recovered from archive/Bayside Island Garage Edition.html (production bundle). Edit freely: this is now the source of truth.
import {
  CanvasTexture,
  Color,
  Group,
  InstancedMesh,
  Mesh,
  MeshStandardMaterial,
  Object3D,
  SRGBColorSpace,
  ConeGeometry,
  DoubleSide,
} from 'three';
import RAPIER from '@dimforge/rapier3d-compat';
import { loadModelPieces } from '../assets/modelPack.js';
import { f5 } from '../character/walker.js';
import { aD, cD, dD, lD, oD, sD, uD } from '../render/realityView.js';
import { attachVehicleContactShadow } from '../render/contactShadows.js';
var fD = [
  [`sedan`, `#2fb3b0`],
  [`suv`, `#e7e4dc`],
  [`sedan`, `#c33b48`],
  [`suv`, `#22303f`],
  [`sedan`, `#e7e4dc`],
  [`pico`, `#d7a21f`],
  [`sedan`, `#1f4a7a`],
  [`suv`, `#5d6b4c`],
  [`dockhand`, `#c9ccd0`],
  [`sedan`, `#d0668f`],
  [`suv`, `#8f9499`],
  [`pico`, `#e7e4dc`],
];
export var TrafficCars = class {
  scene;
  physics;
  ground;
  templates = new Map();
  cars = new Map();
  constructor(e, t, n, r) {
    ((this.scene = e),
      (this.physics = t),
      (this.ground = n),
      fD.forEach(([e, t]) => {
        let n =
          e === `sedan` || e === `suv`
            ? r
              ? (function (e, t) {
                  let n = e === `sedan` ? 0.94 : 0.9,
                    r = new Color(t),
                    i = new Group(),
                    a = [],
                    o = 0.34;
                  for (let t of loadModelPieces(e).pieces) {
                    let e = t.id.startsWith(`Wheel`),
                      s = e ? new Group() : i;
                    for (let e of t.parts) {
                      let t = e.geometry.clone().scale(n, n, n);
                      (t.deleteAttribute(`glow`), t.deleteAttribute(`uv`));
                      let i =
                        e.cls === `glass`
                          ? sD
                          : e.cls === `head`
                            ? uD
                            : e.cls === `tail`
                              ? cD
                              : e.cls === `paint`
                                ? oD
                                : aD;
                      if (i === oD) {
                        let e = t.getAttribute(`color`);
                        for (let t = 0; t < e.count; t++) e.setXYZ(t, r.r, r.g, r.b);
                      }
                      i !== oD && i !== aD && t.deleteAttribute(`color`);
                      let a = new Mesh(t, i);
                      ((a.castShadow = i === oD), i === cD && (a.name = `tail`), s.add(a));
                    }
                    e &&
                      ((o = t.pivot.y * n),
                      s.position.copy(t.pivot).multiplyScalar(n),
                      (s.name = `wheel${a.length}`),
                      i.add(s),
                      a.push(s));
                  }
                  return { group: i, wheels: a, radius: o };
                })(e, t)
              : dD(e === `sedan` ? `marlin` : `ridgeback`, t)
            : dD(e, t);
        this.templates.set(`${e}${t}`, n);
      }));
  }
  setLights(on) {
    uD.emissiveIntensity = on ? 1.1 : 0.3;
    cD.emissiveIntensity = on ? 0.6 : 0.25;
  }
  create(e) {
    let [t, n] = fD[e.look % fD.length],
      r = this.templates.get(`${t}${n}`),
      i = r.group.clone(!0),
      a = [0, 1, 2, 3].map((e) => i.getObjectByName(`wheel${e}`)),
      o = [];
    i.traverse((e) => {
      e.name === `tail` && o.push(e);
    });
    let s = this.physics.createRigidBody(
      RAPIER.RigidBodyDesc.kinematicPositionBased().setTranslation(e.x, this.ground.heightAt(e.x, e.z) + 0.05, e.z),
    );
    return (
      this.physics.createCollider(RAPIER.ColliderDesc.cuboid(0.9, 0.6, e.half - 0.1).setTranslation(0, 0.85, 0), s),
      attachVehicleContactShadow(i, { shape: { width: t === `suv` ? 2.0 : 1.85, length: Math.max(3.4, e.half * 2.1) } }, { y: 0.04 }),
      this.scene.add(i),
      { root: i, wheels: a, tails: o, radius: r.radius, spin: 0, body: s }
    );
  }
  step(e) {
    let t = new Set();
    for (let n of e) {
      t.add(n.id);
      let e = this.cars.get(n.id);
      e || this.cars.set(n.id, (e = this.create(n)));
      let r = this.ground.heightAt(n.x, n.z) + 0.05;
      (e.body.setNextKinematicTranslation({ x: n.x, y: r, z: n.z }),
        e.body.setNextKinematicRotation({ x: 0, y: Math.sin(n.heading / 2), z: 0, w: Math.cos(n.heading / 2) }));
    }
    for (let [e, n] of this.cars)
      t.has(e) || (this.physics.removeRigidBody(n.body), n.root.removeFromParent(), this.cars.delete(e));
  }
  render(e, t, n, r = 1) {
    for (let i of t) {
      let t = this.cars.get(i.id);
      if (!t || ((t.root.visible = Math.hypot(i.x - n.position.x, i.z - n.position.z) < 260), !t.root.visible))
        continue;
      let a = i.px + (i.x - i.px) * r,
        o = i.pz + (i.z - i.pz) * r,
        s = i.ph + Math.atan2(Math.sin(i.heading - i.ph), Math.cos(i.heading - i.ph)) * r,
        c = Math.sin(s),
        l = Math.cos(s),
        u = this.ground.heightAt(a + c * 1.3, o + l * 1.3),
        d = this.ground.heightAt(a - c * 1.3, o - l * 1.3);
      (t.root.position.set(a, (u + d) / 2 + 0.05, o),
        t.root.rotation.set(Math.atan2(d - u, 2.6), s, 0, `YXZ`),
        (t.spin += (i.v * e) / t.radius));
      for (let e of t.wheels) e.rotation.x = t.spin;
      for (let e of t.tails) e.material = i.braking ? lD : cD;
    }
  }
};
var mD = [0xb8352e, 3039110, 3960914, 0xd9a21f, 7032714, 0xe8e4da, 2303534, 0xc46a3f];
var hD = [0xc99574, 9067068, 0xe0b394, 7029289];
var gD = [2759700, 1184274, 7031338, 0xb08d57, 9276813];
var _D = (e, t) =>
  e === `jacket`
    ? mD[t % mD.length]
    : e === `shirt`
      ? mD[(t + 5) % mD.length]
      : e === `pants`
        ? t % 3
          ? 2764344
          : 6971987
        : e === `skin`
          ? hD[t % hD.length]
          : e === `hair`
            ? gD[t % gD.length]
            : 0xffffff;
export var vD = class {
  ground;
  parts;
  phase = new Map();
  capacity = 64;
  rain = 0;
  umbrellas;
  renderRoot = new Object3D();
  renderPart = new Object3D();
  renderColor = new Color();
  constructor(e, t) {
    ((this.ground = t),
      (this.parts = f5(`personLow`).map(({ geometry: t, limb: n, role: r, pivot: i }) => {
        let a = new InstancedMesh(
          t,
          new MeshStandardMaterial({ roughness: 0.82, vertexColors: r === `other` }),
          this.capacity,
        );
        return ((a.castShadow = !0), (a.frustumCulled = !1), e.add(a), { mesh: a, limb: n, role: r, pivot: i });
      }))),
      (this.umbrellas = new InstancedMesh(new ConeGeometry(0.62, 0.24, 10, 1, true).translate(0, 2.12, 0), new MeshStandardMaterial({ roughness: 0.4, side: DoubleSide }), this.capacity),
      (this.umbrellas.count = 0),
      (this.umbrellas.castShadow = false),
      (this.umbrellas.frustumCulled = false),
      e.add(this.umbrellas));
  }
  render(e, t, n) {
    let r = this.renderRoot,
      i = this.renderPart,
      a = this.renderColor,
      o = 0,
      u = 0;
    for (let s of t) {
      const dx = s.x - n.position.x;
      const dz = s.z - n.position.z;
      if (s.hidden || o >= this.capacity || dx * dx + dz * dz > 19600) continue;
      let t = s.vx * s.vx + s.vz * s.vz > 0.04,
        c = (this.phase.get(s.id) ?? s.look) + (t ? e * s.pace * 4.6 : 0);
      this.phase.set(s.id, c);
      let l = t ? Math.sin(c) * 0.55 : 0;
      (r.position.set(
        s.x,
        this.ground.heightAt(s.x, s.z) + (this.ground.roadDistance(s.x, s.z) < 6 ? 0.04 : 0.17),
        s.z,
      ),
        (r.rotation.y = s.heading),
        r.scale.setScalar(0.95 + (s.look % 5) * 0.022),
        r.updateMatrix());
      for (let e of this.parts)
        (i.position.copy(e.pivot),
          (i.rotation.x = e.limb === `legL` || e.limb === `armR` ? l : e.limb === `body` ? 0 : -l),
          i.updateMatrix(),
          e.mesh.setMatrixAt(o, i.matrix.premultiply(r.matrix)),
          e.mesh.setColorAt(o, a.setHex(_D(e.role, s.look))));
      if ((s.look * 0.381966) % 1 < this.rain) {
        this.umbrellas.setMatrixAt(u, r.matrix);
        this.umbrellas.setColorAt(u++, a.setHex(mD[(s.look + 3) % mD.length]));
      }
      o++;
    }
    this.umbrellas.count = u;
    this.umbrellas.instanceMatrix.needsUpdate = true;
    if (this.umbrellas.instanceColor) this.umbrellas.instanceColor.needsUpdate = true;
    for (let { mesh: e } of this.parts)
      ((e.count = o), (e.instanceMatrix.needsUpdate = !0), e.instanceColor && (e.instanceColor.needsUpdate = !0));
  }
};
export var yD = { n: [0, -1], s: [0, 1], e: [1, 0], w: [-1, 0] };
export function bD(e) {
  let t = document.createElement(`canvas`);
  t.width = t.height = 128;
  let n = t.getContext(`2d`),
    r = (e, t) => {
      ((n.fillStyle = t), n.beginPath(), n.arc(64, 64, e, 0, Math.PI * 2), n.fill());
    };
  if (((n.textAlign = `center`), (n.textBaseline = `middle`), e === `stop`)) {
    ((n.fillStyle = `#c4221c`), n.beginPath());
    for (let e = 0; e < 8; e++) {
      let t = (e + 0.5) * (Math.PI / 4);
      n.lineTo(64 + Math.cos(t) * 63, 64 + Math.sin(t) * 63);
    }
    (n.fill(), (n.fillStyle = `#fff`), (n.font = `700 38px sans-serif`), n.fillText(`STOP`, 64, 66));
  } else if (e === `limit50` || e === `limit70`)
    (r(63, `#c4221c`),
      r(50, `#fff`),
      (n.fillStyle = `#111`),
      (n.font = `700 52px sans-serif`),
      n.fillText(e === `limit50` ? `50` : `70`, 64, 68));
  else if (e === `roundabout`) {
    (r(63, `#1f5fae`), (n.strokeStyle = `#fff`), (n.lineWidth = 11));
    for (let e = 0; e < 3; e++) (n.beginPath(), n.arc(64, 64, 32, e * 2.09, e * 2.09 + 1.5), n.stroke());
  } else
    ((n.fillStyle = `#1f5fae`),
      n.fillRect(2, 2, 124, 124),
      (n.fillStyle = `#fff`),
      n.beginPath(),
      n.moveTo(64, 14),
      n.lineTo(118, 108),
      n.lineTo(10, 108),
      n.fill(),
      (n.fillStyle = `#111`),
      n.beginPath(),
      n.arc(66, 46, 8, 0, Math.PI * 2),
      n.fill(),
      (n.strokeStyle = `#111`),
      (n.lineWidth = 8),
      n.beginPath(),
      n.moveTo(64, 56),
      n.lineTo(60, 76),
      n.lineTo(46, 96),
      n.moveTo(60, 76),
      n.lineTo(76, 96),
      n.moveTo(63, 60),
      n.lineTo(80, 72),
      n.stroke());
  let i = new CanvasTexture(t);
  return ((i.colorSpace = SRGBColorSpace), i);
}
