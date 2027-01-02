import * as THREE from 'three';
import {
  addBlockText,
  addBox,
  addCapsule,
  addCone,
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
  createPerson,
  easeInCubic,
  easeOutCubic,
  frameCamera,
  glow,
  lerp,
  makeRain,
  poseIdle,
  poseWalk,
  pulse,
  seg,
  setArm,
  smoothSeg,
  smooth,
  standard,
  TAU,
} from './kit.js';

function createWheel(radius, tireMat, rimMat) {
  const wheel = new THREE.Group();
  addCylinder(wheel, radius, 0.27, tireMat, [0, 0, 0], [Math.PI / 2, 0, 0]);
  addCylinder(wheel, radius * 0.6, 0.29, rimMat, [0, 0, 0], [Math.PI / 2, 0, 0]);
  addCylinder(wheel, radius * 0.17, 0.31, standard(0x20252e, { metalness: 0.6, roughness: 0.3 }), [0, 0, 0], [Math.PI / 2, 0, 0]);
  for (let index = 0; index < 3; index += 1) {
    addBox(wheel, 0.055, radius * 1.18, 0.3, rimMat, [0, 0, 0], [0, 0, index * (Math.PI / 3)]);
  }
  return wheel;
}

function createGetawayCar() {
  const car = new THREE.Group();
  const bodyMat = standard(0x2b3749, { metalness: 0.72, roughness: 0.26 });
  const darkMat = standard(0x090d13, { metalness: 0.55, roughness: 0.42 });
  const glassMat = standard(0x06121c, { metalness: 0.92, roughness: 0.08 });
  const stripeMat = standard(0xd83a52, { metalness: 0.3, roughness: 0.4 });
  const tireMat = standard(0x05080b, { roughness: 0.92 });
  const rimMat = standard(0xc3ccd4, { metalness: 0.82, roughness: 0.24 });
  const headMat = glow(0xfff3d6, 3.5);
  const tailMat = glow(0xff2a44, 3.0);
  const seatMat = standard(0x54332f, { roughness: 0.82 });

  const wheels = [];
  for (const [x, z] of [[1.22, 0.83], [1.22, -0.83], [-1.22, 0.83], [-1.22, -0.83]]) {
    const wheel = createWheel(0.37, tireMat, rimMat);
    wheel.position.set(x, 0.38, z);
    car.add(wheel);
    wheels.push(wheel);
  }

  addRoundedBox(car, 3.95, 0.5, 1.72, 0.16, bodyMat, [0, 0.61, 0]);
  addRoundedBox(car, 3.7, 0.18, 1.76, 0.07, darkMat, [0, 0.38, 0]);
  addRoundedBox(car, 1.22, 0.3, 1.62, 0.13, bodyMat, [1.24, 0.87, 0], [0, 0, -0.055]);
  addRoundedBox(car, 0.92, 0.32, 1.62, 0.12, bodyMat, [-1.45, 0.86, 0]);
  addRoundedBox(car, 1.5, 0.5, 1.38, 0.19, bodyMat, [-0.34, 1.13, 0]);
  addRoundedBox(car, 0.08, 0.5, 1.27, 0.04, glassMat, [0.39, 1.18, 0], [0, 0, -0.48]);
  addRoundedBox(car, 0.08, 0.42, 1.24, 0.04, glassMat, [-1.02, 1.18, 0], [0, 0, 0.46]);
  addBox(car, 0.62, 0.32, 0.045, glassMat, [-0.38, 1.25, 0.7]);
  addBox(car, 0.62, 0.32, 0.045, glassMat, [-0.38, 1.25, -0.7]);

  // Red racing stripes across bonnet and roof.
  for (const z of [-0.2, 0.2]) {
    addBox(car, 1.55, 0.02, 0.13, stripeMat, [1.02, 1.015, z], [0, 0, -0.055]);
    addBox(car, 1.38, 0.02, 0.13, stripeMat, [-0.34, 1.39, z]);
    addBox(car, 0.72, 0.02, 0.13, stripeMat, [-1.45, 1.03, z]);
    addBox(car, 0.05, 0.03, 0.15, stripeMat, [-0.38, 1.43, z]);
  }
  addRoundedBox(car, 0.8, 0.16, 1.0, 0.07, darkMat, [-1.08, 1.48, 0]); // rear spoiler
  addBox(car, 0.12, 0.32, 0.9, darkMat, [-1.28, 1.34, 0]);
  addRoundedBox(car, 0.55, 0.12, 1.1, 0.05, darkMat, [1.3, 1.02, 0]); // hood scoop

  // Cabin and driver silhouette.
  addRoundedBox(car, 1.4, 0.48, 1.2, 0.16, darkMat, [-0.3, 0.96, 0]);
  addRoundedBox(car, 0.32, 0.55, 0.32, 0.1, seatMat, [-0.5, 1.07, 0.28], [-0.1, 0, 0]);
  addRoundedBox(car, 0.32, 0.55, 0.32, 0.1, seatMat, [-0.5, 1.07, -0.28], [-0.1, 0, 0]);
  addSphere(car, 0.13, standard(0x18181d, { roughness: 0.8 }), [-0.36, 1.4, 0.28]);
  addCapsule(car, 0.17, 0.22, standard(0x252b38, { roughness: 0.8 }), [-0.38, 1.16, 0.28]);
  addCylinder(car, 0.08, 0.025, standard(0x11161d, { roughness: 0.7 }), [-0.36, 1.47, 0.28]);

  const interiorLight = new THREE.PointLight(0xffc27d, 1, 4, 2);
  interiorLight.position.set(-0.18, 1.25, 0.4);
  car.add(interiorLight);

  // Camera-side door hinged at the roof edge.
  const doorPivot = new THREE.Group();
  doorPivot.position.set(-0.74, 1.36, 0.865);
  car.add(doorPivot);
  addRoundedBox(doorPivot, 1.08, 0.58, 0.075, 0.06, bodyMat, [0.53, -0.3, 0]);
  addBox(doorPivot, 0.64, 0.26, 0.085, glassMat, [0.56, -0.14, 0]);
  addBox(doorPivot, 0.92, 0.04, 0.09, stripeMat, [0.54, -0.53, 0]);
  addBox(doorPivot, 0.16, 0.04, 0.11, rimMat, [0.92, -0.37, 0.01]);

  // Lights, exhausts and shadow.
  addBox(car, 0.07, 0.15, 0.3, headMat, [1.96, 0.76, 0.5]);
  addBox(car, 0.07, 0.15, 0.3, headMat, [1.96, 0.76, -0.5]);
  addBox(car, 0.07, 0.14, 0.42, tailMat, [-1.97, 0.78, 0.47]);
  addBox(car, 0.07, 0.14, 0.42, tailMat, [-1.97, 0.78, -0.47]);
  addBox(car, 0.07, 0.035, 0.95, glow(0xc42b43, 1.8), [-1.97, 0.88, 0]);
  addCylinder(car, 0.07, 0.24, standard(0x626a74, { metalness: 0.8, roughness: 0.3 }), [-1.94, 0.28, 0.48], [0, 0, Math.PI / 2]);
  addCylinder(car, 0.07, 0.24, standard(0x626a74, { metalness: 0.8, roughness: 0.3 }), [-1.94, 0.28, -0.48], [0, 0, Math.PI / 2]);
  addHalo(car, 0xfff0cd, 0.55, [2.02, 0.76, 0.48], 0.22);
  addHalo(car, 0xfff0cd, 0.55, [2.02, 0.76, -0.48], 0.22);

  const headlight = new THREE.SpotLight(0xfff2d9, 42, 24, 0.42, 0.65, 1.4);
  headlight.position.set(2.0, 0.82, 0);
  car.add(headlight);
  const target = new THREE.Object3D();
  target.position.set(11, 0.1, 0);
  car.add(target);
  headlight.target = target;

  car.userData = { wheels, doorPivot, interiorLight, tailMat };
  return car;
}

function addDisplayWindow(scene, x, width, warmMat, frameMat, goldMat) {
  const windowGroup = new THREE.Group();
  windowGroup.position.set(x, 2.05, -4.32);
  scene.add(windowGroup);
  addBox(windowGroup, width, 2.35, 0.14, warmMat, [0, 0, 0]);
  addBox(windowGroup, width + 0.22, 0.16, 0.22, frameMat, [0, 1.25, 0.08]);
  addBox(windowGroup, width + 0.22, 0.16, 0.22, frameMat, [0, -1.25, 0.08]);
  addBox(windowGroup, 0.16, 2.6, 0.22, frameMat, [-width / 2 - 0.08, 0, 0.08]);
  addBox(windowGroup, 0.16, 2.6, 0.22, frameMat, [width / 2 + 0.08, 0, 0.08]);
  addBox(windowGroup, width - 0.2, 0.52, 0.2, standard(0x5a1e35, { roughness: 0.9 }), [0, -0.62, 0.16]);
  addBox(windowGroup, width - 0.2, 0.42, 0.2, standard(0x3d1426, { roughness: 0.9 }), [0, -0.05, 0.14]);
  // Hanging lamps and jewellery pieces.
  const count = width > 2.4 ? 4 : 3;
  const halos = [];
  for (let index = 0; index < count; index += 1) {
    const px = -width / 2 + width * ((index + 0.5) / count);
    addCylinder(windowGroup, 0.02, 0.34, goldMat, [px, 0.92, 0.18]);
    addSphere(windowGroup, 0.08, glow(0xfff8e3, 3), [px, 0.76, 0.2]);
    halos.push(addHalo(windowGroup, 0xffe4ad, 0.34, [px, 0.76, 0.24], 0.22));
    // Bust with necklace on the upper shelf.
    addRoundedBox(windowGroup, 0.26, 0.24, 0.18, 0.06, standard(0x2a1c22, { roughness: 0.8 }), [px, 0.34, 0.2]);
    addSphere(windowGroup, 0.085, standard(0x3b2830, { roughness: 0.8 }), [px, 0.48, 0.22], [0.85, 1, 0.8]);
    addTorus(windowGroup, 0.12, 0.026, goldMat, [px, 0.34, 0.34], [0.35 + index * 0.4, 0, 0]);
    // Gems on the lower shelf.
    const gemMat = index % 2 ? glow(0x9ff2ee, 2.2) : goldMat;
    addTorus(windowGroup, 0.09, 0.03, goldMat, [px + 0.08, -0.35, 0.3], [Math.PI / 2, 0, 0]);
    addSphere(windowGroup, 0.075, gemMat, [px + 0.08, -0.35, 0.34], [0.75, 0.75, 0.75]);
  }
  // Glass sheen pane in front.
  const glass = basic(0xd9f0ff, { transparent: true, opacity: 0.07, depthWrite: false });
  addBox(windowGroup, width - 0.1, 2.2, 0.02, glass, [0, 0, 0.38]);
  windowGroup.userData = { halos };
  return windowGroup;
}

export function createJewelryGetaway() {
  const scene = new THREE.Scene();
  scene.fog = new THREE.FogExp2(0x0a1220, 0.02);
  addSky(scene, { top: 0x040711, horizon: 0x2e233f, bottom: 0x05080f });

  const camera = new THREE.PerspectiveCamera(36, 16 / 9, 0.1, 140);
  const hemi = new THREE.HemisphereLight(0x9db4e8, 0x211820, 1.25);
  scene.add(hemi);
  const moon = new THREE.DirectionalLight(0x9db8ff, 1.7);
  moon.position.set(-7, 10, 7);
  scene.add(moon);
  const warmKey = new THREE.DirectionalLight(0xffc07a, 1.5);
  warmKey.position.set(4, 5, 9);
  scene.add(warmKey);

  // Moon and distant city.
  addSphere(scene, 1.25, glow(0xe3eaff, 2.3), [-8, 8.2, -25]);
  addHalo(scene, 0xc6d6ff, 3.6, [-8, 8.2, -25], 0.16);
  const skyline = [
    [-13, 5.5, 3.6, 11], [-8.7, 7.2, 3.2, 14.4], [-4.6, 4.8, 3.4, 9.6],
    [7.4, 6.2, 3.0, 12.4], [11.4, 5.2, 3.4, 10.4], [15.2, 7.0, 3.2, 14],
  ];
  const darkTower = standard(0x0b1424, { roughness: 0.9 });
  const windowWarm = glow(0xffd48d, 1.2);
  const windowCool = glow(0x7fd8e0, 0.85);
  for (let index = 0; index < skyline.length; index += 1) {
    const [x, h, w, y] = skyline[index];
    addBox(scene, w, y, 2.6, darkTower, [x, y / 2, -15.5]);
    for (let row = 0; row < Math.floor(y / 1.1); row += 1) {
      for (let col = 0; col < 3; col += 1) {
        if ((row * 5 + col * 3 + index) % 4 === 0) continue;
        const material = (row + col + index) % 3 === 0 ? windowCool : windowWarm;
        addBox(scene, 0.26, 0.34, 0.08, material, [x - w * 0.3 + col * w * 0.3, 1.2 + row * 1.05, -14.15]);
      }
    }
  }
  addBox(scene, 4.2, 3.0, 2.2, standard(0x121b2b, { roughness: 0.85 }), [9.0, 1.5, -11.5]);
  addBlockText(scene, 'NIGHTS', { size: 0.085, color: 0xff6b9c, intensity: 2.4, position: [9.0, 3.5, -10.15] });
  addHalo(scene, 0xff5c93, 1.1, [9.0, 3.55, -10.0], 0.13, [2.2, 0.55, 0.4]);

  // Wet road, raised sidewalk and curb.
  const roadMat = standard(0x0c111c, { metalness: 0.62, roughness: 0.22 });
  const sidewalkMat = standard(0x2c2834, { metalness: 0.15, roughness: 0.58 });
  addBox(scene, 70, 0.2, 11.2, roadMat, [0, -0.1, 3.2]);
  addBox(scene, 70, 0.24, 5.8, sidewalkMat, [0, 0, -5.0]);
  addBox(scene, 70, 0.22, 0.22, standard(0x5d5361, { roughness: 0.7 }), [0, 0.03, -2.18]);
  for (let index = 0; index < 12; index += 1) {
    addBox(scene, 0.045, 0.01, 4.9, basic(0x16131c), [-14.5 + index * 2.6, 0.126, -4.9]);
  }
  // Puddle glints and long neon reflections on the wet road.
  for (let index = 0; index < 14; index += 1) {
    const x = -11 + index * 1.75 + (index % 3) * 0.3;
    const color = index % 4 === 0 ? 0x67dbe6 : index % 4 === 1 ? 0xff5b86 : 0xffc47a;
    const material = basic(color, {
      transparent: true,
      opacity: 0.06 + (index % 4) * 0.025,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    addBox(scene, 0.32 + (index % 3) * 0.25, 0.012, 2.2 + (index % 5) * 0.7, material, [x, 0.012, 1.8 + (index % 4) * 0.75]);
  }
  addBox(scene, 0.05, 0.012, 0.7, basic(0xb9c0d0, { transparent: true, opacity: 0.16 }), [-5.6, 0.013, 0.2]);
  addBox(scene, 0.05, 0.012, 0.7, basic(0xb9c0d0, { transparent: true, opacity: 0.16 }), [5.6, 0.013, 0.2]);

  // Jewelry store facade.
  const stoneMat = standard(0x4c3c46, { roughness: 0.86 });
  const darkStone = standard(0x271e29, { roughness: 0.8 });
  const goldMat = glow(0xf2c477, 1.8, { roughness: 0.3, metalness: 0.55 });
  const frameMat = standard(0x18121c, { metalness: 0.3, roughness: 0.48 });
  const warmWindow = glow(0xffc47a, 0.55, { roughness: 0.55 });
  addBox(scene, 10.2, 5.6, 0.9, stoneMat, [0, 2.8, -5.2]);
  addBox(scene, 10.6, 0.34, 1.1, darkStone, [0, 5.66, -5.15]);
  addBox(scene, 10.2, 0.12, 0.14, goldMat, [0, 5.14, -4.72]);
  addBox(scene, 9.2, 0.95, 0.18, standard(0x19131b, { roughness: 0.55 }), [0, 4.32, -4.66]);
  addBlockText(scene, 'JEWELERS', { size: 0.135, color: 0xffe4a6, intensity: 2.8, position: [0, 4.38, -4.47] });
  addHalo(scene, 0xffc56f, 0.9, [0, 4.4, -4.35], 0.1, [3.6, 0.45, 0.5]);
  addBlockText(scene, 'FINE JEWELRY', { size: 0.072, color: 0xffd9a1, intensity: 1.6, position: [0, 3.5, -4.45] });
  for (const x of [-4.88, -3.86, 2.02, 3.78, 4.88]) {
    addBox(scene, 0.26, 5.2, 0.3, darkStone, [x, 2.7, -4.6]);
    addBox(scene, 0.045, 4.8, 0.32, goldMat, [x - 0.07, 2.7, -4.58]);
    addBox(scene, 0.045, 4.8, 0.32, goldMat, [x + 0.07, 2.7, -4.58]);
  }
  const leftWindow = addDisplayWindow(scene, -3.35, 2.9, warmWindow, frameMat, goldMat);
  const rightWindow = addDisplayWindow(scene, 0.15, 2.7, warmWindow, frameMat, goldMat);
  // Awning over the display windows.
  const awning = new THREE.Group();
  awning.position.set(0, 3.2, -4.35);
  scene.add(awning);
  for (let index = 0; index < 14; index += 1) {
    const material = index % 2 === 0 ? standard(0x6d2038, { roughness: 0.75 }) : standard(0xe0b36a, { roughness: 0.7 });
    addBox(awning, 0.62, 0.09, 0.95, material, [-4.03 + index * 0.62, 0, 0], [0.28, 0, 0]);
  }

  // Door opening with warm interior and swinging glass door.
  addBox(scene, 1.5, 2.72, 0.26, frameMat, [2.42, 1.48, -4.56]);
  addBox(scene, 1.2, 2.48, 0.1, glow(0xffd58f, 1.35, { roughness: 0.6 }), [2.42, 1.45, -4.42]);
  addBox(scene, 0.8, 0.9, 0.14, standard(0x6b293e, { roughness: 0.85 }), [2.44, 0.62, -4.28]);
  addBox(scene, 0.16, 0.62, 0.16, goldMat, [2.1, 1.72, -4.28]);
  addBox(scene, 0.52, 0.1, 0.12, glow(0xfff6dc, 2.4), [2.42, 2.35, -4.28]);
  const doorPivot = new THREE.Group();
  doorPivot.position.set(1.82, 1.44, -4.24);
  scene.add(doorPivot);
  addRoundedBox(doorPivot, 1.16, 2.42, 0.07, 0.03, basic(0x1a1520, { transparent: true, opacity: 0.72 }), [0.58, 0, 0]);
  addBox(doorPivot, 1.16, 0.11, 0.1, goldMat, [0.58, 1.18, 0]);
  addBox(doorPivot, 1.16, 0.11, 0.1, goldMat, [0.58, -1.18, 0]);
  addBox(doorPivot, 0.11, 2.42, 0.1, goldMat, [0.02, 0, 0]);
  addBox(doorPivot, 0.11, 2.42, 0.1, goldMat, [1.14, 0, 0]);
  addBox(doorPivot, 0.06, 0.56, 0.14, goldMat, [0.96, -0.05, 0.07]);
  addBox(scene, 1.7, 0.14, 0.62, standard(0x3a2d36, { roughness: 0.8 }), [2.42, 0.12, -3.95]);
  // Alarm beacon above the door.
  const alarmMat = glow(0xff2e4a, 3);
  addBox(scene, 0.5, 0.25, 0.3, frameMat, [2.42, 3.36, -4.3]);
  const alarmBulb = addSphere(scene, 0.13, alarmMat, [2.42, 3.22, -4.05]);
  const alarmHalo = addHalo(scene, 0xff2744, 1.0, [2.42, 3.22, -3.95], 0.25, [1, 1, 0.6]);
  const alarmLight = new THREE.PointLight(0xff2b45, 20, 9, 2);
  alarmLight.position.set(2.4, 3.1, -2.8);
  scene.add(alarmLight);

  // Street furniture and foreground shop sign.
  addCylinder(scene, 0.08, 4.7, standard(0x161c29, { metalness: 0.6, roughness: 0.35 }), [-6.2, 2.5, -1.6]);
  addCylinder(scene, 0.05, 1.0, standard(0x161c29, { metalness: 0.6, roughness: 0.35 }), [-5.75, 4.75, -1.6], [0, 0, Math.PI / 2]);
  addSphere(scene, 0.16, glow(0xffdca8, 2.8), [-5.28, 4.56, -1.6]);
  addHalo(scene, 0xffcb86, 0.85, [-5.28, 4.5, -1.6], 0.18);
  const lampLight = new THREE.PointLight(0xffcc8a, 16, 9, 2);
  lampLight.position.set(-5.28, 4.4, -1.3);
  scene.add(lampLight);

  // Getaway car and thief.
  const car = createGetawayCar();
  car.position.set(-12, 0, -0.35);
  scene.add(car);
  const carShadow = addShadowBlob(scene, 0, -0.35, 2.25, 0.46, 0.014, 0.44);
  carShadow.renderOrder = 1;

  const thief = createPerson({
    skin: 0xbf8a6a,
    hair: 0x14161c,
    jacket: 0x1d202b,
    pants: 0x151821,
    shoes: 0xd9d6cf,
    shirt: 0x252a36,
    hairStyle: 'beanie',
  });
  scene.add(thief.group);
  // Bulging canvas duffel over the shoulder.
  const bagMat = standard(0xd9c7a3, { roughness: 0.88 });
  addCapsule(thief.body, 0.19, 0.62, bagMat, [-0.36, 1.13, 0.12], [0, 0, Math.PI / 2]);
  addBox(thief.body, 0.06, 0.38, 0.34, standard(0x7a654b, { roughness: 0.8 }), [-0.52, 1.13, 0.12]);
  addBox(thief.body, 0.06, 0.38, 0.34, standard(0x7a654b, { roughness: 0.8 }), [-0.2, 1.13, 0.12]);
  addBox(thief.body, 0.32, 0.03, 0.02, glow(0xffe8a6, 1.5), [-0.36, 1.18, 0.305]);
  addBox(thief.body, 0.05, 0.72, 0.03, standard(0x9d8768, { roughness: 0.8 }), [0.03, 1.23, 0.165], [0, 0, -0.62]);
  const bagHalo = addHalo(thief.body, 0xffdf9d, 0.26, [-0.36, 1.13, 0.34], 0.12);
  const thiefShadow = addShadowBlob(scene, 2.8, -3.8, 0.46, 0.4, 0.132, 1);

  // Tire smoke and rain.
  const smokePuffs = [];
  const smokeMat = basic(0xc6cedb, { transparent: true, opacity: 0, depthWrite: false });
  for (let index = 0; index < 10; index += 1) {
    const puff = addSphere(scene, 0.3, smokeMat.clone(), [0, 0.2, 0], [1, 0.8, 1]);
    puff.visible = false;
    smokePuffs.push(puff);
  }
  const rain = makeRain(170, { width: 26, height: 12, depth: 14, zCenter: 2.5 });
  scene.add(rain.lines);

  function update({ time = 0, progress = 0, aspect = 16 / 9 } = {}) {
    const t = Math.max(0, Number(time) || 0);
    const p = clamp01(progress);

    const approach = easeOutCubic(seg(p, 0.12, 0.34));
    const depart = easeInCubic(seg(p, 0.73, 0.98));
    const carX = lerp(-12, 0.3, approach) + depart * 25;
    const doorOpen = smoothSeg(p, 0.3, 0.4) * (1 - smoothSeg(p, 0.6, 0.69));
    car.position.x = carX;
    car.position.y = depart > 0 ? Math.sin(t * 26) * 0.022 * depart : Math.sin(t * 2.2) * 0.003;
    car.rotation.z = depart > 0 ? Math.sin(t * 26) * 0.004 : 0;
    car.userData.doorPivot.rotation.x = -doorOpen * 1.08;
    car.userData.interiorLight.intensity = 0.4 + doorOpen * 8;
    car.userData.wheels.forEach((wheel) => {
      wheel.rotation.z = -(carX + 12) / 0.37;
    });
    car.userData.tailMat.emissiveIntensity = 2.4 + depart * 2.4;
    carShadow.position.x = carX;
    carShadow.scale.set(2.25, 1, 2.25 * 0.44);
    carShadow.material.opacity = 0.46 * (1 - Math.min(0.65, depart));

    // Door and alarm.
    const storeOpen = smoothSeg(p, 0.025, 0.12) * (1 - smoothSeg(p, 0.55, 0.66) * 0.65);
    doorPivot.rotation.y = storeOpen * 1.2;
    const alarm = pulse(t, 9.5, 0.4);
    alarmMat.emissiveIntensity = 2.2 + alarm * 2.2;
    alarmLight.intensity = 14 + alarm * 26;
    alarmHalo.material.opacity = 0.18 + alarm * 0.2;
    alarmHalo.scale.set(1.0 + alarm * 0.22, 0.72 + alarm * 0.16, 1);

    // Thief: burst out of the store, sprint, dive into the car.
    const runStart = 0.075;
    const runEnd = 0.46;
    const enterStart = 0.46;
    const enterEnd = 0.6;
    const visible = p >= runStart && p < enterEnd;
    thief.group.visible = visible;
    thiefShadow.visible = visible;
    let tx = 2.42;
    let ty = 0.14;
    let tz = -4.15;
    let yaw = 0;
    let running = false;
    let enterT = 0;
    if (p >= runStart && p < runEnd) {
      running = true;
      const runT = seg(p, runStart, runEnd);
      // Run out, swing around the nose of the car and cross the road in front of it.
      const pathAt = (value) => {
        const local = clamp01(value);
        const turn = 0.4;
        if (local < turn) {
          const a = smooth(local / turn);
          return { x: lerp(2.42, 3.05, a), z: lerp(-4.15, 1.42, a) };
        }
        const b = smooth((local - turn) / (1 - turn));
        return { x: lerp(3.05, 0.28, b), z: 1.42 + Math.sin(b * Math.PI) * 0.14 };
      };
      const point = pathAt(runT);
      const next = pathAt(Math.min(1, runT + 0.03));
      tx = point.x;
      tz = point.z;
      ty = tz < -2.2 ? 0.14 : 0.0;
      const dx = next.x - point.x;
      const dz = next.z - point.z;
      yaw = dx === 0 && dz === 0 ? -Math.PI / 2 : Math.atan2(dx, dz);
      const phase = runT * Math.PI * 11;
      poseWalk(thief, phase, 0.88, true);
      thief.body.rotation.x = 0.28;
      setArm(thief, 'left', { forward: 0.95, out: 0.1 });
      setArm(thief, 'right', { forward: Math.sin(phase) * 0.75 });
      thief.head.rotation.y = Math.sin(phase) * 0.05;
    } else if (p >= enterStart && p < enterEnd) {
      enterT = smooth(seg(p, enterStart, enterEnd));
      tx = lerp(0.28, carX - 0.1, enterT);
      tz = lerp(1.42, 0.62, enterT);
      ty = lerp(0.0, 0.38, enterT);
      yaw = lerp(-Math.PI / 2, Math.PI * 0.92, enterT);
      poseWalk(thief, enterT * Math.PI * 2.5, 0.55, false);
      thief.body.rotation.x = enterT * 0.55;
      setArm(thief, 'left', { forward: 1.15 * enterT });
      setArm(thief, 'right', { forward: 1.0 * enterT });
    } else if (visible) {
      poseIdle(thief, t, 0.5);
    }
    thief.group.position.set(tx, ty, tz);
    thief.group.rotation.y = yaw;
    thiefShadow.position.set(tx, ty < 0.05 ? 0.132 : 0.014, tz);
    thiefShadow.material.opacity = 0.4 * (1 - smoothSeg(p, 0.53, 0.6));
    bagHalo.material.opacity = 0.08 + 0.06 * pulse(t, 2.5, 0.2);

    // Tire smoke trail as the car launches.
    for (let index = 0; index < smokePuffs.length; index += 1) {
      const puff = smokePuffs[index];
      if (depart <= 0.01) {
        puff.visible = false;
        continue;
      }
      const age = (t * 1.8 + index * 0.17) % 1;
      const speedOut = (depart - age * 0.35 + 1) % 1;
      const px = carX - 1.4 - speedOut * 3.8;
      puff.visible = depart > 0.05;
      puff.position.set(px, 0.22 + age * 0.75, -0.35 + Math.sin(index * 2.3) * 0.5);
      const radius = 0.22 + age * 0.72;
      puff.scale.set(radius, radius * 0.75, radius);
      puff.material.opacity = Math.max(0, (1 - age) * 0.17 * Math.min(1, depart * 2));
    }

    // Slow sparkle rotation inside the display windows.
    for (const windowGroup of [leftWindow, rightWindow]) {
      for (let index = 0; index < windowGroup.userData.halos.length; index += 1) {
        const halo = windowGroup.userData.halos[index];
        halo.material.opacity = 0.16 + 0.1 * pulse(t, 2.1 + index * 0.3, index * 1.7);
      }
    }

    rain.update(t);
    frameCamera(camera, {
      aspect,
      base: [0.45 - (p - 0.5) * 1.15, 3.15 + (p - 0.5) * 0.14, 13.3],
      target: [0.35 - (p - 0.5) * 0.5, 2.05, -0.8],
      zoom: Math.sin(p * Math.PI) * -0.02,
    });
  }

  update({ time: 0, progress: 0, aspect: 16 / 9 });
  return { scene, camera, update, kind: '3d' };
}
