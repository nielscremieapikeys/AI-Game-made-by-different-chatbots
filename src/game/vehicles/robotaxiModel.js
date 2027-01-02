// Recovered from archive/Bayside Island Garage Edition.html (production bundle). Edit freely: this is now the source of truth.
import {
  CanvasTexture,
  ExtrudeGeometry,
  Group,
  Mesh,
  MeshBasicMaterial,
  MeshStandardMaterial,
  PlaneGeometry,
  SRGBColorSpace,
  Shape,
  ShapeGeometry,
  TorusGeometry,
  Vector2,
  Vector3,
} from 'three';
import { f5, m5 } from '../character/walker.js';
import { createCybercabModel } from './cybercabModel.js';
import {
  Ck,
  EO,
  Ek,
  Sk,
  Tk,
  _k,
  aA,
  ak,
  bk,
  cA,
  ck,
  eA,
  ek,
  gk,
  hk,
  iA,
  ik,
  lA,
  lk,
  nA,
  nk,
  oA,
  ok,
  pk,
  rA,
  sA,
  sk,
  tA,
  tk,
  uA,
  uk,
  vk,
  wk,
  xk,
  yk,
} from './physicsData.js';
export var RobotaxiModel = class {
  root = new Group();
  passengerEye = new Vector3(-0.42, 1.14, -0.34);
  doors = [];
  lid = new Group();
  glass = [];
  wheels = [];
  head = new MeshStandardMaterial({ color: 0x9fe8ff, emissive: 6285055, emissiveIntensity: 1.4 });
  tail = new MeshStandardMaterial({ color: 4851216, emissive: 0xff1f3a, emissiveIntensity: 0.9 });
  screen = null;
  hasExternalModel = false;
  assetDoors = [];
  assetDoorBase = [];
  assetTrunk = null;
  assetTrunkBase = null;
  assetScreen = null;
  assetFrontLights = [];
  assetRearLights = [];
  rider = (function () {
    let { pants: e } = m5,
      t = new Group(),
      n = new Group();
    ((t.position.x = -0.42), n.position.set(0, 0.52, -0.37), (n.rotation.x = -0.3));
    for (let e of f5(`person`)) {
      if (e.limb === `legL` || e.limb === `legR`) continue;
      let t = new Mesh(e.geometry, m5[e.role]);
      (e.limb === `body`
        ? (t.position.y = -0.92)
        : (t.position.set(e.pivot.x, e.pivot.y - 0.92, e.pivot.z), (t.rotation.x = -0.55)),
        n.add(t));
    }
    for (let n of [1, -1])
      (t.add(
        uA([n * 0.1, 0.52, -0.36], [n * 0.11, 0.57, 0.04], 0.15, e),
        uA([n * 0.11, 0.57, 0.04], [n * 0.11, 0.36, 0.3], 0.12, e),
      ),
        t.add(cA(0.13, 0.08, 0.24, ok, n * 0.11, 0.34, 0.37)));
    return (t.add(n), (t.visible = !1), t);
  })();
  constructor({ externalModel = true } = {}) {
    let e = this.root,
      t = (e) => (this.glass.push(e), e);
    e.add(
      bk(-2.15, 2.15, yk, ek),
      (function (e) {
        return new Mesh(
          new ShapeGeometry(
            new Shape([...hk(1)(e), ...hk(-1)(e).reverse()].map(([e, t]) => new Vector2(e, t))),
          ).translate(0, 0, e),
          ek,
        );
      })(2.153),
      (function (e) {
        let t = pk(e).belt,
          n = [
            [tA, t],
            [tA, nA],
            [-0.7, nA],
            [-0.7, t],
          ];
        return new Mesh(
          new ShapeGeometry(
            new Shape([...hk(1)(e), ...n, ...hk(-1)(e).reverse()].map(([e, t]) => new Vector2(e, t))),
          ).translate(0, 0, e),
          ek,
        );
      })(-2.153),
    );
    for (let n of [1, -1])
      (e.add(xk(-2.15, -0.8, hk(n), [-n * Sk, 0], EO), xk(0.82, 2.15, hk(n), [-n * Sk, 0], EO)),
        e.add(t(bk(0.82, 1.45, gk(n), tk)), t(bk(-1.75, -0.8, gk(n), tk))));
    e.add(xk(1.45, 2.15, vk, [0, -0.07], EO));
    for (let t of [1, -1])
      e.add(
        xk(
          -2.15,
          rA,
          (e) => {
            let n = pk(e);
            return [
              [t * n.width * 0.95, n.belt],
              [t * 0.712, n.belt],
            ];
          },
          [0, -0.07],
          EO,
        ),
      );
    e.add(t(bk(iA, 1.45, _k, tk)));
    for (let n of [1, -1])
      (e.add(
        t(
          bk(
            rA,
            iA,
            (e) => {
              let t = pk(e);
              return [
                [n * t.roof, t.top],
                [n * 0.608, t.top],
              ];
            },
            tk,
          ),
        ),
      ),
        e.add(wk(rA, iA, (e) => [n * 0.635, pk(e).top], 0.045, ek)));
    let n = pk(iA);
    e.add(Ck(n.roof * 2 - 0.04, 0.035, 0.06, ek, 0, n.top - 0.008, -1.22));
    for (let t of [1, -1])
      (e.add(wk(-1.75, 1.45, Ek(t), 0.06, ek)),
        e.add(wk(0.82, 2.15, Tk(t), 0.022, this.head), wk(-2.15, -0.8, Tk(t), 0.022, this.tail)));
    [1, -1].forEach((n) => {
      let r = new Group();
      (r.add(xk(-0.8, 0.82, hk(n), [-n * Sk, 0], EO), t(bk(-0.8, 0.82, gk(n), tk))),
        r.add(
          wk(-0.8, 0.82, Tk(n), 0.022, this.head),
          wk(-0.8, 0.82, (e) => [n * pk(e).width * 0.953, pk(e).belt], 0.02, sk),
        ),
        r.add(wk(-0.8, 0.82, Ek(n), 0.07, ek)));
      for (let e of [-0.8, 0.82]) {
        let t = pk(e);
        r.add(eA([n * t.width * 0.94, t.belt, e], [n * t.roof, t.top, e], 0.07, ek));
        let i = hk(n)(e).map(([t, n]) => [t * 1.004, n, e]);
        for (let e = 1; e < i.length; e++) r.add(eA(i[e - 1], i[e], 0.012, ek));
      }
      let i = n * 0.88;
      (r.add(Ck(0.025, 0.2, 1.3, ik, i - n * 0.01, 0.69, 0), Ck(0.08, 0.05, 0.85, sk, i - n * 0.035, 0.6, -0.1)),
        r.add(Ck(0.014, 0.014, 1.4, uk, i - n * 0.012, 0.82, 0), Ck(0.012, 0.022, 0.2, sk, n * 0.995, 0.76, -0.5)));
      let a = new Mesh(new TorusGeometry(0.085, 0.016, 8, 32).rotateY(Math.PI / 2), sk);
      (a.position.set(i - n * 0.012, 0.46, 0.45), r.add(a), e.add(r), this.doors.push(r));
    });
    let r = new Group(),
      i = (e) => {
        let t = pk(e);
        return [
          [tA, t.belt + 0.006],
          [-0.7, t.belt + 0.006],
        ];
      },
      a = (e) => {
        let t = pk(e);
        return [
          [aA, t.top],
          [-0.6, t.top],
        ];
      },
      o = pk(-2.15).belt;
    r.add(xk(-2.17, rA, i, [0, -0.07], EO), t(bk(rA, iA, a, tk)));
    for (let e of [1, -1]) r.add(wk(rA, iA, (t) => [e * 0.578, pk(t).top], 0.045, ek));
    (r.add(
      Ck(aA * 2, 0.05, 0.06, ek, 0, pk(rA).top - 0.012, -1.74),
      Ck(aA * 2, 0.04, 0.05, ek, 0, n.top - 0.012, -1.28),
    ),
      r.add(Ck(tA * 2, o - nA, 0.08, EO, 0, (o + nA) / 2, -2.135)),
      r.add(
        Ck(tA * 2 - 0.02, 0.09, 0.012, ek, 0, 0.755, -2.178),
        Ck(tA * 2 - 0.2, 0.02, 0.34, ik, 0, o - 0.075, -1.94),
      ),
      r.add(Ck(tA * 2 - 0.01, 0.045, 0.024, this.tail, 0, 0.755, -2.184)));
    let s = (function () {
      let e = document.createElement(`canvas`);
      ((e.width = 256), (e.height = 72));
      let t = e.getContext(`2d`);
      ((t.fillStyle = `#eef3f8`),
        t.fillRect(0, 0, 256, 72),
        (t.fillStyle = `#10151d`),
        (t.font = `700 44px system-ui, sans-serif`),
        (t.textAlign = `center`),
        (t.textBaseline = `middle`),
        t.fillText(`BAY-AI04`, 128, 39));
      let n = new CanvasTexture(e);
      return (
        (n.colorSpace = SRGBColorSpace),
        new Mesh(new PlaneGeometry(0.46, 0.13), new MeshBasicMaterial({ map: n }))
      );
    })();
    (s.position.set(0, 0.62, -2.18), (s.rotation.y = Math.PI), r.add(s));
    let c = n.top;
    (r.position.set(0, -c, 1.25),
      this.lid.position.set(0, c, iA),
      this.lid.add(r),
      e.add(this.lid),
      e.add(Ck(tA * 2, 0.02, 0.72, ek, 0, nA, -1.79), Ck(tA * 2, 0.36, 0.03, ek, 0, 0.7, -1.43)));
    for (let t of [1, -1]) e.add(Ck(0.03, 0.32, 0.72, ek, t * 0.715, 0.68, -1.79));
    (e.add(Ck(1.3, 0.02, 0.4, ek, 0, 0.88, -1.23)),
      e.add(Ck(1.74, 0.02, 1.96, ek, 0, 0.29, 0)),
      e.add(lA(0.42), lA(-0.42)),
      e.add(cA(0.17, 0.06, 0.4, ak, 0, 0.51, -0.4), Ck(0.012, 0.012, 0.72, uk, 0, 0.485, -0.25)));
    for (let t of [-0.08, 0.05]) {
      let n = new Mesh(new TorusGeometry(0.045, 0.009, 8, 24).rotateX(Math.PI / 2), EO);
      (n.position.set(0, 0.488, t), e.add(n));
    }
    (e.add(
      Ck(0.18, 0.18, 0.75, ek, 0, 0.39, -0.25),
      (function () {
        let e = new Group(),
          t = new ExtrudeGeometry(
            new Shape(
              [
                [0.68, 0.62],
                [0.66, 0.8],
                [0.7, 0.855],
                [0.92, 0.885],
                [1.3, 0.9],
                [1.3, 0.84],
                [1, 0.6],
              ].map(([e, t]) => new Vector2(e, t)),
            ),
            { depth: 1.72, bevelEnabled: !0, bevelSize: 0.012, bevelThickness: 0.012, bevelSegments: 2 },
          );
        (e.add(new Mesh(t.rotateY(-Math.PI / 2).translate(0.86, 0, 0), ak)),
          e.add(Ck(1.68, 0.075, 0.02, lk, 0, 0.725, 0.652), Ck(1.68, 0.01, 0.014, uk, 0, 0.785, 0.648)));
        for (let t of [-0.62, 0.62]) {
          e.add(Ck(0.3, 0.035, 0.014, ek, t, 0.83, 0.668));
          for (let n of [-0.008, 0.008]) e.add(Ck(0.28, 0.004, 0.006, ck, t, 0.83 + n, 0.66));
        }
        return (e.add(Ck(0.2, 0.14, 0.035, sk, 0, 0.87, 0.65), Ck(0.64, 0.43, 0.012, sk, 0, 0.95, 0.636)), e);
      })(),
    ),
      e.add(Ck(0.6, 0.39, 0.03, ek, 0, 0.95, 0.62)));
    for (let t of [1.45, -1.45])
      for (let n of [1, -1]) {
        let r = oA(n);
        (r.pivot.position.set(n * 0.87, 0.38, t), this.wheels.push(r), e.add(r.pivot));
      }
    (this.details(),
      e.add(this.rider),
      e.traverse((e) => {
        e instanceof Mesh && e.material !== tk && e.material !== nk && ((e.castShadow = !0), (e.receiveShadow = !0));
      }));

    const external = externalModel ? createCybercabModel('aurum_cab', { width: 1.95, height: 1.22, length: 4.5 }, { hideWheelMeshes: true }) : null;
    const legacy = new Group();
    for (const child of [...this.root.children]) if (child !== this.rider) legacy.add(child);
    legacy.visible = !external;
    this.root.add(legacy);
    for (const wheel of this.wheels) this.root.add(wheel.pivot);
    this.hasExternalModel = !!external;
    if (external) {
      this.externalModel = external;
      this.assetDoors = [external.getObjectByName('Door_L'), external.getObjectByName('Door_R')];
      this.assetDoorBase = this.assetDoors.map((door) => ({ x: door?.rotation.x ?? 0, y: door?.rotation.y ?? 0, z: door?.rotation.z ?? 0 }));
      this.assetTrunk = external.getObjectByName('Trunk_Lid');
      this.assetTrunkBase = this.assetTrunk ? { x: this.assetTrunk.rotation.x, y: this.assetTrunk.rotation.y, z: this.assetTrunk.rotation.z } : null;
      this.assetScreen = external.getObjectByName('Screen_Center');
      if (this.assetScreen) this.assetScreen.visible = false;
      external.traverse((node) => {
        if (!node.isMesh) return;
        const materials = Array.isArray(node.material) ? node.material : [node.material];
        for (const material of materials) {
          if (!material) continue;
          if (material.name === 'M_Cybercab_FrontLED') this.assetFrontLights.push(material);
          if (material.name === 'M_Cybercab_RearLED') this.assetRearLights.push(material);
        }
      });
      this.root.add(external);
    }
  }
  details() {
    let e = this.root;
    for (let t of [1, -1]) {
      for (let n of [1.45, -1.45])
        e.add(
          sA(t, n),
          wk(n - 0.447, n + 0.447, (e) => [t * (pk(e).width + 0.004), pk(e).floor], 0.03, sk),
        );
      (e.add(Ck(0.06, 0.075, 1.94, sk, t * 0.93, 0.25, 0), Ck(0.012, 0.012, 1.7, uk, t * 0.963, 0.262, 0)),
        e.add(Ck(0.13, 0.028, 0.11, sk, t * 1.035, 0.93, 0.98), Ck(0.012, 0.012, 0.09, uk, t * 1.104, 0.93, 0.98)),
        e.add(eA([t * 0.77, 0.565, 2.165], [t * 0.745, 0.47, 2.165], 0.028, this.head)),
        e.add(
          Ck(0.14, 0.045, 0.024, this.tail, t * 0.775, 0.755, -2.165),
          eA([t * 0.83, 0.755, -2.165], [t * 0.8, 0.62, -2.165], 0.028, this.tail),
        ));
    }
    (e.add(Ck(1.56, 0.048, 0.024, this.head, 0, 0.565, 2.166)),
      e.add(Ck(1.5, 0.035, 0.16, sk, 0, 0.4, 2.11), Ck(0.7, 0.05, 0.02, sk, 0, 0.46, 2.156)),
      e.add(Ck(1.55, 0.05, 0.14, sk, 0, 0.4, -2.11)));
    for (let t of [-0.45, -0.15, 0.15, 0.45]) e.add(Ck(0.03, 0.11, 0.2, sk, t, 0.4, -2.12));
    (e.add(Ck(0.4, 0.028, 0.2, sk, 0, pk(0).top + 0.012, -0.08), Ck(0.26, 0.01, 0.01, uk, 0, pk(0).top + 0.018, 0.022)),
      e.add(Ck(1.74, 0.65, 0.04, ek, 0, 0.605, 1), Ck(1.74, 0.65, 0.04, ek, 0, 0.605, -1)));
  }
  seated(e) {
    this.rider.visible = e && !this.hasExternalModel;
  }
  pose(e, t, n) {
    ([e, t].forEach((e, t) => {
      let n = t === 0 ? 1 : -1;
      this.doors[t].position.set(n * 0.15 * Math.min(1, e * 4), 0, -1.05 * e);
    }),
      (this.lid.rotation.x = n * 0.85));
    if (this.assetDoors.length) {
      const values = [e, t];
      this.assetDoors.forEach((door, index) => {
        if (!door) return;
        const base = this.assetDoorBase[index], direction = index === 0 ? -1 : 1;
        door.rotation.x = base.x + direction * Math.min(1, Math.max(0, values[index])) * 0.82;
      });
    }
    if (this.assetTrunk && this.assetTrunkBase) this.assetTrunk.rotation.z = this.assetTrunkBase.z - Math.min(1, Math.max(0, n)) * 0.72;
  }
  roll(e, t) {
    this.wheels.forEach((n, r) => {
      ((n.spin.rotation.x = e), (n.pivot.rotation.y = r < 2 ? t : 0));
    });
  }
  setLights(e, t, n) {
    ((this.head.emissiveIntensity = n ? 2.4 + e * 2.5 : 1.4),
      (this.tail.emissiveIntensity = t ? 3.4 : n ? 1.4 + e : 0.9));
    this.assetFrontLights.forEach((material) => { if ('emissiveIntensity' in material) material.emissiveIntensity = n ? 2.4 + e * 2.5 : 1.4; });
    this.assetRearLights.forEach((material) => { if ('emissiveIntensity' in material) material.emissiveIntensity = t ? 3.4 : n ? 1.4 + e : 0.9; });
  }
  firstPerson(e, t = null) {
    for (let glass of this.glass) glass.material = e ? nk : tk;
    if (!this.hasExternalModel && e && t && !this.screen) {
      this.screen = new Mesh(new PlaneGeometry(0.56, 0.35), new MeshBasicMaterial({ map: t, toneMapped: !1 }));
      this.screen.position.set(0, 0.95, 0.602);
      this.screen.rotation.y = Math.PI;
      this.root.add(this.screen);
    }
    if (this.screen) this.screen.visible = e && !this.hasExternalModel;
    if (this.assetScreen) {
      if (e && t) {
        const materials = Array.isArray(this.assetScreen.material) ? this.assetScreen.material : [this.assetScreen.material];
        for (const material of materials) if (material && 'map' in material) { material.map = t; material.needsUpdate = true; }
      }
      this.assetScreen.visible = e;
    }
  }

};
export var fA = { forward: 0, back: 0, steer: 0, handbrake: !1 };
export var pA = new Vector3(0, 1, 0);
export var mA = 3.2;
