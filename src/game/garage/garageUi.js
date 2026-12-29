// Recovered from archive/Bayside Island Garage Edition.html (production bundle). Edit freely: this is now the source of truth.
import { Vector3 } from 'three';
import { b5, y5 } from '../core/input.js';
import { E5, T5, UPGRADE_PARTS } from './parts.js';
import { VEHICLES, r7 } from '../vehicles/catalog.js';
import { _7 } from '../world/layout.js';
import { CarVisual } from '../vehicles/carVisual.js';
import { _S, f9, vS } from '../world/buildingKit.js';
import { ES, SS, TS, aC, eC, iC, nC, oC, rC, tC, xS } from '../world/garageBuilding.js';
var sC = [
  [`wheels`, `Wheels`],
  [`tyres`, `Tyres`],
  [`spoiler`, `Spoiler`],
  [`kit`, `Body kit and bumpers`],
  [`lights`, `Lighting`],
  [`tint`, `Window tint`],
  [`interior`, `Interior`],
  [`engine`, `Engine`],
  [`brakes`, `Brakes`],
  [`suspension`, `Suspension`],
];
var cC = (e) =>
  `${e.category} · ${(function (e) {
    let t = 0;
    for (let n = 0.3; n < 1; n += 0.02) {
      let r = e.torque * Math.min(1.02, Math.max(0.55, 0.65 + 1.25 * n - 1.05 * n * n));
      t = Math.max(t, (r * n * e.redline * Math.PI) / 30 / 745.7);
    }
    return Math.round(t);
  })(e)} hp · ${e.mass.toLocaleString(`en-US`)} kg · ${e.drivetrain.toUpperCase()}`;
var GaragePanel = class {
  el = document.createElement(`aside`);
  constructor(e, t) {
    ((this.el.id = `garage`),
      (this.el.hidden = !0),
      e.appendChild(this.el),
      this.el.addEventListener(`click`, (e) => {
        let n = e.target.closest(`button[data-a]`);
        n && !n.disabled && t(n.dataset.a, n.dataset.v ?? ``);
      }));
  }
  hide() {
    this.el.hidden = !0;
  }
  render(e) {
    let t = this.el.querySelector(`.body`)?.scrollTop ?? 0,
      n = this.el.dataset.tab === e.tab,
      r = [
        [`collection`, `Collection`],
        [`custom`, `Customise`],
        [`dealer`, `Dealership`],
        [`workshop`, `Workshop`],
      ],
      { body: i, footer: a } = this[e.tab](e);
    ((this.el.innerHTML = `
      <header><b>GARAGE</b><em>${SS(e.save.money)}</em></header>
      <nav>${r.map(([t, n]) => `<button data-a="tab" data-v="${t}" class="${t === e.tab ? `on` : ``}">${n}</button>`).join(``)}</nav>
      <div class="body">${i}</div>
      <footer><div class="msg ${e.bad ? `bad` : ``}">${e.message}</div>${a}<span class="grow"></span><button data-a="close">Close <kbd>Esc</kbd></button></footer>`),
      (this.el.dataset.tab = e.tab),
      (this.el.hidden = !1),
      n && (this.el.querySelector(`.body`).scrollTop = t));
  }
  carRows(e) {
    return e.save.cars
      .map((t) => {
        let n = r7(t.modelId);
        return `<button class="row ${t.uid === e.car.uid ? `on` : ``}" data-a="select" data-v="${t.uid}">
        <span><span>${n.name}</span><small>${cC(n)}</small></span>
        <span class="price">${t.uid === e.save.activeCar ? `Driving` : `${Math.round(t.setup.condition * 100)}%`}</span></button>`;
      })
      .join(``);
  }
  collection(e) {
    let t = xS[e.save.capacity],
      n =
        e.save.capacity < 6 && t !== void 0
          ? `<button data-a="expand">Expand the garage · ${SS(t)}</button>`
          : `<p class="hint">The garage is at full size.</p>`;
    return {
      body: `<p class="hint">${e.save.cars.length} of ${e.save.capacity} places used</p>${this.carRows(e)}${n}
        <p class="hint">${r7(e.car.modelId).blurb} Drag the view to walk around it.</p>`,
      footer: `<button class="primary" data-a="drive" ${e.car.uid === e.save.activeCar ? `disabled` : ``}>Take the wheel</button>`,
    };
  }
  custom(e) {
    let t = TS(e.car.setup, e.change),
      n = T5.map(
        (e) =>
          `<button class="swatch ${e === t.paint ? `on` : ``}" style="--c:${e};background:${e}" data-a="paint" data-v="${e}" aria-label="Paint ${e}"></button>`,
      ).join(``),
      r = E5.map(
        (e) =>
          `<button class="${e === t.finish ? `on` : ``}" data-a="finish" data-v="${e}">${e[0].toUpperCase() + e.slice(1)}</button>`,
      ).join(``),
      i = sC
        .map(
          ([n, r]) =>
            `<div class="group"><h4>${r}</h4><div class="opts">${UPGRADE_PARTS.filter((e) => e.slot === n)
              .map((r) => {
                let i = r.price === 0 || e.car.ownedParts.includes(r.id) || e.car.setup.parts[n] === r.id;
                return `<button class="${t.parts[n] === r.id ? `on` : ``}" data-a="part" data-v="${n}|${r.id}" title="${r.note ?? ``}">${r.name}${i ? `` : ` · ${SS(r.price)}`}</button>`;
              })
              .join(``)}</div></div>`,
        )
        .join(``),
      a = ES(e.car, e.change),
      o = JSON.stringify(t) !== JSON.stringify(e.car.setup);
    return {
      body: `<p class="hint">${r7(e.car.modelId).name}. Options preview on the car; nothing is charged until you confirm.</p>
        <div class="group"><h4>Paint · ${SS(900)}</h4><div class="opts">${n}</div></div>
        <div class="group"><h4>Finish</h4><div class="opts">${r}</div></div>${i}`,
      footer: `<button class="primary" data-a="fit" ${o ? `` : `disabled`}>Confirm${a ? ` · ${SS(a)}` : ``}</button>
        <button data-a="revert" ${o ? `` : `disabled`}>Revert</button>`,
    };
  }
  dealer(e) {
    let t = r7(e.dealer),
      n = e.save.cars.length >= e.save.capacity;
    return {
      body: `${VEHICLES.map(
        (t) => `<button class="row ${t.id === e.dealer ? `on` : ``}" data-a="dealer" data-v="${t.id}">
          <span><span>${t.name}</span><small>${cC(t)}</small></span><span class="price">${SS(t.price)}</span></button>`,
      ).join(``)}
        <p class="hint">${t.blurb}</p>${n ? `<p class="hint">No free place: expand the garage or sell a car.</p>` : ``}`,
      footer: `<button class="primary" data-a="buy" ${n || e.save.money < t.price ? `disabled` : ``}>Buy · ${SS(t.price)}</button>`,
    };
  }
  workshop(e) {
    let t = iC(e.car),
      n = e.save.cars.length > 1 && e.car.uid !== e.save.activeCar;
    return {
      body: `${this.carRows(e)}
        <p class="hint">Condition ${Math.round(e.car.setup.condition * 100)}%. Damage reduces engine power.</p>
        <p class="hint">${n ? `Resale value ${SS(nC(e.car))}.` : `The car you are driving, or your only car, cannot be sold.`}</p>`,
      footer: `<button class="primary" data-a="repair" ${t ? `` : `disabled`}>Repair${t ? ` · ${SS(t)}` : ``}</button>
        <button data-a="sell" ${n ? `` : `disabled`}>${e.confirmSell ? `Confirm sale · ${SS(nC(e.car))}` : `Sell`}</button>`,
    };
  }
};
export var GarageScreen = class {
  scene;
  world;
  host;
  panel;
  stored = new Map();
  show = null;
  tab = `collection`;
  selected = ``;
  dealer = `corsair`;
  change = {};
  message = ``;
  bad = !1;
  confirmSell = !1;
  isOpen = !1;
  centre = new Vector3(vS.x, vS.y, vS.z);
  angle = { value: 0.75 };
  constructor(e, t, n, r) {
    ((this.scene = t),
      (this.world = n),
      (this.host = r),
      (this.panel = new GaragePanel(e, (e, t) => this.handle(e, t))));
  }
  refreshStored() {
    for (let e of this.stored.values()) (e.model.dispose(), this.world.removeCollider(e.collider, !1));
    this.stored.clear();
    let e = this.host.occupied(),
      t = _S.filter((t) => !e.some((e) => Math.hypot(e.x - t.x, e.z - t.z) < 4)),
      n = [...t, ..._S.filter((e) => !t.includes(e))];
    this.host.save.cars
      .filter((e) => e.uid !== this.host.save.activeCar)
      .forEach((e, t) => {
        let r = n[t];
        if (!r) return;
        let i = new CarVisual(r7(e.modelId), e.setup);
        (i.root.position.set(r.x, r.y, r.z), (i.root.rotation.y = r.heading), this.scene.add(i.root));
        let a = i.spec.shape,
          o = f9(this.world, r.x, r.y + 0.75, r.z, a.width / 2, 0.75, a.length / 2, r.heading);
        this.stored.set(e.uid, { model: i, collider: o });
      });
  }
  nearestStored(e, t, n) {
    let r = null,
      i = n;
    for (let [n, a] of this.stored) {
      let o = Math.hypot(a.model.root.position.x - e, a.model.root.position.z - t);
      o < i && ((i = o), (r = n));
    }
    return r;
  }
  open(e) {
    ((this.isOpen = !0),
      (this.selected = e ?? this.host.save.activeCar),
      (this.tab = `collection`),
      (this.change = {}),
      (this.message = ``),
      (this.confirmSell = !1),
      this.rebuild());
  }
  close() {
    this.isOpen && ((this.isOpen = !1), this.clearPreview(), this.panel.hide());
  }
  get car() {
    let e = this.host.save;
    return e.cars.find((e) => e.uid === this.selected) ?? e.cars.find((t) => t.uid === e.activeCar);
  }
  clearPreview() {
    (this.show?.dispose(), (this.show = null));
    for (let e of this.stored.values()) e.model.root.visible = !0;
  }
  rebuild() {
    this.clearPreview();
    let e = this.tab === `dealer` ? _7(`preview`, this.dealer) : this.car,
      t = this.tab === `custom` ? TS(e.setup, this.change) : e.setup;
    ((this.show = new CarVisual(r7(e.modelId), t)),
      this.show.root.position.set(vS.x, vS.y + 0.02, vS.z),
      (this.show.root.rotation.y = vS.heading),
      this.scene.add(this.show.root));
    let n = this.stored.get(e.uid);
    (n && (n.model.root.visible = !1), this.render());
  }
  render() {
    this.panel.render({
      save: this.host.save,
      tab: this.tab,
      car: this.car,
      dealer: this.dealer,
      change: this.change,
      message: this.message,
      bad: this.bad,
      confirmSell: this.confirmSell,
    });
  }
  apply(e) {
    return ((this.message = e.message), (this.bad = !e.ok), e.ok && this.host.persist(), e.ok);
  }
  handle(e, t) {
    let n = this.host.save,
      r = y5(n);
    e !== `sell` && (this.confirmSell = !1);
    let i = n.money;
    switch (e) {
      case `close`:
        this.host.closeGarage();
        return;
      case `tab`:
        ((this.tab = t), (this.change = {}), (this.message = ``));
        break;
      case `select`:
        ((this.selected = t), (this.change = {}), (this.message = ``));
        break;
      case `dealer`:
        ((this.dealer = t), (this.message = ``));
        break;
      case `drive`:
        this.host.drive(this.selected);
        return;
      case `paint`:
        this.change = { ...this.change, paint: t };
        break;
      case `finish`:
        this.change = { ...this.change, finish: t };
        break;
      case `part`: {
        let [e, n] = t.split(`|`);
        this.change = { ...this.change, parts: { ...this.change.parts, [e]: n } };
        break;
      }
      case `revert`:
        ((this.change = {}), (this.message = ``));
        break;
      case `fit`:
        this.apply(eC(n, r, this.car.uid, this.change)) &&
          ((this.change = {}), this.car.uid === n.activeCar ? this.host.refreshActive() : this.refreshStored());
        break;
      case `buy`:
        this.apply(tC(n, r, this.dealer)) &&
          ((this.selected = n.cars[n.cars.length - 1].uid), (this.tab = `collection`), this.refreshStored());
        break;
      case `sell`:
        if (!this.confirmSell) {
          ((this.confirmSell = !0), (this.message = ``));
          break;
        }
        ((this.confirmSell = !1),
          this.apply(rC(n, r, this.car.uid)) && ((this.selected = n.activeCar), this.refreshStored()));
        break;
      case `repair`:
        this.apply(aC(n, r, this.car.uid)) &&
          (this.car.uid === n.activeCar ? this.host.refreshActive() : this.refreshStored());
        break;
      case `expand`:
        this.apply(oC(n, r));
    }
    (b5(
      n,
      { fit: `Customisation`, buy: `Car bought`, sell: `Car sold`, repair: `Repair`, expand: `Garage expansion` }[e] ??
        `Garage`,
      n.money - i,
    ),
      this.rebuild());
  }
};
export var dC = { x: 40, z: 1203 };
var fC = [
  { name: `Bayside Pier`, x: -200, z: 1203 },
  { name: `the townhouses on Upper Street`, x: -320, z: 1080 },
  { name: `Upper Street`, x: 160, z: 960 },
  { name: `the Ring Road west`, x: -760, z: 980 },
  { name: `the Ring Road east`, x: 900, z: 720 },
  { name: `the Oceanfront restaurants`, x: 340, z: 1200 },
];
export var pC = class {
  job = null;
  start(e, t) {
    let n = fC[e % fC.length],
      r = Math.abs(n.x - dC.x) + Math.abs(n.z - dC.z);
    return (
      (this.job = {
        ...n,
        timeLeft: Math.round(30 + r / 11),
        pay: Math.round((600 + r * 3) / 50) * 50,
        startCondition: t,
      }),
      this.job
    );
  }
  abandon() {
    this.job = null;
  }
  update(e, t, n, r, i, a) {
    let o = this.job;
    if (!o) return null;
    if (((o.timeLeft -= e), o.timeLeft <= 0))
      return ((this.job = null), { text: `Delivery failed: out of time.`, delivered: !1 });
    if (!r || Math.hypot(t - o.x, n - o.z) > 9) return null;
    let s = Math.max(0, o.startCondition - i),
      c = Math.round(o.pay * Math.max(0.3, 1 - s * 2.5));
    return (
      a.add(c),
      (this.job = null),
      {
        text: `Delivered to ${o.name}. +$${c.toLocaleString(`en-US`)}${s > 0.02 ? ` (damage deducted)` : ``}`,
        delivered: !0,
      }
    );
  }
};
export var mC = [5.6, 7.4, 10.5];
