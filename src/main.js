import './styles/game.css';
import './styles/loading.css';
import { createLoadingScreen } from './loading/loadingScreen.js';
import { subscribeLoading } from './loading/loadingBus.js';

const screen = createLoadingScreen();
const unsubscribe = subscribeLoading((event) => screen.update(event));
let cinematic = null;
let stopped = false;

screen.update({
  progress: 0,
  phase: 'cinematic',
  label: 'Preparing the BAYSIDE cinematic',
  detail: 'Original real-time scenes are starting while the island loads.',
});

async function boot() {
  // The cinematic has no audio and starts muted by design, so browser autoplay
  // rules never require a click. A CSS fallback keeps loading usable without WebGL.
  const cinematicPromise = import('./loading/cinematicPlayer.js')
    .then(({ startCinematic }) => {
      if (stopped || screen.isComplete) return;
      cinematic = startCinematic(document.querySelector('#cinematic'), {
        onSceneChange: (scene) => screen.scene(scene),
      });
    })
    .catch((error) => {
      console.warn('Cinematic fallback:', error);
      screen.fallback();
    });

  try {
    const { gameReady } = await import('./game/game/Game.js');
    await gameReady;
    stopped = true;
    screen.complete();
    cinematic?.dispose();
    unsubscribe();
  } catch (error) {
    stopped = true;
    cinematic?.dispose();
    console.error(error);
    screen.fail(error, () => globalThis.location.reload());
  }

  // The promise is deliberately not awaited: gameplay must never wait for a
  // cinematic chunk after the game itself is ready.
  void cinematicPromise;
}

void boot();
