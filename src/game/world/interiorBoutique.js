// Graphics Module 9 — Avalon Tide Boutique (pastel resort wear, shoes, fitting rooms).
import { posterTexture, signTexture, patternTexture } from './interiorCanvas.js';

export function furnishBoutique(k, venue) {
  const m = k.mats;
  const W = venue.room.width;
  const D = venue.room.depth;
  const H = venue.room.height;
  const halfW = W / 2;
  const halfD = D / 2;
  k.use(k.group);
  const warm = k.glowMat(0xffd9b0, 1.1);
  const softWhite = k.glowMat(0xfff3e4, 0.95);
  const pastel = [0xf3ead8, 0xe8a6b4, 0xe8735c, 0x9fd8c8, 0xf0d98a, 0x4f9aa6, 0xc95f87, 0x2f3f5e, 0xc73a8c, 0xb9a4e0, 0xf7f2ea];
  const cloth = pastel.map((color, i) => k.pbr(`cloth${i}`, 'fabric', { color, roughness: 0.9 }));
  const brass = m.brass;
  const white = m.white;

  // ── Ceiling: perimeter cove, flush mounts, central chandelier ─────────────
  for (const side of [-1, 1]) {
    k.box(m.trimMatte, side * (halfW - 0.45), H - 0.1, 0, 0.3, 0.1, D - 1.6, { cast: false });
    k.box(m.trimMatte, 0, H - 0.1, side * (halfD - 0.45), W - 1.6, 0.1, 0.3, { cast: false });
    k.box(softWhite, side * (halfW - 0.47), H - 0.13, 0, 0.18, 0.03, D - 2.4, { cast: false });
    k.box(softWhite, 0, H - 0.13, side * (halfD - 0.47), W - 2.4, 0.03, 0.18, { cast: false });
  }
  for (const [x, z] of [[-9, -5], [-9, 4.5], [0, -5], [0, 4.5], [9, -5], [9, 4.5]]) {
    k.cyl(brass, x, H - 0.06, z, 0.34, 0.34, 0.06, { seg: 20, cast: false });
    k.cyl(softWhite, x, H - 0.1, z, 0.27, 0.27, 0.05, { seg: 20, cast: false });
  }
  // Small chandelier over the central display table.
  k.cyl(brass, -2.5, H - 0.72, 0, 0.03, 0.03, 0.7, { cast: false });
  k.torus(brass, -2.5, H - 0.74, 0, 0.62, 0.035, { rx: Math.PI / 2, cast: false });
  k.torus(brass, -2.5, H - 0.96, 0, 0.34, 0.03, { rx: Math.PI / 2, cast: false });
  for (let i = 0; i < 8; i += 1) {
    const a = (i / 8) * Math.PI * 2;
    k.sph(softWhite, -2.5 + Math.cos(a) * 0.62, H - 0.82, Math.sin(a) * 0.62, 0.075, { cast: false });
    if (i % 2 === 0) k.sph(warm, -2.5 + Math.cos(a) * 0.34, H - 1.04, Math.sin(a) * 0.34, 0.06, { cast: false });
  }
  k.sph(warm, -2.5, H - 1.12, 0, 0.11, { cast: false });

  // ── Wall pilasters & front windows ────────────────────────────────────────
  for (const side of [-1, 1]) {
    for (const z of [-7.4, 5.6]) {
      k.box(white, side * (halfW - 0.14), 0, z, 0.28, H - 0.4, 0.62, { cast: false });
      k.box(brass, side * (halfW - 0.16), 0.9, z, 0.3, 0.06, 0.66, { cast: false });
      k.box(brass, side * (halfW - 0.16), 2.9, z, 0.3, 0.06, 0.66, { cast: false });
    }
  }
  [
    [-8.6, 5.5, 2.95, 0],
    [8.6, 5.5, 2.95, 1],
    [-3.5, 2.3, 2.72, 2],
    [3.5, 2.3, 2.72, 1],
  ].forEach(([x, w, h, variant]) => {
    k.windowBay({ x, y: 2.72, z: halfD - 0.02, w, h, ry: Math.PI, variant, panes: w > 4 ? 3 : 2, frameMat: white, sillMat: brass });
  });
  // Doorway header sign facing into the shop.
  k.sign(
    signTexture('boutique-header', 'AVALON TIDE', { bg: '#fbece6', fg: '#6a2a44', border: '#d8b87c', font: "italic Georgia, serif", sub: 'BOUTIQUE' }),
    0, 3.92, halfD - 0.04, 4.2, 0.9, { ry: Math.PI, glow: 0.45, frameMat: brass },
  );
  // Soft pink entry runner.
  const runner = k.textured('boutique-runner', patternTexture('boutique-runner', 'runner', ['#f0e3d8', '#d8b87c', '#e8a6b4', '#fff7f0']), { roughness: 0.95 });
  k.plane(runner, 0, 0.011, 7.6, 2.5, 6.6, { rx: -Math.PI / 2 });

  // ── Mirror console (back wall centre, collider -2,-10 3x1) ────────────────
  k.box(m.woodLight, -2, 0, -10.0, 3.0, 0.82, 1.0);
  k.box(m.marble, -2, 0.82, -10.0, 3.16, 0.08, 1.14);
  k.box(brass, -2, 0.02, -9.48, 3.0, 0.1, 0.08, { cast: false });
  for (let i = 0; i < 3; i += 1) {
    k.box(m.wallLower, -3.0 + i * 1.0, 0.16, -9.49, 0.88, 0.58, 0.06, { cast: false });
    k.sph(brass, -3.0 + i * 1.0, 0.46, -9.44, 0.045, { cast: false });
  }
  // Mirror with brass frame on the back wall.
  k.box(brass, -2, 1.18, -halfD + 0.05, 2.5, 2.66, 0.1, { cast: false });
  k.box(m.mirror, -2, 1.3, -halfD + 0.11, 2.24, 2.42, 0.03, { cast: false });
  k.box(k.glowMat(0xffe3c8, 0.9), -2, 4.02, -halfD + 0.12, 2.1, 0.05, 0.06, { cast: false });
  k.sign(
    signTexture('boutique-main', 'AVALON TIDE', { bg: '#f8e5e0', fg: '#6a2a44', border: '#d8b87c', font: "italic Georgia, serif", sub: 'RESORT WEAR · MIAMI' }),
    -2, 4.42, -halfD + 0.08, 3.6, 0.86, { glow: 0.45, frameMat: brass },
  );
  for (const x of [-3.75, -0.25]) {
    k.cyl(brass, x, 2.5, -halfD + 0.1, 0.11, 0.11, 0.05, { rx: Math.PI / 2, cast: false });
    k.sph(warm, x, 2.5, -halfD + 0.2, 0.13, { cast: false });
  }
  // Console decor.
  k.cyl(brass, -3.1, 0.9, -10.0, 0.18, 0.22, 0.05, { cast: false });
  k.cyl(m.glass, -3.1, 0.95, -10.0, 0.07, 0.11, 0.2, { cast: false });
  k.cyl(m.glass, -3.1, 1.15, -10.0, 0.025, 0.05, 0.14, { cast: false });
  k.cyl(softWhite, -1.0, 0.9, -10.0, 0.2, 0.24, 0.44, { cast: false });
  k.cyl(brass, -1.0, 1.34, -10.0, 0.1, 0.16, 0.1, { cast: false });
  k.box(cloth[2], -2.4, 0.9, -9.78, 0.9, 0.06, 0.42, { cast: false });
  k.box(cloth[3], -2.38, 0.96, -9.78, 0.86, 0.05, 0.38, { cast: false });

  // ── Checkout desk (collider -9.2,-7.4 4.6x1.4) ────────────────────────────
  k.box(white, -9.2, 0, -7.4, 4.6, 1.02, 1.4);
  k.box(m.marble, -9.2, 1.02, -7.4, 4.92, 0.09, 1.62);
  k.box(brass, -9.2, 0.02, -6.66, 4.6, 0.1, 0.08, { cast: false });
  k.box(brass, -9.2, 0.94, -6.66, 4.66, 0.05, 0.1, { cast: false });
  for (let i = 0; i < 9; i += 1) {
    k.box(m.wallLower, -11.2 + i * 0.5, 0.14, -6.67, 0.24, 0.76, 0.07, { cast: false });
  }
  // Point-of-sale + accessories.
  k.box(m.dark, -10.6, 1.11, -7.35, 0.62, 0.08, 0.46, { cast: false });
  k.box(m.dark, -10.6, 1.19, -7.5, 0.54, 0.36, 0.06, { rx: -0.25, cast: false });
  const posScreen = k.textured('boutique-pos', null, { color: 0xbfe8e2, roughness: 0.3, emissive: 0x9fd8d0, emissiveIntensity: 0.7 });
  k.plane(posScreen, -10.6, 1.36, -7.42, 0.46, 0.28, { rx: -0.25 });
  k.box(m.white, -8.1, 1.11, -7.25, 0.5, 0.02, 0.34, { cast: false });
  k.box(cloth[1], -8.1, 1.13, -7.25, 0.44, 0.06, 0.28, { ry: 0.12, cast: false });
  k.box(cloth[4], -8.12, 1.19, -7.25, 0.38, 0.04, 0.24, { ry: -0.06, cast: false });
  k.cyl(brass, -7.2, 1.11, -7.3, 0.08, 0.1, 0.05, { cast: false });
  k.sph(m.glass, -7.2, 1.2, -7.3, 0.08, { cast: false });
  // Atelier shelf + sign behind the stylist.
  k.box(m.woodLight, -9.2, 0, -halfD + 0.3, 3.8, 2.1, 0.5);
  for (let row = 0; row < 3; row += 1) {
    for (let col = 0; col < 4; col += 1) {
      k.box(white, -10.55 + col * 0.9, 0.18 + row * 0.62, -halfD + 0.57, 0.78, 0.52, 0.06, { cast: false });
      k.box(cloth[(row * 3 + col) % cloth.length], -10.55 + col * 0.9, 0.25 + row * 0.62, -halfD + 0.61, 0.56, 0.24, 0.08, { cast: false });
      k.box(cloth[(row * 3 + col + 4) % cloth.length], -10.55 + col * 0.9, 0.5 + row * 0.62, -halfD + 0.61, 0.5, 0.1, 0.08, { cast: false });
    }
  }
  k.sign(
    signTexture('boutique-atelier', 'THE ATELIER', { bg: '#f8e5e0', fg: '#6a2a44', border: '#d8b87c', font: "Georgia, serif" }),
    -9.2, 3.2, -halfD + 0.07, 3.2, 0.8, { glow: 0.4, frameMat: brass },
  );
  // Fitting mirror on the left wall near the stylist.
  k.box(brass, -halfW + 0.05, 0.1, -6.9, 0.08, 2.3, 1.15, { cast: false });
  k.box(m.mirror, -halfW + 0.1, 0.22, -6.9, 0.03, 2.06, 0.92, { cast: false });

  // ── Left garment rack (collider -13,-2 1.4x8.6) ───────────────────────────
  k.box(m.woodLight, -13, 0, -2, 1.3, 0.14, 8.5);
  k.box(brass, -13, 0.14, -2, 1.34, 0.035, 8.56, { cast: false });
  for (const z of [-6.15, -4.05, -1.95, 0.15, 2.15]) {
    k.cyl(brass, -13, 0.14, z, 0.035, 0.035, 1.56, { seg: 10 });
  }
  k.cyl(brass, -13, 1.68, -2, 0.035, 0.035, 8.4, { rx: Math.PI / 2, seg: 10 });
  for (let i = 0; i < 17; i += 1) {
    const z = -5.85 + i * 0.47;
    const length = 0.86 + ((i * 7) % 5) * 0.06;
    const mat = cloth[(i * 3 + 1) % cloth.length];
    k.cyl(m.dark, -13, 1.6, z, 0.02, 0.02, 0.12, { cast: false });
    k.box(mat, -13, 1.66 - length, z, 0.16, length, 0.34, { ry: (i % 3 - 1) * 0.06 });
    k.box(mat, -13, 1.66 - length, z, 0.3, 0.07, 0.36, { cast: false });
    if (i % 4 === 0) k.box(cloth[(i + 5) % cloth.length], -12.88, 1.62 - length, z, 0.2, 0.1, 0.36, { cast: false });
  }
  // Hat boxes + folded scarves on the rack base end.
  k.cyl(cloth[1], -12.95, 0.175, 2.35, 0.22, 0.24, 0.2, { seg: 16 });
  k.cyl(white, -12.95, 0.375, 2.35, 0.2, 0.22, 0.06, { seg: 16, cast: false });
  // "NEW SEASON" placard at the rack end.
  k.sign(
    signTexture('boutique-rack', 'NEW SEASON', { bg: '#f8e5e0', fg: '#6a2a44', border: '#d8b87c', font: "Georgia, serif" }),
    -12.85, 2.35, 2.6, 1.3, 0.5, { ry: -0.25, glow: 0.35, frameMat: brass },
  );

  // ── Right shoe & accessories wall (collider 13,-2 1.4x8.6) ────────────────
  k.box(white, 13.05, 0, -2, 1.3, 0.42, 8.5);
  for (let i = 0; i < 5; i += 1) {
    k.box(m.wallLower, 13.06, 0.05, -5.4 + i * 1.7, 1.34, 0.32, 1.5, { cast: false });
    k.sph(brass, 12.38, 0.22, -5.4 + i * 1.7, 0.045, { cast: false });
  }
  k.box(white, 13.55, 0.42, -2, 0.24, 1.9, 8.5, { cast: false });
  k.box(brass, 13.42, 2.3, -2, 0.06, 0.08, 8.5, { cast: false });
  const shelfY = [0.5, 0.95, 1.4, 1.85];
  for (const y of shelfY) {
    k.box(white, 13.0, y, -2, 1.22, 0.055, 8.5);
    k.box(softWhite, 13.42, y + 0.04, -2, 0.06, 0.04, 8.36, { cast: false });
    for (let i = 0; i < 7; i += 1) {
      const z = -5.35 + i * 1.12 + (y > 1 ? 0.2 : 0);
      const mat = cloth[(i * 2 + Math.round(y * 10)) % cloth.length];
      k.box(mat, 12.95, y + 0.055, z, 0.34, 0.1, 0.16, { ry: 0.08, cast: false });
      k.box(white, 12.95, y + 0.055, z + 0.13, 0.32, 0.07, 0.08, { cast: false });
    }
  }
  k.sign(
    signTexture('boutique-shoes', 'SHOES & ACCESSORIES', { bg: '#f8e5e0', fg: '#6a2a44', border: '#d8b87c', font: "Georgia, serif" }),
    halfW - 0.08, 3.45, -2, 4.4, 0.78, { ry: -Math.PI / 2, glow: 0.4, frameMat: brass },
  );

  // ── Central display table (collider -2.5,0 4.6x2.4) ───────────────────────
  k.box(white, -2.5, 0, 0, 4.4, 0.86, 2.2);
  k.box(m.wallLower, -2.5, 0.06, 0, 4.46, 0.72, 2.26, { cast: false });
  k.box(white, -2.5, 0.06, 0, 4.52, 0.5, 2.32, { cast: false });
  for (let i = 0; i < 10; i += 1) {
    k.box(m.wallLower, -4.55 + i * 0.46, 0.1, 0, 0.06, 0.66, 2.38, { cast: false });
    k.box(m.wallLower, -4.55 + i * 0.46, 0.1, 0, 0.06, 0.66, 2.38, { cast: false });
  }
  k.box(m.marble, -2.5, 0.86, 0, 4.72, 0.09, 2.5);
  // Risers, folded stacks, handbags, jewelry.
  k.box(white, -3.7, 0.95, -0.35, 1.2, 0.16, 0.8);
  k.box(cloth[0], -3.7, 1.11, -0.35, 0.95, 0.08, 0.62, { ry: 0.04, cast: false });
  k.box(cloth[1], -3.7, 1.19, -0.35, 0.9, 0.07, 0.58, { ry: -0.05, cast: false });
  k.box(cloth[3], -3.7, 1.26, -0.35, 0.84, 0.06, 0.54, { ry: 0.03, cast: false });
  k.box(white, -1.6, 0.95, 0.55, 1.4, 0.28, 0.95);
  k.box(cloth[2], -2.0, 1.23, 0.55, 0.5, 0.12, 0.7, { ry: 0.1, cast: false });
  k.box(cloth[6], -1.25, 1.23, 0.55, 0.5, 0.12, 0.7, { ry: -0.08, cast: false });
  // Handbags.
  for (const [bx, bz, ci] of [[-2.6, 0.0, 4], [-0.7, 0.0, 2]]) {
    k.box(cloth[ci], bx, 0.95, bz, 0.46, 0.34, 0.2, { ry: 0.2, cast: false });
    k.box(brass, bx, 1.2, bz, 0.16, 0.025, 0.03, { ry: 0.2, cast: false });
    k.torus(cloth[ci], bx, 1.36, bz, 0.14, 0.022, { ry: 0.2, cast: false });
  }
  // Scarf tray + necklace stand.
  k.box(brass, -4.25, 0.95, 0.72, 0.6, 0.05, 0.48, { cast: false });
  k.box(cloth[5], -4.25, 1.0, 0.72, 0.5, 0.06, 0.38, { ry: 0.1, cast: false });
  k.sph(m.ceramic, -1.0, 0.95, -0.66, 0.14, { sy: 0.75 });
  k.cyl(m.ceramic, -1.0, 1.05, -0.66, 0.05, 0.1, 0.18, { cast: false });
  k.torus(brass, -1.0, 1.17, -0.66, 0.11, 0.02, { rx: 0.5, cast: false });
  k.sign(
    signTexture('boutique-new', 'NEW ARRIVALS', { bg: '#fbece6', fg: '#6a2a44', border: '#d8b87c', font: "Georgia, serif" }),
    -2.5, 1.42, 1.34, 1.55, 0.4, { glow: 0.5, frameMat: brass },
  );
  k.cyl(brass, -2.5, 0.95, 1.3, 0.025, 0.025, 0.5, { cast: false });

  // ── Fitting rooms (collider 8.2,-9.4 6.6x1.8) ─────────────────────────────
  for (const x of [4.95, 7.05, 9.15, 11.25]) {
    k.box(m.woodLight, x, 0, -9.45, 0.12, 2.36, 1.82);
    k.box(brass, x, 2.36, -9.45, 0.16, 0.05, 1.86, { cast: false });
  }
  k.box(m.woodLight, 8.1, 0, -10.4, 6.42, 2.36, 0.1);
  k.box(m.wallLower, 8.1, 0, -10.33, 6.3, 2.36, 0.05, { cast: false });
  k.box(m.woodLight, 8.1, 2.34, -9.45, 6.55, 0.24, 1.92);
  k.box(softWhite, 8.1, 2.3, -8.52, 6.2, 0.04, 0.05, { cast: false });
  k.sign(
    signTexture('boutique-fitting', 'FITTING ROOMS', { bg: '#f8e5e0', fg: '#6a2a44', border: '#d8b87c', font: "Georgia, serif" }),
    8.1, 2.98, -10.3, 2.9, 0.62, { glow: 0.45, frameMat: brass },
  );
  // Curtains partially drawn for each cubicle (pink, blush, gold stripes).
  const curtainMat = cloth[1];
  const curtainMat2 = cloth[4];
  for (const cx of [6.0, 8.1, 10.2]) {
    k.cyl(brass, cx, 2.2, -8.46, 0.025, 0.025, 1.9, { rz: Math.PI / 2, cast: false });
    for (let i = 0; i < 4; i += 1) {
      k.box(i % 2 ? curtainMat2 : curtainMat, cx - 0.74 + i * 0.13, 0.12, -8.44 + (i % 2) * 0.04, 0.14, 2.02, 0.07, { cast: false });
    }
  }
  for (const cx of [6.0, 8.1, 10.2]) {
    k.box(m.mirror, cx + 0.35, 0.75, -10.29, 0.72, 1.55, 0.03, { cast: false });
    k.cyl(brass, cx + 0.35, 0.5, -10.15, 0.03, 0.03, 0.28, { cast: false });
    k.box(m.woodLight, cx + 0.35, 0.45, -10.12, 0.6, 0.07, 0.3, { cast: false });
    k.cyl(warm, cx - 0.55, 2.05, -9.7, 0.08, 0.08, 0.12, { cast: false });
  }

  // ── Velvet ottoman (collider 11.3,4.0 1.6x2.8) ────────────────────────────
  k.box(m.woodLight, 11.3, 0, 4.0, 1.44, 0.3, 2.66);
  for (const dz of [-0.68, 0.68]) {
    k.box(m.accentSoft, 11.3, 0.3, 4.0 + dz, 1.52, 0.22, 1.3);
    k.sph(brass, 11.3, 0.18, 4.0 + dz * 1.92, 0.05, { cast: false });
  }
  k.box(cloth[1], 11.3, 0.52, 4.62, 0.62, 0.3, 0.18, { rx: -0.5, cast: false });
  k.box(cloth[3], 11.3, 0.52, 3.38, 0.62, 0.3, 0.18, { rx: 0.5, cast: false });
  // Wall poster above ottoman.
  k.sign(posterTexture('boutique', 'riviera'), halfW - 0.04, 2.95, 5.6, 1.32, 1.85, { ry: -Math.PI / 2, glow: 0.3, frameMat: brass });

  // ── Front window display platforms (colliders ±8.6,9.8 5.2x1.6) ───────────
  const display = (cx, variant) => {
    k.box(m.woodLight, cx, 0, 9.8, 5.1, 0.42, 1.56);
    k.box(m.marble, cx, 0.42, 9.8, 5.24, 0.07, 1.66);
    k.box(white, cx, 0.49, 9.95, 2.6, 0.14, 0.8);
    k.box(white, cx - 1.7, 0.49, 9.85, 1.0, 0.26, 0.7);
    // Dress form mannequins.
    const form = (fx, fz, baseY, ci, skirt) => {
      k.cyl(brass, fx, baseY, fz, 0.2, 0.24, 0.04, { seg: 16, cast: false });
      k.cyl(brass, fx, baseY + 0.04, fz, 0.03, 0.03, 0.5, { seg: 8, cast: false });
      k.cyl(cloth[ci], fx, baseY + 0.5, fz, 0.22, 0.3, skirt ? 0.55 : 0.3, { seg: 16 });
      k.cyl(cloth[ci], fx, baseY + (skirt ? 1.05 : 0.8), fz, 0.12, 0.24, 0.42, { seg: 16 });
      k.cyl(cloth[ci], fx, baseY + (skirt ? 1.47 : 1.22), fz, 0.05, 0.13, 0.12, { seg: 12, cast: false });
      if (skirt) {
        k.cyl(cloth[(ci + 2) % cloth.length], fx, baseY + 0.5, fz, 0.26, 0.56, 0.62, { seg: 16 });
      }
    };
    form(cx - 1.2 + variant * 0.2, 9.8, 0.49, variant === 0 ? 1 : 3, true);
    form(cx + 0.6, 9.72, 0.63, variant === 0 ? 0 : 6, false);
    // Gift boxes + handbag on the plinth.
    k.box(cloth[(variant + 4) % cloth.length], cx + 1.9, 0.49, 9.75, 0.44, 0.3, 0.34, { ry: 0.2, cast: false });
    k.box(brass, cx + 1.9, 0.79, 9.75, 0.46, 0.03, 0.36, { ry: 0.2, cast: false });
    k.box(cloth[2], cx - 2.1, 0.49, 9.9, 0.5, 0.22, 0.36, { ry: -0.15, cast: false });
    k.torus(cloth[2], cx - 2.1, 0.82, 9.9, 0.14, 0.022, { cast: false });
  };
  display(-8.6, 0);
  display(8.6, 1);

  // ── LOD detail zones ──────────────────────────────────────────────────────
  k.use(k.zone('checkout'));
  k.box(brass, -11.2, 1.11, -7.55, 0.2, 0.05, 0.28, { cast: false });
  k.box(cloth[3], -11.2, 1.16, -7.55, 0.18, 0.04, 0.26, { cast: false });
  k.use(k.zone('center'));
  for (let i = 0; i < 4; i += 1) k.sph(cloth[(i + 3) % cloth.length], -1.9 + i * 0.24, 0.99, -0.74, 0.07, { cast: false });
  k.use(k.zone('fitting'));
  k.box(cloth[5], 10.9, 0.6, -10.05, 0.32, 0.12, 0.24, { cast: false });
  k.use(k.zone('frontDisplays'));
  k.cyl(m.glass, 5.4, 0.49, 9.75, 0.07, 0.1, 0.24, { cast: false });
  k.sph(cloth[7], 5.4, 0.78, 9.75, 0.06, { cast: false });
  k.use(k.zone('rightWall'));
  k.box(cloth[8], 12.42, 0.95, 2.2, 0.34, 0.12, 0.2, { cast: false });
  k.use(k.zone('leftRack'));
  k.box(cloth[6], -12.4, 0.2, -5.2, 0.26, 0.12, 0.34, { cast: false });
  k.use(k.group);
}
