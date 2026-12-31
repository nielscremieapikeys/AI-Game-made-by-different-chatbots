import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, resolve } from 'node:path';
import { Color, DataArrayTexture, Scene } from 'three';
import { xT, yT, bT, vT } from '../src/game/ui/mapDrawing.js';
import { vA } from '../src/game/vehicles/vehiclePhysics.js';
import {
  DETAIL_RELEASE_MARGIN,
  LARGE_KINDS,
  SMALL_KINDS,
  TERRAIN_CHUNK_SIZE,
  TERRAIN_LAYER_ORDER,
  TERRAIN_QUALITY,
  TERRAIN_TEXTURE_SIZE,
  TerrainStreamer,
  buildTerrainGeometry,
  cellHasTerrain,
  clusteredFoliage,
  createDriftwoodGeometry,
  createFlowerGeometry,
  createGrassGeometry,
  createLeafTexture,
  createShellGeometry,
  createTerrainMaterial,
  createTerrainTextures,
  ej,
  getTerrainQuality,
  getTerrainTextures,
  islandRelief,
  makeRockGeometry,
  planLandscape,
  terrainBiomeAt,
  terrainCellCoords,
  terrainFragmentColor,
  terrainFragmentNormal,
  terrainFragmentPars,
  terrainFragmentRoughness,
  terrainShaderSource,
  terrainVertexColor,
  terrainVertexMain,
  terrainVertexPars,
  tj,
  urbanFlatMask,
  viceBeachDunes,
  vj,
  yj,
} from '../src/game/world/terrain.js';

const here = dirname(fileURLToPath(import.meta.url));
const root = resolve(here, '..');
const read = (rel) => readFileSync(resolve(root, rel), 'utf8');
const ground = new vA();

test('terrain shaping keeps the waterline and city flat while adding cliffs, hills and dunes', () => {
  // Coastline elevation stays at sea level, open ocean is deep, land is dry.
  for (const angle of [0, 0.8, Math.PI / 2, 2.4, Math.PI, 4.9]) {
    const r = vT(angle);
    const x = Math.cos(angle) * r;
    const z = Math.sin(angle) * r;
    assert.ok(Math.abs(yT(x, z)) < 0.5, 'shore sample sits on the shore');
    assert.ok(Math.abs(xT(x, z)) < 0.5, `waterline height must stay near sea level (${xT(x, z).toFixed(2)})`);
    assert.ok(xT(Math.cos(angle) * (r - 3), Math.sin(angle) * (r - 3)) >= 0, 'land side is not below sea level');
    assert.ok(xT(Math.cos(angle) * (r + 30), Math.sin(angle) * (r + 30)) < 0, 'sea side is below sea level');
  }
  assert.ok(xT(0, 3000) < -15, 'open ocean is deep');
  assert.ok(xT(0, 1150) === 3, 'south-shore city plateau stays at 3 m');
  assert.equal(urbanFlatMask(0, 1150, 200), 1);
  assert.equal(islandRelief(0, 1150, 200, 1, 1), 0, 'relief is removed inside the flat urban plateau');
  assert.equal(islandRelief(0, 0, 1.5, 0, 0), 0, 'relief is zero at the waterline');

  // Hills: the highest point of the island is well above the old 88 m hill.
  let maxH = -Infinity;
  let maxAt = null;
  for (let x = -1100; x <= 900; x += 20) {
    for (let z = -1100; z <= 850; z += 20) {
      const h = xT(x, z);
      assert.ok(Number.isFinite(h), `height finite at ${x},${z}`);
      if (h > maxH) {
        maxH = h;
        maxAt = [x, z];
      }
    }
  }
  assert.ok(maxH > 85, `hill relief must create real elevation (max ${maxH.toFixed(1)} at ${maxAt})`);

  // Rocky west/north coast has a cliff band; the south beach stays gentle.
  const northAngle = -Math.PI / 2;
  const southAngle = Math.PI / 2;
  const rocky = xT(Math.cos(northAngle) * (vT(northAngle) - 14), Math.sin(northAngle) * (vT(northAngle) - 14));
  const sandy = xT(Math.cos(southAngle) * (vT(southAngle) - 14), Math.sin(southAngle) * (vT(southAngle) - 14));
  assert.ok(bT(Math.cos(northAngle) * 1400, Math.sin(northAngle) * 1400) < 0.2);
  assert.ok(bT(Math.cos(southAngle) * 1400, Math.sin(southAngle) * 1400) > 0.9);
  assert.ok(rocky > sandy + 2.5, `cliff coast (${rocky.toFixed(1)} m) must be steeper than beach (${sandy.toFixed(1)} m)`);

  // Vice Coast: city plateau remains flat at 3 m, the east beach gets low dunes.
  const beachSamples = [50, 80, 110, 140, 170, 200, 230].map((z) => xT(2510, z));
  for (const h of beachSamples) assert.ok(h > 0 && h < 4.6, 'Vice beach stays gentle');
  assert.ok(Math.max(...beachSamples) - Math.min(...beachSamples) > 0.12, 'Vice beach has visible dune relief');
  assert.ok(Math.abs(viceBeachDunes(2510, 80, 52)) > 0.02 && Math.abs(viceBeachDunes(2510, 140, 52)) > 0.02);
  assert.ok(xT(2450, 100) === 3 || Math.abs(xT(2450, 100) - 3) < 0.001, 'Vice city ground is level');

  // No uphill noise in the deep seabed.
  for (let i = 0; i < 200; i++) {
    const x = -2750 + ((i * 7919) % 5500);
    const z = -2750 + ((i * 104729) % 5500);
    const h = xT(x, z);
    assert.ok(Number.isFinite(h) && h >= -22.01 && h < 160);
  }
});

test('terrain chunk geometry has consistent normals, skirts and increasing LOD detail', () => {
  const x0 = -400;
  const z0 = 1100;
  const lods = [8, 24, 44].map((segments, i) =>
    buildTerrainGeometry({ ground, x0, z0, size: TERRAIN_CHUNK_SIZE, segments, skirt: 8, lod: i }),
  );
  const [base, mid, near] = lods;
  assert.ok(base.triangles < mid.triangles && mid.triangles < near.triangles);
  assert.ok(near.topTriangles === 44 * 44 * 2);
  assert.equal(near.skirtTriangles, 8 * 44, 'four skirt edges with two triangles per segment');
  assert.ok(near.vertices > 44 * 44 && near.vertices < 44 * 44 + 1000);

  for (const lod of lods) {
    const pos = lod.geometry.getAttribute('position');
    const nrm = lod.geometry.getAttribute('normal');
    const col = lod.geometry.getAttribute('color');
    const bio = lod.geometry.getAttribute('aBiome');
    assert.equal(pos.count, lod.vertices);
    assert.equal(nrm.count, lod.vertices);
    assert.equal(col.count, lod.vertices);
    assert.equal(bio.count, lod.vertices);
    for (let i = 0; i < pos.count; i++) {
      assert.ok(Number.isFinite(pos.getX(i)) && Number.isFinite(pos.getY(i)) && Number.isFinite(pos.getZ(i)));
      const len = Math.hypot(nrm.getX(i), nrm.getY(i), nrm.getZ(i));
      assert.ok(Math.abs(len - 1) < 1e-4, 'normals are unit length');
      assert.ok(nrm.getY(i) > 0.15, 'terrain normals point mostly up');
      assert.ok(bio.getX(i) >= 0 && bio.getX(i) <= 1 && bio.getY(i) >= 0 && bio.getY(i) <= 1);
    }
    // Top vertices match the shared ground function exactly.
    const side = lod.lod === 0 ? 9 : lod.lod === 1 ? 25 : 45;
    const topVertexCount = side * side;
    for (let i = 0; i < topVertexCount; i += 11) {
      const expected = ground.heightAt(pos.getX(i), pos.getZ(i));
      assert.ok(Math.abs(pos.getY(i) - expected) < 0.01, 'vertex matches terrain height');
    }
    // Collider indices use only the top surface and match its winding (upward faces).
    assert.equal(lod.colliderIndices.length, lod.topTriangles * 3);
    let maxColliderIndex = 0;
    for (let i = 0; i < lod.colliderIndices.length; i++) maxColliderIndex = Math.max(maxColliderIndex, lod.colliderIndices[i]);
    assert.ok(maxColliderIndex < topVertexCount, 'collider ignores skirt vertices');
    let upward = 0;
    for (let t = 0; t < 90; t += 3) {
      const ia = lod.colliderIndices[t];
      const ib = lod.colliderIndices[t + 1];
      const ic = lod.colliderIndices[t + 2];
      const ax = pos.getX(ia), ay = pos.getY(ia), az = pos.getZ(ia);
      const e1x = pos.getX(ib) - ax, e1y = pos.getY(ib) - ay, e1z = pos.getZ(ib) - az;
      const e2x = pos.getX(ic) - ax, e2y = pos.getY(ic) - ay, e2z = pos.getZ(ic) - az;
      const ny = e1z * e2x - e1x * e2z;
      if (ny > 0) upward++;
    }
    assert.ok(upward > 20, 'top triangles face upward');
    assert.ok(lod.geometry.boundingSphere && lod.geometry.boundingSphere.radius > 100);
  }

  // Skirt vertices sit exactly one skirt depth below the border and skirt faces point outward.
  const pos = near.geometry.getAttribute("position");
  const idx = near.geometry.index;
  const topIndexCount = near.topTriangles * 3;
  const side = 45;
  const topVertexCount = side * side;
  assert.equal(pos.count - topVertexCount, 4 * 44 * 2, 'two skirt vertices per boundary segment');
  let borderTopMin = Infinity;
  for (let iz = 0; iz < side; iz++) {
    for (let ix = 0; ix < side; ix++) {
      if (ix === 0 || iz === 0 || ix === side - 1 || iz === side - 1) {
        borderTopMin = Math.min(borderTopMin, pos.getY(iz * side + ix));
      }
    }
  }
  let bottomMin = Infinity;
  for (let i = topVertexCount; i < pos.count; i++) bottomMin = Math.min(bottomMin, pos.getY(i));
  assert.ok(Math.abs(bottomMin - (borderTopMin - 8)) < 0.01, 'skirt hangs exactly skirtDepth below the border');
  const centreX = x0 + 100;
  const centreZ = z0 + 100;
  let outward = 0;
  let skirtChecked = 0;
  for (let t = topIndexCount; t < idx.count; t += 3) {
    const a = idx.getX(t), b = idx.getX(t + 1), c = idx.getX(t + 2);
    const ax = pos.getX(a), ay = pos.getY(a), az = pos.getZ(a);
    const e1x = pos.getX(b) - ax, e1y = pos.getY(b) - ay, e1z = pos.getZ(b) - az;
    const e2x = pos.getX(c) - ax, e2y = pos.getY(c) - ay, e2z = pos.getZ(c) - az;
    const nx = e1y * e2z - e1z * e2y;
    const ny = e1z * e2x - e1x * e2z;
    const nz = e1x * e2y - e1y * e2x;
    const len = Math.hypot(nx, ny, nz);
    assert.ok(len > 1e-6 && Math.abs(ny) < 0.01 * len, 'skirt faces are vertical');
    const mx = (pos.getX(a) + pos.getX(b) + pos.getX(c)) / 3 - centreX;
    const mz = (pos.getZ(a) + pos.getZ(b) + pos.getZ(c)) / 3 - centreZ;
    if (nx * mx + nz * mz > 0) outward++;
    skirtChecked++;
  }
  assert.equal(skirtChecked, 8 * 44);
  assert.equal(outward, skirtChecked, 'every skirt triangle faces outward');

  // Cell helper matches the terrain streamer inclusion rule.
  assert.equal(cellHasTerrain(-420, 1180), true);
  assert.equal(cellHasTerrain(-2600, 2600), false);
  assert.deepEqual(terrainCellCoords(0, TERRAIN_CHUNK_SIZE), { x0: -2800, z0: -2800 });
  for (const lod of lods) lod.geometry.dispose();
});

test('terrain material blends four PBR layers by slope, height, shore and urban masks with wetness', () => {
  assert.deepEqual(TERRAIN_LAYER_ORDER, ['grass', 'soil', 'sand', 'rock']);
  assert.ok(terrainVertexPars.includes('attribute vec3 aBiome'));
  assert.ok(terrainVertexMain.includes('vTerrainN') && terrainVertexMain.includes('vTerrainBiome'));
  const src = terrainShaderSource;
  for (const token of [
    'uTerrainAlbedo',
    'uTerrainNormal',
    'uWet',
    'uRain',
    'uTime',
    'terrainWeights',
    'terrainFbm',
    'smoothstep(0.24, 0.5, slope',
    'smoothstep(48.0, 82.0, pos.y',
    'biome.x',
    'biome.y',
    'biome.z',
    'uWet',
    'tWet',
    'roughnessFactor',
    'normal = normalize',
  ]) {
    assert.ok(src.includes(token), `terrain shader should include ${token}`);
  }
  assert.ok(src.includes('tGrassBig') && src.includes('tSoilBig') && src.includes('tRot'), 'anti-tiling second scale');
  assert.ok(!/pow\s*\(/.test(src), 'terrain shader uses no unguarded pow calls');
  assert.ok(terrainFragmentNormal.includes('viewMatrix'));

  const textures = createTerrainTextures(64);
  const material = createTerrainMaterial(textures);
  assert.equal(material.vertexColors, true);
  assert.equal(material.roughness, 1);
  assert.equal(material.metalness, 0);
  assert.ok(material.envMapIntensity > 0);
  assert.equal(material.userData.terrain, material.terrainUniforms);
  assert.equal(material.terrainUniforms.uTerrainAlbedo.value, textures.albedo);
  assert.equal(material.terrainUniforms.uTerrainNormal.value, textures.normal);
  assert.equal(typeof material.onBeforeCompile, 'function');
  // Simulate Three's compile step: hooks are injected and shared uniform objects are reused.
  const shader = {
    uniforms: {},
    vertexShader: '#include <common>\n#include <begin_vertex>',
    fragmentShader:
      '#include <common>\n#include <color_fragment>\n#include <roughnessmap_fragment>\n#include <normal_fragment_maps>',
  };
  material.onBeforeCompile(shader);
  assert.equal(shader.uniforms.uTerrainAlbedo, material.terrainUniforms.uTerrainAlbedo);
  assert.equal(shader.uniforms.uWet, material.terrainUniforms.uWet);
  assert.ok(shader.vertexShader.includes('vTerrainPos = (modelMatrix'));
  assert.ok(shader.fragmentShader.includes('terrainWeights(vTerrainPos'));
  assert.ok(shader.fragmentShader.includes('roughnessFactor = clamp(mix(tRough'));
  assert.ok(shader.fragmentShader.includes('vec3 tWorldN'));
  // Uniforms declared in GLSL are supplied by the material.
  for (const name of ['uTerrainAlbedo', 'uTerrainNormal', 'uWet', 'uRain', 'uTime']) {
    assert.ok(name in material.terrainUniforms, `${name} uniform exists`);
  }
  material.dispose();
  textures.dispose();
});

test('procedural PBR terrain textures contain four distinct tileable layers in bounded memory', () => {
  const textures = createTerrainTextures(128);
  assert.ok(textures.albedo instanceof DataArrayTexture);
  assert.ok(textures.normal instanceof DataArrayTexture);
  assert.equal(textures.albedo.image.depth, 4);
  assert.equal(textures.albedo.image.width, 128);
  assert.equal(textures.albedo.image.height, 128);
  assert.equal(textures.normal.image.depth, 4);
  assert.equal(textures.albedo.wrapS, 1000);
  assert.equal(textures.albedo.colorSpace, 'srgb');
  assert.equal(textures.normal.colorSpace, '');
  assert.equal(textures.bytes, 2 * 128 * 128 * 4 * 4);
  const albedo = textures.albedo.image.data;
  const normal = textures.normal.image.data;
  assert.equal(albedo.length, 128 * 128 * 4 * 4);
  assert.equal(normal.length, albedo.length);

  const stats = [];
  for (let layer = 0; layer < 4; layer++) {
    let r = 0, g = 0, b = 0, roughMin = 1, roughMax = 0, nzMin = 1, bad = 0;
    const base = layer * 128 * 128;
    for (let i = 0; i < 128 * 128; i++) {
      const px = (base + i) * 4;
      r += albedo[px];
      g += albedo[px + 1];
      b += albedo[px + 2];
      const rough = albedo[px + 3] / 255;
      roughMin = Math.min(roughMin, rough);
      roughMax = Math.max(roughMax, rough);
      const nx = normal[px] / 255 * 2 - 1;
      const ny = normal[px + 1] / 255 * 2 - 1;
      const nz = normal[px + 2] / 255 * 2 - 1;
      nzMin = Math.min(nzMin, nz);
      const len = Math.hypot(nx, ny, nz);
      if (Math.abs(len - 1) > 0.06) bad++;
    }
    const n = 128 * 128;
    stats.push({ r: r / n, g: g / n, b: b / n, roughMin, roughMax, nzMin, bad });
  }
  const [grass, soil, sand, rock] = stats;
  assert.ok(grass.g > grass.r && grass.g > grass.b, 'grass layer is green');
  assert.ok(soil.r > soil.b && soil.g > soil.b, 'soil layer is brown');
  assert.ok(sand.r > 170 && sand.g > 150 && sand.b > 110, 'sand layer is light warm beige');
  assert.ok(sand.r > rock.r + 40, 'sand is brighter than rock');
  assert.ok(rock.r > 90 && Math.abs(rock.r - rock.b) < 35, 'rock layer is neutral grey');
  for (const s of stats) {
    assert.ok(s.roughMin > 0.55 && s.roughMax <= 1.0, 'roughness lives in the albedo alpha channel');
    assert.ok(s.nzMin > 0.2, 'normal maps point mostly along +Z');
    assert.ok(s.bad < 8, 'normal vectors are unit length');
  }
  // Layer averages must differ so blending is visible.
  for (let a = 0; a < 4; a++) {
    for (let b = a + 1; b < 4; b++) {
      const d = Math.abs(stats[a].r - stats[b].r) + Math.abs(stats[a].g - stats[b].g) + Math.abs(stats[a].b - stats[b].b);
      assert.ok(d > 8, `layers ${a} and ${b} look different`);
    }
  }
  textures.dispose();

  const shared = getTerrainTextures();
  assert.equal(shared, getTerrainTextures(), 'default textures are generated once and shared');
  assert.equal(TERRAIN_TEXTURE_SIZE, 256);
  assert.equal(shared.size, 256);
  assert.equal(shared.layers, 4);
  const leaf = createLeafTexture(64, 5);
  assert.equal(leaf.image.width, 64);
  assert.ok(leaf.image.data.some((v, i) => i % 4 === 3 && v > 0), 'leaf mask has opaque pixels');
  assert.ok(leaf.image.data.some((v, i) => i % 4 === 3 && v === 0), 'leaf mask has transparent pixels');
  leaf.dispose();
});

test('terrain quality tiers and streamer LOD/collider management work with distance', () => {
  const low = getTerrainQuality('low');
  const medium = getTerrainQuality('medium');
  const high = getTerrainQuality('high');
  assert.ok(low.nearSegments < medium.nearSegments && medium.nearSegments < high.nearSegments);
  assert.ok(low.nearRange < medium.nearRange && medium.nearRange < high.nearRange);
  assert.ok(low.midRange < medium.midRange && medium.midRange < high.midRange);
  assert.equal(getTerrainQuality('unknown').name, 'high');
  assert.ok(TERRAIN_QUALITY.high.castShadow === true && TERRAIN_QUALITY.low.castShadow === false);
  assert.ok(low.grassDensity < high.grassDensity && low.smallRange < high.smallRange);

  const scene = new Scene();
  let created = 0;
  let removed = 0;
  const world = {
    createCollider: (desc) => {
      created++;
      return { desc };
    },
    removeCollider: () => {
      removed++;
    },
  };
  const streamer = new TerrainStreamer(scene, world, ground, { quality: 'low' });
  assert.ok(streamer.cells.length > 150 && streamer.cells.length < 400, 'chunk set covers the landmasses only');
  assert.equal(scene.children.length, streamer.cells.length, 'every chunk starts with a base mesh');
  assert.equal(streamer.info().quality, 'low');
  assert.equal(streamer.loadedCells, 0);

  streamer.update(30, 1250, 999);
  let info = streamer.info();
  assert.ok(info.loadedCells > 0, 'near chunks are loaded around the focus point');
  assert.ok(info.nearMeshes > 0 && info.colliders > 0, 'near meshes and colliders exist');
  assert.ok(info.midMeshes > 0 || info.nearMeshes > 0);
  assert.ok(info.triangles > 10000 && info.triangles < 120000);
  assert.ok(info.nearMeshes + info.midMeshes + info.baseMeshes <= streamer.cells.length, 'one visible mesh per chunk');
  assert.equal(info.textureBytes, 2097152);
  assert.equal(info.layers.length, 4);
  const cellNear = streamer.cells.find((c) => c.nearGeo && c.nearMesh.visible);
  assert.ok(cellNear && cellNear.lod === 0 && cellNear.mesh.visible === false);
  assert.ok(cellNear.nearGeo.geometry.getAttribute('aBiome'), 'terrain chunks carry biome attributes');

  // Quality change rebuilds base geometry and releases near/mid resources.
  const lowTris = info.triangles;
  const collidersBefore = info.colliders;
  streamer.setQuality('medium');
  assert.equal(streamer.info().quality, 'medium');
  assert.equal(streamer.info().colliders, 0);
  assert.ok(removed >= collidersBefore, 'colliders are removed when the LOD cache is rebuilt');
  streamer.update(30, 1250, 999);
  info = streamer.info();
  assert.equal(info.quality, 'medium');
  assert.ok(info.triangles > lowTris, 'medium quality renders more terrain triangles than low');
  assert.ok(info.colliders > 0 && created > collidersBefore);

  // Moving far away releases the old near geometry and colliders around the old area.
  const oldCell = cellNear;
  streamer.update(1600, -1200, 999);
  assert.equal(oldCell.nearGeo, null, 'old near geometry is released');
  assert.equal(oldCell.collider, null, 'old collider is released');
  assert.ok(removed > collidersBefore);
  info = streamer.info();
  assert.ok(info.loadedCells > 0, 'new area gets near LOD');
  assert.ok(info.colliders <= 36, 'only a limited ring of chunks has colliders');
  assert.ok(streamer.info().triangles < 150000, 'terrain triangle budget stays moderate');

  // A single budget unit only builds one new near mesh per update.
  streamer.update(-1300, 1100, 999);
  const before = streamer.info().loadedCells;
  streamer.update(30, 1250, 1);
  const after = streamer.info().loadedCells;
  assert.ok(after <= before + 1, 'streaming budget limits geometry creation per update');
  assert.ok(DETAIL_RELEASE_MARGIN > 0 && SMALL_KINDS.length >= 5);

  const childrenBefore = scene.children.length;
  streamer.dispose();
  assert.ok(scene.children.length < childrenBefore, 'dispose removes terrain meshes from the scene');
  assert.equal(streamer.cells.length, 0);
});

test('landscape planning is deterministic, varied, off the roads and placed on the ground', () => {
  const planA = planLandscape(ground, { seed: 99 });
  const planB = planLandscape(ground, { seed: 99 });
  assert.deepEqual(planA, planB, 'same seed gives the same plan');
  const planC = planLandscape(ground, { seed: 5 });
  assert.notDeepEqual(planA.slice(0, 30), planC.slice(0, 30), 'different seeds vary the layout');

  const counts = {};
  const chunkGroups = new Set();
  let minScale = Infinity;
  let maxScale = 0;
  const uniqueScales = new Set();
  for (const p of planA) {
    counts[p.kind] = (counts[p.kind] ?? 0) + 1;
    assert.ok(LARGE_KINDS.includes(p.kind), `known kind ${p.kind}`);
    assert.ok(Number.isFinite(p.x) && Number.isFinite(p.y) && Number.isFinite(p.z) && Number.isFinite(p.scale));
    assert.ok(p.scale > 0 && p.scale < 8);
    assert.ok(Number.isFinite(p.rot) && Number.isFinite(p.sy));
    assert.ok(p.collide >= 0 && p.collide < 5);
    for (const c of p.color) assert.ok(Number.isFinite(c) && c > 0.12 && c < 1.6);
    minScale = Math.min(minScale, p.scale);
    maxScale = Math.max(maxScale, p.scale);
    uniqueScales.add(p.scale.toFixed(5));
    const gx = Math.floor((p.x + 5600 / 2) / 700);
    const gz = Math.floor((p.z + 5600 / 2) / 700);
    chunkGroups.add(`${p.kind}:${gx}:${gz}`);
    assert.ok(p.y > -2 && p.y < 170, `placement height on land (${p.kind} at ${p.x.toFixed(0)},${p.z.toFixed(0)} y=${p.y.toFixed(1)})`);
    assert.ok(yT(p.x, p.z) > 0, 'no vegetation or rocks in the ocean');
  }
  assert.ok(planA.length > 10000, 'enough large vegetation and rocks for a full island');
  assert.ok(counts.oakTrunk > 1500 && counts.oakLeaves === counts.oakTrunk, 'oaks have trunk and crown instances');
  assert.ok(counts.pine > 1000, 'pine forest present');
  assert.ok(counts.bushA + counts.bushB >= 2500, 'bushes present');
  assert.ok(counts.rockA + counts.rockB >= 900, 'rocks and boulders present');
  assert.ok(counts.palmTall + counts.palmLean + counts.palmGroup > 100, 'coastal palms present');
  assert.ok(Object.keys(counts).length >= 8, 'several tree and rock species');
  assert.ok(maxScale / minScale > 4, 'strong scale variety avoids repeated copies');
  assert.ok(uniqueScales.size > 4000, 'thousands of distinct scales');
  assert.ok(chunkGroups.size < 170, `instanced chunk count stays bounded (got ${chunkGroups.size})`);
  for (const p of planA) {
    assert.ok(ground.roadDistance(p.x, p.z) >= 9, `${p.kind} must stay off the roads`);
  }
  const pines = planA.filter((p) => p.kind === 'pine');
  const highPines = pines.filter((p) => p.y > 22).length;
  assert.ok(highPines > 200, 'pines favour the hills');
});

test('landscape detail geometry is lightweight, deterministic and varied', () => {
  const g1 = createGrassGeometry(1);
  const g2 = createGrassGeometry(1);
  const g3 = createGrassGeometry(7);
  const pos1 = g1.getAttribute('position');
  const pos3 = g3.getAttribute('position');
  assert.deepEqual(Array.from(pos1.array), Array.from(g2.getAttribute('position').array));
  assert.notDeepEqual(Array.from(pos1.array), Array.from(pos3.array));
  assert.ok(pos1.count >= 40 && pos1.count <= 80, 'grass tuft is lightweight');
  assert.ok(g1.index.count / 3 >= 12 && g1.index.count / 3 <= 36, 'grass uses few triangles');
  assert.ok(g1.getAttribute('color') && g1.getAttribute('normal'));
  assert.ok(g1.boundingSphere.radius > 0.3 && g1.boundingSphere.radius < 2.5);
  const tall = createGrassGeometry(2, { height: 1.2, spread: 0.3 });
  assert.ok(tall.boundingSphere.radius !== g1.boundingSphere.radius, 'geometry parameters change the tuft');

  const flower = createFlowerGeometry(21);
  assert.ok(flower.getAttribute('position').count >= 24 && flower.index.count / 3 >= 12);
  assert.ok(flower.getAttribute('color'));
  const shell = createShellGeometry();
  assert.ok(shell.getAttribute('position').count >= 7 && shell.index.count / 3 === 7);
  const drift = createDriftwoodGeometry(61);
  assert.ok(drift.getAttribute('position').count > 100);
  const rockA = makeRockGeometry(8);
  const rockB = makeRockGeometry(18);
  assert.notDeepEqual(Array.from(rockA.getAttribute('position').array.slice(0, 30)), Array.from(rockB.getAttribute('position').array.slice(0, 30)));
  const leaves = clusteredFoliage((() => { let s = 3; return () => ((s = (s * 16807) % 2147483647) / 2147483647); })(), 20, 2.2, 1.8, 3.5, 2);
  assert.ok(leaves.getAttribute('position').count >= 80 && leaves.index.count / 3 >= 40);
  for (const geo of [g1, g3, tall, flower, shell, drift, rockA, rockB, leaves]) {
    const p = geo.getAttribute('position');
    for (let i = 0; i < p.count; i += 7) {
      assert.ok(Number.isFinite(p.getX(i)) && Number.isFinite(p.getY(i)) && Number.isFinite(p.getZ(i)));
    }
    geo.dispose();
  }
  assert.equal(typeof yj, 'function');
  const landscapeSource = read('src/game/world/terrain/landscape.js');
  for (const token of ['InstancedMesh', 'uWindTime', 'addSmallChunk', 'disposeChunkMeshes', 'setQuality', 'DETAIL_RELEASE_MARGIN']) {
    assert.ok(landscapeSource.includes(token), `landscape module contains ${token}`);
  }
});

test('terrain vertex colours and biome masks feed the material and match the shoreline', () => {
  const beach = terrainBiomeAt(0, 1290, [0, 0, 0]);
  const inland = terrainBiomeAt(-300, -200, [0, 0, 0]);
  const city = terrainBiomeAt(80, 1080, [0, 0, 0]);
  const viceBeach = terrainBiomeAt(2510, 100, [0, 0, 0]);
  assert.ok(beach[0] > 0.9, 'south beach is a sand zone');
  assert.ok(beach[1] > 0.6, 'beach vertex is in the coastal wet band');
  assert.ok(inland[1] < 0.05, 'inland vertex is dry');
  assert.ok(city[2] === 1, 'city ground is flagged urban');
  assert.ok(city[0] < 0.2, 'city is not sand');
  assert.ok(viceBeach[0] > 0.9 && viceBeach[1] <= 1 && viceBeach[2] === 0, 'Vice Beach is sand and not urban');
  assert.equal(terrainBiomeAt(0, 3000, [0, 0, 0])[1], 1);
  const colA = terrainVertexColor(80, 1080, 3, 0, new Color());
  const colBeach = terrainVertexColor(0, 1290, 1, 0, new Color());
  assert.ok(colA.r > 0.3 && colA.g > 0.3 && colA.b > 0.25, 'urban colour is grey');
  assert.ok(colBeach.r > colBeach.b && colBeach.r > 0.5, 'beach colour is warm sand');
  // Beach vertex in the chunk geometry has stronger coastal wetness than an inland vertex.
  const geo = buildTerrainGeometry({ ground, x0: -100, z0: 1100, size: 200, segments: 12, skirt: 6 });
  const pos = geo.geometry.getAttribute('position');
  const bio = geo.geometry.getAttribute('aBiome');
  let bestShore = 0;
  let maxSand = 0;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const z = pos.getZ(i);
    if (yT(x, z) > 0.2 && yT(x, z) < 5) maxSand = Math.max(maxSand, bio.getX(i));
    bestShore = Math.max(bestShore, bio.getY(i));
  }
  assert.ok(maxSand > 0.8, 'coastal vertices carry the sand mask');
  assert.ok(bestShore > 0.9, 'waterline vertices carry the shore wetness mask');
  for (const i of [0, 10, 50, 100]) assert.ok(pos.getY(i) >= -22 && pos.getY(i) < 160);
  geo.geometry.dispose();
});

test('world and game integrate Module 11 terrain, landscape, weather and quality hooks', () => {
  const buildWorld = read('src/game/world/buildWorld.js');
  const game = read('src/game/game/Game.js');
  assert.ok(buildWorld.includes("import { TerrainStreamer, createLandscapeDetail, ej, tj } from './terrain.js'"));
  assert.ok(buildWorld.includes('let terrainQuality = typeof r'));
  assert.ok(buildWorld.includes('new TerrainStreamer(e, t, a, terrainQuality)'));
  assert.ok(buildWorld.includes('u.attachDetail(createLandscapeDetail(e, t, a, terrainQuality))'));
  assert.ok(!buildWorld.includes('let i = seededRandom(99)'), 'old inline vegetation pass is removed (no duplicate system)');
  assert.ok(!buildWorld.includes('palmTrunk:'), 'old inline tree meshes are replaced by the terrain landscape module');
  assert.ok(buildWorld.includes('ground: a'), 'existing ground helper is still returned by the world builder');
  assert.ok(game.includes('buildWorld(this.scene, this.physics, this.sky, this.save.settings.quality)'));
  assert.ok(game.includes('this.world.terrain.setWeather(this.weather);'));
  assert.ok(game.includes('this.world.terrain.syncWeather(this.weather)'));
  assert.ok(game.includes('this.world?.ocean?.setQuality(t), this.world?.terrain?.setQuality?.(t)'));
  assert.ok(game.includes('terrain: () => this.world.terrain.info()'));
  assert.ok(game.includes('this.world.terrain.update(a.x, a.z)'));
  assert.ok(game.indexOf('this.weather.follow(l.position)') < game.indexOf('this.world.terrain.syncWeather(this.weather)'));
  assert.ok(game.indexOf('this.world.terrain.syncWeather(this.weather)') < game.indexOf('this.world.ocean.update(l, this.scene.fog, {'));
  assert.ok(game.indexOf('this.world.ocean.prepare(this.renderer.gl, this.scene, l)') < game.indexOf('this.renderer.render()'));
  assert.equal(ej, 0.13);
  assert.equal(vj, 450);
  const ribbon = tj(
    [{ x: 0, y: 3, z: 0 }, { x: 0, y: 3, z: 10 }],
    [{ x: 6, y: 3, z: 0 }, { x: 6, y: 3, z: 10 }],
    [0, 1],
    0,
    1,
  );
  assert.equal(ribbon.getAttribute('position').count, 4);
  assert.equal(ribbon.index.count, 6);
  ribbon.dispose();
});
