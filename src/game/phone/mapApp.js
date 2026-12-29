// Recovered from archive/Bayside Island Garage Edition.html (production bundle). Edit freely: this is now the source of truth.
import { a7 } from '../world/layout.js';
import { PLACES } from '../robotaxi/autopilot.js';
import { drawIslandMap, eE, gT, makeCanvas, tE } from '../ui/mapDrawing.js';
export var PhoneMap = class {
  host;
  map = makeCanvas(340, 720);
  view = { cx: 0, cz: 0, scale: 0.5 };
  pick = null;
  constructor(e) {
    ((this.host = e),
      this.map.el.addEventListener(`click`, (e) => {
        let t = this.map.el.getBoundingClientRect(),
          n = this.view.cx + (((e.clientX - t.left) / t.width) * 340 - 170) / this.view.scale,
          r = this.view.cz + (((e.clientY - t.top) / t.height) * 720 - 360) / this.view.scale,
          i = PLACES.find((e) => Math.hypot(e.x - n, e.z - r) * this.view.scale < 16),
          a = i ? null : this.host.net.places(n, r, 110)[0];
        this.pick = i ?? (a ? { id: `pin`, name: `Map pin`, x: a.x, z: a.z, kind: `curb` } : null);
      }));
  }
  opened() {
    let e = this.host.player();
    ((this.view = { cx: e.x, cz: e.z, scale: 0.55 }), (this.pick = null));
  }
  signature() {
    return `${this.pick?.name}|${this.pick?.x}|${this.host.navigation()?.name}|${this.host.context()}`;
  }
  render() {
    let e = this.host.navigation(),
      t = this.pick
        ? `<h3>${eE(this.pick.name)}</h3><div class="pair"><button data-a="navigate">Show route</button>${this.host.context() === `drive` ? `<button data-a="drive">Drive me there</button>` : ``}</div>`
        : e
          ? `<h3>Route: ${eE(e.name)}</h3><button data-a="clear">Stop route</button>`
          : `<p>Click a road or a place.</p>`;
    return `<div class="ride"><div class="map"></div><div class="zoom"><button data-a="in">+</button><button data-a="out">−</button><button data-a="me" aria-label="my position">${gT(`locate`, 16)}</button></div>
      <div class="sheet"><i class="grab"></i>${t}</div></div>`;
  }
  mounted(e) {
    e.querySelector(`.map`)?.append(this.map.el);
  }
  action(e) {
    let t = this.host.player();
    (e === `in` && (this.view.scale = Math.min(2.4, this.view.scale * 1.6)),
      e === `out` && (this.view.scale = Math.max(340 / a7, this.view.scale / 1.6)),
      e === `me` && ((this.view.cx = t.x), (this.view.cz = t.z)),
      e === `navigate` && this.pick && (this.host.navigate(this.pick), (this.pick = null)),
      e === `clear` && this.host.navigate(null),
      e === `drive` && this.pick && this.host.taxi.driveTo(this.pick) && (this.pick = null));
  }
  tick() {
    let e = this.host.player(),
      t = PLACES.filter((e) => e.kind !== `curb`).map((e) => ({ x: e.x, z: e.z }));
    this.pick && t.push({ x: this.pick.x, z: this.pick.z });
    let n = this.host.navigation();
    (n && t.push({ x: n.x, z: n.z }),
      drawIslandMap(this.map.g, 340, 720, this.host.ground, this.view, { me: e, pins: t }));
  }
};
export var uE = (e) => {
  let t = (Date.now() - e) / 1e3;
  return t < 90
    ? `Just now`
    : t < 5400
      ? `${Math.round(t / 60)} min ago`
      : t < 129600
        ? `${Math.round(t / 3600)} h ago`
        : `${Math.round(t / 86400)} days ago`;
};
export var dE = 340;
export var fE = 720;
var pE = 8.5;
export var mE = `BAY-AI04`;
export var hE = `<svg class="topview" viewBox="0 0 200 330" fill="none" stroke="#6c727b" stroke-width="1.6" stroke-linejoin="round">
  <defs><radialGradient id="podglow"><stop offset="0" stop-color="#4ff3ea" stop-opacity="0.75"/><stop offset="1" stop-color="#4ff3ea" stop-opacity="0"/></radialGradient></defs>
  <ellipse class="glow" cx="100" cy="30" rx="80" ry="30" fill="url(#podglow)" stroke="none"/>
  <path d="M52 34Q100 16 148 34Q164 44 164 76V262Q164 298 140 304Q100 312 60 304Q36 298 36 262V76Q36 44 52 34Z" fill="#090a0c"/>
  <path d="M56 33Q100 21 144 33" stroke="#7ffaf2" stroke-width="3.5" stroke-linecap="round"/>
  <path d="M55 118Q100 92 145 118L136 146Q100 134 64 146Z"/>
  <path d="M64 146Q100 134 136 146V232Q100 242 64 232Z"/>
  <path d="M64 232Q100 242 136 232L142 264Q100 276 58 264Z"/>
  <path d="M55 118L44 130V232L58 264M145 118L156 130V232L142 264M44 184H64M136 184H156"/>
  <path d="M29 84V122M171 84V122M29 224V262M171 224V262" stroke-width="7" stroke-linecap="round" stroke="#2c3036"/>
</svg>`;
export var gE = (e) => `${Math.floor(e / 60)}:${String(Math.floor(e % 60)).padStart(2, `0`)}`;
export var _E = { curb: `Street stop`, bay: `Car park`, garage: `Dealership · Garage`, end: `Viewpoint` };
export var vE = (e) => Math.max(1, Math.round(e / pE / 60));
export var yE = (e) => tE(new Date(Date.now() + (e / pE) * 1e3));
export var bE = (e) => (e < 1e3 ? `${Math.round(e / 10) * 10} m` : `${(e / 1e3).toFixed(1)} km`);
export function xE(e, t) {
  let n = [];
  for (let r = t; r < e.length; r += 6) {
    let t = e.at(r);
    n.push([t.x, t.z]);
  }
  let r = e.at(e.length);
  return (n.push([r.x, r.z]), n);
}
