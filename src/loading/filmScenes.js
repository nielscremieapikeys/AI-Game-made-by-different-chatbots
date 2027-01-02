import { clamp01 } from './filmTimeline.js';
import { SCENE_HEIGHT, SCENE_WIDTH } from './scenes/sceneKit.js';
import { drawCybercabPickup } from './scenes/cybercabPickup.js';
import { drawJewelryGetaway } from './scenes/jewelryGetaway.js';
import { drawParkPond } from './scenes/parkPond.js';
import { drawCasinoFloor } from './scenes/casinoFloor.js';

/**
 * Every loading film scene is drawn live from code on a 1920x1080 canvas.
 * The scene functions never load image, video or font assets.
 */
export const FILM_SCENE_DRAWERS = Object.freeze({
  'cybercab-pickup': drawCybercabPickup,
  'jewelry-getaway': drawJewelryGetaway,
  'park-ducks': drawParkPond,
  'casino-floor': drawCasinoFloor,
});

export function drawFilmScene(ctx, sceneId, { time = 0, progress = 0 } = {}) {
  const drawer = FILM_SCENE_DRAWERS[sceneId];
  if (!drawer) throw new Error(`Unknown film scene: ${sceneId}`);
  ctx.save();
  ctx.beginPath();
  ctx.rect(0, 0, SCENE_WIDTH, SCENE_HEIGHT);
  ctx.clip();
  drawer(ctx, { time: Math.max(0, Number(time) || 0), p: clamp01(progress) });
  ctx.restore();
}
