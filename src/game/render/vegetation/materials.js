// MeshStandardMaterial + a small patch for wind, dithered LOD, translucency and wetness, so
// vegetation keeps the game's PBR lighting, cascaded shadows and fog.
import { DoubleSide, MeshDepthMaterial, MeshStandardMaterial, RGBADepthPacking, Vector2, Vector3, Color } from 'three';

export function createVegetationUniforms() {
  return {
    uVegWindDir: { value: new Vector2(1, 0) },
    uVegStrength: { value: 0.3 },
    uVegTravel: { value: 0 },
    uVegPhase: { value: 0 },
    uVegEye: { value: new Vector3() },
    uVegPush: { value: new Vector3(1e6, 0, 1e6) },
    uVegSunDir: { value: new Vector3(0, 1, 0) },
    uVegSunColor: { value: new Color(1, 1, 1) },
    uVegWet: { value: 0 },
  };
}

const VERTEX_HEAD = `
uniform vec2 uVegWindDir; uniform float uVegStrength; uniform float uVegTravel; uniform float uVegPhase;
uniform vec3 uVegEye; uniform vec3 uVegPush; uniform vec4 uVegFade; uniform vec2 uVegSway;
#ifdef VEG_PARTS
attribute vec4 vegWind;
#endif
varying float vVegIn; varying float vVegOut; varying float vVegThin;
float vegHash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float vegNoise(vec2 p) {
  vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(vegHash(i), vegHash(i + vec2(1, 0)), f.x), mix(vegHash(i + vec2(0, 1)), vegHash(i + 1.0), f.x), f.y);
}
`;

const VERTEX_BODY = `
{
  vec3 vegOrigin = vec3(0.0); mat3 vegBasis = mat3(1.0);
  #ifdef USE_INSTANCING
    vegOrigin = instanceMatrix[3].xyz; vegBasis = mat3(instanceMatrix);
  #endif
  #ifdef VEG_PARTS
    vec4 vw = vegWind;
  #else
    vec4 vw = vec4(0.0);
  #endif
  float vegDist = distance(vegOrigin.xz, uVegEye.xz);
  vVegIn = smoothstep(uVegFade.x, uVegFade.y, vegDist);
  vVegOut = smoothstep(uVegFade.z, uVegFade.w, vegDist);
  vVegThin = vw.w;
  vec3 local = vegBasis * transformed;
  vec3 at = vegOrigin + local;
  float h = max(local.y, 0.0);
  float ph = vegHash(vegOrigin.xz) * 6.2831;
  // Gust fronts roll across the land along the wind; no two plants move together.
  vec2 gp = vegOrigin.xz - uVegWindDir * uVegTravel;
  float gust = vegNoise(gp * 0.045) * 0.7 + vegNoise(gp * 0.19 + 7.0) * 0.3;
  float force = uVegStrength * (0.35 + 1.3 * gust);
  float bendW = clamp(h / uVegSway.x, 0.0, 1.5); bendW *= bendW;
  float sway = sin(uVegPhase * 1.7 + ph) * 0.35 + sin(uVegPhase * 3.1 + ph * 2.3) * 0.15;
  vec2 across = vec2(-uVegWindDir.y, uVegWindDir.x);
  vec2 off = (uVegWindDir * (force * (1.0 + sway)) + across * sway * uVegStrength * 0.45) * bendW * uVegSway.y;
  vec3 move = vec3(off.x, -dot(off, off) / max(uVegSway.x, 0.2) * 0.5, off.y);
  float br = sin(uVegPhase * 2.6 + vw.z * 6.2831 + ph);
  move += vec3(uVegWindDir.x * br * 0.5, br * 0.7, uVegWindDir.y * br * 0.5) * vw.x * force * min(uVegSway.y, 0.3) * 0.45;
  float fl = uVegPhase * 8.0 + vw.z * 17.0;
  move += vec3(sin(fl + at.x * 2.7), cos(fl * 1.3 + at.z * 3.1), sin(fl * 0.8 + at.y * 3.7)) * vw.y * (0.006 + force * 0.028);
  #ifdef VEG_GROUND
    vec2 away = at.xz - uVegPush.xz;
    float near = (1.0 - smoothstep(0.7, 2.3, length(away))) * step(abs(at.y - uVegPush.y), 2.5);
    move.xz += normalize(away + 0.001) * near * min(h * 1.6, 0.5);
    move.y -= near * h * 0.55;
  #endif
  #ifdef USE_INSTANCING
    transformed += (move * vegBasis) / vec3(dot(vegBasis[0], vegBasis[0]), dot(vegBasis[1], vegBasis[1]), dot(vegBasis[2], vegBasis[2]));
  #else
    transformed += move;
  #endif
  #ifdef VEG_GROUND
    // Ground cover shrinks into the soil instead of popping or dithering.
    transformed *= 1.0 - vVegOut;
    vVegOut = 0.0;
  #else
    // Fully faded tiers collapse to zero area and cost no fill.
    if (vVegOut >= 1.0 || vVegIn <= 0.0) transformed = vec3(0.0);
  #endif
}
`;

const DITHER = `
#ifndef VEG_GROUND
  float vegDither = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715))));
  if (vegDither >= vVegIn || vegDither < vVegOut) discard;
#endif
`;

function patch(shader, shared, own, lit) {
  Object.assign(shader.uniforms, shared, own);
  shader.vertexShader = shader.vertexShader
    .replace('#include <common>', `#include <common>\n${VERTEX_HEAD}`)
    .replace('#include <begin_vertex>', `#include <begin_vertex>\n${VERTEX_BODY}`);
  let fragment = shader.fragmentShader
    .replace('#include <common>', `#include <common>
varying float vVegIn; varying float vVegOut; varying float vVegThin;
uniform vec3 uVegSunDir; uniform vec3 uVegSunColor; uniform float uVegWet; uniform float uVegThrough;`)
    .replace('#include <clipping_planes_fragment>', `#include <clipping_planes_fragment>\n${DITHER}`);
  if (lit) {
    fragment = fragment
      .replace('#include <color_fragment>', '#include <color_fragment>\ndiffuseColor.rgb *= 1.0 - uVegWet * 0.22;')
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor = mix(roughnessFactor, 0.42, uVegWet * 0.6);')
      // Crown normals are authored for both faces: undo the back-face flip.
      .replace('#include <normal_fragment_begin>', `#include <normal_fragment_begin>
#if defined(DOUBLE_SIDED) && defined(VEG_SOFT_NORMALS)
  normal *= faceDirection;
#endif`)
      .replace('#include <lights_fragment_end>', `#include <lights_fragment_end>
{
  // Cheap leaf translucency: light through the blade when looking towards the sun.
  vec3 sunView = normalize((viewMatrix * vec4(uVegSunDir, 0.0)).xyz);
  float back = pow(clamp(dot(-normalize(vViewPosition), sunView), 0.0, 1.0), 4.0);
  float wrap = clamp(dot(-normal, sunView) * 0.6 + 0.4, 0.0, 1.0);
  reflectedLight.directDiffuse += diffuseColor.rgb * vec3(1.15, 1.2, 0.55) * uVegSunColor
    * (back * 0.75 + wrap * 0.22) * uVegThrough * vVegThin * RECIPROCAL_PI;
}`);
  }
  shader.fragmentShader = fragment;
}

/**
 * @param shared uniforms from createVegetationUniforms()
 * @param options fade [inStart,inEnd,outStart,outEnd], sway [reference height, amplitude],
 *   parts (has vegWind), ground, softNormals, translucency, material (MeshStandard parameters)
 */
export function createVegetationMaterial(shared, options) {
  const {
    fade = [-2, -1, 1e6, 1e6 + 1], sway = [8, 0.25], parts = true, ground = false,
    softNormals = false, translucency = 0, material: parameters = {}, existing = null,
  } = options;
  const material = existing ?? new MeshStandardMaterial({ roughness: 0.82, metalness: 0, envMapIntensity: 0.5, ...parameters });
  const own = { uVegFade: { value: [...fade] }, uVegSway: { value: new Vector2(...sway) }, uVegThrough: { value: translucency } };
  const defines = {};
  if (parts) defines.VEG_PARTS = '';
  if (ground) defines.VEG_GROUND = '';
  if (softNormals) defines.VEG_SOFT_NORMALS = '';
  const key = `veg:${Object.keys(defines).join()}`;
  material.defines = { ...material.defines, ...defines };
  material.onBeforeCompile = (shader) => patch(shader, shared, own, true);
  material.customProgramCacheKey = () => key;
  material.needsUpdate = true;
  material.userData.vegetation = own;

  // Shadow pass must move and fade exactly like the visible surface.
  const depth = new MeshDepthMaterial({ depthPacking: RGBADepthPacking, side: parameters.side ?? material.side ?? DoubleSide });
  depth.defines = { ...defines };
  depth.onBeforeCompile = (shader) => patch(shader, shared, own, false);
  depth.customProgramCacheKey = () => `${key}:depth`;
  return { material, depth, uniforms: own };
}
