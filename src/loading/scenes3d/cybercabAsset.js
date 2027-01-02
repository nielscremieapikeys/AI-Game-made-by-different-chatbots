import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';

// The film uses the very same gold Tesla-style Cybercab model as the robotaxi
// in the game (`public/assets/cybercab/models/aurum_cab.glb`), fitted to the
// same 1.95 m x 1.22 m x 4.5 m body as `createCybercabModel('aurum_cab')`.
export const CYBERCAB_MODEL_URL = './assets/cybercab/models/aurum_cab.glb';
export const CYBERCAB_DIMENSIONS = Object.freeze({ width: 1.95, height: 1.22, length: 4.5 });

let templatePromise = null;

export function loadCybercabTemplate() {
  if (!templatePromise) {
    const loader = new GLTFLoader();
    templatePromise = loader.loadAsync(CYBERCAB_MODEL_URL)
      .then((gltf) => {
        if (!gltf?.scene) throw new Error('The Cybercab model has no scene.');
        return gltf.scene;
      })
      .catch((error) => {
        templatePromise = null;
        throw error;
      });
  }
  return templatePromise;
}

/**
 * Clone and normalize the in-game Cybercab for the loading film.
 * The game basis (+X forward, +Y up, +Z right) is aligned to the model's
 * forward axis, centered, placed with its tyres on y=0, and then turned so
 * the car drives toward +X in film space. Wheels and doors stay separate so
 * the film can spin the wheel meshes and lift the camera-side door.
 */
export function createFilmCybercab(template, target = CYBERCAB_DIMENSIONS) {
  if (!template) return null;
  const source = template.clone(true);
  const clonedMaterials = new Map();
  const cloneMaterial = (material) => {
    if (!material) return material;
    if (!clonedMaterials.has(material)) {
      const cloned = material.clone();
      cloned.userData = { ...cloned.userData, filmEnvironment: true };
      clonedMaterials.set(material, cloned);
    }
    return clonedMaterials.get(material);
  };
  source.traverse((node) => {
    if (!node.isMesh) return;
    node.material = Array.isArray(node.material)
      ? node.material.map(cloneMaterial)
      : cloneMaterial(node.material);
  });

  const aligned = new THREE.Group();
  aligned.rotation.y = -Math.PI / 2;
  aligned.scale.z = -1;
  aligned.add(source);
  aligned.updateMatrixWorld(true);

  const bounds = new THREE.Box3().setFromObject(aligned);
  if (bounds.isEmpty()) return null;
  const size = bounds.getSize(new THREE.Vector3());
  const center = bounds.getCenter(new THREE.Vector3());
  const { width, height, length } = target;
  if (!(width > 0 && height > 0 && length > 0) || !(size.x > 0 && size.y > 0 && size.z > 0)) return null;

  // Fitted frame: +Z forward, +X right-hand side of the aligned asset, tyres at y=0.
  const fitted = new THREE.Group();
  fitted.scale.set(width / size.x, height / size.y, length / size.z);
  aligned.position.set(-center.x, -bounds.min.y, -center.z);
  fitted.add(aligned);

  // Film frame: same as the other film cars, driving toward +X with +Z toward the camera.
  // Keep that turn on `fitted` so the outer `group` stays axis-aligned with the car.
  const group = new THREE.Group();
  fitted.rotation.y = Math.PI / 2;
  group.add(fitted);

  const frontLights = [];
  const rearLights = [];
  const seen = new Set();
  group.traverse((node) => {
    if (!node.isMesh) return;
    node.castShadow = false;
    node.receiveShadow = false;
    const list = Array.isArray(node.material) ? node.material : [node.material];
    for (const material of list) {
      if (!material || seen.has(material)) continue;
      seen.add(material);
      const name = material.name || '';
      if (name === 'M_Cybercab_FrontLED') {
        material.emissiveIntensity = 2.8;
        material.toneMapped = true;
        frontLights.push(material);
      } else if (name === 'M_Cybercab_RearLED') {
        material.emissiveIntensity = 2.0;
        material.toneMapped = true;
        rearLights.push(material);
      } else if (name === 'M_Cybercab_Glass') {
        material.transparent = true;
        material.opacity = 0.7;
        material.depthWrite = false;
        material.roughness = 0.05;
        material.metalness = 0.14;
        material.envMapIntensity = 1.05;
      } else if (name === 'M_Cybercab_GoldPaint') {
        material.metalness = 0.82;
        material.roughness = 0.24;
        material.envMapIntensity = 1.35;
      } else {
        material.envMapIntensity = 0.8;
      }
    }
  });

  // Re-hinge the camera-side butterfly door at the roof edge so it lifts up
  // and outward like the real Cybercab's show-car door, instead of folding
  // flat around its belt-line origin. The closed silhouette is unchanged.
  const leftDoorMesh = group.getObjectByName('Door_L');
  const roofDoor = new THREE.Group();
  if (leftDoorMesh) {
    group.updateMatrixWorld(true);
    roofDoor.position.set(0.82, 1.06, 0.78);
    group.add(roofDoor);
    roofDoor.updateMatrixWorld(true);
    roofDoor.attach(leftDoorMesh);
    roofDoor.updateMatrixWorld(true);
  }

  const doorNames = ['Door_L', 'Door_R'];
  const doors = doorNames.map((name) => {
    const node = name === 'Door_L' && leftDoorMesh ? roofDoor : group.getObjectByName(name) || null;
    return node
      ? { node, name, base: { x: node.rotation.x, y: node.rotation.y, z: node.rotation.z } }
      : null;
  });
  const wheels = ['Wheel_FL', 'Wheel_FR', 'Wheel_RL', 'Wheel_RR']
    .map((name) => group.getObjectByName(name) || null)
    .filter(Boolean);

  return {
    group,
    doors,
    wheels,
    frontLights,
    rearLights,
    hasGameModel: doorNames.every((name) => Boolean(group.getObjectByName(name))) && wheels.length === 4,
  };
}
