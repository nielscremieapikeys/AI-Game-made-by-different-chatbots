// Planar reflection for the sea: mirrors the main camera across the water plane and
// renders the scene into a half-resolution HDR target with an oblique near plane so
// nothing below the surface leaks into the reflection.
import {
  HalfFloatType,
  LinearFilter,
  Matrix4,
  PerspectiveCamera,
  Plane,
  Vector3,
  Vector4,
  WebGLRenderTarget,
} from 'three';

/** Mirrored view across the horizontal plane y = planeY. Pure math, safe in unit tests. */
export function mirrorView(camera, planeY = 0) {
  camera.updateMatrixWorld();
  const position = new Vector3().setFromMatrixPosition(camera.matrixWorld);
  const rotation = new Matrix4().extractRotation(camera.matrixWorld);
  const forward = new Vector3(0, 0, -1).applyMatrix4(rotation);
  const up = new Vector3(0, 1, 0).applyMatrix4(rotation);
  return {
    position: new Vector3(position.x, 2 * planeY - position.y, position.z),
    target: new Vector3(
      position.x + forward.x,
      2 * planeY - (position.y + forward.y),
      position.z + forward.z,
    ),
    up: new Vector3(up.x, -up.y, up.z),
  };
}

export function createPlanarReflection(options = {}) {
  const planeY = options.planeY ?? 0;
  const clipBias = options.clipBias ?? 0.003;

  const target = new WebGLRenderTarget(1, 1, {
    type: HalfFloatType,
    depthBuffer: true,
    stencilBuffer: false,
  });
  target.texture.name = 'ocean.reflection';
  target.texture.generateMipmaps = false;
  target.texture.minFilter = LinearFilter;
  target.texture.magFilter = LinearFilter;

  const mirrorCamera = new PerspectiveCamera();
  const textureMatrix = new Matrix4();
  const plane = new Plane();
  const planeNormal = new Vector3(0, 1, 0);
  const planePoint = new Vector3(0, planeY, 0);
  const clipPlane = new Vector4();
  const q = new Vector4();
  const bias = new Matrix4().set(0.5, 0, 0, 0.5, 0, 0.5, 0, 0.5, 0, 0, 0.5, 0.5, 0, 0, 0, 1);
  let valid = false;

  function setSize(width, height) {
    const w = Math.max(1, Math.floor(width));
    const h = Math.max(1, Math.floor(height));
    if (target.width !== w || target.height !== h) target.setSize(w, h);
  }

  /** Update the mirrored camera and its oblique projection. Returns false when the camera is at/below the surface. */
  function update(camera) {
    camera.updateMatrixWorld();
    const mainY = new Vector3().setFromMatrixPosition(camera.matrixWorld).y;
    if (mainY <= planeY + 0.05) {
      valid = false;
      return false;
    }
    const view = mirrorView(camera, planeY);
    mirrorCamera.position.copy(view.position);
    mirrorCamera.up.copy(view.up);
    mirrorCamera.lookAt(view.target);
    mirrorCamera.near = camera.near;
    mirrorCamera.far = camera.far;
    mirrorCamera.updateMatrixWorld();
    mirrorCamera.matrixWorldInverse.copy(mirrorCamera.matrixWorld).invert();
    mirrorCamera.projectionMatrix.copy(camera.projectionMatrix);

    // Oblique near plane at the water surface (Lengyel): clips geometry below y = planeY.
    plane.setFromNormalAndCoplanarPoint(planeNormal, planePoint).applyMatrix4(mirrorCamera.matrixWorldInverse);
    clipPlane.set(plane.normal.x, plane.normal.y, plane.normal.z, plane.constant);
    const pm = mirrorCamera.projectionMatrix.elements;
    q.x = (Math.sign(clipPlane.x) + pm[8]) / pm[0];
    q.y = (Math.sign(clipPlane.y) + pm[9]) / pm[5];
    q.z = -1;
    q.w = (1 + pm[10]) / pm[14];
    const dot = clipPlane.x * q.x + clipPlane.y * q.y + clipPlane.z * q.z + clipPlane.w * q.w;
    if (!Number.isFinite(dot) || Math.abs(dot) < 1e-6) {
      valid = false;
      return false;
    }
    clipPlane.multiplyScalar(2 / dot);
    pm[2] = clipPlane.x;
    pm[6] = clipPlane.y;
    pm[10] = clipPlane.z + 1 - clipBias;
    pm[14] = clipPlane.w;

    textureMatrix.copy(bias).multiply(mirrorCamera.projectionMatrix).multiply(mirrorCamera.matrixWorldInverse);
    valid = true;
    return true;
  }

  function render(renderer, scene, camera, hidden = []) {
    if (!update(camera)) return false;
    const previousTarget = renderer.getRenderTarget();
    const previousShadowAuto = renderer.shadowMap ? renderer.shadowMap.autoUpdate : false;
    if (renderer.shadowMap) renderer.shadowMap.autoUpdate = false;
    const saved = hidden.map((object) => ({ object, visible: object.visible }));
    for (const entry of saved) entry.object.visible = false;

    renderer.setRenderTarget(target);
    renderer.render(scene, mirrorCamera);
    renderer.setRenderTarget(previousTarget);

    if (renderer.shadowMap) renderer.shadowMap.autoUpdate = previousShadowAuto;
    for (const entry of saved) entry.object.visible = entry.visible;
    return true;
  }

  function dispose() {
    target.dispose();
  }

  return {
    target,
    camera: mirrorCamera,
    textureMatrix,
    setSize,
    update,
    render,
    dispose,
    get valid() {
      return valid;
    },
  };
}
