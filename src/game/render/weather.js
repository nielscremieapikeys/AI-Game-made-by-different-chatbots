// Recovered from archive/Bayside Island Garage Edition.html (production bundle). Edit freely: this is now the source of truth.
import {
  BufferAttribute,
  BufferGeometry,
  DataTexture,
  LineSegments,
  ShaderMaterial,
  Vector3,
  Vector4,
} from 'three';
import { environmentState } from '../traffic/laneNetwork.js';
import { ROAD_MIRROR_HEIGHT } from './reflections/config.js';
import { PlanarMirror } from './reflections/planar.js';
import { createReflectionUniforms, injectProbe, injectWetReflections } from './reflections/shaders.js';
var xj = ROAD_MIRROR_HEIGHT;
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
    uMirrorMatrix: { value: null },
    uDry: { value: new Vector4() },
    uEye: { value: new Vector3() },
  };
  // Planar mirror of the street-level road surface.
  plane = new PlanarMirror(xj, { scale: 0.5 });
  target = this.plane.target;
  blank = new DataTexture(new Uint8Array([0, 0, 0, 255]), 1, 1);
  drops;
  constructor(e, t) {
    (this.uniforms.uDry.value.set(...t),
      (this.uniforms.uReflection.value = this.target.texture),
      (this.uniforms.uMirrorMatrix.value = this.plane.matrix),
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
  // Rain changes the surface (darker, smoother, puddled); the reflection module
  // supplies what the wet surface then reflects.
  wetten(e, t, n, reflection = createReflectionUniforms()) {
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
          float wetHere = uWet * smoothstep(0.6, 0.9, vWetUp);
          if (vWetPos.x > uDry.x && vWetPos.z > uDry.y && vWetPos.x < uDry.z && vWetPos.z < uDry.w) wetHere = 0.0;
          float puddle = smoothstep(0.56, 0.74, wetNoise(vWetPos.xz * 0.23) * 0.7 + wetNoise(vWetPos.xz * 0.9) * 0.3);
          diffuseColor.rgb *= 1.0 - wetHere * ${n.toFixed(2)} * (0.8 + 0.2 * puddle);`,
          )
          .replace(
            `#include <roughnessmap_fragment>`,
            `#include <roughnessmap_fragment>
          roughnessFactor = mix(roughnessFactor, mix(${(0.85 - 0.6 * t).toFixed(2)}, ${(0.85 - 0.8 * t).toFixed(2)}, puddle), wetHere);`,
          )));
      injectProbe(e, reflection);
      injectWetReflections(e, reflection);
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
    const { height } = this.plane;
    if (environmentState.wet < 0.02 || r.y <= height || r.y - height > 40) return;
    // Nothing may sample the mirror while it is being drawn.
    ((this.uniforms.uMirror.value = 0), (this.uniforms.uReflection.value = this.blank));
    this.plane.render(e, t, n, [this.drops]);
    ((this.uniforms.uReflection.value = this.target.texture), (this.uniforms.uMirror.value = 1));
  }
  done() {
    this.uniforms.uMirror.value = 0;
  }
};
