// Recovered from archive/Bayside Island Garage Edition.html (production bundle). Edit freely: this is now the source of truth.
import { CityPulse, cityTip } from '../city/cityPulse.js';
import { loadGameplayModules, yieldToBrowser } from '../../loading/progressive.js';
import { reportLoading } from '../../loading/loadingBus.js';

const {
  buildViceCity,
  buildViceInteriors,
  buildViceMarina,
  viceAssets,
  equippedWardrobeColor,
  ensureVenueProgress,
  recordVenueVisit,
  nextWeatherSetting,
  weatherLabel,
  weatherType,
  weatherTypeIds,
  DYNAMIC_WEATHER,
  VegetationSystem,
  createExclusion,
  createWorldAdapter,
  CanvasTexture,
  Color,
  CylinderGeometry,
  DirectionalLight,
  Euler,
  HemisphereLight,
  InstancedMesh,
  Mesh,
  MeshBasicMaterial,
  PerspectiveCamera,
  Quaternion,
  SRGBColorSpace,
  Scene,
  SpotLight,
  Vector3,
  RAPIER,
  AudioEngine,
  RADIO_STATIONS,
  c5,
  wx,
  Walker,
  InputManager,
  b5,
  y5,
  VEHICLES,
  r7,
  createSave,
  g7,
  h7,
  p7,
  CarVisual,
  vS,
  yS,
  SS,
  GarageScreen,
  dC,
  pC,
  ChaseCamera,
  pbrLibrary,
  LaneNetwork,
  environmentState,
  lw,
  ow,
  wC,
  vw,
  TrafficSim,
  MISSIONS,
  PLACES,
  cT,
  RobotaxiService,
  eE,
  gT,
  tE,
  yT,
  PhoneShell,
  aE,
  iE,
  oE,
  PhoneCamera,
  PhoneMap,
  uE,
  CE,
  RideApp,
  wE,
  RealityView,
  TrafficCars,
  vD,
  TrafficSignals,
  PedestrianSystem,
  uO,
  DayNightSky,
  attachVehicleContactShadow,
  SaveStore,
  Hud,
  Menus,
  Minimap,
  RobotaxiModel,
  fA,
  CYBERCAB_CURB_ZONES,
  nearestCybercabCurbPlace,
  VehiclePhysics,
  buildWorld,
  Weather,
  ReflectionSystem,
  warmUpRenderer,
  VEHICLE_ENTRY_DURATION,
  VEHICLE_EXIT_DURATION,
  vehicleTransitionFrame,
  __bsFsd,
} = await loadGameplayModules({
  onProgress: (progress) => reportLoading({
    ...progress,
    detail: progress.status === 'loaded' ? `Loaded ${progress.module}` : progress.label,
  }),
});
var Ej = 1 / 60;
var eM = { stop: `STOP`, limit50: `50`, limit70: `70`, roundabout: `RBT`, crossing: `XING` };
var gameApp = new (class {
  save = createSave();
  store = new SaveStore();
  scene = new Scene();
  chase = new ChaseCamera();
  renderer;
  input;
  audio = new AudioEngine();
  hud;
  menus;
  deliveries = new pC();
  physics;
  world;
  viceInteriors;
  viceMarina;
  interiorId = null;
  interiorReturnPose = null;
  sky;
  walker;
  garageUi;
  minimap;
  car;
  model;
  headlights = [];
  lightsForced = !1;
  policeSirenActive = !1;
  marker;
  net;
  reservations;
  traffic;
  people = new PedestrianSystem();
  trafficView;
  peopleView;
  furniture;
  robotaxi;
  phone;
  cameraApp;
  reality;
  weather;
  reflections;
  nav = null;
  navRoute = null;
  navTimer = 0;
  sprint = { state: `moving`, seconds: 0, last: 0 };
  carShots = new Map();
  flash = 0;
  screenView = null;
  screenMap = !1;
  realityTexture;
  realityPref = null;
  realityTimer = 0;
  cabModel;
  cybercabModel;
  city = new CityPulse();
  cabBody;
  cabSteer = 0;
  doorOpen = [0, 0, 0];
  vehicleTransition = null;
  cabSpin = 0;
  simTime = 0;
  actors = [];
  lookYaw = 0;
  lookPitch = 0;
  lookIdle = 9;
  mode = `title`;
  returnMode = `drive`;
  prevPos = new Vector3();
  prevRot = new Quaternion();
  footPrev = new Vector3();
  accumulator = 0;
  last = 0;
  autosave = 0;
  stuck = 0;
  sounds = new c5();
  prompt = ``;
  erased = !1;
  debugCam = null;
  drawing = !0;
  debugInput = null;
  constructor(e, t) {
    ((this.renderer = new uO(e, this.scene, this.chase.camera)),
      (this.input = new InputManager(e)),
      (this.hud = new Hud(t)),
      this.hud.show(!1),
      (this.menus = new Menus(t, {
        play: () => this.play(),
        resume: () => this.menus.close(),
        settings: (e) => this.applySettings(e),
        recover: () => {
          (this.menus.close(), this.recover());
        },
        abandonJob: () => {
          (this.menus.close(), this.deliveries.abandon(), this.hud.toast(`Delivery abandoned.`));
        },
        newGame: () => {
          this.newGame();
        },
      })),
      (this.input.onFirstGesture = () => {
        (this.audio.start(), this.audio.setVolume(this.save.settings.volume));
      }));
  }
  async start() {
    reportLoading({ phase: 'physics', label: 'Starting physics and save data', progress: 0.9, detail: 'Initializing the physics engine and player save.' });
    await yieldToBrowser();
    await RAPIER.init();
    this.save = await this.store.load();
    this.physics = new RAPIER.World({ x: 0, y: -9.81, z: 0 });
    this.physics.timestep = Ej;
    this.sky = new DayNightSky(this.scene, this.renderer.gl);
    this.sky.time = this.save.time;
    pbrLibrary.setQuality(this.save.settings.quality);
    await pbrLibrary.prepare(
      ['stucco', 'facadePanel', 'roofTile', 'brushedSteel', 'paver', 'asphalt', 'concrete', 'foliage', 'bark', 'rock'],
      yieldToBrowser,
    );
    reportLoading({ phase: 'physics', label: 'Physics and save data ready', progress: 0.92, detail: 'Preparing the island terrain and road network.' });
    await yieldToBrowser();
    this.world = await buildWorld(this.scene, this.physics, this.sky, this.save.settings.quality !== `low`, this.save.settings.quality);
    reportLoading({ phase: 'world', label: 'Building districts and interiors', progress: 0.94, detail: 'Adding Vice Coast, interiors and marina geometry.' });
    await yieldToBrowser();
    this.vice = buildViceCity(this.scene, this.physics, this.world.ground);
    await yieldToBrowser();
    this.viceInteriors = buildViceInteriors(this.scene, this.physics, this.world.ground);
    await yieldToBrowser();
    this.viceMarina = buildViceMarina(this.scene, this.physics, this.world.ground);
    this.weather = new Weather(this.scene, [
      p7.x - p7.width / 2,
      p7.z - p7.depth / 2,
      p7.x + p7.width / 2,
      p7.z + p7.depth / 2,
    ], { heightAt: (x, z) => this.world.ground.heightAt(x, z) });
    this.weather.setQuality(this.save.settings.weatherQuality, this.save.settings.quality);
    reportLoading({ phase: 'render', label: 'Preparing lighting and reflections', progress: 0.96, detail: 'Connecting weather, sky and reflective surfaces.' });
    this.reflections = new ReflectionSystem({
      renderer: this.renderer,
      scene: this.scene,
      sky: this.sky,
      weather: this.weather,
      ocean: this.world.ocean,
      ground: this.world.ground,
      isWater: (x, z) => yT(x, z) < 0,
    });
    let e = this.world.kit.materials;
    for (let [t, n, r] of [
      [`road`, 1, 0.45],
      [`asphalt`, 1, 0.45],
      [`paver`, 0.7, 0.35],
      [`concrete`, 0.6, 0.3],
      [`plain`, 0.45, 0.2],
      [`roof`, 0.3, 0.25],
      [`classic`, 0.35, 0.2],
      [`modern`, 0.45, 0.18],
      [`metal`, 0.5, 0.12],
    ]) {
      this.weather.wetten(e[t], n, r, this.reflections.uniforms);
      this.reflections.exclude(e[t]);
    }
    for (const material of this.vice.wetSurfaces ?? []) {
      this.weather.wetten(material, 0.35, 0.22, this.reflections.uniforms);
      this.reflections.exclude(material);
    }
    await yieldToBrowser();
    this.buildVegetation();
    await yieldToBrowser();
    reportLoading({ phase: 'gameplay', label: 'Spawning vehicles and pedestrians', progress: 0.97, detail: 'Creating traffic, Robotaxi, phone and garage systems.' });
    ((this.walker = new Walker(this.physics, this.scene)),
      (this.garageUi = new GarageScreen(document.getElementById(`ui`), this.scene, this.physics, this)),
      (this.minimap = new Minimap(this.hud.map, this.world.ground)),
      this.buildMarker(),
      this.buildTraffic());
    reportLoading({ phase: 'gameplay', label: 'Restoring the player vehicle', progress: 0.98, detail: 'Restoring traffic routes and the saved vehicle position.' });
    await yieldToBrowser();
    let t = this.save.carPose;
    (this.world.terrain.update(t.x, t.z), this.spawnCar(t.x, t.y + 0.05, t.z, t.heading));
    for (let e of [-1, 1]) {
      let t = new SpotLight(0xfff1d8, 0, 90, 0.5, 0.55, 1.1);
      ((t.userData.side = e), this.scene.add(t, t.target), this.headlights.push(t));
    }
    if ((this.physics.step(), this.save.footPose)) {
      let e = this.save.footPose;
      (this.world.terrain.update(e.x, e.z),
        this.walker.show(e.x, e.y, e.z, e.heading),
        this.footPrev.copy(this.walker.position),
        (this.returnMode = `foot`));
    }
    (this.garageUi.refreshStored(),
      this.applySettings(this.save.settings),
      this.walker.setWardrobeColor(equippedWardrobeColor(ensureVenueProgress(this.save))),
      this.chase.snap(this.save.footPose?.heading ?? t.heading),
      addEventListener(`pagehide`, () => this.persist()),
      document.addEventListener(`visibilitychange`, () => {
        document.hidden && this.persist();
      }));
    let n =
      this.save.discovered.length > 0 ||
      this.save.deliveries > 0 ||
      this.save.money !== 65e3 ||
      Math.hypot(t.x + 40, t.z - 1203) > 5;
    reportLoading({ phase: 'final-checks', label: 'Final checks and start menu', progress: 0.99, detail: 'Enabling the existing start menu and gameplay loop.' });
    await yieldToBrowser();
    await this.warmUpGraphics();
    this.menus.ready(n, this.store.warning);
    this.last = performance.now();
    requestAnimationFrame((e) => this.frame(e));
  }
  // Shader compilation and GPU uploads belong behind the loading screen.
  async warmUpGraphics() {
    const drawing = this.drawing;
    this.drawing = false;
    try {
      // Updates lights, sky, fog and placement without drawing a frame.
      this.present(0, 1, true);
    } finally {
      this.drawing = drawing;
    }
    this.reflections.prepare();
    await warmUpRenderer(this.renderer.gl, this.scene, this.chase.camera, { yieldFrame: yieldToBrowser });
    await yieldToBrowser();
    // One complete frame, still covered by the loading screen: shadow-depth and
    // post-processing shaders only exist once the real pipeline has run.
    if (this.drawing) this.present(0, 1, true);
  }
  buildTraffic() {
    let e = document.getElementById(`ui`);
    ((this.net = new LaneNetwork(this.world.ground)),
      (this.reservations = new ow(this.net)),
      (this.traffic = new TrafficSim(this.net, this.reservations)),
      (this.traffic.density = this.save.settings.traffic),
      (this.trafficView = new TrafficCars(
        this.scene,
        this.physics,
        this.world.ground,
        this.save.settings.quality !== `low`,
      )),
      (this.peopleView = new vD(this.scene, this.world.ground)),
      (this.furniture = new TrafficSignals(this.scene, this.physics, this.world.ground, this.net)));
    let t = () => this.save;
    ((this.robotaxi = new RobotaxiService(this.net, this.reservations, {
      get save() {
        return t();
      },
      car: () => this.car,
      foot: () =>
        this.mode === `foot` || (this.mode === `title` && this.returnMode === `foot`) ? this.walker.position : null,
      driving: () => this.mode === `drive`,
      relocate: (e, t, n) => this.placeCar(e, t, n),
      toast: (e) => this.hud.toast(e),
      fareFactor: () => this.city.state.fare,
      persist: () => this.persist(),
    })),
      this.buildPhone(e),
      (this.reality = new RealityView(this.scene, this.world.ground)),
      (this.reality.onAction = (e) => this.media(e)),
      e.appendChild(this.reality.canvas),
      (this.realityTexture = new CanvasTexture(this.reality.canvas)),
      (this.realityTexture.colorSpace = SRGBColorSpace),
      (this.cabModel = new RobotaxiModel({ externalModel: false })),
      attachVehicleContactShadow(this.cabModel.root, { shape: { width: 2.05, length: 4.7 } }, { y: 0.04 }),
      (this.cabModel.root.visible = !1),
      this.scene.add(this.cabModel.root),
      (this.cybercabModel = new RobotaxiModel({ externalModel: true })),
      attachVehicleContactShadow(this.cybercabModel.root, { shape: { width: 2.05, length: 4.7 } }, { y: 0.04 }),
      (this.cybercabModel.root.visible = !1),
      this.scene.add(this.cybercabModel.root),
      (this.cabBody = this.physics.createRigidBody(RAPIER.RigidBodyDesc.kinematicPositionBased())),
      this.physics.createCollider(
        RAPIER.ColliderDesc.cuboid(0.99, 0.65, 2.17).setTranslation(0, 0.85, 0),
        this.cabBody,
      ),
      this.cabBody.setEnabled(!1));
  }
  buildPhone(e) {
    let t = () => this,
      n = {
        get save() {
          return t().save;
        },
        net: this.net,
        ground: this.world.ground,
        taxi: this.robotaxi,
        context: () => (this.mode === `ride` ? `ride` : this.mode === `foot` ? `foot` : `drive`),
        player: () =>
          (this.mode === `ride` ? this.robotaxi.cab : null) ||
          (this.mode === `foot`
            ? { x: this.walker.position.x, z: this.walker.position.z, heading: this.walker.heading }
            : { x: this.car.position.x, z: this.car.position.z, heading: this.car.heading }),
        ownCar: () => ({
          name: this.car.spec.name,
          x: this.car.position.x,
          z: this.car.position.z,
          heading: this.car.heading,
          speed: this.car.speed,
          condition: this.activeCar.setup.condition,
        }),
        viewYaw: () => {
          let e = this.chase.camera.getWorldDirection(new Vector3());
          return Math.atan2(e.x, e.z);
        },
        honk: () => this.audio.horn(),
        lights: () => this.lightsForced,
        toggleLights: () => {
          this.lightsForced = !this.lightsForced;
        },
        carImage: (vehicleId) => this.carPicture(vehicleId),
        modelVersion: () => 0,
        radio: () => ({
          on: this.audio.radioOn,
          station: RADIO_STATIONS[this.audio.station].name,
          title: RADIO_STATIONS[this.audio.station].title,
        }),
        media: (e) => this.media(e),
        settings: (e) => this.applySettings(e),
        sprint: () => this.sprint,
        navigation: () => this.nav,
        navigate: (e) => {
          ((this.nav = e), (this.navRoute = null), (this.navTimer = 0));
        },
        boardCab: () => this.boardCab(),
        leaveCab: () => this.leaveCab(),
        persist: () => this.persist(),
        toast: (e) => this.hud.toast(e),
      },
      r = (this.phone = new PhoneShell(e, n)),
      i = new RideApp(n);
    ((this.cameraApp = new PhoneCamera(n)),
      r.register(`ride`, i),
      r.register(`camera`, this.cameraApp),
      r.register(
        `photos`,
        (function (e) {
          let t = -1;
          return {
            opened() {
              t = -1;
            },
            signature: () => `${t}|${e.list.length}`,
            render() {
              return t >= 0 && e.list[t]
                ? `<div class="page app photo"><img alt="Photo" src="${e.list[t]}"><div class="pair"><button data-a="all">All photos</button><button data-a="delete">Delete</button></div></div>`
                : iE(
                    `Photos`,
                    e.list.length
                      ? `<div class="thumbs">${e.list.map((e, t) => `<button data-a="view" data-v="${t}"><img alt="Photo ${t + 1}" src="${e}"></button>`).join(``)}</div>`
                      : `<p>No photos yet. Take one with the Camera app.</p>`,
                  );
            },
            action(n, r) {
              (n === `view` && (t = Number(r)), n === `all` && (t = -1), n === `delete` && (e.remove(t), (t = -1)));
            },
          };
        })(this.cameraApp),
      ),
      r.register(
        `sprint`,
        (function (e) {
          return {
            signature: () => `${e.save.activeCar}|${JSON.stringify(e.save.sprints)}|${e.sprint().last}`,
            render() {
              let t = Object.entries(e.save.sprints)
                .map(([e, t]) => aE(r7(e).name, `${t.toFixed(1)} s`))
                .join(``);
              return iE(
                `0-100`,
                `<div class="dial"><b data-live="speed">0</b><small>km/h</small></div><p class="centre" data-live="state"></p>
        ${e.sprint().last ? aE(`Last run`, `${e.sprint().last.toFixed(1)} s`) : ``}<h4>Best per car</h4>${t || `<p>Stop, then accelerate flat out to set a time.</p>`}`,
              );
            },
            tick(t) {
              let n = e.sprint();
              ((t.querySelector(`[data-live="speed"]`).textContent = String(
                Math.round(Math.abs(e.ownCar().speed) * 3.6),
              )),
                (t.querySelector(`[data-live="state"]`).textContent =
                  n.state === `running`
                    ? `Timing… ${n.seconds.toFixed(1)} s`
                    : n.state === `ready`
                      ? `Ready: floor it`
                      : `Come to a stop first`));
            },
          };
        })(n),
      ),
      r.register(
        `calc`,
        (function () {
          let e = `0`,
            t = null,
            n = ``,
            r = !0,
            i = 0,
            a = (e) => (Number.isFinite(e) ? String(Math.round(e * 1e9) / 1e9) : `Error`),
            o = (i) => {
              if (/^\d$/.test(i)) ((e = r || e === `0` ? i : (e + i).slice(0, 12)), (r = !1));
              else if (i === `.`) r ? ((e = `0.`), (r = !1)) : e.includes(`.`) || (e += `.`);
              else if (i === `C`) ((e = `0`), (t = null), (n = ``), (r = !0));
              else if (i === `±`) e = a(-Number(e) || 0);
              else if (i === `%`) e = a(Number(e) / 100 || 0);
              else {
                let o = Number(e) || 0;
                (t !== null && n && !r
                  ? ((t = ((e, t) =>
                      n === `+` ? e + t : n === `−` ? e - t : n === `×` ? e * t : n === `÷` ? e / t : t)(t, o)),
                    (e = a(t)))
                  : (t !== null && r) || (t = o),
                  i === `=` ? ((n = ``), (t = null)) : (n = i),
                  (r = !0));
              }
            },
            s = [`C`, `±`, `%`, `÷`, `7`, `8`, `9`, `×`, `4`, `5`, `6`, `−`, `1`, `2`, `3`, `+`, `0`, `.`, `=`];
          return {
            signature: () => String(i),
            render: () =>
              `<div class="page app calc"><div class="readout">${e}</div><div class="keys4">${s.map((e) => `<button data-a="key" data-v="${e}" class="${`÷×−+=`.includes(e) ? `op` : `C±%`.includes(e) ? `fn` : ``} ${e === `0` ? `wide` : ``}">${e}</button>`).join(``)}</div></div>`,
            action(e, t) {
              e === `key` && (o(t), i++);
            },
          };
        })(),
      ),
      r.register(
        `help`,
        (function () {
          let e = [
            [`Z / S`, `Accelerate, brake and reverse`],
            [`Q / D`, `Steer`],
            [`Space`, `Handbrake`],
            [`F`, `Get in or out`],
            [`E`, `Garage menu, courier job`],
            [`C`, `Camera view`],
            [`P`, `Phone`],
            [`V`, `Reality View`],
            [`Enter`, `Start a Robotaxi ride`],
            [`H`, `Headlights`],
            [`R`, `Back to the road`],
            [`T`, `Skip two hours`],
            [`Esc`, `Close phone, pause`],
          ];
          return {
            signature: () => ``,
            render: () =>
              iE(
                `Help`,
                `<h4>Controls</h4>${e.map(([e, t]) => aE(t, e)).join(``)}
      <h4>Robotaxi</h4><p>On foot: open Robotaxi, choose a destination, request a ride, walk to the car and press Get in, then Start ride.</p>
      <p>In your car: choose a destination and the car drives itself. Touch a pedal or the wheel to take over.</p>`,
              ),
          };
        })(),
      ),
      r.register(`map`, new PhoneMap(n)),
      r.register(
        `car`,
        (function (e) {
          return {
            signature: () =>
              `${e.save.activeCar}|${Math.round(e.ownCar().condition * 100)}|${e.lights()}|${Math.round(e.save.odometer / 100)}`,
            render() {
              let t = e.ownCar(),
                n = Math.round(t.condition * 100),
                r = (e, t, n, r = !1) =>
                  `<button class="action ${r ? `on` : ``}" data-a="${e}">${gT(t, 24)}<span>${n}</span></button>`;
              return iE(
                `My Car`,
                `<div class="box"><b>${t.name}</b><div class="cond"><i style="width:${n}%"></i></div><small>Condition ${n}% · repair it in the garage</small></div>
        <div class="quad">${r(`lights`, `lights`, `Lights`, e.lights())}${r(`horn`, `horn`, `Horn`)}${r(`summon`, `summon`, `Summon`)}${r(`park`, `park`, `Park`)}</div>
        <p data-live="where"></p>${aE(`Driven`, oE(e.save.odometer))}${aE(`Cars owned`, String(e.save.cars.length))}`,
              );
            },
            tick(t) {
              let n = e.ownCar(),
                r = e.player(),
                i = Math.hypot(n.x - r.x, n.z - r.z);
              t.querySelector(`[data-live="where"]`).textContent =
                e.context() === `drive` ? `You are at the wheel.` : `Your car is ${Math.round(i)} m away.`;
            },
            action(t) {
              (t === `lights` && e.toggleLights(),
                t === `horn` && e.honk(),
                t === `summon` && e.taxi.summon(),
                t === `park` && e.taxi.park());
            },
          };
        })(n),
      ),
      r.register(
        `stats`,
        (function (e) {
          return {
            signature: () =>
              `${Math.round(e.save.odometer / 100)}|${Math.round(e.save.topSpeed)}|${e.save.stats.rides}`,
            render() {
              let t = e.save,
                n = Object.values(t.sprints);
              return iE(
                `Stats`,
                `${aE(`Distance driven`, oE(t.odometer))}${aE(`Top speed`, `${Math.round(t.topSpeed * 3.6)} km/h`)}
        ${aE(`Best 0-100`, n.length ? `${Math.min(...n).toFixed(1)} s` : `–`)}${aE(`Rides`, String(t.stats.rides))}
        ${aE(`Passengers carried`, String(t.stats.fares))}${aE(`Taxi earnings`, SS(t.stats.earned))}${aE(`Courier deliveries`, String(t.deliveries))}`,
              );
            },
          };
        })(n),
      ),
      r.register(
        `rewards`,
        (function (e) {
          return {
            signature: () => `${e.save.stats.done.length}|${e.save.discovered.length}`,
            render() {
              let t = e.save,
                n = (e, t, n) =>
                  `<div class="line ${e ? `done` : ``}"><span>${e ? `✓` : `○`} ${t}</span><em>${SS(n)}</em></div>`;
              return iE(
                `Rewards`,
                `<p>Rewards are paid into your wallet automatically.</p>
        <h4>Goals ${t.stats.done.length}/${MISSIONS.length}</h4>${MISSIONS.map((e) => n(t.stats.done.includes(e.id), e.text, e.reward)).join(``)}
        <h4>Places ${t.discovered.length}/${h7.length}</h4>${h7.map((e) => n(t.discovered.includes(e.id), e.name, e.reward)).join(``)}`,
              );
            },
          };
        })(n),
      ),
      r.register(
        `settings`,
        (function (e) {
          let t = [
            [
              `wallpaper`,
              `Wallpaper`,
              [
                [`Dark`, `dark`],
                [`Light`, `light`],
              ],
            ],
            [
              `camera`,
              `Camera`,
              [
                [`Close`, 0],
                [`Standard`, 1],
                [`Far`, 2],
                [`Inside`, 3],
              ],
            ],
            [
              `quality`,
              `Graphics`,
              [
                [`Low`, `low`],
                [`Medium`, `medium`],
                [`High`, `high`],
              ],
            ],
            [
              `godRays`,
              `Light shafts`,
              [
                [`Off`, `off`],
                [`Low`, `low`],
                [`High`, `high`],
              ],
            ],
            [
              `traffic`,
              `Traffic`,
              [
                [`Off`, `off`],
                [`Light`, `light`],
                [`Normal`, `normal`],
              ],
            ],
            [
              `profile`,
              `Autopilot style`,
              [
                [`Chill`, `chill`],
                [`Standard`, `standard`],
                [`Brisk`, `brisk`],
              ],
            ],
            [
              `volume`,
              `Volume`,
              [
                [`Off`, 0],
                [`Low`, 0.3],
                [`Medium`, 0.6],
                [`Full`, 1],
              ],
            ],
            [
              `weather`,
              `Weather`,
              [...weatherTypeIds().map((id) => [weatherLabel(id), id]), [weatherLabel(DYNAMIC_WEATHER), DYNAMIC_WEATHER]],
            ],
            [
              `weatherQuality`,
              `Weather effects`,
              [
                [`Auto`, `auto`],
                [`Low`, `low`],
                [`Medium`, `medium`],
                [`High`, `high`],
                [`Ultra`, `ultra`],
              ],
            ],
            [
              `dayMinutes`,
              `Length of a day`,
              [
                [`Frozen`, 0],
                [`12 min`, 12],
                [`24 min`, 24],
                [`96 min`, 96],
              ],
            ],
          ];
          return {
            signature: () => JSON.stringify(e.save.settings),
            render: () =>
              iE(
                `Settings`,
                t
                  .map(
                    ([t, n, r]) =>
                      `<h4>${n}</h4><div class="seg">${r.map(([n, r]) => `<button data-a="${t}" data-v="${r}" class="${e.save.settings[t] === r ? `on` : ``}">${n}</button>`).join(``)}</div>`,
                  )
                  .join(``),
              ),
            action(n, r) {
              let i = t.find(([e]) => e === n),
                a = i?.[2].find(([, e]) => String(e) === r);
              i && a && e.settings({ [i[0]]: a[1] });
            },
          };
        })(n),
      ),
      r.register(`version`, {
        signature: () => ``,
        render: () =>
          iE(
            `Version`,
            `<div class="box"><b>Bayside 0.3</b><small>Phone update</small></div>
      <h4>New</h4><p>A real phone with apps.</p><p>Robotaxi app with destination search, pickup arrow and Start ride.</p><p>3D Reality View on the car screen.</p><p>Smoother traffic, and the cab no longer turns sideways when it arrives.</p>`,
          ),
      }),
      r.register(
        `dealer`,
        (function (e) {
          return {
            signature: () => `${e.save.cars.length}|${e.navigation()?.id}`,
            render() {
              return iE(
                `Dealership`,
                `<p>Cars are bought and collected in Bayside Garage.</p><button class="gold" data-a="go">Show the way to the garage</button>
        ${VEHICLES.map((t) => `<div class="line"><span><b>${t.name}</b><small>${t.category} · ${t.drivetrain}${e.save.cars.some((e) => e.modelId === t.id) ? ` · owned` : ``}</small></span><em>${SS(t.price)}</em></div>`).join(``)}`,
              );
            },
            action(t) {
              t === `go` &&
                (e.navigate(PLACES.find((e) => e.id === `garage`)),
                e.toast(`Route to Bayside Garage shown on your minimap.`));
            },
          };
        })(n),
      ),
      r.register(
        `wallet`,
        (function (e, t) {
          return {
            signature: () => `${e.save.money}|${e.save.ledger.length}|${e.save.ledger[0]?.at}`,
            render() {
              let t = e.save.ledger
                .map(
                  (e) =>
                    `<div class="line"><span><b>${eE(e.label)}</b><small>${uE(e.at)}</small></span><em class="${e.amount < 0 ? `out` : `in`}">${e.amount < 0 ? `−` : `+`}${SS(Math.abs(e.amount))}</em></div>`,
                )
                .join(``);
              return iE(
                `Wallet`,
                `<div class="box"><small>Current balance</small><b class="big">${SS(e.save.money)}</b></div>
        <button class="blue" data-a="earn">Earn cash with Taxi Mode</button><h4>Recent activity</h4>${t || `<p>Nothing yet.</p>`}`,
              );
            },
            action(e) {
              e === `earn` && t();
            },
          };
        })(n, () => {
          (r.openApp(`ride`), i.go(`taxi`));
        }),
      ),
      r.register(
        `calendar`,
        (function () {
          let e = 0;
          return {
            opened() {
              e = 0;
            },
            signature: () => String(e),
            render() {
              let t = new Date(),
                n = new Date(t.getFullYear(), t.getMonth() + e, 1),
                r = new Date(n.getFullYear(), n.getMonth() + 1, 0).getDate(),
                i = (n.getDay() + 6) % 7,
                a =
                  [...`MTWTFSS`].map((e) => `<i>${e}</i>`).join(``) +
                  `<span></span>`.repeat(i) +
                  Array.from(
                    { length: r },
                    (n, r) => `<span class="${e === 0 && r + 1 === t.getDate() ? `today` : ``}">${r + 1}</span>`,
                  ).join(``);
              return iE(
                `Calendar`,
                `<div class="month"><button data-a="prev" aria-label="previous month">${gT(`back`, 16)}</button><b>${n.toLocaleDateString(`en-GB`, { month: `long`, year: `numeric` })}</b><button data-a="next" aria-label="next month" class="flip">${gT(`back`, 16)}</button></div>
        <div class="cal">${a}</div><p class="centre">Today, ${tE(t)}</p>`,
              );
            },
            action(t) {
              e += t === `next` ? 1 : -1;
            },
          };
        })(),
      ),
      r.register(
        `notes`,
        (function (e) {
          return {
            signature: () => ``,
            render: () =>
              `<div class="page app"><h2>Notes</h2><textarea data-i="notes" maxlength="2000" placeholder="Write something…">${eE(e.save.notes)}</textarea></div>`,
            input(t, n) {
              ((e.save.notes = n), e.persist());
            },
          };
        })(n),
      ));
  }
  media(e) {
    let t = this.audio,
      n = RADIO_STATIONS.length;
    if (e === `radio-play`) t.radioOn = !t.radioOn;
    else if (e === `radio-next`) ((t.station = (t.station + 1) % n), (t.radioOn = !0));
    else if (e === `radio-prev`) ((t.station = (t.station + n - 1) % n), (t.radioOn = !0));
    else if (e === `volume-up` || e === `volume-down`)
      this.applySettings({ volume: wx(this.save.settings.volume + (e === `volume-up` ? 0.1 : -0.1), 0, 1) });
    else if (e === `flash`) this.flash = 2;
    else if (e === `phone`) this.phone.toggle();
    else if (e === `camera`) this.applySettings({ camera: (this.save.settings.camera + 1) % 4 });
    else if (e === `lights`) this.lightsForced = !this.lightsForced;
    else if (e === `horn`) t.horn();
    else if (e === `close`) this.realityPref = !1;
    else if (e === `end`) this.robotaxi.cancel(`Trip ended. You have the wheel.`);
    else if (e === `fsd`) __bsFsd(this);
    else if (e === `pullover`) this.robotaxi.pullOverCab();
    else if (e === `start`) this.robotaxi.startRide();
    else if (e === `clearnav`) this.nav = this.navRoute = null;
    else if (e === `map`) this.screenMap = !this.screenMap;
    else if (e === `view`) this.screenView = { viz: `reality`, reality: `car`, car: `viz` }[this.currentScreen()];
    else if (e === `park`) this.robotaxi.park();
    else if (e === `style`) {
      let e = [`chill`, `standard`, `brisk`];
      this.applySettings({ profile: e[(e.indexOf(this.save.settings.profile) + 1) % 3] });
    } else if (e.startsWith(`go:`)) {
      let t = PLACES.find((t) => t.id === e.slice(3));
      if (!t) return;
      this.mode === `ride`
        ? this.robotaxi.cabDestination(t)
        : ((this.nav = t), (this.navRoute = null), (this.navTimer = 0), this.hud.toast(`Route to ${t.name} shown.`));
    }
  }
  activeCabModel(vehicleId = this.robotaxi?.cabVehicleId ?? `bayside-pod`) {
    return vehicleId === `cybercab` ? this.cybercabModel : this.cabModel;
  }
  carPicture(vehicleId = this.robotaxi?.cabVehicleId ?? `bayside-pod`) {
    const model = this.activeCabModel(vehicleId);
    if (this.carShots.has(vehicleId)) return this.carShots.get(vehicleId);
    const renderer = this.renderer.gl, ratio = renderer.getPixelRatio();
    if (renderer.domElement.width < 460 || renderer.domElement.height < 250) return ``;
    const scene = new Scene();
    scene.background = new Color(1513500);
    scene.environment = this.scene.environment;
    const clone = model.root.clone(true);
    clone.visible = true;
    clone.position.set(0, 0, 0);
    clone.rotation.set(0, 0, 0);
    const keyLight = new DirectionalLight(0xffffff, 2.6);
    keyLight.position.set(3, 6, 4);
    scene.add(clone, keyLight, new HemisphereLight(0xdfe8f5, 2763312, 1.4));
    const camera = new PerspectiveCamera(26, 1.84, 0.1, 60);
    camera.position.set(6.4, 2.5, 8);
    camera.lookAt(0, 0.7, 0);
    renderer.setViewport(0, 0, 460 / ratio, 250 / ratio);
    renderer.setScissor(0, 0, 460 / ratio, 250 / ratio);
    renderer.setScissorTest(true);
    renderer.render(scene, camera);
    const canvas = document.createElement(`canvas`);
    canvas.width = 460; canvas.height = 250;
    const context = canvas.getContext(`2d`);
    if (!context) { renderer.setScissorTest(false); renderer.setViewport(0, 0, renderer.domElement.width / ratio, renderer.domElement.height / ratio); return ``; }
    context.drawImage(renderer.domElement, 0, renderer.domElement.height - 250, 460, 250, 0, 0, 460, 250);
    renderer.setScissorTest(false);
    renderer.setViewport(0, 0, renderer.domElement.width / ratio, renderer.domElement.height / ratio);
    const image = canvas.toDataURL(`image/png`);
    this.carShots.set(vehicleId, image);
    return image;
  }
  boardCab() {
    let e = this.robotaxi.cab;
    this.mode !== `foot` ||
      !e ||
      Math.hypot(e.x - this.walker.position.x, e.z - this.walker.position.z) >= 4.5 ||
      !this.robotaxi.board() ||
      (this.walker.hide(),
      (this.mode = `ride`),
      (this.lookYaw = this.lookPitch = 0),
      this.chase.snap(e.heading),
      this.input.clear(),
      this.phone.openApp(`ride`));
  }
  leaveCab() {
    this.mode === `ride`
      ? this.robotaxi.cabStopped && this.robotaxi.cabPhase !== `riding` && this.robotaxi.leave()
        ? this.stepOut()
        : this.hud.toast(`Wait until the Robotaxi stops.`)
      : this.robotaxi.cancelCab();
  }
  placeCar(e, t, n) {
    (this.world.terrain.update(this.focusPoint().x, this.focusPoint().z, 8),
      this.car.body.setEnabled(!0),
      this.car.teleport(e, this.world.ground.heightAt(e, t) + 0.3, t, n),
      this.prevPos.copy(this.car.position),
      this.prevRot.copy(this.car.rotation));
  }
  focusPoint() {
    return this.mode === `ride` && this.robotaxi.cab
      ? this.robotaxi.cab
      : this.mode === `foot` || this.mode === `entering` || this.mode === `exiting`
        ? this.walker.position
        : this.car.position;
  }
  buildMarker() {
    ((this.marker = new Mesh(
      new CylinderGeometry(3.2, 3.2, 3.5, 32, 1, !0),
      new MeshBasicMaterial({ color: 9427199, transparent: !0, opacity: 0.28, side: 2, depthWrite: !1 }),
    )),
      (this.marker.renderOrder = 3),
      this.scene.add(this.marker));
  }
  get activeCar() {
    return this.save.cars.find((e) => e.uid === this.save.activeCar);
  }
  spawnCar(e, t, n, r) {
    this.policeSirenActive = false;
    let i = this.activeCar,
      a = r7(i.modelId);
    ((this.car = new VehiclePhysics(this.physics, a, i.setup, e, t, n, r, (e, t) =>
      yS(e, t) ? `asphalt` : this.world.ground.surfaceAt(e, t),
    )),
      (this.model = new CarVisual(a, i.setup)),
      this.scene.add(this.model.root),
      this.model.root.position.copy(this.car.position),
      this.model.root.quaternion.copy(this.car.rotation),
      this.prevPos.copy(this.car.position),
      this.prevRot.copy(this.car.rotation),
      this.audio.setVehicle(a));
  }
  replaceCar(e, t, n, r) {
    (this.car.dispose(), this.model.dispose(), this.spawnCar(e, t, n, r));
  }
  persist() {
    if (!this.car || this.erased) return;
    let e = this.car.position;
    this.save.carPose = { x: e.x, y: e.y, z: e.z, heading: this.car.heading };
    let t = this.mode === `foot` || this.mode === `ride` || (this.mode !== `drive` && this.returnMode === `foot`),
      n = this.mode === `ride` ? this.robotaxi.cab : null,
      r = this.interiorReturnPose ?? (n ? { x: n.x, y: this.world.ground.heightAt(n.x, n.z), z: n.z } : this.walker.position),
      heading = this.interiorReturnPose?.heading ?? this.walker.heading;
    ((this.save.footPose = t ? { x: r.x, y: r.y, z: r.z, heading } : null),
      (this.save.time = this.sky.time),
      this.store.save(this.save));
  }
  refreshActive() {
    this.robotaxi.cancel();
    let e = this.car.position;
    (this.replaceCar(e.x, e.y + 0.05, e.z, this.car.heading), (this.model.root.visible = !1));
  }
  drive(e) {
    (this.robotaxi.cancel(),
      (this.save.activeCar = e),
      this.walker.hide(),
      (this.returnMode = `drive`),
      this.replaceCar(vS.x, vS.y + 0.05, vS.z, vS.heading),
      this.closeGarage(),
      this.garageUi.refreshStored(),
      this.chase.snap(vS.heading),
      this.persist(),
      this.hud.toast(`You are driving the ${this.car.spec.name}.`));
  }
  occupied() {
    let e = [this.car.position];
    return (this.walker.root.visible && e.push(this.walker.position), e);
  }
  closeGarage() {
    (this.garageUi.close(),
      (this.mode = this.returnMode),
      (this.model.root.visible = !0),
      this.input.clear(),
      this.chase.snap(this.mode === `foot` ? this.walker.heading : this.car.heading),
      this.persist());
  }
  openGarage(e) {
    (this.robotaxi.cancel(),
      this.phone.toggle(!1),
      (this.returnMode = this.mode === `foot` ? `foot` : `drive`),
      (this.mode = `garage`),
      this.car.body.setLinvel({ x: 0, y: 0, z: 0 }, !0),
      this.car.body.setAngvel({ x: 0, y: 0, z: 0 }, !0),
      (this.car.speed = 0),
      (this.model.root.visible = !1),
      this.input.clear(),
      this.garageUi.open(e));
  }
  play() {
    (this.menus.hideTitle(),
      this.hud.show(!0),
      (this.mode = this.returnMode),
      this.input.clear(),
      document.activeElement?.blur());
  }
  applySettings(e) {
    Object.assign(this.save.settings, e);
    let t = this.save.settings.quality;
    (e.quality !== void 0 && (this.sky.setQuality(t), this.renderer.setQuality(t), pbrLibrary.setQuality(t), this.vegetation?.setQuality(t), this.viceInteriors?.setQuality(t)),
      (e.quality !== void 0 || e.weatherQuality !== void 0) && this.weather?.setQuality(this.save.settings.weatherQuality, t),
      e.godRays !== void 0 && this.renderer.setGodRays(this.save.settings.godRays),
      (this.sky.dayMinutes = this.save.settings.dayMinutes),
      this.traffic && (this.traffic.density = this.save.settings.traffic),
      this.audio.setVolume(this.save.settings.volume),
      this.persist());
  }
  async newGame() {
    ((this.erased = !0), await this.store.save(createSave()), location.reload());
  }
  recover() {
    this.robotaxi.cancel(`Autopilot off.`);
    let e = this.world.ground.roads[0].points[0],
      t = 1 / 0,
      n = this.car.position;
    for (let r of this.world.ground.roads)
      for (let i of r.points) {
        let r = Math.hypot(i.x - n.x, i.z - n.z);
        r < t && ((t = r), (e = i));
      }
    (this.world.terrain.update(e.x, e.z, 999),
      this.car.teleport(e.x - e.tz * 3, e.y + 0.3, e.z + e.tx * 3, Math.atan2(e.tx, e.tz)),
      this.prevPos.copy(this.car.position),
      this.prevRot.copy(this.car.rotation),
      this.chase.snap(this.car.heading),
      (this.stuck = 0));
  }
  driveInput() {
    if (this.debugInput) return this.debugInput;
    let e = this.input;
    return { forward: e.forward, back: e.back, steer: e.steer, handbrake: e.handbrake };
  }
  gatherActors(e) {
    let t = this.traffic.agents.map(vw),
      n = this.robotaxi.actor();
    n && t.push(n);
    let r = this.car,
      i = r.body.linvel();
    (t.push({
      id: `player`,
      kind: `vehicle`,
      x: r.position.x,
      z: r.position.z,
      vx: i.x,
      vz: i.z,
      half: r.spec.shape.length / 2,
      parked: this.mode !== `drive` && Math.abs(r.speed) < 0.3 && !this.robotaxi.own,
    }),
      this.mode === `foot` &&
        t.push({
          id: `walker`,
          kind: `person`,
          x: this.walker.position.x,
          z: this.walker.position.z,
          vx: 0,
          vz: 0,
          half: 0.35,
        }));
    let a = this.robotaxi.job;
    (a?.phase === `boarding` &&
      t.push({ id: `passenger`, kind: `person`, x: a.person.x, z: a.person.z, vx: 0, vz: 0, half: 0.3 }),
      t.push(...this.people.actors(e.x, e.z, 130)));
    let o = r.position;
    return (Math.hypot(o.x - e.x, o.z - e.z) > 100 && t.push(...this.people.actors(o.x, o.z, 60)), t);
  }
  scanObstacle() {
    let e = this.robotaxi.autopilot,
      t = e.route;
    if (!t) return null;
    let n = lw(t, e.s + this.car.spec.shape.length / 2, e.state.detour);
    for (let r = 3; r <= 21; r += 3) {
      let i = e.s + this.car.spec.shape.length / 2 + r;
      if (i > t.length || i > t.gearChange(e.s)) break;
      let a = lw(t, i, e.state.detour),
        o = { x: n.x, y: this.world.ground.heightAt(n.x, n.z) + 0.8, z: n.z },
        s = { x: a.x - o.x, y: this.world.ground.heightAt(a.x, a.z) + 0.8 - o.y, z: a.z - o.z },
        c = this.physics.castRay(
          new RAPIER.Ray(o, s),
          1,
          !0,
          RAPIER.QueryFilterFlags.ONLY_FIXED | RAPIER.QueryFilterFlags.EXCLUDE_SENSORS,
        );
      if (c) {
        let e = c.timeOfImpact;
        return { id: `ray`, kind: `object`, x: o.x + s.x * e, z: o.z + s.z * e, vx: 0, vz: 0, half: 0.4 };
      }
      n = a;
    }
    return null;
  }
  step(e) {
    let t = this.mode === `drive`,
      n = !!this.robotaxi.autopilot.route;
    if (
      ((this.simTime += e),
      this.weather.update(e, { setting: this.save.settings.weather, daylight: this.sky.state.daylight }),
      this.reservations.tick(e),
      this.mode === `foot` && !n)
    ) {
      let e = this.walker.position.distanceTo(this.car.position) > 190;
      this.car.body.isEnabled() === e && this.car.body.setEnabled(!e);
    } else this.car.body.isEnabled() || this.car.body.setEnabled(!0);
    let r = this.focusPoint(),
      worldFocus = this.interiorReturnPose ?? r;
    this.actors = this.gatherActors(worldFocus);
    let i = this.scanObstacle();
    i && this.actors.push(i);
    let a = this.car.body.isEnabled();
    if (a) {
      let n = this.car.body.translation(),
        r = this.car.body.rotation();
      (this.prevPos.set(n.x, n.y, n.z), this.prevRot.set(r.x, r.y, r.z, r.w));
      let i = t ? this.driveInput() : { ...fA, handbrake: !0 };
      (t &&
        this.robotaxi.autopilot.route &&
        (i.forward || i.back || i.steer || i.handbrake) &&
        this.robotaxi.cancel(`You took over. Autopilot off.`),
        (i = this.robotaxi.input(e, this.simTime, this.actors) ?? i),
        this.car.update(e, i));
    }
    if (this.mode === `foot`) {
      this.footPrev.copy(this.walker.position);
      let t = this.input;
      this.walker.update(e, this.chase.yaw, t.forward - t.back, t.steer, t.run);
    }
    if (
      (this.track(e, t, n),
      this.soundStep(t, a),
      this.updateCity(e),
      (this.traffic.siren = this.policeSirenActive && this.mode === `drive` ? this.car.position : null),
      this.traffic.step(e, this.simTime, worldFocus.x, worldFocus.z, this.actors),
      this.robotaxi.step(e, this.simTime, this.actors),
      this.moveCabBody(),
      this.trafficView.step(this.traffic.agents),
      this.people.step(
        e,
        this.simTime,
        this.actors.filter((e) => e.kind === `vehicle` || e.id === `walker`),
        worldFocus,
      ),
      this.updateVehicleTransition(e),
      this.physics.step(),
      !a)
    )
      return;
    let o = this.car.body.translation(),
      s = this.car.body.rotation();
    if ((this.car.position.set(o.x, o.y, o.z), this.car.rotation.set(s.x, s.y, s.z, s.w), this.car.impact > 0)) {
      let e = this.activeCar.setup;
      e.condition = wx(e.condition - this.car.impact * 0.012, 0.1, 1);
    }
    this.car.position.y < -1.4
      ? (this.hud.toast(`Your car was recovered from the sea.`), this.recover())
      : t && this.car.upright < 0.3 && Math.abs(this.car.speed) < 2
        ? ((this.stuck += e), this.stuck > 2.5 && this.recover())
        : (this.stuck = 0);
  }
  soundStep(e, t) {
    this.weather.struck &&
      this.audio.play(Math.random() < 0.5 ? `thunder` : `rumble`, 0.7, 1, 0.4 + Math.random() * 1.6);
    let n = this.car.body.linvel();
    if (this.mode !== `drive` && this.mode !== `foot` && this.mode !== `ride`) return;
    let r = this.mode === `ride` ? this.robotaxi.cab : null,
      i = r
        ? { x: r.x, z: r.z, vx: Math.sin(r.heading) * r.v, vz: Math.cos(r.heading) * r.v }
        : this.mode === `foot`
          ? { x: this.walker.position.x, z: this.walker.position.z, vx: 0, vz: 0 }
          : { x: this.car.position.x, z: this.car.position.z, vx: n.x, vz: n.z };
    this.sounds.step(this.audio, {
      driving: e,
      impact: t ? this.car.impact : 0,
      lift: e ? n.y : 0,
      autopilot: !!this.robotaxi.autopilot.route,
      cab: this.robotaxi.cabPhase,
      job: this.robotaxi.job?.phase ?? ``,
      player: i,
      traffic: this.traffic.agents,
    });
  }
  track(e, t, n) {
    let r = Math.abs(this.car.speed),
      i = this.save;
    (t || n) && ((i.odometer += r * e), (i.topSpeed = Math.max(i.topSpeed, Math.min(150, r))));
    let a = this.sprint;
    if (!t || n) a.state = `moving`;
    else if (r < 0.3) ((a.state = `ready`), (a.seconds = 0));
    else if (a.state !== `moving`) {
      if (((a.state = this.car.speed > 0 ? `running` : `moving`), (a.seconds += e), r >= 100 / 3.6)) {
        ((a.state = `moving`), (a.last = a.seconds));
        let e = this.activeCar.modelId,
          t = i.sprints[e];
        ((!t || a.last < t) && (i.sprints[e] = a.last), this.hud.toast(`0-100 in ${a.last.toFixed(1)} s`));
      } else a.seconds > 40 && (a.state = `moving`);
    }
  }
  navigate(e) {
    let t = this.nav;
    if (!t) return;
    let n = this.focusPoint();
    if (Math.hypot(t.x - n.x, t.z - n.z) < 16)
      (this.hud.toast(`You have reached ${t.name}.`), (this.nav = this.navRoute = null));
    else {
      if (((this.navTimer -= e), this.navTimer <= 0)) {
        this.navTimer = 2;
        let e = this.mode === `foot` ? this.walker.heading : this.car.heading,
          r = cT(this.net, { x: n.x, z: n.z, heading: e }, t);
        this.navRoute = r ? { route: r.route, s: 0 } : this.navRoute;
      }
      this.navRoute && (this.navRoute.s = this.navRoute.route.project(n.x, n.z, this.navRoute.s, 6, 30));
    }
  }
  advance(e) {
    for (let t = 0; t < e / Ej; t++) {
      let e = this.interiorReturnPose ?? this.focusPoint();
      (this.world.terrain.update(e.x, e.z, 4),
        this.step(Ej),
        this.world.garage.update(Ej, e.x, e.z, this.car.position.x, this.car.position.z),
        this.rules(Ej));
    }
  }
  rules(e) {
    if (this.interiorId) return;
    if (this.mode !== `drive` && this.mode !== `foot` && this.mode !== `ride`) return;
    let t = y5(this.save),
      n = this.focusPoint();
    for (let e of h7)
      !this.save.discovered.includes(e.id) &&
        Math.hypot(e.x - n.x, e.z - n.z) < e.radius &&
        (this.save.discovered.push(e.id),
        t.add(e.reward),
        b5(this.save, `Place discovered`, e.reward),
        this.hud.toast(`Discovered ${e.name}. +$${e.reward.toLocaleString(`en-US`)}`),
        this.persist());
    this.navigate(e);
    let r = this.save.money,
      i = this.deliveries.update(
        e,
        this.car.position.x,
        this.car.position.z,
        this.mode === `drive`,
        this.activeCar.setup.condition,
        t,
      );
    i &&
      (i.delivered && this.save.deliveries++,
      b5(this.save, `Courier delivery`, this.save.money - r),
      this.hud.toast(i.text),
      this.persist());
  }
  interact() {
    let e = this.input;
    this.prompt = ``;
    if (this.vehicleTransition) return;
    let t = Math.abs(this.car.speed) < 1.5;
    if (
      (e.take(`KeyH`) && (this.lightsForced = !this.lightsForced),
      e.take(`KeyT`) && (this.sky.time = (this.sky.time + 2) % 24),
      e.take(`KeyG`))
    ) {
      const next = nextWeatherSetting(this.save.settings.weather);
      (this.applySettings({ weather: next }),
        this.hud.toast(`${weatherLabel(next)}${weatherType(next)?.rain ? `: the roads get slippery` : ``}`));
    }
    if (e.take(`KeyJ`) && this.mode === `drive` && this.car.spec.police) {
      this.policeSirenActive = !this.policeSirenActive;
      this.hud.toast(this.policeSirenActive ? `Police siren activated.` : `Police siren deactivated.`);
    }
    (e.take(`KeyC`) && this.applySettings({ camera: (this.save.settings.camera + 1) % 4 }),
      e.take(`KeyP`) && this.phone.toggle(),
      e.take(`KeyV`) && (this.realityPref = !this.realityShown()));
    let n = this.robotaxi.cab;
    if (this.mode === `ride`) {
      if (!n || this.robotaxi.cabPhase === `leaving`) {
        this.stepOut();
        return;
      }
      (this.robotaxi.cabPhase === `aboard`
        ? ((this.prompt = this.robotaxi.cabTo
            ? `<kbd>Enter</kbd> Start ride &nbsp; <kbd>F</kbd> Get out`
            : `<kbd>P</kbd> Choose destination &nbsp; <kbd>F</kbd> Get out`),
          e.take(`Enter`) && this.robotaxi.startRide())
        : (this.prompt =
            this.robotaxi.cabPhase === `arrived`
              ? `<kbd>F</kbd> Get out &nbsp; <kbd>P</kbd> Next destination`
              : `Riding to ${this.robotaxi.cabTo?.name ?? ``}`),
        e.take(`KeyF`) && this.leaveCab());
      return;
    }
    if (
      this.mode === `foot` &&
      n &&
      this.robotaxi.cabPhase === `waiting` &&
      Math.hypot(n.x - this.walker.position.x, n.z - this.walker.position.z) < 4.5
    ) {
      ((this.prompt = `<kbd>F</kbd> Get into the Robotaxi`), e.take(`KeyF`) && this.boardCab());
      return;
    }
    if (this.mode === `foot`) {
      if (this.interiorId) {
        const pos = this.walker.position;
        const offer = this.viceInteriors.nearestOffer(this.interiorId, pos.x, pos.z, this.save);
        if (offer) {
          this.prompt = offer.prompt;
          if (e.take(`KeyE`)) this.runVenueInteraction(offer.id);
          return;
        }
        const exit = this.viceInteriors.findExit(this.interiorId, pos.x, pos.z);
        this.prompt = exit
          ? `<kbd>E</kbd> Leave ${exit.name}`
          : `Explore ${this.viceInteriors.room(this.interiorId)?.name ?? `the venue`}`;
        if (exit && e.take(`KeyE`)) this.leaveViceInterior();
        return;
      }
      const entrance = this.viceInteriors.findEntrance(this.walker.position.x, this.walker.position.z);
      if (entrance) {
        this.prompt = `<kbd>E</kbd> Enter ${entrance.name}`;
        if (e.take(`KeyE`)) this.enterViceInterior(entrance.id);
        return;
      }
    }
    if (this.mode === `drive`) {
      e.take(`KeyR`) && this.recover();
      let n = this.car.position,
        r = !this.deliveries.job && Math.hypot(n.x - dC.x, n.z - dC.z) < 8;
      if (yS(n.x, n.z))
        ((this.prompt = t ? `<kbd>E</kbd> Garage menu &nbsp; <kbd>F</kbd> Get out` : `Bayside Island Garage`),
          t && e.take(`KeyE`) && this.openGarage());
      else if (
        r &&
        ((this.prompt = t ? `<kbd>E</kbd> Take a courier job` : `Stop here for a courier job`), t && e.take(`KeyE`))
      ) {
        let e = this.deliveries.start(this.save.deliveries, this.activeCar.setup.condition);
        e.pay = Math.round((e.pay * this.city.state.fare) / 50) * 50;
        this.hud.toast(`Parcel loaded. Deliver to ${e.name} for $${e.pay.toLocaleString(`en-US`)}.`);
      }
      t && this.mode === `drive` && e.take(`KeyF`) && this.exitCar();
      return;
    }
    let r = this.walker.position,
      i = r.distanceTo(this.car.position),
      a = yS(r.x, r.z),
      o = a ? this.garageUi.nearestStored(r.x, r.z, 4.2) : null;
    i < 4 && e.take(`KeyF`)
      ? this.enterCar()
      : a
        ? ((this.prompt = `<kbd>E</kbd> ${o ? `Inspect this car` : `Garage menu`}${i < 4 ? ` &nbsp; <kbd>F</kbd> Get in` : ``}`),
          e.take(`KeyE`) && this.openGarage(o ?? void 0))
        : i < 4 && (this.prompt = `<kbd>F</kbd> Get in`);
  }
  enterViceInterior(id) {
    if (this.mode !== `foot` || this.interiorId) return !1;
    const target = this.viceInteriors.enter(id);
    if (!target) return !1;
    this.interiorReturnPose = {
      x: this.walker.position.x,
      y: this.walker.position.y,
      z: this.walker.position.z,
      heading: this.walker.heading,
    };
    this.interiorId = id;
    recordVenueVisit(this.save, id);
    this.walker.show(target.x, target.y, target.z, target.heading);
    this.footPrev.copy(this.walker.position);
    this.chase.snap(target.heading);
    this.input.clear();
    this.persist();
    const room = this.viceInteriors.room(id);
    this.hud.toast(`Entered ${room.name}.`);
    return !0;
  }
  runVenueInteraction(interactionId) {
    if (!this.interiorId) return null;
    const result = this.viceInteriors.interact(this.interiorId, interactionId, this.save, {
      now: Date.now(),
      carName: this.car?.spec?.name,
    });
    if (!result) return null;
    const concierge = result.ok && interactionId === 'hotel-tips';
    this.hud.toast(concierge ? cityTip(this.city.state) : result.message);
    if (result.ok) {
      for (const effect of result.effects ?? []) {
        if (effect.type === 'time') this.sky.time = effect.time;
        else if (effect.type === 'wardrobe') this.walker.setWardrobeColor(effect.color);
      }
      this.persist();
    }
    return result;
  }
  leaveViceInterior() {
    if (!this.interiorId || !this.interiorReturnPose) return !1;
    const room = this.viceInteriors.room(this.interiorId);
    const pose = this.interiorReturnPose;
    this.viceInteriors.leave(this.interiorId);
    this.interiorId = null;
    this.interiorReturnPose = null;
    this.walker.show(pose.x, pose.y, pose.z, pose.heading);
    this.footPrev.copy(this.walker.position);
    this.chase.snap(pose.heading);
    this.input.clear();
    this.persist();
    this.hud.toast(`Left ${room?.name ?? `interior`}.`);
    return !0;
  }
  stepOut() {
    let e = this.robotaxi.cab,
      t = e ?? this.walker.position,
      n = e ? e.heading : this.walker.heading,
      r = t.x - Math.cos(n) * 1.9,
      i = t.z + Math.sin(n) * 1.9;
    (this.walker.show(r, this.world.ground.heightAt(r, i) + 0.15, i, n),
      this.footPrev.copy(this.walker.position),
      (this.mode = `foot`),
      this.chase.snap(n),
      this.input.clear(),
      this.persist());
  }
  findVehicleDoorway() {
    const car = this.car;
    const halfWidth = car.spec.shape.width / 2;
    const right = new Vector3(1, 0, 0).applyQuaternion(car.rotation).setY(0).normalize();
    const forward = new Vector3(0, 0, 1).applyQuaternion(car.rotation).setY(0).normalize();
    const origin = car.position.clone().add(new Vector3(0, 0.9, 0));

    for (const side of [1, -1]) {
      const direction = right.clone().multiplyScalar(side);
      if (this.physics.castRay(
        new RAPIER.Ray(origin, direction),
        halfWidth + 1.1,
        true,
        RAPIER.QueryFilterFlags.EXCLUDE_SENSORS,
        undefined,
        undefined,
        car.body,
      )) continue;

      const groundPoint = car.position.clone()
        .addScaledVector(forward, 0.12)
        .addScaledVector(right, side * (halfWidth + 0.72));
      const floorHit = this.physics.castRay(
        new RAPIER.Ray(
          { x: groundPoint.x, y: groundPoint.y + 3, z: groundPoint.z },
          { x: 0, y: -1, z: 0 },
        ),
        8,
        true,
        RAPIER.QueryFilterFlags.EXCLUDE_SENSORS,
        undefined,
        undefined,
        car.body,
      );
      const floorY = floorHit
        ? groundPoint.y + 3 - floorHit.timeOfImpact
        : this.world.ground.heightAt(groundPoint.x, groundPoint.z);
      const outside = new Vector3(groundPoint.x, floorY + 0.15, groundPoint.z);
      const doorway = outside.clone().addScaledVector(direction, -0.12);
      const seatOffset = this.model.driverSeat?.clone() ?? new Vector3(halfWidth * 0.42, 0.2, 0);
      const seat = seatOffset.applyQuaternion(car.rotation).add(car.position);
      seat.y = Math.max(seat.y, floorY + 0.12);
      return {
        side,
        outside,
        doorway,
        seat,
        heading: car.heading,
        outsideHeading: car.heading + side * Math.PI / 2,
      };
    }
    return null;
  }
  beginVehicleTransition(kind, doorway) {
    if (this.vehicleTransition || !doorway) return false;
    const entering = kind === `enter`;
    const start = entering ? this.walker.position.clone() : doorway.seat.clone();
    const end = entering ? doorway.seat.clone() : doorway.outside.clone();
    this.robotaxi.cancel(entering ? `Summon ended: you are at the wheel.` : `Autopilot off.`);
    this.car.body.setEnabled(true);
    this.car.body.setLinvel({ x: 0, y: 0, z: 0 }, true);
    this.car.body.setAngvel({ x: 0, y: 0, z: 0 }, true);
    this.car.speed = 0;
    this.model.setDoorOpen(doorway.side, 0);
    this.vehicleTransition = {
      kind,
      side: doorway.side,
      elapsed: 0,
      duration: entering ? VEHICLE_ENTRY_DURATION : VEHICLE_EXIT_DURATION,
      start,
      doorway: doorway.doorway.clone(),
      end,
      startHeading: entering ? this.walker.heading : doorway.heading,
      endHeading: entering ? doorway.heading : doorway.outsideHeading,
      position: new Vector3(),
    };
    this.mode = entering ? `entering` : `exiting`;
    if (entering) {
      this.walker.resetPose();
      this.footPrev.copy(this.walker.position);
    } else {
      this.walker.show(start.x, start.y, start.z, doorway.heading);
      this.walker.poseSeat(1);
      this.footPrev.copy(this.walker.position);
    }
    this.input.clear();
    return true;
  }
  updateVehicleTransition(delta) {
    const transition = this.vehicleTransition;
    if (!transition) return;
    transition.elapsed = Math.min(transition.duration, transition.elapsed + delta);
    const frame = vehicleTransitionFrame(transition.kind, transition.elapsed);
    const path = frame.pathProgress;
    const firstHalf = path <= 0.5;
    const from = firstHalf ? transition.start : transition.doorway;
    const to = firstHalf ? transition.doorway : transition.end;
    const segmentProgress = firstHalf ? path * 2 : (path - 0.5) * 2;
    transition.position.lerpVectors(from, to, segmentProgress);
    transition.position.y += Math.sin(path * Math.PI) * 0.075;
    const headingDelta = Math.atan2(
      Math.sin(transition.endHeading - transition.startHeading),
      Math.cos(transition.endHeading - transition.startHeading),
    );
    const heading = transition.startHeading + headingDelta * path;
    this.footPrev.copy(this.walker.position);
    this.walker.moveTo(
      transition.position.x,
      transition.position.y,
      transition.position.z,
      heading,
    );
    this.walker.poseSeat(frame.seatProgress, transition.elapsed * 8.5);
    this.walker.root.visible = frame.visible;
    this.model.setDoorOpen(transition.side, frame.doorOpen);

    if (!frame.done) return;
    if (transition.kind === `enter`) {
      this.walker.hide();
      this.mode = `drive`;
      this.chase.snap(this.car.heading);
      this.lookYaw = this.lookPitch = 0;
    } else {
      this.walker.poseSeat(0);
      this.walker.resetPose();
      this.mode = `foot`;
      this.footPrev.copy(this.walker.position);
      this.chase.snap(this.walker.heading);
    }
    this.model.setDoorOpen(transition.side, 0);
    this.vehicleTransition = null;
    this.input.clear();
    this.persist();
  }
  exitCar() {
    if (this.mode !== `drive` || this.vehicleTransition) return false;
    if (Math.abs(this.car.speed) >= 1.5) {
      this.hud.toast(`Stop the car before getting out.`);
      return false;
    }
    const doorway = this.findVehicleDoorway();
    if (!doorway) {
      this.hud.toast(`No room to open the door here.`);
      return false;
    }
    return this.beginVehicleTransition(`exit`, doorway);
  }
  enterCar() {
    if (this.mode !== `foot` || this.vehicleTransition) return false;
    if (Math.abs(this.car.speed) >= 1.5) {
      this.hud.toast(`Wait until the car has stopped.`);
      return false;
    }
    const doorway = this.findVehicleDoorway();
    if (!doorway) {
      this.hud.toast(`No room to open the door here.`);
      return false;
    }
    return this.beginVehicleTransition(`enter`, doorway);
  }
  frame(e) {
    requestAnimationFrame((e) => this.frame(e));
    let t = Math.min(0.1, (e - this.last) / 1e3);
    this.last = e;
    if (document.hidden) return;
    let n = this.input;
    n.take(`Escape`) &&
      (this.mode === `garage`
        ? this.closeGarage()
        : this.menus.paused
          ? this.menus.close()
          : this.phone.open
            ? this.phone.toggle(!1)
            : this.mode !== `title` &&
              (this.input.clear(), this.persist(), this.menus.open(this.save.settings, !!this.deliveries.job)));
    let r = this.menus.paused,
      i = (this.mode === `drive` || this.mode === `foot` || this.mode === `ride` || this.mode === `entering` || this.mode === `exiting`) && !r,
      a = this.focusPoint(),
      terrainFocus = this.interiorReturnPose ?? a;
    this.world.terrain.update(terrainFocus.x, terrainFocus.z);
    let o = 1;
    if (i) {
      for (this.interact(), this.accumulator = Math.min(this.accumulator + t, Ej * 5); this.accumulator >= Ej;)
        (this.step(Ej), (this.accumulator -= Ej));
      ((o = this.accumulator / Ej),
        this.rules(t),
        (this.autosave += t),
        this.autosave > 5 && ((this.autosave = 0), this.persist()));
    }
    (this.present(t, o, r), n.endFrame());
  }
  present(e, t, n) {
    let r = this.car,
      i = this.model;
    (i.root.position.lerpVectors(this.prevPos, r.position, t),
      i.root.quaternion.slerpQuaternions(this.prevRot, r.rotation, t),
      i.syncWheels(r.wheels));
    let a = this.mode === `foot` || this.mode === `entering` || this.mode === `exiting`,
      o = this.mode === `ride`;
    (a && this.walker.root.position.lerpVectors(this.footPrev, this.walker.position, t), this.presentCab(n ? 0 : e, t));
    let s = a ? this.walker.root.position : o ? this.cabModel.root.position : i.root.position,
      c = yS(s.x, s.z);
    if (this.mode === `garage`)
      this.chase.showcase(e, this.input, this.garageUi.centre, this.garageUi.angle, innerWidth > 760 ? 1.7 : 0);
    else if (this.mode === `title`) {
      let e = performance.now() / 1e3,
        t = this.chase.camera;
      (t.position.set(s.x - 38 + Math.sin(e * 0.05) * 14, s.y + 17, s.z + 36), t.lookAt(s.x + 45, s.y + 2, s.z - 8));
    } else if (!this.firstPersonActive()) {
      let t = o ? this.robotaxi.cab : null;
      this.chase.update(
        n ? 0 : e,
        this.input,
        s,
        t ? this.activeCabModel().root.rotation.y : a ? this.walker.heading : r.heading,
        t ? t.v : r.speed,
        Math.min(2, this.save.settings.camera),
        a,
        c,
        this.physics,
        a || o ? null : r.body,
      );
    }
    this.presentInside(n ? 0 : e);
    let l = this.chase.camera;
    if (this.debugCam) {
      let [e, t, n, r, i, a] = this.debugCam;
      (l.position.set(e, t, n), l.lookAt(r, i, a));
    }
    let u = n || this.mode === `garage` ? 0 : e;
    this.updateVegetation(u, l);
    (this.presentWeather(l),
      this.world.terrain.setWet?.(environmentState.wet),
      this.world.terrain.material.color.setScalar(1 - 0.06 * environmentState.wet),
      (this.sky.overcast = this.weather.rain),
      (this.sky.flash = this.weather.flash),
      (this.sky.uniforms.uSkyShafts.value = this.renderer.skyShaftFallback()),
      this.sky.update(u, l, s),
      this.renderer.updateLightShafts({
        sky: this.sky.state,
        sun: this.sky.sun,
        sunDirection: this.sky.sunDir,
        wetness: environmentState.wet,
        indoors: this.mode === `garage` || !!this.interiorId || c,
        groundHeight: s.y,
        dt: e,
      }),
      this.renderer.setNight(this.sky.night),
      this.world.setNight(this.sky.night, s),
      this.vice.setNight(this.sky.night, s),
      this.viceInteriors.setNight(this.sky.night),
      this.viceInteriors.update(u, this.simTime, this.walker.position),
      this.viceMarina.setNight(this.sky.night),
      this.viceMarina.update(this.simTime),
      this.world.ocean.update(l, this.scene.fog),
      this.world.garage.update(e, s.x, s.z, r.position.x, r.position.z),
      this.furniture.update(this.simTime),
      this.trafficView.render(u, this.traffic.agents, l, t));
    let d = this.robotaxi.job,
      f =
        d && d.phase !== `ride`
          ? [
              {
                id: `passenger`,
                from: 0,
                to: 0,
                s: 0,
                x: d.person.x,
                z: d.person.z,
                vx: d.phase === `pickup` ? 0 : 1,
                vz: 0,
                heading: d.person.heading,
                pace: 1.4,
                waiting: !1,
                held: 0,
                dodge: 0,
                look: 3,
              },
            ]
          : [];
    (this.peopleView.render(u, [...this.people.list, ...f], l), (this.flash = Math.max(0, this.flash - e)));
    let p = this.flash > 0 && Math.floor(this.flash * 4) % 2 == 1;
    p && this.activeCabModel().setLights(this.sky.night, !0, !0);
    let m = this.city.state.headlights || this.lightsForced || p;
    this.trafficView.setLights(this.city.state.headlights);
    this.peopleView.rain = this.city.state.umbrellas;
    i.setLights(this.sky.night, this.mode === `drive` && r.braking, this.mode === `drive` && r.reversing, m);
    i.setPoliceLights(this.mode === `drive` && this.policeSirenActive, this.simTime);
    for (let e of this.headlights) {
      let t = i.headlightAnchor;
      (e.position
        .set(e.userData.side * r.spec.shape.width * 0.33, t.y, t.z + 0.1)
        .applyQuaternion(i.root.quaternion)
        .add(i.root.position),
        e.target.position
          .set(e.userData.side * 0.8, -0.4, t.z + 22)
          .applyQuaternion(i.root.quaternion)
          .add(i.root.position),
        (e.intensity = m && i.root.visible ? 120 : 0));
    }
    let h = this.deliveries.job,
      g = h ?? dC;
    (this.marker.position.set(g.x, this.world.ground.heightAt(g.x, g.z) + 1.7, g.z),
      this.marker.material.color.set(h ? 0xf3d9a4 : 9427199),
      (this.marker.visible = this.mode !== `garage`),
      this.updateHud(s));
    let _ = o ? this.robotaxi.cab : null,
      v =
        this.mode === `drive` && Math.abs(r.speed) > 6 && r.wheels[2].surface === `asphalt`
          ? this.driveInput().handbrake
            ? 0.8
            : Math.abs(r.body.angvel().y) > 0.75
              ? 0.5
              : r.braking && r.speed > 20
                ? 0.3
                : 0
          : 0;
    this.audio.update({
      rpm: r.rpm,
      throttle: r.throttle,
      speed: _ ? _.v : r.speed,
      slip: v,
      engineOn: this.mode === `drive`,
      riding: !!_,
      electric: r.spec.gears.length === 1,
      braking: _ ? _.braking : r.braking,
      seaDistance: Math.max(0, yT(s.x, s.z)),
      paused: n || this.mode === `title`,
      rain: this.weather.rain,
      weatherWind: this.weather.model.wind.strength,
      indoors: !!this.interiorId || yS(s.x, s.z),
      siren: this.mode === `drive` && this.policeSirenActive && !!r.spec.police,
    });
    let y = this.mode === `title` || this.mode === `garage`;
    ((this.phone.button.hidden = y),
      y && this.phone.toggle(!1),
      this.phone.update(e),
      this.drawing &&
        (this.presentReality(e),
        this.renderWorld(l, s),
        this.cameraApp.afterRender(this.renderer.gl.domElement)));
  }
  // Draws the main view with the reflections that are valid for it.
  renderWorld(camera, focus) {
    this.reflections.beforeRender(camera, {
      focus,
      // Left out of the local probe, which is captured from among them.
      hidden: [this.model?.root, this.cabModel?.root, this.walker?.root, this.marker].filter(Boolean),
      wet: Math.max(environmentState.wet, this.weather.model.puddles),
      rain: this.weather.rain,
    });
    this.renderer.render();
    this.reflections.afterRender();
  }
  // Module 8: built after every system that adds building colliders.
  buildVegetation() {
    const { authored, pavedRects, palmMaterials } = this.world.vegetation;
    this.vegetation = new VegetationSystem({
      scene: this.scene,
      world: createWorldAdapter(this.world.ground),
      exclusion: createExclusion(this.physics, pavedRects),
      authored,
      quality: this.save.settings.quality,
      pbr: pbrLibrary,
    });
    this.vegetation.attachWind(this.scene, { materials: palmMaterials });
    const palms = new Set();
    for (const [name, model] of viceAssets.models) {
      if (name.startsWith('palm_')) model.traverse((node) => node.isMesh && palms.add(node.geometry));
    }
    this.vegetation.attachWind(this.scene, { geometries: palms });
  }
  // Precipitation, ocean and sky inputs that follow the camera every rendered frame.
  presentWeather(camera) {
    this.weather.follow(camera.position, { sheltered: !!this.interiorId });
    this.world.ocean.setWeather?.({ rain: this.weather.rain, wind: this.weather.model.wind.strength });
    this.sky.weather = this.weather.skyInput();
  }
  updateVegetation(dt, camera, force = false) {
    this.vegetation.update(dt, {
      camera,
      force,
      rain: this.weather.rain,
      flash: this.weather.flash,
      wind: this.weather.model.wind,
      wet: environmentState.wet,
      sun: this.sky.sun,
      push: this.mode === `drive` ? this.model.root.position : this.mode === `foot` ? this.walker.root.position : null,
    });
  }
  updateCity(dt) {
    const news = this.city.update(dt, {
      hour: this.sky.time,
      night: this.sky.night,
      rain: this.weather.rain,
      mist: this.weather.model.params.mist,
      wet: environmentState.wet,
    });
    const s = this.city.state;
    environmentState.pace = s.drivePace;
    this.traffic.crowd = s.trafficLevel;
    this.people.level = s.walkLevel;
    this.people.paceScale = s.walkPace;
    if (news && this.mode !== `title`) this.hud.toast(news);
  }
  firstPersonActive() {
    return (
      this.save.settings.camera === 3 &&
      (this.mode === `drive` || (this.mode === `ride` && !!this.robotaxi.cab)) &&
      !this.debugCam
    );
  }
  moveCabBody() {
    let e = this.robotaxi.cab,
      t = this.cabBody;
    if (!e || this.mode === `ride`) {
      t.setEnabled(!1);
      return;
    }
    let n = { x: e.x, y: this.world.ground.heightAt(e.x, e.z) + 0.05, z: e.z },
      r = { x: 0, y: Math.sin(e.heading / 2), z: 0, w: Math.cos(e.heading / 2) };
    (t.isEnabled() || (t.setEnabled(!0), t.setTranslation(n, !0), t.setRotation(r, !0)),
      t.setNextKinematicTranslation(n),
      t.setNextKinematicRotation(r));
  }
  presentCab(e, t) {
    const cab = this.robotaxi.cab, model = this.activeCabModel(), root = model.root;
    this.cabModel.root.visible = !!cab && model === this.cabModel;
    this.cybercabModel.root.visible = !!cab && model === this.cybercabModel;
    if (!cab) return;
    const x = cab.px + (cab.x - cab.px) * t, z = cab.pz + (cab.z - cab.pz) * t;
    const heading = cab.ph + Math.atan2(Math.sin(cab.heading - cab.ph), Math.cos(cab.heading - cab.ph)) * t;
    const sin = Math.sin(heading), cos = Math.cos(heading), ground = this.world.ground;
    const front = ground.heightAt(x + sin * 1.4, z + cos * 1.4), rear = ground.heightAt(x - sin * 1.4, z - cos * 1.4);
    root.position.set(x, (front + rear) / 2 + 0.05, z);
    root.rotation.set(Math.atan2(rear - front, 2.8), heading, 0, `YXZ`);
    this.cabSpin += (cab.v * e) / 0.36;
    const target = cab.route.at(cab.s + 5), delta = Math.atan2(target.tx, target.tz) - cab.heading;
    const steer = wx(Math.atan2(Math.sin(delta), Math.cos(delta)) * 0.6, -0.5, 0.5);
    this.cabSteer += (steer - this.cabSteer) * Math.min(1, e * 6);
    model.roll(this.cabSpin, this.cabSteer);
    model.setLights(this.sky.night, cab.braking, this.sky.night > 0.35 || this.flash > 0);
    const doors = this.robotaxi.doors;
    [doors.left, doors.right, doors.trunk].forEach((open, index) => { this.doorOpen[index] += wx(+!!open - this.doorOpen[index], -e * 1.4, e * 1.4); });
    model.pose(this.doorOpen[0], this.doorOpen[1], this.doorOpen[2]);
  }
  presentInside(e) {
    const firstPerson = this.firstPersonActive(), riding = this.mode === `ride`, model = riding ? this.activeCabModel() : null;
    this.model.firstPerson(firstPerson && !riding, this.realityTexture);
    this.cabModel.firstPerson(firstPerson && riding && model === this.cabModel, this.realityTexture);
    this.cybercabModel.firstPerson(firstPerson && riding && model === this.cybercabModel, this.realityTexture);
    this.cabModel.seated(riding && !firstPerson && model === this.cabModel);
    this.cybercabModel.seated(riding && !firstPerson && model === this.cybercabModel);
    const camera = this.chase.camera;
    camera.near = firstPerson ? 0.05 : 0.15;
    if (!firstPerson) return;
    const input = this.input;
    if (input.dragging && (input.dragX || input.dragY)) {
      this.lookYaw = wx(this.lookYaw - input.dragX * 0.005, -2.7, 2.7);
      this.lookPitch = wx(this.lookPitch - input.dragY * 0.004, -0.6, 0.5);
      this.lookIdle = 0;
    }
    this.lookIdle += e;
    if (this.lookIdle > 2.5) { this.lookYaw *= 1 - Math.min(1, e * 3); this.lookPitch *= 1 - Math.min(1, e * 3); }
    const active = riding ? model : this.model;
    active.root.updateMatrixWorld(true);
    camera.position.copy(riding ? model.passengerEye : this.model.driverEye).applyMatrix4(active.root.matrixWorld);
    camera.quaternion.copy(active.root.quaternion).multiply(new Quaternion().setFromEuler(new Euler(this.lookPitch - 0.07, Math.PI + this.lookYaw, 0, `YXZ`)));
    camera.fov = 72;
    camera.updateProjectionMatrix();
  }
  realityShown() {
    return this.realityPref ?? (!!this.robotaxi.autopilot.route || this.mode === `ride`);
  }
  perceive() {
    let e = this.mode === `ride` ? this.robotaxi.cab : null,
      t = this.car,
      n = e
        ? { x: e.x, z: e.z, heading: e.heading, speed: e.v }
        : { x: t.position.x, z: t.position.z, heading: t.heading, speed: t.speed },
      r = e ? `cab` : `player`,
      i = this.robotaxi.autopilot,
      a = e ? { route: e.route, s: e.s } : i.route ? { route: i.route, s: i.s } : null,
      o = e ? e.state.detour : i.state.detour,
      s = e ? null : i.last.blocker,
      c = new Map(this.traffic.agents.map((e) => [e.id, e]));
    this.robotaxi.cab && c.set(`cab`, this.robotaxi.cab);
    let l = [],
      u = [],
      d = [];
    for (let e of this.actors) {
      if (e.id === r || !CE(e, n)) continue;
      let i = s?.id === e.id;
      if (e.kind === `person`) u.push({ x: e.x, z: e.z, predict: wE(e), blocking: i });
      else if (e.kind === `object`) d.push({ x: e.x, z: e.z });
      else {
        let n = c.get(e.id),
          r = n
            ? n.v > 0.5
              ? [0, 1, 2, 3].map((e) => {
                  let t = n.route.at(n.s + n.v * e);
                  return [t.x, t.z];
                })
              : []
            : wE(e),
          a = n ? n.heading : e.id === `player` ? t.heading : Math.atan2(e.vx, e.vz);
        l.push({ x: e.x, z: e.z, heading: a, half: e.half, predict: r, blocking: i, braking: !!n?.braking });
      }
    }
    let f = [];
    for (let e of this.net.lanes) {
      let t = [];
      for (let r = 0; r < e.len + 4; r += 4) {
        let i = this.net.pointAt(e, r);
        Math.hypot(i.x - n.x, i.z - n.z) < 66 && t.push([i.x, i.z]);
      }
      t.length > 1 && (e.via === void 0 ? f : (f.links ??= [])).push(t);
    }
    let p = [],
      m = 13.9;
    if (a) {
      for (let e = 2.4; e < 80 && a.s + e <= a.route.length; e += 2) {
        let t = lw(a.route, a.s + e, o);
        p.push([t.x, t.z]);
      }
      m = a.route.at(a.s).lane?.limit ?? 5;
    } else {
      let t = this.navRoute;
      if (t && !e)
        for (let e = 2.4; e < 80 && t.s + e <= t.route.length; e += 2) {
          let n = t.route.at(t.s + e);
          p.push([n.x, n.z]);
        }
      let r = this.net.places(n.x, n.z, 5)[0];
      r && (m = this.net.lanes[r.lane].limit);
    }
    let h = this.robotaxi.own;
    return (
      (n.half = e ? 2.3 : t.spec.shape.length / 2),
      {
        ego: n,
        vehicles: l,
        people: u,
        obstacles: d,
        lanes: f,
        path: p,
        lights: this.furniture.signals
          .filter((e) => CE(e, n))
          .map((e) => ({ x: e.x, z: e.z, state: wC(this.simTime, e.junction, e.arm) })),
        signs: this.furniture.signs.filter((e) => CE(e, n)).map((e) => ({ x: e.x, z: e.z, label: eM[e.type] })),
        status: {
          mode: e ? `ROBOTAXI` : i.route ? `AUTOPILOT` : `MANUAL`,
          reason: e
            ? this.robotaxi.cabPhase === `riding`
              ? e.reason
              : `Waiting`
            : i.route
              ? i.last.reason
              : `You are driving`,
          target: e ? e.v : i.last.speed,
          limit: m,
          destination: e ? (this.robotaxi.cabTo?.name ?? ``) : (h?.spot.name ?? ``),
          remaining: a ? a.route.length - a.s : 0,
          offset: e ? 0 : i.route ? i.error : (this.net.places(n.x, n.z, 6)[0]?.dist ?? 0),
        },
      }
    );
  }
  presentReality(e) {
    let t = this.mode === `drive` || this.mode === `ride`,
      n = this.firstPersonActive(),
      r = t && this.realityShown();
    if (((this.reality.canvas.hidden = !r), (this.realityTimer -= e), !t || (!r && !n) || this.realityTimer > 0))
      return;
    this.realityTimer = 1 / 30;
    let i = this.mode === `ride` && this.robotaxi.cab ? this.activeCabModel() : this.model,
      a = this.perceive(),
      o = { x: i.root.position.x, z: i.root.position.z, heading: a.ego.heading };
    (n && i.firstPerson(!1),
      this.reality.draw(this.renderer.gl, o, a, this.screenInfo(a), i.root),
      n && i.firstPerson(!0, this.realityTexture),
      (this.realityTexture.needsUpdate = !0));
  }
  currentScreen() {
    let e = this.mode === `ride` && (this.robotaxi.cabPhase === `aboard` || this.robotaxi.cabPhase === `arrived`);
    return this.screenView ?? (e ? `car` : `viz`);
  }
  screenInfo(e) {
    let t = this.robotaxi,
      n = this.mode === `ride`,
      r = t.autopilot,
      i = n && t.cab ? { route: t.cab.route, s: t.cab.s } : r.route ? { route: r.route, s: r.s } : this.navRoute,
      a = i ? i.route.length - i.s : 0,
      o = tE(new Date(Date.now() + (a / 8.5) * 1e3)),
      s = `${Math.max(1, Math.round(a / 8.5 / 60))} min · ${a < 1e3 ? `${Math.round(a / 10) * 10} m` : `${(a / 1e3).toFixed(1)} km`}`,
      c = null;
    n && t.cabPhase === `aboard`
      ? (c = t.cabTo
          ? { destination: t.cabTo.name, eta: `Ready`, detail: `press to leave`, button: `Start ride`, action: `start` }
          : {
              destination: `Where to?`,
              eta: `Phone`,
              detail: `choose a destination`,
              button: `Open app`,
              action: `phone`,
            })
      : n && t.cabPhase === `riding`
        ? (c = { destination: t.cabTo?.name ?? ``, eta: o, detail: s, button: `Pull over`, action: `pullover` })
        : !n && r.route
          ? (c = { destination: t.own?.spot.name ?? ``, eta: o, detail: s, button: `Stop FSD`, action: `end` })
          : !n &&
            this.nav &&
            (c = { destination: this.nav.name, eta: o, detail: s, button: `Stop route`, action: `clearnav` });
    let l = null,
      u = [];
    if (i) {
      for (let e = 0; e < 240 && i.s + e + 14 <= i.route.length; e += 6) {
        let t = i.route.at(i.s + e),
          n = i.route.at(i.s + e + 14);
        if (t.dir !== n.dir) break;
        let r = Math.atan2(t.tz * n.tx - t.tx * n.tz, t.tx * n.tx + t.tz * n.tz);
        if (Math.abs(r) <= 0.65) continue;
        let a = i.route.at(i.s + e + 9),
          o = i.route.at(Math.min(i.route.length, i.s + e + 34)).lane?.road,
          s = this.world.ground.roads.find((e) => e.def.id === o)?.def.name ?? ``;
        l = {
          left: r > 0,
          metres: Math.round((e + 7) / 10) * 10,
          street: s,
          x: a.x,
          z: a.z,
          heading: Math.atan2(t.tx, t.tz),
        };
        break;
      }
      for (let e = i.s; e < i.route.length; e += 8) {
        let t = i.route.at(e);
        u.push([t.x, t.z]);
      }
      let e = i.route.at(i.route.length);
      u.push([e.x, e.z]);
    }
    let d = Math.abs(e.ego.speed),
      f = n ? (d > 0.1 ? `D` : `P`) : this.car.gear === -1 ? `R` : d < 0.3 ? `P` : `D`,
      p = n && t.cabPhase === `riding` ? (t.cab?.s ?? 0) : r.route ? r.s : 0,
      m = this.save.settings.profile,
      h = Math.floor(this.sky.time),
      g = Math.floor((this.sky.time % 1) * 60);
    return {
      view: this.currentScreen(),
      gear: f,
      style: m[0].toUpperCase() + m.slice(1),
      streak: p > 50 ? `${(p / 1e3).toFixed(1)} km` : ``,
      map: this.screenMap,
      route: u,
      speed: Math.round(d * 3.6),
      limit: Math.round((e.status.limit * 3.6) / 5) * 5,
      mode: e.status.mode,
      reason: e.status.reason,
      clock: `${String(h).padStart(2, `0`)}:${String(g).padStart(2, `0`)}`,
      turn: l,
      trip: c,
      radio: {
        on: this.audio.radioOn,
        station: RADIO_STATIONS[this.audio.station].name,
        title: RADIO_STATIONS[this.audio.station].title,
        progress: this.audio.radioProgress,
      },
      lights: this.lightsForced || this.sky.night > 0.35,
    };
  }
  updateHud(e) {
    if (this.mode === `title`) return;
    this.hud.show(this.mode !== `garage`);
    let t = this.car,
      n = Math.floor(this.sky.time),
      r = Math.floor((this.sky.time % 1) * 60),
      i = this.deliveries.job;
    this.hud.update({
      district: g7(e.x, e.z),
      clock: `${String(n).padStart(2, `0`)}:${String(r).padStart(2, `0`)}`,
      money: this.save.money,
      found: `${this.save.discovered.length}/${h7.length} places found`,
      driving: this.mode === `drive` || this.mode === `ride`,
      speed: this.mode === `ride` ? (this.robotaxi.cab?.v ?? 0) : t.speed,
      gear:
        this.mode === `ride`
          ? (this.robotaxi.cab?.v ?? 0) > 0.1
            ? `D`
            : `P`
          : t.gear === -1
            ? `R`
            : Math.abs(t.speed) < 0.4 && t.throttle === 0
              ? `N`
              : String(t.gear),
      rpm: t.rpm / t.spec.redline,
      condition: this.mode === `ride` ? 1 : this.activeCar.setup.condition,
      carName: this.mode === `ride` ? (this.robotaxi.cabVehicle?.name ?? `Robotaxi`) : t.spec.name,
      prompt: this.prompt,
      job: i
        ? `<b>Deliver to ${i.name}</b><br>${Math.ceil(i.timeLeft)} s left · $${i.pay.toLocaleString(`en-US`)}`
        : this.robotStatus(),
    });
    let a = [{ x: (i ?? dC).x, z: (i ?? dC).z, color: i ? `#f3d9a4` : `#8fd8ff` }];
    this.mode === `foot` && a.push({ x: t.position.x, z: t.position.z, color: `#c9473d` });
    let o = this.robotaxi;
    if ((o.cab && a.push({ x: o.cab.x, z: o.cab.z, color: `#35c8ff` }), o.job && o.job.phase !== `alighting`)) {
      let e = o.job.phase === `ride` ? o.job.to : o.job.from;
      a.push({ x: e.x, z: e.z, color: `#b07cff` });
    }
    let s = o.activeRoute() ?? this.navRoute,
      c = [];
    if (s)
      for (let e = s.s; e < Math.min(s.route.length, s.s + 700); e += 8) {
        let t = s.route.at(e);
        c.push([t.x, t.z]);
      }
    let l = this.mode === `ride` && o.cab ? o.cab.heading : this.mode === `foot` ? this.walker.heading : t.heading;
    this.minimap.draw(e.x, e.z, l, a, this.save.discovered, c);
  }
  robotStatus() {
    let e = this.robotaxi;
    return e.job
      ? `<b>Taxi Mode</b><br>${e.job.phase === `ride` ? `Take your passenger to ${e.job.to.name}` : e.job.phase === `alighting` ? `Passenger getting out` : `Pick up at ${e.job.from.name}`}${e.job.phase === `ride` ? ` · ${(Math.round(e.job.stars * 2) / 2).toFixed(1)}★` : ``}`
      : e.own
        ? `<b>${e.own.kind === `summon` ? `Summon` : `Autopilot`}: ${e.own.spot.name}</b><br>${Math.round(e.autopilot.remaining)} m · ${e.autopilot.last.reason}`
        : e.cab && e.cabPhase === `coming`
          ? `<b>Robotaxi on its way</b><br>${Math.round(e.cab.route.length - e.cab.s)} m`
          : e.taxiOn
            ? `<b>Taxi Mode</b><br>Waiting for a request`
            : ``;
  }
  debugApi() {
    return {
      state: () => ({
        mode: this.mode,
        interiorId: this.interiorId,
        venueState: this.save.venueState,
        paused: this.menus.paused,
        money: this.save.money,
        activeCar: this.save.activeCar,
        cars: this.save.cars.map((e) => ({ uid: e.uid, model: e.modelId, setup: e.setup })),
        x: this.car.position.x,
        y: this.car.position.y,
        z: this.car.position.z,
        heading: this.car.heading,
        speed: this.car.speed,
        upright: this.car.upright,
        gear: this.car.gear,
        foot: this.mode === `foot` ? this.walker.position.toArray() : null,
        discovered: this.save.discovered,
        deliveries: this.save.deliveries,
        job: this.deliveries.job,
        door: this.world.garage.doorOpen,
        cells: this.world.terrain.loadedCells,
      }),
      teleport: (e, t, n) => {
        (this.world.terrain.update(e, t, 999),
          this.car.teleport(e, this.world.ground.heightAt(e, t) + 0.3, t, n),
          this.prevPos.copy(this.car.position),
          this.prevRot.copy(this.car.rotation),
          this.chase.snap(n));
      },
      input: (e) => {
        this.debugInput = e ? { ...fA, ...e } : null;
      },
      advance: (e) => this.advance(e),
      camera: (e) => {
        this.debugCam = e;
      },
      drawing: (e) => {
        this.drawing = e;
      },
      snapshot: () => {
        this.renderWorld(this.chase.camera, this.focusPoint());
        return this.renderer.gl.domElement.toDataURL(`image/png`);
      },
      road: (e) => this.world.ground.roads.find((t) => t.def.id === e).points.map((e) => [e.x, e.z, e.y, e.tx, e.tz]),
      triangles: () => {
        let e = {};
        return (
          this.scene.traverseVisible((t) => {
            if (!(t instanceof Mesh)) return;
            let n = t.geometry,
              r = (n.index ? n.index.count : n.getAttribute(`position`).count) / 3,
              i =
                t instanceof InstancedMesh
                  ? `instanced:${r}tri`
                  : t.parent === this.scene
                    ? `static:${t.material.type}:${t.material.roughness ?? ``}`
                    : `dynamic`;
            e[i] = (e[i] ?? 0) + r * (t instanceof InstancedMesh ? t.count : 1);
          }),
          e
        );
      },
      time: (e) => {
        ((this.sky.time = e), (this.sky.dayMinutes = 0));
      },
      godRayDiagnostics: () => this.renderer.godRayDiagnostics(),
      renderSky: () => {
        const focus = this.focusPoint();
        this.sky.overcast = this.weather.rain;
        this.sky.flash = this.weather.flash;
        this.sky.weather = this.weather.skyInput();
        this.sky.update(0, this.chase.camera, focus);
        this.renderer.setNight(this.sky.night);
        this.world.setNight(this.sky.night, focus);
        this.vice.setNight(this.sky.night, focus);
        this.viceMarina.setNight(this.sky.night);
        this.updateVegetation(0, this.chase.camera, true);
      },
      syncWeatherView: () => {
        const camera = this.chase.camera;
        this.presentWeather(camera);
        if (this.save.settings.quality !== `low`) this.weather.reflect(this.renderer.gl, this.scene, camera);
        this.weather.done();
      },
      setWeather: (type, options) => this.weather.setWeather(type, options),
      setWeatherTransition: (seconds) => this.weather.setTransitionDuration(seconds),
      setWind: (wind) => (wind ? this.weather.setWind(wind) : this.weather.clearWind()),
      weatherDiagnostics: () => ({
        ...this.weather.getState(),
        rain: this.weather.rain,
        wet: environmentState.wet,
        dropletsVisible: this.weather.drops.visible,
        wetUniform: this.weather.uniforms.uWet.value,
        rainUniform: this.weather.uniforms.uRain.value,
        reflectionWidth: this.weather.target.width,
        reflectionHeight: this.weather.target.height,
      }),
      reflectionDiagnostics: () => this.reflections.diagnostics(),
      skyDiagnostics: () => ({
        time: this.sky.time,
        night: this.sky.night,
        sunDirection: this.sky.sunDir.toArray(),
        sunIntensity: this.sky.sun.intensity,
        cloud: this.sky.uniforms.uCloud.value,
        bloom: this.renderer.bloomDiagnostics(),
        ao: this.renderer.aoDiagnostics(),
        ...this.sky.diagnostics(),
      }),
      cityDiagnostics: () => ({ ...this.city.state, traffic: this.traffic.agents.length, peopleOut: this.people.list.filter((person) => !person.hidden).length, umbrellasShown: this.peopleView.umbrellas.count }),
      shadowDiagnostics: () => this.sky.shadows.diagnostics(),
      vegetationDiagnostics: () => this.vegetation.diagnostics(),
      advanceWind: (seconds) => { for (let i = 0; i < seconds * 10; i++) this.vegetation.wind.update(0.1, { rain: this.weather.rain, wind: this.weather.model.wind }); },
      aoDiagnostics: () => this.renderer.aoDiagnostics(),
      renderPerformanceDiagnostics: () => this.renderer.performanceDiagnostics(),
      present: (e = 0) => this.present(e, 1, false),
      renderFrame: () => this.renderer.render(),
      nightLightingDiagnostics: () => ({ bayside: this.world.lightingDiagnostics(), vice: this.vice.lightingDiagnostics(), marina: this.viceMarina.lightingDiagnostics() }),
      viceCityDiagnostics: () => this.vice.cityDiagnostics(),
      streetscapeDiagnostics: () => this.world.streetscapeDiagnostics(),
      surfaceMaterialDiagnostics: () => {
        const materials = this.world.kit.materials;
        const result = Object.fromEntries(['road', 'asphalt', 'paver', 'concrete'].map((name) => {
          const material = materials[name];
          return [name, {
            roughness: material.roughness,
            hasRoughnessMap: !!material.roughnessMap,
            roughnessColorSpace: material.roughnessMap?.colorSpace ?? null,
            roughnessRepeat: material.roughnessMap?.repeat?.toArray?.() ?? null,
            roughnessSize: material.roughnessMap?.image?.width ?? null,
            hasNormalMap: !!material.normalMap,
            normalColorSpace: material.normalMap?.colorSpace ?? null,
            normalSize: material.normalMap?.image?.width ?? null,
            normalRepeat: material.normalMap?.repeat?.toArray?.() ?? null,
            pbrPreset: material.userData?.pbrPreset ?? null,
            pbrQuality: material.userData?.pbrQuality ?? null,
          }];
        }));
        result.terrain = this.world.terrain.materialDiagnostics?.() ?? null;
        result.pbr = pbrLibrary.diagnostics();
        return result;
      },
      pbrDiagnostics: () => pbrLibrary.diagnostics(),
      marinaDiagnostics: () => this.viceMarina.diagnostics(),
      updateMarina: (time) => this.viceMarina.update(time),
      play: () => this.play(),
      key: (e) => {
        (this.input.press(e), this.interact(), this.input.endFrame());
      },
      syncPoliceLights: () => {
        this.model?.setPoliceLights(this.mode === `drive` && this.policeSirenActive, this.simTime);
      },
      walk: (e, t) => {
        const floorY = this.interiorId
          ? this.viceInteriors.room(this.interiorId)?.floorY ?? 3
          : this.world.ground.heightAt(e, t) + 0.15;
        if (!this.interiorId) this.world.terrain.update(e, t, 999);
        this.walker.show(e, floorY, t, 0);
        this.footPrev.copy(this.walker.position);
        this.mode = `foot`;
      },
      prepareVehicleInteraction: () => {
        this.car.body.setEnabled(true);
        this.car.body.setLinvel({ x: 0, y: 0, z: 0 }, true);
        this.car.body.setAngvel({ x: 0, y: 0, z: 0 }, true);
        this.car.speed = 0;
        const doorway = this.findVehicleDoorway();
        if (!doorway) return false;
        this.walker.show(doorway.outside.x, doorway.outside.y, doorway.outside.z, doorway.outsideHeading);
        this.footPrev.copy(this.walker.position);
        this.mode = `foot`;
        this.vehicleTransition = null;
        return true;
      },
      vehicleInteractionDiagnostics: () => ({
        mode: this.mode,
        transition: this.vehicleTransition ? {
          kind: this.vehicleTransition.kind,
          elapsed: this.vehicleTransition.elapsed,
          duration: this.vehicleTransition.duration,
        } : null,
        personVisible: this.walker.root.visible,
        personPosition: this.walker.position.toArray(),
        limbRotations: this.walker.limbs.map((limb) => [limb.rotation.x, limb.rotation.z]),
        driverDoor: this.model?.doorOpenAmount?.driver ?? null,
        passengerDoor: this.model?.doorOpenAmount?.passenger ?? null,
        doorRigCount: Number(!!this.model?.doorPivots?.driver) + Number(!!this.model?.doorPivots?.passenger),
        driverHandsVisible: !!this.model?.driverHands?.visible,
        steeringWheelAngle: this.model?.steering?.rotation?.z ?? null,
        driverHandsSteer: this.model?.driverHands?.rotation?.z ?? null,
        frontWheelSteer: this.car?.wheels?.[0]?.steer ?? null,
        controllerSteerAngle: this.car?.steerAngle ?? null,
        debugSteerInput: this.debugInput?.steer ?? null,
        externalModelVisible: !!this.model?.externalModel?.visible,
      }),
      interiorDiagnostics: () => ({
        ...this.viceInteriors.diagnostics(),
        inside: this.interiorId,
        returnPose: this.interiorReturnPose ? { ...this.interiorReturnPose } : null,
      }),
      trafficInfrastructureDiagnostics: () => this.furniture.diagnostics(),
      roadInfrastructureDiagnostics: () => {
        const roads = this.world.ground.roads.filter((road) => road.def.id.startsWith(`vc_`));
        return {
          viceRoads: roads.length,
          sidewalkRoads: roads.filter((road) => road.def.sidewalk).length,
        };
      },
      marinaDiagnostics: () => this.viceMarina.diagnostics(),
      robotaxi: () => {
        let e = this.robotaxi,
          t = e.autopilot;
        return {
          mode: this.mode,
          sim: this.simTime,
          auto: t.route
            ? {
                s: t.s,
                length: t.route.length,
                reason: t.last.reason,
                error: t.error,
                speed: this.car.speed,
                detour: !!t.state.detour,
              }
            : null,
          own: e.own?.kind ?? null,
          taxiOn: e.taxiOn,
          job: e.job
            ? { phase: e.job.phase, from: e.job.from.id, to: e.job.to.id, person: e.job.person, stars: e.job.stars, fare: e.job.fare, metres: e.job.metres, seconds: e.job.seconds, timer: e.job.timer }
            : null,
          cab: e.cab
            ? {
                x: e.cab.x,
                z: e.cab.z,
                heading: e.cab.heading,
                v: e.cab.v,
                phase: e.cabPhase,
                reason: e.cab.reason,
                s: e.cab.s,
                length: e.cab.route.length,
              }
            : null,
          history: this.save.history,
          stats: this.save.stats,
          money: this.save.money,
          traffic: this.traffic.agents.map((e) => ({ x: e.x, z: e.z, v: e.v, reason: e.reason, stuck: e.stuck })),
          people: this.people.list.length,
          camera: this.save.settings.camera,
        };
      },
      drive: (e) => this.robotaxi.driveTo(PLACES.find((t) => t.id === e)),
      cancelAutopilot: () => this.robotaxi.cancel(),
      cybercabStopDiagnostics: (routeStopId = null) => {
        const stops = PLACES.filter((place) => place.sourceStopId);
        const origin = PLACES.find((place) => place.id === 'vc_ocean_s');
        const pose = origin ? { x: origin.x, z: origin.z, heading: 0 } : this.robotaxi.ownPose();
        const laneChecks = stops.map((place) => {
          const candidates = this.net.places(place.x, place.z, 120);
          const nearest = candidates[0] ?? null;
          return {
            id: place.sourceStopId,
            name: place.name,
            laneAccess: !!nearest,
            laneDistance: nearest?.dist ?? null,
            laneId: nearest?.lane ?? null,
          };
        });
        const selected = routeStopId
          ? stops.find((place) => place.sourceStopId === routeStopId)
          : null;
        const route = selected ? cT(this.net, pose, selected) : null;
        return {
          count: stops.length,
          totemCount: this.vice?.cityDiagnostics?.().placedRobotaxiStopTotemCount ?? 0,
          stops: laneChecks,
          route: selected
            ? { id: selected.sourceStopId, routeable: !!route, metres: route?.metres ?? null }
            : null,
        };
      },
      cybercabCurbDiagnostics: (zoneId = null) => {
        const zones = CYBERCAB_CURB_ZONES.map((zone) => {
          const point = zone.curbPoints[Math.floor(zone.curbPoints.length / 2)];
          const lane = this.net.places(point.x, point.z, 12)[0] ?? null;
          const destination = nearestCybercabCurbPlace(point.x, point.z, 4);
          return {
            id: zone.id,
            roadId: zone.roadId,
            laneAccess: !!lane,
            laneDistance: lane?.dist ?? null,
            selectedZoneId: destination?.curbPickupZoneId ?? null,
            curbPoint: point,
            sidewalkPoint: destination?.sidewalkPosition ?? null,
          };
        });
        const selected = zoneId ? CYBERCAB_CURB_ZONES.find((zone) => zone.id === zoneId) : null;
        const point = selected?.curbPoints[Math.floor(selected.curbPoints.length / 2)];
        const destination = point ? nearestCybercabCurbPlace(point.x, point.z, 4) : null;
        const origin = PLACES.find((place) => place.id === 'vc_ocean_s');
        const pose = origin ? { x: origin.x, z: origin.z, heading: 0 } : this.robotaxi.ownPose();
        const route = destination ? cT(this.net, pose, destination) : null;
        return {
          count: CYBERCAB_CURB_ZONES.length,
          zones,
          route: selected
            ? {
                id: selected.id,
                selectedZoneId: destination?.curbPickupZoneId ?? null,
                routeable: !!route,
                metres: route?.metres ?? null,
              }
            : null,
        };
      },
      order: (e, vehicleId = `cybercab`) => this.robotaxi.order(PLACES.find((t) => t.id === e) ?? null, vehicleId),
      boardRobotaxi: () => this.boardCab(),
      setRobotaxiDestination: (id) => this.robotaxi.cabDestination(PLACES.find((place) => place.id === id)),
      startRobotaxiRide: () => this.robotaxi.startRide(),
      leaveRobotaxi: () => this.leaveCab(),
      summon: () => this.robotaxi.summon(),
      park: () => this.robotaxi.park(),
      taxi: (e) => this.robotaxi.setTaxi(e),
      seedTaxiRandom: () => {
        this.robotaxi.random = () => 0.5;
        return true;
      },
      setTaxiTestDestination: (id) => {
        const job = this.robotaxi.job;
        const destination = PLACES.find((place) => place.id === id);
        if (!job || !destination) return false;
        const route = cT(
          this.net,
          { x: job.person.x, z: job.person.z, heading: job.person.heading },
          destination,
        );
        if (!route) return false;
        job.to = destination;
        job.metres = route.metres;
        job.fare = Math.round(120 + route.metres * 1.1);
        return true;
      },
      traffic: (e) => this.applySettings({ traffic: e }),
      setting: (e) => this.applySettings(e),
      perceive: () => this.perceive(),
      sounds: () => this.audio.loaded,
      openGarage: () => this.openGarage(),
      renderRobotaxi: () => this.presentCab(0, 1),
      assetDiagnostics: () => ({
        loadedViceModels: [...viceAssets.models.keys()].sort(),
        viceDataLoaded: !!viceAssets.data,
      }),
      garageDiagnostics: () => ({
        open: !!this.garageUi?.isOpen,
        tab: this.garageUi?.tab ?? null,
        dealer: this.garageUi?.dealer ?? null,
        ownedCars: this.save.cars.length,
        capacity: this.save.capacity,
        preview: this.garageUi?.show ? {
          id: this.garageUi.show.spec?.id ?? null,
          hasExternalModel: !!this.garageUi.show.externalModel,
          assetName: this.garageUi.show.externalModel?.userData?.assetName ?? null,
        } : null,
      }),
      vehicleDiagnostics: () => {
        const robotaxiModel = this.activeCabModel();
        const describe = (visual) => visual ? {
          id: visual.spec?.id ?? null,
          assetName: visual.externalModel?.userData?.assetName ?? null,
          hasExternalModel: !!visual.externalModel,
          policeLightbar: !!visual.policeLightbar,
          visible: !!visual.root.visible,
        } : null;
        return {
          dealership: VEHICLES.filter((vehicle) => vehicle.assetModel).map((vehicle) => ({
            id: vehicle.id,
            assetModel: vehicle.assetModel,
            sourcePresetId: vehicle.sourcePresetId,
          })),
          preview: describe(this.garageUi?.show),
          player: describe(this.model),
          robotaxi: {
            assetName: robotaxiModel?.externalModel?.userData?.assetName ?? null,
            hasExternalModel: !!robotaxiModel?.externalModel,
            visible: !!robotaxiModel?.root.visible,
            wheelRigCount: robotaxiModel?.wheels?.length ?? 0,
            animatedWheelRigVisible: !!robotaxiModel?.wheels?.length
              && robotaxiModel.wheels.every((wheel) => wheel.pivot.parent === robotaxiModel.root && wheel.pivot.visible),
          },
          robotaxiActive: !!this.robotaxi?.cab,
          policeSirenActive: this.policeSirenActive,
          policeLightbar: this.model?.policeLightbarDiagnostics?.() ?? null,
          loadedAudioBuffers: this.audio.loaded,
          sirenAudio: {
            ready: !!this.audio.ctx,
            wailLoaded: this.audio.buffers.has('sirenWail'),
            yelpLoaded: this.audio.buffers.has('sirenYelp'),
          },
        };
      },
      funds: (amount) => {
        this.save.money = Math.max(0, Number(amount) || 0);
        this.persist();
      },
      renderInfo: () => ({
        calls: this.renderer.gl.info.render.calls,
        triangles: this.renderer.gl.info.render.triangles,
        geometries: this.renderer.gl.info.memory.geometries,
        textures: this.renderer.gl.info.memory.textures,
      }),
      autoReset: (e) => {
        ((this.renderer.gl.info.autoReset = e), e || this.renderer.gl.info.reset());
      },
    };
  }
})(document.querySelector(`#view`), document.querySelector(`#ui`));
export const gameReady = gameApp.start().then(
  () => {
    new URLSearchParams(location.search).has(`debug`) && Object.assign(window, { bayside: gameApp.debugApi() });
    reportLoading({ phase: 'ready', label: 'Ready', progress: 1, detail: 'BAYSIDE is ready.' });
  },
  (e) => {
    console.error(e);
    let t = document.querySelector(`#title .note`);
    const message = e instanceof Error ? e.message : String(e);
    t && (t.textContent = `The game could not start: ${message}. It needs a browser with WebGL 2.`);
    reportLoading({ phase: 'error', label: 'Startup failed', progress: 0.9, detail: message });
    throw e;
  },
);
