export const SCENE_WIDTH = 1920;
export const SCENE_HEIGHT = 1080;
export const TAU = Math.PI * 2;

export function clamp(value, min, max) {
  return Math.max(min, Math.min(max, value));
}

export function clamp01(value) {
  return clamp(Number.isFinite(value) ? value : 0, 0, 1);
}

export function lerp(from, to, amount) {
  return from + (to - from) * amount;
}

export function seg(progress, start, end) {
  if (end === start) return progress >= end ? 1 : 0;
  return clamp01((progress - start) / (end - start));
}

export function smooth(value) {
  const t = clamp01(value);
  return t * t * (3 - 2 * t);
}

export function smoothSeg(progress, start, end) {
  return smooth(seg(progress, start, end));
}

export function easeInOut(value) {
  const t = clamp01(value);
  return t < 0.5 ? 4 * t * t * t : 1 - ((-2 * t + 2) ** 3) / 2;
}

export function easeOutCubic(value) {
  const t = clamp01(value);
  return 1 - (1 - t) ** 3;
}

export function easeInCubic(value) {
  const t = clamp01(value);
  return t ** 3;
}

export function pulse(time, speed = 1, phase = 0) {
  return 0.5 + 0.5 * Math.sin(time * speed + phase);
}

export function seeded(index) {
  const value = Math.sin(index * 127.1 + 311.7) * 43758.5453;
  return value - Math.floor(value);
}

export function rgba(hex, alpha = 1) {
  if (typeof hex !== 'string' || hex[0] !== '#') return hex;
  let body = hex.slice(1);
  if (body.length === 3) body = body.split('').map((char) => char + char).join('');
  const number = Number.parseInt(body, 16);
  const red = (number >> 16) & 255;
  const green = (number >> 8) & 255;
  const blue = number & 255;
  return `rgba(${red},${green},${blue},${alpha})`;
}

export function roundRect(ctx, x, y, width, height, radius = 0) {
  const r = Math.min(Math.abs(radius), Math.abs(width) / 2, Math.abs(height) / 2);
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + width - r, y);
  ctx.quadraticCurveTo(x + width, y, x + width, y + r);
  ctx.lineTo(x + width, y + height - r);
  ctx.quadraticCurveTo(x + width, y + height, x + width - r, y + height);
  ctx.lineTo(x + r, y + height);
  ctx.quadraticCurveTo(x, y + height, x, y + height - r);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();
}

export function fillRoundRect(ctx, x, y, width, height, radius, fill, stroke = null, lineWidth = 1) {
  roundRect(ctx, x, y, width, height, radius);
  if (fill) {
    ctx.fillStyle = fill;
    ctx.fill();
  }
  if (stroke) {
    ctx.strokeStyle = stroke;
    ctx.lineWidth = lineWidth;
    ctx.stroke();
  }
}

export function circle(ctx, x, y, radius, fill) {
  ctx.beginPath();
  ctx.arc(x, y, Math.max(0, radius), 0, TAU);
  if (fill) {
    ctx.fillStyle = fill;
    ctx.fill();
  }
}

export function ellipse(ctx, x, y, radiusX, radiusY, fill, rotation = 0) {
  ctx.beginPath();
  ctx.ellipse(x, y, Math.max(0, radiusX), Math.max(0, radiusY), rotation, 0, TAU);
  if (fill) {
    ctx.fillStyle = fill;
    ctx.fill();
  }
}

export function glow(ctx, x, y, radius, color, alpha = 1) {
  if (!(radius > 0) || !(alpha > 0)) return;
  const gradient = ctx.createRadialGradient(x, y, 0, x, y, radius);
  gradient.addColorStop(0, rgba(color, alpha));
  gradient.addColorStop(0.45, rgba(color, alpha * 0.45));
  gradient.addColorStop(1, rgba(color, 0));
  ctx.fillStyle = gradient;
  ctx.beginPath();
  ctx.arc(x, y, radius, 0, TAU);
  ctx.fill();
}

export function glowEllipse(ctx, x, y, radiusX, radiusY, color, alpha = 1) {
  if (!(radiusX > 0) || !(radiusY > 0) || !(alpha > 0)) return;
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(radiusX, radiusY);
  const gradient = ctx.createRadialGradient(0, 0, 0, 0, 0, 1);
  gradient.addColorStop(0, rgba(color, alpha));
  gradient.addColorStop(0.5, rgba(color, alpha * 0.42));
  gradient.addColorStop(1, rgba(color, 0));
  ctx.fillStyle = gradient;
  ctx.beginPath();
  ctx.arc(0, 0, 1, 0, TAU);
  ctx.fill();
  ctx.restore();
}

export function drawLimb(ctx, fromX, fromY, toX, toY, width, color) {
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.beginPath();
  ctx.moveTo(fromX, fromY);
  ctx.lineTo(toX, toY);
  ctx.stroke();
}

/** Solve a two-bone limb (shoulder/hip -> joint -> hand/foot) with inverse kinematics. */
export function solveLimb(rootX, rootY, targetX, targetY, upper, lower, bend = 1) {
  const dx = targetX - rootX;
  const dy = targetY - rootY;
  const min = Math.abs(upper - lower) + 0.01;
  const max = upper + lower - 0.01;
  const distance = clamp(Math.hypot(dx, dy), min, max);
  const base = Math.atan2(dy, dx);
  const cosine = clamp((upper * upper + distance * distance - lower * lower) / (2 * upper * distance), -1, 1);
  const jointAngle = base + bend * Math.acos(cosine);
  return {
    x: rootX + Math.cos(jointAngle) * upper,
    y: rootY + Math.sin(jointAngle) * upper,
  };
}

export function drawArm(ctx, shoulderX, shoulderY, handX, handY, options = {}) {
  const {
    upper = 48,
    lower = 44,
    bend = 1,
    width = 21,
    sleeve = '#254e5c',
    sleeveShade = sleeve,
    forearm = sleeve,
    skin = '#c9926d',
    handRadius = width * 0.4,
  } = options;
  const elbow = solveLimb(shoulderX, shoulderY, handX, handY, upper, lower, bend);
  drawLimb(ctx, shoulderX, shoulderY, elbow.x, elbow.y, width, sleeveShade);
  drawLimb(ctx, elbow.x, elbow.y, handX, handY, width * 0.88, forearm);
  circle(ctx, handX, handY, handRadius, skin);
  return elbow;
}

export function drawLeg(ctx, hipX, hipY, footX, footY, options = {}) {
  const {
    upper = 66,
    lower = 66,
    bend = -1,
    width = 27,
    color = '#1a2430',
    shade = color,
    shoe = '#12151b',
    shoeSole = '#e6ded0',
    facing = 1,
  } = options;
  const knee = solveLimb(hipX, hipY, footX, footY - 6, upper, lower, bend);
  drawLimb(ctx, hipX, hipY, knee.x, knee.y, width, shade);
  drawLimb(ctx, knee.x, knee.y, footX, footY - 8, width * 0.86, color);
  ellipse(ctx, footX + facing * 9, footY - 4, 22, 8, shoe);
  ellipse(ctx, footX + facing * 9, footY - 1, 21, 3.5, shoeSole);
  return knee;
}

export function drawTorso(ctx, centerX, topY, bottomY, shoulderWidth, hipWidth, color, shade = null) {
  const halfShoulder = shoulderWidth / 2;
  const halfHip = hipWidth / 2;
  const radius = Math.min(shoulderWidth, hipWidth) * 0.26;
  const midY = topY + (bottomY - topY) * 0.6;
  const gradient = ctx.createLinearGradient(centerX - halfShoulder, topY, centerX + halfShoulder, bottomY);
  gradient.addColorStop(0, shade || color);
  gradient.addColorStop(0.42, color);
  gradient.addColorStop(1, shade ? rgba(shade, 0.92) : color);
  ctx.fillStyle = gradient;
  ctx.beginPath();
  ctx.moveTo(centerX - halfShoulder + radius, topY);
  ctx.lineTo(centerX + halfShoulder - radius, topY);
  ctx.quadraticCurveTo(centerX + halfShoulder, topY, centerX + halfShoulder, topY + radius);
  ctx.quadraticCurveTo(centerX + halfShoulder * 0.92, midY, centerX + halfHip, bottomY);
  ctx.quadraticCurveTo(centerX, bottomY + 8, centerX - halfHip, bottomY);
  ctx.quadraticCurveTo(centerX - halfShoulder * 0.92, midY, centerX - halfShoulder, topY + radius);
  ctx.quadraticCurveTo(centerX - halfShoulder, topY, centerX - halfShoulder + radius, topY);
  ctx.closePath();
  ctx.fill();
}

/**
 * Stylised side/three-quarter head. The face points toward +x and is mirrored by facing.
 */
export function drawHead(ctx, x, y, radius, options = {}) {
  const {
    facing = 1,
    skin = '#d2a07c',
    hair = '#231b1c',
    style = 'short',
    hat = null,
    hatColor = '#1a2232',
    glasses = false,
    smile = 0.25,
    mouthColor = '#8a4e46',
  } = options;
  const r = radius;
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(facing, 1);

  if (style === 'bun') {
    circle(ctx, -r * 0.72, -r * 0.74, r * 0.42, hair);
  }
  if (style === 'long') {
    ctx.fillStyle = hair;
    ctx.beginPath();
    ctx.moveTo(-r * 0.9, -r * 0.1);
    ctx.quadraticCurveTo(-r * 1.25, r * 0.8, -r * 0.72, r * 1.55);
    ctx.lineTo(-r * 0.2, r * 1.35);
    ctx.quadraticCurveTo(-r * 0.62, r * 0.7, -r * 0.5, 0);
    ctx.closePath();
    ctx.fill();
  }

  ellipse(ctx, -r * 0.8, r * 0.1, r * 0.16, r * 0.24, skin);
  const face = ctx.createLinearGradient(-r, 0, r, 0);
  face.addColorStop(0, skin);
  face.addColorStop(0.62, skin);
  face.addColorStop(1, '#f0c4a0');
  ellipse(ctx, 0, 0, r * 0.8, r, face);
  const shade = ctx.createLinearGradient(-r, 0, r, 0);
  shade.addColorStop(0, 'rgba(28,12,18,0.28)');
  shade.addColorStop(0.5, 'rgba(28,12,18,0)');
  shade.addColorStop(1, 'rgba(255,255,255,0.08)');
  ellipse(ctx, 0, 0, r * 0.8, r, shade);

  if (!hat) {
    ctx.fillStyle = hair;
    if (style === 'curly') {
      const curls = [
        [-0.78, -0.48, 0.42], [-0.48, -0.86, 0.46], [0.02, -1.02, 0.46],
        [0.48, -0.86, 0.42], [0.72, -0.5, 0.34], [-0.88, 0.06, 0.28],
      ];
      for (const [cx, cy, cr] of curls) circle(ctx, cx * r, cy * r, cr * r, hair);
    } else {
      ctx.beginPath();
      ctx.moveTo(-r * 0.88, -r * 0.02);
      ctx.quadraticCurveTo(-r * 0.98, -r * 1.08, 0, -r * 1.08);
      ctx.quadraticCurveTo(r * 0.76, -r * 1.08, r * 0.82, -r * 0.34);
      ctx.quadraticCurveTo(r * 0.42, -r * 0.66, r * 0.02, -r * 0.62);
      ctx.quadraticCurveTo(-r * 0.42, -r * 0.6, -r * 0.52, -r * 0.24);
      ctx.quadraticCurveTo(-r * 0.62, -r * 0.1, -r * 0.88, -r * 0.02);
      ctx.closePath();
      ctx.fill();
    }
  } else if (hat === 'beanie') {
    ctx.fillStyle = hatColor;
    ctx.beginPath();
    ctx.arc(0, -r * 0.28, r * 0.95, Math.PI, 0);
    ctx.closePath();
    ctx.fill();
    fillRoundRect(ctx, -r * 0.98, -r * 0.38, r * 1.96, r * 0.46, r * 0.14, hatColor);
    fillRoundRect(ctx, -r * 0.98, -r * 0.1, r * 1.96, r * 0.08, r * 0.03, 'rgba(255,255,255,0.16)');
  } else if (hat === 'cap') {
    ctx.fillStyle = hatColor;
    ctx.beginPath();
    ctx.arc(0, -r * 0.3, r * 0.92, Math.PI, 0);
    ctx.closePath();
    ctx.fill();
    ellipse(ctx, r * 0.72, -r * 0.24, r * 0.55, r * 0.13, hatColor);
  } else if (hat === 'sunhat') {
    ctx.fillStyle = hatColor;
    ellipse(ctx, 0, -r * 0.42, r * 1.5, r * 0.28, hatColor);
    ctx.beginPath();
    ctx.arc(0, -r * 0.4, r * 0.82, Math.PI, 0);
    ctx.closePath();
    ctx.fill();
    fillRoundRect(ctx, -r * 0.82, -r * 0.62, r * 1.64, r * 0.14, r * 0.05, 'rgba(255,255,255,0.2)');
  } else if (hat === 'visor') {
    ctx.fillStyle = hatColor;
    ctx.beginPath();
    ctx.arc(0, -r * 0.34, r * 0.92, Math.PI, 0);
    ctx.closePath();
    ctx.fill();
    ellipse(ctx, r * 0.86, -r * 0.36, r * 0.62, r * 0.13, hatColor);
    fillRoundRect(ctx, -r * 0.94, -r * 0.26, r * 1.88, r * 0.22, r * 0.08, hatColor);
  }

  ellipse(ctx, r * 0.72, r * 0.12, r * 0.14, r * 0.19, rgba('#7c4b39', 0.5));
  circle(ctx, r * 0.36, -r * 0.08, Math.max(1.3, r * 0.075), '#1c1516');
  ctx.strokeStyle = rgba(hair, 0.9);
  ctx.lineWidth = Math.max(1, r * 0.075);
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(r * 0.14, -r * 0.3);
  ctx.quadraticCurveTo(r * 0.38, -r * 0.38, r * 0.62, -r * 0.26);
  ctx.stroke();
  ctx.strokeStyle = mouthColor;
  ctx.lineWidth = Math.max(1, r * 0.06);
  ctx.beginPath();
  ctx.moveTo(r * 0.32, r * 0.48);
  ctx.quadraticCurveTo(r * 0.46, r * (0.56 + smile * 0.14), r * 0.62, r * 0.45);
  ctx.stroke();
  if (glasses) {
    ctx.strokeStyle = 'rgba(22,26,34,0.86)';
    ctx.lineWidth = Math.max(1.2, r * 0.07);
    circle(ctx, r * 0.36, -r * 0.08, r * 0.24, null);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(r * 0.12, -r * 0.1);
    ctx.lineTo(-r * 0.76, -r * 0.04);
    ctx.stroke();
  }
  ctx.restore();
}

export function drawStar(ctx, x, y, outer, inner, points, fill, rotation = 0) {
  ctx.beginPath();
  for (let index = 0; index < points * 2; index += 1) {
    const radius = index % 2 === 0 ? outer : inner;
    const angle = rotation + (index * Math.PI) / points - Math.PI / 2;
    const px = x + Math.cos(angle) * radius;
    const py = y + Math.sin(angle) * radius;
    if (index === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
  ctx.fillStyle = fill;
  ctx.fill();
}
