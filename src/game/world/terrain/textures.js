// Module 11 procedural terrain PBR detail textures.
// One RGBA DataArrayTexture holds four tileable layers (grass, soil, sand, rock):
// RGB albedo in sRGB and A = roughness. A second DataArrayTexture holds tangent-space
// normals. Array textures wrap per layer without atlas bleeding. Everything is generated
// once from periodic noise, so no external image files are loaded.
import {
  ClampToEdgeWrapping,
  DataArrayTexture,
  DataTexture,
  LinearFilter,
  LinearMipmapLinearFilter,
  NoColorSpace,
  RGBAFormat,
  RepeatWrapping,
  SRGBColorSpace,
  UnsignedByteType,
} from 'three';

export const TERRAIN_TEXTURE_SIZE = 256;
export const TERRAIN_LAYERS = ['grass', 'soil', 'sand', 'rock'];

function hash2(ix, iz, seed) {
  let h = Math.imul(ix, 374761393) + Math.imul(iz, 668265263) + Math.imul(seed, 1442695041);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}

function noise2(u, v, freq, seed) {
  const x = u * freq;
  const z = v * freq;
  const ix = Math.floor(x);
  const iz = Math.floor(z);
  const fx = x - ix;
  const fz = z - iz;
  const sx = fx * fx * (3 - 2 * fx);
  const sz = fz * fz * (3 - 2 * fz);
  const wrap = (n) => ((n % freq) + freq) % freq;
  const a = hash2(wrap(ix), wrap(iz), seed);
  const b = hash2(wrap(ix + 1), wrap(iz), seed);
  const c = hash2(wrap(ix), wrap(iz + 1), seed);
  const d = hash2(wrap(ix + 1), wrap(iz + 1), seed);
  const top = a + (b - a) * sx;
  const bottom = c + (d - c) * sx;
  return top + (bottom - top) * sz;
}

function fbm(u, v, freq, octaves, seed) {
  let sum = 0;
  let amp = 0.5;
  let norm = 0;
  let f = freq;
  for (let o = 0; o < octaves; o++) {
    sum += noise2(u, v, f, seed + o * 37) * amp;
    norm += amp;
    amp *= 0.5;
    f *= 2;
  }
  return sum / norm;
}

const clamp01 = (x) => (x < 0 ? 0 : x > 1 ? 1 : x);
const lerp = (a, b, t) => a + (b - a) * t;
const smooth = (a, b, x) => {
  const t = clamp01((x - a) / (b - a));
  return t * t * (3 - 2 * t);
};
const TAU = Math.PI * 2;

// Each layer fills { h, r, g, b, rough } for one texel (u,v in 0..1).
function grassTexel(u, v) {
  const n1 = fbm(u, v, 6, 4, 11);
  const n2 = fbm(u, v, 22, 3, 29);
  const n3 = noise2(u, v, 88, 7);
  const blade = Math.abs(noise2(u, v, 64, 5) * 2 - 1);
  const green = clamp01((n1 * 0.62 + n2 * 0.38 - 0.32) * 2.1);
  const dry = clamp01((fbm(u, v, 4, 2, 90) - 0.56) * 3.2);
  let r = 68 + green * 48 + (n3 - 0.5) * 22;
  let g = 96 + green * 44 + (n3 - 0.5) * 22;
  let b = 36 + green * 26 + (n3 - 0.5) * 10;
  r = lerp(r, 152, dry * 0.55);
  g = lerp(g, 136, dry * 0.5);
  b = lerp(b, 76, dry * 0.45);
  const h = n1 * 0.5 + n2 * 0.28 + (1 - blade) * 0.22;
  const rough = lerp(0.95, 0.78, n2) - dry * 0.03;
  return { h, r, g, b, rough };
}

function soilTexel(u, v) {
  const n1 = fbm(u, v, 5, 4, 111);
  const n2 = fbm(u, v, 19, 3, 129);
  const n3 = noise2(u, v, 74, 107);
  const pebble = smooth(0.7, 0.82, noise2(u, v, 42, 177));
  const damp = smooth(0.52, 0.7, n1);
  let r = 104 + n1 * 42 + (n3 - 0.5) * 22;
  let g = 84 + n1 * 34 + (n3 - 0.5) * 18;
  let b = 58 + n1 * 24 + (n3 - 0.5) * 14;
  r = lerp(r, 150, pebble * 0.65);
  g = lerp(g, 144, pebble * 0.65);
  b = lerp(b, 132, pebble * 0.65);
  r *= 1 - damp * 0.12;
  g *= 1 - damp * 0.12;
  b *= 1 - damp * 0.1;
  const h = n1 * 0.45 + n2 * 0.25 + pebble * 0.3;
  const rough = lerp(0.97, 0.82, pebble) - damp * 0.08;
  return { h, r, g, b, rough };
}

function sandTexel(u, v) {
  const n1 = fbm(u, v, 4, 3, 201);
  const n2 = fbm(u, v, 17, 3, 219);
  const n3 = noise2(u, v, 96, 207);
  const warp = fbm(u, v, 3, 2, 251) * 1.6;
  const ripple = Math.sin((v * 9 + warp + u * 0.6) * TAU);
  const fleck = smooth(0.86, 0.94, noise2(u, v, 64, 277));
  let r = 208 + ripple * 9 + n1 * 16 + (n3 - 0.5) * 18;
  let g = 188 + ripple * 8 + n1 * 15 + (n3 - 0.5) * 17;
  let b = 146 + ripple * 6 + n1 * 12 + (n3 - 0.5) * 14;
  r = lerp(r, 232, fleck * 0.5);
  g = lerp(g, 224, fleck * 0.5);
  b = lerp(b, 202, fleck * 0.5);
  const h = 0.5 + ripple * 0.22 + n2 * 0.25 + fleck * 0.08;
  const rough = 0.9 - ripple * 0.03 - n2 * 0.05 + fleck * 0.04;
  return { h, r, g, b, rough };
}

function rockTexel(u, v) {
  const n1 = fbm(u, v, 4, 4, 301);
  const n2 = fbm(u, v, 14, 4, 329);
  const n3 = noise2(u, v, 72, 307);
  const strata = Math.sin((v * 5.5 + n1 * 2.4 + u * 0.9) * TAU) * 0.5 + 0.5;
  const vein = Math.abs(fbm(u, v, 6, 3, 401) - 0.5);
  const crack = 1 - smooth(0.0, 0.04, vein);
  const base = 108 + n1 * 38 + n2 * 22 + (strata - 0.5) * 18;
  let r = base + (n3 - 0.5) * 16;
  let g = base * 0.965 + (n3 - 0.5) * 15;
  let b = base * 0.9 + (n3 - 0.5) * 14;
  const dark = 1 - crack * 0.5;
  r *= dark;
  g *= dark;
  b *= dark;
  const warm = smooth(0.5, 0.8, fbm(u, v, 3, 2, 433));
  r += warm * 8;
  b -= warm * 4;
  const h = clamp01(n1 * 0.42 + n2 * 0.3 + strata * 0.18 + 0.08 - crack * 0.38);
  const rough = clamp01(0.74 + n2 * 0.16 + crack * 0.15);
  return { h, r, g, b, rough };
}

const LAYER_TEXEL = [grassTexel, soilTexel, sandTexel, rockTexel];
const NORMAL_STRENGTH = [3.2, 3.8, 2.6, 6.2];

/**
 * Build the terrain PBR array textures. `size` is the edge of each of the four layers.
 * Returns { albedo, normal, size, layers, bytes, dispose() }.
 */
export function createTerrainTextures(size = TERRAIN_TEXTURE_SIZE) {
  const layerCount = 4;
  const albedoData = new Uint8Array(size * size * layerCount * 4);
  const normalData = new Uint8Array(size * size * layerCount * 4);
  const heights = new Float32Array(size * size);

  for (let layer = 0; layer < layerCount; layer++) {
    const texel = LAYER_TEXEL[layer];
    const strength = NORMAL_STRENGTH[layer];
    const base = layer * size * size;
    for (let y = 0; y < size; y++) {
      const v = (y + 0.5) / size;
      for (let x = 0; x < size; x++) {
        const u = (x + 0.5) / size;
        const t = texel(u, v);
        const h = clamp01(t.h);
        heights[y * size + x] = h;
        const i = (base + y * size + x) * 4;
        albedoData[i] = Math.max(0, Math.min(255, Math.round(t.r)));
        albedoData[i + 1] = Math.max(0, Math.min(255, Math.round(t.g)));
        albedoData[i + 2] = Math.max(0, Math.min(255, Math.round(t.b)));
        albedoData[i + 3] = Math.max(0, Math.min(255, Math.round(clamp01(t.rough) * 255)));
      }
    }
    for (let y = 0; y < size; y++) {
      const ym = (y + size - 1) % size;
      const yp = (y + 1) % size;
      for (let x = 0; x < size; x++) {
        const xm = (x + size - 1) % size;
        const xp = (x + 1) % size;
        const dx = (heights[y * size + xp] - heights[y * size + xm]) * strength;
        const dy = (heights[yp * size + x] - heights[ym * size + x]) * strength;
        const inv = 1 / Math.sqrt(dx * dx + dy * dy + 1);
        const i = (base + y * size + x) * 4;
        normalData[i] = Math.round((-dx * inv * 0.5 + 0.5) * 255);
        normalData[i + 1] = Math.round((-dy * inv * 0.5 + 0.5) * 255);
        normalData[i + 2] = Math.round((inv * 0.5 + 0.5) * 255);
        normalData[i + 3] = 255;
      }
    }
  }

  const albedo = new DataArrayTexture(albedoData, size, size, layerCount);
  albedo.name = 'terrain.albedoRoughness';
  albedo.colorSpace = SRGBColorSpace;
  albedo.wrapS = albedo.wrapT = RepeatWrapping;
  albedo.minFilter = LinearMipmapLinearFilter;
  albedo.magFilter = LinearFilter;
  albedo.generateMipmaps = true;
  albedo.anisotropy = 4;
  albedo.needsUpdate = true;

  const normal = new DataArrayTexture(normalData, size, size, layerCount);
  normal.name = 'terrain.normal';
  normal.colorSpace = NoColorSpace;
  normal.wrapS = normal.wrapT = RepeatWrapping;
  normal.minFilter = LinearMipmapLinearFilter;
  normal.magFilter = LinearFilter;
  normal.generateMipmaps = true;
  normal.anisotropy = 4;
  normal.needsUpdate = true;

  return {
    albedo,
    normal,
    size,
    layers: layerCount,
    bytes: albedoData.byteLength + normalData.byteLength,
    dispose() {
      albedo.dispose();
      normal.dispose();
    },
  };
}

let defaultTextures = null;

/** Lazily generated shared texture set; all terrain chunks use the same two textures. */
export function getTerrainTextures() {
  if (!defaultTextures) defaultTextures = createTerrainTextures(TERRAIN_TEXTURE_SIZE);
  return defaultTextures;
}

/** Small leaf-cluster alpha mask for the instanced foliage cards (no external image). */
export function createLeafTexture(size = 128, seed = 41) {
  const data = new Uint8Array(size * size * 4);
  let state = seed >>> 0;
  const rnd = () => {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
    return state / 4294967296;
  };
  const leaves = [];
  for (let i = 0; i < 150; i++) {
    const angle = rnd() * TAU;
    const radius = Math.sqrt(rnd()) * size * 0.46;
    leaves.push({
      x: size * 0.5 + Math.cos(angle) * radius,
      y: size * 0.5 + Math.sin(angle) * radius,
      rx: 5 + rnd() * 10,
      ry: 3 + rnd() * 5,
      rot: rnd() * TAU,
      light: 0.55 + rnd() * 0.45,
      hue: 78 + rnd() * 34,
    });
  }
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      let cover = 0;
      let light = 0;
      let hue = 100;
      for (const l of leaves) {
        const dx = x - l.x;
        const dy = y - l.y;
        const c = Math.cos(l.rot);
        const s = Math.sin(l.rot);
        const lx = (dx * c + dy * s) / l.rx;
        const ly = (-dx * s + dy * c) / l.ry;
        if (lx * lx + ly * ly <= 1) {
          cover = 1;
          light = l.light;
          hue = l.hue;
        }
      }
      const i = (y * size + x) * 4;
      if (cover) {
        data[i] = Math.max(0, Math.min(255, hue * 0.9 + light * 30));
        data[i + 1] = Math.max(0, Math.min(255, hue * 1.15 + light * 42));
        data[i + 2] = Math.max(0, Math.min(255, 28 + light * 26));
        data[i + 3] = 255;
      } else {
        data[i] = 46;
        data[i + 1] = 68;
        data[i + 2] = 28;
        data[i + 3] = 0;
      }
    }
  }
  const texture = new DataTexture(data, size, size, RGBAFormat, UnsignedByteType);
  texture.name = 'terrain.leaves';
  texture.colorSpace = SRGBColorSpace;
  texture.wrapS = texture.wrapT = ClampToEdgeWrapping;
  texture.minFilter = LinearFilter;
  texture.magFilter = LinearFilter;
  texture.generateMipmaps = false;
  texture.needsUpdate = true;
  return texture;
}
