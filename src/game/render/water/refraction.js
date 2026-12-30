// Refraction pass: renders the scene without the ocean into a reduced-resolution HDR
// target with a depth texture. The ocean shader then warps those pixels with its
// normal and rejects samples that land on geometry in front of the water surface.
import {
  DepthFormat,
  DepthTexture,
  HalfFloatType,
  LinearFilter,
  NearestFilter,
  UnsignedIntType,
  WebGLRenderTarget,
} from 'three';

/** Perspective depth buffer value (0..1) -> positive view-space distance. */
export function linearizeDepth(depth, near, far) {
  const z = depth * 2 - 1;
  const denominator = far + near - z * (far - near);
  return (2 * near * far) / Math.max(denominator, 1e-6);
}

export function createRefractionTarget() {
  const depthTexture = new DepthTexture(1, 1, UnsignedIntType);
  depthTexture.name = 'ocean.refractionDepth';
  depthTexture.format = DepthFormat;
  depthTexture.minFilter = NearestFilter;
  depthTexture.magFilter = NearestFilter;

  const target = new WebGLRenderTarget(1, 1, {
    type: HalfFloatType,
    depthBuffer: true,
    stencilBuffer: false,
    depthTexture,
  });
  target.texture.name = 'ocean.refraction';
  target.texture.generateMipmaps = false;
  target.texture.minFilter = LinearFilter;
  target.texture.magFilter = LinearFilter;

  function setSize(width, height) {
    const w = Math.max(1, Math.floor(width));
    const h = Math.max(1, Math.floor(height));
    if (target.width !== w || target.height !== h) {
      target.setSize(w, h);
      depthTexture.image.width = w;
      depthTexture.image.height = h;
    }
  }

  function render(renderer, scene, camera, hidden = []) {
    const previousTarget = renderer.getRenderTarget();
    const previousShadowAuto = renderer.shadowMap ? renderer.shadowMap.autoUpdate : false;
    if (renderer.shadowMap) renderer.shadowMap.autoUpdate = false;
    const saved = hidden.map((object) => ({ object, visible: object.visible }));
    for (const entry of saved) entry.object.visible = false;

    renderer.setRenderTarget(target);
    renderer.render(scene, camera);
    renderer.setRenderTarget(previousTarget);

    if (renderer.shadowMap) renderer.shadowMap.autoUpdate = previousShadowAuto;
    for (const entry of saved) entry.object.visible = entry.visible;
  }

  function dispose() {
    target.dispose();
    depthTexture.dispose();
  }

  return { target, depthTexture, setSize, render, dispose };
}
