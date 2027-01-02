import './styles/game.css';
import './styles/loading.css';
import { createLoadingScreen } from './loading/loadingScreen.js';
import { subscribeLoading } from './loading/loadingBus.js';
import { startVideoCinematic } from './loading/videoCinematicPlayer.js';

const screen = createLoadingScreen();
let cinematic = null;

function report(progress, label, detail) {
  screen.update({ progress, phase: 'loading', label, detail });
}

async function boot() {
  report(0.02, 'Preparing the BAYSIDE cinematic', 'Seven original moving scenes are starting while the world is prepared.');

  try {
    cinematic = startVideoCinematic(document.querySelector('#cinematic'), {
      onSceneChange: (scene) => screen.scene(scene),
      onError: (error) => {
        console.warn('Cinematic video fallback:', error);
        screen.fallback('A cinematic clip could not be decoded. The loading screen is continuing.');
      },
    });
  } catch (error) {
    console.warn('Cinematic player unavailable:', error);
    screen.fallback();
  }

  // Game.js owns the single progressive preload path for every model and gameplay module.
  // Subscribe before importing it so every stage is visible and no large asset is downloaded twice.
  let unsubscribe = () => {};
  try {
    report(0.08, 'Starting the game engine', 'Loading core modules, shared models and world systems.');
    unsubscribe = subscribeLoading((event) => {
      const progress = Number(event.progress);
      const normalized = Number.isFinite(progress) ? Math.max(0, Math.min(1, progress)) : 0;
      screen.update({ ...event, progress: 0.08 + 0.92 * normalized });
    });

    const { gameReady } = await import('./game/game/Game.js');
    await gameReady;

    unsubscribe();
    report(1, 'Ready', 'BAYSIDE is ready.');
    screen.complete();
    cinematic?.dispose();
    cinematic = null;
  } catch (error) {
    unsubscribe();
    console.error(error);
    screen.fail(error, () => globalThis.location.reload());
  }
}

void boot();
