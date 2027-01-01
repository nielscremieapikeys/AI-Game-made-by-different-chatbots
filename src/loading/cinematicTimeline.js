export const CINEMATIC_TRANSITION_SECONDS = 1.4;

export const CINEMATIC_SCENES = Object.freeze([
  Object.freeze({ id: 'island-arrival', name: 'Island Arrival', duration: 10, accent: '#e7c98f' }),
  Object.freeze({ id: 'city-life', name: 'City Life', duration: 10, accent: '#8fd8ff' }),
  Object.freeze({ id: 'waterfront', name: 'Waterfront', duration: 10, accent: '#8fd8ff' }),
  Object.freeze({ id: 'downtown-night', name: 'Downtown Night', duration: 10, accent: '#ef9d9d' }),
  Object.freeze({ id: 'street-life', name: 'Street Life', duration: 10, accent: '#e7c98f' }),
  Object.freeze({ id: 'island-finale', name: 'Island Finale', duration: 11, accent: '#e7c98f' }),
]);

export const CINEMATIC_DURATION = CINEMATIC_SCENES.reduce((total, scene) => total + scene.duration, 0);

export function clamp01(value) {
  return Math.max(0, Math.min(1, Number.isFinite(value) ? value : 0));
}

export function smoothstep(value) {
  const t = clamp01(value);
  return t * t * (3 - 2 * t);
}

export function getCinematicFrame(time) {
  const wrapped = ((Number.isFinite(time) ? time : 0) % CINEMATIC_DURATION + CINEMATIC_DURATION) % CINEMATIC_DURATION;
  let start = 0;
  for (let index = 0; index < CINEMATIC_SCENES.length; index += 1) {
    const scene = CINEMATIC_SCENES[index];
    const end = start + scene.duration;
    if (wrapped < end || index === CINEMATIC_SCENES.length - 1) {
      const localTime = Math.max(0, wrapped - start);
      const transitionStart = scene.duration - CINEMATIC_TRANSITION_SECONDS;
      const transitioning = localTime >= transitionStart;
      const mix = transitioning ? smoothstep((localTime - transitionStart) / CINEMATIC_TRANSITION_SECONDS) : 0;
      return {
        index,
        scene,
        localTime,
        nextIndex: (index + 1) % CINEMATIC_SCENES.length,
        // Hold the incoming scene on its first frame during the crossfade so
        // the scene boundary does not jump backwards in its animation timeline.
        nextLocalTime: 0,
        transition: transitioning ? { active: true, mix } : { active: false, mix: 0 },
        wrappedTime: wrapped,
      };
    }
    start = end;
  }
  throw new Error('Cinematic timeline could not resolve a scene');
}

export function getCinematicDiagnostics(time) {
  const frame = getCinematicFrame(time);
  return {
    scene: frame.scene.id,
    sceneName: frame.scene.name,
    sceneIndex: frame.index,
    nextScene: CINEMATIC_SCENES[frame.nextIndex].id,
    localTime: frame.localTime,
    transition: frame.transition.active,
    mix: frame.transition.mix,
    duration: CINEMATIC_DURATION,
  };
}
