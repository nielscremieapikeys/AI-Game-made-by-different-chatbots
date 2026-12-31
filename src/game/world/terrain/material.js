// Module 11 PBR terrain material.
// MeshStandardMaterial extended with four blended detail layers (grass, soil, sand, rock),
// slope / height / shore / biome blending, macro and micro variation, anti-tiling second
// scale, coastal and rain wetness, roughness response and world-space normal mapping.
// Fog, shadows, environment lighting, day/night and tone mapping stay Three's standard path.
import { MeshStandardMaterial, Vector3 } from 'three';

export const TERRAIN_LAYER_ORDER = ['grass', 'soil', 'sand', 'rock'];

export const terrainVertexPars = /* glsl */ `
attribute vec3 aBiome;
varying vec3 vTerrainPos;
varying vec3 vTerrainN;
varying vec3 vTerrainBiome;
varying vec3 vTerrainColor;
`;

export const terrainVertexMain = /* glsl */ `
  vTerrainPos = (modelMatrix * vec4(transformed, 1.0)).xyz;
  vTerrainN = normalize(mat3(modelMatrix) * objectNormal);
  vTerrainBiome = aBiome;
  vTerrainColor = color;
`;

export const terrainFragmentPars = /* glsl */ `
precision highp sampler2DArray;
uniform sampler2DArray uTerrainAlbedo;
uniform sampler2DArray uTerrainNormal;
uniform float uWet;
uniform float uRain;
uniform float uTime;
varying vec3 vTerrainPos;
varying vec3 vTerrainN;
varying vec3 vTerrainBiome;
varying vec3 vTerrainColor;

float terrainHash(vec2 p) {
  return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
}
float terrainNoise(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  return mix(mix(terrainHash(i), terrainHash(i + vec2(1.0, 0.0)), f.x),
             mix(terrainHash(i + vec2(0.0, 1.0)), terrainHash(i + vec2(1.0, 1.0)), f.x), f.y);
}
float terrainFbm(vec2 p) {
  float v = terrainNoise(p) * 0.55;
  v += terrainNoise(p * 2.13 + vec2(5.2, 1.3)) * 0.3;
  v += terrainNoise(p * 4.31 + vec2(1.7, 9.4)) * 0.15;
  return v;
}
float terrainScale(float layer) {
  if (layer < 0.5) return 0.155;
  if (layer < 1.5) return 0.132;
  if (layer < 2.5) return 0.105;
  return 0.088;
}
vec4 terrainSampleAlbedo(vec2 worldXZ, float layer) {
  return texture2D(uTerrainAlbedo, vec3(worldXZ * terrainScale(layer), layer));
}
vec3 terrainSampleNormal(vec2 worldXZ, float layer) {
  return texture2D(uTerrainNormal, vec3(worldXZ * terrainScale(layer), layer)).xyz * 2.0 - 1.0;
}
// x = grass, y = soil, z = sand, w = rock
vec4 terrainWeights(vec3 pos, vec3 N, vec3 biome) {
  float macro = terrainFbm(pos.xz * 0.012);
  float macro2 = terrainFbm(pos.xz * 0.041 + vec2(7.7, 3.1));
  float slope = 1.0 - clamp(N.y, 0.0, 1.0);
  float lowNoise = (macro2 - 0.5) * 1.1;
  float sandBeach = smoothstep(0.35, 0.85, biome.x + (macro2 - 0.5) * 0.35);
  sandBeach *= 1.0 - smoothstep(3.2, 6.2, pos.y + (macro - 0.5) * 2.0);
  float sandShore = (1.0 - smoothstep(0.28, 1.35, pos.y + lowNoise * 0.55)) * 0.62;
  float sand = clamp(sandBeach + sandShore, 0.0, 1.0);
  float rockSlope = smoothstep(0.24, 0.5, slope + (macro - 0.5) * 0.14);
  float rockHigh = smoothstep(48.0, 82.0, pos.y + (macro2 - 0.5) * 22.0) * 0.85;
  float seaCliff = (1.0 - biome.x) * biome.y * smoothstep(0.1, 0.34, slope + (macro - 0.5) * 0.1);
  float rock = clamp(max(max(rockSlope, rockHigh), seaCliff) * (1.0 - sand * 0.65), 0.0, 1.0);
  float rest = max(0.0, 1.0 - sand - rock);
  float urban = clamp(biome.z, 0.0, 1.0);
  float grassMask = smoothstep(0.3, 0.62, macro2 * 0.72 + macro * 0.28 + 0.1 - urban * 0.55);
  grassMask *= 1.0 - smoothstep(66.0, 106.0, pos.y + (macro - 0.5) * 12.0);
  grassMask *= 1.0 - smoothstep(0.7, 0.95, urban);
  float grass = rest * grassMask;
  float soil = max(0.0, rest - grass);
  return vec4(grass, soil, sand, rock);
}
`;

export const terrainFragmentColor = /* glsl */ `
  vec3 tN = normalize(vTerrainN);
  vec2 tXZ = vTerrainPos.xz;
  float tMacro = terrainFbm(tXZ * 0.012);
  float tMacro2 = terrainFbm(tXZ * 0.041 + vec2(7.7, 3.1));
  vec4 tW = terrainWeights(vTerrainPos, tN, vTerrainBiome);
  vec4 tGrass = terrainSampleAlbedo(tXZ, 0.0);
  vec4 tSoil = terrainSampleAlbedo(tXZ, 1.0);
  vec4 tSand = terrainSampleAlbedo(tXZ, 2.0);
  vec4 tRock = terrainSampleAlbedo(tXZ, 3.0);
  // Second, rotated, larger-scale sample breaks up visible tiling of the natural ground.
  mat2 tRot = mat2(0.834, 0.551, -0.551, 0.834);
  vec2 tBig = (tRot * tXZ) * 0.057 + vec2(3.7, 1.9);
  vec4 tGrassBig = texture2D(uTerrainAlbedo, vec3(tBig, 0.0));
  vec4 tSoilBig = texture2D(uTerrainAlbedo, vec3(tBig * 1.27 + vec2(0.21, 0.53), 1.0));
  vec3 tAlbedo = tGrass.rgb * tW.x + tSoil.rgb * tW.y + tSand.rgb * tW.z + tRock.rgb * tW.w;
  vec3 tAlbedoBig = tGrassBig.rgb * tW.x + tSoilBig.rgb * tW.y + tSand.rgb * tW.z + tRock.rgb * tW.w;
  tAlbedo = mix(tAlbedo, tAlbedoBig, 0.42 * clamp(tW.x + tW.y, 0.0, 1.0));
  float tRough = tGrass.a * tW.x + tSoil.a * tW.y + tSand.a * tW.z + tRock.a * tW.w;
  // Macro tint from the baked biome vertex colour keeps grass / sand / rock zones distinct.
  float tLum = dot(vTerrainColor, vec3(0.25, 0.6, 0.15));
  vec3 tHue = vTerrainColor / max(tLum, 0.05);
  tAlbedo *= mix(vec3(1.0), clamp(tHue, vec3(0.65), vec3(1.55)), 0.22);
  tAlbedo *= 0.88 + 0.24 * tMacro;
  // Urban ground (under and around the streets) reads as concrete / packed earth.
  float tUrban = clamp(vTerrainBiome.z, 0.0, 1.0);
  vec3 tConcrete = vec3(0.36, 0.35, 0.33) * (0.72 + 0.5 * tMacro2);
  tAlbedo = mix(tAlbedo, tConcrete * (0.65 + 0.5 * (tSoil.rgb + tRock.rgb)), tUrban * 0.55);
  // Coastal wetness (spray and high water table) plus weather-driven rain wetness.
  float tCoast = clamp(vTerrainBiome.y * (1.0 - smoothstep(0.5, 3.4, vTerrainPos.y + (tMacro - 0.5) * 1.2)), 0.0, 1.0);
  float tWet = clamp(max(tCoast * 0.85, clamp(uWet, 0.0, 1.0) * mix(0.55, 1.0, smoothstep(0.55, 0.92, tN.y))), 0.0, 1.0);
  tWet = clamp(tWet + clamp(uRain, 0.0, 1.0) * 0.12, 0.0, 1.0);
  tAlbedo *= 1.0 - 0.3 * tWet;
  diffuseColor.rgb = tAlbedo;
  diffuseColor.a = 1.0;
`;

export const terrainFragmentRoughness = /* glsl */ `
  float tWetRough = mix(0.2, 0.32, tW.z);
  roughnessFactor = clamp(mix(tRough, tWetRough, tWet * 0.88 + 0.08), 0.04, 1.0);
`;

export const terrainFragmentNormal = /* glsl */ `
  vec3 tGrassN = terrainSampleNormal(tXZ, 0.0);
  vec3 tSoilN = terrainSampleNormal(tXZ, 1.0);
  vec3 tSandN = terrainSampleNormal(tXZ, 2.0);
  vec3 tRockN = terrainSampleNormal(tXZ, 3.0);
  vec2 tDetailN = tGrassN.xy * tW.x + tSoilN.xy * tW.y + tSandN.xy * tW.z + tRockN.xy * tW.w;
  tDetailN *= 0.78 - 0.25 * tWet;
  vec3 tUpRef = abs(tN.y) < 0.95 ? vec3(0.0, 1.0, 0.0) : vec3(1.0, 0.0, 0.0);
  vec3 tTangent = normalize(cross(tUpRef, tN));
  vec3 tBitangent = cross(tN, tTangent);
  vec3 tWorldN = normalize(tN + tTangent * tDetailN.x + tBitangent * tDetailN.y);
  normal = normalize((viewMatrix * vec4(tWorldN, 0.0)).xyz);
`;

export const terrainShaderSource = [
  terrainVertexPars,
  terrainVertexMain,
  terrainFragmentPars,
  terrainFragmentColor,
  terrainFragmentRoughness,
  terrainFragmentNormal,
].join('\n');

export function createTerrainUniforms(textures) {
  return {
    uTerrainAlbedo: { value: textures.albedo },
    uTerrainNormal: { value: textures.normal },
    uWet: { value: 0 },
    uRain: { value: 0 },
    uTime: { value: 0 },
  };
}

/** MeshStandardMaterial with the Module 11 terrain shader hooks. */
export function createTerrainMaterial(textures, options = {}) {
  const uniforms = createTerrainUniforms(textures);
  const material = new MeshStandardMaterial({
    name: 'terrain-pbr',
    vertexColors: true,
    roughness: 1,
    metalness: 0,
    envMapIntensity: options.envMapIntensity ?? 0.55,
    side: 0,
  });
  material.terrainUniforms = uniforms;
  material.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, uniforms);
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', `#include <common>\n${terrainVertexPars}`)
      .replace('#include <begin_vertex>', `#include <begin_vertex>\n${terrainVertexMain}`);
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', `#include <common>\n${terrainFragmentPars}`)
      .replace('#include <color_fragment>', `#include <color_fragment>\n${terrainFragmentColor}`)
      .replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>\n${terrainFragmentRoughness}`)
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>\n${terrainFragmentNormal}`);
  };
  material.customProgramCacheKey = () => 'bayside-terrain-pbr-v1';
  material.userData.terrain = uniforms;
  material.userData.terrainTextures = textures;
  return material;
}

/** Small helper for tests and diagnostics. */
export function terrainMaterialInfo(material) {
  return {
    layers: TERRAIN_LAYER_ORDER.slice(),
    wet: material.terrainUniforms?.uWet?.value ?? 0,
    rain: material.terrainUniforms?.uRain?.value ?? 0,
    envMapIntensity: material.envMapIntensity,
    vertexColors: material.vertexColors,
    roughness: material.roughness,
    metalness: material.metalness,
  };
}

export const terrainNormalReference = new Vector3(0, 1, 0);
