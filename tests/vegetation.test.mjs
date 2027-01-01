import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { Group, Scene, PerspectiveCamera, Color, Vector3 } from 'three';
import RAPIER from '@dimforge/rapier3d-compat';
import { SPECIES, TREE_VARIANTS, VEGETATION_QUALITY, GROUND_CHUNK, ROAD_MARGIN, SHRUB_ROAD_MARGIN } from '../src/game/render/vegetation/config.js';
import { WindModel, windTarget } from '../src/game/render/vegetation/wind.js';
import { chunksInRadius, tierCoverage, treeLodRanges } from '../src/game/render/vegetation/lod.js';
import { ExclusionIndex, indexColliders } from '../src/game/render/vegetation/exclusion.js';
import { assignTree, classifyBushes, scatterChunk } from '../src/game/render/vegetation/placement.js';
import { buildMipChain, coverage, leafPixels } from '../src/game/render/vegetation/textures.js';
import { createFarTreeGeometry, createGrassClump, createHedgeGeometry, createTreeGeometry } from '../src/game/render/vegetation/geometry.js';
import { createVegetationMaterial, createVegetationUniforms } from '../src/game/render/vegetation/materials.js';
import { VegetationSystem } from '../src/game/render/vegetation/VegetationSystem.js';

const meadow = {
  heightAt: (x, z) => 3 + Math.sin(x * 0.05) + Math.cos(z * 0.04),
  surfaceAt: () => 'grass',
  roadClearance: (x) => Math.abs(x - 12) - 5, // a road running along z at x = 12
  zone: () => 'wild',
  forest: () => -0.2,
};

test('wind follows the weather smoothly and integrates phase without jumps', () => {
  for (let t = 0; t < 600; t += 7) {
    const clear = windTarget({ rain: 0 }, t), rain = windTarget({ rain: 1 }, t);
    assert.ok(clear >= 0.15 && clear <= 0.45);
    assert.ok(rain > clear + 0.3);
  }
  const wind = new WindModel();
  let previous = { ...wind };
  for (let i = 0; i < 1200; i++) {
    wind.update(1 / 30, { rain: i > 300 ? 1 : 0, flash: i === 700 ? 1 : 0 });
    assert.ok(Math.abs(wind.strength - previous.strength) < 0.02);
    assert.ok(wind.phase >= previous.phase || previous.phase > 600);
    previous = { ...wind };
  }
  assert.ok(wind.strength > 0.7);
  const paused = { ...wind };
  wind.update(0, { rain: 0 });
  assert.deepEqual({ ...wind }, paused);
});

test('tree LOD tiers hand over without holes or double coverage', () => {
  for (const preset of Object.values(VEGETATION_QUALITY)) {
    const ranges = treeLodRanges(preset);
    for (let d = 0; d < preset.midTree * 2; d += 1.5) {
      const total = tierCoverage(ranges.near, d) + tierCoverage(ranges.mid, d) + tierCoverage(ranges.far, d);
      assert.ok(Math.abs(total - 1) < 1e-6, `${d} m covered ${total}`);
    }
  }
  const low = VEGETATION_QUALITY.low, high = VEGETATION_QUALITY.high;
  assert.ok(low.nearTree < high.nearTree && low.groundRadius < high.groundRadius && low.grassSpacing > high.grassSpacing);
  const chunks = chunksInRadius(5, 5, 30, GROUND_CHUNK);
  assert.equal(chunks[0].key, '0:0');
  assert.ok(chunks.every((c) => c.distance <= 30));
});

test('ground cover is deterministic and keeps off roads, paving and buildings', () => {
  const exclusion = new ExclusionIndex();
  exclusion.addRect(30, 0, 40, 10);
  exclusion.addBox(55, 12, 6, 2, Math.PI / 4);
  for (const quality of ['low', 'high']) {
    for (const [cx, cz] of [[0, 0], [1, 0], [2, 0]]) {
      const a = scatterChunk(cx, cz, meadow, exclusion, VEGETATION_QUALITY[quality]);
      assert.deepEqual(a, scatterChunk(cx, cz, meadow, exclusion, VEGETATION_QUALITY[quality]));
      for (const [kind, list] of Object.entries(a)) {
        for (const p of list) {
          assert.ok(meadow.roadClearance(p.x, p.z) >= (kind === 'shrub' ? SHRUB_ROAD_MARGIN : ROAD_MARGIN) - 1e-9, `${kind} on road`);
          assert.equal(exclusion.blocked(p.x, p.z), false, `${kind} inside a footprint`);
        }
      }
    }
  }
  const dense = scatterChunk(3, 3, meadow, exclusion, VEGETATION_QUALITY.high);
  const sparse = scatterChunk(3, 3, meadow, exclusion, VEGETATION_QUALITY.low);
  assert.ok(dense.lawn.length + dense.meadow.length > (sparse.lawn.length + sparse.meadow.length) * 2);
  assert.ok(dense.meadow.length > 0 && dense.lawn.length > 0, 'more than one grass length');
  const bare = scatterChunk(3, 3, { ...meadow, surfaceAt: () => 'asphalt' }, exclusion, VEGETATION_QUALITY.high);
  assert.ok(Object.values(bare).every((list) => list.length === 0));
});

test('Rapier colliders become footprints, so nothing grows into buildings', async () => {
  await RAPIER.init();
  const physics = new RAPIER.World({ x: 0, y: -9.81, z: 0 });
  const half = Math.sin(Math.PI / 8);
  physics.createCollider(RAPIER.ColliderDesc.cuboid(10, 6, 2).setTranslation(100, 9, 100).setRotation({ x: 0, y: half, z: 0, w: Math.cos(Math.PI / 8) }));
  physics.createCollider(RAPIER.ColliderDesc.cylinder(2, 0.5).setTranslation(0, 5, 0));
  physics.createCollider(RAPIER.ColliderDesc.cuboid(50, 1, 50).setTranslation(300, -4, 300)); // buried foundation
  const index = new ExclusionIndex();
  assert.equal(indexColliders(index, physics, RAPIER.ShapeType), 3);
  assert.equal(index.blocked(105, 95, 0, 3), true, 'along the rotated long axis');
  assert.equal(index.blocked(105, 105, 0, 3), false);
  assert.equal(index.blocked(0.4, 0, 0, 3), true);
  assert.equal(index.blocked(300, 300, 0, 3), false);
  physics.free();
});

test('species vary in groves and authored bush rows become hedges', () => {
  const species = new Set(), pines = new Set();
  for (let i = 0; i < 400; i++) {
    const x = ((i * 137) % 1900) - 950, z = ((i * 89) % 1700) - 850;
    species.add(assignTree({ x, z }, 'oak', 'wild').species);
    pines.add(assignTree({ x, z }, 'pine', 'wild').species);
    assert.notEqual(assignTree({ x, z }, 'oak', 'town').species, 'birch');
  }
  assert.deepEqual([...species].sort(), ['birch', 'linden', 'oak']);
  assert.deepEqual([...pines].sort(), ['spruce', 'stonepine']);
  const [a, b, c, lone] = classifyBushes([{ x: 0, z: 0, yaw: 0 }, { x: 0, z: 1.3, yaw: 0 }, { x: 0, z: 2.6, yaw: 0 }, { x: 40, z: 0, yaw: 1 }]);
  assert.ok(a.hedge && b.hedge && c.hedge && !lone.hedge);
  assert.ok(Math.abs(Math.abs(a.rowYaw) - Math.PI / 2) < 1e-9, 'segment follows the row');
});

test('geometry is finite, indexed, wind-weighted and cheaper per LOD', () => {
  const tris = (g) => g.index.count / 3;
  const check = (g) => {
    assert.ok(g.getAttribute('position').array.every(Number.isFinite));
    assert.ok(Math.max(...g.index.array) < g.getAttribute('position').count);
    assert.equal(g.getAttribute('vegWind').count, g.getAttribute('position').count);
  };
  for (const name of Object.keys(SPECIES)) {
    for (let variant = 0; variant < TREE_VARIANTS; variant++) {
      const near = createTreeGeometry(name, variant, 0), mid = createTreeGeometry(name, variant, 1);
      for (const g of [near.wood, near.leaves, mid.wood, mid.leaves]) check(g);
      assert.ok(tris(mid.wood) + tris(mid.leaves) < (tris(near.wood) + tris(near.leaves)) * 0.55);
      assert.ok(tris(near.wood) + tris(near.leaves) < 4000);
    }
    const far = createFarTreeGeometry(name);
    check(far);
    assert.ok(tris(far) <= 60);
  }
  check(createHedgeGeometry());
  assert.ok(createGrassClump('meadow').boundingBox.max.y > createGrassClump('lawn').boundingBox.max.y * 2);
});

test('leaf textures keep their alpha coverage down the mip chain', () => {
  for (const type of ['broad', 'small', 'needle']) {
    const base = leafPixels(type, 128);
    const target = coverage(base);
    assert.ok(target > 0.1 && target < 0.8, `${type} coverage ${target}`);
    for (const mip of buildMipChain(base, 128).filter((m) => m.width >= 16)) {
      assert.ok(Math.abs(coverage(mip.data) - target) < 0.08, `${type} mip ${mip.width}`);
    }
  }
});

test('materials patch visible and shadow shaders with the same motion and fade', () => {
  const { material, depth } = createVegetationMaterial(createVegetationUniforms(), { softNormals: true });
  for (const m of [material, depth]) {
    const shader = {
      uniforms: {},
      vertexShader: '#include <common>\n#include <begin_vertex>',
      fragmentShader: '#include <common>\n#include <clipping_planes_fragment>\n#include <lights_fragment_end>',
    };
    m.onBeforeCompile(shader);
    assert.match(shader.vertexShader, /uVegTravel/);
    assert.match(shader.fragmentShader, /vegDither/);
    assert.ok(shader.uniforms.uVegStrength && shader.uniforms.uVegFade);
    assert.equal(/translucency/.test(shader.fragmentShader), m === material);
  }
});

test('the system streams, pools, switches quality and releases its resources', () => {
  const scene = new Scene();
  const authored = { oak: [], pine: [], bush: [] };
  for (let i = 0; i < 300; i++) authored[i % 2 ? 'oak' : 'pine'].push({ x: (i % 20) * 30 - 300, y: 3, z: Math.floor(i / 20) * 30 - 200, yaw: i, scale: 1 });
  for (let i = 0; i < 6; i++) authored.bush.push({ x: -20, y: 3, z: i * 1.3, yaw: 0, scale: 1 });
  const system = new VegetationSystem({ scene, world: meadow, exclusion: new ExclusionIndex(), authored, quality: 'high' });
  const camera = new PerspectiveCamera();
  const env = { camera, rain: 0, sun: { position: new Vector3(0, 100, 0), color: new Color(1, 1, 1), intensity: 2 } };
  system.update(0.016, env);
  assert.equal(system.diagnostics().groundChunks, VEGETATION_QUALITY.high.buildBudget);
  system.update(0.016, { ...env, force: true });
  const high = system.diagnostics();
  assert.ok(high.tiers.near > 0 && high.tiers.mid > 0 && high.groundInstances > 1000);
  assert.equal(high.trees, 300);
  assert.equal(high.hedges, 6);
  system.setQuality('low');
  system.update(0.016, { ...env, force: true });
  const low = system.diagnostics();
  assert.ok(low.tiers.near < high.tiers.near && low.groundInstances < high.groundInstances / 3);
  assert.equal(low.materials, high.materials, 'quality switches reuse materials');
  camera.position.set(900, 5, 900);
  system.update(0.016, { ...env, force: true });
  assert.equal(system.diagnostics().tiers.near, 0);
  system.dispose();
  assert.equal(scene.children.length, 0);
});

test('the module is wired into the game and replaces the old card foliage', () => {
  const read = (p) => fs.readFileSync(new URL(p, import.meta.url), 'utf8');
  const build = read('../src/game/world/buildWorld.js'), game = read('../src/game/game/Game.js');
  assert.match(build, /vegetation: \{ authored: authoredVegetation, pavedRects, palmMaterials \}/);
  assert.doesNotMatch(build, /oakLeaves: \{/);
  assert.match(game, /this\.buildVegetation\(\)/);
  assert.match(game, /this\.updateVegetation\(u, l\)/);
  assert.match(game, /this\.vegetation\?\.setQuality/);
});
