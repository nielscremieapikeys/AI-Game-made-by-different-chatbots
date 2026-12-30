// GLSL for the BAYSIDE ocean. Wave constants are generated from waves.js so the GPU and
// CPU share one spectrum. The shader uses the game's sky uniforms (uSunDir, uZenith,
// uHorizon, uSunColor, uNight) directly, so day/night, sunset colour and lightning stay
// in sync with DayNightSky and Weather.
import { DETAIL_WAVES, VERTEX_WAVE_COUNT, WAVES } from './waves.js';

const f = (n) => (Number.isInteger(n) ? n.toFixed(1) : Number(n).toFixed(6));

function glslWaves(max) {
  const list = WAVES.slice(0, max);
  return {
    count: list.length,
    directions: list.map((w) => `vec4(${f(w.dirX)}, ${f(w.dirZ)}, ${f(w.k)}, ${f(w.amplitude)})`).join(', '),
    motion: list.map((w) => `vec2(${f(w.omega)}, ${f(w.phase)})`).join(', '),
    steepness: list.map((w) => f(w.steepness)).join(', '),
  };
}

const vertexWaves = glslWaves(VERTEX_WAVE_COUNT);

const detailDirections = DETAIL_WAVES.map(
  (w) => `vec4(${f(w.dirX)}, ${f(w.dirZ)}, ${f(w.k)}, ${f(w.amplitude)})`,
).join(', ');
const detailMotion = DETAIL_WAVES.map((w) => `vec2(${f(w.omega)}, ${f(w.phase)})`).join(', ');

export const oceanVertexShader = /* glsl */ `
uniform float uWaveTime;
uniform float uWaveScale;
uniform float uChoppiness;
uniform float uWindAngle;
uniform sampler2D uSeabed;
uniform float uWorldSize;

varying vec3 vWorld;
varying float vDist;
varying vec3 vNormalW;
varying float vCrest;
varying float vDepth;

const vec4 WAVES[${vertexWaves.count}] = vec4[${vertexWaves.count}](${vertexWaves.directions});
const vec2 MOTION[${vertexWaves.count}] = vec2[${vertexWaves.count}](${vertexWaves.motion});
const float STEEP[${vertexWaves.count}] = float[${vertexWaves.count}](${vertexWaves.steepness});

float seabedVertex(vec2 uv) {
  if (uv.x < 0.0 || uv.x > 1.0 || uv.y < 0.0 || uv.y > 1.0) return -22.0;
  return texture2D(uSeabed, uv).r;
}

void main() {
  vec3 world = (modelMatrix * vec4(position, 1.0)).xyz;
  vec2 p = world.xz;
  float depth = -seabedVertex(p / uWorldSize + 0.5);

  // Waves flatten toward the beach and toward the LOD horizon (between dense rings).
  float shallow = smoothstep(0.08, 2.6, depth);
  float farFade = 1.0 - smoothstep(180.0, 520.0, length(p - cameraPosition.xz));
  float damp = shallow * farFade;

  float cr = cos(uWindAngle);
  float sr = sin(uWindAngle);
  vec3 offset = vec3(0.0);
  float gxx = 0.0;
  float gxz = 0.0;
  float gzz = 0.0;
  float hx = 0.0;
  float hz = 0.0;

  for (int i = 0; i < ${vertexWaves.count}; i++) {
    vec4 w = WAVES[i];
    vec2 dir = vec2(w.x * cr - w.y * sr, w.x * sr + w.y * cr);
    float k = w.z;
    float amp = w.w * uWaveScale * damp;
    float theta = k * dot(dir, p) - MOTION[i].x * uWaveTime + MOTION[i].y;
    float s = sin(theta);
    float c = cos(theta);
    float steep = STEEP[i] * uChoppiness;
    float ka = k * amp;
    offset.xz += dir * (steep * amp * c);
    offset.y += amp * s;
    gxx += steep * ka * dir.x * dir.x * s;
    gxz += steep * ka * dir.x * dir.y * s;
    gzz += steep * ka * dir.y * dir.y * s;
    hx += ka * dir.x * c;
    hz += ka * dir.y * c;
  }

  // Tangents of the Gerstner surface; normal = Tz x Tx.
  vec3 tangentX = vec3(1.0 - gxx, hx, -gxz);
  vec3 tangentZ = vec3(-gxz, hz, 1.0 - gzz);
  vec3 n = cross(tangentZ, tangentX);
  float nLen = length(n);
  vNormalW = nLen > 1e-5 ? n / nLen : vec3(0.0, 1.0, 0.0);
  vCrest = (gxx + gzz) * 2.2 + offset.y * 0.52;
  vDepth = depth;

  vec3 displaced = world + offset;
  vWorld = displaced;
  vDist = length(displaced.xz - cameraPosition.xz);
  gl_Position = projectionMatrix * viewMatrix * vec4(displaced, 1.0);
}
`;

export const oceanFragmentShader = /* glsl */ `
uniform vec3 uSunDir;
uniform vec3 uZenith;
uniform vec3 uHorizon;
uniform vec3 uSunColor;
uniform float uNight;
uniform float uOvercast;
uniform float uFlash;
uniform vec3 uMoonDir;

uniform float uWaveTime;
uniform float uWaveScale;
uniform float uChoppiness;
uniform float uWindAngle;
uniform float uRain;
uniform float uDetail;

uniform sampler2D uSeabed;
uniform float uWorldSize;
uniform float uSeabedSize;

uniform vec3 uFogColor;
uniform float uFogDensity;

uniform sampler2D uReflection;
uniform mat4 uReflMatrix;
uniform float uHasReflection;

uniform sampler2D uRefraction;
uniform sampler2D uSceneDepth;
uniform float uHasRefraction;
uniform vec2 uResolution;
uniform float uCameraNear;
uniform float uCameraFar;
uniform float uRefractionStrength;

uniform vec4 uFoamSources[16];
uniform int uFoamCount;

varying vec3 vWorld;
varying float vDist;
varying vec3 vNormalW;
varying float vCrest;
varying float vDepth;

const vec4 DETAIL[${DETAIL_WAVES.length}] = vec4[${DETAIL_WAVES.length}](${detailDirections});
const vec2 DETAIL_MOTION[${DETAIL_WAVES.length}] = vec2[${DETAIL_WAVES.length}](${detailMotion});

float hash21(vec2 p) {
  vec3 p3 = fract(vec3(p.xyx) * 0.1031);
  p3 += dot(p3, p3.yzx + 33.33);
  return fract((p3.x + p3.y) * p3.z);
}

float noise2(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  float a = hash21(i);
  float b = hash21(i + vec2(1.0, 0.0));
  float c = hash21(i + vec2(0.0, 1.0));
  float d = hash21(i + vec2(1.0, 1.0));
  return mix(mix(a, b, f.x), mix(c, d, f.x), f.y);
}

float fbm2(vec2 p) {
  float sum = 0.0;
  float amp = 0.5;
  for (int i = 0; i < 3; i++) {
    sum += amp * noise2(p);
    p = p * 2.03 + vec2(17.1, 9.2);
    amp *= 0.5;
  }
  return sum;
}

vec2 noiseGrad(vec2 p, float eps) {
  float n = noise2(p);
  float nx = noise2(p + vec2(eps, 0.0));
  float nz = noise2(p + vec2(0.0, eps));
  return vec2(nx - n, nz - n) / max(eps, 1e-4);
}

float seabedAt(vec2 uv) {
  if (uv.x < 0.0 || uv.x > 1.0 || uv.y < 0.0 || uv.y > 1.0) return -22.0;
  return texture2D(uSeabed, uv).r;
}

vec3 skyRadiance(vec3 d) {
  float up = clamp(d.y, 0.0, 1.0);
  vec3 col = mix(uHorizon, uZenith, pow(max(up, 0.0001), 0.52));
  float s = max(dot(d, uSunDir), 0.0);
  col += uSunColor * (pow(max(s, 0.0001), 9.0) * 0.18 + pow(max(s, 0.0001), 220.0) * 0.9);
  col = mix(col, uHorizon * 0.55, smoothstep(0.0, -0.25, d.y));
  float lum = dot(col, vec3(0.3, 0.5, 0.2));
  col = mix(col, vec3(lum * 0.72, lum * 0.76, lum * 0.83), clamp(uOvercast, 0.0, 1.0) * 0.8);
  return col;
}

float linearDepth(float d) {
  float z = d * 2.0 - 1.0;
  float denom = uCameraFar + uCameraNear - z * (uCameraFar - uCameraNear);
  return (2.0 * uCameraNear * uCameraFar) / max(denom, 0.0001);
}

void main() {
  vec2 p = vWorld.xz;
  vec2 bedUV = p / uWorldSize + 0.5;
  float bed = seabedAt(bedUV);
  float depth = -bed;
  if (depth < -0.4) discard;

  // Shoreline gradient: direction in which the water deepens (offshore).
  vec2 texel = vec2(1.0 / uSeabedSize);
  float bedX = seabedAt(bedUV + vec2(texel.x * 2.0, 0.0));
  float bedZ = seabedAt(bedUV + vec2(0.0, texel.y * 2.0));
  float meterStep = 2.0 * texel.x * uWorldSize;
  vec2 heightGrad = vec2(bedX - bed, bedZ - bed) / max(meterStep, 0.001);
  vec2 offshore = -heightGrad;
  float offshoreLen = length(offshore);
  vec2 offshoreDir = offshoreLen > 1e-5 ? offshore / offshoreLen : vec2(0.0, 1.0);

  // ---------- Surface normal: Gerstner base + analytic wavelets + noise ripples ----------
  float detailFade = uDetail * (1.0 - smoothstep(90.0, 620.0, vDist));
  vec2 grad = -vNormalW.xz / max(vNormalW.y, 0.25);
  float cr = cos(uWindAngle);
  float sr = sin(uWindAngle);

  for (int i = 0; i < ${DETAIL_WAVES.length}; i++) {
    vec4 w = DETAIL[i];
    vec2 dir = vec2(w.x * cr - w.y * sr, w.x * sr + w.y * cr);
    float k = w.z;
    float lambda = 6.2831853 / k;
    float theta = k * dot(dir, p) - DETAIL_MOTION[i].x * uWaveTime + DETAIL_MOTION[i].y;
    float fadeI = (1.0 - smoothstep(lambda * 22.0, lambda * 85.0, vDist)) * detailFade;
    grad += dir * (k * w.w * cos(theta)) * fadeI * (0.8 + 0.45 * uRain);
  }

  float rippleFade = detailFade * (1.0 - smoothstep(60.0, 260.0, vDist));
  float windBoost = 0.65 + 0.5 * uRain + 0.25 * max(uWaveScale - 1.0, 0.0);
  vec2 rp1 = p * 0.85 + vec2(uWaveTime * 0.55, -uWaveTime * 0.42);
  grad += noiseGrad(rp1, 0.14) * 0.052 * rippleFade * windBoost;
  vec2 rp2 = p * 2.4 + vec2(-uWaveTime * 0.75, -uWaveTime * 1.05);
  grad += noiseGrad(rp2, 0.11) * 0.03 * rippleFade * windBoost * (1.0 - smoothstep(25.0, 110.0, vDist));

  if (uRain > 0.02) {
    float rainFade = uDetail * (1.0 - smoothstep(26.0, 110.0, vDist));
    vec2 rp3 = p * 5.6 + vec2(uWaveTime * 1.45, -uWaveTime * 1.15);
    grad += noiseGrad(rp3, 0.16) * (0.12 * uRain * rainFade);
    vec2 rp4 = p * 11.0 + vec2(-uWaveTime * 2.1, uWaveTime * 1.6);
    grad += noiseGrad(rp4, 0.2) * (0.065 * uRain * rainFade * (1.0 - smoothstep(10.0, 45.0, vDist)));
  }

  vec3 N = normalize(vec3(-grad.x, 1.0, -grad.y));
  vec3 toCam = cameraPosition - vWorld;
  float camDist = length(toCam);
  vec3 V = toCam / max(camDist, 0.0001);
  float NdotV = clamp(dot(N, V), 0.0, 1.0);
  float om = 1.0 - NdotV;
  float om2 = om * om;
  float fresnel = 0.02 + 0.98 * om2 * om2 * om;
  // The far rings are flat: fade them toward a mirror of the sky so the horizon reads correctly.
  fresnel = max(fresnel, 0.85 * smoothstep(650.0, 3600.0, vDist));

  // ---------- Light from the shared sky ----------
  float overcast = clamp(uOvercast, 0.0, 1.0);
  float lightDay = clamp(uSunDir.y * 1.8 + 0.24, 0.05, 1.0);
  vec3 sunColor = uSunColor * (0.35 + 0.65 * lightDay) * (1.0 - 0.55 * overcast);

  // ---------- Planar reflection (or analytic sky fallback) ----------
  vec3 R = reflect(-V, N);
  R.y = abs(R.y) + 0.015;
  R = normalize(R);
  vec3 reflColor = skyRadiance(R);
  if (uHasReflection > 0.5) {
    vec4 proj = uReflMatrix * vec4(vWorld.x, 0.0, vWorld.z, 1.0);
    if (proj.w > 0.0001) {
      vec2 ruv = proj.xy / proj.w;
      float distort = mix(0.11, 0.035, smoothstep(0.0, 500.0, vDist));
      ruv += vec2(N.x, N.z) * distort;
      ruv = clamp(ruv, vec2(0.003), vec2(0.997));
      vec3 planar = texture2D(uReflection, ruv).rgb;
      float rough = clamp(uRain * 0.85 + overcast * 0.25, 0.0, 1.0) * (1.0 - smoothstep(350.0, 1200.0, vDist));
      if (rough > 0.02) {
        vec2 b = vec2(0.0045) * (0.6 + 0.8 * rough);
        vec3 p0 = texture2D(uReflection, clamp(ruv + vec2(b.x, 0.0), vec2(0.003), vec2(0.997))).rgb;
        vec3 p1 = texture2D(uReflection, clamp(ruv - vec2(b.x, 0.0), vec2(0.003), vec2(0.997))).rgb;
        vec3 p2 = texture2D(uReflection, clamp(ruv + vec2(0.0, b.y * 2.0), vec2(0.003), vec2(0.997))).rgb;
        vec3 p3 = texture2D(uReflection, clamp(ruv - vec2(0.0, b.y * 2.0), vec2(0.003), vec2(0.997))).rgb;
        planar = mix(planar, (p0 + p1 + p2 + p3 + planar) * 0.2, rough);
      }
      reflColor = planar;
    }
  }

  // ---------- Sun and moon glitter ----------
  float roughWeather = clamp(uRain + overcast * 0.5, 0.0, 1.0);
  vec3 H = normalize(uSunDir + V);
  float NdotH = max(dot(N, H), 0.0);
  float shininess = mix(520.0, 130.0, roughWeather);
  shininess *= mix(1.0, 0.35, smoothstep(140.0, 1000.0, vDist));
  float spec = pow(max(NdotH, 0.0001), shininess) * (shininess + 8.0) / 22.0;
  // NdotL cancels in the sun's specular lobe; only gate the glint on the sun being above the horizon.
  spec = min(spec, 42.0) * smoothstep(-0.02, 0.1, uSunDir.y);
  vec3 glint = sunColor * spec * 1.8;

  if (uMoonDir.y > 0.01) {
    vec3 Hm = normalize(uMoonDir + V);
    float mh = max(dot(N, Hm), 0.0);
    float msh = mix(900.0, 180.0, roughWeather);
    float moonSpec = min(pow(max(mh, 0.0001), msh) * (msh + 8.0) / 30.0, 20.0) * max(dot(N, uMoonDir), 0.0);
    glint += vec3(0.55, 0.66, 0.85) * moonSpec * 0.8 * clamp(uNight, 0.0, 1.0) * (1.0 - 0.7 * overcast);
  }

  // ---------- Depth-dependent water body ----------
  vec3 sigma = vec3(0.42, 0.105, 0.068) * (1.0 + 0.6 * overcast);
  float opticalPath = depth * (0.9 + 0.25 * smoothstep(2.0, 14.0, depth));
  vec3 transmittance = exp(-sigma * opticalPath);
  vec3 shallowTint = vec3(0.030, 0.325, 0.320);
  vec3 deepTint = vec3(0.0035, 0.060, 0.120);
  vec3 bodyTint = mix(shallowTint, deepTint, smoothstep(0.0, 10.0, depth));
  float ambient = 0.30 + 0.78 * lightDay;
  vec3 body = bodyTint * ambient;
  body += shallowTint * sunColor * (0.16 * lightDay);
  float sssView = pow(clamp(dot(V, -uSunDir), 0.0, 1.0), 3.0);
  float sssCrest = smoothstep(0.25, 1.15, vCrest) * (1.0 - 0.55 * overcast);
  body += vec3(0.05, 0.25, 0.21) * sunColor * sssView * sssCrest * 1.15;
  body = mix(body, vec3(0.035, 0.09, 0.10) * ambient, clamp(uRain, 0.0, 1.0) * 0.28);

  // ---------- Refraction of the scene behind the surface ----------
  vec3 transmitted = body * (1.0 - transmittance);
  if (uHasRefraction > 0.5) {
    vec2 screenUV = gl_FragCoord.xy / max(uResolution, vec2(1.0));
    vec2 offset = vec2(N.x, N.z) * (0.048 * uRefractionStrength / (1.0 + depth * 0.5));
    vec2 ruv = clamp(screenUV + offset, vec2(0.002), vec2(0.998));
    float waterZ = linearDepth(gl_FragCoord.z);
    float sceneZ = linearDepth(texture2D(uSceneDepth, ruv).x);
    if (sceneZ < waterZ - 0.02) {
      // The warped sample landed on something in front of the water (piling, boat): use the straight ray.
      ruv = clamp(screenUV, vec2(0.002), vec2(0.998));
    }
    vec3 refracted = texture2D(uRefraction, ruv).rgb;
    transmitted += refracted * transmittance;
  }

  float baseFresnel = clamp(fresnel, 0.0, 1.0);
  vec3 baseCol = mix(transmitted, reflColor, baseFresnel) + glint * (1.0 - 0.65 * overcast);

  // ---------- Foam ----------
  float n1 = fbm2(p * 0.32 + vec2(uWaveTime * 0.05, -uWaveTime * 0.04));
  float n2 = noise2(p * 1.9 + vec2(uWaveTime * 0.22, uWaveTime * 0.11));
  float n3 = noise2(p * 5.2 - vec2(uWaveTime * 0.35, uWaveTime * 0.2));
  float n4 = noise2(p * 11.0 + vec2(uWaveTime * 0.5, -uWaveTime * 0.31));
  float foamNoise = smoothstep(0.4, 0.82, n2 * 0.55 + n3 * 0.45 + n1 * 0.22);
  float fineGrain = 0.72 + 0.28 * smoothstep(0.25, 0.75, n4 * 0.7 + n2 * 0.4);

  // Swash line at the water's edge.
  float swash = 0.2 + 0.17 * sin(uWaveTime * 0.8 + n1 * 6.0 + p.x * 0.031 + p.y * 0.043);
  float edgeBand = 1.0 - smoothstep(0.03, swash + 0.1 + n3 * 0.06, depth);
  float lip = 1.0 - smoothstep(0.03, 0.1, depth);
  float edgeFoam = max(edgeBand * (0.3 + 0.64 * foamNoise), lip * 0.8 * (0.5 + 0.5 * n2));
  edgeFoam *= smoothstep(-0.08, 0.06, depth) * fineGrain;

  // Rolling breakers: bands move shoreward (depth decreases as time grows) in shallow water.
  float along = dot(p, vec2(-offshoreDir.y, offshoreDir.x));
  float phase = depth * 3.1 + uWaveTime * 1.45 + sin(along * 0.055) * 1.7 + n1 * 2.6;
  float breaking = smoothstep(0.6, 0.98, sin(phase));
  float breakerZone = smoothstep(0.18, 0.7, depth) * (1.0 - smoothstep(1.7, 4.4, depth));
  float breakerFoam = breaking * breakerZone * (0.16 + 0.6 * foamNoise * foamNoise + 0.16 * n4)
    * (0.55 + 0.45 * clamp(uWaveScale, 1.0, 1.6));

  // Whitecaps on compressed crests, driven by weather.
  float whitecapAmt = clamp(0.08 + (0.85 * max(uWaveScale - 1.0, 0.0)) / 0.55 + 0.5 * uRain, 0.0, 1.0);
  float crestNoise = fbm2(p * 0.55 + vec2(uWaveTime * 0.16, uWaveTime * 0.10));
  float crestMask = smoothstep(0.62, 1.06, vCrest + crestNoise * 0.5 + (n2 - 0.5) * 0.25);
  float whitecap = crestMask * whitecapAmt * fineGrain * (1.0 - smoothstep(140.0, 560.0, vDist));

  // Foam rings around piers, pilings and hulls.
  float objectFoam = 0.0;
  for (int i = 0; i < 16; i++) {
    if (i >= uFoamCount) break;
    vec4 src = uFoamSources[i];
    vec2 d = p - src.xy;
    float dl = length(d);
    float wobble = 1.0 + 0.16 * sin(uWaveTime * 1.6 + src.x * 0.31 + src.y * 0.23 + atan(d.y, d.x) * 3.0);
    float ring = 1.0 - smoothstep(src.z * 0.5 * wobble, src.z * 1.55 * wobble, dl);
    objectFoam = max(objectFoam, ring * src.w);
  }
  objectFoam *= (0.36 + 0.74 * foamNoise) * fineGrain * (0.72 + 0.28 * sin(uWaveTime * 1.25 + p.x * 0.21 + p.y * 0.17));
  objectFoam *= 1.0 - smoothstep(90.0, 320.0, vDist);

  float splash = smoothstep(0.87, 0.99, noise2(p * 6.5 + vec2(uWaveTime * 1.7, -uWaveTime * 1.3)))
    * uRain * (1.0 - smoothstep(18.0, 70.0, vDist));
  float foam = max(max(edgeFoam, breakerFoam), max(whitecap, objectFoam));
  foam = clamp(max(foam, splash * 0.55), 0.0, 1.0);

  vec3 foamColor = vec3(0.84, 0.88, 0.90) * (0.09 + 0.91 * lightDay) * (1.0 - 0.18 * overcast);
  foamColor += uSunColor * 0.10 * lightDay;
  foamColor += vec3(0.10, 0.12, 0.15) * uFlash * 2.0 * (0.4 + 0.6 * foam);

  // ---------- Composite ----------
  vec3 color = mix(baseCol, foamColor, foam);
  float alpha = 1.0;

  if (uHasRefraction < 0.5) {
    // Forward-blended fallback (low quality or no refraction target): premultiplied output.
    float transLuma = dot(transmittance, vec3(0.3, 0.5, 0.2));
    float clearPart = (1.0 - baseFresnel) * (1.0 - foam) * clamp(transLuma, 0.0, 1.0);
    alpha = clamp(1.0 - clearPart, 0.0, 1.0);
    if (alpha < 0.004) discard;
  }

  float fogDistance = max(vDist, 0.0);
  float fog = 1.0 - exp(-uFogDensity * uFogDensity * fogDistance * fogDistance);
  fog = clamp(fog, 0.0, 1.0);
  color = mix(color, uFogColor, fog);
  alpha = max(alpha, fog);

  // Sanitise NaNs/negatives so a single bad pixel can never poison the bloom chain.
  color = vec3(
    color.r >= 0.0 ? min(color.r, 128.0) : 0.0,
    color.g >= 0.0 ? min(color.g, 128.0) : 0.0,
    color.b >= 0.0 ? min(color.b, 128.0) : 0.0
  );

  gl_FragColor = vec4(color, clamp(alpha, 0.0, 1.0));
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}
`;

export function buildOceanShaders() {
  return { vertexShader: oceanVertexShader, fragmentShader: oceanFragmentShader };
}
