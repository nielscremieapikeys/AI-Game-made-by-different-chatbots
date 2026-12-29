import './styles.css';
import { Game } from './core/Game';

const canvas = document.querySelector<HTMLCanvasElement>('#game-canvas');
const hud = document.querySelector<HTMLElement>('#hud');
const fatalError = document.querySelector<HTMLElement>('#fatal-error');

if (!canvas || !hud || !fatalError) {
  throw new Error('Required game HTML elements were not found.');
}

void Game.create(canvas, hud)
  .then((game) => game.start())
  .catch((error: unknown) => {
    const message = error instanceof Error ? error.message : String(error);
    fatalError.hidden = false;
    fatalError.textContent = 'De game kon niet starten: ' + message;
    console.error(error);
  });