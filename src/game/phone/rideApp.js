// Recovered from archive/Bayside Island Garage Edition.html (production bundle). Edit freely: this is now the source of truth.
import { SS } from '../world/garageBuilding.js';
import { MISSIONS, PLACES, cT } from '../robotaxi/autopilot.js';
import { ST, drawIslandMap, eE, gT, makeCanvas, tE } from '../ui/mapDrawing.js';
import { _E, bE, dE, fE, gE, hE, mE, vE, xE, yE } from './mapApp.js';
export var RideApp = class {
  host;
  view = `auto`;
  pick = null;
  preview = null;
  query = ``;
  selectedVehicleId = `cybercab`;
  map = makeCanvas(dE, fE);
  constructor(e) {
    this.host = e;
  }
  opened() {
    ((this.view = `auto`), (this.query = ``), (this.selectedVehicleId = `cybercab`));
  }
  go(e) {
    this.view = e;
  }
  screenName() {
    let e = this.host.taxi,
      t = this.host.context();
    return this.view === `vehicles`
      ? `vehicles`
      : this.view === `menu` || this.view === `taxi` || this.view === `history`
        ? this.view
      : this.view === `confirm` && this.pick
        ? `confirm`
        : this.view === `search`
          ? `home`
          : t === `ride`
            ? e.cabPhase === `aboard`
              ? e.cabTo
                ? `start`
                : `home`
              : e.cabPhase === `riding`
                ? `riding`
                : e.cabPhase === `arrived`
                  ? `arrived`
                  : `home`
            : t === `drive`
              ? e.own
                ? `own`
                : `home`
              : e.cab && e.cabPhase === `coming`
                ? `coming`
                : e.cab && e.cabPhase === `waiting`
                  ? `enter`
                  : e.own?.kind === `summon`
                    ? `own`
                    : `home`;
  }
  signature() {
    let e = this.host.taxi,
      t = this.host.save;
    return [
      this.screenName(),
      this.host.context(),
      e.cabPhase,
      e.cabTo?.id,
      this.pick?.id,
      this.selectedVehicleId,
      this.host.modelVersion(),
      e.cabVehicleId,
      e.own?.kind,
      e.taxiOn,
      e.taxiAuto,
      e.job?.phase,
      e.job?.from.id,
      e.doors.left,
      e.doors.right,
      e.doors.trunk,
      t.history.length,
      t.stats.done.length,
      this.host.radio().on,
      this.host.radio().station,
    ].join();
  }
  pickup() {
    let e = this.host.taxi,
      t = this.host.context();
    if (t === `drive`) return this.host.ownCar();
    if (t === `ride` && e.cab) return e.cab;
    let n = this.host.player(),
      r = this.host.net.places(n.x, n.z, 80)[0];
    return r ? { x: r.x, z: r.z, heading: Math.atan2(r.tx, r.tz) } : n;
  }
  choose(e) {
    let t = cT(this.host.net, this.pickup(), e);
    t
      ? ((this.pick = e), (this.preview = { path: xE(t.route, 0), metres: t.metres }), (this.selectedVehicleId = `cybercab`), (this.view = this.host.context() === `foot` && !this.host.taxi.cab ? `vehicles` : `confirm`))
      : this.host.toast(`No route to that place from here.`);
  }
  list() {
    let e = this.host.player();
    return PLACES.map((t) => ({ s: t, d: Math.hypot(t.x - e.x, t.z - e.z) }))
      .sort((e, t) => e.d - t.d)
      .map(
        ({
          s: e,
          d: t,
        }) => `<button class="place" data-a="pick" data-v="${e.id}" data-name="${eE(e.name.toLowerCase())}" ${this.query && !e.name.toLowerCase().includes(this.query) ? `hidden` : ``}>
        <i>${gT(`pin`, 18)}</i><span><b>${e.name}</b><small>${_E[e.kind]}</small></span><em>${bE(t)}</em></button>`,
      )
      .join(``);
  }
  round(e, t, n = ``) {
    return `<button class="round ${n}" data-a="${e}" aria-label="${e}">${gT(t, 18)}</button>`;
  }
  radio() {
    let e = this.host.radio(),
      t = (e, t) => `<button data-a="media" data-v="${e}" aria-label="${e}">${gT(t, 18)}</button>`;
    return `<div class="media"><span>${e.on ? `${e.title} · ${e.station}` : `Radio off`}</span>${t(`radio-prev`, `prev`)}${t(`radio-play`, e.on ? `pause` : `play`)}${t(`radio-next`, `next`)}</div>
      <div class="pair"><button data-a="media" data-v="volume-down">Volume −</button><button data-a="media" data-v="volume-up">Volume +</button></div>`;
  }
  car() {
    let e = this.host.taxi.cabVehicle;
    return `<img class="carimg" alt="${eE(e.name)}" src="${this.host.carImage(e.id)}"><p class="plate">${e.plate}</p>`;
  }
  vehicleArt(e) {
    let t = this.host.carImage(e);
    if (t) return `<img class="vehicle-image" alt="${eE(e)}" src="${t}">`;
    return e === `cybercab` ? `<svg viewBox="0 0 180 76" aria-hidden="true"><path d="M22 49 30 35q4-8 16-10l20-13q6-4 16-4h30q11 0 19 9l15 18q7 4 9 14v8H22z" fill="#c9a15f"/><path d="m67 16 15-8h29q8 0 14 8l11 15H54z" fill="#171a20" stroke="#e9d8b7" stroke-opacity=".35"/><path d="M28 43h121" stroke="#f7e7c7" stroke-width="2"/><circle cx="52" cy="57" r="11" fill="#11151a"/><circle cx="133" cy="57" r="11" fill="#11151a"/></svg>` : `<svg viewBox="0 0 180 76" aria-hidden="true"><path d="M14 48 22 33q4-8 16-10l17-10q6-4 17-4h52q12 0 20 9l12 15q8 5 10 15v9H14z" fill="#69727c"/><path d="m58 17 16-8h48q9 0 16 9l11 15H39z" fill="#171a20" stroke="#bfc8d0" stroke-opacity=".35"/><circle cx="49" cy="58" r="11" fill="#11151a"/><circle cx="137" cy="58" r="11" fill="#11151a"/></svg>`;
  }
  render() {
    let e = this.host.taxi,
      t = this.host.context(),
      n = this.host.save,
      r = this.screenName(),
      i = (e, t = ``) =>
        `<div class="top">${e}${t ? `<span class="pill" data-live="pill">${t}</span>` : `<span></span>`}${this.round(`menu`, `menu`)}</div>`,
      a = this.round(`back`, `back`);
    if (r === `home`) {
      let n = t === `foot` && e.cab && e.cabPhase !== `leaving`,
        r =
          t === `drive`
            ? [`Your car drives you`, `Free`]
            : t === `ride`
              ? [`Where to next?`, `from ` + SS(e.price(100, this.selectedVehicleId))]
              : n
                ? [`Cab booked`, ``]
                : [`Pickup in about <b>1 min</b>`, `from ` + SS(e.price(100, this.selectedVehicleId))];
      return `<div class="ride"><div class="map"></div>
        ${i(this.view === `search` ? a : `<span class="logo">ROBOTAXI</span>`, t === `foot` ? `Pickup at your location` : ``)}
        <div class="sheet tall"><i class="grab"></i>
          <label class="search">${gT(`search`, 18)}<input data-i="q" placeholder="Find a destination" value="${eE(this.query)}" autocomplete="off"></label>
          <div class="goldbar"><span>${r[0]}</span><span>${r[1]}</span></div>
          ${t === `foot` && !n ? `<div class="pair"><button data-a="summon">Summon my car</button><button data-a="order">Order without destination</button></div>` : ``}
          ${t === `drive` ? `<div class="pair"><button data-a="park">Park my car</button><button data-a="view" data-v="taxi">Taxi Mode</button></div>` : ``}
          <h4>Destinations</h4><div class="scroll">${this.list()}</div></div></div>`;
    }
    if (r === `vehicles`) {
      let distance = this.preview?.metres ?? null,
        options = e.vehicleOptions(distance),
        selected = options.find((vehicle) => vehicle.id === this.selectedVehicleId) ?? options[0],
        destination = this.pick ? eE(this.pick.name) : `Choose a destination after pickup`,
        routeDetail = this.pick ? `${bE(distance)} · ${yE(distance)}` : `No destination selected yet`;
      return `<div class="ride"><div class="map"></div>${i(`<span class="logo">ROBOTAXI</span>`, `Choose your vehicle`)}
        <div class="sheet tall vehicle-sheet"><i class="grab"></i>
          <div class="head"><h3>Choose your Robotaxi</h3><span class="selection-count">${options.length} options</span></div>
          <div class="vehicle-trip"><span><small>PICKUP</small><b>Your location</b></span><i>›</i><span><small>DESTINATION</small><b>${destination}</b></span><em>${routeDetail}</em></div>
          ${options.every((vehicle) => !vehicle.available) ? `<p class="vehicle-unavailable">No robotaxi can reach this pickup point. Move closer to a road and try again.</p>` : ``}
          <div class="vehicle-options">
            ${options.map((vehicle) => `<button class="vehicle-option ${this.selectedVehicleId === vehicle.id ? `selected` : ``}" data-a="vehicle" data-v="${vehicle.id}" aria-pressed="${this.selectedVehicleId === vehicle.id}" ${vehicle.available ? `` : `disabled`}>
              <div class="vehicle-art ${vehicle.id}">${this.vehicleArt(vehicle.id)}</div>
              <div class="vehicle-title"><b>${eE(vehicle.name)}</b><small>${vehicle.seats} seats</small></div>
              <div class="vehicle-meta"><span class="availability ${vehicle.available ? `yes` : `no`}">${vehicle.available ? `Available` : `Unavailable here`}</span><span>${vehicle.waitMinutes == null ? `No pickup estimate` : `${vehicle.waitMinutes} min pickup`}</span></div>
              <div class="vehicle-fare"><b>${vehicle.fare == null ? `Set destination` : SS(vehicle.fare)}</b><small>Estimated fare</small></div>
            </button>`).join(``)}
          </div>
          <button class="gold" data-a="confirm" ${selected?.available ? `` : `disabled`}>${selected ? `Book ${eE(selected.name)}${selected.fare == null ? `` : ` · ${SS(selected.fare)}`}` : `No vehicles available`}</button>
          <button class="vehicle-back" data-a="back">Back to destinations</button>
        </div></div>`;
    }
    if (r === `confirm`) {
      let n = this.pick,
        r = this.preview.metres,
        o = e.cab && e.cabPhase !== `leaving` ? e.cabPhase : `none`,
        [s, c, l] =
          t === `drive`
            ? [
                `${vE(r)} min drive`,
                `Your own car drives. Touch a pedal or the wheel to take over.`,
                `Drive me there · Free`,
              ]
            : t === `ride`
              ? o === `aboard`
                ? [
                    `Ready when you are`,
                    `Set the destination, then press Start ride.`,
                    `Set destination · ${SS(e.price(r, e.cabVehicleId))}`,
                  ]
                : [`Change destination`, `The cab turns towards the new place.`, `Change · ${SS(e.price(r, e.cabVehicleId))}`]
              : o === `none`
                ? [`Pickup in about 1 min`, `Wait near the road. Take a passenger seat.`, `Request ride · ${SS(e.price(r, this.selectedVehicleId))}`]
                : [`Change destination`, `Your cab keeps coming.`, `Set destination · ${SS(e.price(r, e.cabVehicleId))}`];
      return `<div class="ride"><div class="map"></div>${i(a)}
        <div class="sheet"><i class="grab"></i><div class="head"><h3>${s}</h3><button data-a="back" aria-label="close">${gT(`close`, 18)}</button></div>
          <p>${c}</p>
          <div class="steps"><div><i class="dot"></i><b>${t === `drive` ? `Your car` : `Pickup`}</b><time>${tE(new Date())}</time></div>
          <div><i class="dot end"></i><span><b>${eE(n.name)}</b><small>${_E[n.kind]} · ${bE(r)}</small></span><time>${yE(r)}</time></div></div>
          <button class="gold" data-a="confirm">${l}</button></div></div>`;
    }
    if (r === `coming`)
      return `<div class="ride"><div class="map"></div>${i(`<span class="logo">ROBOTAXI</span>`, `Meet at the pickup point`)}
        <div class="sheet"><i class="grab"></i><h3 data-live="title">Your ${eE(e.cabVehicle.name)} is on its way</h3><p>${e.cabTo ? `To ${eE(e.cabTo.name)}` : `Choose a destination now or in the car.`}</p>
          <div class="carline">${this.car()}</div>
          <div class="pair"><button data-a="search">${e.cabTo ? `Edit dropoff` : `Choose destination`}</button><button data-a="cancel">Cancel ride</button></div></div></div>`;
    if (r === `enter`) {
      let t = (e, t, n, r = !1) =>
        `<button class="orb ${n} ${r ? `on` : ``}" data-a="${e}" aria-label="${n}">${gT(t, 24)}</button>`;
      return `<div class="ride enter">
        <div class="arrowpane">${this.round(`close`, `close`, `plain`)}
          <div class="arrow" data-live="arrow"><svg viewBox="0 0 100 130" fill="none" stroke="#fff" stroke-width="11" stroke-linecap="round" stroke-linejoin="round"><path d="M50 122V14M14 50L50 12l36 38"/></svg></div>
          <h1><span data-live="metres"></span> <em>to Vehicle</em></h1></div>
        <div class="facts"><div><small>License Plate</small><b>${e.cabVehicle.plate}</b></div><div><small>Waiting at Pickup</small><b data-live="wait">${gE(180)}</b></div></div>
        <div class="controls">${hE}
          ${t(`honk`, `horn`, `horn`)}${t(`flash`, `lights`, `flash`)}
          ${t(`door-left`, `doorL`, `left`, e.doors.left)}${t(`door-trunk`, `trunk`, `trunk`, e.doors.trunk)}${t(`door-right`, `doorR`, `right`, e.doors.right)}</div>
        <div class="bottom"><div class="pair"><button data-a="search">Destination</button><button data-a="cancel">Cancel ride</button></div>
          <button class="gold" data-a="board" data-live="board">Get in</button></div></div>`;
    }
    if (r === `start`)
      return `<div class="ride start">${i(`<span></span>`)}
        <p class="sub" data-live="arrive"></p><button class="dest-link" data-a="search">${eE(e.cabTo.name)} ›</button>
        <button class="ring" data-a="start"><svg viewBox="0 0 200 200" fill="none" stroke="#fff" stroke-linecap="round">
          <circle cx="100" cy="100" r="62" stroke-width="0.8" stroke-dasharray="3 5" opacity="0.6"/>
          <g class="spin"><circle cx="100" cy="100" r="76" stroke-width="2.2" stroke-dasharray="80 60 110 228"/></g>
          <g class="spin back"><circle cx="100" cy="100" r="90" stroke-width="1.4" stroke-dasharray="70 140 120 90 20 126" opacity="0.6"/></g></svg><span>START RIDE</span></button>
        <div class="bottom"><div class="pair"><button data-a="search">Edit trip</button><button data-a="honk">Horn</button></div>
          <div class="pair"><button data-a="flash">Flash lights</button><button data-a="leave">Cancel ride</button></div></div></div>`;
    if (r === `riding` || r === `own`) {
      let t = r === `own`,
        n = t && e.own?.kind === `summon`,
        a = t ? (n ? `Your car is coming to you` : e.own.spot.name) : e.cabTo.name;
      return `<div class="ride"><div class="map"></div>${i(`<span class="logo">ROBOTAXI</span>`, t ? `Autopilot` : `On the way`)}
        <div class="sheet"><i class="grab"></i><h3 data-live="title"></h3><button class="dest-link left" data-a="search">${eE(a)} ›</button>
          ${this.radio()}
          <div class="pair">${t ? `<button data-a="stop">${n ? `Cancel summon` : `Stop autopilot`}</button><button data-a="park">Pull over</button>` : `<button data-a="search">Edit trip</button><button data-a="pullover">Pull over</button>`}</div></div></div>`;
    }
    if (r === `arrived`) {
      let t = n.history[0];
      return `<div class="ride enter">${i(`<span></span>`)}<div class="tick">✓</div><h1 class="small">You have arrived</h1><p class="sub">${eE(e.cabTo?.name ?? ``)}</p>
        <div class="bottom">${t ? `<div class="receipt"><span>Ride fare</span><b>${SS(Math.abs(t.money))}</b></div><div class="receipt"><span>Distance</span><b>${bE(t.metres)}</b></div>` : ``}
          <button class="gold" data-a="out">Get out</button><button data-a="search">Next destination</button></div></div>`;
    }
    if (r === `menu`) {
      let t = (e, t, n, r, i) =>
        `<button class="place" data-a="${e}" data-v="${t}"><i>${gT(n, 18)}</i><span><b>${r}</b><small>${i}</small></span></button>`;
      return `<div class="ride page">${i(a)}<h2>Menu</h2><div class="scroll">
        ${t(`view`, `taxi`, `taxi`, `Taxi Mode`, e.taxiOn ? `On duty` : `Earn money with your own car`)}
        ${t(`view`, `history`, `calendar`, `Ride history`, `${n.stats.rides} rides`)}
        ${t(`summon`, ``, `summon`, `Summon my car`, `When you are on foot`)}
        ${t(`park`, ``, `park`, `Park my car`, `Car park or kerbside`)}</div></div>`;
    }
    if (r === `taxi`) {
      let t = e.job,
        r = n.stats.fares ? (n.stats.stars / n.stats.fares).toFixed(1) : `–`;
      return `<div class="ride page">${i(a)}<h2>Taxi Mode</h2><div class="scroll">
        <div class="stats"><div><b>${n.stats.fares}</b><small>passengers</small></div><div><b>${r}★</b><small>rating</small></div><div><b>${SS(n.stats.earned)}</b><small>earned</small></div></div>
        <div class="box">${t ? `<b>${t.phase === `ride` ? `On board to` : t.phase === `alighting` ? `Dropped off at` : `Pick up at`} ${t.phase === `ride` || t.phase === `alighting` ? t.to.name : t.from.name}</b><small>${t.from.name} → ${t.to.name} · about ${SS(t.fare)}</small>` : `<b>${e.taxiOn ? `Waiting for a request…` : `Off duty`}</b><small>Hard braking, knocks and speeding cost stars.</small>`}</div>
        <button class="gold" data-a="taxi">${e.taxiOn ? `Go off duty` : `Go on duty`}</button>
        <button data-a="auto">Autopilot drives: ${e.taxiAuto ? `on` : `off`}</button>
        ${t && !e.own ? `<button data-a="job">Drive there on autopilot</button>` : ``}</div></div>`;
    }
    let o = { summon: `Summon`, autopilot: `Autopilot`, park: `Parking`, robotaxi: `Robotaxi`, fare: `Passenger` };
    return `<div class="ride page">${i(a)}<h2>Ride history</h2><div class="scroll">
      ${n.history.length ? n.history.map((e) => `<div class="line"><span><b>${o[e.kind]}</b> ${eE(e.from)} → ${eE(e.to)}<small>${bE(e.metres)} · ${Math.floor(e.seconds / 60)}:${String(Math.floor(e.seconds % 60)).padStart(2, `0`)}${e.stars ? ` · ${e.stars}★` : ``}</small></span><em>${e.money ? (e.money > 0 ? `+` : `−`) + SS(Math.abs(e.money)) : ``}</em></div>`).join(``) : `<p>No rides yet.</p>`}
      <h4>Goals</h4>${MISSIONS.map((e) => `<div class="line"><span>${n.stats.done.includes(e.id) ? `✓` : `○`} ${e.text}</span><em>${SS(e.reward)}</em></div>`).join(``)}</div></div>`;
  }
  mounted(e) {
    e.querySelector(`.map`)?.append(this.map.el);
  }
  input(e, t, n) {
    e === `q` &&
      ((this.query = t.trim().toLowerCase()),
      n.querySelectorAll(`.place[data-name]`).forEach((e) => {
        e.hidden = !e.dataset.name.includes(this.query);
      }));
  }
  action(e, t) {
    let n = this.host.taxi,
      r = this.host.context();
    if (e === `menu`) this.view = this.view === `menu` ? `auto` : `menu`;
    else if (e === `back`)
      this.view =
        this.view === `taxi` || this.view === `history` ? `menu` : this.view === `confirm` || this.view === `vehicles` ? `search` : `auto`;
    else if (e === `close`) this.view = `search`;
    else if (e === `view`) this.view = t;
    else if (e === `search`) ((this.view = `search`), (this.query = ``));
    else if (e === `pick`) this.choose(PLACES.find((e) => e.id === t));
    else if (e === `vehicle`) this.selectedVehicleId = t;
    else if (e === `confirm` && (this.pick || this.screenName() === `vehicles`)) {
      let destination = this.pick;
      (this.screenName() === `vehicles`
        ? n.order(destination, this.selectedVehicleId)
        : r === `drive`
          ? n.driveTo(destination)
          : r === `ride` || (n.cab && n.cabPhase !== `leaving`)
            ? n.cabDestination(destination)
            : n.order(destination, this.selectedVehicleId)) && (this.view = `auto`);
    } else
      e === `order`
        ? ((this.pick = null), (this.preview = null), (this.selectedVehicleId = `cybercab`), (this.view = `vehicles`))
        : e === `summon`
          ? n.summon() && (this.view = `auto`)
          : e === `park`
            ? n.park() && (this.view = `auto`)
            : e === `stop`
              ? n.cancel(`Autopilot off.`)
              : e === `cancel`
                ? (n.cancelCab(), (this.view = `auto`))
                : e === `board`
                  ? this.host.boardCab()
                  : e === `start`
                    ? n.startRide()
                    : e === `pullover`
                      ? n.pullOverCab()
                      : e === `leave` || e === `out`
                        ? this.host.leaveCab()
                        : e === `honk`
                          ? this.host.honk()
                          : e === `flash`
                            ? this.host.media(`flash`)
                            : e.startsWith(`door-`)
                              ? n.toggleDoor(e.slice(5))
                              : e === `media`
                                ? this.host.media(t)
                                : e === `taxi`
                                  ? n.setTaxi(!n.taxiOn)
                                  : e === `auto`
                                    ? ((n.taxiAuto = !n.taxiAuto), n.taxiAuto ? n.driveJob() : n.cancel())
                                    : e === `job` && n.driveJob();
  }
  tick(e) {
    let t = this.host.taxi,
      n = this.screenName(),
      r = this.host.player(),
      i = (t) => e.querySelector(`[data-live="${t}"]`),
      a = (e, t) => {
        let n = i(e);
        n && n.textContent !== t && (n.textContent = t);
      },
      o = t.cab;
    if (n === `enter` && o) {
      let e = Math.hypot(o.x - r.x, o.z - r.z),
        n = this.host.viewYaw() - Math.atan2(o.x - r.x, o.z - r.z);
      ((i(`arrow`).style.transform = `rotate(${n}rad)`),
        a(`metres`, `${Math.max(1, Math.round(e))} m`),
        a(`wait`, gE(t.waitLeft)),
        (i(`board`).disabled = e > 4.5),
        a(`board`, e > 4.5 ? `Walk to the car` : `Get in`));
    }
    if (n === `start` && o && t.cabTo) {
      let e =
        this.preview && this.pick?.id === t.cabTo.id
          ? this.preview.metres
          : (cT(this.host.net, o, t.cabTo)?.metres ?? 0);
      ((this.preview = { path: this.preview?.path ?? [], metres: e }),
        (this.pick = t.cabTo),
        a(`arrive`, `Arrive at ${yE(e)}`));
    }
    if (!e.querySelector(`.map`)) return;
    let s = {},
      c = [[r.x, r.z]],
      l = { x: 30, y: 110, w: 280, h: 250 },
      u = this.host.ownCar(),
      d = t.autopilot;
    if (n === `home`)
      ((s.me = r),
        o && (s.cars = [{ ...o, color: `#ffffff` }]),
        drawIslandMap(this.map.g, dE, fE, this.host.ground, { cx: r.x, cz: r.z + 80, scale: 1.1 }, s));
    else {
      if ((n === `confirm` || n === `vehicles`) && this.preview && this.pick)
        ((c = this.preview.path),
          (s.path = c),
          (s.me = r),
          (s.pins = [
            { x: c[0][0], z: c[0][1], label: `Pickup` },
            { x: this.pick.x, z: this.pick.z, label: `Dropoff` },
          ]));
      else if (n === `coming` && o) {
        ((s.path = xE(o.route, o.s)),
          (c = [...s.path, [r.x, r.z]]),
          (s.cars = [{ ...o, color: `#ffffff` }]),
          (s.me = r));
        let e = s.path[s.path.length - 1];
        s.pins = [{ x: e[0], z: e[1], label: `Pickup` }];
        let t = o.route.length - o.s;
        a(`title`, `Pickup in about ${vE(t)} min · ${bE(t)}`);
      } else if (n === `riding` && o) {
        ((s.path = xE(o.route, o.s)), (s.pathColor = `#2f86ff`), (c = s.path), (s.cars = [{ ...o, color: `#ffffff` }]));
        let e = s.path[s.path.length - 1];
        s.pins = [{ x: e[0], z: e[1] }];
        let t = o.route.length - o.s;
        a(`title`, `Arrive in ${vE(t)} min at ${yE(t)}`);
      } else if (n === `own` && d.route) {
        ((s.path = xE(d.route, d.s)),
          (s.pathColor = `#2f86ff`),
          (c = [...s.path, [r.x, r.z]]),
          (s.cars = [{ ...u, color: `#e5484d` }]));
        let e = s.path[s.path.length - 1];
        ((s.pins = [{ x: e[0], z: e[1] }]),
          this.host.context() === `foot` && (s.me = r),
          a(`title`, `Arrive in ${vE(d.remaining)} min at ${yE(d.remaining)}`));
      }
      ((l = { ...l, h: n === `confirm` ? 280 : 250 }),
        drawIslandMap(this.map.g, dE, fE, this.host.ground, ST(c, dE, fE, l), s));
    }
  }
};
export function CE(e, t, n = 60) {
  return Math.hypot(e.x - t.x, e.z - t.z) <= n;
}
export function wE(e) {
  return Math.hypot(e.vx, e.vz) < 0.3 ? [] : [0, 1, 2, 3].map((t) => [e.x + e.vx * t * 0.8, e.z + e.vz * t * 0.8]);
}
export var TE = 1;
export var EE = 64;
export var eD = 0.82;
export var tD = [
  [-1.18, 1, 0],
  [-1, 1.5, 0.95],
  [-0.86, 1, 0.82],
  [0, 0.9, 0.68],
  [0.86, 1, 0.82],
  [1, 1.5, 0.95],
  [1.18, 1, 0],
];
export var nD = 66;
export function rD(e, t) {
  let n = document.createElement(`canvas`);
  return ((n.width = e), (n.height = t), { el: n, g: n.getContext(`2d`) });
}
