// Generated leaf / needle cards (no DOM, no assets). Alpha coverage is preserved down the mip
// chain so crowns do not thin out and shimmer at distance.
import { DataTexture, LinearFilter, LinearMipmapLinearFilter, RGBAFormat, SRGBColorSpace, UnsignedByteType } from 'three';
import { mulberry32 } from './random.js';

function paintLeaf(data, size, cx, cy, length, width, angle, shade, warm) {
  const cos = Math.cos(angle), sin = Math.sin(angle);
  const r = Math.ceil(length);
  for (let y = Math.max(0, Math.floor(cy - r)); y <= Math.min(size - 1, cy + r); y++) {
    for (let x = Math.max(0, Math.floor(cx - r)); x <= Math.min(size - 1, cx + r); x++) {
      const dx = x - cx, dy = y - cy;
      const u = (dx * cos + dy * sin) / length;
      const v = (-dx * sin + dy * cos) / width;
      // Pointed tip: the blade narrows towards u = +1.
      if (u * u + (v * v) / Math.max(0.15, 1 - 0.55 * Math.max(0, u)) > 1) continue;
      const vein = Math.abs(v) < 0.09 ? 1.12 : 1;
      const k = shade * vein * (0.9 + 0.1 * u + 0.06 * Math.sign(v));
      const i = (y * size + x) * 4;
      data[i] = Math.min(255, 225 * k * warm);
      data[i + 1] = Math.min(255, 245 * k);
      data[i + 2] = Math.min(255, 205 * k * (2 - warm));
      data[i + 3] = 255;
    }
  }
}

export function leafPixels(type, size = 256, seed = 1) {
  const data = new Uint8Array(size * size * 4);
  for (let i = 0; i < data.length; i += 4) data.set([190, 210, 170, 0], i); // bleed colour, not black
  const rand = mulberry32(seed + type.length * 977);
  const c = size / 2;
  if (type === 'needle') {
    for (let t = 0; t < 150; t++) {
      const a = rand() * Math.PI * 2, d = Math.sqrt(rand()) * size * 0.33;
      const x = c + Math.cos(a) * d, y = c + Math.sin(a) * d;
      for (let n = 0; n < 5; n++) {
        paintLeaf(data, size, x, y, size * (0.07 + rand() * 0.05), size * 0.009, a + (rand() - 0.5) * 1.8, 0.62 + rand() * 0.38, 0.95 + rand() * 0.1);
      }
    }
  } else {
    const count = type === 'small' ? 150 : 115;
    const length = size * (type === 'small' ? 0.048 : 0.072);
    for (let t = 0; t < count; t++) {
      const a = rand() * Math.PI * 2, d = Math.sqrt(rand()) * size * 0.4;
      // Later leaves lie on top and are brighter, which gives the card some depth.
      paintLeaf(data, size, c + Math.cos(a) * d, c + Math.sin(a) * d, length * (0.75 + rand() * 0.5), length * 0.55,
        a + (rand() - 0.5) * 2.2, 0.58 + (t / count) * 0.32 + rand() * 0.14, 0.9 + rand() * 0.2);
    }
  }
  return data;
}

export function coverage(data, cutoff = 128, scale = 1) {
  let n = 0;
  for (let i = 3; i < data.length; i += 4) if (data[i] * scale >= cutoff) n++;
  return n / (data.length / 4);
}

export function buildMipChain(base, size, cutoff = 128) {
  const target = coverage(base, cutoff);
  const mips = [{ data: base, width: size, height: size }];
  let previous = base;
  for (let s = size >> 1; s >= 1; s >>= 1) {
    const next = new Uint8Array(s * s * 4);
    const w = s * 2;
    for (let y = 0; y < s; y++) {
      for (let x = 0; x < s; x++) {
        const o = [2 * y * w + 2 * x, 2 * y * w + 2 * x + 1, (2 * y + 1) * w + 2 * x, (2 * y + 1) * w + 2 * x + 1];
        for (let ch = 0; ch < 4; ch++) {
          next[(y * s + x) * 4 + ch] = (previous[o[0] * 4 + ch] + previous[o[1] * 4 + ch] + previous[o[2] * 4 + ch] + previous[o[3] * 4 + ch]) / 4;
        }
      }
    }
    previous = next;
    // Scale alpha so the same share of texels survives the alpha test as in mip 0.
    let low = 0.5, high = 6;
    for (let i = 0; i < 12; i++) {
      const mid = (low + high) / 2;
      if (coverage(next, cutoff, mid) < target) low = mid; else high = mid;
    }
    const scaled = next.slice();
    for (let i = 3; i < scaled.length; i += 4) scaled[i] = Math.min(255, scaled[i] * high);
    mips.push({ data: scaled, width: s, height: s });
  }
  return mips;
}

export function createLeafTexture(type, size = 256) {
  const mips = buildMipChain(leafPixels(type, size), size);
  const texture = new DataTexture(mips[0].data, size, size, RGBAFormat, UnsignedByteType);
  texture.mipmaps = mips;
  texture.generateMipmaps = false;
  texture.minFilter = LinearMipmapLinearFilter;
  texture.magFilter = LinearFilter;
  texture.colorSpace = SRGBColorSpace;
  texture.anisotropy = 4;
  texture.needsUpdate = true;
  return texture;
}
