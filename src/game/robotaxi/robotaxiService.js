// Recovered from archive/Bayside Island Garage Edition.html (production bundle). Edit freely: this is now the source of truth.
import { seededRandom } from '../audio/audioEngine.js';
import { b5 } from '../core/input.js';
import { SS } from '../world/garageBuilding.js';
import { _w, vw, yw } from '../traffic/driverModel.js';
import { Sw } from '../traffic/trafficSim.js';
import { Autopilot, MISSIONS, PLACES, cT, fT, lT, uT } from './autopilot.js';
import { nearestCybercabCurbPlace, taxiPassengerSpawn } from './cybercabStops.js';
import { DEFAULT_ROBOTAXI_VEHICLE_ID, calculateRobotaxiFare, getRobotaxiVehicle, getRobotaxiVehicleOptions } from './fleet.js';
export var pT = (e, t = DEFAULT_ROBOTAXI_VEHICLE_ID, n = 1) => Math.round(calculateRobotaxiFare(e, t) * (Number.isFinite(n) ? n : 1));
export var RobotaxiService = class {
  net;
  reservations;
  host;
  autopilot = new Autopilot();
  doors = { left: !1, right: !1, trunk: !1 };
  waitLeft = 0;
  own = null;
  cab = null;
  cabVehicleId = DEFAULT_ROBOTAXI_VEHICLE_ID;
  pendingDispatch = null;
  cabPhase = `none`;
  cabTo = null;
  cabFrom = ``;
  cabMetres = 0;
  cabFare = null;
  cabSeconds = 0;
  cabPark = 0;
  taxiOn = !1;
  taxiAuto = !0;
  job = null;
  nextOffer = 3;
  random = seededRandom(Date.now() % 1e5);
  lastSpeed = 0;
  stall = 0;
  constructor(e, t, n) {
    ((this.net = e), (this.reservations = t), (this.host = n));
  }
  get cabVehicle() { return getRobotaxiVehicle(this.cabVehicleId); }
  prepareDispatch() {
    const foot = this.host.foot();
    if (!foot || this.cab) return null;
    const sourceCurb = nearestCybercabCurbPlace(foot.x, foot.z, 42);
    const origin = sourceCurb ?? { id: `me`, name: `You`, x: foot.x, z: foot.z, kind: `curb` };
    if (!this.net.places(origin.x, origin.z, 60).length) { this.pendingDispatch = null; return null; }
    const previous = this.pendingDispatch;
    if (previous && Date.now() - previous.createdAt < 15000 && Math.hypot(previous.x - foot.x, previous.z - foot.z) < 4) return previous;
    const route = uT(this.net, origin, this.random), quote = route && cT(this.net, route, origin);
    this.pendingDispatch = quote ? { route: quote.route, metres: quote.metres, x: foot.x, z: foot.z, from: sourceCurb?.name ?? fT(foot.x, foot.z), createdAt: Date.now() } : null;
    return this.pendingDispatch;
  }
  vehicleOptions(tripDistance = null) {
    const dispatch = this.prepareDispatch();
    return getRobotaxiVehicleOptions(tripDistance, dispatch?.metres ?? null, this.host.fareFactor?.() ?? 1);
  }
  /** One source of truth for the fare displayed, quoted and charged for a Robotaxi ride. */
  price(metres, vehicleId = this.cabVehicleId) {
    return pT(metres, vehicleId, this.host.fareFactor?.() ?? 1);
  }
  ownPose() {
    let e = this.host.car();
    return { x: e.position.x, z: e.position.z, heading: e.heading };
  }
  begin(e, t, n) {
    (this.autopilot.engage(n.route),
      (this.own = {
        kind: e,
        spot: t,
        from: fT(this.host.car().position.x, this.host.car().position.z),
        metres: n.metres,
        seconds: 0,
      }),
      (this.stall = 0));
  }
  cancel(e = ``) {
    this.autopilot.route && (this.autopilot.disengage(this.reservations), (this.own = null), e && this.host.toast(e));
  }
  driveTo(e, t = `autopilot`) {
    if (!this.host.driving() && t !== `summon`) return (this.host.toast(`Get into your car first, or use Summon.`), !1);
    let n = cT(this.net, this.ownPose(), e);
    return n
      ? (this.begin(t, e, n),
        this.host.toast(`${t === `park` ? `Parking` : `Autopilot`}: ${e.name}, ${Math.round(n.metres)} m.`),
        !0)
      : (this.host.toast(`The autopilot cannot reach the road from here.`), !1);
  }
  summon() {
    const foot = this.host.foot();
    if (!foot) return (this.host.toast(`Summon works when you are on foot. In the car, pick a destination.`), !1);

    const sourceCurb = nearestCybercabCurbPlace(foot.x, foot.z, 42);
    const target = sourceCurb ?? { id: `me`, name: `You`, x: foot.x, z: foot.z, kind: `curb` };
    if (!this.net.places(target.x, target.z, 60)[0]) {
      return (this.host.toast(`Walk closer to a road, then summon again.`), !1);
    }

    const car = this.host.car();
    let route = Math.hypot(car.position.x - target.x, car.position.z - target.z) < 250
      ? cT(this.net, this.ownPose(), target)
      : null;
    if (!route || route.metres > 500) {
      const nearby = uT(this.net, target, this.random);
      if (!nearby) return (this.host.toast(`No route to you from the road network.`), !1);
      this.host.relocate(nearby.x, nearby.z, nearby.heading);
      this.host.toast(`Your car was far away, so it starts from a nearby street.`);
      route = cT(this.net, nearby, target);
    }
    return route
      ? (this.begin(`summon`, target, route), this.host.toast(`Your car is on its way: ${Math.round(route.metres)} m.`), !0)
      : !1;
  }
  order(destination, vehicleId = DEFAULT_ROBOTAXI_VEHICLE_ID) {
    const foot = this.host.foot();
    if (this.cab) return (this.host.toast(`Your Robotaxi is already booked.`), !1);
    if (!foot) return (this.host.toast(`Step out of your car (F) to order a Robotaxi.`), !1);
    const vehicle = getRobotaxiVehicle(vehicleId), dispatch = this.prepareDispatch();
    if (!dispatch) return (this.host.toast(`No Robotaxi can reach you here.`), !1);
    return (
      (this.cab = _w(`cab`, dispatch.route, 0, 2.3, !1)),
      (this.cab.vehicleId = vehicle.id),
      (this.cabVehicleId = vehicle.id),
      (this.pendingDispatch = null),
      (this.cabPhase = `coming`),
      (this.cabTo = destination),
      (this.cabFrom = dispatch.from),
      this.host.toast(`${vehicle.name} booked: ${Math.round(dispatch.metres)} m away.`),
      !0
    );
  }
  get cabStopped() {
    return !!this.cab && this.cab.v < 0.3;
  }
  board() {
    return !this.cab || this.cabPhase !== `waiting` ? !1 : ((this.cabPhase = `aboard`), !0);
  }
  closeDoors() {
    this.doors.left = this.doors.right = this.doors.trunk = !1;
  }
  toggleDoor(e) {
    !this.cab || !this.cabStopped
      ? this.host.toast(`Wait until the cab stands still.`)
      : (this.doors[e] = !this.doors[e]);
  }
  startRide() {
    return this.cabPhase !== `aboard` || !this.cabTo ? !1 : this.depart(this.cabTo);
  }
  cabDestination(e) {
    return this.cab
      ? this.cabPhase === `coming` || this.cabPhase === `waiting` || this.cabPhase === `aboard`
        ? ((this.cabTo = e), this.host.toast(`Destination set: ${e.name}.`), !0)
        : this.depart(e)
      : !1;
  }
  replaceRoute(e) {
    let t = this.cab;
    this.reservations.release(`cab`);
    let n = _w(`cab`, e.route, 0, 2.3, !1);
    ((n.vehicleId = this.cabVehicleId), (n.heading = n.ph = t.heading), (n.px = t.x), (n.pz = t.z), (n.v = t.v), (this.cab = n));
  }
  depart(e) {
    let t = this.cab;
    if (!t) return !1;
    let n = cT(this.net, { x: t.x, z: t.z, heading: t.heading }, e);
    if (!n) return (this.host.toast(`The cab cannot get there.`), !1);
    let r = this.price(n.metres, this.cabVehicleId);
    return this.host.save.money < r
      ? (this.host.toast(`The fare is ${SS(r)} and you cannot cover it.`), !1)
      : (this.replaceRoute(n),
        this.closeDoors(),
        (this.cabTo = e),
        (this.cabPhase = `riding`),
        (this.cabMetres = n.metres),
        (this.cabFare = r),
        (this.cabSeconds = 0),
        this.host.toast(`Heading to ${e.name}. Fare ${SS(r)}.`),
        !0);
  }
  cancelCab() {
    return !this.cab || (this.cabPhase !== `coming` && this.cabPhase !== `waiting`)
      ? !1
      : (this.removeCab(), this.host.toast(`Ride cancelled.`), !0);
  }
  pullOverCab() {
    let e = this.cab;
    if (!e || this.cabPhase !== `riding`) return !1;
    let t = lT(this.net, { x: e.x, z: e.z, heading: e.heading });
    if (!t) return (this.host.toast(`No place to stop here.`), !1);
    ((this.cabMetres = Math.min(this.cabMetres, e.s + t.metres)),
      (this.cabFare = Math.min(this.cabFare ?? Infinity, this.price(this.cabMetres, this.cabVehicleId))),
      this.replaceRoute(t));
    let n = t.route.at(t.route.length);
    return (
      (this.cabTo = { id: `kerb`, name: `Kerbside`, x: n.x, z: n.z, kind: `curb` }),
      this.host.toast(`Pulling over.`),
      !0
    );
  }
  leave() {
    return !this.cab || !this.cabStopped || (this.cabPhase !== `arrived` && this.cabPhase !== `aboard`)
      ? !1
      : (this.driveAway(), !0);
  }
  driveAway() {
    let e = this.cab;
    (this.closeDoors(), (this.cabPhase = `leaving`), (this.cabTo = null), (this.cabPark = 0));
    let t = PLACES[Math.floor(this.random() * 8) + 2],
      n = cT(this.net, { x: e.x, z: e.z, heading: e.heading }, t);
    n ? this.replaceRoute(n) : this.reservations.release(`cab`);
  }
  removeCab() {
    (this.closeDoors(),
      this.reservations.release(`cab`),
      (this.cab = null),
      (this.cabVehicleId = DEFAULT_ROBOTAXI_VEHICLE_ID),
      (this.cabFare = null),
      (this.pendingDispatch = null),
      (this.cabPhase = `none`),
      (this.cabTo = null));
  }
  setTaxi(e) {
    e !== this.taxiOn &&
      (e && !this.host.driving()
        ? this.host.toast(`Get into your car to start Taxi Mode.`)
        : ((this.taxiOn = e),
          (this.nextOffer = 2),
          e || ((this.job = null), this.own?.kind === `fare` && this.cancel()),
          this.host.toast(e ? `Taxi Mode on. Waiting for a ride request.` : `Taxi Mode off.`)));
  }
  offer() {
    let e = this.host.car().position,
      t = PLACES.filter((e) => e.town),
      n = (e, t) => Math.hypot(e.x - t.x, e.z - t.z),
      r = this.ownPose(),
      i = t[0],
      a = t[1],
      o = 500;
    for (let s = 0; s < 24; s++) {
      const candidateFrom = t[Math.floor(this.random() * t.length)];
      const candidateTo = t[Math.floor(this.random() * t.length)];
      if (n(candidateFrom, e) < 50 || n(candidateFrom, candidateTo) < 180) continue;
      const s = candidateFrom.sourceStopId || candidateFrom.bayCenter
        ? candidateFrom
        : nearestCybercabCurbPlace(candidateFrom.x, candidateFrom.z, 36) ?? candidateFrom;
      const c = candidateTo.sourceStopId || candidateTo.bayCenter
        ? candidateTo
        : nearestCybercabCurbPlace(candidateTo.x, candidateTo.z, 36) ?? candidateTo;
      let l = cT(this.net, r, s);
      if (!l || l.metres > 900) continue;
      let u = l.route.at(l.metres),
        d = cT(this.net, { x: u.x, z: u.z, heading: Math.atan2(u.tx, u.tz) }, c);
      if (!(!d || d.metres > 1100)) {
        ((i = s), (a = c), (o = d.metres));
        break;
      }
    }
    let s = this.net.places(i.x, i.z, 16)[0] ?? this.net.places(i.x, i.z, 120)[0];
    if (!s) return;
    const laneSidePose = {
      x: s.x - s.tz * 4.4,
      z: s.z + s.tx * 4.4,
      heading: Math.atan2(s.tz, -s.tx),
    };
    const c = taxiPassengerSpawn(i, laneSidePose);
    ((this.job = {
      from: i,
      to: a,
      phase: `pickup`,
      person: c,
      fare: ((e) => Math.round(120 + e * 1.1))(o),
      metres: o,
      seconds: 0,
      timer: 0,
      stars: 5,
      braking: 0,
    }),
      this.host.toast(`Ride request: ${i.name} to ${a.name}, ${SS(this.job.fare)}.`),
      this.taxiAuto && this.driveJob());
  }
  driveJob() {
    let e = this.job;
    return !e || !this.host.driving() ? !1 : this.driveTo(e.phase === `ride` ? e.to : e.from, `fare`);
  }
  stepJob(e) {
    let t = this.job;
    if (!t) {
      this.taxiOn && this.host.driving() && !this.own && ((this.nextOffer -= e), this.nextOffer <= 0 && this.offer());
      return;
    }
    let n = this.host.car(),
      r = n.position,
      i = Math.abs(n.speed) < 0.5,
      a = (e) => Math.hypot(e.x - r.x, e.z - r.z) < 14;
    if (t.phase === `pickup`)
      i &&
        a(t.from) &&
        this.host.driving() &&
        Math.hypot(t.person.x - r.x, t.person.z - r.z) < 16 &&
        (this.cancel(), (t.phase = `boarding`), (t.timer = 0));
    else if (t.phase === `boarding`) {
      t.timer += e;
      let n = r.x - t.person.x,
        i = r.z - t.person.z,
        a = Math.hypot(n, i);
      ((t.person.heading = Math.atan2(n, i)),
        a > 1.5 && ((t.person.x += (n / a) * 1.6 * e), (t.person.z += (i / a) * 1.6 * e)),
        (a <= 1.5 || t.timer > 12) &&
          ((t.phase = `ride`),
          (t.seconds = 0),
          this.host.toast(`Passenger on board. Destination: ${t.to.name}.`),
          this.taxiAuto && this.driveJob()));
    } else if (t.phase === `ride`) {
      t.seconds += e;
      let o = (this.lastSpeed - Math.abs(n.speed)) / e;
      if (
        ((t.braking = Math.max(0, t.braking - e)),
        o > 6.5 && t.braking === 0 && Math.abs(n.speed) > 2 && ((t.stars -= 0.5), (t.braking = 2)),
        n.impact > 0.4 && (t.stars -= Math.min(1.5, n.impact * 0.4)),
        Math.abs(n.speed) > 22 && (t.stars -= e * 0.12),
        (t.stars = Math.max(1, t.stars)),
        i && a(t.to) && this.host.driving())
      ) {
        this.cancel();
        let e = { x: Math.cos(n.heading), z: -Math.sin(n.heading) };
        ((t.person = { x: r.x - e.x * 1.8, z: r.z - e.z * 1.8, heading: n.heading - Math.PI / 2 }),
          (t.phase = `alighting`),
          (t.timer = 0));
        let i = Math.round(t.stars * 2) / 2,
          a = Math.max(20, Math.round(t.fare * (1 + (i - 3) * 0.12)));
        ((this.host.save.money += a),
          b5(this.host.save, `Taxi fare`, a),
          this.host.save.stats.fares++,
          (this.host.save.stats.earned += a),
          (this.host.save.stats.stars += i),
          this.host.toast(`Dropped off at ${t.to.name}. ${SS(a)}, ${i} stars.`),
          this.record({
            kind: `fare`,
            from: t.from.name,
            to: t.to.name,
            metres: t.metres,
            seconds: t.seconds,
            money: a,
            stars: i,
          }));
      }
    } else
      ((t.timer += e),
        (t.person.x += Math.sin(t.person.heading) * 1.4 * e),
        (t.person.z += Math.cos(t.person.heading) * 1.4 * e),
        t.timer > 4 && ((this.job = null), (this.nextOffer = 5)));
  }
  record(e) {
    let t = this.host.save;
    (t.history.unshift({ ...e, at: Date.now() }), (t.history.length = Math.min(t.history.length, 30)), t.stats.rides++);
    for (let n of MISSIONS)
      !t.stats.done.includes(n.id) &&
        n.met(t, e.kind, e.stars) &&
        (t.stats.done.push(n.id),
        (t.money += n.reward),
        b5(t, `Reward`, n.reward),
        this.host.toast(`Goal reached: ${n.text}. +${SS(n.reward)}`));
    this.host.persist();
  }
  actor() {
    return this.cab ? vw(this.cab) : null;
  }
  input(e, t, n) {
    return this.autopilot.route
      ? this.autopilot.drive(e, this.host.car(), t, n, this.reservations, this.host.save.settings.profile)
      : null;
  }
  step(e, t, n) {
    let r = this.own,
      i = this.host.car();
    (r &&
      ((r.seconds += e),
      (this.stall = Math.abs(i.speed) < 0.3 ? this.stall + e : 0),
      this.stall > 40
        ? this.cancel(`Autopilot gave up: ${this.autopilot.last.reason.toLowerCase()}. Take over.`)
        : this.autopilot.error > 6
          ? this.cancel(`Autopilot lost the path. Take over.`)
          : this.autopilot.arrived &&
            (this.autopilot.disengage(this.reservations),
            (this.own = null),
            r.kind !== `fare` &&
              (this.host.toast(
                r.kind === `summon`
                  ? `Your car has arrived.`
                  : r.kind === `park`
                    ? `Parked.`
                    : `Arrived: ${r.spot.name}.`,
              ),
              this.record({
                kind: r.kind,
                from: r.from,
                to: r.kind === `summon` ? fT(r.spot.x, r.spot.z) : r.spot.name,
                metres: r.metres,
                seconds: r.seconds,
                money: 0,
                stars: 0,
              })))),
      this.stepJob(e),
      (this.lastSpeed = Math.abs(i.speed)));
    let a = this.cab;
    if (!a) return;
    yw(a, e, t, n, this.reservations, Sw[this.host.save.settings.profile]);
    let o = a.route.length - a.s,
      s =
        a.stuck > 4 &&
        o < 40 &&
        [
          `Following the vehicle ahead`,
          `Yielding to pedestrian`,
          `Obstacle ahead`,
          `Waiting for the exit to clear`,
        ].includes(a.reason),
      c = (o < 0.3 && a.v < 0.3) || s;
    if (this.cabPhase === `coming` && c)
      ((this.cabPhase = `waiting`),
        (this.waitLeft = 180),
        this.host.toast(`Your Robotaxi has arrived. Walk up to it and press F.`));
    else if (this.cabPhase === `waiting`)
      ((this.waitLeft -= e),
        this.waitLeft <= 0 && (this.host.toast(`Your Robotaxi waited too long and left.`), this.driveAway()));
    else if (this.cabPhase === `riding`) {
      if (((this.cabSeconds += e), c)) {
        ((this.cabPhase = `arrived`), (this.doors.left = this.doors.right = !0));
        let e = Math.min(this.host.save.money, this.cabFare ?? this.price(this.cabMetres, this.cabVehicleId));
        ((this.host.save.money -= e),
          b5(this.host.save, `Robotaxi ride`, -e),
          this.host.toast(`Arrived at ${this.cabTo.name}. Paid ${SS(e)}. Press F to get out.`),
          this.record({
            kind: `robotaxi`,
            from: this.cabFrom,
            to: this.cabTo.name,
            metres: this.cabMetres,
            seconds: this.cabSeconds,
            money: -e,
            stars: 0,
          }),
          (this.cabFrom = this.cabTo.name));
      }
    } else if (this.cabPhase === `leaving`) {
      this.cabPark += e;
      let t = this.host.foot() ?? i.position;
      (c || this.cabPark > 60 || Math.hypot(a.x - t.x, a.z - t.z) > 160) && this.removeCab();
    }
  }
  activeRoute() {
    return this.autopilot.route
      ? { route: this.autopilot.route, s: this.autopilot.s }
      : this.cab && this.cabPhase !== `none`
        ? { route: this.cab.route, s: this.cab.s }
        : null;
  }
};
