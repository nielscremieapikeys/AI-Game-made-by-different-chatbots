// Recovered from archive/Bayside Island Garage Edition.html (production bundle). Edit freely: this is now the source of truth.
import { Group, Mesh, MeshStandardMaterial, Vector3 } from 'three';
import RAPIER from '@dimforge/rapier3d-compat';
import { loadModelPieces } from '../assets/modelPack.js';
import { e5, t5 } from '../audio/audioEngine.js';
import { mergeGeometries } from '../core/geometry.js';
var d5 = { Leg_L: `legL`, Leg_R: `legR`, Arm_L: `armL`, Arm_R: `armR` };
export function f5(e) {
  let t = new Map();
  for (let n of loadModelPieces(e).pieces) {
    let e = d5[n.id] ?? `body`,
      r = e === `body` ? new Vector3() : n.pivot;
    for (let i of n.parts) {
      let a = i.cls,
        o = i.geometry.clone();
      (e === `body` && o.translate(n.pivot.x, n.pivot.y, n.pivot.z),
        o.deleteAttribute(`glow`),
        o.deleteAttribute(`uv`),
        a !== `other` && o.deleteAttribute(`color`));
      let s = `${e}:${a}`,
        c = t.get(s);
      (c || t.set(s, (c = { limb: e, role: a, pivot: r, list: [] })), c.list.push(o));
    }
  }
  return [...t.values()].map(({ limb: e, role: t, pivot: n, list: r }) => ({
    limb: e,
    role: t,
    pivot: n,
    geometry: mergeGeometries(r),
  }));
}
var p5 = (e) => new MeshStandardMaterial({ color: e, roughness: 0.8 });
export var m5 = {
  jacket: p5(2841994),
  shirt: p5(0xe9e2d0),
  pants: p5(2303534),
  skin: p5(0xc99574),
  hair: p5(2759700),
  other: new MeshStandardMaterial({ vertexColors: !0, roughness: 0.6 }),
};
var h5 = 0.55;
var g5 = 0.3;
export var Walker = class {
  world;
  root = new Group();
  body;
  collider;
  controller;
  limbs = [];
  jacketMaterial = null;
  phase = 0;
  fall = 0;
  heading = 0;
  position = new Vector3();
  constructor(e, t) {
    ((this.world = e),
      (this.body = e.createRigidBody(RAPIER.RigidBodyDesc.kinematicPositionBased().setTranslation(0, -50, 0))),
      (this.collider = e.createCollider(RAPIER.ColliderDesc.capsule(h5, g5), this.body)),
      (this.controller = e.createCharacterController(0.03)),
      this.controller.enableAutostep(0.35, 0.15, !1),
      this.controller.enableSnapToGround(0.4));
    let n = new Map();
    for (let e of [`legL`, `legR`, `armL`, `armR`]) {
      let t = new Group();
      (n.set(e, t), this.root.add(t), this.limbs.push(t));
    }
    for (let e of f5(`person`)) {
      let t = new Mesh(e.geometry, m5[e.role]);
      if (e.role === `jacket`) {
        this.jacketMaterial ||= m5.jacket.clone();
        t.material = this.jacketMaterial;
      }
      t.castShadow = !0;
      let r = n.get(e.limb);
      (r?.position.copy(e.pivot), (r ?? this.root).add(t));
    }
    (t.add(this.root), this.hide());
  }
  // Graphics Module 9: purchased boutique outfits tint only the player's jacket.
  setWardrobeColor(e) {
    if (this.jacketMaterial && e !== null && e !== void 0) this.jacketMaterial.color.set(e);
  }
  show(e, t, n, r) {
    (this.collider.setEnabled(!0),
      this.body.setTranslation({ x: e, y: t + h5 + g5 + 0.05, z: n }, !0),
      this.body.setNextKinematicTranslation({ x: e, y: t + h5 + g5 + 0.05, z: n }),
      this.position.set(e, t, n),
      (this.heading = r),
      (this.fall = 0),
      this.resetPose(),
      (this.root.visible = !0),
      this.sync());
  }
  moveTo(e, t, n, r = this.heading) {
    const position = { x: e, y: t + h5 + g5 + 0.05, z: n };
    this.body.setNextKinematicTranslation(position);
    this.position.set(e, t, n);
    this.heading = r;
    this.sync();
  }
  poseSeat(e = 1, stride = 0) {
    const amount = Math.max(0, Math.min(1, Number(e) || 0));
    const walking = 1 - amount;
    const gait = Math.sin(Number(stride) || 0) * 0.34 * walking;
    if (this.limbs.length < 4) return;
    this.limbs[0].rotation.x = amount * 0.92 + gait;
    this.limbs[1].rotation.x = amount * 0.92 - gait;
    this.limbs[2].rotation.x = -amount * 0.54 - gait * 0.22;
    this.limbs[3].rotation.x = -amount * 0.54 + gait * 0.22;
    this.limbs[2].rotation.z = amount * 0.16 + gait * 0.08;
    this.limbs[3].rotation.z = -amount * 0.16 - gait * 0.08;
    this.root.rotation.z = Math.sin((Number(stride) || 0) * 2) * 0.025 * walking;
    this.root.scale.set(1 - amount * 0.04, 1 - amount * 0.1, 1 - amount * 0.04);
  }
  resetPose() {
    this.limbs.forEach((limb) => limb.rotation.set(0, 0, 0));
    this.root.rotation.z = 0;
    this.root.scale.set(1, 1, 1);
  }
  hide() {
    (this.collider.setEnabled(!1), this.body.setTranslation({ x: 0, y: -50, z: 0 }, !0), (this.root.visible = !1));
  }
  update(e, t, n, r, i) {
    let a = new Vector3(Math.sin(t), 0, Math.cos(t))
        .multiplyScalar(n)
        .addScaledVector(new Vector3(Math.cos(t), 0, -Math.sin(t)), r),
      o = a.lengthSq() > 0.01;
    o && a.normalize();
    let s = o ? (i ? 5.5 : 2.4) : 0;
    ((this.fall = Math.max(-20, this.fall - 9.81 * e)),
      this.controller.computeColliderMovement(this.collider, { x: a.x * s * e, y: this.fall * e, z: a.z * s * e }));
    let c = this.controller.computedMovement();
    this.controller.computedGrounded() && (this.fall = -0.5);
    let l = this.body.translation(),
      u = { x: l.x + c.x, y: l.y + c.y, z: l.z + c.z };
    (this.body.setNextKinematicTranslation(u),
      this.position.set(u.x, u.y - h5 - g5 - 0.03, u.z),
      o && (this.heading += t5(Math.atan2(a.x, a.z) - this.heading) * e5(12, e)),
      (this.phase += s * e * 2.6));
    let d = Math.sin(this.phase) * Math.min(0.8, s * 0.2);
    (this.limbs.forEach((t, n) => {
      t.rotation.x += ((n === 0 || n === 3 ? d : -d) - t.rotation.x) * e5(14, e);
    }),
      this.sync());
  }
  sync() {
    (this.root.position.copy(this.position), (this.root.rotation.y = this.heading));
  }
  dispose() {
    this.world.removeRigidBody(this.body);
  }
};
