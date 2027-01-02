// Local reflection probe: a time-sliced cube capture around the player,
// filtered into the same roughness mip chain as the sky environment so
// materials can sample it with their own roughness.
import {
  CubeCamera,
  HalfFloatType,
  LinearFilter,
  PMREMGenerator,
  Vector3,
  WebGLCubeRenderTarget,
} from 'three';

export class LocalProbe {
  constructor(renderer, { size = 256, far = 220 } = {}) {
    this.renderer = renderer;
    this.size = size;
    this.far = far;
    this.capture = new WebGLCubeRenderTarget(size, {
      type: HalfFloatType,
      generateMipmaps: false,
      minFilter: LinearFilter,
    });
    this.camera = new CubeCamera(0.5, far, this.capture);
    this.pmrem = new PMREMGenerator(renderer);
    // Filtered maps are double buffered: one is sampled while the other is built.
    this.maps = [null, null];
    this.centres = [new Vector3(), new Vector3()];
    this.front = -1;
    this.pending = new Vector3();
    this.face = 0;
    this.completed = 0;
  }

  get ready() {
    return this.front >= 0;
  }

  get texture() {
    return this.ready ? this.maps[this.front].texture : null;
  }

  /** Capture point of the map currently in use. */
  get centre() {
    return this.ready ? this.centres[this.front] : null;
  }

  /**
   * Does one unit of work: renders the next cube face or, on the step after the
   * sixth, filters the capture and swaps it in (returns true then).
   */
  step(scene, centre) {
    if (this.face === 6) {
      this.filter();
      return true;
    }
    if (this.face === 0) this.pending.copy(centre);
    this.renderFace(scene, this.face);
    this.face += 1;
    return false;
  }

  /** Captures and filters a complete map at once (first use or after a jump). */
  captureAll(scene, centre) {
    this.pending.copy(centre);
    for (let face = 0; face < 6; face += 1) this.renderFace(scene, face);
    this.filter();
  }

  renderFace(scene, face) {
    const { renderer, camera } = this;
    if (camera.coordinateSystem !== renderer.coordinateSystem) {
      camera.coordinateSystem = renderer.coordinateSystem;
      camera.updateCoordinateSystem();
    }
    camera.position.copy(this.pending);
    camera.updateMatrixWorld();
    const previousTarget = renderer.getRenderTarget();
    const previousFace = renderer.getActiveCubeFace();
    const previousMip = renderer.getActiveMipmapLevel();
    try {
      renderer.setRenderTarget(this.capture, face);
      renderer.render(scene, camera.children[face]);
    } finally {
      renderer.setRenderTarget(previousTarget, previousFace, previousMip);
    }
  }

  filter() {
    const back = this.front === 0 ? 1 : 0;
    this.maps[back] = this.pmrem.fromCubemap(this.capture.texture, this.maps[back]);
    this.centres[back].copy(this.pending);
    this.front = back;
    this.face = 0;
    this.completed += 1;
  }

  /** Forgets the current map, e.g. after the WebGL context was restored. */
  invalidate() {
    this.front = -1;
    this.face = 0;
  }

  dispose() {
    this.capture.dispose();
    for (const map of this.maps) map?.dispose();
    this.maps = [null, null];
    this.pmrem.dispose();
    this.invalidate();
  }
}
