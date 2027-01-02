import { CINEMATIC_SCENES, getCinematicFrame } from './cinematicTimeline.js';

function requestFrame(callback) {
  return globalThis.requestAnimationFrame
    ? globalThis.requestAnimationFrame(callback)
    : globalThis.setTimeout(() => callback(globalThis.performance?.now?.() ?? Date.now()), 16);
}

function cancelFrame(handle) {
  if (globalThis.cancelAnimationFrame) globalThis.cancelAnimationFrame(handle);
  else globalThis.clearTimeout(handle);
}

export class VideoCinematicPlayer {
  constructor(root, { onSceneChange = () => {}, onError = () => {} } = {}) {
    if (!root) throw new Error('The cinematic container is missing.');
    this.root = root;
    this.onSceneChange = onSceneChange;
    this.onError = onError;
    this.videos = [this.createVideo(), this.createVideo()];
    this.elapsed = 0;
    this.lastTimestamp = null;
    this.activeIndex = -1;
    this.activeSlot = 0;
    this.preparedIndex = -1;
    this.preparedSlot = 1;
    this.frameHandle = null;
    this.disposed = false;
    this.onVisibilityChange = () => {
      this.lastTimestamp = null;
      if (document.hidden) {
        this.videos.forEach((video) => video.pause());
      } else {
        const frame = getCinematicFrame(this.elapsed, { initial: this.elapsed < 0.001 });
        this.syncAndPlay(this.videos[this.activeSlot], frame.localTime);
        if (frame.transition.active) {
          this.syncAndPlay(this.videos[1 - this.activeSlot], frame.nextLocalTime);
        }
      }
    };
    document.addEventListener('visibilitychange', this.onVisibilityChange);
  }

  createVideo() {
    const video = document.createElement('video');
    video.className = 'cinematic-video';
    video.muted = true;
    video.defaultMuted = true;
    video.autoplay = true;
    video.loop = true;
    video.playsInline = true;
    video.preload = 'metadata';
    video.disablePictureInPicture = true;
    video.setAttribute('aria-hidden', 'true');
    video.setAttribute('playsinline', '');
    video.addEventListener('error', () => {
      const scene = CINEMATIC_SCENES.find((item) => item.id === video.dataset.sceneId);
      this.onError(new Error(`The cinematic scene could not be decoded: ${scene?.name ?? 'unknown scene'}.`));
    });
    this.root.appendChild(video);
    return video;
  }

  loadScene(video, index) {
    const scene = CINEMATIC_SCENES[index];
    if (!scene || video.dataset.sceneId === scene.id) return;
    video.pause();
    video.removeAttribute('src');
    video.replaceChildren();
    video.dataset.sceneId = scene.id;
    video.dataset.started = 'false';
    video.dataset.playRequested = 'false';
    video.dataset.failed = 'false';
    video.poster = scene.media.poster;

    // WebM is smaller in modern browsers; H.264 MP4 remains the compatibility fallback.
    const webm = document.createElement('source');
    webm.src = scene.media.webm;
    webm.type = 'video/webm';
    const mp4 = document.createElement('source');
    mp4.src = scene.media.mp4;
    mp4.type = 'video/mp4';
    video.append(webm, mp4);
    video.load();
  }

  prepare(index) {
    this.preparedSlot = 1 - this.activeSlot;
    this.preparedIndex = index;
    this.loadScene(this.videos[this.preparedSlot], index);
  }

  play(video) {
    if (!video || video.dataset.started === 'true' || video.dataset.playRequested === 'true' || video.dataset.failed === 'true') return;
    video.dataset.playRequested = 'true';
    video.muted = true;
    const result = video.play();
    if (result && typeof result.then === 'function') {
      result.then(() => {
        video.dataset.started = 'true';
        video.dataset.playRequested = 'false';
      }).catch((error) => {
        video.dataset.playRequested = 'false';
        video.dataset.failed = 'true';
        this.onError(error instanceof Error ? error : new Error(String(error)));
      });
    } else {
      video.dataset.started = 'true';
      video.dataset.playRequested = 'false';
    }
  }

  syncAndPlay(video, targetTime) {
    if (!video) return;
    this.play(video);
    if (video.readyState >= HTMLMediaElement.HAVE_CURRENT_DATA &&
        Number.isFinite(targetTime) && Math.abs(video.currentTime - targetTime) > 0.8) {
      try {
        video.currentTime = targetTime;
      } catch {
        // The browser may still be switching source data; the next frame retries.
      }
    }
  }

  start() {
    if (this.disposed) return this;
    this.loadScene(this.videos[0], 0);
    this.prepare(1);
    this.syncAndPlay(this.videos[0], 0);
    this.frameHandle = requestFrame(this.tick.bind(this));
    return this;
  }

  tick(timestamp) {
    if (this.disposed) return;
    if (this.lastTimestamp === null) this.lastTimestamp = timestamp;
    const delta = Math.min(0.05, Math.max(0, (timestamp - this.lastTimestamp) / 1000));
    this.lastTimestamp = timestamp;
    if (!document.hidden) this.elapsed += delta;

    const frame = getCinematicFrame(this.elapsed, { initial: this.elapsed < 0.001 });
    if (frame.index !== this.activeIndex) {
      if (this.activeIndex >= 0 && this.preparedIndex === frame.index) {
        this.activeSlot = this.preparedSlot;
      } else if (this.activeIndex >= 0) {
        this.activeSlot = 1 - this.activeSlot;
        this.loadScene(this.videos[this.activeSlot], frame.index);
      }
      this.activeIndex = frame.index;
      this.preparedIndex = -1;
      this.onSceneChange(frame.scene);
    }

    const current = this.videos[this.activeSlot];
    const incomingSlot = 1 - this.activeSlot;
    const incoming = this.videos[incomingSlot];

    if (frame.transition.active) {
      if (this.preparedIndex !== frame.nextIndex) this.prepare(frame.nextIndex);
      const next = this.videos[this.preparedSlot];
      this.syncAndPlay(current, frame.localTime);
      this.syncAndPlay(next, frame.nextLocalTime);
      current.style.opacity = String(1 - frame.transition.mix);
      next.style.opacity = String(frame.transition.mix);
      current.style.zIndex = '1';
      next.style.zIndex = '2';
    } else {
      this.syncAndPlay(current, frame.localTime);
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
      activeScene: CINEMATIC_SCENES[this.activeIndex]?.id ?? null,
      preparedScene: CINEMATIC_SCENES[this.preparedIndex]?.id ?? null,
      frames: this.videos.map((video) => ({
        scene: video.dataset.sceneId ?? null,
        readyState: video.readyState,
        currentTime: video.currentTime,
      })),
      disposed: this.disposed,
    };
  }

  dispose() {
    if (this.disposed) return;
    this.disposed = true;
    if (this.frameHandle !== null) cancelFrame(this.frameHandle);
    document.removeEventListener('visibilitychange', this.onVisibilityChange);
    for (const video of this.videos) {
      video.pause();
      video.removeAttribute('src');
      video.replaceChildren();
      video.load();
      video.remove();
    }
  }
}

export function startVideoCinematic(root, options) {
  const player = new VideoCinematicPlayer(root, options);
  player.start();
  return player;
}
