import * as THREE from 'three';
import {
  addBlockText,
  addBox,
  addCapsule,
  addCylinder,
  addHalo,
  addRoundedBox,
  addShadowBlob,
  addSky,
  addSphere,
  addTorus,
  basic,
  clamp01,
  createPalm,
  createPerson,
  easeInCubic,
  easeInOut,
  easeOutCubic,
  frameCamera,
  glow,
  lerp,
  poseIdle,
  poseWalk,
  seeded,
  seg,
  setArm,
  setLeg,
  smooth,
  smoothSeg,
  standard,
} from './kit.js';
import { createFilmCybercab } from './cybercabAsset.js';

const CAR_Z = -4.28;
const CAR_REST_X = -0.3;
const CAR_ENTER_X = -12.5;
const CAR_DEPART_DISTANCE = 25;
const FAR_CURB_Z = -5.52;
const NEAR_CURB_Z = 5.52;
const RIDER_SCALE = 0.8;
const SEATED_SCALE = 0.74;
const SEATED_Y = -0.24;
const SEAT_LOCAL = { x: -0.18, z: 0.34 };
const DOOR_STAND = { x: CAR_REST_X + 0.22, z: CAR_Z + 1.36 };
const GLB_DOOR_ANGLE = 2.05;
const GLB_DOOR_SIGN = -1;

function createWheel(radius, tireMat, rimMat) {
  const wheel = new THREE.Group();
  addCylinder(wheel, radius, 0.26, tireMat, [0, 0, 0], [Math.PI / 2, 0, 0]);
  addCylinder(wheel, radius * 0.6, 0.28, rimMat, [0, 0, 0], [Math.PI / 2, 0, 0]);
  addCylinder(wheel, radius * 0.2, 0.3, standard(0x15252c, { metalness: 0.6, roughness: 0.3 }), [0, 0, 0], [Math.PI / 2, 0, 0]);
  for (let index = 0; index < 3; index += 1) {
    addBox(wheel, 0.05, radius * 1.16, 0.29, rimMat, [0, 0, 0], [0, 0, index * (Math.PI / 3)]);
  }
  return wheel;
}

// Primitive stand-in shown for the first frames while the in-game Cybercab
// GLB is loading, and kept as a fallback if that asset cannot load.
function createFallbackCybercab() {
  const car = new THREE.Group();
  const bodyMat = standard(0xc49a58, { metalness: 0.55, roughness: 0.28 });
  const darkMat = standard(0x0b1920, { metalness: 0.55, roughness: 0.42 });
  const glassMat = standard(0x071a24, { metalness: 0.9, roughness: 0.1 });
  const tireMat = standard(0x05090c, { roughness: 0.92 });
  const rimMat = standard(0xb6c8c7, { metalness: 0.8, roughness: 0.26 });
  const accentMat = glow(0xffd28a, 2.0);
  const headMat = glow(0xe9fffb, 3.4);
  const tailMat = glow(0xff3c55, 2.6);
  const seatMat = standard(0x6e5c4e, { roughness: 0.8 });

  const wheels = [];
  for (const [x, z] of [[1.38, 0.86], [1.38, -0.86], [-1.38, 0.86], [-1.38, -0.86]]) {
    const wheel = createWheel(0.36, tireMat, rimMat);
    wheel.position.set(x, 0.38, z);
    car.add(wheel);
    wheels.push(wheel);
  }

  const hull = addCapsule(car, 0.62, 3.0, bodyMat, [0, 0.72, 0], [0, 0, Math.PI / 2]);
  hull.scale.set(0.72, 1, 1.38);
  addRoundedBox(car, 4.2, 0.2, 1.7, 0.08, darkMat, [0, 0.36, 0]);
  const canopy = addCapsule(car, 0.5, 1.7, glassMat, [-0.15, 1.1, 0], [0, 0, Math.PI / 2]);
  canopy.scale.set(0.68, 1, 1.28);
  addRoundedBox(car, 1.3, 0.09, 0.9, 0.04, bodyMat, [-0.22, 1.42, 0]);
  addRoundedBox(car, 1.45, 0.54, 0.34, 0.12, darkMat, [-0.16, 1.02, 0.72]);
  addRoundedBox(car, 0.34, 0.52, 0.22, 0.1, seatMat, [-0.28, 1.04, 0.8], [-0.12, 0, 0]);
  addRoundedBox(car, 0.44, 0.12, 0.3, 0.05, seatMat, [-0.18, 0.84, 0.8]);

  const doorPivot = new THREE.Group();
  doorPivot.position.set(-0.56, 1.29, 0.865);
  car.add(doorPivot);
  addRoundedBox(doorPivot, 1.14, 0.56, 0.075, 0.065, bodyMat, [0.56, -0.28, 0]);
  addBox(doorPivot, 0.7, 0.27, 0.085, glassMat, [0.6, -0.135, 0]);
  addBox(doorPivot, 0.94, 0.035, 0.09, accentMat, [0.57, -0.5, 0]);

  addCylinder(car, 0.15, 0.11, darkMat, [-0.12, 1.56, 0]);
  addTorus(car, 0.105, 0.022, accentMat, [-0.12, 1.62, 0], [Math.PI / 2, 0, 0]);
  addBox(car, 3.7, 0.04, 0.025, accentMat, [0, 0.58, 0.88]);
  addBox(car, 3.7, 0.04, 0.025, accentMat, [0, 0.58, -0.88]);
  addBox(car, 0.07, 0.1, 1.14, headMat, [2.13, 0.76, 0]);
  addBox(car, 0.07, 0.1, 1.18, tailMat, [-2.13, 0.76, 0]);
  car.userData = { wheels, doorPivot, tailMat, headMat };
  return car;
}

function buildRiderPath() {
  const points = [
    { x: 2.75, z: -6.05, y: 0.14 },
    { x: 2.72, z: FAR_CURB_Z, y: 0.14 },
    { x: 2.62, z: -3.62, y: 0 },
    { x: 2.18, z: -2.95, y: 0 },
    { x: DOOR_STAND.x, z: DOOR_STAND.z, y: 0 },
  ];
  const segments = [];
  let total = 0;
  for (let index = 1; index < points.length; index += 1) {
    const from = points[index - 1];
    const to = points[index];
    const dx = to.x - from.x;
    const dz = to.z - from.z;
    const length = Math.hypot(dx, dz);
    segments.push({ from, to, length, start: total, yaw: Math.atan2(dx, dz) });
    total += length;
  }
  return { segments, total };
}

const RIDER_PATH = buildRiderPath();

function sampleRiderPath(t) {
  const distance = clamp01(t) * RIDER_PATH.total;
  let index = RIDER_PATH.segments.findIndex((item) => distance <= item.start + item.length);
  if (index < 0) index = RIDER_PATH.segments.length - 1;
  const item = RIDER_PATH.segments[index];
  const local = Math.max(0, Math.min(item.length, distance - item.start));
  const ratio = item.length > 0 ? local / item.length : 1;
  let yaw = item.yaw;
  const blend = 0.3;
  if (local < blend && index > 0) {
    yaw = lerp(RIDER_PATH.segments[index - 1].yaw, item.yaw, smooth(local / blend));
  } else if (item.length - local < blend && index < RIDER_PATH.segments.length - 1) {
    yaw = lerp(item.yaw, RIDER_PATH.segments[index + 1].yaw, smooth(1 - (item.length - local) / blend));
  }
  return {
    x: lerp(item.from.x, item.to.x, ratio),
    z: lerp(item.from.z, item.to.z, ratio),
    y: lerp(item.from.y, item.to.y, ratio),
    yaw,
    distance,
  };
}

export function createCybercabPickup() {
  const scene = new THREE.Scene();
  scene.fog = new THREE.FogExp2(0x0b2630, 0.014);
  addSky(scene, { top: 0x05111d, horizon: 0xe39c69, bottom: 0x041018 });

  const camera = new THREE.PerspectiveCamera(12, 16 / 9, 0.1, 200);

  const hemi = new THREE.HemisphereLight(0x8fc9d6, 0x24171a, 0.95);
  scene.add(hemi);
  const key = new THREE.DirectionalLight(0xffbe7f, 1.75);
  key.position.set(-6, 9, 9);
  scene.add(key);
  const rim = new THREE.DirectionalLight(0x52d5ce, 1.35);
  rim.position.set(8, 6, -7);
  scene.add(rim);

  // Warm sunset glow rising behind the hotel roofline.
  addHalo(scene, 0xffb16f, 8.5, [6.2, 5.4, -26], 0.11, [1.5, 0.75, 1]);

  // Street layout seen from the opposite pavement: road in the foreground,
  // the far pavement and the hotel row behind the car.
  const roadMat = standard(0x07151e, { metalness: 0.35, roughness: 0.55 });
  const sidewalkMat = standard(0x24363f, { roughness: 0.86 });
  const curbMat = standard(0x455a64, { roughness: 0.75 });
  addBox(scene, 140, 0.2, 11.04, roadMat, [0, -0.1, 0]);
  addBox(scene, 140, 0.28, 3.1, sidewalkMat, [0, 0, -7.07]);
  addBox(scene, 140, 0.2, 0.24, curbMat, [0, 0.04, FAR_CURB_Z]);
  addBox(scene, 140, 0.025, 0.07, glow(0x6fdfd4, 0.95), [0, 0.145, FAR_CURB_Z + 0.22]);
  addBox(scene, 140, 0.28, 3.2, sidewalkMat, [0, 0, 7.06]);
  addBox(scene, 140, 0.2, 0.24, curbMat, [0, 0.04, NEAR_CURB_Z]);
  // Pavement continues behind the near sidewalk so the dolly-back portrait
  // camera still sees ground below the frame instead of the edge of the set.
  addBox(scene, 160, 0.28, 44, sidewalkMat, [0, 0, 8.66 + 22]);
  // Near pavement seams (foreground frame marker).
  for (let index = 0; index < 14; index += 1) {
    addBox(scene, 0.045, 0.01, 2.9, basic(0x15262d), [-16 + index * 2.6, 0.146, 7.0]);
  }
  addBox(scene, 84, 0.01, 0.05, basic(0x1c2e35), [0, 0.146, 6.55]);

  // Parking edge line and two dashed lane lines across the wet street.
  addBox(scene, 96, 0.018, 0.09, glow(0xe4d9bd, 0.5), [-10, 0.011, -2.62]);
  for (let index = 0; index < 22; index += 1) {
    addBox(scene, 1.4, 0.02, 0.1, glow(0xe4d9bd, 0.65), [-34 + index * 2.75, 0.012, 0.55]);
    addBox(scene, 1.4, 0.02, 0.1, glow(0xe4d9bd, 0.45), [-32.7 + index * 2.75, 0.012, 3.25]);
  }

  // Wet-road reflections of the hotel signs and lamps.
  const reflectionColors = [0xffcd88, 0xff8f7a, 0x5fd8d0, 0xffb16f];
  for (let index = 0; index < 22; index += 1) {
    const color = reflectionColors[index % reflectionColors.length];
    const material = basic(color, { transparent: true, opacity: 0.045 + seeded(index + 4) * 0.045, blending: THREE.AdditiveBlending, depthWrite: false });
    addBox(scene, 0.18 + seeded(index + 8) * 0.3, 0.012, 1.8 + seeded(index + 2) * 2.6, material, [-31 + index * 2.0, 0.012, -1.2 + seeded(index + 7) * 4.4]);
  }

  // Art-deco hotel row behind the far pavement.
  const buildings = [
    // The angled street camera looks down the block toward negative X, so the
    // art-deco hotel row continues far to the left of the original frontage.
    { x: -42.8, w: 4.4, h: 4.4, depth: 2.8, color: 0x1a3440, trim: 0x4d7f8d, accent: 0xffc27a, cols: 3, rows: 3, seed: 139 },
    { x: -37.3, w: 4.8, h: 5.3, depth: 3.1, color: 0x2b3a45, trim: 0x6f8f9a, accent: 0xff8fa3, cols: 3, rows: 3, seed: 127 },
    { x: -31.9, w: 4.8, h: 4.8, depth: 3.0, color: 0x1b3c46, trim: 0x4a8b91, accent: 0x7fe8dd, cols: 3, rows: 3, seed: 113 },
    { x: -26.4, w: 4.8, h: 5.6, depth: 2.9, color: 0x173b46, trim: 0x3b7c80, accent: 0xff8a76, cols: 3, rows: 3, seed: 97 },
    { x: -20.9, w: 5.0, h: 4.7, depth: 3.1, color: 0x2c3340, trim: 0x627486, accent: 0x66e6d8, cols: 3, rows: 3, seed: 89 },
    { x: -15.3, w: 5.2, h: 5.2, depth: 3.0, color: 0x1c3a45, trim: 0x4f8a8f, accent: 0xffa07a, cols: 3, rows: 3, seed: 73 },
    { x: -9.8, w: 4.4, h: 5.8, depth: 3.2, color: 0x173b46, trim: 0x3b7c80, accent: 0xff8a76, cols: 5, rows: 5, seed: 3 },
    { x: -5.1, w: 3.6, h: 4.8, depth: 2.8, color: 0x2c3340, trim: 0x627486, accent: 0x66e6d8, cols: 4, rows: 4, seed: 17 },
    { x: -0.2, w: 3.9, h: 5.6, depth: 3.0, color: 0x1a3440, trim: 0x4d7f8d, accent: 0xffc27a, cols: 4, rows: 5, seed: 31 },
    { x: 4.9, w: 4.1, h: 6.1, depth: 3.2, color: 0x2b3a45, trim: 0x6f8f9a, accent: 0xff8fa3, cols: 5, rows: 5, seed: 47 },
    { x: 10.2, w: 4.6, h: 5.2, depth: 3.2, color: 0x1b3c46, trim: 0x4a8b91, accent: 0x7fe8dd, cols: 5, rows: 5, seed: 61 },
  ];
  const warmWindow = glow(0xffd38b, 1.25, { roughness: 0.5 });
  const coolWindow = glow(0x8edcd8, 0.6, { roughness: 0.5 });
  const frontZ = -8.62;
  for (const b of buildings) {
    const wall = standard(b.color, { roughness: 0.86 });
    addBox(scene, b.w, b.h, b.depth, wall, [b.x, b.h / 2 + 0.14, frontZ - b.depth / 2]);
    addBox(scene, b.w * 0.46, 0.7, b.depth * 0.55, standard(b.trim, { roughness: 0.8 }), [b.x, b.h + 0.42, frontZ - b.depth / 2]);
    addBox(scene, b.w * 0.24, 0.6, b.depth * 0.4, wall, [b.x, b.h + 1.0, frontZ - b.depth / 2]);
    const trimMat = glow(b.accent, 1.6);
    addBox(scene, 0.09, b.h * 0.7, 0.1, trimMat, [b.x - b.w * 0.4, b.h * 0.48 + 0.14, frontZ + 0.02]);
    addBox(scene, 0.09, b.h * 0.7, 0.1, trimMat, [b.x + b.w * 0.4, b.h * 0.48 + 0.14, frontZ + 0.02]);
    addBox(scene, b.w * 0.88, 0.12, 0.16, standard(b.trim, { roughness: 0.7 }), [b.x, 1.65, frontZ + 0.06]);
    // Warm ground-floor shopfront.
    addBox(scene, b.w * 0.64, 0.95, 0.12, glow(0xffca85, 0.85, { roughness: 0.6 }), [b.x, 0.95, frontZ + 0.05]);
    const marginX = b.w * 0.16;
    const startY = 2.25;
    const cellW = (b.w * 0.68) / b.cols;
    const cellH = (b.h - 2.85) / b.rows;
    for (let row = 0; row < b.rows; row += 1) {
      for (let col = 0; col < b.cols; col += 1) {
        const value = seeded(b.seed + row * 13 + col * 7);
        if (value < 0.32) continue;
        const material = value > 0.6 ? warmWindow : coolWindow;
        addBox(scene, cellW * 0.58, cellH * 0.48, 0.08, material, [
          b.x - b.w * 0.34 + marginX + col * cellW + cellW * 0.2,
          startY + row * cellH,
          frontZ + 0.03,
        ]);
      }
    }
  }
  addBlockText(scene, 'BAYSIDE', { size: 0.076, color: 0xffe3b0, intensity: 2.2, position: [-15.3, 4.2, frontZ + 0.14] });
  addHalo(scene, 0xffe2ae, 0.65, [-15.3, 4.2, frontZ + 0.2], 0.08, [3.3, 0.5, 0.5]);

  // Promenade rail against the hotel fronts.
  addBox(scene, 140, 0.07, 0.07, standard(0x1b343d, { metalness: 0.5, roughness: 0.4 }), [0, 1.12, -8.16]);
  addBox(scene, 140, 0.07, 0.07, standard(0x1b343d, { metalness: 0.5, roughness: 0.4 }), [0, 0.72, -8.16]);
  for (let index = 0; index < 64; index += 1) {
    addBox(scene, 0.05, 1.0, 0.05, standard(0x1b343d, { metalness: 0.5, roughness: 0.4 }), [-42 + index, 0.66, -8.16]);
  }

  function addStreetLamp(x, z, armDir = 1, lit = true) {
    const lamp = new THREE.Group();
    lamp.position.set(x, 0.14, z);
    scene.add(lamp);
    const poleMat = standard(0x162a31, { metalness: 0.55, roughness: 0.4 });
    addCylinder(lamp, 0.075, 4.6, poleMat, [0, 2.3, 0]);
    addCylinder(lamp, 0.055, 1.1, poleMat, [armDir * 0.45, 4.55, 0], [0, 0, Math.PI / 2]);
    addCylinder(lamp, 0.065, 0.36, poleMat, [armDir * 1.0, 4.4, 0]);
    addSphere(lamp, 0.17, glow(0xffe2ae, 3.2), [armDir * 1.0, 4.16, 0], [1, 1.35, 1]);
    addHalo(lamp, 0xffd18c, 0.9, [armDir * 1.0, 4.1, 0], 0.2);
    if (lit) {
      const light = new THREE.PointLight(0xffcf90, 22, 11, 2);
      light.position.set(armDir * 1.0, 4.0, 0);
      lamp.add(light);
    }
  }
  addStreetLamp(-5.1, -5.95, 1);
  addStreetLamp(5.6, -5.95, -1);
  addStreetLamp(-5.2, 6.7, 1);
  // Distant promenade lamps use glowing bulbs and halos only, so the film
  // keeps the same light budget as before the street extension.
  addStreetLamp(-16.4, -5.95, 1, false);
  addStreetLamp(-22.4, -5.95, 1, false);
  addStreetLamp(-31.2, -5.95, 1, false);
  addStreetLamp(-39.8, -5.95, 1, false);

  // Palms on both pavements frame the street without covering the action.
  const palmSpots = [
    [-6.25, 0.14, -6.75, 5.2, 0.14, 0],
    [5.7, 0.14, -6.85, 4.9, -0.14, 1],
    [-6.4, 0.14, 7.05, 4.7, 0.18, 2],
    [6.9, 0.14, 6.95, 4.6, -0.14, 3],
    [-18.2, 0.14, -6.75, 5.3, -0.1, 5],
    [-30.2, 0.14, -6.8, 5.1, -0.12, 7],
    [-41.2, 0.14, -6.8, 5.0, -0.14, 9],
  ];
  for (const [x, y, z, height, lean, seed] of palmSpots) {
    const palm = createPalm({ height, lean, seed });
    palm.position.set(x, y, z);
    palm.rotation.y = seed * 0.9;
    scene.add(palm);
  }

  // The camera-side Cybercab sits in the far lane with its rear light bar and
  // gold paint catching the hotel lights.
  const car = new THREE.Group();
  car.name = 'film-cybercab';
  car.position.set(CAR_ENTER_X, 0, CAR_Z);
  scene.add(car);
  const fallback = createFallbackCybercab();
  car.add(fallback);

  const cabinLight = new THREE.PointLight(0xffc27d, 0, 4.6, 2);
  cabinLight.position.set(-0.05, 1.02, 0.28);
  car.add(cabinLight);
  const headlight = new THREE.SpotLight(0xe9fffb, 30, 26, 0.42, 0.65, 1.4);
  headlight.position.set(2.25, 0.74, 0);
  car.add(headlight);
  const headlightTarget = new THREE.Object3D();
  headlightTarget.position.set(11, 0.05, 0);
  car.add(headlightTarget);
  headlight.target = headlightTarget;

  const carShadow = addShadowBlob(scene, CAR_ENTER_X, CAR_Z, 2.55, 0.5, 0.014, 0.44);

  const assets = {
    mode: 'primitive',
    cameraDoor: null,
    wheels: [],
    frontLights: [],
    rearLights: [],
    fallback,
  };
  let glbAttached = false;
  let lastParams = { time: 0, progress: 0, aspect: 16 / 9 };

  const rider = createPerson({
    skin: 0xcb9472,
    hair: 0x2c211e,
    jacket: 0x21616f,
    pants: 0x1b2735,
    shoes: 0xf0e9dc,
    shirt: 0xf1e8d4,
  });
  rider.group.name = 'film-rider';
  rider.group.scale.setScalar(RIDER_SCALE);
  scene.add(rider.group);
  // Shoulder bag and phone stay attached to the rider rig.
  addRoundedBox(rider.body, 0.3, 0.38, 0.12, 0.05, standard(0xd2bf9f, { roughness: 0.9 }), [-0.3, 1.02, -0.08]);
  addBox(rider.body, 0.045, 0.62, 0.03, standard(0x8f7755, { roughness: 0.8 }), [-0.26, 1.23, 0.085], [0, 0, -0.45]);
  const phoneMat = glow(0x9af4f2, 2.6);
  addRoundedBox(rider.armL, 0.13, 0.22, 0.035, 0.025, standard(0x10161d, { roughness: 0.35 }), [0, -0.67, 0.075], [-0.3, 0, 0]);
  addBox(rider.armL, 0.1, 0.17, 0.012, phoneMat, [0, -0.668, 0.096], [-0.3, 0, 0]);
  const phoneGlow = addHalo(scene, 0x9af4f2, 0.24, [2.75, 1.2, -5.9], 0);
  const riderShadow = addShadowBlob(scene, 2.75, -6.05, 0.42, 0.36, 0.147, 1);

  function attachCybercab(template) {
    if (!template || glbAttached) return false;
    const instance = createFilmCybercab(template);
    if (!instance) return false;
    fallback.visible = false;
    car.add(instance.group);
    car.updateMatrixWorld(true);
    const local = new THREE.Vector3();
    let cameraDoor = null;
    for (const door of instance.doors) {
      if (!door) continue;
      door.node.getWorldPosition(local);
      car.worldToLocal(local);
      if (!cameraDoor || local.z > cameraDoor.side) cameraDoor = { ...door, side: local.z };
    }
    assets.mode = 'in-game-cybercab';
    assets.cameraDoor = cameraDoor;
    assets.wheels = instance.wheels;
    assets.frontLights = instance.frontLights;
    assets.rearLights = instance.rearLights;
    assets.instance = instance;
    glbAttached = true;
    update(lastParams);
    return true;
  }

  function update(params = {}) {
    const { time = 0, progress = 0, aspect = 16 / 9 } = params;
    lastParams = { time, progress, aspect };
    const t = Math.max(0, Number(time) || 0);
    const p = clamp01(progress);
    const riderScale = p < 0.62 ? RIDER_SCALE : lerp(RIDER_SCALE, SEATED_SCALE, smoothSeg(p, 0.62, 0.76));
    rider.group.scale.setScalar(riderScale);

    // 1. Car glides in from the left, stops at the far curb, leaves to the right.
    const approachRaw = seg(p, 0.015, 0.335);
    const approach = easeOutCubic(approachRaw);
    const departRaw = seg(p, 0.84, 1);
    const depart = easeInCubic(departRaw);
    const carX = lerp(CAR_ENTER_X, CAR_REST_X, approach) + depart * CAR_DEPART_DISTANCE;
    car.position.set(carX, depart > 0 ? Math.sin(t * 22) * 0.012 * depart : 0, CAR_Z);
    car.rotation.z = -0.012 * Math.sin(approachRaw * Math.PI) + 0.018 * depart;
    carShadow.position.set(carX, 0.014, CAR_Z);
    carShadow.scale.set(2.55, 1, 2.55 * 0.44);
    carShadow.material.opacity = 0.5 * (1 - Math.min(0.65, depart));

    // 2. Camera-side door lifts while the rider walks around the nose.
    const doorOpen = smoothSeg(p, 0.335, 0.43) * (1 - smoothSeg(p, 0.745, 0.83));
    const braking = p > 0.25 && p < 0.86;
    const tailIntensity = (assets.mode === 'in-game-cybercab' ? 1.9 : 2.2) + (braking ? 2.2 : 0) + depart * 3.2;
    const headIntensity = (assets.mode === 'in-game-cybercab' ? 2.8 : 3.4) + depart * 1.4;
    cabinLight.intensity = 0.1 + doorOpen * (assets.mode === 'in-game-cybercab' ? 7.5 : 9);

    if (assets.mode === 'in-game-cybercab') {
      if (assets.cameraDoor) {
        const { node, base } = assets.cameraDoor;
        node.rotation.x = base.x + GLB_DOOR_SIGN * doorOpen * GLB_DOOR_ANGLE;
      }
      const spin = (carX - CAR_REST_X) / 0.355;
      for (const wheel of assets.wheels) wheel.rotation.z = spin;
      for (const material of assets.rearLights) material.emissiveIntensity = tailIntensity;
      for (const material of assets.frontLights) material.emissiveIntensity = headIntensity;
    } else {
      const { doorPivot, wheels, tailMat, headMat } = fallback.userData;
      doorPivot.rotation.x = -doorOpen * 1.95;
      const spin = (carX - CAR_REST_X) / 0.36;
      for (const wheel of wheels) wheel.rotation.z = spin;
      tailMat.emissiveIntensity = tailIntensity;
      headMat.emissiveIntensity = headIntensity;
    }

    // 3. Rider: wait with phone, hail, walk around the car, turn, climb in and sit.
    const standY = 0.14;
    let rx = 2.75;
    let rz = -6.05;
    let ry = standY;
    let yaw = 0;
    let groundY = 0.14;
    let mode = 'wait';
    let walkPhase = 0;
    let enter = 0;
    let walking = false;

    if (p <= 0.355) {
      mode = 'wait';
    } else if (p < 0.585) {
      mode = 'walk';
      walking = true;
      const walkT = easeInOut(seg(p, 0.355, 0.585));
      const point = sampleRiderPath(walkT);
      rx = point.x;
      rz = point.z;
      ry = point.y;
      groundY = point.y;
      yaw = point.yaw;
      walkPhase = (point.distance / 0.62) * Math.PI;
    } else if (p < 0.62) {
      mode = 'turn';
      const turn = smooth(seg(p, 0.585, 0.62));
      rx = DOOR_STAND.x;
      rz = DOOR_STAND.z;
      ry = 0;
      groundY = 0;
      yaw = lerp(-Math.PI / 2, -Math.PI, turn);
    } else {
      mode = 'enter';
      enter = smooth(seg(p, 0.61, 0.75));
      const stepIn = smooth(seg(enter, 0, 0.8));
      const sitDown = smoothSeg(p, 0.625, 0.76);
      rx = lerp(DOOR_STAND.x, carX + SEAT_LOCAL.x, stepIn);
      rz = lerp(DOOR_STAND.z, SEAT_LOCAL.z + CAR_Z, stepIn);
      // Duck under the low roof while stepping across the sill, then settle into the seat.
      ry = lerp(0, SEATED_Y, sitDown) - 0.12 * Math.sin(enter * Math.PI) + (depart > 0 ? Math.sin(t * 22) * 0.012 * depart : 0);
      yaw = lerp(-Math.PI, -1.5 * Math.PI, smoothSeg(enter, 0.12, 0.86));
      groundY = 0;
    }
    rider.group.position.set(rx, ry, rz);
    rider.group.rotation.y = yaw;

    if (mode === 'wait') {
      poseIdle(rider, t, 0.4);
      const phoneUp = 1 - smoothSeg(p, 0.1, 0.19);
      const hail = smoothSeg(p, 0.16, 0.23) * (1 - smoothSeg(p, 0.29, 0.35));
      setLeg(rider, 'left', {});
      setLeg(rider, 'right', {});
      setArm(rider, 'left', { forward: 1.05 * phoneUp, bend: 0.3, out: 0.08 * phoneUp });
      rider.head.rotation.x = 0.24 * phoneUp - 0.06 * hail;
      rider.head.rotation.y = -0.32 * smoothSeg(p, 0.04, 0.16) + 0.14 * hail;
      if (hail > 0.01) {
        setArm(rider, 'right', {
          raise: hail * 0.95,
          forward: 0.12,
          bend: 0.12,
          out: 0.22 + Math.sin(t * 11) * 0.14 * hail,
        });
      } else {
        setArm(rider, 'right', {});
      }
    } else if (mode === 'walk') {
      poseWalk(rider, walkPhase, 0.55, false);
      rider.armL.rotation.z = 0;
      rider.armR.rotation.z = 0;
      rider.armL.rotation.y = 0;
      rider.armR.rotation.y = 0;
      rider.head.rotation.x = 0;
      rider.head.rotation.y = 0;
    } else if (mode === 'turn') {
      poseIdle(rider, t, 0.2, 0.6);
      setLeg(rider, 'left', {});
      setLeg(rider, 'right', {});
      setArm(rider, 'left', { forward: 0.18, out: 0.03 });
      setArm(rider, 'right', { forward: 0.34, out: 0.04 });
      rider.head.rotation.x = -0.05;
      rider.head.rotation.y = 0;
    } else {
      const carry = Math.sin(clamp01(enter) * Math.PI);
      const stepRight = smoothSeg(enter, 0.0, 0.62);
      const stepLeft = smoothSeg(enter, 0.14, 0.8);
      const bendRight = smoothSeg(enter, 0.0, 0.6);
      const bendLeft = smoothSeg(enter, 0.1, 0.74);
      const settle = smoothSeg(p, 0.72, 0.78);
      rider.body.position.y = 0;
      rider.body.rotation.x = 0.34 * carry;
      rider.head.rotation.x = 0.36 * carry - 0.03 * settle;
      rider.head.rotation.y = -0.42 * smoothSeg(p, 0.7, 0.78);
      // Knees fold and tuck the feet up under the thighs, clear of the low floor.
      setLeg(rider, 'right', {
        forward: lerp(0, 1.45, stepRight) + 0.2 * carry,
        bend: lerp(0.04, 2.8, bendRight),
        out: 0.03,
      });
      setLeg(rider, 'left', {
        forward: lerp(0, 1.45, stepLeft) + 0.12 * carry,
        bend: lerp(0.04, 2.8, bendLeft),
        out: 0.03,
      });
      const reach = smoothSeg(enter, 0.0, 0.35) * (1 - smoothSeg(enter, 0.55, 0.9));
      setArm(rider, 'left', {
        forward: lerp(0.58, 1.0, reach),
        bend: 0.22,
        out: lerp(-0.02, 0.06, reach),
      });
      setArm(rider, 'right', {
        forward: lerp(0.58, 1.38, reach),
        raise: 0.32 * reach,
        bend: 0.2,
        out: 0.05,
      });
    }

    // Phone glow only while the phone is held up during the wait.
    const phoneUp = mode === 'wait' ? 1 - smoothSeg(p, 0.1, 0.19) : 0;
    const glowOffset = new THREE.Vector3(-0.26, 1.16, 0.32).multiplyScalar(RIDER_SCALE).applyAxisAngle(new THREE.Vector3(0, 1, 0), yaw);
    phoneGlow.position.set(rx + glowOffset.x, ry + glowOffset.y, rz + glowOffset.z);
    phoneGlow.material.opacity = 0.16 * phoneUp;
    const glowSize = 0.24 * (0.75 + phoneUp * 0.45);
    phoneGlow.scale.set(glowSize, glowSize, 1);

    const onGround = mode === 'wait' || mode === 'walk' || mode === 'turn';
    const shadowFade = onGround ? 1 : 1 - smoothSeg(p, 0.63, 0.69);
    riderShadow.position.set(rx, groundY + 0.004, rz);
    riderShadow.material.opacity = 0.34 * shadowFade;
    riderShadow.scale.set(0.42 * RIDER_SCALE, 1, 0.42 * RIDER_SCALE);

    // Palms sway gently.
    scene.traverse((object) => {
      if (object.userData?.crown && object.userData.phase !== undefined) {
        object.userData.crown.rotation.z = Math.sin(t * 0.7 + object.userData.phase) * 0.035;
        object.userData.crown.rotation.x = Math.cos(t * 0.55 + object.userData.phase) * 0.025;
      }
    });

    // 4. Camera choreography for the pickup:
    //  - until the rider steps in: the front-left quarter view from across
    //    the street (opposite pavement, further down the block);
    //  - while the rider climbs in: a closer camera on the same side as the car;
    //  - once the door starts closing: a camera inside the cabin, aimed
    //    through the windscreen with the screen slightly visible;
    //  - while the car drives away: a fixed camera on the road behind it.
    if (p < 0.61) {
      frameCamera(camera, {
        aspect,
        base: [25.2 + (p - 0.48) * 0.5, 2.85 + (p - 0.5) * 0.07, 6.95],
        target: [-0.5 + (p - 0.5) * 0.32, 2.2, -4.3],
        zoom: Math.sin(p * Math.PI) * -0.015,
        dolly: true,
      });
    } else if (p < 0.745) {
      // Closer to the car, on the same (far) side of the street.
      camera.position.set(carX + 1.6, 1.35, CAR_Z - 2.35);
      camera.lookAt(carX + 0.1, 0.95, CAR_Z + 0.25);
      camera.aspect = aspect;
      camera.updateProjectionMatrix();
    } else if (p < 0.84) {
      // Centred in the cabin, aimed through the windscreen with the dash
      // screen slightly visible in the lower part of the frame.
      camera.position.set(carX - 0.9, 0.95, CAR_Z);
      camera.lookAt(carX + 5, 0.55, CAR_Z);
      camera.aspect = aspect;
      camera.updateProjectionMatrix();
    } else {
      // Fixed camera on the road behind the departing car.
      camera.position.set(-8.5, 2.0, CAR_Z - 0.2);
      camera.lookAt(10, 0.6, CAR_Z - 0.2);
      camera.aspect = aspect;
      camera.updateProjectionMatrix();
    }
  }

  update({ time: 0, progress: 0, aspect: 16 / 9 });
  return {
    scene,
    camera,
    update,
    attachCybercab,
    hasInGameCybercab: () => glbAttached,
    kind: '3d',
  };
}
