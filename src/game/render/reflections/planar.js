// A planar mirror for a horizontal surface (the wet street or the sea). It
// renders the scene from the mirrored camera, clipped at the plane, into a
// mipmapped HDR target so shaders can soften the image by roughness.
import {
  HalfFloatType,
  LinearMipmapLinearFilter,
  Matrix4,
  PerspectiveCamera,
  Plane,
  Vector2,
  Vector3,
  Vector4,
  WebGLRenderTarget,
} from 'three';
import { cullForMirror } from './mirrorCulling.js';

const UP = new Vector3(0, 1, 0);

export class PlanarMirror {
  constructor(height, { scale = 0.5 } = {}) {
    this.height = height;
    this.scale = scale;
    this.target = new WebGLRenderTarget(1, 1, {
      type: HalfFloatType,
      minFilter: LinearMipmapLinearFilter,
      generateMipmaps: true,
    });
    this.camera = new PerspectiveCamera();
    /** Maps a world position to mirror texture coordinates (after the w divide). */
    this.matrix = new Matrix4();
    this.renders = 0;
  }

  /**
   * Renders the reflected view. `hidden` objects are skipped. Returns false when
   * the camera is below the plane, where a mirror would be meaningless.
   */
  render(renderer, scene, viewCamera, hidden = []) {
    viewCamera.updateMatrixWorld();
    const eye = new Vector3().setFromMatrixPosition(viewCamera.matrixWorld);
    if (eye.y <= this.height) return false;

    const size = renderer.getDrawingBufferSize(new Vector2());
    const width = Math.max(1, Math.floor(size.x * this.scale));
    const height = Math.max(1, Math.floor(size.y * this.scale));
    if (this.target.width !== width || this.target.height !== height) this.target.setSize(width, height);

    // Mirror the camera across the plane.
    const rotation = new Matrix4().extractRotation(viewCamera.matrixWorld);
    const look = new Vector3(0, 0, -1).applyMatrix4(rotation).add(eye);
    const mirror = this.camera;
    mirror.position.set(eye.x, 2 * this.height - eye.y, eye.z);
    mirror.up.set(0, 1, 0).applyMatrix4(rotation).reflect(UP);
    mirror.lookAt(look.x, 2 * this.height - look.y, look.z);
    mirror.near = viewCamera.near;
    mirror.far = viewCamera.far;
    mirror.updateMatrixWorld();
    mirror.projectionMatrix.copy(viewCamera.projectionMatrix);
    this.matrix
      .set(0.5, 0, 0, 0.5, 0, 0.5, 0, 0.5, 0, 0, 0.5, 0.5, 0, 0, 0, 1)
      .multiply(mirror.projectionMatrix)
      .multiply(mirror.matrixWorldInverse);

    // Oblique near plane: nothing below the surface may show in the mirror.
    const plane = new Plane()
      .setFromNormalAndCoplanarPoint(UP, new Vector3(eye.x, this.height, eye.z))
      .applyMatrix4(mirror.matrixWorldInverse);
    const clip = new Vector4(plane.normal.x, plane.normal.y, plane.normal.z, plane.constant);
    const m = mirror.projectionMatrix.elements;
    const corner = new Vector4(
      (Math.sign(clip.x) + m[8]) / m[0],
      (Math.sign(clip.y) + m[9]) / m[5],
      -1,
      (1 + m[10]) / m[14],
    );
    clip.multiplyScalar(2 / clip.dot(corner));
    m[2] = clip.x;
    m[6] = clip.y;
    m[10] = clip.z + 1;
    m[14] = clip.w;
    mirror.projectionMatrixInverse.copy(mirror.projectionMatrix).invert();

    const previousTarget = renderer.getRenderTarget();
    const shadowUpdate = renderer.shadowMap.autoUpdate;
    const visibility = hidden.map((object) => object.visible);
    renderer.shadowMap.autoUpdate = false;
    for (const object of hidden) object.visible = false;
    let restore = () => {};
    try {
      restore = cullForMirror(scene, eye);
      renderer.setRenderTarget(this.target);
      renderer.render(scene, mirror);
    } finally {
      restore();
      renderer.setRenderTarget(previousTarget);
      renderer.shadowMap.autoUpdate = shadowUpdate;
      hidden.forEach((object, i) => {
        object.visible = visibility[i];
      });
    }
    this.renders += 1;
    return true;
  }

  dispose() {
    this.target.dispose();
  }
}
