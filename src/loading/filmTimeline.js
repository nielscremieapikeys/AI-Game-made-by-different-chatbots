export const FILM_FADE_SECONDS = 1.5;
export const FILM_SCENE_SECONDS = 9;

const scene = (id, name, caption, accent, pan) => Object.freeze({
  id,
  name,
  caption,
  accent,
  duration: FILM_SCENE_SECONDS,
  pan: Object.freeze({ x: pan[0], y: pan[1] }),
});

// Original code-built 3D loading film. Every scene is a live Three.js world
// built from primitives, and Curb Pickup loads the same 3D Cybercab model as
// the in-game robotaxi: no photo, still-image or video-file assets are loaded.
export const FILM_SCENES = Object.freeze([
  scene(
    'cybercab-pickup',
    'Curb Pickup',
    'A late-night rider hails the gold Cybercab across the street, climbs in and sits back as it drives off.',
    '#67e8d5',
    [1.1, -0.35],
  ),
  scene(
    'jewelry-getaway',
    'Jewelry Heist',
    'A thief bursts out with a duffel bag and dives into the waiting getaway car.',
    '#ff6b7a',
    [-1.2, 0.35],
  ),
  scene(
    'park-ducks',
    'Afternoon at the Pond',
    'A silver-haired couple shares bread with the ducks on a golden afternoon in the park.',
    '#f2c879',
    [0.9, 0.45],
  ),
  scene(
    'casino-floor',
    'Casino Lights',
    'Spinning reels and neon keep the casino floor alive late into the night.',
    '#ff8ad8',
    [-1.0, -0.45],
  ),
]);

export const FILM_DURATION = FILM_SCENES.reduce((total, item) => total + item.duration, 0);

export function clamp01(value) {
  return Math.max(0, Math.min(1, Number.isFinite(value) ? value : 0));
}

export function smoothstep(value) {
  const t = clamp01(value);
  return t * t * (3 - 2 * t);
}

/**
 * Resolve the active film scene and its crossfade for one point in time.
 * The timeline loops seamlessly and starts in the outgoing frame.
 */
export function getFilmFrame(time, { initial = false } = {}) {
  const safeTime = Number.isFinite(time) ? time : 0;
  const wrapped = ((safeTime % FILM_DURATION) + FILM_DURATION) % FILM_DURATION;
  let start = 0;
  for (let index = 0; index < FILM_SCENES.length; index += 1) {
    const current = FILM_SCENES[index];
    const end = start + current.duration;
    if (wrapped < end || index === FILM_SCENES.length - 1) {
      const nominalLocalTime = Math.max(0, Math.min(current.duration, wrapped - start));
      const transitionStart = current.duration - FILM_FADE_SECONDS;
      const transitioning = nominalLocalTime >= transitionStart;
      const mix = transitioning
        ? smoothstep((nominalLocalTime - transitionStart) / FILM_FADE_SECONDS)
        : 0;
      const initialScene = initial && index === 0;
      // Motion continues from the incoming crossfade instead of jumping back at the cut.
      const localTime = initialScene ? nominalLocalTime : nominalLocalTime + FILM_FADE_SECONDS;
      return {
        index,
        scene: current,
        localTime,
        nominalLocalTime,
        nextIndex: (index + 1) % FILM_SCENES.length,
        nextScene: FILM_SCENES[(index + 1) % FILM_SCENES.length],
        nextLocalTime: transitioning ? Math.max(0, nominalLocalTime - transitionStart) : 0,
        transition: transitioning ? { active: true, mix } : { active: false, mix: 0 },
        wrappedTime: wrapped,
        initial: initialScene,
      };
    }
    start = end;
  }
  throw new Error('Film timeline could not resolve a scene');
}

export function getFilmDiagnostics(time, options = {}) {
  const frame = getFilmFrame(time, options);
  return {
    scene: frame.scene.id,
    sceneName: frame.scene.name,
    sceneIndex: frame.index,
    nextScene: frame.nextScene.id,
    localTime: frame.nominalLocalTime,
    nextLocalTime: frame.nextLocalTime,
    transition: frame.transition.active,
    mix: frame.transition.mix,
    duration: FILM_DURATION,
    sceneCount: FILM_SCENES.length,
  };
}
