import * as THREE from 'three';
import {
  addBlockText,
  addBox,
  addCone,
  addCylinder,
  addHalo,
  addMesh,
  addRoundedBox,
  addShadowBlob,
  addSphere,
  addTorus,
  basic,
  clamp01,
  createPerson,
  frameCamera,
  glow,
  lerp,
  poseIdle,
  pulse,
  seeded,
  seg,
  setArm,
  smoothSeg,
  smooth,
  standard,
  TAU,
} from './kit.js';

function createReelSymbol(kind, y, themeColor) {
  const group = new THREE.Group();
  group.position.y = y;
  if (kind === '7') {
    const mesh = addBlockText(group, '7', { size: 0.038, color: 0xfff0a6, intensity: 3.4, position: [0, 0, 0.015] });
    mesh.scale.x = 1.15;
  } else if (kind === 'gem') {
    const gem = new THREE.Mesh(new THREE.OctahedronGeometry(0.095, 0), glow(0x7ff0ff, 2.8, { roughness: 0.25, metalness: 0.3 }));
    gem.position.z = 0.01;
    gem.scale.set(0.9, 1.1, 0.55);
    group.add(gem);
    addSphere(group, 0.045, glow(0xffffff, 2.4), [-0.04, 0.055, 0.06]);
  } else if (kind === 'bar') {
    addRoundedBox(group, 0.25, 0.095, 0.06, 0.028, glow(0xffcf5c, 2.6), [0, 0, 0.01]);
    addRoundedBox(group, 0.19, 0.045, 0.06, 0.02, glow(themeColor, 1.9), [0, 0.095, 0.01]);
  } else if (kind === 'bell') {
    addSphere(group, 0.085, glow(0xffe08a, 2.6), [0, 0.005, 0.01], [1, 1.05, 0.6]);
    addCylinder(group, 0.03, 0.045, glow(0xfff3c6, 2.4), [0, -0.08, 0.01]);
    addSphere(group, 0.026, glow(0xfff3c6, 2.2), [0, 0.1, 0.01]);
  } else if (kind === 'cherry') {
    addSphere(group, 0.062, glow(0xff335d, 2.6), [-0.055, -0.02, 0.01]);
    addSphere(group, 0.062, glow(0xff335d, 2.6), [0.065, -0.03, 0.01]);
    addCylinder(group, 0.012, 0.16, glow(0x64d37c, 1.7), [0.02, 0.09, 0.01], [0, 0, 0.5]);
  }
  return group;
}

function createSlotMachine({ name, themeColor, reelKinds, hasLever = true }) {
  const machine = new THREE.Group();
  const frameMat = standard(0x1b1322, { metalness: 0.45, roughness: 0.38 });
  const darkMat = standard(0x09060d, { metalness: 0.3, roughness: 0.45 });
  const trimMat = glow(themeColor, 2.2, { roughness: 0.35 });
  const screenMat = basic(0x07050c);
  const chromeMat = standard(0xcfd3dd, { metalness: 0.85, roughness: 0.2 });
  const glowMaterials = [trimMat];

  addBox(machine, 1.0, 0.12, 0.64, darkMat, [0, 0.06, 0]);
  addRoundedBox(machine, 1.18, 0.95, 0.76, 0.12, frameMat, [0, 0.55, 0]);
  addBox(machine, 0.72, 0.34, 0.05, glow(themeColor, 0.9), [0, 0.56, 0.385]);
  addBox(machine, 0.62, 0.09, 0.1, darkMat, [0, 0.25, 0.4]);
  addBox(machine, 0.68, 0.07, 0.045, chromeMat, [0, 0.13, 0.37]);
  addRoundedBox(machine, 1.28, 1.62, 0.74, 0.14, frameMat, [0, 1.8, 0]);
  addBox(machine, 1.02, 0.82, 0.06, screenMat, [0, 2.05, 0.36]);

  // Reel window bezel: four frame bars leave a dark opening of 0.86 x 0.56.
  addBox(machine, 1.08, 0.23, 0.075, frameMat, [0, 2.5, 0.425]);
  addBox(machine, 1.08, 0.23, 0.075, frameMat, [0, 1.6, 0.425]);
  addBox(machine, 0.11, 0.62, 0.075, frameMat, [-0.485, 2.05, 0.425]);
  addBox(machine, 0.11, 0.62, 0.075, frameMat, [0.485, 2.05, 0.425]);
  addBox(machine, 0.98, 0.028, 0.07, trimMat, [0, 2.36, 0.44]);
  addBox(machine, 0.98, 0.028, 0.07, trimMat, [0, 1.74, 0.44]);
  addBox(machine, 0.05, 1.28, 0.05, trimMat, [-0.63, 1.86, 0.34]);
  addBox(machine, 0.05, 1.28, 0.05, trimMat, [0.63, 1.86, 0.34]);
  addBox(machine, 0.05, 0.72, 0.05, trimMat, [-0.635, 2.12, 0.385]);
  addBox(machine, 0.05, 0.72, 0.05, trimMat, [0.635, 2.12, 0.385]);

  // Three spinning reel drums with four symbol cells each.
  const reelGroups = [];
  const reelX = [-0.29, 0, 0.29];
  for (let reelIndex = 0; reelIndex < 3; reelIndex += 1) {
    const reel = new THREE.Group();
    reel.position.set(reelX[reelIndex], 2.05, 0.4);
    machine.add(reel);
    const kinds = reelKinds[reelIndex];
    for (let cell = -2; cell <= 1; cell += 1) {
      const kind = kinds[(cell + 2) % kinds.length];
      const symbol = createReelSymbol(kind, cell * 0.25, themeColor);
      symbol.position.z = 0.005;
      reel.add(symbol);
    }
    reelGroups.push(reel);
  }

  // Marquee and theme name.
  const marqueeMat = glow(themeColor, 1.8);
  glowMaterials.push(marqueeMat);
  addBox(machine, 1.16, 0.35, 0.1, marqueeMat, [0, 2.8, 0.35]);
  addBlockText(machine, name, { size: 0.025, color: 0xfff8e8, intensity: 2.8, position: [0, 2.8, 0.405] });
  addBox(machine, 1.2, 0.12, 0.78, darkMat, [0, 3.0, 0]);
  const halo = addHalo(machine, themeColor, 0.62, [0, 2.8, 0.52], 0.13, [1.1, 0.75, 0.5]);
  glowMaterials.push(halo.material);

  // Button row and coin tray.
  const buttonColors = [0xff4f6d, 0xffd24d, 0x54e08f, 0x4cc9ff];
  for (let index = 0; index < 4; index += 1) {
    addCylinder(machine, 0.055, 0.045, glow(buttonColors[index], 2.2), [-0.27 + index * 0.18, 1.34, 0.39], [Math.PI / 2, 0, 0]);
  }
  addBox(machine, 0.82, 0.035, 0.05, chromeMat, [0, 1.24, 0.39]);
  addBox(machine, 0.3, 0.05, 0.03, glow(0xffe6a8, 1.8), [0, 0.88, 0.4]);

  // Pull lever on the right side.
  let lever = null;
  if (hasLever) {
    addBox(machine, 0.16, 0.2, 0.22, darkMat, [0.69, 1.9, 0.05]);
    lever = new THREE.Group();
    lever.position.set(0.72, 1.9, 0.05);
    machine.add(lever);
    addCylinder(lever, 0.03, 0.64, chromeMat, [0, 0.32, 0]);
    addSphere(lever, 0.095, glow(0xff3c55, 2.6), [0, 0.68, 0]);
    addHalo(lever, 0xff3c55, 0.18, [0, 0.68, 0], 0.2);
  }

  machine.userData = { reelGroups, glowMaterials, lever, marqueeMat, themeColor };
  return machine;
}

function createJackpotCoins(scene) {
  const count = 64;
  const geometry = new THREE.CylinderGeometry(0.075, 0.075, 0.022, 12);
  const material = standard(0xffd166, { metalness: 0.9, roughness: 0.24, emissive: 0x6f4400, emissiveIntensity: 0.5 });
  const mesh = new THREE.InstancedMesh(geometry, material, count);
  mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  mesh.frustumCulled = false;
  scene.add(mesh);
  const items = [];
  for (let index = 0; index < count; index += 1) {
    items.push({
      x0: 1.15 + (seeded(index + 4) - 0.5) * 1.4,
      y0: 2.65 + seeded(index + 13) * 0.65,
      z0: -0.75 + seeded(index + 23) * 0.7,
      vx: (seeded(index + 31) - 0.5) * 3.2,
      vy: 2.7 + seeded(index + 41) * 2.7,
      vz: 0.3 + seeded(index + 53) * 2.5,
      offset: seeded(index + 61) * 1.0,
      spinX: 2 + seeded(index + 71) * 5,
      spinY: 1 + seeded(index + 79) * 4,
    });
  }
  return { mesh, items };
}

function createConfetti(scene) {
  const count = 86;
  const geometry = new THREE.BoxGeometry(0.095, 0.02, 0.065);
  const material = standard(0xffffff, { roughness: 0.55, metalness: 0.1, emissive: 0x2a1026, emissiveIntensity: 0.35 });
  const mesh = new THREE.InstancedMesh(geometry, material, count);
  mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  mesh.frustumCulled = false;
  const palette = [new THREE.Color(0xff5fc8), new THREE.Color(0xffd35c), new THREE.Color(0x5fe6e0), new THREE.Color(0xb88cff), new THREE.Color(0xff7c6e)];
  const items = [];
  for (let index = 0; index < count; index += 1) {
    mesh.setColorAt(index, palette[index % palette.length]);
    items.push({
      x0: 1.15 + (seeded(index + 101) - 0.5) * 2.6,
      y0: 3.4 + seeded(index + 113) * 2.3,
      z0: -1.2 + seeded(index + 127) * 2.1,
      vx: (seeded(index + 137) - 0.5) * 1.5,
      vz: 0.25 + seeded(index + 139) * 1.1,
      fall: 0.75 + seeded(index + 149) * 0.7,
      offset: seeded(index + 151) * 1.2,
      sway: seeded(index + 157) * TAU,
      spinX: 2 + seeded(index + 163) * 5,
      spinZ: 2 + seeded(index + 173) * 4,
    });
  }
  mesh.instanceColor.needsUpdate = true;
  scene.add(mesh);
  return { mesh, items };
}

export function createCasinoFloor() {
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x100716);
  scene.fog = new THREE.FogExp2(0x160a1d, 0.014);
  const camera = new THREE.PerspectiveCamera(38, 16 / 9, 0.1, 120);

  const hemi = new THREE.HemisphereLight(0xa070c4, 0x24101f, 1.2);
  scene.add(hemi);

  const pinkLight = new THREE.PointLight(0xff59c8, 34, 16, 2);
  pinkLight.position.set(-4.4, 4.7, -1.0);
  scene.add(pinkLight);
  const cyanLight = new THREE.PointLight(0x52dbe6, 30, 16, 2);
  cyanLight.position.set(4.4, 4.7, -1.0);
  scene.add(cyanLight);
  const goldLight = new THREE.PointLight(0xffc65c, 16, 12, 2);
  goldLight.position.set(1.2, 4.1, 0.4);
  scene.add(goldLight);
  const frontFill = new THREE.PointLight(0xffb6d9, 16, 14, 2);
  frontFill.position.set(0, 4.4, 5.5);
  scene.add(frontFill);

  // Floor, carpet runner and geometric carpet motifs.
  const floorMat = standard(0x2a1129, { metalness: 0.25, roughness: 0.5 });
  addBox(scene, 30, 0.2, 24, floorMat, [0, -0.1, 2]);
  const runnerMat = glow(0x4a1c4a, 0.55, { roughness: 0.65 });
  addBox(scene, 2.8, 0.025, 15, runnerMat, [0, 0.012, 1.4]);
  addBox(scene, 0.08, 0.03, 15, glow(0xffc65c, 1.4), [-1.45, 0.015, 1.4]);
  addBox(scene, 0.08, 0.03, 15, glow(0xffc65c, 1.4), [1.45, 0.015, 1.4]);
  const goldCarpet = basic(0xe6ac55, { transparent: true, opacity: 0.35 });
  const pinkCarpet = basic(0xff4fbe, { transparent: true, opacity: 0.22 });
  const tealCarpet = basic(0x45d9de, { transparent: true, opacity: 0.18 });
  for (let index = 0; index < 10; index += 1) {
    const z = -5 + index * 1.75;
    const x = index % 2 === 0 ? 3.9 : -3.9;
    addBox(scene, 2.1, 0.012, 2.1, index % 3 === 0 ? tealCarpet : pinkCarpet, [x, 0.014, z], [0, Math.PI / 4, 0]);
    addTorus(scene, 1.1, 0.045, index % 3 === 0 ? pinkCarpet : goldCarpet, [x, 0.02, z], [Math.PI / 2, 0, 0]);
  }
  for (let index = 0; index < 6; index += 1) {
    addBox(scene, 0.9, 0.014, 0.9, goldCarpet, [-5 + index * 2, 0.016, 5.1], [0, Math.PI / 4, 0]);
  }

  // Walls and dark ceiling.
  const wallMat = standard(0x190c22, { roughness: 0.8 });
  addBox(scene, 24, 6.8, 0.5, wallMat, [0, 3.4, -6.3]);
  addBox(scene, 0.5, 6.8, 22, wallMat, [-8.2, 3.4, 3.5]);
  addBox(scene, 0.5, 6.8, 22, wallMat, [8.2, 3.4, 3.5]);
  addBox(scene, 24, 0.35, 22, standard(0x0c0611, { roughness: 0.9 }), [0, 6.15, 3.0]);

  // Neon wall tubes.
  const pinkNeon = glow(0xff4fc4, 2.7);
  const cyanNeon = glow(0x4fe1e8, 2.5);
  const purpleNeon = glow(0x9d68ff, 2.2);
  const goldNeon = glow(0xffc247, 2.6);
  for (const x of [-6.9, -5.2, 5.2, 6.9]) {
    addBox(scene, 0.07, 5.3, 0.07, x < 0 ? pinkNeon : cyanNeon, [x, 3.0, -6.0]);
  }
  addBox(scene, 14.6, 0.07, 0.07, purpleNeon, [0, 5.85, -6.0]);
  addBox(scene, 13.2, 0.08, 0.08, pinkNeon, [0, 0.26, -6.0]);
  for (const x of [-7.92, 7.92]) {
    for (let index = 0; index < 4; index += 1) {
      addBox(scene, 0.07, 4.8, 0.07, index % 2 ? cyanNeon : pinkNeon, [x, 3.0, -4.0 + index * 3.0]);
    }
  }
  // Side wall neon arches.
  for (const side of [-1, 1]) {
    addTorus(scene, 2.4, 0.05, side < 0 ? purpleNeon : pinkNeon, [side * 7.9, 2.9, 2.4], [0, Math.PI / 2, 0], Math.PI);
  }
  addTorus(scene, 3.75, 0.055, cyanNeon, [0, 4.45, -6.04]);
  addTorus(scene, 3.25, 0.05, pinkNeon, [0, 4.45, -6.03]);

  // Big JACKPOT sign on the back wall.
  addRoundedBox(scene, 6.4, 1.9, 0.24, 0.1, standard(0x120919, { roughness: 0.55 }), [0, 4.4, -5.92]);
  addBox(scene, 5.95, 0.055, 0.08, goldNeon, [0, 5.38, -5.73]);
  addBox(scene, 5.95, 0.055, 0.08, goldNeon, [0, 3.42, -5.73]);
  const jackpotSign = addBlockText(scene, 'JACKPOT', { size: 0.135, color: 0xffd66b, intensity: 2.6, position: [0, 4.4, -5.74] });
  const jackpotMaterial = jackpotSign.material;
  const jackpotHalo = addHalo(scene, 0xffc247, 1.7, [0, 4.4, -5.55], 0.12, [1.9, 1.0, 0.35]);
  // Faceted gem ornaments either side of the sign (no letter-like rings).
  for (const x of [-3.3, 3.3]) {
    const gem = addMesh(scene, new THREE.OctahedronGeometry(0.18, 0), goldNeon, [x, 4.4, -5.7]);
    gem.scale.set(0.8, 1.25, 0.45);
  }

  // Hanging pendant lamps.
  const pendantShade = standard(0x24132e, { metalness: 0.5, roughness: 0.35 });
  for (let row = 0; row < 2; row += 1) {
    for (let col = 0; col < 5; col += 1) {
      const x = -5.6 + col * 2.8;
      const z = -3.6 + row * 4.2;
      const lampY = 4.85 - (col % 2) * 0.2 - row * 0.12;
      const cordLength = 6.1 - lampY;
      addCylinder(scene, 0.018, cordLength, pendantShade, [x, lampY + cordLength / 2, z]);
      addCone(scene, 0.3, 0.26, pendantShade, [x, lampY - 0.1, z], [Math.PI, 0, 0]);
      const color = (col + row) % 3 === 0 ? 0xff6bcf : (col + row) % 3 === 1 ? 0xffd47a : 0x6fe7ee;
      addSphere(scene, 0.11, glow(color, 2.6), [x, lampY - 0.27, z]);
      addHalo(scene, color, 0.36, [x, lampY - 0.27, z], 0.16);
    }
  }

  // Four themed slot machines in a shallow inward-facing arc.
  const machineSpecs = [
    { name: 'LAGOON', themeColor: 0x37d5cf, reels: [['gem', 'bar', 'cherry', 'bell'], ['bar', '7', 'gem', 'bell'], ['bell', 'gem', 'bar', 'cherry']], lever: true },
    { name: 'NEON', themeColor: 0xff5fc8, reels: [['cherry', 'bell', 'gem', 'bar'], ['bell', 'gem', 'bar', '7'], ['bar', 'cherry', 'bell', 'gem']], lever: true },
    { name: 'DIAMOND', themeColor: 0xffc247, reels: [['7', '7', '7', '7'], ['7', '7', '7', '7'], ['7', '7', '7', '7']], lever: true },
    { name: 'LUCKY', themeColor: 0xa26bff, reels: [['bar', 'gem', 'bell', 'cherry'], ['gem', 'bell', 'cherry', 'bar'], ['cherry', 'bar', 'bell', 'gem']], lever: false },
  ];
  const machineX = [-3.7, -1.24, 1.2, 3.68];
  const machineYaw = [0.2, 0.065, -0.065, -0.2];
  const machineZ = -1.0;
  const machines = [];
  for (let index = 0; index < 4; index += 1) {
    const spec = machineSpecs[index];
    const machine = createSlotMachine({
      name: spec.name,
      themeColor: spec.themeColor,
      reelKinds: spec.reels,
      hasLever: spec.lever,
    });
    machine.position.set(machineX[index], 0, machineZ);
    machine.rotation.y = machineYaw[index];
    scene.add(machine);
    machines.push(machine);
  }
  const winnerMachine = machines[2];
  // A small illuminated JACKPOT topper for the winning machine.
  addBox(winnerMachine, 1.28, 0.3, 0.12, standard(0x140a1a, { roughness: 0.5 }), [0, 3.22, 0.1]);
  const topperMesh = addBlockText(winnerMachine, 'JACKPOT', { size: 0.027, color: 0xffd66b, intensity: 0.8, position: [0, 3.22, 0.175] });
  const topperMaterial = topperMesh.material;
  const topperHalo = addHalo(winnerMachine, 0xffc247, 0.68, [0, 3.22, 0.28], 0.06, [1.2, 0.6, 0.45]);

  // Players at the machines. The winner turns to the camera on the jackpot.
  const playerSpecs = [
    { jacket: 0xb54b55, pants: 0x242434, shoes: 0xe8dfd0, hair: 0x2a1c18, hairStyle: 'short', build: 0.98, skin: 0xc68e6e },
    { jacket: 0x3f6fa3, pants: 0x1e2533, shoes: 0xd8d5ca, hair: 0x5a3a24, hairStyle: 'short', build: 0.95, skin: 0xd6a382 },
    { jacket: 0x2e7a70, pants: 0x1d2a32, shoes: 0xf0e9dc, hair: 0x201715, hairStyle: 'short', build: 1.0, skin: 0xc9926f },
    { jacket: 0xc5903e, pants: 0x2a2532, shoes: 0xe2dcd0, hair: 0x33211b, hairStyle: 'short', build: 0.93, skin: 0xa87153 },
  ];
  const players = [];
  for (let index = 0; index < 4; index += 1) {
    const spec = playerSpecs[index];
    const rig = createPerson(spec);
    const yaw = machineYaw[index];
    const normal = new THREE.Vector3(Math.sin(yaw), 0, Math.cos(yaw));
    const px = machineX[index] + normal.x * 1.12;
    const pz = machineZ + normal.z * 1.12;
    rig.group.position.set(px, 0, pz);
    rig.group.rotation.y = yaw + Math.PI + (index < 2 ? -0.12 : 0.12);
    scene.add(rig.group);
    // Blob shadows.
    addShadowBlob(scene, px, pz, 0.42, 0.36, 0.018, 1);
    // A small cup / token bucket for variety.
    if (index === 0) {
      addCylinder(rig.armL, 0.06, 0.13, glow(0xff7c8e, 1.2), [0, -0.7, 0.04]);
    }
    if (index === 1) {
      addCylinder(rig.armL, 0.06, 0.13, glow(0x6fe0e8, 1.2), [0, -0.7, 0.04]);
    }
    players.push({ rig, yaw, baseX: px, baseZ: pz });
  }
  const winner = players[2];

  const coins = createJackpotCoins(scene);
  const confetti = createConfetti(scene);
  const dummy = new THREE.Object3D();
  const coinDummy = new THREE.Object3D();

  // Gold spotlight halo that pops on the win.
  const winHalo = addHalo(scene, 0xffd36b, 2.1, [1.1, 2.4, 0.1], 0, [1.1, 0.85, 0.5]);

  function update({ time = 0, progress = 0, aspect = 16 / 9 } = {}) {
    const t = Math.max(0, Number(time) || 0);
    const p = clamp01(progress);
    const winTime = 0.53 * 9;
    const sinceWin = t - winTime;
    const win = smooth(clamp01(seg(p, 0.53, 0.61)));
    const flash = win > 0 ? win * (0.75 + 0.45 * Math.sin(t * 15)) : 0;

    // Machine reels spin, slow down and settle on their results.
    for (let machineIndex = 0; machineIndex < 4; machineIndex += 1) {
      const machine = machines[machineIndex];
      const isWinner = machineIndex === 2;
      const lockTimes = isWinner ? [0.44, 0.49, 0.54] : [0.38 + machineIndex * 0.006, 0.43 + machineIndex * 0.006, 0.48 + machineIndex * 0.006];
      for (let reelIndex = 0; reelIndex < 3; reelIndex += 1) {
        const reel = machine.userData.reelGroups[reelIndex];
        const lockAt = lockTimes[reelIndex];
        const settled = 1 - smoothSeg(p, lockAt - 0.2, lockAt);
        const phase = t * (10 + machineIndex * 1.1) + reelIndex * 3.17 + machineIndex * 2.3;
        const frac = ((phase % 1) + 1) % 1;
        reel.position.y = 2.05 + settled * frac * 0.25;
        reel.rotation.z = settled * 0.05 * Math.sin(phase * 7);
      }
      const boost = isWinner ? flash * 1.5 : 0.06 * Math.sin(t * 1.6 + machineIndex);
      for (const material of machine.userData.glowMaterials) {
        if (material.emissiveIntensity !== undefined) {
          const base = material === machine.userData.marqueeMat ? 1.8 : material.isMeshBasicMaterial ? 0.13 : 2.2;
          material.emissiveIntensity = base + boost;
        }
      }
      // Machine 3's JACKPOT topper lights up with the win.
      if (isWinner) {
        topperMaterial.emissiveIntensity = 0.8 + win * (2.6 + 0.8 * Math.sin(t * 15));
        topperHalo.material.opacity = 0.05 + win * (0.22 + 0.08 * Math.sin(t * 15));
        const haloPulse = 1 + win * 0.14 * Math.sin(t * 15);
        topperHalo.scale.set(0.816 * haloPulse, 0.408 * haloPulse, 1);
      }
      // Lever pull cycles on lever machines.
      if (machine.userData.lever) {
        const pull = Math.pow(Math.max(0, Math.sin(t * 2.3 + machineIndex * 1.9)), 8);
        machine.userData.lever.rotation.x = pull * 0.95;
      }
    }

    // Players react at their machines; the DIAMOND winner throws both arms up.
    for (let index = 0; index < 4; index += 1) {
      const { rig, yaw, baseX, baseZ } = players[index];
      const isWinner = index === 2;
      poseIdle(rig, t, index * 1.3, 0.55);
      rig.body.rotation.x = 0.07;
      rig.legL.rotation.x = 0;
      rig.legR.rotation.x = 0;
      rig.head.rotation.y = 0;
      rig.head.rotation.x = 0.08;
      if (!isWinner) {
        // Left hand rests on the cabinet, right hand taps buttons or pulls the lever.
        setArm(rig, 'left', { forward: 0.9, out: 0.12, bend: 0.1 });
        if (index === 0) {
          const pull = Math.pow(Math.max(0, Math.sin(t * 2.3 + index * 1.9)), 8);
          setArm(rig, 'right', { forward: 0.65 + pull * 0.85, out: 0.15 + pull * 0.2, raise: pull * 0.3 });
        } else if (index === 1) {
          setArm(rig, 'right', { forward: 1.02 + 0.14 * Math.max(0, Math.sin(t * 4.2)), out: 0.08 });
        } else {
          setArm(rig, 'right', { forward: 0.98 + 0.08 * Math.sin(t * 2.6 + 1.4), out: 0.1 });
        }
        rig.group.position.set(baseX + Math.sin(t * 0.8 + index) * 0.015, 0, baseZ);
        rig.group.rotation.y = yaw + Math.PI + (index < 2 ? -0.12 : 0.12);
      } else {
        // Turn from the reels towards the camera, jump, and raise both arms.
        rig.group.rotation.y = lerp(yaw + Math.PI + 0.12, 0.16, win);
        const hop = win * Math.abs(Math.sin(Math.max(0, sinceWin) * 7.2)) * 0.16;
        rig.group.position.set(baseX - win * 0.06, hop, baseZ + win * 0.16);
        rig.body.rotation.x = 0.07 * (1 - win);
        rig.head.rotation.x = 0.08 * (1 - win);
        rig.head.rotation.y = -0.06 * win;
        if (win < 0.01) {
          setArm(rig, 'left', { forward: 0.9, out: 0.12, bend: 0.1 });
          setArm(rig, 'right', { forward: 1.0 + 0.12 * Math.sin(t * 4.1), out: 0.08 });
        } else {
          const wave = Math.sin(t * 9) * 0.12;
          setArm(rig, 'left', { raise: win * (1 + wave), forward: 0.08, out: 0.06 });
          setArm(rig, 'right', { raise: win * (1 - wave), forward: 0.08, out: 0.06 });
          rig.armL.rotation.x = -0.12 * win;
          rig.armR.rotation.x = -0.12 * win;
        }
      }
    }

    // Back wall jackpot sign blooms and pulses.
    jackpotMaterial.emissiveIntensity = 1.9 + win * (2.4 + 0.7 * Math.sin(t * 14));
    jackpotSign.scale.setScalar(1 + win * 0.035 * Math.sin(t * 14));
    jackpotHalo.material.opacity = 0.09 + win * (0.24 + 0.08 * Math.sin(t * 14));
    jackpotHalo.scale.set(3.99 + win * 0.25, 2.1, 1);
    goldLight.intensity = 14 + win * (48 + 14 * Math.sin(t * 14));
    winHalo.material.opacity = win * (0.1 + 0.05 * Math.sin(t * 14));
    winHalo.scale.set((1.1 + win * 0.25) * 2.1, (0.85 + win * 0.12) * 2.1, 1);

    // Fountain of coins pouring from the winning machine.
    for (let index = 0; index < coins.items.length; index += 1) {
      const coin = coins.items[index];
      const cycle = ((sinceWin * 0.92 + coin.offset) % 1 + 1) % 1;
      const u = cycle / 0.83;
      if (sinceWin <= 0 || win <= 0 || u > 1) {
        coinDummy.position.set(0, -20, 0);
        coinDummy.scale.setScalar(0);
      } else {
        const dt = u * 0.95;
        let y = coin.y0 + coin.vy * dt - 4.9 * dt * dt;
        if (y < 0.07) y = 0.07;
        coinDummy.position.set(coin.x0 + coin.vx * dt, y, coin.z0 + coin.vz * dt);
        coinDummy.rotation.set(dt * coin.spinX, dt * coin.spinY, dt * 0.7);
        const fade = u > 0.9 ? (1 - u) / 0.1 : 1;
        coinDummy.scale.setScalar(fade * win);
      }
      coinDummy.updateMatrix();
      coins.mesh.setMatrixAt(index, coinDummy.matrix);
    }
    coins.mesh.instanceMatrix.needsUpdate = true;

    // Torn-paper confetti drifting down over the whole floor.
    for (let index = 0; index < confetti.items.length; index += 1) {
      const piece = confetti.items[index];
      if (sinceWin <= 0 || win <= 0.02) {
        dummy.position.set(0, -20, 0);
        dummy.scale.setScalar(0);
      } else {
        const life = (((sinceWin * 0.62 + piece.offset) % 1.35) + 1.35) % 1.35;
        const y = piece.y0 - piece.fall * life;
        if (y < 0.06) {
          dummy.position.set(0, -20, 0);
          dummy.scale.setScalar(0);
        } else {
          dummy.position.set(
            piece.x0 + piece.vx * life + Math.sin(life * 3.4 + piece.sway) * 0.26,
            y,
            piece.z0 + piece.vz * life + Math.cos(life * 2.7 + piece.sway) * 0.15,
          );
          dummy.rotation.set(life * piece.spinX + piece.sway, life * 1.3, life * piece.spinZ);
          const fadeIn = smoothSeg(life, 0, 0.18);
          dummy.scale.setScalar(fadeIn * win);
        }
      }
      dummy.updateMatrix();
      confetti.mesh.setMatrixAt(index, dummy.matrix);
    }
    confetti.mesh.instanceMatrix.needsUpdate = true;

    // Subtle neon flicker.
    pinkLight.intensity = 32 + 3 * Math.sin(t * 2.2);
    cyanLight.intensity = 28 + 3 * Math.sin(t * 1.8 + 1);
    frontFill.intensity = 14 + 2 * Math.sin(t * 1.1 + 0.4);

    frameCamera(camera, {
      aspect,
      base: [0.25 + (p - 0.5) * 1.0, 3.25 + (p - 0.5) * 0.12, 13.0],
      target: [0.15 + (p - 0.5) * 0.45, 2.15, -0.75],
      zoom: Math.sin(p * Math.PI) * -0.022,
    });
  }

  update({ time: 0, progress: 0, aspect: 16 / 9 });
  return { scene, camera, update, kind: '3d' };
}
