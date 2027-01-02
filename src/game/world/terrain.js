// Recovered from archive/Bayside Island Garage Edition.html (production bundle). Edit freely: this is now the source of truth.
// Phase 1 AAA Terrain & Landscape upgrade: packed seamless multi-channel detail data texture,
// triplanar slope rock strata, coastal sand ripples, wet shoreline sheen, roadside gravel verge,
// local concavity AO, smooth LOD road taper, feathered biome transitions and rain wetness sync.
import {
  BufferAttribute,
  BufferGeometry,
  Color,
  DataTexture,
  Float32BufferAttribute,
  LinearMipmapLinearFilter,
  LinearFilter,
  Mesh,
  MeshStandardMaterial,
  NoColorSpace,
  PlaneGeometry,
  RGBAFormat,
  RepeatWrapping,
  Vector3,
} from 'three';
import RAPIER from '@dimforge/rapier3d-compat';
import { Ex, a5, i5, wx } from '../audio/audioEngine.js';
import { mergeGeometries } from '../core/geometry.js';
import { a7 } from './layout.js';
import { inViceCity, onViceBeach, viceShore } from './viceLayout.js';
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

var CELL_SIZE = 200;
var HI_LOAD_RADIUS = 320;
var HI_UNLOAD_RADIUS = 410;
// 56 is a multiple of 28, so every LOW edge vertex coincides with a HIGH edge
// vertex and each LOW boundary segment spans exactly two HIGH segments.
// The finer LOW lattice cuts the worst low-detail road deviation from 1.21 m
// to 0.55 m, allowing a 0.65 m low roadbed clearance instead of the old 1.4 m.
// HIGH keeps a small 0.15 m margin so steep junctions never poke through roads.
var HI_SEGMENTS = 56;
var LO_SEGMENTS = 28;
var GRID_CELLS = a7 / CELL_SIZE;
var LO_VERTICES = LO_SEGMENTS + 1;
var HI_VERTICES = HI_SEGMENTS + 1;
export var ROAD_BED_CLEARANCE = 0.65;
export var HIGH_ROAD_BED_CLEARANCE = 0.15;

export const TERRAIN_LOD = Object.freeze({
  cellSize: CELL_SIZE,
  hiSegments: HI_SEGMENTS,
  loSegments: LO_SEGMENTS,
  roadBedClearance: ROAD_BED_CLEARANCE,
  highRoadBedClearance: HIGH_ROAD_BED_CLEARANCE,
});

// Every HIGH boundary vertex lies on the matching LOW boundary edge whenever
// the opposite cell is not HIGH. The edge tables below map each side/corner of
// a HIGH cell to the LOW geometry that can constrain it.
var LOD_SIDES = [
  { id: 'west', dx: -1, dz: 0 },
  { id: 'east', dx: 1, dz: 0 },
  { id: 'south', dx: 0, dz: -1 },
  { id: 'north', dx: 0, dz: 1 },
];
var LOD_CORNERS = [
  { gx: 0, gz: 0, sources: [[-1, 0, LO_SEGMENTS, 0], [0, -1, 0, LO_SEGMENTS], [-1, -1, LO_SEGMENTS, LO_SEGMENTS]] },
  { gx: HI_SEGMENTS, gz: 0, sources: [[1, 0, 0, 0], [0, -1, LO_SEGMENTS, LO_SEGMENTS], [1, -1, 0, LO_SEGMENTS]] },
  { gx: 0, gz: HI_SEGMENTS, sources: [[-1, 0, LO_SEGMENTS, LO_SEGMENTS], [0, 1, 0, 0], [-1, 1, LO_SEGMENTS, 0]] },
  { gx: HI_SEGMENTS, gz: HI_SEGMENTS, sources: [[1, 0, 0, LO_SEGMENTS], [0, 1, LO_SEGMENTS, 0], [1, 1, 0, 0]] },
];

const color = (hex) => new Color(hex);
const GRASS_DEEP = color(`#4a6b28`);
const GRASS_SUN = color(`#798a3b`);
const DRY_SCRUB = color(`#9b8952`);
const ROCK_MID = color(`#726b62`);
const ROCK_DARK = color(`#484540`);
const SAND_DRY = color(`#e5cfa0`);
const SAND_DAMP = color(`#9c835b`);
const SEABED_SILT = color(`#827656`);
const URBAN_PAD = color(`#a8a397`);
const VERGE_GRAVEL = color(`#938976`);

/** Deterministic hash in [0, 1) for seamless periodic terrain textures. */
function periodicHash(x, y, period, seed) {
  const px = ((x % period) + period) % period;
  const py = ((y % period) + period) % period;
  const h = Math.sin(px * 127.1 + py * 311.7 + seed * 74.7) * 43758.5453123;
  return h - Math.floor(h);
}

function periodicValueNoise(u, v, period, seed) {
  const x = u * period;
  const y = v * period;
  const x0 = Math.floor(x);
  const y0 = Math.floor(y);
  const fx = x - x0;
  const fy = y - y0;
  const sx = fx * fx * (3 - 2 * fx);
  const sy = fy * fy * (3 - 2 * fy);
  const a = periodicHash(x0, y0, period, seed);
  const b = periodicHash(x0 + 1, y0, period, seed);
  const c = periodicHash(x0, y0 + 1, period, seed);
  const d = periodicHash(x0 + 1, y0 + 1, period, seed);
  return (a * (1 - sx) + b * sx) * (1 - sy) + (c * (1 - sx) + d * sx) * sy;
}

function periodicFbm(u, v, basePeriod, octaves, seed) {
  let sum = 0;
  let amp = 0.5;
  let norm = 0;
  let period = basePeriod;
  for (let i = 0; i < octaves; i++) {
    sum += periodicValueNoise(u, v, period, seed + i * 19.3) * amp;
    norm += amp;
    amp *= 0.5;
    period *= 2;
  }
  return sum / (norm || 1);
}

/**
 * Generates a seamless 512x512 linear-space (NoColorSpace) RGBA terrain data map:
 *  R = coarse organic fBm (macro patches & soil breakup)
 *  G = fine micro-grain (quartz sand, soil grit, turf speckle)
 *  B = layered rock/pebble height (triplanar cliff & stone detail)
 *  A = directional wind-ripple / meadow tuft modulation
 */
export function createTerrainDetailTexture(size = 512) {
  const data = new Uint8Array(size * size * 4);
  for (let py = 0; py < size; py++) {
    const v = py / size;
    for (let px = 0; px < size; px++) {
      const u = px / size;
      const macro = periodicFbm(u, v, 4, 4, 3);
      const grain = periodicFbm(u, v, 16, 3, 17);
      // Ridged rock/pebble pattern for crisp triplanar cliffs and scree
      const rockRaw = periodicFbm(u, v, 8, 4, 31);
      const strata = 0.5 + 0.5 * Math.sin((v * 8 + rockRaw * 1.65) * Math.PI * 2);
      const rock = Math.min(1, Math.max(0, 0.55 * (1 - Math.abs(rockRaw * 2 - 1)) + 0.45 * strata));
      // Seamless beach wind ripples modulated by gentle low-frequency warp
      const warp = periodicValueNoise(u, v, 4, 53) * 0.42;
      const ripple = 0.5 + 0.5 * Math.sin((u * 14 + v * 4 + warp) * Math.PI * 2);
      const idx = (py * size + px) * 4;
      data[idx] = Math.round(Math.min(1, Math.max(0, macro)) * 255);
      data[idx + 1] = Math.round(Math.min(1, Math.max(0, grain)) * 255);
      data[idx + 2] = Math.round(Math.min(1, Math.max(0, rock)) * 255);
      data[idx + 3] = Math.round(Math.min(1, Math.max(0, ripple)) * 255);
    }
  }
  const tex = new DataTexture(data, size, size, RGBAFormat);
  tex.colorSpace = NoColorSpace;
  tex.wrapS = tex.wrapT = RepeatWrapping;
  tex.magFilter = LinearFilter;
  tex.minFilter = LinearMipmapLinearFilter;
  tex.generateMipmaps = true;
  tex.anisotropy = 8;
  tex.needsUpdate = true;
  return tex;
}

/**
 * Evaluates feathered vertex biome weights and base vertex colour so Bayside,
 * Vice Coast, beaches, cliffs and road shoulders blend without sharp sawtooth jumps.
 */
function evaluateTerrainBiome(x, z, y, slope, roadDist, outColor) {
  const shore = yT(x, z);
  const macroNoise = a5(x * 0.018, z * 0.018, 4);
  const patchNoise = a5(x * 0.006 + 40, z * 0.006, 3);
  const fineBreak = i5(x * 0.21, z * 0.21);

  outColor.copy(GRASS_DEEP).lerp(GRASS_SUN, wx(macroNoise * 1.8 + 0.5, 0, 1));
  outColor.lerp(DRY_SCRUB, Ex(0.08, 0.48, patchNoise) * 0.78);
  outColor.lerp(ROCK_MID, Ex(0.32, 0.68, slope + macroNoise * 0.18));

  const beachMaskBase = bT(x, z);
  const viceBeachFactor = onViceBeach(x, z) ? 1 : 0;
  const beachBand = beachMaskBase > 0 ? beachMaskBase * (1 - Ex(54, 74, shore + macroNoise * 10)) : 0;
  const viceEdgeFeather = viceBeachFactor * Ex(12, 26, viceShore(x, z) + 8);
  const beachWeight = wx(Math.max(beachBand, viceEdgeFeather * (1 - Ex(0.35, 0.72, slope))), 0, 1);

  if (beachWeight > 0) {
    outColor.lerp(SAND_DRY, beachWeight);
  }
  if (beachMaskBase < 1) {
    const rockyShore = (1 - beachMaskBase) * (1 - Ex(14, 34, shore + macroNoise * 22));
    outColor.lerp(i5(x * 0.08, z * 0.08) > 0 ? ROCK_MID : ROCK_DARK, rockyShore);
  }
  // Damp foreshore sand and silt seabed tinting
  if (y < 0.95) {
    outColor.lerp(SAND_DAMP, (1 - Ex(0.08, 0.95, y)) * Math.max(beachWeight, 0.25));
  }
  if (y < -0.5) {
    outColor.lerp(SEABED_SILT, Ex(0.5, 3.2, -y));
  }

  // Feathered urban pad & crushed-gravel roadside verge (replaces hard copy() snap)
  const hardUrban = yA(x, z) || inViceCity(x, z) ? 1 : 0;
  const roadVerge = 1 - Ex(6.2, 18.5, roadDist);
  const urbanWeight = wx(Math.max(hardUrban * 0.92, roadVerge * 0.32), 0, 1);
  if (urbanWeight > 0) {
    outColor.lerp(URBAN_PAD, hardUrban ? 0.88 * (1 - beachWeight * 0.65) : roadVerge * 0.28);
  }
  if (roadVerge > 0 && !hardUrban) {
    outColor.lerp(VERGE_GRAVEL, roadVerge * (1 - beachWeight * 0.55) * 0.65);
  }

  outColor.multiplyScalar(1 + fineBreak * 0.055);
  return {
    beach: beachWeight,
    urban: urbanWeight,
    verge: roadVerge,
  };
}

/**
 * Computes the roadbed clearance for either LOD. LOW cells use 0.65 m with a
 * 9–25 m feather to keep their 7.14 m triangle interpolation below road meshes.
 * HIGH uses 0.15 m within the 6 m carriageway and fades out by 9 m, protecting
 * steep junctions while the outer sidewalk edge meets the terrain at grade.
 */
export function computeRoadbedClearance(isLoCell, roadDist) {
  if (isLoCell) return ROAD_BED_CLEARANCE * (1 - Ex(9, 25, roadDist));
  return HIGH_ROAD_BED_CLEARANCE * (1 - Ex(6, 9, roadDist));
}

/** Backwards-compatible LOW-only helper. */
export function computeLoRoadDepression(isLoCell, roadDist) {
  return isLoCell ? computeRoadbedClearance(true, roadDist) : 0;
}

export var TerrainStreamer = class {
  scene;
  world;
  ground;
  cells = [];
  material;
  detailTexture;
  shaderUniforms = null;
  wetLevel = 0;
  cellByKey = new Map();
  boundaryRefreshes = 0;

  constructor(e, t, n, r) {
    this.scene = e;
    this.world = t;
    this.ground = n;
    this.detailTexture = r && r.isTexture ? r : createTerrainDetailTexture(512);

    this.material = new MeshStandardMaterial({
      vertexColors: true,
      roughness: 0.92,
      metalness: 0,
      envMapIntensity: 0.62,
    });
    this.material.customProgramCacheKey = () => 'bayside-aaa-terrain-v1';

    this.material.onBeforeCompile = (shader) => {
      shader.uniforms.uDetail = { value: this.detailTexture };
      shader.uniforms.uTerrainWet = { value: this.wetLevel };
      this.shaderUniforms = shader.uniforms;

      shader.vertexShader = shader.vertexShader
        .replace(
          '#include <common>',
          `#include <common>
attribute vec4 aTerrainBiome;
varying vec3 vW;
varying vec3 vWorldN;
varying vec4 vTerrainBiome;
varying float vCamDist;`,
        )
        .replace(
          '#include <begin_vertex>',
          `#include <begin_vertex>
vec4 wpTerrain = modelMatrix * vec4(position, 1.0);
vW = wpTerrain.xyz;
vWorldN = normalize(mat3(modelMatrix) * objectNormal);
vTerrainBiome = aTerrainBiome;
vCamDist = length(cameraPosition - wpTerrain.xyz);`,
        );

      shader.fragmentShader = shader.fragmentShader
        .replace(
          '#include <common>',
          `#include <common>
varying vec3 vW;
varying vec3 vWorldN;
varying vec4 vTerrainBiome;
varying float vCamDist;
uniform sampler2D uDetail;
uniform float uTerrainWet;`,
        )
        .replace(
          '#include <color_fragment>',
          `#include <color_fragment>
// Multi-scale seamless packed data texture sampling (NoColorSpace linear channels)
vec4 dMacro = texture2D(uDetail, vW.xz * 0.017 + 0.13);
vec4 dMid   = texture2D(uDetail, vW.xz * 0.071 + 0.37);
vec4 dFine  = texture2D(uDetail, vW.xz * 0.245);
float macroBreak = dMacro.r;
float microGrain = dFine.g;
float tuftWave   = dMid.a;

float wBeach = clamp(vTerrainBiome.x, 0.0, 1.0);
float wUrban = clamp(vTerrainBiome.y, 0.0, 1.0);
float wVerge = clamp(vTerrainBiome.z, 0.0, 1.0);
float cavityAO = clamp(vTerrainBiome.w, 0.68, 1.0);
float slope = clamp(1.0 - max(vWorldN.y, 0.0), 0.0, 1.0);

// Triplanar rock strata on steep faces (eliminates UV stretching on cliffs and hills)
float rockMask = smoothstep(0.24, 0.56, slope + (macroBreak - 0.5) * 0.16) * (1.0 - wUrban * 0.75);
vec3 absN = abs(vWorldN);
vec3 triW = absN * absN;
triW = triW * triW;
triW /= max(triW.x + triW.y + triW.z, 0.0001);
float rockX = texture2D(uDetail, vW.zy * vec2(0.055, 0.12)).b;
float rockY = texture2D(uDetail, vW.xz * 0.065).b;
float rockZ = texture2D(uDetail, vW.xy * vec2(0.055, 0.12)).b;
float triRock = rockX * triW.x + rockY * triW.y + rockZ * triW.z;
float strataBand = 0.5 + 0.5 * sin(vW.y * 1.35 + triRock * 2.4 + macroBreak * 1.8);
vec3 rockAlbedo = mix(vec3(0.11, 0.105, 0.098), vec3(0.28, 0.255, 0.225), clamp(triRock * 0.7 + strataBand * 0.3, 0.0, 1.0));
diffuseColor.rgb = mix(diffuseColor.rgb, rockAlbedo, rockMask * 0.72);

// Natural macro + micro biome variation (balanced luminance for VIS-001 sun exposure)
float grassBreak = mix(0.84, 1.16, macroBreak * 0.58 + tuftWave * 0.42);
vec3 dryTint = vec3(0.95, 0.90, 0.76);
float dryPatch = smoothstep(0.56, 0.84, macroBreak) * (1.0 - wBeach) * (1.0 - wUrban) * (1.0 - rockMask);
diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * dryTint, dryPatch * 0.42);
diffuseColor.rgb *= mix(0.88, 1.12, microGrain * 0.55 + dMid.r * 0.45);
diffuseColor.rgb *= mix(1.0, grassBreak, (1.0 - wBeach) * (1.0 - wUrban));

// Coastal sand wind-ripple tonal modulation
float sandRipple = texture2D(uDetail, vW.xz * vec2(0.14, 0.09) + vec2(macroBreak * 0.28, 0.0)).a;
float sandDetail = mix(0.91, 1.09, sandRipple * 0.6 + microGrain * 0.4);
diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * sandDetail, wBeach * (1.0 - rockMask));

// Road-shoulder crushed-gravel breakup
float gravelSpeck = mix(0.82, 1.15, dFine.b * 0.65 + microGrain * 0.35);
diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * gravelSpeck, wVerge * (1.0 - wBeach) * 0.45);

// Shoreline capillary moisture band (darkens wet sand/rock near sea level)
float shoreNoise = (dMacro.r - 0.5) * 0.36 + (dMid.g - 0.5) * 0.14;
float wetShoreBand = (1.0 - smoothstep(0.05, 0.98, vW.y + shoreNoise)) * smoothstep(-0.85, 0.0, vW.y + 0.35);
float dampDarken = mix(1.0, 0.54, wetShoreBand * (0.55 + 0.45 * wBeach));
dampDarken *= mix(1.0, 0.72, uTerrainWet * (1.0 - wUrban * 0.25));
diffuseColor.rgb *= dampDarken;

// Subtle baked concavity AO in valleys, gullies and hillside creases
diffuseColor.rgb *= cavityAO;`,
        )
        .replace(
          '#include <roughnessmap_fragment>',
          `#include <roughnessmap_fragment>
// Biome-specific PBR roughness: matte grass, mineral rock, sparkling sand, glossy wet shore
float rGrass = mix(0.90, 0.98, microGrain);
float rSand  = mix(0.76, 0.90, 1.0 - sandRipple * 0.55);
float rRock  = mix(0.64, 0.88, 1.0 - triRock);
float rVerge = mix(0.78, 0.93, 1.0 - dFine.b);
roughnessFactor = mix(rGrass, rSand, wBeach);
roughnessFactor = mix(roughnessFactor, rVerge, wVerge * 0.55);
roughnessFactor = mix(roughnessFactor, rRock, rockMask * 0.85);
// Capillary wet shoreline drops roughness sharply for realistic sky/sun glints
roughnessFactor = mix(roughnessFactor, 0.20, wetShoreBand * (0.45 + 0.55 * wBeach));
// Dynamic rain wetness
float rainGloss = uTerrainWet * (0.35 + 0.50 * max(wUrban, max(wVerge, max(wBeach, rockMask))));
roughnessFactor = mix(roughnessFactor, 0.24, clamp(rainGloss, 0.0, 0.72));
roughnessFactor = clamp(roughnessFactor, 0.16, 0.99);`,
        )
        .replace(
          '#include <normal_fragment_maps>',
          `#include <normal_fragment_maps>
// Distance-faded procedural micro-normal relief in world space transformed cleanly to view space
float bumpFade = 1.0 - smoothstep(65.0, 290.0, vCamDist);
if (bumpFade > 0.01) {
  float eps = 0.06;
  float hX = (texture2D(uDetail, (vW.xz + vec2(eps, 0.0)) * 0.22).g - dFine.g) * 0.55
           + (texture2D(uDetail, (vW.xz + vec2(eps, 0.0)) * vec2(0.14, 0.09) + vec2(macroBreak * 0.28, 0.0)).a - sandRipple) * (0.85 * wBeach);
  float hZ = (texture2D(uDetail, (vW.xz + vec2(0.0, eps)) * 0.22).g - dFine.g) * 0.55
           + (texture2D(uDetail, (vW.xz + vec2(0.0, eps)) * vec2(0.14, 0.09) + vec2(macroBreak * 0.28, 0.0)).a - sandRipple) * (0.85 * wBeach);
  float rockBump = (triRock - 0.5) * 0.48 * rockMask;
  float dampSmooth = 1.0 - wetShoreBand * 0.45;
  float bumpScale = mix(0.28, 0.62, max(rockMask, wBeach * 0.65)) * bumpFade * dampSmooth;
  vec3 worldDelta = vec3(-hX * bumpScale, 0.0, -hZ * bumpScale) + vec3(rockBump * bumpFade * vWorldN.z, 0.0, -rockBump * bumpFade * vWorldN.x) * 0.25;
  vec3 viewDelta = mat3(viewMatrix) * worldDelta;
  normal = normalize(normal + viewDelta);
}`,
        );
    };

    for (let cx = 0; cx < GRID_CELLS; cx++) {
      for (let cz = 0; cz < GRID_CELLS; cz++) {
        const x0 = -a7 / 2 + cx * CELL_SIZE;
        const z0 = -a7 / 2 + cz * CELL_SIZE;
        let hasLand = false;
        for (let sx = 0; sx <= 4 && !hasLand; sx++) {
          for (let sz = 0; sz <= 4; sz++) {
            if (yT(x0 + sx * 50, z0 + sz * 50) > -120) {
              hasLand = true;
              break;
            }
          }
        }
        if (!hasLand) continue;
        const lowData = this.buildGridData(x0, z0, true);
        const loMesh = this.wrapMesh(lowData.geometry);
        const cell = {
          key: `${cx}:${cz}`,
          cx,
          cz,
          x0,
          z0,
          lo: loMesh,
          hi: null,
          collider: null,
          base: null,
          constraintSignature: null,
        };
        this.cells.push(cell);
        this.cellByKey.set(cell.key, cell);
        e.add(loMesh);
      }
    }
  }

  setWet(wet) {
    this.wetLevel = Math.max(0, Math.min(1, Number(wet) || 0));
    if (this.shaderUniforms?.uTerrainWet) {
      this.shaderUniforms.uTerrainWet.value = this.wetLevel;
    }
  }

  materialDiagnostics() {
    const img = this.detailTexture?.image;
    const loaded = this.loadedCells;
    const lowVisible = this.cells.length - loaded;
    const lowVertices = LO_VERTICES * LO_VERTICES;
    const highVertices = HI_VERTICES * HI_VERTICES;
    const lowTriangles = LO_SEGMENTS * LO_SEGMENTS * 2;
    const highTriangles = HI_SEGMENTS * HI_SEGMENTS * 2;
    // 3+3+3+4 float attributes = 52 bytes per vertex; 3 uint32 indices per triangle.
    const lowBytes = lowVertices * 52 + lowTriangles * 12;
    const highBytes = highVertices * 52 + highTriangles * 12;
    const highBaseBytes = highVertices * 52;
    return {
      roughness: this.material.roughness,
      envMapIntensity: this.material.envMapIntensity,
      hasDetailTexture: !!this.detailTexture,
      detailWidth: img?.width ?? null,
      detailHeight: img?.height ?? null,
      detailColorSpace: this.detailTexture?.colorSpace ?? null,
      detailAnisotropy: this.detailTexture?.anisotropy ?? null,
      wetLevel: this.wetLevel,
      shaderWired: !!this.shaderUniforms,
      hiSegments: HI_SEGMENTS,
      loSegments: LO_SEGMENTS,
      highStep: CELL_SIZE / HI_SEGMENTS,
      lowStep: CELL_SIZE / LO_SEGMENTS,
      roadBedClearance: ROAD_BED_CLEARANCE,
      highRoadBedClearance: HIGH_ROAD_BED_CLEARANCE,
      terrainCells: this.cells.length,
      loadedCells: loaded,
      lowTrianglesPerCell: lowTriangles,
      highTrianglesPerCell: highTriangles,
      renderedTriangles: lowVisible * lowTriangles + loaded * highTriangles,
      geometryBytes: this.cells.length * lowBytes + loaded * (highBytes + highBaseBytes),
      boundaryRefreshes: this.boundaryRefreshes,
    };
  }

  wrapMesh(geometry) {
    const mesh = new Mesh(geometry, this.material);
    mesh.receiveShadow = true;
    mesh.matrixAutoUpdate = false;
    return mesh;
  }

  /**
   * Builds a cell on a global lattice. Both LODs include their roadbed
   * clearance in positions, normals, AO, biome colours and wet-shore height.
   * LOW-facing HIGH edges are sampled from the LOW lattice later by
   * refreshHighBoundaries().
   */
  buildGridData(x0, z0, isLow) {
    const segments = isLow ? LO_SEGMENTS : HI_SEGMENTS;
    const count = segments + 1;
    const step = CELL_SIZE / segments;
    const padCount = count + 2;
    const gridX = Math.round((x0 + a7 / 2) / CELL_SIZE);
    const gridZ = Math.round((z0 + a7 / 2) / CELL_SIZE);
    const heights = new Float32Array(padCount * padCount);
    const roadDists = new Float64Array(padCount * padCount);
    for (let gz = 0; gz < padCount; gz++) {
      for (let gx = 0; gx < padCount; gx++) {
        // Use the same global lattice expression as the vertex loop so shared
        // pad samples are bit-identical across neighbouring cells.
        const hx = -a7 / 2 + (gridX * segments + gx - 1) * step;
        const hz = -a7 / 2 + (gridZ * segments + gz - 1) * step;
        const sample = this.ground.sample
          ? this.ground.sample(hx, hz)
          : { height: this.ground.heightAt(hx, hz), roadDist: this.ground.roadDistance(hx, hz) };
        const pad = gz * padCount + gx;
        roadDists[pad] = sample.roadDist;
        heights[pad] = sample.height - computeRoadbedClearance(isLow, sample.roadDist);
      }
    }

    const positions = new Float32Array(count * count * 3);
    const normals = new Float32Array(count * count * 3);
    const colors = new Float32Array(count * count * 3);
    const biomes = new Float32Array(count * count * 4);
    const baseY = new Float32Array(count * count);
    const baseX = new Float32Array(count * count);
    const baseZ = new Float32Array(count * count);
    const vertColor = new Color();
    const vertNormal = new Vector3();
    // Global lattice indices keep shared cell-edge X/Z values bit-identical.
    for (let gz = 0; gz < count; gz++) {
      for (let gx = 0; gx < count; gx++) {
        const wxPos = -a7 / 2 + (gridX * segments + gx) * step;
        const wzPos = -a7 / 2 + (gridZ * segments + gz) * step;
        const vertex = gz * count + gx;
        const idx3 = vertex * 3;
        const idx4 = vertex * 4;
        const hAt = (dx, dz) => heights[(gz + 1 + dz) * padCount + (gx + 1 + dx)];
        const hCenter = hAt(0, 0);
        const hL = hAt(-1, 0);
        const hR = hAt(1, 0);
        const hD = hAt(0, -1);
        const hU = hAt(0, 1);

        vertNormal.set(hL - hR, 2 * step, hD - hU).normalize();
        const roadDist = roadDists[(gz + 1) * padCount + (gx + 1)];

        // Concavity-based local ambient occlusion from the actual rendered heights.
        const avgNeighbor = (hL + hR + hD + hU) * 0.25;
        const concavity = Math.max(0, avgNeighbor - hCenter);
        const cavityAO = Math.max(0.72, Math.min(1.0, 1.0 - concavity * 0.42));

        positions[idx3] = wxPos;
        positions[idx3 + 1] = hCenter;
        positions[idx3 + 2] = wzPos;
        baseX[vertex] = wxPos;
        baseY[vertex] = hCenter;
        baseZ[vertex] = wzPos;
        normals[idx3] = vertNormal.x;
        normals[idx3 + 1] = vertNormal.y;
        normals[idx3 + 2] = vertNormal.z;
        const biome = evaluateTerrainBiome(wxPos, wzPos, hCenter, 1 - vertNormal.y, roadDist, vertColor);
        colors[idx3] = vertColor.r;
        colors[idx3 + 1] = vertColor.g;
        colors[idx3 + 2] = vertColor.b;
        biomes[idx4] = biome.beach;
        biomes[idx4 + 1] = biome.urban;
        biomes[idx4 + 2] = biome.verge;
        biomes[idx4 + 3] = cavityAO;
      }
    }

    const indices = new Uint32Array(segments * segments * 6);
    let cursor = 0;
    for (let gz = 0; gz < segments; gz++) {
      for (let gx = 0; gx < segments; gx++) {
        const a = gz * count + gx;
        const b = a + 1;
        const c = a + count;
        const d = c + 1;
        indices[cursor++] = a;
        indices[cursor++] = c;
        indices[cursor++] = b;
        indices[cursor++] = b;
        indices[cursor++] = c;
        indices[cursor++] = d;
      }
    }

    const geo = new BufferGeometry();
    geo.setAttribute('position', new BufferAttribute(positions, 3));
    geo.setAttribute('normal', new BufferAttribute(normals, 3));
    geo.setAttribute('color', new BufferAttribute(colors, 3));
    geo.setAttribute('aTerrainBiome', new BufferAttribute(biomes, 4));
    geo.setIndex(new BufferAttribute(indices, 1));
    geo.computeBoundingSphere();
    return {
      geometry: geo,
      base: isLow ? null : {
        x: baseX,
        y: baseY,
        z: baseZ,
        normals: normals.slice(),
        colors: colors.slice(),
        biomes: biomes.slice(),
      },
    };
  }

  cellAt(cx, cz) {
    return this.cellByKey.get(`${cx}:${cz}`) ?? null;
  }

  neighbor(cell, dx, dz) {
    return this.cellAt(cell.cx + dx, cell.cz + dz);
  }

  constraintSignature(cell) {
    const sides = LOD_SIDES.map(({ dx, dz }) => {
      const neighbor = this.neighbor(cell, dx, dz);
      return neighbor && !neighbor.hi ? '1' : '0';
    }).join('');
    const corners = LOD_CORNERS.map(({ sources }) => {
      const constrained = sources.some(([dx, dz]) => {
        const neighbor = this.neighbor(cell, dx, dz);
        return neighbor && !neighbor.hi;
      });
      return constrained ? '1' : '0';
    }).join('');
    return `${sides}|${corners}`;
  }

  /** Copies one LOW vertex (or an interpolated LOW edge sample) onto a HIGH vertex. */
  writeLowSample(highGeo, lowGeo, highVertex, lowA, lowB, f) {
    const highPos = highGeo.getAttribute('position').array;
    const highNorm = highGeo.getAttribute('normal').array;
    const highCol = highGeo.getAttribute('color').array;
    const highBio = highGeo.getAttribute('aTerrainBiome').array;
    const lowPos = lowGeo.getAttribute('position').array;
    const lowNorm = lowGeo.getAttribute('normal').array;
    const lowCol = lowGeo.getAttribute('color').array;
    const lowBio = lowGeo.getAttribute('aTerrainBiome').array;
    const h3 = highVertex * 3;
    const h4 = highVertex * 4;

    if (lowA === lowB || f <= 0 || f >= 1) {
      const low = f >= 1 && lowA !== lowB ? lowB : lowA;
      const l3 = low * 3;
      const l4 = low * 4;
      highPos[h3] = lowPos[l3];
      highPos[h3 + 1] = lowPos[l3 + 1];
      highPos[h3 + 2] = lowPos[l3 + 2];
      highNorm[h3] = lowNorm[l3];
      highNorm[h3 + 1] = lowNorm[l3 + 1];
      highNorm[h3 + 2] = lowNorm[l3 + 2];
      highCol[h3] = lowCol[l3];
      highCol[h3 + 1] = lowCol[l3 + 1];
      highCol[h3 + 2] = lowCol[l3 + 2];
      highBio[h4] = lowBio[l4];
      highBio[h4 + 1] = lowBio[l4 + 1];
      highBio[h4 + 2] = lowBio[l4 + 2];
      highBio[h4 + 3] = lowBio[l4 + 3];
      return;
    }

    const a3 = lowA * 3;
    const b3 = lowB * 3;
    const a4 = lowA * 4;
    const b4 = lowB * 4;
    highPos[h3] = lowPos[a3] + (lowPos[b3] - lowPos[a3]) * f;
    highPos[h3 + 1] = lowPos[a3 + 1] + (lowPos[b3 + 1] - lowPos[a3 + 1]) * f;
    highPos[h3 + 2] = lowPos[a3 + 2] + (lowPos[b3 + 2] - lowPos[a3 + 2]) * f;
    let nx = lowNorm[a3] + (lowNorm[b3] - lowNorm[a3]) * f;
    let ny = lowNorm[a3 + 1] + (lowNorm[b3 + 1] - lowNorm[a3 + 1]) * f;
    let nz = lowNorm[a3 + 2] + (lowNorm[b3 + 2] - lowNorm[a3 + 2]) * f;
    const invLength = 1 / (Math.hypot(nx, ny, nz) || 1);
    nx *= invLength;
    ny *= invLength;
    nz *= invLength;
    highNorm[h3] = nx;
    highNorm[h3 + 1] = ny;
    highNorm[h3 + 2] = nz;
    highCol[h3] = lowCol[a3] + (lowCol[b3] - lowCol[a3]) * f;
    highCol[h3 + 1] = lowCol[a3 + 1] + (lowCol[b3 + 1] - lowCol[a3 + 1]) * f;
    highCol[h3 + 2] = lowCol[a3 + 2] + (lowCol[b3 + 2] - lowCol[a3 + 2]) * f;
    highBio[h4] = lowBio[a4] + (lowBio[b4] - lowBio[a4]) * f;
    highBio[h4 + 1] = lowBio[a4 + 1] + (lowBio[b4 + 1] - lowBio[a4 + 1]) * f;
    highBio[h4 + 2] = lowBio[a4 + 2] + (lowBio[b4 + 2] - lowBio[a4 + 2]) * f;
    highBio[h4 + 3] = lowBio[a4 + 3] + (lowBio[b4 + 3] - lowBio[a4 + 3]) * f;
  }

  applySideFromLow(cell, side, lowCell) {
    const highGeo = cell.hi.geometry;
    const lowGeo = lowCell.lo.geometry;
    for (let k = 0; k <= HI_SEGMENTS; k++) {
      const numerator = k * LO_SEGMENTS;
      const lowSegment = Math.min(LO_SEGMENTS - 1, Math.floor(numerator / HI_SEGMENTS));
      const f = (numerator - lowSegment * HI_SEGMENTS) / HI_SEGMENTS;
      let highGx;
      let highGz;
      let lowA;
      let lowB;
      if (side === 'west') {
        highGx = 0;
        highGz = k;
        lowA = lowSegment * LO_VERTICES + LO_SEGMENTS;
        lowB = (lowSegment + 1) * LO_VERTICES + LO_SEGMENTS;
      } else if (side === 'east') {
        highGx = HI_SEGMENTS;
        highGz = k;
        lowA = lowSegment * LO_VERTICES;
        lowB = (lowSegment + 1) * LO_VERTICES;
      } else if (side === 'south') {
        highGx = k;
        highGz = 0;
        lowA = LO_SEGMENTS * LO_VERTICES + lowSegment;
        lowB = lowA + 1;
      } else {
        highGx = k;
        highGz = HI_SEGMENTS;
        lowA = lowSegment;
        lowB = lowSegment + 1;
      }
      this.writeLowSample(highGeo, lowGeo, highGz * HI_VERTICES + highGx, lowA, lowB, f);
    }
  }

  /** Restores a full-resolution HIGH edge that no longer borders a LOW cell. */
  resetSideFromBase(cell, side) {
    const geo = cell.hi.geometry;
    const base = cell.base;
    const pos = geo.getAttribute('position').array;
    const norm = geo.getAttribute('normal').array;
    const col = geo.getAttribute('color').array;
    const bio = geo.getAttribute('aTerrainBiome').array;
    for (let k = 0; k <= HI_SEGMENTS; k++) {
      let gx;
      let gz;
      if (side === 'west') {
        gx = 0;
        gz = k;
      } else if (side === 'east') {
        gx = HI_SEGMENTS;
        gz = k;
      } else if (side === 'south') {
        gx = k;
        gz = 0;
      } else {
        gx = k;
        gz = HI_SEGMENTS;
      }
      const vertex = gz * HI_VERTICES + gx;
      const idx3 = vertex * 3;
      const idx4 = vertex * 4;
      pos[idx3] = base.x[vertex];
      pos[idx3 + 1] = base.y[vertex];
      pos[idx3 + 2] = base.z[vertex];
      norm[idx3] = base.normals[idx3];
      norm[idx3 + 1] = base.normals[idx3 + 1];
      norm[idx3 + 2] = base.normals[idx3 + 2];
      col[idx3] = base.colors[idx3];
      col[idx3 + 1] = base.colors[idx3 + 1];
      col[idx3 + 2] = base.colors[idx3 + 2];
      bio[idx4] = base.biomes[idx4];
      bio[idx4 + 1] = base.biomes[idx4 + 1];
      bio[idx4 + 2] = base.biomes[idx4 + 2];
      bio[idx4 + 3] = base.biomes[idx4 + 3];
    }
  }

  /**
   * Makes every LOW-facing HIGH edge follow the exact LOW edge geometry and
   * attributes. Shared corners follow LOW whenever any cell around the corner
   * is LOW, so diagonal neighbours cannot open a one-point gap.
   */
  refreshHighBoundaries(cell) {
    if (!cell.hi) return false;
    const signature = this.constraintSignature(cell);
    if (cell.constraintSignature === signature) return false;
    const highGeo = cell.hi.geometry;
    for (const side of LOD_SIDES) {
      const neighbor = this.neighbor(cell, side.dx, side.dz);
      if (neighbor && !neighbor.hi) this.applySideFromLow(cell, side.id, neighbor);
      else this.resetSideFromBase(cell, side.id);
    }
    for (const corner of LOD_CORNERS) {
      const source = corner.sources
        .map(([dx, dz, gx, gz]) => ({ cell: this.neighbor(cell, dx, dz), gx, gz }))
        .find((entry) => entry.cell && !entry.cell.hi);
      if (!source) continue;
      const lowVertex = source.gz * LO_VERTICES + source.gx;
      this.writeLowSample(
        highGeo,
        source.cell.lo.geometry,
        corner.gz * HI_VERTICES + corner.gx,
        lowVertex,
        lowVertex,
        0,
      );
    }
    for (const name of ['position', 'normal', 'color', 'aTerrainBiome']) {
      highGeo.getAttribute(name).needsUpdate = true;
    }
    highGeo.computeBoundingSphere();
    cell.constraintSignature = signature;
    this.boundaryRefreshes += 1;
    return true;
  }

  refreshHighNeighbors(cell) {
    for (let dz = -1; dz <= 1; dz++) {
      for (let dx = -1; dx <= 1; dx++) {
        if (dx === 0 && dz === 0) continue;
        const neighbor = this.neighbor(cell, dx, dz);
        if (neighbor?.hi) this.refreshHighBoundaries(neighbor);
      }
    }
  }

  load(cell) {
    if (cell.hi) return;
    const data = this.buildGridData(cell.x0, cell.z0, false);
    const hi = this.wrapMesh(data.geometry);
    cell.base = data.base;
    cell.hi = hi;
    cell.constraintSignature = null;
    this.scene.add(hi);
    cell.lo.visible = false;
    const geo = hi.geometry;
    // The collider keeps the full-resolution HIGH surface. Conformed edges only
    // face unloaded cells at least 320 m away, outside the playable collision zone.
    cell.collider = this.world.createCollider(
      RAPIER.ColliderDesc.trimesh(
        new Float32Array(geo.getAttribute('position').array),
        new Uint32Array(geo.getIndex().array),
        RAPIER.TriMeshFlags.FIX_INTERNAL_EDGES,
      ).setFriction(0.8),
    );
    this.refreshHighBoundaries(cell);
    this.refreshHighNeighbors(cell);
  }

  unload(cell) {
    if (cell.hi) {
      this.scene.remove(cell.hi);
      cell.hi.geometry.dispose();
      cell.hi = null;
    }
    if (cell.collider) {
      this.world.removeCollider(cell.collider, false);
      cell.collider = null;
    }
    cell.base = null;
    cell.constraintSignature = null;
    cell.lo.visible = true;
    this.refreshHighNeighbors(cell);
  }

  update(x, z, budget = 1) {
    const toLoad = [];
    for (const cell of this.cells) {
      const dx = Math.max(cell.x0 - x, 0, x - cell.x0 - CELL_SIZE);
      const dz = Math.max(cell.z0 - z, 0, z - cell.z0 - CELL_SIZE);
      const dist = Math.hypot(dx, dz);
      if (!cell.hi && dist < HI_LOAD_RADIUS) toLoad.push({ cell, d: dist });
      else if (cell.hi && dist > HI_UNLOAD_RADIUS) this.unload(cell);
    }
    toLoad.sort((a, b) => a.d - b.d);
    let remaining = budget;
    for (const entry of toLoad) {
      if (remaining <= 0 && entry.d > 60) break;
      this.load(entry.cell);
      remaining--;
    }
  }

  get loadedCells() {
    return this.cells.reduce((acc, cell) => acc + (cell.hi ? 1 : 0), 0);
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
