// Vice Coast placement data and models, loaded before the game modules run.
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';

const MODEL_NAMES = [
  'artdeco_club_vice', 'artdeco_hotel_cavalier', 'artdeco_hotel_colony', 'artdeco_palms_plaza',
  'palm_cluster', 'palm_medium_lean', 'palm_tall_curved', 'streetlamp_artdeco', 'beach_seawall_4m',
  'cybercab_pickup_totem', 'aurum_cab', 'traffic_sedan_miami', 'traffic_suv_coastal',
];

export const viceAssets = { data: null, models: new Map() };

export async function preloadViceAssets(base = './assets/cybercab/') {
  const loader = new GLTFLoader();
  const [data] = await Promise.all([
    fetch(`${base}vice.json`).then((response) => {
      if (!response.ok) throw new Error(`Could not load Vice Coast data (${response.status})`);
      return response.json();
    }),
    ...MODEL_NAMES.map(async (name) => {
      const gltf = await loader.loadAsync(`${base}models/${name}.glb`);
      viceAssets.models.set(name, gltf.scene);
    }),
  ]);
  viceAssets.data = data;
}
