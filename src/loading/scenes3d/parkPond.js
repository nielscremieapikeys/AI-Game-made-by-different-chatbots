import * as THREE from 'three';
import {
  addBox,
  addCone,
  addCylinder,
  addHalo,
  addPlane,
  addRoundedBox,
  addShadowBlob,
  addSky,
  addSphere,
  addTaper,
  addTorus,
  basic,
  clamp01,
  createPerson,
  frameCamera,
  glow,
  lerp,
  poseIdle,
  pulse,
  seg,
  setArm,
  smoothSeg,
  smooth,
  standard,
  TAU,
  seeded,
} from './kit.js';

function createTree({ height = 5.2, seed = 1 }) {
  const group = new THREE.Group();
  const trunkMat = standard(0x5b4030, { roughness: 0.92 });
  const leafDark = standard(0x2f6b3c, { roughness: 0.88 });
  const leafMid = standard(0x43854b, { roughness: 0.86 });
  const leafLight = standard(0x6ba354, { roughness: 0.84 });
  addTaper(group, 0.2, 0.34, height * 0.58, 8, trunkMat, [0, height * 0.29, 0]);
  const crown = new THREE.Group();
  crown.position.set(0, height * 0.62, 0);
  group.add(crown);
  const blobs = [
    [0, 0.55, 0, 1.3, leafMid],
    [-0.9, 0.15, 0.15, 1.0, leafDark],
    [0.95, 0.2, -0.1, 1.05, leafMid],
    [-0.25, 1.15, -0.25, 0.95, leafLight],
    [0.45, 0.9, 0.42, 0.85, leafLight],
    [-0.6, 0.65, -0.55, 0.8, leafMid],
  ];
  for (let index = 0; index < blobs.length; index += 1) {
    const [x, y, z, radius, material] = blobs[index];
    addSphere(crown, radius, material, [x + (seeded(seed + index) - 0.5) * 0.25, y, z + (seeded(seed + index + 9) - 0.5) * 0.25], [1.05, 0.88, 1]);
  }
  // Hanging willow-like strands near the pond.
  for (let index = 0; index < 5; index += 1) {
    const angle = (index / 5) * TAU + seed;
    addCylinder(crown, 0.055, 0.9 + seeded(seed + index + 21) * 0.5, leafDark, [Math.cos(angle) * 1.15, -0.25, Math.sin(angle) * 1.15], [Math.sin(angle) * 0.28, 0, Math.cos(angle) * 0.28]);
  }
  group.userData = { crown, phase: seed * 0.7 };
  return group;
}

function createDuck({ bodyColor, headColor, scale = 1, duckling = false }) {
  const duck = new THREE.Group();
  const bodyMat = standard(bodyColor, { roughness: 0.82 });
  const headMat = standard(headColor, { roughness: 0.8 });
  const beakMat = standard(0xe58a39, { roughness: 0.6 });
  const eyeMat = standard(0x15100e, { roughness: 0.35 });
  addSphere(duck, 0.34, bodyMat, [0, 0.16, -0.02], [0.92, 0.7, 1.3]);
  addSphere(duck, 0.27, bodyMat, [0, 0.2, 0.22], [0.88, 0.76, 0.95]);
  addSphere(duck, 0.2, bodyMat, [-0.26, 0.18, -0.04], [0.32, 0.65, 1.0]);
  addSphere(duck, 0.2, bodyMat, [0.26, 0.18, -0.04], [0.32, 0.65, 1.0]);
  addCone(duck, 0.13, 0.34, bodyMat, [0, 0.27, -0.42], [-1.2, 0, 0]);
  const head = new THREE.Group();
  head.position.set(0, 0.24, 0.3);
  duck.add(head);
  addCapsuleNeck(head, headMat);
  addSphere(head, 0.135, headMat, [0, 0.36, 0.08], [0.95, 1, 1.05]);
  addCone(head, 0.068, 0.21, beakMat, [0, 0.33, 0.27], [Math.PI / 2, 0, 0]);
  addSphere(head, 0.026, eyeMat, [-0.07, 0.4, 0.15]);
  addSphere(head, 0.026, eyeMat, [0.07, 0.4, 0.15]);
  if (!duckling) {
    addCylinder(head, 0.012, 0.22, headMat, [0, 0.2, 0.02], [0.95, 0, 0]);
  }
  duck.scale.setScalar(scale);
  duck.userData = { head, duckling };
  return duck;
}

function addCapsuleNeck(parent, material) {
  // Small helper kept local so a duck neck always follows the head group.
  const geometry = new THREE.CylinderGeometry(0.07, 0.095, 0.3, 10);
  const mesh = new THREE.Mesh(geometry, material);
  mesh.position.set(0, 0.17, 0.02);
  mesh.rotation.x = 0.28;
  parent.add(mesh);
  return mesh;
}

function createBench() {
  const bench = new THREE.Group();
  const wood = standard(0xa8673c, { roughness: 0.78 });
  const woodDark = standard(0x7c4b2e, { roughness: 0.82 });
  const metal = standard(0x273b37, { metalness: 0.55, roughness: 0.45 });
  for (let index = 0; index < 3; index += 1) {
    addRoundedBox(bench, 2.5, 0.075, 0.17, 0.03, wood, [0, 0.57, -0.2 + index * 0.19]);
  }
  for (let index = 0; index < 3; index += 1) {
    addRoundedBox(bench, 2.5, 0.17, 0.075, 0.03, woodDark, [0, 0.84 + index * 0.2, -0.34 - index * 0.03], [-0.12, 0, 0]);
  }
  for (const x of [-1.0, 1.0]) {
    addBox(bench, 0.09, 0.6, 0.09, metal, [x, 0.3, 0.22], [0.22, 0, 0]);
    addBox(bench, 0.09, 0.6, 0.09, metal, [x, 0.3, -0.28], [-0.18, 0, 0]);
    addBox(bench, 0.09, 1.02, 0.09, metal, [x, 0.79, -0.36], [-0.12, 0, 0]);
    addBox(bench, 0.09, 0.08, 0.72, metal, [x, 0.8, -0.03]);
    addBox(bench, 0.08, 0.5, 0.08, metal, [x, 0.5, 0.3]);
  }
  addBox(bench, 2.3, 0.07, 0.07, metal, [0, 0.22, 0.16]);
  addBox(bench, 2.3, 0.07, 0.07, metal, [0, 0.22, -0.3]);
  return bench;
}

function addFlowerBed(scene, x, z, seed = 1) {
  const bed = new THREE.Group();
  bed.position.set(x, 0.04, z);
  scene.add(bed);
  const leaf = standard(0x3d7b3f, { roughness: 0.88 });
  const leafLight = standard(0x5a9550, { roughness: 0.86 });
  const colors = [0xf2a7c2, 0xffe18a, 0xf28c6e, 0xe8d7ef];
  for (let index = 0; index < 7; index += 1) {
    const a = seeded(seed + index) * TAU;
    const r = seeded(seed + index + 17) * 1.15;
    addSphere(bed, 0.34 + seeded(seed + index + 3) * 0.16, index % 2 ? leaf : leafLight, [Math.cos(a) * r, 0.22, Math.sin(a) * r], [1.1, 0.72, 1]);
    if (index < 5) {
      addSphere(bed, 0.095, standard(colors[index % colors.length], { roughness: 0.72 }), [Math.cos(a + 0.4) * r * 0.8, 0.52, Math.sin(a + 0.4) * r * 0.8]);
    }
  }
}

export function createParkPond() {
  const scene = new THREE.Scene();
  scene.fog = new THREE.FogExp2(0xc9dcc8, 0.008);
  addSky(scene, { top: 0x2f7fca, horizon: 0x9fd9f2, bottom: 0x3b4d33 });

  const camera = new THREE.PerspectiveCamera(36, 16 / 9, 0.1, 150);
  const hemi = new THREE.HemisphereLight(0xc4e5ff, 0x4f5c34, 1.75);
  scene.add(hemi);
  const sun = new THREE.DirectionalLight(0xffe1ac, 2.9);
  sun.position.set(9, 10, 5);
  scene.add(sun);
  const fill = new THREE.DirectionalLight(0x9ac4ff, 0.8);
  fill.position.set(-7, 5, 7);
  scene.add(fill);

  // Golden sun and soft clouds.
  addSphere(scene, 2.1, glow(0xfff0c7, 2.8), [9.5, 8.6, -38]);
  addHalo(scene, 0xffd79a, 6.2, [9.5, 8.6, -38], 0.16);
  const cloudMat = basic(0xffead7, { transparent: true, opacity: 0.72, depthWrite: false });
  const cloudSpecs = [[-13, 12, -32, 4.8], [-5, 14.5, -36, 3.5], [4.5, 11.5, -34, 4.2], [13.5, 13.5, -31, 5.2], [0, 16.5, -38, 3.1]];
  for (const [x, y, z, scale] of cloudSpecs) {
    const cloud = new THREE.Group();
    cloud.position.set(x, y, z);
    scene.add(cloud);
    addSphere(cloud, 0.9, cloudMat, [0, 0, 0], [scale * 0.8, 0.8, 0.6]);
    addSphere(cloud, 0.8, cloudMat, [-scale * 0.45, 0.1, 0], [scale * 0.55, 0.7, 0.5]);
    addSphere(cloud, 0.8, cloudMat, [scale * 0.42, -0.05, 0], [scale * 0.58, 0.65, 0.5]);
  }

  // Far wooded hills hide the horizon behind the park.
  const hillMat = standard(0x3b6746, { roughness: 0.95 });
  addSphere(scene, 7, hillMat, [-12, -1.5, -19], [2.1, 0.55, 0.6]);
  addSphere(scene, 8, hillMat, [3, -2.0, -22], [2.4, 0.55, 0.6]);
  addSphere(scene, 7, standard(0x47724d, { roughness: 0.95 }), [14, -1.8, -20], [2.0, 0.5, 0.6]);

  // Lawn and park path.
  const grassMat = standard(0x578f4a, { roughness: 0.95 });
  addBox(scene, 80, 0.4, 44, grassMat, [0, -0.2, -2]);
  // Sunlit grass patches.
  const grassLight = standard(0x6ba557, { roughness: 0.95 });
  for (let index = 0; index < 12; index += 1) {
    const x = -7 + seeded(index + 4) * 14;
    const z = 1.8 + seeded(index + 19) * 6;
    const patch = addSphere(scene, 0.8 + seeded(index + 7) * 0.8, grassLight, [x, 0.01, z], [1.6, 0.035, 1.1]);
    patch.renderOrder = 0;
  }
  const pathMat = standard(0xc9b790, { roughness: 0.94 });
  for (let index = 0; index < 12; index += 1) {
    const t = index / 11;
    const x = lerp(-6.4, 3.8, t) + Math.sin(t * Math.PI) * 0.5;
    const z = lerp(7.3, 4.9, t) + Math.sin(t * Math.PI) * 0.8;
    addCylinder(scene, 0.56, 0.035, pathMat, [x, 0.022, z], [0, index * 0.7, 0], [1.25, 1, 0.95]);
  }

  // Oval pond with a rim of stones, reeds, lily pads and glints.
  const waterMat = standard(0x3a95a3, { metalness: 0.5, roughness: 0.12, transparent: true, opacity: 0.92 });
  const pond = addCylinder(scene, 1, 0.05, waterMat, [1.0, 0.025, 0.9], [0, 0, 0], [4.55, 1, 3.05]);
  const pondRim = addTorus(scene, 1, 0.035, standard(0x7b7b68, { roughness: 0.9 }), [1.0, 0.045, 0.9], [Math.PI / 2, 0, 0]);
  pondRim.scale.set(4.55, 3.05, 1);

  const bankStone = standard(0x9c9884, { roughness: 0.92 });
  for (let index = 0; index < 16; index += 1) {
    const angle = (index / 16) * TAU + 0.2;
    const x = 1.0 + Math.cos(angle) * 4.55;
    const z = 0.9 + Math.sin(angle) * 3.05;
    addSphere(scene, 0.3 + seeded(index + 3) * 0.22, bankStone, [x, 0.1, z], [1.2, 0.45, 0.9]);
  }
  // Reeds and cattails at the edges.
  const reedMat = standard(0x4c7a40, { roughness: 0.85 });
  const cattailMat = standard(0x6b4229, { roughness: 0.85 });
  const reedClusters = [[-2.9, -1.3], [4.9, 2.4], [5.2, -0.4], [-0.2, 3.65], [2.9, -1.9]];
  for (let cluster = 0; cluster < reedClusters.length; cluster += 1) {
    const [cx, cz] = reedClusters[cluster];
    for (let index = 0; index < 5; index += 1) {
      const height = 0.95 + seeded(cluster * 9 + index) * 0.9;
      const px = cx + (seeded(cluster + index * 3) - 0.5) * 0.7;
      const pz = cz + (seeded(cluster + index * 7) - 0.5) * 0.5;
      addCylinder(scene, 0.025, height, reedMat, [px, height / 2, pz], [(seeded(index) - 0.5) * 0.14, 0, (seeded(cluster + index) - 0.5) * 0.18]);
      if (index % 2 === 0) {
        addCylinder(scene, 0.055, 0.26, cattailMat, [px, height * 0.82, pz]);
      }
    }
  }
  // Lily pads and lotus blossoms.
  const padMat = standard(0x3b7c47, { roughness: 0.72 });
  const lotusMat = standard(0xf5a6c4, { roughness: 0.65 });
  const padSpots = [[-1.2, 1.5], [-0.4, 0.2], [2.6, -0.6], [3.9, 1.1], [-1.9, -0.2], [1.9, 3.3]];
  for (let index = 0; index < padSpots.length; index += 1) {
    const [x, z] = padSpots[index];
    addCylinder(scene, 0.3, 0.025, padMat, [x, 0.062, z], [0, index, 0], [1, 1, 0.82]);
    if (index % 3 === 0) {
      addSphere(scene, 0.085, lotusMat, [x + 0.06, 0.12, z], [1, 0.8, 1]);
      addCylinder(scene, 0.035, 0.09, standard(0xfff3d5, { roughness: 0.9 }), [x + 0.06, 0.16, z]);
    }
  }
  // Water glints.
  const glintMat = basic(0xfff4d3, { transparent: true, opacity: 0.32, depthWrite: false });
  const glints = [];
  for (let index = 0; index < 8; index += 1) {
    const baseX = -2.2 + index * 0.72;
    const glint = addBox(scene, 0.42 + seeded(index + 4) * 0.35, 0.008, 0.035, glintMat.clone(), [baseX, 0.062, 0.1 + (index % 3) * 1.1]);
    glints.push({ mesh: glint, phase: index * 1.3, baseX });
  }

  // Trees around the park and a bench on the right bank.
  const treeSpots = [
    [-7.4, -2.6, 5.6, 1], [-2.5, -4.4, 5.9, 2], [3.9, -4.2, 5.3, 3],
    [7.9, -2.2, 6.1, 4], [9.0, 1.2, 5.0, 5], [-9.2, 0.7, 5.2, 6],
  ];
  const trees = [];
  for (const [x, z, height, seed] of treeSpots) {
    const tree = createTree({ height, seed });
    tree.position.set(x, 0.0, z);
    scene.add(tree);
    trees.push(tree);
  }
  const bench = createBench();
  bench.position.set(4.6, 0.02, 4.4);
  bench.rotation.y = -0.5;
  scene.add(bench);
  addShadowBlob(bench, 4.6, 4.4, 1.5, 0.26, 0.03, 0.5).rotation.y = -0.5;
  addFlowerBed(scene, -6.7, 4.6, 11);
  addFlowerBed(scene, 6.9, 4.9, 23);
  addFlowerBed(scene, -6.9, 2.0, 31);

  // Park lamp.
  const lamp = new THREE.Group();
  lamp.position.set(-5.9, 0.02, 0.4);
  scene.add(lamp);
  const lampMetal = standard(0x263b33, { metalness: 0.55, roughness: 0.45 });
  addCylinder(lamp, 0.07, 3.6, lampMetal, [0, 1.8, 0]);
  addTaper(lamp, 0.16, 0.26, 0.3, 8, lampMetal, [0, 3.7, 0]);
  addSphere(lamp, 0.2, glow(0xffe6b2, 2.6), [0, 3.95, 0], [0.85, 1.1, 0.85]);
  addHalo(lamp, 0xffd795, 0.8, [0, 3.95, 0], 0.14);
  addCone(lamp, 0.3, 0.22, lampMetal, [0, 4.25, 0]);

  // Elderly couple on the left bank, facing the pond.
  const man = createPerson({
    skin: 0xd8a685,
    hair: 0xdedbd4,
    jacket: 0x7d9996,
    pants: 0x514b47,
    shoes: 0x4a3d35,
    shirt: 0xf2ead8,
    fold: 0.1,
    build: 1.04,
  });
  man.group.scale.setScalar(0.94);
  man.group.position.set(-4.25, 0.02, 0.78);
  man.group.rotation.y = 1.32;
  scene.add(man.group);
  const woman = createPerson({
    skin: 0xd9aa89,
    hair: 0xe3e0da,
    jacket: 0xc6a37f,
    pants: 0x6f5f6a,
    shoes: 0x59483f,
    shirt: 0xf6eddc,
    hairStyle: 'bun',
    fold: 0.12,
    build: 0.92,
  });
  woman.group.scale.setScalar(0.88);
  woman.group.position.set(-3.95, 0.02, 1.72);
  woman.group.rotation.y = 1.48;
  scene.add(woman.group);
  // Woman's bread bag on her left hip.
  addRoundedBox(woman.body, 0.22, 0.3, 0.14, 0.05, standard(0xdcc8a2, { roughness: 0.92 }), [-0.27, 0.96, 0.1]);
  addBox(woman.body, 0.045, 0.24, 0.04, standard(0x9a8161, { roughness: 0.85 }), [-0.27, 1.18, 0.1]);
  const manShadow = addShadowBlob(scene, -4.25, 0.78, 0.42, 0.3, 0.035, 1);
  const womanShadow = addShadowBlob(scene, -3.95, 1.72, 0.38, 0.3, 0.035, 1);

  // Ducks and ducklings with ripples.
  const duckSpecs = [
    { x: 0.35, z: 2.05, body: 0xf2efe4, head: 0xf2efe4, scale: 1.0, phase: 0.2, yaw: -1.6 },
    { x: 1.25, z: 2.65, body: 0xe9e3d2, head: 0x2f7c58, scale: 1.05, phase: 1.7, yaw: -1.5 },
    { x: 2.35, z: 1.75, body: 0xf4f0e6, head: 0xf4f0e6, scale: 0.96, phase: 3.1, yaw: -1.8 },
    { x: 3.15, z: 2.6, body: 0xb98a5e, head: 0x7a5a3a, scale: 1.0, phase: 4.2, yaw: -1.4 },
    { x: 0.95, z: 0.85, body: 0xece8dc, head: 0xece8dc, scale: 0.92, phase: 5.0, yaw: -1.7 },
  ];
  const ducks = [];
  for (let index = 0; index < duckSpecs.length; index += 1) {
    const spec = duckSpecs[index];
    const duck = createDuck({ bodyColor: spec.body, headColor: spec.head, scale: spec.scale });
    duck.position.set(spec.x, 0.05, spec.z);
    duck.rotation.y = spec.yaw;
    scene.add(duck);
    const rippleMat = basic(0xd9f4f0, { transparent: true, opacity: 0.32, depthWrite: false });
    const ripple = addTorus(scene, 0.5, 0.014, rippleMat, [spec.x, 0.072, spec.z], [Math.PI / 2, 0, 0]);
    ducks.push({ duck, ripple, spec, index });
  }
  const ducklingSpecs = [[1.7, 2.35, 0.1], [2.0, 2.12, 2.0], [0.58, 1.68, 3.7]];
  for (let index = 0; index < ducklingSpecs.length; index += 1) {
    const [x, z, phase] = ducklingSpecs[index];
    const duckling = createDuck({ bodyColor: 0xf3d572, headColor: 0xf3d572, scale: 0.52, duckling: true });
    duckling.position.set(x, 0.05, z);
    duckling.rotation.y = -1.65;
    scene.add(duckling);
    const rippleMat = basic(0xe3f6ee, { transparent: true, opacity: 0.25, depthWrite: false });
    const ripple = addTorus(scene, 0.28, 0.01, rippleMat, [x, 0.072, z], [Math.PI / 2, 0, 0]);
    ducks.push({ duck: duckling, ripple, spec: { x, z, phase, yaw: -1.65, drift: 0.08 }, index: index + 10 });
  }

  // Breadcrumbs tossed by both people in continuous cycles.
  const crumbMat = standard(0xd8b06e, { roughness: 0.95 });
  const crumbs = [];
  const throwers = [
    { x: -3.96, y: 1.55, z: 1.12 },
    { x: -3.52, y: 1.42, z: 1.92 },
  ];
  for (let index = 0; index < 14; index += 1) {
    const mesh = addSphere(scene, 0.055, crumbMat, [0, -5, 0], [1, 0.8, 1]);
    crumbs.push({
      mesh,
      thrower: index % 2,
      offset: ((index % 7) / 7) * 0.68,
      tx: 0.1 + seeded(index + 4) * 2.7,
      tz: 1.25 + seeded(index + 17) * 1.55,
      phase: seeded(index + 29) * TAU,
    });
  }

  function poseThrower(rig, t, offset, scale) {
    poseIdle(rig, t, offset, 0.65);
    rig.body.rotation.x = 0.12;
    const cycle = ((t * 0.55 + offset) % 1 + 1) % 1;
    const swing = Math.sin(cycle * TAU);
    setArm(rig, 'right', {
      forward: 1.05 + swing * 0.72,
      out: 0.1 + Math.max(0, swing) * 0.12,
      bend: 0.12,
    });
    setArm(rig, 'left', { forward: 0.55, bend: 0.28, out: 0.12 });
    rig.head.rotation.y = 0.08;
    rig.head.rotation.x = 0.12 + Math.max(0, swing) * 0.06;
    rig.legL.rotation.x = 0;
    rig.legR.rotation.x = 0;
    rig.group.scale.setScalar(scale);
  }

  function update({ time = 0, progress = 0, aspect = 16 / 9 } = {}) {
    const t = Math.max(0, Number(time) || 0);
    const p = clamp01(progress);

    poseThrower(man, t, 0, 0.94);
    poseThrower(woman, t, 0.36, 0.88);

    // Breadcrumb arc from hands to the ducks; floating when it lands.
    for (const crumb of crumbs) {
      const start = throwers[crumb.thrower];
      const cycleTime = ((t * 0.55 - 0.25 + crumb.offset) % 1 + 1) % 1;
      const flight = cycleTime / 0.58;
      if (flight < 1) {
        const f = clamp01(flight);
        const arc = Math.sin(f * Math.PI) * 1.18;
        crumb.mesh.position.set(
          lerp(start.x, crumb.tx, f),
          lerp(start.y, 0.11, f) + arc,
          lerp(start.z, crumb.tz, f) + Math.sin(f * Math.PI) * 0.25,
        );
        crumb.mesh.rotation.x = t * 5 + crumb.phase;
        crumb.mesh.scale.setScalar(0.055 * (0.9 + 0.15 * Math.sin(f * Math.PI)));
      } else {
        const bob = Math.sin(t * 2.2 + crumb.phase) * 0.012;
        crumb.mesh.position.set(crumb.tx + Math.sin(t * 0.5 + crumb.phase) * 0.05, 0.09 + bob, crumb.tz);
        crumb.mesh.rotation.x = 0.4;
        crumb.mesh.scale.setScalar(0.052);
      }
    }

    // Ducks paddle in slow circles and dip their heads toward the bread.
    for (const item of ducks) {
      const { duck, ripple, spec, index } = item;
      const drift = spec.drift ?? 0.2;
      const x = spec.x + Math.sin(t * 0.34 + spec.phase) * drift;
      const z = spec.z + Math.cos(t * 0.28 + spec.phase * 1.3) * drift * 0.8;
      const bob = Math.sin(t * 1.7 + spec.phase) * 0.022;
      duck.position.set(x, 0.05 + bob, z);
      const dipCycle = Math.max(0, Math.sin(t * 0.85 + spec.phase * 1.7));
      const dip = smoothSeg(dipCycle, 0.55, 0.98);
      duck.rotation.y = spec.yaw + Math.sin(t * 0.42 + spec.phase) * 0.32;
      duck.rotation.x = dip * 0.34;
      duck.userData.head.rotation.x = dip * 0.62;
      // Ripple ring expands and fades around each bird.
      const rippleAge = ((t * 0.48 + spec.phase) % 1 + 1) % 1;
      ripple.position.set(x, 0.072, z);
      const ringScale = 0.55 + rippleAge * 0.85;
      ripple.scale.set(ringScale, ringScale, 1);
      ripple.material.opacity = (1 - rippleAge) * 0.34;
    }

    // Water glints drift and shimmer.
    for (const glint of glints) {
      glint.mesh.position.x = glint.baseX + Math.sin(t * 0.45 + glint.phase) * 0.2;
      glint.mesh.material.opacity = 0.16 + 0.16 * pulse(t, 1.4, glint.phase);
    }

    // Tree crowns sway in the afternoon breeze.
    for (const tree of trees) {
      const { crown, phase } = tree.userData;
      crown.rotation.z = Math.sin(t * 0.55 + phase) * 0.025;
      crown.rotation.x = Math.cos(t * 0.43 + phase) * 0.018;
    }

    frameCamera(camera, {
      aspect,
      base: [0.45 + (p - 0.5) * 0.9, 3.05 + (p - 0.5) * 0.12, 12.9],
      target: [0.1 + (p - 0.5) * 0.4, 1.42, 1.15],
      zoom: Math.sin(p * Math.PI) * -0.022,
    });
  }

  update({ time: 0, progress: 0, aspect: 16 / 9 });
  return { scene, camera, update, kind: '3d' };
}
