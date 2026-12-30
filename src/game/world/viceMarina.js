import {
  BoxGeometry,
  CylinderGeometry,
  Euler,
  Group,
  InstancedMesh,
  Mesh,
  Matrix4,
  MeshStandardMaterial,
  PointLight,
  SphereGeometry,
  Vector3,
} from 'three';
import RAPIER from '@dimforge/rapier3d-compat';
import { VICE } from './viceLayout.js';
import { pbrLibrary } from '../render/pbrMaterials.js';

const DOCK_TOP = 1.15;
const PIER_LENGTH = 80;
const PIER_WIDTH = 6;
const MAIN_START_X = VICE.ox + 102;
const MAIN_END_X = MAIN_START_X + PIER_LENGTH;
const MARINA_Z = VICE.oz - 30;
const FINGER_X = [MAIN_START_X + 20, MAIN_START_X + 40, MAIN_START_X + 60, MAIN_START_X + 78];
const BOAT_X = [
  (FINGER_X[0] + FINGER_X[1]) / 2,
  (FINGER_X[1] + FINGER_X[2]) / 2,
  (FINGER_X[2] + FINGER_X[3]) / 2,
];
const BOAT_Z_OFFSETS = [-13, 13];

function addMesh(group, geometry, material, position, rotation = null) {
  const mesh = new Mesh(geometry, material);
  mesh.position.copy(position);
  if (rotation) mesh.rotation.copy(rotation);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  group.add(mesh);
  return mesh;
}

function addWalkableCollider(physics, halfExtents, position, rotation = null) {
  let collider = RAPIER.ColliderDesc.cuboid(...halfExtents).setTranslation(
    position.x, position.y, position.z,
  ).setFriction(0.82);
  if (rotation) {
    const half = rotation * 0.5;
    collider = collider.setRotation({ x: 0, y: 0, z: Math.sin(half), w: Math.cos(half) });
  }
  physics.createCollider(collider);
}

function makeBoat(group, materials, x, z, variant) {
  const boat = new Group();
  boat.position.set(x, 0, z);
  const hull = addMesh(
    boat,
    new CylinderGeometry(0.18, 1.18, 9.4, 16, 1).scale(1, 1, 0.35).rotateX(Math.PI / 2),
    variant === 0 ? materials.hullNavy : materials.hullWhite,
    new Vector3(0, 0.47, 0),
  );
  hull.scale.z = 1;
  addMesh(
    boat,
    new BoxGeometry(1.86, 0.42, 4.4),
    materials.deck,
    new Vector3(0, 1.02, -0.15),
  );
  addMesh(
    boat,
    new BoxGeometry(1.55, 1.0, 2.2),
    materials.cabin,
    new Vector3(0, 1.63, -1.0),
  );
  addMesh(
    boat,
    new BoxGeometry(1.62, 0.6, 0.11),
    materials.glass,
    new Vector3(0, 1.75, 0.12),
  );
  addMesh(
    boat,
    new BoxGeometry(0.08, 0.65, 0.08),
    materials.chrome,
    new Vector3(0, 2.3, 0.2),
  );
  for (const side of [-1, 1]) {
    addMesh(
      boat,
      new BoxGeometry(0.08, 0.12, 3.3),
      materials.chrome,
      new Vector3(side * 0.94, 1.02, -0.2),
    );
  }
  addMesh(
    boat,
    new CylinderGeometry(0.035, 0.035, 0.6, 8),
    materials.chrome,
    new Vector3(0, 2.15, 2.2),
  );
  group.add(boat);
  return boat;
}

export function buildViceMarina(scene, physics, ground) {
  const group = new Group();
  group.name = 'vice-coast-marina';
  // Module 6: timber pier, weathered/russet steel, clearcoated hull paint and
  // physical glass come from the central PBR library (shared maps, cached).
  const materials = {
    timber: pbrLibrary.get('timber', { name: 'marina:timber' }),
    plank: pbrLibrary.get('plank', { name: 'marina:plank' }),
    darkWood: pbrLibrary.get('darkWood', { name: 'marina:darkWood' }),
    metal: pbrLibrary.get('rust', { name: 'marina:weatheredSteel', color: 0xa8a4a0 }),
    chrome: pbrLibrary.get('chrome', { name: 'marina:chrome' }),
    hullNavy: pbrLibrary.get('paintedMetal', {
      name: 'marina:hullNavy', color: 0x162c42, metalness: 0.22, roughness: 0.3, envMapIntensity: 1.2,
    }),
    hullWhite: pbrLibrary.get('paintedMetal', {
      name: 'marina:hullWhite', color: 0xe7e5df, metalness: 0.12, roughness: 0.32, envMapIntensity: 1.1,
    }),
    deck: pbrLibrary.get('deck', { name: 'marina:deck' }),
    cabin: pbrLibrary.get('paintedMetal', {
      name: 'marina:cabin', color: 0xe9e5db, metalness: 0.05, roughness: 0.42, envMapIntensity: 0.9,
    }),
    glass: pbrLibrary.get('glass', { name: 'marina:glass', color: 0x86a9b8, opacity: 0.82 }),
    buoy: pbrLibrary.get('plastic', { name: 'marina:buoy', color: 0xdf7439, roughness: 0.58 }),
    light: new MeshStandardMaterial({
      color: 0xffe6bc, emissive: 0xffb95d, emissiveIntensity: 1.7, roughness: 0.2,
    }),
  };

  // The main boardwalk connects the sand beach to a long timber pier above the
  // shoreline. Its ramp follows the actual terrain height at both ends.
  const rampStartX = VICE.ox + 60;
  const rampEndX = MAIN_START_X;
  const rampLength = rampEndX - rampStartX;
  const rampStartY = ground.heightAt(rampStartX, MARINA_Z) + 0.2;
  const rampEndY = DOCK_TOP;
  const rampAngle = Math.atan2(rampEndY - rampStartY, rampLength);
  const rampCentre = new Vector3(
    (rampStartX + rampEndX) / 2,
    (rampStartY + rampEndY) / 2,
    MARINA_Z,
  );
  const ramp = addMesh(
    group,
    new BoxGeometry(rampLength, 0.38, 4.8),
    materials.timber,
    rampCentre,
    new Euler(0, 0, rampAngle),
  );
  addWalkableCollider(
    physics,
    [rampLength / 2, 0.19, 2.4],
    rampCentre,
    rampAngle,
  );

  // Main pier deck and its collider.
  const mainCentre = new Vector3(
    (MAIN_START_X + MAIN_END_X) / 2,
    DOCK_TOP - 0.2,
    MARINA_Z,
  );
  addMesh(
    group,
    new BoxGeometry(PIER_LENGTH, 0.4, PIER_WIDTH),
    materials.timber,
    mainCentre,
  );
  addWalkableCollider(
    physics,
    [PIER_LENGTH / 2, 0.2, PIER_WIDTH / 2],
    mainCentre,
  );

  // Finger piers create six sheltered berths. Each deck is continuous with the
  // main pier and has its own Rapier collider so walking remains supported.
  for (const x of FINGER_X) {
    const centre = new Vector3(x, DOCK_TOP - 0.2, MARINA_Z);
    addMesh(
      group,
      new BoxGeometry(3.2, 0.4, 48),
      materials.timber,
      centre,
    );
    addWalkableCollider(physics, [1.6, 0.2, 24], centre);
  }

  // Instanced timber planks keep the long dock detailed without a large draw-call count.
  const plankGeometry = new BoxGeometry(1.7, 0.045, 5.55);
  const plankCount = Math.floor(PIER_LENGTH / 1.85);
  const planks = new InstancedMesh(plankGeometry, materials.plank, plankCount);
  const matrix = new Matrix4();
  for (let i = 0; i < plankCount; i++) {
    matrix.makeTranslation(MAIN_START_X + 0.95 + i * 1.85, DOCK_TOP + 0.025, MARINA_Z);
    planks.setMatrixAt(i, matrix);
  }
  planks.computeBoundingSphere();
  group.add(planks);

  // Heavy piles, metal caps and mooring cleats are placed along each pier edge.
  const pileGeometry = new CylinderGeometry(0.28, 0.34, 2.8, 12);
  for (let x = MAIN_START_X + 4; x <= MAIN_END_X; x += 8) {
    for (const side of [-1, 1]) {
      const px = x;
      const pz = MARINA_Z + side * (PIER_WIDTH / 2 - 0.1);
      addMesh(
        group, pileGeometry, materials.darkWood,
        new Vector3(px, DOCK_TOP - 0.95, pz),
      );
      addMesh(
        group,
        new CylinderGeometry(0.33, 0.33, 0.12, 12),
        materials.metal,
        new Vector3(px, DOCK_TOP + 0.48, pz),
      );
      addMesh(
        group,
        new SphereGeometry(0.13, 10, 8),
        materials.light,
        new Vector3(px, DOCK_TOP + 0.95, pz),
      );
    }
  }

  for (const x of FINGER_X) {
    for (const side of [-1, 1]) {
      for (const end of [-1, 1]) {
        const z = MARINA_Z + side * (19 + end * 3);
        addMesh(
          group, pileGeometry, materials.darkWood,
          new Vector3(x, DOCK_TOP - 0.95, z),
        );
        addMesh(
          group,
          new CylinderGeometry(0.33, 0.33, 0.12, 12),
          materials.metal,
          new Vector3(x, DOCK_TOP + 0.48, z),
        );
      }
    }
  }

  // Six static motor launches, one in each slip, with tapered hulls, cabins,
  // dark glazing, chrome rails and low-profile mooring cleats.
  const boats = [];
  let berthCount = 0;
  for (const x of BOAT_X) {
    for (const side of [-1, 1]) {
      const boat = makeBoat(group, materials, x, MARINA_Z + side * 12.5, berthCount);
      boats.push({ boat, phase: berthCount * 1.73, baseY: boat.position.y });
      berthCount++;
    }
  }

  // Warm practical lights illuminate the dock after sunset. A small fixed pool
  // keeps the marina readable without adding shadow-casting lights to every bollard.
  const dockLights = Array.from({ length: 6 }, (_, index) => {
    const light = new PointLight(0xffc98d, 0, 24, 2);
    light.position.set(
      MAIN_START_X + 8 + index * 13,
      DOCK_TOP + 1.15,
      MARINA_Z + (index % 2 === 0 ? -1 : 1) * (PIER_WIDTH / 2 - 0.55),
    );
    light.castShadow = false;
    group.add(light);
    return light;
  });

  // A low timber quay edge visually joins the public beach to the boardwalk.
  const quay = addMesh(
    group,
    new BoxGeometry(4.5, 0.36, 11),
    materials.darkWood,
    new Vector3(rampStartX - 1.8, rampStartY - 0.1, MARINA_Z),
  );
  addWalkableCollider(
    physics,
    [2.25, 0.18, 5.5],
    new Vector3(rampStartX - 1.8, rampStartY - 0.1, MARINA_Z),
  );

  scene.add(group);

  return {
    group,
    update(time) {
      for (const { boat, phase, baseY } of boats) {
        const wave = time * 0.72 + phase;
        boat.position.y = baseY + Math.sin(wave) * 0.055;
        boat.rotation.x = Math.sin(wave * 0.81) * 0.006;
        boat.rotation.z = Math.cos(wave * 0.63) * 0.009;
      }
    },
    setNight(night) {
      const level = Math.max(0, Math.min(1, Number(night) || 0));
      for (const light of dockLights) light.intensity = level * 13;
    },
    lightingDiagnostics() {
      return {
        configuredLights: dockLights.length,
        activeLights: dockLights.filter((light) => light.intensity > 0.1).length,
        totalIntensity: dockLights.reduce((sum, light) => sum + light.intensity, 0),
      };
    },
    diagnostics() {
      return {
        dockSegments: 1 + FINGER_X.length,
        berthCount,
        boatCount: berthCount,
        animatedBoats: boats.length,
        boatPositions: boats.map(({ boat }) => ({ y: boat.position.y, pitch: boat.rotation.x, roll: boat.rotation.z })),
        walkableColliders: 2 + FINGER_X.length,
        rampLength,
        pierLength: PIER_LENGTH,
        shorelineStartX: rampStartX,
        marinaEndX: MAIN_END_X,
        waterEdgeX: VICE.ox + 112,
        meshChildren: group.children.length,
      };
    },
  };
}

