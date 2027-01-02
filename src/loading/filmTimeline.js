export const FILM_FADE_SECONDS = 1.6;
export const FILM_SCENE_SECONDS = 6.5;

const still = (id, name, caption, file, accent, pan) => Object.freeze({
  id,
  name,
  caption,
  accent,
  src: `./assets/cinematic/film/${file}.jpg`,
  duration: FILM_SCENE_SECONDS,
  pan: Object.freeze({ x: pan[0], y: pan[1] }),
});

// Photorealistic loading film. Every still is an original project asset.
// The slow drift direction differs per frame so the montage feels like a cut sequence.
export const FILM_SCENES = Object.freeze([
  still(
    'coast-boulevard',
    'Coastline at Golden Hour',
    'A midnight-teal coupe runs the palm-lined shore boulevard.',
    '01-coast-boulevard',
    '#e9c58c',
    [1.7, -0.5],
  ),
  still(
    'neon-rain',
    'Neon Rain',
    'Wet art-deco streets glow around the city robotaxi.',
    '02-neon-rain',
    '#ff7aa8',
    [-1.6, 0.5],
  ),
  still(
    'golden-aerial',
    'Marina at Magic Hour',
    'The causeway and marina under a burning coastal sky.',
    '03-golden-coast-aerial',
    '#ffb26b',
    [1.4, 0.8],
  ),
  still(
    'cockpit-sunset',
    'Chasing the Sun',
    'Behind the wheel as the boulevard rolls into sunset.',
    '04-cockpit-sunset',
    '#f2b26b',
    [-1.2, -0.4],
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
 * Resolve the active film still and its crossfade for one point in time.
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
