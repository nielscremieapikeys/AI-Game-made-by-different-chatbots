// Recovered from archive/Bayside Island Garage Edition.html (production bundle). Edit freely: this is now the source of truth.
import { SS } from '../world/garageBuilding.js';
export var Hud = class {
  el = document.createElement(`div`);
  cache = new Map();
  map;
  constructor(e) {
    ((this.el.innerHTML = `
      <div class="chip" id="place"><b></b><span></span></div>
      <div class="chip" id="cash"><b></b><span></span></div>
      <div class="chip" id="job" hidden></div>
      <canvas id="map"></canvas>
      <div class="chip" id="dash">
        <div id="speed"><em></em><small>km/h</small></div><div id="gear"></div>
        <div class="bar rev"><i></i></div>
        <div class="bar cond"><i></i></div>
        <div id="carname"></div>
      </div>
      <div class="chip" id="prompt" hidden></div>
      <div id="toast" role="status"></div>`),
      e.appendChild(this.el),
      (this.map = this.el.querySelector(`#map`)),
      (this.q(`#speed em`).style.fontStyle = `normal`));
  }
  q(e) {
    return this.el.querySelector(e);
  }
  set(
    e,
    t,
    n = (e) => {
      e.innerHTML = t;
    },
  ) {
    this.cache.get(e) !== t && (this.cache.set(e, t), n(this.q(e)));
  }
  show(e) {
    this.el.hidden = !e;
  }
  update(e) {
    (this.set(`#place b`, e.district),
      this.set(`#place span`, e.clock),
      this.set(`#cash b`, SS(e.money)),
      this.set(`#cash span`, e.found),
      this.set(`#dash`, String(e.driving), (t) => {
        t.hidden = !e.driving;
      }),
      this.set(`#speed em`, String(Math.round(Math.abs(e.speed) * 3.6))),
      this.set(`#gear`, e.gear),
      this.set(`.rev i`, `${Math.round(e.rpm * 100)}%`, (t) => {
        t.style.width = `${Math.round(e.rpm * 100)}%`;
      }),
      this.set(`.cond i`, `${Math.round(e.condition * 100)}%`, (t) => {
        ((t.style.width = `${Math.round(e.condition * 100)}%`),
          t.parentElement.classList.toggle(`low`, e.condition < 0.5));
      }),
      this.set(`#carname`, `${e.carName} · condition ${Math.round(e.condition * 100)}%`),
      this.set(`#prompt`, e.prompt, (t) => {
        ((t.hidden = !e.prompt), (t.innerHTML = e.prompt));
      }),
      this.set(`#job`, e.job, (t) => {
        ((t.hidden = !e.job), (t.innerHTML = e.job));
      }));
  }
  toast(e) {
    let t = this.q(`#toast`),
      n = document.createElement(`div`);
    for (n.textContent = e, t.appendChild(n); t.children.length > 3;) t.firstChild.remove();
    setTimeout(() => n.remove(), 5e3);
  }
};
var bO = [
  [`<kbd>Z</kbd><kbd>S</kbd>`, `Accelerate, brake / reverse`],
  [`<kbd>Q</kbd><kbd>D</kbd>`, `Steer`],
  [`<kbd>Space</kbd>`, `Handbrake`],
  [`<kbd>F</kbd>`, `Get out / get in`],
  [`<kbd>E</kbd>`, `Garage menu, jobs`],
  [`<kbd>C</kbd>`, `Camera: close, standard, far, first person`],
  [`<kbd>P</kbd>`, `Robotaxi app`],
  [`<kbd>V</kbd>`, `Reality View`],
  [`<kbd>H</kbd>`, `Headlights`],
  [`<kbd>J</kbd>`, `Police siren (Interceptor only)`],
  [`<kbd>R</kbd>`, `Recover car to the road`],
  [`<kbd>T</kbd>`, `Skip forward two hours`],
  [`<kbd>G</kbd>`, `Rain on / off`],
  [`<kbd>Esc</kbd>`, `Pause and settings`],
];
export var xO = () => `<div class="keys">${bO.map(([e, t]) => `<span>${e}</span><span>${t}</span>`).join(``)}</div>`;
