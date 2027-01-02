import {
  SCENE_WIDTH as W,
  SCENE_HEIGHT as H,
  TAU,
  clamp01,
  lerp,
  seg,
  smooth,
  smoothSeg,
  easeInOut,
  easeOutCubic,
  easeInCubic,
  pulse,
  seeded,
  rgba,
  roundRect,
  fillRoundRect,
  circle,
  ellipse,
  glow,
  glowEllipse,
  drawLimb,
  drawArm,
  drawLeg,
  drawHead,
  drawTorso,
  drawStar,
} from './sceneKit.js';

const JACKET = '#215a68';
const JACKET_SHADE = '#123742';
const PANTS = '#1c2834';
const PANTS_SHADE = '#101923';
const SKIN = '#c9926d';

export function drawCybercabPickup(ctx, { time = 0, p = 0 } = {}) {
  const t = Math.max(0, Number(time) || 0);
  const prog = clamp01(p);

  drawSky(ctx, t);
  drawCity(ctx, t);
  drawStreet(ctx, t);
  drawSidewalk(ctx, t);
  drawBackgroundPalms(ctx, t);
  drawStreetLamp(ctx, t);

  const approach = easeOutCubic(seg(prog, 0.015, 0.34));
  const depart = easeInCubic(seg(prog, 0.84, 1));
  const carX = lerp(-480, 815, approach) + depart * 2300;
  const carGroundY = 905;
  const doorOpen = smoothSeg(prog, 0.355, 0.455) * (1 - smoothSeg(prog, 0.735, 0.825));
  const braking = prog > 0.26 && prog < 0.86;
  const wheelTurn = approach * 22 + depart * 64;
  const carOnScreen = carX > -520 && carX < 2150;

  if (carOnScreen) {
    drawHeadlightBeam(ctx, carX + 226, carGroundY - 66, 1 - depart * 0.4);
    glowEllipse(ctx, carX, carGroundY + 16, 280, 34, '#000000', 0.68);
    glowEllipse(ctx, carX, carGroundY + 12, 190, 18, '#4fe3d4', 0.14 + doorOpen * 0.12);
    if (doorOpen > 0.01) {
      glowEllipse(ctx, carX - 68, carGroundY + 10, 130, 20, '#ffd28a', 0.34 * doorOpen);
    }
    if (depart > 0) drawSpeedLines(ctx, carX, carGroundY, depart);
    drawCybercab(ctx, carX, carGroundY, { doorOpen, wheelTurn, braking, depart });
  }

  if (prog < 0.74) {
    const waiting = prog < 0.39;
    const walkT = seg(prog, 0.39, 0.55);
    const walking = walkT > 0 && walkT < 1;
    const enterT = smooth(seg(prog, 0.55, 0.72));
    const entering = prog >= 0.55;

    let riderX;
    let riderGround;
    if (waiting) {
      riderX = 1180 + Math.sin(t * 1.5) * 1.6;
      riderGround = 985;
    } else if (!entering) {
      const eased = easeInOut(walkT);
      riderX = lerp(1180, 790, eased);
      riderGround = lerp(985, 912, smooth(walkT));
    } else {
      riderX = lerp(790, carX - 70, enterT);
      riderGround = lerp(912, 846, enterT);
    }
    const riderScale = entering ? lerp(1, 0.72, enterT) : 1;
    const riderAlpha = 1 - smooth(seg(prog, 0.635, 0.735));
    const phoneUp = waiting && prog < 0.24;
    const hail = smoothSeg(prog, 0.24, 0.3) * (1 - smoothSeg(prog, 0.355, 0.415));
    const reach = entering ? enterT : 0;
    const walkPhase = walkT * Math.PI * 5;

    if (riderAlpha > 0.02) {
      // Soft contact shadow on the pavement.
      ellipse(ctx, riderX, riderGround + 4, 54 * riderScale, 11 * riderScale, rgba('#000000', 0.42 * riderAlpha));
      drawRider(ctx, riderX, riderGround, {
        facing: -1,
        time: t,
        walkPhase,
        walking,
        phoneUp,
        hail,
        reach,
        scale: riderScale,
        alpha: riderAlpha,
      });
    }
  }

  drawForegroundLeaves(ctx, t);
  drawBokeh(ctx, t);
}

function drawSky(ctx, t) {
  const sky = ctx.createLinearGradient(0, 0, 0, 700);
  sky.addColorStop(0, '#061a25');
  sky.addColorStop(0.28, '#0d3a49');
  sky.addColorStop(0.52, '#2d7376');
  sky.addColorStop(0.7, '#b27f5c');
  sky.addColorStop(0.84, '#efb575');
  sky.addColorStop(1, '#ffdbab');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, W, 700);

  glow(ctx, 1435, 548, 420, '#ffd08a', 0.55);
  circle(ctx, 1435, 556, 62, rgba('#fff1cb', 0.94));
  glow(ctx, 1435, 556, 120, '#fff3d2', 0.55);

  // Long dusk clouds with warm undersides.
  ctx.save();
  const drift = Math.sin(t * 0.05) * 16;
  const clouds = [
    [220, 190, 300, 22, 0.1], [720, 140, 240, 16, 0.08], [1080, 250, 360, 20, 0.12],
    [1520, 190, 280, 18, 0.1], [420, 320, 420, 18, 0.14], [1320, 370, 320, 14, 0.16],
  ];
  for (const [x, y, width, height, alpha] of clouds) {
    ellipse(ctx, x + drift, y, width, height, rgba('#ffd9b0', alpha));
    ellipse(ctx, x + drift + width * 0.2, y + 10, width * 0.6, height * 0.7, rgba('#1a4b59', alpha * 0.8));
  }
  ctx.restore();

  // A few gulls against the sunset.
  ctx.strokeStyle = 'rgba(17,34,42,0.7)';
  ctx.lineWidth = 2;
  for (let index = 0; index < 4; index += 1) {
    const bx = 1040 + index * 74 + Math.sin(t * 0.4 + index) * 22;
    const by = 300 - index * 18 + Math.cos(t * 0.5 + index) * 6;
    const span = 8 + (index % 2) * 3;
    ctx.beginPath();
    ctx.moveTo(bx - span, by);
    ctx.quadraticCurveTo(bx - span * 0.4, by - span * 0.7, bx, by);
    ctx.quadraticCurveTo(bx + span * 0.4, by - span * 0.7, bx + span, by);
    ctx.stroke();
  }
}

function drawCity(ctx, t) {
  // Ocean strip at the horizon.
  const sea = ctx.createLinearGradient(0, 570, 0, 675);
  sea.addColorStop(0, '#2c777b');
  sea.addColorStop(0.5, '#1c5860');
  sea.addColorStop(1, '#0d333d');
  ctx.fillStyle = sea;
  ctx.fillRect(0, 575, W, 105);
  for (let row = 0; row < 6; row += 1) {
    const y = 590 + row * 13;
    ctx.fillStyle = rgba('#ffe0ad', 0.14 - row * 0.015);
    const shift = Math.sin(t * 0.6 + row) * 14;
    ctx.fillRect(1260 + shift, y, 340 - row * 26, 2);
  }

  // Far skyline silhouettes.
  ctx.fillStyle = '#143541';
  const far = [[0, 560, 130, 70], [110, 520, 90, 110], [910, 540, 120, 90], [1010, 495, 74, 135], [1090, 530, 150, 100], [1240, 545, 110, 85], [1580, 515, 100, 115], [1780, 535, 150, 95]];
  for (const [x, y, width, height] of far) ctx.fillRect(x, y, width, height);
  ctx.fillStyle = rgba('#ffd48c', 0.38);
  for (let index = 0; index < 46; index += 1) {
    const bx = (seeded(index + 4) * 1860) | 0;
    const by = 590 + ((seeded(index + 77) * 70) | 0);
    if (bx > 940) ctx.fillRect(bx, by, 3, 4);
  }

  drawHotel(ctx, 40, 655, 330, 470, '#1f4b52', '#3a7276', '#ff8f7a', 7, 9, 11, 'BAYSIDE');
  drawHotel(ctx, 390, 655, 300, 395, '#513e4d', '#8a6470', '#7fe3d8', 6, 8, 43, 'HOTEL');
  drawHotel(ctx, 710, 655, 215, 305, '#1b3b46', '#44727a', '#ffc27a', 5, 6, 97, null);
  drawHotel(ctx, 1100, 655, 150, 205, '#16323c', '#2f5a62', '#ff7f98', 4, 5, 131, null);

  // Promenade rail and warm lamps below the buildings.
  ctx.fillStyle = '#102a33';
  ctx.fillRect(0, 648, W, 24);
  ctx.strokeStyle = 'rgba(255,214,160,0.25)';
  ctx.lineWidth = 2;
  for (let x = 20; x < W; x += 36) {
    ctx.beginPath();
    ctx.moveTo(x, 634);
    ctx.lineTo(x, 654);
    ctx.stroke();
  }
  ctx.beginPath();
  ctx.moveTo(0, 634);
  ctx.lineTo(W, 634);
  ctx.stroke();
  for (let index = 0; index < 9; index += 1) {
    const lx = 90 + index * 224;
    glow(ctx, lx, 640, 26, '#ffd89a', 0.35);
    circle(ctx, lx, 640, 3.4, '#fff0c8');
  }
}

function drawHotel(ctx, x, baseY, width, height, topColor, bottomColor, accent, columns, rows, seedBase, sign) {
  const top = baseY - height;
  const wall = ctx.createLinearGradient(x, top, x + width, baseY);
  wall.addColorStop(0, topColor);
  wall.addColorStop(1, bottomColor);
  ctx.fillStyle = wall;
  ctx.fillRect(x, top, width, height);

  // Art-deco stepped crown.
  fillRoundRect(ctx, x + width * 0.28, top - 30, width * 0.44, 34, 5, bottomColor);
  fillRoundRect(ctx, x + width * 0.39, top - 58, width * 0.22, 32, 5, topColor);
  ctx.fillRect(x + width * 0.49, top - 84, 4, 30);
  glow(ctx, x + width * 0.5, top - 68, 22, accent, 0.45);

  // Vertical neon fins.
  ctx.fillStyle = rgba(accent, 0.75);
  ctx.fillRect(x + width * 0.12, top + 28, 4, height * 0.62);
  ctx.fillRect(x + width * 0.86, top + 28, 4, height * 0.62);
  glow(ctx, x + width * 0.12, top + height * 0.36, 40, accent, 0.22);
  glow(ctx, x + width * 0.86, top + height * 0.36, 40, accent, 0.22);

  // Window grid with warm lit rooms.
  const marginX = width * 0.18;
  const usableW = width * 0.64;
  const cellW = usableW / columns;
  const startY = top + height * 0.15;
  const usableH = height * 0.68;
  const cellH = usableH / rows;
  for (let row = 0; row < rows; row += 1) {
    for (let col = 0; col < columns; col += 1) {
      const value = seeded(seedBase + row * 13 + col * 7);
      const wx = x + marginX + col * cellW + cellW * 0.16;
      const wy = startY + row * cellH + cellH * 0.18;
      const ww = cellW * 0.62;
      const wh = cellH * 0.52;
      if (value > 0.64) {
        ctx.fillStyle = rgba('#ffd692', 0.62 + value * 0.3);
      } else if (value > 0.34) {
        ctx.fillStyle = rgba('#8ed6cf', 0.28);
      } else {
        ctx.fillStyle = 'rgba(4,18,24,0.5)';
      }
      ctx.fillRect(wx, wy, ww, wh);
      if (value > 0.8) glow(ctx, wx + ww / 2, wy + wh / 2, Math.max(ww, wh) * 0.9, '#ffd28c', 0.18);
    }
    // Balcony line.
    if (row < rows - 1) {
      ctx.fillStyle = 'rgba(255,232,196,0.12)';
      ctx.fillRect(x + width * 0.07, startY + (row + 1) * cellH - 2, width * 0.86, 2);
    }
  }

  // Awning and ground floor glow.
  ctx.fillStyle = 'rgba(5,18,24,0.55)';
  ctx.fillRect(x, baseY - 76, width, 76);
  for (let index = 0; index < 4; index += 1) {
    const gx = x + width * 0.12 + index * width * 0.2;
    glow(ctx, gx + width * 0.06, baseY - 34, 44, '#ffcd85', 0.4);
    fillRoundRect(ctx, gx, baseY - 58, width * 0.12, 44, 3, rgba('#ffd695', 0.62));
  }

  if (sign) {
    ctx.save();
    ctx.translate(x + width * 0.92, top + 38);
    ctx.fillStyle = rgba('#fff1cd', 0.82);
    ctx.font = '600 15px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.shadowColor = rgba(accent, 0.9);
    ctx.shadowBlur = 14;
    for (let index = 0; index < sign.length; index += 1) {
      ctx.fillText(sign[index], 0, index * 18);
    }
    ctx.restore();
  }
}

function drawStreet(ctx, t) {
  const road = ctx.createLinearGradient(0, 660, 0, H);
  road.addColorStop(0, '#132830');
  road.addColorStop(0.34, '#0d1c24');
  road.addColorStop(1, '#050c12');
  ctx.fillStyle = road;
  ctx.fillRect(0, 660, W, H - 660);

  // Wet reflections of hotel lights and the sunset.
  ctx.save();
  for (let index = 0; index < 16; index += 1) {
    const x = 80 + index * 118 + Math.sin(index * 4.2) * 36;
    const height = 110 + seeded(index + 4) * 190;
    const width = 16 + seeded(index + 9) * 34;
    const color = index % 3 === 0 ? '#ffcd88' : index % 3 === 1 ? '#ff8f7a' : '#5fd8d0';
    const reflect = ctx.createLinearGradient(0, 670, 0, 670 + height);
    reflect.addColorStop(0, rgba(color, 0.26));
    reflect.addColorStop(1, rgba(color, 0));
    ctx.fillStyle = reflect;
    const shimmer = Math.sin(t * 0.7 + index) * 6;
    ctx.fillRect(x + shimmer, 672, width, height);
  }
  ctx.restore();

  // Warm sun reflection path.
  const sunPath = ctx.createLinearGradient(0, 668, 0, H);
  sunPath.addColorStop(0, 'rgba(255,208,138,0.42)');
  sunPath.addColorStop(0.55, 'rgba(255,190,120,0.1)');
  sunPath.addColorStop(1, 'rgba(255,190,120,0)');
  ctx.fillStyle = sunPath;
  ctx.beginPath();
  ctx.moveTo(1340, 666);
  ctx.lineTo(1530, 666);
  ctx.lineTo(1760, H);
  ctx.lineTo(1180, H);
  ctx.closePath();
  ctx.fill();
  for (let index = 0; index < 12; index += 1) {
    const y = 690 + index * 30;
    const sway = Math.sin(t * 1.1 + index) * 22;
    ctx.fillStyle = rgba('#ffe0a8', 0.22 - index * 0.014);
    ctx.fillRect(1410 - index * 14 + sway, y, 48 + index * 18, 3);
  }

  // Lane dashes and curb highlight.
  ctx.strokeStyle = 'rgba(232,221,196,0.18)';
  ctx.lineWidth = 5;
  ctx.setLineDash([46, 52]);
  ctx.beginPath();
  ctx.moveTo(0, 806);
  ctx.lineTo(W, 806);
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.strokeStyle = 'rgba(124,220,210,0.2)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(0, 672);
  ctx.lineTo(W, 672);
  ctx.stroke();

  // Tiny puddle glints.
  for (let index = 0; index < 18; index += 1) {
    const x = seeded(index + 21) * W;
    const y = 720 + seeded(index + 55) * 300;
    const width = 22 + seeded(index + 3) * 58;
    ctx.fillStyle = rgba('#bfeee8', 0.07 + seeded(index + 8) * 0.05);
    ellipse(ctx, x, y, width, 2.4, ctx.fillStyle);
  }
}

function drawSidewalk(ctx) {
  const walk = ctx.createLinearGradient(1000, 980, 1780, 1080);
  walk.addColorStop(0, '#3a4d52');
  walk.addColorStop(0.45, '#24363c');
  walk.addColorStop(1, '#101c22');
  ctx.fillStyle = walk;
  ctx.beginPath();
  ctx.moveTo(985, 996);
  ctx.lineTo(W, 932);
  ctx.lineTo(W, H);
  ctx.lineTo(900, H);
  ctx.quadraticCurveTo(940, 1030, 985, 996);
  ctx.closePath();
  ctx.fill();

  // Warm rim light along the curb.
  ctx.strokeStyle = 'rgba(255,214,158,0.34)';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(988, 994);
  ctx.lineTo(W, 930);
  ctx.stroke();
  ctx.strokeStyle = 'rgba(95,216,208,0.16)';
  ctx.lineWidth = 10;
  ctx.beginPath();
  ctx.moveTo(1010, 1012);
  ctx.lineTo(W, 952);
  ctx.stroke();

  // Paving joints.
  ctx.strokeStyle = 'rgba(6,16,20,0.36)';
  ctx.lineWidth = 2;
  for (let index = 0; index < 7; index += 1) {
    const x = 1080 + index * 150;
    const topY = 990 - (x - 1000) * 0.063;
    ctx.beginPath();
    ctx.moveTo(x, topY);
    ctx.lineTo(x - 34, H);
    ctx.stroke();
  }
  ctx.beginPath();
  ctx.moveTo(1030, 1048);
  ctx.lineTo(W, 1004);
  ctx.stroke();
}

function drawBackgroundPalms(ctx, t) {
  drawPalm(ctx, 1690, 920, 470, -0.22, t * 0.7, 1);
  drawPalm(ctx, 1845, 965, 420, 0.16, t * 0.6 + 1.4, 2);
  drawPalm(ctx, 1018, 690, 250, 0.12, t * 0.5 + 2.2, 0.7);
  drawPalm(ctx, 28, 690, 280, 0.16, t * 0.5 + 0.5, 0.7);
}

function drawPalm(ctx, x, baseY, height, lean, phase, scale = 1) {
  ctx.save();
  ctx.translate(x, baseY);
  ctx.scale(scale, scale);
  const sway = Math.sin(phase) * 0.035;
  const trunkTopX = lean * height * 0.42 + Math.sin(phase * 0.5) * 5;
  const trunkTopY = -height;

  const trunk = ctx.createLinearGradient(-26, 0, 30, 0);
  trunk.addColorStop(0, '#08171c');
  trunk.addColorStop(0.6, '#122b30');
  trunk.addColorStop(1, '#1f4042');
  ctx.fillStyle = trunk;
  ctx.beginPath();
  ctx.moveTo(-15, 0);
  ctx.quadraticCurveTo(trunkTopX - 18, -height * 0.5, trunkTopX - 8, trunkTopY);
  ctx.lineTo(trunkTopX + 8, trunkTopY);
  ctx.quadraticCurveTo(trunkTopX + 18, -height * 0.5, 17, 0);
  ctx.closePath();
  ctx.fill();

  for (let index = 1; index < 8; index += 1) {
    const ratio = index / 8;
    const cy = -height * ratio;
    const cx = lerp(0, trunkTopX, ratio * ratio * 0.6 + ratio * 0.4);
    ctx.strokeStyle = 'rgba(4,14,18,0.45)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(cx - 11 - ratio * 4, cy);
    ctx.quadraticCurveTo(cx, cy + 5, cx + 11 + ratio * 4, cy - 1);
    ctx.stroke();
  }

  const crownX = trunkTopX;
  const crownY = trunkTopY;
  const angles = [-2.86, -2.42, -1.98, -1.56, -1.14, -0.7, -0.28, 0.18, 2.94];
  for (let index = 0; index < angles.length; index += 1) {
    const angle = angles[index] + sway + Math.sin(phase + index * 1.7) * 0.025;
    const length = (index === 3 || index === 4 ? 215 : 178 + (index % 3) * 18) * (height / 470);
    const ex = crownX + Math.cos(angle) * length;
    const ey = crownY + Math.sin(angle) * length + 46 * (height / 470);
    const midX = crownX + Math.cos(angle) * length * 0.56;
    const midY = crownY + Math.sin(angle) * length * 0.56 - 22;
    ctx.fillStyle = index % 2 === 0 ? '#081b1f' : '#0b2326';
    ctx.beginPath();
    ctx.moveTo(crownX, crownY);
    ctx.quadraticCurveTo(midX, midY - 17, ex, ey);
    ctx.quadraticCurveTo(midX, midY + 22, crownX, crownY);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = rgba('#efbf84', 0.25);
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(crownX, crownY);
    ctx.quadraticCurveTo(midX, midY - 17, ex, ey);
    ctx.stroke();

    // Leaflet silhouettes hanging from the frond.
    ctx.strokeStyle = '#07161a';
    ctx.lineWidth = 3;
    for (let leaf = 0; leaf < 6; leaf += 1) {
      const u = 0.25 + leaf * 0.13;
      const lx = crownX + Math.cos(angle) * length * u;
      const ly = crownY + Math.sin(angle) * length * u - 12 * (1 - Math.abs(u - 0.5) * 2);
      ctx.beginPath();
      ctx.moveTo(lx, ly);
      ctx.lineTo(lx + Math.cos(angle + 1.1) * 30, ly + 34 + leaf * 2);
      ctx.stroke();
    }
  }
  circle(ctx, crownX - 6, crownY + 8, 12, '#0a1d20');
  circle(ctx, crownX + 14, crownY + 12, 10, '#0d2528');
  ctx.restore();
}

function drawStreetLamp(ctx, t) {
  const x = 1552;
  ctx.save();
  ctx.strokeStyle = '#0a1a20';
  ctx.lineWidth = 9;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(x, 952);
  ctx.lineTo(x, 500);
  ctx.quadraticCurveTo(x, 462, x - 62, 462);
  ctx.stroke();
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(x - 62, 462);
  ctx.quadraticCurveTo(x - 96, 466, x - 98, 492);
  ctx.stroke();
  fillRoundRect(ctx, x - 118, 488, 42, 15, 7, '#1a2d32');
  glow(ctx, x - 97, 502, 230, '#ffd28a', 0.36 + Math.sin(t * 1.1) * 0.02);
  ellipse(ctx, x - 97, 498, 16, 7, '#fff0c7');

  // Soft light cone down to the pavement.
  const cone = ctx.createLinearGradient(0, 500, 0, 990);
  cone.addColorStop(0, 'rgba(255,214,152,0.16)');
  cone.addColorStop(1, 'rgba(255,214,152,0)');
  ctx.fillStyle = cone;
  ctx.beginPath();
  ctx.moveTo(x - 110, 506);
  ctx.lineTo(x - 84, 506);
  ctx.lineTo(x + 150, 985);
  ctx.lineTo(x - 290, 985);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

function drawHeadlightBeam(ctx, x, y, strength = 1) {
  ctx.save();
  const beam = ctx.createLinearGradient(x, y, x + 530, y + 150);
  beam.addColorStop(0, rgba('#e6fffb', 0.42 * strength));
  beam.addColorStop(0.45, rgba('#9ef2ea', 0.14 * strength));
  beam.addColorStop(1, rgba('#9ef2ea', 0));
  ctx.fillStyle = beam;
  ctx.beginPath();
  ctx.moveTo(x, y - 18);
  ctx.lineTo(x + 560, y + 40);
  ctx.lineTo(x + 500, y + 200);
  ctx.lineTo(x, y + 26);
  ctx.closePath();
  ctx.fill();
  glow(ctx, x + 8, y, 68, '#d9fffa', 0.6 * strength);
  ctx.restore();
}

function drawWheel(ctx, x, y, radius, rotation, carGroundY = 0) {
  circle(ctx, x, y, radius + 2, '#050b0f');
  circle(ctx, x, y, radius, '#0d151b');
  circle(ctx, x, y, radius * 0.7, '#16242b');
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(rotation);
  circle(ctx, 0, 0, radius * 0.52, '#91a9aa');
  circle(ctx, 0, 0, radius * 0.44, '#1b2c33');
  ctx.strokeStyle = '#b9d0cc';
  ctx.lineWidth = 3.5;
  for (let spoke = 0; spoke < 5; spoke += 1) {
    ctx.rotate(TAU / 5);
    ctx.beginPath();
    ctx.moveTo(0, -radius * 0.12);
    ctx.lineTo(0, -radius * 0.46);
    ctx.stroke();
  }
  circle(ctx, 0, 0, radius * 0.13, '#56d9cf');
  ctx.restore();
  ctx.strokeStyle = 'rgba(0,0,0,0.55)';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(x, carGroundY, radius + 10, Math.PI * 1.06, Math.PI * 1.94);
  ctx.stroke();
}

function drawSpeedLines(ctx, carX, groundY, amount) {
  ctx.save();
  ctx.globalCompositeOperation = 'screen';
  for (let index = 0; index < 9; index += 1) {
    const y = groundY - 160 + index * 19;
    const length = 110 + seeded(index + 3) * 180;
    const x = carX - 270 - seeded(index + 8) * 360;
    const line = ctx.createLinearGradient(x, y, x + length, y);
    line.addColorStop(0, rgba('#9ef2ea', 0));
    line.addColorStop(0.5, rgba('#c5fbf6', 0.24 * amount));
    line.addColorStop(1, rgba('#c5fbf6', 0));
    ctx.fillStyle = line;
    ctx.fillRect(x, y, length, 2.5);
  }
  ctx.restore();
}

function drawCybercab(ctx, x, groundY, { doorOpen = 0, wheelTurn = 0, braking = false, depart = 0 } = {}) {
  ctx.save();
  ctx.translate(x, groundY);

  // Body shell.
  const body = ctx.createLinearGradient(0, -174, 0, -20);
  body.addColorStop(0, '#f6fcf8');
  body.addColorStop(0.3, '#c5e8e0');
  body.addColorStop(0.62, '#5c9aa0');
  body.addColorStop(1, '#173d45');
  ctx.fillStyle = body;
  ctx.beginPath();
  ctx.moveTo(-232, -44);
  ctx.bezierCurveTo(-238, -94, -214, -110, -170, -116);
  ctx.bezierCurveTo(-132, -122, -114, -146, -78, -160);
  ctx.bezierCurveTo(-52, -171, -10, -172, 36, -169);
  ctx.bezierCurveTo(98, -164, 142, -132, 184, -108);
  ctx.bezierCurveTo(216, -96, 237, -84, 238, -52);
  ctx.lineTo(230, -27);
  ctx.bezierCurveTo(218, -15, 188, -16, 170, -22);
  ctx.lineTo(-172, -22);
  ctx.bezierCurveTo(-208, -17, -228, -23, -232, -44);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = 'rgba(235,255,252,0.5)';
  ctx.lineWidth = 2;
  ctx.stroke();

  // Dark lower skirt.
  const skirt = ctx.createLinearGradient(0, -46, 0, -18);
  skirt.addColorStop(0, '#16434b');
  skirt.addColorStop(1, '#07171c');
  fillRoundRect(ctx, -214, -46, 434, 23, 10, skirt);

  // Glass canopy.
  const glass = ctx.createLinearGradient(-120, -160, 90, -104);
  glass.addColorStop(0, '#0c2732');
  glass.addColorStop(0.55, '#164550');
  glass.addColorStop(1, '#09202a');
  ctx.fillStyle = glass;
  ctx.beginPath();
  ctx.moveTo(-150, -112);
  ctx.quadraticCurveTo(-112, -150, -68, -158);
  ctx.quadraticCurveTo(-20, -165, 34, -160);
  ctx.quadraticCurveTo(90, -150, 132, -108);
  ctx.quadraticCurveTo(30, -116, -78, -110);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = 'rgba(190,250,244,0.42)';
  ctx.lineWidth = 2.5;
  ctx.stroke();
  ctx.fillStyle = 'rgba(227,255,251,0.14)';
  ctx.beginPath();
  ctx.moveTo(-114, -118);
  ctx.quadraticCurveTo(-70, -154, -8, -157);
  ctx.quadraticCurveTo(-44, -140, -72, -116);
  ctx.closePath();
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(48, -156);
  ctx.quadraticCurveTo(88, -138, 112, -113);
  ctx.lineTo(70, -113);
  ctx.quadraticCurveTo(62, -136, 34, -154);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = 'rgba(8,27,34,0.8)';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(-8, -164);
  ctx.lineTo(-14, -112);
  ctx.stroke();

  // Panel seams and side accent.
  ctx.strokeStyle = 'rgba(6,28,34,0.42)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(-8, -48);
  ctx.lineTo(-4, -24);
  ctx.moveTo(176, -102);
  ctx.lineTo(196, -40);
  ctx.stroke();
  fillRoundRect(ctx, -206, -60, 400, 5, 2.5, 'rgba(116,238,226,0.65)');

  // Open cabin aperture with warm interior.
  const cabin = ctx.createLinearGradient(0, -138, 0, -42);
  cabin.addColorStop(0, '#0a1a20');
  cabin.addColorStop(0.55, '#3b2a23');
  cabin.addColorStop(1, '#191514');
  fillRoundRect(ctx, -130, -138, 122, 98, 16, cabin);
  fillRoundRect(ctx, -116, -112, 46, 66, 12, '#bb8663');
  circle(ctx, -93, -120, 16, '#d19a75');
  fillRoundRect(ctx, -52, -104, 38, 56, 10, '#8e654f');
  if (doorOpen > 0.02) {
    glow(ctx, -68, -76, 84, '#ffcd88', 0.42 * doorOpen);
    ctx.strokeStyle = rgba('#8cf8ec', 0.5);
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(-124, -48);
    ctx.lineTo(-18, -48);
    ctx.stroke();
  }

  // Gull-wing style door panel, hinged at its top rear corner.
  ctx.save();
  ctx.translate(-130, -138);
  ctx.rotate(-doorOpen * 1.14);
  const door = ctx.createLinearGradient(0, 0, 120, 96);
  door.addColorStop(0, '#ebf8f4');
  door.addColorStop(0.45, '#b7ded8');
  door.addColorStop(1, '#4c878d');
  ctx.fillStyle = door;
  roundRect(ctx, 0, 0, 122, 96, 15);
  ctx.fill();
  ctx.strokeStyle = 'rgba(8,30,36,0.5)';
  ctx.lineWidth = 2;
  ctx.stroke();
  const doorGlass = ctx.createLinearGradient(0, 0, 122, 34);
  doorGlass.addColorStop(0, '#0c2832');
  doorGlass.addColorStop(1, '#1d525b');
  fillRoundRect(ctx, 6, 4, 110, 30, 10, doorGlass);
  fillRoundRect(ctx, 14, 10, 42, 6, 3, 'rgba(196,251,245,0.22)');
  fillRoundRect(ctx, 96, 48, 18, 5, 2.5, '#1b3b42');
  fillRoundRect(ctx, 4, 76, 112, 4, 2, 'rgba(110,236,224,0.55)');
  ctx.restore();

  // Roof pod and lidar.
  fillRoundRect(ctx, -28, -181, 54, 13, 7, '#102e36');
  circle(ctx, 0, -173, 4.5, rgba('#7ff4e8', 0.8 + Math.sin(wheelTurn) * 0.15));

  // Front and rear light bars.
  glow(ctx, 234, -64, 52, '#d9fffa', 0.7);
  fillRoundRect(ctx, 230, -80, 9, 34, 4, '#e9fffc');
  const rearStrength = braking ? 0.85 : 0.45;
  glow(ctx, -232, -68, braking ? 62 : 40, '#ff4d5f', rearStrength);
  fillRoundRect(ctx, -237, -80, 9, 26, 4, braking ? '#ff6274' : '#b83244');
  fillRoundRect(ctx, -234, -120, 12, 5, 2, '#ffd6a2');

  // Wheels and wheel arches.
  for (const wheelX of [-148, 150]) {
    ellipse(ctx, wheelX, -36, 49, 37, '#050b0f');
    drawWheel(ctx, wheelX, -36, 36, wheelTurn + (wheelX > 0 ? 0.4 : 0), -70);
  }

  // Nose and rear details.
  ctx.strokeStyle = 'rgba(7,29,35,0.55)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(214, -96);
  ctx.quadraticCurveTo(232, -88, 234, -68);
  ctx.stroke();
  fillRoundRect(ctx, -226, -58, 24, 4, 2, 'rgba(255,255,255,0.22)');
  if (depart > 0) {
    glowEllipse(ctx, -226, -20, 90, 16, '#ff5b6c', 0.3 * depart);
  }
  ctx.restore();
}

function drawRider(ctx, x, feetY, { facing = -1, time = 0, walkPhase = 0, walking = false, phoneUp = false, hail = 0, reach = 0, scale = 1, alpha = 1 } = {}) {
  const f = facing;
  const fx = (value) => value * f;
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.translate(x, feetY);
  ctx.scale(scale, scale);

  const idleSway = Math.sin(time * 1.4) * 1.4;
  const bob = (walking ? Math.abs(Math.sin(walkPhase)) * 4 : idleSway * 0.8);
  const lean = walking ? -5 : enteringLean(reach);
  const hipY = -146;
  const shoulderY = -254 + bob;
  const torsoTop = shoulderY;
  const torsoBottom = hipY - 4;

  const stride = walking ? Math.sin(walkPhase) * 34 : 0;
  const nearLift = walking ? Math.max(0, Math.cos(walkPhase)) * 16 : 0;
  const farLift = walking ? Math.max(0, -Math.cos(walkPhase)) * 16 : 0;

  const nearFoot = {
    x: walking ? fx(4 + stride) : fx(12) + fx(reach * 22),
    y: -nearLift - reach * 36,
  };
  const farFoot = {
    x: walking ? fx(-4 - stride) : fx(-10) + fx(reach * 10),
    y: -farLift - reach * 18,
  };

  const backX = -12 + lean;
  const frontX = 6 + lean;

  // Far leg, far arm and tote bag sit behind the torso.
  drawLeg(ctx, fx(-8), hipY, farFoot.x, farFoot.y, {
    upper: 72, lower: 72, bend: -f, width: 29, color: PANTS_SHADE, shade: '#0b131b', shoe: '#bfb7a8', facing: f,
  });

  let farHandX = fx(-2);
  let farHandY = -158;
  if (phoneUp) {
    farHandX = fx(30);
    farHandY = -210 + Math.sin(time * 1.7) * 2;
  } else if (walking) {
    farHandX = fx(-4) + fx(Math.sin(walkPhase) * 18);
    farHandY = -166;
  }
  if (reach > 0) {
    farHandX = lerp(farHandX, fx(52), reach);
    farHandY = lerp(farHandY, -230, reach);
  }
  drawArm(ctx, fx(backX), shoulderY + 8, farHandX, farHandY, {
    upper: 46, lower: 44, bend: f, width: 22, sleeve: JACKET_SHADE, sleeveShade: '#0d2a33', forearm: JACKET_SHADE, skin: SKIN,
  });

  // Canvas tote bag slung over the back shoulder.
  ctx.save();
  ctx.translate(fx(-28), -176);
  ctx.rotate(f - 1 > 0 ? 0.08 : -0.08);
  ctx.strokeStyle = '#b8a88e';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(fx(4), -46);
  ctx.quadraticCurveTo(fx(-2), -14, 0, 6);
  ctx.stroke();
  const bag = ctx.createLinearGradient(-22, 0, 24, 52);
  bag.addColorStop(0, '#e4d5ba');
  bag.addColorStop(0.6, '#c8b596');
  bag.addColorStop(1, '#948269');
  fillRoundRect(ctx, -22, 4, 44, 54, 7, bag);
  ctx.strokeStyle = 'rgba(70,54,36,0.35)';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.moveTo(-18, 20);
  ctx.lineTo(18, 20);
  ctx.moveTo(-10, 8);
  ctx.lineTo(-10, 54);
  ctx.moveTo(10, 8);
  ctx.lineTo(10, 54);
  ctx.stroke();
  ctx.restore();

  // Phone glow and handset.
  if (phoneUp || !walking) {
    ctx.save();
    ctx.translate(farHandX, farHandY - 4);
    ctx.rotate(f * 0.22);
    if (phoneUp) glow(ctx, 0, 0, 54, '#7ce8f0', 0.5);
    fillRoundRect(ctx, -8, -15, 16, 27, 3.5, '#11161d');
    fillRoundRect(ctx, -6, -12, 12, 21, 2, phoneUp ? '#a8f4f4' : '#26343d');
    ctx.restore();
  }

  // Torso.
  drawTorso(ctx, fx(lean * 0.6), torsoTop, torsoBottom + 8, 76, 56, JACKET, JACKET_SHADE);
  // Shirt collar and zip.
  ctx.fillStyle = 'rgba(238,234,220,0.9)';
  ctx.beginPath();
  ctx.moveTo(fx(2 + lean), torsoTop + 2);
  ctx.lineTo(fx(16 + lean), torsoTop + 28);
  ctx.lineTo(fx(2 + lean), torsoTop + 42);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = 'rgba(8,28,34,0.45)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(fx(3 + lean), torsoTop + 40);
  ctx.lineTo(fx(2 + lean), torsoBottom);
  ctx.stroke();
  fillRoundRect(ctx, fx(20 + lean), torsoTop + 46, 34, 5, 2.5, 'rgba(126,230,220,0.3)');

  // Near leg in front.
  drawLeg(ctx, fx(8), hipY, nearFoot.x, nearFoot.y, {
    upper: 72, lower: 72, bend: -f, width: 30, color: PANTS, shade: PANTS_SHADE, shoe: '#f0e9dc', facing: f,
  });

  // Head, neck and near arm.
  fillRoundRect(ctx, fx(lean * 0.4) - 9, shoulderY - 22, 18, 26, 8, '#b07e5c');
  const headTilt = walking ? -0.06 : phoneUp ? 0.12 : -0.03;
  ctx.save();
  ctx.translate(fx(lean * 0.2), shoulderY - 45);
  ctx.rotate(f * headTilt);
  drawHead(ctx, 0, 0, 25, {
    facing: f, skin: SKIN, hair: '#2c211e', style: 'short', smile: 0.3, mouthColor: '#7d453f',
  });
  ctx.restore();

  let nearHandX = fx(16) + fx(-Math.sin(walkPhase) * 26);
  let nearHandY = -156 + Math.abs(Math.cos(walkPhase)) * 5;
  if (!walking) {
    nearHandX = fx(18);
    nearHandY = -154 + idleSway * 0.5;
  }
  if (hail > 0) {
    nearHandX = lerp(nearHandX, fx(44) + Math.sin(time * 12) * 8, hail);
    nearHandY = lerp(nearHandY, -326 + Math.cos(time * 12) * 4, hail);
  }
  if (reach > 0) {
    nearHandX = lerp(nearHandX, fx(62), reach);
    nearHandY = lerp(nearHandY, -224, reach);
  }
  drawArm(ctx, fx(frontX), shoulderY + 10, nearHandX, nearHandY, {
    upper: 46, lower: 44, bend: f, width: 23, sleeve: JACKET, sleeveShade: JACKET_SHADE, forearm: JACKET, skin: SKIN,
  });
  if (hail > 0.05) {
    ctx.strokeStyle = rgba('#f4ead8', 0.4 * hail);
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(nearHandX, nearHandY - 2, 20, -0.9, 0.5);
    ctx.stroke();
  }
  ctx.restore();
}

function enteringLean(reach) {
  return -reach * 6;
}

function drawForegroundLeaves(ctx, t) {
  ctx.save();
  ctx.fillStyle = 'rgba(4,15,19,0.9)';
  const sway = Math.sin(t * 0.55) * 8;
  for (let index = 0; index < 5; index += 1) {
    const x = 1870 + sway * (0.4 + index * 0.12);
    const y = -20 + index * 88;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.quadraticCurveTo(x - 120, y + 42, x - 208 - index * 8, y + 134 + index * 10);
    ctx.quadraticCurveTo(x - 96, y + 102, x + 12, y + 30);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();
}

function drawBokeh(ctx, t) {
  ctx.save();
  ctx.globalCompositeOperation = 'screen';
  for (let index = 0; index < 14; index += 1) {
    const x = seeded(index + 12) * W;
    const y = 520 + seeded(index + 44) * 420;
    const radius = 6 + seeded(index + 5) * 22;
    const alpha = (0.025 + seeded(index + 7) * 0.05) * (0.7 + Math.sin(t * 0.8 + index) * 0.3);
    circle(ctx, x, y, radius, rgba(index % 3 === 0 ? '#ffdaa0' : '#8be9df', alpha));
  }
  ctx.restore();
}
