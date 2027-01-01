// Small, allocation-light update bus for render systems that need the camera
// or night state each frame. DayNightSky calls these after it has resolved the
// environment, so world modules can stay independent from Game.js.
const hooks = new Set();

export function onFrame(fn) {
  hooks.add(fn);
  return () => hooks.delete(fn);
}

export function runFrameHooks(state) {
  for (const fn of hooks) fn(state);
}

export function clearFrameHooks() {
  hooks.clear();
}
