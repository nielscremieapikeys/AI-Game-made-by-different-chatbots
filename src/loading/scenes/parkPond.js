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

const MAN_X = 1010;
const MAN_GROUND = 806;
const WOMAN_X = 1132;
const WOMAN_GROUND = 820;
const TOSS_PERIOD = 2.7;
const TOSS_RELEASE = 0.42;

export function drawParkPond(ctx, { time = 0, p = 0 } = {}) {
  const t = Math.max(0, Number(time) || 0);
  const prog = clamp01(p);

  drawSky(ctx, t);
  drawDistantPark(ctx, t);
  drawPond(ctx, t, prog);
  drawLilyPads(ctx, t);
  drawDucks(ctx, t, prog);
  drawBank(ctx, t);
  drawCouple(ctx, t, prog);
  drawBreadToss(ctx, t);
  drawReeds(ctx, t);
  drawFlowerBed(ctx, t);
  drawWillowCanopy(ctx, t);
  drawButterflies(ctx, t);
  drawLightRays(ctx, t);
}

function drawSky(ctx, t) {
  const sky = ctx.createLinearGradient(0, 0, 0, 560);
  sky.addColorStop(0, '#3a6e89');
  sky.addColorStop(0.32, '#6f9fa9');
  sky.addColorStop(0.62, '#d2b98f');
  sky.addColorStop(0.84, '#f3c983');
  sky.addColorStop(1, '#f8d89d');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, W, 620);

  glow(ctx, 520, 388, 430, '#ffe0a4', 0.62);
  circle(ctx, 520, 388, 62, 'rgba(255,244,214,0.96)');
  glow(ctx, 520, 388, 130, '#fff4d8', 0.55);

  // Soft fair-weather clouds.
  const clouds = [
    [270, 140, 240, 26, 0.22], [810, 190, 280, 22, 0.18], [1300, 120, 320, 24, 0.2],
    [1690, 230, 230, 18, 0.16], [620, 300, 200, 16, 0.2], [1080, 340, 250, 14, 0.22],
  ];
  const drift = Math.sin(t * 0.05) * 18;
  for (const [x, y, width, height, alpha] of clouds) {
    ellipse(ctx, x + drift, y, width, height, rgba('#fff7e4', alpha));
    ellipse(ctx, x + drift + width * 0.25, y - height * 0.5, width * 0.58, height * 0.9, rgba('#fffdf4', alpha * 0.9));
    ellipse(ctx, x + drift - width * 0.3, y + height * 0.35, width * 0.5, height * 0.7, rgba('#d3c3aa', alpha * 0.45));
  }

  // Far birds.
  ctx.strokeStyle = 'rgba(40,58,62,0.55)';
  ctx.lineWidth = 2;
  for (let index = 0; index < 5; index += 1) {
    const bx = 980 + index * 58 + Math.sin(t * 0.3 + index * 1.3) * 26;
    const by = 180 + (index % 2) * 32 + Math.cos(t * 0.4 + index) * 5;
    ctx.beginPath();
    ctx.moveTo(bx - 9, by);
    ctx.quadraticCurveTo(bx - 4, by - 7, bx, by);
    ctx.quadraticCurveTo(bx + 4, by - 7, bx + 9, by);
    ctx.stroke();
  }
}

function drawDistantPark(ctx, t) {
  // Soft hill of trees behind the pond.
  const hill = ctx.createLinearGradient(0, 380, 0, 600);
  hill.addColorStop(0, '#5e8a73');
  hill.addColorStop(1, '#315e54');
  ctx.fillStyle = hill;
  ctx.beginPath();
  ctx.moveTo(0, 520);
  ctx.quadraticCurveTo(260, 410, 540, 470);
  ctx.quadraticCurveTo(830, 520, 1160, 460);
  ctx.quadraticCurveTo(1520, 400, W, 486);
  ctx.lineTo(W, 640);
  ctx.lineTo(0, 640);
  ctx.closePath();
  ctx.fill();

  // Tree clusters with sunlit crowns.
  for (let index = 0; index < 16; index += 1) {
    const x = 40 + index * 122 + Math.sin(index * 2.2) * 30;
    const baseY = 520 + (index % 3) * 14;
    const radius = 52 + seeded(index + 4) * 48;
    const shade = index % 3 === 0 ? '#2c5c52' : index % 3 === 1 ? '#3a6e5d' : '#4b8068';
    ellipse(ctx, x, baseY - radius * 0.7, radius * 1.25, radius, shade);
    ellipse(ctx, x - radius * 0.35, baseY - radius * 1.05, radius * 0.8, radius * 0.7, 'rgba(239,203,130,0.22)');
    ctx.fillStyle = 'rgba(40,58,46,0.65)';
    ctx.fillRect(x - 4, baseY - radius * 0.3, 8, radius * 0.5);
  }

  // A small white gazebo on the far bank.
  ctx.save();
  ctx.translate(232, 560);
  fillRoundRect(ctx, -86, -12, 172, 18, 5, '#d4c6aa');
  fillRoundRect(ctx, -62, -72, 9, 60, 3, '#f1e5cb');
  fillRoundRect(ctx, 53, -72, 9, 60, 3, '#f1e5cb');
  ctx.strokeStyle = '#efe1c4';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(-84, -70);
  ctx.quadraticCurveTo(0, -150, 84, -70);
  ctx.stroke();
  fillRoundRect(ctx, -94, -76, 188, 8, 4, '#e6d6b7');
  circle(ctx, 0, -128, 8, '#f7efd9');
  ctx.restore();

  // Wooden jetty/railing on the left horizon.
  ctx.strokeStyle = 'rgba(68,52,38,0.65)';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(0, 596);
  ctx.quadraticCurveTo(140, 580, 330, 604);
  ctx.stroke();
  for (let x = 24; x < 330; x += 36) {
    ctx.beginPath();
    ctx.moveTo(x, 584);
    ctx.lineTo(x, 620);
    ctx.stroke();
  }
}

function drawPond(ctx, t, prog) {
  const water = ctx.createLinearGradient(0, 520, 0, H);
  water.addColorStop(0, '#4f8a82');
  water.addColorStop(0.25, '#3d7a76');
  water.addColorStop(0.58, '#2d6468');
  water.addColorStop(1, '#173c46');
  ctx.fillStyle = water;
  ctx.fillRect(0, 520, W, H - 520);

  // Warm sky reflected across the pond.
  const reflection = ctx.createLinearGradient(0, 520, 0, 880);
  reflection.addColorStop(0, 'rgba(248,205,138,0.5)');
  reflection.addColorStop(0.55, 'rgba(240,186,118,0.16)');
  reflection.addColorStop(1, 'rgba(240,186,118,0)');
  ctx.fillStyle = reflection;
  ctx.fillRect(0, 520, W, 380);

  // Golden sun path with shimmering ripples.
  ctx.save();
  ctx.globalCompositeOperation = 'screen';
  const path = ctx.createLinearGradient(0, 545, 0, 1010);
  path.addColorStop(0, 'rgba(255,229,170,0.24)');
  path.addColorStop(0.5, 'rgba(255,208,136,0.08)');
  path.addColorStop(1, 'rgba(255,208,136,0)');
  ctx.fillStyle = path;
  ctx.beginPath();
  ctx.moveTo(420, 545);
  ctx.lineTo(620, 545);
  ctx.lineTo(840, H);
  ctx.lineTo(120, H);
  ctx.closePath();
  ctx.fill();
  for (let index = 0; index < 26; index += 1) {
    const y = 570 + index * 18;
    const reach = 50 + index * 10;
    const shift = Math.sin(t * 1.3 + index * 0.8) * (14 + index * 1.2);
    ctx.fillStyle = rgba('#fff1c9', 0.18 - index * 0.005);
    fillRoundRect(ctx, 520 - reach * 0.5 + shift, y, reach, 3 + (index % 3), 2, ctx.fillStyle);
  }
  ctx.restore();

  // Ambient water ripple strokes.
  ctx.strokeStyle = 'rgba(226,247,232,0.12)';
  ctx.lineWidth = 2;
  for (let index = 0; index < 34; index += 1) {
    const y = 610 + seeded(index + 12) * 430;
    const x = seeded(index + 44) * W + Math.sin(t * 0.4 + index) * 22;
    const length = 26 + seeded(index + 2) * 90;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.quadraticCurveTo(x + length * 0.5, y + 4, x + length, y);
    ctx.stroke();
  }

  // Distant bank trees reflected softly.
  for (let index = 0; index < 6; index += 1) {
    const x = 160 + index * 300;
    ctx.fillStyle = 'rgba(21,45,46,0.14)';
    ellipse(ctx, x, 585, 90, 28, ctx.fillStyle);
  }
}

function drawLilyPads(ctx, t) {
  const pads = [
    [340, 760, 46, 0.2], [420, 830, 36, 1.4], [800, 950, 58, 2.2], [1090, 780, 34, 0.8],
    [1140, 990, 48, 2.8], [560, 890, 32, 0.4], [920, 700, 28, 1.9], [1500, 880, 42, 0.6],
  ];
  for (let index = 0; index < pads.length; index += 1) {
    const [x, y, radius, phase] = pads[index];
    const bob = Math.sin(t * 1.1 + phase) * 2;
    ctx.save();
    ctx.translate(x, y + bob);
    ctx.rotate(phase + Math.sin(t * 0.4 + phase) * 0.05);
    const pad = ctx.createLinearGradient(-radius, -radius * 0.5, radius, radius * 0.5);
    pad.addColorStop(0, '#7fae68');
    pad.addColorStop(1, '#3d7654');
    ctx.fillStyle = pad;
    ctx.beginPath();
    ctx.ellipse(0, 0, radius, radius * 0.42, 0, 0.14 * Math.PI, 1.86 * Math.PI);
    ctx.lineTo(0, 0);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = 'rgba(225,244,206,0.28)';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.ellipse(0, 0, radius * 0.92, radius * 0.38, 0, 0.2 * Math.PI, 1.8 * Math.PI);
    ctx.stroke();
    ctx.restore();
    if (index === 2 || index === 4) {
      const fx = x + radius * 0.25;
      const fy = y + bob - radius * 0.2;
      for (let petal = 0; petal < 6; petal += 1) {
        const angle = (petal / 6) * TAU + phase;
        ellipse(ctx, fx + Math.cos(angle) * 8, fy + Math.sin(angle) * 4, 8, 4, petal % 2 ? '#f7c9d8' : '#fbe3ea', angle);
      }
      circle(ctx, fx, fy, 4, '#f4d27c');
    }
  }
}

function drawDucks(ctx, t, prog) {
  const drift = Math.sin(t * 0.33) * 22 + prog * 26;
  const ducks = [
    { x: 640, y: 826, scale: 1.34, kind: 'male', phase: 0.4, dip: 1 },
    { x: 766, y: 862, scale: 1.2, kind: 'female', phase: 2.1, dip: 0.8 },
    { x: 536, y: 892, scale: 1.08, kind: 'male', phase: 4.2, dip: 0.6 },
    { x: 878, y: 904, scale: 1.12, kind: 'female', phase: 1.1, dip: 1 },
    { x: 584, y: 850, scale: 0.54, kind: 'duckling', phase: 2.4, dip: 0.6 },
    { x: 610, y: 878, scale: 0.5, kind: 'duckling', phase: 3.1, dip: 0.8 },
    { x: 556, y: 876, scale: 0.48, kind: 'duckling', phase: 0.1, dip: 0.5 },
  ];
  const sorted = [...ducks].sort((a, b) => a.y - b.y);
  for (const duck of sorted) {
    const x = duck.x + drift * (duck.kind === 'duckling' ? 1.08 : 1) + Math.sin(t * 0.6 + duck.phase) * 8;
    const y = duck.y + Math.sin(t * 2.1 + duck.phase * 2) * 2.4;
    const headDip = Math.pow(Math.max(0, Math.sin(t * 1.5 + duck.phase)), 4) * duck.dip;
    const peckNudge = duck.x > 730 && headDip > 0.6 ? 1 : 0;
    drawDuck(ctx, x + peckNudge * 4, y, duck.scale, {
      kind: duck.kind,
      time: t,
      phase: duck.phase,
      headDip,
      facing: 1,
      flap: duck.kind !== 'duckling' && Math.sin(t * 1.1 + duck.phase) > 0.965 ? 1 : 0,
    });
  }
}

function drawDuck(ctx, x, y, scale, { kind = 'male', time = 0, phase = 0, headDip = 0, facing = 1, flap = 0 } = {}) {
  const colors = kind === 'male'
    ? { body: '#8a7f72', bodyShade: '#5e5650', breast: '#6f4334', head: '#1f6a4d', headLight: '#3d9a74', wing: '#6f665d', ring: '#f1e7d3' }
    : kind === 'female'
      ? { body: '#a18566', bodyShade: '#755e47', breast: '#b0947a', head: '#b0947a', headLight: '#d2b694', wing: '#806a55', ring: null }
      : { body: '#e9c765', bodyShade: '#c99f3e', breast: '#f0d27a', head: '#e8c25c', headLight: '#fbe6a1', wing: '#cda94c', ring: null };

  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale * facing, scale);

  // Wake rings behind the duck.
  ctx.strokeStyle = rgba('#e9f7e8', kind === 'duckling' ? 0.28 : 0.36);
  ctx.lineWidth = 2.4;
  for (let ring = 0; ring < 3; ring += 1) {
    const spread = ((time * 0.55 + ring * 0.33 + phase) % 1);
    ctx.globalAlpha = (1 - spread) * 0.65;
    ctx.beginPath();
    ctx.ellipse(-16 - spread * 34, 8, 26 + spread * 54, 7 + spread * 12, 0, 0, TAU);
    ctx.stroke();
  }
  ctx.globalAlpha = 1;

  // Water shadow.
  ellipse(ctx, 0, 10, 42, 10, 'rgba(6,32,36,0.34)');

  // Tail and body.
  ctx.fillStyle = colors.bodyShade;
  ctx.beginPath();
  ctx.moveTo(-32, -2);
  ctx.lineTo(-54, -15);
  ctx.lineTo(-34, 12);
  ctx.closePath();
  ctx.fill();
  const body = ctx.createLinearGradient(0, -22, 0, 16);
  body.addColorStop(0, colors.body);
  body.addColorStop(0.65, colors.bodyShade);
  body.addColorStop(1, colors.breast);
  ellipse(ctx, -4, -1, 38, 19, body);
  ellipse(ctx, 10, 6, 28, 10, rgba(colors.bodyShade, 0.6));

  // Wing.
  ctx.fillStyle = colors.wing;
  ctx.beginPath();
  ctx.moveTo(-22, -4);
  ctx.quadraticCurveTo(0, -20, 24, -3);
  ctx.quadraticCurveTo(4, 9, -22, -4);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = 'rgba(30,30,28,0.35)';
  ctx.lineWidth = 1.5;
  for (let feather = 0; feather < 3; feather += 1) {
    ctx.beginPath();
    ctx.moveTo(-12 + feather * 8, -5 + feather * 2);
    ctx.quadraticCurveTo(0 + feather * 7, 2 + feather, 12 + feather * 5, -2 + feather * 2);
    ctx.stroke();
  }
  if (flap > 0) {
    ctx.save();
    ctx.globalAlpha = 0.88 * flap;
    ctx.fillStyle = colors.wing;
    ctx.beginPath();
    ctx.moveTo(-8, -8);
    ctx.quadraticCurveTo(-28, -44, -60, -34);
    ctx.quadraticCurveTo(-34, -20, -22, -2);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,246,220,0.4)';
    ctx.lineWidth = 1.5;
    ctx.stroke();
    ctx.restore();
  }

  // Neck and head, dipping toward the water when feeding.
  const headX = lerp(30, 34, headDip);
  const headY = lerp(-25, 6, headDip);
  const neckColor = kind === 'male' ? colors.head : colors.head;
  ctx.strokeStyle = neckColor;
  ctx.lineWidth = 12;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(18, -6);
  ctx.quadraticCurveTo(lerp(26, 32, headDip), lerp(-18, -2, headDip), headX, headY);
  ctx.stroke();
  if (colors.ring) {
    ctx.strokeStyle = colors.ring;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(22, -12);
    ctx.lineTo(27, -8);
    ctx.stroke();
  }
  const head = ctx.createRadialGradient(headX - 3, headY - 3, 1, headX, headY, 14);
  head.addColorStop(0, colors.headLight);
  head.addColorStop(1, colors.head);
  circle(ctx, headX, headY, 12.5, head);
  circle(ctx, headX + 4, headY - 3, 2, '#151515');
  // Beak.
  ctx.fillStyle = kind === 'duckling' ? '#c6813e' : '#e5a23b';
  ctx.beginPath();
  ctx.moveTo(headX + 9, headY - 2);
  ctx.lineTo(headX + 25, headY + 1 - headDip * 2);
  ctx.lineTo(headX + 9, headY + 5);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

function drawBank(ctx, t) {
  // Grassy right bank where the couple stands.
  const bank = ctx.createLinearGradient(1100, 760, 1540, H);
  bank.addColorStop(0, '#7da15e');
  bank.addColorStop(0.4, '#537c4c');
  bank.addColorStop(1, '#274a39');
  ctx.fillStyle = bank;
  ctx.beginPath();
  ctx.moveTo(790, H);
  ctx.bezierCurveTo(836, 952, 902, 842, 1030, 762);
  ctx.bezierCurveTo(1180, 676, 1470, 644, W, 600);
  ctx.lineTo(W, H);
  ctx.closePath();
  ctx.fill();

  // Warm rim where grass meets water.
  ctx.strokeStyle = 'rgba(238,207,138,0.5)';
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.moveTo(808, 1032);
  ctx.bezierCurveTo(856, 944, 922, 850, 1040, 772);
  ctx.bezierCurveTo(1190, 686, 1476, 654, W, 610);
  ctx.stroke();
  ctx.strokeStyle = 'rgba(17,48,44,0.35)';
  ctx.lineWidth = 12;
  ctx.beginPath();
  ctx.moveTo(832, 1054);
  ctx.bezierCurveTo(878, 968, 940, 874, 1056, 798);
  ctx.bezierCurveTo(1204, 714, 1490, 682, W, 636);
  ctx.stroke();

  // Sunlit grass streaks and a winding park path.
  for (let index = 0; index < 46; index += 1) {
    const x = 860 + seeded(index + 12) * 1020;
    const y = 690 + seeded(index + 44) * 350;
    const sway = Math.sin(t * 0.9 + index * 0.7) * 5;
    ctx.strokeStyle = index % 3 === 0 ? 'rgba(230,214,144,0.35)' : 'rgba(28,72,48,0.4)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.quadraticCurveTo(x + sway, y - 10, x + sway + 4, y - 20);
    ctx.stroke();
  }
  const path = ctx.createLinearGradient(1180, 780, 1900, 760);
  path.addColorStop(0, 'rgba(206,183,138,0)');
  path.addColorStop(0.4, 'rgba(206,183,138,0.55)');
  path.addColorStop(1, 'rgba(167,140,100,0.6)');
  ctx.fillStyle = path;
  ctx.beginPath();
  ctx.moveTo(1200, 792);
  ctx.bezierCurveTo(1440, 735, 1640, 748, 1920, 684);
  ctx.lineTo(1920, 748);
  ctx.bezierCurveTo(1640, 808, 1450, 794, 1220, 846);
  ctx.closePath();
  ctx.fill();

  // A wooden park bench and lamp post behind the couple.
  drawBench(ctx, 1500, 706, 0.92);
  drawParkLamp(ctx, 1690, 762);

  // Soft shadows under the couple.
  ellipse(ctx, MAN_X, MAN_GROUND + 4, 62, 12, 'rgba(18,36,26,0.4)');
  ellipse(ctx, WOMAN_X, WOMAN_GROUND + 4, 58, 12, 'rgba(18,36,26,0.42)');
}

function drawBench(ctx, x, y, scale) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);
  ctx.fillStyle = 'rgba(15,30,24,0.4)';
  ellipse(ctx, 0, 12, 130, 15, ctx.fillStyle);
  ctx.strokeStyle = '#3c2a1e';
  ctx.lineWidth = 8;
  ctx.lineCap = 'round';
  for (const side of [-1, 1]) {
    ctx.beginPath();
    ctx.moveTo(side * 84, -12);
    ctx.lineTo(side * 92, 30);
    ctx.stroke();
  }
  const wood = ctx.createLinearGradient(0, -70, 0, 0);
  wood.addColorStop(0, '#a9784a');
  wood.addColorStop(1, '#5b3a25');
  fillRoundRect(ctx, -104, -66, 208, 13, 5, wood);
  fillRoundRect(ctx, -104, -46, 208, 13, 5, wood);
  fillRoundRect(ctx, -108, -20, 216, 15, 5, wood);
  fillRoundRect(ctx, -112, -10, 224, 9, 4, '#3f2a1c');
  ctx.restore();
}

function drawParkLamp(ctx, x, y) {
  ctx.save();
  ctx.globalAlpha = 0.85;
  ctx.strokeStyle = '#26352f';
  ctx.lineWidth = 8;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(x, y);
  ctx.lineTo(x, y - 280);
  ctx.stroke();
  fillRoundRect(ctx, x - 24, y - 322, 48, 54, 10, 'rgba(255,232,170,0.35)', 'rgba(38,53,47,0.9)', 5);
  glow(ctx, x, y - 294, 100, '#ffe1a1', 0.4);
  fillRoundRect(ctx, x - 16, y - 314, 32, 38, 7, 'rgba(255,238,193,0.85)');
  ctx.restore();
}

function drawCouple(ctx, t) {
  drawMan(ctx, t);
  drawWoman(ctx, t);
}

function drawMan(ctx, t) {
  const f = -1;
  const fx = (value) => value * f;
  const sway = Math.sin(t * 1.25) * 1.8;
  const bob = Math.sin(t * 1.25) * 2.2;
  const hipY = -142;
  const shoulderY = -246 + bob;

  ctx.save();
  ctx.translate(MAN_X, MAN_GROUND);
  ctx.scale(1.02, 1.02);

  // Far arm holding the paper bread bag.
  drawArm(ctx, fx(2), shoulderY + 12, fx(32), -192 + bob * 0.5, {
    upper: 48, lower: 46, bend: f, width: 24,
    sleeve: '#4d7262', sleeveShade: '#3c5b4e', forearm: '#7d9f8c', skin: '#d7a987',
  });

  // Legs.
  drawLeg(ctx, fx(-8), hipY, fx(-12), 0, {
    upper: 74, lower: 74, bend: -f, width: 29, color: '#5b4a3c', shade: '#3f332a', shoe: '#4a3527', shoeSole: '#c9bfa8', facing: f,
  });
  drawLeg(ctx, fx(8), hipY, fx(14), 0, {
    upper: 74, lower: 74, bend: -f, width: 30, color: '#685545', shade: '#473a2f', shoe: '#513b2c', shoeSole: '#d2c7ae', facing: f,
  });

  // Paper bag with bread, held at chest height.
  ctx.save();
  ctx.translate(fx(34), -181 + bob * 0.4);
  ctx.rotate(f * 0.06 + Math.sin(t * 1.25) * 0.02);
  fillRoundRect(ctx, -21, 0, 42, 50, 5, '#d8be94', 'rgba(84,60,36,0.35)', 1.5);
  fillRoundRect(ctx, -18, 4, 36, 7, 3, 'rgba(255,244,218,0.3)');
  ctx.fillStyle = '#c58e49';
  ellipse(ctx, -10, -4, 9, 14, '#d5a259');
  ellipse(ctx, 8, -2, 8, 13, '#c98f47');
  ctx.strokeStyle = 'rgba(105,67,32,0.5)';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.moveTo(-8, -10);
  ctx.lineTo(-10, 2);
  ctx.moveTo(10, -8);
  ctx.lineTo(8, 4);
  ctx.stroke();
  ctx.restore();

  // Cardigan torso.
  drawTorso(ctx, fx(sway * 0.2), shoulderY, hipY + 10, 82, 62, '#7d9f8c', '#4b6e5e');
  ctx.fillStyle = 'rgba(243,238,222,0.92)';
  ctx.beginPath();
  ctx.moveTo(fx(4), shoulderY + 1);
  ctx.lineTo(fx(22), shoulderY + 30);
  ctx.lineTo(fx(4), shoulderY + 44);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = 'rgba(46,74,62,0.55)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(fx(5), shoulderY + 44);
  ctx.lineTo(fx(2), hipY + 4);
  ctx.stroke();
  for (let button = 0; button < 3; button += 1) {
    circle(ctx, fx(6), shoulderY + 62 + button * 25, 3, 'rgba(35,58,48,0.7)');
  }
  // Collar lines.
  ctx.strokeStyle = 'rgba(219,230,220,0.6)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(fx(6), shoulderY + 6);
  ctx.lineTo(fx(18), shoulderY + 28);
  ctx.stroke();

  // Head with white hair and glasses.
  fillRoundRect(ctx, fx(sway * 0.1) - 8, shoulderY - 22, 17, 26, 8, '#c19171');
  ctx.save();
  ctx.translate(fx(sway * 0.2), shoulderY - 46);
  ctx.rotate(f * (0.06 + Math.sin(t * 0.9) * 0.02));
  drawHead(ctx, 0, 0, 24, {
    facing: f, skin: '#d7ab89', hair: '#e4e0d8', style: 'short', glasses: true, smile: 0.55, mouthColor: '#80534a',
  });
  // White moustache.
  ctx.strokeStyle = 'rgba(239,235,226,0.9)';
  ctx.lineWidth = 5;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(fx(-12), 12);
  ctx.quadraticCurveTo(fx(-23), 15, fx(-31), 11);
  ctx.stroke();
  ctx.restore();

  // Near arm relaxed, gesturing gently toward the ducks.
  const handX = fx(34 + Math.sin(t * 0.8) * 5);
  const handY = -158 + Math.sin(t * 0.8) * 4;
  drawArm(ctx, fx(-4), shoulderY + 12, handX, handY, {
    upper: 48, lower: 46, bend: f, width: 25,
    sleeve: '#6f9381', sleeveShade: '#456656', forearm: '#7d9f8c', skin: '#d7a987',
  });
  ctx.restore();
}

function drawWoman(ctx, t) {
  const f = -1;
  const fx = (value) => value * f;
  const sway = Math.sin(t * 1.1 + 0.8) * 1.6;
  const bob = Math.sin(t * 1.1 + 0.8) * 2;
  const hipY = -138;
  const shoulderY = -240 + bob;

  // Toss animation cycle.
  const cycle = (t % TOSS_PERIOD) / TOSS_PERIOD;
  const windup = smoothSeg(cycle, 0.02, 0.2);
  const thrust = smoothSeg(cycle, 0.2, TOSS_RELEASE);
  const recover = smoothSeg(cycle, 0.5, 0.84);
  let throwX = fx(24);
  let throwY = -168 + bob * 0.4;
  throwX = lerp(throwX, fx(4), windup);
  throwY = lerp(throwY, -246, windup);
  throwX = lerp(throwX, fx(64), thrust);
  throwY = lerp(throwY, -196, thrust);
  throwX = lerp(throwX, fx(24), recover);
  throwY = lerp(throwY, -168 + bob * 0.4, recover);

  ctx.save();
  ctx.translate(WOMAN_X, WOMAN_GROUND);
  ctx.scale(1.02, 1.02);

  // Far arm holding the bread bag.
  drawArm(ctx, fx(2), shoulderY + 12, fx(28), -188 + bob * 0.5, {
    upper: 46, lower: 44, bend: f, width: 22,
    sleeve: '#5e5788', sleeveShade: '#49436c', forearm: '#958cbd', skin: '#dcae8d',
  });

  // Legs and shoes under the long coat.
  drawLeg(ctx, fx(-8), hipY, fx(-11), 0, {
    upper: 70, lower: 70, bend: -f, width: 25, color: '#d9cfc0', shade: '#b3a794', shoe: '#7a5a4d', shoeSole: '#3b2c26', facing: f,
  });
  drawLeg(ctx, fx(8), hipY, fx(13), 0, {
    upper: 70, lower: 70, bend: -f, width: 26, color: '#e3d9ca', shade: '#beb29f', shoe: '#846255', shoeSole: '#3d2e28', facing: f,
  });

  // Bread bag in the crook of the far arm.
  ctx.save();
  ctx.translate(fx(36), -178 + bob * 0.4);
  ctx.rotate(f * 0.04 + Math.sin(t * 1.1 + 0.5) * 0.02);
  fillRoundRect(ctx, -19, 0, 38, 44, 5, '#e0c89f', 'rgba(86,62,38,0.35)', 1.5);
  ellipse(ctx, -7, -4, 8, 12, '#d8a55a');
  ellipse(ctx, 7, -2, 7, 11, '#c89148');
  ctx.strokeStyle = 'rgba(110,72,36,0.5)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(-6, -9);
  ctx.lineTo(-7, 2);
  ctx.moveTo(8, -8);
  ctx.lineTo(7, 3);
  ctx.stroke();
  ctx.restore();

  // Long lavender coat.
  drawTorso(ctx, fx(sway * 0.2), shoulderY, hipY + 22, 76, 64, '#958cbd', '#5f588b');
  fillRoundRect(ctx, fx(-4) - 3, shoulderY + 4, 6, 110, 3, 'rgba(60,52,94,0.45)');
  for (let button = 0; button < 3; button += 1) {
    circle(ctx, fx(6), shoulderY + 48 + button * 25, 2.8, 'rgba(250,244,231,0.75)');
  }
  // Cream blouse collar and coral scarf.
  ctx.fillStyle = 'rgba(248,242,226,0.92)';
  ctx.beginPath();
  ctx.moveTo(fx(6), shoulderY + 2);
  ctx.lineTo(fx(22), shoulderY + 26);
  ctx.lineTo(fx(5), shoulderY + 38);
  ctx.closePath();
  ctx.fill();
  fillRoundRect(ctx, fx(1) - 17, shoulderY + 2, 34, 15, 7, '#e07967');
  fillRoundRect(ctx, fx(-4) - 10, shoulderY + 12, 12, 34, 5, '#c96556');

  // Silver bun and head.
  fillRoundRect(ctx, fx(sway * 0.1) - 8, shoulderY - 20, 16, 24, 8, '#c79778');
  ctx.save();
  ctx.translate(fx(sway * 0.2), shoulderY - 43);
  ctx.rotate(f * (0.08 + Math.sin(t * 0.8 + 0.7) * 0.02));
  drawHead(ctx, 0, 0, 23, {
    facing: f, skin: '#d9ae8e', hair: '#e3ded6', style: 'bun', glasses: false, smile: 0.62, mouthColor: '#85524d',
  });
  // Small pearl earring.
  circle(ctx, fx(-8), 10, 3.4, 'rgba(255,250,238,0.95)');
  ctx.restore();

  // Near arm performing the toss.
  drawArm(ctx, fx(-4), shoulderY + 12, throwX, throwY, {
    upper: 46, lower: 44, bend: f, width: 23,
    sleeve: '#7f77ab', sleeveShade: '#544d7e', forearm: '#958cbd', skin: '#dcae8d',
  });
  // Bread piece held during wind-up.
  if (cycle < TOSS_RELEASE + 0.03) {
    ellipse(ctx, throwX - 6, throwY - 4, 8, 5.5, '#dcab62', -0.4);
    ellipse(ctx, throwX - 10, throwY + 2, 5, 4, '#c8924c', 0.2);
  }
  ctx.restore();
}

function drawBreadToss(ctx, t) {
  const cycle = (t % TOSS_PERIOD) / TOSS_PERIOD;
  const since = cycle - TOSS_RELEASE;
  const startX = WOMAN_X - 64;
  const startY = WOMAN_GROUND - 196;
  const targetX = 858;
  const targetY = 842;

  if (since >= 0) {
    const flight = clamp01(since / 0.52);
    const landed = since > 0.52;
    // Golden crumbs in a graceful arc from hand to pond.
    if (!landed) {
      const count = 11;
      for (let index = 0; index < count; index += 1) {
        const spread = (seeded(index + 4) - 0.5) * 150;
        const lift = 60 + seeded(index + 15) * 100;
        const stagger = seeded(index + 9) * 0.12;
        const f = clamp01((flight - stagger) / (1 - stagger));
        const x = lerp(startX, targetX + (seeded(index + 21) - 0.5) * 120, f);
        const y = lerp(startY, targetY + (seeded(index + 33) - 0.5) * 30, f) - Math.sin(f * Math.PI) * lift;
        const size = 3.2 + seeded(index + 7) * 3.8;
        ctx.save();
        ctx.translate(x + spread * f * 0.2, y);
        ctx.rotate(f * 5 + index);
        ellipse(ctx, 0, 0, size, size * 0.62, index % 2 ? '#f1cf8e' : '#d5a45c');
        ctx.restore();
      }
    } else {
      // Crumbs floating on the surface near the ducks.
      const settle = clamp01((since - 0.52) / 0.25);
      for (let index = 0; index < 9; index += 1) {
        const x = targetX + (seeded(index + 61) - 0.5) * 120;
        const y = targetY + (seeded(index + 77) - 0.5) * 28 + Math.sin(t * 2 + index) * 1.5;
        ellipse(ctx, x, y, 4.2 + seeded(index) * 2.2, 2.4, rgba(index % 2 ? '#eed09c' : '#c99956', 0.85 * settle));
      }
      // Concentric feeding ripples.
      ctx.strokeStyle = rgba('#e8f6e9', 0.34 * (1 - clamp01((since - 0.52) / 0.45)));
      ctx.lineWidth = 2;
      for (let ring = 0; ring < 2; ring += 1) {
        const spread = clamp01((since - 0.52) / 0.45);
        ctx.beginPath();
        ctx.ellipse(targetX, targetY + 4, 26 + spread * 64 + ring * 24, 7 + spread * 13 + ring * 4, 0, 0, TAU);
        ctx.stroke();
      }
    }
  }
}

function drawReeds(ctx, t) {
  const reeds = [];
  for (let index = 0; index < 18; index += 1) {
    reeds.push({
      x: 18 + seeded(index + 4) * 260,
      height: 160 + seeded(index + 12) * 220,
      lean: (seeded(index + 8) - 0.4) * 70,
      phase: seeded(index + 1) * 4,
      cattail: index % 3 === 0,
    });
  }
  for (const reed of reeds) {
    const baseY = 980 + seeded(Math.round(reed.x)) * 100;
    const sway = Math.sin(t * 1.1 + reed.phase) * 10;
    const topX = reed.x + reed.lean + sway;
    const topY = baseY - reed.height;
    ctx.strokeStyle = reed.cattail ? '#3c5c39' : '#4f7445';
    ctx.lineWidth = reed.cattail ? 5 : 3;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(reed.x, baseY);
    ctx.quadraticCurveTo(reed.x + reed.lean * 0.3, baseY - reed.height * 0.55, topX, topY);
    ctx.stroke();
    // Leaves.
    for (const side of [-1, 1]) {
      const ly = baseY - reed.height * (0.38 + (side + 1) * 0.12);
      ctx.fillStyle = side < 0 ? '#466b3f' : '#5f854d';
      ctx.beginPath();
      ctx.moveTo(reed.x, ly);
      ctx.quadraticCurveTo(reed.x + side * 58, ly - 48, reed.x + side * 84 + sway, ly - 18);
      ctx.quadraticCurveTo(reed.x + side * 44, ly - 12, reed.x, ly + 6);
      ctx.closePath();
      ctx.fill();
    }
    if (reed.cattail) {
      const angle = Math.atan2(topY - (baseY - reed.height * 0.55), topX - (reed.x + reed.lean * 0.3));
      ctx.save();
      ctx.translate(lerp(topX, topX - Math.cos(angle) * 20, 0.5), topY + 16);
      ctx.rotate(angle + Math.PI / 2);
      fillRoundRect(ctx, -8, -30, 16, 58, 8, '#5a3826');
      fillRoundRect(ctx, -5, -28, 5, 52, 3, 'rgba(160,112,70,0.45)');
      ctx.restore();
    }
  }
}

function drawFlowerBed(ctx, t) {
  // Dark foreground grass bank at bottom-left.
  const bed = ctx.createLinearGradient(0, 880, 0, H);
  bed.addColorStop(0, 'rgba(28,64,42,0)');
  bed.addColorStop(0.3, '#28513c');
  bed.addColorStop(1, '#122a25');
  ctx.fillStyle = bed;
  ctx.beginPath();
  ctx.moveTo(0, 920);
  ctx.quadraticCurveTo(210, 880, 430, 956);
  ctx.quadraticCurveTo(520, 998, 560, H);
  ctx.lineTo(0, H);
  ctx.closePath();
  ctx.fill();

  // Grass tufts.
  for (let index = 0; index < 42; index += 1) {
    const x = seeded(index + 32) * 500;
    const y = 956 + seeded(index + 9) * 120;
    const sway = Math.sin(t * 1.3 + index) * 5;
    ctx.strokeStyle = index % 3 === 0 ? '#70915a' : '#3e6446';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.quadraticCurveTo(x + sway - 5, y - 20, x + sway - 10, y - 36);
    ctx.stroke();
  }

  // Flowers.
  const flowers = [
    [86, 1010, 1.15, '#f5efe0', '#f0c84e'], [162, 976, 0.95, '#f39b60', '#8a3f2c'], [242, 1010, 1.05, '#f6f0e4', '#efc84b'],
    [318, 986, 0.9, '#e97c93', '#f8d87a'], [392, 1024, 1.0, '#f8f2e6', '#eec44a'], [456, 1002, 0.82, '#f3a763', '#7d3a2a'],
  ];
  for (let index = 0; index < flowers.length; index += 1) {
    const [x, y, scale, petal, center] = flowers[index];
    const sway = Math.sin(t * 1.2 + index * 1.4) * 7;
    const topX = x + sway;
    const topY = y - 96 * scale;
    ctx.strokeStyle = '#4e7a4c';
    ctx.lineWidth = 5 * scale;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(x, y + 24);
    ctx.quadraticCurveTo(x + sway * 0.4, y - 36, topX, topY);
    ctx.stroke();
    // Leaves.
    ellipse(ctx, x + 18 * scale, y - 24, 20 * scale, 7 * scale, '#4c7948', -0.5);
    ellipse(ctx, x - 16 * scale, y - 40, 18 * scale, 6 * scale, '#5e8a55', 0.5);
    // Petals.
    const petals = index % 2 === 0 ? 7 : 5;
    for (let petalIndex = 0; petalIndex < petals; petalIndex += 1) {
      const angle = (petalIndex / petals) * TAU + index;
      ellipse(ctx, topX + Math.cos(angle) * 15 * scale, topY + Math.sin(angle) * 11 * scale, 13 * scale, 7 * scale, petal, angle);
    }
    circle(ctx, topX, topY, 8 * scale, center);
    circle(ctx, topX - 2, topY - 2, 3 * scale, 'rgba(255,255,255,0.4)');
  }
}

function drawWillowCanopy(ctx, t) {
  // Big framing branches from the top corners.
  ctx.save();
  ctx.fillStyle = '#193a31';
  ctx.beginPath();
  ctx.moveTo(W, 0);
  ctx.lineTo(W, 250);
  ctx.quadraticCurveTo(1740, 180, 1600, 80);
  ctx.quadraticCurveTo(1740, 40, 1660, 0);
  ctx.closePath();
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(0, 180);
  ctx.quadraticCurveTo(180, 130, 330, 40);
  ctx.quadraticCurveTo(180, 10, 250, 0);
  ctx.closePath();
  ctx.fill();

  // Hanging willow leaf strands.
  const strands = [];
  for (let index = 0; index < 22; index += 1) {
    const fromRight = index % 2 === 0;
    strands.push({
      x: fromRight ? 1520 + seeded(index + 7) * 390 : 20 + seeded(index + 7) * 300,
      top: fromRight ? 40 + seeded(index + 17) * 90 : 22 + seeded(index + 17) * 80,
      length: 150 + seeded(index + 27) * 230,
      phase: seeded(index + 31) * 6,
      shade: index % 3,
    });
  }
  for (const strand of strands) {
    const sway = Math.sin(t * 0.8 + strand.phase) * 16;
    ctx.strokeStyle = strand.shade === 0 ? '#2f6450' : strand.shade === 1 ? '#427a5a' : '#6c9a66';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(strand.x, strand.top);
    ctx.quadraticCurveTo(strand.x + sway * 0.5, strand.top + strand.length * 0.55, strand.x + sway, strand.top + strand.length);
    ctx.stroke();
    for (let leaf = 1; leaf < 8; leaf += 1) {
      const u = leaf / 8;
      const lx = strand.x + sway * u * u + Math.sin(leaf * 2.1 + strand.phase) * 9;
      const ly = strand.top + strand.length * u;
      ellipse(ctx, lx + (leaf % 2 === 0 ? 8 : -8), ly, 13, 5, strand.shade === 0 ? '#356d55' : '#568b62', leaf % 2 === 0 ? 0.6 : -0.6);
    }
  }
  ctx.restore();
}

function drawButterflies(ctx, t) {
  const pair = [[455, 742, '#f4bd57', 0], [615, 690, '#f3e1a0', 1.9]];
  for (const [bx, by, color, phase] of pair) {
    const x = bx + Math.sin(t * 0.8 + phase) * 60 + Math.sin(t * 2.2 + phase) * 12;
    const y = by + Math.cos(t * 0.9 + phase) * 34 + Math.sin(t * 3.1 + phase) * 8;
    const flap = 0.3 + 0.7 * Math.abs(Math.sin(t * 12 + phase));
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(Math.sin(t * 1.6 + phase) * 0.3);
    ellipse(ctx, -8 * flap, -3, 8 * flap + 2, 11, color, -0.4);
    ellipse(ctx, 8 * flap, -3, 8 * flap + 2, 11, color, 0.4);
    ellipse(ctx, -5 * flap, 6, 5 * flap + 1, 7, rgba(color, 0.85), 0.4);
    ellipse(ctx, 5 * flap, 6, 5 * flap + 1, 7, rgba(color, 0.85), -0.4);
    fillRoundRect(ctx, -1.6, -9, 3.2, 18, 2, '#3a2b22');
    ctx.restore();
  }
}

function drawLightRays(ctx, t) {
  ctx.save();
  ctx.globalCompositeOperation = 'screen';
  const shimmer = 0.035 + Math.sin(t * 0.5) * 0.01;
  for (let index = 0; index < 4; index += 1) {
    const spread = 120 + index * 120;
    const beam = ctx.createLinearGradient(520, 388, 520 + spread * 3, 1080);
    beam.addColorStop(0, rgba('#fff0c5', shimmer + 0.03));
    beam.addColorStop(1, rgba('#fff0c5', 0));
    ctx.fillStyle = beam;
    ctx.beginPath();
    ctx.moveTo(520 + index * 22, 388);
    ctx.lineTo(520 + index * 22 + 44, 388);
    ctx.lineTo(520 + spread * 3 + 160, 1080);
    ctx.lineTo(520 + spread * 3 - 140, 1080);
    ctx.closePath();
    ctx.fill();
  }
  // Soft motes of pollen in the sunlight.
  for (let index = 0; index < 26; index += 1) {
    const x = 420 + seeded(index + 11) * 1150 + Math.sin(t * 0.35 + index) * 40;
    const y = 420 + seeded(index + 65) * 500 + Math.cos(t * 0.3 + index * 1.4) * 26;
    const alpha = 0.16 + seeded(index + 4) * 0.28;
    circle(ctx, x, y, 1.5 + seeded(index + 8) * 2.6, rgba('#fff3cf', alpha));
  }
  ctx.restore();
}
