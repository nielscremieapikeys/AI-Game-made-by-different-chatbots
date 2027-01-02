import { createCybercabPickup } from './scenes3d/cybercabPickup.js';
import { createJewelryGetaway } from './scenes3d/jewelryGetaway.js';
import { createParkPond } from './scenes3d/parkPond.js';
import { createCasinoFloor } from './scenes3d/casinoFloor.js';

/**
 * Every loading film scene is a real 3D Three.js world built from code:
 * boxes, rounded boxes, spheres, cylinders, capsules, cones, tori and extruded
 * block-letter signs. Curb Pickup also loads the in-game Cybercab GLB model.
 * No image, font, video or audio assets are loaded.
 */
export const FILM_SCENE_BUILDERS = Object.freeze({
  'cybercab-pickup': createCybercabPickup,
  'jewelry-getaway': createJewelryGetaway,
  'park-ducks': createParkPond,
  'casino-floor': createCasinoFloor,
});

export function buildFilmScene(sceneId) {
  const builder = FILM_SCENE_BUILDERS[sceneId];
  if (!builder) throw new Error(`Unknown film scene: ${sceneId}`);
  const built = builder();
  if (!built?.scene?.isScene || !built?.camera?.isCamera || typeof built.update !== 'function') {
    throw new Error(`Film scene ${sceneId} did not build a 3D scene.`);
  }
  return built;
}
