import { FILM_FADE_SECONDS, FILM_SCENES, getFilmFrame } from './filmTimeline.js';

function requestFrame(callback) {
  return globalThis.requestAnimationFrame
    ? globalThis.requestAnimationFrame(callback)
    : globalThis.setTimeout(() => callback(globalThis.performance?.now?.() ?? Date.now()), 16);
}

function cancelFrame(handle) {
  if (globalThis.cancelAnimationFrame) globalThis.cancelAnimationFrame(handle);
  else globalThis.clearTimeout(handle);
}

function prefersReducedMotion() {
  return Boolean(globalThis.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches);
}

/**
 * Fullscreen photorealistic loading film.
 *
 * Two stacked image layers crossfade between original film stills. Every still
 * gets a slow camera drift driven from the shared timeline clock, so the scene
 * moves like a film shot without needing a video decode on startup.
 */
export class FilmCinematicPlayer {
  constructor(root, { onSceneChange = () => {}, onError = () => {} } = {}) {
    if (!root) throw new Error('The cinematic container is missing.');
    this.root = root;
    this.onSceneChange = onSceneChange;
    this.onError = onError;
    this.frames = [this.createFrame(), this.createFrame()];
    this.elapsed = 0;
    this.lastTimestamp = null;
    this.activeIndex = -1;
    this.activeSlot = 0;
    this.preparedIndex = -1;
    this.preparedSlot = 1;
    this.frameHandle = null;
    this.disposed = false;
    this.reducedMotion = prefersReducedMotion();
    this.onVisibilityChange = () => {
      this.lastTimestamp = null;
      if (document.hidden) return;
      const frame = getFilmFrame(this.elapsed, { initial: this.elapsed < 0.001 });
      this.applyMotion(this.frames[this.activeSlot], frame.scene, frame.localTime, frame.initial);
      if (frame.transition.active) {
        this.applyMotion(this.frames[1 - this.activeSlot], frame.nextScene, frame.nextLocalTime, false);
      }
    };
    document.addEventListener('visibilitychange', this.onVisibilityChange);
  }

  createFrame() {
    const image = document.createElement('img');
    image.className = 'cinematic-still';
    image.alt = '';
    image.decoding = 'async';
    image.draggable = false;
    image.setAttribute('aria-hidden', 'true');
    image.addEventListener('error', () => {
      image.dataset.failed = 'true';
      const scene = FILM_SCENES.find((item) => item.id === image.dataset.sceneId);
      this.onError(new Error(`The film frame could not be loaded: ${scene?.name ?? 'unknown scene'}.`));
    });
    this.root.appendChild(image);
    return image;
  }

  loadScene(image, index) {
    const scene = FILM_SCENES[index];
    if (!scene || image.dataset.sceneId === scene.id) return;
    image.dataset.sceneId = scene.id;
    image.dataset.loaded = 'false';
    image.dataset.failed = 'false';
    image.style.opacity = '0';
    image.addEventListener('load', () => {
      if (image.dataset.sceneId === scene.id) image.dataset.loaded = 'true';
    }, { once: true });
    image.src = scene.src;
  }

  prepare(index) {
    this.preparedSlot = 1 - this.activeSlot;
    this.preparedIndex = index;
    this.loadScene(this.frames[this.preparedSlot], index);
  }

  applyMotion(image, scene, localTime, initial = false) {
    if (!image || !scene) return;
    const linear = Math.max(0, Math.min(1, localTime / (scene.duration + FILM_FADE_SECONDS)));
    const eased = linear * linear * (3 - 2 * linear) * 0.28 + linear * 0.72;
    if (this.reducedMotion) {
      image.style.transform = 'translate3d(0%, 0%, 0) scale(1.035)';
      return;
    }
    const progress = initial ? 0 : eased;
    const scale = 1.055 + 0.09 * progress;
    const x = scene.pan.x * (progress - 0.5);
    const y = scene.pan.y * (progress - 0.5);
    image.style.transform = `translate3d(${x.toFixed(3)}%, ${y.toFixed(3)}%, 0) scale(${scale.toFixed(4)})`;
  }

  start() {
    if (this.disposed) return this;
    this.loadScene(this.frames[0], 0);
    this.startPreload();
    this.activeSlot = 0;
    this.activeIndex = 0;
    this.preparedIndex = -1;
    this.prepare(1);
    this.frames[0].style.opacity = '1';
    this.frames[0].style.zIndex = '2';
    this.frames[1].style.opacity = '0';
    this.frames[1].style.zIndex = '1';
    this.applyMotion(this.frames[0], FILM_SCENES[0], 0, true);
    this.onSceneChange(FILM_SCENES[0]);
    this.frameHandle = requestFrame(this.tick.bind(this));
    return this;
  }

  startPreload() {
    // Warm the remaining stills after the first frame has decoded, so cuts stay instant.
    for (let index = 2; index < FILM_SCENES.length; index += 1) {
      const warm = new Image();
      warm.decoding = 'async';
      warm.src = FILM_SCENES[index].src;
    }
  }

  tick(timestamp) {
    if (this.disposed) return;
    if (this.lastTimestamp === null) this.lastTimestamp = timestamp;
    const delta = Math.min(0.05, Math.max(0, (timestamp - this.lastTimestamp) / 1000));
    this.lastTimestamp = timestamp;
    if (!document.hidden) this.elapsed += delta;

    const frame = getFilmFrame(this.elapsed, { initial: this.elapsed < 0.001 });
    if (frame.index !== this.activeIndex) {
      if (this.activeIndex >= 0 && this.preparedIndex === frame.index) {
        this.activeSlot = this.preparedSlot;
      } else if (this.activeIndex >= 0) {
        this.activeSlot = 1 - this.activeSlot;
        this.loadScene(this.frames[this.activeSlot], frame.index);
      }
      this.activeIndex = frame.index;
      this.preparedIndex = -1;
      this.onSceneChange(frame.scene);
    }

    const current = this.frames[this.activeSlot];
    const incoming = this.frames[1 - this.activeSlot];
    this.applyMotion(current, frame.scene, frame.localTime, frame.initial);

    if (frame.transition.active) {
      if (this.preparedIndex !== frame.nextIndex) this.prepare(frame.nextIndex);
      const next = this.frames[this.preparedSlot];
      this.applyMotion(next, frame.nextScene, frame.nextLocalTime, false);
      current.style.opacity = String(1 - frame.transition.mix);
      next.style.opacity = String(frame.transition.mix);
      current.style.zIndex = '1';
      next.style.zIndex = '2';
    } else {
      current.style.opacity = '1';
      current.style.zIndex = '2';
      incoming.style.opacity = '0';
      incoming.style.zIndex = '1';
      if (this.preparedIndex !== frame.nextIndex) this.prepare(frame.nextIndex);
    }

    this.frameHandle = requestFrame(this.tick.bind(this));
  }

  diagnostics() {
    return {
      elapsed: this.elapsed,
      activeScene: FILM_SCENES[this.activeIndex]?.id ?? null,
      preparedScene: FILM_SCENES[this.preparedIndex]?.id ?? null,
      reducedMotion: this.reducedMotion,
      frames: this.frames.map((image) => ({
        scene: image.dataset.sceneId ?? null,
        loaded: image.dataset.loaded === 'true',
        failed: image.dataset.failed === 'true',
        naturalWidth: image.naturalWidth,
        naturalHeight: image.naturalHeight,
        opacity: Number(image.style.opacity || 0),
        transform: image.style.transform,
      })),
      disposed: this.disposed,
    };
  }

  dispose() {
    if (this.disposed) return;
    this.disposed = true;
    if (this.frameHandle !== null) cancelFrame(this.frameHandle);
    document.removeEventListener('visibilitychange', this.onVisibilityChange);
    for (const image of this.frames) {
      image.removeAttribute('src');
      image.remove();
    }
    this.frames = [];
  }
}

export function startFilmCinematic(root, options) {
  const player = new FilmCinematicPlayer(root, options);
  player.start();
  return player;
}
