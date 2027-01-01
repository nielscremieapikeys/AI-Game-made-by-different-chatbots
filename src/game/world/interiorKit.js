// Graphics Module 9 — procedural interior construction kit.
// Owns the per-venue PBR material palette, primitive builders, framed art /
// window bays with day-night backdrops, the shared architectural shell and the
// double hinged doorway. Rendering only: room sizes, props and colliders come
// from the pure catalog.
import {
  BoxGeometry,
  CircleGeometry,
  ConeGeometry,
  CylinderGeometry,
  DoubleSide,
  Group,
  Mesh,
  MeshStandardMaterial,
  PlaneGeometry,
  SphereGeometry,
  TorusGeometry,
} from 'three';
import { pbrLibrary } from '../render/pbrMaterials.js';
import { DOOR_HEIGHT, DOOR_WIDTH, FLOOR_Y } from '../interiors/venueCatalog.js';
import * as art from './interiorCanvas.js';

const UNIT_BOX = new BoxGeometry(1, 1, 1);
const UNIT_CYL = new CylinderGeometry(0.5, 0.5, 1, 16);
const UNIT_SPHERE = new SphereGeometry(0.5, 16, 10);
const UNIT_PLANE = new PlaneGeometry(1, 1);
const UNIT_DISC = new CircleGeometry(0.5, 28);
const UNIT_CONE = new ConeGeometry(0.5, 1, 16);
const UP = [0, 1, 0];

export function parseHex(value) {
  if (typeof value === 'number') return value;
  if (typeof value === 'string' && value.startsWith('#')) return parseInt(value.slice(1), 16);
  return 0xffffff;
}

export function shade(value, factor) {
  const hex = parseHex(value);
  const r = Math.max(0, Math.min(255, Math.round(((hex >> 16) & 255) * factor)));
  const g = Math.max(0, Math.min(255, Math.round(((hex >> 8) & 255) * factor)));
  const b = Math.max(0, Math.min(255, Math.round((hex & 255) * factor)));
  return (r << 16) | (g << 8) | b;
}

export function mixHex(a, b, t) {
  const ha = parseHex(a);
  const hb = parseHex(b);
  const lerp = (x, y) => Math.round(x + (y - x) * t);
  return (
    (lerp((ha >> 16) & 255, (hb >> 16) & 255) << 16) |
    (lerp((ha >> 8) & 255, (hb >> 8) & 255) << 8) |
    lerp(ha & 255, hb & 255)
  );
}

// Raw helpers use centre coordinates inside any parent group (doors, portals).
export function rawBox(parent, material, x, y, z, w, h, d, o = {}) {
  const mesh = new Mesh(UNIT_BOX, material);
  mesh.position.set(x, y, z);
  mesh.scale.set(w, h, d);
  if (o.ry) mesh.rotation.y = o.ry;
  if (o.rx) mesh.rotation.x = o.rx;
  if (o.rz) mesh.rotation.z = o.rz;
  mesh.castShadow = o.cast !== false;
  mesh.receiveShadow = o.receive !== false;
  parent.add(mesh);
  return mesh;
}

export function rawCyl(parent, material, x, y, z, r, h, o = {}) {
  const top = o.rTop ?? r;
  const bottom = o.rBot ?? r;
  let mesh;
  if (top !== bottom) {
    mesh = new Mesh(new CylinderGeometry(top, bottom, h, o.seg ?? 16), material);
  } else {
    mesh = new Mesh(UNIT_CYL, material);
    mesh.scale.set(r * 2, h, r * 2);
  }
  mesh.position.set(x, y, z);
  if (o.ry) mesh.rotation.y = o.ry;
  if (o.rx) mesh.rotation.x = o.rx;
  if (o.rz) mesh.rotation.z = o.rz;
  mesh.castShadow = o.cast !== false;
  mesh.receiveShadow = o.receive !== false;
  parent.add(mesh);
  return mesh;
}

export function rawPlane(parent, material, x, y, z, w, h, o = {}) {
  const mesh = new Mesh(UNIT_PLANE, material);
  mesh.position.set(x, y, z);
  mesh.scale.set(w, h, 1);
  if (o.ry) mesh.rotation.y = o.ry;
  if (o.rx) mesh.rotation.x = o.rx;
  if (o.rz) mesh.rotation.z = o.rz;
  mesh.castShadow = !!o.cast;
  mesh.receiveShadow = o.receive !== false;
  parent.add(mesh);
  return mesh;
}

export function createVenueKit(venue) {
  const theme = venue.theme;
  const group = new Group();
  group.name = `vice-interior:${venue.id}`;
  const zoneGroups = new Map();
  const pbrCache = new Map();
  const glowCache = new Map();
  const artCache = new Map();
  const backdropMats = new Map();
  const glowEntries = [];
  const emissiveEntries = [];

  const pbr = (key, preset, options = {}) => {
    if (!pbrCache.has(key)) {
      pbrCache.set(key, pbrLibrary.get(preset, { name: `interior:${venue.id}:${key}`, ...options }));
    }
    return pbrCache.get(key);
  };

  const mats = {
    floor: pbr('floor', theme.floorPreset || 'ceramic', { color: theme.floor, roughness: theme.floorPreset === 'concrete' ? 0.7 : 0.34, envMapIntensity: 0.8 }),
    floorMatte: pbr('floorMatte', 'stone', { color: theme.floor, roughness: 0.72, envMapIntensity: 0.5 }),
    wall: pbr('wall', 'plaster', { color: theme.wall, roughness: 0.86, envMapIntensity: 0.45 }),
    wallLower: pbr('wallLower', 'wood', { color: theme.wallLower, roughness: 0.68, envMapIntensity: 0.55 }),
    ceiling: pbr('ceiling', 'plaster', { color: theme.ceiling, roughness: 0.95, envMapIntensity: 0.3 }),
    trim: pbr('trim', theme.trimPreset || 'brass', { color: theme.trim }),
    trimMatte: pbr('trimMatte', 'paintedMetal', { color: theme.trim, roughness: 0.5, metalness: 0.3 }),
    wood: pbr('wood', 'wood', { color: theme.wood }),
    woodLight: pbr('woodLight', 'wood', { color: mixHex(theme.wood, 0xffffff, 0.34) }),
    woodDark: pbr('woodDark', 'darkWood', { color: shade(theme.wood, 0.62) }),
    fabric: pbr('fabric', 'fabric', { color: theme.fabric, roughness: 0.93 }),
    fabricDark: pbr('fabricDark', 'fabric', { color: shade(theme.fabric, 0.55), roughness: 0.95 }),
    fabricLight: pbr('fabricLight', 'fabric', { color: mixHex(theme.fabric, 0xffffff, 0.55), roughness: 0.92 }),
    accent: pbr('accent', 'paintedMetal', { color: theme.accent, roughness: 0.4, metalness: 0.3 }),
    accentSoft: pbr('accentSoft', 'leather', { color: theme.accent, roughness: 0.58 }),
    metal: pbr('metal', theme.metalPreset || 'brushedSteel', { color: theme.metal }),
    chrome: pbr('chrome', 'chrome', {}),
    steel: pbr('steel', 'brushedSteel', {}),
    brass: pbr('brass', 'brass', {}),
    iron: pbr('iron', 'paintedMetal', { color: 0x24272d, roughness: 0.48, metalness: 0.62 }),
    dark: pbr('dark', 'paintedMetal', { color: 0x17181d, roughness: 0.58, metalness: 0.3 }),
    black: pbr('black', 'plastic', { color: 0x121216, roughness: 0.7, metalness: 0 }),
    white: pbr('white', 'plastic', { color: 0xf5f0e6, roughness: 0.48 }),
    marble: pbr('marble', 'stone', { color: 0xf1ebe0, roughness: 0.26, envMapIntensity: 1.0 }),
    ceramic: pbr('ceramic', 'ceramic', { color: 0xf7f2e8, roughness: 0.22 }),
    glass: pbr('glass', 'glass', { color: theme.glass, opacity: 0.3, side: DoubleSide }),
    mirror: pbr('mirror', 'chrome', { color: 0xe8f2f4, roughness: 0.04 }),
    leather: pbr('leather', 'leather', { color: shade(theme.fabric, 0.8), roughness: 0.56 }),
    vinyl: pbr('vinyl', 'leather', { color: mixHex(theme.fabric, 0xf4ead8, 0.55), roughness: 0.46 }),
    rubber: pbr('rubber', 'rubber', {}),
    carpet: pbr('carpet', 'fabric', { color: theme.carpet, roughness: 0.96 }),
    screenDark: pbr('screenDark', 'plastic', { color: 0x0a0c14, roughness: 0.2, metalness: 0.1 }),
  };
  void UP;

  const kit = {
    venue,
    group,
    mats,
    theme,
    pbr,
    zoneGroups,
    glowEntries,
    backdropMats,
    backdropMode: 'day',
    lightingState: { night: 0 },
    target: group,
    rawBox,
    rawCyl,
    rawPlane,
  };

  kit.use = (target) => {
    kit.target = target ?? group;
    return kit;
  };

  kit.zone = (id) => {
    let zone = zoneGroups.get(id);
    if (!zone) {
      zone = new Group();
      zone.name = `venue-zone:${venue.id}:${id}`;
      group.add(zone);
      zoneGroups.set(id, zone);
    }
    return zone;
  };

  /**
   * Runs `fn` with kit.target switched to a fresh holder at (x, floor+z) with
   * optional yaw / pitch / roll. Used for repeated props (cabinets, booths).
   */
  kit.frame = (x, z, ry, fn, o = {}) => {
    const holder = new Group();
    holder.position.set(x, o.y ?? 0, z);
    holder.rotation.set(o.rx ?? 0, ry ?? 0, o.rz ?? 0);
    (o.parent ?? kit.target).add(holder);
    const previous = kit.target;
    kit.target = holder;
    try {
      fn(holder);
    } finally {
      kit.target = previous;
    }
    return holder;
  };

  // Floor-relative helpers: `y` is height above the room floor, meshes are
  // added to kit.target. Box / cylinder / cone take the bottom y; sphere,
  // torus and planes take the centre y.
  kit.box = (material, x, y, z, w, h, d, o = {}) =>
    rawBox(kit.target, material, x, FLOOR_Y + y + h / 2, z, w, h, d, o);
  // Upright cylinders take the bottom y; cylinders rotated onto their side
  // (rx / rz) take the centre height instead.
  kit.cyl = (material, x, y, z, rTop, rBot, h, o = {}) =>
    rawCyl(kit.target, material, x, FLOOR_Y + (o.rx || o.rz ? y : y + h / 2), z, rTop, h, { ...o, rTop, rBot });
  kit.cone = (material, x, y, z, r, h, o = {}) => {
    const mesh = new Mesh(UNIT_CONE, material);
    mesh.position.set(x, FLOOR_Y + y + h / 2, z);
    mesh.scale.set(r * 2, h, r * 2);
    if (o.ry) mesh.rotation.y = o.ry;
    mesh.castShadow = o.cast !== false;
    mesh.receiveShadow = true;
    kit.target.add(mesh);
    return mesh;
  };
  kit.sph = (material, x, y, z, r, o = {}) => {
    const mesh = new Mesh(UNIT_SPHERE, material);
    mesh.position.set(x, FLOOR_Y + y, z);
    mesh.scale.set(r * 2 * (o.sx ?? 1), r * 2 * (o.sy ?? 1), r * 2 * (o.sz ?? 1));
    if (o.ry) mesh.rotation.y = o.ry;
    mesh.castShadow = o.cast !== false;
    mesh.receiveShadow = true;
    kit.target.add(mesh);
    return mesh;
  };
  kit.torus = (material, x, y, z, R, tube, o = {}) => {
    const mesh = new Mesh(new TorusGeometry(R, tube, o.tubeSeg ?? 8, o.seg ?? 24), material);
    mesh.position.set(x, FLOOR_Y + y, z);
    if (o.rx) mesh.rotation.x = o.rx;
    if (o.ry) mesh.rotation.y = o.ry;
    if (o.rz) mesh.rotation.z = o.rz;
    mesh.castShadow = o.cast !== false;
    mesh.receiveShadow = true;
    kit.target.add(mesh);
    return mesh;
  };
  kit.plane = (material, x, y, z, w, h, o = {}) => {
    const mesh = new Mesh(UNIT_PLANE, material);
    mesh.position.set(x, FLOOR_Y + y, z);
    mesh.scale.set(w, h, 1);
    if (o.rx) mesh.rotation.x = o.rx;
    if (o.ry) mesh.rotation.y = o.ry;
    if (o.rz) mesh.rotation.z = o.rz;
    mesh.castShadow = !!o.cast;
    mesh.receiveShadow = o.receive !== false;
    kit.target.add(mesh);
    return mesh;
  };
  kit.disc = (material, x, y, z, r, o = {}) => {
    const mesh = new Mesh(UNIT_DISC, material);
    mesh.position.set(x, FLOOR_Y + y, z);
    mesh.scale.set(r * 2, r * 2, 1);
    mesh.rotation.x = -Math.PI / 2;
    if (o.ry) mesh.rotation.z = o.ry;
    mesh.castShadow = false;
    mesh.receiveShadow = o.receive !== false;
    kit.target.add(mesh);
    return mesh;
  };

  kit.glowMat = (color, intensity = 1.2) => {
    const hex = parseHex(color);
    const key = `${hex}:${intensity}`;
    if (!glowCache.has(key)) {
      const material = new MeshStandardMaterial({
        color: hex,
        emissive: hex,
        emissiveIntensity: intensity,
        roughness: 0.35,
        metalness: 0,
        name: `interior:${venue.id}:glow:${key}`,
      });
      glowEntries.push({ material, base: intensity });
      glowCache.set(key, material);
    }
    return glowCache.get(key);
  };

  // Cached custom material (canvas patterns, rugs, emissive dance floors).
  kit.textured = (key, texture, o = {}) => {
    const cacheKey = `tex:${key}`;
    if (artCache.has(cacheKey)) return artCache.get(cacheKey);
    const material = new MeshStandardMaterial({
      ...(texture ? { map: texture } : {}),
      color: texture ? 0xffffff : (o.color ?? 0xffffff),
      roughness: o.roughness ?? 0.82,
      metalness: o.metalness ?? 0,
      emissive: o.emissive ?? 0x000000,
      ...(o.emissiveMap ? { emissiveMap: o.emissiveMap } : {}),
      emissiveIntensity: o.emissiveIntensity ?? 1,
      transparent: !!o.transparent,
      ...(o.side !== undefined ? { side: o.side } : {}),
      name: `interior:${venue.id}:tex:${key}`,
    });
    if (o.emissiveMap) emissiveEntries.push({ material, base: o.emissiveIntensity ?? 1 });
    artCache.set(cacheKey, material);
    return material;
  };

  // Framed artwork / sign plane. `y` is the centre height above the floor.
  kit.sign = (texture, x, y, z, w, h, o = {}) => {
    const holder = new Group();
    holder.position.set(x, FLOOR_Y + y, z);
    holder.rotation.y = o.ry ?? 0;
    kit.target.add(holder);
    const baseGlow = o.glow ?? 0.35;
    let material = null;
    if (texture) {
      const cacheKey = `${texture.uuid}:${baseGlow}:${o.transparent ? 1 : 0}`;
      material = artCache.get(cacheKey);
      if (!material) {
        material = new MeshStandardMaterial({
          map: texture,
          emissive: 0xffffff,
          emissiveMap: texture,
          emissiveIntensity: baseGlow,
          roughness: 0.55,
          transparent: !!o.transparent,
          depthWrite: !o.transparent,
          ...(o.doubleSide ? { side: DoubleSide } : {}),
          name: `interior:${venue.id}:art`,
        });
        emissiveEntries.push({ material, base: baseGlow });
        artCache.set(cacheKey, material);
      }
      rawPlane(holder, material, 0, 0, 0.02, w, h);
    }
    const frame = o.frameMat ?? null;
    if (frame) {
      const t = 0.07;
      rawBox(holder, frame, 0, h / 2 + t / 2, 0.02, w + t * 2, t, 0.06, { cast: false });
      rawBox(holder, frame, 0, -h / 2 - t / 2, 0.02, w + t * 2, t, 0.06, { cast: false });
      rawBox(holder, frame, -w / 2 - t / 2, 0, 0.02, t, h, 0.06, { cast: false });
      rawBox(holder, frame, w / 2 + t / 2, 0, 0.02, t, h, 0.06, { cast: false });
    }
    return holder;
  };

  // Skyline window: framed backdrop plane + optional glass sheen + mullions.
  kit.backdropMaterial = (variant) => {
    const index = ((variant % 3) + 3) % 3;
    if (!backdropMats.has(index)) {
      const day = art.backdropTexture(venue, 'day', index);
      const night = art.backdropTexture(venue, 'night', index);
      const material = new MeshStandardMaterial({
        ...(day ? { map: day } : {}),
        emissive: 0xffffff,
        ...(night ? { emissiveMap: night } : {}),
        emissiveIntensity: 0,
        roughness: 0.42,
        metalness: 0,
        color: day ? 0xffffff : shade(theme.glass, 0.9),
        name: `interior:${venue.id}:backdrop:${index}`,
      });
      backdropMats.set(index, { material, day, night });
    }
    return backdropMats.get(index).material;
  };

  kit.windowBay = ({ x, y, z, w, h, ry = 0, variant = 0, panes = 2, frameMat = mats.trimMatte, sillMat = mats.trimMatte }) => {
    const holder = new Group();
    holder.position.set(x, FLOOR_Y + y, z);
    holder.rotation.y = ry;
    kit.target.add(holder);
    const material = kit.backdropMaterial(variant);
    rawPlane(holder, material, 0, 0, 0.012, w, h, { receive: false });
    // Mullions + outer frame.
    const bar = 0.075;
    rawBox(holder, frameMat, 0, h / 2 + bar / 2, 0.035, w + bar * 2, bar, 0.08, { cast: false });
    rawBox(holder, frameMat, 0, -h / 2 - bar / 2, 0.035, w + bar * 2, bar, 0.08, { cast: false });
    rawBox(holder, frameMat, -w / 2 - bar / 2, 0, 0.035, bar, h, 0.08, { cast: false });
    rawBox(holder, frameMat, w / 2 + bar / 2, 0, 0.035, bar, h, 0.08, { cast: false });
    for (let i = 1; i < panes; i += 1) {
      rawBox(holder, frameMat, -w / 2 + (w * i) / panes, 0, 0.04, 0.05, h, 0.06, { cast: false });
    }
    rawBox(holder, frameMat, 0, 0, 0.045, w, 0.045, 0.05, { cast: false });
    // Interior sill.
    rawBox(holder, sillMat, 0, -h / 2 - bar - 0.035, 0.09, w + 0.24, 0.07, 0.16, { cast: false });
    // Subtle clear sheen in front.
    rawPlane(holder, mats.glass, 0, 0, 0.06, w - 0.06, h - 0.06, { receive: false });
    return holder;
  };

  kit.setLighting = (night) => {
    const level = Math.max(0, Math.min(1, Number(night) || 0));
    kit.lightingState.night = level;
    const lighting = theme.lighting;
    const glowScale = lighting.emissiveDay + (lighting.emissiveNight - lighting.emissiveDay) * level;
    for (const entry of glowEntries) entry.material.emissiveIntensity = entry.base * glowScale;
    for (const entry of emissiveEntries) {
      entry.material.emissiveIntensity = entry.base * (0.55 + 0.75 * level);
    }
  };

  // Backdrops are swapped to their night painting past dusk, and glow softly.
  kit.setBackdropMode = (mode) => {
    const next = mode === 'night' ? 'night' : 'day';
    kit.backdropMode = next;
    for (const entry of backdropMats.values()) {
      entry.material.map = (next === 'night' ? entry.night : entry.day) ?? null;
      entry.material.emissiveMap = entry.night ?? null;
      entry.material.emissiveIntensity = next === 'night' ? 0.72 : 0;
      entry.material.needsUpdate = true;
    }
  };

  return kit;
}

/** Architectural shell: floor, walls, wainscot, cornice, front door surround. */
export function buildShell(kit, venue, options = {}) {
  const W = venue.room.width;
  const D = venue.room.depth;
  const H = venue.room.height;
  const m = kit.mats;
  const wainscotH = options.wainscotH ?? 1.15;
  const lowerMat = options.lowerMat ?? m.wallLower;
  const baseMat = options.baseMat ?? m.woodDark;
  kit.use(kit.group);

  // Floor + ceiling slabs (the ceiling carries no collider).
  kit.box(m.floor, 0, -0.3, 0, W + 0.6, 0.3, D + 0.6, { cast: false });
  kit.box(m.ceiling, 0, H, 0, W + 0.6, 0.2, D + 0.6, { cast: false });
  // Inlaid floor border.
  kit.box(m.trim, 0, 0.001, D / 2 - 0.75, W - 1.5, 0.014, 0.09, { cast: false });
  kit.box(m.trim, 0, 0.001, -D / 2 + 0.75, W - 1.5, 0.014, 0.09, { cast: false });
  kit.box(m.trim, -W / 2 + 0.75, 0.001, 0, 0.09, 0.014, D - 1.5, { cast: false });
  kit.box(m.trim, W / 2 - 0.75, 0.001, 0, 0.09, 0.014, D - 1.5, { cast: false });

  // Wall slabs: interior faces sit at +/-W/2 and +/-D/2.
  const walls = [
    [-W / 2 - 0.15, H / 2, 0, 0.3, H, D + 0.6],
    [W / 2 + 0.15, H / 2, 0, 0.3, H, D + 0.6],
    [0, H / 2, -D / 2 - 0.15, W + 0.6, H, 0.3],
  ];
  for (const [x, y, z, w, h, d] of walls) kit.box(m.wall, x, y - h / 2, z, w, h, d, { cast: false });

  // Front wall split around the 3.4 m x 3.05 m doorway.
  const sideW = (W - DOOR_WIDTH) / 2;
  const frontZ = D / 2 + 0.15;
  kit.box(m.wall, -(DOOR_WIDTH / 2 + sideW / 2), 0, frontZ, sideW, H, 0.3, { cast: false });
  kit.box(m.wall, DOOR_WIDTH / 2 + sideW / 2, 0, frontZ, sideW, H, 0.3, { cast: false });
  kit.box(m.wall, 0, DOOR_HEIGHT, frontZ, DOOR_WIDTH, H - DOOR_HEIGHT, 0.3, { cast: false });

  // Lower wainscot panels + cap rail + baseboard on left, right and back walls.
  const panelT = 0.05;
  const addWainscot = (x, z, w, d, alongX) => {
    kit.box(lowerMat, x, 0, z, w, wainscotH, d, { cast: false });
    if (alongX) {
      kit.box(baseMat, x, 0, z - Math.sign(z) * 0.055, w, 0.16, 0.05, { cast: false });
      kit.box(m.trim, x, wainscotH, z - Math.sign(z) * 0.045, w, 0.075, 0.09, { cast: false });
      kit.box(m.trim, x, H - 0.16, z - Math.sign(z) * 0.04, w, 0.16, 0.1, { cast: false });
    } else {
      kit.box(baseMat, x - Math.sign(x) * 0.055, 0, z, 0.05, 0.16, d, { cast: false });
      kit.box(m.trim, x - Math.sign(x) * 0.045, wainscotH, z, 0.09, 0.075, d, { cast: false });
      kit.box(m.trim, x - Math.sign(x) * 0.04, H - 0.16, z, 0.1, 0.16, d, { cast: false });
    }
  };
  addWainscot(-W / 2 + panelT / 2, 0, panelT, D, false);
  addWainscot(W / 2 - panelT / 2, 0, panelT, D, false);
  addWainscot(0, -D / 2 + panelT / 2, W, panelT, true);
  // Front wall wainscot stops at the door surround.
  const fw = sideW - 0.35;
  kit.box(lowerMat, -(DOOR_WIDTH / 2 + 0.3 + fw / 2), 0, D / 2 - panelT / 2, fw, wainscotH, panelT, { cast: false });
  kit.box(lowerMat, DOOR_WIDTH / 2 + 0.3 + fw / 2, 0, D / 2 - panelT / 2, fw, wainscotH, panelT, { cast: false });
  kit.box(baseMat, -(DOOR_WIDTH / 2 + 0.3 + fw / 2), 0, D / 2 - panelT - 0.03, fw, 0.16, 0.05, { cast: false });
  kit.box(baseMat, DOOR_WIDTH / 2 + 0.3 + fw / 2, 0, D / 2 - panelT - 0.03, fw, 0.16, 0.05, { cast: false });
  kit.box(m.trim, -(DOOR_WIDTH / 2 + 0.3 + fw / 2), wainscotH, D / 2 - panelT - 0.02, fw, 0.075, 0.08, { cast: false });
  kit.box(m.trim, DOOR_WIDTH / 2 + 0.3 + fw / 2, wainscotH, D / 2 - panelT - 0.02, fw, 0.075, 0.08, { cast: false });

  // Door surround on the interior face: pilasters + lintel in trim material.
  const surround = options.surroundMat ?? m.trimMatte;
  for (const side of [-1, 1]) {
    kit.box(surround, side * (DOOR_WIDTH / 2 + 0.11), 0, D / 2 - 0.09, 0.22, DOOR_HEIGHT + 0.24, 0.2, { cast: false });
  }
  kit.box(surround, 0, DOOR_HEIGHT, D / 2 - 0.09, DOOR_WIDTH + 0.44, 0.24, 0.22, { cast: false });

  return { width: W, depth: D, height: H };
}

/**
 * Double hinged doorway leaves. Returns pivots so the runtime can swing them
 * and toggle the doorway collider as they open.
 */
export function buildDoorway(kit, venue) {
  const D = venue.room.depth;
  const m = kit.mats;
  const style = venue.marquee.style;
  const doorZ = D / 2 + 0.1;
  const leafW = DOOR_WIDTH / 2 - 0.02;
  const leafH = DOOR_HEIGHT - 0.05;
  const root = new Group();
  root.name = `doors:${venue.id}`;
  root.position.set(0, FLOOR_Y, doorZ);
  kit.group.add(root);

  const frameMat = style === 'garage' ? m.steel : style === 'neon' || style === 'arcade' ? m.dark : m.wood;
  const panelMat = style === 'garage' ? m.metal : style === 'deco' ? m.wood : style === 'boutique' ? m.white : m.dark;
  const trimMat = style === 'neon' || style === 'arcade' ? kit.glowMat(kit.theme.glow, 1.1) : m.brass;
  const leaves = [];

  for (const side of [-1, 1]) {
    const hinge = new Group();
    hinge.position.set(side * (DOOR_WIDTH / 2), 0, 0);
    root.add(hinge);
    const dir = -side; // leaf extends toward the centre of the doorway
    const cx = (dir * leafW) / 2;
    const stile = 0.11;
    // Frame stiles + top/bottom rails.
    rawBox(hinge, frameMat, cx, leafH / 2, 0, leafW, stile, 0.085);
    rawBox(hinge, frameMat, cx, stile / 2, 0, leafW, stile, 0.085);
    rawBox(hinge, frameMat, cx - dir * (leafW / 2 - stile / 2), leafH / 2, 0, stile, leafH, 0.085);
    rawBox(hinge, frameMat, cx + dir * (leafW / 2 - stile / 2), leafH / 2, 0, stile, leafH, 0.085);
    // Solid kick panel up to 0.95 m.
    const kickH = style === 'garage' ? 1.7 : 0.86;
    rawBox(hinge, panelMat, cx, kickH / 2, 0.005, leafW - stile * 1.4, kickH, 0.055);
    // Glass upper lite.
    const glassBottom = kickH + 0.05;
    const glassTop = leafH - stile - 0.03;
    const glassH = glassTop - glassBottom;
    rawBox(hinge, m.glass, cx, glassBottom + glassH / 2, 0, leafW - stile * 1.6, glassH, 0.028, { cast: false });
    if (style === 'garage') {
      // Cross-brace bars on the steel service door.
      for (const gy of [0.35, 1.15, 2.0, 2.55]) {
        rawBox(hinge, m.steel, cx, gy, 0.04, leafW - stile * 1.4, 0.05, 0.04, { cast: false });
      }
    }
    // Inner accent strip (neon doors) or small lite divider.
    if (style === 'neon' || style === 'arcade') {
      rawBox(hinge, trimMat, cx + dir * (leafW / 2 - stile - 0.03), leafH / 2, 0.05, 0.035, leafH - 0.4, 0.03, { cast: false });
    } else {
      rawBox(hinge, frameMat, cx, glassBottom + glassH * 0.52, 0.03, leafW - stile * 1.6, 0.045, 0.05, { cast: false });
    }
    // Push bar / pull handle on both faces.
    const barX = cx + dir * (leafW * 0.18);
    rawBox(hinge, m.chrome, barX, 1.12, 0.075, 0.05, 0.62, 0.05, { cast: false });
    rawBox(hinge, m.chrome, barX, 1.12, -0.075, 0.05, 0.62, 0.05, { cast: false });
    rawBox(hinge, m.chrome, barX, 1.42, 0.055, 0.05, 0.05, 0.09, { cast: false });
    rawBox(hinge, m.chrome, barX, 0.82, 0.055, 0.05, 0.05, 0.09, { cast: false });
    leaves.push({ side, hinge });
  }

  // Transom header above the doors (glazed fanlight strip).
  rawBox(root, m.glass, 0, DOOR_HEIGHT - 0.16, 0, DOOR_WIDTH - 0.3, 0.2, 0.03, { cast: false });
  rawBox(root, m.trimMatte, 0, DOOR_HEIGHT - 0.03, 0, DOOR_WIDTH, 0.07, 0.12, { cast: false });

  return { root, leaves, z: D / 2, x: 0 };
}

/** Applies a symmetric swing angle (radians, 0 = closed) to both leaves. */
export function setDoorSwing(doorway, angle) {
  if (!doorway) return;
  for (const leaf of doorway.leaves) {
    leaf.hinge.rotation.y = leaf.side === -1 ? angle : -angle;
  }
}
