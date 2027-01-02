// BAYSIDE - Contact shadows (Graphics Module 4).
// Soft ground contact decals keep vehicles, buildings, palms and street furniture
// grounded. Textures are generated procedurally in linear data space so they work
// without a DOM (unit tests) and need no external asset. Vehicle decals are children
// of the vehicle root, so they follow movement, suspension and animation automatically.
import {
  DataTexture,
  InstancedMesh,
  LinearFilter,
  Matrix4,
  Mesh,
  MeshBasicMaterial,
  PlaneGeometry,
  Quaternion,
  RGBAFormat,
  Vector3,
} from 'three';

let softTexture = null;
let vehicleTexture = null;
let groundMaterial = null;
let vehicleMaterial = null;
const materials = [];
let vehicleInstances = 0;
let groundInstances = 0;
let groundBatches = 0;
let currentStrength = 0;

function finishTexture(data, width, height) {
  const texture = new DataTexture(data, width, height, RGBAFormat);
  texture.minFilter = LinearFilter;
  texture.magFilter = LinearFilter;
  texture.generateMipmaps = false;
  texture.needsUpdate = true;
  return texture;
}

function smoothstep(edge0, edge1, x) {
  const t = Math.max(0, Math.min(1, (x - edge0) / (edge1 - edge0)));
  return t * t * (3 - 2 * t);
}

// Radial soft darkness used under trunks, posts, furniture and building bases.
export function getSoftContactTexture() {
  if (softTexture) return softTexture;
  const size = 64;
  const data = new Uint8Array(size * size * 4);
  for (let y = 0; y < size; y += 1) {
    for (let x = 0; x < size; x += 1) {
      const dx = ((x + 0.5) / size - 0.5) * 2;
      const dy = ((y + 0.5) / size - 0.5) * 2;
      const r = Math.hypot(dx, dy);
      const alpha = Math.pow(1 - smoothstep(0.08, 1, r), 1.7) * 0.62;
      const i = (y * size + x) * 4;
      data[i] = 0;
      data[i + 1] = 0;
      data[i + 2] = 0;
      data[i + 3] = Math.round(alpha * 255);
    }
  }
  softTexture = finishTexture(data, size, size);
  return softTexture;
}

// Vehicle footprint: broad soft body shadow with four darker tyre contact spots.
export function getVehicleContactTexture() {
  if (vehicleTexture) return vehicleTexture;
  const width = 64;
  const height = 128;
  const data = new Uint8Array(width * height * 4);
  const wheelSpots = [
    [-0.31, -0.6],
    [0.31, -0.6],
    [-0.31, 0.6],
    [0.31, 0.6],
  ];
  for (let y = 0; y < height; y += 1) {
    for (let x = 0; x < width; x += 1) {
      const u = (x + 0.5) / width * 2 - 1;
      const v = (y + 0.5) / height * 2 - 1;
      // Rounded-rectangle body falloff.
      const bx = Math.max(0, Math.abs(u) - 0.58);
      const by = Math.max(0, Math.abs(v) - 0.78);
      const bodyDist = Math.hypot(bx, by);
      let alpha = (1 - smoothstep(0, 0.42, bodyDist)) * 0.34;
      // Tyre contact darkening (narrow bands at the wheel positions).
      for (const [wx, wy] of wheelSpots) {
        const dx = (u - wx) / 0.24;
        const dy = (v - wy) / 0.16;
        const d = Math.hypot(dx, dy);
        alpha = Math.max(alpha, (1 - smoothstep(0.15, 1, d)) * 0.7);
      }
      // Fade the extreme texture border to zero so the quad edge is never visible.
      alpha *= 1 - smoothstep(0.86, 1, Math.max(Math.abs(u), Math.abs(v)));
      const i = (y * width + x) * 4;
      data[i] = 0;
      data[i + 1] = 0;
      data[i + 2] = 0;
      data[i + 3] = Math.round(Math.max(0, Math.min(1, alpha)) * 255);
    }
  }
  vehicleTexture = finishTexture(data, width, height);
  return vehicleTexture;
}

function baseMaterial(map) {
  return new MeshBasicMaterial({
    map,
    color: 0x000000,
    transparent: true,
    opacity: 0.5,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -3,
    polygonOffsetUnits: -3,
    toneMapped: false,
  });
}

export function getGroundContactMaterial() {
  if (!groundMaterial) {
    groundMaterial = baseMaterial(getSoftContactTexture());
    materials.push(groundMaterial);
  }
  return groundMaterial;
}

export function getVehicleContactMaterial() {
  if (!vehicleMaterial) {
    vehicleMaterial = baseMaterial(getVehicleContactTexture());
    materials.push(vehicleMaterial);
  }
  return vehicleMaterial;
}

// value: 0..1 shared opacity multiplier for every contact decal.
export function setContactShadowStrength(value) {
  const next = Math.max(0, Math.min(1, Number(value) || 0));
  currentStrength = next;
  for (const material of materials) material.opacity = next;
}

// Attaches a vehicle contact shadow to a vehicle root. Safe to call once per root;
// repeated calls reuse the existing decal instead of stacking geometry.
export function attachVehicleContactShadow(root, spec, options = {}) {
  if (!root) return null;
  const existing = root.getObjectByName('vehicleContactShadow');
  if (existing) return existing;
  const shape = spec?.shape ?? spec ?? {};
  const width = Number(shape.width) || 1.9;
  const length = Number(shape.length) || 4.4;
  const mesh = new Mesh(
    new PlaneGeometry(width * 1.5, length * 1.28),
    getVehicleContactMaterial(),
  );
  mesh.name = 'vehicleContactShadow';
  mesh.rotation.x = -Math.PI / 2;
  mesh.position.y = options.y ?? 0.03;
  mesh.renderOrder = 1;
  mesh.castShadow = false;
  mesh.receiveShadow = false;
  mesh.userData.contactShadow = 'vehicle';
  root.add(mesh);
  vehicleInstances += 1;
  return mesh;
}

// One InstancedMesh batch of soft contact AO decals under static objects:
// buildings, palms, street lamps, totems and street furniture.
// items: [{ x, y, z, rotationY?, width, length? }]
export function addContactDecalBatch(parent, items, options = {}) {
  if (!parent || !Array.isArray(items) || !items.length) return null;
  const geometry = new PlaneGeometry(1, 1);
  const mesh = new InstancedMesh(geometry, getGroundContactMaterial(), items.length);
  const matrix = new Matrix4();
  const quaternion = new Quaternion();
  const flat = new Quaternion().setFromAxisAngle(new Vector3(1, 0, 0), -Math.PI / 2);
  const yaw = new Quaternion();
  const axisY = new Vector3(0, 1, 0);
  const position = new Vector3();
  const scale = new Vector3();
  for (let i = 0; i < items.length; i += 1) {
    const item = items[i];
    const width = Math.max(0.1, Number(item.width) || 1);
    const length = Math.max(0.1, Number(item.length ?? item.width) || 1);
    position.set(item.x, (Number(item.y) || 0) + 0.03, item.z);
    yaw.setFromAxisAngle(axisY, Number(item.rotationY) || 0);
    quaternion.copy(yaw).multiply(flat);
    scale.set(width, length, 1);
    matrix.compose(position, quaternion, scale);
    mesh.setMatrixAt(i, matrix);
  }
  mesh.name = options.name ?? 'groundContactAO';
  mesh.instanceMatrix.needsUpdate = true;
  mesh.castShadow = false;
  mesh.receiveShadow = false;
  mesh.renderOrder = 1;
  mesh.userData.contactShadow = 'ground';
  mesh.computeBoundingSphere();
  parent.add(mesh);
  groundInstances += items.length;
  groundBatches += 1;
  return mesh;
}

export function contactShadowDiagnostics() {
  return {
    vehicleInstances,
    groundInstances,
    groundBatches,
    strength: currentStrength,
    textureSizes: {
      soft: softTexture ? [softTexture.image.width, softTexture.image.height] : [0, 0],
      vehicle: vehicleTexture ? [vehicleTexture.image.width, vehicleTexture.image.height] : [0, 0],
    },
  };
}
