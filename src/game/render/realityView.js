// Recovered from archive/Bayside Island Garage Edition.html (production bundle). Edit freely: this is now the source of truth.
import {
  BufferAttribute,
  BufferGeometry,
  Color,
  DirectionalLight,
  Group,
  HemisphereLight,
  Mesh,
  MeshBasicMaterial,
  MeshPhysicalMaterial,
  MeshStandardMaterial,
  PerspectiveCamera,
  RingGeometry,
  Scene,
  Shape,
  ShapeGeometry,
  Vector2,
  Vector3,
} from 'three';
import { mergeGeometries } from '../core/geometry.js';
import { VEHICLES } from '../vehicles/catalog.js';
import { _7 } from '../world/layout.js';
import { CarVisual } from '../vehicles/carVisual.js';
import { ST, drawIslandMap } from '../ui/mapDrawing.js';
import { EE, TE, eD, nD, rD, tD } from '../phone/rideApp.js';
import { __bsViz } from '../game/visualExtras.js';
export var RealityView = class {
  scene;
  ground;
  canvas = document.createElement(`canvas`);
  g;
  camera = new PerspectiveCamera(50, 1.6, 0.3, 900);
  ribbon;
  rings = [];
  chevrons = new Group();
  hits = [];
  onAction = () => {};
  feeds = [rD(300, 180), rD(300, 180), rD(300, 180)];
  feedCamera = new PerspectiveCamera(78, 300 / 180, 0.15, 400);
  nextFeed = 0;
  studio = rD(600, 260);
  studioScene = new Scene();
  studioCamera = new PerspectiveCamera(24, 600 / 260, 0.1, 60);
  studioCar = null;
  studioTimer = 0;
  mapBuffer = rD(300, 270);
  constructor(e, t) {
    ((this.scene = e),
      (this.ground = t),
      (this.canvas.id = `reality`),
      (this.canvas.width = 960),
      (this.canvas.height = 600),
      (this.canvas.hidden = !0),
      (this.g = this.canvas.getContext(`2d`)),
      this.camera.layers.enable(TE));
    let n = new BufferGeometry();
    (n.setAttribute(`position`, new BufferAttribute(new Float32Array(EE * tD.length * 3), 3)),
      n.setAttribute(`color`, new BufferAttribute(new Float32Array(EE * tD.length * 4), 4)));
    let r = [];
    for (let e = 0; e < 63; e++)
      for (let t = 0; t < tD.length - 1; t++) {
        let n = e * tD.length + t,
          i = n + tD.length;
        r.push(n, n + 1, i, n + 1, i + 1, i);
      }
    (n.setIndex(r),
      (this.ribbon = new Mesh(
        n,
        new MeshBasicMaterial({
          vertexColors: !0,
          transparent: !0,
          depthWrite: !1,
          side: 2,
          toneMapped: !1,
          fog: !1,
          polygonOffset: !0,
          polygonOffsetFactor: -4,
          polygonOffsetUnits: -4,
        }),
      )),
      (this.ribbon.frustumCulled = !1),
      this.ribbon.layers.set(TE),
      e.add(this.ribbon));
    let i = new RingGeometry(0.82, 1, 32);
    i.rotateX(-Math.PI / 2);
    for (let t = 0; t < 40; t++) {
      let t = new Mesh(i, new MeshBasicMaterial({ transparent: !0, opacity: 0.85, depthWrite: !1, toneMapped: !1 }));
      (t.layers.set(TE), (t.visible = !1), this.rings.push(t), e.add(t));
    }
    let a = new ShapeGeometry(
      new Shape(
        [
          [-0.45, 0.8],
          [0.45, 0],
          [-0.45, -0.8],
          [-0.05, -0.8],
          [0.85, 0],
          [-0.05, 0.8],
        ].map(([e, t]) => new Vector2(e, t)),
      ),
    );
    for (let e = 0; e < 4; e++) {
      let t = new Mesh(
        a,
        new MeshBasicMaterial({ color: 0x9fd4ff, transparent: !0, side: 2, depthWrite: !1, toneMapped: !1 }),
      );
      ((t.position.x = (e - 1.5) * 0.9), t.layers.set(TE), this.chevrons.add(t));
    }
    ((this.chevrons.visible = !1), e.add(this.chevrons));
    let o = new DirectionalLight(0xffffff, 2.4);
    (o.position.set(3, 6, 4),
      (this.studioScene.background = new Color(1316380)),
      this.studioScene.add(o, new HemisphereLight(0xdfe8f5, 2302763, 1.3)),
      this.canvas.addEventListener(`pointerdown`, (e) => {
        let t = this.canvas.getBoundingClientRect(),
          n = ((e.clientX - t.left) / t.width) * 960,
          r = ((e.clientY - t.top) / t.height) * 600,
          i = [...this.hits].reverse().find((e) => n >= e.x && n <= e.x + e.w && r >= e.y && r <= e.y + e.h);
        i && this.onAction(i.action);
      }));
  }
  drawPath(e) {
    if (((this.ribbon.visible = e.length > 1), e.length < 2)) return;
    let t = [0];
    for (let n = 1; n < e.length; n++) t.push(t[n - 1] + Math.hypot(e[n][0] - e[n - 1][0], e[n][1] - e[n - 1][1]));
    let n = t[t.length - 1],
      r = (n) => {
        let r = 1;
        for (; r < t.length - 1 && t[r] < n;) r++;
        let i = Math.min(1, Math.max(0, (n - t[r - 1]) / (t[r] - t[r - 1] || 1)));
        return [e[r - 1][0] + (e[r][0] - e[r - 1][0]) * i, e[r - 1][1] + (e[r][1] - e[r - 1][1]) * i];
      },
      i = this.ribbon.geometry.getAttribute(`position`),
      a = this.ribbon.geometry.getAttribute(`color`),
      o = new Color(2063359);
    for (let e = 0; e < EE; e++) {
      let t = (e / 63) * n,
        [s, c] = r(t),
        l = r(t - 1),
        u = r(t + 1),
        d = Math.hypot(u[0] - l[0], u[1] - l[1]) || 1,
        f = (-(u[1] - l[1]) / d) * eD,
        p = ((u[0] - l[0]) / d) * eD,
        m = this.ground.heightAt(s, c) + 0.16,
        h = Math.min(1, (n - t) / Math.max(8, n * 0.4)) * Math.min(1, 0.35 + t / 4);
      tD.forEach(([t, n, r], l) => {
        let u = e * tD.length + l;
        (i.setXYZ(u, s + f * t, m, c + p * t), a.setXYZW(u, o.r * n, o.g * n, o.b * n, r * h));
      });
    }
    ((i.needsUpdate = !0), (a.needsUpdate = !0));
  }
  mark(e, t) {
    this.drawPath(e.path);
    let n = 0,
      r = (e, t, r, i) => {
        let a = this.rings[n++];
        a &&
          ((a.visible = !0),
          a.position.set(e, this.ground.heightAt(e, t) + 0.12, t),
          a.scale.setScalar(r),
          a.material.color.setHex(i));
      };
    for (let t of e.vehicles) r(t.x, t.z, t.half + 0.6, t.blocking ? 0xffa628 : 0xffffff);
    for (let t of e.people) r(t.x, t.z, 0.75, t.blocking ? 0xffa628 : 5628159);
    for (let t of e.obstacles) r(t.x, t.z, 0.7, 0xff5a4a);
    for (; n < this.rings.length; n++) this.rings[n].visible = !1;
    let i = t.turn;
    if (((this.chevrons.visible = !!i && i.metres < 90), i)) {
      (this.chevrons.position.set(i.x, this.ground.heightAt(i.x, i.z) + 3.4, i.z),
        (this.chevrons.rotation.y = i.heading + Math.PI),
        (this.chevrons.scale.x = i.left ? -1 : 1));
      let e = performance.now() / 180;
      this.chevrons.children.forEach((t, n) => {
        t.material.opacity = 0.45 + 0.5 * Math.max(0, Math.sin(e - n * 0.9));
      });
    }
  }
  shot(e, t, n, r, i, a) {
    let o = e.domElement,
      s = e.getPixelRatio(),
      c = Math.min(1, o.width / i, o.height / a),
      l = Math.floor(i * c),
      u = Math.floor(a * c),
      d = e.shadowMap.autoUpdate;
    ((e.shadowMap.autoUpdate = !1),
      e.setViewport(0, 0, l / s, u / s),
      e.setScissor(0, 0, l / s, u / s),
      e.setScissorTest(!0),
      e.render(t, n),
      r.drawImage(o, 0, o.height - u, l, u, 0, 0, i, a),
      e.setScissorTest(!1),
      e.setViewport(0, 0, o.width / s, o.height / s),
      (e.shadowMap.autoUpdate = d));
  }
  draw(e, t, n, r, i) {
    this.mark(n, r);
    let a = Math.sin(t.heading),
      o = Math.cos(t.heading),
      s = this.ground.heightAt(t.x, t.z);
    ((this.hits = []),
      (this.g.textBaseline = `alphabetic`),
      r.view === `viz`
        ? (__bsViz(this.g, n), this.reality(r, t))
        : r.view === `reality`
          ? (this.camera.position.set(t.x - a * 11.5, s + 6.2, t.z - o * 11.5),
            this.camera.lookAt(t.x + a * 5, s - 0.6, t.z + o * 5),
            this.shot(e, this.scene, this.camera, this.g, 960, 600),
            this.reality(r, t))
          : (this.refreshFeed(e, t, s), this.refreshStudio(e, i), this.carPage(r, t)),
      this.dock(r));
  }
  refreshFeed(e, t, n) {
    let r = this.nextFeed;
    this.nextFeed = (r + 1) % 3;
    let i = Math.sin(t.heading),
      a = Math.cos(t.heading),
      o = (e, r, o) => new Vector3(t.x + i * e + a * r, n + o, t.z + a * e - i * r),
      [s, c] =
        r === 1
          ? [o(-2.3, 0, 1.1), o(-9, 0, 0.2)]
          : [o(0.9, r === 0 ? 1.15 : -1.15, 1.05), o(-6, r === 0 ? 3.4 : -3.4, 0.5)];
    (this.feedCamera.position.copy(s),
      this.feedCamera.lookAt(c),
      this.shot(e, this.scene, this.feedCamera, this.feeds[r].g, 300, 180));
  }
  refreshStudio(e, t) {
    if ((this.studioTimer--, this.studioTimer > 0)) return;
    ((this.studioTimer = 8), this.studioCar && this.studioScene.remove(this.studioCar));
    let n = (this.studioCar = t.clone(!0));
    (n.position.set(0, 0, 0),
      n.quaternion.identity(),
      (n.visible = !0),
      (this.studioScene.environment = this.scene.environment),
      this.studioScene.add(n),
      this.studioCamera.position.set(7.4, 2.6, 8.4),
      this.studioCamera.lookAt(0, 0.7, 0),
      this.shot(e, this.studioScene, this.studioCamera, this.studio.g, 600, 260));
  }
  panel(e, t, n, r, i = 16, a = `rgba(16, 18, 22, 0.86)`) {
    let o = this.g;
    ((o.fillStyle = a), o.beginPath(), o.roundRect(e, t, n, r, i), o.fill());
  }
  text(e, t, n, r, i = `#f4f6f8`, a = 500, o = `left`, s) {
    let c = this.g;
    ((c.font = `${a} ${r}px system-ui, "Segoe UI", sans-serif`), (c.fillStyle = i), (c.textAlign = o));
    let l = e;
    if (s) for (; l.length > 3 && c.measureText(l).width > s;) l = `${l.slice(0, -2)}…`;
    c.fillText(l, t, n);
  }
  button(e, t, n, r, i, a, o = 20, s = `rgba(255,255,255,0.1)`, c = `#f4f6f8`) {
    (this.panel(t, n, r, i, 11, s),
      this.text(e, t + r / 2, n + i / 2 + o * 0.35, o, c, 600, `center`, r - 10),
      this.hits.push({ x: t, y: n, w: r, h: i, action: a }));
  }
  gears(e, t) {
    [`P`, `R`, `N`, `D`].forEach((n, r) => this.text(n, 30 + r * 24, t, 19, e.gear === n ? `#5aa9ff` : `#77808a`, 700));
  }
  media(e, t, n, r) {
    (this.panel(t, n, r, 108),
      this.text(e.radio.on ? e.radio.title : `Radio off`, t + 18, n + 30, 21, `#f4f6f8`, 600, `left`, r - 36),
      this.text(e.radio.station, t + 18, n + 51, 15, `#9aa6b2`),
      this.panel(t + 18, n + 59, r - 36, 4, 2, `rgba(255,255,255,0.18)`),
      e.radio.on && this.panel(t + 18, n + 59, Math.max(4, (r - 36) * e.radio.progress), 4, 2, `#f4f6f8`));
    let i = (r - 36) / 5;
    [
      [`⏮`, `radio-prev`],
      [e.radio.on ? `❚❚` : `▶`, `radio-play`],
      [`⏭`, `radio-next`],
      [`−`, `volume-down`],
      [`+`, `volume-up`],
    ].forEach(([e, r], a) => this.button(e, t + 18 + a * i, n + 70, i - 6, 30, r, 18));
  }
  miniMap(e, t, n, r, i, a) {
    let o = [[t.x, t.z], ...e.route],
      s =
        e.route.length > 1
          ? ST(o, i, a, { x: 24, y: 24, w: i - 48, h: a - 48 }, 1.4)
          : { cx: t.x, cz: t.z, scale: 0.9 };
    ((this.mapBuffer.el.width = i),
      (this.mapBuffer.el.height = a),
      drawIslandMap(this.mapBuffer.g, i, a, this.ground, s, {
        path: e.route,
        pathColor: `#2f86ff`,
        cars: [{ ...t, color: `#ff5a5f` }],
      }));
    let c = this.g;
    (c.save(),
      c.beginPath(),
      c.roundRect(n, r, i, a, 16),
      c.clip(),
      c.drawImage(this.mapBuffer.el, n, r),
      c.restore(),
      this.hits.push({ x: n, y: r, w: i, h: a, action: `map` }));
  }
  reality(e, t) {
    let n = this.g,
      r = n.createLinearGradient(0, 0, 330, 0);
    (r.addColorStop(0, `rgba(8, 12, 18, 0.62)`),
      r.addColorStop(1, `rgba(8, 12, 18, 0)`),
      (n.fillStyle = r),
      n.fillRect(0, 0, 330, 300),
      this.gears(e, 32),
      this.text(String(e.speed), 28, 112, 78, `#ffffff`, 300),
      this.text(`km/h`, 32, 138, 18, `#d5dee6`, 600));
    let i = e.mode !== `MANUAL`;
    if (
      (this.text(i ? `Self-Driving` : `Manual`, 30, 170, 19, i ? `#5aa9ff` : `#d5dee6`, 700),
      i || this.button(`Start FSD`, 26, 182, 140, 42, `fsd`, 20, `#2f6fe4`),
      i &&
        (this.button(`${e.style} ▾`, 26, 178, 120, 28, `style`, 16, `rgba(0,0,0,0.35)`),
        e.trip &&
          e.trip.action !== `start` &&
          this.button(
            `Pull over`,
            26,
            210,
            120,
            28,
            e.mode === `ROBOTAXI` ? `pullover` : `park`,
            16,
            `rgba(0,0,0,0.35)`,
          ),
        e.streak && this.text(`${e.streak} streak`, 30, 262, 15, `#d5dee6`)),
      n.beginPath(),
      n.arc(52, 304, 28, 0, Math.PI * 2),
      (n.fillStyle = `#ffffff`),
      n.fill(),
      (n.lineWidth = 7),
      (n.strokeStyle = `#d8332a`),
      n.stroke(),
      this.text(String(e.limit), 52, 312, 23, `#14171c`, 700, `center`),
      e.lights && this.text(`≡D`, 40, 362, 24, `#5fe07a`, 800),
      e.turn)
    ) {
      let t = e.turn.left ? -1 : 1;
      ((n.strokeStyle = `#ffffff`),
        (n.lineWidth = 7),
        (n.lineCap = n.lineJoin = `round`),
        n.beginPath(),
        n.moveTo(188 - t * 10, 86),
        n.lineTo(188 - t * 10, 60),
        n.lineTo(188 + t * 16, 60),
        n.moveTo(188 + t * 4, 47),
        n.lineTo(188 + t * 17, 60),
        n.lineTo(188 + t * 4, 73),
        n.stroke(),
        this.text(e.turn.metres <= 20 ? `Now` : `${e.turn.metres} m`, 222, 62, 26, `#ffffff`, 700),
        this.text(e.turn.street, 222, 90, 19, `#d5dee6`, 500, `left`, 280));
    }
    (this.text(e.clock, 936, 36, 22, `#f4f6f8`, 600, `right`),
      this.text(e.reason, 936, 62, 16, `#e1e8ee`, 500, `right`, 340),
      e.map && this.miniMap(e, t, 686, 150, 260, 240),
      this.button(`Map`, 14, 470, 76, 54, `map`, 19, e.map ? `rgba(90,169,255,0.45)` : `rgba(16,18,22,0.86)`),
      this.media(e, 100, 416, 414),
      e.trip &&
        (this.panel(524, 416, 422, 108),
        this.text(e.trip.eta, 542, 446, 21, `#f4f6f8`, 700),
        this.text(e.trip.detail, 928, 446, 18, `#f4f6f8`, 600, `right`, 250),
        this.text(e.trip.destination, 542, 470, 17, `#9aa6b2`, 500, `left`, 386),
        this.button(e.trip.button, 542, 484, 386, 32, e.trip.action, 17)));
  }
  carPage(e, t) {
    let n = this.g,
      r = n.createLinearGradient(0, 0, 0, 600);
    if (
      (r.addColorStop(0, `#0d0f14`),
      r.addColorStop(1, `#1a1c25`),
      (n.fillStyle = r),
      n.fillRect(0, 0, 960, 600),
      this.gears(e, 30),
      this.text(`${e.speed} km/h`, 140, 30, 19, `#d5dee6`, 600),
      this.text(e.clock, 936, 30, 20, `#f4f6f8`, 600, `right`),
      [`Left`, `Rear`, `Right`].forEach((e, t) => {
        let r = 14 + t * 316;
        (n.save(),
          n.beginPath(),
          n.roundRect(r, 44, 300, 180, 14),
          n.clip(),
          n.drawImage(this.feeds[t].el, r, 44),
          t === 1 &&
            ((n.strokeStyle = `#ff4438`),
            (n.lineWidth = 5),
            n.beginPath(),
            n.moveTo(r + 46, 224),
            n.quadraticCurveTo(r + 90, 174, r + 112, 140),
            n.moveTo(r + 254, 224),
            n.quadraticCurveTo(r + 210, 174, r + 188, 140),
            n.stroke()),
          n.restore(),
          this.text(e, r + 10, 64, 14, `#ffffff`, 700));
      }),
      n.drawImage(this.studio.el, 14, 236),
      e.lights)
    ) {
      let e = n.createLinearGradient(260, 380, 30, 420);
      (e.addColorStop(0, `rgba(220, 240, 255, 0.55)`),
        e.addColorStop(1, `rgba(220, 240, 255, 0)`),
        (n.fillStyle = e),
        n.beginPath(),
        n.moveTo(250, 372),
        n.lineTo(20, 380),
        n.lineTo(20, 468),
        n.lineTo(258, 392),
        n.fill());
    }
    (this.miniMap(e, t, 630, 236, 316, 286),
      e.mode === `MANUAL` && this.button(`Start FSD`, 330, e.trip ? 280 : 236, 290, 38, `fsd`, 19, `#2f6fe4`),
      this.media(e, 14, 412, 300),
      this.panel(324, 412, 296, 108),
      this.button(`🔍 Navigate`, 338, 424, 268, 34, `phone`, 18),
      this.button(`Garage`, 338, 470, 131, 36, `go:garage`, 17),
      this.button(`Pier`, 475, 470, 131, 36, `go:pier`, 17),
      e.trip &&
        this.button(
          `${e.trip.button} · ${e.trip.destination}`,
          330,
          236,
          290,
          36,
          e.trip.action,
          17,
          e.trip.action === `start` ? `#2f86ff` : `rgba(255,255,255,0.12)`,
        ));
  }
  dock(e) {
    (this.panel(0, 534, 960, nD, 0, `#0b0c0f`),
      [
        [{ viz: `Reality`, reality: `Car`, car: `Visual` }[e.view], `view`, !1],
        [`Camera`, `camera`, !1],
        [`Lights`, `lights`, e.lights],
        [`Horn`, `horn`, !1],
        [`Map`, `map`, e.map],
        [`Phone`, `phone`, !1],
        [`Close`, `close`, !1],
      ].forEach(([e, t, n], r) =>
        this.button(e, 10 + r * 135, 544, 130, 46, t, 19, n ? `rgba(90,169,255,0.35)` : `rgba(255,255,255,0.07)`),
      ));
  }
};
export var aD = new MeshStandardMaterial({ vertexColors: !0, roughness: 0.55, metalness: 0.35, side: 2 });
export var oD = new MeshStandardMaterial({ vertexColors: !0, roughness: 0.25, metalness: 0.55, side: 2 });
export var sD = new MeshStandardMaterial({ color: 1319726, roughness: 0.05, metalness: 0.8 });
export var cD = new MeshStandardMaterial({ color: 6948872, emissive: 0xff1a12, emissiveIntensity: 0.25 });
export var lD = new MeshStandardMaterial({ color: 0x9a1010, emissive: 0xff1a12, emissiveIntensity: 2.8 });
export var uD = new MeshStandardMaterial({ color: 0xdfe6ea, emissive: 0xfff0d0, emissiveIntensity: 0.3 });
export function dD(e, t) {
  let n = _7(`t`, e);
  n.setup.paint = t;
  let r = VEHICLES.find((t) => t.id === e),
    i = new CarVisual(r, n.setup, `low`),
    a = (e, t) => {
      e.updateMatrixWorld(!0);
      let n = e.matrixWorld.clone().invert(),
        r = new Map();
      e.traverse((e) => {
        if (!(e instanceof Mesh)) return;
        let t = e.material,
          i = t.transparent
            ? sD
            : t.emissive?.getHex() === 0xff1a12
              ? cD
              : t.emissiveIntensity > 0.5 && t.metalness === 0.5
                ? uD
                : t instanceof MeshPhysicalMaterial
                  ? oD
                  : aD,
          a = e.geometry.clone().applyMatrix4(n.clone().multiply(e.matrixWorld));
        a.index && (a = a.toNonIndexed());
        for (let e of Object.keys(a.attributes)) e !== `position` && e !== `normal` && a.deleteAttribute(e);
        if (i === oD || i === aD) {
          let e = a.getAttribute(`position`).count,
            n = new Float32Array(e * 3);
          for (let r = 0; r < e; r++) t.color.toArray(n, r * 3);
          a.setAttribute(`color`, new BufferAttribute(n, 3));
        }
        (r.get(i) ?? r.set(i, []).get(i)).push(a);
      });
      for (let [e, n] of r) {
        let r = new Mesh(mergeGeometries(n), e);
        ((r.castShadow = e === oD), e === cD && (r.name = `tail`), t.add(r));
        for (let e of n) e.dispose();
      }
    },
    o = new Group(),
    [s, ...c] = i.root.children;
  a(s, o);
  let l = c.map((e, t) => {
    let n = new Group();
    return (a(e, n), n.position.copy(e.position), (n.name = `wheel${t}`), o.add(n), n);
  });
  return (i.dispose(), { group: o, wheels: l, radius: r.wheelRadius });
}
