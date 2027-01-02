// Graphics Module 9 — Coral Arcade (cabinet rows, pinball, air hockey, claw machine,
// Neon Drift hero cabinet, prize counter + shelves, party table).
import { patternTexture, posterTexture, screenTexture, signTexture } from './interiorCanvas.js';

export function furnishArcade(k, venue) {
  const m = k.mats;
  const W = venue.room.width;
  const D = venue.room.depth;
  const H = venue.room.height;
  const halfW = W / 2;
  const halfD = D / 2;
  k.use(k.group);

  const pink = k.glowMat(0xff4fb0, 1.35);
  const cyan = k.glowMat(0x2ee6ff, 1.35);
  const violet = k.glowMat(0xb05cff, 1.3);
  const amber = k.glowMat(0xffc04d, 1.2);
  const green = k.glowMat(0x59ff8a, 1.2);
  const whiteGlow = k.glowMat(0xf4f2ff, 1.0);
  const coin = k.pbr('arcadeCoin', 'brushedSteel', { color: 0xd4d6ea, roughness: 0.32, metalness: 0.85 });
  const cabA = k.pbr('cabA', 'paintedMetal', { color: 0x2a2452, roughness: 0.4, metalness: 0.35 });
  const cabB = k.pbr('cabB', 'paintedMetal', { color: 0x3b2a70, roughness: 0.42, metalness: 0.32 });
  const cabC = k.pbr('cabC', 'paintedMetal', { color: 0x1c3a5e, roughness: 0.42, metalness: 0.34 });
  const cabD = k.pbr('cabD', 'paintedMetal', { color: 0x5a2358, roughness: 0.44, metalness: 0.3 });
  const shelfWood = k.pbr('arcadeShelf', 'wood', { color: 0x34285c, roughness: 0.6 });
  const airBase = k.pbr('airBase', 'paintedMetal', { color: 0x1f3f7a, roughness: 0.4, metalness: 0.38 });
  const clothPink = k.pbr('partyPink', 'fabric', { color: 0xe24a9a, roughness: 0.9 });
  const clothPinkDark = k.pbr('partyPinkDark', 'fabric', { color: 0xa92f74, roughness: 0.92 });
  const clothCyan = k.pbr('partyCyan', 'fabric', { color: 0x2fb6d9, roughness: 0.9 });
  const icing = k.pbr('cakeIcing', 'plastic', { color: 0xffe6f2, roughness: 0.5 });
  const plushMats = [
    k.pbr('plushPink', 'fabric', { color: 0xff86c8, roughness: 0.95 }),
    k.pbr('plushCyan', 'fabric', { color: 0x5be6ff, roughness: 0.95 }),
    k.pbr('plushYellow', 'fabric', { color: 0xffd45e, roughness: 0.95 }),
    k.pbr('plushMint', 'fabric', { color: 0x6ff0b4, roughness: 0.95 }),
    k.pbr('plushViolet', 'fabric', { color: 0xb98cff, roughness: 0.95 }),
    k.pbr('plushWhite', 'fabric', { color: 0xf4f0ff, roughness: 0.95 }),
  ];
  const balloonMats = [
    k.pbr('balloonPink', 'plastic', { color: 0xff5fae, roughness: 0.25 }),
    k.pbr('balloonCyan', 'plastic', { color: 0x3edcff, roughness: 0.25 }),
    k.pbr('balloonAmber', 'plastic', { color: 0xffc04d, roughness: 0.25 }),
  ];

  const screenMat = (key, mode, colors) => {
    const tex = screenTexture(key, mode, colors);
    return k.textured(`screen-${key}`, tex, { emissive: 0xffffff, emissiveMap: tex, emissiveIntensity: 0.95, roughness: 0.25 });
  };

  // ── Floor: neon walkway grid + entry runner ───────────────────────────────
  const gridTex = patternTexture('arcade-grid', 'neon-floor', ['#17143a', '#2b7bff', '#ff4fb0']);
  k.plane(
    k.textured('arcade-grid', gridTex, { roughness: 0.38, emissive: 0xffffff, emissiveMap: gridTex, emissiveIntensity: 0.42 }),
    0, 0.008, 1.0, 12.6, 17.4, { rx: -Math.PI / 2 },
  );
  const runnerTex = patternTexture('arcade-runner', 'runner', ['#241a52', '#2ee6ff', '#2a1c60']);
  k.plane(k.textured('arcade-runner', runnerTex, { roughness: 0.9 }), 0, 0.012, 10.2, 2.3, 3.4, { rx: -Math.PI / 2 });
  for (const s of [-1, 1]) k.box(cyan, s * 1.28, 0.006, 10.2, 0.05, 0.015, 3.2, { cast: false });

  // ── Ceiling: neon cove, trusses, center ring chandelier, entry beams ──────
  for (const s of [-1, 1]) {
    k.box(pink, s * (halfW - 0.42), H - 0.17, 0, 0.1, 0.1, D - 1.6, { cast: false });
    k.box(cyan, 0, H - 0.17, s * (halfD - 0.42), W - 1.6, 0.1, 0.1, { cast: false });
  }
  for (const z of [-7.2, -2.4, 2.4, 7.2]) {
    k.box(m.iron, 0, H - 0.36, z, W - 0.8, 0.16, 0.22, { cast: false });
    k.box(violet, 0, H - 0.4, z, 3.4, 0.05, 0.1, { cast: false });
  }
  for (const s of [-1, 1]) {
    k.box(m.iron, s * 1.15, H - 0.22, 0.2, 2.3, 0.07, 0.16, { cast: false });
    k.box(m.iron, 0, H - 0.22, 0.2 + s * 1.15, 0.16, 0.07, 2.3, { cast: false });
  }
  k.torus(violet, 0, H - 0.5, 0.2, 2.3, 0.07, { rx: Math.PI / 2, cast: false });
  k.torus(pink, 0, H - 0.54, 0.2, 1.45, 0.055, { rx: Math.PI / 2, cast: false });
  k.torus(cyan, 0, H - 0.58, 0.2, 0.72, 0.05, { rx: Math.PI / 2, cast: false });
  for (const z of [5.4, 8.2]) {
    k.box(m.iron, 0, H - 0.3, z, W - 2.0, 0.18, 0.2, { cast: false });
    k.box(z === 5.4 ? pink : cyan, 0, H - 0.36, z, 9.0, 0.05, 0.08, { cast: false });
  }

  // ── Windows + wall signs ──────────────────────────────────────────────────
  for (const [x, variant] of [[-8.2, 0], [8.2, 1]]) {
    k.windowBay({ x, y: 2.1, z: halfD - 0.02, w: 3.8, h: 2.2, ry: Math.PI, variant, panes: 2, frameMat: m.dark, sillMat: m.trimMatte });
  }
  for (const [z, variant] of [[6.6, 0], [9.8, 1]]) {
    k.windowBay({ x: -halfW + 0.02, y: 2.15, z, w: 2.4, h: 2.0, ry: Math.PI / 2, variant, panes: 2, frameMat: m.dark, sillMat: m.trimMatte });
  }
  for (const [z, variant] of [[7.3, 2], [10.3, 1]]) {
    k.windowBay({ x: halfW - 0.02, y: 2.15, z, w: 2.5, h: 2.0, ry: -Math.PI / 2, variant, panes: 2, frameMat: m.dark, sillMat: m.trimMatte });
  }
  k.sign(
    signTexture('arcade-header', 'CORAL ARCADE', { bg: '#1a153d', fg: '#34e7ff', glow: '#ff4fb0', border: '#ff4fb0', font: "'Trebuchet MS', sans-serif", sub: 'TOKENS · PRIZES · NEON DRIFT' }),
    0, 3.74, halfD - 0.06, 4.3, 0.92, { ry: Math.PI, glow: 0.95, frameMat: m.dark },
  );
  k.sign(
    signTexture('arcade-back', 'HIGH SCORE ALLEY', { bg: '#140f33', fg: '#7df3ff', glow: '#2ee6ff', border: '#ff4fb0', sub: 'STARFALL · TURBO TIDE · GALAXY GULF' }),
    -8.3, 3.55, -halfD + 0.06, 4.4, 0.95, { glow: 0.9, frameMat: m.dark },
  );
  k.sign(
    signTexture('arcade-left', 'INSERT COIN', { bg: '#140f33', fg: '#ffd1ec', glow: '#ff4fb0', border: '#2ee6ff', sub: 'PLAY ALL DAY · WIN PRIZES' }),
    -halfW + 0.06, 3.7, -2.2, 4.6, 0.85, { ry: Math.PI / 2, glow: 0.9, frameMat: m.dark },
  );
  k.sign(
    signTexture('arcade-pinball', 'PINBALL PALACE', { bg: '#140f33', fg: '#d8ffe6', glow: '#59ff8a', border: '#ff4fb0', sub: 'THREE TABLES · ONE MORE GAME' }),
    halfW - 0.06, 3.75, -3.7, 3.2, 0.75, { ry: -Math.PI / 2, glow: 0.9, frameMat: m.dark },
  );
  k.sign(posterTexture('arcade', 'highscore'), halfW - 0.05, 3.25, 2.2, 1.25, 1.7, { ry: -Math.PI / 2, glow: 0.4, frameMat: m.dark });
  k.sign(posterTexture('arcade', 'drift'), -halfW + 0.05, 2.75, 3.6, 1.3, 1.8, { ry: Math.PI / 2, glow: 0.4, frameMat: m.dark });
  k.sign(posterTexture('arcade', 'invaders'), -12.5, 2.45, halfD - 0.05, 1.35, 1.85, { ry: Math.PI, glow: 0.4, frameMat: m.dark });
  k.sign(posterTexture('arcade', 'pinball'), 12.5, 2.45, halfD - 0.05, 1.35, 1.85, { ry: Math.PI, glow: 0.4, frameMat: m.dark });

  // Token machine (left of the door) + credit board.
  k.box(cabB, -4.7, 0, 11.7, 0.92, 1.78, 0.52);
  k.box(m.dark, -4.7, 0.14, 11.42, 0.78, 0.72, 0.04, { cast: false });
  k.box(cyan, -4.7, 0.88, 11.4, 0.78, 0.06, 0.04, { cast: false });
  k.sign(
    signTexture('arcade-tokens', 'TOKENS', { bg: '#140f33', fg: '#ffc04d', glow: '#ff4fb0', border: '#ff4fb0' }),
    -4.7, 1.32, 11.38, 0.82, 0.34, { ry: Math.PI, glow: 0.9 },
  );
  k.box(m.screenDark, -4.7, 1.56, 11.42, 0.5, 0.12, 0.04, { cast: false });
  k.box(amber, -4.6, 1.59, 11.4, 0.14, 0.05, 0.02, { cast: false });
  k.box(m.dark, -4.7, 0.4, 11.38, 0.32, 0.13, 0.06, { cast: false });
  k.box(m.dark, 4.7, 1.6, halfD - 0.05, 1.82, 0.72, 0.04, { cast: false });
  k.sign(
    signTexture('arcade-prices', 'ONE CREDIT · ONE TOKEN', { bg: '#140f33', fg: '#7df3ff', glow: '#2ee6ff', border: '#ff4fb0', sub: '4 TOKENS $5 · 10 TOKENS $10' }),
    4.7, 1.96, halfD - 0.08, 1.62, 0.56, { ry: Math.PI, glow: 0.8 },
  );

  // ── Swappable arcade cabinet builder (local +Z = player facing) ───────────
  const cabinet = ({ x, z, ry, title, sub, bg, fg, glow, body, trim, neon, screenMode, colors, variant, sk }) => {
    k.frame(x, z, ry, () => {
      k.box(m.dark, 0, 0, 0.02, 1.56, 0.1, 1.2);
      k.box(body, 0, 0.08, -0.02, 1.46, 0.84, 1.1);
      k.box(trim, 0, 0.16, 0.535, 1.26, 0.62, 0.04, { cast: false });
      k.box(neon, 0, 0.72, 0.55, 1.3, 0.06, 0.045, { cast: false });
      for (const s of [-1, 1]) k.box(neon, s * 0.63, 0.18, 0.552, 0.045, 0.6, 0.04, { cast: false });
      k.box(m.screenDark, 0, 0.2, 0.565, 0.46, 0.44, 0.03, { cast: false });
      for (const s of [-1, 1]) {
        k.box(coin, s * 0.11, 0.46, 0.585, 0.1, 0.05, 0.02, { cast: false });
        k.box(k.glowMat(0xffb347, 1.1), s * 0.11, 0.35, 0.585, 0.07, 0.035, 0.02, { cast: false });
      }
      k.box(m.dark, 0, 0.22, 0.585, 0.3, 0.07, 0.025, { cast: false });
      // Screen riser, bezel + glowing CRT.
      k.box(body, 0, 0.9, -0.3, 1.46, 1.04, 0.5);
      k.box(m.screenDark, 0, 1.06, -0.03, 1.3, 0.82, 0.04, { cast: false });
      k.plane(screenMat(sk, screenMode, colors), 0, 1.45, -0.005, 1.08, 0.68);
      // Marquee header + top cap + side art.
      k.box(m.dark, 0, 1.92, -0.12, 1.5, 0.36, 0.42);
      k.sign(
        signTexture(`arcade-${sk}`, title, { bg, fg, glow, border: glow, sub }),
        0, 2.1, 0.095, 1.34, 0.3, { glow: 1.0 },
      );
      k.box(m.dark, 0, 2.26, -0.1, 1.5, 0.06, 0.5, { cast: false });
      for (const s of [-1, 1]) {
        k.box(trim, s * 0.735, 0.2, -0.08, 0.035, 1.5, 0.86, { cast: false });
        k.box(neon, s * 0.756, 0.42, 0.16, 0.02, 0.9, 0.07, { cast: false });
      }
      // Sloped control deck, joystick + buttons.
      k.box(m.dark, 0, 0.86, 0.42, 1.5, 0.12, 0.5, { rx: -0.26 });
      k.box(neon, 0, 0.885, 0.665, 1.48, 0.03, 0.04, { rx: -0.26, cast: false });
      k.cyl(m.black, -0.36, 0.945, 0.44, 0.055, 0.07, 0.04, { seg: 12, cast: false });
      k.cyl(m.chrome, -0.36, 0.985, 0.44, 0.018, 0.018, 0.1, { seg: 8, cast: false });
      k.sph(neon, -0.36, 1.1, 0.44, 0.05, { cast: false });
      for (const [bx, bz, bm] of [[0.16, 0.5, pink], [0.36, 0.45, cyan], [0.56, 0.4, amber]]) {
        k.cyl(bm, bx, 0.935, bz, 0.045, 0.05, 0.035, { seg: 12, cast: false });
      }
    });
  };

  // Back cabinet row (collider -8.3,-9.9 9.2x1.4), facing +Z.
  const backCabs = [
    { title: 'STARFALL', sub: '1P · 2P CO-OP', bg: '#0b1026', fg: '#7df3ff', glow: '#2ee6ff', body: cabA, trim: cabB, neon: cyan, screenMode: 'arcade', colors: ['#090b22', '#2ee6ff', '#ff43b6'] },
    { title: 'TURBO TIDE', sub: 'RACE THE SURF', bg: '#082428', fg: '#c9ffe2', glow: '#59ff8a', body: cabC, trim: cabA, neon: green, screenMode: 'arcade', colors: ['#04141c', '#59ff8a', '#ffd45e'] },
    { title: 'MAZE RUNNER', sub: 'CHASE THE DOTS', bg: '#1c0f33', fg: '#ffe0a8', glow: '#ffc04d', body: cabB, trim: cabD, neon: amber, screenMode: 'terminal', colors: ['#120a24', '#ffc04d', '#ff4fb0'] },
    { title: 'GALAXY GULF', sub: 'SPACE SHOOTER', bg: '#0d0a30', fg: '#d9c8ff', glow: '#b05cff', body: cabD, trim: cabB, neon: violet, screenMode: 'arcade', colors: ['#080622', '#b05cff', '#2ee6ff'] },
    { title: 'HYPER DRIFT', sub: 'DRIFT FOR GLORY', bg: '#2a0a2c', fg: '#ffd1ec', glow: '#ff4fb0', body: cabA, trim: cabC, neon: pink, screenMode: 'arcade', colors: ['#0b0718', '#ff4fb0', '#2ee6ff'] },
  ];
  const backX = [-12.05, -10.175, -8.3, -6.425, -4.55];
  backCabs.forEach((cfg, i) => cabinet({ ...cfg, x: backX[i], z: -9.92, ry: 0, variant: i, sk: `back-${i}` }));

  // Left cabinet row (collider -13.85,-2.2 1.5x8.8), facing +X.
  const leftCabs = [
    { title: 'PACIFIC RUN', sub: 'ENDLESS HIGHWAY', bg: '#08202c', fg: '#9fe9ff', glow: '#2ee6ff', body: cabC, trim: cabB, neon: cyan, screenMode: 'arcade', colors: ['#050f1e', '#2ee6ff', '#59ff8a'] },
    { title: 'BUBBLE BOB', sub: 'POP THE DEEP', bg: '#1a0f38', fg: '#ffd8f2', glow: '#ff4fb0', body: cabD, trim: cabA, neon: pink, screenMode: 'arcade', colors: ['#100828', '#ff7bc0', '#2ee6ff'] },
    { title: 'LASER LOOP', sub: 'LIGHT CYCLE DUEL', bg: '#0d1226', fg: '#c8ffd9', glow: '#59ff8a', body: cabA, trim: cabC, neon: green, screenMode: 'arcade', colors: ['#060c18', '#59ff8a', '#ffc04d'] },
    { title: 'DUNK KINGS', sub: 'STREET HOOPS', bg: '#22112a', fg: '#ffe2b0', glow: '#ffc04d', body: cabB, trim: cabD, neon: amber, screenMode: 'arcade', colors: ['#120a1c', '#ffc04d', '#ff4fb0'] },
    { title: 'ROAD RAGE', sub: 'COMBAT CIRCUIT', bg: '#1c0a24', fg: '#ffc2e2', glow: '#ff4fb0', body: cabC, trim: cabA, neon: violet, screenMode: 'arcade', colors: ['#0c0616', '#b05cff', '#ff4fb0'] },
    { title: 'STAR KICKER', sub: 'PENALTY SHOOTOUT', bg: '#0a1a2e', fg: '#d6f6ff', glow: '#34e7ff', body: cabB, trim: cabC, neon: cyan, screenMode: 'arcade', colors: ['#081226', '#34e7ff', '#59ff8a'] },
  ];
  const leftZ = [-5.45, -3.75, -2.05, -0.35, 1.35];
  leftCabs.forEach((cfg, i) => cabinet({ ...cfg, x: -13.95, z: leftZ[i], ry: Math.PI / 2, variant: i, sk: `left-${i}` }));

  // ── Pinball row (collider 13.8,-3.7 1.6x3.8), facing -X ───────────────────
  const pinball = (z, cfg, i) => k.frame(13.95, z, -Math.PI / 2, () => {
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
      k.cyl(m.chrome, sx * 0.46, 0, sz * 0.78, 0.035, 0.035, 0.6, { seg: 10, cast: false });
      k.box(m.dark, sx * 0.46, 0, sz * 0.78, 0.1, 0.03, 0.1, { cast: false });
    }
    k.box(cfg.body, 0, 0.58, 0.02, 1.1, 0.42, 2.02);
    k.box(m.screenDark, 0, 0.62, 1.02, 0.9, 0.32, 0.04, { cast: false });
    k.sign(signTexture(`pin-card-${i}`, 'INSERT COIN', { bg: '#0d0c1c', fg: cfg.fg, glow: cfg.glow, border: cfg.glow }), 0, 0.78, 1.065, 0.56, 0.16, { glow: 0.85 });
    for (const s of [-1, 1]) {
      k.box(m.chrome, s * 0.55, 0.99, 0.02, 0.045, 0.08, 2.04, { cast: false });
      k.box(cfg.neon, s * 0.578, 0.72, 0.1, 0.025, 0.16, 1.5, { cast: false });
    }
    k.plane(screenMat(`pin-play-${i}`, 'pinball', cfg.colors), 0, 1.02, 0.06, 0.94, 1.74, { rx: -Math.PI / 2 });
    k.plane(m.glass, 0, 1.078, 0.06, 0.98, 1.8, { rx: -Math.PI / 2 });
    k.box(cfg.body, 0, 1.0, -0.86, 1.1, 0.9, 0.3);
    k.box(m.dark, 0, 1.04, -0.705, 0.98, 0.8, 0.04, { cast: false });
    k.plane(screenMat(`pin-back-${i}`, 'pinball', cfg.colors), 0, 1.44, -0.68, 0.88, 0.68);
    k.box(m.dark, 0, 1.9, -0.86, 1.12, 0.16, 0.3);
    k.sign(signTexture(`pin-title-${i}`, cfg.title, { bg: cfg.bg, fg: cfg.fg, glow: cfg.glow, border: cfg.glow }), 0, 1.98, -0.695, 0.98, 0.15, { glow: 1.0 });
    for (const s of [-1, 1]) k.cyl(pink, s * 0.585, 0.88, 0.62, 0.035, 0.035, 0.04, { rz: Math.PI / 2, seg: 10, cast: false });
    k.cyl(m.chrome, 0.4, 0.96, 1.08, 0.02, 0.02, 0.16, { rx: Math.PI / 2, seg: 10, cast: false });
    k.sph(whiteGlow, 0.4, 0.96, 1.16, 0.035, { cast: false });
  });
  const pinCfg = [
    { title: 'GALAXY GULF', colors: ['#0b1026', '#2ee6ff', '#ff43b6'], bg: '#150f38', fg: '#7df3ff', glow: '#2ee6ff', body: cabC, neon: cyan },
    { title: 'LUCKY FLAMINGO', colors: ['#1d0b26', '#ff7bc0', '#ffe066'], bg: '#2a0f36', fg: '#ffd1ec', glow: '#ff4fb0', body: cabD, neon: pink },
    { title: 'SHARK SHOALS', colors: ['#071c26', '#59ff8a', '#2ee6ff'], bg: '#0b2430', fg: '#c9ffe0', glow: '#59ff8a', body: cabA, neon: green },
  ];
  [-4.85, -3.62, -2.39].forEach((z, i) => pinball(z, pinCfg[i], i));

  // ── Air hockey table (collider 8.6,1.4 2.4x4.2) ───────────────────────────
  const rinkTex = patternTexture('arcade-rink', 'neon-floor', ['#e8f7ff', '#2f9bff', '#ff4fb0']);
  k.frame(8.6, 1.4, 0, () => {
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
      k.box(airBase, sx * 0.86, 0, sz * 1.7, 0.24, 0.6, 0.24);
      k.box(m.dark, sx * 0.86, 0, sz * 1.7, 0.3, 0.05, 0.3, { cast: false });
    }
    k.box(airBase, 0, 0.6, 0, 2.14, 0.34, 3.84);
    k.box(m.dark, 0, 0.68, 0, 2.2, 0.06, 3.9, { cast: false });
    for (const s of [-1, 1]) {
      k.box(cyan, s * 1.13, 0.88, 0, 0.13, 0.15, 4.16, { cast: false });
      k.box(cyan, 0, 0.88, s * 2.02, 2.4, 0.15, 0.13, { cast: false });
      k.box(pink, s * 1.2, 1.0, 0, 0.03, 0.03, 4.1, { cast: false });
      k.box(pink, 0, 1.0, s * 2.09, 2.3, 0.03, 0.03, { cast: false });
    }
    k.plane(
      k.textured('arcade-rink', rinkTex, { roughness: 0.28, emissive: 0xffffff, emissiveMap: rinkTex, emissiveIntensity: 0.42 }),
      0, 0.945, 0, 2.14, 3.86, { rx: -Math.PI / 2 },
    );
    k.torus(pink, 0, 0.955, 0, 0.42, 0.022, { rx: Math.PI / 2, cast: false });
    k.box(pink, 0, 0.95, 0, 2.1, 0.012, 0.05, { cast: false });
    for (const s of [-1, 1]) {
      k.box(m.screenDark, 0, 0.95, s * 1.93, 0.86, 0.02, 0.16, { cast: false });
      k.box(amber, 0, 0.95, s * 1.84, 0.9, 0.015, 0.035, { cast: false });
    }
    for (const [mx, mz, mat] of [[0.72, -1.25, pink], [-0.72, 1.25, cyan]]) {
      k.cyl(mat, mx, 0.95, mz, 0.17, 0.18, 0.05, { seg: 18, cast: false });
      k.cyl(m.black, mx, 1.0, mz, 0.045, 0.06, 0.05, { seg: 12, cast: false });
    }
    k.cyl(m.black, 0.16, 0.95, 0.38, 0.065, 0.065, 0.025, { seg: 14, cast: false });
    // Suspended scoreboard.
    for (const s of [-1, 1]) k.cyl(m.chrome, 0, 2.24, s * 1.1, 0.02, 0.02, H - 2.24, { seg: 8, cast: false });
    k.box(m.dark, 0, 2.02, 0, 1.5, 0.42, 0.26);
    k.sign(
      signTexture('air-score-front', 'CORAL CUP · 3 — 2', { bg: '#120e30', fg: '#7df3ff', glow: '#2ee6ff', border: '#ff4fb0', sub: 'AIR HOCKEY' }),
      0, 2.23, 0.145, 1.34, 0.32, { glow: 0.95 },
    );
    k.sign(
      signTexture('air-score-back', 'CORAL CUP · 3 — 2', { bg: '#120e30', fg: '#ffd1ec', glow: '#ff4fb0', border: '#2ee6ff', sub: 'AIR HOCKEY' }),
      0, 2.23, -0.145, 1.34, 0.32, { ry: Math.PI, glow: 0.95 },
    );
  });

  // ── Neon Drift hero cabinet (collider 4.8,5.2 1.2x1.0), facing -Z ─────────
  k.frame(4.8, 5.2, Math.PI, () => {
    k.box(m.dark, 0, 0, 0, 1.18, 0.14, 0.98);
    k.box(cabC, 0, 0.12, 0, 1.12, 0.8, 0.9);
    k.box(cabA, 0, 0.2, 0.455, 0.96, 0.64, 0.03, { cast: false });
    for (let i = 0; i < 6; i += 1) k.box(i % 2 ? cyan : pink, -0.4 + i * 0.16, 0.24, 0.475, 0.14, 0.055, 0.02, { cast: false });
    k.box(m.screenDark, 0, 0.42, 0.475, 0.38, 0.2, 0.025, { cast: false });
    k.box(amber, 0, 0.49, 0.49, 0.16, 0.04, 0.02, { cast: false });
    for (const s of [-1, 1]) {
      k.box(cabB, s * 0.568, 0.2, -0.02, 0.025, 0.68, 0.74, { cast: false });
      k.box(pink, s * 0.584, 0.22, 0.12, 0.02, 0.64, 0.06, { cast: false });
      k.box(cyan, s * 0.584, 0.22, -0.18, 0.02, 0.64, 0.06, { cast: false });
      k.cyl(m.black, s * 0.4, 0.5, 0.475, 0.085, 0.085, 0.035, { rx: Math.PI / 2, seg: 14, cast: false });
      k.cyl(m.iron, s * 0.4, 0.5, 0.498, 0.04, 0.05, 0.02, { rx: Math.PI / 2, seg: 12, cast: false });
    }
    k.box(m.dark, 0, 0.8, 0.34, 1.12, 0.1, 0.44, { rx: -0.28 });
    k.box(cyan, 0, 0.845, 0.555, 1.1, 0.035, 0.035, { rx: -0.28, cast: false });
    for (const [jx, mat] of [[-0.3, cyan], [0.3, pink]]) {
      k.cyl(m.black, jx, 0.88, 0.4, 0.05, 0.065, 0.04, { seg: 12, cast: false });
      k.cyl(m.chrome, jx, 0.92, 0.4, 0.018, 0.018, 0.09, { seg: 8, cast: false });
      k.sph(mat, jx, 1.03, 0.4, 0.045, { cast: false });
      for (const bx of [-0.12, 0.12]) k.cyl(mat, jx + bx, 0.845, 0.5, 0.04, 0.045, 0.03, { seg: 12, cast: false });
    }
    k.box(cabC, 0, 0.86, -0.2, 1.12, 0.98, 0.44);
    k.box(m.screenDark, 0, 1.02, 0.025, 1.04, 0.78, 0.04, { cast: false });
    k.plane(screenMat('hero-screen', 'arcade', ['#090722', '#2ee6ff', '#ff43b6']), 0, 1.42, 0.05, 0.9, 0.66);
    for (const s of [-1, 1]) k.box(s === -1 ? cyan : pink, s * 0.49, 1.04, 0.05, 0.025, 0.7, 0.025, { cast: false });
    for (const yy of [1.05, 1.79]) k.box(yy < 1.5 ? cyan : pink, 0, yy, 0.05, 1.0, 0.025, 0.025, { cast: false });
    k.box(m.dark, 0, 1.82, -0.12, 1.16, 0.34, 0.44);
    k.sign(
      signTexture('hero-marquee', 'NEON DRIFT', { bg: '#0b0a26', fg: '#7df3ff', glow: '#ff4fb0', border: '#ff4fb0', font: "'Trebuchet MS', sans-serif", sub: 'TURBO HIGHWAY · 2 PLAYER' }),
      0, 1.99, 0.09, 1.04, 0.3, { glow: 1.1 },
    );
    k.box(cabA, 0, 2.16, -0.12, 1.16, 0.08, 0.44, { cast: false });
    k.box(pink, 0, 2.2, 0.09, 1.0, 0.04, 0.035, { cast: false });
    k.sph(cyan, -0.46, 2.29, -0.12, 0.05, { cast: false });
    k.sph(pink, 0.46, 2.29, -0.12, 0.05, { cast: false });
  });

  // ── Prize counter (collider 10.8,-8.7 5.0x1.4) ────────────────────────────
  k.box(cabB, 10.8, 0, -8.74, 4.96, 0.96, 1.3);
  k.box(m.dark, 10.8, 0, -8.07, 4.9, 0.14, 0.05, { cast: false });
  k.box(cyan, 10.8, 0.24, -8.07, 4.9, 0.05, 0.04, { cast: false });
  k.box(pink, 10.8, 0.84, -8.07, 4.9, 0.06, 0.04, { cast: false });
  for (const [px, label] of [[9.45, 'TICKETS'], [10.8, 'PRIZES'], [12.15, 'TOKENS']]) {
    k.box(cabA, px, 0.32, -8.075, 1.24, 0.48, 0.03, { cast: false });
    k.sign(
      signTexture(`prize-front-${label}`, label, { bg: '#140f33', fg: '#ffd1ec', glow: '#ff4fb0', border: '#2ee6ff' }),
      px, 0.56, -8.04, 1.06, 0.32, { glow: 0.85 },
    );
  }
  k.box(m.marble, 10.8, 0.96, -8.72, 5.2, 0.1, 1.56);
  k.box(m.chrome, 10.8, 0.96, -7.94, 5.22, 0.1, 0.05, { cast: false });
  // Glass prize case on the counter.
  k.box(m.dark, 9.6, 1.06, -8.72, 1.72, 0.08, 0.86);
  k.box(m.glass, 9.6, 1.14, -8.72, 1.64, 0.4, 0.78, { cast: false });
  k.box(m.dark, 9.6, 1.54, -8.72, 1.72, 0.05, 0.86, { cast: false });
  k.sign(
    signTexture('prize-case', 'PRIZE DRAW · 25 TICKETS', { bg: '#140f33', fg: '#ffe2a8', glow: '#ffc04d', border: '#ff4fb0' }),
    9.6, 1.34, -8.25, 1.14, 0.2, { glow: 0.85 },
  );
  for (let i = 0; i < 6; i += 1) {
    const mat = i % 2 ? cyan : pink;
    k.sph(plushMats[i % plushMats.length], 9.0 + i * 0.24, 1.24, -8.74 + (i % 2) * 0.12, 0.085, { cast: false });
    k.box(m.dark, 9.0 + i * 0.24, 1.14, -8.62 + (i % 2) * 0.12, 0.16, 0.04, 0.1, { cast: false });
    k.box(mat, 9.0 + i * 0.24, 1.3, -8.585 + (i % 2) * 0.12, 0.08, 0.03, 0.02, { cast: false });
  }
  // Register + ticket rolls.
  k.box(m.dark, 12.45, 1.06, -8.75, 0.5, 0.1, 0.44);
  k.box(m.dark, 12.45, 1.16, -8.88, 0.1, 0.2, 0.1);
  k.sign(
    signTexture('prize-pos', 'TICKETS', { bg: '#0b0a22', fg: '#59ff8a', glow: '#59ff8a', border: '#2ee6ff', sub: 'PRIZE LEDGER' }),
    12.45, 1.5, -8.72, 0.56, 0.34, { glow: 0.9, frameMat: m.black },
  );
  k.cyl(amber, 11.15, 1.06, -8.62, 0.1, 0.1, 0.09, { seg: 16 });
  k.cyl(amber, 11.42, 1.06, -8.78, 0.08, 0.08, 0.14, { seg: 14 });
  k.cyl(m.glass, 11.7, 1.06, -8.62, 0.085, 0.075, 0.22, { seg: 14 });
  k.cyl(pink, 11.7, 1.07, -8.62, 0.06, 0.065, 0.1, { seg: 12, cast: false });

  // ── Prize shelves (collider 10.8,-11.1 5.0x0.8) stock the wall behind ─────
  k.box(shelfWood, 10.8, 0, -11.44, 5.0, 2.2, 0.1, { cast: false });
  for (const px of [8.37, 9.58, 10.8, 12.02, 13.23]) k.box(shelfWood, px, 0, -11.1, 0.1, 2.2, 0.66);
  for (const sy of [0.1, 0.78, 1.46]) {
    k.box(shelfWood, 10.8, sy, -11.1, 4.86, 0.07, 0.66);
    k.box(cyan, 10.8, sy - 0.015, -10.765, 4.7, 0.025, 0.025, { cast: false });
  }
  k.box(shelfWood, 10.8, 2.2, -11.08, 5.0, 0.12, 0.72);
  k.box(pink, 10.8, 2.2, -10.71, 4.86, 0.05, 0.035, { cast: false });
  k.sign(
    signTexture('prize-wall', 'PRIZE COUNTER', { bg: '#140f33', fg: '#ffd1ec', glow: '#ff4fb0', border: '#2ee6ff', sub: 'PLUSH · FIGURES · ENAMEL PINS' }),
    10.8, 3.05, -halfD + 0.06, 4.3, 0.95, { glow: 0.95, frameMat: m.dark },
  );
  const plushToy = (x, y, z, mat, size = 0.15) => {
    k.sph(mat, x, y + size, z, size, { cast: false });
    k.sph(mat, x - size * 0.62, y + size * 1.72, z, size * 0.4, { cast: false });
    k.sph(mat, x + size * 0.62, y + size * 1.72, z, size * 0.4, { cast: false });
    k.sph(m.black, x - size * 0.32, y + size * 1.12, z + size * 0.93, size * 0.11, { cast: false });
    k.sph(m.black, x + size * 0.32, y + size * 1.12, z + size * 0.93, size * 0.11, { cast: false });
  };
  const boxedPrize = (x, y, z, mat, ribbon, s = 1) => {
    const w = 0.3 * s;
    const h = 0.32 * s;
    const d = 0.24;
    k.box(mat, x, y, z, w, h, d);
    k.box(ribbon, x, y, z + d / 2 + 0.008, 0.05, h, 0.015, { cast: false });
    k.box(ribbon, x, y + h * 0.5 - 0.02, z + d / 2 + 0.008, w, 0.045, 0.015, { cast: false });
    k.box(m.dark, x, y + h * 0.68, z + d / 2 + 0.01, w * 0.46, h * 0.18, 0.012, { cast: false });
    k.sph(ribbon, x - 0.045, y + h + 0.02, z + d / 2, 0.04, { cast: false });
    k.sph(ribbon, x + 0.045, y + h + 0.02, z + d / 2, 0.04, { cast: false });
  };
  const figurine = (x, y, z, mat, accent) => {
    k.cyl(m.dark, x, y, z, 0.085, 0.095, 0.035, { seg: 12, cast: false });
    k.cyl(mat, x, y + 0.035, z, 0.05, 0.065, 0.2, { seg: 12, cast: false });
    k.sph(accent, x, y + 0.29, z, 0.075, { cast: false });
    k.cyl(mat, x, y + 0.1, z + 0.05, 0.02, 0.02, 0.12, { seg: 8, cast: false });
  };
  const shelfKinds = [
    ['box', 'fig', 'plush'],
    ['plush', 'box', 'fig'],
    ['fig', 'plush', 'box'],
    ['box', 'fig', 'plush'],
  ];
  const shelfX = [8.975, 10.19, 11.41, 12.625];
  const shelfY = [0.17, 0.85, 1.53];
  const ribbons = [pink, cyan, amber, green, violet, whiteGlow];
  shelfX.forEach((bx, bi) => {
    shelfY.forEach((sy, ri) => {
      const kind = shelfKinds[bi][ri];
      const matA = plushMats[(bi * 2 + ri) % plushMats.length];
      const matB = plushMats[(bi * 2 + ri + 3) % plushMats.length];
      const matC = plushMats[(bi + ri * 2 + 1) % plushMats.length];
      const ribA = ribbons[(bi + ri) % ribbons.length];
      const ribB = ribbons[(bi + ri + 2) % ribbons.length];
      if (kind === 'box') {
        boxedPrize(bx - 0.3, sy, -11.02, matA, ribA, 0.95);
        boxedPrize(bx + 0.28, sy, -11.02, matB, ribB, 0.85);
      } else if (kind === 'fig') {
        figurine(bx - 0.3, sy, -11.02, matA, matC);
        figurine(bx + 0.28, sy, -11.02, matB, matA);
      } else {
        plushToy(bx - 0.28, sy, -11.02, matA, 0.15);
        plushToy(bx + 0.28, sy, -11.02, matB, 0.135);
      }
    });
  });

  // ── Claw machine (collider 13.8,3.0 1.6x1.7), facing -X ───────────────────
  k.frame(13.8, 3.0, -Math.PI / 2, () => {
    k.box(cabD, 0, 0, 0, 1.56, 0.86, 1.66);
    k.box(cabA, 0, 0.14, 0.835, 1.3, 0.56, 0.03, { cast: false });
    k.box(pink, 0, 0.68, 0.835, 1.3, 0.05, 0.04, { cast: false });
    k.sign(
      signTexture('claw-front', 'CLAW CRAZE', { bg: '#2a0f36', fg: '#ffd1ec', glow: '#ff4fb0', border: '#2ee6ff' }),
      0, 0.56, 0.87, 1.05, 0.3, { glow: 0.95 },
    );
    k.box(m.dark, 0, 0.16, 0.9, 1.2, 0.06, 0.14);
    k.cyl(m.black, -0.3, 0.22, 0.9, 0.04, 0.05, 0.03, { seg: 10, cast: false });
    k.cyl(m.chrome, -0.3, 0.25, 0.9, 0.015, 0.015, 0.09, { seg: 8, cast: false });
    k.sph(pink, -0.3, 0.36, 0.9, 0.04, { cast: false });
    k.cyl(cyan, 0.06, 0.22, 0.9, 0.05, 0.055, 0.03, { seg: 12, cast: false });
    k.cyl(amber, 0.28, 0.22, 0.9, 0.05, 0.055, 0.03, { seg: 12, cast: false });
    k.box(m.screenDark, 0.62, 0.38, 0.845, 0.2, 0.3, 0.03, { cast: false });
    k.box(amber, 0.62, 0.54, 0.865, 0.09, 0.045, 0.02, { cast: false });
    // Glass prize cabinet.
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) k.box(m.chrome, sx * 0.71, 0.86, sz * 0.75, 0.05, 0.96, 0.05);
    k.box(m.glass, 0, 0.88, 0.76, 1.42, 0.92, 0.025, { cast: false });
    k.box(m.glass, 0, 0.88, -0.76, 1.42, 0.92, 0.025, { cast: false });
    for (const s of [-1, 1]) k.box(m.glass, s * 0.74, 0.88, 0, 0.025, 0.92, 1.5, { cast: false });
    k.box(k.glowMat(0x6a3bd8, 0.7), 0, 0.88, -0.72, 1.4, 0.92, 0.03, { cast: false });
    [
      [-0.48, -0.38, 0], [-0.18, -0.44, 1], [0.14, -0.4, 2], [0.46, -0.34, 3],
      [-0.5, 0.02, 4], [-0.2, 0.04, 5], [0.12, 0.0, 0], [0.44, 0.06, 1],
      [-0.42, 0.36, 2], [-0.08, 0.34, 3], [0.26, 0.38, 4], [0.52, 0.28, 5],
    ].forEach(([px, pz, pi]) => plushToy(px, 0.88, pz, plushMats[pi], 0.115));
    [[-0.32, -0.04, 0], [0.08, 0.02, 4], [0.34, -0.02, 1]].forEach(([px, pz, pi]) => plushToy(px, 1.0, pz, plushMats[pi], 0.11));
    k.box(m.chrome, 0, 1.74, 0.1, 1.4, 0.035, 0.035, { cast: false });
    k.box(m.chrome, 0.2, 1.72, 0, 0.035, 0.035, 1.42, { cast: false });
    k.cyl(m.chrome, 0.2, 1.44, 0.1, 0.012, 0.012, 0.3, { seg: 6, cast: false });
    k.cyl(m.dark, 0.2, 1.38, 0.1, 0.07, 0.05, 0.07, { seg: 12, cast: false });
    for (const [ox, oz, rx, rz] of [[0.05, 0, 0, -0.42], [-0.05, 0, 0, 0.42], [0, 0.05, 0.42, 0], [0, -0.05, -0.42, 0]]) {
      k.box(m.chrome, 0.2 + ox * 1.5, 1.28, 0.1 + oz * 1.5, 0.024, 0.14, 0.024, { rx, rz, cast: false });
    }
    k.box(cabD, 0, 1.82, 0, 1.56, 0.28, 1.66);
    k.sign(
      signTexture('claw-top-front', 'CLAW CRAZE', { bg: '#0b0a26', fg: '#7df3ff', glow: '#2ee6ff', border: '#ff4fb0' }),
      0, 1.96, 0.855, 1.3, 0.24, { glow: 1.0 },
    );
    k.box(cyan, 0, 2.1, 0.835, 1.42, 0.035, 0.03, { cast: false });
    k.sph(amber, -0.5, 2.14, 0.5, 0.05, { cast: false });
    k.sph(pink, 0.5, 2.14, 0.5, 0.05, { cast: false });
  });

  // ── Party table (collider 10.8,8.8 4.4x2.0) with two seated guests ────────
  k.box(shelfWood, 10.8, 0, 8.8, 3.5, 0.74, 1.2);
  for (const lx of [9.3, 12.3]) k.box(m.dark, lx, 0, 8.8, 0.24, 0.74, 1.36);
  k.box(clothPink, 10.8, 0.74, 8.8, 4.08, 0.07, 1.78);
  k.box(clothCyan, 10.8, 0.81, 8.8, 4.1, 0.025, 0.36, { cast: false });
  for (const s of [-1, 1]) {
    k.box(clothPinkDark, 10.8, 0.42, 8.8 + s * 0.86, 4.04, 0.42, 0.05, { cast: false });
    k.box(clothCyan, 10.8, 0.6, 8.8 + s * 0.895, 4.04, 0.06, 0.02, { cast: false });
    k.box(clothPinkDark, 10.8 + s * 2.02, 0.42, 8.8, 0.05, 0.42, 1.7, { cast: false });
  }
  // Cake, plates, cups and token piles along the table.
  k.cyl(m.white, 10.8, 0.845, 8.8, 0.34, 0.34, 0.03, { seg: 22 });
  k.cyl(icing, 10.8, 0.875, 8.8, 0.27, 0.27, 0.18, { seg: 22 });
  k.cyl(icing, 10.8, 1.055, 8.8, 0.18, 0.18, 0.15, { seg: 20 });
  k.torus(pink, 10.8, 1.06, 8.8, 0.18, 0.022, { rx: Math.PI / 2, cast: false });
  k.torus(cyan, 10.8, 1.2, 8.8, 0.11, 0.018, { rx: Math.PI / 2, cast: false });
  for (let i = 0; i < 5; i += 1) {
    const a = (i / 5) * Math.PI * 2 + 0.3;
    const cx = 10.8 + Math.cos(a) * 0.1;
    const cz = 8.8 + Math.sin(a) * 0.1;
    k.cyl(i % 2 ? amber : cyan, cx, 1.2, cz, 0.014, 0.016, 0.12, { seg: 8, cast: false });
    k.sph(i % 2 ? amber : pink, cx, 1.35, cz, 0.028, { cast: false });
  }
  for (const [px, pz, cup] of [[10.35, 8.35, cyan], [11.25, 8.35, pink], [10.35, 9.25, pink], [11.25, 9.25, cyan]]) {
    k.cyl(m.white, px, 0.845, pz, 0.15, 0.12, 0.025, { seg: 16, cast: false });
    k.cyl(cup, px + 0.2, 0.845, pz, 0.045, 0.035, 0.13, { seg: 12, cast: false });
  }
  boxedPrize(9.35, 0.845, 8.52, cabB, amber, 0.9);
  boxedPrize(9.72, 0.845, 9.05, cabD, cyan, 0.75);
  for (let i = 0; i < 7; i += 1) k.cyl(amber, 11.95 + (i % 3) * 0.06, 0.845 + Math.floor(i / 4) * 0.016, 9.05 + (i % 2) * 0.06, 0.03, 0.03, 0.015, { seg: 12, cast: false });
  // Balloon cluster anchored at the far corner.
  k.cyl(m.dark, 12.45, 0.845, 8.16, 0.07, 0.09, 0.06, { seg: 12 });
  for (const [bx, by, bz, bm] of [[12.28, 1.74, 8.12, balloonMats[0]], [12.62, 1.9, 8.22, balloonMats[1]], [12.44, 1.56, 7.96, balloonMats[2]]]) {
    k.cyl(m.white, bx, 0.9, bz, 0.006, 0.006, by - 0.9, { seg: 6, cast: false });
    k.sph(bm, bx, by, bz, 0.15, { sy: 1.22, cast: false });
    k.cone(bm, bx, by - 0.21, bz, 0.035, 0.06, { cast: false });
  }
  // Two party chairs at the seated guests' spots.
  const partyChair = (x, z, ry) => k.frame(x, z, ry, () => {
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) k.box(m.chrome, sx * 0.2, 0, sz * 0.2, 0.04, 0.42, 0.04, { cast: false });
    k.box(cabB, 0, 0.42, 0, 0.5, 0.06, 0.5);
    k.box(clothCyan, 0, 0.48, 0, 0.46, 0.04, 0.46, { cast: false });
    k.box(cabB, 0, 0.48, -0.23, 0.5, 0.52, 0.06);
    k.box(pink, 0, 0.94, -0.23, 0.46, 0.04, 0.04, { cast: false });
  });
  partyChair(10.8, 10.02, Math.PI);
  partyChair(10.8, 7.58, 0);

  // ── LOD detail zones (micro-detail toggled per quality tier) ──────────────
  k.use(k.zone('heroCabinet'));
  for (const s of [-1, 1]) {
    k.box(cyan, 4.8 + s * 0.82, 0.006, 5.2, 0.05, 0.012, 1.56, { cast: false });
    k.box(pink, 4.8, 0.006, 5.2 + s * 0.78, 1.69, 0.012, 0.05, { cast: false });
  }
  k.box(cyan, 4.6, 0.008, 4.14, 0.36, 0.012, 0.055, { ry: 0.62, cast: false });
  k.box(cyan, 5.0, 0.008, 4.14, 0.36, 0.012, 0.055, { ry: -0.62, cast: false });
  for (const [sx, sm] of [[-0.2, pink], [0, whiteGlow], [0.2, cyan]]) k.sph(sm, 4.8 + sx, 2.34, 4.86, 0.035, { cast: false });

  k.use(k.zone('airHockey'));
  for (const [px, pz] of [[7.74, -0.2], [9.46, 3.0]]) {
    for (let i = 0; i < 3; i += 1) k.cyl(m.black, px, 0.74 + i * 0.03, pz, 0.07, 0.07, 0.028, { seg: 14, cast: false });
  }
  k.sph(green, 8.6 - 1.13, 1.05, -1.5, 0.042, { cast: false });
  k.sph(green, 8.6 + 1.13, 1.05, 1.5, 0.042, { cast: false });
  k.sph(amber, 8.6 - 1.13, 1.05, 0.2, 0.035, { cast: false });
  k.sph(amber, 8.6 + 1.13, 1.05, -0.2, 0.035, { cast: false });

  k.use(k.zone('prize'));
  k.box(m.dark, 12.95, 1.06, -8.68, 0.36, 0.035, 0.24);
  for (const [px, pm] of [[12.84, pink], [12.95, cyan], [13.06, amber]]) {
    k.cyl(pm, px, 1.1, -8.68, 0.045, 0.045, 0.018, { seg: 14, cast: false });
  }
  k.cyl(m.glass, 11.98, 1.06, -8.58, 0.09, 0.085, 0.26, { seg: 16 });
  for (let i = 0; i < 6; i += 1) {
    const a = (i / 6) * Math.PI * 2;
    k.sph(i % 2 ? pink : cyan, 11.98 + Math.cos(a) * 0.04, 1.14 + (i % 3) * 0.045, -8.58 + Math.sin(a) * 0.04, 0.036, { cast: false });
  }
  k.cyl(amber, 11.98, 1.32, -8.58, 0.095, 0.095, 0.03, { seg: 16, cast: false });

  k.use(k.zone('party'));
  k.sign(
    signTexture('arcade-birthday', 'HAPPY BIRTHDAY', { bg: '#2a0f48', fg: '#ffe2a8', glow: '#ff4fb0', border: '#2ee6ff', sub: 'LEVEL UP · +1 LIFE', font: "'Trebuchet MS', sans-serif" }),
    halfW - 0.06, 3.62, 8.8, 2.8, 0.62, { ry: -Math.PI / 2, glow: 0.9, frameMat: m.dark },
  );
  k.cone(pink, 9.6, 0.845, 9.3, 0.09, 0.24, { cast: false });
  k.cone(cyan, 12.05, 0.845, 8.35, 0.09, 0.24, { cast: false });
  for (let i = 0; i < 6; i += 1) {
    k.box(i % 2 ? pink : amber, 10.05 + i * 0.16, 0.84, 9.12 + (i % 2) * 0.05, 0.05, 0.008, 0.03, { ry: i * 0.5, cast: false });
  }

  k.use(k.zone('backCabinets'));
  for (const [sx, sm] of [[-10.9, cyan], [-8.3, amber], [-5.7, pink]]) {
    k.sph(whiteGlow, sx, 4.45, -halfD + 0.14, 0.07, { cast: false });
    k.sph(sm, sx - 0.22, 4.45, -halfD + 0.14, 0.035, { cast: false });
    k.sph(sm, sx + 0.22, 4.45, -halfD + 0.14, 0.035, { cast: false });
    k.sph(sm, sx, 4.45, -halfD + 0.26, 0.03, { cast: false });
  }
  for (const tx of [-10.175, -6.425]) {
    for (let i = 0; i < 5; i += 1) k.cyl(amber, tx + (i % 2) * 0.09, 2.32, -10.12, 0.05, 0.05, 0.022, { seg: 12, cast: false });
  }

  k.use(k.zone('leftCabinets'));
  [['HS 1 · 98,450', '#ffc04d'], ['HS 2 · 76,200', '#2ee6ff'], ['HS 3 · 64,900', '#ff4fb0']].forEach(([label, glow], i) => {
    k.sign(
      signTexture(`arcade-hs-${i}`, label, { bg: '#0b0a22', fg: '#ffe9c4', glow, border: glow }),
      -halfW + 0.07, 2.82, -4.6 + i * 2.6, 1.14, 0.3, { ry: Math.PI / 2, glow: 0.75 },
    );
  });

  k.use(k.zone('rightGames'));
  [['3 BALLS · 25¢ A PLAY', '#59ff8a'], ['TILT WARNING', '#ff4fb0'], ['MATCH FOR FREE CREDIT', '#2ee6ff']].forEach(([label, glow], i) => {
    k.sign(
      signTexture(`arcade-pin-rule-${i}`, label, { bg: '#0b0a22', fg: '#f2f0ff', glow, border: glow }),
      halfW - 0.07, 3.12, -4.85 + i * 1.23, 1.08, 0.28, { ry: -Math.PI / 2, glow: 0.75 },
    );
  });

  k.use(k.zone('entry'));
  for (const [tx, tz, tr] of [[1.6, 9.7, 0.4], [-1.75, 8.55, 1.1], [2.2, 6.1, 2.2], [-2.7, 10.5, 0.8]]) {
    k.cyl(coin, tx, 0.016, tz, 0.055, 0.055, 0.014, { seg: 14, cast: false });
    k.cyl(amber, tx, 0.03, tz, 0.03, 0.03, 0.004, { seg: 10, cast: false });
    if (tr > 1) k.box(amber, tx + 0.12, 0.014, tz + 0.16, 0.22, 0.006, 0.06, { ry: 0.5, cast: false });
  }
  k.use(k.group);
}
