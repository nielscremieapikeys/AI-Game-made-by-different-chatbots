import { FILM_SCENES, getFilmFrame } from './filmTimeline.js';
import { drawFilmScene } from './filmScenes.js';
import { SCENE_HEIGHT, SCENE_WIDTH } from './scenes/sceneKit.js';

export const FILM_REDUCED_FRAMES = Object.freeze({
  'cybercab-pickup': 0.6,
  'jewelry-getaway': 0.58,
  'park-ducks': 0.6,
  'casino-floor': 0.7,
});

function clamp01(value) {
  return Math.max(0, Math.min(1, Number.isFinite(value) ? value : 0));
}

function requestFrame(callback) {
  return globalThis.requestAnimationFrame
    ? globalThis.requestAnimationFrame(callback)
    : globalThis.setTimeout(() => callback(globalThis.performance?.now?.() ?? Date.now()), 16);
}

function cancelFrame(handle) {
  if (globalThis.cancelAnimationFrame) globalThis.cancelAnimationFrame(handle);
  else globalThis.clearTimeout(handle);
}

function motionQuery() {
  return globalThis.matchMedia?.('(prefers-reduced-motion: reduce)') ?? null;
}

function prefersReducedMotion() {
  return Boolean(motionQuery()?.matches);
}

/**
 * Fullscreen code-drawn loading film.
 *
 * Two stacked canvas layers play four animated story scenes. Every frame is
 * drawn live from code (no images, stills or video files); the shared timeline
 * drives scene changes, crossfades and a slow camera drift. The incoming scene
 * starts moving during the crossfade and continues from the same clock after
 * the cut, so there is no jump at scene boundaries.
 */
export class FilmCinematicPlayer {
  constructor(root, { onSceneChange = () => {}, onError = () => {} } = {}) {
    if (!root) throw new Error('The cinematic container is missing.');
    this.root = root;
    this.onSceneChange = onSceneChange;
    this.onError = onError;
    this.frames = [];
    this.elapsed = 0;
    this.lastTimestamp = null;
    this.lastFrame = null;
    this.activeIndex = -1;
    this.activeSlot = 0;
    this.preparedSlot = 1;
    this.frameHandle = null;
    this.disposed = false;
    this.width = 1920;
    this.height = 1080;
    this.dpr = 1;
    this.reducedMotion = prefersReducedMotion();
    this.supported = true;
    this.onVisibilityChange = () => {
      this.lastTimestamp = null;
      if (!document.hidden) this.redrawLastFrame();
    };
    this.onResize = () => {
      this.resize();
      this.redrawLastFrame();
    };
    this.onMotionChange = (event) => {
      this.reducedMotion = Boolean(event.matches);
      this.redrawLastFrame();
    };

    for (let slot = 0; slot < 2; slot += 1) {
      const canvas = document.createElement('canvas');
      canvas.className = 'cinematic-canvas';
      canvas.setAttribute('aria-hidden', 'true');
      canvas.dataset.slot = String(slot);
      canvas.style.opacity = '0';
      canvas.style.zIndex = slot === 0 ? '2' : '1';
      const context = canvas.getContext('2d');
      if (!context) {
        this.supported = false;
        break;
      }
      this.root.appendChild(canvas);
      this.frames.push({ canvas, ctx: context, scene: null, progress: 0, drawn: false });
    }
    if (!this.supported) {
      this.frames = [];
      this.onError(new Error('Canvas 2D is unavailable for the loading film.'));
      return;
    }
    this.media = motionQuery();
    this.media?.addEventListener?.('change', this.onMotionChange);
    document.addEventListener('visibilitychange', this.onVisibilityChange);
    window.addEventListener('resize', this.onResize);
    this.resize();
  }

  resize() {
    if (!this.supported) return;
    const rect = this.root.getBoundingClientRect?.();
    const width = Math.max(320, Math.round(rect?.width || globalThis.innerWidth || 1920));
    const height = Math.max(240, Math.round(rect?.height || globalThis.innerHeight || 1080));
    let dpr = Math.min(globalThis.devicePixelRatio || 1, 1.5);
    const maxPixels = 2_500_000;
    if (width * height * dpr * dpr > maxPixels) dpr = Math.sqrt(maxPixels / (width * height));
    this.width = width;
    this.height = height;
    this.dpr = dpr;
    for (const frame of this.frames) {
      const pixelWidth = Math.max(1, Math.round(width * dpr));
      const pixelHeight = Math.max(1, Math.round(height * dpr));
      if (frame.canvas.width !== pixelWidth) frame.canvas.width = pixelWidth;
      if (frame.canvas.height !== pixelHeight) frame.canvas.height = pixelHeight;
      frame.drawn = false;
    }
  }

  sceneProgress(scene, localTime) {
    return clamp01(localTime / scene.duration);
  }

  renderFrame(frame, scene, localTime, initial = false) {
    if (!frame?.ctx || !scene) return;
    const ctx = frame.ctx;
    const cssWidth = this.width;
    const cssHeight = this.height;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.fillStyle = '#04090f';
    ctx.fillRect(0, 0, frame.canvas.width, frame.canvas.height);
    ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);

    let progress = this.sceneProgress(scene, localTime);
    let time = Math.max(0, localTime);
    if (this.reducedMotion) {
      progress = FILM_REDUCED_FRAMES[scene.id] ?? 0.6;
      time = progress * scene.duration;
    }
    const eased = progress * progress * (3 - 2 * progress) * 0.28 + progress * 0.72;
    const startZoom = 1.04;
    const zoom = this.reducedMotion ? 1.045 : startZoom + 0.05 * (initial ? progress : eased);
    const cover = Math.max(cssWidth / SCENE_WIDTH, cssHeight / SCENE_HEIGHT) * zoom;
    const shiftX = this.reducedMotion ? 0 : scene.pan.x * (progress - 0.5) * cssWidth * 0.012;
    const shiftY = this.reducedMotion ? 0 : scene.pan.y * (progress - 0.5) * cssHeight * 0.007;

    ctx.translate(cssWidth / 2 + shiftX, cssHeight / 2 + shiftY);
    ctx.scale(cover, cover);
    ctx.translate(-SCENE_WIDTH / 2, -SCENE_HEIGHT / 2);
    drawFilmScene(ctx, scene.id, { time, progress });

    frame.scene = scene.id;
    frame.progress = progress;
    frame.drawn = true;
  }

  redrawLastFrame() {
    if (this.disposed || !this.supported || !this.lastFrame) return;
    const frame = this.lastFrame;
    const current = this.frames[this.activeSlot];
    this.renderFrame(current, frame.scene, frame.localTime, frame.initial);
    if (frame.transition.active) {
      const incoming = this.frames[1 - this.activeSlot];
      this.renderFrame(incoming, frame.nextScene, frame.nextLocalTime, false);
    }
  }

  start() {
    if (this.disposed || !this.supported) return this;
    this.activeSlot = 0;
    this.activeIndex = 0;
    this.preparedSlot = 1;
    this.frames[0].canvas.style.opacity = '1';
    this.frames[0].canvas.style.zIndex = '2';
    this.frames[1].canvas.style.opacity = '0';
    this.frames[1].canvas.style.zIndex = '1';
    const first = getFilmFrame(0, { initial: true });
    this.lastFrame = first;
    this.renderFrame(this.frames[0], first.scene, 0, true);
    this.onSceneChange(first.scene);
    this.frameHandle = requestFrame(this.tick.bind(this));
    return this;
  }

  tick(timestamp) {
    if (this.disposed) return;
    if (this.lastTimestamp === null) this.lastTimestamp = timestamp;
    const delta = Math.min(0.05, Math.max(0, (timestamp - this.lastTimestamp) / 1000));
    this.lastTimestamp = timestamp;
    if (!document.hidden) this.elapsed += delta;

    const frame = getFilmFrame(this.elapsed, { initial: this.elapsed < 0.001 });
    this.lastFrame = frame;

    if (frame.index !== this.activeIndex) {
      // The incoming canvas was drawn during the crossfade; promote it without a jump.
      this.activeSlot = this.preparedSlot;
      this.preparedSlot = 1 - this.activeSlot;
      this.activeIndex = frame.index;
      this.onSceneChange(frame.scene);
    }

    const current = this.frames[this.activeSlot];
    const incoming = this.frames[this.preparedSlot];
    this.renderFrame(current, frame.scene, frame.localTime, frame.initial);

    if (frame.transition.active) {
      this.renderFrame(incoming, frame.nextScene, frame.nextLocalTime, false);
      incoming.canvas.style.opacity = frame.transition.mix.toFixed(3);
      incoming.canvas.style.zIndex = '2';
      current.canvas.style.opacity = '1';
      current.canvas.style.zIndex = '1';
    } else {
      current.canvas.style.opacity = '1';
      current.canvas.style.zIndex = '2';
      incoming.canvas.style.opacity = '0';
      incoming.canvas.style.zIndex = '1';
    }

    this.frameHandle = requestFrame(this.tick.bind(this));
  }

  diagnostics() {
    return {
      elapsed: this.elapsed,
      activeScene: FILM_SCENES[this.activeIndex]?.id ?? null,
      preparedScene: this.lastFrame?.nextScene?.id ?? null,
      reducedMotion: this.reducedMotion,
      canvas: { width: this.width, height: this.height, dpr: this.dpr },
      frames: this.frames.map((frame) => ({
        scene: frame.scene,
        progress: Number(frame.progress.toFixed(3)),
        drawn: frame.drawn,
        opacity: Number(frame.canvas.style.opacity || 0),
        width: frame.canvas.width,
        height: frame.canvas.height,
      })),
      disposed: this.disposed,
    };
  }

  dispose() {
    if (this.disposed) return;
    this.disposed = true;
    if (this.frameHandle !== null) cancelFrame(this.frameHandle);
    this.media?.removeEventListener?.('change', this.onMotionChange);
    document.removeEventListener('visibilitychange', this.onVisibilityChange);
    window.removeEventListener('resize', this.onResize);
    for (const frame of this.frames) frame.canvas.remove();
    this.frames = [];
    this.lastFrame = null;
  }
}

export function startFilmCinematic(root, options) {
  const player = new FilmCinematicPlayer(root, options);
  player.start();
  return player;
}
