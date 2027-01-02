// Recovered from archive/Bayside Island Garage Edition.html (production bundle). Edit freely: this is now the source of truth.
import { onViceBeach } from '../world/viceLayout.js';
import { Quaternion, Vector3 } from 'three';
import RAPIER from '@dimforge/rapier3d-compat';
import { Ex, Tx, e5, wx } from '../audio/audioEngine.js';
import { ROAD_GRID_NODES, d7, o7, p7 } from '../world/layout.js';
import { environmentState } from '../traffic/laneNetwork.js';
import { bT, xT, yT } from '../ui/mapDrawing.js';
import { mA, pA } from './robotaxiModel.js';
import { bA } from '../render/water.js';

// The source SI tunes are preserved on each vehicle. Rapier's raycast chassis is
// a simpler single-body approximation, so its spring rates need a modest adapter
// scale to keep the current collider envelope supported instead of belly-sliding.
// Damping scales by sqrt(k) to preserve approximately the same damping ratio.
export const CYBERCAB_RAPIER_SPRING_SCALE = 1.5;
export const CYBERCAB_RAPIER_DAMPING_SCALE = Math.sqrt(CYBERCAB_RAPIER_SPRING_SCALE);
export var VehiclePhysics = class {
  world;
  spec;
  surfaceAt;
  body;
  vc;
  tuned;
  steerAngle = 0;
  lastVel = new Vector3();
  grace = 30;
  speed = 0;
  gear = 1;
  rpm = 900;
  throttle = 0;
  braking = !1;
  reversing = !1;
  impact = 0;
  shiftTimer = 0;
  wheels;
  position = new Vector3();
  rotation = new Quaternion();
  constructor(e, t, n, r, i, a, o, s) {
    ((this.world = e),
      (this.spec = t),
      (this.surfaceAt = s),
      (this.tuned = (function (e, t) {
        let n = [1, 1.12, 1.24, 1.4][Number(t.parts.engine.split(`.`)[1])] ?? 1,
          r = t.parts.suspension === `suspension.sport`,
          i = t.parts.tyres,
          a =
            i === `tyres.sport`
              ? { asphalt: 1.15, grass: 0.5, sand: 0.42, water: 0.3 }
              : i === `tyres.offroad`
                ? { asphalt: 0.93, grass: 0.85, sand: 0.78, water: 0.4 }
                : { asphalt: 1, grass: 0.68, sand: 0.55, water: 0.35 },
          o = t.parts.spoiler;
        return {
          torque: e.torque * n * (0.55 + 0.45 * t.condition),
          brakeForce: e.brakeForce * (t.parts.brakes === `brakes.sport` ? 1.3 : 1),
          // Rapier multiplies wheel spring/damper coefficients by chassis mass.
          // Convert the source SI rates here so the resulting forces remain in N.
          stiffness: e.sourceSuspension
            ? (((e.sourceSuspension.front.springRateNpm + e.sourceSuspension.rear.springRateNpm) / 2) / e.mass) *
              CYBERCAB_RAPIER_SPRING_SCALE
            : e.stiffness * (r ? 1.25 : 1),
          restLength: e.sourceSuspension?.restLengthM ?? (e.travel + 0.12 - (r ? 0.035 : 0)),
          grip: a,
          rearDownforce: o === `spoiler.wing` ? 1.1 : o === `spoiler.lip` ? 0.4 : 0,
          drag: e.drag * (o === `spoiler.wing` ? 1.08 : 1),
        };
      })(t, n)));
    let c = new Quaternion().setFromAxisAngle(pA, o),
      { length: l, width: u } = t.shape,
      d = t.mass,
      f = RAPIER.RigidBodyDesc.dynamic()
        .setTranslation(r, i, a)
        .setRotation(c)
        .setCanSleep(!1)
        .setCcdEnabled(!0)
        .setAdditionalMassProperties(
          d,
          { x: 0, y: t.comHeight, z: t.drivetrain === `fwd` ? 0.12 : 0 },
          { x: (d * (1.44 + l * l)) / 12, y: (d * (u * u + l * l)) / 12, z: (d * (u * u + 1.44)) / 9 },
          { x: 0, y: 0, z: 0, w: 1 },
        )
        .setAngularDamping(0.35);
    this.body = e.createRigidBody(f);
    let p = t.shape.sill + 0.12,
      m = Math.max(...t.shape.top.map((e) => e[1])),
      h = (t, n, r, i, a) =>
        e.createCollider(
          RAPIER.ColliderDesc.roundCuboid(t - 0.08, n - 0.08, r - 0.08, 0.08)
            .setTranslation(0, i, a)
            .setDensity(0)
            .setFriction(0.25)
            .setRestitution(0.1),
          this.body,
        );
    h(u / 2, (m - p) / 2, l / 2, (m + p) / 2, 0);
    let g = t.shape.cabin;
    (h(
      u * 0.38,
      (g.roof - m) / 2 + 0.08,
      ((g.frontRoof - g.rearRoof) * l) / 4 + 0.3,
      (g.roof + m) / 2 - 0.08,
      ((g.frontRoof + g.rearRoof) * l) / 4,
    ),
      (this.vc = e.createVehicleController(this.body)),
      (this.vc.indexUpAxis = 1),
      (this.vc.setIndexForwardAxis = 2));
    let _ = this.tuned.restLength,
      v = 9.81 / (4 * this.tuned.stiffness),
      y = t.wheelRadius + _ - v,
      b = t.track / 2,
      x = t.wheelbase / 2,
      S = [
        [b, x],
        [-b, x],
        [b, -x],
        [-b, -x],
      ];
    (S.forEach(([e, n], r) => {
      const axleTune = t.sourceSuspension ? (r < 2 ? t.sourceSuspension.front : t.sourceSuspension.rear) : null;
      const springStiffness = axleTune
        ? (axleTune.springRateNpm / d) * CYBERCAB_RAPIER_SPRING_SCALE
        : this.tuned.stiffness;
      const compressionDamping = axleTune
        ? (axleTune.bumpDampingNspm / d) * CYBERCAB_RAPIER_DAMPING_SCALE
        : 0.64 * Math.sqrt(this.tuned.stiffness);
      const reboundDamping = axleTune
        ? (axleTune.reboundDampingNspm / d) * CYBERCAB_RAPIER_DAMPING_SCALE
        : Math.sqrt(this.tuned.stiffness);
      // Rapier exposes one symmetric travel limit; use the larger source-side
      // excursion rather than summing compression and droop into extra travel.
      const maxTravel = t.sourceSuspension
        ? Math.max(t.sourceSuspension.maxCompressionM, t.sourceSuspension.maxDroopM)
        : t.travel;
      (this.vc.addWheel({ x: e, y, z: n }, { x: 0, y: -1, z: 0 }, { x: -1, y: 0, z: 0 }, _, t.wheelRadius),
        this.vc.setWheelSuspensionRestLength(r, _),
        this.vc.setWheelSuspensionStiffness(r, springStiffness),
        this.vc.setWheelSuspensionCompression(r, compressionDamping),
        this.vc.setWheelSuspensionRelaxation(r, reboundDamping),
        this.vc.setWheelMaxSuspensionTravel(r, maxTravel),
        this.vc.setWheelMaxSuspensionForce(r, d * 25),
        this.vc.setWheelSideFrictionStiffness(r, 1));
    }),
      (this.wheels = S.map(([e, n]) => ({
        x: e,
        y: t.wheelRadius,
        z: n,
        steer: 0,
        spin: 0,
        contact: !1,
        surface: `asphalt`,
      }))),
      this.position.set(r, i, a),
      this.rotation.copy(c));
  }
  dispose() {
    (this.world.removeVehicleController(this.vc), this.world.removeRigidBody(this.body));
  }
  get heading() {
    let e = new Vector3(0, 0, 1).applyQuaternion(this.rotation);
    return Math.atan2(e.x, e.z);
  }
  get upright() {
    return new Vector3(0, 1, 0).applyQuaternion(this.rotation).y;
  }
  teleport(e, t, n, r) {
    let i = new Quaternion().setFromAxisAngle(pA, r);
    (this.body.setTranslation({ x: e, y: t, z: n }, !0),
      this.body.setRotation(i, !0),
      this.body.setLinvel({ x: 0, y: 0, z: 0 }, !0),
      this.body.setAngvel({ x: 0, y: 0, z: 0 }, !0),
      this.position.set(e, t, n),
      this.rotation.copy(i),
      this.lastVel.set(0, 0, 0),
      (this.speed = 0),
      (this.gear = 1),
      (this.grace = 30));
  }
  torqueAt(e) {
    let t = e / this.spec.redline;
    return t >= 1 ? 0 : this.tuned.torque * wx(0.65 + 1.25 * t - 1.05 * t * t, 0.55, 1.02);
  }
  update(e, t) {
    let n = this.spec,
      r = this.body.linvel(),
      i = this.body.translation(),
      a = this.body.rotation();
    (this.position.set(i.x, i.y, i.z), this.rotation.set(a.x, a.y, a.z, a.w));
    let o = new Vector3(r.x, r.y, r.z),
      s = new Vector3(0, 0, 1).applyQuaternion(this.rotation);
    this.speed = o.dot(s);
    let c = o.distanceTo(this.lastVel);
    ((this.impact = this.grace > 0 ? 0 : Math.max(0, c - 2.2)), this.grace > 0 && this.grace--, this.lastVel.copy(o));
    let l = 0,
      u = 0;
    ((this.reversing = !1),
      t.forward > 0 && (this.speed < -0.8 ? (u = t.forward) : (l = t.forward)),
      t.back > 0 && (this.speed > 0.8 ? (u = t.back) : t.forward === 0 && ((l = -t.back), (this.reversing = !0))),
      (this.throttle = Math.abs(l)),
      (this.braking = u > 0));
    let d = Math.abs(this.speed) / (2 * Math.PI * n.wheelRadius),
      f = (e) => d * e * n.finalDrive * 60;
    if (((this.shiftTimer = Math.max(0, this.shiftTimer - e)), this.reversing || this.speed < -0.5)) this.gear = -1;
    else {
      this.gear < 1 && (this.gear = 1);
      let e = f(n.gears[this.gear - 1]);
      this.shiftTimer === 0 &&
        (e > n.redline * 0.9 && this.gear < n.gears.length
          ? (this.gear++, (this.shiftTimer = 0.45))
          : this.gear > 1 && f(n.gears[this.gear - 2]) < n.redline * 0.62 && (this.gear--, (this.shiftTimer = 0.3)));
    }
    let p = this.gear === -1 ? mA : n.gears[this.gear - 1],
      m = wx(Math.max(f(p), 900 + this.throttle * 1800), 900, n.redline);
    this.rpm += (m - this.rpm) * e5(12, e);
    let h = (this.torqueAt(Math.max(f(p), 2500)) * p * n.finalDrive * 0.88) / n.wheelRadius;
    ((h *= l), this.gear === -1 && this.speed < -9 && (h = 0));
    let g = n.maxSteer / (1 + (Math.abs(this.speed) / 17) ** 2),
      _ = wx(t.steer, -1, 1) * g,
      v = (_ === 0 ? 2.6 : 1.7) * e;
    this.steerAngle += wx(_ - this.steerAngle, -v, v);
    let y = n.drivetrain === `awd` ? [0, 1, 2, 3] : n.drivetrain === `fwd` ? [0, 1] : [2, 3],
      b = n.drivetrain === `awd` ? [0.2, 0.2, 0.3, 0.3] : [0.5, 0.5, 0.5, 0.5],
      x = 0;
    for (let r = 0; r < 4; r++) {
      let i = this.wheels[r],
        a = r < 2,
        o = new Vector3(i.x, 0, i.z).applyQuaternion(this.rotation).add(this.position);
      i.surface = this.surfaceAt(o.x, o.z);
      let s =
        n.grip * this.tuned.grip[i.surface] * (1 - (i.surface === `asphalt` ? 0.34 : 0.18) * environmentState.wet);
      a || (s *= 1.08 + this.tuned.rearDownforce * Math.min(1, Math.abs(this.speed) / 50) * 0.25);
      let c = t.handbrake && !a;
      (this.vc.setWheelFrictionSlip(r, c ? s * 0.55 : s),
        this.vc.setWheelSideFrictionStiffness(r, c ? 0.45 : 1),
        this.vc.setWheelSteering(r, a ? this.steerAngle : 0));
      let d = y.includes(r) ? h * b[r] : 0,
        f = u * this.tuned.brakeForce * (a ? 0.3 : 0.2) * (1 - 0.28 * environmentState.wet) * e;
      (c && ((f = this.tuned.brakeForce * 0.22 * e), (d = 0)),
        u > 0 && (d = 0),
        l === 0 && u === 0 && !c && (f = (Math.abs(this.speed) < 0.6 ? n.mass * 1.2 : 260) * e),
        this.vc.setWheelEngineForce(r, d),
        this.vc.setWheelBrake(r, f),
        (x += i.surface === `sand` ? 0.035 : i.surface === `grass` ? 0.016 : i.surface === `water` ? 0.2 : 0.004),
        (i.steer = a ? this.steerAngle : 0));
    }
    let S = o.length();
    if (S > 0.3) {
      let t = this.tuned.drag * S + (x * n.mass * 9.81) / S,
        r = o.clone().multiplyScalar(-t * e);
      this.body.applyImpulse({ x: r.x, y: 0, z: r.z }, !0);
    }
    this.vc.updateVehicle(e, RAPIER.QueryFilterFlags.EXCLUDE_SENSORS | RAPIER.QueryFilterFlags.EXCLUDE_DYNAMIC);
    for (let r = 0; r < 4; r++) {
      let i = this.wheels[r],
        a = this.vc.wheelChassisConnectionPointCs(r),
        o = this.vc.wheelSuspensionLength(r) ?? this.tuned.restLength;
      ((i.contact = this.vc.wheelIsInContact(r)), (i.y = (a?.y ?? n.wheelRadius) - o));
      let s = i.contact && l !== 0 && Math.abs(this.speed) < 2;
      i.spin += (this.speed / n.wheelRadius + (s ? l * 4 : 0)) * e * (t.handbrake && r > 1 ? 0 : 1);
    }
  }
};
var gA = 64;
var _A = 46;
export var vA = class {
  roads;
  grid = new Map();
  constructor() {
    ((this.roads = d7.map(bA)),
      this.roads.forEach((e, t) => {
        for (let n = 0; n < e.points.length - 1; n++) {
          let r = e.points[n],
            i = e.points[n + 1],
            a = Math.floor((Math.min(r.x, i.x) - _A) / gA),
            o = Math.floor((Math.max(r.x, i.x) + _A) / gA),
            s = Math.floor((Math.min(r.z, i.z) - _A) / gA),
            c = Math.floor((Math.max(r.z, i.z) + _A) / gA);
          for (let e = a; e <= o; e++)
            for (let r = s; r <= c; r++) {
              let i = `${e}:${r}`,
                a = this.grid.get(i);
              (a || this.grid.set(i, (a = [])), a.push({ road: t, i: n }));
            }
        }
      }));
  }
  near(e, t) {
    let n = new Map(),
      r = this.grid.get(`${Math.floor(e / gA)}:${Math.floor(t / gA)}`);
    if (!r) return n;
    for (let { road: i, i: a } of r) {
      let r = this.roads[i].points[a],
        o = this.roads[i].points[a + 1],
        s = o.x - r.x,
        c = o.z - r.z,
        l = s * s + c * c || 1,
        u = Math.min(1, Math.max(0, ((e - r.x) * s + (t - r.z) * c) / l)),
        d = Math.hypot(e - r.x - s * u, t - r.z - c * u),
        f = n.get(i);
      (!f || d < f.dist) && n.set(i, { dist: d, y: Tx(r.y, o.y, u) });
    }
    return n;
  }
  roadDistance(e, t) {
    return this.sample(e, t).roadDist;
  }
  /**
   * Samples terrain height and nearest-road distance in one spatial query.
   * Terrain cell generation needs both values at every lattice point.
   */
  sample(e, t) {
    let n = xT(e, t),
      r = 0,
      i = 0,
      a = 0,
      d = 1 / 0;
    for (let [n, o] of this.near(e, t)) {
      if (o.dist < d) d = o.dist;
      let e = this.roads[n].halfTotal + 6,
        t = 1 - Ex(e, e + 26, o.dist);
      if (t <= 0) continue;
      let s = t ** 4 + 1e-6;
      ((r += o.y * s), (i += s), (a = Math.max(a, t)));
    }
    return { height: a > 0 ? Tx(n, r / i, a) : n, roadDist: d };
  }
  heightAt(e, t) {
    return this.sample(e, t).height;
  }
  surfaceAt(e, t) {
    if (yA(e, t)) return `asphalt`;
    for (let [n, r] of this.near(e, t)) if (r.dist <= this.roads[n].halfTotal) return `asphalt`;
    if (onViceBeach(e, t)) return `sand`;
    return xT(e, t) < -0.05 ? `water` : bT(e, t) > 0.5 && yT(e, t) < 64 ? `sand` : `grass`;
  }
};
export function yA(e, t) {
  return (
    (e >= o7.x0 && e <= o7.x1 && t >= o7.z0 - 2 && t <= o7.z1) ||
    (Math.abs(e - p7.x) <= 62 && t >= 1089 && t <= 1193) ||
    ROAD_GRID_NODES.some((n) => Math.abs(e - n.x) <= 9 && Math.abs(t - n.z) <= 9)
  );
}
