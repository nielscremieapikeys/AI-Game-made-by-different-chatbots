// Procedural sky dome shader and day-phase palette.
// Pure strings/data so the lighting model can be reviewed and tested without a GL context.

export const SKY_KEYS = [
  { e: -1, zenith: `#040817`, horizon: `#121c33`, sun: `#000000`, light: 0, hemi: 0.72 },
  { e: -0.16, zenith: `#09152e`, horizon: `#273154`, sun: `#1a0a05`, light: 0, hemi: 0.68 },
  { e: 0, zenith: `#263f70`, horizon: `#e69162`, sun: `#ff8840`, light: 0.55, hemi: 0.66 },
  { e: 0.2, zenith: `#3b70b6`, horizon: `#f2c8a0`, sun: `#ffbb72`, light: 2.35, hemi: 0.84 },
  { e: 0.5, zenith: `#2c69be`, horizon: `#c6dcee`, sun: `#ffe8c2`, light: 2.95, hemi: 0.98 },
  { e: 1, zenith: `#1d5db8`, horizon: `#b9d6ee`, sun: `#fff3df`, light: 3.15, hemi: 1.05 },
];

export const MOON_DIRECTION = [-0.35, 0.8, 0.45];

export const SKY_FRAGMENT = `
uniform vec3 uSunDir;
uniform vec3 uZenith;
uniform vec3 uHorizon;
uniform vec3 uSunColor;
uniform vec3 uMoonDir;
uniform float uTime;
uniform float uNight;
uniform float uCloud;
uniform float uDisc;
varying vec3 vDir;

float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float noise(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), f.x), mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), f.x), f.y);
}
float fbm(vec2 p) {
  float a = 0.5, s = 0.0;
  for (int i = 0; i < 4; i++) { s += a * noise(p); p = p * 2.07 + vec2(3.1, 1.7); a *= 0.5; }
  return s;
}
vec3 skyBase(vec3 d) {
  float up = clamp(d.y, 0.0, 1.0);
  vec3 col = mix(uHorizon, uZenith, pow(up, 0.52));
  float s = max(dot(d, uSunDir), 0.0);
  col += uSunColor * (pow(s, 8.0) * 0.12 + pow(s, 64.0) * 0.2 + pow(s, 420.0) * 0.7);
  col = mix(col, uHorizon * 0.62, smoothstep(0.0, -0.22, d.y));
  return col;
}
void main() {
  vec3 d = normalize(vDir);
  vec3 col = skyBase(d);
  float s = max(dot(d, uSunDir), 0.0);
  float above = smoothstep(-0.03, 0.03, uSunDir.y);
  col += uSunColor * smoothstep(0.99955, 0.9998, s) * 14.0 * uDisc * above;

  float cover = 0.0;
  if (d.y > -0.02) {
    vec2 p = d.xz / (max(d.y, 0.0) + 0.16) * 1.15 + vec2(uTime * 0.007, uTime * 0.0025);
    float base = fbm(p * 1.35);
    float detail = fbm(p * 3.15 + vec2(7.1, 2.3));
    float cloud = base * 0.78 + detail * 0.22;
    float c = smoothstep(uCloud, uCloud + 0.30, cloud);
    float lit = smoothstep(0.3, 0.82, base * 0.6 + detail * 0.5 + 0.08);
    vec3 cloudLight = mix(vec3(1.0), vec3(0.28, 0.34, 0.48), uNight);
    float storm = 1.0 - smoothstep(0.08, 0.34, uCloud);
    vec3 cloudBright = mix(uHorizon, cloudLight, 0.5) + uSunColor * (0.3 + 0.42 * pow(s, 2.5)) * (1.0 - uNight * 0.85);
    vec3 cloudDark = mix(uZenith * 0.6, uHorizon * 0.62, 0.45);
    // Heavy overcast decks are darker but retain a little sunlit cloud structure.
    cloudBright *= mix(1.0, 0.58, storm);
    cloudDark *= mix(1.0, 0.7, storm);
    vec3 cloudCol = mix(cloudDark, cloudBright * mix(1.0, 0.8, storm), lit);
    cloudCol += uSunColor * pow(s, 6.0) * (1.0 - base) * 0.22;
    cover = c * smoothstep(-0.01, 0.17, d.y);
    col = mix(col, cloudCol, cover);
    // A soft horizon haze hides hard cloud bases in the distance.
    col = mix(col, uHorizon * 1.03, pow(1.0 - clamp(d.y, 0.0, 1.0), 7.0) * 0.32);

    // Sparse, slowly twinkling stars only where the cloud cover is open.
    vec3 q = floor(d * 470.0);
    float star = step(0.9974, hash(q.xy + q.z * 17.0));
    float twinkle = 0.68 + 0.32 * sin(uTime * 2.1 + hash(q.xy) * 31.0);
    col += vec3(0.82, 0.89, 1.0) * star * twinkle * uNight * (1.0 - c) * smoothstep(0.06, 0.3, d.y);
  }

  // Moon disc and halo share the same direction as the night directional light.
  float m = max(dot(d, uMoonDir), 0.0);
  col += vec3(0.78, 0.86, 1.0) * (smoothstep(0.9992, 0.99965, m) * 3.6 + pow(m, 64.0) * 0.14) * uNight * (1.0 - cover * 0.85);

  // Crepuscular sun shafts: cheap angular modulation around the sun, only when
  // it sits low in the sky and is not hidden behind heavy overcast.
  float azDelta = atan(d.z, d.x) - atan(uSunDir.z, uSunDir.x);
  azDelta = atan(sin(azDelta), cos(azDelta));
  float shaftNoise = fbm(vec2(azDelta * 5.5, d.y * 2.2 + uTime * 0.03));
  float shafts = pow(0.5 + 0.5 * sin(azDelta * 19.0 + shaftNoise * 6.0), 5.0);
  float lowSun = smoothstep(0.42, 0.08, abs(uSunDir.y)) * smoothstep(-0.02, 0.02, uSunDir.y);
  float sunVis = smoothstep(0.08, 0.34, uCloud);
  col += uSunColor * shafts * pow(s, 4.0) * lowSun * sunVis * (1.0 - cover * 0.85) * (1.0 - uNight) * 0.38;

  // Subtle blue-noise style dither to avoid broad gradient banding.
  col += (hash(gl_FragCoord.xy * 0.73) - 0.5) * 0.006;
  gl_FragColor = vec4(max(col, 0.0), 1.0);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}
`;
