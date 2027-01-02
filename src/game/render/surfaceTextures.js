// Deterministic, tileable procedural material maps shared by the world and
// Vice Coast renderers. All textures are data maps (NoColorSpace): normal and
// roughness values are not sRGB colour.
import { CanvasTexture, RepeatWrapping } from 'three';

const SIZE = 256;

function clamp01(v) {
  return v < 0 ? 0 : v > 1 ? 1 : v;
}

function smooth(t) {
  return t * t * (3 - 2 * t);
}

function hash(ix, iy, seed) {
  let h = Math.imul(ix | 0, 374761393) ^ Math.imul(iy | 0, 668265263) ^ Math.imul(seed | 0, 1442695041);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967295;
}

// Tileable value-noise lattice of `cells` x `cells` cells.
function tileNoise(cells, seed) {
  const grid = new Float32Array(cells * cells);
  for (let y = 0; y < cells; y++) for (let x = 0; x < cells; x++) grid[y * cells + x] = hash(x, y, seed);
  return (u, v) => {
    const x = u * cells, y = v * cells;
    const x0 = Math.floor(x), y0 = Math.floor(y);
    const fx = smooth(x - x0), fy = smooth(y - y0);
    const xa = ((x0 % cells) + cells) % cells, xb = (xa + 1) % cells;
    const ya = ((y0 % cells) + cells) % cells, yb = (ya + 1) % cells;
    const a = grid[ya * cells + xa], b = grid[ya * cells + xb];
    const c = grid[yb * cells + xa], d = grid[yb * cells + xb];
    return (a + (b - a) * fx) * (1 - fy) + (c + (d - c) * fx) * fy;
  };
}

function fbm(seed, octaves, startCells) {
  const layers = [];
  let cells = startCells;
  let total = 0;
  for (let i = 0; i < octaves; i++) {
    const amplitude = 0.5 ** i;
    layers.push({ n: tileNoise(cells, seed + i * 101), amplitude });
    total += amplitude;
    cells *= 2;
  }
  return (u, v) => {
    let value = 0;
    for (const l of layers) value += l.n(u, v) * l.amplitude;
    return value / total;
  };
}

function makeCanvas() {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = SIZE;
  return canvas;
}

function finish(canvas) {
  const texture = new CanvasTexture(canvas);
  texture.wrapS = texture.wrapT = RepeatWrapping;
  texture.anisotropy = 4;
  texture.needsUpdate = true;
  return texture;
}

function normalFromHeight(height, strength, seed) {
  const canvas = makeCanvas();
  const ctx = canvas.getContext('2d');
  const image = ctx.createImageData(SIZE, SIZE);
  const sample = (x, y) => height((((x % SIZE) + SIZE) % SIZE) / SIZE, (((y % SIZE) + SIZE) % SIZE) / SIZE);
  for (let y = 0; y < SIZE; y++) {
    for (let x = 0; x < SIZE; x++) {
      const dx = sample(x + 1, y) - sample(x - 1, y);
      const dy = sample(x, y + 1) - sample(x, y - 1);
      let nx = -dx * strength, ny = -dy * strength, nz = 1;
      const len = Math.hypot(nx, ny, nz) || 1;
      nx /= len; ny /= len; nz /= len;
      const i = (y * SIZE + x) * 4;
      image.data[i] = Math.round((nx * 0.5 + 0.5) * 255);
      image.data[i + 1] = Math.round((ny * 0.5 + 0.5) * 255);
      image.data[i + 2] = Math.round((nz * 0.5 + 0.5) * 255);
      image.data[i + 3] = 255;
    }
  }
  ctx.putImageData(image, 0, 0);
  return finish(canvas);
}

function grayFromField(field, seed, contrast = 1) {
  const canvas = makeCanvas();
  const ctx = canvas.getContext('2d');
  const image = ctx.createImageData(SIZE, SIZE);
  const grain = tileNoise(128, seed);
  for (let y = 0; y < SIZE; y++) {
    for (let x = 0; x < SIZE; x++) {
      const u = x / SIZE, v = y / SIZE;
      const n = field(u, v);
      const g = (grain(u, v) - 0.5) * 0.12;
      const value = clamp01(0.5 + (n - 0.5) * contrast + g);
      const i = (y * SIZE + x) * 4;
      image.data[i] = image.data[i + 1] = image.data[i + 2] = Math.round(value * 255);
      image.data[i + 3] = 255;
    }
  }
  ctx.putImageData(image, 0, 0);
  return finish(canvas);
}

let library = null;

export function surfaceTextures() {
  if (library) return library;
  const stuccoHeight = fbm(17, 5, 16);
  const plasterHeight = fbm(53, 5, 8);
  const concreteHeight = fbm(71, 4, 12);
  const roofHeight = fbm(97, 4, 16);
  const fineGrain = fbm(131, 4, 32);
  const coarse = fbm(157, 4, 8);
  const leafNoise = fbm(211, 4, 10);
  library = {
    stuccoNormal: normalFromHeight(stuccoHeight, 7.5, 17),
    stuccoRoughness: grayFromField((u, v) => 0.84 + (stuccoHeight(u, v) - 0.5) * 0.22 + (fineGrain(u, v) - 0.5) * 0.16, 17, 1),
    plasterNormal: normalFromHeight(plasterHeight, 5.5, 53),
    concreteNormal: normalFromHeight(concreteHeight, 4.0, 71),
    concreteRoughness: grayFromField((u, v) => 0.86 + (concreteHeight(u, v) - 0.5) * 0.2 + (fineGrain(u, v) - 0.5) * 0.14, 71, 1),
    roofNormal: normalFromHeight(roofHeight, 6.0, 97),
    roofRoughness: grayFromField((u, v) => 0.84 + (roofHeight(u, v) - 0.5) * 0.2 + (coarse(u, v) - 0.5) * 0.16, 97, 1),
    paverRoughness: grayFromField((u, v) => 0.88 + (coarse(u, v) - 0.5) * 0.2 + (fineGrain(u, v) - 0.5) * 0.14, 151, 1),
    asphaltRoughness: grayFromField((u, v) => 0.9 + (coarse(u, v) - 0.5) * 0.18 + (fineGrain(u, v) - 0.5) * 0.18, 173, 1),
    grainNormal: normalFromHeight(fineGrain, 3.0, 131),
    foliageNormal: normalFromHeight(leafNoise, 9.0, 211),
    foliageRoughness: grayFromField((u, v) => 0.8 + (leafNoise(u, v) - 0.5) * 0.24 + (fineGrain(u, v) - 0.5) * 0.2, 211, 1),
  };
  return library;
}

// Share the generated image but not the repeat transform.
export function tiled(texture, repeatX, repeatY = repeatX) {
  if (repeatX === 1 && repeatY === 1) return texture;
  const copy = texture.clone();
  copy.wrapS = copy.wrapT = RepeatWrapping;
  copy.repeat.set(repeatX, repeatY);
  copy.needsUpdate = true;
  return copy;
}

export function disposeSurfaceTextures() {
  if (!library) return;
  for (const texture of Object.values(library)) texture.dispose?.();
  library = null;
}

export const SURFACE_TEXTURE_SIZE = SIZE;
