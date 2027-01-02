// BAYSIDE - Cascaded shadow map (CSM) for the Three.js SunLight core lighting path.
// Adapted from Three.js r188 examples/jsm/lights/SunLightShadow.js (MIT) with a
// configurable active cascade count, shadow distance and atlas slot layout that
// matches the fixed SUN_LIGHT_CASCADES shader array (see shadows.js).
import { Frustum, LightShadow, Matrix4, OrthographicCamera, Vector3, Vector4 } from 'three';
import { CASCADE_FADE, MAX_CASCADES, computeCascadeRanges, shadowPreset } from './shadowModel.js';

const _lightOrientationMatrix = new Matrix4();
const _viewToLightMatrix = new Matrix4();
const _lightDirection = new Vector3();
const _up = new Vector3();
const _center = new Vector3();

const _nearCorners = [new Vector3(), new Vector3(), new Vector3(), new Vector3()];
const _farCorners = [new Vector3(), new Vector3(), new Vector3(), new Vector3()];
const _cascadeCorners = [
  new Vector3(), new Vector3(), new Vector3(), new Vector3(),
  new Vector3(), new Vector3(), new Vector3(), new Vector3(),
];

const INACTIVE_LAYER = 31;
const UNREACHABLE = 1e9;

export class CascadeShadow extends LightShadow {
  constructor(preset) {
    super(new OrthographicCamera(-5, 5, 5, -5, 0.5, 500));
    this.isCascadeShadow = true;
    this.mapSize.set(1024, 1024);
    this._cameras = [];
    this._matrices = [];
    this._frustums = [];
    this._cascadeData = [];
    this._viewportCount = MAX_CASCADES;
    this._frameExtents.set(MAX_CASCADES, 1);
    this.activeCascades = 1;
    this.shadowDistance = 65;
    this.cascadeLambda = 0.65;
    this.configuredPreset = null;
    this.lastRanges = [];

    for (let i = 0; i < MAX_CASCADES; i += 1) {
      this._cameras.push(new OrthographicCamera());
      this._matrices.push(new Matrix4());
      this._frustums.push(new Frustum());
      this._cascadeData.push(new Vector4(UNREACHABLE, UNREACHABLE, UNREACHABLE, 0));
      while (this._viewports.length < MAX_CASCADES) this._viewports.push(new Vector4());
      this._viewports[i].set(i, 0, 1, 1);
    }
    if (preset) this.configure(preset);
  }

  configure(preset) {
    const p = typeof preset === 'string' ? shadowPreset(preset) : preset || shadowPreset('high');
    const cascades = Math.max(1, Math.min(MAX_CASCADES, Math.round(Number(p.cascades) || 1)));
    this.configuredPreset = p;
    this.activeCascades = cascades;
    this.shadowDistance = p.shadowDistance;
    this.cascadeLambda = p.cascadeLambda ?? 0.65;
    this.bias = p.bias;
    this.normalBias = p.normalBias;
    this.radius = p.radius;
    this.mapSize.set(p.mapSize, p.mapSize);
    this._viewportCount = MAX_CASCADES;
    this._frameExtents.set(MAX_CASCADES, 1);
    while (this._viewports.length < MAX_CASCADES) this._viewports.push(new Vector4());
    for (let i = 0; i < MAX_CASCADES; i += 1) this._viewports[i].set(i, 0, 1, 1);
    for (let i = cascades; i < MAX_CASCADES; i += 1) {
      this._cascadeData[i].set(UNREACHABLE, UNREACHABLE, UNREACHABLE, 0);
      this._matrices[i].identity();
    }
    if (this.map) {
      this.map.dispose();
      this.map = null;
    }
    return this;
  }

  getCamera(cascadeIndex = 0) {
    return this._cameras[cascadeIndex];
  }

  getMatrix(cascadeIndex = 0) {
    return this._matrices[cascadeIndex];
  }

  getFrustum(cascadeIndex = 0) {
    return this._frustums[cascadeIndex];
  }

  updateMatrices(light, viewCamera) {
    if (viewCamera === undefined) return;

    const insetX = Math.min(0.25, (Math.ceil(this.radius) + 1) / this.mapSize.x);
    const insetY = Math.min(0.25, (Math.ceil(this.radius) + 1) / this.mapSize.y);
    for (let i = 0; i < MAX_CASCADES; i += 1) {
      this._viewports[i].set(i + insetX, insetY, 1 - 2 * insetX, 1 - 2 * insetY);
    }
    const resolutionX = this.mapSize.x * (1 - 2 * insetX);
    const resolutionY = this.mapSize.y * (1 - 2 * insetY);
    const resolution = Math.min(resolutionX, resolutionY);

    const camera = this.camera;
    const cameraNear = viewCamera.near;
    const cameraFar = Math.max(
      cameraNear + 1e-4,
      Math.min(camera.far, viewCamera.far, this.shadowDistance),
    );
    const active = this.activeCascades;
    const ranges = computeCascadeRanges(
      cameraNear,
      cameraFar,
      active,
      this.cascadeLambda,
      CASCADE_FADE,
    );
    this.lastRanges = ranges;

    _lightDirection.setFromMatrixPosition(light.matrixWorld).negate().normalize();
    _up.set(0, 1, 0);
    if (Math.abs(_up.dot(_lightDirection)) > 0.99) _up.set(0, 0, 1);
    _lightOrientationMatrix.lookAt(_center.set(0, 0, 0), _lightDirection, _up);
    _viewToLightMatrix.copy(_lightOrientationMatrix).transpose().multiply(viewCamera.matrixWorld);

    const zNear = viewCamera.reversedDepth ? 1 : -1;
    const inverseProjectionMatrix = viewCamera.projectionMatrixInverse;
    let globalMaxZ = -Infinity;

    for (let i = 0; i < 4; i += 1) {
      const x = i === 0 || i === 1 ? 1 : -1;
      const y = i === 0 || i === 3 ? 1 : -1;
      const nearCorner = _nearCorners[i].set(x, y, zNear).applyMatrix4(inverseProjectionMatrix);
      const farCorner = _farCorners[i];
      if (viewCamera.isPerspectiveCamera === true) {
        farCorner.copy(nearCorner).multiplyScalar(cameraFar / cameraNear);
      } else {
        farCorner.set(nearCorner.x, nearCorner.y, -cameraFar);
      }
      nearCorner.applyMatrix4(_viewToLightMatrix);
      farCorner.applyMatrix4(_viewToLightMatrix);
      globalMaxZ = Math.max(globalMaxZ, nearCorner.z, farCorner.z);
    }

    // Raise the ceiling one shadow range toward the light so casters outside the
    // view frustum still cast into it.
    globalMaxZ += cameraFar;
    const shadowNear = camera.near;

    for (let i = 0; i < MAX_CASCADES; i += 1) {
      const cascadeCamera = this._cameras[i];
      if (i >= active) {
        // Fixed shader array slot that is never sampled. Its camera uses an empty
        // layer so WebGLShadowMap draws no geometry for this slot.
        this._cascadeData[i].set(UNREACHABLE, UNREACHABLE, UNREACHABLE, 0);
        this._matrices[i].identity();
        cascadeCamera.layers.set(INACTIVE_LAYER);
        cascadeCamera.position.set(0, 0, 0);
        cascadeCamera.left = -0.001;
        cascadeCamera.right = 0.001;
        cascadeCamera.top = 0.001;
        cascadeCamera.bottom = -0.001;
        cascadeCamera.near = 0.5;
        cascadeCamera.far = 1;
        cascadeCamera.updateProjectionMatrix();
        cascadeCamera.updateMatrixWorld();
        this._updateMatrix(cascadeCamera, this._matrices[i], this._frustums[i], this._viewports[i]);
        continue;
      }

      const range = ranges[i];
      this._cascadeData[i].set(range.begin, range.far, range.fadeStart, 0);

      const nearAlpha = (range.blendStart - cameraNear) / (cameraFar - cameraNear);
      const farAlpha = (range.far - cameraNear) / (cameraFar - cameraNear);
      _center.set(0, 0, 0);
      for (let j = 0; j < 4; j += 1) {
        _cascadeCorners[j * 2].lerpVectors(_nearCorners[j], _farCorners[j], nearAlpha);
        _cascadeCorners[j * 2 + 1].lerpVectors(_nearCorners[j], _farCorners[j], farAlpha);
        _center.add(_cascadeCorners[j * 2]).add(_cascadeCorners[j * 2 + 1]);
      }
      _center.multiplyScalar(1 / 8);

      let radiusSq = 0;
      let minZ = Infinity;
      for (let j = 0; j < 8; j += 1) {
        radiusSq = Math.max(radiusSq, _cascadeCorners[j].distanceToSquared(_center));
        minZ = Math.min(minZ, _cascadeCorners[j].z);
      }
      let radius = Math.max(0.01, Math.sqrt(radiusSq) * 1.06);

      // Snap to the texel grid so moving the camera cannot shimmer the shadow edge.
      if (resolution > 1) {
        radius /= 1 - 1 / resolution;
        const texelSizeX = (2 * radius) / resolutionX;
        const texelSizeY = (2 * radius) / resolutionY;
        _center.x = Math.round(_center.x / texelSizeX) * texelSizeX;
        _center.y = Math.round(_center.y / texelSizeY) * texelSizeY;
      }

      _center.z = globalMaxZ + shadowNear;
      _center.applyMatrix4(_lightOrientationMatrix);

      cascadeCamera.layers.set(0);
      cascadeCamera.position.copy(_center);
      cascadeCamera.quaternion.setFromRotationMatrix(_lightOrientationMatrix);
      cascadeCamera.left = -radius;
      cascadeCamera.right = radius;
      cascadeCamera.top = radius;
      cascadeCamera.bottom = -radius;
      cascadeCamera.near = shadowNear;
      cascadeCamera.far = globalMaxZ - minZ + 2 * shadowNear;
      cascadeCamera.updateProjectionMatrix();
      cascadeCamera.updateMatrixWorld();

      this._updateMatrix(cascadeCamera, this._matrices[i], this._frustums[i], this._viewports[i]);
    }
  }

  dispose() {
    if (this.map) {
      this.map.dispose();
      this.map = null;
    }
    if (this.mapPass) {
      this.mapPass.dispose();
      this.mapPass = null;
    }
  }
}
