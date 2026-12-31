// Module 12 procedural road textures (browser only, deterministic, seamless).
// Generates asphalt (albedo / normal / roughness), concrete sidewalk pavers, bridge
// concrete, curb concrete, worn paint, a marking decal atlas and a lamp glow sprite.
import { CanvasTexture, RepeatWrapping, SRGBColorSpace } from 'three';

function hash2(ix, iz, seed) {
  let h = Math.imul(ix | 0, 374761393) ^ Math.imul(iz | 0, 668265263) ^ Math.imul(seed | 0, 1442695041);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  h ^= h >>> 16;
  return (h >>> 0) / 4294967295;
}

function periodicNoise(x, y, size, cells, seed) {
  const fx = (x / size) * cells;
  const fy = (y / size) * cells;
  const x0 = Math.floor(fx);
  const y0 = Math.floor(fy);
  let tx = fx - x0;
  let ty = fy - y0;
  tx = tx * tx * (3 - 2 * tx);
  ty = ty * ty * (3 - 2 * ty);
  const w = (i, j) => hash2(((i % cells) + cells) % cells, ((j % cells) + cells) % cells, seed);
  const a = w(x0, y0) + (w(x0 + 1, y0) - w(x0, y0)) * tx;
  const b = w(x0, y0 + 1) + (w(x0 + 1, y0 + 1) - w(x0, y0 + 1)) * tx;
  return a + (b - a) * ty;
}

function canvasOf(size) {
  const c = document.createElement('canvas');
  c.width = c.height = size;
  return c;
}

function textureOf(canvas, srgb = false) {
  const t = new CanvasTexture(canvas);
  t.wrapS = t.wrapT = RepeatWrapping;
  t.anisotropy = 8;
  if (srgb) t.colorSpace = SRGBColorSpace;
  return t;
}

function luminanceCanvas(size, fn) {
  const canvas = canvasOf(size);
  const g = canvas.getContext('2d');
  const img = g.createImageData(size, size);
  const d = img.data;
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const v = Math.max(0, Math.min(255, Math.round(fn(x, y) * 255)));
      const i = (y * size + x) * 4;
      d[i] = d[i + 1] = d[i + 2] = v;
      d[i + 3] = 255;
    }
  }
  g.putImageData(img, 0, 0);
  return canvas;
}

function colorCanvas(size, fn) {
  const canvas = canvasOf(size);
  const g = canvas.getContext('2d');
  const img = g.createImageData(size, size);
  const d = img.data;
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const c = fn(x, y);
      const i = (y * size + x) * 4;
      d[i] = Math.max(0, Math.min(255, Math.round(c[0])));
      d[i + 1] = Math.max(0, Math.min(255, Math.round(c[1])));
      d[i + 2] = Math.max(0, Math.min(255, Math.round(c[2])));
      d[i + 3] = 255;
    }
  }
  g.putImageData(img, 0, 0);
  return canvas;
}

/** Normal map from a periodic height function (0..1). */
function normalCanvas(size, heightFn, strength) {
  const h = new Float32Array(size * size);
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) h[y * size + x] = heightFn(x, y);
  return colorCanvas(size, (x, y) => {
    const l = h[y * size + ((x - 1 + size) % size)];
    const r = h[y * size + ((x + 1) % size)];
    const u = h[((y - 1 + size) % size) * size + x];
    const d = h[((y + 1) % size) * size + x];
    let nx = (l - r) * strength;
    let ny = (d - u) * strength;
    let nz = 1;
    const len = Math.hypot(nx, ny, nz) || 1;
    nx /= len;
    ny /= len;
    nz /= len;
    return [(nx * 0.5 + 0.5) * 255, (ny * 0.5 + 0.5) * 255, (nz * 0.5 + 0.5) * 255];
  });
}

/** Run a canvas 2d draw function over all 9 wrapped copies so the texture stays seamless. */
function drawWrapped(ctx, size, fn) {
  for (let oy = -1; oy <= 1; oy++) {
    for (let ox = -1; ox <= 1; ox++) {
      ctx.save();
      ctx.translate(ox * size, oy * size);
      fn(ctx);
      ctx.restore();
    }
  }
}

function drawAsphaltDetail(g, size, rnd) {
  // Repaired asphalt patches, tar seams, cracks and oil stains. Drawn wrapped.
  const patches = [
    [0.1, 0.12, 0.34, 0.2, -13],
    [0.55, 0.48, 0.3, 0.26, 9],
    [0.2, 0.7, 0.26, 0.16, 7],
  ];
  for (const [px, py, pw, ph, tone] of patches) {
    drawWrapped(g, size, (c) => {
      c.fillStyle = tone < 0 ? `rgba(24,25,28,${0.16 + rnd() * 0.06})` : `rgba(120,122,126,${0.08 + rnd() * 0.04})`;
      c.fillRect(px * size, py * size, pw * size, ph * size);
      c.strokeStyle = 'rgba(14,14,16,0.4)';
      c.lineWidth = Math.max(1.5, size / 300);
      c.strokeRect(px * size, py * size, pw * size, ph * size);
    });
  }
  // Tar crack-seal snakes.
  for (let k = 0; k < 5; k++) {
    let x = rnd() * size;
    let y = rnd() * size;
    let a = rnd() * Math.PI * 2;
    const pts = [[x, y]];
    for (let i = 0; i < 26; i++) {
      a += (rnd() - 0.5) * 1.1;
      x += Math.cos(a) * (size / 40) * rnd();
      y += Math.sin(a) * (size / 40) * rnd();
      pts.push([x, y]);
    }
    drawWrapped(g, size, (c) => {
      c.strokeStyle = `rgba(16,16,18,${0.36 + rnd() * 0.2})`;
      c.lineWidth = Math.max(1, size / 380);
      c.lineJoin = c.lineCap = 'round';
      c.beginPath();
      pts.forEach(([px, py], i) => (i ? c.lineTo(px, py) : c.moveTo(px, py)));
      c.stroke();
    });
  }
  // Soft oil / coolant stains.
  for (let k = 0; k < 4; k++) {
    const cx = rnd() * size;
    const cy = rnd() * size;
    const r = size * (0.04 + rnd() * 0.07);
    drawWrapped(g, size, (c) => {
      const grd = c.createRadialGradient(cx, cy, 0, cx, cy, r);
      grd.addColorStop(0, `rgba(12,13,15,${0.18 + rnd() * 0.1})`);
      grd.addColorStop(1, 'rgba(12,13,15,0)');
      c.fillStyle = grd;
      c.fillRect(cx - r, cy - r, r * 2, r * 2);
    });
  }
}

export function createRoadTextures(size = 512) {
  const S = size;
  const rnd = (() => {
    let seed = 0x12c0ffee;
    return () => ((seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296);
  })();

  // ---- Asphalt ------------------------------------------------------------
  const asphaltHeight = (x, y) =>
    periodicNoise(x, y, S, 32, 23) * 0.34 +
    periodicNoise(x, y, S, 128, 37) * 0.3 +
    hash2(x >> 1, y >> 1, 9) * 0.36;

  const asphaltAlbedo = colorCanvas(S, (x, y) => {
    const large = periodicNoise(x, y, S, 8, 11);
    const mid = periodicNoise(x, y, S, 32, 23);
    const fine = periodicNoise(x, y, S, 128, 37);
    const grain = hash2(x, y, 5);
    let c = 50 + large * 20 + (mid - 0.5) * 16 + (fine - 0.5) * 22 + (grain - 0.5) * 34;
    if (hash2(x >> 1, y >> 1, 9) > 0.94) c += 22; // light aggregate stones
    return [c * 1.0, c * 1.02, c * 1.07];
  });
  {
    const g = asphaltAlbedo.getContext('2d');
    drawAsphaltDetail(g, S, rnd);
  }
  const asphaltNormal = normalCanvas(S, asphaltHeight, 2.4);
  const asphaltRoughness = luminanceCanvas(S, (x, y) => {
    const large = periodicNoise(x, y, S, 8, 11);
    const fine = periodicNoise(x, y, S, 128, 37);
    return 0.8 + (large - 0.5) * 0.14 + (fine - 0.5) * 0.22 + (hash2(x, y, 5) - 0.5) * 0.08;
  });

  // ---- Sidewalk pavers (4 x 4 slabs, 1 m each at 4 m repeat) ---------------
  const cell = S / 4;
  const joint = Math.max(2, S / 170);
  const paverHeight = (x, y) => {
    const cx = Math.floor(x / cell);
    const cy = Math.floor(y / cell);
    const lx = x - cx * cell;
    const ly = y - cy * cell;
    const edge = Math.min(lx, ly, cell - 1 - lx, cell - 1 - ly);
    const bev = Math.max(0, Math.min(1, edge / (cell * 0.08)));
    const tone = hash2(cx, cy, 71);
    return bev * 0.7 + tone * 0.16 + periodicNoise(x, y, S, 64, 13) * 0.14;
  };
  const sidewalkAlbedo = colorCanvas(S, (x, y) => {
    const cx = Math.floor(x / cell);
    const cy = Math.floor(y / cell);
    const lx = x - cx * cell;
    const ly = y - cy * cell;
    const isJoint = lx < joint || ly < joint || lx > cell - 1 - joint || ly > cell - 1 - joint;
    const tone = hash2(cx, cy, 71);
    const fine = periodicNoise(x, y, S, 128, 29);
    const stain = periodicNoise(x, y, S, 8, 43);
    if (isJoint) return [86, 84, 80];
    let c = 164 + (tone - 0.5) * 26 + (fine - 0.5) * 16 - (stain - 0.5) * 22;
    const edge = Math.min(lx, ly, cell - 1 - lx, cell - 1 - ly);
    if (edge < cell * 0.06) c -= 14;
    return [c * 1.02, c * 1.0, c * 0.94];
  });
  const sidewalkNormal = normalCanvas(S, paverHeight, 2.6);
  const sidewalkRoughness = luminanceCanvas(S, (x, y) => {
    const cx = Math.floor(x / cell);
    const cy = Math.floor(y / cell);
    const lx = x - cx * cell;
    const ly = y - cy * cell;
    const isJoint = lx < joint || ly < joint || lx > cell - 1 - joint || ly > cell - 1 - joint;
    return isJoint ? 0.93 : 0.76 + (hash2(cx, cy, 71) - 0.5) * 0.1 + (periodicNoise(x, y, S, 64, 13) - 0.5) * 0.12;
  });

  // ---- Bridge concrete (weathered panels with formwork lines) --------------
  const concreteHeight = (x, y) =>
    periodicNoise(x, y, S, 16, 53) * 0.45 +
    periodicNoise(x, y, S, 96, 61) * 0.35 +
    hash2(x, y, 17) * 0.2;
  const concreteAlbedo = colorCanvas(S, (x, y) => {
    const large = periodicNoise(x, y, S, 8, 53);
    const fine = periodicNoise(x, y, S, 64, 61);
    let c = 148 + (large - 0.5) * 28 + (fine - 0.5) * 18 + (hash2(x, y, 17) - 0.5) * 10;
    const seamX = x % (S / 2);
    const seamY = y % (S / 4);
    if (seamX < 2 || seamY < 2) c -= 26;
    if (y > S * 0.7) c -= 12 * (y / S - 0.7) * 3; // water stain near the bottom
    return [c * 1.0, c * 0.99, c * 0.95];
  });
  const concreteNormal = normalCanvas(S, concreteHeight, 1.9);
  const concreteRoughness = luminanceCanvas(S, (x, y) => 0.82 + (periodicNoise(x, y, S, 16, 53) - 0.5) * 0.14);

  // ---- Curb & gutter concrete ---------------------------------------------
  const curbSize = Math.max(128, S / 2);
  const curbAlbedo = colorCanvas(curbSize, (x, y) => {
    const fine = periodicNoise(x, y, curbSize, 48, 67);
    const large = periodicNoise(x, y, curbSize, 8, 69);
    let c = 170 + (fine - 0.5) * 16 + (large - 0.5) * 20;
    if (y % (curbSize / 2) < 2) c -= 34; // expansion joints
    if (hash2(x, y, 71) > 0.965) c -= 24; // chips
    return [c * 1.01, c, c * 0.95];
  });
  const curbNormal = normalCanvas(curbSize, (x, y) => periodicNoise(x, y, curbSize, 32, 67) * 0.7 + hash2(x, y, 73) * 0.3, 1.5);
  const curbRoughness = luminanceCanvas(curbSize, (x, y) => 0.85 + (periodicNoise(x, y, curbSize, 24, 67) - 0.5) * 0.12);

  // ---- Worn road paint (map multiplied by marking vertex colours) ----------
  const paintSize = 128;
  const paintWear = luminanceCanvas(paintSize, (x, y) => {
    const n = periodicNoise(x, y, paintSize, 16, 79) * 0.6 + periodicNoise(x, y, paintSize, 8, 83) * 0.4;
    const chip = hash2(x >> 1, y >> 1, 87);
    let v = 0.86 + (n - 0.5) * 0.18;
    if (chip > 0.93) v *= 0.55;
    if (chip < 0.05) v *= 0.72;
    return v;
  });

  // ---- Marking decal atlas: 4 columns x 2 rows of 128 px cells ------------
  const atlas = canvasOf(512);
  const ag = atlas.getContext('2d');
  const cellOf = (index) => {
    const col = index % 4;
    const row = Math.floor(index / 4);
    return { x: col * 128, y: row * 128 };
  };
  const withCell = (index, fn) => {
    const { x, y } = cellOf(index);
    ag.save();
    ag.translate(x, y);
    ag.fillStyle = 'rgba(236,236,228,1)';
    ag.strokeStyle = 'rgba(236,236,228,1)';
    ag.beginPath();
    fn(ag);
    ag.fill();
    ag.restore();
  };
  const headUp = (c, cx, topY, half, height) => {
    c.moveTo(cx, topY);
    c.lineTo(cx - half, topY + height);
    c.lineTo(cx + half, topY + height);
    c.closePath();
  };
  // 0 straight
  withCell(0, (c) => {
    c.rect(52, 44, 24, 72);
    headUp(c, 64, 8, 28, 44);
  });
  // 1 left turn
  withCell(1, (c) => {
    c.rect(70, 60, 20, 58);
    c.rect(42, 60, 48, 20);
    c.moveTo(10, 70);
    c.lineTo(46, 46);
    c.lineTo(46, 94);
    c.closePath();
  });
  // 2 right turn
  withCell(2, (c) => {
    c.rect(38, 60, 20, 58);
    c.rect(38, 60, 48, 20);
    c.moveTo(118, 70);
    c.lineTo(82, 46);
    c.lineTo(82, 94);
    c.closePath();
  });
  // 3 straight + left
  withCell(3, (c) => {
    c.rect(60, 52, 18, 66);
    headUp(c, 69, 8, 24, 42);
    c.rect(34, 62, 42, 16);
    c.moveTo(8, 70);
    c.lineTo(38, 48);
    c.lineTo(38, 92);
    c.closePath();
  });
  // 4 bicycle
  withCell(4, (c) => {
    c.lineWidth = 7;
    c.strokeStyle = 'rgba(236,236,228,1)';
    c.beginPath();
    c.arc(34, 86, 20, 0, Math.PI * 2);
    c.stroke();
    c.beginPath();
    c.arc(94, 86, 20, 0, Math.PI * 2);
    c.stroke();
    c.lineWidth = 6;
    c.beginPath();
    c.moveTo(34, 86);
    c.lineTo(56, 52);
    c.lineTo(82, 52);
    c.lineTo(94, 86);
    c.lineTo(60, 86);
    c.lineTo(56, 52);
    c.moveTo(82, 52);
    c.lineTo(78, 38);
    c.lineTo(92, 38);
    c.moveTo(48, 46);
    c.lineTo(64, 46);
    c.stroke();
  });
  // 5 BUS text
  withCell(5, (c) => {
    c.font = '800 46px Arial, Helvetica, sans-serif';
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.fillText('BUS', 64, 66);
  });
  // 6 parking P
  withCell(6, (c) => {
    c.font = '800 92px Arial, Helvetica, sans-serif';
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.fillText('P', 64, 68);
  });
  // 7 straight + right
  withCell(7, (c) => {
    c.rect(50, 52, 18, 66);
    headUp(c, 59, 8, 24, 42);
    c.rect(52, 62, 42, 16);
    c.moveTo(120, 70);
    c.lineTo(90, 48);
    c.lineTo(90, 92);
    c.closePath();
  });

  // ---- Lamp glow sprite ----------------------------------------------------
  const glow = canvasOf(128);
  {
    const gg = glow.getContext('2d');
    const grd = gg.createRadialGradient(64, 64, 0, 64, 64, 64);
    grd.addColorStop(0, 'rgba(255,255,255,1)');
    grd.addColorStop(0.45, 'rgba(255,255,255,0.4)');
    grd.addColorStop(1, 'rgba(255,255,255,0)');
    gg.fillStyle = grd;
    gg.fillRect(0, 0, 128, 128);
  }

  const textures = {
    size: S,
    asphalt: textureOf(asphaltAlbedo, true),
    asphaltNormal: textureOf(asphaltNormal),
    asphaltRoughness: textureOf(asphaltRoughness),
    sidewalk: textureOf(sidewalkAlbedo, true),
    sidewalkNormal: textureOf(sidewalkNormal),
    sidewalkRoughness: textureOf(sidewalkRoughness),
    concrete: textureOf(concreteAlbedo, true),
    concreteNormal: textureOf(concreteNormal),
    concreteRoughness: textureOf(concreteRoughness),
    curb: textureOf(curbAlbedo, true),
    curbNormal: textureOf(curbNormal),
    curbRoughness: textureOf(curbRoughness),
    paintWear: textureOf(paintWear, true),
    decalAtlas: textureOf(atlas, true),
    glow: textureOf(glow, true),
  };
  textures.bytes = S * S * 4 * 9 + curbSize * curbSize * 4 * 3 + paintSize * paintSize * 4 + 512 * 512 * 4 + 128 * 128 * 4;
  return textures;
}
