// Seabed height field for depth-based water colour, shoreline foam and wave damping.
// The existing terrain height function is baked once into a half-float texture so the
// shaders get smooth depth without per-pixel terrain evaluation.
import {
  ClampToEdgeWrapping,
  DataTexture,
  DataUtils,
  HalfFloatType,
  LinearFilter,
  RedFormat,
} from 'three';

export const SEABED_SIZE = 1024;

// Heights outside this band are either deep ocean or dry land. Deep water is smooth
// enough to interpolate from a coarse lattice; dry land is only clipped (the shader
// discards it), so only the coastal band needs exact terrain samples.
const REFINE_LOW = -12;
const REFINE_HIGH = 2;
const DRY_LAND = 3;

/** Build the half-float height samples (row = z, column = x) in world order. */
export function buildSeabedData(heightAt, size = SEABED_SIZE, worldSize = 5600) {
  const coarseSize = 256;
  const coarse = new Float32Array((coarseSize + 1) * (coarseSize + 1));
  for (let row = 0; row <= coarseSize; row++) {
    const z = (row / coarseSize - 0.5) * worldSize;
    for (let col = 0; col <= coarseSize; col++) {
      const x = (col / coarseSize - 0.5) * worldSize;
      const h = heightAt(x, z);
      coarse[row * (coarseSize + 1) + col] = Number.isFinite(h) ? h : -22;
    }
  }

  const data = new Uint16Array(size * size);
  const stride = coarseSize + 1;
  for (let row = 0; row < size; row++) {
    const z = ((row + 0.5) / size - 0.5) * worldSize;
    const cz = ((row + 0.5) / size) * coarseSize;
    const r0 = Math.min(coarseSize - 1, Math.floor(cz));
    const tz = cz - r0;
    for (let col = 0; col < size; col++) {
      const x = ((col + 0.5) / size - 0.5) * worldSize;
      const cx = ((col + 0.5) / size) * coarseSize;
      const c0 = Math.min(coarseSize - 1, Math.floor(cx));
      const tx = cx - c0;
      const a = coarse[r0 * stride + c0];
      const b = coarse[r0 * stride + c0 + 1];
      const c = coarse[(r0 + 1) * stride + c0];
      const d = coarse[(r0 + 1) * stride + c0 + 1];
      let h = (a * (1 - tx) + b * tx) * (1 - tz) + (c * (1 - tx) + d * tx) * tz;
      if (h > REFINE_LOW && h < REFINE_HIGH) {
        const exact = heightAt(x, z);
        h = Number.isFinite(exact) ? exact : -22;
      } else if (h >= REFINE_HIGH) {
        h = DRY_LAND;
      }
      data[row * size + col] = DataUtils.toHalfFloat(h);
    }
  }
  return data;
}

export function createSeabedTexture(heightAt, options = {}) {
  const size = options.size ?? SEABED_SIZE;
  const worldSize = options.worldSize ?? 5600;
  const data = buildSeabedData(heightAt, size, worldSize);
  const texture = new DataTexture(data, size, size, RedFormat, HalfFloatType);
  texture.name = 'ocean.seabed';
  texture.minFilter = LinearFilter;
  texture.magFilter = LinearFilter;
  texture.wrapS = ClampToEdgeWrapping;
  texture.wrapT = ClampToEdgeWrapping;
  texture.generateMipmaps = false;
  texture.needsUpdate = true;
  return texture;
}

/** Bilinear CPU lookup of a seabed data texture; used by tests and gameplay helpers. */
export function sampleSeabedData(data, size, worldSize, x, z) {
  const u = x / worldSize + 0.5;
  const v = z / worldSize + 0.5;
  if (u < 0 || u > 1 || v < 0 || v > 1) return -22;
  const fx = u * size - 0.5;
  const fz = v * size - 0.5;
  const x0 = Math.max(0, Math.min(size - 1, Math.floor(fx)));
  const z0 = Math.max(0, Math.min(size - 1, Math.floor(fz)));
  const x1 = Math.min(size - 1, x0 + 1);
  const z1 = Math.min(size - 1, z0 + 1);
  const tx = Math.min(1, Math.max(0, fx - x0));
  const tz = Math.min(1, Math.max(0, fz - z0));
  const at = (col, row) => DataUtils.fromHalfFloat(data[row * size + col]);
  const a = at(x0, z0);
  const b = at(x1, z0);
  const c = at(x0, z1);
  const d = at(x1, z1);
  return (a * (1 - tx) + b * tx) * (1 - tz) + (c * (1 - tx) + d * tx) * tz;
}
