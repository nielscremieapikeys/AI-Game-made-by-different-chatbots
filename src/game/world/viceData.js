// Vice Coast placement data and models, loaded before the game modules run.
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';

const MODEL_NAMES = [
  'artdeco_club_vice', 'artdeco_hotel_cavalier', 'artdeco_hotel_colony', 'artdeco_palms_plaza',
  'palm_cluster', 'palm_medium_lean', 'palm_tall_curved', 'streetlamp_artdeco', 'beach_seawall_4m',
  'cybercab_pickup_totem', 'aurum_cab', 'traffic_sedan_miami', 'traffic_suv_coastal',
];

export const viceAssets = { data: null, models: new Map() };
export const VICE_MODEL_LOAD_CONCURRENCY_MAX = 3;

export function getViceModelLoadConcurrency(
  hardwareConcurrency = globalThis.navigator?.hardwareConcurrency,
  deviceMemory = globalThis.navigator?.deviceMemory,
) {
  const cores = Number.isFinite(hardwareConcurrency) && hardwareConcurrency > 0 ? hardwareConcurrency : 4;
  const memory = Number.isFinite(deviceMemory) && deviceMemory > 0 ? deviceMemory : 8;
  if (cores <= 2 || memory <= 4) return 1;
  if (cores <= 4 || memory <= 8) return 2;
  return VICE_MODEL_LOAD_CONCURRENCY_MAX;
}

export async function preloadViceAssets(base = './assets/cybercab/') {
  const loader = new GLTFLoader();
  const dataPromise = fetch(`${base}vice.json`).then((response) => {
    if (!response.ok) throw new Error(`Could not load Vice Coast data (${response.status})`);
    return response.json();
  });

  // Bound GLTF parsing/decompression pressure on low-end CPUs and yield between
  // completed models so the browser can paint the loading screen.
  const concurrency = Math.min(getViceModelLoadConcurrency(), MODEL_NAMES.length);
  let nextModel = 0;
  const worker = async () => {
    while (nextModel < MODEL_NAMES.length) {
      const name = MODEL_NAMES[nextModel++];
      const gltf = await loader.loadAsync(`${base}models/${name}.glb`);
      viceAssets.models.set(name, gltf.scene);
      await new Promise((resolve) => setTimeout(resolve, 0));
    }
  };
  const workers = Array.from({ length: concurrency }, () => worker());
  const [data] = await Promise.all([dataPromise, ...workers]);
  viceAssets.data = data;
}
