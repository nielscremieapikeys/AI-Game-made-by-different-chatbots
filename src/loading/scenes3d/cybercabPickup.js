import * as THREE from 'three';
import {
  addBlockText,
  addBox,
  addCapsule,
  addCylinder,
  addHalo,
  addPlane,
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
  easeOutCubic,
  frameCamera,
  glow,
  lerp,
  poseIdle,
  poseWalk,
  pulse,
  seeded,
  seg,
  setArm,
  smoothSeg,
  smooth,
  standard,
} from './kit.js';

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

function createCybercab() {
  const car = new THREE.Group();
  const bodyMat = standard(0xd7e8e4, { metalness: 0.42, roughness: 0.3 });
  const darkMat = standard(0x0b1920, { metalness: 0.55, roughness: 0.42 });
  const glassMat = standard(0x071a24, { metalness: 0.9, roughness: 0.1 });
  const tireMat = standard(0x05090c, { roughness: 0.92 });
  const rimMat = standard(0xb6c8c7, { metalness: 0.8, roughness: 0.26 });
  const accentMat = glow(0x55e0d4, 2.1);
  const headMat = glow(0xe9fffb, 3.4);
  const tailMat = glow(0xff3c55, 2.6);
  const seatMat = standard(0xb98560, { roughness: 0.8 });

  const wheels = [];
  for (const [x, z] of [[1.14, 0.83], [1.14, -0.83], [-1.14, 0.83], [-1.14, -0.83]]) {
    const wheel = createWheel(0.36, tireMat, rimMat);
    wheel.position.set(x, 0.38, z);
    car.add(wheel);
    wheels.push(wheel);
  }

  // Sleek pod hull and bubble canopy give the robotaxi its own silhouette.
  const hull = addCapsule(car, 0.62, 2.45, bodyMat, [0, 0.72, 0], [0, 0, Math.PI / 2]);
  hull.scale.set(0.72, 1, 1.38);
  addRoundedBox(car, 3.32, 0.2, 1.6, 0.08, darkMat, [0, 0.36, 0]);
  const canopy = addCapsule(car, 0.5, 1.35, glassMat, [-0.15, 1.12, 0], [0, 0, Math.PI / 2]);
  canopy.scale.set(0.68, 1, 1.28);
  addRoundedBox(car, 1.25, 0.09, 0.86, 0.04, bodyMat, [-0.22, 1.47, 0]);
  // Dark door aperture on the camera side with a warm seat inside.
  addRoundedBox(car, 1.42, 0.54, 0.34, 0.12, darkMat, [-0.16, 1.02, 0.7]);
  addRoundedBox(car, 0.34, 0.52, 0.22, 0.1, seatMat, [-0.28, 1.04, 0.78], [-0.12, 0, 0]);
  addRoundedBox(car, 0.44, 0.12, 0.3, 0.05, seatMat, [-0.18, 0.84, 0.78]);
  addRoundedBox(car, 0.32, 0.5, 0.2, 0.09, seatMat, [-0.28, 1.04, 0.2], [-0.12, 0, 0]);
  const interiorLight = new THREE.PointLight(0xffc27d, 1, 4.2, 2);
  interiorLight.position.set(-0.05, 1.23, 0.72);
  car.add(interiorLight);

  // Gull-wing door on the camera side, hinged along the roof edge.
  const doorPivot = new THREE.Group();
  doorPivot.position.set(-0.56, 1.29, 0.865);
  car.add(doorPivot);
  addRoundedBox(doorPivot, 1.14, 0.56, 0.075, 0.065, bodyMat, [0.56, -0.28, 0]);
  addBox(doorPivot, 0.7, 0.27, 0.085, glassMat, [0.6, -0.135, 0]);
  addBox(doorPivot, 0.94, 0.035, 0.09, accentMat, [0.57, -0.5, 0]);
  addBox(doorPivot, 0.2, 0.035, 0.11, standard(0x1e3a42, { metalness: 0.6, roughness: 0.3 }), [0.95, -0.34, 0.01]);

  // Roof sensor pod and accent trim.
  addCylinder(car, 0.15, 0.11, darkMat, [-0.12, 1.6, 0]);
  addTorus(car, 0.105, 0.022, accentMat, [-0.12, 1.66, 0], [Math.PI / 2, 0, 0]);
  addBox(car, 2.7, 0.04, 0.025, accentMat, [0, 0.58, 0.86]);
  addBox(car, 2.7, 0.04, 0.025, accentMat, [0, 0.58, -0.86]);

  // Front and rear light bars.
  addBox(car, 0.07, 0.1, 1.14, headMat, [1.86, 0.76, 0]);
  addBox(car, 0.07, 0.1, 1.18, tailMat, [-1.87, 0.76, 0]);
  addBox(car, 0.06, 0.04, 0.46, glow(0xffd7a3, 2), [-1.88, 1.04, 0.38]);
  addHalo(car, 0xdcfffa, 0.5, [1.94, 0.76, 0], 0.22);

  const shadow = addShadowBlob(car, 0, 0, 2.1, 0.45, 0.018, 0.42);
  shadow.renderOrder = 1;

  // Real forward spotlight throws headlight pools onto the wet road.
  const headlight = new THREE.SpotLight(0xe7fffb, 36, 22, 0.42, 0.65, 1.4);
  headlight.position.set(1.9, 0.8, 0);
  car.add(headlight);
  const headlightTarget = new THREE.Object3D();
  headlightTarget.position.set(10, 0.1, 0);
  car.add(headlightTarget);
  headlight.target = headlightTarget;

  car.userData = { wheels, doorPivot, doorMat: doorPivot, interiorLight, headlight, tailMat, headMat };
  return car;
}

export function createCybercabPickup() {
  const scene = new THREE.Scene();
  scene.fog = new THREE.FogExp2(0x0b2630, 0.016);
  addSky(scene, { top: 0x05111d, horizon: 0xe09a68, bottom: 0x041018 });

  const camera = new THREE.PerspectiveCamera(36, 16 / 9, 0.1, 140);

  const hemi = new THREE.HemisphereLight(0xa6dbe4, 0x2b1c1d, 1.55);
  scene.add(hemi);
  const key = new THREE.DirectionalLight(0xffc184, 2.6);
  key.position.set(-7, 9, 9);
  scene.add(key);
  const rim = new THREE.DirectionalLight(0x52d5ce, 1.9);
  rim.position.set(8, 6, -7);
  scene.add(rim);

  // Low sun and soft halo above the skyline.
  addSphere(scene, 2.3, glow(0xffd89e, 2.6), [10.5, 6.2, -34]);
  addHalo(scene, 0xffc47f, 6.5, [10.5, 6.2, -34], 0.14);

  // Road and raised sidewalk.
  const roadMat = standard(0x0c1b24, { metalness: 0.55, roughness: 0.3 });
  const sidewalkMat = standard(0x384b54, { roughness: 0.86 });
  addBox(scene, 70, 0.2, 12.2, roadMat, [0, -0.1, -1.9]);
  addBox(scene, 70, 0.28, 5.6, sidewalkMat, [0, 0, 7]);
  addBox(scene, 70, 0.2, 0.24, standard(0x5b7078, { roughness: 0.75 }), [0, 0.04, 4.16]);
  addBox(scene, 70, 0.025, 0.08, glow(0x6fdfd4, 1.0), [0, 0.145, 4.37]);

  // Lane dashes and pavement seams.
  for (let index = 0; index < 15; index += 1) {
    addBox(scene, 1.25, 0.02, 0.1, glow(0xe4d9bd, 0.65), [-18 + index * 2.7, 0.012, -0.8]);
  }
  for (let index = 0; index < 13; index += 1) {
    addBox(scene, 0.045, 0.01, 4.9, basic(0x15262d), [-15 + index * 2.6, 0.146, 6.9]);
  }
  addBox(scene, 70, 0.01, 0.05, basic(0x1c2e35), [0, 0.146, 6.4]);

  // Wet-road reflections from the hotel lights.
  const reflectionColors = [0xffcd88, 0xff8f7a, 0x5fd8d0, 0xffb16f];
  for (let index = 0; index < 12; index += 1) {
    const color = reflectionColors[index % reflectionColors.length];
    const material = basic(color, { transparent: true, opacity: 0.09 + seeded(index + 4) * 0.07, blending: THREE.AdditiveBlending, depthWrite: false });
    addBox(scene, 0.28 + seeded(index + 8) * 0.5, 0.012, 2.2 + seeded(index + 2) * 3.4, material, [-11 + index * 2.05, 0.011, 1.6 + seeded(index + 7) * 1.5]);
  }

  // Art-deco hotel row behind the street.
  const buildings = [
    { x: -9.7, w: 4.4, h: 8.6, depth: 3.2, color: 0x173b46, trim: 0x3b7c80, accent: 0xff8a76, cols: 5, rows: 7, seed: 3 },
    { x: -5.0, w: 3.6, h: 6.4, depth: 2.8, color: 0x2c3340, trim: 0x627486, accent: 0x66e6d8, cols: 4, rows: 5, seed: 17 },
    { x: -0.2, w: 3.7, h: 7.4, depth: 3.0, color: 0x1a3440, trim: 0x4d7f8d, accent: 0xffc27a, cols: 4, rows: 6, seed: 31 },
    { x: 4.8, w: 4.0, h: 9.2, depth: 3.2, color: 0x2b3a45, trim: 0x6f8f9a, accent: 0xff8fa3, cols: 5, rows: 8, seed: 47 },
    { x: 10.1, w: 4.6, h: 7.0, depth: 3.2, color: 0x1b3c46, trim: 0x4a8b91, accent: 0x7fe8dd, cols: 5, rows: 6, seed: 61 },
  ];
  const warmWindow = glow(0xffd38b, 1.25, { roughness: 0.5 });
  const coolWindow = glow(0x8edcd8, 0.6, { roughness: 0.5 });
  const frontZ = -8.55;
  for (const b of buildings) {
    const wall = standard(b.color, { roughness: 0.86 });
    addBox(scene, b.w, b.h, b.depth, wall, [b.x, b.h / 2, frontZ - b.depth / 2]);
    addBox(scene, b.w * 0.46, 0.9, b.depth * 0.55, standard(b.trim, { roughness: 0.8 }), [b.x, b.h + 0.35, frontZ - b.depth / 2]);
    addBox(scene, b.w * 0.24, 0.8, b.depth * 0.4, wall, [b.x, b.h + 1.1, frontZ - b.depth / 2]);
    const trimMat = glow(b.accent, 1.6);
    addBox(scene, 0.09, b.h * 0.72, 0.1, trimMat, [b.x - b.w * 0.4, b.h * 0.48, frontZ + 0.02]);
    addBox(scene, 0.09, b.h * 0.72, 0.1, trimMat, [b.x + b.w * 0.4, b.h * 0.48, frontZ + 0.02]);
    addBox(scene, b.w * 0.88, 0.12, 0.16, standard(b.trim, { roughness: 0.7 }), [b.x, 1.65, frontZ + 0.06]);
    // Warm ground-floor shopfront.
    addBox(scene, b.w * 0.62, 1.05, 0.12, glow(0xffca85, 0.85, { roughness: 0.6 }), [b.x, 0.95, frontZ + 0.05]);
    const marginX = b.w * 0.16;
    const startY = 2.35;
    const cellW = (b.w * 0.68) / b.cols;
    const cellH = (b.h - 3.1) / b.rows;
    for (let row = 0; row < b.rows; row += 1) {
      for (let col = 0; col < b.cols; col += 1) {
        const value = seeded(b.seed + row * 13 + col * 7);
        if (value < 0.32) continue;
        const material = value > 0.6 ? warmWindow : coolWindow;
        addBox(scene, cellW * 0.58, cellH * 0.52, 0.08, material, [
          b.x - b.w * 0.34 + marginX + col * cellW + cellW * 0.2,
          startY + row * cellH,
          frontZ + 0.03,
        ]);
      }
    }
  }
  addBlockText(scene, 'BAYSIDE', { size: 0.083, color: 0xffe3b0, intensity: 2.2, position: [-0.2, 6.55, frontZ + 0.14] });
  addHalo(scene, 0xffe2ae, 0.7, [-0.2, 6.55, frontZ + 0.2], 0.08, [3.3, 0.5, 0.5]);

  // Promenade rail and warm lamps behind the road.
  addBox(scene, 70, 0.08, 0.08, standard(0x1b343d, { metalness: 0.5, roughness: 0.4 }), [0, 1.02, -7.9]);
  addBox(scene, 70, 0.08, 0.08, standard(0x1b343d, { metalness: 0.5, roughness: 0.4 }), [0, 0.6, -7.9]);
  for (let index = 0; index < 42; index += 1) {
    addBox(scene, 0.05, 1.0, 0.05, standard(0x1b343d, { metalness: 0.5, roughness: 0.4 }), [-20 + index, 0.62, -7.9]);
  }

  function addStreetLamp(x, z) {
    const lamp = new THREE.Group();
    lamp.position.set(x, 0.14, z);
    scene.add(lamp);
    const poleMat = standard(0x162a31, { metalness: 0.55, roughness: 0.4 });
    addCylinder(lamp, 0.075, 4.6, poleMat, [0, 2.3, 0]);
    addCylinder(lamp, 0.055, 1.1, poleMat, [0.45, 4.55, 0], [0, 0, Math.PI / 2]);
    addCylinder(lamp, 0.065, 0.36, poleMat, [1.0, 4.4, 0]);
    addSphere(lamp, 0.17, glow(0xffe2ae, 3.2), [1.0, 4.16, 0], [1, 1.35, 1]);
    addHalo(lamp, 0xffd18c, 0.9, [1.0, 4.1, 0], 0.2);
    const light = new THREE.PointLight(0xffcf90, 22, 10, 2);
    light.position.set(1.0, 4.0, 0);
    lamp.add(light);
  }
  addStreetLamp(-3.9, 4.3);

  // Palm silhouettes framing the pavement.
  const palmSpots = [
    [-5.3, 0.14, 4.7, 5.4, 0.14, 0],
    [4.85, 0.14, 4.65, 5.0, -0.14, 1],
    [-7.4, 0.14, 1.9, 4.9, 0.2, 2],
    [7.5, 0.14, 1.9, 5.2, -0.14, 3],
  ];
  for (const [x, y, z, height, lean, seed] of palmSpots) {
    const palm = createPalm({ height, lean, seed });
    palm.position.set(x, y, z);
    palm.rotation.y = seed * 0.9;
    scene.add(palm);
  }

  // Cybercab and rider.
  const car = createCybercab();
  car.position.set(-12, 0, 2.65);
  scene.add(car);
  const carShadow = addShadowBlob(scene, 0, 0, 2.2, 0.42, 0.016, 0.44);
  carShadow.renderOrder = 1;

  const rider = createPerson({
    skin: 0xcb9472,
    hair: 0x2c211e,
    jacket: 0x21616f,
    pants: 0x1b2735,
    shoes: 0xf0e9dc,
    shirt: 0xf1e8d4,
  });
  rider.group.position.set(3.6, 0.14, 5.1);
  rider.group.rotation.y = -Math.PI / 2;
  scene.add(rider.group);
  addRoundedBox(rider.body, 0.3, 0.38, 0.12, 0.05, standard(0xd2bf9f, { roughness: 0.9 }), [-0.3, 1.02, -0.08]);
  addBox(rider.body, 0.045, 0.62, 0.03, standard(0x8f7755, { roughness: 0.8 }), [-0.26, 1.23, 0.085], [0, 0, -0.45]);
  const phoneMat = glow(0x9af4f2, 2.6);
  addRoundedBox(rider.armL, 0.13, 0.22, 0.035, 0.025, standard(0x10161d, { roughness: 0.35 }), [0, -0.67, 0.075], [-0.3, 0, 0]);
  addBox(rider.armL, 0.1, 0.17, 0.012, phoneMat, [0, -0.668, 0.096], [-0.3, 0, 0]);
  const hailGlow = addHalo(scene, 0x9af4f2, 0.26, [3.6, 2.15, 5.1], 0);
  const riderShadow = addShadowBlob(scene, 3.6, 5.1, 0.42, 0.36, 0.147, 1);

  const state = { door: 0 };
  function update({ time = 0, progress = 0, aspect = 16 / 9 } = {}) {
    const t = Math.max(0, Number(time) || 0);
    const p = clamp01(progress);

    const approach = easeOutCubic(seg(p, 0.015, 0.36));
    const depart = easeInCubic(seg(p, 0.82, 1));
    const carX = lerp(-12, 0.15, approach) + depart * 24;
    const doorOpen = smoothSeg(p, 0.335, 0.43) * (1 - smoothSeg(p, 0.7, 0.8));
    state.door = doorOpen;
    car.position.x = carX;
    car.position.y = depart > 0 ? Math.sin(t * 24) * 0.015 * depart : 0;
    carShadow.position.set(carX, 0.016, 2.65);
    carShadow.scale.set(2.2, 1, 2.2 * 0.44);
    carShadow.material.opacity = 0.42 * (1 - Math.min(0.65, depart));

    car.userData.doorPivot.rotation.x = -doorOpen * 1.95;
    car.userData.interiorLight.intensity = 0.4 + doorOpen * 9;
    car.userData.wheels.forEach((wheel) => {
      wheel.rotation.z = -(carX + 12) / 0.36;
    });
    // Brake lights flare while stopping, tail lights streak away on departure.
    car.userData.tailMat.emissiveIntensity = 2.2 + (p > 0.27 && p < 0.86 ? 1.3 : 0) + depart * 2.2;

    // Rider action beats: wait/phone -> hail -> walk to the open door -> step in.
    const waiting = p < 0.36;
    const walkT = seg(p, 0.36, 0.53);
    const enterT = smooth(seg(p, 0.53, 0.69));
    const entering = p >= 0.53;
    const hidden = p > 0.69;
    rider.group.visible = !hidden;

    let rx = 3.6;
    let rz = 5.1;
    let ry = 0.14;
    let yaw = -Math.PI / 2;
    if (!waiting && !entering) {
      const eased = smooth(walkT);
      rx = lerp(3.6, 0.48, eased);
      rz = lerp(5.1, 4.45, eased);
      ry = lerp(0.14, 0.14, eased);
    } else if (entering) {
      rx = lerp(0.48, carX - 0.06, enterT);
      rz = lerp(4.45, 2.9, enterT);
      ry = lerp(0.14, 0.42, enterT);
      yaw = lerp(-Math.PI / 2, -2.25, smooth(enterT));
    }
    rider.group.position.set(rx, ry, rz);
    rider.group.rotation.y = yaw;

    const hail = smoothSeg(p, 0.23, 0.29) * (1 - smoothSeg(p, 0.35, 0.4));
    if (waiting) {
      poseIdle(rider, t, 0.4);
      const phoneUp = 1 - smoothSeg(p, 0.2, 0.27);
      setArm(rider, 'left', { forward: 1.05 * phoneUp, bend: 0.3, out: 0.08 * phoneUp });
      rider.head.rotation.x = 0.24 * phoneUp;
      if (hail > 0.01) {
        setArm(rider, 'right', { raise: hail, forward: 0.1, out: Math.sin(t * 11) * 0.16 * hail });
        rider.head.rotation.x = -0.1 * hail;
        rider.head.rotation.y = 0.18 * hail;
      } else {
        setArm(rider, 'right', {});
      }
    } else if (!entering) {
      poseWalk(rider, walkT * Math.PI * 5, 0.58, false);
      rider.head.rotation.x = 0;
      rider.head.rotation.y = 0;
      setArm(rider, 'left', { forward: 0.2 + Math.sin(walkT * Math.PI * 5) * 0.12 });
      setArm(rider, 'right', { forward: -0.2 + Math.sin(walkT * Math.PI * 5) * 0.25, out: 0.08 });
    } else {
      poseWalk(rider, enterT * Math.PI * 2.5, 0.45, false);
      rider.body.rotation.x = enterT * 0.28;
      setArm(rider, 'left', { forward: 1.05 * enterT });
      setArm(rider, 'right', { forward: 0.85 * enterT });
      rider.head.rotation.x = 0.1;
    }

    // Keep the phone glow with the hand while the phone is up.
    const phoneLift = waiting ? 1 - smoothSeg(p, 0.2, 0.27) : 0;
    hailGlow.position.set(rx, ry + 2.12, rz);
    hailGlow.material.opacity = 0.17 * phoneLift;
    const glowSize = 0.26 * (0.7 + phoneLift * 0.5);
    hailGlow.scale.set(glowSize, glowSize, 1);
    riderShadow.position.set(rx, entering ? 0.147 + enterT * 0.04 : 0.147, rz);
    riderShadow.material.opacity = 0.36 * (1 - smoothSeg(p, 0.61, 0.68));
    riderShadow.scale.setScalar(0.42 * (1 - smoothSeg(p, 0.58, 0.68) * 0.35));

    // Palms sway gently.
    scene.traverse((object) => {
      if (object.userData?.crown && object.userData.phase !== undefined) {
        object.userData.crown.rotation.z = Math.sin(t * 0.7 + object.userData.phase) * 0.035;
        object.userData.crown.rotation.x = Math.cos(t * 0.55 + object.userData.phase) * 0.025;
      }
    });

    frameCamera(camera, {
      aspect,
      base: [0.3 + (p - 0.5) * 1.05, 3.35 + (p - 0.5) * 0.16, 13.4],
      target: [0.2 + (p - 0.5) * 0.45, 1.85, 1.9],
      zoom: Math.sin(p * Math.PI) * -0.025,
    });
  }

  update({ time: 0, progress: 0, aspect: 16 / 9 });
  return { scene, camera, update, kind: '3d' };
}
