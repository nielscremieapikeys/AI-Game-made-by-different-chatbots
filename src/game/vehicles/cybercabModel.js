import { Box3, BoxGeometry, Group, Mesh, MeshStandardMaterial, Vector3 } from 'three';
import { viceAssets } from '../world/viceData.js';

// Cybercab GLBs use +X forward, +Y up, +Z right.
// The game uses +Z forward, +Y up, +X right. This basis swap is
// reflected (not a pure rotation), so mirror source Z before the yaw rotation.
export function normalizeCybercabModel(template, target, options = {}) {
  if (!template) return null;

  const source = template.clone(true);
  source.traverse((node) => {
    if (!node.isMesh) return;
    if (node.geometry?.clone) node.geometry = node.geometry.clone();
    if (Array.isArray(node.material)) {
      node.material = node.material.map((material) => material?.clone?.() ?? material);
    } else {
      node.material = node.material?.clone?.() ?? node.material;
    }
    node.castShadow = true;
    node.receiveShadow = true;
  });

  const aligned = new Group();
  aligned.rotation.y = -Math.PI / 2;
  aligned.scale.z = -1;
  aligned.add(source);
  aligned.updateMatrixWorld(true);

  const bounds = new Box3().setFromObject(aligned);
  if (bounds.isEmpty()) return null;

  const size = bounds.getSize(new Vector3());
  const center = bounds.getCenter(new Vector3());
  const width = Number(target?.width);
  const height = Number(target?.height);
  const length = Number(target?.length);
  if (
    !Number.isFinite(width) || width <= 0 ||
    !Number.isFinite(height) || height <= 0 ||
    !Number.isFinite(length) || length <= 0 ||
    size.x <= 0 || size.y <= 0 || size.z <= 0
  ) return null;

  const fitted = new Group();
  fitted.userData.assetName = options.assetName ?? null;
  fitted.scale.set(width / size.x, height / size.y, length / size.z);
  aligned.position.set(-center.x, -bounds.min.y, -center.z);
  fitted.add(aligned);

  if (options.hideWheelMeshes) {
    source.traverse((node) => {
      if (/(wheel|tire|tyre|rim)/i.test(node.name || '')) node.visible = false;
    });
  }

  fitted.updateMatrixWorld(true);
  return fitted;
}

export function createCybercabModel(assetName, target, options = {}) {
  const template = viceAssets.models.get(assetName);
  return template ? normalizeCybercabModel(template, target, { ...options, assetName }) : null;
}

export function addPoliceLightbar(parent, roofHeight = 1.45) {
  const assembly = new Group();
  const baseMaterial = new MeshStandardMaterial({ color: 0x111722, metalness: 0.72, roughness: 0.28 });
  const redMaterial = new MeshStandardMaterial({
    color: 0xff2448, emissive: 0xff0028, emissiveIntensity: 0.08, metalness: 0.15, roughness: 0.22,
  });
  const blueMaterial = new MeshStandardMaterial({
    color: 0x318cff, emissive: 0x075bff, emissiveIntensity: 0.08, metalness: 0.15, roughness: 0.22,
  });

  const base = new Mesh(new BoxGeometry(0.72, 0.055, 0.16), baseMaterial);
  base.position.y = roofHeight + 0.045;
  assembly.add(base);

  const red = new Mesh(new BoxGeometry(0.27, 0.085, 0.15), redMaterial);
  red.position.set(-0.19, roofHeight + 0.105, 0);
  assembly.add(red);

  const blue = new Mesh(new BoxGeometry(0.27, 0.085, 0.15), blueMaterial);
  blue.position.set(0.19, roofHeight + 0.105, 0);
  assembly.add(blue);

  assembly.traverse((node) => {
    if (node.isMesh) {
      node.castShadow = true;
      node.receiveShadow = true;
    }
  });
  assembly.userData.redMaterial = redMaterial;
  assembly.userData.blueMaterial = blueMaterial;
  parent.add(assembly);
  return assembly;
}

export function setPoliceLightbar(assembly, active, time = 0) {
  if (!assembly) return;
  const phase = Math.floor(Math.max(0, time) * 7) % 4;
  const redOn = active && (phase === 0 || phase === 1);
  const blueOn = active && (phase === 2 || phase === 3);
  const red = assembly.userData.redMaterial;
  const blue = assembly.userData.blueMaterial;
  if (red) red.emissiveIntensity = redOn ? 5.2 : 0.08;
  if (blue) blue.emissiveIntensity = blueOn ? 5.2 : 0.08;
}
