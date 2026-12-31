// Gives glossy and metallic materials anywhere in a scene the local probe.
// Materials are picked up as they appear (vehicles and interiors load late).
import { isReflectiveMaterial } from './config.js';
import { extendMaterialShader, injectProbe } from './shaders.js';

export function createMaterialAdopter(uniforms) {
  const handled = new WeakSet();
  let count = 0;
  return {
    get count() {
      return count;
    },
    /** Leaves a material alone, e.g. because it already contains the probe. */
    exclude(material) {
      handled.add(material);
    },
    /** Patches new reflective materials under `root`; returns how many. */
    adopt(root) {
      let adopted = 0;
      root.traverse((object) => {
        const list = object.material;
        if (!list) return;
        for (const material of Array.isArray(list) ? list : [list]) {
          if (handled.has(material) || !isReflectiveMaterial(material)) continue;
          handled.add(material);
          extendMaterialShader(material, (shader) => injectProbe(shader, uniforms), 'bs-probe');
          adopted += 1;
        }
      });
      count += adopted;
      return adopted;
    },
  };
}
