// Reflection system: decides each frame which reflection techniques are needed
// and keeps their GPU resources in step with the graphics quality.
//
// - Sky environment (existing, DayNightSky): the fallback everywhere.
// - Local probe: nearby buildings, vehicles and trees on glossy materials.
// - Planar mirrors: the wet street at road level and the open sea.
// - Screen-space trace: wet ground away from the mirror plane (high quality).
import { Vector3 } from 'three';
import { SEA_LEVEL, isCameraCut, planReflections, presetFor, roadMirrorHeight, seaInView } from './config.js';
import { HistoryPass, cameraPose } from './history.js';
import { createMaterialAdopter } from './materials.js';
import { PlanarMirror } from './planar.js';
import { LocalProbe } from './probe.js';
import { createReflectionUniforms } from './shaders.js';

const ADOPT_INTERVAL = 30; // frames between searches for new reflective materials
const PROBE_HEIGHT = 1.4; // capture point above the focus position
const PROBE_JUMP = 25; // metres; a larger move recaptures all faces at once

/**
 * Cascaded shadows choose a cascade by view depth and are fitted to the main
 * camera, which is meaningless for the probe's cube faces. While the probe
 * renders, let every depth use the widest cascade. Returns the undo function.
 */
function useWidestCascade(sun) {
  const cascades = sun?.shadow?._cascadeData;
  if (!cascades) return () => {};
  let widest = null;
  for (const cascade of cascades) {
    // Unused slots start at an unreachable depth.
    if (cascade.x < 1e8 && (!widest || cascade.y > widest.y)) widest = cascade;
  }
  if (!widest) return () => {};
  const saved = cascades.map((cascade) => cascade.clone());
  for (const cascade of cascades) cascade.set(1e9, 1e9, 1e9, 0);
  widest.set(0, 1e6, 9e5, 0);
  return () => cascades.forEach((cascade, n) => cascade.copy(saved[n]));
}

export class ReflectionSystem {
  /**
   * `renderer` is the game's renderer wrapper (`gl`, `composer`, `quality`,
   * `camera`). `sky`, `weather`, `ocean` and `ground` are optional collaborators.
   */
  constructor({ renderer, scene, sky = null, weather = null, ocean = null, ground = null, isWater = () => false }) {
    this.renderer = renderer;
    this.scene = scene;
    this.sky = sky;
    this.weather = weather;
    this.ocean = ocean;
    this.ground = ground;
    this.isWater = isWater;
    this.uniforms = createReflectionUniforms();
    this.adopter = createMaterialAdopter(this.uniforms);
    this.quality = null;
    this.preset = presetFor(null);
    this.probe = null;
    this.history = null;
    this.composer = null;
    this.seaMirror = null;
    this.frame = 0;
    this.needsAdopt = true;
    this.plan = null;
    this.focus = new Vector3();
    this.viewDirection = new Vector3();
    renderer.gl?.domElement?.addEventListener?.('webglcontextrestored', () => this.reset());
  }

  /** Keep a material out of probe adoption (its shader already includes it). */
  exclude(material) {
    this.adopter.exclude(material);
  }

  /** Allocates or frees resources for a graphics quality level. */
  configure(quality) {
    this.quality = quality;
    const preset = (this.preset = presetFor(quality));

    const probeMatches = this.probe && this.probe.size === preset.probeSize && this.probe.far === preset.probeFar;
    if (!preset.probe || !probeMatches) {
      this.probe?.dispose();
      this.probe = preset.probe
        ? new LocalProbe(this.renderer.gl, { size: preset.probeSize, far: preset.probeFar })
        : null;
      this.uniforms.uBsProbe.value = null;
    }

    if (preset.seaMirror) {
      this.seaMirror ??= new PlanarMirror(SEA_LEVEL);
      this.seaMirror.scale = preset.seaMirrorScale;
    } else if (this.seaMirror) {
      this.seaMirror.dispose();
      this.seaMirror = null;
      const water = this.ocean?.material.uniforms;
      if (water?.uSeaMirror) water.uSeaMirror.value = null;
    }

    const roadMirror = this.weather?.plane;
    if (roadMirror) {
      if (preset.roadMirror) roadMirror.scale = preset.mirrorScale;
      else roadMirror.dispose(); // three.js reallocates it if it is used again
    }

    if (!preset.ssr) this.releaseHistory();
    this.uniforms.uBsSsrSteps.value = preset.ssrSteps ?? 0;
    this.needsAdopt = preset.probe;
    this.disableScreenUniforms();
  }

  /** Inserts the history pass into the current composer (high quality only). */
  syncHistory(wet) {
    const composer = this.renderer.composer;
    if (!this.preset.ssr || !composer) {
      this.releaseHistory();
      return;
    }
    this.history ??= new HistoryPass(this.renderer.camera, this.uniforms);
    if (composer !== this.composer) {
      this.composer?.removePass(this.history);
      composer.insertPass(this.history, 1); // right after the scene render
      this.composer = composer;
      this.history.invalidate();
    }
    // Only wet ground traces the history, so dry weather skips the copy.
    this.history.enabled = wet >= 0.02;
    if (!this.history.enabled) this.history.invalidate();
  }

  releaseHistory() {
    if (!this.history) return;
    this.composer?.removePass(this.history);
    this.history.dispose();
    this.history = null;
    this.composer = null;
    this.uniforms.uBsHistory.value = null;
  }

  disableScreenUniforms() {
    this.uniforms.uBsProbeOn.value = 0;
    this.uniforms.uBsSsrOn.value = 0;
    const water = this.ocean?.material.uniforms;
    if (water?.uSeaMirrorAmount) water.uSeaMirrorAmount.value = 0;
  }

  /**
   * Call just before the main render. Updates the probe and mirrors and turns
   * on the lookups that are valid for this view.
   */
  beforeRender(camera, { focus, hidden = [], wet = 0, rain = 0 } = {}) {
    if (this.renderer.quality !== this.quality) this.configure(this.renderer.quality);
    const { preset, scene } = this;
    this.frame += 1;
    this.disableScreenUniforms();
    if (focus) this.focus.copy(focus);
    this.syncHistory(wet);

    if (preset.probe && (this.needsAdopt || this.frame % ADOPT_INTERVAL === 0)) {
      this.adopter.adopt(scene);
      this.needsAdopt = false;
    }

    camera.updateMatrixWorld();
    if (this.history?.valid && isCameraCut(this.history.pose, cameraPose(camera))) this.history.invalidate();

    camera.getWorldDirection(this.viewDirection);
    const plan = (this.plan = planReflections({
      quality: this.quality,
      wet,
      rain,
      cameraY: camera.position.y,
      focusY: this.focus.y,
      roadY: roadMirrorHeight(this.ground, this.focus.x, this.focus.z),
      seaVisible:
        preset.seaMirror && seaInView(camera.position.toArray(), this.viewDirection.toArray(), this.isWater),
      hasHistory: !!this.history?.valid,
    }));

    this.uniforms.uBsMirrorY.value = plan.roadY;
    if (this.weather?.plane) this.weather.plane.height = plan.roadY;

    // The first frame has no shadow maps yet, so capture from the second on.
    const captureProbe = plan.probe && this.frame >= 2;
    if (captureProbe || plan.seaMirror || plan.roadMirror) {
      // One matrix update serves all of the extra renders.
      scene.updateMatrixWorld();
      const autoUpdate = scene.matrixWorldAutoUpdate;
      scene.matrixWorldAutoUpdate = false;
      try {
        if (captureProbe) this.captureProbe(hidden);
        this.renderMirrors(camera, plan);
      } finally {
        scene.matrixWorldAutoUpdate = autoUpdate;
      }
    } else {
      this.weather?.done();
    }

    this.uniforms.uBsProbeOn.value = this.probe?.ready ? 1 : 0;
    this.uniforms.uBsSsrOn.value = plan.ssr && this.history?.valid ? 1 : 0;
  }

  /**
   * Applies the material patches up front, so the loading-time shader warm-up
   * compiles the variants that play will actually use.
   */
  prepare() {
    if (this.renderer.quality !== this.quality) this.configure(this.renderer.quality);
    if (!this.preset.probe) return;
    this.adopter.adopt(this.scene);
    this.needsAdopt = false;
  }

  captureProbe(hidden) {
    const { probe, preset, scene, uniforms } = this;
    const centre = new Vector3(this.focus.x, this.focus.y + PROBE_HEIGHT, this.focus.z);
    const jumped = !probe.ready || centre.distanceTo(probe.centre) > PROBE_JUMP;
    if (!jumped && this.frame % preset.probeInterval !== 0) return;

    const shadowMap = this.renderer.gl.shadowMap;
    const shadowUpdate = shadowMap.autoUpdate;
    const drops = this.weather?.drops;
    const splashes = this.weather?.precipitation?.splashes;
    const skipped = [...hidden, drops, splashes].filter(Boolean);
    const visibility = skipped.map((object) => object.visible);
    const dome = this.sky?.dome;
    const domeVisible = dome?.visible;
    const { background, backgroundIntensity } = scene;
    const mirrorOn = this.weather?.uniforms.uMirror.value;

    shadowMap.autoUpdate = false;
    for (const object of skipped) object.visible = false;
    if (this.weather) this.weather.uniforms.uMirror.value = 0;
    // Behind the probe, draw the sky environment itself at the strength the
    // materials use it, so probe and sky agree where they blend.
    if (scene.environment) {
      scene.background = scene.environment;
      scene.backgroundIntensity = scene.environmentIntensity;
      if (dome) dome.visible = false;
    }
    const restoreShadows = useWidestCascade(this.sky?.sun);
    try {
      if (jumped) probe.captureAll(scene, centre);
      else probe.step(scene, centre);
    } finally {
      restoreShadows();
      shadowMap.autoUpdate = shadowUpdate;
      skipped.forEach((object, i) => {
        object.visible = visibility[i];
      });
      scene.background = background;
      scene.backgroundIntensity = backgroundIntensity;
      if (dome) dome.visible = domeVisible;
      if (this.weather) this.weather.uniforms.uMirror.value = mirrorOn;
    }

    if (probe.ready) {
      uniforms.uBsProbe.value = probe.texture;
      uniforms.uBsProbeSphere.value.set(probe.centre.x, probe.centre.y, probe.centre.z, preset.probeRadius);
    }
  }

  renderMirrors(camera, plan) {
    const gl = this.renderer.gl;
    const water = this.ocean?.material.uniforms;
    // Mirrors sample the probe of the finished frames, never screen-space data.
    this.uniforms.uBsProbeOn.value = this.probe?.ready ? 1 : 0;

    let seaAmount = 0;
    if (plan.seaMirror && this.seaMirror && water?.uSeaMirror) {
      if (this.weather) this.weather.uniforms.uMirror.value = 0;
      const hidden = [this.ocean.mesh, this.weather?.drops].filter(Boolean);
      if (this.seaMirror.render(gl, this.scene, camera, hidden)) {
        water.uSeaMirror.value = this.seaMirror.target.texture;
        water.uSeaMirrorMatrix.value.copy(this.seaMirror.matrix);
        seaAmount = plan.seaStrength;
      }
    }

    // The road mirror also shows the sea; it may not reuse the sea's image.
    if (plan.roadMirror) this.weather?.reflect(gl, this.scene, camera);
    else this.weather?.done();

    if (water?.uSeaMirrorAmount) water.uSeaMirrorAmount.value = seaAmount;
  }

  /** Call right after the main render, before other views render the scene. */
  afterRender() {
    this.disableScreenUniforms();
    this.weather?.done();
  }

  /** Discards captured data, e.g. after the WebGL context was restored. */
  reset() {
    this.history?.invalidate();
    this.probe?.invalidate();
    this.disableScreenUniforms();
  }

  diagnostics() {
    const { probe, history, seaMirror } = this;
    return {
      quality: this.quality,
      plan: this.plan && {
        probe: this.plan.probe,
        roadMirror: this.plan.roadMirror,
        seaMirror: this.plan.seaMirror,
        roadY: this.plan.roadY,
        seaStrength: this.plan.seaStrength,
        ssr: this.plan.ssr,
      },
      probe: probe && {
        ready: probe.ready,
        size: probe.size,
        captures: probe.completed,
        centre: probe.ready ? probe.centre.toArray() : null,
      },
      history: history && {
        attached: !!this.composer,
        valid: history.valid,
        width: history.target.width,
        height: history.target.height,
      },
      seaMirror: seaMirror && {
        width: seaMirror.target.width,
        height: seaMirror.target.height,
        renders: seaMirror.renders,
      },
      roadMirrorRenders: this.weather?.plane?.renders ?? 0,
      adoptedMaterials: this.adopter.count,
    };
  }

  dispose() {
    this.releaseHistory();
    this.probe?.dispose();
    this.probe = null;
    this.seaMirror?.dispose();
    this.seaMirror = null;
    this.quality = null;
    this.uniforms.uBsProbe.value = null;
    this.disableScreenUniforms();
  }
}
