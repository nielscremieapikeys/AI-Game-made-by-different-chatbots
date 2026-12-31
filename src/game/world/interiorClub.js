// Graphics Module 9 — Neon Club (after-dark dance hall, DJ stage, bar, VIP).
import { posterTexture, signTexture, patternTexture, screenTexture } from './interiorCanvas.js';

export function furnishClub(k, venue) {
  const m = k.mats;
  const W = venue.room.width;
  const D = venue.room.depth;
  const H = venue.room.height;
  const halfD = D / 2;
  const halfW = W / 2;
  k.use(k.group);
  const cyan = k.glowMat(k.theme.accent, 1.35);
  const pink = k.glowMat(k.theme.glow, 1.4);
  const violet = k.glowMat(0x8a5cff, 1.15);
  const amber = k.glowMat(0xffc56b, 0.9);
  const bigSide = (W - 3.4) / 2;

  // ── Ceiling rig: cove strips, neon tubes, mirror ball, truss ───────────────
  for (const side of [-1, 1]) {
    k.box(pink, side * (W / 2 - 0.5), H - 0.12, 0, 0.12, 0.08, D - 3.2, { cast: false });
    k.box(cyan, 0, H - 0.12, side * (D / 2 - 0.5), W - 3.2, 0.08, 0.12, { cast: false });
  }
  const tubes = [
    [-5.6, cyan],
    [2.0, pink],
    [8.0, violet],
  ];
  for (const [z, mat] of tubes) {
    k.cyl(mat, 0, H - 0.42, z, 0.055, 0.055, W - 9, { rz: Math.PI / 2, cast: false });
    for (const x of [-10, -3, 4, 11]) k.cyl(m.dark, x, H - 0.36, z, 0.02, 0.02, 0.34, { cast: false });
  }
  // Lighting truss above the dance floor with moving-head cans.
  k.box(m.iron, -5, H - 0.95, -4.2, 13, 0.12, 0.16, { cast: false });
  k.box(m.iron, -5, H - 0.95, 4.2, 13, 0.12, 0.16, { cast: false });
  for (const x of [-11.2, -5, 1.2]) k.box(m.iron, x, H - 0.95, 0, 0.14, 0.12, 8.5, { cast: false });
  for (const [hx, hz] of [[-11.2, -4.2], [1.2, -4.2], [-11.2, 4.2], [1.2, 4.2]]) {
    k.cyl(m.iron, hx, H - 0.95, hz, 0.022, 0.022, 0.95, { cast: false });
  }
  for (let i = 0; i < 5; i += 1) {
    const x = -9.5 + i * 2.25;
    for (const z of [-4.2, 4.2]) {
      k.cyl(m.dark, x, H - 1.28, z, 0.15, 0.12, 0.3, { cast: false });
      k.cyl(i % 2 ? pink : cyan, x, H - 1.31, z, 0.12, 0.12, 0.04, { cast: false });
    }
  }
  // Mirror ball over the dance floor.
  k.cyl(m.iron, 0, H - 0.62, 1.0, 0.025, 0.025, 0.62, { cast: false });
  k.sph(k.pbr('ball', 'chrome', { roughness: 0.03 }), 0, H - 1.1, 1.0, 0.52, { cast: false });
  k.torus(cyan, 0, H - 1.1, 1.0, 0.62, 0.025, { rx: Math.PI / 2, cast: false });

  // ── DJ stage (collider -5,-10.6 14 x 4.6, h 0.5) ──────────────────────────
  k.box(m.dark, -5, 0, -10.6, 14, 0.46, 4.6);
  const stageTop = k.textured('club-stage', patternTexture('club-stage', 'stage-wood', ['#221737', '#43305f']), { roughness: 0.6 });
  k.plane(stageTop, -5, 0.475, -10.6, 13.9, 4.5, { rx: -Math.PI / 2 });
  k.box(cyan, -5, 0.33, -8.28, 13.8, 0.08, 0.06, { cast: false });
  k.box(pink, -5, 0.02, -8.25, 13.8, 0.05, 0.05, { cast: false });
  // Step riser tucked into the stage footprint.
  k.box(m.dark, 1.45, 0, -8.52, 1.0, 0.24, 0.4);
  k.box(cyan, 1.45, 0.24, -8.52, 1.0, 0.03, 0.4, { cast: false });
  // LED wall behind the DJ booth.
  const ledMat = k.textured('club-led', patternTexture('club-led', 'neon-floor', ['#0d0820', '#ff43b6', '#2ee6ff']), {
    roughness: 0.4,
    emissive: 0xffffff,
    emissiveMap: patternTexture('club-led', 'neon-floor', ['#0d0820', '#ff43b6', '#2ee6ff']),
    emissiveIntensity: 0.85,
  });
  k.plane(ledMat, -5, 2.75, -halfD + 0.06, 12.6, 3.5, { receive: false });
  k.box(m.iron, -5, 0.9, -halfD + 0.1, 13.0, 0.14, 0.16, { cast: false });
  k.box(m.iron, -5, 4.45, -halfD + 0.1, 13.0, 0.14, 0.16, { cast: false });
  for (const x of [-11.3, -5, 1.3]) {
    k.box(m.iron, x, 0.95, -halfD + 0.1, 0.18, 3.5, 0.16, { cast: false });
  }
  // DJ booth deck.
  k.box(m.dark, -5, 0.46, -10.25, 4.8, 1.04, 0.86);
  const eqMat = k.textured('club-eq', screenTexture('club-eq', 'arcade', ['#0d0820', '#2ee6ff', '#ff43b6']), {
    roughness: 0.35,
    emissive: 0xffffff,
    emissiveMap: screenTexture('club-eq', 'arcade', ['#0d0820', '#2ee6ff', '#ff43b6']),
    emissiveIntensity: 0.75,
  });
  k.plane(eqMat, -5, 0.98, -9.81, 4.2, 0.62, { receive: false });
  // Decks + mixer on top of the booth (top at 1.5 above floor => 2.0 above stage).
  for (const [dx, wheel] of [[-6.0, cyan], [-4.0, pink]]) {
    k.box(m.black, dx, 1.5, -10.2, 0.72, 0.1, 0.56);
    k.cyl(m.steel, dx, 1.61, -10.2, 0.22, 0.22, 0.05, { seg: 20 });
    k.torus(wheel, dx, 1.64, -10.2, 0.16, 0.025, { rx: Math.PI / 2, cast: false });
    for (const s of [-1, 1]) k.box(m.steel, dx + s * 0.26, 1.6, -10.02, 0.07, 0.03, 0.08, { cast: false });
  }
  k.box(m.black, -5, 1.5, -10.2, 0.66, 0.11, 0.56);
  for (let i = 0; i < 4; i += 1) {
    k.box(i % 2 ? amber : cyan, -5.21 + i * 0.14, 1.61, -10.26, 0.06, 0.025, 0.06, { cast: false });
  }
  k.box(pink, -5.5, 1.61, -10.08, 0.34, 0.02, 0.05, { cast: false });
  k.box(cyan, -4.5, 1.61, -10.08, 0.34, 0.02, 0.05, { cast: false });

  // ── Dance floor: emissive neon grid + edge light strips ───────────────────
  const floorTex = patternTexture('club-floor', 'neon-floor', ['#130d25', '#ff43b6', '#2ee6ff']);
  const floorMat = k.textured('club-floor', floorTex, {
    roughness: 0.28,
    emissive: 0xffffff,
    emissiveMap: floorTex,
    emissiveIntensity: 0.55,
  });
  k.plane(floorMat, -5, 0.012, -1.2, 11.4, 10.2, { rx: -Math.PI / 2 });
  for (const [x, z, w, d, mat] of [
    [-5, -6.35, 11.5, 0.07, cyan],
    [-5, 3.95, 11.5, 0.07, pink],
    [-10.75, -1.2, 0.07, 10.3, pink],
    [0.75, -1.2, 0.07, 10.3, cyan],
  ]) {
    k.box(mat, x, 0.006, z, w, 0.025, d, { cast: false });
  }

  // ── Bar (colliders 12,-2 1.7x10.8 and 16.9,-2 1.4x11.2) ───────────────────
  k.box(m.woodDark, 12, 0, -2, 1.7, 1.02, 10.8);
  k.box(m.marble, 12, 1.02, -2, 2.05, 0.11, 11.25);
  k.box(m.trimMatte, 11.16, 0, -2, 0.08, 0.16, 10.8, { cast: false });
  k.box(pink, 11.1, 0.19, -2, 0.05, 0.06, 10.6, { cast: false });
  for (let i = 0; i < 13; i += 1) {
    k.box(m.steel, 11.13, 0.3, -7.0 + i * 0.84, 0.05, 0.66, 0.07, { cast: false });
  }
  k.cyl(m.chrome, 10.9, 0.2, -2, 0.035, 0.035, 10.7, { rx: Math.PI / 2, cast: false });
  for (const z of [-6.8, -3.4, 0.2, 3.0]) k.cyl(m.steel, 10.9, 0.2, z, 0.03, 0.03, 0.46, { rz: Math.PI / 2, cast: false });
  // Bar mats + taps + glassware + shaker.
  for (const z of [-5.9, -3.6, -0.9, 1.4]) k.box(m.rubber, 11.55, 1.13, z, 0.5, 0.025, 1.2, { cast: false });
  for (const z of [-4.9, -4.6, -4.3]) {
    k.cyl(m.chrome, 12.35, 1.13, z, 0.035, 0.045, 0.44, { cast: false });
    k.box(m.dark, 12.3, 1.55, z, 0.08, 0.05, 0.2, { cast: false });
  }
  k.cyl(m.chrome, 12.25, 1.13, 1.9, 0.05, 0.065, 0.16, { cast: false });
  k.cyl(m.chrome, 12.25, 1.29, 1.9, 0.04, 0.05, 0.1, { cast: false });
  for (let i = 0; i < 5; i += 1) {
    k.cyl(k.glass, 11.45 + (i % 2) * 0.22, 1.13, -1.9 + i * 0.17, 0.05, 0.04, 0.19, { cast: false });
  }
  // Back bar + bottle shelves (collider 16.9,-2 1.4x11.2).
  k.box(m.woodDark, 16.85, 0, -2, 1.3, 1.0, 11.0);
  k.box(m.marble, 16.85, 1.0, -2, 1.42, 0.08, 11.2);
  k.box(m.mirror, halfW - 0.04, 1.15, -2, 0.04, 1.95, 10.6, { cast: false });
  const bottleMats = [pink, cyan, amber, violet];
  for (let shelf = 0; shelf < 3; shelf += 1) {
    const y = 1.24 + shelf * 0.52;
    k.box(m.dark, halfW - 0.22, y - 0.04, -2, 0.4, 0.05, 10.8, { cast: false });
    k.box(cyan, halfW - 0.045, y - 0.03, -2, 0.03, 0.03, 10.6, { cast: false });
    for (let i = 0; i < 11; i += 1) {
      const z = -6.9 + i * 0.98 + (shelf % 2) * 0.2;
      const mat = bottleMats[(i + shelf * 2) % bottleMats.length];
      k.cyl(mat, halfW - 0.28, y, z, 0.03, 0.058, 0.3, { seg: 10, cast: false });
      k.cyl(mat, halfW - 0.28, y + 0.3, z, 0.018, 0.026, 0.09, { seg: 8, cast: false });
    }
  }
  // Bar stools (colliders at x=10.3, z = -6.4, -4.9, 1.1, 2.6).
  for (const z of [-6.4, -4.9, 1.1, 2.6]) {
    k.cyl(m.chrome, 10.3, 0, z, 0.26, 0.3, 0.04, { seg: 18 });
    k.cyl(m.chrome, 10.3, 0.04, z, 0.045, 0.055, 0.68, { seg: 12 });
    k.torus(m.chrome, 10.3, 0.3, z, 0.18, 0.02, { rx: Math.PI / 2, cast: false });
    k.cyl(m.accentSoft, 10.3, 0.72, z, 0.29, 0.25, 0.11, { seg: 18 });
    k.cyl(pink, 10.3, 0.7, z, 0.27, 0.27, 0.025, { seg: 18, cast: false });
  }
  // Pendant lamps over the bar.
  for (const z of [-6.4, -2, 2.4]) {
    k.cyl(m.iron, 12, H, z, 0.02, 0.02, 1.7, { cast: false });
    k.cyl(m.dark, 12, 4.1, z, 0.12, 0.34, 0.28, { seg: 18, cast: false });
    k.sph(amber, 12, 4.02, z, 0.1, { cast: false });
  }

  // ── VIP lounge (colliders vip-sofa 13.4,10.1 6x2.2 and vip-table 13,8.3 2.2x1.1) ──
  k.box(m.fabricDark, 13.4, 0, 10.1, 6.0, 0.46, 2.2);
  k.box(m.fabric, 13.4, 0.46, 10.1, 6.0, 0.08, 2.12, { cast: false });
  k.box(m.fabricDark, 13.4, 0.46, 11.12, 6.0, 0.82, 0.34);
  for (let i = 0; i < 4; i += 1) {
    const cx = 11.05 + i * 1.56;
    k.box(m.accentSoft, cx, 0.54, 10.04, 1.3, 0.12, 1.82, { cast: false });
    k.box(m.accentSoft, cx, 0.62, 10.94, 1.32, 0.6, 0.16, { rz: 0 });
    k.box(pink, cx, 1.22, 10.95, 1.2, 0.025, 0.04, { cast: false });
  }
  for (const side of [-1, 1]) {
    k.box(m.fabricDark, 13.4 + side * 3.0, 0.1, 10.05, 0.34, 0.86, 2.2);
    k.box(m.accentSoft, 13.4 + side * 3.0, 0.96, 10.05, 0.38, 0.07, 2.22, { cast: false });
    k.sph(k.brass, 13.4 + side * 3.0, 1.08, 11.0, 0.09, { cast: false });
  }
  // VIP table + champagne service.
  k.box(m.marble, 13, 0.64, 8.3, 2.2, 0.07, 1.1);
  k.box(k.glowMat(k.theme.glow, 0.9), 13, 0.6, 8.3, 2.24, 0.03, 1.14, { cast: false });
  k.box(m.chrome, 13, 0.06, 8.3, 0.36, 0.56, 0.36);
  k.box(m.chrome, 13, 0, 8.3, 1.2, 0.07, 0.62);
  k.cyl(m.chrome, 13.5, 0.71, 8.3, 0.17, 0.13, 0.26, { seg: 18 });
  k.cyl(k.glowMat(0x9fe8ff, 0.7), 13.5, 0.92, 8.3, 0.06, 0.08, 0.22, { seg: 12, cast: false });
  k.cyl(m.chrome, 13.5, 1.12, 8.3, 0.03, 0.05, 0.18, { seg: 10, cast: false });
  for (const [gx, gz] of [[12.45, 8.1], [12.7, 8.55]]) {
    k.cyl(k.glass, gx, 0.71, gz, 0.055, 0.035, 0.04, { cast: false });
    k.cyl(k.glass, gx, 0.75, gz, 0.03, 0.05, 0.22, { cast: false });
  }
  // VIP rope posts.
  for (const [px, pz] of [[9.6, 7.3], [9.6, 11.2]]) {
    k.cyl(m.chrome, px, 0, pz, 0.16, 0.18, 0.05, { seg: 16 });
    k.cyl(m.chrome, px, 0.05, pz, 0.04, 0.04, 0.92, { seg: 12 });
    k.sph(m.brass, px, 1.0, pz, 0.07);
  }
  k.cyl(m.accentSoft, 9.6, 0.82, 9.25, 0.035, 0.035, 3.85, { rx: Math.PI / 2, cast: false });
  k.sign(
    signTexture('club-vip', 'V I P', { bg: '#120a22', fg: '#ffd7ef', glow: '#ff43b6', border: '#ff43b6', font: "Georgia, serif", sub: 'BOTTLE SERVICE' }),
    13.4, 4.35, halfD - 0.06, 3.4, 0.92, { ry: Math.PI, glow: 1.1, frameMat: m.iron },
  );

  // ── West banquettes (colliders -16.3/-14 at z=-3 and z=3.2) ───────────────
  const booth = (z, pendant) => {
    k.box(m.fabricDark, -16.65, 0, z, 2.2, 0.44, 4.2);
    k.box(m.fabric, -16.45, 0.44, z, 1.9, 0.09, 4.14, { cast: false });
    k.box(m.fabricDark, -17.72, 0.44, z, 0.28, 0.98, 4.2);
    for (let i = 0; i < 4; i += 1) {
      k.box(m.accentSoft, -17.56, 0.55, z - 1.5 + i * 1.0, 0.12, 0.78, 0.86);
    }
    k.box(pink, -17.54, 1.45, z, 0.04, 0.04, 4.0, { cast: false });
    // Table with chrome pedestal + candle.
    k.box(m.marble, -14, 0.72, z, 1.6, 0.06, 2.0);
    k.box(m.chrome, -14, 0.07, z, 0.24, 0.65, 0.24);
    k.box(m.chrome, -14, 0, z, 0.9, 0.07, 1.1);
    k.cyl(m.glass, -14, 0.78, z, 0.06, 0.075, 0.14, { cast: false });
    k.sph(pendant, -14, 0.95, z, 0.05, { cast: false });
    // Two cocktail glasses.
    for (const [gx, gz] of [[-13.5, z - 0.55], [-14.4, z + 0.5]]) {
      k.cyl(m.glass, gx, 0.78, gz, 0.05, 0.03, 0.03, { cast: false });
      k.cyl(m.glass, gx, 0.81, gz, 0.035, 0.055, 0.16, { cast: false });
    }
    // Pendant lamp.
    k.cyl(m.iron, -14, H, z, 0.018, 0.018, 2.3, { cast: false });
    k.cone(m.dark, -14, 3.55, z, 0.32, 0.28, { cast: false });
    k.sph(pendant, -14, 3.5, z, 0.11, { cast: false });
  };
  booth(-3, cyan);
  booth(3.2, pink);
  // Boston-style speaker stacks (colliders -12.3/-7.5 and 2.1,-7.5 1.2x1.2 h2.4).
  for (const x of [-12.3, 2.1]) {
    k.box(m.black, x, 0, -7.5, 1.2, 2.4, 1.2);
    for (const [cy, r] of [[0.55, 0.34], [1.35, 0.3], [2.05, 0.2]]) {
      k.cyl(m.dark, x, cy, -6.89, r, r, 0.05, { rx: Math.PI / 2, cast: false });
      k.torus(cy > 1.8 ? pink : cyan, x, cy, -6.86, r * 0.96, 0.025, { cast: false });
    }
    k.box(m.steel, x, 2.42, -7.5, 1.26, 0.05, 1.26, { cast: false });
  }

  // ── Front windows, wall neon art, entry runner ────────────────────────────
  [-11.4, -6.0, 6.0, 11.4].forEach((x, i) => {
    k.windowBay({ x, y: 2.85, z: halfD - 0.02, w: 4.3, h: 2.9, ry: Math.PI, variant: i, panes: 2, frameMat: m.iron, sillMat: m.iron });
  });
  const sideArt = [-7.0, 0, 7.0];
  sideArt.forEach((z, i) => {
    k.sign(posterTexture('club', ['bass', 'laser', 'midnight'][i]), -W / 2 + 0.03, 3.15, z, 1.3, 1.82, { ry: Math.PI / 2, glow: 0.35, frameMat: m.iron });
    k.box(i % 2 ? pink : cyan, -W / 2 + 0.06, 2.12, z, 0.04, 0.05, 1.5, { cast: false });
  });
  k.sign(
    signTexture('club-main', 'NEON CLUB', { bg: '#120a22', fg: '#d8fbff', glow: '#2ee6ff', border: '#ff43b6', font: "'Trebuchet MS', sans-serif", sub: 'DANCE · DRINKS · AFTER DARK' }),
    -14.2, 3.6, -halfD + 0.08, 4.4, 1.2, { glow: 0.95, frameMat: m.iron },
  );
  k.sign(
    signTexture('club-backbar', 'COCKTAILS', { bg: '#120a22', fg: '#ffe3c2', glow: '#ffc56b', border: '#ff43b6', font: "Georgia, serif" }),
    15.0, 4.55, -halfD + 0.08, 3.6, 0.9, { glow: 0.85, frameMat: m.iron },
  );
  k.torus(pink, 13.4, 4.35, -halfD + 0.15, 0.9, 0.05, { cast: false });
  k.torus(cyan, 15.0, 4.0, -halfD + 0.15, 0.6, 0.04, { cast: false });
  // Entry runner (door at +Z, z from 9 to 11.6).
  const runway = k.textured('club-runner', patternTexture('club-runner', 'runner', ['#120d22', '#ff43b6', '#2a1747', '#2ee6ff']), { roughness: 0.7 });
  k.plane(runway, 0, 0.011, 8.6, 3.0, 6.0, { rx: -Math.PI / 2 });
  for (const side of [-1, 1]) {
    const px = side * 2.42;
    k.box(m.iron, px, 0, halfD - 0.16, 0.42, 4.6, 0.32);
    k.box(side === -1 ? cyan : pink, px, 0.3, halfD - 0.33, 0.08, 3.9, 0.05, { cast: false });
    k.box(m.steel, px, 0, halfD - 0.16, 0.54, 0.14, 0.42, { cast: false });
    k.box(m.steel, px, 4.6, halfD - 0.16, 0.54, 0.14, 0.42, { cast: false });
  }
  k.box(m.velvet ?? m.carpet, 0, 0.006, 11.0, 2.9, 0.02, 1.3, { cast: false });

  // ── LOD detail zones ──────────────────────────────────────────────────────
  k.use(k.zone('dance'));
  for (const [x, z] of [[-8.4, -4.6], [-1.4, -4.6], [-8.4, 2.2], [-1.4, 2.2]]) {
    k.cyl(m.dark, x, 0.012, z, 0.26, 0.26, 0.02, { cast: false });
    k.cyl(cyan, x, 0.032, z, 0.1, 0.1, 0.01, { cast: false });
  }
  k.use(k.zone('stage'));
  k.box(m.black, -7.6, 0.5, -9.4, 0.5, 0.06, 0.34, { ry: 0.3, cast: false });
  k.cyl(m.glass, -7.4, 0.56, -9.35, 0.04, 0.03, 0.16, { cast: false });
  k.use(k.zone('bar'));
  k.box(m.steel, 11.7, 1.13, -2.0, 0.34, 0.03, 0.26, { cast: false });
  k.use(k.zone('vip'));
  k.cyl(m.glass, 13.3, 0.71, 8.2, 0.06, 0.045, 0.05, { cast: false });
  k.sph(amber, 14.0, 0.78, 8.65, 0.05, { cast: false });
  k.use(k.zone('westBooths'));
  k.box(m.accentSoft, -16.2, 0.52, -4.2, 0.4, 0.34, 0.4, { ry: 0.2, cast: false });
  k.box(m.accentSoft, -16.25, 0.52, 4.4, 0.4, 0.34, 0.4, { ry: -0.15, cast: false });
  k.use(k.zone('entry'));
  k.box(m.iron, -4.6, 0, 10.6, 1.1, 1.1, 0.6, { cast: true });
  k.sign(signTexture('club-coat', 'COAT CHECK', { bg: '#161026', fg: '#d8fbff', glow: '#2ee6ff', font: "'Trebuchet MS', sans-serif" }), -4.6, 1.55, 10.28, 1.3, 0.34, { glow: 0.8 });
  k.use(k.group);
}
