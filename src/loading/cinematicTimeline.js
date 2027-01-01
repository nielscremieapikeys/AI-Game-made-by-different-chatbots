export const CINEMATIC_TRANSITION_SECONDS = 1.4;
export const CINEMATIC_SCENE_SECONDS = 8;
export const CINEMATIC_MEDIA_SECONDS = 10;

const media = (name) => Object.freeze({
  mp4: `./assets/cinematic/${name}.mp4`,
  webm: `./assets/cinematic/${name}.webm`,
  poster: `./assets/cinematic/${name}.jpg`,
});

const scene = (id, name, file, accent, sourceResolution = '1080p') => Object.freeze({
  id,
  name,
  duration: CINEMATIC_SCENE_SECONDS,
  // Longer than a scene slot plus its outgoing crossfade, so loop=true never
  // causes a visible media restart during the active montage transition.
  mediaDuration: CINEMATIC_MEDIA_SECONDS,
  accent,
  sourceResolution,
  media: media(file),
});

// Every entry points to an original procedurally rendered Blender video.
// Posters are fallback images only; native video elements play the montage.
export const CINEMATIC_SCENES = Object.freeze([
  scene('island-arrival', 'Island Arrival', '01-island-arrival', '#e7c98f'),
  scene('city-traffic', 'City Traffic', '02-city-traffic', '#8fd8ff'),
  scene('beach-life', 'Beach Life', '03-beach-life', '#8fd8ff'),
  scene('rainy-downtown', 'Rainy Downtown', '04-rainy-downtown', '#ef9d9d'),
  scene('night-traffic', 'Night Traffic', '05-night-traffic', '#ef9d9d'),
  scene('sports-car', 'Sports Car', '06-sports-car', '#e7c98f'),
  scene('coastal-highway', 'Coastal Highway', '07-coastal-highway', '#e7c98f'),
]);

export const CINEMATIC_DURATION = CINEMATIC_SCENES.reduce((total, item) => total + item.duration, 0);

export function clamp01(value) {
  return Math.max(0, Math.min(1, Number.isFinite(value) ? value : 0));
}

export function smoothstep(value) {
  const t = clamp01(value);
  return t * t * (3 - 2 * t);
}

/**
 * Resolve the outgoing and incoming media clocks for one frame.
 *
 * An incoming video starts at the beginning of the crossfade. Its local clock
 * therefore reaches CINEMATIC_TRANSITION_SECONDS at the cut, when it becomes
 * the current scene. The player never seeks it back to zero at that cut.
 * `initial` is only for the very first pass, which starts at media time zero.
 */
export function getCinematicFrame(time, { initial = false } = {}) {
  const wrapped = ((Number.isFinite(time) ? time : 0) % CINEMATIC_DURATION + CINEMATIC_DURATION) % CINEMATIC_DURATION;
  let start = 0;
  for (let index = 0; index < CINEMATIC_SCENES.length; index += 1) {
    const current = CINEMATIC_SCENES[index];
    const end = start + current.duration;
    if (wrapped < end || index === CINEMATIC_SCENES.length - 1) {
      const nominalLocalTime = Math.max(0, wrapped - start);
      const transitionStart = current.duration - CINEMATIC_TRANSITION_SECONDS;
      const transitioning = nominalLocalTime >= transitionStart;
      const mix = transitioning ? smoothstep((nominalLocalTime - transitionStart) / CINEMATIC_TRANSITION_SECONDS) : 0;
      const initialScene = initial && index === 0;
      const localTime = initialScene
        ? Math.min(nominalLocalTime, current.duration)
        : Math.min(current.duration, nominalLocalTime + CINEMATIC_TRANSITION_SECONDS);
      return {
        index,
        scene: current,
        localTime,
        nominalLocalTime,
        nextIndex: (index + 1) % CINEMATIC_SCENES.length,
        nextLocalTime: transitioning ? Math.max(0, nominalLocalTime - transitionStart) : 0,
        transition: transitioning ? { active: true, mix } : { active: false, mix: 0 },
        wrappedTime: wrapped,
        initial: initialScene,
      };
    }
    start = end;
  }
  throw new Error('Cinematic timeline could not resolve a scene');
}

export function getCinematicDiagnostics(time, options = {}) {
  const frame = getCinematicFrame(time, options);
  return {
    scene: frame.scene.id,
    sceneName: frame.scene.name,
    sceneIndex: frame.index,
    nextScene: CINEMATIC_SCENES[frame.nextIndex].id,
    localTime: frame.localTime,
    nominalLocalTime: frame.nominalLocalTime,
    nextLocalTime: frame.nextLocalTime,
    transition: frame.transition.active,
    mix: frame.transition.mix,
    duration: CINEMATIC_DURATION,
  };
}
