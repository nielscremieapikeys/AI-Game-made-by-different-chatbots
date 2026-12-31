// Low-level road geometry writers. Every function appends non-indexed triangles to a
// GeoWriter (see meshBuilder.js); all shapes are pure and testable without a DOM.

export const ROAD_LIFT = 0.04;
export const SHOULDER_LIFT = 0.02;
export const SIDEWALK_LIFT = 0.17;
export const MARKING_LIFT = 0.012;
export const DECAL_LIFT = 0.018;
export const WHITE = [0.82, 0.82, 0.78];
export const YELLOW = [0.8, 0.62, 0.16];
export const GREEN = [0.17, 0.4, 0.29];
export const DARK = [0.1, 0.1, 0.11];

/** Decal atlas cells (4 columns x 2 rows). */
export const DECAL_CELLS = {
  straight: 0,
  left: 1,
  right: 2,
  straightLeft: 3,
  bike: 4,
  bus: 5,
  parking: 6,
  straightRight: 7,
};

function lateralVert(p, off, lift) {
  return [p.x - p.tz * off, p.y + lift, p.z + p.tx * off];
}

function uvOf(mode, pt, off, x, z, scale) {
  switch (mode) {
    case 'road':
      return pt ? [off / 8, (pt.s ?? 0) / 8] : [x / 8, z / 8];
    case 'sidewalk':
      return pt ? [off / 4, (pt.s ?? 0) / 4] : [x / 4, z / 4];
    case 'paint':
      return [off / (1.7 * scale), (pt.s ?? 0) / (1.7 * scale)];
    case 'bridge':
      return [off / 3, (pt.s ?? 0) / 3];
    case 'world8':
      return [x / 8, z / 8];
    case 'world4':
      return [x / 4, z / 4];
    case 'world3':
      return [x / 3, z / 3];
    case 'worldPaint':
      return [x / (1.7 * scale), z / (1.7 * scale)];
    default:
      return [0, 0];
  }
}

/** Ribbon between two lateral offsets following the road samples. */
export function writeRibbon(writer, points, offA, offB, lift, opts = {}) {
  if (!points || points.length < 2) return 0;
  const mode = opts.uv ?? 'none';
  const scale = opts.uvScale ?? 1;
  const color = opts.color ?? WHITE;
  const reverse = opts.flip === true || opts.up === false;
  const keepLateral = opts.lateral !== false;
  const latA = writer.lateral ? (keepLateral ? offA : 0) : 0;
  const latB = writer.lateral ? (keepLateral ? offB : 0) : 0;
  let triangles = 0;
  for (let i = 0; i < points.length - 1; i++) {
    const p0 = points[i];
    const p1 = points[i + 1];
    const a0 = lateralVert(p0, offA, lift);
    const b0 = lateralVert(p0, offB, lift);
    const a1 = lateralVert(p1, offA, lift);
    const b1 = lateralVert(p1, offB, lift);
    const ua0 = uvOf(mode, p0, offA, a0[0], a0[2], scale);
    const ub0 = uvOf(mode, p0, offB, b0[0], b0[2], scale);
    const ua1 = uvOf(mode, p1, offA, a1[0], a1[2], scale);
    const ub1 = uvOf(mode, p1, offB, b1[0], b1[2], scale);
    const verts = reverse
      ? [
          [a0, ua0, latA],
          [a1, ua1, latA],
          [b0, ub0, latB],
          [b0, ub0, latB],
          [a1, ua1, latA],
          [b1, ub1, latB],
        ]
      : [
          [a0, ua0, latA],
          [b0, ub0, latB],
          [a1, ua1, latA],
          [b0, ub0, latB],
          [b1, ub1, latB],
          [a1, ua1, latA],
        ];
    for (const [p, uv, lat] of verts) writer.vertex(p[0], p[1], p[2], uv[0], uv[1], color, lat);
    triangles += 2;
  }
  return triangles;
}

/** Vertical wall along the road at a fixed lateral offset. */
export function writeWall(writer, points, off, botLift, topLift, opts = {}) {
  if (!points || points.length < 2) return 0;
  const face = opts.face ?? 'road';
  const scale = opts.uvScale ?? 2;
  const color = opts.color ?? WHITE;
  let flip = face === 'out';
  if (off < 0) flip = !flip;
  let triangles = 0;
  for (let i = 0; i < points.length - 1; i++) {
    const p0 = points[i];
    const p1 = points[i + 1];
    const bot0 = [p0.x - p0.tz * off, p0.y + botLift, p0.z + p0.tx * off];
    const top0 = [p0.x - p0.tz * off, p0.y + topLift, p0.z + p0.tx * off];
    const bot1 = [p1.x - p1.tz * off, p1.y + botLift, p1.z + p1.tx * off];
    const top1 = [p1.x - p1.tz * off, p1.y + topLift, p1.z + p1.tx * off];
    const s0 = (p0.s ?? 0) / scale;
    const s1 = (p1.s ?? 0) / scale;
    const order = flip
      ? [
          [bot0, s0, 0],
          [bot1, s1, 0],
          [top0, s0, 1],
          [top0, s0, 1],
          [bot1, s1, 0],
          [top1, s1, 1],
        ]
      : [
          [bot0, s0, 0],
          [top0, s0, 1],
          [bot1, s1, 0],
          [top0, s0, 1],
          [top1, s1, 1],
          [bot1, s1, 0],
        ];
    for (const [p, u, v] of order) writer.vertex(p[0], p[1], p[2], u, v, color, writer.lateral ? 0 : 0);
    triangles += 2;
  }
  return triangles;
}

function pushRawQuad(writer, corners, uvs, color, lateral) {
  const idx = [0, 1, 2, 2, 1, 3];
  for (const i of idx) {
    const p = corners[i];
    const uv = uvs[i];
    writer.vertex(p[0], p[1], p[2], uv[0], uv[1], color, lateral);
  }
}

/** Flat quad from four corners; winding is corrected so the face points up. */
export function writeFlatQuad(writer, corners, uvs, opts = {}) {
  const [c0, c1, c2, c3] = corners;
  const e1x = c1[0] - c0[0];
  const e1y = c1[1] - c0[1];
  const e1z = c1[2] - c0[2];
  const e2x = c2[0] - c0[0];
  const e2y = c2[1] - c0[1];
  const e2z = c2[2] - c0[2];
  const ny = e1z * e2x - e1x * e2z;
  const color = opts.color ?? WHITE;
  const lateral = opts.lateral ?? 0;
  if (ny >= 0) {
    pushRawQuad(writer, [c0, c1, c2, c3], uvs, color, lateral);
  } else {
    // Reverse winding: (c0, c2, c1) and (c2, c3, c1).
    const cs = [c0, c2, c1, c3];
    const us = [uvs[0], uvs[2], uvs[1], uvs[3]];
    const idx = [0, 1, 2, 2, 1, 3];
    for (const i of idx) writer.vertex(cs[i][0], cs[i][1], cs[i][2], us[i][0], us[i][1], color, lateral);
  }
  return 2;
}

/** Flat rectangle centered at (cx, y, cz), oriented by along/right unit vectors. */
export function writeRect(writer, cx, y, cz, alongX, alongZ, rightX, rightZ, halfAlong, halfRight, opts = {}) {
  const yAt = opts.yAt;
  const yLift = opts.yLift ?? 0;
  const pt = (a, r) => {
    const x = cx + alongX * a + rightX * r;
    const z = cz + alongZ * a + rightZ * r;
    return [x, yAt ? yAt(x, z) + yLift : y, z];
  };
  const pBL = pt(-halfAlong, -halfRight);
  const pBR = pt(-halfAlong, halfRight);
  const pFL = pt(halfAlong, -halfRight);
  const pFR = pt(halfAlong, halfRight);
  let uvs;
  if (opts.uv) {
    const mode = opts.uv;
    const scale = opts.uvScale ?? 1;
    uvs = [pBL, pBR, pFL, pFR].map((p) => uvOf(mode, null, 0, p[0], p[2], scale));
  } else {
    uvs = [
      [0, 0],
      [1, 0],
      [0, 1],
      [1, 1],
    ];
  }
  return writeFlatQuad(writer, [pBL, pBR, pFL, pFR], uvs, opts);
}

/** Decal quad aligned with travel direction `along` mapped to an atlas cell. */
export function writeDecalQuad(writer, cx, y, cz, alongX, alongZ, halfAlong, halfWidth, cell, pad = 0.03) {
  const rightX = -alongZ;
  const rightZ = alongX;
  const pt = (a, r) => [cx + alongX * a + rightX * r, y, cz + alongZ * a + rightZ * r];
  const pBL = pt(-halfAlong, -halfWidth);
  const pBR = pt(-halfAlong, halfWidth);
  const pFL = pt(halfAlong, -halfWidth);
  const pFR = pt(halfAlong, halfWidth);
  const col = cell % 4;
  const row = Math.floor(cell / 4);
  const u0 = col * 0.25 + pad * 0.25;
  const u1 = (col + 1) * 0.25 - pad * 0.25;
  const vTop = 1 - row * 0.5 - pad * 0.5;
  const vBottom = 1 - (row + 1) * 0.5 + pad * 0.5;
  const uvs = [
    [u0, vBottom],
    [u1, vBottom],
    [u0, vTop],
    [u1, vTop],
  ];
  return writeFlatQuad(writer, [pBL, pBR, pFL, pFR], uvs, {});
}

/** Flat coloured disk (manhole covers). */
export function writeDisk(writer, cx, y, cz, radius, segments, color = DARK, opts = {}) {
  const n = Math.max(6, segments);
  const u0 = uvOf(opts.uv ?? 'worldPaint', null, 0, cx, cz, 1);
  for (let i = 0; i < n; i++) {
    const a0 = (i / n) * Math.PI * 2;
    const a1 = ((i + 1) / n) * Math.PI * 2;
    const p1 = [cx + Math.cos(a0) * radius, y, cz + Math.sin(a0) * radius];
    const p2 = [cx + Math.cos(a1) * radius, y, cz + Math.sin(a1) * radius];
    const tri = [[cx, y, cz], p2, p1];
    for (const p of tri) {
      const uv = uvOf(opts.uv ?? 'worldPaint', null, 0, p[0], p[2], 1);
      writer.vertex(p[0], p[1], p[2], uv[0] + (p[0] === cx ? 0 : 0.05), uv[1], color, 0);
    }
  }
  return n;
}

/** Box aligned with an arbitrary (along, right, up) frame. */
export function writeBoxAligned(writer, cx, cy, cz, alongX, alongZ, rightX, rightZ, halfAlong, halfRight, halfUp, opts = {}) {
  const color = opts.color ?? WHITE;
  const pt = (a, r, u) => [cx + alongX * a + rightX * r, cy + u, cz + alongZ * a + rightZ * r];
  const g = (a, r, u) => pt(a * halfAlong, r * halfRight, u * halfUp);
  const faces = [
    [g(-1, -1, 1), g(-1, 1, 1), g(1, 1, 1), g(1, -1, 1)],
    [g(-1, -1, -1), g(1, -1, -1), g(1, 1, -1), g(-1, 1, -1)],
    [g(1, -1, -1), g(1, 1, -1), g(1, 1, 1), g(1, -1, 1)],
    [g(-1, -1, -1), g(-1, -1, 1), g(-1, 1, 1), g(-1, 1, -1)],
    [g(-1, 1, -1), g(-1, 1, 1), g(1, 1, 1), g(1, 1, -1)],
    [g(-1, -1, -1), g(1, -1, -1), g(1, -1, 1), g(-1, -1, 1)],
  ];
  const uv = [
    [0, 0],
    [1, 0],
    [1, 1],
    [0, 1],
  ];
  for (const face of faces) pushRawQuad(writer, face, uv, color, 0);
  return 12;
}
