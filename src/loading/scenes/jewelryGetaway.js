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

const JACKET = '#20222c';
const JACKET_SHADE = '#10121a';
const PANTS = '#171a22';
const PANTS_SHADE = '#0c0e14';
const SKIN = '#bf8868';

export function drawJewelryGetaway(ctx, { time = 0, p = 0 } = {}) {
  const t = Math.max(0, Number(time) || 0);
  const prog = clamp01(p);

  drawNightSky(ctx, t);
  drawSkyline(ctx, t);
  drawJewelryStore(ctx, t, prog);
  drawPavement(ctx, t);

  const approach = easeOutCubic(seg(prog, 0.14, 0.36));
  const depart = easeInCubic(seg(prog, 0.735, 0.975));
  const carX = lerp(-560, 680, approach) + depart * 2550;
  const carGroundY = 978;
  const carDoorOpen = smoothSeg(prog, 0.3, 0.42) * (1 - smoothSeg(prog, 0.625, 0.715));
  const wheelTurn = approach * 24 + depart * 72;
  const carOnScreen = carX > -620 && carX < 2300;

  if (carOnScreen) {
    drawCarHeadlightBeam(ctx, carX + 240, carGroundY - 84, (approach > 0.05 || depart > 0) ? 1 : 0.45);
    glowEllipse(ctx, carX, carGroundY + 16, 300, 36, '#000000', 0.7);
    if (carDoorOpen > 0.01) glowEllipse(ctx, carX - 48, carGroundY + 10, 130, 20, '#ffd48f', 0.28 * carDoorOpen);
    if (depart > 0) drawDepartEffects(ctx, carX, carGroundY, depart, t);
    drawGetawayCar(ctx, carX, carGroundY, { doorOpen: carDoorOpen, wheelTurn, depart, time: t });
  }

  // Storefront door and alarm beacon.
  drawStoreDoorAndAlarm(ctx, t, prog);

  if (prog >= 0.075 && prog < 0.655) {
    const runT = seg(prog, 0.085, 0.5);
    const enterT = smooth(seg(prog, 0.5, 0.63));
    const running = runT < 1;
    let thiefX;
    let thiefGround;
    let scale = 1;
    let alpha = 1;
    if (running) {
      thiefX = lerp(1165, 635, runT);
      thiefGround = lerp(902, 972, smoothSeg(runT, 0, 0.3));
    } else {
      thiefX = lerp(635, carX - 48, enterT);
      thiefGround = lerp(972, 916, enterT);
      scale = lerp(1, 0.77, enterT);
      alpha = 1 - smooth(seg(prog, 0.575, 0.648));
    }
    if (alpha > 0.02) {
      ellipse(ctx, thiefX, thiefGround + 4, 58 * scale, 11 * scale, rgba('#000000', 0.5 * alpha));
      drawRobber(ctx, thiefX, thiefGround, {
        facing: -1,
        runPhase: runT * Math.PI * 10,
        running,
        reach: running ? 0 : enterT,
        scale,
        alpha,
        time: t,
      });
    }
  }

  drawForegroundAtmosphere(ctx, t);
  drawRain(ctx, t);
}

function drawNightSky(ctx, t) {
  const sky = ctx.createLinearGradient(0, 0, 0, 700);
  sky.addColorStop(0, '#050913');
  sky.addColorStop(0.45, '#0d1528');
  sky.addColorStop(0.8, '#221b36');
  sky.addColorStop(1, '#3a2338');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, W, 720);

  glow(ctx, 240, 150, 340, '#6c8cff', 0.18);
  circle(ctx, 240, 150, 44, 'rgba(225,233,255,0.82)');
  glow(ctx, 240, 150, 120, '#dfe8ff', 0.25);
  for (let index = 0; index < 70; index += 1) {
    const x = seeded(index + 2) * W;
    const y = seeded(index + 51) * 430;
    const flicker = 0.35 + 0.45 * pulse(t, 0.8 + seeded(index) * 2, index);
    circle(ctx, x, y, 0.8 + seeded(index + 9) * 1.5, rgba('#dfe8ff', flicker * 0.65));
  }

  // Soft violet cloud bands.
  for (let index = 0; index < 5; index += 1) {
    const x = 180 + index * 420 + Math.sin(t * 0.04 + index) * 30;
    ellipse(ctx, x, 250 + (index % 2) * 80, 280, 30, 'rgba(88,70,132,0.12)');
  }
}

function drawSkyline(ctx, t) {
  ctx.fillStyle = '#0a1322';
  const towers = [[0, 390, 150, 390], [130, 460, 100, 320], [240, 330, 140, 450], [370, 500, 130, 280], [500, 430, 120, 350], [610, 520, 150, 260], [760, 470, 110, 310], [870, 560, 130, 220]];
  for (const [x, y, width, height] of towers) {
    ctx.fillRect(x, y, width, height);
    if (x % 3 === 0) ctx.fillRect(x + width * 0.42, y - 34, 5, 34);
  }
  // Distant lit windows.
  for (let index = 0; index < 120; index += 1) {
    const x = seeded(index + 17) * 980;
    const y = 360 + seeded(index + 73) * 330;
    const lit = seeded(index + 31) > 0.45;
    if (!lit) continue;
    ctx.fillStyle = seeded(index + 4) > 0.7 ? rgba('#ffd792', 0.55) : rgba('#7fd8de', 0.4);
    ctx.fillRect(x, y, 5, 7);
  }
  // A distant elevated sign glow.
  glow(ctx, 880, 520, 100, '#ff6b9c', 0.25);
  fillRoundRect(ctx, 830, 506, 100, 20, 4, 'rgba(255,120,170,0.5)');
  ctx.fillStyle = 'rgba(255,238,242,0.7)';
  ctx.font = '700 12px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('NIGHTS', 880, 516);
  ctx.textAlign = 'left';
  ctx.textBaseline = 'alphabetic';
}

function drawJewelryStore(ctx, t, prog) {
  ctx.save();
  ctx.translate(-150, 0);
  const x = 1000;
  const baseY = 905;
  const top = 150;
  const width = 880;

  // Outer facade with warm stone lit by display windows.
  const wall = ctx.createLinearGradient(x, top, x + width, baseY);
  wall.addColorStop(0, '#342a35');
  wall.addColorStop(0.5, '#51414a');
  wall.addColorStop(1, '#2a222c');
  ctx.fillStyle = wall;
  ctx.fillRect(x, top, width, baseY - top);

  // Cornice and deco vertical pillars.
  fillRoundRect(ctx, x - 18, top - 10, width + 36, 34, 6, '#251e28');
  fillRoundRect(ctx, x - 10, top + 24, width + 20, 10, 4, 'rgba(226,186,112,0.5)');
  const pillars = [x + 8, x + 248, x + 770, x + 850];
  for (const px of pillars) {
    const column = ctx.createLinearGradient(px, 0, px + 34, 0);
    column.addColorStop(0, '#3a2c34');
    column.addColorStop(0.5, '#775c5c');
    column.addColorStop(1, '#33262e');
    ctx.fillStyle = column;
    ctx.fillRect(px, top + 42, 34, baseY - top - 42);
    ctx.fillStyle = 'rgba(234,198,128,0.5)';
    ctx.fillRect(px + 5, top + 52, 3, baseY - top - 90);
    ctx.fillRect(px + 26, top + 52, 3, baseY - top - 90);
  }

  // Jewelry display windows.
  drawDisplayWindow(ctx, x + 56, 430, 180, 330, t, 1);
  drawDisplayWindow(ctx, x + 430, 430, 330, 330, t, 2);

  // Gold sign band above the windows.
  const signBand = ctx.createLinearGradient(x + 80, 0, x + 800, 0);
  signBand.addColorStop(0, 'rgba(24,18,26,0.2)');
  signBand.addColorStop(0.5, 'rgba(16,12,20,0.72)');
  signBand.addColorStop(1, 'rgba(24,18,26,0.2)');
  fillRoundRect(ctx, x + 70, 286, 740, 112, 8, signBand, 'rgba(226,186,112,0.35)', 2);
  ctx.save();
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = '700 68px Georgia, "Times New Roman", serif';
  const gold = ctx.createLinearGradient(0, 300, 0, 374);
  gold.addColorStop(0, '#fff3c9');
  gold.addColorStop(0.45, '#e8bf76');
  gold.addColorStop(1, '#9e6e2e');
  ctx.fillStyle = gold;
  ctx.shadowColor = 'rgba(255,191,104,0.75)';
  ctx.shadowBlur = 26;
  ctx.fillText('JEWELERS', x + 440, 342);
  ctx.shadowBlur = 0;
  ctx.font = '600 15px Georgia, serif';
  ctx.fillStyle = 'rgba(255,232,191,0.7)';
  ctx.fillText('F I N E   J E W E L R Y   ·   E S T .  1 9 5 8', x + 440, 388);
  ctx.restore();

  // Awning over the display windows.
  ctx.fillStyle = '#5d1f32';
  ctx.beginPath();
  ctx.moveTo(x + 36, 410);
  ctx.lineTo(x + 802, 410);
  ctx.lineTo(x + 782, 438);
  ctx.lineTo(x + 56, 438);
  ctx.closePath();
  ctx.fill();
  for (let index = 0; index < 14; index += 1) {
    const ax = x + 48 + index * 54;
    ctx.fillStyle = index % 2 === 0 ? 'rgba(240,196,121,0.55)' : 'rgba(90,26,48,0.4)';
    ctx.beginPath();
    ctx.moveTo(ax, 410);
    ctx.lineTo(ax + 28, 410);
    ctx.lineTo(ax + 22, 438);
    ctx.lineTo(ax - 4, 438);
    ctx.closePath();
    ctx.fill();
  }

  // Base plinth and warm spill on pavement.
  fillRoundRect(ctx, x - 8, baseY - 26, width + 16, 30, 4, '#1b151e');
  glowEllipse(ctx, x + 440, baseY + 18, 500, 44, '#ffd085', 0.25);
  ctx.restore();
}

function drawDisplayWindow(ctx, x, y, width, height, t, seed) {
  // Window frame.
  fillRoundRect(ctx, x - 10, y - 10, width + 20, height + 20, 5, '#17111a', 'rgba(226,186,112,0.55)', 3);
  const light = ctx.createLinearGradient(x, y, x, y + height);
  light.addColorStop(0, '#ffe8b0');
  light.addColorStop(0.45, '#d79958');
  light.addColorStop(1, '#6f3b30');
  fillRoundRect(ctx, x, y, width, height, 3, light);

  // Velvet display shelves.
  fillRoundRect(ctx, x + 10, y + height * 0.58, width - 20, height * 0.18, 4, '#4a1729');
  fillRoundRect(ctx, x + 10, y + height * 0.8, width - 20, height * 0.18, 4, '#33101d');
  glow(ctx, x + width * 0.5, y + 24, width * 0.55, '#fff4d0', 0.55);

  // Hanging lamps inside the window.
  for (let index = 0; index < 3; index += 1) {
    const lx = x + width * (0.22 + index * 0.28);
    ctx.strokeStyle = 'rgba(48,30,22,0.6)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(lx, y);
    ctx.lineTo(lx, y + 30);
    ctx.stroke();
    glow(ctx, lx, y + 38, 34, '#fff6dc', 0.75);
    circle(ctx, lx, y + 36, 5, '#fff8e3');
  }

  // Necklace busts and diamonds.
  const items = width > 260 ? 4 : 2;
  for (let index = 0; index < items; index += 1) {
    const ix = x + width * ((index + 0.5) / items);
    const iy = y + height * 0.58;
    fillRoundRect(ctx, ix - 24, iy - 48, 48, 48, 6, '#261a20');
    circle(ctx, ix, iy - 58, 14, '#3a2830');
    ctx.strokeStyle = '#ffe7a6';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(ix, iy - 46, 22, 0.15 * Math.PI, 0.85 * Math.PI);
    ctx.stroke();
    const shimmer = 0.65 + 0.35 * pulse(t, 2.2 + seed, index * 2.1);
    drawStar(ctx, ix, iy - 32, 9, 4, 4, `rgba(255,248,220,${shimmer})`, 0.2);
    glow(ctx, ix, iy - 32, 20, '#fff7da', 0.5 * shimmer);
  }

  // Gem stands on lower shelf.
  for (let index = 0; index < items + 1; index += 1) {
    const ix = x + width * ((index + 0.5) / (items + 1));
    const iy = y + height * 0.85;
    glow(ctx, ix, iy - 14, 26, '#ffe8b5', 0.4);
    ctx.fillStyle = '#fff2c4';
    ctx.beginPath();
    ctx.moveTo(ix, iy - 28);
    ctx.lineTo(ix + 12, iy - 14);
    ctx.lineTo(ix, iy);
    ctx.lineTo(ix - 12, iy - 14);
    ctx.closePath();
    ctx.fill();
    if ((index + seed) % 2 === 0) drawStar(ctx, ix + 10, iy - 26, 7, 2.5, 4, 'rgba(255,255,240,0.9)', t * 0.4);
  }

  // Glass reflection.
  ctx.fillStyle = 'rgba(255,255,255,0.1)';
  ctx.beginPath();
  ctx.moveTo(x + width * 0.08, y);
  ctx.lineTo(x + width * 0.34, y);
  ctx.lineTo(x + width * 0.06, y + height);
  ctx.lineTo(x, y + height);
  ctx.closePath();
  ctx.fill();
  fillRoundRect(ctx, x, y, width, height, 3, null, 'rgba(255,238,196,0.22)', 2);
  ctx.strokeStyle = 'rgba(20,12,18,0.6)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(x + width / 2, y);
  ctx.lineTo(x + width / 2, y + height);
  ctx.stroke();
}

function drawPavement(ctx) {
  const ground = ctx.createLinearGradient(0, 880, 0, H);
  ground.addColorStop(0, '#231c29');
  ground.addColorStop(0.35, '#14131d');
  ground.addColorStop(1, '#070b12');
  ctx.fillStyle = ground;
  ctx.fillRect(0, 880, W, H - 880);

  // Curb line.
  ctx.fillStyle = 'rgba(124,104,118,0.5)';
  ctx.fillRect(0, 900, W, 8);
  ctx.fillStyle = 'rgba(6,8,14,0.55)';
  ctx.fillRect(0, 908, W, 10);

  // Glowing reflections from the storefront and signs.
  const reflections = [
    [1090, '#ffd085', 0.28, 180], [1300, '#ffc47a', 0.24, 150], [1520, '#ffd085', 0.26, 200], [1760, '#ffd085', 0.2, 150],
    [430, '#ff5b86', 0.12, 120], [880, '#ff5b86', 0.12, 120], [1640, '#67dbe6', 0.1, 110],
  ];
  for (const [x, color, alpha, height] of reflections) {
    const gradient = ctx.createLinearGradient(0, 912, 0, 912 + height);
    gradient.addColorStop(0, rgba(color, alpha));
    gradient.addColorStop(0.5, rgba(color, alpha * 0.4));
    gradient.addColorStop(1, rgba(color, 0));
    ctx.fillStyle = gradient;
    ctx.fillRect(x - 40, 912, 80, height);
  }

  // Wet pavement puddles and joints.
  for (let index = 0; index < 12; index += 1) {
    const x = seeded(index + 13) * W;
    const y = 940 + seeded(index + 39) * 100;
    const rx = 40 + seeded(index + 5) * 95;
    ellipse(ctx, x, y, rx, 5, 'rgba(173,206,230,0.07)');
  }
  ctx.strokeStyle = 'rgba(3,7,12,0.45)';
  ctx.lineWidth = 2;
  for (let index = 0; index < 6; index += 1) {
    const x = 140 + index * 360;
    ctx.beginPath();
    ctx.moveTo(x, 918);
    ctx.lineTo(x - 34, H);
    ctx.stroke();
  }
}

function drawStoreDoorAndAlarm(ctx, t, prog) {
  ctx.save();
  ctx.translate(-150, 0);
  const doorX = 1268;
  const doorTop = 505;
  const doorWidth = 104;
  const doorBottom = 900;

  // Warm open doorway.
  const open = smoothSeg(prog, 0.035, 0.15) * (1 - smoothSeg(prog, 0.36, 0.56));
  fillRoundRect(ctx, doorX - 8, doorTop - 8, doorWidth + 16, doorBottom - doorTop + 8, 4, '#140e15');
  const inside = ctx.createLinearGradient(0, doorTop, 0, doorBottom);
  inside.addColorStop(0, '#ffe6ac');
  inside.addColorStop(0.55, '#e7a45d');
  inside.addColorStop(1, '#7d4130');
  fillRoundRect(ctx, doorX, doorTop, doorWidth, doorBottom - doorTop, 3, inside);
  // Display case glimpsed inside.
  fillRoundRect(ctx, doorX + 16, doorTop + 230, 52, 110, 6, 'rgba(61,24,36,0.72)');
  glow(ctx, doorX + 52, doorTop + 160, 110, '#fff2cf', 0.6);

  // Right-side glass door leaf swinging inward when the thief bursts out.
  const leafScale = Math.max(0.1, Math.cos(open * 1.25));
  const leafX = doorX + doorWidth - doorWidth * leafScale;
  fillRoundRect(ctx, leafX, doorTop, doorWidth * leafScale, doorBottom - doorTop, 3, 'rgba(27,20,28,0.78)', 'rgba(226,186,112,0.65)', 2);
  if (leafScale > 0.35) {
    ctx.fillStyle = 'rgba(255,231,170,0.18)';
    const lx = leafX + doorWidth * leafScale * 0.52;
    ctx.fillRect(lx, doorTop + 12, 4, doorBottom - doorTop - 24);
    fillRoundRect(ctx, leafX + doorWidth * leafScale * 0.14, doorTop + 190, 8, 60, 4, 'rgba(231,193,118,0.7)');
  }

  // Alarm beacon above the door.
  const alarm = 0.35 + 0.65 * pulse(t, 9.5, 0.4);
  gridAlarmBeam(ctx, doorX + 52, doorTop - 46, alarm);
  glow(ctx, doorX + 52, doorTop - 46, 90 + alarm * 45, '#ff4059', 0.45 + alarm * 0.35);
  fillRoundRect(ctx, doorX + 34, doorTop - 60, 36, 22, 7, '#2a1218');
  circle(ctx, doorX + 52, doorTop - 46, 9, rgba('#ff8290', 0.85 + alarm * 0.15));

  // Small step.
  fillRoundRect(ctx, doorX - 22, doorBottom - 2, doorWidth + 44, 22, 4, '#2b2029');
  fillRoundRect(ctx, doorX - 22, doorBottom - 2, doorWidth + 44, 6, 3, 'rgba(255,215,143,0.35)');
  ctx.restore();
}

function gridAlarmBeam(ctx, x, y, strength) {
  ctx.save();
  ctx.globalCompositeOperation = 'screen';
  const beam = ctx.createLinearGradient(x, y, x - 260, y - 80);
  beam.addColorStop(0, rgba('#ff3f5b', 0.4 * strength));
  beam.addColorStop(1, rgba('#ff3f5b', 0));
  ctx.fillStyle = beam;
  ctx.beginPath();
  ctx.moveTo(x, y);
  ctx.lineTo(x - 360, y - 110);
  ctx.lineTo(x - 360, y + 40);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

function drawCarHeadlightBeam(ctx, x, y, strength = 1) {
  ctx.save();
  const beam = ctx.createLinearGradient(x, y, x + 560, y + 150);
  beam.addColorStop(0, rgba('#fff7df', 0.52 * strength));
  beam.addColorStop(0.4, rgba('#ffe7b4', 0.16 * strength));
  beam.addColorStop(1, rgba('#ffe7b4', 0));
  ctx.fillStyle = beam;
  ctx.beginPath();
  ctx.moveTo(x, y - 18);
  ctx.lineTo(x + 620, y + 48);
  ctx.lineTo(x + 540, y + 200);
  ctx.lineTo(x, y + 24);
  ctx.closePath();
  ctx.fill();
  glow(ctx, x + 10, y, 74, '#fff4d7', 0.6 * strength);
  ctx.restore();
}

function drawWheel(ctx, x, y, radius, rotation) {
  circle(ctx, x, y, radius + 2, '#05070b');
  circle(ctx, x, y, radius, '#0d1016');
  circle(ctx, x, y, radius * 0.68, '#15181f');
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(rotation);
  circle(ctx, 0, 0, radius * 0.58, '#aeb4bb');
  circle(ctx, 0, 0, radius * 0.48, '#242933');
  ctx.strokeStyle = '#d6dbe0';
  ctx.lineWidth = 4;
  for (let spoke = 0; spoke < 6; spoke += 1) {
    ctx.rotate(TAU / 6);
    ctx.beginPath();
    ctx.moveTo(0, -radius * 0.14);
    ctx.lineTo(0, -radius * 0.5);
    ctx.stroke();
  }
  circle(ctx, 0, 0, radius * 0.15, '#e9edf0');
  circle(ctx, 0, 0, radius * 0.06, '#ff5b6c');
  ctx.restore();
}

function drawGetawayCar(ctx, x, groundY, { doorOpen = 0, wheelTurn = 0, depart = 0, time = 0 } = {}) {
  ctx.save();
  ctx.translate(x, groundY);
  const bounce = depart > 0 ? Math.sin(time * 34) * 1.8 * depart : Math.sin(time * 2.2) * 0.8;

  // Subtle underbody glow from the road.
  glowEllipse(ctx, 0, 4, 270, 24, '#ff3f5b', 0.16 + depart * 0.12);

  // Body shell.
  const body = ctx.createLinearGradient(0, -190, 0, -20);
  body.addColorStop(0, '#394250');
  body.addColorStop(0.28, '#1a202a');
  body.addColorStop(0.7, '#0c1017');
  body.addColorStop(1, '#05070b');
  ctx.save();
  ctx.translate(0, bounce);
  ctx.fillStyle = body;
  ctx.beginPath();
  ctx.moveTo(-248, -56);
  ctx.quadraticCurveTo(-254, -104, -220, -116);
  ctx.quadraticCurveTo(-196, -124, -164, -126);
  ctx.lineTo(-138, -158);
  ctx.quadraticCurveTo(-112, -182, -52, -184);
  ctx.lineTo(4, -182);
  ctx.quadraticCurveTo(46, -176, 84, -144);
  ctx.lineTo(158, -124);
  ctx.quadraticCurveTo(214, -118, 244, -92);
  ctx.quadraticCurveTo(256, -80, 248, -58);
  ctx.lineTo(238, -30);
  ctx.lineTo(176, -24);
  ctx.lineTo(-172, -24);
  ctx.lineTo(-236, -32);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = 'rgba(152,170,194,0.28)';
  ctx.lineWidth = 2;
  ctx.stroke();

  // Racing stripes.
  ctx.fillStyle = 'rgba(255,72,94,0.82)';
  ctx.beginPath();
  ctx.moveTo(-232, -104);
  ctx.quadraticCurveTo(-190, -118, -164, -120);
  ctx.lineTo(-138, -154);
  ctx.quadraticCurveTo(-100, -178, -50, -180);
  ctx.lineTo(-50, -170);
  ctx.quadraticCurveTo(-96, -168, -126, -146);
  ctx.lineTo(-154, -110);
  ctx.quadraticCurveTo(-190, -108, -228, -96);
  ctx.closePath();
  ctx.fill();
  ctx.fillRect(-228, -100, 108, 6);
  ctx.fillRect(130, -122, 96, 5);

  // Hood scoop and dark lower rocker.
  fillRoundRect(ctx, 100, -136, 96, 16, 7, '#070a0f', 'rgba(152,170,194,0.25)', 1.5);
  fillRoundRect(ctx, -224, -52, 448, 28, 10, '#070a0f');

  // Cabin glass.
  const glass = ctx.createLinearGradient(-130, -180, 90, -140);
  glass.addColorStop(0, '#0c1a2a');
  glass.addColorStop(0.5, '#1d3447');
  glass.addColorStop(1, '#0a1521');
  ctx.fillStyle = glass;
  ctx.beginPath();
  ctx.moveTo(-136, -152);
  ctx.quadraticCurveTo(-108, -176, -50, -178);
  ctx.lineTo(2, -176);
  ctx.quadraticCurveTo(40, -170, 78, -140);
  ctx.quadraticCurveTo(-30, -148, -136, -152);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = 'rgba(181,210,235,0.35)';
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.fillStyle = 'rgba(255,255,255,0.1)';
  ctx.beginPath();
  ctx.moveTo(-112, -158);
  ctx.lineTo(-62, -174);
  ctx.lineTo(-28, -173);
  ctx.lineTo(-86, -154);
  ctx.closePath();
  ctx.fill();

  // Driver silhouette behind the glass.
  const driver = ctx.createLinearGradient(0, -174, 0, -145);
  driver.addColorStop(0, '#070c12');
  driver.addColorStop(1, '#131923');
  fillRoundRect(ctx, -78, -168, 26, 24, 10, driver);
  fillRoundRect(ctx, -94, -150, 48, 22, 10, driver);
  ctx.strokeStyle = 'rgba(255,176,102,0.35)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(-66, -158, 10, Math.PI * 0.7, Math.PI * 1.5);
  ctx.stroke();

  // Door aperture and interior glow.
  const cabin = ctx.createLinearGradient(0, -136, 0, -38);
  cabin.addColorStop(0, '#080d13');
  cabin.addColorStop(0.6, '#26191a');
  cabin.addColorStop(1, '#0d0f14');
  fillRoundRect(ctx, -110, -136, 122, 96, 18, cabin);
  fillRoundRect(ctx, -92, -112, 40, 62, 12, '#5a3a36');
  circle(ctx, -72, -116, 14, '#8c5b4c');
  fillRoundRect(ctx, -40, -104, 38, 54, 10, '#3a2829');
  if (doorOpen > 0.02) {
    glow(ctx, -48, -74, 78, '#ffc87c', 0.36 * doorOpen);
    fillRoundRect(ctx, -104, -46, 112, 4, 2, 'rgba(255,86,106,0.7)');
  }

  // Door panel hinged near the rear roof edge.
  ctx.save();
  ctx.translate(-110, -136);
  ctx.rotate(-doorOpen * 1.06);
  const door = ctx.createLinearGradient(0, 0, 122, 96);
  door.addColorStop(0, '#2c3440');
  door.addColorStop(0.5, '#141a22');
  door.addColorStop(1, '#080b10');
  ctx.fillStyle = door;
  roundRect(ctx, 0, 0, 124, 96, 16);
  ctx.fill();
  ctx.strokeStyle = 'rgba(160,180,200,0.3)';
  ctx.lineWidth = 2;
  ctx.stroke();
  fillRoundRect(ctx, 6, 4, 112, 28, 10, '#0c1824');
  fillRoundRect(ctx, 7, 70, 110, 6, 3, 'rgba(255,72,94,0.8)');
  fillRoundRect(ctx, 96, 44, 18, 5, 2.5, '#9aa6b5');
  ctx.restore();

  // Rear and front lights.
  glow(ctx, -244, -84, 48 + depart * 30, '#ff3f5b', 0.55 + depart * 0.35);
  fillRoundRect(ctx, -250, -98, 8, 26, 3, '#ff5d71');
  fillRoundRect(ctx, -242, -92, 7, 14, 3, 'rgba(255,140,150,0.85)');
  glow(ctx, 246, -84, 62, '#fff1cf', 0.75);
  fillRoundRect(ctx, 238, -98, 9, 28, 4, '#fff0ca');
  fillRoundRect(ctx, 180, -104, 18, 8, 4, 'rgba(255,184,104,0.85)');

  // Exhaust tips.
  fillRoundRect(ctx, -224, -28, 26, 10, 5, '#585f69');
  fillRoundRect(ctx, -238, -26, 18, 7, 3.5, '#222832');

  // Wheels and arches.
  for (const [wx, wy, radius] of [[-150, -43, 43], [154, -41, 41]]) {
    ellipse(ctx, wx, wy - 2, radius + 14, 30, '#04060a');
    drawWheel(ctx, wx, wy, radius, wheelTurn + (wx > 0 ? 0.4 : 0));
  }
  ctx.restore();
  ctx.restore();
}

function drawDepartEffects(ctx, carX, groundY, amount, time) {
  // Tire smoke trailing behind the car.
  for (let index = 0; index < 10; index += 1) {
    const life = ((time * 1.6 + index * 0.17) % 1);
    const px = carX - 170 - life * 250;
    const py = groundY - 20 - life * 90;
    const radius = 22 + life * 56;
    circle(ctx, px, py, radius, rgba('#c5ccd8', (1 - life) * 0.16 * amount));
  }
  // Speed streaks.
  ctx.save();
  for (let index = 0; index < 8; index += 1) {
    const y = groundY - 170 + index * 21;
    const length = 150 + seeded(index + 3) * 240;
    const sx = carX - 250 - seeded(index + 11) * 420;
    const gradient = ctx.createLinearGradient(sx, y, sx + length, y);
    gradient.addColorStop(0, 'rgba(255,255,255,0)');
    gradient.addColorStop(0.5, rgba('#ffc9c9', 0.22 * amount));
    gradient.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = gradient;
    ctx.fillRect(sx, y, length, 2.5);
  }
  ctx.restore();
}

function drawRobber(ctx, x, feetY, { facing = -1, runPhase = 0, running = true, reach = 0, scale = 1, alpha = 1, time = 0 } = {}) {
  const f = facing;
  const fx = (value) => value * f;
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.translate(x, feetY);
  ctx.scale(scale, scale);

  const bob = running ? Math.abs(Math.sin(runPhase)) * 6 : Math.sin(time * 2) * 1.6;
  const hipY = -140;
  const shoulderY = -250 + bob;
  const lean = running ? 22 : reach * 12;
  const torsoCX = fx(lean * 0.45);

  if (running) {
    // Small speed lines behind the sprinting figure.
    ctx.strokeStyle = 'rgba(255,225,220,0.18)';
    ctx.lineWidth = 3;
    for (let index = 0; index < 4; index += 1) {
      const y = -230 + index * 46;
      const length = 50 + seeded(index + 1) * 60;
      ctx.beginPath();
      ctx.moveTo(fx(-34) - fx(length), y);
      ctx.lineTo(fx(-34), y);
      ctx.stroke();
    }
  }

  const stride = running ? Math.sin(runPhase) * 52 : 0;
  const liftA = running ? Math.max(0, Math.cos(runPhase)) * 34 : 0;
  const liftB = running ? Math.max(0, -Math.cos(runPhase)) * 34 : 0;

  const farFoot = {
    x: running ? fx(-8 - stride) : fx(-10) + fx(reach * 8),
    y: -liftB - reach * 16,
  };
  const nearFoot = {
    x: running ? fx(8 + stride) : fx(12) + fx(reach * 20),
    y: -liftA - reach * 34,
  };

  const hipX = fx(-4);

  // Far leg.
  drawLeg(ctx, hipX + fx(-6), hipY, farFoot.x, farFoot.y, {
    upper: 72, lower: 72, bend: -f, width: 29, color: PANTS_SHADE, shade: '#090b10', shoe: '#c7c2b8', shoeSole: '#5b5f68', facing: f,
  });

  // Far arm: clutches the duffel strap while running.
  let farHandX = fx(20);
  let farHandY = -212 + bob;
  if (running) {
    farHandX = fx(14);
    farHandY = -214 + Math.sin(runPhase) * 5;
  }
  if (reach > 0) {
    farHandX = lerp(farHandX, fx(52), reach);
    farHandY = lerp(farHandY, -230, reach);
  }
  drawArm(ctx, torsoCX + fx(-6), shoulderY + 10, farHandX, farHandY, {
    upper: 46, lower: 44, bend: f, width: 22, sleeve: JACKET_SHADE, sleeveShade: '#0a0c12', forearm: JACKET_SHADE, skin: SKIN,
  });

  // Bulging canvas duffel bag over the back shoulder.
  const bagBounce = running ? Math.sin(runPhase * 2) * 8 : Math.sin(time * 2) * 2;
  ctx.save();
  ctx.translate(fx(-32), -206 + bagBounce);
  ctx.rotate(f * 0.18 + (running ? Math.sin(runPhase) * 0.08 : 0.04));
  const bag = ctx.createLinearGradient(-42, -24, 44, 28);
  bag.addColorStop(0, '#e6d6b7');
  bag.addColorStop(0.55, '#c1ad8b');
  bag.addColorStop(1, '#7e6d57');
  fillRoundRect(ctx, -44, -24, 88, 52, 22, bag, 'rgba(58,45,31,0.45)', 2);
  fillRoundRect(ctx, -32, -27, 12, 58, 5, 'rgba(72,56,38,0.62)');
  fillRoundRect(ctx, 20, -27, 12, 58, 5, 'rgba(72,56,38,0.62)');
  ctx.strokeStyle = 'rgba(60,46,32,0.5)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(-24, -18);
  ctx.quadraticCurveTo(0, -2, 26, -16);
  ctx.stroke();
  // A glint escaping the bag's zipper.
  glow(ctx, 0, 12, 22, '#ffe9a8', 0.35);
  ctx.restore();

  // Strap across the torso.
  ctx.strokeStyle = '#a18e72';
  ctx.lineWidth = 8;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(fx(-18) + torsoCX, shoulderY + 18);
  ctx.quadraticCurveTo(torsoCX + fx(8), -196, fx(22), -158);
  ctx.stroke();

  // Torso.
  drawTorso(ctx, torsoCX, shoulderY, hipY + 8, 74, 56, JACKET, JACKET_SHADE);
  fillRoundRect(ctx, torsoCX - 12, shoulderY + 6, 24, 54, 8, 'rgba(11,13,19,0.55)');

  // Near leg.
  drawLeg(ctx, hipX + fx(8), hipY, nearFoot.x, nearFoot.y, {
    upper: 72, lower: 72, bend: -f, width: 30, color: PANTS, shade: PANTS_SHADE, shoe: '#f0ede3', shoeSole: '#9a9ca3', facing: f,
  });

  // Head with beanie and neck.
  fillRoundRect(ctx, torsoCX + fx(lean * 0.25) - 9, shoulderY - 22, 18, 26, 8, '#9b6b50');
  ctx.save();
  ctx.translate(fx(lean * 0.72), shoulderY - 46);
  ctx.rotate(f * (running ? -0.1 : -0.04));
  drawHead(ctx, 0, 0, 25, {
    facing: f, skin: SKIN, hair: '#1a1517', style: 'short', hat: 'beanie', hatColor: '#141720', smile: 0, mouthColor: '#74423d',
  });
  ctx.restore();

  // Near arm swings in opposition to the legs, or reaches for the door.
  let nearHandX = fx(22 + (running ? -Math.sin(runPhase) * 40 : 0));
  let nearHandY = -184 - (running ? Math.max(0, Math.sin(runPhase)) * 34 : 0);
  if (!running) {
    nearHandX = fx(16);
    nearHandY = -168;
  }
  if (reach > 0) {
    nearHandX = lerp(nearHandX, fx(58), reach);
    nearHandY = lerp(nearHandY, -222, reach);
  }
  drawArm(ctx, torsoCX + fx(5), shoulderY + 10, nearHandX, nearHandY, {
    upper: 46, lower: 44, bend: f, width: 23, sleeve: JACKET, sleeveShade: JACKET_SHADE, forearm: JACKET, skin: SKIN,
  });

  ctx.restore();
}

function drawForegroundAtmosphere(ctx, t) {
  // Warm shop glow wrapping the doorway area.
  glow(ctx, 1320, 640, 360, '#ffb96e', 0.16 + Math.sin(t * 1.3) * 0.015);
  // Street-side bokeh.
  ctx.save();
  ctx.globalCompositeOperation = 'screen';
  for (let index = 0; index < 18; index += 1) {
    const x = seeded(index + 29) * W;
    const y = 520 + seeded(index + 83) * 370;
    const radius = 5 + seeded(index + 7) * 16;
    const alpha = (0.03 + seeded(index + 14) * 0.06) * (0.65 + Math.sin(t * 1.1 + index) * 0.35);
    circle(ctx, x, y, radius, rgba(index % 4 === 0 ? '#ffd083' : index % 4 === 1 ? '#ff6b8f' : '#82dbe6', alpha));
  }
  ctx.restore();
}

function drawRain(ctx, t) {
  ctx.save();
  ctx.lineCap = 'round';
  for (let index = 0; index < 85; index += 1) {
    const speed = 620 + seeded(index + 4) * 380;
    const x = (seeded(index + 13) * (W + 200) + t * 60) % (W + 200) - 100;
    const y = (seeded(index + 57) * H + t * speed) % (H + 80) - 40;
    const length = 14 + seeded(index + 9) * 22;
    ctx.strokeStyle = rgba('#c6d8ef', 0.05 + seeded(index + 21) * 0.08);
    ctx.lineWidth = 1 + seeded(index + 2) * 0.8;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x - length * 0.22, y + length);
    ctx.stroke();
  }
  ctx.restore();
}
