// Recovered from archive/Bayside Island Garage Edition.html (production bundle). Edit freely: this is now the source of truth.
import { ET, TT, eE, gT, nE, tE } from '../ui/mapDrawing.js';
export var PhoneShell = class {
  host;
  el = document.createElement(`div`);
  button = document.createElement(`button`);
  screen;
  content;
  clock;
  apps = new Map();
  app = null;
  locked = !0;
  closedAt = 0;
  signature = ``;
  timer = 0;
  dragY = null;
  constructor(e, t) {
    ((this.host = t),
      (this.el.id = `phone`),
      (this.el.hidden = !0),
      (this.el.innerHTML = `<div class="device"><i class="key k1"></i><i class="key k2"></i><i class="key k3"></i>
      <div class="glass"><div class="status"><b></b><span class="island"></span><span class="sys"><i class="sig"></i><i class="batt"></i></span></div>
      <div class="content"></div><button class="homebar" data-a="home" aria-label="Home"></button></div></div>`),
      (this.screen = this.el.querySelector(`.glass`)),
      (this.content = this.el.querySelector(`.content`)),
      (this.clock = this.el.querySelector(`.status b`)),
      (this.button.id = `appbtn`),
      (this.button.innerHTML = `<kbd>P</kbd> Phone`),
      (this.button.hidden = !0),
      this.button.addEventListener(`click`, () => {
        (this.toggle(), this.button.blur());
      }),
      e.append(this.button, this.el),
      this.screen.addEventListener(`click`, (e) => {
        let t = e.target.closest(`[data-a]`);
        if (!t) return;
        t.blur();
        let n = t.dataset.a,
          r = t.dataset.v ?? ``;
        n === `home`
          ? this.locked
            ? this.unlock()
            : this.show(null)
          : n === `open`
            ? this.show(r)
            : n === `unlock`
              ? this.unlock()
              : n.startsWith(`widget-`)
                ? this.widget(n.slice(7))
                : (this.current()?.action?.(n, r), (this.signature = ``));
      }),
      this.screen.addEventListener(`input`, (e) => {
        let t = e.target;
        t.dataset.i && this.current()?.input?.(t.dataset.i, t.value, this.content);
      }),
      this.screen.addEventListener(`pointerdown`, (e) => {
        this.dragY = e.clientY;
      }),
      this.screen.addEventListener(`pointerup`, (e) => {
        (this.locked && this.dragY !== null && this.dragY - e.clientY > 40 && this.unlock(), (this.dragY = null));
      }),
      addEventListener(`resize`, () => this.fit()),
      this.fit());
  }
  register(e, t) {
    this.apps.set(e, t);
  }
  fit() {
    let e = Math.min(1, (innerHeight - 20) / 760, (innerWidth - 20) / 370);
    (this.el.style.setProperty(`--s`, String(e)),
      document.documentElement.style.setProperty(`--phone`, `${Math.round(370 * e)}px`));
  }
  get open() {
    return !this.el.hidden;
  }
  toggle(e = !this.open) {
    e !== this.open &&
      ((this.el.hidden = !e),
      document.body.classList.toggle(`phone-open`, e),
      e && performance.now() - this.closedAt > 9e4 && (this.locked = !0),
      e || ((this.closedAt = performance.now()), document.activeElement?.blur()),
      (this.signature = ``));
  }
  openApp(e) {
    (this.toggle(!0), (this.locked = !1), this.show(e));
  }
  unlock() {
    ((this.locked = !1), (this.signature = ``));
  }
  show(e) {
    ((this.app = e && this.apps.has(e) ? e : null),
      this.current()?.opened?.(),
      (this.signature = ``),
      (this.timer = 0));
  }
  current() {
    return this.app ? this.apps.get(this.app) : void 0;
  }
  widget(e) {
    let t = this.host.taxi;
    (e === `summon` && t.summon() && this.show(`ride`),
      e === `park` && t.park(),
      e === `lights` && this.host.toggleLights(),
      e === `horn` && this.host.honk(),
      (this.signature = ``));
  }
  home() {
    let e = this.host.ownCar(),
      t = Math.round(e.condition * 100),
      n = (e, t, n = !1) =>
        `<button data-a="widget-${e}" class="${n ? `on` : ``}" aria-label="${e}">${gT(t, 22)}</button>`;
    return `<div class="home"><div class="widget"><b>${e.name}</b><div class="cond"><i style="width:${t}%"></i></div><small>Condition ${t}%</small>
      <div class="row4">${n(`summon`, `summon`)}${n(`park`, `park`)}${n(`lights`, `lights`, this.host.lights())}${n(`horn`, `horn`)}</div></div>
      <div class="grid">${TT.map((e) => nE(e)).join(``)}</div>
      <div class="dock">${ET.map((e) => nE(e, !1)).join(``)}</div></div>`;
  }
  lock() {
    let e = new Date(),
      t = this.host.taxi,
      n =
        t.cabPhase === `waiting`
          ? `Your Robotaxi has arrived`
          : t.cabPhase === `coming`
            ? `Your Robotaxi is on its way`
            : t.job
              ? `Ride request: ${t.job.from.name}`
              : ``;
    return `<div class="lock"><p>${e.toLocaleDateString(`en-GB`, { weekday: `short`, month: `short`, day: `numeric` })}</p><h1>${tE(e)}</h1>
      ${n ? `<button class="notice" data-a="open-ride"><i>${gT(`taxi`, 20)}</i><span><b>Robotaxi</b>${eE(n)}</span></button>` : ``}
      <button class="swipe" data-a="unlock">Swipe to unlock</button></div>`;
  }
  update(e) {
    if (!this.open) return;
    this.timer -= e;
    let t = this.current(),
      n = new Date(),
      r = this.locked
        ? `lock|${tE(n)}|${this.host.taxi.cabPhase}|${this.host.taxi.job?.phase}`
        : t
          ? `${this.app}|${t.signature()}`
          : `home|${this.host.ownCar().name}|${Math.round(this.host.ownCar().condition * 100)}|${this.host.lights()}`;
    if (r !== this.signature) {
      let e = this.content.querySelector(`.scroll`)?.scrollTop ?? 0,
        n = this.signature.split(`|`)[0] === r.split(`|`)[0];
      ((this.signature = r),
        (this.screen.dataset.wall = this.locked || !t ? this.host.save.settings.wallpaper : ``),
        (this.content.innerHTML = this.locked ? this.lock() : t ? t.render() : this.home()),
        this.content.querySelector(`[data-a="open-ride"]`)?.addEventListener(`click`, (e) => {
          (e.stopPropagation(), (this.locked = !1), this.show(`ride`));
        }),
        this.locked || t?.mounted?.(this.content));
      let i = this.content.querySelector(`.scroll`);
      (i && n && (i.scrollTop = e), (this.timer = 0));
    }
    this.timer <= 0 && ((this.timer = 0.1), (this.clock.textContent = tE(n)), this.locked || t?.tick?.(this.content));
  }
};
export var iE = (e, t, n = ``) => `<div class="page app ${n}"><h2>${e}</h2><div class="scroll">${t}</div></div>`;
export var aE = (e, t) => `<div class="receipt"><span>${e}</span><b>${t}</b></div>`;
export var oE = (e) => `${(e / 1e3).toFixed(1)} km`;
export var sE = `bayside-photos`;
