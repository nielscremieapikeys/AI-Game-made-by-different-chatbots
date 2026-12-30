import {
  BoxGeometry,
  CylinderGeometry,
  Group,
  Mesh,
  MeshStandardMaterial,
  PointLight,
  TorusGeometry,
  Vector3,
} from 'three';
import RAPIER from '@dimforge/rapier3d-compat';
import { pbrLibrary } from '../render/pbrMaterials.js';

const FLOOR_Y = 3;
const ROOM_WIDTH = 24;
const ROOM_DEPTH = 18;
const ROOM_HEIGHT = 4;
const DOOR_WIDTH = 2.8;
const DOOR_HEIGHT = 2.85;
const ROOM_ORIGINS = [
  { x: 6200, z: 6200 },
  { x: 6235, z: 6200 },
  { x: 6270, z: 6200 },
];

function addBox(group, geometry, material, x, y, z, castShadow = true) {
  const mesh = new Mesh(geometry, material);
  mesh.position.set(x, y, z);
  mesh.castShadow = castShadow;
  mesh.receiveShadow = true;
  group.add(mesh);
  return mesh;
}

function addRoomBox(group, colliders, material, x, y, z, width, height, depth, options = {}) {
  const mesh = addBox(
    group,
    new BoxGeometry(width, height, depth),
    material,
    x,
    y,
    z,
    options.castShadow !== false,
  );
  if (options.collision !== false) {
    colliders.push({
      x, y, z,
      hx: width / 2, hy: height / 2, hz: depth / 2,
    });
  }
  return mesh;
}

function addCylinder(group, material, x, y, z, radiusTop, radiusBottom, height, segments = 16) {
  const mesh = new Mesh(new CylinderGeometry(radiusTop, radiusBottom, height, segments), material);
  mesh.position.set(x, y, z);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  group.add(mesh);
  return mesh;
}

function makeRoomShell(group, materials, colliders, accent) {
  addRoomBox(group, colliders, materials.floor, 0, FLOOR_Y - 0.18, 0, ROOM_WIDTH, 0.36, ROOM_DEPTH);
  addRoomBox(group, colliders, materials.wall, -ROOM_WIDTH / 2 + 0.15, FLOOR_Y + ROOM_HEIGHT / 2, 0, 0.3, ROOM_HEIGHT, ROOM_DEPTH);
  addRoomBox(group, colliders, materials.wall, ROOM_WIDTH / 2 - 0.15, FLOOR_Y + ROOM_HEIGHT / 2, 0, 0.3, ROOM_HEIGHT, ROOM_DEPTH);
  addRoomBox(group, colliders, materials.wall, 0, FLOOR_Y + ROOM_HEIGHT / 2, -ROOM_DEPTH / 2 + 0.15, ROOM_WIDTH, ROOM_HEIGHT, 0.3);

  // The front wall is split around a real 2.8 m wide, 2.85 m high doorway.
  const sideWidth = (ROOM_WIDTH - DOOR_WIDTH) / 2;
  addRoomBox(group, colliders, materials.wall, -(DOOR_WIDTH / 2 + sideWidth / 2), FLOOR_Y + ROOM_HEIGHT / 2, ROOM_DEPTH / 2 - 0.15, sideWidth, ROOM_HEIGHT, 0.3);
  addRoomBox(group, colliders, materials.wall, DOOR_WIDTH / 2 + sideWidth / 2, FLOOR_Y + ROOM_HEIGHT / 2, ROOM_DEPTH / 2 - 0.15, sideWidth, ROOM_HEIGHT, 0.3);
  addRoomBox(group, colliders, materials.trim, 0, FLOOR_Y + DOOR_HEIGHT + (ROOM_HEIGHT - DOOR_HEIGHT) / 2, ROOM_DEPTH / 2 - 0.15, DOOR_WIDTH, ROOM_HEIGHT - DOOR_HEIGHT, 0.3);

  // Ceiling is visual only, so the camera never clips against an unseen roof collider.
  addBox(group, new BoxGeometry(ROOM_WIDTH, 0.18, ROOM_DEPTH), materials.ceiling, 0, FLOOR_Y + ROOM_HEIGHT + 0.08, 0, false);
  addRoomBox(group, colliders, materials.trim, 0, FLOOR_Y + 0.08, ROOM_DEPTH / 2 - 0.04, DOOR_WIDTH + 0.8, 0.16, 0.18, { collision: false });
  addRoomBox(group, colliders, materials.trim, 0, FLOOR_Y + DOOR_HEIGHT + 0.08, ROOM_DEPTH / 2 - 0.04, DOOR_WIDTH + 0.8, 0.12, 0.18, { collision: false });

  const light = new PointLight(accent, 38, 22, 2);
  light.position.set(0, FLOOR_Y + 3.1, -1.5);
  group.add(light);
  const fill = new PointLight(0xffe6c8, 20, 17, 2);
  fill.position.set(-6, FLOOR_Y + 2.6, 4);
  group.add(fill);

  const doorway = new Mesh(
    new TorusGeometry(1.46, 0.045, 8, 40),
    materials.glow,
  );
  doorway.position.set(0, FLOOR_Y + 1.45, ROOM_DEPTH / 2 - 0.05);
  group.add(doorway);
}

function furnishHotel(group, materials) {
  addRoomBox(group, [], materials.wood, 0, FLOOR_Y + 0.58, -6.4, 8.5, 1.16, 1.15, { collision: false });
  addRoomBox(group, [], materials.brass, 0, FLOOR_Y + 1.25, -6.4, 8.5, 0.12, 1.22, { collision: false });
  addRoomBox(group, [], materials.dark, 0, FLOOR_Y + 1.7, -6.1, 5.5, 0.65, 0.14, { collision: false });
  for (const x of [-8.7, 8.7]) {
    addCylinder(group, materials.brass, x, FLOOR_Y + 1.65, -5.9, 0.18, 0.24, 3.1, 12);
    addCylinder(group, materials.trim, x, FLOOR_Y + 3.28, -5.9, 0.42, 0.42, 0.12, 16);
  }
  for (const x of [-5.5, 5.5]) {
    addRoomBox(group, [], materials.velvet, x, FLOOR_Y + 0.65, 1.5, 4.4, 1.3, 1.6, { collision: false });
    addRoomBox(group, [], materials.velvet, x, FLOOR_Y + 1.45, 0.85, 4.4, 0.28, 0.35, { collision: false });
    addRoomBox(group, [], materials.wood, x, FLOOR_Y + 0.38, -1.8, 2.5, 0.25, 1.6, { collision: false });
    addCylinder(group, materials.brass, x, FLOOR_Y + 0.65, -1.8, 0.12, 0.12, 0.55, 12);
  }
  for (const x of [-9.2, 9.2]) {
    addCylinder(group, materials.dark, x, FLOOR_Y + 0.48, 5.2, 0.6, 0.7, 0.9);
    addCylinder(group, materials.leaf, x, FLOOR_Y + 1.65, 5.2, 0.08, 0.72, 1.7);
    addCylinder(group, materials.leaf, x - 0.45, FLOOR_Y + 2.3, 5.2, 0.02, 0.44, 1.1);
    addCylinder(group, materials.leaf, x + 0.42, FLOOR_Y + 2.15, 5.2, 0.02, 0.4, 1.0);
  }
  addRoomBox(group, [], materials.rug, 0, FLOOR_Y + 0.02, 1.1, 8.5, 0.05, 5.8, { collision: false });
  addCylinder(group, materials.brass, 0, FLOOR_Y + 1.85, -0.5, 0.62, 0.62, 0.08, 24);
  for (const x of [-4, -2, 0, 2, 4]) addCylinder(group, materials.glow, x, FLOOR_Y + 3.82, -0.5, 0.045, 0.045, 0.08, 10);
}

function furnishClub(group, materials) {
  addRoomBox(group, [], materials.dark, 0, FLOOR_Y + 0.6, -6.7, 11, 1.2, 1.4, { collision: false });
  addRoomBox(group, [], materials.neon, 0, FLOOR_Y + 1.25, -6.0, 10.5, 0.12, 0.18, { collision: false });
  addRoomBox(group, [], materials.dark, 0, FLOOR_Y + 1.45, -7.7, 5.5, 0.75, 0.65, { collision: false });
  addRoomBox(group, [], materials.glow, 0, FLOOR_Y + 2.0, -7.3, 5.7, 0.12, 0.12, { collision: false });
  addRoomBox(group, [], materials.dance, 0, FLOOR_Y + 0.025, 0.7, 11.5, 0.06, 8.2, { collision: false });
  for (let i = 0; i < 6; i++) {
    const x = -8.7 + i * 3.48;
    addCylinder(group, materials.brass, x, FLOOR_Y + 1.5, 4.0, 0.14, 0.14, 3, 12);
    addCylinder(group, materials.neon, x, FLOOR_Y + 3.06, 4.0, 0.19, 0.19, 0.12, 12);
  }
  for (const x of [-8, 8]) {
    addRoomBox(group, [], materials.velvet, x, FLOOR_Y + 0.55, -1.8, 2.2, 1.1, 3.2, { collision: false });
  }
  const beam = new Mesh(new TorusGeometry(3.2, 0.055, 8, 48), materials.neon);
  beam.rotation.x = Math.PI / 2;
  beam.position.set(0, FLOOR_Y + 3.92, 0.6);
  group.add(beam);
}

function furnishBoutique(group, materials) {
  addRoomBox(group, [], materials.wood, 0, FLOOR_Y + 0.55, -6.8, 8.2, 1.1, 1.5, { collision: false });
  addRoomBox(group, [], materials.brass, 0, FLOOR_Y + 1.15, -6.0, 8.0, 0.08, 1.15, { collision: false });
  for (const x of [-7.8, -3.8, 3.8, 7.8]) {
    addCylinder(group, materials.brass, x, FLOOR_Y + 1.55, -1.7, 0.045, 0.045, 3.0, 10);
    addCylinder(group, materials.brass, x, FLOOR_Y + 3.05, -1.7, 0.05, 0.05, 0.08, 10);
    for (let i = 0; i < 4; i++) {
      const hue = [materials.velvet, materials.neon, materials.trim, materials.leaf][i];
      addRoomBox(group, [], hue, x + (i - 1.5) * 0.25, FLOOR_Y + 2.15, -1.7, 0.2, 1.0, 0.18, { collision: false });
    }
  }
  for (const x of [-6.4, 6.4]) {
    addRoomBox(group, [], materials.rug, x, FLOOR_Y + 0.035, 3.8, 3.2, 0.07, 3.4, { collision: false });
    addCylinder(group, materials.dark, x, FLOOR_Y + 0.5, 3.8, 0.5, 0.65, 0.9);
    addCylinder(group, materials.brass, x, FLOOR_Y + 1.2, 3.8, 0.05, 0.05, 0.6, 10);
  }
}

function createMaterials() {
  const standard = (color, roughness = 0.65, metalness = 0.05, extra = {}) =>
    new MeshStandardMaterial({ color, roughness, metalness, ...extra });
  const materials = {
    floor: standard('#d6d0c4', 0.26, 0.12),
    wall: standard('#e8dece', 0.78),
    ceiling: standard('#f2e8d8', 0.82),
    trim: standard('#b88a52', 0.32, 0.72),
    brass: standard('#bd9658', 0.25, 0.84),
    wood: standard('#67483b', 0.42),
    dark: standard('#202531', 0.48),
    velvet: standard('#753b5d', 0.84),
    rug: standard('#294d56', 0.92),
    leaf: standard('#2e694d', 0.8),
    glow: standard('#f7d28f', 0.25, 0.1, { emissive: '#ffb84e', emissiveIntensity: 1.8 }),
    neon: standard('#39d9e7', 0.24, 0.1, { emissive: '#15b9d1', emissiveIntensity: 2.6 }),
    dance: standard('#2b2742', 0.32, 0.12, { emissive: '#241a56', emissiveIntensity: 0.6 }),
  };
  // Module 6: polished tile floor, plaster walls, brushed brass and woven fabrics.
  pbrLibrary.enhance(materials.floor, 'ceramic', { maps: ['normal', 'roughness'] });
  pbrLibrary.enhance(materials.wall, 'plaster', { maps: ['normal', 'roughness'] });
  pbrLibrary.enhance(materials.ceiling, 'plaster', { maps: ['normal', 'roughness'] });
  pbrLibrary.enhance(materials.trim, 'brass');
  pbrLibrary.enhance(materials.brass, 'brass');
  pbrLibrary.enhance(materials.wood, 'wood', { maps: ['normal', 'roughness'] });
  pbrLibrary.enhance(materials.dark, 'plastic', { maps: ['normal', 'roughness'] });
  pbrLibrary.enhance(materials.velvet, 'fabric', { maps: ['normal', 'roughness'] });
  pbrLibrary.enhance(materials.rug, 'fabric', { maps: ['normal', 'roughness'] });
  pbrLibrary.enhance(materials.leaf, 'foliage', { maps: ['normal', 'roughness'] });
  return materials;
}

function addPortal(scene, entrance, y, materials) {
  const group = new Group();
  group.position.set(entrance.x, y, entrance.z);
  group.rotation.y = entrance.heading;
  const glow = materials.neon;
  const pillar = new BoxGeometry(0.18, 2.8, 0.18);
  const header = new BoxGeometry(2.6, 0.2, 0.22);
  addBox(group, pillar, glow, -1.18, 1.4, 0);
  addBox(group, pillar, glow, 1.18, 1.4, 0);
  addBox(group, header, glow, 0, 2.78, 0);
  const ring = new Mesh(new TorusGeometry(1.1, 0.035, 8, 36), glow);
  ring.position.set(0, 1.42, -0.04);
  group.add(ring);
  const base = new Mesh(new CylinderGeometry(1.55, 1.55, 0.055, 28), materials.glow);
  base.position.y = 0.035;
  group.add(base);
  scene.add(group);
  return group;
}

export function buildViceInteriors(scene, physics, ground) {
  const materials = createMaterials();
  const definitions = [
    {
      id: 'hotel-lobby',
      name: 'Oceanfront Hotel Lobby',
      archetype: 'hotel',
      portal: { x: 2378.4, z: -251.17, heading: -Math.PI / 2 },
      spawnOffset: { x: 0, z: 4.8 },
      exitOffset: { x: 0, z: 7.2 },
      accent: 0xffc98d,
    },
    {
      id: 'neon-club',
      name: 'Neon Club',
      archetype: 'club',
      portal: { x: 2116.6, z: -160.75, heading: -Math.PI / 2 },
      spawnOffset: { x: 0, z: 4.8 },
      exitOffset: { x: 0, z: 7.2 },
      accent: 0x40eaff,
    },
    {
      id: 'boutique-shop',
      name: 'Ocean Drive Boutique',
      archetype: 'boutique',
      portal: { x: 2190.1, z: 195.07, heading: Math.PI / 2 },
      spawnOffset: { x: 0, z: 4.8 },
      exitOffset: { x: 0, z: 7.2 },
      accent: 0xff9ecb,
    },
  ];

  const rooms = new Map();
  const entrances = [];
  definitions.forEach((definition, index) => {
    const origin = ROOM_ORIGINS[index];
    const group = new Group();
    group.name = `vice-interior:${definition.id}`;
    group.position.set(origin.x, 0, origin.z);
    group.visible = false;
    const colliders = [];
    makeRoomShell(group, materials, colliders, definition.accent);
    if (definition.archetype === 'hotel') furnishHotel(group, materials);
    else if (definition.archetype === 'club') furnishClub(group, materials);
    else furnishBoutique(group, materials);

    scene.add(group);
    for (const collider of colliders) {
      physics.createCollider(
        RAPIER.ColliderDesc.cuboid(collider.hx, collider.hy, collider.hz)
          .setTranslation(origin.x + collider.x, collider.y, origin.z + collider.z),
      );
    }

    const externalY = ground.heightAt(definition.portal.x, definition.portal.z) + 0.04;
    const portal = { ...definition.portal, y: externalY };
    addPortal(scene, portal, externalY, materials);

    rooms.set(definition.id, {
      ...definition,
      group,
      origin,
      floorY: FLOOR_Y,
      spawn: {
        x: origin.x + definition.spawnOffset.x,
        y: FLOOR_Y,
        z: origin.z + definition.spawnOffset.z,
        heading: 0,
      },
      exit: {
        x: origin.x + definition.exitOffset.x,
        y: FLOOR_Y,
        z: origin.z + definition.exitOffset.z,
      },
      portal,
    });
    entrances.push({
      id: definition.id,
      name: definition.name,
      x: portal.x,
      z: portal.z,
      y: portal.y,
      radius: 5.2,
    });
  });

  let activeInterior = null;

  return {
    enter(id) {
      const room = rooms.get(id);
      if (!room) return null;
      if (activeInterior && rooms.has(activeInterior)) rooms.get(activeInterior).group.visible = false;
      activeInterior = id;
      room.group.visible = true;
      return {
        x: room.spawn.x,
        y: room.spawn.y,
        z: room.spawn.z,
        heading: room.spawn.heading,
      };
    },
    leave(id) {
      const room = rooms.get(id ?? activeInterior);
      if (room) room.group.visible = false;
      activeInterior = null;
    },
    room(id) {
      const room = rooms.get(id);
      if (!room) return null;
      return {
        id: room.id,
        name: room.name,
        floorY: room.floorY,
        spawn: { ...room.spawn },
        exit: { ...room.exit },
      };
    },
    findEntrance(x, z) {
      let nearest = null;
      for (const entrance of entrances) {
        const distance = Math.hypot(x - entrance.x, z - entrance.z);
        if (distance <= entrance.radius && (!nearest || distance < nearest.distance)) {
          nearest = { ...entrance, distance };
        }
      }
      return nearest;
    },
    findExit(id, x, z) {
      const room = rooms.get(id);
      if (!room) return null;
      return Math.hypot(x - room.exit.x, z - room.exit.z) <= 2.8 ? { ...room.exit, name: room.name } : null;
    },
    diagnostics() {
      return {
        activeInterior,
        rooms: [...rooms.values()].map((room) => ({
          id: room.id,
          name: room.name,
          visible: room.group.visible,
          exit: { ...room.exit },
        })),
        entrances: entrances.map(({ id, name, x, z, y, radius }) => ({ id, name, x, z, y, radius })),
      };
    },
  };
}
