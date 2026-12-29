// Recovered from archive/Bayside Island Garage Edition.html (production bundle). Edit freely: this is now the source of truth.
import {
  BufferAttribute,
  BufferGeometry,
  Color,
  Float32BufferAttribute,
  Mesh,
  MeshStandardMaterial,
  PlaneGeometry,
  Vector3,
} from 'three';
import RAPIER from '@dimforge/rapier3d-compat';
import { Ex, a5, i5, wx } from '../audio/audioEngine.js';
import { mergeGeometries } from '../core/geometry.js';
import { a7 } from './layout.js';
import { inViceCity, onViceBeach } from './viceLayout.js';
import { bT, yT } from '../ui/mapDrawing.js';
import { yA } from '../vehicles/vehiclePhysics.js';
export var ej = 0.13;
export function tj(e, t, n, r, i) {
  let a = [],
    o = [],
    s = [];
  for (let s = 0; s < e.length; s++) (a.push(e[s].x, e[s].y, e[s].z, t[s].x, t[s].y, t[s].z), o.push(r, n[s], i, n[s]));
  for (let t = 0; t < e.length - 1; t++) {
    let e = t * 2;
    s.push(e, e + 1, e + 2, e + 1, e + 3, e + 2);
  }
  let c = new BufferGeometry();
  return (
    c.setAttribute(`position`, new Float32BufferAttribute(a, 3)),
    c.setAttribute(`uv`, new Float32BufferAttribute(o, 2)),
    c.setIndex(s),
    c.computeVertexNormals(),
    c
  );
}
var nj = 320;
var rj = 50;
var ij = 14;
var aj = a7 / 200;
var oj = (e) => new Color(e);
var sj = oj(`#54702c`);
var cj = oj(`#7f8a3c`);
var lj = oj(`#9c8d55`);
var uj = oj(`#77716a`);
var dj = oj(`#4f4c48`);
var fj = oj(`#e2c995`);
var pj = oj(`#9d855d`);
var mj = oj(`#8a7d5c`);
var hj = oj(`#aaa59a`);
function gj(e, t, n, r, i) {
  let a = yT(e, t),
    o = a5(e * 0.018, t * 0.018, 4);
  (i.copy(sj).lerp(cj, wx(o * 1.8 + 0.5, 0, 1)),
    i.lerp(lj, Ex(0.1, 0.45, a5(e * 0.006 + 40, t * 0.006, 3))),
    i.lerp(uj, Ex(0.42, 0.72, r + o * 0.2)));
  let s = bT(e, t);
  (s > 0 && i.lerp(fj, s * (1 - Ex(60, 70, a + o * 8))),
    s < 1 && i.lerp(i5(e * 0.08, t * 0.08) > 0 ? uj : dj, (1 - s) * (1 - Ex(14, 30, a + o * 22))),
    n < 0.75 && i.lerp(pj, (1 - Ex(0.15, 0.75, n)) * s),
    n < -0.6 && i.lerp(mj, Ex(0.6, 3, -n)),
    (yA(e, t) || inViceCity(e, t)) && i.copy(hj),
    onViceBeach(e, t) && i.copy(fj),
    i.multiplyScalar(1 + i5(e * 0.21, t * 0.21) * 0.07));
}
export var TerrainStreamer = class {
  scene;
  world;
  ground;
  cells = [];
  material;
  constructor(e, t, n, r) {
    ((this.scene = e),
      (this.world = t),
      (this.ground = n),
      (this.material = new MeshStandardMaterial({
        vertexColors: !0,
        roughness: 0.96,
        metalness: 0,
        envMapIntensity: 0.5,
      })),
      (this.material.onBeforeCompile = (e) => {
        ((e.uniforms.uDetail = { value: r }),
          (e.vertexShader = e.vertexShader
            .replace(
              `#include <common>`,
              `#include <common>
varying vec3 vW;`,
            )
            .replace(
              `#include <begin_vertex>`,
              `#include <begin_vertex>
vW = (modelMatrix * vec4(position, 1.0)).xyz;`,
            )),
          (e.fragmentShader = e.fragmentShader
            .replace(
              `#include <common>`,
              `#include <common>
varying vec3 vW;
uniform sampler2D uDetail;`,
            )
            .replace(
              `#include <color_fragment>`,
              `#include <color_fragment>
          float da = texture2D(uDetail, vW.xz * 0.23).r;
          float db = texture2D(uDetail, vW.xz * 0.031 + 0.37).r;
          diffuseColor.rgb *= 0.55 + da * 0.45 + db * 0.32;`,
            )));
      }));
    for (let t = 0; t < aj; t++)
      for (let n = 0; n < aj; n++) {
        let r = -a7 / 2 + t * 200,
          i = -a7 / 2 + n * 200,
          a = !1;
        for (let e = 0; e <= 4 && !a; e++)
          for (let t = 0; t <= 4; t++)
            if (yT(r + e * 50, i + t * 50) > -120) {
              a = !0;
              break;
            }
        if (!a) continue;
        let o = this.mesh(r, i, ij, !1);
        (this.cells.push({ key: `${t}:${n}`, x0: r, z0: i, lo: o, hi: null, collider: null }), e.add(o));
      }
  }
  geometry(e, t, n, r) {
    let i = n + 1,
      a = 200 / n,
      o = i + 2,
      s = new Float32Array(o * o);
    for (let n = 0; n < o; n++)
      for (let r = 0; r < o; r++) s[n * o + r] = this.ground.heightAt(e + (r - 1) * a, t + (n - 1) * a);
    let c = new Float32Array(i * i * 3),
      l = new Float32Array(i * i * 3),
      u = new Float32Array(i * i * 3),
      d = new Color(),
      f = new Vector3();
    for (let n = 0; n < i; n++)
      for (let p = 0; p < i; p++) {
        let m = e + p * a,
          h = t + n * a,
          g = (n * i + p) * 3,
          _ = (e, t) => s[(n + 1 + t) * o + (p + 1 + e)],
          v = _(0, 0);
        f.set(_(-1, 0) - _(1, 0), 2 * a, _(0, -1) - _(0, 1)).normalize();
        let y = r && this.ground.roadDistance(m, h) < 20 ? 1.4 : 0;
        (c.set([m, v - y, h], g), l.set([f.x, f.y, f.z], g), gj(m, h, v, 1 - f.y, d), u.set([d.r, d.g, d.b], g));
      }
    let p = [];
    for (let e = 0; e < n; e++)
      for (let t = 0; t < n; t++) {
        let n = e * i + t,
          r = n + 1,
          a = n + i,
          o = a + 1;
        p.push(n, a, r, r, a, o);
      }
    let m = new BufferGeometry();
    return (
      m.setAttribute(`position`, new BufferAttribute(c, 3)),
      m.setAttribute(`normal`, new BufferAttribute(l, 3)),
      m.setAttribute(`color`, new BufferAttribute(u, 3)),
      m.setIndex(p),
      m.computeBoundingSphere(),
      m
    );
  }
  mesh(e, t, n, r) {
    let i = new Mesh(this.geometry(e, t, n, !r), this.material);
    return ((i.receiveShadow = !0), (i.matrixAutoUpdate = !1), i);
  }
  load(e) {
    ((e.hi = this.mesh(e.x0, e.z0, rj, !0)), this.scene.add(e.hi), (e.lo.visible = !1));
    let t = e.hi.geometry;
    e.collider = this.world.createCollider(
      RAPIER.ColliderDesc.trimesh(
        t.getAttribute(`position`).array,
        new Uint32Array(t.getIndex().array),
        RAPIER.TriMeshFlags.FIX_INTERNAL_EDGES,
      ).setFriction(0.8),
    );
  }
  unload(e) {
    ((e.hi &&= (this.scene.remove(e.hi), e.hi.geometry.dispose(), null)),
      (e.collider &&= (this.world.removeCollider(e.collider, !1), null)),
      (e.lo.visible = !0));
  }
  update(e, t, n = 1) {
    let r = [];
    for (let n of this.cells) {
      let i = Math.max(n.x0 - e, 0, e - n.x0 - 200),
        a = Math.max(n.z0 - t, 0, t - n.z0 - 200),
        o = Math.hypot(i, a);
      !n.hi && o < nj ? r.push({ cell: n, d: o }) : n.hi && o > 410 && this.unload(n);
    }
    r.sort((e, t) => e.d - t.d);
    let i = n;
    for (let e of r) {
      if (i <= 0 && e.d > 60) break;
      (this.load(e.cell), i--);
    }
  }
  get loadedCells() {
    return this.cells.reduce((e, t) => e + +!!t.hi, 0);
  }
};
export var vj = 450;
export function yj(e, t, n, r, i, a) {
  let o = [];
  for (let s = 0; s < t; s++) {
    let t = new Vector3(e() - 0.5, e() - 0.45, e() - 0.5).normalize(),
      s = 0.45 + e() * 0.55,
      c = new Vector3(t.x * n * s, i + t.y * r * s, t.z * n * s),
      l = new PlaneGeometry(a, a);
    (l.rotateX((e() - 0.5) * 1.8), l.rotateY(e() * Math.PI * 2), l.translate(c.x, c.y, c.z));
    let u = l.getAttribute(`position`),
      d = l.getAttribute(`normal`);
    for (let e = 0; e < u.count; e++) {
      let t = new Vector3(u.getX(e), u.getY(e) - i + 0.8, u.getZ(e)).normalize();
      d.setXYZ(e, t.x, t.y, t.z);
    }
    o.push(l);
  }
  return mergeGeometries(o);
}
