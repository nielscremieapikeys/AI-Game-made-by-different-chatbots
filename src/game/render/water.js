// Recovered from archive/Bayside Island Garage Edition.html (production bundle). Edit freely: this is now the source of truth.
import {
  BufferGeometry,
  CatmullRomCurve3,
  Color,
  DataTexture,
  Float32BufferAttribute,
  LinearFilter,
  Matrix4,
  Mesh,
  ShaderMaterial,
  Vector3,
} from 'three';
import { a7 } from '../world/layout.js';
import { xT } from '../ui/mapDrawing.js';
import { dO } from './postprocessing.js';
import { SEA_LEVEL } from './reflections/config.js';
import { RAIN_RIPPLE_GLSL } from './rainGlsl.js';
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
// Planar mirror of the sea, filled by the reflection system on high quality.
uniform sampler2D uSeaMirror;
uniform mat4 uSeaMirrorMatrix;
uniform float uSeaMirrorAmount;
uniform float uRain;
uniform float uChop;
${RAIN_RIPPLE_GLSL}
varying vec3 vWorld;
varying float vDist;
float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float noise(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + 1.0), f.x), f.y);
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
  // Fine ripples from drifting noise.
  float e = 0.12;
  for (int i = 0; i < 2; i++) {
    float s = i == 0 ? 0.55 : 1.7;
    vec2 p = vWorld.xz * s + uTime * (i == 0 ? vec2(0.4, -0.5) : vec2(-0.7, -0.35));
    float h = noise(p);
    slope += vec2(noise(p + vec2(e, 0.0)) - h, noise(p + vec2(0.0, e)) - h) / e * (i == 0 ? 0.11 : 0.06) * (1.0 + uChop * 1.4) * (1.0 - smoothstep(60.0, 300.0, vDist));
  }
  slope *= fade;
  // Raindrop rings near the camera (Module 13).
  if (uRain > 0.01 && vDist < 55.0) slope += rainRipple(vWorld.xz * 0.8, uTime) * uRain * (1.0 - smoothstep(25.0, 55.0, vDist));
  vec3 n = normalize(vec3(-slope.x, 1.0, -slope.y));
  vec3 v = normalize(cameraPosition - vWorld);
  float nv = max(dot(n, v), 0.0);
  float om = clamp(1.0 - nv, 0.0, 1.0);
  float om2 = om * om;
  float fresnel = 0.02 + 0.98 * (om2 * om2 * om);

  float daylight = clamp(uSunDir.y * 2.0 + 0.25, 0.04, 1.0);
  vec3 shallow = vec3(0.035, 0.36, 0.34);
  vec3 mid = vec3(0.008, 0.17, 0.24);
  vec3 deep = vec3(0.002, 0.040, 0.095);
  vec3 body = mix(shallow, mid, smoothstep(0.3, 3.5, depth));
  body = mix(body, deep, smoothstep(3.0, 11.0, depth));
  body *= (0.9 + 0.2 * noise(vWorld.xz * 0.018)) * daylight;

  vec3 r = reflect(-v, n);
  r.y = abs(r.y);
  vec3 reflected = skyBase(r);
  if (uSeaMirrorAmount > 0.0) {
    // Shore, buildings and boats from the planar mirror, bent by the waves.
    vec4 m = uSeaMirrorMatrix * vec4(vWorld.x, ${SEA_LEVEL.toFixed(3)}, vWorld.z, 1.0);
    if (m.w > 0.0) {
      vec2 uv = m.xy / m.w + n.xz * (0.05 / (1.0 + vDist * 0.02));
      vec2 inside = smoothstep(vec2(0.0), vec2(0.04), uv) * (1.0 - smoothstep(vec2(0.96), vec2(1.0), uv));
      float lod = clamp(log2(1.0 + vDist * 0.03), 0.0, 3.5);
      vec3 seen = textureLod(uSeaMirror, clamp(uv, 0.001, 0.999), lod).rgb;
      reflected = mix(reflected, seen, uSeaMirrorAmount * inside.x * inside.y);
    }
  }
  vec3 col = mix(body, reflected, clamp(fresnel, 0.0, 0.85));
  float spec = pow(max(dot(r, uSunDir), 0.0001), 380.0);
  col += uSunColor * spec * 5.0 * step(0.0, uSunDir.y);

  // Surf: a breaking line at the water's edge plus waves rolling in.
  float n1 = noise(vWorld.xz * 0.45 + uTime * 0.25);
  float edge = 1.0 - smoothstep(0.02, 0.42 + 0.18 * sin(uTime * 0.9 + vWorld.x * 0.07), depth);
  float roll = smoothstep(0.9, 1.0, sin(depth * 4.6 + uTime * 1.35 + n1 * 1.3)) * (1.0 - smoothstep(0.4, 1.6, depth));
  float lace = noise(vWorld.xz * 2.6 + uTime * 0.4) * noise(vWorld.xz * 0.9 - uTime * 0.2);
  float foam = clamp(edge * (0.55 + n1) + roll * lace * 2.0, 0.0, 1.0);
  col = mix(col, vec3(0.82, 0.86, 0.86) * daylight, foam);

  float alpha = mix(0.35, 0.985, smoothstep(0.0, 2.4, depth));
  alpha = max(max(alpha, foam), fresnel);
  alpha *= smoothstep(-0.45, 0.0, depth);
  float fd = uFogDensity * vDist;
  float fog = 1.0 - exp(-(fd * fd));
  col = mix(col, uFogColor, fog);
  gl_FragColor = vec4(col, max(alpha, fog));
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`;
/**
 * Dense near-field water tessellation preserves the short wind waves around
 * the player. Beyond the 360 m detailed zone the rings expand geometrically,
 * keeping the distant ocean inexpensive while retaining a continuous horizon.
 */
export function createWaterGeometry() {
  const radii = [0];
  for (let radius = 4; radius <= 360; radius += 4) radii.push(radius);

  let radius = radii[radii.length - 1];
  while (radius < 9000) {
    radius = Math.min(9000, radius * 1.065);
    radii.push(radius);
  }

  const segments = 512;
  const vertices = [];
  const indices = [];
  for (const ringRadius of radii) {
    for (let segment = 0; segment < segments; segment += 1) {
      const angle = (segment / segments) * Math.PI * 2;
      vertices.push(Math.cos(angle) * ringRadius, 0, Math.sin(angle) * ringRadius);
    }
  }

  for (let ring = 0; ring < radii.length - 1; ring += 1) {
    for (let segment = 0; segment < segments; segment += 1) {
      const a = ring * segments + segment;
      const b = ring * segments + ((segment + 1) % segments);
      const c = a + segments;
      const d = b + segments;
      indices.push(a, b, c, b, d, c);
    }
  }

  const geometry = new BufferGeometry();
  geometry.setAttribute('position', new Float32BufferAttribute(vertices, 3));
  geometry.setIndex(indices);
  geometry.computeBoundingSphere();
  return geometry;
}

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
          uSeaMirror: { value: null },
          uSeaMirrorMatrix: { value: new Matrix4() },
          uSeaMirrorAmount: { value: 0 },
          uRain: { value: 0 },
          uChop: { value: 0 },
        },
        vertexShader: CA,
        fragmentShader: wA,
        transparent: !0,
      })),
      (this.mesh = new Mesh(
        createWaterGeometry(),
        this.material,
      )),
      (this.mesh.frustumCulled = !1),
      (this.mesh.renderOrder = 2),
      e.add(this.mesh));
  }
  /** Rain rings and wind chop; both 0..1. */
  setWeather({ rain = 0, wind = 0 } = {}) {
    this.material.uniforms.uRain.value = rain;
    this.material.uniforms.uChop.value = Math.max(0, wind - 0.22);
  }
  update(e, t) {
    (this.mesh.position.set(Math.round(e.position.x / 4) * 4, 0, Math.round(e.position.z / 4) * 4),
      this.material.uniforms.uFogColor.value.copy(t.color),
      (this.material.uniforms.uFogDensity.value = t.density),
      this.sky.uniforms.uSunDir.value.copy(this.sky.sunDir));
  }
};
export var EA = 0.04;
