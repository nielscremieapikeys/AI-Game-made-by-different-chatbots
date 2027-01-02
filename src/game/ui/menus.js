// Recovered from archive/Bayside Island Garage Edition.html (production bundle). Edit freely: this is now the source of truth.
import { DYNAMIC_WEATHER, weatherLabel, weatherTypeIds } from '../weather/weatherTypes.js';
import { WEATHER_QUALITY_SETTINGS } from '../weather/weatherQuality.js';
import { xO } from './hud.js';
export var Menus = class {
  actions;
  title = document.createElement(`div`);
  pause = document.createElement(`div`);
  constructor(e, t) {
    ((this.actions = t),
      (this.title.className = `screen`),
      (this.title.id = `title`),
      (this.title.innerHTML = `<div><h1>BAYSIDE</h1><h2>ISLAND GARAGE EDITION</h2>
      <button class="primary" data-a="play" disabled>Building the island…</button>
      <p class="note"></p>${xO()}</div>`),
      (this.pause.className = `screen`),
      (this.pause.id = `pause`),
      (this.pause.hidden = !0),
      e.append(this.title, this.pause),
      this.title.querySelector(`button`).addEventListener(`click`, () => t.play()));
  }
  ready(e, t) {
    let n = this.title.querySelector(`button`);
    ((n.disabled = !1),
      (n.textContent = e ? `Continue` : `Start driving`),
      (this.title.querySelector(`.note`).textContent = t),
      n.focus());
  }
  fail(e) {
    ((this.title.querySelector(`.note`).textContent = e),
      (this.title.querySelector(`button`).textContent = `Could not start`));
  }
  hideTitle() {
    this.title.hidden = !0;
  }
  get paused() {
    return !this.pause.hidden;
  }
  close() {
    (document.activeElement?.blur(), (this.pause.hidden = !0));
  }
  open(e, t) {
    let n = (e, t, n) => `<option value="${e}" ${e === n ? `selected` : ``}>${t}</option>`;
    ((this.pause.innerHTML = `<div class="card" role="dialog" aria-label="Paused">
      <h3>PAUSED</h3>
      <button class="primary" data-a="resume">Resume</button>
      <label class="field">Graphics <select data-s="quality">${n(`low`, `Low (fast shadows) · light AO`, e.quality)}${n(`medium`, `Medium (cascaded shadows) · AO`, e.quality)}${n(`high`, `High (full shadows and bloom) · full AO`, e.quality)}</select></label>
      <label class="field">Light shafts <select data-s="godRays">${n(`off`, `Off`, e.godRays)}${n(`low`, `Low (screen-space)`, e.godRays)}${n(`high`, `High (volumetric on High graphics)`, e.godRays)}</select></label>
      <label class="field">Weather <select data-s="weather">${[...weatherTypeIds(), DYNAMIC_WEATHER].map((id) => n(id, weatherLabel(id), e.weather)).join(``)}</select></label>
      <label class="field">Weather effects <select data-s="weatherQuality">${WEATHER_QUALITY_SETTINGS.map((id) => n(id, id[0].toUpperCase() + id.slice(1), e.weatherQuality)).join(``)}</select></label>
      <label class="field">Volume <input type="range" min="0" max="1" step="0.05" value="${e.volume}" data-s="volume"></label>
      <label class="field">Full day lasts <select data-s="dayMinutes">${n(0, `Time frozen`, e.dayMinutes)}${n(12, `12 minutes`, e.dayMinutes)}${n(24, `24 minutes`, e.dayMinutes)}${n(96, `96 minutes`, e.dayMinutes)}</select></label>
      <label class="field">Camera <select data-s="camera">${n(0, `Close`, e.camera)}${n(1, `Standard`, e.camera)}${n(2, `Far`, e.camera)}${n(3, `First person`, e.camera)}</select></label>
      <label class="field">Autopilot style <select data-s="profile">${n(`chill`, `Chill`, e.profile)}${n(`standard`, `Standard`, e.profile)}${n(`brisk`, `Brisk`, e.profile)}</select></label>
      <label class="field">Traffic <select data-s="traffic">${n(`off`, `Off`, e.traffic)}${n(`light`, `Light`, e.traffic)}${n(`normal`, `Normal`, e.traffic)}</select></label>
      <button data-a="recover">Recover car to the road</button>
      ${t ? `<button data-a="abandon">Abandon delivery</button>` : ``}
      <button data-a="new">New game</button>
      ${xO()}
    </div>`),
      (this.pause.hidden = !1),
      this.pause.querySelector(`[data-a="resume"]`).focus());
    let r = !1;
    (this.pause.querySelectorAll(`button[data-a]`).forEach((e) =>
      e.addEventListener(`click`, () => {
        let t = e.dataset.a;
        (t === `resume` && this.actions.resume(),
          t === `recover` && this.actions.recover(),
          t === `abandon` && this.actions.abandonJob(),
          t === `new` &&
            (r ? this.actions.newGame() : ((r = !0), (e.textContent = `Click again to erase all progress`))));
      }),
    ),
      this.pause.querySelectorAll(`[data-s]`).forEach((e) =>
        e.addEventListener(`input`, () => {
          let t = e.dataset.s;
          this.actions.settings(
            t === `quality`
              ? { quality: e.value }
              : {
                  [t]: t === `profile` || t === `traffic` || t === `weather` || t === `weatherQuality` || t === `godRays` ? e.value : Number(e.value),
                },
          );
        }),
      ));
  }
};
export var CO = 0.3;
export var wO = 330;
