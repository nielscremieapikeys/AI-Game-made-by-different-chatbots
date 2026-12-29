// Recovered from archive/Bayside Island Garage Edition.html (production bundle). Edit freely: this is now the source of truth.
import { a7, h7, p7 } from '../world/layout.js';
import { vT } from './mapDrawing.js';
import { CO, wO } from './menus.js';
import { VICE, VICE_LAND } from '../world/viceLayout.js';
export var Minimap = class {
  canvas;
  base = document.createElement(`canvas`);
  g;
  constructor(e, t) {
    ((this.canvas = e), (e.width = e.height = 380), (this.g = e.getContext(`2d`)));
    let n = Math.ceil(a7 * CO);
    this.base.width = this.base.height = n;
    let r = this.base.getContext(`2d`),
      i = (e) => (e + a7 / 2) * CO;
    ((r.fillStyle = `#123249`), r.fillRect(0, 0, n, n), (r.fillStyle = `#4c6a47`), r.beginPath());
    for (let e = 0; e <= 360; e++) {
      let t = (e / 360) * Math.PI * 2,
        n = vT(t);
      r.lineTo(i(Math.cos(t) * n), i(Math.sin(t) * n));
    }
    (r.fill(),
      r.fillRect(i(VICE.ox + VICE_LAND.x0), i(VICE.oz + VICE_LAND.z0), (VICE_LAND.x1 - VICE_LAND.x0) * CO, (VICE_LAND.z1 - VICE_LAND.z0) * CO),
      (r.lineCap = `round`), (r.lineJoin = `round`), (r.strokeStyle = `#d5dde2`));
    for (let e of t.roads)
      ((r.lineWidth = e.halfTotal * 2 * CO),
        r.beginPath(),
        e.points.forEach((e, t) => (t ? r.lineTo(i(e.x), i(e.z)) : r.moveTo(i(e.x), i(e.z)))),
        r.stroke());
  }
  draw(e, t, n, r, i, a = []) {
    let o = this.g,
      s = this.canvas.width,
      c = s / 2 / wO;
    (o.clearRect(0, 0, s, s), o.save(), o.beginPath(), o.arc(s / 2, s / 2, s / 2, 0, Math.PI * 2), o.clip());
    let l = wO * 2 * CO;
    (o.drawImage(this.base, (e + a7 / 2) * CO - l / 2, (t + a7 / 2) * CO - l / 2, l, l, 0, 0, s, s),
      a.length > 1 &&
        ((o.strokeStyle = `#4ea8ff`),
        (o.lineWidth = 6),
        o.beginPath(),
        a.forEach(([n, r], i) =>
          i ? o.lineTo(s / 2 + (n - e) * c, s / 2 + (r - t) * c) : o.moveTo(s / 2 + (n - e) * c, s / 2 + (r - t) * c),
        ),
        o.stroke()));
    let u = (n, r, i, a) => {
      let l = (n - e) * c,
        u = (r - t) * c,
        d = Math.hypot(l, u),
        f = s / 2 - a - 4;
      (d > f && ((l *= f / d), (u *= f / d)),
        (o.fillStyle = i),
        o.beginPath(),
        o.arc(s / 2 + l, s / 2 + u, a, 0, Math.PI * 2),
        o.fill());
    };
    u(p7.x, p7.z, `#ff6b5e`, 10);
    for (let n of h7)
      (Math.hypot(n.x - e, n.z - t) < wO || i.includes(n.id)) &&
        u(n.x, n.z, i.includes(n.id) ? `#9fb3c2` : `#ffffff`, 6);
    for (let e of r) u(e.x, e.z, e.color, 9);
    (o.translate(s / 2, s / 2),
      o.rotate(Math.PI - n),
      (o.fillStyle = `#f3d9a4`),
      (o.strokeStyle = `#1b1408`),
      (o.lineWidth = 3),
      o.beginPath(),
      o.moveTo(0, -16),
      o.lineTo(11, 12),
      o.lineTo(0, 6),
      o.lineTo(-11, 12),
      o.closePath(),
      o.stroke(),
      o.fill(),
      o.restore());
  }
};
