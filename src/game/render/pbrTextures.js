// BAYSIDE - Procedural PBR texture synthesis (Graphics Module 6).
// Deterministic, tileable DataTextures generated in pure JS: runs in Node tests
// and the browser, needs no DOM and no external assets. Data maps stay linear
// (NoColorSpace); albedo maps use SRGBColorSpace.
import {
  DataTexture,
  LinearFilter,
  LinearMipmapLinearFilter,
  NoColorSpace,
  RGBAFormat,
  RepeatWrapping,
  SRGBColorSpace,
  UnsignedByteType,
} from 'three';

// Default UV tiling per texture type (shared by all materials using the type).
export const PBR_TEXTURE_REPEAT = {
  asphalt: [4, 4],
  concrete: [2.5, 2.5],
  paver: [4, 4],
  stucco: [4, 4],
  roofTile: [4, 4],
  brick: [2, 2],
  stone: [2, 2],
  brushedMetal: [2, 2],
  paintedMetal: [3, 3],
  rust: [2, 2],
  wood: [1, 2],
  bark: [2, 4],
  foliage: [2, 2],
  rock: [1.5, 1.5],
  rubber: [4, 4],
  leather: [4, 4],
  fabric: [6, 6],
  ceramic: [3, 3],
  sand: [3, 3],
  gravel: [3, 3],
  carPaint: [4, 4],
};

const TEXTURE_KINDS = {
  asphalt: ['normal', 'roughness'],
  concrete: ['normal', 'roughness'],
  paver: ['normal', 'roughness'],
  stucco: ['normal', 'roughness'],
  roofTile: ['normal', 'roughness'],
  brick: ['albedo', 'normal', 'roughness'],
  stone: ['albedo', 'normal', 'roughness'],
  brushedMetal: ['normal', 'roughness', 'metalness'],
  paintedMetal: ['normal', 'roughness'],
  rust: ['albedo', 'normal', 'roughness', 'metalness'],
  wood: ['albedo', 'normal', 'roughness'],
  bark: ['normal', 'roughness'],
  foliage: ['normal', 'roughness'],
  rock: ['normal', 'roughness'],
  rubber: ['normal', 'roughness'],
  leather: ['normal', 'roughness'],
  fabric: ['normal', 'roughness'],
  ceramic: ['albedo', 'normal', 'roughness'],
  sand: ['albedo', 'normal', 'roughness'],
  gravel: ['albedo', 'normal', 'roughness'],
  carPaint: ['normal', 'roughness'],
};

export const PBR_TEXTURE_TYPES = Object.keys(TEXTURE_KINDS);

export function pbrTextureKinds(type) {
  return TEXTURE_KINDS[type] ?? [];
}

const clamp = (value, min, max) => (value < min ? min : value > max ? max : value);
const clamp01 = (value) => clamp(value, 0, 1);
const mix = (a, b, t) => a + (b - a) * t;
const smoothstep = (edge0, edge1, x) => {
  const t = clamp01((x - edge0) / (edge1 - edge0));
  return t * t * (3 - 2 * t);
};
const fract = (x) => x - Math.floor(x);

// Integer lattice hash with an explicit seed. Deterministic across sessions.
function hash2(x, y, seed) {
  let h = Math.imul(x | 0, 374761393) ^ Math.imul(y | 0, 668265263) ^ Math.imul(seed | 0, 1442695041);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  h ^= h >>> 16;
  return (h >>> 0) / 4294967296;
}

function fade(t) {
  return t * t * (3 - 2 * t);
}

// Periodic value noise: px / py are integer periods per tile in u / v.
// Sampling wraps at the lattice boundary, so the texture is exactly tileable.
function tileNoise(u, v, px, py, seed) {
  const x = fract(u) * px;
  const y = fract(v) * py;
  const x0 = Math.floor(x);
  const y0 = Math.floor(y);
  const fx = fade(x - x0);
  const fy = fade(y - y0);
  const xa = ((x0 % px) + px) % px;
  const xb = (xa + 1) % px;
  const ya = ((y0 % py) + py) % py;
  const yb = (ya + 1) % py;
  const a = hash2(xa, ya, seed);
  const b = hash2(xb, ya, seed);
  const c = hash2(xa, yb, seed);
  const d = hash2(xb, yb, seed);
  const top = a + (b - a) * fx;
  const bottom = c + (d - c) * fx;
  return top + (bottom - top) * fy;
}

function fbm(u, v, px, py, octaves, seed, gain = 0.5) {
  let amp = 0.5;
  let sum = 0;
  let norm = 0;
  for (let i = 0; i < octaves; i += 1) {
    sum += amp * tileNoise(u, v, px << i, py << i, seed + i * 17);
    norm += amp;
    amp *= gain;
  }
  return sum / norm;
}

function ridged(u, v, px, py, octaves, seed) {
  let amp = 0.5;
  let sum = 0;
  let norm = 0;
  for (let i = 0; i < octaves; i += 1) {
    const n = tileNoise(u, v, px << i, py << i, seed + i * 23);
    sum += amp * (1 - Math.abs(2 * n - 1));
    norm += amp;
    amp *= 0.5;
  }
  return sum / norm;
}

const SEEDS = {
  asphalt: 11, concrete: 23, paver: 31, stucco: 41, roofTile: 53, brick: 61,
  stone: 71, brushedMetal: 83, paintedMetal: 97, rust: 101, wood: 113, bark: 127,
  foliage: 139, rock: 149, rubber: 163, leather: 173, fabric: 181, ceramic: 191,
  sand: 199, gravel: 211, carPaint: 223,
};

function makeFields(type, size) {
  const kinds = new Set(TEXTURE_KINDS[type] ?? []);
  const count = size * size;
  const height = kinds.has('normal') ? new Float32Array(count) : null;
  const roughness = kinds.has('roughness') ? new Float32Array(count) : null;
  const metalness = kinds.has('metalness') ? new Float32Array(count) : null;
  const albedo = kinds.has('albedo') ? new Uint8Array(count * 4) : null;
  const seed = SEEDS[type] ?? 7;
  for (let y = 0; y < size; y += 1) {
    const v = (y + 0.5) / size;
    for (let x = 0; x < size; x += 1) {
      const u = (x + 0.5) / size;
      const i = y * size + x;
      let h = 0;
      let r = 0.8;
      let m = 1;
      let R = 200;
      let G = 200;
      let B = 200;

      switch (type) {
        case 'asphalt': {
          const coarse = fbm(u, v, 3, 3, 4, seed);
          const grain = fbm(u, v, 24, 24, 3, seed + 3);
          const aggregate = tileNoise(u, v, 64, 64, seed + 7) * 0.65 + tileNoise(u, v, 128, 128, seed + 9) * 0.35;
          const crack = smoothstep(0.9, 0.985, ridged(u, v, 5, 5, 3, seed + 13)) * smoothstep(0.42, 0.6, coarse);
          const patchMask = smoothstep(0.56, 0.61, fbm(u, v, 2, 2, 2, seed + 19));
          const wear = smoothstep(0.62, 0.9, coarse);
          h = grain * 0.55 + aggregate * 0.22 + coarse * 0.3 - crack * 0.55 - patchMask * 0.08;
          r = 0.84 + grain * 0.1 + (1 - coarse) * 0.04 - patchMask * 0.1 + crack * 0.08 - wear * 0.06;
          break;
        }
        case 'concrete': {
          const coarse = fbm(u, v, 3, 3, 3, seed);
          const grain = fbm(u, v, 20, 20, 3, seed + 2);
          const pore = smoothstep(0.74, 0.92, tileNoise(u, v, 48, 48, seed + 5)) * smoothstep(0.35, 0.7, coarse);
          const line = 1 - smoothstep(0.0, 0.035, Math.abs(fract(v * 4 + 0.5) - 0.5));
          const stain = fbm(u, v, 2, 2, 3, seed + 11);
          h = grain * 0.45 + coarse * 0.35 - pore * 0.4 - line * 0.3;
          r = 0.78 + grain * 0.1 + (1 - stain) * 0.08 + pore * 0.05 + line * 0.04;
          break;
        }
        case 'paver': {
          const rows = 4;
          const cols = 4;
          const row = Math.floor(v * rows);
          const shift = (row % 2) * 0.5;
          const cu = fract(u * cols + shift);
          const cv = fract(v * rows);
          const edgeU = Math.min(cu, 1 - cu);
          const edgeV = Math.min(cv, 1 - cv);
          const joint = 1 - smoothstep(0.012, 0.055, Math.min(edgeU * cols, edgeV * rows));
          const cellX = Math.floor(u * cols + shift) % cols;
          const cellTone = hash2(cellX, row, seed + 4);
          const grain = fbm(u, v, 24, 24, 3, seed + 1);
          const coarse = fbm(u, v, 3, 3, 3, seed + 6);
          h = (1 - joint) * (0.55 + cellTone * 0.15) + grain * 0.22 - joint * 0.75 + coarse * 0.12;
          r = 0.78 + cellTone * 0.1 + grain * 0.07 + joint * 0.12;
          break;
        }
        case 'stucco': {
          const coarse = fbm(u, v, 4, 4, 3, seed);
          const grain = fbm(u, v, 32, 32, 3, seed + 3);
          const trowel = tileNoise(u, v, 6, 28, seed + 9) * 0.6 + tileNoise(u, v, 28, 6, seed + 12) * 0.4;
          h = grain * 0.55 + coarse * 0.2 + trowel * 0.3;
          r = 0.8 + grain * 0.09 + coarse * 0.05 + trowel * 0.03;
          break;
        }
        case 'roofTile': {
          const rows = 6;
          const cols = 5;
          const row = Math.floor(v * rows);
          const shift = (row % 2) * 0.5;
          const cu = fract(u * cols + shift);
          const cv = fract(v * rows);
          const edge = Math.min(cu, 1 - cu);
          const scallop = smoothstep(0.0, 0.25, cv) * (1 - smoothstep(0.82, 1.0, cv));
          const groove = (1 - smoothstep(0.02, 0.09, edge)) + (1 - smoothstep(0.0, 0.08, cv));
          const grain = fbm(u, v, 18, 18, 3, seed + 2);
          const tone = hash2(Math.floor(u * cols + shift) % cols, row, seed + 5);
          h = scallop * 0.5 + tone * 0.25 + grain * 0.2 - groove * 0.55;
          r = 0.68 + tone * 0.12 + grain * 0.09 + groove * 0.08;
          break;
        }
        case 'brick': {
          const rows = 8;
          const cols = 4;
          const row = Math.floor(v * rows);
          const shift = (row % 2) * 0.5;
          const cu = fract(u * cols + shift);
          const cv = fract(v * rows);
          const mu = Math.min(cu, 1 - cu) * cols;
          const mv = Math.min(cv, 1 - cv) * rows;
          const mortar = 1 - smoothstep(0.035, 0.1, Math.min(mu, mv * 0.55));
          const grain = fbm(u, v, 26, 26, 3, seed + 2);
          const tone = hash2(Math.floor(u * cols + shift) % cols, row, seed + 6);
          const coarse = fbm(u, v, 3, 3, 3, seed + 8);
          h = (1 - mortar) * (0.45 + tone * 0.2) + grain * 0.2 - mortar * 0.7;
          r = 0.8 + tone * 0.08 + grain * 0.07 + mortar * 0.1;
          // Terracotta / clay brick albedo (sRGB bytes).
          const warm = 0.62 + tone * 0.26 + coarse * 0.12;
          R = mix(152, 196, warm) + grain * 18;
          G = mix(74, 108, warm) + grain * 12;
          B = mix(52, 78, warm) + grain * 8;
          if (mortar > 0.2) {
            R = mix(R, 176, mortar);
            G = mix(G, 168, mortar);
            B = mix(B, 156, mortar);
          }
          break;
        }
        case 'stone': {
          const warp = fbm(u, v, 3, 3, 3, seed + 2);
          const vein = ridged(u + warp * 0.12, v - warp * 0.08, 4, 4, 4, seed + 5);
          const grain = fbm(u, v, 24, 24, 3, seed + 9);
          const mott = fbm(u, v, 5, 5, 3, seed + 11);
          h = vein * 0.55 + grain * 0.3 + mott * 0.2;
          r = 0.66 + (1 - vein) * 0.16 + grain * 0.08;
          // Light neutral albedo so vertex colours / material colour tint stone.
          const t = 0.7 + vein * 0.2 + grain * 0.12;
          R = 255 * t;
          G = 252 * t;
          B = 246 * t;
          break;
        }
        case 'brushedMetal': {
          const streak = fbm(u, v, 64, 4, 3, seed) * 0.65 + fbm(u, v, 128, 8, 2, seed + 3) * 0.35;
          const coarse = fbm(u, v, 4, 2, 3, seed + 7);
          const scratch = smoothstep(0.86, 0.98, tileNoise(u, v, 96, 3, seed + 11));
          h = streak * 0.55 + coarse * 0.25 - scratch * 0.5;
          r = 0.24 + streak * 0.14 + coarse * 0.08 + scratch * 0.14;
          m = 0.86 + streak * 0.12;
          break;
        }
        case 'paintedMetal': {
          const peel = fbm(u, v, 48, 48, 3, seed) * 0.6 + tileNoise(u, v, 96, 96, seed + 4) * 0.4;
          const coarse = fbm(u, v, 4, 4, 3, seed + 7);
          const chip = smoothstep(0.82, 0.94, fbm(u, v, 6, 6, 3, seed + 9));
          h = peel * 0.55 + coarse * 0.15 - chip * 0.45;
          r = 0.3 + peel * 0.1 + coarse * 0.08 + chip * 0.25;
          break;
        }
        case 'rust': {
          const flake = fbm(u, v, 12, 12, 4, seed);
          const patch = smoothstep(0.42, 0.66, fbm(u, v, 3, 3, 4, seed + 5));
          const grain = fbm(u, v, 40, 40, 3, seed + 9);
          const ridge = ridged(u, v, 8, 8, 3, seed + 13);
          h = flake * 0.5 + grain * 0.22 + ridge * 0.25 * patch - patch * 0.15;
          r = 0.6 + flake * 0.16 + patch * 0.18 + grain * 0.06;
          m = 0.7 * (1 - patch * 0.85) + grain * 0.12;
          const rustTone = clamp01(patch * 0.85 + flake * 0.25);
          R = mix(96, 168, rustTone) + grain * 22;
          G = mix(102, 92, rustTone) + grain * 16;
          B = mix(104, 54, rustTone) + grain * 10;
          break;
        }
        case 'wood': {
          const planks = 4;
          const row = Math.floor(v * planks);
          const cv = fract(v * planks);
          const seam = 1 - smoothstep(0.015, 0.07, Math.min(cv, 1 - cv));
          const warp = fbm(u, v, 2, 6, 3, seed + 2);
          const grain = tileNoise(u + warp * 0.06, v, 3, 48, seed + 5) * 0.6 + tileNoise(u, v, 6, 96, seed + 8) * 0.4;
          const rings = 0.5 + 0.5 * Math.sin((v * planks * 12 + warp * 6) * Math.PI);
          const coarse = fbm(u, v, 4, 4, 3, seed + 11);
          const knot = smoothstep(0.9, 0.97, tileNoise(u, v, 10, 10, seed + 15));
          h = grain * 0.45 + rings * 0.25 + coarse * 0.2 - seam * 0.6 - knot * 0.25;
          r = 0.58 + grain * 0.14 + coarse * 0.12 + seam * 0.1;
          // Neutral grain albedo multiplied by the material colour tint.
          const bt = clamp01(0.68 + grain * 0.2 + rings * 0.08 - seam * 0.35 - knot * 0.2);
          R = 255 * bt;
          G = 250 * bt;
          B = 242 * bt;
          break;
        }
        case 'bark': {
          const ridges = fbm(u, v, 20, 3, 4, seed) * 0.65 + fbm(u, v, 40, 6, 3, seed + 4) * 0.35;
          const cracks = 1 - smoothstep(0.0, 0.22, Math.abs(fbm(u, v, 14, 2, 3, seed + 9) - 0.5));
          const grain = fbm(u, v, 48, 24, 2, seed + 13);
          h = ridges * 0.65 + grain * 0.18 - cracks * 0.5;
          r = 0.86 + grain * 0.08 + cracks * 0.04;
          break;
        }
        case 'foliage': {
          const vein = ridged(u, v, 10, 4, 3, seed) * 0.6 + fbm(u, v, 32, 32, 3, seed + 5) * 0.4;
          const cell = smoothstep(0.55, 0.85, tileNoise(u, v, 20, 20, seed + 9));
          h = vein * 0.55 + cell * 0.3;
          r = 0.72 + vein * 0.12 + cell * 0.08;
          break;
        }
        case 'rock': {
          const strata = fbm(u, v, 4, 10, 4, seed);
          const crack = smoothstep(0.85, 0.98, ridged(u, v, 5, 5, 4, seed + 5));
          const grain = fbm(u, v, 32, 32, 3, seed + 9);
          h = strata * 0.55 + grain * 0.25 - crack * 0.5;
          r = 0.82 + grain * 0.08 + crack * 0.08;
          break;
        }
        case 'rubber': {
          const grain = fbm(u, v, 36, 36, 3, seed) * 0.65 + tileNoise(u, v, 100, 100, seed + 5) * 0.35;
          const tread = 0.5 + 0.5 * Math.sin((u * 18 + 0.15 * Math.sin(v * 20)) * Math.PI * 2);
          h = grain * 0.55 + tread * 0.2;
          r = 0.88 + grain * 0.08;
          break;
        }
        case 'leather': {
          const pore = fbm(u, v, 32, 32, 3, seed) * 0.55 + smoothstep(0.6, 0.82, tileNoise(u, v, 22, 22, seed + 5)) * 0.4;
          const wrinkle = fbm(u, v, 6, 26, 3, seed + 9);
          h = pore * 0.6 + wrinkle * 0.3;
          r = 0.5 + pore * 0.13 + wrinkle * 0.09;
          break;
        }
        case 'fabric': {
          const weave = 0.5 + 0.5 * Math.sin(u * 96 * Math.PI) * Math.sin(v * 96 * Math.PI);
          const grain = fbm(u, v, 48, 48, 3, seed);
          const fold = fbm(u, v, 5, 5, 3, seed + 7);
          h = weave * 0.35 + grain * 0.35 + fold * 0.3;
          r = 0.84 + weave * 0.07 + grain * 0.06;
          break;
        }
        case 'ceramic': {
          const tiles = 4;
          const row = Math.floor(v * tiles);
          const col = Math.floor(u * tiles);
          const cu = fract(u * tiles);
          const cv = fract(v * tiles);
          const grout = 1 - smoothstep(0.015, 0.055, Math.min(Math.min(cu, 1 - cu), Math.min(cv, 1 - cv)));
          const tone = hash2(col, row, seed + 3);
          const vein = fbm(u, v, 8, 8, 3, seed + 6);
          const bevel = smoothstep(0.0, 0.12, Math.min(cu, 1 - cu, cv, 1 - cv));
          h = bevel * 0.35 + vein * 0.15 - grout * 0.8;
          r = 0.26 + tone * 0.08 + vein * 0.1 + grout * 0.4;
          const ct = 0.84 + tone * 0.08 + vein * 0.06;
          R = 255 * ct;
          G = 248 * ct;
          B = 236 * ct;
          if (grout > 0.1) {
            R = mix(R, 150, grout);
            G = mix(G, 146, grout);
            B = mix(B, 140, grout);
          }
          break;
        }
        case 'sand': {
          const ripple = 0.5 + 0.5 * Math.sin((v * 10 + fbm(u, v, 3, 3, 3, seed) * 3.5) * Math.PI * 2);
          const grain = fbm(u, v, 64, 64, 3, seed + 5) * 0.6 + tileNoise(u, v, 128, 128, seed + 7) * 0.4;
          const coarse = fbm(u, v, 4, 4, 3, seed + 11);
          h = ripple * 0.4 + grain * 0.35 + coarse * 0.2;
          r = 0.78 + grain * 0.09 - ripple * 0.04;
          const st = 0.8 + grain * 0.1 + coarse * 0.08;
          R = 232 * st;
          G = 210 * st;
          B = 164 * st;
          break;
        }
        case 'gravel': {
          const cellA = tileNoise(u, v, 36, 36, seed);
          const cellB = tileNoise(u, v, 64, 64, seed + 5);
          const pebble = Math.max(cellA, cellB * 0.8);
          const edge = smoothstep(0.42, 0.6, pebble) - smoothstep(0.72, 0.9, pebble) * 0.5;
          const grain = fbm(u, v, 80, 80, 2, seed + 9);
          h = pebble * 0.7 + grain * 0.2 - edge * 0.3;
          r = 0.8 + grain * 0.09 + (1 - pebble) * 0.06;
          const gt = 0.62 + pebble * 0.3 + grain * 0.1;
          R = 206 * gt;
          G = 200 * gt;
          B = 188 * gt;
          break;
        }
        case 'carPaint': {
          // Fine clearcoat orange-peel + subtle metallic flake roughness.
          const peel = fbm(u, v, 48, 48, 3, seed) * 0.65 + tileNoise(u, v, 96, 96, seed + 4) * 0.35;
          const flake = tileNoise(u, v, 128, 128, seed + 9);
          h = peel * 0.7 + flake * 0.3;
          r = 0.08 + peel * 0.05 + flake * 0.04;
          break;
        }
        default:
          break;
      }

      if (height) height[i] = h;
      if (roughness) roughness[i] = clamp(r, 0.04, 0.99);
      if (metalness) metalness[i] = clamp(m, 0, 1);
      if (albedo) {
        const j = i * 4;
        albedo[j] = Math.max(0, Math.min(255, Math.round(R)));
        albedo[j + 1] = Math.max(0, Math.min(255, Math.round(G)));
        albedo[j + 2] = Math.max(0, Math.min(255, Math.round(B)));
        albedo[j + 3] = 255;
      }
    }
  }
  return { height, roughness, metalness, albedo };
}

function dataTexture(data, size, colorSpace, anisotropy) {
  const texture = new DataTexture(data, size, size, RGBAFormat, UnsignedByteType);
  texture.wrapS = RepeatWrapping;
  texture.wrapT = RepeatWrapping;
  texture.minFilter = LinearMipmapLinearFilter;
  texture.magFilter = LinearFilter;
  texture.generateMipmaps = true;
  texture.anisotropy = anisotropy;
  texture.colorSpace = colorSpace;
  texture.needsUpdate = true;
  return texture;
}

function encodeNormal(height, size, strength) {
  const data = new Uint8Array(size * size * 4);
  const wrap = (value) => ((value % size) + size) % size;
  for (let y = 0; y < size; y += 1) {
    const up = wrap(y + 1) * size;
    const down = wrap(y - 1) * size;
    const row = y * size;
    for (let x = 0; x < size; x += 1) {
      const left = wrap(x - 1);
      const right = wrap(x + 1);
      const dx = (height[row + right] - height[row + left]) * strength;
      const dy = (height[up + x] - height[down + x]) * strength;
      const inv = 1 / Math.hypot(dx, dy, 1);
      const j = (row + x) * 4;
      data[j] = Math.round((-dx * inv * 0.5 + 0.5) * 255);
      data[j + 1] = Math.round((-dy * inv * 0.5 + 0.5) * 255);
      data[j + 2] = Math.round((inv * 0.5 + 0.5) * 255);
      data[j + 3] = 255;
    }
  }
  return data;
}

function encodeChannel(values, size, lo = 0, hi = 1) {
  const data = new Uint8Array(size * size * 4);
  const span = hi - lo || 1;
  for (let i = 0; i < values.length; i += 1) {
    const v = Math.max(0, Math.min(255, Math.round(((values[i] - lo) / span) * 255)));
    const j = i * 4;
    data[j] = v;
    data[j + 1] = v;
    data[j + 2] = v;
    data[j + 3] = 255;
  }
  return data;
}

const NORMAL_STRENGTH = {
  asphalt: 6, concrete: 5, paver: 7, stucco: 4.5, roofTile: 6, brick: 6, stone: 6,
  brushedMetal: 2.2, paintedMetal: 2.6, rust: 6, wood: 5, bark: 7, foliage: 5,
  rock: 8, rubber: 4, leather: 5, fabric: 4, ceramic: 5, sand: 4.5, gravel: 7, carPaint: 2,
};

// Creates a full texture set for one type at one resolution. All texture names
// are cached by the material library; this function always returns fresh ones.
export function createPbrTextureSet(type, size = 256, options = {}) {
  const anisotropy = options.anisotropy ?? 8;
  const kinds = TEXTURE_KINDS[type];
  if (!kinds) throw new Error(`Unknown PBR texture type: ${type}`);
  const repeat = options.repeat ?? PBR_TEXTURE_REPEAT[type] ?? [1, 1];
  const fields = makeFields(type, size);
  const maps = {};
  const textures = [];
  const add = (kind, texture) => {
    texture.name = `pbr:${type}:${kind}`;
    texture.repeat.set(repeat[0], repeat[1]);
    texture.userData.pbrType = type;
    texture.userData.pbrKind = kind;
    maps[kind] = texture;
    textures.push(texture);
  };
  const strength = options.normalStrength ?? NORMAL_STRENGTH[type] ?? 5;
  if (fields.height) {
    add('normal', dataTexture(encodeNormal(fields.height, size, strength), size, NoColorSpace, anisotropy));
  }
  if (fields.roughness) {
    add('roughness', dataTexture(encodeChannel(fields.roughness, size), size, NoColorSpace, anisotropy));
  }
  if (fields.metalness) {
    add('metalness', dataTexture(encodeChannel(fields.metalness, size), size, NoColorSpace, anisotropy));
  }
  if (fields.albedo) {
    add('albedo', dataTexture(fields.albedo, size, SRGBColorSpace, anisotropy));
  }
  const mipBytes = Math.round(size * size * 4 * (4 / 3));
  return {
    type,
    size,
    repeat: [repeat[0], repeat[1]],
    maps,
    textures,
    bytes: textures.length * mipBytes,
  };
}
