import * as THREE from 'three';
import { FILM_SCENES, getFilmFrame } from './filmTimeline.js';
import { buildFilmScene } from './filmScenes.js';
import { loadCybercabTemplate } from './scenes3d/cybercabAsset.js';
import { addBox, addSky, basic, disposeScene, faceHalos } from './scenes3d/kit.js';

export const FILM_REDUCED_FRAMES = Object.freeze({
  'cybercab-pickup': 0.72,
  'jewelry-getaway': 0.58,
  'park-ducks': 0.6,
  'casino-floor': 0.7,
});

const FILM_FPS = 24;
const MAX_PIXELS = 2_300_000;

const COMPOSITE_VERTEX = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = vec4(position.xy, 0.0, 1.0);
  }
`;

// Scene targets are linear HDR renders (no tone mapping inside render targets).
// The composite pass crossfades them, then applies ACES tone mapping and sRGB.
const COMPOSITE_FRAGMENT = /* glsl */ `
  uniform sampler2D tFrom;
  uniform sampler2D tTo;
  uniform float mixAmount;
  uniform float exposure;
  varying vec2 vUv;

  vec3 acesToneMapping(vec3 color) {
    const float a = 2.51;
    const float b = 0.03;
    const float c = 2.43;
    const float d = 0.59;
    const float e = 0.14;
    return clamp((color * (a * color + b)) / (color * (c * color + d) + e), 0.0, 1.0);
  }

  vec3 linearToSrgb(vec3 color) {
    vec3 low = color * 12.92;
    vec3 high = 1.055 * pow(max(color, vec3(0.0)), vec3(1.0 / 2.4)) - 0.055;
    return mix(high, low, step(color, vec3(0.0031308)));
  }

  void main() {
    vec3 from = texture2D(tFrom, vUv).rgb;
    vec3 to = texture2D(tTo, vUv).rgb;
    vec3 color = mix(from, to, clamp(mixAmount, 0.0, 1.0));
    color = acesToneMapping(max(color, vec3(0.0)) * exposure);
    color = linearToSrgb(color);
    float vignette = smoothstep(0.44, 0.95, distance(vUv, vec2(0.5)));
    color *= 1.0 - vignette * 0.2;
    gl_FragColor = vec4(color, 1.0);
  }
`;

function clamp01(value) {
  return Math.max(0, Math.min(1, Number.isFinite(value) ? value : 0));
}

function requestFrame(callback) {
  return globalThis.requestAnimationFrame
    ? globalThis.requestAnimationFrame(callback)
    : globalThis.setTimeout(() => callback(globalThis.performance?.now?.() ?? Date.now()), 1000 / FILM_FPS);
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

function countSceneObjects(root) {
  let meshes = 0;
  let lights = 0;
  root.traverse((object) => {
    if (object.isMesh || object.isLine || object.isPoints || object.isInstancedMesh) meshes += 1;
    if (object.isLight) lights += 1;
  });
  return { meshes, lights };
}

/**
 * Fullscreen, code-built 3D loading film.
 *
 * Four Three.js worlds are built from primitives in `scenes3d/` and rendered
 * live on a WebGL canvas. A shared timeline drives the scene cuts, the 1.5 s
 * crossfades and the camera drift. Scenes render into linear HDR targets; a
 * composite pass crossfades outgoing and incoming scenes, applies ACES tone
 * mapping and converts to sRGB. No images, videos, fonts or audio are loaded.
 */
export class FilmCinematicPlayer {
  constructor(root, { onSceneChange = () => {}, onError = () => {} } = {}) {
    if (!root) throw new Error('The cinematic container is missing.');
    this.root = root;
    this.onSceneChange = onSceneChange;
    this.onError = onError;
    this.elapsed = 0;
    this.lastTimestamp = null;
    this.accumulator = 0;
    this.lastFrame = null;
    this.activeIndex = -1;
    this.frameHandle = null;
    this.disposed = false;
    this.started = false;
    this.supported = true;
    this.width = 1920;
    this.height = 1080;
    this.dpr = 1;
    this.pixelWidth = 1920;
    this.pixelHeight = 1080;
    this.reducedMotion = prefersReducedMotion();
    this.sceneCache = new Map();
    this.lastStats = { drawCalls: 0, triangles: 0 };
    this.assetStatus = 'loading';
    this.cybercabTemplate = null;
    this.environment = null;
    this.environmentTarget = null;

    this.onVisibilityChange = () => {
      this.lastTimestamp = null;
      this.accumulator = 0;
      if (!document.hidden && this.started && !this.disposed) this.drawCurrentFrame();
    };
    this.onResize = () => {
      this.resize();
      if (this.started && !this.disposed) this.drawCurrentFrame();
    };
    this.onMotionChange = (event) => {
      this.reducedMotion = Boolean(event.matches);
      if (this.started && !this.disposed) this.drawCurrentFrame();
    };
    this.onContextLost = (event) => {
      event.preventDefault();
      if (this.disposed || !this.supported) return;
      this.supported = false;
      if (this.frameHandle !== null) cancelFrame(this.frameHandle);
      this.frameHandle = null;
      this.onError(new Error('The 3D film lost its WebGL context.'));
    };

    const canvas = document.createElement('canvas');
    canvas.className = 'cinematic-canvas';
    canvas.setAttribute('aria-hidden', 'true');
    canvas.style.opacity = '1';
    canvas.style.zIndex = '2';

    let renderer;
    try {
      renderer = new THREE.WebGLRenderer({
        canvas,
        antialias: false,
        alpha: false,
        stencil: false,
        depth: true,
        powerPreference: 'high-performance',
      });
    } catch (error) {
      this.supported = false;
      this.onError(new Error('WebGL is unavailable for the 3D loading film.'));
      return;
    }
    if (!renderer.getContext()) {
      this.supported = false;
      this.onError(new Error('WebGL is unavailable for the 3D loading film.'));
      return;
    }

    this.canvas = canvas;
    this.renderer = renderer;
    this.root.appendChild(canvas);
    this.root.dataset.filmEngine = 'webgl-3d';
    canvas.addEventListener('webglcontextlost', this.onContextLost, false);

    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.NoToneMapping;
    this.renderer.setClearColor(0x04090f, 1);
    this.renderer.autoClear = true;

    const canUseHalfFloat = this.renderer.extensions.has('EXT_color_buffer_float')
      || this.renderer.extensions.has('EXT_color_buffer_half_float');
    this.useHalfFloat = canUseHalfFloat;
    this.renderTargetSamples = 2;

    this.targetFrom = this.createTarget(1, 1);
    this.targetTo = this.createTarget(1, 1);

    this.compositeScene = new THREE.Scene();
    this.compositeCamera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
    this.compositeMaterial = new THREE.ShaderMaterial({
      uniforms: {
        tFrom: { value: this.targetFrom.texture },
        tTo: { value: this.targetFrom.texture },
        mixAmount: { value: 0 },
        exposure: { value: 1.12 },
      },
      vertexShader: COMPOSITE_VERTEX,
      fragmentShader: COMPOSITE_FRAGMENT,
      depthTest: false,
      depthWrite: false,
      toneMapped: false,
    });
    this.compositeGeometry = new THREE.PlaneGeometry(2, 2);
    const quad = new THREE.Mesh(this.compositeGeometry, this.compositeMaterial);
    quad.frustumCulled = false;
    this.compositeScene.add(quad);
    this.createEnvironment();

    this.media = motionQuery();
    this.media?.addEventListener?.('change', this.onMotionChange);
    document.addEventListener('visibilitychange', this.onVisibilityChange);
    window.addEventListener('resize', this.onResize);
    this.resize();
  }

  createEnvironment() {
    // Small code-built studio with warm windows, teal neon and a soft sky panel.
    // Reflected by the gold Cybercab paint and glass; no image or HDR asset is used.
    try {
      const envScene = new THREE.Scene();
      addSky(envScene, { top: 0x0e3240, horizon: 0xffb06a, bottom: 0x061018, radius: 30 });
      const panel = (color, width, height, depth, position, gain) => {
        const material = new THREE.MeshBasicMaterial({ color: new THREE.Color(color).multiplyScalar(gain) });
        addBox(envScene, width, height, depth, material, position);
      };
      addBox(envScene, 40, 0.2, 40, basic(0x08131a), [0, -2.2, 0]);
      panel(0xffb06a, 0.3, 5.5, 12, [-8, 2.2, 0], 1.8);
      panel(0x4fd8e0, 0.3, 6, 12, [8, 3, 1], 1.2);
      panel(0xfff3dc, 14, 0.3, 9, [0, 9, -1], 1.5);
      panel(0xff7fae, 5, 1.4, 0.3, [2.5, 3.4, 8], 1.3);
      panel(0xffd08a, 9, 3.6, 0.3, [0, 2.4, -9], 1.4);
      const pmrem = new THREE.PMREMGenerator(this.renderer);
      const target = pmrem.fromScene(envScene, 0.035, 0.1, 100);
      pmrem.dispose();
      disposeScene(envScene);
      this.environmentTarget = target;
      this.environment = target.texture;
    } catch {
      this.environment = null;
    }
  }

  /** Give only the in-game Cybercab materials the studio reflections. */
  applyEnvironment(scene) {
    if (!this.environment || !scene) return;
    scene.traverse((object) => {
      if (!object.isMesh) return;
      const list = Array.isArray(object.material) ? object.material : [object.material];
      for (const material of list) {
        if (!material?.userData?.filmEnvironment || material.envMap === this.environment) continue;
        material.envMap = this.environment;
        if (material.name === 'M_Cybercab_GoldPaint') material.envMapIntensity = 1.3;
        else if (material.name === 'M_Cybercab_Glass') material.envMapIntensity = 1.05;
        else material.envMapIntensity = 0.7;
        material.needsUpdate = true;
      }
    });
  }

  loadCybercab() {
    this.assetStatus = 'loading';
    loadCybercabTemplate()
      .then((template) => {
        if (this.disposed) return;
        this.cybercabTemplate = template;
        for (const entry of this.sceneCache.values()) {
          if (entry.attachCybercab) entry.attachCybercab(template);
          this.applyEnvironment(entry.scene);
        }
        this.assetStatus = 'in-game-cybercab';
        if (this.started && !this.disposed) this.drawCurrentFrame();
      })
      .catch((error) => {
        if (this.disposed) return;
        this.assetStatus = 'fallback';
        console.warn('Cybercab model unavailable for the loading film; using the code-built stand-in.', error);
      });
  }

  createTarget(width, height) {
    const target = new THREE.WebGLRenderTarget(width, height, {
      minFilter: THREE.LinearFilter,
      magFilter: THREE.LinearFilter,
      depthBuffer: true,
      stencilBuffer: false,
      type: this.useHalfFloat ? THREE.HalfFloatType : THREE.UnsignedByteType,
      samples: this.renderTargetSamples,
    });
    target.texture.colorSpace = THREE.NoColorSpace;
    return target;
  }

  resize() {
    if (!this.supported) return;
    const rect = this.root.getBoundingClientRect?.();
    const width = Math.max(320, Math.round(rect?.width || globalThis.innerWidth || 1920));
    const height = Math.max(240, Math.round(rect?.height || globalThis.innerHeight || 1080));
    let dpr = Math.min(globalThis.devicePixelRatio || 1, 1.5);
    const pixels = width * height * dpr * dpr;
    if (pixels > MAX_PIXELS) dpr = Math.sqrt(MAX_PIXELS / (width * height));
    this.width = width;
    this.height = height;
    this.dpr = dpr;
    this.pixelWidth = Math.max(1, Math.round(width * dpr));
    this.pixelHeight = Math.max(1, Math.round(height * dpr));
    this.canvas.style.opacity = '1';
    this.renderer.setPixelRatio(1);
    this.renderer.setSize(this.pixelWidth, this.pixelHeight, false);
    this.targetFrom.setSize(this.pixelWidth, this.pixelHeight);
    this.targetTo.setSize(this.pixelWidth, this.pixelHeight);
  }

  getScene(sceneId) {
    if (this.sceneCache.has(sceneId)) return this.sceneCache.get(sceneId);
    const built = buildFilmScene(sceneId);
    const entry = {
      id: sceneId,
      scene: built.scene,
      camera: built.camera,
      update: built.update,
      attachCybercab: typeof built.attachCybercab === 'function' ? built.attachCybercab : null,
      hasInGameCybercab: typeof built.hasInGameCybercab === 'function' ? built.hasInGameCybercab : null,
      stats: { meshes: 0, lights: 0 },
    };
    if (this.cybercabTemplate && entry.attachCybercab) entry.attachCybercab(this.cybercabTemplate);
    this.applyEnvironment(built.scene);
    entry.stats = countSceneObjects(built.scene);
    this.sceneCache.set(sceneId, entry);
    return entry;
  }

  sceneState(scene, localTime) {
    let progress = clamp01(localTime / scene.duration);
    let time = Math.max(0, localTime);
    if (this.reducedMotion) {
      progress = FILM_REDUCED_FRAMES[scene.id] ?? 0.6;
      time = progress * scene.duration;
    }
    return { time, progress };
  }

  drawCurrentFrame() {
    if (this.disposed || !this.supported) return;
    const frame = getFilmFrame(this.elapsed, { initial: this.elapsed < 0.001 });
    this.lastFrame = frame;
    if (frame.index !== this.activeIndex) {
      this.activeIndex = frame.index;
      this.onSceneChange(frame.scene);
    }
    const aspect = this.width / this.height;
    const current = this.getScene(frame.scene.id);
    const currentState = this.sceneState(frame.scene, frame.localTime);
    current.update({ ...currentState, aspect, reducedMotion: this.reducedMotion });
    faceHalos(current.scene, current.camera);

    this.renderer.setRenderTarget(this.targetFrom);
    this.renderer.clear();
    this.renderer.render(current.scene, current.camera);
    let drawCalls = this.renderer.info.render.calls;
    let triangles = this.renderer.info.render.triangles;

    let incoming = null;
    let incomingState = null;
    let mix = 0;
    if (frame.transition.active) {
      incoming = this.getScene(frame.nextScene.id);
      incomingState = this.sceneState(frame.nextScene, frame.nextLocalTime);
      incoming.update({ ...incomingState, aspect, reducedMotion: this.reducedMotion });
      faceHalos(incoming.scene, incoming.camera);
      this.renderer.setRenderTarget(this.targetTo);
      this.renderer.clear();
      this.renderer.render(incoming.scene, incoming.camera);
      drawCalls += this.renderer.info.render.calls;
      triangles += this.renderer.info.render.triangles;
      mix = frame.transition.mix;
    }

    this.compositeMaterial.uniforms.tFrom.value = this.targetFrom.texture;
    this.compositeMaterial.uniforms.tTo.value = incoming ? this.targetTo.texture : this.targetFrom.texture;
    this.compositeMaterial.uniforms.mixAmount.value = mix;
    this.renderer.setRenderTarget(null);
    this.renderer.render(this.compositeScene, this.compositeCamera);
    this.lastStats = { drawCalls, triangles };
    this.currentState = { scene: frame.scene.id, ...currentState, incoming: incoming ? { scene: incoming.id, ...incomingState } : null, mix };
  }

  start() {
    if (this.disposed || !this.supported) return this;
    this.started = true;
    this.elapsed = 0;
    this.activeIndex = -1;
    this.lastTimestamp = null;
    this.accumulator = 0;
    this.drawCurrentFrame();
    this.loadCybercab();
    this.frameHandle = requestFrame(this.tick.bind(this));
    return this;
  }

  tick(timestamp) {
    if (this.disposed) return;
    this.frameHandle = requestFrame(this.tick.bind(this));
    if (!this.started) return;
    if (this.lastTimestamp === null) {
      this.lastTimestamp = timestamp;
      return;
    }
    const delta = Math.min(0.25, Math.max(0, (timestamp - this.lastTimestamp) / 1000));
    this.lastTimestamp = timestamp;
    if (document.hidden) return;
    this.accumulator += delta;
    if (this.accumulator < 1 / FILM_FPS) return;
    this.elapsed += this.accumulator;
    this.accumulator = 0;
    this.drawCurrentFrame();
  }

  diagnostics() {
    const canvas = this.canvas;
    return {
      engine: this.supported ? 'webgl-3d' : 'unavailable',
      elapsed: this.elapsed,
      activeScene: FILM_SCENES[this.activeIndex]?.id ?? null,
      preparedScene: this.lastFrame?.nextScene?.id ?? null,
      reducedMotion: this.reducedMotion,
      canvas: {
        width: this.width,
        height: this.height,
        dpr: Number(this.dpr.toFixed(3)),
        pixelWidth: this.pixelWidth,
        pixelHeight: this.pixelHeight,
      },
      canvasFound: Boolean(canvas),
      webgl: this.supported,
      halfFloat: this.useHalfFloat ?? false,
      renderTargetSamples: this.renderTargetSamples ?? 0,
      drawCalls: this.lastStats.drawCalls,
      triangles: this.lastStats.triangles,
      current: this.currentState ?? null,
      scenes: [...this.sceneCache.values()].map((entry) => ({
        id: entry.id,
        meshes: entry.stats.meshes,
        lights: entry.stats.lights,
        cybercab: entry.hasInGameCybercab?.() ? 'in-game-cybercab' : 'primitive',
      })),
      assets: { cybercab: this.assetStatus },
      disposed: this.disposed,
    };
  }

  dispose() {
    if (this.disposed) return;
    this.disposed = true;
    this.started = false;
    if (this.frameHandle !== null) cancelFrame(this.frameHandle);
    this.frameHandle = null;
    this.media?.removeEventListener?.('change', this.onMotionChange);
    document.removeEventListener('visibilitychange', this.onVisibilityChange);
    window.removeEventListener('resize', this.onResize);
    if (this.canvas) {
      this.canvas.removeEventListener('webglcontextlost', this.onContextLost);
      this.canvas.remove();
    }
    for (const entry of this.sceneCache.values()) disposeScene(entry.scene);
    this.sceneCache.clear();
    if (this.compositeGeometry) this.compositeGeometry.dispose();
    if (this.compositeMaterial) this.compositeMaterial.dispose();
    if (this.targetFrom) this.targetFrom.dispose();
    if (this.targetTo) this.targetTo.dispose();
    if (this.environmentTarget) this.environmentTarget.dispose();
    this.environmentTarget = null;
    this.environment = null;
    this.cybercabTemplate = null;
    if (this.renderer) {
      this.renderer.dispose();
      try {
        this.renderer.forceContextLoss();
      } catch {
        // Context may already be gone; disposal is complete either way.
      }
    }
    this.lastFrame = null;
    this.currentState = null;
    this.canvas = null;
    this.renderer = null;
    delete this.root?.dataset?.filmEngine;
  }
}

export function startFilmCinematic(root, options) {
  const player = new FilmCinematicPlayer(root, options);
  player.start();
  return player;
}
