// Module 12 road materials: wet/puddle-aware PBR asphalt, sidewalk, curb and bridge
// concrete (one shared shader injection), lane paint, decal atlas, metal, props and lamps.
import { AdditiveBlending, DoubleSide, MeshBasicMaterial, MeshStandardMaterial, Vector2 } from 'three';

export const ROAD_VERTEX_PARS = /* glsl */ `
attribute float aLateral;
varying vec3 vRoadPos;
varying float vRoadLat;
`;

export const ROAD_VERTEX_MAIN = /* glsl */ `
  vRoadPos = (modelMatrix * vec4(transformed, 1.0)).xyz;
  vRoadLat = aLateral;
`;

export const ROAD_FRAGMENT_PARS = /* glsl */ `
uniform float uWet;
uniform float uRain;
uniform float uTime;
varying vec3 vRoadPos;
varying float vRoadLat;
float roadHash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123); }
float roadNoise(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  return mix(mix(roadHash(i), roadHash(i + vec2(1.0, 0.0)), f.x),
             mix(roadHash(i + vec2(0.0, 1.0)), roadHash(i + vec2(1.0, 1.0)), f.x), f.y);
}
float roadFbm(vec2 p) {
  float v = roadNoise(p) * 0.55;
  v += roadNoise(p * 2.17 + vec2(5.2, 1.3)) * 0.3;
  v += roadNoise(p * 4.41 + vec2(1.7, 9.4)) * 0.15;
  return v;
}
`;

function fragmentColor(isRoad, wetScale) {
  return /* glsl */ `
  vec2 roadP = vRoadPos.xz;
  float roadMacro = roadFbm(roadP * 0.036);
  float roadMacro2 = roadFbm(roadP * 0.14 + vec2(4.1, 7.3));
  float roadLat = abs(vRoadLat);
  float roadIsRoad = ${isRoad.toFixed(2)};
  float roadWear = roadIsRoad * (exp(-pow((roadLat - 2.2) / 0.55, 2.0)) + exp(-pow((roadLat - 3.8) / 0.55, 2.0))) * (0.5 + 0.5 * roadMacro2);
  diffuseColor.rgb *= 0.86 + 0.24 * roadMacro + 0.07 * roadMacro2;
  diffuseColor.rgb *= 1.0 - 0.16 * clamp(roadWear, 0.0, 1.0);
  float roadGutter = roadIsRoad * smoothstep(4.5, 5.9, roadLat);
  float roadPuddle = smoothstep(0.55, 0.76,
    roadFbm(roadP * 0.17 + vec2(2.3, 5.1)) * 0.72 + roadNoise(roadP * 0.85) * 0.28 + roadGutter * 0.16);
  float roadWetIn = clamp(uWet, 0.0, 1.0);
  float roadRain = clamp(uRain, 0.0, 1.0);
  float roadWet = roadWetIn * (0.78 + 0.22 * roadPuddle) * ${wetScale.toFixed(2)} + roadRain * 0.08;
  float roadPuddleWet = clamp(roadPuddle * (roadWetIn * 1.15 + roadRain * 0.35), 0.0, 1.0);
  roadWet = clamp(max(roadWet, roadPuddleWet * 0.92), 0.0, 1.0);
  diffuseColor.rgb *= 1.0 - 0.36 * roadWet;
`;
}

export const ROAD_FRAGMENT_ROUGHNESS = /* glsl */ `
  float roadBaseRough = roughnessFactor;
  roughnessFactor = clamp(mix(roadBaseRough, mix(0.34, 0.045, roadPuddle), roadWet), 0.03, 1.0);
`;

export function createRoadMaterials(textures) {
  const shared = {
    uWet: { value: 0 },
    uRain: { value: 0 },
    uTime: { value: 0 },
  };

  const paved = (name, params, isRoad, wetScale) => {
    const material = new MeshStandardMaterial({ name, roughness: 1, metalness: 0, envMapIntensity: 0.65, ...params });
    material.roadUniforms = shared;
    material.onBeforeCompile = (shader) => {
      Object.assign(shader.uniforms, shared);
      shader.vertexShader = shader.vertexShader
        .replace('#include <common>', `#include <common>\n${ROAD_VERTEX_PARS}`)
        .replace('#include <begin_vertex>', `#include <begin_vertex>\n${ROAD_VERTEX_MAIN}`);
      shader.fragmentShader = shader.fragmentShader
        .replace('#include <common>', `#include <common>\n${ROAD_FRAGMENT_PARS}`)
        .replace('#include <color_fragment>', `#include <color_fragment>\n${fragmentColor(isRoad, wetScale)}`)
        .replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>\n${ROAD_FRAGMENT_ROUGHNESS}`);
    };
    material.customProgramCacheKey = () => `bayside-road-${name}`;
    material.userData.road = shared;
    return material;
  };

  const road = paved(
    'road-asphalt',
    {
      map: textures.asphalt,
      normalMap: textures.asphaltNormal,
      normalScale: new Vector2(0.85, 0.85),
      roughnessMap: textures.asphaltRoughness,
      roughness: 1,
      metalness: 0,
    },
    1,
    1,
  );
  const sidewalk = paved(
    'road-sidewalk',
    {
      map: textures.sidewalk,
      normalMap: textures.sidewalkNormal,
      normalScale: new Vector2(0.9, 0.9),
      roughnessMap: textures.sidewalkRoughness,
      roughness: 1,
      metalness: 0,
    },
    0,
    0.86,
  );
  const curb = paved(
    'road-curb',
    {
      map: textures.curb,
      normalMap: textures.curbNormal,
      roughnessMap: textures.curbRoughness,
      roughness: 1,
      metalness: 0,
      side: DoubleSide,
    },
    0,
    0.82,
  );
  const bridge = paved(
    'road-bridge',
    {
      map: textures.concrete,
      normalMap: textures.concreteNormal,
      normalScale: new Vector2(0.8, 0.8),
      roughnessMap: textures.concreteRoughness,
      roughness: 1,
      metalness: 0,
      side: DoubleSide,
    },
    0,
    0.8,
  );

  const metal = new MeshStandardMaterial({
    name: 'road-metal',
    color: 0x9aa0a4,
    metalness: 0.75,
    roughness: 0.38,
    side: DoubleSide,
    envMapIntensity: 0.8,
  });
  const prop = new MeshStandardMaterial({
    name: 'road-prop',
    vertexColors: true,
    roughness: 0.62,
    metalness: 0.18,
    side: DoubleSide,
    envMapIntensity: 0.6,
  });
  const marking = new MeshStandardMaterial({
    name: 'road-marking',
    vertexColors: true,
    map: textures.paintWear,
    roughness: 0.74,
    metalness: 0,
    polygonOffset: true,
    polygonOffsetFactor: -4,
    polygonOffsetUnits: -4,
    envMapIntensity: 0.4,
  });
  const decal = new MeshStandardMaterial({
    name: 'road-decal',
    map: textures.decalAtlas,
    alphaTest: 0.35,
    roughness: 0.7,
    metalness: 0,
    polygonOffset: true,
    polygonOffsetFactor: -5,
    polygonOffsetUnits: -5,
    envMapIntensity: 0.4,
  });
  const lampHead = new MeshStandardMaterial({
    name: 'road-lamp-head',
    color: 0xfff0d0,
    emissive: 0xffd9a0,
    emissiveIntensity: 0.08,
    roughness: 0.4,
    metalness: 0.1,
  });
  const pool = new MeshBasicMaterial({
    name: 'road-lamp-pool',
    map: textures.glow,
    color: 0xffcf8a,
    transparent: true,
    opacity: 0,
    depthWrite: false,
    blending: AdditiveBlending,
    polygonOffset: true,
    polygonOffsetFactor: -2,
    polygonOffsetUnits: -2,
    fog: false,
  });

  return { road, sidewalk, curb, bridge, metal, prop, marking, decal, lampHead, pool, uniforms: shared };
}

export function roadMaterialInfo(material) {
  const u = material?.roadUniforms;
  return {
    name: material?.name,
    wet: u?.uWet?.value ?? 0,
    rain: u?.uRain?.value ?? 0,
    hasNormalMap: !!material?.normalMap,
    hasRoughnessMap: !!material?.roughnessMap,
  };
}
