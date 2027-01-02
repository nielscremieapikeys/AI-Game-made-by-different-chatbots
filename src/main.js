import './styles/game.css';
import './styles/loading.css';
import { preloadModelPack } from './game/assets/modelBuffer.js';
import { preloadViceAssets } from './game/world/viceData.js';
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

  // The game reports its own module and world batches; map them into the last part of the bar.
  let unsubscribe = () => {};
  try {
    report(0.08, 'Loading vehicle and world models', 'Preparing the shared model pack.');
    await preloadModelPack();

    report(0.36, 'Loading island and district data', 'Preparing building placement and world assets.');
    await preloadViceAssets();

    report(0.68, 'Starting the game engine', 'Initializing physics, world geometry, traffic and gameplay systems.');
    unsubscribe = subscribeLoading((event) =>
      screen.update({ ...event, progress: 0.68 + 0.31 * (Number(event.progress) || 0) }),
    );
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
