// Recovered from archive/Bayside Island Garage Edition.html (production bundle). Edit freely: this is now the source of truth.
import { qualityPreset, qualityState } from './qualityPresets.js';
import {
  BufferAttribute,
  BufferGeometry,
  DataTexture,
  HalfFloatType,
  LineSegments,
  Matrix4,
  PerspectiveCamera,
  Plane,
  ShaderMaterial,
  Vector2,
  Vector3,
  Vector4,
  WebGLRenderTarget,
} from 'three';
import { environmentState } from '../traffic/laneNetwork.js';
var xj = 3.065;
var Sj = 4200;
var Cj = new Vector3(48, 26, 48);
var wj = `
float wetHash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float wetNoise(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  return mix(mix(wetHash(i), wetHash(i + vec2(1, 0)), f.x), mix(wetHash(i + vec2(0, 1)), wetHash(i + 1.0), f.x), f.y);
}
`;
export var Weather = class {
  rain = 0;
  uniforms = {
    uWet: { value: 0 },
    uRain: { value: 0 },
    uTime: { value: 0 },
    uMirror: { value: 0 },
    uReflection: { value: null },
    uMirrorMatrix: { value: new Matrix4() },
    uDry: { value: new Vector4() },
    uEye: { value: new Vector3() },
  };
  target = new WebGLRenderTarget(1, 1, { type: HalfFloatType });
  mirror = new PerspectiveCamera();
  blank = new DataTexture(new Uint8Array([0, 0, 0, 255]), 1, 1);
  drops;
  constructor(e, t) {
    (this.uniforms.uDry.value.set(...t),
      (this.uniforms.uReflection.value = this.target.texture),
      (this.blank.needsUpdate = !0));
    let n = new Float32Array(Sj * 6),
      r = new Float32Array(Sj * 2);
    for (let e = 0; e < Sj; e++) {
      let t = [Math.random() * Cj.x, Math.random() * Cj.y, Math.random() * Cj.z];
      (n.set([...t, ...t], e * 6), (r[e * 2 + 1] = 1));
    }
    let i = new BufferGeometry();
    (i.setAttribute(`position`, new BufferAttribute(n, 3)),
      i.setAttribute(`tail`, new BufferAttribute(r, 1)),
      (this.drops = new LineSegments(
        i,
        new ShaderMaterial({
          uniforms: this.uniforms,
          transparent: !0,
          depthWrite: !1,
          vertexShader: `
        uniform float uTime; uniform float uRain; uniform vec3 uEye; uniform vec4 uDry;
        attribute float tail; varying float vAlpha;
        void main() {
          vec3 box = vec3(${Cj.x.toFixed(1)}, ${Cj.y.toFixed(1)}, ${Cj.z.toFixed(1)});
          vec3 p = position + vec3(uTime * 1.6, -uTime * 19.0, uTime * 0.6);
          p = mod(p - uEye, box) - box * 0.5 + uEye;
          p += vec3(-0.05, 0.62, -0.02) * tail;
          float near = length(p.xz - uEye.xz);
          // No rain inside the cabin around your eye, nor under the garage roof.
          bool indoors = p.x > uDry.x && p.z > uDry.y && p.x < uDry.z && p.z < uDry.w;
          vAlpha = indoors ? 0.0 : uRain * smoothstep(1.4, 3.2, near) * (1.0 - smoothstep(16.0, 24.0, near)) * (1.0 - tail * 0.8);
          gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.0);
        }`,
          fragmentShader: `
        varying float vAlpha;
        void main() { if (vAlpha < 0.01) discard; gl_FragColor = vec4(0.72, 0.8, 0.9, vAlpha * 0.55); }`,
        }),
      )),
      (this.drops.frustumCulled = !1),
      (this.drops.visible = !1),
      e.add(this.drops));
  }
  wetten(e, t, n) {
    ((e.onBeforeCompile = (e) => {
      (Object.assign(e.uniforms, this.uniforms),
        (e.vertexShader = e.vertexShader
          .replace(
            `#include <common>`,
            `#include <common>
varying vec3 vWetPos;
varying float vWetUp;`,
          )
          .replace(
            `#include <project_vertex>`,
            `#include <project_vertex>
vWetPos = (modelMatrix * vec4(transformed, 1.0)).xyz;
vWetUp = normalize(mat3(modelMatrix) * objectNormal).y;`,
          )),
        (e.fragmentShader = e.fragmentShader
          .replace(
            `#include <common>`,
            `#include <common>
          uniform float uWet; uniform float uRain; uniform float uTime; uniform float uMirror;
          uniform sampler2D uReflection; uniform mat4 uMirrorMatrix; uniform vec4 uDry;
          varying vec3 vWetPos; varying float vWetUp;
          ${wj}`,
          )
          .replace(
            `#include <color_fragment>`,
            `#include <color_fragment>
          float wetHere = uWet * smoothstep(0.55, 0.88, vWetUp);
          if (vWetPos.x > uDry.x && vWetPos.z > uDry.y && vWetPos.x < uDry.z && vWetPos.z < uDry.w) wetHere = 0.0;
          float puddleField = wetNoise(vWetPos.xz * 0.16) * 0.55 + wetNoise(vWetPos.xz * 0.55) * 0.3 + wetNoise(vWetPos.xz * 1.7) * 0.15;
          float puddle = smoothstep(0.5, 0.66, puddleField + uWet * 0.04);
          // Damp asphalt darkens first; standing water is darker still.
          diffuseColor.rgb *= 1.0 - wetHere * ${n.toFixed(2)} * (0.7 + 0.3 * puddle);`,
          )
          .replace(
            `#include <roughnessmap_fragment>`,
            `#include <roughnessmap_fragment>
          roughnessFactor = mix(roughnessFactor, mix(${(0.58 - 0.5 * t).toFixed(2)}, ${(0.62 - 1.05 * t).toFixed(2)}, puddle), wetHere);
          // Broken water film on pavers/concrete stays slightly rougher than the puddles.
          roughnessFactor = max(roughnessFactor, 0.08);`,
          )
          .replace(
            `#include <opaque_fragment>`,
            `
          float flatHere = 1.0 - smoothstep(0.12, 0.35, abs(vWetPos.y - ${xj.toFixed(3)}));
          float fresnelWet = pow(1.0 - clamp(dot(normalize(cameraPosition - vWetPos), vec3(0.0, 1.0, 0.0)), 0.0, 1.0), 5.0);
          if (uMirror > 0.5 && wetHere > 0.01 && flatHere > 0.0) {
            vec4 m = uMirrorMatrix * vec4(vWetPos, 1.0);
            vec2 ripple = vec2(wetNoise(vWetPos.xz * 3.1 + uTime * 2.3), wetNoise(vWetPos.zx * 2.7 - uTime * 2.0)) - 0.5;
            vec2 at = m.xy / m.w + ripple * mix(0.028, 0.006, puddle) * (0.25 + uRain * 1.1);
            vec3 seen = texture2D(uReflection, clamp(at, 0.001, 0.999)).rgb;
            float grazing = 1.0 - clamp(normalize(cameraPosition - vWetPos).y, 0.0, 1.0);
            // Schlick-like response: shallow puddles mirror strongly at grazing angles.
            float amount = wetHere * flatHere * ${t.toFixed(2)} * mix(0.2, 0.88, puddle) * (0.35 + 0.65 * grazing) * (0.6 + 0.4 * fresnelWet);
            outgoingLight = mix(outgoingLight, seen, clamp(amount, 0.0, 0.82));
          }
          #include <opaque_fragment>`,
          )));
    }),
      (e.customProgramCacheKey = () => `wet:${t}:${n}`),
      (e.needsUpdate = !0));
  }
  flash = 0;
  struck = !1;
  nextStrike = 12;
  update(e, t) {
    ((this.struck = !1),
      (this.flash = Math.max(0, this.flash - e * 3.5)),
      t &&
        this.rain > 0.9 &&
        (this.nextStrike -= e) <= 0 &&
        ((this.flash = 1), (this.struck = !0), (this.nextStrike = 18 + Math.random() * 35)));
    let n = (e, t, n) => (e < t ? Math.min(t, e + n) : Math.max(t, e - n));
    ((this.rain = n(this.rain, +!!t, e / 4)),
      (environmentState.wet = n(environmentState.wet, +!!t, e / (t ? 9 : 30))),
      (this.uniforms.uTime.value = (this.uniforms.uTime.value + e) % 600));
  }
  follow(e) {
    ((this.uniforms.uWet.value = environmentState.wet),
      (this.uniforms.uRain.value = this.rain),
      this.uniforms.uEye.value.copy(e),
      (this.drops.visible = this.rain > 0.01));
  }
  reflect(e, t, n) {
    n.updateMatrixWorld();
    let r = new Vector3().setFromMatrixPosition(n.matrixWorld);
    if (environmentState.wet < 0.02 || r.y <= xj || Math.abs(r.y - xj) > 40) return;
    let scale = qualityPreset(qualityState.name).reflectionScale,
      i = e.getDrawingBufferSize(new Vector2()),
      a = Math.max(1, Math.floor(i.x * scale)),
      o = Math.max(1, Math.floor(i.y * scale));
    (this.target.width !== a || this.target.height !== o) && this.target.setSize(a, o);
    let s = new Vector3(0, 1, 0),
      c = new Vector3(r.x, xj, r.z),
      l = new Matrix4().extractRotation(n.matrixWorld),
      u = new Vector3(0, 0, -1).applyMatrix4(l).add(r),
      d = this.mirror;
    (d.position.set(r.x, 2 * xj - r.y, r.z),
      d.up.set(0, 1, 0).applyMatrix4(l).reflect(s),
      d.lookAt(u.x, 2 * xj - u.y, u.z),
      (d.far = n.far),
      d.updateMatrixWorld(),
      d.projectionMatrix.copy(n.projectionMatrix),
      this.uniforms.uMirrorMatrix.value
        .set(0.5, 0, 0, 0.5, 0, 0.5, 0, 0.5, 0, 0, 0.5, 0.5, 0, 0, 0, 1)
        .multiply(d.projectionMatrix)
        .multiply(d.matrixWorldInverse));
    let f = new Plane().setFromNormalAndCoplanarPoint(s, c).applyMatrix4(d.matrixWorldInverse),
      p = new Vector4(f.normal.x, f.normal.y, f.normal.z, f.constant),
      m = d.projectionMatrix.elements,
      h = new Vector4((Math.sign(p.x) + m[8]) / m[0], (Math.sign(p.y) + m[9]) / m[5], -1, (1 + m[10]) / m[14]);
    (p.multiplyScalar(2 / p.dot(h)), (m[2] = p.x), (m[6] = p.y), (m[10] = p.z + 1), (m[14] = p.w));
    let g = e.getRenderTarget(),
      _ = e.shadowMap.autoUpdate;
    ((e.shadowMap.autoUpdate = !1),
      (this.drops.visible = !1),
      (this.uniforms.uMirror.value = 0),
      (this.uniforms.uReflection.value = this.blank),
      e.setRenderTarget(this.target),
      e.render(t, d),
      e.setRenderTarget(g),
      (e.shadowMap.autoUpdate = _),
      (this.drops.visible = this.rain > 0.01),
      (this.uniforms.uReflection.value = this.target.texture),
      (this.uniforms.uMirror.value = 1));
  }
  done() {
    this.uniforms.uMirror.value = 0;
  }
};
