// Renders Vice Coast: Art Deco buildings with neon, palms, street lamps, café terraces and sea wall.
import {
  BoxGeometry, CanvasTexture, Color, CylinderGeometry, Euler, Float32BufferAttribute, Group, InstancedMesh, Matrix4, Mesh,
  MeshStandardMaterial, PlaneGeometry, PointLight, Quaternion, RepeatWrapping, SRGBColorSpace, Vector2, Vector3,
} from 'three';
import RAPIER from '@dimforge/rapier3d-compat';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { viceAssets } from './viceData.js';
import { VICE, VICE_LAND, VICE_PLACES } from './viceLayout.js';
import { surfaceTextures, tiled } from '../render/surfaceTextures.js';
import { onFrame } from '../render/frameHooks.js';

const UP = new Vector3(0, 1, 0);
const GROUND = 3;

// The texture covers BAYS x STOREYS windows so that lit windows form an irregular pattern at night.
const BAYS = 8;
const STOREYS = 7;

function windowTexture(lit) {
  const canvas = document.createElement('canvas');
  canvas.width = BAYS * 64;
  canvas.height = STOREYS * 64;
  const g = canvas.getContext('2d');
  g.fillStyle = lit ? '#000' : '#fff';
  g.fillRect(0, 0, canvas.width, canvas.height);
  let seed = 7;
  const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  for (let bay = 0; bay < BAYS; bay++) {
    for (let storey = 0; storey < STOREYS; storey++) {
      const x = bay * 64 + 10;
      const y = storey * 64 + 14;
      const on = random();
      g.fillStyle = lit ? (on < 0.6 ? '#000' : on < 0.85 ? '#d9a860' : '#7fb8d0') : '#35566b';
      g.fillRect(x, y, 44, 34);
      if (!lit) {
        g.fillStyle = '#d9e4ea';
        g.fillRect(x + 21, y, 2, 34);
        g.fillRect(x - 4, y + 34, 52, 4);
      }
    }
  }
  const texture = new CanvasTexture(canvas);
  texture.wrapS = texture.wrapT = RepeatWrapping;
  texture.colorSpace = SRGBColorSpace;
  texture.anisotropy = 4;
  return texture;
}

/** Upper-floor facade skin for the authored Art Deco models: plaster bays with framed windows. */
function heroFacadeTextures() {
  const make = (lit) => {
    const canvas = document.createElement('canvas');
    canvas.width = BAYS * 64;
    canvas.height = STOREYS * 64;
    const g = canvas.getContext('2d');
    g.fillStyle = lit ? '#000' : '#f1ece0';
    g.fillRect(0, 0, canvas.width, canvas.height);
    let seed = lit ? 41 : 23;
    const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    if (!lit) {
      // Subtle plaster mottling and weathering streaks.
      for (let i = 0; i < 70; i++) {
        const x = random() * canvas.width, y = random() * canvas.height, r = 18 + random() * 46;
        const grd = g.createRadialGradient(x, y, 0, x, y, r);
        const shade = random() > 0.5 ? '255,255,255' : '96,86,70';
        grd.addColorStop(0, `rgba(${shade},${0.025 + random() * 0.05})`);
        grd.addColorStop(1, `rgba(${shade},0)`);
        g.fillStyle = grd;
        g.fillRect(x - r, y - r, r * 2, r * 2);
      }
    }
    for (let bay = 0; bay < BAYS; bay++) {
      for (let storey = 0; storey < STOREYS; storey++) {
        const x = bay * 64, y = storey * 64;
        if (!lit) {
          // Storey shadow line, frame, glass, mullion, sill and grime.
          g.fillStyle = 'rgba(70,62,52,0.14)';
          g.fillRect(x, y + 62, 64, 2);
          g.fillStyle = 'rgba(62,56,48,0.2)';
          g.fillRect(x + 12, y + 13, 42, 39);
          g.fillStyle = '#faf7ee';
          g.beginPath();
          g.roundRect(x + 11, y + 12, 42, 37, 2);
          g.fill();
          const glass = g.createLinearGradient(x + 14, y + 15, x + 50, y + 46);
          const cool = random() > 0.35;
          glass.addColorStop(0, cool ? '#213746' : '#2c3a3a');
          glass.addColorStop(0.55, cool ? '#456a80' : '#586d61');
          glass.addColorStop(1, cool ? '#253b4c' : '#2d3c37');
          g.fillStyle = glass;
          g.fillRect(x + 14, y + 15, 36, 31);
          g.fillStyle = 'rgba(230,242,250,0.24)';
          g.beginPath();
          g.moveTo(x + 16, y + 42);
          g.lineTo(x + 30, y + 16);
          g.lineTo(x + 38, y + 16);
          g.lineTo(x + 24, y + 42);
          g.closePath();
          g.fill();
          g.fillStyle = '#f6f2e7';
          g.fillRect(x + 31, y + 15, 2, 31);
          g.fillRect(x + 14, y + 29, 36, 2);
          g.fillStyle = '#fbf8ef';
          g.fillRect(x + 8, y + 49, 48, 4);
          g.fillStyle = 'rgba(55,48,40,0.22)';
          g.fillRect(x + 10, y + 53, 44, 3);
          // Occasional half-drawn blind.
          if (random() < 0.32) {
            g.fillStyle = 'rgba(236,224,196,0.65)';
            g.fillRect(x + 14, y + 15, 36, 7 + random() * 9);
          }
          if (random() < 0.3) {
            g.fillStyle = 'rgba(70,64,54,0.08)';
            g.fillRect(x + 13, y + 56, 38, 5);
          }
        } else {
          const on = random();
          if (on < 0.46) {
            const warm = random() < 0.68;
            g.fillStyle = warm ? (random() < 0.5 ? '#ffd083' : '#ffbd6a') : random() < 0.5 ? '#9fd2f2' : '#b8d9e8';
            g.fillRect(x + 14, y + 15, 36, 31);
            g.fillStyle = warm ? 'rgba(90,52,18,0.45)' : 'rgba(20,44,64,0.42)';
            const blind = 6 + random() * 16;
            g.fillRect(x + 14, y + 15, 36, blind);
            g.fillRect(x + 31, y + 15, 2, 31);
            g.fillRect(x + 14, y + 29, 36, 2);
            if (random() < 0.4) g.fillRect(x + 14, y + 40, 36, 6);
          }
        }
      }
    }
    const texture = new CanvasTexture(canvas);
    texture.wrapS = texture.wrapT = RepeatWrapping;
    texture.colorSpace = SRGBColorSpace;
    texture.anisotropy = 4;
    return texture;
  };
  return { day: make(false), lit: make(true) };
}

/** Box standing on the ground, its wall UVs in window bays (4 m wide, one floor = 3.5 m), vertex-coloured. */
function block(width, height, depth, x, y, z, rotationY, color) {
  const geometry = new BoxGeometry(width, height, depth);
  const uv = geometry.getAttribute('uv');
  const normal = geometry.getAttribute('normal');
  for (let i = 0; i < uv.count; i++) {
    const roof = Math.abs(normal.getY(i)) > 0.5;
    const span = Math.abs(normal.getX(i)) > 0.5 ? depth : width;
    if (roof) uv.setXY(i, 0.02, 0.02);
    else
      uv.setXY(
        i,
        (uv.getX(i) * Math.max(1, Math.round(span / 4))) / BAYS,
        (uv.getY(i) * Math.max(1, Math.round(height / 3.5))) / STOREYS,
      );
  }
  const c = new Color(color);
  const colors = new Float32Array(uv.count * 3);
  for (let i = 0; i < uv.count; i++) c.toArray(colors, i * 3);
  geometry.setAttribute('color', new Float32BufferAttribute(colors, 3));
  geometry.rotateY(rotationY);
  geometry.translate(x, y + height / 2, z);
  return geometry;
}

/** One InstancedMesh per primitive of a loaded model; `placements` are world matrices. */
function instanceModel(group, model, placements, castShadow = true) {
  if (!model || !placements.length) return;
  model.updateMatrixWorld(true);
  model.traverse((node) => {
    if (!node.isMesh) return;
    const mesh = new InstancedMesh(node.geometry, node.material, placements.length);
    const m = new Matrix4();
    placements.forEach((p, i) => mesh.setMatrixAt(i, m.multiplyMatrices(p, node.matrixWorld)));
    mesh.castShadow = castShadow;
    mesh.receiveShadow = true;
    mesh.computeBoundingSphere();
    group.add(mesh);
  });
}

const matrix = (x, y, z, rotationY, sx = 1, sy = sx, sz = sx) =>
  new Matrix4().compose(
    new Vector3(x, y, z),
    new Quaternion().setFromEuler(new Euler(0, rotationY, 0)),
    new Vector3(sx, sy, sz),
  );

export function buildViceCity(scene, physics, ground) {
  const { data, models } = viceAssets;
  const group = new Group();
  group.name = 'vice-city';
  const sm = surfaceTextures();
  const heroStuccoNormal = tiled(sm.stuccoNormal, 2, 2);
  const heroRoofNormal = tiled(sm.roofNormal, 2, 2);
  const heroRoofRoughness = tiled(sm.roofRoughness, 2, 2);
  const glowMaterials = [];
  const seenMaterials = new Set();

  // Upgrade the authored Art Deco GLB materials without touching their geometry.
  // Only models with UVs receive generated surface maps.
  const enhanceMaterial = (mat, hasUv) => {
    if (seenMaterials.has(mat)) return mat;
    seenMaterials.add(mat);
    const name = mat.name || '';
    if (mat.isMeshStandardMaterial) {
      if (hasUv && /Roof/i.test(name)) {
        mat.normalMap = heroRoofNormal;
        mat.normalScale.set(0.4, 0.4);
        mat.roughnessMap = heroRoofRoughness;
        mat.roughness = 1;
        mat.envMapIntensity = 0.6;
      } else if (hasUv && /Stucco|Miami|Trim|BaseDark|WindowFrame|Pastel/i.test(name)) {
        mat.normalMap = heroStuccoNormal;
        mat.normalScale.set(0.32, 0.32);
        mat.roughness = /Trim/i.test(name) ? 0.62 : Math.min(0.93, Math.max(0.64, (mat.roughness ?? 0.8) + 0.04));
        mat.envMapIntensity = 0.85;
      }
      if (/Chrome|Brass|Gold/i.test(name)) mat.envMapIntensity = 1.55;
      if (/Glass/i.test(name)) mat.envMapIntensity = 1.35;
      mat.needsUpdate = true;
    }
    if (mat.emissive && mat.emissive.r + mat.emissive.g + mat.emissive.b > 0.05) {
      const base = mat.emissiveIntensity ?? 1;
      if (base > 0) {
        const kind = /Lamp/i.test(name) ? 'lamp' : /Neon/i.test(name) ? 'neon' : /Glow|LED/i.test(name) ? 'beacon' : 'window';
        glowMaterials.push({ material: mat, base, kind });
      }
    }
    return mat;
  };
  for (const model of models.values()) {
    model.traverse((node) => {
      if (!node.isMesh) return;
      const hasUv = !!node.geometry?.getAttribute('uv');
      if (Array.isArray(node.material)) node.material = node.material.map((m) => enhanceMaterial(m, hasUv));
      else if (node.material) node.material = enhanceMaterial(node.material, hasUv);
    });
  }
  const applyGlow = (night) => {
    for (const { material, base, kind } of glowMaterials) {
      const factor =
        kind === 'lamp' ? 0.01 + 0.84 * night : kind === 'neon' ? 0.04 + 0.92 * night : kind === 'beacon' ? 0.2 + 0.75 * night : 0.02 + 0.88 * night;
      material.emissiveIntensity = base * factor;
    }
  };
  applyGlow(0);
  const chunks = new Map(); // spatial chunks keep frustum culling effective
  const chunk = (x, z) => {
    const key = `${Math.floor(x / 220)}:${Math.floor(z / 220)}`;
    if (!chunks.has(key)) chunks.set(key, { walls: [], trim: [], neon: [], facade: [] });
    return chunks.get(key);
  };
  const clear = (x, z, margin) => ground.roadDistance(x, z) > margin;
  const collider = (x, y, z, hx, hy, hz, rotationY) =>
    physics.createCollider(
      RAPIER.ColliderDesc.cuboid(hx, hy, hz)
        .setTranslation(x, y, z)
        .setRotation(new Quaternion().setFromAxisAngle(UP, rotationY)),
    );

  const decoModels = ['artdeco_hotel_colony', 'artdeco_hotel_cavalier', 'artdeco_palms_plaza', 'artdeco_club_vice'];
  const heroPlacements = decoModels.map(() => []);
  const hsh = (lx, lz, n) => {
    const v = Math.sin(lx * 1.37 + lz * 2.11 + n * 3.3) * 43758.5453;
    return v - Math.floor(v);
  };
  const localPoint = (x, z, rotationY, ox, oz) => {
    const cs = Math.cos(rotationY), sn = Math.sin(rotationY);
    return [x + ox * cs + oz * sn, z - ox * sn + oz * cs];
  };
  const facadeTextures = heroFacadeTextures();
  const facadeMaterial = new MeshStandardMaterial({
    vertexColors: true,
    map: facadeTextures.day,
    emissiveMap: facadeTextures.lit,
    emissive: 0xffffff,
    emissiveIntensity: 0.02,
    roughness: 0.84,
    roughnessMap: tiled(sm.stuccoRoughness, 2, 2),
    normalMap: tiled(sm.stuccoNormal, 2, 2),
    normalScale: new Vector2(0.32, 0.32),
    envMapIntensity: 0.8,
  });
  facadeMaterial.name = 'HeroFacade';
  glowMaterials.push({ material: facadeMaterial, base: 1, kind: 'window' });
  const facadePanel = (panelWidth, panelHeight, wx, wy, wz, rotationY, faceRotation, color) => {
    const geometry = new PlaneGeometry(panelWidth, panelHeight);
    const uv = geometry.getAttribute('uv');
    const bays = Math.max(1, Math.round(panelWidth / 4));
    const floors = Math.max(1, Math.round(panelHeight / 3.5));
    const pos = geometry.getAttribute('position');
    const colors = new Float32Array(pos.count * 3);
    const c = new Color(color);
    for (let i = 0; i < uv.count; i++) {
      uv.setXY(i, (uv.getX(i) * bays) / BAYS, (uv.getY(i) * floors) / STOREYS);
      c.toArray(colors, i * 3);
    }
    geometry.setAttribute('color', new Float32BufferAttribute(colors, 3));
    geometry.rotateY(rotationY + faceRotation);
    geometry.translate(wx, wy, wz);
    return geometry;
  };
  let heroCount = 0, blockCount = 0, detailCount = 0;

  for (const [lx, lz, rotationY, width, depth, height, stucco, trim, neon, archetype] of data.buildings) {
    const x = lx + VICE.ox;
    const z = lz + VICE.oz;
    const turned = Math.abs(Math.sin(rotationY)) > 0.7;
    const halfX = (turned ? depth : width) / 2;
    const halfZ = (turned ? width : depth) / 2;
    // Skip anything that would stand on a street of this layout.
    if (!clear(x, z, Math.min(halfX, halfZ) + 8.5)) continue;
    collider(x, GROUND + height / 2, z, width / 2, height / 2, depth / 2, rotationY);

    // Buildings facing Ocean Drive use the detailed Art Deco models.
    if (lx > -75 && lx < 60) {
      const index = heroCount++ % decoModels.length;
      const model = models.get(decoModels[index]);
      const size = (model.userData.size ??= measure(model));
      heroPlacements[index].push(matrix(x, GROUND, z, rotationY, width / size.x, height / size.y, depth / size.z));
      // Ground-floor Art Deco base for the authored models: plinth, string
      // course, corner pilasters and a street-side canopy. Kept low so stepped
      // rooftops of the GLBs never get a floating frame around them.
      const hc = chunk(x, z);
      hc.trim.push(block(width + 0.36, 0.72, depth + 0.36, x, GROUND, z, rotationY, '#56514c'));
      hc.trim.push(block(width + 0.3, 0.22, depth + 0.3, x, GROUND + 3.72, z, rotationY, trim));
      for (const [sx, sz] of [[-1, -1], [-1, 1], [1, -1], [1, 1]]) {
        const [px, pz] = localPoint(x, z, rotationY, sx * (width / 2 - 0.06), sz * (depth / 2 - 0.06));
        hc.trim.push(block(0.42, 3.05, 0.42, px, GROUND + 0.66, pz, rotationY, trim));
      }
      const face = hsh(lx, lz, 1) > 0.5 ? 1 : -1;
      const [ax, az] = localPoint(x, z, rotationY, 0, face * (depth / 2 + 0.3));
      hc.trim.push(block(width * 0.62, 0.16, 0.66, ax, GROUND + 3.04, az, rotationY, trim));
      const ox = (hsh(lx, lz, 2) - 0.5) * width * 0.28;
      const oz = (hsh(lx, lz, 3) - 0.5) * depth * 0.18;
      const [rx, rz] = localPoint(x, z, rotationY, ox, oz);
      if (height < 9) hc.trim.push(block(2.1 + hsh(lx, lz, 4) * 0.8, 0.85, 1.6, rx, GROUND + height + 0.02, rz, rotationY, '#7e8386'));
      // Upper-floor window bays on all four faces replace the stretched blank
      // walls of the scaled GLBs. Kept on the wider podium so stepped roofs
      // never leave a floating panel; the ground floor stays model-authored.
      const panelH = Math.min(height - 5.0, 8.0);
      if (panelH > 2.4) {
        const inset = 0.4,
          offset = 0.06,
          py = GROUND + 4.06 + panelH / 2;
        const [zx, zz] = localPoint(x, z, rotationY, 0, depth / 2 + offset);
        hc.facade.push(facadePanel(width - inset * 2, panelH, zx, py, zz, rotationY, 0, stucco));
        const [bz, bzz] = localPoint(x, z, rotationY, 0, -depth / 2 - offset);
        hc.facade.push(facadePanel(width - inset * 2, panelH, bz, py, bzz, rotationY, Math.PI, stucco));
        const [rxp, rzp] = localPoint(x, z, rotationY, width / 2 + offset, 0);
        hc.facade.push(facadePanel(depth - inset * 2, panelH, rxp, py, rzp, rotationY, Math.PI / 2, stucco));
        const [lxm, lzm] = localPoint(x, z, rotationY, -width / 2 - offset, 0);
        hc.facade.push(facadePanel(depth - inset * 2, panelH, lxm, py, lzm, rotationY, -Math.PI / 2, stucco));
        detailCount += 4;
      }
      detailCount += 8;
      continue;
    }
    blockCount++;
    const c = chunk(x, z);
    c.walls.push(block(width, height, depth, x, GROUND, z, rotationY, stucco));
    // Parapet cap, dark stone plinth and Art Deco floor courses.
    c.trim.push(block(width + 0.7, 0.45, depth + 0.7, x, GROUND + height, z, rotationY, trim));
    c.trim.push(block(width + 0.28, 0.68, depth + 0.28, x, GROUND, z, rotationY, '#5b5854'));
    c.trim.push(block(width + 0.55, 0.26, depth + 0.55, x, GROUND + 3.6, z, rotationY, trim));
    detailCount += 3;
    const floors = Math.round(height / 3.5);
    for (let fl = 2; fl < floors; fl++) {
      const yy = GROUND + 3.6 + (fl - 1) * 3.5;
      if (yy < GROUND + height - 1.2) {
        c.trim.push(block(width + 0.34, 0.14, depth + 0.34, x, yy, z, rotationY, trim));
        detailCount++;
      }
    }
    // Four corner piers give the block a stronger vertical rhythm.
    for (const [sx, sz] of [[-1, -1], [-1, 1], [1, -1], [1, 1]]) {
      const [px, pz] = localPoint(x, z, rotationY, sx * (width / 2 - 0.12), sz * (depth / 2 - 0.12));
      c.trim.push(block(0.5, height - 0.68, 0.5, px, GROUND + 0.68, pz, rotationY, trim));
      detailCount++;
    }
    // A projecting canopy / balcony ledge on one street-facing long side.
    const face = hsh(lx, lz, 1) > 0.5 ? 1 : -1;
    const [ax, az] = localPoint(x, z, rotationY, 0, face * (depth / 2 + 0.26));
    c.trim.push(block(width * 0.72, 0.16, 0.62, ax, GROUND + 3.02, az, rotationY, trim));
    detailCount++;
    // Rooftop plant: AC housing and an occasional vent stack.
    const ox = (hsh(lx, lz, 2) - 0.5) * width * 0.34;
    const oz = (hsh(lx, lz, 3) - 0.5) * depth * 0.22;
    const [rx, rz] = localPoint(x, z, rotationY, ox, oz);
    c.trim.push(block(2.3 + hsh(lx, lz, 4) * 1.1, 0.9, 1.7, rx, GROUND + height + 0.12, rz, rotationY, '#7e8386'));
    if (hsh(lx, lz, 5) > 0.42) {
      const [vx, vz] = localPoint(x, z, rotationY, ox + 2.0, oz - 1.5);
      c.trim.push(block(0.42, 1.5, 0.42, vx, GROUND + height + 0.82, vz, rotationY, '#64696c'));
    }
    detailCount += 2;
    c.trim.push(block(width * 0.4, 1.4, depth * 0.3, x, GROUND + height + 0.4, z, rotationY, stucco));
    c.neon.push(block(width + 0.8, 0.12, depth + 0.8, x, GROUND + height - 0.5, z, rotationY, neon));
    if (archetype === 'neon_club') c.neon.push(block(width + 0.3, 0.14, depth + 0.3, x, GROUND + 3.9, z, rotationY, neon));
  }
  decoModels.forEach((name, i) => instanceModel(group, models.get(name), heroPlacements[i]));

  const dayMap = windowTexture(false);
  const walls = new MeshStandardMaterial({
    vertexColors: true, map: dayMap, emissiveMap: windowTexture(true), emissive: 0xffffff,
    emissiveIntensity: 0, roughness: 0.96,
    roughnessMap: tiled(sm.stuccoRoughness, 4, 4),
    normalMap: tiled(sm.stuccoNormal, 4, 4),
    normalScale: new Vector2(0.35, 0.35),
    envMapIntensity: 0.8,
  });
  const trimMaterial = new MeshStandardMaterial({ vertexColors: true, roughness: 0.72, envMapIntensity: 0.7 });
  const neonMaterial = new MeshStandardMaterial({ vertexColors: true, emissive: 0xffffff, emissiveIntensity: 0.2 });
  // Neon glows in its own colour.
  neonMaterial.onBeforeCompile = (shader) => {
    shader.fragmentShader = shader.fragmentShader.replace(
      '#include <emissivemap_fragment>',
      'totalEmissiveRadiance *= vColor.rgb;',
    );
  };
  for (const c of chunks.values()) {
    for (const [key, material] of [['walls', walls], ['trim', trimMaterial], ['neon', neonMaterial], ['facade', facadeMaterial]]) {
      if (!c[key].length) continue;
      const mesh = new Mesh(mergeGeometries(c[key]), material);
      c[key].forEach((g) => g.dispose());
      mesh.castShadow = key === 'walls';
      if (key === 'facade') mesh.castShadow = false;
      mesh.receiveShadow = true;
      group.add(mesh);
    }
  }

  // Palms (every second record of the very dense source set), lamps, sea wall and pickup totems.
  const palmNames = ['palm_tall_curved', 'palm_medium_lean', 'palm_cluster'];
  const palmHeights = [10.5, 8, 9.2];
  const palms = palmNames.map(() => []);
  data.palms.forEach(([lx, lz, height, rotationY], i) => {
    const x = lx + VICE.ox;
    const z = lz + VICE.oz;
    if (i % 2 || !clear(x, z, 7.2)) return;
    const kind = i % 7 === 0 ? 2 : (i >> 1) % 2;
    palms[kind].push(matrix(x, ground.heightAt(x, z), z, rotationY, height / palmHeights[kind]));
    collider(x, GROUND + 2, z, 0.25, 2, 0.25, 0);
  });
  palmNames.forEach((name, i) => instanceModel(group, models.get(name), palms[i]));

  const lamps = [];
  const lampWorld = [];
  data.lamps.forEach(([lx, lz, rotationY], i) => {
    const x = lx + VICE.ox;
    const z = lz + VICE.oz;
    if (i % 3 || !clear(x, z, 6.8)) return;
    const gy = ground.heightAt(x, z);
    lamps.push(matrix(x, gy, z, rotationY));
    lampWorld.push({ x, y: gy + 4.9, z });
    collider(x, GROUND + 2.5, z, 0.15, 2.5, 0.15, 0);
  });
  instanceModel(group, models.get('streetlamp_artdeco'), lamps, false);

  // Bounded shadowless practical lights follow the camera between the nearest
  // lamp posts. They are created once (no shader recompiles or light churn).
  const LAMP_POOL = 5;
  const LAMP_INTENSITY = 62;
  const lampLights = [];
  for (let i = 0; i < LAMP_POOL; i++) {
    const light = new PointLight(0xffd6a0, 0, 30, 2);
    group.add(light);
    lampLights.push(light);
  }
  let lightFrame = 0;
  let nightLevel = 0;
  const lastLightPos = new Vector3(1e9, 0, 0);
  onFrame((state) => {
    const eye = state.camera?.position ?? state.focus;
    if (!eye) return;
    nightLevel = state.night;
    lightFrame++;
    const moved = eye.distanceToSquared(lastLightPos) > 16;
    if (lightFrame % 12 !== 0 && !moved) {
      for (const light of lampLights) light.intensity = nightLevel * LAMP_INTENSITY;
      return;
    }
    lastLightPos.copy(eye);
    const nearest = lampWorld
      .map((p) => ({ p, d: (p.x - eye.x) * (p.x - eye.x) + (p.z - eye.z) * (p.z - eye.z) }))
      .sort((a, b) => a.d - b.d)
      .slice(0, LAMP_POOL);
    for (let i = 0; i < LAMP_POOL; i++) {
      const light = lampLights[i];
      if (nearest[i]) {
        light.position.set(nearest[i].p.x, nearest[i].p.y, nearest[i].p.z);
        light.intensity = nightLevel * LAMP_INTENSITY;
      } else light.intensity = 0;
    }
  });

  const wall = [];
  for (let lz = VICE_LAND.z0 + 4; lz < VICE_LAND.z1; lz += 4) {
    if (Math.abs(lz % 110) < 8) continue; // openings down to the beach
    wall.push(matrix(VICE.ox + 14, GROUND, lz + VICE.oz, Math.PI / 2));
    collider(VICE.ox + 14, GROUND + 0.45, lz + VICE.oz, 0.22, 0.45, 2, 0);
  }
  instanceModel(group, models.get('beach_seawall_4m'), wall, false);
  instanceModel(
    group,
    models.get('cybercab_pickup_totem'),
    VICE_PLACES.map((p) => matrix(p.x + 7, GROUND, p.z + (p.z % 2 ? 4.5 : -4.5), 0)),
  );

  // Café terraces.
  const shapes = {
    terrace_chair: new BoxGeometry(0.55, 0.9, 0.55).translate(0, 0.45, 0),
    terrace_table: new CylinderGeometry(0.55, 0.12, 0.75, 10).translate(0, 0.38, 0),
    terrace_umbrella: new CylinderGeometry(0.02, 1.4, 0.5, 10).translate(0, 2.35, 0),
    terrace_partition: new BoxGeometry(1.6, 0.8, 0.08).translate(0, 0.4, 0),
    bench: new BoxGeometry(1.8, 0.5, 0.6).translate(0, 0.45, 0),
  };
  const furnitureMaterial = new MeshStandardMaterial({ roughness: 0.6 });
  for (const [kind, geometry] of Object.entries(shapes)) {
    const items = data.furniture.filter(([k, x, z]) => k === kind && clear(x + VICE.ox, z + VICE.oz, 6.6));
    if (!items.length) continue;
    const mesh = new InstancedMesh(geometry, furnitureMaterial, items.length);
    items.forEach(([, x, z, rotationY, color], i) => {
      mesh.setMatrixAt(i, matrix(x + VICE.ox, GROUND, z + VICE.oz, rotationY));
      mesh.setColorAt(i, new Color(color));
    });
    mesh.computeBoundingSphere();
    group.add(mesh);
  }

  scene.add(group);
  return {
    group,
    setNight(night) {
      walls.emissiveIntensity = night * 0.82;
      neonMaterial.emissiveIntensity = 0.18 + night * 2.2;
      applyGlow(night);
      for (const light of lampLights) light.intensity = night * LAMP_INTENSITY;
    },
    diagnostics() {
      return {
        buildings: blockCount,
        heroBuildings: heroCount,
        detailPieces: detailCount,
        lampPositions: lampWorld.length,
        practicalLights: lampLights.length,
        glowMaterials: glowMaterials.length,
        chunks: chunks.size,
      };
    },
  };
}

function measure(model) {
  model.updateMatrixWorld(true);
  const min = new Vector3(Infinity, Infinity, Infinity);
  const max = new Vector3(-Infinity, -Infinity, -Infinity);
  model.traverse((node) => {
    if (!node.isMesh) return;
    node.geometry.computeBoundingBox();
    const box = node.geometry.boundingBox.clone().applyMatrix4(node.matrixWorld);
    min.min(box.min);
    max.max(box.max);
  });
  return max.sub(min);
}
