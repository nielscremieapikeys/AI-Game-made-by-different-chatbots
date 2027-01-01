// Recovered from archive/Bayside Island Garage Edition.html (production bundle). Edit freely: this is now the source of truth.
import {
  BufferGeometry,
  CatmullRomCurve3,
  Color,
  DataTexture,
  Float32BufferAttribute,
  LinearFilter,
  Mesh,
  ShaderMaterial,
  Vector3,
} from 'three';
import { a7 } from '../world/layout.js';
import { xT } from '../ui/mapDrawing.js';
import { dO } from './postprocessing.js';
export function bA(e) {
  let t = new CatmullRomCurve3(
      e.points.map(([e, t]) => new Vector3(e, 0, t)),
      !1,
      `centripetal`,
    ),
    n = t.getLength(),
    r = Math.max(2, Math.ceil(n / 4)),
    i = t.getSpacedPoints(r),
    a = i.map((e) => xT(e.x, e.z));
  (e.startHeight !== void 0 && (a[0] = e.startHeight), e.endHeight !== void 0 && (a[r] = e.endHeight));
  let o = e.sidewalk ? 10 : 30;
  for (let e = 0; e < 7; e++) {
    let e = a.slice();
    for (let t = 1; t < r; t++) {
      let n = Math.min(o, t, r - t),
        i = 0;
      for (let e = t - n; e <= t + n; e++) i += a[e];
      e[t] = i / (2 * n + 1);
    }
    a = e;
  }
  return {
    def: e,
    points: i.map((e, t) => {
      let o = i[Math.max(0, t - 1)],
        s = i[Math.min(r, t + 1)],
        c = Math.hypot(s.x - o.x, s.z - o.z) || 1;
      return { x: e.x, y: a[t] ?? 3, z: e.z, tx: (s.x - o.x) / c, tz: (s.z - o.z) / c, s: (n * t) / r };
    }),
    halfTotal: 6 + (e.sidewalk ? 3 : 0),
  };
}
var xA = -12;
var SA = `
uniform float uTime;
uniform sampler2D uSeabed;
float seabed(vec2 p) {
  vec2 uv = p / ${a7.toFixed(1)} + 0.5;
  if (uv.x < 0.0 || uv.x > 1.0 || uv.y < 0.0 || uv.y > 1.0) return ${xA.toFixed(1)};
  return texture2D(uSeabed, uv).r * ${(18).toFixed(1)} + ${xA.toFixed(1)};
}
// direction.xy, wavelength, amplitude
const vec4 W[5] = vec4[5](
  vec4(0.10, -1.0, 38.0, 0.20), vec4(-0.45, -0.9, 21.0, 0.11), vec4(0.6, -0.8, 13.0, 0.065),
  vec4(-0.9, 0.3, 7.5, 0.030), vec4(0.8, 0.55, 4.6, 0.018));
`;
var CA = `
${SA}
varying vec3 vWorld;
varying float vDist;
void main() {
  vec3 p = (modelMatrix * vec4(position, 1.0)).xyz;
  float dist = length(p.xz - cameraPosition.xz);
  float damp = smoothstep(0.0, 4.0, -seabed(p.xz)) * (1.0 - smoothstep(350.0, 900.0, dist));
  vec3 off = vec3(0.0);
  for (int i = 0; i < 5; i++) {
    vec2 d = normalize(W[i].xy);
    float k = 6.28318 / W[i].z;
    float f = k * dot(d, p.xz) - sqrt(9.81 * k) * uTime;
    off.y += W[i].w * sin(f);
    off.xz += d * W[i].w * 0.6 * cos(f);
  }
  p += off * damp;
  vWorld = p;
  vDist = dist;
  gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.0);
}`;
var wA = `
${SA}
${dO}
uniform vec3 uFogColor;
uniform float uFogDensity;
uniform float uNight;
uniform float uCloud;
uniform vec3 uMoonDir;
varying vec3 vWorld;
varying float vDist;
float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float noise(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + 1.0), f.x), f.y);
}
float waterFbm(vec2 p) {
  float a = 0.55, s = 0.0;
  for (int i = 0; i < 3; i++) { s += a * noise(p); p = p * 2.07 + vec2(1.7, 4.2); a *= 0.48; }
  return s;
}
vec3 waterSky(vec3 r) {
  vec3 base = skyBase(r);
  float up = clamp(r.y, 0.0, 1.0);
  if (up > 0.001) {
    vec2 p = r.xz / (up + 0.22) * 1.3 + vec2(uTime * 0.006, 0.0);
    float c = smoothstep(uCloud * 0.92, uCloud + 0.34, waterFbm(p * 1.55));
    vec3 cloudLight = mix(vec3(1.0), vec3(0.30, 0.37, 0.52), uNight);
    vec3 cloudCol = mix(uHorizon * 0.62, mix(uHorizon, cloudLight, 0.55) + uSunColor * (0.25 + 0.35 * uSunColor.r), 0.5 + 0.5 * waterFbm(p * 3.0));
    base = mix(base, cloudCol, c * 0.88 * smoothstep(0.0, 0.22, up));
  }
  return base;
}
void main() {
  float bed = seabed(vWorld.xz);
  float depth = -bed;
  if (depth < -0.45) discard;

  vec2 slope = vec2(0.0);
  float fade = 1.0 - smoothstep(200.0, 1400.0, vDist) * 0.8;
  for (int i = 0; i < 5; i++) {
    vec2 d = normalize(W[i].xy);
    float k = 6.28318 / W[i].z;
    float f = k * dot(d, vWorld.xz) - sqrt(9.81 * k) * uTime;
    slope += d * k * W[i].w * cos(f);
  }
  // Fine wind ripples from drifting noise (two scales).
  float e = 0.12;
  for (int i = 0; i < 2; i++) {
    float s = i == 0 ? 0.55 : 1.7;
    vec2 p = vWorld.xz * s + uTime * (i == 0 ? vec2(0.4, -0.5) : vec2(-0.7, -0.35));
    float h = noise(p);
    slope += vec2(noise(p + vec2(e, 0.0)) - h, noise(p + vec2(0.0, e)) - h) / e * (i == 0 ? 0.12 : 0.065) * (1.0 - smoothstep(80.0, 420.0, vDist));
  }
  slope *= fade;
  vec3 n = normalize(vec3(-slope.x, 1.0, -slope.y));
  vec3 v = normalize(cameraPosition - vWorld);
  float nv = max(dot(n, v), 0.0);
  float fresnel = 0.02 + 0.98 * pow(1.0 - nv, 5.0);

  float daylight = clamp(uSunDir.y * 2.1 + 0.26, 0.09, 1.0);
  vec3 shallow = vec3(0.045, 0.37, 0.35);
  vec3 mid = vec3(0.010, 0.18, 0.25);
  vec3 deep = vec3(0.003, 0.048, 0.11);
  vec3 body = mix(shallow, mid, smoothstep(0.3, 3.5, depth));
  body = mix(body, deep, smoothstep(3.0, 11.0, depth));
  body *= (0.88 + 0.24 * noise(vWorld.xz * 0.018 + uTime * 0.01)) * (daylight + 0.05);
  // Warm subsurface scatter where sunlight enters shallow crests.
  float sss = pow(max(dot(v, -uSunDir), 0.0), 3.0) * smoothstep(0.0, 1.2, depth) * (1.0 - smoothstep(1.2, 4.5, depth));
  body += vec3(0.025, 0.23, 0.20) * sss * daylight * 0.35;

  vec3 r = reflect(-v, n);
  r.y = abs(r.y);
  vec3 refl = waterSky(r);
  float reflWeight = clamp(fresnel + 0.05 * (1.0 - uNight), 0.0, 0.92);
  vec3 col = mix(body, refl, reflWeight);

  float sd = max(dot(r, uSunDir), 0.0);
  col += uSunColor * (pow(sd, 520.0) * 6.0 + pow(sd, 42.0) * 0.3) * smoothstep(-0.02, 0.08, uSunDir.y);
  float md = max(dot(r, uMoonDir), 0.0);
  col += vec3(0.72, 0.82, 1.0) * pow(md, 160.0) * 1.6 * uNight;

  // Breaking foam at the shoreline plus rolling crests.
  float n1 = noise(vWorld.xz * 0.45 + uTime * 0.25);
  float n2 = noise(vWorld.xz * 1.7 - uTime * 0.3);
  float edge = 1.0 - smoothstep(0.015, 0.36 + 0.2 * sin(uTime * 0.9 + vWorld.x * 0.07) + (n1 * 0.5 + n2 * 0.5) * 0.26, depth);
  float roll = smoothstep(0.9, 1.0, sin(depth * 5.2 + uTime * 1.35 + n1 * 1.3)) * (1.0 - smoothstep(0.4, 1.8, depth));
  float lace = noise(vWorld.xz * 3.1 + uTime * 0.45) * noise(vWorld.xz * 1.1 - uTime * 0.2);
  float foam = clamp(edge * (0.62 + 0.38 * n1) + roll * lace * 2.2, 0.0, 1.0);
  col = mix(col, vec3(0.86, 0.90, 0.90) * (daylight * 0.95 + uNight * 0.16), foam * 0.92);

  float alpha = mix(0.35, 0.985, smoothstep(0.0, 2.4, depth));
  alpha = max(max(alpha, foam), fresnel);
  alpha *= smoothstep(-0.45, 0.0, depth);
  float fog = 1.0 - exp(-pow(uFogDensity * vDist, 2.0));
  col = mix(col, uFogColor, fog);
  gl_FragColor = vec4(col, max(alpha, fog));
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`;
export var TA = class {
  sky;
  mesh;
  material;
  constructor(e, t) {
    ((this.sky = t),
      (this.material = new ShaderMaterial({
        uniforms: {
          ...t.uniforms,
          uSeabed: {
            value: (function (e) {
              let t = new Uint8Array(e * e * 4);
              for (let n = 0; n < e; n++)
                for (let r = 0; r < e; r++) {
                  let i = ((r + 0.5) / e - 0.5) * a7,
                    a = ((n + 0.5) / e - 0.5) * a7,
                    o = Math.max(0, Math.min(1, (xT(i, a) - xA) / 18));
                  t.set([o * 255, 0, 0, 255], (n * e + r) * 4);
                }
              let n = new DataTexture(t, e, e);
              return ((n.magFilter = n.minFilter = LinearFilter), (n.needsUpdate = !0), n);
            })(768),
          },
          uFogColor: { value: new Color() },
          uFogDensity: { value: 4e-4 },
        },
        vertexShader: CA,
        fragmentShader: wA,
        transparent: !0,
      })),
      (this.mesh = new Mesh(
        (function () {
          let e = [0],
            t = 0,
            n = 1.6;
          for (; t < 9e3;) ((t += n), e.push(t), (n *= 1.065));
          let r = [],
            i = [];
          for (let t of e)
            for (let e = 0; e < 144; e++) {
              let n = (e / 144) * Math.PI * 2;
              r.push(Math.cos(n) * t, 0, Math.sin(n) * t);
            }
          for (let t = 0; t < e.length - 1; t++)
            for (let e = 0; e < 144; e++) {
              let n = t * 144 + e,
                r = t * 144 + ((e + 1) % 144),
                a = n + 144,
                o = r + 144;
              i.push(n, r, a, r, o, a);
            }
          let a = new BufferGeometry();
          return (a.setAttribute(`position`, new Float32BufferAttribute(r, 3)), a.setIndex(i), a);
        })(),
        this.material,
      )),
      (this.mesh.frustumCulled = !1),
      (this.mesh.renderOrder = 2),
      e.add(this.mesh));
  }
  update(e, t) {
    (this.mesh.position.set(Math.round(e.position.x / 4) * 4, 0, Math.round(e.position.z / 4) * 4),
      this.material.uniforms.uFogColor.value.copy(t.color),
      (this.material.uniforms.uFogDensity.value = t.density),
      this.sky.uniforms.uSunDir.value.copy(this.sky.sunDir));
  }
};
export var EA = 0.04;
