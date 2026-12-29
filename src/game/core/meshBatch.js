// Recovered from archive/Bayside Island Garage Edition.html (production bundle). Edit freely: this is now the source of truth.
import { BufferAttribute, Color, Mesh, MeshStandardMaterial, Vector3 } from 'three';
import { mergeGeometries } from './geometry.js';
export function l9(e) {
  let t = new MeshStandardMaterial({ vertexColors: !0, emissive: 0xffffff, emissiveIntensity: 0, ...e });
  return (
    (t.onBeforeCompile = (e) => {
      ((e.vertexShader =
        `attribute vec3 glow;
varying vec3 vGlow;
` +
        e.vertexShader.replace(
          `#include <begin_vertex>`,
          `#include <begin_vertex>
vGlow = glow;`,
        )),
        (e.fragmentShader =
          `varying vec3 vGlow;
` +
          e.fragmentShader.replace(
            `#include <emissivemap_fragment>`,
            `#include <emissivemap_fragment>
totalEmissiveRadiance *= vGlow;`,
          )));
    }),
    t
  );
}
var BATCH_CELL = 260;
export var MeshBatcher = class {
  buckets = new Map();
  add(e, t, n = 0xffffff) {
    let r = t.index ? t.toNonIndexed() : t,
      i = r.getAttribute(`position`).count,
      a = new Color(n),
      o = new Float32Array(i * 3);
    for (let e = 0; e < i; e++) o.set([a.r, a.g, a.b], e * 3);
    (r.setAttribute(`color`, new BufferAttribute(o, 3)), this.put(e, r));
  }
  addColored(e, t) {
    this.put(e, t.index ? t.toNonIndexed() : t);
  }
  put(e, t) {
    let n = t.getAttribute(`position`).count;
    (t.getAttribute(`uv`) || t.setAttribute(`uv`, new BufferAttribute(new Float32Array(n * 2), 2)),
      e === `window` || e === `neon`
        ? t.getAttribute(`glow`) || t.setAttribute(`glow`, new BufferAttribute(new Float32Array(n * 3), 3))
        : t.deleteAttribute(`glow`),
      t.computeBoundingBox());
    let r = t.boundingBox.getCenter(new Vector3()),
      i = `${e}:${Math.floor(r.x / BATCH_CELL)}:${Math.floor(r.z / BATCH_CELL)}`,
      a = this.buckets.get(i);
    (a || this.buckets.set(i, (a = { key: e, list: [] })), a.list.push(t));
  }
  build(e, t) {
    for (let { key: n, list: r } of this.buckets.values()) {
      let i = mergeGeometries(r, !1);
      r.forEach((e) => e.dispose());
      let a = new Mesh(i, t.materials[n]);
      ((a.castShadow = n !== `road` && n !== `asphalt` && n !== `paver` && n !== `water`),
        (a.receiveShadow = !0),
        (a.matrixAutoUpdate = !1),
        e.add(a));
    }
    this.buckets.clear();
  }
};
