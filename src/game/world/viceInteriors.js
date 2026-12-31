// Graphics Module 9 — Vice Coast venue builder + runtime.
// Builds every catalog venue (shell, furnishing, doorway, NPC rigs, practical
// lights, exterior portal gateway) and exposes the old entrance/exit contract
// plus doors, LOD zones, interactions and diagnostics. World placement lives in
// the catalog; this module only turns data into scene/physics objects.
import { Group, Mesh, MeshStandardMaterial, PlaneGeometry, PointLight } from 'three';
import RAPIER from '@dimforge/rapier3d-compat';
import {
  DOOR_HEIGHT,
  DOOR_WIDTH,
  FLOOR_Y,
  INTERIORS_MODULE,
  VENUES,
  getVenueInteraction,
} from '../interiors/venueCatalog.js';
import {
  advanceDoorAngle,
  getVenueOffer,
  lodDetailVisible,
  nextDoorState,
  performVenueInteraction,
  practicalLightIntensity,
  selectActiveLightIndices,
  windowBackdropMode,
} from '../interiors/venueRuntime.js';
import { buildDoorway, buildShell, createVenueKit, rawBox, setDoorSwing } from './interiorKit.js';
import { marqueeTexture } from './interiorCanvas.js';
import { buildNpcRig, reactNpc, updateNpcRig } from './interiorNpc.js';
import { furnishHotel } from './interiorHotel.js';
import { furnishClub } from './interiorClub.js';
import { furnishBoutique } from './interiorBoutique.js';
import { furnishDiner } from './interiorDiner.js';
import { furnishGarage } from './interiorGarage.js';
import { furnishArcade } from './interiorArcade.js';

const FURNISHERS = {
  'hotel-lobby': furnishHotel,
  'neon-club': furnishClub,
  'boutique-shop': furnishBoutique,
  'neon-flamingo-diner': furnishDiner,
  'vice-garage': furnishGarage,
  'coral-arcade': furnishArcade,
};
const DOOR_SOLID_ANGLE = 0.95;
const EXIT_RADIUS = 2.8;

function shellOptions(venue, kit) {
  const m = kit.mats;
  switch (venue.category) {
    case 'nightclub':
      return { wainscotH: 0.95, lowerMat: m.dark, baseMat: m.dark };
    case 'diner':
      return { wainscotH: 1.0, lowerMat: m.vinyl, baseMat: m.chrome, surroundMat: m.chrome };
    case 'garage':
      return { wainscotH: 0.95, lowerMat: m.iron, baseMat: m.dark, surroundMat: m.steel };
    case 'arcade':
      return { wainscotH: 1.0, lowerMat: m.wallLower, baseMat: m.dark };
    case 'boutique':
      return { wainscotH: 1.05 };
    default:
      return {};
  }
}

/** Exterior gateway + illuminated marquee standing at the catalog portal. */
function buildPortal(venue, y, kit, portalMats) {
  const group = new Group();
  group.name = `venue-portal:${venue.id}`;
  group.position.set(venue.portal.x, y, venue.portal.z);
  group.rotation.y = venue.portal.heading;
  const m = kit.mats;
  const glow = kit.glowMat(venue.theme.glow, 1.15);
  const accent = kit.glowMat(venue.marquee.accent, 1.1);

  // Threshold deck + welcome mat.
  rawBox(group, m.trimMatte, 0, 0.02, -0.35, 3.9, 0.05, 1.7, { cast: false });
  rawBox(group, m.accentSoft, 0, 0.05, -0.35, 3.2, 0.03, 1.3, { cast: false });
  // Columns + inner light bars.
  for (const side of [-1, 1]) {
    rawBox(group, m.dark, side * 2.2, 1.55, -0.1, 0.3, 3.1, 0.3);
    rawBox(group, m.trimMatte, side * 2.2, 0.14, -0.1, 0.44, 0.28, 0.44);
    rawBox(group, m.trimMatte, side * 2.2, 2.98, -0.1, 0.42, 0.16, 0.42);
    rawBox(group, side < 0 ? glow : accent, side * 2.04, 1.7, 0.06, 0.05, 2.2, 0.05, { cast: false });
  }
  // Header canopy, marquee housing + neon rails.
  rawBox(group, m.dark, 0, 3.3, -0.1, 4.7, 0.16, 0.5);
  rawBox(group, m.dark, 0, 3.02, 0, 4.5, 0.96, 0.22);
  rawBox(group, glow, 0, 2.5, 0.11, 4.5, 0.06, 0.05, { cast: false });
  rawBox(group, accent, 0, 3.54, 0.11, 4.5, 0.06, 0.05, { cast: false });

  const texture = marqueeTexture(venue);
  const material = new MeshStandardMaterial({
    ...(texture ? { map: texture } : {}),
    color: texture ? 0xffffff : venue.marquee.fg,
    emissive: 0xffffff,
    ...(texture ? { emissiveMap: texture } : {}),
    emissiveIntensity: 0.45,
    roughness: 0.45,
    metalness: 0.05,
    name: `interior:${venue.id}:marquee`,
  });
  portalMats.push({ material, base: 0.45 });
  if (texture) {
    const sign = new Mesh(new PlaneGeometry(4.2, 0.84), material);
    sign.position.set(0, 3.02, 0.125);
    group.add(sign);
  } else {
    rawBox(group, accent, 0, 3.02, 0.13, 4.2, 0.84, 0.03, { cast: false });
  }
  return group;
}

export function buildViceInteriors(scene, physics, ground) {
  const rooms = new Map();
  const entrances = [];
  let activeInterior = null;
  let night = 0;
  let nightApplied = false;
  let quality = 'high';
  let lastTime = 0;
  let lastInteraction = null;

  for (const venue of VENUES) {
    const origin = venue.room.origin;
    const kit = createVenueKit(venue);
    kit.group.position.set(origin.x, 0, origin.z);
    kit.group.visible = false;
    buildShell(kit, venue, shellOptions(venue, kit));
    const furnish = FURNISHERS[venue.id];
    if (furnish) furnish(kit, venue);
    const doorway = buildDoorway(kit, venue);

    // Animated NPC rigs live inside the hidden room group.
    const npcs = venue.npcs.map((def) => {
      const rig = buildNpcRig(def, venue);
      kit.group.add(rig.group);
      return { def, rig };
    });

    // Practical point lights (budgeted per quality tier inside update()).
    const lights = venue.lights.map((def, index) => {
      const light = new PointLight(def.color, 0, def.distance, 2);
      light.position.set(def.x, FLOOR_Y + def.h, def.z);
      light.name = `venue-light:${venue.id}:${def.id}`;
      light.visible = false;
      kit.group.add(light);
      return { def, light, index, active: false };
    });

    // Portal gateway lives in world space and stays visible from the street.
    const portalMats = [];
    const portalY = ground.heightAt(venue.portal.x, venue.portal.z) + 0.04;
    const portalGroup = buildPortal(venue, portalY, kit, portalMats);
    scene.add(portalGroup);
    scene.add(kit.group);

    let meshes = 0;
    kit.group.traverse((object) => {
      if (object.isMesh) meshes += 1;
    });

    // Static collision: floor, walls, doorway (toggleable) and furniture boxes.
    const addStatic = (x, y, z, hx, hy, hz) => {
      const collider = physics.createCollider(
        RAPIER.ColliderDesc.cuboid(hx, hy, hz).setTranslation(origin.x + x, y, origin.z + z),
      );
      return collider;
    };
    const W = venue.room.width;
    const D = venue.room.depth;
    const H = venue.room.height;
    addStatic(0, FLOOR_Y - 0.15, 0, W / 2 + 0.3, 0.15, D / 2 + 0.3);
    addStatic(-W / 2 - 0.15, FLOOR_Y + H / 2, 0, 0.15, H / 2, D / 2 + 0.3);
    addStatic(W / 2 + 0.15, FLOOR_Y + H / 2, 0, 0.15, H / 2, D / 2 + 0.3);
    addStatic(0, FLOOR_Y + H / 2, -D / 2 - 0.15, W / 2 + 0.3, H / 2, 0.15);
    const sideW = (W - DOOR_WIDTH) / 2;
    addStatic(-(DOOR_WIDTH / 2 + sideW / 2), FLOOR_Y + H / 2, D / 2 + 0.15, sideW / 2, H / 2, 0.15);
    addStatic(DOOR_WIDTH / 2 + sideW / 2, FLOOR_Y + H / 2, D / 2 + 0.15, sideW / 2, H / 2, 0.15);
    addStatic(
      0,
      FLOOR_Y + DOOR_HEIGHT + (H - DOOR_HEIGHT) / 2,
      D / 2 + 0.15,
      DOOR_WIDTH / 2,
      (H - DOOR_HEIGHT) / 2,
      0.15,
    );
    const doorCollider = addStatic(0, FLOOR_Y + DOOR_HEIGHT / 2, D / 2 + 0.1, DOOR_WIDTH / 2, DOOR_HEIGHT / 2, 0.16);
    for (const box of venue.colliders) {
      addStatic(box.x, FLOOR_Y + box.h / 2, box.z, box.w / 2, box.h / 2, box.d / 2);
    }

    const room = {
      venue,
      kit,
      doorway,
      npcs,
      lights,
      portalGroup,
      portalMats,
      portalY,
      activeLightSet: new Set(),
      door: { open: false, manual: null, angle: 0, collider: doorCollider, solid: true },
      meshes,
      origin,
      floorY: FLOOR_Y,
      spawn: { ...venue.spawn },
      exit: { ...venue.exit },
    };
    rooms.set(venue.id, room);
    entrances.push({
      id: venue.id,
      name: venue.name,
      x: venue.portal.x,
      z: venue.portal.z,
      y: portalY,
      heading: venue.portal.heading,
      radius: venue.portalRadius,
      category: venue.category,
    });
  }

  function zoneState(room, playerLocal) {
    for (const zone of room.venue.zones) {
      const group = room.kit.zoneGroups.get(zone.id);
      if (group) group.visible = lodDetailVisible(zone, playerLocal, quality, true);
    }
  }

  function refreshLights(room, force = false) {
    for (const entry of room.lights) {
      const active = room.activeLightSet.has(entry.index);
      if (force || entry.active !== active) {
        entry.active = active;
        entry.light.visible = active;
      }
      const intensity = practicalLightIntensity(entry.def, night, active);
      if (force || Math.abs(entry.light.intensity - intensity) > 0.01) entry.light.intensity = intensity;
    }
  }

  function selectLights(room, playerLocal, force = false) {
    const next = selectActiveLightIndices(room.venue.lights, playerLocal.x, playerLocal.z, quality);
    let changed = force || next.length !== room.activeLightSet.size;
    if (!changed) {
      for (const index of next) {
        if (!room.activeLightSet.has(index)) {
          changed = true;
          break;
        }
      }
    }
    if (!changed) return;
    room.activeLightSet = new Set(next);
    refreshLights(room, true);
  }

  function applyDoor(room, dt, playerLocal) {
    const door = room.door;
    const dx = playerLocal.x - room.doorway.x;
    const dz = playerLocal.z - room.doorway.z;
    const distance = Math.hypot(dx, dz);
    const state = nextDoorState({ open: door.open, manual: door.manual, distance });
    door.open = state.open;
    door.manual = state.manual;
    const angle = advanceDoorAngle(door.angle, door.open, dt);
    if (angle !== door.angle) {
      door.angle = angle;
      setDoorSwing(room.doorway, angle);
    }
    const solid = angle < DOOR_SOLID_ANGLE;
    if (solid !== door.solid) {
      door.solid = solid;
      door.collider.setEnabled(solid);
    }
  }

  function updateNpcs(room, time, playerLocal) {
    for (const entry of room.npcs) {
      const dx = playerLocal.x - entry.def.x;
      const dz = playerLocal.z - entry.def.z;
      updateNpcRig(entry.rig, time, {
        active: true,
        distance: Math.hypot(dx, dz),
        talking: time < entry.rig.reactUntil,
      });
    }
  }

  const api = {
    module: INTERIORS_MODULE,
    enter(id) {
      const room = rooms.get(id);
      if (!room) return null;
      if (activeInterior && rooms.has(activeInterior)) {
        const previous = rooms.get(activeInterior);
        previous.kit.group.visible = false;
        for (const entry of previous.lights) {
          entry.active = false;
          entry.light.visible = false;
        }
      }
      activeInterior = id;
      room.kit.group.visible = true;
      const door = room.door;
      door.open = false;
      door.manual = null;
      door.angle = 0;
      setDoorSwing(room.doorway, 0);
      if (!door.solid) {
        door.solid = true;
        door.collider.setEnabled(true);
      }
      const spawnLocal = { x: room.spawn.x - room.origin.x, z: room.spawn.z - room.origin.z };
      room.lastLocal = spawnLocal;
      zoneState(room, spawnLocal);
      selectLights(room, spawnLocal, true);
      updateNpcs(room, lastTime, spawnLocal);
      applyDoor(room, 0.016, spawnLocal);
      return { x: room.spawn.x, y: room.spawn.y, z: room.spawn.z, heading: room.spawn.heading };
    },
    leave(id) {
      const room = rooms.get(id ?? activeInterior);
      if (!room) return;
      room.kit.group.visible = false;
      for (const entry of room.lights) {
        entry.active = false;
        entry.light.visible = false;
      }
      const door = room.door;
      door.open = false;
      door.manual = null;
      door.angle = 0;
      setDoorSwing(room.doorway, 0);
      if (!door.solid) {
        door.solid = true;
        door.collider.setEnabled(true);
      }
      if (!id || id === activeInterior) activeInterior = null;
    },
    room(id) {
      const room = rooms.get(id);
      if (!room) return null;
      return {
        id: room.venue.id,
        name: room.venue.name,
        shortName: room.venue.shortName,
        category: room.venue.category,
        description: room.venue.description,
        floorY: room.floorY,
        spawn: { ...room.spawn },
        exit: { ...room.exit },
        halfWidth: room.venue.halfWidth,
        halfDepth: room.venue.halfDepth,
        portal: { ...room.venue.portal, y: room.portalY },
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
      return Math.hypot(x - room.exit.x, z - room.exit.z) <= EXIT_RADIUS
        ? { ...room.exit, name: room.venue.name, shortName: room.venue.shortName }
        : null;
    },
    nearestInteraction(id, worldX, worldZ) {
      const room = rooms.get(id);
      if (!room) return null;
      const lx = worldX - room.origin.x;
      const lz = worldZ - room.origin.z;
      let best = null;
      for (const item of room.venue.interactions) {
        const distance = Math.hypot(lx - item.x, lz - item.z);
        if (distance <= item.radius && (!best || distance < best.distance)) best = { ...item, distance };
      }
      return best;
    },
    nearestOffer(id, worldX, worldZ, save) {
      const interaction = api.nearestInteraction(id, worldX, worldZ);
      return interaction ? getVenueOffer(interaction, save) : null;
    },
    findInteraction(id, interactionId) {
      const def = getVenueInteraction(interactionId);
      return def && def.venueId === id ? def : null;
    },
    /** Runs a venue interaction through the pure runtime and triggers NPC reactions. */
    interact(id, interactionId, save, context = {}) {
      const room = rooms.get(id);
      if (!room) return null;
      const def = api.findInteraction(id, interactionId);
      if (!def) return { ok: false, reason: 'unknown', cost: 0, message: 'That counter is closed right now.' };
      const result = performVenueInteraction(save, def, context);
      lastInteraction = { id: def.id, ok: !!result.ok, at: lastTime };
      if (result.ok) {
        for (const entry of room.npcs) {
          if (entry.def.interactId === def.id || (def.npcId && entry.def.id === def.npcId)) {
            reactNpc(entry.rig, lastTime, 2.8);
          }
        }
      }
      return result;
    },
    /** Per-frame runtime update for the active interior (doors, LOD, NPCs, lights). */
    update(dt, time, player = null) {
      lastTime = time;
      if (!activeInterior) return;
      const room = rooms.get(activeInterior);
      if (!room) return;
      const step = Math.max(0, Number(dt) || 0);
      const px = player && Number.isFinite(player.x) ? player.x - room.origin.x : room.spawn.x - room.origin.x;
      const pz = player && Number.isFinite(player.z) ? player.z - room.origin.z : room.spawn.z - room.origin.z;
      const local = { x: px, z: pz };
      room.lastLocal = local;
      applyDoor(room, step, local);
      zoneState(room, local);
      updateNpcs(room, time, local);
      selectLights(room, local);
      refreshLights(room);
    },
    setNight(value) {
      const next = Math.max(0, Math.min(1, Number(value) || 0));
      if (nightApplied && Math.abs(next - night) <= 0.001) return;
      night = next;
      nightApplied = true;
      const mode = windowBackdropMode(next);
      for (const room of rooms.values()) {
        room.kit.setLighting(next);
        if (room.kit.backdropMode !== mode) room.kit.setBackdropMode(mode);
        for (const entry of room.portalMats) entry.material.emissiveIntensity = entry.base * (0.55 + 0.95 * next);
        for (const entry of room.lights) {
          const intensity = practicalLightIntensity(entry.def, next, entry.active);
          if (Math.abs(entry.light.intensity - intensity) > 0.01) entry.light.intensity = intensity;
        }
      }
    },
    setQuality(value) {
      quality = value === 'low' || value === 'medium' ? value : 'high';
      if (activeInterior) {
        const room = rooms.get(activeInterior);
        if (room) {
          selectLights(room, room.lastLocal ?? { x: room.spawn.x - room.origin.x, z: room.spawn.z - room.origin.z }, true);
        }
      }
    },
    getNight: () => night,
    getQuality: () => quality,
    diagnostics() {
      const list = [...rooms.values()].map((room) => {
        const door = room.door;
        return {
          id: room.venue.id,
          name: room.venue.name,
          shortName: room.venue.shortName,
          category: room.venue.category,
          visible: room.kit.group.visible,
          floorY: room.floorY,
          spawn: { ...room.spawn },
          exit: { ...room.exit },
          portal: { x: room.venue.portal.x, y: room.portalY, z: room.venue.portal.z, heading: room.venue.portal.heading },
          room: { ...room.venue.room },
          meshes: room.meshes,
          colliders: room.venue.colliders.length + 8,
          npcs: room.npcs.map((entry) => ({
            id: entry.def.id,
            name: entry.def.name,
            role: entry.def.role,
            idle: entry.def.idle,
            reacting: lastTime < entry.rig.reactUntil,
            nameplateVisible: !!entry.rig.nameplate?.visible,
          })),
          interactions: room.venue.interactions.map((item) => ({
            id: item.id,
            action: item.action,
            x: item.x,
            z: item.z,
            radius: item.radius,
            npcId: item.npcId ?? null,
          })),
          doors: { open: door.open, manual: door.manual, angle: Number(door.angle.toFixed(3)), colliderSolid: door.solid },
          lights: room.lights.map((entry) => ({
            id: entry.def.id,
            active: entry.active,
            visible: entry.light.visible,
            intensity: Number(entry.light.intensity.toFixed(2)),
          })),
          lod: {
            quality,
            zones: room.venue.zones.map((zone) => ({
              id: zone.id,
              visible: !!room.kit.zoneGroups.get(zone.id)?.visible,
            })),
          },
          backdrop: room.kit.backdropMode,
          night: Number(room.kit.lightingState.night.toFixed(3)),
        };
      });
      return {
        module: INTERIORS_MODULE,
        activeInterior,
        night: Number(night.toFixed(3)),
        quality,
        lastInteraction: lastInteraction ? { ...lastInteraction } : null,
        rooms: list,
        entrances: entrances.map(({ id, name, x, z, y, heading, radius, category }) => ({
          id, name, x, z, y, heading, radius, category,
        })),
      };
    },
  };
  return api;
}
