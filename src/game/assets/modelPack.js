// Recovered from archive/Bayside Island Garage Edition.html (production bundle). Edit freely: this is now the source of truth.
import { BufferAttribute, BufferGeometry, Vector3 } from 'three';
import { getModelBuffer } from './modelBuffer.js';
var vx = null;
var yx = new Map();
export function loadModelPieces(e) {
  let t = yx.get(e);
  if (t) return t;
  let { header: n, body: r } = (function () {
      if (vx) return vx;
      let e = getModelBuffer(),
        t = new DataView(e).getUint32(0, !0);
      return (vx = { header: JSON.parse(new TextDecoder().decode(new Uint8Array(e, 4, t))), body: e.slice(4 + t) });
    })(),
    i = n.models[e];
  return (
    (t = {
      size: new Vector3().fromArray(i.size),
      pieces: i.pieces.map((e) => ({
        id: e.id,
        pivot: new Vector3().fromArray(e.pivot),
        parts: e.meshes.map((e) => ({
          cls: e.cls,
          geometry: (function (e, t, n) {
            let r = new Uint16Array(n, e.pos, e.verts * 3),
              i = new Int8Array(n, e.nrm, e.verts * 3),
              a = new Uint8Array(n, e.col, e.verts),
              o = new Float32Array(e.verts * 3),
              s = new Float32Array(e.verts * 3),
              c = new Float32Array(e.verts * 3),
              l = new Float32Array(e.verts * 3);
            for (let n = 0; n < e.verts; n++) {
              let u = t[a[n]];
              for (let t = 0; t < 3; t++)
                ((o[n * 3 + t] = e.min[t] + r[n * 3 + t] * e.step[t]),
                  (s[n * 3 + t] = i[n * 3 + t] / 127),
                  (c[n * 3 + t] = u.c[t]),
                  (l[n * 3 + t] = u.e[t]));
            }
            let u = new BufferGeometry();
            (u.setAttribute(`position`, new BufferAttribute(o, 3)),
              u.setAttribute(`normal`, new BufferAttribute(s, 3)),
              u.setAttribute(`color`, new BufferAttribute(c, 3)),
              u.setAttribute(`glow`, new BufferAttribute(l, 3)),
              u.setAttribute(`uv`, new BufferAttribute(new Float32Array(e.verts * 2), 2)));
            let d = e.tris * 3;
            return (
              u.setIndex(
                new BufferAttribute(
                  e.big ? new Uint32Array(n, e.idx, d).slice() : new Uint16Array(n, e.idx, d).slice(),
                  1,
                ),
              ),
              u
            );
          })(e, n.palette, r),
        })),
      })),
    }),
    yx.set(e, t),
    t
  );
}
