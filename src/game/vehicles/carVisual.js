// Recovered from archive/Bayside Island Garage Edition.html (production bundle). Edit freely: this is now the source of truth.
import {
  BoxGeometry,
  BufferGeometry,
  Color,
  CylinderGeometry,
  Float32BufferAttribute,
  Group,
  LatheGeometry,
  Mesh,
  MeshBasicMaterial,
  MeshPhysicalMaterial,
  MeshStandardMaterial,
  PlaneGeometry,
  ShapeUtils,
  SphereGeometry,
  TorusGeometry,
  Vector2,
  Vector3,
} from 'three';
import { i7 } from './catalog.js';
import { w7 } from '../economy/save.js';
import { __bsBlob } from '../game/visualExtras.js';
import { createCybercabModel, addPoliceLightbar, setPoliceLightbar } from './cybercabModel.js';
export var T7 = class e extends BoxGeometry {
  constructor(e = 1, t = 1, n = 1, r = 2, i = 0.1) {
    let a = r * 2 + 1;
    if (
      ((i = Math.min(e / 2, t / 2, n / 2, i)),
      super(1, 1, 1, a, a, a),
      (this.type = `RoundedBoxGeometry`),
      (this.parameters = { width: e, height: t, depth: n, segments: r, radius: i }),
      a === 1)
    )
      return;
    let o = this.toNonIndexed();
    ((this.index = null),
      (this.attributes.position = o.attributes.position),
      (this.attributes.normal = o.attributes.normal),
      (this.attributes.uv = o.attributes.uv));
    let s = new Vector3(),
      c = new Vector3(),
      l = new Vector3(e, t, n).divideScalar(2).subScalar(i),
      u = this.attributes.position.array,
      d = this.attributes.normal.array,
      f = this.attributes.uv.array,
      p = u.length / 6,
      m = new Vector3(),
      h = 0.5 / a;
    for (let r = 0, a = 0; r < u.length; r += 3, a += 2)
      switch (
        (s.fromArray(u, r),
        c.copy(s),
        (c.x -= Math.sign(c.x) * h),
        (c.y -= Math.sign(c.y) * h),
        (c.z -= Math.sign(c.z) * h),
        c.normalize(),
        (u[r + 0] = l.x * Math.sign(s.x) + c.x * i),
        (u[r + 1] = l.y * Math.sign(s.y) + c.y * i),
        (u[r + 2] = l.z * Math.sign(s.z) + c.z * i),
        (d[r + 0] = c.x),
        (d[r + 1] = c.y),
        (d[r + 2] = c.z),
        Math.floor(r / p))
      ) {
        case 0:
          (m.set(1, 0, 0), (f[a + 0] = w7(m, c, `z`, `y`, i, n)), (f[a + 1] = 1 - w7(m, c, `y`, `z`, i, t)));
          break;
        case 1:
          (m.set(-1, 0, 0), (f[a + 0] = 1 - w7(m, c, `z`, `y`, i, n)), (f[a + 1] = 1 - w7(m, c, `y`, `z`, i, t)));
          break;
        case 2:
          (m.set(0, 1, 0), (f[a + 0] = 1 - w7(m, c, `x`, `z`, i, e)), (f[a + 1] = w7(m, c, `z`, `x`, i, n)));
          break;
        case 3:
          (m.set(0, -1, 0), (f[a + 0] = 1 - w7(m, c, `x`, `z`, i, e)), (f[a + 1] = 1 - w7(m, c, `z`, `x`, i, n)));
          break;
        case 4:
          (m.set(0, 0, 1), (f[a + 0] = 1 - w7(m, c, `x`, `y`, i, e)), (f[a + 1] = 1 - w7(m, c, `y`, `x`, i, t)));
          break;
        case 5:
          (m.set(0, 0, -1), (f[a + 0] = w7(m, c, `x`, `y`, i, e)), (f[a + 1] = 1 - w7(m, c, `y`, `x`, i, t)));
      }
  }
  static fromJSON(t) {
    return new e(t.width, t.height, t.depth, t.segments, t.radius);
  }
};
var E7 = 64;
var e9 = new Map();
function t9(e, t) {
  let n = e9.get(e);
  return (n || e9.set(e, (n = t())), n);
}
var n9 = new MeshStandardMaterial({ color: 789775, roughness: 0.75, metalness: 0.1 });
var r9 = new MeshStandardMaterial({ color: 1316120, roughness: 0.92 });
var i9 = new MeshStandardMaterial({ color: 0xe4e8ea, roughness: 0.12, metalness: 1 });
var a9 = new MeshStandardMaterial({ color: 9212052, roughness: 0.4, metalness: 0.9 });
var o9 = new MeshStandardMaterial({ color: 0xc92a1d, roughness: 0.4, metalness: 0.3 });
function s9(e, t, n) {
  let r = [],
    i = [],
    a = e[0].pts.length;
  for (let t of e) for (let [e, n] of t.pts) r.push(e, n, t.z);
  for (let n = 0; n < e.length - 1; n++)
    for (let e = 0; e < a - 1; e++) {
      if (!t(n, e)) continue;
      let r = n * a + e,
        o = r + 1,
        s = r + a,
        c = s + 1;
      i.push(r, o, s, o, c, s);
    }
  if (n)
    for (let [t, n] of [
      [0, !0],
      [e.length - 1, !1],
    ]) {
      let a = r.length / 3,
        o = e[t];
      for (let [e, t] of o.pts) r.push(e, t, o.z);
      let s = ShapeUtils.triangulateShape(
        o.pts.map(([e, t]) => new Vector2(e, t)),
        [],
      );
      for (let [e, t, r] of s) {
        let [s, c, l] = [o.pts[e], o.pts[t], o.pts[r]];
        (c[0] - s[0]) * (l[1] - s[1]) - (c[1] - s[1]) * (l[0] - s[0]) > 0 === n
          ? i.push(a + e, a + r, a + t)
          : i.push(a + e, a + t, a + r);
      }
    }
  let o = new BufferGeometry();
  return (o.setAttribute(`position`, new Float32BufferAttribute(r, 3)), o.setIndex(i), o.computeVertexNormals(), o);
}
export var CarVisual = class {
  spec;
  root = new Group();
  body = new Group();
  wheelPivots = [];
  spinners = [];
  head;
  tail;
  reverse;
  paint;
  headlightAnchor;
  driverEye = new Vector3();
  passengerEye = new Vector3();
  driverSeat = new Vector3(0.35, 0.2, 0);
  driverHands = null;
  doorPivots = { driver: null, passenger: null };
  doorOpenAmount = { driver: 0, passenger: 0 };
  glassMesh;
  steering = null;
  screen = null;
  low;
  constructor(e, t, n = `full`) {
    ((this.spec = e), (this.low = n === `low`));
    this.driverEye.set(e.shape.width * 0.21, e.shape.cabin.roof * 0.76, e.shape.length * 0.12);
    this.passengerEye.set(-e.shape.width * 0.21, e.shape.cabin.roof * 0.76, e.shape.length * 0.12);
    this.driverSeat.set(e.shape.width * 0.21, 0.2, 0);
    let r = this.low ? 26 : E7,
      i = t.parts;
    this.paint = (function (e, t) {
      return t9(`paint:${e}:${t}`, () => {
        let n = (function (e, t) {
          let n = { color: new Color(e), envMapIntensity: 1.15 };
          switch (t) {
            case `metallic`:
              return new MeshPhysicalMaterial({
                ...n,
                metalness: 0.72,
                roughness: 0.34,
                clearcoat: 1,
                clearcoatRoughness: 0.09,
              });
            case `matte`:
              return new MeshPhysicalMaterial({
                ...n,
                metalness: 0.15,
                roughness: 0.68,
                clearcoat: 0,
                envMapIntensity: 0.55,
              });
            case `pearl`:
              return new MeshPhysicalMaterial({
                ...n,
                metalness: 0.4,
                roughness: 0.22,
                clearcoat: 1,
                clearcoatRoughness: 0.03,
                sheen: 1,
                sheenColor: new Color(`#bfe4ff`),
                iridescence: 0.5,
                iridescenceIOR: 1.4,
              });
            default:
              return new MeshPhysicalMaterial({
                ...n,
                metalness: 0.05,
                roughness: 0.32,
                clearcoat: 1,
                clearcoatRoughness: 0.09,
              });
          }
        })(e, t);
        return ((n.side = 2), n);
      });
    })(t.paint, t.finish);
    let a = { 'lights.halogen': 0xffe2ae, 'lights.xenon': 0xf4f8ff, 'lights.ice': 0x9fd4ff }[i.lights] ?? 0xffe2ae;
    ((this.head = new MeshStandardMaterial({
      color: 0xdfe6ea,
      emissive: a,
      emissiveIntensity: 0.6,
      roughness: 0.08,
      metalness: 0.5,
    })),
      (this.tail = new MeshStandardMaterial({
        color: 7998476,
        emissive: 0xff1a12,
        emissiveIntensity: 0.35,
        roughness: 0.2,
      })),
      (this.reverse = new MeshStandardMaterial({
        color: 0xcfd4d8,
        emissive: 0xffffff,
        emissiveIntensity: 0,
        roughness: 0.2,
      })));
    let o = e.shape,
      s = o.length,
      c = o.width / 2,
      l = i.kit === `kit.sport`,
      u = i.suspension === `suspension.sport` ? -0.035 : 0,
      d = (e) => (e * s) / 2,
      f = (e) => c * i7(o.plan, e),
      p = (e) => i7(o.top, e),
      m = e.wheelRadius * 1.14,
      h = [e.wheelbase / 2, -e.wheelbase / 2],
      g = (t) => {
        let n = o.sill;
        for (let r of h) {
          let i = Math.abs(t - r);
          i < m && (n = Math.max(n, e.wheelRadius + Math.sqrt(m * m - i * i)));
        }
        return n;
      },
      _ = [];
    for (let e = 0; e <= r; e++) _.push(-1 + (2 * e) / r);
    (o.bed && _.push(o.bed.from, o.bed.from + 0.001, o.bed.to, o.bed.to - 0.001), _.sort((e, t) => e - t));
    let v = _.map((e) => {
        let t = f(e),
          n = p(e),
          r = Math.min(g(d(e)), n - 0.1),
          i =
            o.bed && e > o.bed.from && e < o.bed.to
              ? [
                  [t - 0.16, r],
                  [t - 0.03, r],
                  [t, r + (n - r) * 0.55],
                  [t - 0.02, n],
                  [t - 0.14, n],
                  [t - 0.15, o.bed.floor],
                  [t * 0.4, o.bed.floor],
                  [t * 0.2, o.bed.floor],
                  [0, o.bed.floor],
                ]
              : [
                  [t - 0.16, r],
                  [t - 0.035, r + 0.012],
                  [t, r + (n - r) * 0.45],
                  [t - 0.012, n - 0.16],
                  [t - 0.05, n - 0.05],
                  [t - 0.15, n],
                  [t * 0.55, n + 0.02],
                  [t * 0.25, n + 0.032],
                  [0, n + 0.035],
                ];
        return {
          z: d(e),
          pts: [
            ...i,
            ...i
              .slice(0, 8)
              .reverse()
              .map(([e, t]) => [-e, t]),
          ],
        };
      }),
      y = o.cabin;
    this.add(
      new Mesh(
        s9(
          v,
          (e, t) =>
            !((e, t) => !o.bed && e > y.rearBase + 0.04 && e < y.frontBase - 0.04 && t >= 5 && t <= 10)(
              (_[e] + _[e + 1]) / 2,
              t,
            ),
          !0,
        ),
        this.paint,
      ),
    );
    let b = _.map((t) => {
      let n = f(t) - 0.16,
        r = o.sill + 0.02;
      return {
        z: d(t),
        pts: [
          [-Math.min(n, e.track / 2 - 0.2), r],
          [Math.min(n, e.track / 2 - 0.2), r],
        ],
      };
    });
    this.add(
      new Mesh(
        s9(b, () => !0, !1),
        Object.assign(n9.clone(), { side: 2 }),
      ),
    );
    let x = { 'tint.clear': 0.56, 'tint.smoke': 0.76, 'tint.dark': 0.94 }[i.tint] ?? 0.56,
      S = t9(
        `glass:${x}`,
        () =>
          new MeshPhysicalMaterial({
            color: 1715256,
            metalness: 0.65,
            roughness: 0.03,
            transparent: !0,
            opacity: x,
            side: 2,
            envMapIntensity: 1.6,
            depthWrite: !1,
          }),
      ),
      C = (e) => {
        let t = p(e);
        return e < y.rearRoof
          ? t + (y.roof - t) * Math.sin((Math.max(0, (e - y.rearBase) / (y.rearRoof - y.rearBase)) * Math.PI) / 2)
          : e > y.frontRoof
            ? t + (y.roof - t) * Math.sin((Math.max(0, (y.frontBase - e) / (y.frontBase - y.frontRoof)) * Math.PI) / 2)
            : y.roof + 0.012 * Math.sin(((e - y.rearRoof) / (y.frontRoof - y.rearRoof)) * Math.PI);
      },
      w = [y.rearBase, y.rearRoof, y.frontRoof, y.frontBase],
      T = this.low ? 14 : 40;
    for (let e = 1; e < T; e++) w.push(y.rearBase + ((y.frontBase - y.rearBase) * e) / T);
    for (let e of y.pillars) w.push(e - 0.022, e + 0.022);
    w.sort((e, t) => e - t);
    let E = w.map((e) => {
        let t = p(e),
          n = f(e) - 0.09,
          r = Math.max(C(e), t + 0.005),
          i = (r - t) / Math.max(0.01, y.roof - t),
          a = n * (1 - (1 - y.tumble) * i),
          o = [
            [n, t - 0.02],
            [n + (a - n) * 0.5, t + (r - t) * 0.52],
            [a + (n - a) * 0.1, t + (r - t) * 0.9],
            [a * 0.86, r - 0.008],
            [a * 0.45, r + 0.012],
            [0, r + 0.02],
          ];
        return {
          z: d(e),
          pts: [
            ...o,
            ...o
              .slice(0, 5)
              .reverse()
              .map(([e, t]) => [-e, t]),
          ],
        };
      }),
      D = (e, t) => {
        let n = (w[e] + w[e + 1]) / 2;
        return t <= 1 || t >= 8
          ? ((e) => y.pillars.some((t) => Math.abs(e - t) < 0.022))(n)
          : t === 2 || t === 7 || (n >= y.rearRoof && n <= y.frontRoof);
      };
    this.add(new Mesh(s9(E, D, !1), this.paint));
    let O = new Mesh(
      s9(E, (e, t) => !D(e, t), !1),
      S,
    );
    ((O.renderOrder = 1), this.body.add(O), (this.glassMesh = O));
    let k = p(y.frontBase - 0.05);
    for (let t of [-1, 1]) {
      let n = [y.frontBase - 0.1, y.pillars[y.pillars.length - 1]];
      y.pillars.length > 1 && n.push(y.pillars[0]);
      for (let e of n) {
        let n = Math.max(o.sill + 0.1, g(d(e)) + 0.04),
          r = p(e) - 0.07;
        this.box(n9, 0.008, r - n, 0.012, t * (f(e) + 0.001), (n + r) / 2, d(e), 0);
      }
      this.box(i9, 0.02, 0.028, 0.15, t * (f(-0.08) + 0.004), p(-0.08) - 0.2, d(-0.08) + 0.05, 0.008);
      let r = d(y.frontBase) - 0.18;
      (this.box(this.paint, 0.2, 0.12, 0.13, t * (c + 0.07), k + 0.11, r, 0.04),
        this.box(n9, 0.16, 0.035, 0.06, t * (c - 0.05), k + 0.04, r, 0.01));
      for (let n of h) {
        let r = new Mesh(new TorusGeometry(m, 0.026, this.low ? 3 : 6, this.low ? 8 : 24, Math.PI), n9);
        ((r.rotation.y = Math.PI / 2), r.position.set(t * (f(n / (s / 2)) - 0.012), e.wheelRadius, n), this.add(r));
      }
      let i = e.wheelbase - m * 2;
      this.box(l ? this.paint : n9, 0.09, l ? 0.14 : 0.08, i, t * (f(0) - 0.02), o.sill + (l ? 0.01 : 0.04), 0, 0.03);
    }
    let A = d(1),
      j = d(-1),
      M = f(1) * 2,
      N = f(-1) * 2,
      ee = p(1),
      P = p(-1),
      te = e.category === `Classic`;
    this.box(
      n9,
      M * 0.62,
      Math.max(0.12, (ee - o.sill) * 0.34),
      0.05,
      0,
      o.sill + (ee - o.sill) * 0.3,
      A + 0.005,
      0.02,
    );
    for (let e = 0; e < 4; e++)
      this.box(te ? i9 : a9, M * 0.58, 0.008, 0.02, 0, o.sill + (ee - o.sill) * (0.18 + e * 0.08), A + 0.032, 0);
    for (let e of [-1, 1]) {
      if (te) {
        let t = new Mesh(
          new SphereGeometry(0.11, this.low ? 8 : 16, this.low ? 4 : 10, 0, Math.PI * 2, 0, Math.PI / 2),
          this.head,
        );
        ((t.rotation.x = Math.PI / 2), t.position.set(e * M * 0.36, ee - 0.17, A), this.body.add(t));
        let n = new Mesh(new TorusGeometry(0.115, 0.018, 4, this.low ? 8 : 24), i9);
        (n.position.copy(t.position), this.add(n));
      } else this.box(this.head, M * 0.22, 0.075, 0.07, e * M * 0.33, ee - 0.09, A - 0.004, 0.025);
      (this.box(this.tail, N * 0.24, 0.085, 0.05, e * N * 0.33, P - 0.13, j - 0.004, 0.02),
        this.box(this.reverse, N * 0.07, 0.05, 0.04, e * N * 0.16, P - 0.13, j - 0.004, 0.012));
      let t = new Mesh(new CylinderGeometry(0.055, 0.055, 0.14, this.low ? 6 : 12, 1, !0), i9);
      ((t.rotation.x = Math.PI / 2), t.position.set(e * N * 0.28, o.sill + 0.09, j - 0.02), this.add(t));
    }
    let ne = te ? i9 : n9;
    if (
      (this.box(ne, M * 0.96, 0.09, 0.12, 0, o.sill + 0.05, A - 0.03, 0.035),
      this.box(ne, N * 0.96, te ? 0.09 : 0.16, 0.12, 0, o.sill + 0.08, j + 0.035, 0.035),
      this.box(i9, 0.34, 0.1, 0.012, 0, P - 0.27, j - 0.008, 0.004),
      (this.headlightAnchor = new Vector3(0, ee - 0.1, A)),
      l)
    ) {
      this.box(n9, M * 1.06, 0.035, 0.34, 0, o.sill - 0.015, A - 0.06, 0.012);
      for (let e = -2; e <= 2; e++) this.box(n9, 0.025, 0.14, 0.3, e * N * 0.14, o.sill + 0.02, j + 0.1, 0.006);
      for (let e of [-1, 1]) this.box(n9, 0.05, 0.05, 0.5, e * (f(0.75) - 0.01), o.sill + 0.04, d(0.86), 0.01);
    }
    let re = p(-0.9) + 0.035;
    if (o.bed) {
      if (i.spoiler !== `spoiler.none`) {
        let e = y.roof + (i.spoiler === `spoiler.wing` ? 0.16 : 0.04);
        this.box(n9, f(y.rearRoof) * 1.4, 0.045, 0.26, 0, e, d(y.rearRoof), 0.015);
      }
    } else if (i.spoiler === `spoiler.lip`)
      this.box(this.paint, f(-0.9) * 1.75, 0.055, 0.2, 0, re + 0.02, d(-0.9) - 0.04, 0.02);
    else if (i.spoiler === `spoiler.wing`) {
      let e = Math.max(re, y.rearBase < -0.9 ? y.roof - 0.05 : re);
      this.box(n9, f(-0.9) * 2.02, 0.038, 0.34, 0, e + 0.29, d(-0.9), 0.014);
      for (let t of [-1, 1])
        (this.box(n9, 0.04, 0.3, 0.14, t * f(-0.9) * 0.6, e + 0.14, d(-0.9) + 0.02, 0.012),
          this.box(this.paint, 0.028, 0.16, 0.38, t * f(-0.9) * 1.01, e + 0.29, d(-0.9), 0.01));
    }
    if (te) for (let e of [-1, 1]) this.box(i9, 0.012, 0.03, s * 0.82, e * (c * 0.985 + 0.004), p(0) - 0.17, 0, 0.004);
    (this.low || this.buildInterior(i.interior),
      this.low || __bsBlob(this, e),
      (this.body.position.y = u),
      this.root.add(this.body),
      this.buildWheels(i.wheels, i.tyres));

    // Replace only the procedural exterior with the source GLB. The existing
    // chassis, suspension, steering and animated wheel rig remain authoritative.
    if (e.assetModel) {
      const external = createCybercabModel(e.assetModel, {
        width: e.shape.width,
        height: e.shape.cabin.roof,
        length: e.shape.length,
      }, { hideWheelMeshes: true });

      if (external) {
        this.externalModel = external;
        this.body.traverse((node) => {
          if (node === this.glassMesh) {
            node.visible = false;
            return;
          }
          if (!node.isMesh) return;
          const materials = Array.isArray(node.material) ? node.material : [node.material];
          if (materials.includes(this.paint)) node.visible = false;
        });
        external.position.y = u;
        this.root.add(external);
        if (e.police) this.policeLightbar = addPoliceLightbar(this.root, e.shape.cabin.roof);
      }
    }
    this.buildDoorRig();
  }
  buildDoorRig() {
    const shape = this.spec.shape;
    const width = shape.width;
    const doorHeight = Math.min(0.78, Math.max(0.62, shape.cabin.roof * 0.58));
    const doorLength = Math.min(1.02, Math.max(0.76, shape.length * 0.25));
    const hingeZ = shape.length * 0.16;
    const doorY = Math.max(0.48, shape.sill + doorHeight * 0.48);
    for (const side of [-1, 1]) {
      const pivot = new Group();
      pivot.position.set(side * (width * 0.5 - 0.025), doorY, hingeZ);
      const panel = new Mesh(
        this.low ? new BoxGeometry(0.065, doorHeight, doorLength) : new T7(0.065, doorHeight, doorLength, 2, 0.025),
        this.paint,
      );
      panel.position.set(side * 0.028, -0.015, -doorLength * 0.5);
      pivot.add(panel);
      const trim = new Mesh(new BoxGeometry(0.018, 0.035, doorLength * 0.74), n9);
      trim.position.set(side * 0.062, doorHeight * 0.31, -doorLength * 0.5);
      pivot.add(trim);
      pivot.userData.side = side;
      this.root.add(pivot);
      if (side > 0) this.doorPivots.driver = pivot;
      else this.doorPivots.passenger = pivot;
    }
  }
  setDoorOpen(side, amount = 0) {
    const key = side > 0 ? 'driver' : 'passenger';
    const pivot = this.doorPivots[key];
    const open = Math.max(0, Math.min(1, Number(amount) || 0));
    this.doorOpenAmount[key] = open;
    if (pivot) pivot.rotation.y = -Math.sign(side) * 1.05 * open;
  }
  buildInterior(e) {
    let t = this.spec.shape,
      n = t.cabin,
      r = new MeshStandardMaterial({
        color: { 'interior.tan': 0xa9774a, 'interior.red': 8200224 }[e] ?? 1842465,
        roughness: e === `interior.black` ? 0.95 : 0.55,
      }),
      i = (e) => (e * t.length) / 2,
      a = i7(t.top, (n.rearRoof + n.frontRoof) / 2),
      o = a - 0.52,
      s = i((n.rearRoof + n.frontRoof) / 2);
    (this.box(
      n9,
      t.width - 0.45,
      0.03,
      i(n.frontBase) - i(n.rearBase) - 0.1,
      0,
      o,
      (i(n.frontBase) + i(n.rearBase)) / 2,
      0.01,
    ),
      this.box(n9, t.width - 0.3, 0.2, 0.28, 0, a - 0.14, i(n.frontBase) - 0.22, 0.06),
      this.box(n9, 0.26, 0.22, 0.9, 0, o + 0.12, s, 0.04));
    for (let e of [-1, 1]) {
      this.box(r, 0.5, 0.14, 0.55, e * t.width * 0.21, o + 0.14, s, 0.05);
      let n = this.box(r, 0.48, 0.52, 0.14, e * t.width * 0.21, o + 0.41, s - 0.34, 0.06);
      ((n.rotation.x = -0.2), this.box(r, 0.24, 0.13, 0.1, e * t.width * 0.21, o + 0.73, s - 0.41, 0.04));
    }
    let c = new Mesh(new TorusGeometry(0.17, 0.022, 8, 24), n9);
    (c.position.set(t.width * 0.21, a - 0.08, i(n.frontBase) - 0.46),
      (c.rotation.x = -0.25),
      this.body.add(c),
      (this.steering = c));
    let l = Math.min(o + 0.78, n.roof - 0.12);
    const driverX = t.width * 0.21;
    const wheelZ = i(n.frontBase) - 0.46;
    this.driverSeat.set(driverX, 0.18, s - 0.02);
    (this.driverEye.set(driverX, l, s - 0.16), this.passengerEye.set(-driverX, l, s - 0.16));
    this.driverHands = new Group();
    this.driverHands.position.set(driverX, a - 0.08, wheelZ - 0.02);
    this.driverHands.visible = false;
    const sleeve = new MeshStandardMaterial({ color: 0x263344, roughness: 0.82 });
    const glove = new MeshStandardMaterial({ color: 0x8c624b, roughness: 0.9 });
    const addArm = (from, to) => {
      const start = new Vector3(...from);
      const end = new Vector3(...to);
      const axis = new Vector3().subVectors(end, start);
      const length = axis.length();
      const arm = new Mesh(new CylinderGeometry(0.052, 0.068, length, 8), sleeve);
      arm.position.copy(start).addScaledVector(axis, 0.5);
      arm.quaternion.setFromUnitVectors(new Vector3(0, 1, 0), axis.normalize());
      this.driverHands.add(arm);
      const hand = new Mesh(new SphereGeometry(0.068, 10, 8), glove);
      hand.position.copy(end);
      this.driverHands.add(hand);
    };
    addArm(
      [-0.2, o + 0.5 - (a - 0.08), s + 0.14 - (wheelZ - 0.02)],
      [-0.13, 0, 0],
    );
    addArm(
      [0.2, o + 0.5 - (a - 0.08), s + 0.14 - (wheelZ - 0.02)],
      [0.13, 0, 0],
    );
    this.body.add(this.driverHands);
  }
  buildWheels(e, t) {
    let n = this.spec.wheelRadius,
      r = this.spec.wheelWidth,
      i = t === `tyres.offroad`,
      a = n * (i ? 0.6 : t === `tyres.sport` ? 0.72 : 0.66),
      o = new LatheGeometry(
        [
          [a, -r / 2],
          [n * 0.94, -r / 2],
          [n, -r * 0.34],
          [n, r * 0.34],
          [n * 0.94, r / 2],
          [a, r / 2],
        ].map(([e, t]) => new Vector2(e, t)),
        this.low ? 12 : 40,
      ).rotateZ(Math.PI / 2),
      s = new MeshStandardMaterial(
        e === `wheels.multi`
          ? { color: 1513499, metalness: 0.85, roughness: 0.3 }
          : e === `wheels.bronze`
            ? { color: 0xa9793d, metalness: 0.9, roughness: 0.32 }
            : e === `wheels.classic`
              ? { color: 0xf0f2f4, metalness: 1, roughness: 0.08 }
              : { color: 0xc3c8cc, metalness: 0.95, roughness: 0.24 },
      ),
      c = new CylinderGeometry(a, a, r * 0.9, this.low ? 10 : 32, 1, !0).rotateZ(Math.PI / 2),
      l = new TorusGeometry(a - 0.008, 0.016, this.low ? 3 : 8, this.low ? 10 : 40).rotateY(Math.PI / 2),
      u = new BoxGeometry(r * 0.82, 0.03, 0.07);
    for (let t = 0; t < 4; t++) {
      let d = t % 2 == 0 ? 1 : -1,
        f = new Group(),
        p = new Group(),
        m = (e, t, n = 0, r = p) => {
          let i = new Mesh(e, t);
          return ((i.position.x = n), (i.castShadow = !0), r.add(i), i);
        };
      if ((m(o, r9), i))
        for (let e = 0; e < 30; e++) {
          let t = (e / 30) * Math.PI * 2,
            r = m(u, r9);
          (r.position.set(0, Math.cos(t) * n, Math.sin(t) * n), (r.rotation.x = t));
        }
      (m(c, Object.assign(s.clone(), { side: 2 })), m(l, s, d * r * 0.47));
      let h = d * r * 0.34;
      if (e === `wheels.classic`)
        m(
          new SphereGeometry(a * 0.94, 32, 12, 0, Math.PI * 2, 0, Math.PI / 2)
            .scale(1, 0.22, 1)
            .rotateZ((-d * Math.PI) / 2),
          s,
          h,
        );
      else {
        let t = e === `wheels.multi` ? 14 : e === `wheels.bronze` ? 6 : 5,
          n = new BoxGeometry(0.035, a * 0.92, e === `wheels.multi` ? 0.022 : 0.058);
        for (let e = 0; e < t; e++) {
          let r = (e / t) * Math.PI * 2,
            i = m(n, s, h);
          (i.position.set(h, Math.cos(r) * a * 0.48, Math.sin(r) * a * 0.48), (i.rotation.x = r));
        }
      }
      (m(new CylinderGeometry(a * 0.2, a * 0.22, 0.07, this.low ? 6 : 16).rotateZ(Math.PI / 2), s, h + d * 0.012),
        this.low || m(new CylinderGeometry(a * 0.8, a * 0.8, 0.025, 32).rotateZ(Math.PI / 2), a9, d * r * 0.1),
        this.low || m(new BoxGeometry(0.07, a * 0.55, 0.13), o9, 0, f).position.set(d * r * 0.16, 0, -a * 0.66),
        f.add(p),
        this.root.add(f),
        this.wheelPivots.push(f),
        this.spinners.push(p),
        f.position.set((d * this.spec.track) / 2, n, t < 2 ? this.spec.wheelbase / 2 : -this.spec.wheelbase / 2));
    }
  }
  add(e) {
    return ((e.castShadow = !0), (e.receiveShadow = !0), this.body.add(e), e);
  }
  box(e, t, n, r, i, a, o, s) {
    let c = new Mesh(
      s > 0 && !this.low ? new T7(t, n, r, 2, Math.min(s, Math.min(t, n, r) * 0.45)) : new BoxGeometry(t, n, r),
      e,
    );
    return (c.position.set(i, a, o), this.add(c));
  }
  firstPerson(e, t = null) {
    if (((this.glassMesh.visible = this.externalModel ? !1 : !e),
      this.driverHands && (this.driverHands.visible = e),
      this.externalModel && (this.externalModel.visible = !e),
      this.doorPivots.driver && (this.doorPivots.driver.visible = !e),
      this.doorPivots.passenger && (this.doorPivots.passenger.visible = !e),
      e && t && !this.screen)) {
      let e = this.spec.shape.cabin;
      ((this.screen = new Mesh(new PlaneGeometry(0.4, 0.25), new MeshBasicMaterial({ map: t, toneMapped: !1 }))),
        this.screen.position.set(
          0,
          i7(this.spec.shape.top, (e.rearRoof + e.frontRoof) / 2) + 0.01,
          (e.frontBase * this.spec.shape.length) / 2 - 0.4,
        ),
        this.screen.rotation.set(0, Math.PI, 0),
        this.body.add(this.screen));
    }
    this.screen && (this.screen.visible = e);
  }
  syncWheels(e) {
    const steeringAngle = -e[0].steer * 5;
    if (this.steering) this.steering.rotation.z = steeringAngle;
    if (this.driverHands) this.driverHands.rotation.z = steeringAngle * 0.82;
    e.forEach((e, t) => {
        let n = this.wheelPivots[t];
        ((n.position.y = e.y), (n.rotation.y = e.steer), (this.spinners[t].rotation.x = e.spin));
      }));
  }
  setLights(e, t, n, r) {
    ((this.head.emissiveIntensity = r ? 0.6 + e * 3 : 0.25),
      (this.tail.emissiveIntensity = t ? 3.2 : r ? 0.3 + e * 1.2 : 0.15),
      (this.reverse.emissiveIntensity = n ? 2.2 : 0));
  }
  setPoliceLights(active, time = 0) {
    setPoliceLightbar(this.policeLightbar, !!active && !!this.spec.police, time);
  }
  policeLightbarDiagnostics() {
    const red = this.policeLightbar?.userData.redMaterial?.emissiveIntensity ?? 0;
    const blue = this.policeLightbar?.userData.blueMaterial?.emissiveIntensity ?? 0;
    return { available: !!this.policeLightbar, red, blue, total: red + blue };
  }
  dispose() {
    let e = new Set([n9, r9, i9, a9, o9, ...e9.values()]);
    (this.root.traverse((t) => {
      if (t instanceof Mesh) {
        t.geometry.dispose();
        let n = t.material;
        e.has(n) || n.dispose();
      }
    }),
      this.root.removeFromParent());
  }
};
