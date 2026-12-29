import './styles/game.css';
import { preloadModelPack } from './game/assets/modelBuffer.js';

// Binary model data must be in memory before any game module builds geometry.
async function boot() {
  await preloadModelPack();
  await import('./game/game/Game.js');
}

boot().catch((error) => {
  console.error(error);
  const note = document.querySelector('#title .note') ?? document.body.appendChild(document.createElement('p'));
  note.textContent = `The game could not start: ${error instanceof Error ? error.message : String(error)}`;
});
