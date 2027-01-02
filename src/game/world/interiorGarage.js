// Graphics Module 9 — Vice Coast Motor Works (lift bay, service desk, tire rack, workbench).
import { posterTexture, signTexture, patternTexture, screenTexture } from './interiorCanvas.js';

export function furnishGarage(k, venue) {
  const m = k.mats;
  const W = venue.room.width;
  const D = venue.room.depth;
  const H = venue.room.height;
  const halfW = W / 2;
  const halfD = D / 2;
  k.use(k.group);
  const yellow = k.pbr('safetyYellow', 'paintedMetal', { color: 0xf2b233, roughness: 0.48, metalness: 0.3 });
  const teal = k.pbr('garageTeal', 'paintedMetal', { color: 0x3e7072, roughness: 0.55, metalness: 0.3 });
  const chestRed = k.pbr('chestRed', 'paintedMetal', { color: 0xc8342e, roughness: 0.4, metalness: 0.45 });
  const kraft = k.pbr('kraft', 'wood', { color: 0xb08a5a, roughness: 0.86 });
  const lampGlow = k.glowMat(0xfff0cf, 1.25);
  const hazardTex = patternTexture('garage-hazard', 'hazard', ['#1c2326', '#f2b233']);
  const hazard = k.textured('garage-hazard', hazardTex, { roughness: 0.62 });
  const oil = k.pbr('oil', 'plastic', { color: 0x101216, roughness: 0.35, metalness: 0.1 });

  // ── Painted floor markings + oil stains ───────────────────────────────────
  for (const side of [-1, 1]) {
    k.box(yellow, side * 2.4, 0.004, 6.3, 0.11, 0.012, 7.6, { cast: false });
    k.plane(hazard, side * 2.4, 0.013, 9.9, 0.6, 0.5, { rx: -Math.PI / 2 });
  }
  for (let i = 0; i < 5; i += 1) {
    k.box(m.white, 0, 0.005, 3.0 + i * 1.45, 0.12, 0.01, 0.8, { cast: false });
  }
  k.plane(hazard, -8, 0.012, 0.95, 4.6, 0.3, { rx: -Math.PI / 2 });
  k.plane(hazard, -8, 0.012, -5.38, 4.6, 0.3, { rx: -Math.PI / 2 });
  k.plane(hazard, 8.6, 0.012, -2.65, 2.9, 0.28, { rx: -Math.PI / 2 });
  k.plane(hazard, 8.6, 0.012, -8.55, 2.9, 0.28, { rx: -Math.PI / 2 });
  k.disc(oil, 6.9, 0.014, -5.6, 0.55, { ry: 0.3 });
  k.disc(oil, -8.3, 0.014, -2.5, 0.5, { ry: -0.2 });
  k.disc(oil, 12.6, 0.014, -9.2, 0.42, { ry: 0.6 });
  k.disc(oil, -14.4, 0.014, 2.6, 0.4, { ry: 0.1 });
  k.box(m.iron, 0, 0.006, 3.2, 0.9, 0.02, 0.9, { cast: false });
  for (let i = 0; i < 5; i += 1) k.box(m.dark, -0.32 + i * 0.16, 0.024, 3.2, 0.05, 0.012, 0.78, { cast: false });

  // ── Ceiling trusses, purlins, high-bay lamps ──────────────────────────────
  for (const z of [-10.4, -5.2, 0, 5.2, 10.4]) {
    k.box(m.iron, 0, H - 1.15, z, W, 0.16, 0.16, { cast: false });
    k.box(m.iron, 0, H - 0.34, z, W, 0.18, 0.18, { cast: false });
    for (const x of [-12, -6, 0, 6, 12]) {
      k.box(m.iron, x + 0.7, H - 0.76, z, 0.1, 0.95, 0.1, { rz: 0.95, cast: false });
      k.box(m.iron, x - 0.7, H - 0.76, z, 0.1, 0.95, 0.1, { rz: -0.95, cast: false });
    }
  }
  for (const x of [-11.5, 0, 11.5]) k.box(m.iron, x, H - 0.2, 0, 0.14, 0.2, D, { cast: false });
  for (const [x, z] of [[-8, -2.2], [8.6, -5.6], [-13.2, -9.6], [-14.6, 3.2], [13.6, -10.0], [5.0, 6.8], [14.2, 3.4]]) {
    k.cyl(m.iron, x, H - 1.5, z, 0.03, 0.03, 1.35, { cast: false });
    k.cone(m.dark, x, H - 2.2, z, 0.62, 0.46, { cast: false });
    k.cyl(lampGlow, x, H - 2.23, z, 0.42, 0.42, 0.05, { cast: false });
  }

  // ── Wall detail: concrete reveals, safety stripe, windows ─────────────────
  for (const y of [2.55, 3.35, 4.15, 4.95]) {
    k.box(m.dark, -halfW + 0.02, y, 0, 0.03, 0.035, D, { cast: false });
    k.box(m.dark, halfW - 0.02, y, 0, 0.03, 0.035, D, { cast: false });
    k.box(m.dark, 0, y, -halfD + 0.02, W, 0.035, 0.03, { cast: false });
  }
  k.box(yellow, -halfW + 0.05, 1.55, 0, 0.04, 0.09, D, { cast: false });
  k.box(yellow, halfW - 0.05, 1.55, 0, 0.04, 0.09, D, { cast: false });
  k.box(yellow, 0, 1.55, -halfD + 0.05, W, 0.09, 0.04, { cast: false });
  [
    [-8.6, 4.05, 1],
    [8.6, 4.05, 0],
  ].forEach(([x, y, variant]) => {
    k.windowBay({ x, y, z: halfD - 0.02, w: 4.2, h: 2.2, ry: Math.PI, variant, panes: 3, frameMat: m.steel, sillMat: m.steel });
  });
  k.windowBay({ x: halfW - 0.02, y: 3.5, z: -5.6, w: 3.6, h: 1.9, ry: -Math.PI / 2, variant: 2, panes: 3, frameMat: m.steel, sillMat: m.steel });
  k.windowBay({ x: -halfW + 0.02, y: 3.6, z: -9.6, w: 2.6, h: 1.7, ry: Math.PI / 2, variant: 1, panes: 2, frameMat: m.steel, sillMat: m.steel });

  // ── Lift bay one (collider -8,-2.2 4.4x5.8 h3.4) ──────────────────────────
  for (const side of [-1, 1]) {
    const px = -8 + side * 2.02;
    k.box(m.steel, px, 0, -2.2, 0.34, 3.36, 0.34);
    k.box(m.iron, px, 0, -2.2, 0.62, 0.12, 0.62, { cast: false });
    k.box(yellow, px, 0.14, -2.2, 0.36, 0.26, 0.36, { cast: false });
    k.box(m.dark, px, 1.72, -2.2, 0.42, 0.56, 0.62);
    k.box(yellow, px + side * -0.22, 1.86, -2.2, 0.04, 0.28, 0.5, { cast: false });
    for (const z of [-3.55, -0.85]) {
      k.box(m.steel, px - side * 0.72, 1.94, z, 1.16, 0.12, 0.22);
      k.box(m.dark, px - side * 0.9, 2.02, z, 0.2, 0.08, 0.34);
    }
  }
  k.box(m.steel, -8, 3.3, -2.2, 4.2, 0.16, 0.2, { cast: false });
  k.box(m.iron, -8, 1.42, -2.2, 0.28, 0.08, 5.4, { cast: false });
  // Hydraulic lines + control box.
  k.cyl(m.dark, -10.05, 0.2, -1.7, 0.035, 0.035, 3.0, { cast: false });
  k.box(m.dark, -10.3, 1.05, -1.1, 0.22, 0.5, 0.36);
  k.box(yellow, -10.19, 1.24, -1.1, 0.03, 0.1, 0.22, { cast: false });
  // The car on the lift (facing +Z).
  const carPaint = k.pbr('liftCarPaint', 'carPaint', { color: 0x2fa8a0, roughness: 0.28, metalness: 0.15, envMapIntensity: 1.15 });
  const carGlass = k.pbr('carGlass', 'glass', { color: 0x203a44, opacity: 0.72, roughness: 0.08 });
  const tire = m.rubber;
  const buildCar = (cx, cy, cz, paint, length = 4.25) => {
    k.box(paint, cx, cy + 0.28, cz, 1.86, 0.46, length);
    k.box(paint, cx, cy + 0.2, cz + length / 2 - 0.08, 1.9, 0.26, 0.2);
    k.box(paint, cx, cy + 0.2, cz - length / 2 + 0.08, 1.9, 0.26, 0.2);
    k.box(paint, cx, cy + 0.72, cz - 0.15, 1.56, 0.44, 1.95, { cast: true });
    k.box(carGlass, cx, cy + 0.76, cz + 0.82, 1.42, 0.34, 0.08, { rx: -0.42, cast: false });
    k.box(carGlass, cx, cy + 0.76, cz - 1.11, 1.42, 0.34, 0.08, { rx: 0.42, cast: false });
    for (const s of [-1, 1]) {
      k.box(carGlass, cx + s * 0.79, cy + 0.82, cz - 0.15, 0.04, 0.28, 1.5, { cast: false });
      k.box(m.chrome, cx + s * 0.98, cy + 0.8, cz + 0.45, 0.1, 0.08, 0.2, { cast: false });
      k.box(m.dark, cx + s * 0.98, cy + 0.5, cz - 0.25, 0.06, 0.1, 0.16, { cast: false });
    }
    k.box(k.glowMat(0xfff2c4, 1.1), cx - 0.6, cy + 0.36, cz + length / 2 + 0.02, 0.36, 0.13, 0.05, { cast: false });
    k.box(k.glowMat(0xfff2c4, 1.1), cx + 0.6, cy + 0.36, cz + length / 2 + 0.02, 0.36, 0.13, 0.05, { cast: false });
    k.box(k.glowMat(0xff3b30, 1.15), cx - 0.58, cy + 0.38, cz - length / 2 - 0.02, 0.46, 0.11, 0.05, { cast: false });
    k.box(k.glowMat(0xff3b30, 1.15), cx + 0.58, cy + 0.38, cz - length / 2 - 0.02, 0.46, 0.11, 0.05, { cast: false });
    for (const sz of [-1, 1]) {
      for (const sx of [-1, 1]) {
        k.cyl(tire, cx + sx * 0.94, cy + 0.36, cz + sz * (length / 2 - 0.82), 0.36, 0.36, 0.26, { rz: Math.PI / 2, seg: 18 });
        k.cyl(m.chrome, cx + sx * 1.02, cy + 0.36, cz + sz * (length / 2 - 0.82), 0.2, 0.2, 0.1, { rz: Math.PI / 2, seg: 14, cast: false });
        k.cyl(m.iron, cx + sx * 1.07, cy + 0.36, cz + sz * (length / 2 - 0.82), 0.09, 0.09, 0.05, { rz: Math.PI / 2, seg: 10, cast: false });
      }
    }
  };
  buildCar(-8, 2.02, -2.2, carPaint, 4.3);

  // ── Bay two parked car (collider 8.6,-5.6 2.6x5.4 h1.5) ───────────────────
  const coral = k.pbr('bay2CarPaint', 'carPaint', { color: 0xe25c4a, roughness: 0.3, metalness: 0.15, envMapIntensity: 1.15 });
  buildCar(8.6, 0.02, -5.6, coral, 4.55);

  // ── Service desk (collider -13.2,-9.6 4.2x1.4) ────────────────────────────
  k.box(m.steel, -13.2, 0, -9.6, 4.2, 0.96, 1.4);
  k.box(teal, -13.2, 0.06, -8.88, 4.22, 0.78, 0.06, { cast: false });
  k.box(yellow, -13.2, 0.86, -8.87, 4.24, 0.06, 0.07, { cast: false });
  k.box(m.wood, -13.2, 0.96, -9.6, 4.36, 0.1, 1.62);
  k.box(m.dark, -13.2, 0.02, -8.86, 4.2, 0.1, 0.08, { cast: false });
  // Signage panel on the front + reception clutter.
  k.sign(
    signTexture('garage-desk', 'SERVICE DESK', { bg: '#28383a', fg: '#f2b233', border: '#e9eef0', font: "'Arial Black', Impact, sans-serif", sub: 'CHECK-IN · KEYS · INVOICES' }),
    -13.2, 0.48, -8.83, 2.6, 0.52, { glow: 0.35 },
  );
  k.box(m.dark, -14.3, 1.06, -9.72, 0.68, 0.38, 0.08, { rx: -0.22, cast: false });
  const posMat = k.textured('garage-pos', screenTexture('garage-pos', 'terminal', ['#0b1418', '#57e6c8', '#f2b233']), { roughness: 0.35 });
  k.plane(posMat, -14.3, 1.27, -9.66, 0.56, 0.3, { rx: -0.22 });
  k.box(m.dark, -14.3, 1.06, -9.82, 0.5, 0.04, 0.34, { cast: false });
  k.sph(m.chrome, -12.4, 1.1, -9.5, 0.09, { sy: 0.7 });
  k.cyl(m.chrome, -12.4, 1.06, -9.5, 0.12, 0.13, 0.025, { cast: false });
  k.box(kraft, -11.7, 1.06, -9.62, 0.5, 0.06, 0.68, { ry: 0.14, cast: false });
  k.box(m.white, -11.7, 1.12, -9.62, 0.44, 0.025, 0.6, { ry: 0.14, cast: false });
  k.box(m.dark, -12.4, 1.06, -9.95, 0.34, 0.12, 0.24, { cast: false });
  // Back wall behind the manager: key board, service sign, oil can shelf.
  k.box(m.woodDark, -13.2, 1.5, -halfD + 0.06, 3.4, 1.4, 0.1, { cast: false });
  for (let i = 0; i < 10; i += 1) {
    const x = -14.6 + i * 0.31;
    k.sph(m.chrome, x, 2.62, -halfD + 0.14, 0.03, { cast: false });
    k.box(i % 2 ? m.brass : m.chrome, x, 2.2, -halfD + 0.13, 0.05, 0.3, 0.03, { cast: false });
  }
  k.sign(
    signTexture('garage-back-desk', 'VICE COAST MOTOR WORKS', { bg: '#28383a', fg: '#f2b233', border: '#e9eef0', font: "'Arial Black', Impact, sans-serif", sub: 'SERVICE · REPAIR · DETAIL' }),
    -13.2, 3.7, -halfD + 0.07, 4.5, 1.1, { glow: 0.5, frameMat: m.steel },
  );
  k.box(m.steel, -13.2, 0.02, -halfD + 0.2, 3.6, 1.2, 0.4);
  k.box(m.wood, -13.2, 1.22, -halfD + 0.2, 3.7, 0.07, 0.46, { cast: false });
  for (let i = 0; i < 5; i += 1) {
    k.cyl(i % 2 ? teal : yellow, -14.5 + i * 0.65, 1.29, -halfD + 0.2, 0.1, 0.1, 0.24, { seg: 14, cast: false });
    k.cyl(m.dark, -14.5 + i * 0.65, 1.53, -halfD + 0.2, 0.04, 0.05, 0.08, { seg: 10, cast: false });
  }

  // ── Tool chest (collider -12.8,-2.0 2.4x1.2) ──────────────────────────────
  k.box(chestRed, -12.8, 0.08, -2.0, 2.4, 1.04, 1.16);
  k.box(m.dark, -12.8, 0.08, -2.0, 2.46, 0.06, 1.2, { cast: false });
  k.box(m.chrome, -12.8, 1.12, -2.0, 2.44, 0.06, 1.2);
  for (let i = 0; i < 5; i += 1) {
    k.box(chestRed, -12.8, 0.2 + i * 0.19, -1.41, 2.2, 0.16, 0.04, { cast: false });
    k.box(m.chrome, -12.8, 0.28 + i * 0.19, -1.38, 1.1, 0.025, 0.03, { cast: false });
  }
  k.box(m.dark, -12.8, 0.02, -2.0, 2.2, 0.08, 1.0, { cast: false });
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    k.cyl(tire, -12.8 + sx * 0.95, 0.08, -2.0 + sz * 0.42, 0.08, 0.08, 0.07, { rz: Math.PI / 2, seg: 12, cast: false });
  }
  k.box(m.chrome, -13.4, 1.18, -2.1, 0.52, 0.03, 0.14, { cast: false });
  k.box(yellow, -12.2, 1.18, -1.95, 0.34, 0.1, 0.2, { cast: false });
  k.box(m.dark, -12.0, 1.18, -2.25, 0.3, 0.08, 0.3, { cast: false });

  // ── Tire rack (collider 15.9,3.4 1.6x6.8 h2.4) ────────────────────────────
  for (const x of [15.25, 16.55]) for (const z of [0.2, 6.6]) k.box(m.steel, x, 0, z, 0.1, 2.4, 0.1);
  for (const y of [0.04, 0.86, 1.62]) k.box(m.steel, 15.9, y, 3.4, 1.4, 0.07, 6.6, { cast: y > 0.1 });
  for (let i = 0; i < 6; i += 1) {
    const z = 0.72 + i * 1.07;
    for (let row = 0; row < 3; row += 1) {
      if (row === 2 && i % 3 === 1) continue;
      k.torus(m.rubber, 15.9, 0.26 + row * 0.76, z, 0.34, 0.155, { rx: Math.PI / 2, seg: 18, tubeSeg: 8 });
      k.cyl(m.chrome, 15.9, 0.26 + row * 0.76, z, 0.2, 0.2, 0.1, { seg: 14, cast: false });
    }
  }
  // Loose tires + alloy display on the back wall.
  k.torus(m.rubber, 14.6, 0.36, -2.0, 0.36, 0.16, { ry: 0.3, seg: 18 });
  k.torus(m.rubber, 13.9, 0.36, -2.4, 0.36, 0.16, { ry: 0.6, seg: 18 });
  for (let i = 0; i < 3; i += 1) {
    const az = -10.0 - i * 1.55;
    k.torus(m.chrome, 11.2 + i * 1.4, 3.05, -halfD + 0.09, 0.46, 0.075, { cast: false });
    for (let s = 0; s < 5; s += 1) {
      const a = (s / 5) * Math.PI * 2 + i * 0.3;
      k.box(m.steel, 11.2 + i * 1.4 + Math.cos(a) * 0.2, 3.05 + Math.sin(a) * 0.2, -halfD + 0.1, 0.36, 0.07, 0.05, { rz: a, cast: false });
    }
    void az;
  }

  // ── Workbench (collider -15.9,3.2 1.6x6.8) ────────────────────────────────
  k.box(m.dark, -15.95, 0.06, 3.2, 1.5, 0.86, 6.8);
  k.box(m.wood, -15.92, 0.92, 3.2, 1.68, 0.12, 6.92);
  for (let i = 0; i < 5; i += 1) {
    for (const dy of [0.2, 0.5]) {
      k.box(m.steel, -15.18, dy, 0.5 + i * 1.36, 0.04, 0.24, 1.24, { cast: false });
      k.box(m.chrome, -15.15, dy + 0.1, 0.5 + i * 1.36, 0.03, 0.025, 0.6, { cast: false });
    }
  }
  // Pegboard + tool silhouettes above the bench.
  k.box(kraft, -halfW + 0.08, 1.3, 3.2, 0.06, 1.5, 6.6, { cast: false });
  const toolMats = [m.chrome, chestRed, yellow, m.dark];
  for (let i = 0; i < 12; i += 1) {
    const z = 0.35 + i * 0.52;
    const h = 0.42 + (i % 3) * 0.18;
    k.box(toolMats[i % 4], -halfW + 0.13, 2.35 - h, z, 0.045, h, 0.1 + (i % 2) * 0.06, { cast: false });
    k.box(toolMats[(i + 1) % 4], -halfW + 0.13, 2.35 - h, z + 0.03, 0.05, 0.11, 0.24, { cast: false });
  }
  k.box(m.steel, -halfW + 0.26, 1.95, 3.2, 0.3, 0.05, 6.2, { cast: false });
  for (const z of [0.6, 1.8]) {
    k.cyl(m.chrome, -halfW + 0.3, 2.0, z, 0.08, 0.1, 0.22, { seg: 12, cast: false });
    k.cyl(m.dark, -halfW + 0.3, 2.22, z, 0.04, 0.06, 0.1, { seg: 10, cast: false });
  }
  // Bench vise + grinder + toolbox.
  k.box(m.steel, -15.3, 1.04, 0.45, 0.34, 0.2, 0.4);
  k.box(m.chrome, -15.05, 1.14, 0.45, 0.16, 0.2, 0.3, { cast: false });
  k.cyl(m.chrome, -15.2, 1.16, 0.75, 0.025, 0.025, 0.5, { rx: Math.PI / 2, cast: false });
  k.box(m.teal ?? teal, -15.4, 1.04, 5.2, 0.46, 0.26, 0.36);
  k.cyl(m.chrome, -15.3, 1.2, 4.7, 0.16, 0.16, 0.08, { rz: Math.PI / 2, seg: 16 });
  k.box(chestRed, -15.5, 1.04, 3.2, 0.44, 0.24, 0.9);
  k.box(m.chrome, -15.27, 1.18, 3.2, 0.03, 0.04, 0.3, { cast: false });
  for (let i = 0; i < 3; i += 1) k.cyl(m.steel, -15.4, 1.04, 1.6 + i * 0.26, 0.1, 0.1, 0.16, { seg: 14, cast: false });

  // ── Parts shelves on the back wall (collider -8.5,-12.0 4.6x1.1) ──────────
  for (const x of [-10.7, -6.3]) for (const z of [-12.55, -11.55]) k.box(m.steel, x, 0, z, 0.1, 2.2, 0.1);
  for (const y of [0.08, 0.62, 1.16, 1.7]) k.box(m.steel, -8.5, y, -12.05, 4.5, 0.06, 1.04, { cast: y > 0.1 });
  const partMats = [kraft, teal, yellow, chestRed, m.white];
  for (let row = 0; row < 4; row += 1) {
    for (let i = 0; i < 5; i += 1) {
      const x = -10.3 + i * 0.9;
      const y = 0.14 + row * 0.54;
      if ((row + i) % 3 === 0) {
        k.box(partMats[(row + i) % 5], x, y, -12.05, 0.56, 0.36 + (i % 2) * 0.08, 0.7, { cast: false });
        k.box(m.white, x, y + 0.2, -11.69, 0.26, 0.1, 0.02, { cast: false });
      } else if ((row + i) % 3 === 1) {
        k.box(partMats[(row + 1 + i) % 5], x, y, -12.05, 0.44, 0.3, 0.56, { cast: false });
        k.box(partMats[(row + i) % 5], x, y + 0.3, -12.05, 0.46, 0.06, 0.58, { cast: false });
      } else {
        k.torus(m.chrome, x, y + 0.14, -11.95, 0.14, 0.045, { rx: Math.PI / 2, seg: 16, tubeSeg: 6 });
        k.torus(m.iron, x + 0.22, y + 0.14, -11.95, 0.13, 0.04, { rx: Math.PI / 2, seg: 16, tubeSeg: 6 });
      }
    }
  }
  k.sign(
    signTexture('garage-main', 'VICE COAST MOTOR WORKS', { bg: '#28383a', fg: '#f2b233', border: '#e9eef0', font: "'Arial Black', Impact, sans-serif", sub: 'SALES · SERVICE · PARTS' }),
    -8.5, 4.35, -halfD + 0.07, 6.8, 1.7, { glow: 0.45, frameMat: m.steel },
  );

  // ── Oil drums (collider 13.8,-10.2 3.0x2.2) ───────────────────────────────
  const drumMats = [teal, chestRed, yellow, m.dark];
  const drums = [[12.75, -10.78], [13.78, -10.78], [14.82, -10.78], [13.25, -9.7]];
  drums.forEach(([dx, dz], i) => {
    k.cyl(drumMats[i], dx, 0, dz, 0.43, 0.43, 1.06, { seg: 20 });
    k.cyl(m.dark, dx, 1.06, dz, 0.44, 0.44, 0.04, { seg: 20, cast: false });
    k.torus(drumMats[i], dx, 0.34, dz, 0.44, 0.025, { rx: Math.PI / 2, cast: false });
    k.torus(drumMats[i], dx, 0.72, dz, 0.44, 0.025, { rx: Math.PI / 2, cast: false });
    k.cyl(m.chrome, dx, 1.1, dz, 0.06, 0.07, 0.06, { seg: 12, cast: false });
  });
  k.box(m.iron, 13.7, 0, -10.25, 3.1, 0.06, 2.3, { cast: false });
  k.cyl(m.chestRed ?? chestRed, 14.82, 1.1, -10.4, 0.05, 0.05, 0.24, { cast: false });

  // ── Waiting bench (collider 5.4,8.4 3.2x0.9) ──────────────────────────────
  k.box(m.chrome, 5.4, 0.12, 8.4, 3.1, 0.08, 0.12, { cast: false });
  for (const x of [3.95, 5.4, 6.85]) {
    k.box(m.chrome, x, 0, 8.4, 0.08, 0.14, 0.8);
    k.box(teal, x, 0.3, 8.36, 0.92, 0.14, 0.84);
    k.box(teal, x, 0.5, 8.78, 0.92, 0.46, 0.1, { rx: -0.12 });
    k.box(m.chrome, x, 0.02, 8.04, 0.06, 0.46, 0.06, { cast: false });
    k.box(m.chrome, x, 0.02, 8.76, 0.06, 0.46, 0.06, { cast: false });
  }
  k.box(m.chrome, 5.4, 0.44, 8.8, 3.0, 0.05, 0.06, { cast: false });

  // ── Front header sign, wall posters & door mat ────────────────────────────
  k.sign(
    signTexture('garage-header', 'VICE COAST MOTOR WORKS', { bg: '#28383a', fg: '#f2b233', border: '#e9eef0', font: "'Arial Black', Impact, sans-serif", sub: 'BAY 01 · BAY 02 · FULL SERVICE' }),
    0, 4.45, halfD - 0.05, 5.0, 1.35, { ry: Math.PI, glow: 0.45, frameMat: m.steel },
  );
  k.sign(posterTexture('garage', 'v8-blueprint'), -halfW + 0.05, 2.9, 9.4, 1.25, 1.75, { ry: Math.PI / 2, glow: 0.25, frameMat: m.steel });
  k.sign(posterTexture('garage', 'torque-spec'), halfW - 0.05, 2.75, 9.4, 1.25, 1.75, { ry: -Math.PI / 2, glow: 0.25, frameMat: m.steel });
  k.sign(
    signTexture('garage-rates', 'DIAGNOSTICS · TIRES · DETAIL', { bg: '#28383a', fg: '#e9eef0', border: '#f2b233', font: "'Trebuchet MS', sans-serif", sub: 'SHOP RATE $85/HR · ALL MAKES' }),
    halfW - 0.05, 4.65, 5.0, 3.4, 0.85, { ry: -Math.PI / 2, glow: 0.35, frameMat: m.steel },
  );
  k.box(m.rubber, 0, 0.012, 10.9, 2.6, 0.02, 1.8, { cast: false });
  // Floor creeper + drip pan in the center.
  k.box(m.dark, 1.6, 0.06, 4.2, 1.05, 0.05, 0.44, { ry: 0.4 });
  k.box(chestRed, 1.6, 0.11, 4.2, 0.9, 0.03, 0.34, { ry: 0.4, cast: false });

  // ── LOD detail zones ──────────────────────────────────────────────────────
  k.use(k.zone('bay1'));
  k.cyl(m.steel, -6.5, 0.02, 0.2, 0.17, 0.17, 0.22, { seg: 14, cast: false });
  k.cyl(m.chrome, -6.15, 0.07, 0.05, 0.05, 0.05, 0.07, { rz: Math.PI / 2, cast: false });
  k.use(k.zone('bay2'));
  k.box(chestRed, 7.0, 0.02, -7.6, 0.5, 0.26, 0.36, { cast: false });
  k.use(k.zone('serviceDesk'));
  k.box(m.white, -11.2, 1.06, -9.4, 0.3, 0.04, 0.4, { ry: -0.2, cast: false });
  k.use(k.zone('tireRack'));
  k.box(kraft, 15.9, 1.7, 5.9, 0.7, 0.32, 0.5, { cast: false });
  k.use(k.zone('workbench'));
  for (let i = 0; i < 4; i += 1) k.cyl(m.chrome, -15.4, 1.04, 2.4 + i * 0.28, 0.035, 0.035, 0.16, { seg: 8, cast: false });
  k.use(k.zone('center'));
  k.box(yellow, 3.4, 0.02, 2.2, 0.5, 0.28, 0.34, { ry: 0.2, cast: false });
  k.cyl(m.dark, 3.4, 0.3, 2.2, 0.17, 0.2, 0.05, { seg: 14, cast: false });
  k.use(k.zone('entry'));
  k.sign(
    signTexture('garage-speed', 'CAUTION · VEHICLES MOVING', { bg: '#f2b233', fg: '#1c2326', border: '#1c2326', font: "'Arial Black', Impact, sans-serif" }),
    -3.2, 1.35, 9.72, 1.5, 0.42, { glow: 0.25, frameMat: m.steel },
  );
  k.cyl(m.steel, -3.2, 0, 9.72, 0.04, 0.05, 1.2, { cast: false });
  k.use(k.group);
}
