import {
  SCENE_WIDTH as W,
  SCENE_HEIGHT as H,
  TAU,
  clamp01,
  lerp,
  seg,
  smooth,
  smoothSeg,
  pulse,
  seeded,
  rgba,
  roundRect,
  fillRoundRect,
  circle,
  ellipse,
  glow,
  glowEllipse,
  drawArm,
  drawLeg,
  drawHead,
  drawTorso,
  drawStar,
} from './sceneKit.js';

const MACHINE_TOP = 392;
const MACHINE_BOTTOM = 886;
const WIN_STOP = 0.56;
const SYMBOLS = ['7', 'bell', 'cherry', 'diamond', 'bar', 'star', 'fruit'];

const MACHINES = [
  {
    x: 330, title: 'LUCKY 7', accent: '#ffd36e', stop: 0.34, final: ['bell', 'cherry', '7'],
    theme: ['#ff4f9f', '#6a1b56', '#24102d'],
  },
  {
    x: 720, title: 'GOLD BELL', accent: '#ffd078', stop: 0.29, final: ['bar', 'bell', 'bar'],
    theme: ['#ff9b3d', '#7d2d1c', '#26101c'],
  },
  {
    x: 1090, title: 'DIAMOND', accent: '#86efff', stop: WIN_STOP, final: ['7', '7', '7'], jackpot: true,
    theme: ['#27c4dc', '#0d4f6d', '#101b34'],
  },
  {
    x: 1500, title: 'NEON FRUIT', accent: '#ff9de2', stop: 0.4, final: ['cherry', 'star', 'cherry'],
    theme: ['#b56cff', '#4a1d7b', '#1c0d33'],
  },
];

export function drawCasinoFloor(ctx, { time = 0, p = 0 } = {}) {
  const t = Math.max(0, Number(time) || 0);
  const prog = clamp01(p);

  drawBackdrop(ctx, t);
  drawArches(ctx, t);
  drawChandeliers(ctx, t);
  drawCarpet(ctx, t);

  for (let index = 0; index < MACHINES.length; index += 1) {
    const machine = MACHINES[index];
    drawSlotMachine(ctx, machine, index, { time: t, p: prog });
  }

  drawJackpotBurst(ctx, t, prog);

  for (let index = 0; index < MACHINES.length; index += 1) {
    const machine = MACHINES[index];
    const playerX = machine.x - 172;
    drawStool(ctx, playerX, index);
    drawGambler(ctx, playerX, 1018, {
      variant: ['press', 'suit', 'winner', 'grandma'][index],
      machineX: machine.x,
      time: t,
      p: prog,
      index,
    });
  }

  drawHaze(ctx, t);
}

function drawBackdrop(ctx, t) {
  const wall = ctx.createLinearGradient(0, 0, 0, 900);
  wall.addColorStop(0, '#120716');
  wall.addColorStop(0.28, '#2c0e2d');
  wall.addColorStop(0.58, '#3d152f');
  wall.addColorStop(0.82, '#24101f');
  wall.addColorStop(1, '#140916');
  ctx.fillStyle = wall;
  ctx.fillRect(0, 0, W, H);

  // Ceiling molding.
  fillRoundRect(ctx, 0, 0, W, 56, 0, '#09040d');
  fillRoundRect(ctx, 0, 52, W, 10, 5, 'rgba(231,184,110,0.45)');
  fillRoundRect(ctx, 0, 68, W, 4, 2, 'rgba(231,184,110,0.2)');

  // Decorative side panels with gold inlays.
  for (const side of [0, 1]) {
    const x = side === 0 ? 20 : W - 190;
    fillRoundRect(ctx, x, 140, 170, 620, 16, 'rgba(17,7,22,0.6)', 'rgba(231,184,110,0.25)', 2);
    for (let index = 0; index < 4; index += 1) {
      const y = 178 + index * 142;
      ctx.strokeStyle = 'rgba(231,184,110,0.24)';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(x + 24, y + 80);
      ctx.lineTo(x + 85, y);
      ctx.lineTo(x + 146, y + 80);
      ctx.lineTo(x + 85, y + 160);
      ctx.closePath();
      ctx.stroke();
      fillRoundRect(ctx, x + 74, y + 68, 22, 22, 4, 'rgba(255,120,190,0.18)');
    }
  }

  // Wall sconces.
  for (const x of [105, W - 105]) {
    glow(ctx, x, 390, 150, '#ffad66', 0.35);
    fillRoundRect(ctx, x - 24, 372, 48, 12, 6, '#c9954e');
    ellipse(ctx, x, 360, 18, 26, 'rgba(255,212,142,0.85)');
    glow(ctx, x, 360, 60, '#ffe2ac', 0.45);
  }

  // Tiny dust/bokeh in the warm air.
  for (let index = 0; index < 26; index += 1) {
    const x = seeded(index + 4) * W;
    const y = 100 + seeded(index + 21) * 520;
    const alpha = (0.06 + seeded(index + 9) * 0.1) * (0.6 + Math.sin(t * 0.8 + index) * 0.4);
    circle(ctx, x, y, 2 + seeded(index + 12) * 4, rgba(index % 2 ? '#ffb4de' : '#ffd899', alpha));
  }
}

function drawArches(ctx, t) {
  const arches = [
    [470, 176, 430, 460, '#3d1c2d', '#1d0d1c', '#e8b66f'],
    [965, 150, 470, 486, '#4a1b3a', '#220d21', '#ffb6df'],
    [1465, 176, 430, 460, '#3d1c2d', '#1d0d1c', '#e8b66f'],
  ];
  for (const [cx, top, width, height, colorA, colorB, accent] of arches) {
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(cx - width / 2, top + height);
    ctx.lineTo(cx - width / 2, top + width / 2);
    ctx.arc(cx, top + width / 2, width / 2, Math.PI, 0);
    ctx.lineTo(cx + width / 2, top + height);
    ctx.closePath();
    const fill = ctx.createLinearGradient(0, top, 0, top + height);
    fill.addColorStop(0, colorA);
    fill.addColorStop(1, colorB);
    ctx.fillStyle = fill;
    ctx.fill();
    ctx.strokeStyle = 'rgba(230,184,110,0.8)';
    ctx.lineWidth = 9;
    ctx.stroke();
    ctx.strokeStyle = rgba(accent, 0.55);
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(cx - width / 2 + 22, top + height);
    ctx.lineTo(cx - width / 2 + 22, top + width / 2);
    ctx.arc(cx, top + width / 2, width / 2 - 22, Math.PI, 0);
    ctx.lineTo(cx + width / 2 - 22, top + height);
    ctx.stroke();
    // Sunburst gold ribs in the arch crown.
    for (let ray = 0; ray < 7; ray += 1) {
      const angle = Math.PI + (ray + 1) * (Math.PI / 8);
      const inner = width * 0.2;
      const outer = width / 2 - 30;
      ctx.strokeStyle = rgba(accent, 0.2);
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(cx + Math.cos(angle) * inner, top + width / 2 + Math.sin(angle) * inner);
      ctx.lineTo(cx + Math.cos(angle) * outer, top + width / 2 + Math.sin(angle) * outer);
      ctx.stroke();
    }
    ctx.restore();
  }

  // Glowing CASINO sign on the center arch.
  ctx.save();
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = '700 88px Georgia, "Times New Roman", serif';
  const sign = ctx.createLinearGradient(0, 206, 0, 294);
  sign.addColorStop(0, '#fff7d4');
  sign.addColorStop(0.45, '#ffd074');
  sign.addColorStop(1, '#ff5f9d');
  ctx.fillStyle = sign;
  ctx.shadowColor = 'rgba(255,92,158,0.85)';
  ctx.shadowBlur = 36;
  ctx.fillText('CASINO', 965, 258);
  ctx.shadowBlur = 0;
  ctx.font = '600 16px Georgia, serif';
  ctx.fillStyle = 'rgba(255,225,186,0.78)';
  ctx.fillText('L U C K Y   N I G H T S', 965, 312);
  ctx.restore();

  // Small marquee lights under the arches.
  for (let index = 0; index < 24; index += 1) {
    const x = 250 + index * 64;
    const lit = (Math.floor(t * 6) + index) % 3 === 0;
    const y = 340;
    glow(ctx, x, y, lit ? 22 : 10, '#ffd690', lit ? 0.4 : 0.18);
    circle(ctx, x, y, 4.5, lit ? '#fff3cd' : 'rgba(255,225,170,0.35)');
  }
}

function drawChandeliers(ctx, t) {
  drawChandelier(ctx, 250, 34, 0.9, t, '#ffcf86');
  drawChandelier(ctx, 965, 24, 1.05, t, '#ffb9de');
  drawChandelier(ctx, 1680, 34, 0.9, t, '#ffcf86');
}

function drawChandelier(ctx, x, y, scale, t, color) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);
  glow(ctx, 0, 70, 210, color, 0.22);

  // Chain.
  ctx.strokeStyle = 'rgba(226,186,120,0.75)';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(0, -30);
  ctx.lineTo(0, 34);
  ctx.stroke();

  // Gold tiers.
  for (let tier = 0; tier < 3; tier += 1) {
    const width = 68 + tier * 54;
    const ty = 58 + tier * 30;
    ctx.strokeStyle = tier % 2 === 0 ? '#e7c27c' : '#c99a55';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.ellipse(0, ty, width / 2, 11, 0, 0, TAU);
    ctx.stroke();
    // Crystal drops.
    const drops = 6 + tier * 3;
    for (let index = 0; index < drops; index += 1) {
      const angle = (index / drops) * Math.PI + Math.PI;
      const dx = Math.cos(angle) * (width / 2 - 4);
      const dy = ty + 9 + Math.sin(t * 1.3 + index + tier) * 1.5;
      const sparkle = 0.55 + 0.45 * pulse(t, 2.4 + tier, index * 1.7);
      ctx.strokeStyle = 'rgba(255,226,178,0.5)';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(dx, ty);
      ctx.lineTo(dx, dy + 12);
      ctx.stroke();
      ctx.fillStyle = rgba('#fff1d6', 0.6 + sparkle * 0.35);
      ctx.beginPath();
      ctx.moveTo(dx, dy + 22);
      ctx.lineTo(dx + 5, dy + 12);
      ctx.lineTo(dx, dy + 2);
      ctx.lineTo(dx - 5, dy + 12);
      ctx.closePath();
      ctx.fill();
    }
  }
  // Central lamp cluster.
  for (let index = 0; index < 5; index += 1) {
    const lx = -44 + index * 22;
    const ly = 44 + (index % 2) * 10;
    glow(ctx, lx, ly, 34, '#fff0c6', 0.55);
    ellipse(ctx, lx, ly, 6, 12, 'rgba(255,244,214,0.9)');
  }
  // Sparkle stars.
  for (let index = 0; index < 5; index += 1) {
    const sx = -78 + seeded(index + 2) * 156;
    const sy = 50 + seeded(index + 8) * 100;
    const twinkle = pulse(t, 2 + seeded(index) * 2, index);
    if (twinkle > 0.55) drawStar(ctx, sx, sy, 6 + twinkle * 4, 2, 4, rgba('#fff7e0', 0.7 * twinkle), 0.3);
  }
  ctx.restore();
}

function drawCarpet(ctx, t) {
  const floor = ctx.createLinearGradient(0, 860, 0, H);
  floor.addColorStop(0, '#3a1137');
  floor.addColorStop(0.4, '#250d29');
  floor.addColorStop(1, '#100713');
  ctx.fillStyle = floor;
  ctx.fillRect(0, 860, W, H - 860);

  // Art-deco fan pattern.
  ctx.save();
  const centerX = 960;
  const centerY = 1130;
  for (let ring = 1; ring < 7; ring += 1) {
    ctx.strokeStyle = ring % 2 === 0 ? 'rgba(238,188,112,0.18)' : 'rgba(255,126,200,0.14)';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(centerX, centerY, ring * 118, Math.PI * 1.08, Math.PI * 1.92);
    ctx.stroke();
  }
  for (let ray = 0; ray < 15; ray += 1) {
    const angle = Math.PI + (ray + 1) * (Math.PI / 16);
    ctx.strokeStyle = 'rgba(238,188,112,0.1)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(centerX + Math.cos(angle) * 140, centerY + Math.sin(angle) * 140);
    ctx.lineTo(centerX + Math.cos(angle) * 900, centerY + Math.sin(angle) * 900);
    ctx.stroke();
  }
  ctx.restore();

  // Colored glow pools under every machine.
  for (let index = 0; index < MACHINES.length; index += 1) {
    const machine = MACHINES[index];
    glowEllipse(ctx, machine.x, 924, 190, 28, '#000000', 0.5);
    const wins = machine.jackpot && t >= 0;
    glowEllipse(ctx, machine.x, 914, 170, 22, machine.accent, wins ? 0.18 : 0.12);
  }
}

function drawSlotSymbol(ctx, name, x, y, size) {
  ctx.save();
  switch (name) {
    case '7': {
      ctx.font = `900 ${Math.round(size * 1.12)}px Georgia, "Times New Roman", serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      const fill = ctx.createLinearGradient(0, y - size * 0.55, 0, y + size * 0.55);
      fill.addColorStop(0, '#fff3b0');
      fill.addColorStop(0.42, '#ffc845');
      fill.addColorStop(1, '#ff523c');
      ctx.fillStyle = fill;
      ctx.strokeStyle = 'rgba(117,24,30,0.55)';
      ctx.lineWidth = Math.max(2, size * 0.055);
      ctx.strokeText('7', x, y + 2);
      ctx.fillText('7', x, y + 2);
      break;
    }
    case 'diamond': {
      const r = size * 0.46;
      const fill = ctx.createLinearGradient(x - r, y - r, x + r, y + r);
      fill.addColorStop(0, '#e6ffff');
      fill.addColorStop(0.45, '#6de7f8');
      fill.addColorStop(1, '#1b84bd');
      ctx.fillStyle = fill;
      ctx.beginPath();
      ctx.moveTo(x, y - r * 1.05);
      ctx.lineTo(x + r * 0.85, y - r * 0.2);
      ctx.lineTo(x, y + r * 1.08);
      ctx.lineTo(x - r * 0.85, y - r * 0.2);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = 'rgba(255,255,255,0.75)';
      ctx.lineWidth = Math.max(1.4, size * 0.04);
      ctx.beginPath();
      ctx.moveTo(x - r * 0.85, y - r * 0.2);
      ctx.lineTo(x + r * 0.85, y - r * 0.2);
      ctx.moveTo(x, y - r * 1.05);
      ctx.lineTo(x - r * 0.3, y - r * 0.2);
      ctx.lineTo(x, y + r * 1.08);
      ctx.lineTo(x + r * 0.3, y - r * 0.2);
      ctx.closePath();
      ctx.stroke();
      break;
    }
    case 'star': {
      const fill = ctx.createLinearGradient(x, y - size * 0.5, x, y + size * 0.5);
      fill.addColorStop(0, '#fff7c3');
      fill.addColorStop(0.55, '#ffd04f');
      fill.addColorStop(1, '#e8921f');
      drawStar(ctx, x, y, size * 0.52, size * 0.24, 5, fill);
      break;
    }
    case 'bell': {
      const r = size * 0.48;
      const fill = ctx.createLinearGradient(x - r, y - r, x + r, y + r);
      fill.addColorStop(0, '#fff1b1');
      fill.addColorStop(0.5, '#f3b83d');
      fill.addColorStop(1, '#a56317');
      ctx.fillStyle = fill;
      ctx.beginPath();
      ctx.moveTo(x - r * 0.72, y + r * 0.5);
      ctx.quadraticCurveTo(x - r * 0.62, y - r * 0.5, x, y - r * 0.92);
      ctx.quadraticCurveTo(x + r * 0.62, y - r * 0.5, x + r * 0.72, y + r * 0.5);
      ctx.closePath();
      ctx.fill();
      fillRoundRect(ctx, x - r * 0.9, y + r * 0.42, r * 1.8, r * 0.3, r * 0.14, '#8c5215');
      circle(ctx, x, y + r * 0.85, r * 0.22, '#6f3e10');
      fillRoundRect(ctx, x - r * 0.5, y - r * 0.5, r * 0.18, r * 0.65, r * 0.09, 'rgba(255,255,255,0.55)');
      circle(ctx, x, y - r * 1.02, r * 0.16, '#ffe8a2');
      break;
    }
    case 'cherry': {
      const r = size * 0.3;
      ctx.strokeStyle = '#4e7a3b';
      ctx.lineWidth = Math.max(2, size * 0.07);
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(x - r * 0.65, y + r * 0.25);
      ctx.quadraticCurveTo(x - r * 0.1, y - r * 1.1, x + r * 0.35, y - r * 1.25);
      ctx.moveTo(x + r * 0.6, y + r * 0.3);
      ctx.quadraticCurveTo(x + r * 0.5, y - r * 0.8, x + r * 0.35, y - r * 1.25);
      ctx.stroke();
      ellipse(ctx, x + r * 0.9, y - r * 1.2, r * 0.55, r * 0.26, '#5b9141', -0.4);
      for (const [cx, cy] of [[x - r * 0.65, y + r * 0.65], [x + r * 0.6, y + r * 0.7]]) {
        const fill = ctx.createRadialGradient(cx - r * 0.25, cy - r * 0.3, r * 0.08, cx, cy, r);
        fill.addColorStop(0, '#ff9c9c');
        fill.addColorStop(0.45, '#ef3d50');
        fill.addColorStop(1, '#9d1429');
        circle(ctx, cx, cy, r, fill);
        circle(ctx, cx - r * 0.3, cy - r * 0.35, r * 0.2, 'rgba(255,255,255,0.55)');
      }
      break;
    }
    case 'bar': {
      fillRoundRect(ctx, x - size * 0.45, y - size * 0.24, size * 0.9, size * 0.48, size * 0.1, '#241522');
      fillRoundRect(ctx, x - size * 0.38, y - size * 0.17, size * 0.76, size * 0.34, size * 0.06, '#d84545');
      ctx.fillStyle = '#fff6da';
      ctx.font = `800 ${Math.round(size * 0.3)}px Georgia, serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('BAR', x, y + 2);
      break;
    }
    case 'fruit': {
      const r = size * 0.4;
      const fill = ctx.createRadialGradient(x - r * 0.3, y - r * 0.35, r * 0.1, x, y, r);
      fill.addColorStop(0, '#ffe3a1');
      fill.addColorStop(0.5, '#ffab3e');
      fill.addColorStop(1, '#d85e1b');
      circle(ctx, x, y + r * 0.1, r, fill);
      ellipse(ctx, x + r * 0.45, y - r * 0.85, r * 0.55, r * 0.25, '#5e994a', -0.45);
      fillRoundRect(ctx, x - r * 0.12, y - r * 1.0, r * 0.2, r * 0.42, r * 0.08, '#75502d');
      circle(ctx, x - r * 0.34, y - r * 0.2, r * 0.18, 'rgba(255,255,255,0.45)');
      break;
    }
    default:
      circle(ctx, x, y, size * 0.3, '#ffd36e');
  }
  ctx.restore();
}

function drawSlotMachine(ctx, machine, index, { time, p }) {
  const { x, title, accent, theme, stop, final, jackpot } = machine;
  const half = 150;
  const won = Boolean(jackpot) && p >= stop;
  const stopBounce = p >= stop ? Math.max(0, 1 - (p - stop) / 0.045) : 0;
  const bounceY = -Math.sin(stopBounce * Math.PI) * 8;

  ctx.save();
  ctx.translate(0, bounceY);

  // Body cabinet.
  const cabinet = ctx.createLinearGradient(x - half, MACHINE_TOP, x + half, MACHINE_BOTTOM);
  cabinet.addColorStop(0, theme[0]);
  cabinet.addColorStop(0.48, theme[1]);
  cabinet.addColorStop(1, theme[2]);
  fillRoundRect(ctx, x - half, MACHINE_TOP + 34, half * 2, MACHINE_BOTTOM - MACHINE_TOP - 28, 30, cabinet, rgba(accent, 0.55), 3);
  // Side trims.
  fillRoundRect(ctx, x - half + 12, MACHINE_TOP + 62, 12, 422, 6, rgba(accent, 0.4));
  fillRoundRect(ctx, x + half - 24, MACHINE_TOP + 62, 12, 422, 6, rgba(accent, 0.32));

  // Marquee header.
  const marquee = ctx.createLinearGradient(0, MACHINE_TOP, 0, MACHINE_TOP + 102);
  if (won) {
    const flash = Math.floor(time * 9) % 2 === 0;
    marquee.addColorStop(0, flash ? '#fff8d4' : '#ffdf7e');
    marquee.addColorStop(0.5, flash ? '#ffd36a' : '#ff7eb5');
    marquee.addColorStop(1, '#e3437e');
  } else {
    marquee.addColorStop(0, '#fff0cb');
    marquee.addColorStop(0.45, accent);
    marquee.addColorStop(1, theme[1]);
  }
  fillRoundRect(ctx, x - half - 6, MACHINE_TOP, half * 2 + 12, 104, 26, marquee, '#ffe1a3', 3);
  if (won) glow(ctx, x, MACHINE_TOP + 50, 190, '#ffe38a', 0.45 + 0.2 * Math.sin(time * 14));

  // Marquee chasing bulbs.
  for (let bulb = 0; bulb < 12; bulb += 1) {
    const bx = x - half + 18 + bulb * ((half * 2 - 36) / 11);
    const lit = won ? (Math.floor(time * 14) + bulb) % 2 === 0 : (Math.floor(time * 6) + index + bulb) % 3 === 0;
    circle(ctx, bx, MACHINE_TOP + 10, 5, lit ? '#fff7d7' : 'rgba(255,235,190,0.28)');
    if (lit) glow(ctx, bx, MACHINE_TOP + 10, 16, '#fff0bf', 0.5);
  }
  for (let bulb = 0; bulb < 4; bulb += 1) {
    for (const side of [-1, 1]) {
      const bx = x + side * (half - 3);
      const by = MACHINE_TOP + 28 + bulb * 20;
      const lit = (Math.floor(time * 8) + bulb + index) % 3 === 0;
      circle(ctx, bx, by, 4, lit ? '#fff7d7' : 'rgba(255,235,190,0.25)');
    }
  }

  // Machine title / jackpot text.
  ctx.save();
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = `700 ${won ? 42 : 34}px Georgia, "Times New Roman", serif`;
  const textFill = ctx.createLinearGradient(0, MACHINE_TOP + 28, 0, MACHINE_TOP + 82);
  textFill.addColorStop(0, '#fffdf2');
  textFill.addColorStop(1, won ? '#7d1f4a' : '#4b1638');
  ctx.fillStyle = textFill;
  ctx.shadowColor = 'rgba(255,244,210,0.55)';
  ctx.shadowBlur = 12;
  ctx.fillText(won ? 'JACKPOT!' : title, x, MACHINE_TOP + 56);
  ctx.restore();

  // Screen bezel.
  fillRoundRect(ctx, x - 124, 500, 248, 246, 22, '#130c18', rgba(accent, 0.7), 3);
  fillRoundRect(ctx, x - 118, 506, 236, 60, 12, 'rgba(255,255,255,0.04)');

  // Reels.
  const reelW = 66;
  const reelH = 178;
  const gap = 8;
  const startX = x - (reelW * 3 + gap * 2) / 2;
  const topY = 520;
  const spinning = p < stop;
  const spinSpeed = 520 + index * 34;
  const cycleStep = 82;
  for (let reel = 0; reel < 3; reel += 1) {
    const rx = startX + reel * (reelW + gap);
    fillRoundRect(ctx, rx, topY, reelW, reelH, 11, '#f7edd8');
    ctx.save();
    roundRect(ctx, rx, topY, reelW, reelH, 11);
    ctx.clip();
    const reelBg = ctx.createLinearGradient(0, topY, 0, topY + reelH);
    reelBg.addColorStop(0, '#cdbfa2');
    reelBg.addColorStop(0.18, '#fff8e8');
    reelBg.addColorStop(0.82, '#fff8e8');
    reelBg.addColorStop(1, '#c7b797');
    ctx.fillStyle = reelBg;
    ctx.fillRect(rx, topY, reelW, reelH);

    if (spinning) {
      const offset = (time * spinSpeed + reel * 41 + index * 67) % cycleStep;
      const baseIndex = Math.floor((time * spinSpeed + reel * 41 + index * 67) / cycleStep);
      for (let slot = -1; slot < 4; slot += 1) {
        const symbol = SYMBOLS[((baseIndex + reel * 2 + slot) % SYMBOLS.length + SYMBOLS.length) % SYMBOLS.length];
        drawSlotSymbol(ctx, symbol, rx + reelW / 2, topY + offset + slot * cycleStep, 46);
      }
      // Vertical motion blur streaks.
      ctx.fillStyle = 'rgba(255,255,255,0.16)';
      for (let streak = 0; streak < 3; streak += 1) {
        const sy = topY + ((time * spinSpeed * 1.4 + streak * 61 + reel * 23) % reelH);
        ctx.fillRect(rx, sy, reelW, 8);
      }
    } else {
      const settle = 1 - stopBounce;
      const size = 58 * (1 - settle * 0.16);
      if (won || stopBounce > 0) glow(ctx, rx + reelW / 2, topY + reelH / 2, 46, '#ffe9a8', won ? 0.5 : 0.3 * stopBounce);
      drawSlotSymbol(ctx, final[reel], rx + reelW / 2, topY + reelH / 2, size);
    }
    // Glass reflection.
    ctx.fillStyle = 'rgba(255,255,255,0.12)';
    ctx.beginPath();
    ctx.moveTo(rx + 8, topY);
    ctx.lineTo(rx + 26, topY);
    ctx.lineTo(rx + 8, topY + reelH * 0.62);
    ctx.lineTo(rx, topY + reelH * 0.62);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
    fillRoundRect(ctx, rx, topY, reelW, reelH, 11, null, 'rgba(54,34,52,0.5)', 2);
  }

  // Payline and side arrows.
  ctx.strokeStyle = rgba(accent, 0.72);
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(startX - 18, topY + reelH / 2);
  ctx.lineTo(startX - 4, topY + reelH / 2);
  ctx.moveTo(startX + reelW * 3 + gap * 2 + 4, topY + reelH / 2);
  ctx.lineTo(startX + reelW * 3 + gap * 2 + 18, topY + reelH / 2);
  ctx.stroke();
  for (const side of [-1, 1]) {
    ctx.fillStyle = rgba(accent, 0.8);
    const ax = x + side * 112;
    const ay = topY + reelH / 2;
    ctx.beginPath();
    ctx.moveTo(ax - side * 9, ay - 7);
    ctx.lineTo(ax + side * 4, ay);
    ctx.lineTo(ax - side * 9, ay + 7);
    ctx.closePath();
    ctx.fill();
  }
  if (won) glow(ctx, x, topY + reelH / 2, 180, '#ffe6a1', 0.34 + 0.14 * Math.sin(time * 12));

  // Control deck.
  fillRoundRect(ctx, x - half + 14, 754, half * 2 - 28, 66, 16, '#1b1122', rgba(accent, 0.35), 2);
  // Spin button.
  const spinPulse = 0.6 + 0.4 * pulse(time, 4.2, index);
  glow(ctx, x - 88, 786, 36, '#ff6b8e', 0.4 * spinPulse);
  circle(ctx, x - 88, 786, 21, '#8d2135');
  circle(ctx, x - 88, 786, 15, '#ff6b86');
  circle(ctx, x - 92, 780, 5, 'rgba(255,255,255,0.4)');
  // Small buttons.
  fillRoundRect(ctx, x - 52, 770, 42, 20, 7, accent);
  fillRoundRect(ctx, x - 52, 794, 42, 12, 5, 'rgba(9,7,14,0.8)');
  fillRoundRect(ctx, x - 2, 772, 28, 32, 8, '#34233e', rgba(accent, 0.4), 1.5);
  fillRoundRect(ctx, x + 34, 772, 28, 32, 8, '#34233e', rgba(accent, 0.4), 1.5);
  circle(ctx, x - 4, 788, 4, '#ff8a76');
  circle(ctx, x + 46, 788, 4, accent);
  // Coin slot.
  fillRoundRect(ctx, x + 78, 772, 34, 10, 5, '#08060d');
  fillRoundRect(ctx, x + 78, 794, 34, 8, 4, rgba(accent, 0.45));

  // Coin tray.
  fillRoundRect(ctx, x - 84, 824, 168, 26, 8, '#0c0910', rgba(accent, 0.55), 2);
  fillRoundRect(ctx, x - 70, 831, 140, 5, 2.5, rgba(accent, 0.42));
  if (won) glow(ctx, x, 838, 100, '#ffd978', 0.42);

  // Base plinth.
  fillRoundRect(ctx, x - half + 8, 866, half * 2 - 16, 22, 8, '#120a16', rgba(accent, 0.35), 2);
  for (let vent = 0; vent < 6; vent += 1) {
    ctx.fillStyle = 'rgba(255,255,255,0.08)';
    ctx.fillRect(x - 52 + vent * 20, 874, 10, 5);
  }

  ctx.restore();
}

function drawJackpotBurst(ctx, t, p) {
  if (p <= WIN_STOP) return;
  const age = (p - WIN_STOP) * 4.4;
  const cx = MACHINES[2].x;
  const cy = 610;

  ctx.save();
  ctx.globalCompositeOperation = 'screen';
  glow(ctx, cx, cy, 310, '#ffe7a6', 0.3 + 0.08 * Math.sin(t * 8));
  // Rotating celebratory rays.
  ctx.translate(cx, cy);
  ctx.rotate(t * 0.35);
  for (let ray = 0; ray < 12; ray += 1) {
    ctx.rotate(TAU / 12);
    const beam = ctx.createLinearGradient(0, 0, 420, 0);
    beam.addColorStop(0, 'rgba(255,230,160,0.16)');
    beam.addColorStop(1, 'rgba(255,230,160,0)');
    ctx.fillStyle = beam;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(420, -24);
    ctx.lineTo(420, 24);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();

  // Gold coins tumbling out of the winning machine.
  for (let index = 0; index < 46; index += 1) {
    const delay = seeded(index + 5) * 0.55;
    const coinAge = age - delay;
    if (coinAge <= 0 || coinAge > 1.9) continue;
    const x0 = cx + (seeded(index + 11) - 0.5) * 170;
    const y0 = cy - 30;
    const vx = (seeded(index + 17) - 0.5) * 560;
    const vy = -(250 + seeded(index + 23) * 340);
    const px = x0 + vx * coinAge;
    const py = y0 + vy * coinAge + 340 * coinAge * coinAge;
    if (py > 1030) continue;
    const alpha = clamp01((1.9 - coinAge) / 0.5);
    ctx.save();
    ctx.translate(px, py);
    ctx.rotate(coinAge * (4 + seeded(index) * 6));
    ctx.scale(1, 0.55 + 0.45 * Math.abs(Math.cos(coinAge * 7 + index)));
    glow(ctx, 0, 0, 22, '#ffd86e', 0.3 * alpha);
    circle(ctx, 0, 0, 8 + seeded(index + 3) * 3, rgba('#ffd35c', alpha));
    circle(ctx, 0, 0, 5.5 + seeded(index + 3) * 2, rgba('#fff1b5', 0.8 * alpha));
    ctx.strokeStyle = rgba('#b7791e', 0.65 * alpha);
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(0, 0, 6, 0, TAU);
    ctx.stroke();
    ctx.restore();
  }

  // Colorful confetti.
  const confettiColors = ['#ff7eb5', '#7eeaf5', '#ffd36e', '#b98cff', '#ff8f6b'];
  for (let index = 0; index < 44; index += 1) {
    const delay = seeded(index + 71) * 0.4;
    const confettiAge = age - delay;
    if (confettiAge <= 0 || confettiAge > 2.2) continue;
    const x0 = cx + (seeded(index + 83) - 0.5) * 190;
    const y0 = cy - 20;
    const vx = (seeded(index + 91) - 0.5) * 640;
    const vy = -(190 + seeded(index + 99) * 320);
    const px = x0 + vx * confettiAge + Math.sin(confettiAge * 5 + index) * 22;
    const py = y0 + vy * confettiAge + 190 * confettiAge * confettiAge;
    if (py > 1040) continue;
    const alpha = clamp01((2.2 - confettiAge) / 0.6);
    ctx.save();
    ctx.translate(px, py);
    ctx.rotate(confettiAge * 6 + index);
    fillRoundRect(ctx, -6, -3, 12, 6, 2, rgba(confettiColors[index % confettiColors.length], alpha));
    ctx.restore();
  }

  // Sparkle bursts around the winning player.
  for (let spark = 0; spark < 9; spark += 1) {
    const sx = cx - 172 + Math.cos(spark * 0.7 + t * 2) * 74;
    const sy = 760 + Math.sin(spark * 1.1 + t * 2.4) * 86;
    const twinkle = pulse(t, 4 + spark * 0.3, spark);
    drawStar(ctx, sx, sy, 10 * twinkle + 5, 3, 4, rgba('#fff4c4', 0.55 * twinkle), spark);
  }
}

function drawStool(ctx, x, index) {
  ctx.save();
  ellipse(ctx, x, 1022, 62, 13, 'rgba(0,0,0,0.45)');
  fillRoundRect(ctx, x - 48, 744, 96, 246, 22, '#2a1229', 'rgba(232,182,108,0.5)', 2.5);
  fillRoundRect(ctx, x - 35, 762, 70, 196, 16, 'rgba(76,26,62,0.55)');
  for (let stud = 0; stud < 6; stud += 1) {
    circle(ctx, x - 40 + (stud % 2) * 80, 780 + Math.floor(stud / 2) * 54, 3.4, 'rgba(244,204,134,0.72)');
  }
  fillRoundRect(ctx, x - 48, 744, 96, 12, 6, rgba(index % 2 === 0 ? '#ff8fbe' : '#ffd88c', 0.28));
  ctx.restore();
}

const GAMBLER_LOOKS = {
  press: {
    jacket: '#30496d', shade: '#1c2e49', pants: '#1b2433', pantsShade: '#101724',
    hair: '#231c20', skin: '#c7906d', style: 'short', shoes: '#e8e2d6', shoeSole: '#9a9ca4',
  },
  winner: {
    jacket: '#dc913f', shade: '#965a25', pants: '#2e3442', pantsShade: '#1b1f2a',
    hair: '#743c2d', skin: '#d3a17d', style: 'curly', shoes: '#f0e9dc', shoeSole: '#9d8f7c',
  },
  suit: {
    jacket: '#2e3346', shade: '#1a1e2b', pants: '#242938', pantsShade: '#151924',
    hair: '#18171c', skin: '#ba8465', style: 'short', shoes: '#12141b', shoeSole: '#8d9097',
  },
  grandma: {
    jacket: '#a94b77', shade: '#6e2b4e', pants: '#3d3252', pantsShade: '#251d35',
    hair: '#e1dcd3', skin: '#dab08f', style: 'bun', shoes: '#d7b57e', shoeSole: '#6f573b',
  },
};

function drawGambler(ctx, x, feetY, { variant, machineX, time, p, index }) {
  const look = GAMBLER_LOOKS[variant];
  const f = 1;
  const celebrating = variant === 'winner' ? smoothSeg(p, WIN_STOP, WIN_STOP + 0.07) : 0;
  const smallJoy = variant === 'grandma' ? smoothSeg(p, 0.58, 0.66) : 0;

  const jump = variant === 'winner'
    ? celebrating * Math.abs(Math.sin((p - WIN_STOP) * 44)) * 16
    : smallJoy * Math.abs(Math.sin(time * 5.6 + index)) * 5 - 5 * smallJoy;
  const idle = Math.sin(time * 1.5 + index * 1.8) * 1.6;
  const shoulderBob = idle + (variant === 'press' ? Math.sin(time * 8.2) * 3.2 : 0);
  const hipY = -136 - jump;
  const shoulderY = -240 + shoulderBob - jump;
  const buttonX = machineX - x - 86;

  // Feet and legs.
  const nearFootY = variant === 'winner' ? -celebrating * Math.max(0, Math.sin((p - WIN_STOP) * 44)) * 14 : 0;
  const farFootY = 0;
  drawLeg(ctx, x + 8, feetY + hipY, x + 14, feetY + farFootY, {
    upper: 72, lower: 72, bend: -1, width: 29, color: look.pantsShade, shade: look.pantsShade, shoe: look.shoes, shoeSole: look.shoeSole, facing: 1,
  });
  drawLeg(ctx, x + 22, feetY + hipY, x + 30, feetY + nearFootY, {
    upper: 72, lower: 72, bend: -1, width: 30, color: look.pants, shade: look.pantsShade, shoe: look.shoes, shoeSole: look.shoeSole, facing: 1,
  });

  // Far arm.
  const farShoulderX = x + 8;
  const nearShoulderX = x + 28;
  let farHand = { x: x + 66, y: feetY - 196 };
  let nearHand = { x: x + buttonX, y: feetY - 212 };

  if (variant === 'press') {
    const tap = Math.max(0, Math.sin(time * 8.2 + index));
    nearHand = { x: x + buttonX - 4 - tap * 2, y: feetY - 214 + tap * 11 };
    farHand = { x: x + 64, y: feetY - 182 + Math.sin(time * 2) * 2 };
  } else if (variant === 'winner') {
    const wiggle = Math.sin(time * 11) * 8;
    const tap = Math.max(0, Math.sin(time * 7));
    const restNear = { x: x + buttonX, y: feetY - 214 + tap * 8 };
    const restFar = { x: x + 62, y: feetY - 192 };
    const upNear = { x: x + 22 + wiggle, y: feetY - 332 + Math.cos(time * 10) * 7 };
    const upFar = { x: x - 34 - wiggle, y: feetY - 340 + Math.sin(time * 9.5) * 7 };
    nearHand = { x: lerp(restNear.x, upNear.x, celebrating), y: lerp(restNear.y, upNear.y, celebrating) };
    farHand = { x: lerp(restFar.x, upFar.x, celebrating), y: lerp(restFar.y, upFar.y, celebrating) };
  } else if (variant === 'suit') {
    nearHand = { x: x + buttonX - 2, y: feetY - 206 + Math.sin(time * 1.8) * 2 };
    farHand = { x: x + 44, y: feetY - 196 + Math.sin(time * 1.8) * 2 };
  } else if (variant === 'grandma') {
    const tap = Math.max(0, Math.sin(time * 7 + 1));
    nearHand = { x: x + buttonX - 4, y: feetY - 210 + tap * 10 };
    farHand = { x: x + 62, y: feetY - 184 + Math.sin(time * 6) * 2 };
  }

  const farElbow = drawArm(ctx, farShoulderX, feetY + shoulderY + 12, farHand.x, farHand.y, {
    upper: 48, lower: 46, bend: 1, width: 22,
    sleeve: look.shade, sleeveShade: look.shade, forearm: look.shade, skin: look.skin,
  });
  void farElbow;

  // Torso.
  drawTorso(ctx, x + 16, feetY + shoulderY, feetY + hipY + 10, 80, 62, look.jacket, look.shade);

  if (variant === 'press') {
    // Hoodie collar, drawstrings and kangaroo pocket.
    fillRoundRect(ctx, x + 4, feetY + shoulderY - 6, 42, 20, 9, look.shade);
    ctx.strokeStyle = 'rgba(236,238,244,0.72)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(x + 36, feetY + shoulderY + 18);
    ctx.lineTo(x + 34, feetY + shoulderY + 56);
    ctx.moveTo(x + 48, feetY + shoulderY + 18);
    ctx.lineTo(x + 50, feetY + shoulderY + 52);
    ctx.stroke();
    fillRoundRect(ctx, x + 22, feetY + shoulderY + 72, 58, 30, 10, 'rgba(18,30,50,0.55)');
  } else if (variant === 'winner') {
    // Bomber jacket collar and stripes.
    fillRoundRect(ctx, x + 2, feetY + shoulderY - 4, 46, 17, 8, '#f0d9b2');
    fillRoundRect(ctx, x - 20, feetY + hipY - 4, 74, 15, 5, 'rgba(255,240,205,0.35)');
    ctx.strokeStyle = 'rgba(255,224,170,0.7)';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(x + 18, feetY + shoulderY + 6);
    ctx.lineTo(x + 16, feetY + hipY + 6);
    ctx.stroke();
  } else if (variant === 'suit') {
    // White shirt and dark tie.
    ctx.fillStyle = 'rgba(245,240,228,0.95)';
    ctx.beginPath();
    ctx.moveTo(x + 36, feetY + shoulderY + 2);
    ctx.lineTo(x + 56, feetY + shoulderY + 26);
    ctx.lineTo(x + 36, feetY + shoulderY + 46);
    ctx.closePath();
    ctx.fill();
    fillRoundRect(ctx, x + 40, feetY + shoulderY + 22, 8, 62, 3, '#9c2b3f');
    fillRoundRect(ctx, x + 34, feetY + shoulderY + 10, 6, 44, 3, 'rgba(30,34,52,0.85)');
  } else if (variant === 'grandma') {
    // Brooch and pearl necklace.
    ctx.strokeStyle = 'rgba(255,244,220,0.9)';
    ctx.lineWidth = 3;
    ctx.setLineDash([1, 9]);
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(x + 26, feetY + shoulderY + 14);
    ctx.quadraticCurveTo(x + 42, feetY + shoulderY + 54, x + 60, feetY + shoulderY + 28);
    ctx.stroke();
    ctx.setLineDash([]);
    circle(ctx, x + 44, feetY + shoulderY + 50, 7, '#ffd889');
    glow(ctx, x + 44, feetY + shoulderY + 50, 18, '#ffe2a0', 0.35);
  }

  // Neck and head.
  fillRoundRect(ctx, x + 16, feetY + shoulderY - 22, 20, 28, 9, look.skin);
  ctx.save();
  let headFacing = 1;
  if (variant === 'suit' && p > 0.6) headFacing = -1;
  const headTilt = variant === 'winner' ? -0.1 - celebrating * 0.14 : variant === 'press' ? 0.06 + Math.sin(time * 2) * 0.02 : -0.02;
  ctx.translate(x + 27, feetY + shoulderY - 44);
  ctx.rotate(headFacing * headTilt);
  const headOptions = {
    facing: headFacing,
    skin: look.skin,
    hair: look.hair,
    style: look.style,
    glasses: variant === 'grandma',
    smile: variant === 'winner' ? 0.2 + celebrating * 0.75 : variant === 'grandma' ? 0.55 : 0.15,
    mouthColor: '#7d453f',
  };
  if (variant === 'grandma') {
    headOptions.hat = 'visor';
    headOptions.hatColor = '#7d3f9e';
  }
  if (variant === 'winner') {
    // Small gold earrings.
    circle(ctx, -14, 7, 4, '#ffd36e');
  }
  drawHead(ctx, 0, 0, 24, headOptions);
  if (variant === 'suit' && headFacing === -1) {
    // Sheet of surprise light on his face.
    glow(ctx, -16, -2, 26, '#ffe8b0', 0.22);
  }
  ctx.restore();

  // Held cocktail for the suited gambler.
  if (variant === 'suit') {
    const gx = farHand.x + 4;
    const gy = farHand.y - 4;
    ctx.save();
    ctx.translate(gx, gy);
    ctx.strokeStyle = 'rgba(238,243,250,0.85)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(0, -2);
    ctx.lineTo(0, -34);
    ctx.moveTo(-13, -12);
    ctx.lineTo(13, -12);
    ctx.stroke();
    ctx.fillStyle = 'rgba(246,212,224,0.78)';
    ctx.beginPath();
    ctx.moveTo(-18, -48);
    ctx.lineTo(18, -48);
    ctx.lineTo(0, -14);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.7)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(-18, -48);
    ctx.lineTo(18, -48);
    ctx.lineTo(0, -14);
    ctx.closePath();
    ctx.stroke();
    ellipse(ctx, -15, -46, 14, 4, 'rgba(255,255,255,0.18)');
    circle(ctx, -4, -38, 4, '#b44a5e');
    ctx.restore();
  }

  // Near arm.
  drawArm(ctx, nearShoulderX, feetY + shoulderY + 12, nearHand.x, nearHand.y, {
    upper: 48, lower: 46, bend: 1, width: 23,
    sleeve: look.jacket, sleeveShade: look.shade, forearm: look.jacket, skin: look.skin,
  });

  // Winner sparkles around her hands.
  if (variant === 'winner' && celebrating > 0.2) {
    for (let spark = 0; spark < 4; spark += 1) {
      const sx = nearHand.x + Math.cos(time * 5 + spark * 1.6) * 26;
      const sy = nearHand.y + Math.sin(time * 5 + spark * 1.6) * 26;
      drawStar(ctx, sx, sy, 8, 2.5, 4, rgba('#fff5c9', 0.75 * celebrating), spark);
    }
  }
}

function drawHaze(ctx, t) {
  // Soft foreground haze and vignette-like depth at the bottom corners.
  ctx.save();
  const bottom = ctx.createLinearGradient(0, 900, 0, H);
  bottom.addColorStop(0, 'rgba(10,4,14,0)');
  bottom.addColorStop(1, 'rgba(10,4,14,0.72)');
  ctx.fillStyle = bottom;
  ctx.fillRect(0, 900, W, 180);
  for (let index = 0; index < 12; index += 1) {
    const x = seeded(index + 37) * W;
    const y = 260 + seeded(index + 61) * 460;
    const radius = 18 + seeded(index + 9) * 42;
    const alpha = (0.025 + seeded(index + 13) * 0.035) * (0.65 + Math.sin(t * 0.7 + index) * 0.35);
    circle(ctx, x, y, radius, rgba(index % 3 === 0 ? '#ffd690' : '#ff8fd0', alpha));
  }
  ctx.restore();
}
