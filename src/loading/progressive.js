const spec = (id, load, names = []) => ({ id, load, names });
const named = (exported, local = exported) => [exported, local];

export const LOADING_STAGES = Object.freeze([
  Object.freeze({
    id: 'core', label: 'Core engine and interface', modules: Object.freeze([
      spec('three', () => import('three'), [
        'CanvasTexture', 'Color', 'CylinderGeometry', 'DirectionalLight', 'Euler', 'HemisphereLight',
        'InstancedMesh', 'Mesh', 'MeshBasicMaterial', 'PerspectiveCamera', 'Quaternion', 'SRGBColorSpace',
        'Scene', 'SpotLight', 'Vector3',
      ]),
      spec('rapier', () => import('@dimforge/rapier3d-compat'), [named('default', 'RAPIER')]),
      spec('input', () => import('../game/core/input.js'), ['InputManager', 'b5', 'y5']),
      spec('audio', () => import('../game/audio/audioEngine.js'), ['AudioEngine', 'RADIO_STATIONS', 'c5', 'wx']),
      spec('layout', () => import('../game/world/layout.js'), ['createSave', 'g7', 'h7', 'p7']),
      spec('save-store', () => import('../game/ui/saveStore.js'), ['SaveStore']),
      spec('hud', () => import('../game/ui/hud.js'), ['Hud']),
      spec('menus', () => import('../game/ui/menus.js'), ['Menus']),
      spec('chase-camera', () => import('../game/render/chaseCamera.js'), ['ChaseCamera']),
    ]),
  }),
  Object.freeze({
    id: 'assets', label: 'Island models and placement data', modules: Object.freeze([
      spec('model-pack', async () => {
        const module = await import('../game/assets/modelBuffer.js');
        await module.preloadModelPack();
        return module;
      }),
      spec('vice-assets', async () => {
        const module = await import('../game/world/viceData.js');
        await module.preloadViceAssets();
        return module;
      }, ['viceAssets']),
    ]),
  }),
  Object.freeze({
    id: 'world', label: 'Roads, districts and buildings', modules: Object.freeze([
      spec('building-kit', () => import('../game/world/buildingKit.js'), ['vS', 'yS']),
      spec('garage-building', () => import('../game/world/garageBuilding.js'), ['SS']),
      spec('venue-runtime', () => import('../game/interiors/venueRuntime.js'), ['equippedWardrobeColor', 'ensureVenueProgress', 'recordVenueVisit']),
      spec('build-world', () => import('../game/world/buildWorld.js'), ['buildWorld']),
      spec('vice-city', () => import('../game/world/viceCity.js'), ['buildViceCity']),
      spec('vice-interiors', () => import('../game/world/viceInteriors.js'), ['buildViceInteriors']),
      spec('vice-marina', () => import('../game/world/viceMarina.js'), ['buildViceMarina']),
      spec('traffic-signals', () => import('../game/world/trafficSignals.js'), ['TrafficSignals']),
    ]),
  }),
  Object.freeze({
    id: 'render', label: 'Lighting, materials and effects', modules: Object.freeze([
      spec('pbr', () => import('../game/render/pbrMaterials.js'), ['pbrLibrary']),
      spec('postprocessing', () => import('../game/render/postprocessing.js'), ['uO']),
      spec('day-night', () => import('../game/render/dayNight.js'), ['DayNightSky']),
      spec('weather', () => import('../game/render/weather.js'), ['Weather']),
      spec('weather-types', () => import('../game/weather/weatherTypes.js'), ['nextWeatherSetting', 'weatherLabel', 'weatherType', 'weatherTypeIds', 'DYNAMIC_WEATHER']),
      spec('vegetation', () => import('../game/render/vegetation/index.js'), ['VegetationSystem', 'createExclusion', 'createWorldAdapter']),
      spec('reflections', () => import('../game/render/reflections/index.js'), ['ReflectionSystem']),
      spec('warm-up', () => import('../game/render/warmUp.js'), ['warmUpRenderer']),
      spec('contact-shadows', () => import('../game/render/contactShadows.js'), ['attachVehicleContactShadow']),
      spec('reality-view', () => import('../game/render/realityView.js'), ['RealityView']),
      spec('visual-extras', () => import('../game/game/visualExtras.js'), ['__bsFsd']),
    ]),
  }),
  Object.freeze({
    id: 'actors', label: 'Vehicles, traffic and pedestrians', modules: Object.freeze([
      spec('walker', () => import('../game/character/walker.js'), ['Walker']),
      spec('vehicle-catalog', () => import('../game/vehicles/catalog.js'), ['VEHICLES', 'r7']),
      spec('car-visual', () => import('../game/vehicles/carVisual.js'), ['CarVisual']),
      spec('robotaxi-model', () => import('../game/vehicles/robotaxiModel.js'), ['RobotaxiModel', 'fA']),
      spec('vehicle-physics', () => import('../game/vehicles/vehiclePhysics.js'), ['VehiclePhysics']),
      spec('vehicle-interaction', () => import('../game/vehicles/vehicleInteraction.js'), [
        'VEHICLE_ENTRY_DURATION', 'VEHICLE_EXIT_DURATION', 'vehicleTransitionFrame',
      ]),
      spec('lane-network', () => import('../game/traffic/laneNetwork.js'), [
        'LaneNetwork', 'environmentState', 'lw', 'ow', 'wC',
      ]),
      spec('driver-model', () => import('../game/traffic/driverModel.js'), ['vw']),
      spec('traffic-sim', () => import('../game/traffic/trafficSim.js'), ['TrafficSim']),
      spec('traffic-cars', () => import('../game/traffic/trafficCars.js'), ['TrafficCars', 'vD']),
      spec('pedestrians', () => import('../game/traffic/pedestrians.js'), ['PedestrianSystem']),
    ]),
  }),
  Object.freeze({
    id: 'gameplay', label: 'Robotaxi, garage, phone and missions', modules: Object.freeze([
      spec('autopilot', () => import('../game/robotaxi/autopilot.js'), ['MISSIONS', 'PLACES', 'cT']),
      spec('robotaxi-service', () => import('../game/robotaxi/robotaxiService.js'), ['RobotaxiService']),
      spec('cybercab-stops', () => import('../game/robotaxi/cybercabStops.js'), [
        'CYBERCAB_CURB_ZONES', 'nearestCybercabCurbPlace',
      ]),
      spec('garage-ui', () => import('../game/garage/garageUi.js'), ['GarageScreen', 'dC', 'pC']),
      spec('map-drawing', () => import('../game/ui/mapDrawing.js'), ['eE', 'gT', 'tE', 'yT']),
      spec('phone-shell', () => import('../game/phone/phoneShell.js'), ['PhoneShell', 'aE', 'iE', 'oE']),
      spec('phone-camera', () => import('../game/phone/camera.js'), ['PhoneCamera']),
      spec('phone-map', () => import('../game/phone/mapApp.js'), ['PhoneMap', 'uE']),
      spec('ride-app', () => import('../game/phone/rideApp.js'), ['CE', 'RideApp', 'wE']),
      spec('minimap', () => import('../game/ui/minimap.js'), ['Minimap']),
    ]),
  }),
]);

export function yieldToBrowser() {
  return new Promise((resolve) => setTimeout(resolve, 0));
}

function mapExports(namespace, names, target) {
  for (const name of names) {
    const [exported, local] = Array.isArray(name) ? name : [name, name];
    if (!(exported in namespace)) throw new Error(`Loaded module does not export ${exported}`);
    target[local] = namespace[exported];
  }
}

export async function loadGameplayModules({
  onProgress = () => {},
  retries = 1,
  yieldFrame = yieldToBrowser,
  loadModule = (item) => item.load(),
} = {}) {
  const result = {};
  const stages = LOADING_STAGES.map((stage) => ({
    ...stage,
    modules: stage.modules.map((item) => ({ ...item })),
  }));
  const total = stages.reduce((sum, stage) => sum + stage.modules.length, 0);
  let loaded = 0;
  const report = (stage, item, status) => onProgress({
    phase: stage.id,
    label: stage.label,
    module: item?.id ?? null,
    status,
    loaded,
    total,
    // The final ten percent is reserved for actual Game.start() initialization.
    progress: total ? 0.9 * (loaded / total) : 0,
  });

  report(stages[0], null, 'start');
  for (const stage of stages) {
    report(stage, null, 'stage');
    await Promise.all(stage.modules.map(async (item) => {
      let namespace;
      let lastError;
      for (let attempt = 0; attempt <= retries; attempt += 1) {
        try {
          namespace = await loadModule(item);
          lastError = null;
          break;
        } catch (error) {
          lastError = error;
          if (attempt < retries) await yieldFrame();
        }
      }
      if (lastError) {
        throw new Error(`Could not load ${item.id}: ${lastError instanceof Error ? lastError.message : String(lastError)}`);
      }
      mapExports(namespace, item.names, result);
      loaded += 1;
      report(stage, item, 'loaded');
    }));
    // A task boundary lets the cinematic and progress UI paint between batches.
    await yieldFrame();
  }
  report(stages.at(-1), null, 'complete');
  return result;
}
