// Graphics Module 9 — Neon Flamingo Diner (chrome counter, vinyl booths, jukebox, kitchen pass).
import { posterTexture, signTexture, patternTexture } from './interiorCanvas.js';

export function furnishDiner(k, venue) {
  const m = k.mats;
  const W = venue.room.width;
  const D = venue.room.depth;
  const H = venue.room.height;
  const halfW = W / 2;
  const halfD = D / 2;
  k.use(k.group);
  const mint = k.pbr('mint', 'paintedMetal', { color: 0x8fd4c6, roughness: 0.42, metalness: 0.35 });
  const red = k.pbr('dinerRed', 'leather', { color: 0xc73245, roughness: 0.5 });
  const cream = k.pbr('dinerCream', 'paintedMetal', { color: 0xf7efe0, roughness: 0.5, metalness: 0.15 });
  const pinkGlow = k.glowMat(0xff6f91, 1.25);
  const warm = k.glowMat(0xffe2b8, 1.05);
  const cool = k.glowMat(0xe8fbff, 0.95);
  const bronze = k.pbr('dinerBronze', 'brushedSteel', { color: 0x9a7a4a, roughness: 0.4, metalness: 0.85 });

  // ── Checkerboard floor + entry mat ────────────────────────────────────────
  const checker = k.textured('diner-checker', patternTexture('diner-checker', 'checker', ['#cfe0db', '#f4f0e6', '#7fc9bd', '#b8cdc8']), { roughness: 0.32, envMapIntensity: 0.7 });
  k.plane(checker, 0, 0.008, 0.8, W - 0.4, D - 5.4, { rx: -Math.PI / 2 });
  k.box(m.rubber, 0, 0.012, 9.8, 2.8, 0.02, 2.4, { cast: false });
  k.box(pinkGlow, 0, 0.032, 9.8, 2.0, 0.006, 1.7, { cast: false });

  // ── Ceiling: chrome cove, light panels, fans, counter pendants ────────────
  for (const side of [-1, 1]) {
    k.box(m.chrome, side * (halfW - 0.35), H - 0.08, 0, 0.16, 0.08, D - 2.4, { cast: false });
    k.box(m.chrome, 0, H - 0.08, side * (halfD - 0.35), W - 2.4, 0.08, 0.16, { cast: false });
  }
  for (const x of [-11, -5.2, 0.6, 6.4, 12.0]) {
    for (const z of [-7.0, -1.8, 3.4]) {
      k.box(m.chrome, x, H - 0.05, z, 3.0, 0.05, 1.0, { cast: false });
      k.box(cool, x, H - 0.075, z, 2.8, 0.035, 0.8, { cast: false });
    }
  }
  const fan = (x, z) => {
    k.cyl(m.chrome, x, H - 0.42, z, 0.05, 0.05, 0.42, { cast: false });
    k.cyl(m.chrome, x, H - 0.58, z, 0.24, 0.2, 0.16, { seg: 16, cast: false });
    for (let i = 0; i < 4; i += 1) {
      const a = (i / 4) * Math.PI * 2 + 0.35;
      k.box(m.wood, x + Math.cos(a) * 0.56, H - 0.56, z + Math.sin(a) * 0.56, 0.95, 0.025, 0.18, { ry: -a, cast: false });
    }
  };
  fan(-8.4, 2.2);
  fan(7.2, 2.2);
  for (const x of [-13.2, -10.2, -7.2, -4.2, -1.6]) {
    k.cyl(m.chrome, x, 3.06, -5.3, 0.02, 0.02, H - 3.06, { cast: false });
    k.cyl(m.chrome, x, 2.86, -5.3, 0.08, 0.3, 0.24, { seg: 18, cast: false });
    k.sph(warm, x, 2.8, -5.3, 0.11, { cast: false });
  }

  // ── Front + side windows ──────────────────────────────────────────────────
  [
    [-11.3, 5.4, 2.15, 0],
    [-5.6, 4.2, 2.15, 1],
    [5.6, 4.2, 2.15, 2],
    [11.3, 5.4, 2.15, 1],
  ].forEach(([x, w, y, variant]) => {
    k.windowBay({ x, y, z: halfD - 0.02, w, h: 2.45, ry: Math.PI, variant, panes: w > 5 ? 3 : 2, frameMat: m.chrome, sillMat: m.chrome });
    k.box(cream, x, 0, halfD - 0.14, w + 0.5, 0.72, 0.28, { cast: false });
    k.box(m.chrome, x, 0.72, halfD - 0.18, w + 0.64, 0.06, 0.36, { cast: false });
  });
  k.windowBay({ x: -halfW + 0.02, y: 2.15, z: 2.0, w: 3.1, h: 2.1, ry: Math.PI / 2, variant: 2, panes: 2, frameMat: m.chrome, sillMat: m.chrome });
  k.windowBay({ x: -halfW + 0.02, y: 2.15, z: 5.6, w: 3.1, h: 2.1, ry: Math.PI / 2, variant: 0, panes: 2, frameMat: m.chrome, sillMat: m.chrome });
  k.sign(
    signTexture('diner-header', 'NEON FLAMINGO', { bg: '#f9e7dc', fg: '#b2213c', border: '#25b8b0', font: "italic Georgia, serif", sub: 'DINER · SODA FOUNTAIN' }),
    0, 3.86, halfD - 0.05, 4.4, 0.95, { ry: Math.PI, glow: 0.55, frameMat: m.chrome },
  );

  // ── Counter (collider -8.1,-5.3 14.4x1.5) + stools ────────────────────────
  k.box(mint, -8.1, 0, -5.3, 14.4, 1.0, 1.5);
  k.box(cream, -8.1, 0.06, -4.54, 14.4, 0.86, 0.05, { cast: false });
  for (let i = 0; i < 18; i += 1) {
    k.box(m.chrome, -14.7 + i * 0.78, 0.12, -4.5, 0.08, 0.74, 0.06, { cast: false });
  }
  k.box(pinkGlow, -8.1, 0.015, -4.5, 14.2, 0.045, 0.05, { cast: false });
  k.box(m.chrome, -8.1, 0.92, -4.5, 14.44, 0.06, 0.08, { cast: false });
  k.box(m.marble, -8.1, 1.0, -5.3, 14.8, 0.1, 1.82);
  k.box(m.chrome, -8.1, 1.1, -4.39, 14.84, 0.05, 0.08, { cast: false });
  k.cyl(m.chrome, -8.1, 0.21, -4.2, 0.035, 0.035, 14.3, { rx: Math.PI / 2, cast: false });
  for (let i = 0; i < 6; i += 1) k.cyl(m.chrome, -14.4 + i * 2.52, 0.21, -4.34, 0.025, 0.025, 0.36, { rx: Math.PI / 2, cast: false });
  // Stools (colliders x=-14.2,-12,-9.8,-5.8,-3.6 z=-3.65).
  for (const x of [-14.2, -12.0, -9.8, -5.8, -3.6]) {
    k.cyl(m.chrome, x, 0, -3.65, 0.24, 0.28, 0.045, { seg: 18 });
    k.cyl(m.chrome, x, 0.045, -3.65, 0.055, 0.07, 0.6, { seg: 12 });
    k.torus(m.chrome, x, 0.28, -3.65, 0.19, 0.022, { rx: Math.PI / 2, cast: false });
    k.cyl(m.chrome, x, 0.62, -3.65, 0.3, 0.26, 0.05, { seg: 18 });
    k.cyl(red, x, 0.66, -3.65, 0.28, 0.29, 0.12, { seg: 18 });
    k.torus(m.chrome, x, 0.9, -3.65, 0.2, 0.025, { rx: 0.25, cast: true });
  }
  // Cake display, condiments and place settings on the counter top.
  k.box(m.glass, -13.9, 1.1, -5.4, 1.1, 0.52, 0.74, { cast: false });
  k.box(m.chrome, -13.9, 1.1, -5.4, 1.16, 0.06, 0.8);
  k.box(m.chrome, -13.9, 1.58, -5.4, 1.16, 0.05, 0.8, { cast: false });
  for (const [cx, cz, ci] of [[-14.12, -5.4, cream], [-13.92, -5.4, mint], [-13.7, -5.4, k.pbr('pieLime', 'plastic', { color: 0xd8e86a, roughness: 0.6 })]]) {
    k.cyl(m.chrome, cx, 1.16, cz, 0.09, 0.1, 0.04, { cast: false });
    k.cyl(ci, cx, 1.2, cz, 0.085, 0.085, 0.16, { seg: 14, cast: false });
  }
  for (const [x, z, mat] of [[-11.2, -5.2, red], [-9.0, -5.3, k.pbr('mustard', 'plastic', { color: 0xf2b233, roughness: 0.5 })], [-6.6, -5.2, red], [-1.7, -5.2, red], [-14.9, -5.15, m.white]]) {
    k.cyl(mat, x, 1.1, z, 0.055, 0.07, 0.22, { seg: 12, cast: false });
    k.cyl(m.chrome, x, 1.32, z, 0.03, 0.045, 0.06, { seg: 10, cast: false });
  }
  for (const [x, z] of [[-12.4, -4.95], [-8.4, -4.95], [-5.0, -4.95], [-4.1, -4.95]]) {
    k.box(m.chrome, x, 1.12, z, 0.34, 0.1, 0.16, { cast: false });
    k.box(m.white, x + 0.12, 1.12, z, 0.08, 0.11, 0.14, { cast: false });
  }
  k.box(m.chrome, -10.2, 1.1, -4.75, 0.42, 0.16, 0.3, { cast: false });
  k.box(cool, -10.2, 1.26, -4.75, 0.36, 0.05, 0.24, { cast: false });

  // ── Kitchen line behind the counter (z < -6) ──────────────────────────────
  k.box(m.steel, -7.6, 0, -11.25, 14.6, 0.92, 0.85);
  k.box(m.steel, -7.6, 0.92, -11.25, 14.7, 0.06, 0.95, { cast: false });
  k.box(m.iron, -7.6, 0.1, -10.8, 14.4, 0.78, 0.04, { cast: false });
  for (let i = 0; i < 6; i += 1) k.box(m.chrome, -13.7 + i * 2.44, 0.3, -10.76, 2.2, 0.36, 0.04, { cast: false });
  // Grill + glow + range hood.
  k.box(m.iron, -10.4, 0.98, -11.2, 3.2, 0.12, 0.7);
  k.box(k.glowMat(0xff7a3c, 1.0), -10.4, 1.05, -11.2, 2.7, 0.03, 0.5, { cast: false });
  k.box(m.steel, -10.4, 2.55, -11.1, 4.2, 0.7, 1.3);
  k.box(m.steel, -10.4, 3.25, -11.55, 4.2, 1.15, 0.5, { cast: false });
  // Fryer baskets + stacked plates + oven pass.
  for (const [fx, fz] of [[-6.4, -11.2], [-5.7, -11.2]]) {
    k.box(m.dark, fx, 0.98, fz, 0.5, 0.26, 0.5);
    k.box(m.chrome, fx, 1.24, fz, 0.28, 0.04, 0.44, { rx: 0.4, cast: false });
  }
  k.box(m.steel, -2.9, 0, -11.25, 2.9, 1.75, 0.85);
  k.box(k.glowMat(0xffb04a, 0.95), -2.9, 1.0, -10.78, 1.7, 0.7, 0.04, { cast: false });
  k.box(m.iron, -2.9, 2.42, -11.05, 3.0, 0.42, 1.0);
  k.box(k.glowMat(0xff8a4c, 1.0), -2.9, 2.34, -11.05, 2.5, 0.05, 0.7, { cast: false });
  for (const x of [-12.6, -11.8]) {
    for (let i = 0; i < 5; i += 1) k.cyl(m.white, x, 0.98 + i * 0.035, -11.3, 0.17, 0.14, 0.03, { seg: 16, cast: false });
  }
  k.box(m.steel, -9.5, 2.22, -11.9, 6.0, 0.06, 0.34, { cast: false });
  for (let i = 0; i < 7; i += 1) {
    k.cyl(m.white, -11.6 + i * 0.68, 2.28, -11.9, 0.16, 0.13, 0.11, { seg: 14, cast: false });
  }
  // Pass-through shelf with heat lamps over the counter.
  k.box(m.chrome, -8.1, 1.98, -5.95, 9.0, 0.07, 0.5, { cast: false });
  k.box(m.chrome, -8.1, 1.98, -5.7, 9.0, 0.05, 0.22, { cast: false });
  for (const x of [-12.4, -8.1, -3.8]) {
    k.cyl(m.chrome, x, 2.05, -6.0, 0.02, 0.02, 0.85, { cast: false });
    k.cyl(m.chrome, x, 2.9, -6.0, 0.06, 0.22, 0.14, { seg: 14, cast: false });
    k.sph(k.glowMat(0xff9b55, 1.1), x, 2.84, -6.0, 0.1, { cast: false });
  }
  k.box(m.chrome, -8.1, 2.62, -6.0, 9.0, 0.08, 0.14, { cast: false });

  // Big back-wall neon sign above the kitchen.
  k.sign(
    signTexture('diner-main', 'NEON FLAMINGO', { bg: '#1d2a3a', fg: '#ffe3ea', glow: '#ff5c86', border: '#25b8b0', font: "italic Georgia, serif", sub: 'DINER · EST. 1958' }),
    -8.4, 3.9, -halfD + 0.07, 6.6, 1.3, { glow: 0.95, frameMat: m.chrome },
  );
  k.sign(
    signTexture('diner-open', 'OPEN', { bg: '#1d2a3a', fg: '#d8fbff', glow: '#2ee6ff', border: '#ff5c86', font: "'Trebuchet MS', sans-serif" }),
    1.2, 3.65, -halfD + 0.07, 1.9, 0.7, { glow: 1.0, frameMat: m.chrome },
  );

  // ── Jukebox (collider 6.2,-8.6 1.9x1.1) ───────────────────────────────────
  const jx = 6.2;
  const jz = -8.6;
  k.box(m.woodDark, jx, 0, jz, 1.74, 0.72, 1.02);
  k.box(bronze, jx, 0.72, jz, 1.8, 0.06, 1.06, { cast: false });
  k.box(m.dark, jx, 0.72, jz + 0.16, 1.5, 0.62, 0.72);
  k.cyl(m.woodDark, jx, 1.36, jz, 0.78, 0.78, 0.94, { rx: Math.PI / 2, seg: 28 });
  k.torus(pinkGlow, jx, 1.36, jz + 0.48, 0.72, 0.055, { cast: false });
  k.torus(k.glowMat(0xffd066, 1.15), jx, 1.36, jz + 0.49, 0.56, 0.035, { cast: false });
  k.torus(k.glowMat(0x34e7ff, 1.15), jx, 1.36, jz + 0.5, 0.4, 0.03, { cast: false });
  k.cyl(k.glowMat(0xfff0c8, 0.9), jx, 1.36, jz + 0.5, 0.22, 0.22, 0.03, { cast: false });
  for (const s of [-1, 1]) {
    for (let i = 0; i < 3; i += 1) {
      k.box(i === 1 ? k.glowMat(0x34e7ff, 1.0) : pinkGlow, jx + s * (0.32 + i * 0.11), 0.8, jz + 0.53, 0.05, 0.46, 0.04, { cast: false });
    }
  }
  for (let i = 0; i < 5; i += 1) {
    k.box(m.chrome, jx - 0.4 + i * 0.2, 0.1, jz + 0.52, 0.06, 0.56, 0.04, { cast: false });
  }
  k.box(pinkGlow, jx, 0.72, jz + 0.24, 1.4, 0.035, 0.04, { cast: false });

  // ── Booth builder + 4 booths (colliders 12.4, z=-6.5/-2.2/2.1/6.4) ────────
  const booth = (cz, served) => {
    const cx = 12.4;
    for (const side of [-1, 1]) {
      const bx = cx + side * 2.24;
      k.box(m.chrome, bx, 0, cz, 1.02, 0.16, 2.72, { cast: false });
      k.box(cream, bx, 0.16, cz, 0.98, 0.24, 2.64);
      k.box(red, bx, 0.4, cz, 1.02, 0.12, 2.7);
      k.box(red, bx + side * 0.42, 0.5, cz, 0.2, 0.76, 2.72);
      k.box(m.chrome, bx + side * 0.45, 1.24, cz, 0.16, 0.05, 2.74, { cast: false });
      for (let i = 0; i < 2; i += 1) {
        k.box(k.pbr('dinerSeat', 'leather', { color: 0xd84a5c, roughness: 0.48 }), bx - side * 0.03, 0.52, cz - 0.66 + i * 1.32, 0.9, 0.1, 1.22, { cast: false });
      }
      k.box(red, bx + side * 0.5, 0.92, cz, 0.1, 0.36, 2.7, { cast: false });
      k.box(cream, bx + side * 0.46, 0.62, cz, 0.08, 0.06, 2.6, { cast: false });
    }
    // Table + chrome pedestal.
    k.box(m.marble, cx, 0.72, cz, 1.48, 0.06, 2.12);
    k.box(m.chrome, cx, 0.7, cz, 1.54, 0.04, 2.18, { cast: false });
    k.box(m.chrome, cx, 0.05, cz, 0.3, 0.65, 0.7);
    k.box(m.chrome, cx, 0, cz, 0.9, 0.06, 1.2);
    // Table settings.
    k.cyl(red, cx, 0.78, cz - 0.85, 0.04, 0.05, 0.16, { cast: false });
    k.box(m.chrome, cx, 0.78, cz - 0.55, 0.16, 0.12, 0.22, { cast: false });
    k.cyl(m.white, cx, 0.78, cz + 0.7, 0.11, 0.09, 0.12, { seg: 14, cast: false });
    if (served) {
      k.cyl(m.white, cx - 0.1, 0.78, cz + 0.1, 0.17, 0.13, 0.025, { seg: 18, cast: false });
      k.cyl(k.pbr('sandwich', 'plastic', { color: 0xe8c078, roughness: 0.6 }), cx - 0.1, 0.81, cz + 0.1, 0.1, 0.12, 0.08, { seg: 12, cast: false });
      k.cyl(m.white, cx + 0.5, 0.78, cz - 0.3, 0.15, 0.11, 0.025, { seg: 18, cast: false });
      k.cyl(k.pbr('pieLime', 'plastic', { color: 0xd8e86a, roughness: 0.6 }), cx + 0.5, 0.81, cz - 0.3, 0.08, 0.1, 0.06, { seg: 12, cast: false });
      k.cyl(m.glass, cx - 0.52, 0.78, cz + 0.15, 0.05, 0.04, 0.18, { cast: false });
    }
  };
  booth(-6.5, true);
  booth(-2.2, true);
  booth(2.1, false);
  booth(6.4, true);

  // ── Window tables (colliders -13.6,2.0 and -13.6,5.6, 2.2x1.8) ────────────
  const windowTable = (cz, occupied) => {
    const cx = -13.5;
    k.box(m.marble, cx, 0.74, cz + 0.1, 1.5, 0.06, 1.24);
    k.box(m.chrome, cx, 0.72, cz + 0.1, 1.56, 0.04, 1.3, { cast: false });
    k.box(m.chrome, cx, 0.05, cz + 0.1, 0.2, 0.67, 0.2);
    k.box(m.chrome, cx, 0, cz + 0.1, 0.76, 0.06, 0.76);
    for (const side of [-1, 1]) {
      const chz = cz + 0.1 + side * 0.98;
      k.box(m.chrome, cx, 0, chz, 0.5, 0.05, 0.5, { cast: false });
      k.cyl(m.chrome, cx, 0.05, chz, 0.045, 0.05, 0.36, { seg: 10 });
      k.box(m.red, cx, 0.4, chz, 0.58, 0.1, 0.56);
      k.box(m.red, cx, 0.5, chz + side * 0.25, 0.58, 0.56, 0.1, { rx: side * -0.08 });
      k.box(m.chrome, cx, 1.05, chz + side * 0.28, 0.6, 0.04, 0.08, { cast: false });
    }
    k.cyl(m.white, cx + 0.2, 0.8, cz + 0.1, 0.14, 0.11, 0.03, { seg: 16, cast: false });
    k.cyl(red, cx - 0.4, 0.8, cz - 0.1, 0.04, 0.05, 0.16, { cast: false });
    k.cyl(m.white, cx - 0.15, 0.8, cz + 0.35, 0.1, 0.08, 0.11, { seg: 12, cast: false });
    if (occupied) {
      k.cyl(k.pbr('pieLime', 'plastic', { color: 0xd8e86a, roughness: 0.6 }), cx + 0.2, 0.83, cz + 0.1, 0.08, 0.1, 0.06, { seg: 12, cast: false });
      k.cyl(m.glass, cx + 0.5, 0.8, cz + 0.25, 0.05, 0.04, 0.18, { cast: false });
    }
  };
  windowTable(2.0, false);
  windowTable(5.6, true);

  // ── Right-wall wall art + clock; left-wall menu boards ────────────────────
  [-6.5, -2.2, 2.1, 6.4].forEach((z, i) => {
    k.sign(posterTexture('diner', ['cubano', 'shake', 'pie', 'special'][i]), halfW - 0.03, 2.62, z, 1.25, 1.75, { ry: -Math.PI / 2, glow: 0.3, frameMat: m.chrome });
  });
  k.cyl(m.chrome, halfW - 0.08, 3.05, 0.0, 0.34, 0.34, 0.08, { rz: Math.PI / 2, cast: false });
  k.cyl(m.white, halfW - 0.13, 3.05, 0.0, 0.29, 0.29, 0.03, { rz: Math.PI / 2, cast: false });
  k.box(m.dark, halfW - 0.16, 3.05, 0.0, 0.02, 0.22, 0.04, { cast: false });
  k.box(m.dark, halfW - 0.16, 3.05, 0.0, 0.02, 0.04, 0.16, { cast: false });
  k.sign(
    signTexture('diner-menu-1', 'BREAKFAST ALL DAY', { bg: '#f9efe0', fg: '#b2213c', border: '#25b8b0', font: "Georgia, serif", sub: 'CUBANO · TOSTONES · CAFE CON LECHE' }),
    -halfW + 0.05, 2.75, -8.6, 2.5, 1.15, { ry: Math.PI / 2, glow: 0.35, frameMat: m.chrome },
  );
  k.sign(
    signTexture('diner-menu-2', 'PIE & SHAKES', { bg: '#f9efe0', fg: '#b2213c', border: '#25b8b0', font: "Georgia, serif", sub: 'KEY LIME · MALTS · EGG CREAM' }),
    -halfW + 0.05, 2.75, -3.4, 2.5, 1.15, { ry: Math.PI / 2, glow: 0.35, frameMat: m.chrome },
  );

  // Gumball machine + wait-to-be-seated stand by the entrance.
  k.cyl(m.chrome, 3.0, 0, 9.6, 0.26, 0.3, 0.08, { seg: 18 });
  k.cyl(red, 3.0, 0.08, 9.6, 0.16, 0.22, 0.86, { seg: 16 });
  k.cyl(m.chrome, 3.0, 0.94, 9.6, 0.24, 0.2, 0.08, { seg: 18 });
  k.sph(m.glass, 3.0, 1.26, 9.6, 0.26);
  for (let i = 0; i < 6; i += 1) {
    const a = (i / 6) * Math.PI * 2;
    k.sph([red, mint, k.pbr('mustard', 'plastic', { color: 0xf2b233, roughness: 0.5 }), pinkGlow][i % 4], 3.0 + Math.cos(a) * 0.12, 1.1 + (i % 2) * 0.1, 9.6 + Math.sin(a) * 0.12, 0.055, { cast: false });
  }
  k.cyl(m.chrome, 3.0, 1.52, 9.6, 0.12, 0.14, 0.08, { seg: 14 });
  k.box(m.woodDark, -3.1, 0, 9.7, 0.7, 1.05, 0.5);
  k.sign(
    signTexture('diner-seat', 'PLEASE WAIT TO BE SEATED', { bg: '#f9efe0', fg: '#b2213c', border: '#25b8b0', font: "'Trebuchet MS', sans-serif" }),
    -3.1, 1.24, 9.44, 0.68, 0.3, { glow: 0.3 },
  );

  // ── LOD detail zones ──────────────────────────────────────────────────────
  k.use(k.zone('counter'));
  for (const x of [-13.0, -11.6, -10.6]) {
    k.cyl(m.white, x, 1.1, -5.6, 0.12, 0.1, 0.03, { seg: 14, cast: false });
  }
  k.use(k.zone('kitchen'));
  k.box(k.glowMat(0xffd28a, 0.9), -9.0, 2.0, -5.92, 0.7, 0.06, 0.2, { cast: false });
  k.use(k.zone('boothsNorth'));
  k.cyl(red, 11.4, 0.78, -4.35, 0.04, 0.05, 0.15, { cast: false });
  k.use(k.zone('boothsSouth'));
  k.box(m.white, 13.1, 0.78, 4.2, 0.24, 0.02, 0.2, { cast: false });
  k.use(k.zone('jukebox'));
  k.box(m.chrome, 6.2, 0.3, -8.06, 0.5, 0.06, 0.06, { cast: false });
  k.use(k.zone('windowSeats'));
  k.cyl(m.glass, -13.3, 0.8, 2.3, 0.05, 0.04, 0.18, { cast: false });
  k.cyl(m.glass, -13.3, 0.8, 5.9, 0.05, 0.04, 0.18, { cast: false });
  k.use(k.zone('entry'));
  k.box(k.pbr('mustard', 'plastic', { color: 0xf2b233, roughness: 0.5 }), 0.9, 0.012, 9.2, 0.5, 0.03, 0.24, { cast: false });
  k.use(k.group);
}
