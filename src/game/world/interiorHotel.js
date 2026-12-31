// Graphics Module 9 — Oceanfront Hotel Lobby (Gilded Art Deco grand lobby).
import { posterTexture, signTexture, patternTexture } from './interiorCanvas.js';

const SERIF = "Georgia, 'Times New Roman', serif";

export function furnishHotel(k, venue) {
  const m = k.mats;
  const W = venue.room.width;
  const D = venue.room.depth;
  const H = venue.room.height;
  const halfW = W / 2;
  const halfD = D / 2;
  k.use(k.group);

  const bronze = k.pbr('bronze', 'brushedSteel', { color: 0x8f6c3c, roughness: 0.38, metalness: 0.9 });
  const water = k.glowMat(0x86d9e8, 0.55);
  const warmGlow = k.glowMat(0xffd9a0, 1.15);
  const bigSide = (W - 3.4) / 2; // 15.3 m each side of the doorway

  // ── Ceiling: coffered beams, medallion, recessed domes ────────────────────
  for (const z of [-6, 0, 6]) {
    k.box(m.trimMatte, 0, H - 0.34, z, W, 0.34, 0.46, { cast: false });
    k.box(m.trim, 0, H - 0.37, z, W - 0.2, 0.03, 0.54, { cast: false });
  }
  for (const x of [-9.5, 0, 9.5]) {
    k.box(m.trimMatte, x, H - 0.3, 0, 0.4, 0.3, D, { cast: false });
  }
  k.cyl(m.trimMatte, 0, H - 0.14, -1.2, 2.15, 2.15, 0.14, { cast: false });
  k.cyl(m.trim, 0, H - 0.2, -1.2, 1.78, 1.78, 0.06, { cast: false });
  k.cyl(warmGlow, 0, H - 0.22, -1.2, 1.2, 1.2, 0.03, { cast: false });
  for (const [x, z] of [[-9, -6], [9, -6], [-9, 6], [9, 6], [0, 6]]) {
    k.cyl(m.trim, x, H - 0.06, z, 0.52, 0.52, 0.06, { cast: false });
    k.cyl(warmGlow, x, H - 0.075, z, 0.38, 0.38, 0.03, { cast: false });
  }

  // ── Chandelier above the fountain axis ────────────────────────────────────
  k.cyl(m.brass, 0, H - 1.55, -1.2, 0.045, 0.045, 1.25, { cast: false });
  k.cyl(m.brass, 0, H - 0.38, -1.2, 0.3, 0.16, 0.2, { cast: false });
  k.torus(m.brass, 0, 3.42, -1.2, 1.35, 0.06, { rx: Math.PI / 2, cast: false });
  k.torus(m.brass, 0, 3.0, -1.2, 0.86, 0.05, { rx: Math.PI / 2, cast: false });
  k.torus(m.brass, 0, 2.7, -1.2, 0.42, 0.045, { rx: Math.PI / 2, cast: false });
  for (let i = 0; i < 10; i += 1) {
    const a = (i / 10) * Math.PI * 2;
    const r = 1.35;
    const x = Math.cos(a) * r;
    const z = -1.2 + Math.sin(a) * r;
    k.cyl(m.brass, x, 3.42, z, 0.03, 0.03, 0.2, { cast: false });
    k.sph(warmGlow, x, 3.68, z, 0.1, { cast: false });
    if (i % 2 === 0) {
      k.cyl(m.brass, Math.cos(a) * 0.86, 3.0, -1.2 + Math.sin(a) * 0.86, 0.022, 0.022, 0.16, { cast: false });
      k.sph(k.glowMat(0xfff1d6, 0.9), Math.cos(a) * 0.86, 3.2, -1.2 + Math.sin(a) * 0.86, 0.075, { cast: false });
    }
  }
  k.sph(k.glowMat(0xfff4dc, 1.6), 0, 2.95, -1.2, 0.22, { cast: false, sy: 1.35 });

  // ── Wall pilasters + gallery windows ──────────────────────────────────────
  for (const side of [-1, 1]) {
    for (const z of [-5.2, 5.2]) {
      k.box(m.wallLower, side * (halfW - 0.22), 0, z, 0.44, H - 0.3, 0.92, { cast: false });
      k.box(m.trim, side * (halfW - 0.28), 0, z, 0.58, 0.34, 1.12, { cast: false });
      k.box(m.trim, side * (halfW - 0.28), H - 0.54, z, 0.58, 0.3, 1.12, { cast: false });
      k.box(m.brass, side * (halfW - 0.46), 1.2, z, 0.04, H - 2.2, 0.05, { cast: false });
    }
  }
  // Front floor-to-lintel windows either side of the doors.
  const windowSpots = [-11.1, -5.4, 5.4, 11.1];
  windowSpots.forEach((x, i) => {
    k.windowBay({ x, y: 2.62, z: halfD - 0.02, w: 4.3, h: 2.85, ry: Math.PI, variant: i, panes: 3, frameMat: m.trimMatte, sillMat: m.brass });
    k.box(m.woodDark, x, 0, halfD - 0.16, 4.95, 0.62, 0.34, { cast: false });
    k.box(m.marble, x, 0.62, halfD - 0.2, 5.1, 0.07, 0.44, { cast: false });
  });

  // ── Reception desk (collider -5.5,-8.3 9.8 x 1.6) ─────────────────────────
  k.box(m.wood, -5.5, 0, -8.3, 9.8, 1.0, 1.6);
  k.box(m.marble, -5.5, 1.0, -8.3, 10.2, 0.13, 1.85);
  k.box(m.woodDark, -5.5, 0, -7.55, 9.7, 0.16, 0.12, { cast: false });
  for (let i = 0; i < 12; i += 1) {
    const x = -9.9 + i * 0.8;
    k.box(m.trim, x, 0.18, -7.5, 0.11, 0.8, 0.07, { cast: false });
  }
  k.box(m.brass, -5.5, 0.02, -7.44, 9.7, 0.07, 0.12, { cast: false });
  // Back credenza, key board and wall sign.
  k.box(m.woodDark, -5.5, 0, -11.45, 8.6, 1.05, 0.72);
  k.box(m.marble, -5.5, 1.05, -11.45, 8.9, 0.07, 0.84);
  for (let i = 0; i < 4; i += 1) {
    k.box(m.wood, -8.7 + i * 2.13, 0.14, -11.07, 1.9, 0.76, 0.04, { cast: false });
    k.sph(m.brass, -7.9 + i * 2.13, 0.52, -11.03, 0.045, { cast: false });
  }
  k.box(m.woodDark, -5.5, 1.95, -11.93, 4.6, 1.28, 0.1, { cast: false });
  for (let row = 0; row < 2; row += 1) {
    for (let col = 0; col < 9; col += 1) {
      const x = -7.7 + col * 0.55;
      const y = 2.14 + row * 0.48;
      k.box(m.wood, x, y, -11.86, 0.36, 0.28, 0.06, { cast: false });
      k.box(m.brass, x, y + 0.12, -11.82, 0.14, 0.06, 0.04, { cast: false });
    }
  }
  k.sign(
    signTexture('hotel-reception', 'RECEPTION', { bg: '#2e1a16', fg: '#f3dcab', glow: '#ffcf87', border: '#c9a15a', font: SERIF }),
    -5.5, 4.18, -11.9, 4.4, 1.1, { glow: 0.55, frameMat: m.brass },
  );

  // ── Concierge podium (collider 4.2,-8.5 2.6 x 0.9) ────────────────────────
  k.box(m.wood, 4.2, 0, -8.5, 2.6, 0.98, 0.9);
  k.box(m.woodDark, 4.2, 0, -8.06, 2.3, 0.78, 0.05, { cast: false });
  k.box(m.trim, 4.2, 0.78, -8.03, 2.3, 0.08, 0.06, { cast: false });
  k.box(m.marble, 4.2, 0.98, -8.5, 2.85, 0.11, 1.06);
  k.box(m.brass, 4.2, 0.02, -8.0, 2.5, 0.1, 0.08, { cast: false });
  k.sign(
    signTexture('hotel-concierge', 'CONCIERGE', { bg: '#2e1a16', fg: '#f3dcab', glow: '#ffcf87', border: '#c9a15a', font: SERIF, sub: 'TOURS · TICKETS · DINING' }),
    4.2, 3.35, -11.94, 3.3, 0.88, { glow: 0.5, frameMat: m.brass },
  );
  // Bell + ledger + desk lamp on the marble.
  k.sph(m.brass, 2.0, 1.14, -8.55, 0.09, { sy: 0.8 });
  k.cyl(m.brass, 2.0, 1.08, -8.55, 0.13, 0.14, 0.025, { cast: false });
  k.box(m.leather, 5.8, 1.09, -8.45, 0.46, 0.035, 0.32, { ry: 0.2, cast: false });
  k.box(m.white, 5.82, 1.105, -8.45, 0.4, 0.022, 0.28, { ry: 0.2, cast: false });
  const deskLamp = (x, z) => {
    k.cyl(m.brass, x, 1.09, z, 0.13, 0.16, 0.04, { cast: false });
    k.cyl(m.brass, x, 1.13, z, 0.025, 0.025, 0.36, { cast: false });
    k.cyl(warmGlow, x, 1.44, z, 0.15, 0.22, 0.2, { cast: false });
  };
  deskLamp(-9.2, -8.5);
  deskLamp(0.2, -8.62);

  // ── Grand piano (collider 10.5,-1.5 3.6 x 2.7) ────────────────────────────
  const px = 10.5;
  const pz = -1.95;
  k.box(m.black, px, 0.82, pz, 2.7, 0.34, 1.5);
  k.cyl(m.black, px + 0.95, 0.82, pz + 0.05, 0.82, 0.82, 0.34, { cast: true });
  k.box(m.black, px - 0.15, 0.8, pz + 0.98, 1.9, 0.22, 0.42);
  k.box(m.white, px - 0.15, 0.83, pz + 1.16, 1.58, 0.06, 0.2, { cast: false });
  for (let i = 0; i < 8; i += 1) {
    k.box(m.black, px - 0.82 + i * 0.19, 0.88, pz + 1.11, 0.07, 0.05, 0.12, { cast: false });
  }
  // Raised lid propped open toward the wall.
  k.box(m.black, px + 0.42, 1.22, pz - 0.05, 2.2, 0.06, 1.42, { rz: 0.5 });
  k.cyl(m.brass, px - 0.5, 1.16, pz + 0.1, 0.025, 0.025, 0.86, { cast: false });
  k.cyl(m.brass, px - 0.5, 2.0, pz + 0.1, 0.03, 0.035, 0.08);
  for (const [lx, lz] of [[px - 1.05, pz + 0.5], [px + 0.35, pz + 0.5], [px + 0.3, pz - 0.55]]) {
    k.cyl(m.black, lx, 0, lz, 0.075, 0.055, 0.84);
    k.cyl(m.brass, lx, 0, lz, 0.09, 0.09, 0.06, { cast: false });
  }
  k.box(m.brass, px - 0.15, 0.28, pz + 0.42, 0.42, 0.07, 0.38, { cast: false });
  k.cyl(m.brass, px - 0.2, 0.86, pz - 0.1, 0.05, 0.09, 0.06, { cast: false });
  k.cyl(m.brass, px - 0.2, 0.92, pz - 0.1, 0.02, 0.02, 0.24, { cast: false });
  k.cyl(warmGlow, px - 0.2, 1.12, pz - 0.1, 0.1, 0.14, 0.14, { cast: false });
  k.box(m.black, px + 0.58, 0, pz + 1.42, 1.25, 0.46, 0.42, { ry: 0.06 });
  k.box(m.trim, px + 0.58, 0.46, pz + 1.42, 1.22, 0.06, 0.4, { ry: 0.06, cast: false });
  k.box(m.black, px + 0.58, 0.52, pz + 1.42, 1.16, 0.07, 0.36, { ry: 0.06, cast: false });

  // ── Lounge seating (sofas, chairs, coffee table) ──────────────────────────
  const sofa = (x, z, len, backSide) => {
    k.box(m.woodDark, x, 0.04, z, 1.52, 0.12, len - 0.2, { cast: false });
    k.box(m.fabric, x, 0.14, z, 1.6, 0.3, len);
    for (let i = 0; i < 3; i += 1) {
      const cz = z - len / 2 + len / 6 + (i * len) / 3;
      k.box(m.fabricLight, x, 0.44, cz, 1.26, 0.09, len / 3 - 0.1);
      k.box(m.accentSoft, x + backSide * 0.58, 0.5, cz, 0.2, 0.52, len / 3 - 0.14, { rz: backSide * -0.12 });
    }
    k.box(m.fabric, x + backSide * 0.66, 0.4, z, 0.28, 0.78, len, { cast: true });
    for (const s of [-1, 1]) {
      k.box(m.fabric, x, 0.3, z + s * (len / 2 - 0.13), 1.6, 0.5, 0.26);
      k.sph(m.brass, x + s * 0.45 + (s * 0.55), 0.72, z + s * (len / 2 - 0.13), 0.05, { cast: false });
    }
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) k.cyl(m.brass, x + sx * 0.62, 0, z + sz * (len / 2 - 0.2), 0.035, 0.028, 0.05, { cast: false });
  };
  sofa(-14.3, -0.5, 4.8, -1);
  sofa(-7.0, -0.5, 4.8, 1);

  // Coffee table.
  k.box(m.wood, -10.65, 0.34, -0.5, 2.3, 0.1, 1.3);
  k.box(m.marble, -10.65, 0.44, -0.5, 2.4, 0.05, 1.4);
  k.box(m.woodDark, -10.65, 0.1, -0.5, 2.0, 0.06, 1.05, { cast: false });
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) k.cyl(m.brass, -10.65 + sx * 1.05, 0, -0.5 + sz * 0.58, 0.04, 0.04, 0.36);
  // Table books, tray and crystal bowl.
  k.box(m.fabricDark, -11.25, 0.49, -0.62, 0.52, 0.06, 0.38, { ry: 0.18, cast: false });
  k.box(m.white, -11.25, 0.55, -0.62, 0.46, 0.045, 0.34, { ry: 0.1, cast: false });
  k.box(m.accent, -11.22, 0.595, -0.62, 0.4, 0.035, 0.3, { ry: -0.05, cast: false });
  k.cyl(m.brass, -10.05, 0.49, -0.35, 0.36, 0.3, 0.05, { seg: 20, cast: false });
  k.sph(k.glowMat(0xf2c8a0, 0.35), -10.12, 0.58, -0.38, 0.11, { cast: false });
  k.sph(k.glowMat(0xe8a25c, 0.35), -9.92, 0.57, -0.3, 0.095, { cast: false });
  k.sph(k.glowMat(0xf7e3a8, 0.35), -10.04, 0.6, -0.5, 0.085, { cast: false });

  const armchair = (x, z, backDir) => {
    k.box(m.fabric, x, 0.12, z, 1.05, 0.34, 1.02);
    k.box(m.fabricLight, x, 0.46, z, 0.86, 0.09, 0.84);
    k.box(m.fabric, x, 0.34, z + backDir * 0.46, 1.12, 0.64, 0.22, { rx: backDir * -0.1 });
    k.box(m.accentSoft, x, 0.62, z + backDir * 0.38, 0.5, 0.3, 0.12, { rx: backDir * -0.2, cast: false });
    for (const s of [-1, 1]) {
      k.box(m.fabric, x + s * 0.53, 0.3, z, 0.2, 0.44, 1.02);
      k.box(m.wood, x + s * 0.56, 0.62, z, 0.08, 0.05, 0.92, { cast: false });
    }
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) k.cyl(m.brass, x + sx * 0.46, 0, z + sz * 0.42, 0.035, 0.028, 0.14);
  };
  armchair(-10.65, -4.2, -1);
  armchair(-10.65, 3.2, 1);

  // Lounge rug + floor inlay ring around the fountain.
  const rugMat = k.textured('hotel-rug', patternTexture('hotel-rug', 'deco-carpet', ['#254b52', '#e8c987', '#8f3447', '#f4ead8']), { roughness: 0.96 });
  k.plane(rugMat, -10.65, 0.012, -0.5, 9.2, 6.8, { rx: -Math.PI / 2 });
  k.torus(m.brass, 0.2, 0.02, -1.8, 2.05, 0.035, { rx: Math.PI / 2, cast: false });
  k.torus(m.trimMatte, 0.2, 0.02, -1.8, 2.25, 0.025, { rx: Math.PI / 2, cast: false });

  // ── Terrazzo fountain (collider 0.2,-1.8 2.8 x 2.8) ───────────────────────
  const fx = 0.2;
  const fz = -1.8;
  k.cyl(m.marble, fx, 0, fz, 1.32, 1.42, 0.34, { seg: 28 });
  k.cyl(m.trim, fx, 0.34, fz, 1.38, 1.38, 0.07, { seg: 28, cast: false });
  k.cyl(water, fx, 0.36, fz, 1.14, 1.14, 0.06, { seg: 28, cast: false });
  k.cyl(m.marble, fx, 0.38, fz, 0.32, 0.42, 0.42, { seg: 20 });
  k.cyl(m.marble, fx, 0.8, fz, 0.74, 0.46, 0.16, { seg: 24 });
  k.cyl(water, fx, 0.94, fz, 0.62, 0.62, 0.04, { seg: 24, cast: false });
  k.cyl(m.trim, fx, 0.96, fz, 0.78, 0.78, 0.035, { seg: 24, cast: false });
  k.cyl(m.marble, fx, 0.96, fz, 0.09, 0.16, 0.28, { seg: 14 });
  k.cone(water, fx, 1.2, fz, 0.16, 0.5, { cast: false });
  k.sph(water, fx, 1.48, fz, 0.055, { cast: false });
  for (let i = 0; i < 4; i += 1) {
    const a = (i / 4) * Math.PI * 2 + 0.4;
    k.sph(water, fx + Math.cos(a) * 0.5, 0.9, fz + Math.sin(a) * 0.5, 0.04, { cast: false });
  }

  // ── Bronze sculptures on marble plinths (four corners) ────────────────────
  const sculpture = (x, z, variant) => {
    k.box(m.marble, x, 0, z, 1.15, 0.85, 1.15);
    k.box(m.trim, x, 0, z, 1.28, 0.1, 1.28, { cast: false });
    k.box(m.trim, x, 0.85, z, 1.22, 0.07, 1.22, { cast: false });
    k.cyl(bronze, x, 0.92, z, 0.3, 0.36, 0.1, { seg: 20 });
    if (variant === 0) {
      // Spiralling ribbon with orb.
      k.torus(bronze, x, 1.55, z, 0.32, 0.07, { rx: 0.5, ry: 0.4 });
      k.torus(bronze, x + 0.05, 1.95, z - 0.04, 0.24, 0.065, { rx: 1.1, ry: -0.4 });
      k.cone(bronze, x, 2.0, z, 0.18, 0.55);
      k.sph(bronze, x, 2.62, z, 0.14);
    } else if (variant === 1) {
      // Leaning deco figure.
      k.box(bronze, x, 1.02, z, 0.34, 0.92, 0.26, { rz: 0.1 });
      k.sph(bronze, x + 0.07, 2.06, z, 0.16);
      k.box(bronze, x - 0.3, 1.35, z, 0.16, 0.72, 0.18, { rz: 0.55 });
      k.box(bronze, x + 0.32, 1.32, z, 0.16, 0.7, 0.18, { rz: -0.62 });
    } else if (variant === 2) {
      // Twin arc gates.
      k.torus(bronze, x, 1.72, z, 0.42, 0.07, { rz: 0, rx: 0 });
      k.torus(bronze, x, 1.42, z, 0.28, 0.06, { rx: Math.PI / 2 });
      k.sph(bronze, x, 2.2, z, 0.12);
      k.cyl(bronze, x, 0.92, z, 0.05, 0.08, 0.5, { cast: false });
    } else {
      // Stepped ziggurat with sun disc.
      k.box(bronze, x, 0.92, z, 0.66, 0.22, 0.66);
      k.box(bronze, x, 1.14, z, 0.48, 0.22, 0.48);
      k.box(bronze, x, 1.36, z, 0.3, 0.26, 0.3);
      k.cyl(bronze, x, 1.68, z, 0.34, 0.34, 0.08, { rz: Math.PI / 2, cast: false });
      k.sph(k.glowMat(0xffd28a, 0.75), x, 1.98, z, 0.13, { cast: false });
    }
  };
  sculpture(-15.6, -10.8, 0);
  sculpture(-15.6, 9.8, 1);
  sculpture(15.6, 9.8, 2);
  sculpture(15.6, -10.8, 3);

  // ── Luggage cart (collider 6.4,4.0 1.3 x 2.2) ─────────────────────────────
  k.box(m.trimMatte, 6.4, 0.16, 4.0, 1.2, 0.09, 2.1);
  k.box(m.accentSoft, 6.4, 0.25, 4.0, 1.08, 0.05, 1.96, { cast: false });
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    k.cyl(m.brass, 6.4 + sx * 0.56, 0.25, 4.0 + sz * 0.98, 0.04, 0.04, 1.62);
    k.cyl(m.brass, 6.4 + sx * 0.56, 0.02, 4.0 + sz * 0.98, 0.1, 0.1, 0.06, { cast: false });
  }
  k.box(m.brass, 6.4, 1.87, 4.0, 1.24, 0.07, 0.08);
  k.box(m.brass, 6.4, 1.87, 4.0, 0.07, 0.07, 2.06);
  k.box(m.leather, 6.38, 0.3, 3.5, 0.9, 0.55, 0.62, { cast: true });
  k.box(m.leather, 6.38, 0.85, 3.5, 0.78, 0.5, 0.5);
  k.box(m.fabricDark, 6.42, 0.3, 4.3, 0.86, 0.45, 0.6);
  k.box(m.accentSoft, 6.42, 1.7, 3.6, 0.56, 0.86, 0.14, { ry: 0.08, cast: false });
  k.box(m.fabricLight, 6.3, 1.68, 3.85, 0.5, 0.8, 0.13, { ry: -0.06, cast: false });

  // ── East console + mirror (collider 16.2,-4.0 0.9 x 4.6) ──────────────────
  k.box(m.wood, 16.2, 0.78, -4.0, 0.86, 0.1, 4.4);
  k.box(m.marble, 16.2, 0.88, -4.0, 0.94, 0.05, 4.5);
  for (const z of [-5.95, -4.0, -2.05]) {
    k.box(m.wood, 16.2, 0.14, z, 0.72, 0.64, 0.12);
    k.box(m.brass, 16.2, 0.14, z, 0.76, 0.05, 0.16, { cast: false });
  }
  for (const sx of [-1, 1]) for (const z of [-6.0, -2.0]) k.cyl(m.brass, 16.2 + sx * 0.34, 0, z, 0.035, 0.028, 0.16, { cast: false });
  // Mirror frame and glass (east wall interior face x = 17).
  k.box(m.brass, halfW - 0.05, 1.3, -4.0, 0.07, 2.5, 3.5, { cast: false });
  k.box(m.mirror, halfW - 0.09, 1.42, -4.0, 0.03, 2.26, 3.24, { cast: false });
  k.box(m.trim, halfW - 0.1, 3.8, -4.0, 0.14, 0.12, 3.72, { cast: false });
  k.box(m.trim, halfW - 0.1, 1.3, -4.0, 0.14, 0.12, 3.72, { cast: false });
  const vaseLamp = (z, lit) => {
    k.cyl(m.brass, 16.2, 0.93, z, 0.14, 0.2, 0.06, { cast: false });
    k.cyl(lit ? warmGlow : m.accentSoft, 16.2, 0.99, z, 0.12, 0.2, 0.34, { cast: false });
    k.cyl(m.brass, 16.2, 1.33, z, 0.02, 0.02, 0.12, { cast: false });
  };
  vaseLamp(-5.3, false);
  vaseLamp(-2.7, true);

  // ── Elevator bank on the back wall (right of reception) ───────────────────
  for (let i = 0; i < 3; i += 1) {
    const ex = 10.4 + i * 1.9;
    k.box(m.dark, ex, 0, -halfD + 0.03, 1.62, 2.95, 0.12, { cast: false });
    k.box(m.trim, ex - 0.66, 0, -halfD + 0.1, 0.2, 2.86, 0.14, { cast: false });
    k.box(m.trim, ex + 0.66, 0, -halfD + 0.1, 0.2, 2.86, 0.14, { cast: false });
    k.box(m.trim, ex, 2.86, -halfD + 0.1, 1.54, 0.22, 0.14, { cast: false });
    k.box(m.brass, ex - 0.28, 0.06, -halfD + 0.11, 0.53, 2.66, 0.08, { cast: false });
    k.box(m.brass, ex + 0.28, 0.06, -halfD + 0.11, 0.53, 2.66, 0.08, { cast: false });
    k.box(m.trim, ex, 0.06, -halfD + 0.12, 0.03, 2.66, 0.1, { cast: false });
    k.box(warmGlow, ex, 3.14, -halfD + 0.12, 0.72, 0.26, 0.06, { cast: false });
    k.cyl(m.brass, ex + 1.02, 0.95, -halfD + 0.1, 0.1, 0.1, 0.34, { rz: Math.PI / 2, cast: false });
    k.sph(k.glowMat(0xffd28a, 1.1), ex + 1.02, 1.14, -halfD + 0.18, 0.045, { cast: false });
  }
  k.sign(
    signTexture('hotel-elevators', 'ELEVATORS', { bg: '#2e1a16', fg: '#f3dcab', glow: '#ffcf87', border: '#c9a15a', font: SERIF }),
    12.3, 3.75, -halfD + 0.06, 2.9, 0.78, { glow: 0.5, frameMat: m.brass },
  );
  // Floor directory plaque.
  k.box(m.woodDark, 8.2, 1.1, -halfD + 0.06, 1.3, 1.55, 0.08, { cast: false });
  k.box(m.brass, 8.2, 2.54, -halfD + 0.07, 1.4, 0.12, 0.1, { cast: false });
  for (let i = 0; i < 4; i += 1) k.box(m.white, 8.2, 1.25 + i * 0.32, -halfD + 0.11, 0.92, 0.09, 0.03, { cast: false });

  // ── Entry runner + deco urn lamps flanking the carpet ─────────────────────
  const runnerMat = k.textured('hotel-runner', patternTexture('hotel-runner', 'runner', ['#e9d9c2', '#c9a15a', '#7a263c', '#f4ead8']), { roughness: 0.95 });
  k.plane(runnerMat, 0, 0.01, 6.8, 2.7, 8.6, { rx: -Math.PI / 2 });
  for (const side of [-1, 1]) {
    const sx = side * 2.5;
    k.box(m.brass, sx, 2.25, halfD - 0.05, 0.3, 0.9, 0.06, { cast: false });
    k.box(m.trim, sx, 2.6, halfD - 0.1, 0.42, 0.1, 0.16, { cast: false });
    k.box(m.trim, sx, 2.8, halfD - 0.1, 0.42, 0.1, 0.16, { cast: false });
    k.cyl(warmGlow, sx, 2.42, halfD - 0.2, 0.16, 0.22, 0.36, { seg: 14, cast: false });
    k.cyl(m.brass, sx, 2.3, halfD - 0.2, 0.12, 0.16, 0.06, { seg: 14, cast: false });
    k.sph(warmGlow, sx, 2.92, halfD - 0.2, 0.1, { cast: false });
  }

  // ── Gallery wall (east wall near entry) ───────────────────────────────────
  k.sign(posterTexture('hotel', 'ocean-drive'), halfW - 0.03, 2.55, 8.0, 1.45, 2.0, { ry: -Math.PI / 2, glow: 0.2, frameMat: m.brass });
  k.sign(posterTexture('hotel', 'moonlight'), halfW - 0.03, 2.55, 5.5, 1.45, 2.0, { ry: -Math.PI / 2, glow: 0.2, frameMat: m.brass });
  k.sign(posterTexture('hotel', 'cabana'), halfW - 0.03, 2.55, 10.4, 1.45, 2.0, { ry: -Math.PI / 2, glow: 0.2, frameMat: m.brass });
  // West wall art above the sofas.
  k.sign(posterTexture('hotel', 'grand-hotel'), -halfW + 0.03, 3.4, -5.6, 1.5, 2.05, { ry: Math.PI / 2, glow: 0.2, frameMat: m.brass });
  k.sign(posterTexture('hotel', 'vice-beach'), -halfW + 0.03, 3.4, 5.2, 1.5, 2.05, { ry: Math.PI / 2, glow: 0.2, frameMat: m.brass });

  // ── LOD detail zones (small props only) ───────────────────────────────────
  k.use(k.zone('lounge'));
  k.cyl(m.brass, -14.0, 0.86, -2.4, 0.06, 0.09, 0.05, { cast: false });
  k.cyl(m.white, -14.0, 0.91, -2.4, 0.05, 0.04, 0.14, { cast: false });
  k.cyl(m.white, -7.2, 0.86, 1.4, 0.05, 0.045, 0.14, { cast: false });
  k.use(k.zone('reception'));
  for (let i = 0; i < 4; i += 1) {
    k.box(m.white, -8.2 + i * 1.8, 1.14, -8.55, 0.3, 0.02, 0.22, { ry: (i - 1.5) * 0.08, cast: false });
  }
  k.cyl(m.ceramic, -6.9, 1.13, -8.75, 0.07, 0.06, 0.1, { cast: false });
  k.use(k.zone('piano'));
  k.box(m.white, px - 0.15, 0.9, pz + 1.3, 0.42, 0.02, 0.3, { cast: false });
  k.box(m.fabricDark, px - 0.15, 0.92, pz + 1.3, 0.38, 0.015, 0.26, { cast: false });
  k.use(k.zone('elevators'));
  k.box(m.brass, 16.95, 1.6, -7.8, 0.05, 0.66, 0.5, { cast: false });
  k.use(k.zone('gallery'));
  k.cyl(m.brass, 16.0, 0.93, 7.4, 0.16, 0.12, 0.36, { cast: false });
  k.sph(k.glowMat(0xffd9a0, 0.9), 16.0, 1.36, 7.4, 0.11, { cast: false });
  k.use(k.group);
}
