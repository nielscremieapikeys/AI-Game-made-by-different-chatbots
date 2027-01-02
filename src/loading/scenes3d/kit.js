import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

// Shared unit geometries. Meshes scale these instead of allocating new buffers.
const UNIT_BOX = new THREE.BoxGeometry(1, 1, 1);
const UNIT_SPHERE = new THREE.SphereGeometry(1, 24, 16);
const UNIT_CYLINDER = new THREE.CylinderGeometry(1, 1, 1, 20);
const UNIT_CONE = new THREE.ConeGeometry(1, 1, 20);
const UNIT_CIRCLE = new THREE.CircleGeometry(1, 32).rotateX(-Math.PI / 2);
const UNIT_GLOW = new THREE.PlaneGeometry(2, 2);
const SHARED_GEOMETRIES = new Set([UNIT_BOX, UNIT_SPHERE, UNIT_CYLINDER, UNIT_CONE, UNIT_CIRCLE, UNIT_GLOW]);

export const TAU = Math.PI * 2;

export function clamp01(value) {
  return Math.max(0, Math.min(1, Number.isFinite(value) ? value : 0));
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

export function pulse(time, speed, phase = 0) {
  return 0.5 + 0.5 * Math.sin(time * speed + phase);
}

export function seeded(index) {
  const value = Math.sin(index * 127.1 + 311.7) * 43758.5453;
  return value - Math.floor(value);
}

export function standard(color, options = {}) {
  return new THREE.MeshStandardMaterial({ color, roughness: 0.65, metalness: 0.05, ...options });
}

export function glow(color, intensity = 2, options = {}) {
  return new THREE.MeshStandardMaterial({
    color,
    emissive: color,
    emissiveIntensity: intensity,
    roughness: 0.35,
    metalness: 0.1,
    ...options,
  });
}

export function basic(color, options = {}) {
  return new THREE.MeshBasicMaterial({ color, ...options });
}

export function addMesh(parent, geometry, material, position = [0, 0, 0], rotation = [0, 0, 0]) {
  const mesh = new THREE.Mesh(geometry, material);
  mesh.position.set(position[0], position[1], position[2]);
  mesh.rotation.set(rotation[0], rotation[1], rotation[2]);
  parent.add(mesh);
  return mesh;
}

export function addBox(parent, width, height, depth, material, position = [0, 0, 0], rotation = [0, 0, 0]) {
  const mesh = addMesh(parent, UNIT_BOX, material, position, rotation);
  mesh.scale.set(width, height, depth);
  return mesh;
}

export function addRoundedBox(parent, width, height, depth, radius, material, position = [0, 0, 0], rotation = [0, 0, 0]) {
  const safeRadius = Math.max(0.005, Math.min(radius, Math.min(width, height, depth) * 0.48));
  const geometry = new RoundedBoxGeometry(width, height, depth, 3, safeRadius);
  return addMesh(parent, geometry, material, position, rotation);
}

export function addSphere(parent, radius, material, position = [0, 0, 0], scale = [1, 1, 1]) {
  const mesh = addMesh(parent, UNIT_SPHERE, material, position);
  mesh.scale.set(radius * scale[0], radius * scale[1], radius * scale[2]);
  return mesh;
}

export function addCylinder(parent, radius, height, material, position = [0, 0, 0], rotation = [0, 0, 0], scale = [1, 1, 1]) {
  const mesh = addMesh(parent, UNIT_CYLINDER, material, position, rotation);
  mesh.scale.set(radius * scale[0], height * scale[1], radius * scale[2]);
  return mesh;
}

export function addTaper(parent, radiusTop, radiusBottom, height, radialSegments, material, position = [0, 0, 0], rotation = [0, 0, 0]) {
  const geometry = new THREE.CylinderGeometry(radiusTop, radiusBottom, height, radialSegments);
  return addMesh(parent, geometry, material, position, rotation);
}

export function addCone(parent, radius, height, material, position = [0, 0, 0], rotation = [0, 0, 0], scale = [1, 1, 1]) {
  const mesh = addMesh(parent, UNIT_CONE, material, position, rotation);
  mesh.scale.set(radius * scale[0], height * scale[1], radius * scale[2]);
  return mesh;
}

export function addCapsule(parent, radius, length, material, position = [0, 0, 0], rotation = [0, 0, 0]) {
  const geometry = new THREE.CapsuleGeometry(radius, length, 4, 10);
  return addMesh(parent, geometry, material, position, rotation);
}

export function addTorus(parent, radius, tube, material, position = [0, 0, 0], rotation = [0, 0, 0], arc = Math.PI * 2) {
  const geometry = new THREE.TorusGeometry(radius, tube, 10, 32, arc);
  return addMesh(parent, geometry, material, position, rotation);
}

export function addPlane(parent, width, height, material, position = [0, 0, 0], rotation = [-Math.PI / 2, 0, 0]) {
  const geometry = new THREE.PlaneGeometry(width, height);
  return addMesh(parent, geometry, material, position, rotation);
}

/**
 * Soft camera-facing light glow. A radial-falloff shader on a billboard plane
 * replaces hard-edged translucent spheres, so lamps, neon and sparks bloom
 * softly in 3D without any texture asset.
 */
export function addHalo(parent, color, radius, position = [0, 0, 0], opacity = 0.16, scale = [1, 1, 1]) {
  const material = new THREE.ShaderMaterial({
    uniforms: {
      color: { value: new THREE.Color(color) },
      opacity: { value: opacity },
    },
    vertexShader: /* glsl */ `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      uniform vec3 color;
      uniform float opacity;
      varying vec2 vUv;
      void main() {
        float d = clamp(length(vUv - 0.5) * 2.0, 0.0, 1.0);
        float falloff = pow(1.0 - d, 2.2);
        gl_FragColor = vec4(color, falloff * opacity);
      }
    `,
    transparent: true,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    fog: false,
    side: THREE.DoubleSide,
  });
  // Existing callers animate `.opacity`; route it to the shader uniform.
  Object.defineProperty(material, 'opacity', {
    configurable: true,
    get() { return material.uniforms.opacity.value; },
    set(value) { material.uniforms.opacity.value = value; },
  });
  const mesh = addMesh(parent, UNIT_GLOW, material, position);
  mesh.scale.set(radius * scale[0], radius * scale[1], 1);
  mesh.renderOrder = 6;
  mesh.userData.halo = true;
  return mesh;
}

/** Turn every soft glow toward the scene camera (world-space billboarding). */
export function faceHalos(root, camera) {
  camera.updateMatrixWorld();
  root.traverse((object) => {
    if (object.userData?.halo) object.lookAt(camera.position);
  });
}

export function addShadowBlob(parent, x, z, radius = 0.55, opacity = 0.35, groundY = 0.02, depth = 0.7) {
  const material = new THREE.MeshBasicMaterial({
    color: 0x000000,
    transparent: true,
    opacity,
    depthWrite: false,
  });
  const mesh = addMesh(parent, UNIT_CIRCLE, material, [x, groundY, z]);
  mesh.scale.set(radius, 1, radius * depth);
  mesh.renderOrder = 1;
  return mesh;
}

export function addSky(scene, { top = 0x07131f, horizon = 0x3d625f, bottom = 0x04090f, radius = 85 } = {}) {
  const material = new THREE.ShaderMaterial({
    uniforms: {
      topColor: { value: new THREE.Color(top) },
      horizonColor: { value: new THREE.Color(horizon) },
      bottomColor: { value: new THREE.Color(bottom) },
    },
    vertexShader: /* glsl */ `
      varying vec3 vDirection;
      void main() {
        vDirection = normalize(position);
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      uniform vec3 topColor;
      uniform vec3 horizonColor;
      uniform vec3 bottomColor;
      varying vec3 vDirection;
      void main() {
        float h = vDirection.y;
        vec3 color = h > 0.0
          ? mix(horizonColor, topColor, pow(clamp(h * 1.35, 0.0, 1.0), 0.62))
          : mix(horizonColor, bottomColor, clamp(-h * 3.5, 0.0, 1.0));
        gl_FragColor = vec4(color, 1.0);
      }
    `,
    side: THREE.BackSide,
    depthWrite: false,
    fog: false,
  });
  const mesh = new THREE.Mesh(new THREE.SphereGeometry(radius, 32, 18), material);
  mesh.renderOrder = -10;
  scene.add(mesh);
  return mesh;
}

const GLYPHS = {
  A: ['01110', '10001', '10001', '11111', '10001', '10001', '10001'],
  B: ['11110', '10001', '10001', '11110', '10001', '10001', '11110'],
  C: ['01111', '10000', '10000', '10000', '10000', '10000', '01111'],
  D: ['11110', '10001', '10001', '10001', '10001', '10001', '11110'],
  E: ['11111', '10000', '10000', '11110', '10000', '10000', '11111'],
  F: ['11111', '10000', '10000', '11110', '10000', '10000', '10000'],
  G: ['01111', '10000', '10000', '10011', '10001', '10001', '01111'],
  H: ['10001', '10001', '10001', '11111', '10001', '10001', '10001'],
  I: ['11111', '00100', '00100', '00100', '00100', '00100', '11111'],
  J: ['00111', '00010', '00010', '00010', '00010', '10010', '01100'],
  K: ['10001', '10010', '10100', '11000', '10100', '10010', '10001'],
  L: ['10000', '10000', '10000', '10000', '10000', '10000', '11111'],
  M: ['10001', '11011', '10101', '10101', '10001', '10001', '10001'],
  N: ['10001', '11001', '10101', '10011', '10001', '10001', '10001'],
  O: ['01110', '10001', '10001', '10001', '10001', '10001', '01110'],
  P: ['11110', '10001', '10001', '11110', '10000', '10000', '10000'],
  Q: ['01110', '10001', '10001', '10001', '10101', '10010', '01101'],
  R: ['11110', '10001', '10001', '11110', '10100', '10010', '10001'],
  S: ['01111', '10000', '10000', '01110', '00001', '00001', '11110'],
  T: ['11111', '00100', '00100', '00100', '00100', '00100', '00100'],
  U: ['10001', '10001', '10001', '10001', '10001', '10001', '01110'],
  V: ['10001', '10001', '10001', '10001', '10001', '01010', '00100'],
  W: ['10001', '10001', '10001', '10101', '10101', '10101', '01010'],
  X: ['10001', '10001', '01010', '00100', '01010', '10001', '10001'],
  Y: ['10001', '10001', '01010', '00100', '00100', '00100', '00100'],
  Z: ['11111', '00001', '00010', '00100', '01000', '10000', '11111'],
  7: ['11111', '00001', '00010', '00100', '01000', '01000', '01000'],
};

/**
 * Extruded 3D block-letter sign. Every lit cell is a box in an InstancedMesh,
 * so the sign has real depth and no image or font asset is required.
 */
export function addBlockText(parent, text, {
  size = 0.3,
  material,
  color = 0xfff1c4,
  intensity = 2.4,
  position = [0, 0, 0],
  rotation = [0, 0, 0],
} = {}) {
  const label = String(text).toUpperCase();
  const cells = [];
  const advance = 6;
  let cursor = 0;
  let maxWidth = 0;
  for (const character of label) {
    if (character === ' ') {
      cursor += 3;
      continue;
    }
    const glyph = GLYPHS[character];
    if (!glyph) {
      cursor += advance;
      continue;
    }
    for (let row = 0; row < 7; row += 1) {
      for (let col = 0; col < 5; col += 1) {
        if (glyph[row][col] === '1') cells.push([cursor + col, 3 - row]);
      }
    }
    cursor += advance;
    maxWidth = Math.max(maxWidth, cursor - 1);
  }
  const signMaterial = material ?? glow(color, intensity, { roughness: 0.4, metalness: 0.25 });
  const mesh = new THREE.InstancedMesh(UNIT_BOX, signMaterial, Math.max(1, cells.length));
  const dummy = new THREE.Object3D();
  const offsetX = maxWidth / 2;
  for (let index = 0; index < cells.length; index += 1) {
    const [col, row] = cells[index];
    dummy.position.set((col - offsetX) * size, row * size, 0);
    dummy.scale.set(size * 0.84, size * 0.84, size * 0.6);
    dummy.rotation.set(0, 0, 0);
    dummy.updateMatrix();
    mesh.setMatrixAt(index, dummy.matrix);
  }
  if (cells.length === 0) mesh.setMatrixAt(0, new THREE.Matrix4().makeScale(0, 0, 0));
  mesh.instanceMatrix.needsUpdate = true;
  mesh.position.set(position[0], position[1], position[2]);
  mesh.rotation.set(rotation[0], rotation[1], rotation[2]);
  mesh.userData.width = maxWidth * size;
  parent.add(mesh);
  return mesh;
}

/**
 * Low-poly articulated person built from rounded boxes, capsules and spheres.
 * The model faces +Z with its feet at y=0. Arms and legs pivot at shoulder/hip.
 */
export function createPerson({
  skin = 0xd19a78,
  hair = 0x2b1c18,
  jacket = 0x2f7080,
  pants = 0x1c2633,
  shoes = 0xe9e2d4,
  shirt = 0xf1e8d4,
  hairStyle = 'short',
  fold = 1,
  build = 1,
} = {}) {
  const group = new THREE.Group();
  const body = new THREE.Group();
  body.name = 'person-body';
  group.add(body);
  const skinMat = standard(skin, { roughness: 0.72 });
  const hairMat = standard(hair, { roughness: 0.85 });
  const jacketMat = standard(jacket, { roughness: 0.78 });
  const pantsMat = standard(pants, { roughness: 0.82 });
  const shoeMat = standard(shoes, { roughness: 0.55 });
  const shirtMat = standard(shirt, { roughness: 0.8 });
  const eyeMat = standard(0x17110f, { roughness: 0.35 });

  addRoundedBox(body, 0.46 * build, 0.58, 0.27 * build, 0.11, jacketMat, [0, 1.21, 0]);
  addBox(body, 0.16, 0.38, 0.025, shirtMat, [0, 1.25, 0.135 * build]);
  addRoundedBox(body, 0.4 * build, 0.2, 0.26 * build, 0.08, pantsMat, [0, 0.92, 0]);
  addCylinder(body, 0.062, 0.11, skinMat, [0, 1.57, 0]);

  const head = new THREE.Group();
  head.name = 'person-head';
  head.position.set(0, 1.73, 0);
  body.add(head);
  addSphere(head, 0.165, skinMat, [0, 0, 0], [0.95, 1.05, 0.98]);
  addSphere(head, 0.025, eyeMat, [-0.058, 0.02, 0.148], [1, 1.2, 0.7]);
  addSphere(head, 0.025, eyeMat, [0.058, 0.02, 0.148], [1, 1.2, 0.7]);
  addSphere(head, 0.028, skinMat, [0, -0.02, 0.162], [0.8, 0.9, 1.2]);
  addSphere(head, 0.038, skinMat, [-0.16, -0.005, 0], [0.5, 1, 0.8]);
  addSphere(head, 0.038, skinMat, [0.16, -0.005, 0], [0.5, 1, 0.8]);
  const mouth = addBox(head, 0.085, 0.016, 0.02, standard(0x7a3f38, { roughness: 0.6 }), [0, -0.078, 0.152]);
  if (hairStyle !== 'bald') {
    addSphere(head, 0.174, hairMat, [0, 0.05, -0.032], [1, 0.74, 1]);
    addSphere(head, 0.1, hairMat, [-0.1, 0.095, 0.05], [0.7, 0.55, 0.75]);
    addSphere(head, 0.1, hairMat, [0.1, 0.095, 0.05], [0.7, 0.55, 0.75]);
  }
  if (hairStyle === 'bun') addSphere(head, 0.085, hairMat, [0, 0.11, -0.17]);
  if (hairStyle === 'beanie') {
    addSphere(head, 0.18, hairMat, [0, 0.085, -0.01], [1.03, 0.64, 1.04]);
    addCylinder(head, 0.158, 0.075, hairMat, [0, 0.065, 0], [0, 0, 0]);
  }

  const armL = new THREE.Group();
  armL.name = 'person-armL';
  armL.position.set(-0.29 * build, 1.46, 0);
  body.add(armL);
  addCapsule(armL, 0.075, 0.5, jacketMat, [0, -0.3, 0]);
  addSphere(armL, 0.07, skinMat, [0, -0.62, 0]);
  const armR = new THREE.Group();
  armR.name = 'person-armR';
  armR.position.set(0.29 * build, 1.46, 0);
  body.add(armR);
  addCapsule(armR, 0.075, 0.5, jacketMat, [0, -0.3, 0]);
  addSphere(armR, 0.07, skinMat, [0, -0.62, 0]);

  // Legs have a hinged knee so people can walk naturally and sit down.
  const makeLeg = (x, side) => {
    const leg = new THREE.Group();
    leg.name = `person-leg${side}`;
    leg.position.set(x, 0.92, 0);
    body.add(leg);
    addCapsule(leg, 0.088, 0.26, pantsMat, [0, -0.2, 0]);
    const knee = new THREE.Group();
    knee.name = `person-knee${side}`;
    knee.position.set(0, -0.44, 0);
    leg.add(knee);
    addCapsule(knee, 0.08, 0.26, pantsMat, [0, -0.2, 0]);
    addRoundedBox(knee, 0.175, 0.105, 0.32, 0.045, shoeMat, [0, -0.43, 0.055]);
    return { leg, knee };
  };
  const { leg: legL, knee: kneeL } = makeLeg(-0.115 * build, 'L');
  const { leg: legR, knee: kneeR } = makeLeg(0.115 * build, 'R');

  group.userData = { body, head, armL, armR, legL, legR, kneeL, kneeR, torso: body, mouth, materials: [skinMat, hairMat, jacketMat, pantsMat, shoeMat, shirtMat, eyeMat] };
  if (fold !== 1) {
    // Small stoop for the elderly couple; rotation is applied around the hips.
    body.rotation.x = fold;
  }
  return { group, body, head, armL, armR, legL, legR, kneeL, kneeR, mouth, materials: group.userData.materials };
}

export function poseWalk(rig, phase, amount = 0.55, run = false) {
  const swing = Math.sin(phase);
  rig.legL.rotation.x = swing * amount * (run ? 1.25 : 1);
  rig.legR.rotation.x = -swing * amount * (run ? 1.25 : 1);
  if (rig.kneeL) rig.kneeL.rotation.x = Math.max(0, swing) * amount * (run ? 1.5 : 1.0);
  if (rig.kneeR) rig.kneeR.rotation.x = Math.max(0, -swing) * amount * (run ? 1.5 : 1.0);
  rig.armL.rotation.x = -swing * amount * (run ? 1.35 : 0.8);
  rig.armR.rotation.x = swing * amount * (run ? 1.35 : 0.8);
  rig.body.position.y = (run ? 0.07 : 0.025) * Math.abs(Math.cos(phase));
  rig.body.rotation.x = run ? 0.2 : 0.03;
}

export function poseIdle(rig, time, phase = 0, amount = 1) {
  rig.body.position.y = Math.sin(time * 1.5 + phase) * 0.012 * amount;
  rig.body.rotation.x = 0;
  rig.legL.rotation.x = 0;
  rig.legR.rotation.x = 0;
  if (rig.kneeL) rig.kneeL.rotation.x = 0;
  if (rig.kneeR) rig.kneeR.rotation.x = 0;
  rig.armL.rotation.x = Math.sin(time * 1.2 + phase) * 0.035 * amount;
  rig.armR.rotation.x = Math.sin(time * 1.2 + phase + 1.1) * 0.035 * amount;
  rig.armL.rotation.z = 0;
  rig.armR.rotation.z = 0;
  rig.head.rotation.y = Math.sin(time * 0.6 + phase) * 0.08 * amount;
}

/** Pose one leg: thigh swings forward and the knee bends back like a hinge. */
export function setLeg(rig, side, { forward = 0, bend = 0, out = 0 } = {}) {
  const leg = side === 'right' ? rig.legR : rig.legL;
  const knee = side === 'right' ? rig.kneeR : rig.kneeL;
  const direction = side === 'right' ? 1 : -1;
  leg.rotation.x = -forward;
  leg.rotation.z = direction * out;
  if (knee) knee.rotation.x = bend;
}

export function setArm(rig, side, { raise = 0, forward = 0, bend = 0, out = 0 } = {}) {
  const arm = side === 'right' ? rig.armR : rig.armL;
  const direction = side === 'right' ? 1 : -1;
  arm.rotation.x = -forward;
  arm.rotation.z = direction * (raise * 2.55 + out);
  arm.rotation.y = -direction * bend;
}

export function addBlobShadowGroup(parent, x, z, radius, opacity = 0.36, groundY = 0.02) {
  return addShadowBlob(parent, x, z, radius, opacity, groundY, 1);
}

/**
 * Adds a world-space perspective camera that frames the scene and moves the
 * camera back on narrow/portrait viewports so the story action stays in view.
 */
export function frameCamera(camera, {
  aspect = 16 / 9,
  base = [0, 3.4, 12.5],
  target = [0, 1.7, 0],
  drift = [0, 0],
  zoom = 0,
  dolly = false,
} = {}) {
  const safeAspect = Math.max(0.3, aspect || 16 / 9);
  const fit = safeAspect < 1.6 ? Math.min(2.5, (1.6 / safeAspect) ** 0.8) : 1;
  camera.aspect = safeAspect;
  if (dolly) {
    // Narrow screens pull straight back along the view line, keeping diagonal
    // camera angles and their foreground/background framing intact.
    const scale = fit + zoom;
    camera.position.set(
      target[0] + (base[0] + drift[0] - target[0]) * scale,
      target[1] + (base[1] + drift[1] - target[1]) * scale,
      target[2] + (base[2] - target[2]) * scale,
    );
  } else {
    camera.position.set(base[0] + drift[0], base[1] + drift[1], base[2]);
    camera.position.x += (target[0] - camera.position.x) * (1 - 1 / fit);
    camera.position.y += (target[1] - camera.position.y) * (1 - 1 / fit) * 0.55;
    camera.position.z = target[2] + (camera.position.z - target[2]) * (fit + zoom);
  }
  camera.lookAt(target[0], target[1], target[2]);
  camera.updateProjectionMatrix();
}

export function disposeScene(root) {
  const materials = new Set();
  root.traverse((object) => {
    const list = Array.isArray(object.material) ? object.material : [object.material];
    for (const material of list) if (material) materials.add(material);
    if (object.geometry && !SHARED_GEOMETRIES.has(object.geometry)) object.geometry.dispose();
  });
  for (const material of materials) {
    if (material.uniforms) {
      for (const uniform of Object.values(material.uniforms)) {
        if (uniform?.value?.isTexture) uniform.value.dispose();
      }
    }
    material.dispose();
  }
}

export function makeRain(count, { width = 24, height = 11, depth = 12, zCenter = 1 } = {}) {
  const positions = new Float32Array(count * 2 * 3);
  const material = new THREE.LineBasicMaterial({ color: 0xb9d4ef, transparent: true, opacity: 0.26, depthWrite: false });
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  const lines = new THREE.LineSegments(geometry, material);
  lines.frustumCulled = false;
  const drops = [];
  for (let index = 0; index < count; index += 1) {
    drops.push({
      x: (seeded(index + 11) - 0.5) * width,
      y: seeded(index + 47) * height,
      z: zCenter + (seeded(index + 83) - 0.5) * depth,
      speed: 6.5 + seeded(index + 5) * 4.5,
      length: 0.28 + seeded(index + 29) * 0.35,
    });
  }
  function update(time) {
    for (let index = 0; index < count; index += 1) {
      const drop = drops[index];
      const y = ((drop.y - time * drop.speed) % height + height) % height;
      const offset = index * 6;
      positions[offset] = drop.x + y * 0.08;
      positions[offset + 1] = y;
      positions[offset + 2] = drop.z;
      positions[offset + 3] = drop.x + y * 0.08 - drop.length * 0.16;
      positions[offset + 4] = y + drop.length;
      positions[offset + 5] = drop.z;
    }
    geometry.attributes.position.needsUpdate = true;
  }
  update(0);
  return { lines, update, material, geometry };
}

export function createPalm({ height = 5.5, lean = 0.15, seed = 0 } = {}) {
  const group = new THREE.Group();
  const trunkMat = standard(0x3a2b24, { roughness: 0.9 });
  const leafMat = standard(0x17463c, { roughness: 0.8 });
  const leafLightMat = standard(0x236455, { roughness: 0.75 });
  const segments = 5;
  let x = 0;
  for (let index = 0; index < segments; index += 1) {
    const ratio = (index + 0.5) / segments;
    const segmentHeight = height / segments;
    const nextX = Math.sin(ratio * Math.PI * 0.55) * lean * height * ratio;
    const tilt = index === 0 ? 0 : (nextX - x) / segmentHeight;
    const radius = 0.16 * (1 - ratio * 0.45);
    addCylinder(group, radius, segmentHeight * 1.06, trunkMat, [nextX, segmentHeight * (index + 0.5), 0], [0, 0, -tilt]);
    x = nextX;
  }
  const crown = new THREE.Group();
  crown.position.set(x, height, 0);
  group.add(crown);
  const fronds = 9;
  for (let index = 0; index < fronds; index += 1) {
    const angle = (index / fronds) * TAU;
    const holder = new THREE.Group();
    holder.rotation.y = angle;
    crown.add(holder);
    const frond = addMesh(holder, new THREE.ConeGeometry(0.28, 2.5 + (index % 3) * 0.22, 5), index % 2 ? leafMat : leafLightMat, [0, 0, 1.15], [Math.PI / 2 - 0.36, 0, 0]);
    frond.scale.set(1.05, 1, 0.28);
    addSphere(crown, 0.23, trunkMat, [0, -0.05, 0], [1, 0.8, 1]);
  }
  group.userData.crown = crown;
  group.userData.phase = seed;
  return group;
}
