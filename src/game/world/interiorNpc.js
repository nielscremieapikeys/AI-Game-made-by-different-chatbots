// Graphics Module 9 — animated venue NPC rigs.
// Reuses the game's packed person geometry with venue-specific outfits, seated
// poses, idle choreography (serve / dance / DJ / play / inspect ...), talk
// reactions and proximity nameplates. No collision: NPCs stand behind counters
// or beside their props, and the catalog keeps approach cells clear.
import { Group, Mesh, MeshStandardMaterial, Sprite, SpriteMaterial } from 'three';
import { f5 } from '../character/walker.js';
import { FLOOR_Y } from '../interiors/venueCatalog.js';
import { nameplateTexture } from './interiorCanvas.js';

let personParts = null;
const npcMaterials = new Map();
const otherMaterial = new MeshStandardMaterial({
  vertexColors: true,
  roughness: 0.62,
  metalness: 0,
  name: 'interior:npc:other',
});
const ROLE_FALLBACK = {
  jacket: 0x2c4a6e,
  shirt: 0xece4d4,
  pants: 0x23252d,
  skin: 0xc99574,
  hair: 0x2a1c14,
};

function npcMaterial(role, color) {
  const key = `${role}:${color}`;
  let material = npcMaterials.get(key);
  if (!material) {
    material = new MeshStandardMaterial({
      color,
      roughness: role === 'skin' ? 0.66 : role === 'hair' ? 0.86 : 0.78,
      metalness: 0,
      name: `interior:npc:${key}`,
    });
    npcMaterials.set(key, material);
  }
  return material;
}

const PART_ORDER = ['jacket', 'shirt', 'pants', 'skin', 'hair', 'other'];
function orderedParts() {
  if (!personParts) {
    personParts = f5('person').slice().sort((a, b) => {
      const la = PART_ORDER.indexOf(a.role);
      const lb = PART_ORDER.indexOf(b.role);
      return la - lb;
    });
  }
  return personParts;
}

function hashPhase(id) {
  let hash = 0;
  for (let i = 0; i < id.length; i += 1) hash = (hash * 31 + id.charCodeAt(i)) % 6283;
  return hash / 1000;
}

export function buildNpcRig(def, venue) {
  const style = def.style ?? {};
  const group = new Group();
  group.name = `npc:${venue.id}:${def.id}`;
  group.position.set(def.x, FLOOR_Y, def.z);
  group.rotation.y = def.heading ?? 0;
  const pivot = new Group();
  pivot.name = 'npc-pivot';
  group.add(pivot);

  const limbs = {};
  for (const name of ['legL', 'legR', 'armL', 'armR']) {
    const limb = new Group();
    limb.name = name;
    limbs[name] = limb;
    pivot.add(limb);
  }
  for (const part of orderedParts()) {
    if (part.limb !== 'body' && !limbs[part.limb]) continue;
    const material =
      part.role === 'other' ? otherMaterial : npcMaterial(part.role, style[part.role] ?? ROLE_FALLBACK[part.role] ?? 0x808080);
    const mesh = new Mesh(part.geometry, material);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    if (part.limb === 'body') {
      pivot.add(mesh);
    } else {
      limbs[part.limb].position.copy(part.pivot);
      limbs[part.limb].add(mesh);
    }
  }

  const seated = !!def.seated;
  const seatHeight = def.seatHeight ?? 0.46;
  const baseY = seated ? seatHeight - 0.84 : 0;
  pivot.position.y = baseY;
  if (seated) pivot.scale.setScalar(0.94);

  const accent = style.accent ?? 0xe8b56a;
  let nameplate = null;
  const plateTexture = nameplateTexture(def.name, def.role, `#${accent.toString(16).padStart(6, '0')}`);
  if (plateTexture) {
    const material = new SpriteMaterial({
      map: plateTexture,
      transparent: true,
      depthWrite: false,
    });
    nameplate = new Sprite(material);
    nameplate.position.set(0, seated ? 1.5 : 2.02, 0);
    nameplate.scale.set(1.6, 0.4, 1);
    nameplate.visible = false;
    nameplate.renderOrder = 4;
    group.add(nameplate);
  }

  return {
    id: def.id,
    name: def.name,
    role: def.role,
    def,
    group,
    pivot,
    limbs,
    nameplate,
    idle: def.idle ?? 'stand',
    seated,
    seatHeight,
    baseY,
    phase: hashPhase(def.id),
    reactUntil: -1,
    accent,
    headHeight: seated ? 1.55 : 2.05,
  };
}

export function reactNpc(rig, time, seconds = 2.4) {
  if (!rig) return;
  rig.reactUntil = Math.max(rig.reactUntil, time + seconds);
}

/**
 * Procedural pose update. `opts` = { active, distance, time, talking }.
 * `distance` is the local-space distance from the player to the NPC.
 */
export function updateNpcRig(rig, time, opts = {}) {
  const active = opts.active !== false;
  if (!active) {
    if (rig.nameplate) rig.nameplate.visible = false;
    return;
  }
  const dist = Number.isFinite(opts.distance) ? opts.distance : Infinity;
  const reacting = time < rig.reactUntil || (opts.talking && dist < 4.2);
  if (rig.nameplate) rig.nameplate.visible = dist < 7.2;
  const t = time + rig.phase;
  const { pivot, limbs, baseY } = rig;
  const armL = limbs.armL;
  const armR = limbs.armR;
  const legL = limbs.legL;
  const legR = limbs.legR;

  // Reset to neutral before applying the idle pose.
  pivot.position.y = baseY;
  pivot.rotation.set(0, 0, 0);
  armL.rotation.set(0, 0, 0);
  armR.rotation.set(0, 0, 0);
  legL.rotation.set(0, 0, 0);
  legR.rotation.set(0, 0, 0);

  switch (rig.idle) {
    case 'greet': {
      const near = dist < 4.6;
      pivot.position.y = baseY + Math.sin(t * 1.7) * 0.004;
      armL.rotation.x = -0.12;
      armL.rotation.z = 0.09;
      if (near || reacting) {
        armR.rotation.x = -2.3 + Math.sin(t * 6.5) * 0.12;
        armR.rotation.z = -0.34 + Math.sin(t * 7) * 0.3;
        pivot.rotation.x = -0.04 + Math.sin(t * 6.5) * 0.025;
        pivot.rotation.y = Math.sin(t * 2.1) * 0.05;
      } else {
        armR.rotation.x = -0.18 + Math.sin(t * 1.4) * 0.04;
        armR.rotation.z = -0.09;
        pivot.rotation.y = Math.sin(t * 0.5) * 0.14;
      }
      break;
    }
    case 'serve': {
      const lift = reacting ? 1 : 0;
      armL.rotation.x = -0.95;
      armL.rotation.z = 0.14;
      armR.rotation.x = -0.95 - lift * (0.28 + Math.sin(t * 6) * 0.08);
      armR.rotation.z = -0.14;
      pivot.rotation.x = 0.045 + (reacting ? Math.sin(t * 5.5) * 0.045 : Math.sin(t * 1.4) * 0.012);
      pivot.position.y = baseY + Math.sin(t * 1.6) * 0.004;
      break;
    }
    case 'dj': {
      armL.rotation.x = -1.55 + Math.sin(t * 4.4) * 0.5;
      armR.rotation.x = -1.55 + Math.sin(t * 4.4 + Math.PI) * 0.5;
      armL.rotation.z = 0.32;
      armR.rotation.z = -0.32;
      pivot.position.y = baseY + Math.abs(Math.sin(t * 2.2)) * 0.035;
      pivot.rotation.y = Math.sin(t * 1.1) * 0.14;
      pivot.rotation.x = 0.06 + Math.sin(t * 2.2) * 0.03;
      break;
    }
    case 'dance': {
      armL.rotation.x = -1.45 + Math.sin(t * 3.1) * 0.7;
      armR.rotation.x = -1.45 + Math.sin(t * 3.1 + 1.5) * 0.7;
      armL.rotation.z = 0.46 + Math.sin(t * 3.1) * 0.3;
      armR.rotation.z = -0.46 - Math.sin(t * 3.1 + 1.5) * 0.3;
      legL.rotation.x = Math.sin(t * 3.3) * 0.22;
      legR.rotation.x = -Math.sin(t * 3.3) * 0.22;
      pivot.position.y = baseY + Math.abs(Math.sin(t * 3.3)) * 0.045;
      pivot.rotation.y = Math.sin(t * 1.65) * 0.38;
      pivot.rotation.z = Math.sin(t * 3.3) * 0.05;
      break;
    }
    case 'seated': {
      const lean = reacting ? 0.08 + Math.sin(t * 4.5) * 0.03 : Math.sin(t * 0.7) * 0.025;
      legL.rotation.x = -1.18;
      legR.rotation.x = -1.18;
      armL.rotation.x = -0.82 + Math.sin(t * 1.2) * 0.03;
      armR.rotation.x = -0.82 + Math.sin(t * 1.2 + 0.7) * 0.03;
      armL.rotation.z = 0.12;
      armR.rotation.z = -0.12;
      pivot.rotation.y = Math.sin(t * 0.6) * 0.16;
      pivot.rotation.x = 0.03 + lean;
      pivot.position.y = baseY + Math.sin(t * 1.5) * 0.004;
      break;
    }
    case 'listen': {
      armL.rotation.x = -0.38;
      armL.rotation.z = 0.1;
      armR.rotation.x = -0.38 + (reacting ? -1.1 + Math.sin(t * 6) * 0.2 : 0);
      armR.rotation.z = -0.1;
      pivot.rotation.y = Math.sin(t * 0.9) * 0.2;
      pivot.rotation.z = Math.sin(t * 0.7) * 0.03;
      pivot.position.y = baseY + Math.sin(t * 1.5) * 0.004;
      break;
    }
    case 'browse': {
      pivot.rotation.x = 0.2 + Math.sin(t * 1.2) * 0.05;
      pivot.rotation.y = Math.sin(t * 0.55) * 0.22;
      armR.rotation.x = -1.0 + Math.sin(t * 1.6) * 0.3;
      armR.rotation.z = -0.12;
      armL.rotation.x = -0.4;
      armL.rotation.z = 0.1;
      break;
    }
    case 'inspect': {
      const near = dist < 4.5 || reacting;
      armL.rotation.x = -0.8;
      armL.rotation.z = -0.52;
      armR.rotation.x = -2.02;
      armR.rotation.z = 0.52;
      pivot.rotation.y = Math.sin(t * 0.8) * 0.12;
      pivot.rotation.x = near ? Math.sin(t * 5) * 0.04 : 0.02 * Math.sin(t * 1.1);
      pivot.position.y = baseY + Math.sin(t * 1.5) * 0.004;
      break;
    }
    case 'play': {
      pivot.rotation.x = 0.06;
      pivot.rotation.y = Math.sin(t * 4.6) * 0.06;
      armL.rotation.x = -1.25 + Math.sin(t * 10) * 0.11;
      armR.rotation.x = -1.25 + Math.sin(t * 10 + 1.2) * 0.11;
      armL.rotation.z = 0.1;
      armR.rotation.z = -0.1;
      pivot.position.y = baseY + Math.sin(t * 5) * 0.012;
      break;
    }
    default: {
      // stand
      armL.rotation.z = 0.07 + Math.sin(t * 1.3) * 0.02;
      armR.rotation.z = -0.07 - Math.sin(t * 1.3) * 0.02;
      armL.rotation.x = -0.04;
      armR.rotation.x = -0.04;
      pivot.position.y = baseY + Math.sin(t * 1.7) * 0.004;
      pivot.rotation.y = Math.sin(t * 0.45) * 0.1;
      if (reacting) pivot.rotation.x = Math.sin(t * 5.5) * 0.045;
      break;
    }
  }
}

export function disposeNpcMaterials() {
  for (const material of npcMaterials.values()) material.dispose();
  npcMaterials.clear();
}
