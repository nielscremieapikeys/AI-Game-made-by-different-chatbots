// Gets the GPU ready while the loading screen is still up, so that shader
// compilation and buffer uploads do not happen as hitches during play.
import { HalfFloatType, WebGLRenderTarget } from 'three';

const COMPILE_TIMEOUT_MS = 20000;
const TEXTURE_SLOTS = ['map', 'normalMap', 'roughnessMap', 'metalnessMap', 'emissiveMap', 'aoMap', 'alphaMap'];

const nextTask = () => new Promise((resolve) => setTimeout(resolve, 0));

const drawables = (scene) => {
  const list = [];
  scene.traverse((object) => {
    if (object.isMesh || object.isPoints || object.isLine) list.push(object);
  });
  return list;
};

/**
 * Compiles every material without blocking where the browser supports parallel
 * compilation. The scene is drawn into float targets during play, so the same
 * kind of target is bound here to produce the same shader variants.
 */
async function compileShaders(gl, scene, camera, target) {
  const previous = gl.getRenderTarget();
  let pending;
  try {
    gl.setRenderTarget(target);
    // Without the extension compileAsync only adds a console warning.
    if (gl.extensions.has('KHR_parallel_shader_compile')) pending = gl.compileAsync(scene, camera);
    else gl.compile(scene, camera);
  } finally {
    gl.setRenderTarget(previous);
  }
  let timer;
  const timeout = new Promise((resolve) => {
    timer = setTimeout(resolve, COMPILE_TIMEOUT_MS);
  });
  await Promise.race([pending, timeout]);
  clearTimeout(timer);
}

async function uploadTextures(gl, objects, yieldFrame, batch) {
  const textures = new Set();
  for (const object of objects) {
    for (const material of [object.material].flat()) {
      for (const slot of TEXTURE_SLOTS) {
        const texture = material?.[slot];
        if (texture?.image && !texture.isRenderTargetTexture) textures.add(texture);
      }
    }
  }
  let count = 0;
  for (const texture of textures) {
    gl.initTexture(texture);
    if (++count % batch === 0) await yieldFrame();
  }
  return count;
}

/** Draws the meshes in small groups, off screen, so their buffers are uploaded. */
async function uploadGeometry(gl, scene, camera, objects, target, yieldFrame, batch) {
  for (let start = 0; start < objects.length; start += batch) {
    const end = start + batch;
    const state = objects.map((object) => [object.visible, object.frustumCulled]);
    const previous = gl.getRenderTarget();
    const shadows = gl.shadowMap.autoUpdate;
    try {
      objects.forEach((object, i) => {
        const inBatch = i >= start && i < end;
        object.visible = inBatch;
        if (inBatch) object.frustumCulled = false;
      });
      gl.shadowMap.autoUpdate = false;
      gl.setRenderTarget(target);
      gl.render(scene, camera);
    } finally {
      gl.setRenderTarget(previous);
      gl.shadowMap.autoUpdate = shadows;
      objects.forEach((object, i) => {
        [object.visible, object.frustumCulled] = state[i];
      });
    }
    await yieldFrame();
  }
}

/** Never throws: a failed warm-up only means the work happens later, as before. */
export async function warmUpRenderer(gl, scene, camera, { yieldFrame = nextTask, geometryBatch = 200, textureBatch = 4 } = {}) {
  const target = new WebGLRenderTarget(4, 4, { type: HalfFloatType });
  try {
    await compileShaders(gl, scene, camera, target);
    const objects = drawables(scene);
    await uploadTextures(gl, objects, yieldFrame, textureBatch);
    await uploadGeometry(gl, scene, camera, objects, target, yieldFrame, geometryBatch);
    return true;
  } catch (error) {
    console.warn('Graphics warm-up skipped:', error);
    return false;
  } finally {
    target.dispose();
  }
}
