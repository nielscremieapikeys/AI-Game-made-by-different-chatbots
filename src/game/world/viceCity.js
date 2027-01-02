// Renders Vice Coast: Art Deco buildings with neon, palms, street lamps, café terraces and sea wall.
import {
  BoxGeometry, CanvasTexture, Color, CylinderGeometry, Euler, Float32BufferAttribute, Group, InstancedMesh, Matrix4, Mesh,
  MeshStandardMaterial, PointLight, Quaternion, RepeatWrapping, SRGBColorSpace, Vector3,
} from 'three';
import RAPIER from '@dimforge/rapier3d-compat';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { viceAssets } from './viceData.js';
import { VICE, VICE_LAND, VICE_PLACES } from './viceLayout.js';
import { pbrLibrary } from '../render/pbrMaterials.js';
import { CYBERCAB_ROBOTAXI_STOPS } from '../robotaxi/cybercabStops.js';
import { addContactDecalBatch } from '../render/contactShadows.js';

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

/** One instanced totem batch with per-stop beacon tint. */
function instanceModelTinted(group, model, placements, colors, castShadow = true) {
  if (!model || !placements.length) return;
  model.updateMatrixWorld(true);
  model.traverse((node) => {
    if (!node.isMesh) return;
    const mesh = new InstancedMesh(node.geometry, node.material, placements.length);
    const composed = new Matrix4();
    placements.forEach((placement, index) => {
      mesh.setMatrixAt(index, composed.multiplyMatrices(placement, node.matrixWorld));
      mesh.setColorAt(index, new Color(colors[index] ?? '#ffffff'));
    });
    mesh.castShadow = castShadow;
    mesh.receiveShadow = true;
    mesh.computeBoundingSphere();
    mesh.instanceMatrix.needsUpdate = true;
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
    group.add(mesh);
  });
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
function instanceModel(group, model, placements, castShadow = true, transformMaterial = null) {
  if (!model || !placements.length) return;
  model.updateMatrixWorld(true);
  model.traverse((node) => {
    if (!node.isMesh) return;
    const material = transformMaterial
      ? Array.isArray(node.material)
        ? node.material.map(transformMaterial)
        : transformMaterial(node.material)
      : node.material;
    const mesh = new InstancedMesh(node.geometry, material, placements.length);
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
  const chunks = new Map(); // spatial chunks keep frustum culling effective
  const chunk = (x, z) => {
    const key = `${Math.floor(x / 220)}:${Math.floor(z / 220)}`;
    if (!chunks.has(key)) chunks.set(key, { walls: [], trim: [], neon: [] });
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
  let heroCount = 0;
  let placedBuildingCount = 0;
  let heroBuildingCount = 0;
  let blockBuildingCount = 0;
  const contactItems = [];

  for (const [lx, lz, rotationY, width, depth, height, stucco, trim, neon, archetype] of data.buildings) {
    const x = lx + VICE.ox;
    const z = lz + VICE.oz;
    const turned = Math.abs(Math.sin(rotationY)) > 0.7;
    const halfX = (turned ? depth : width) / 2;
    const halfZ = (turned ? width : depth) / 2;
    // Skip anything that would stand on a street of this layout.
    if (!clear(x, z, Math.min(halfX, halfZ) + 8.5)) continue;
    placedBuildingCount++;
    collider(x, GROUND + height / 2, z, width / 2, height / 2, depth / 2, rotationY);
    // Soft ground-contact AO halo around the building footprint.
    contactItems.push({ x, y: GROUND, z, rotationY, width: width * 1.16, length: depth * 1.16 });

    // Buildings facing Ocean Drive use the detailed Art Deco models.
    if (lx > -75 && lx < 60) {
      const index = heroCount++ % decoModels.length;
      const model = models.get(decoModels[index]);
      const size = (model.userData.size ??= measure(model));
      heroPlacements[index].push(matrix(x, GROUND, z, rotationY, width / size.x, height / size.y, depth / size.z));
      heroBuildingCount++;
      continue;
    }
    const c = chunk(x, z);
    c.walls.push(block(width, height, depth, x, GROUND, z, rotationY, stucco));
    c.trim.push(block(width + 0.7, 0.45, depth + 0.7, x, GROUND + height, z, rotationY, trim));
    c.trim.push(block(width + 0.5, 0.25, depth + 0.5, x, GROUND + 3.6, z, rotationY, trim));
    c.trim.push(block(width * 0.4, 1.4, depth * 0.3, x, GROUND + height + 0.4, z, rotationY, stucco));
    c.neon.push(block(width + 0.8, 0.12, depth + 0.8, x, GROUND + height - 0.5, z, rotationY, neon));
    if (archetype === 'neon_club') c.neon.push(block(width + 0.3, 0.14, depth + 0.3, x, GROUND + 3.9, z, rotationY, neon));
    blockBuildingCount++;
  }
  decoModels.forEach((name, i) => instanceModel(group, models.get(name), heroPlacements[i]));

  const dayMap = windowTexture(false);
  const walls = new MeshStandardMaterial({
    vertexColors: true, map: dayMap, emissiveMap: windowTexture(true), emissive: 0xffffff,
    emissiveIntensity: 0, roughness: 0.82,
  });
  const trimMaterial = new MeshStandardMaterial({ vertexColors: true, roughness: 0.65 });
  const neonMaterial = new MeshStandardMaterial({ vertexColors: true, emissive: 0xffffff, emissiveIntensity: 0.2 });
  // Module 6: stucco facades (day/night window atlas preserved) and stone trim.
  (pbrLibrary.enhance(walls, 'stucco', { maps: ['normal', 'roughness'] }),
    pbrLibrary.enhance(trimMaterial, 'stone', { maps: ['normal', 'roughness'] }));
  // Neon glows in its own colour.
  neonMaterial.onBeforeCompile = (shader) => {
    shader.fragmentShader = shader.fragmentShader.replace(
      '#include <emissivemap_fragment>',
      'totalEmissiveRadiance *= vColor.rgb;',
    );
  };
  for (const c of chunks.values()) {
    for (const [key, material] of [['walls', walls], ['trim', trimMaterial], ['neon', neonMaterial]]) {
      if (!c[key].length) continue;
      const mesh = new Mesh(mergeGeometries(c[key]), material);
      c[key].forEach((g) => g.dispose());
      mesh.castShadow = key === 'walls';
      mesh.receiveShadow = true;
      group.add(mesh);
    }
  }

  // Render the complete source placement set with GPU instancing. Collision proxies
  // remain deliberately sampled to keep the static Rapier broad phase lightweight.
  // Species come from the source records, not from an index-based pseudo-random pattern.
  const palmNames = ['palm_tall_curved', 'palm_medium_lean', 'palm_cluster'];
  const palmHeights = [10.5, 8, 9.2];
  const palmSpecies = {
    royal_palm: { model: 0, referenceHeight: palmHeights[0] },
    coconut_palm: { model: 1, referenceHeight: palmHeights[1] },
    fan_palm: { model: 2, referenceHeight: palmHeights[2] },
  };
  const palms = palmNames.map(() => []);
  const placedPalmSpecies = { royal_palm: 0, coconut_palm: 0, fan_palm: 0 };
  let placedPalmCount = 0;
  let palmColliderCount = 0;
  data.palms.forEach(([lx, lz, height, rotationY, sourceSpecies], i) => {
    const x = lx + VICE.ox;
    const z = lz + VICE.oz;
    if (!clear(x, z, 7.2)) return;
    const variant = palmSpecies[sourceSpecies];
    if (!variant) return;
    palms[variant.model].push(matrix(
      x, ground.heightAt(x, z), z, rotationY, height / variant.referenceHeight,
    ));
    placedPalmCount++;
    placedPalmSpecies[sourceSpecies]++;
    const palmContact = 4.8 * (height / variant.referenceHeight);
    contactItems.push({ x, y: ground.heightAt(x, z), z, rotationY: 0, width: palmContact, length: palmContact });
    // Keep approximately the former collision density while displaying every palm.
    if (i % 2 === 0) {
      collider(x, GROUND + 2, z, 0.25, 2, 0.25, 0);
      palmColliderCount++;
    }
  });
  palmNames.forEach((name, i) => instanceModel(group, models.get(name), palms[i]));

  const lamps = [];
  const lampPositions = [];
  let lampColliderCount = 0;
  data.lamps.forEach(([lx, lz, rotationY], i) => {
    const x = lx + VICE.ox;
    const z = lz + VICE.oz;
    if (!clear(x, z, 6.8)) return;
    const y = ground.heightAt(x, z);
    lamps.push(matrix(x, y, z, rotationY));
    lampPositions.push({ x, y, z });
    contactItems.push({ x, y, z, rotationY: 0, width: 1.5, length: 1.5 });
    // Full visual density, with the old one-in-three collision sampling retained.
    if (i % 3 === 0) {
      collider(x, GROUND + 2.5, z, 0.15, 2.5, 0.15, 0);
      lampColliderCount++;
    }
  });
  // The source GLB has a KHR_materials_emissive_strength lamp core (14x).
  // Clone only that material so the bulbs can follow the shared day/night cycle
  // without mutating the cached source model or affecting other GLB instances.
  const lampGlowMaterials = [];
  instanceModel(group, models.get('streetlamp_artdeco'), lamps, false, (sourceMaterial) => {
    if (sourceMaterial.name !== 'M_Lamp_Glow') return sourceMaterial;
    const material = sourceMaterial.clone();
    material.userData.dayNightBaseEmissiveIntensity = material.emissiveIntensity;
    material.emissiveIntensity = 0;
    lampGlowMaterials.push(material);
    return material;
  });

  // A small pool of warm point lights follows the nearest street lamps.
  // This avoids hundreds of expensive lights while keeping the street around
  // the player naturally illuminated at night. These lights never cast shadows.
  const streetLights = Array.from({ length: 12 }, () => {
    const light = new PointLight(0xffd3a0, 0, 38, 2);
    light.position.set(0, -100, 0);
    group.add(light);
    return light;
  });
  const lightFocus = new Vector3(Infinity, 0, Infinity);
  let lightRefresh = 0;
  let activeLampIndices = [];
  let activeLampDistances = [];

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
  pbrLibrary.enhance(furnitureMaterial, 'plastic', { maps: ['normal', 'roughness'] });
  let placedFurnitureCount = 0;
  for (const [kind, geometry] of Object.entries(shapes)) {
    const items = data.furniture.filter(([k, x, z]) => k === kind && clear(x + VICE.ox, z + VICE.oz, 6.6));
    if (!items.length) continue;
    placedFurnitureCount += items.length;
    const mesh = new InstancedMesh(geometry, furnitureMaterial, items.length);
    items.forEach(([, x, z, rotationY, color], i) => {
      mesh.setMatrixAt(i, matrix(x + VICE.ox, GROUND, z + VICE.oz, rotationY));
      mesh.setColorAt(i, new Color(color));
      contactItems.push({
        x: x + VICE.ox, y: GROUND, z: z + VICE.oz, rotationY,
        width: kind === `bench` ? 2.2 : 1.2, length: kind === `bench` ? 1.0 : 1.2,
      });
    });
    mesh.computeBoundingSphere();
    group.add(mesh);
  }

  // Each source-authored Robotaxi waiting area gets its real pickup totem.
  // The beacon tint is per-instance, so all ten stops share one efficient GLB batch.
  const pickupTotem = models.get('cybercab_pickup_totem');
  const pickupTotemSize = pickupTotem ? measure(pickupTotem) : new Vector3();
  const pickupTotemScale = pickupTotemSize.y > 0 ? 2.0 / pickupTotemSize.y : 1;
  const pickupTotemPlacements = [];
  const pickupTotemColors = [];
  for (const stop of CYBERCAB_ROBOTAXI_STOPS) {
    const wait = stop.passengerWaitArea;
    const x = wait.center.x;
    const z = wait.center.z;
    pickupTotemPlacements.push(
      matrix(x, ground.heightAt(x, z), z, wait.rotationY, pickupTotemScale),
    );
    pickupTotemColors.push(stop.beaconColor);
    contactItems.push({ x, y: ground.heightAt(x, z), z, rotationY: 0, width: 1.8, length: 1.8 });
  }
  instanceModelTinted(group, pickupTotem, pickupTotemPlacements, pickupTotemColors);
  const placedRobotaxiStopTotemCount = pickupTotem ? pickupTotemPlacements.length : 0;

  addContactDecalBatch(group, contactItems, { name: `viceContactAO` });
  scene.add(group);
  return {
    group,
    wetSurfaces: [walls, trimMaterial],
    cityDiagnostics() {
      return {
        sourceBuildingCount: data.buildings.length,
        placedBuildingCount,
        heroBuildingCount,
        blockBuildingCount,
        sourcePalmCount: data.palms.length,
        placedPalmCount,
        placedPalmSpecies: { ...placedPalmSpecies },
        palmColliderCount,
        sourceLampCount: data.lamps.length,
        placedLampCount: lampPositions.length,
        lampColliderCount,
        sourceFurnitureCount: data.furniture.length,
        placedFurnitureCount,
        sourceRobotaxiStopCount: CYBERCAB_ROBOTAXI_STOPS.length,
        placedRobotaxiStopTotemCount,
        chunks: chunks.size,
        configuredStreetLights: streetLights.length,
        lampGlowMaterialCount: lampGlowMaterials.length,
        lampGlowIntensity: lampGlowMaterials[0]?.emissiveIntensity ?? 0,
        contactDecalCount: contactItems.length,
      };
    },
    setNight(night, focus = null) {
      const nightLevel = Math.max(0, Math.min(1, Number(night) || 0));
      walls.emissiveIntensity = nightLevel * 0.75;
      neonMaterial.emissiveIntensity = 0.2 + nightLevel * 2.4;
      for (const material of lampGlowMaterials) {
        material.emissiveIntensity = material.userData.dayNightBaseEmissiveIntensity * nightLevel;
      }
      for (const light of streetLights) light.intensity = nightLevel * 18;

      if (!focus || !lampPositions.length) return;
      const now = performance.now();
      if (now - lightRefresh < 450 && lightFocus.distanceToSquared(focus) < 144) return;

      lightRefresh = now;
      lightFocus.copy(focus);
      const nearest = lampPositions
        .map((lamp, index) => ({
          index,
          distanceSq: (lamp.x - focus.x) ** 2 + (lamp.z - focus.z) ** 2,
        }))
        .sort((a, b) => a.distanceSq - b.distanceSq)
        .slice(0, streetLights.length);

      activeLampIndices = nearest.map(({ index }) => index);
      activeLampDistances = nearest.map(({ distanceSq }) => Math.sqrt(distanceSq));
      streetLights.forEach((light, index) => {
        const lamp = lampPositions[nearest[index]?.index];
        if (!lamp) {
          light.position.set(0, -100, 0);
          light.intensity = 0;
          return;
        }
        light.position.set(lamp.x, lamp.y + 6.2, lamp.z);
      });
    },
    lightingDiagnostics() {
      return {
        availableLampPositions: lampPositions.length,
        activeLights: activeLampIndices.length,
        configuredLights: streetLights.length,
        totalIntensity: streetLights.reduce((sum, light) => sum + light.intensity, 0),
        nearestLampDistance: activeLampDistances.length ? Math.min(...activeLampDistances) : null,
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
