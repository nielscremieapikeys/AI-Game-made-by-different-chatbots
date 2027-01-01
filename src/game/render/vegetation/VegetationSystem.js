// Module 8 runtime: tree LOD pools, static far batches, streamed ground cover and wind.
import { Color, DoubleSide, Group, InstancedMesh, Matrix4, Quaternion, Vector3 } from 'three';
import { FAR_CHUNK, GROUND_CHUNK, SPECIES, TREE_CELL, TREE_VARIANTS, vegetationPreset } from './config.js';
import {
  createFarTreeGeometry, createFern, createFlower, createGrassClump, createHedgeGeometry,
  createLitter, createShrubGeometry, createTreeGeometry,
} from './geometry.js';
import { insideStructure } from './exclusion.js';
import { chunksInRadius, treeLodRanges } from './lod.js';
import { createVegetationMaterial, createVegetationUniforms } from './materials.js';
import { assignTree, classifyBushes, scatterChunk } from './placement.js';
import { hash2 } from './random.js';
import { createLeafTexture } from './textures.js';
import { WindModel } from './wind.js';

const UP = new Vector3(0, 1, 0);
const DETAIL_LAYER = 1; // ground cover is skipped by mirror and phone cameras
const FLOWER_COLORS = ['#f4f1e6', '#f2c53d', '#b98ad6', '#e8798f'];

const compose = (item, scale = item.scale) =>
  new Matrix4().compose(
    new Vector3(item.x, item.y, item.z),
    new Quaternion().setFromAxisAngle(UP, item.yaw),
    new Vector3(scale, scale * (item.stretch ?? 1), scale),
  );

/** Natural per-instance variation around white (multiplies the vertex colours). */
function variation(t, dry = 0.5) {
  const light = 0.86 + ((t * 7.31) % 1) * 0.28;
  const warm = (t - 0.5) * 0.16 + Math.max(0, dry - 0.55) * 0.55;
  return new Color(light * (1 + warm), light, light * (1 - warm * 0.8));
}

export class VegetationSystem {
  constructor({ scene, world, exclusion, authored, quality = 'high', pbr = null }) {
    this.world = world;
    this.exclusion = exclusion;
    this.pbr = pbr;
    this.wind = new WindModel();
    this.uniforms = createVegetationUniforms();
    this.group = new Group();
    this.group.name = 'vegetation';
    scene.add(this.group);
    this.leafTextures = { broad: createLeafTexture('broad'), small: createLeafTexture('small'), needle: createLeafTexture('needle') };
    this.external = [];
    this.chunks = new Map();
    this.sharedGround = null;
    this.materialCache = new Map();
    this.streaming = { loads: 0, totalMs: 0, maxMs: 0 };
    this._prepare(authored);
    this.setQuality(quality);
  }

  _prepare({ oak = [], pine = [], bush = [] }) {
    const zone = (t) => this.world.zone(t.x, t.z);
    this.trees = [
      ...oak.map((t) => assignTree(t, 'oak', zone(t))),
      ...pine.map((t) => assignTree(t, 'pine', zone(t))),
    ];
    for (const tree of this.trees) {
      tree.matrix = compose(tree);
      tree.color = variation(tree.tint);
    }
    this.cells = new Map();
    for (const tree of this.trees) {
      const key = `${Math.floor(tree.x / TREE_CELL)}:${Math.floor(tree.z / TREE_CELL)}`;
      if (!this.cells.has(key)) this.cells.set(key, []);
      this.cells.get(key).push(tree);
    }
    this.bushes = classifyBushes(bush);
  }

  setQuality(quality) {
    this.quality = quality;
    this.preset = vegetationPreset(quality);
    this.ranges = treeLodRanges(this.preset);
    this._disposeMeshes();
    this._buildNearPools();
    this._buildFar();
    this._buildBushes();
    this._buildGroundAssets();
    this._poolAt = null;
  }

  /** Materials live as long as the system: a quality switch only moves their LOD ranges. */
  _material(key, options, pbrPreset = null) {
    let made = this.materialCache.get(key);
    if (made) {
      made.uniforms.uVegFade.value.splice(0, 4, ...(options.fade ?? made.uniforms.uVegFade.value));
      return made;
    }
    made = createVegetationMaterial(this.uniforms, options);
    if (pbrPreset && this.pbr) this.pbr.enhance(made.material, pbrPreset, { maps: ['normal', 'roughness'] });
    this.materialCache.set(key, made);
    return made;
  }

  _leafMaterial(key, type, fade, sway, translucency) {
    return this._material(key, {
      fade, sway, softNormals: true, translucency,
      material: { vertexColors: true, map: this.leafTextures[type], alphaTest: 0.5, side: DoubleSide, roughness: 0.78 },
    });
  }

  _mesh(geometry, made, capacity, { cast = true, receive = true } = {}) {
    const mesh = new InstancedMesh(geometry, made.material, Math.max(1, capacity));
    mesh.customDepthMaterial = made.depth;
    mesh.castShadow = cast;
    mesh.receiveShadow = receive;
    mesh.count = 0;
    this.group.add(mesh);
    this.meshes.push(mesh);
    return mesh;
  }

  _fill(mesh, items) {
    items.forEach((item, i) => {
      mesh.setMatrixAt(i, item.matrix);
      mesh.setColorAt(i, item.color);
    });
    mesh.count = items.length;
    mesh.instanceMatrix.needsUpdate = true;
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
    mesh.visible = items.length > 0;
    if (items.length) mesh.computeBoundingSphere();
  }

  _buildNearPools() {
    this.meshes = [];
    this.pools = [];
    const counts = new Map();
    for (const t of this.trees) counts.set(`${t.species}:${t.variant}`, (counts.get(`${t.species}:${t.variant}`) ?? 0) + 1);
    for (const [name, spec] of Object.entries(SPECIES)) {
      const sway = [spec.height, 0.2 * spec.stiffness];
      const wood = ['near', 'mid'].map((tier) =>
        this._material(`wood:${name}:${tier}`, { fade: this.ranges[tier], sway, material: { vertexColors: true, roughness: 0.94 } }, 'bark'));
      const leaf = ['near', 'mid'].map((tier) => this._leafMaterial(`leaf:${name}:${tier}`, spec.leaf, this.ranges[tier], sway, 0.9));
      for (let variant = 0; variant < TREE_VARIANTS; variant++) {
        const capacity = counts.get(`${name}:${variant}`) ?? 0;
        if (!capacity) continue;
        ['near', 'mid'].forEach((tier, lod) => {
          const geo = createTreeGeometry(name, variant, lod, this.preset.leafKeep);
          const cast = lod ? this.preset.midShadows : this.preset.nearShadows;
          const limit = Math.min(capacity, 900);
          this.pools.push({
            key: `${name}:${variant}`, tier, limit,
            meshes: [this._mesh(geo.wood, wood[lod], limit, { cast }), this._mesh(geo.leaves, leaf[lod], limit, { cast })],
          });
        });
      }
    }
  }

  _buildFar() {
    this.far = [];
    const chunks = new Map();
    for (const tree of this.trees) {
      const key = `${tree.species}|${Math.floor(tree.x / FAR_CHUNK)}|${Math.floor(tree.z / FAR_CHUNK)}`;
      if (!chunks.has(key)) chunks.set(key, []);
      chunks.get(key).push(tree);
    }
    const shared = new Map();
    for (const [key, items] of chunks) {
      const [name, cx, cz] = key.split('|');
      if (!shared.has(name)) {
        const spec = SPECIES[name];
        shared.set(name, {
          geometry: createFarTreeGeometry(name),
          made: this._material(`far:${name}`, {
            fade: this.ranges.far, sway: [spec.height, 0.2 * spec.stiffness], softNormals: true, translucency: 0.5,
            material: { vertexColors: true, side: DoubleSide, roughness: 0.9 },
          }),
        });
      }
      const { geometry, made } = shared.get(name);
      const mesh = this._mesh(geometry, made, items.length, { cast: false, receive: false });
      this._fill(mesh, items);
      this.far.push({ mesh, x0: cx * FAR_CHUNK, z0: cz * FAR_CHUNK });
    }
  }

  /** Authored bushes keep their positions: rows become clipped hedges, the rest become shrubs. */
  _buildBushes() {
    const range = [-2, -1, this.preset.midTree - 30, this.preset.midTree];
    const groups = new Map();
    for (const b of this.bushes) {
      const variant = hash2(b.x, b.z, 17) < 0.5 ? 0 : 1;
      const type = b.hedge ? 'hedge' : `shrub${variant}`;
      const key = `${type}|${Math.floor(b.x / 200)}|${Math.floor(b.z / 200)}`;
      if (!groups.has(key)) groups.set(key, []);
      const t = hash2(b.x, b.z, 19);
      const item = b.hedge
        ? { x: b.x, y: b.y + 0.08, z: b.z, yaw: b.rowYaw, scale: 1, stretch: 0.92 + t * 0.14 }
        : { x: b.x, y: b.y, z: b.z, yaw: b.yaw, scale: b.scale * 0.95, stretch: 0.85 + t * 0.35 };
      groups.get(key).push({ matrix: compose(item), color: variation(b.hedge ? 0.35 + t * 0.3 : t) });
    }
    const geometries = { hedge: createHedgeGeometry(this.preset.leafKeep), shrub0: createShrubGeometry(0, this.preset.leafKeep), shrub1: createShrubGeometry(1, this.preset.leafKeep) };
    const made = this._leafMaterial('bush', 'broad', range, [1.6, 0.05], 0.7);
    this.bushMeshes = [];
    for (const [key, items] of groups) {
      const [type, cx, cz] = key.split('|');
      const mesh = this._mesh(geometries[type], made, items.length, { cast: this.preset.midShadows });
      this._fill(mesh, items);
      this.bushMeshes.push({ mesh, x0: cx * 200, z0: cz * 200, size: 200, range: this.preset.midTree });
    }
  }

  _buildGroundAssets() {
    const { groundRadius: r, groundFade: f, leafKeep } = this.preset;
    const fade = [-2, -1, r - f, r];
    const ground = (kind, sway, translucency) => this._material(`ground:${kind}`, {
      fade, sway, ground: true, softNormals: true, translucency,
      material: { vertexColors: true, side: DoubleSide, roughness: 0.86, envMapIntensity: 0.4 },
    });
    this.sharedGround = {
      lawn: { geometry: createGrassClump('lawn'), made: ground('lawn', [0.25, 0.04], 0.8) },
      meadow: { geometry: createGrassClump('meadow'), made: ground('meadow', [0.6, 0.2], 1.0) },
      fern: { geometry: createFern(), made: ground('fern', [0.7, 0.07], 1.0) },
      flower: { geometry: createFlower(), made: ground('flower', [0.35, 0.09], 0.6) },
      litter: { geometry: createLitter(), made: ground('litter', [1, 0], 0.2) },
      shrub: { geometry: createShrubGeometry(0, leafKeep), made: this._leafMaterial('shrub', 'broad', [-2, -1, r - f * 0.5, r + 4], [1.4, 0.07], 0.8) },
    };
  }

  _disposeMeshes() {
    if (!this.meshes) return;
    for (const key of [...this.chunks.keys()]) this._unloadChunk(key);
    const geometries = new Set(this.meshes.map((m) => m.geometry));
    for (const asset of Object.values(this.sharedGround ?? {})) geometries.add(asset.geometry);
    for (const mesh of this.meshes) {
      this.group.remove(mesh);
      mesh.dispose();
    }
    for (const geometry of geometries) geometry.dispose();
    this.meshes = [];
  }

  dispose() {
    this._disposeMeshes();
    for (const { material, depth } of this.materialCache.values()) {
      material.dispose();
      depth.dispose();
    }
    this.materialCache.clear();
    for (const texture of Object.values(this.leafTextures)) texture.dispose();
    this.group.removeFromParent();
  }

  /** Gives already-placed plants (palms) the same wind and shadow motion. */
  attachWind(root, { materials = null, geometries = null, height = 9 } = {}) {
    const cache = new Map();
    root.traverse((node) => {
      if (!node.isInstancedMesh || node.parent === this.group || Array.isArray(node.material)) return;
      if (!materials?.has(node.material) && !geometries?.has(node.geometry)) return;
      let made = cache.get(node.material);
      if (!made) {
        made = createVegetationMaterial(this.uniforms, {
          sway: [height, 0.34], parts: false, translucency: 0,
          // Cloned so a material shared with a building can never start swaying.
          existing: materials?.has(node.material) ? node.material : node.material.clone(),
        });
        cache.set(node.material, made);
      }
      node.material = made.material;
      node.customDepthMaterial = made.depth;
      this.external.push(node);
    });
    return this.external.length;
  }

  _refreshPools(x, z) {
    const lists = new Map(this.pools.map((p) => [p, []]));
    const reachNear = this.preset.nearTree + 12;
    const reachMid = this.preset.midTree + 12;
    const byKey = new Map(this.pools.map((p) => [`${p.tier}:${p.key}`, p]));
    for (let cx = Math.floor((x - reachMid) / TREE_CELL); cx <= Math.floor((x + reachMid) / TREE_CELL); cx++) {
      for (let cz = Math.floor((z - reachMid) / TREE_CELL); cz <= Math.floor((z + reachMid) / TREE_CELL); cz++) {
        for (const tree of this.cells.get(`${cx}:${cz}`) ?? []) {
          const d = Math.hypot(tree.x - x, tree.z - z);
          const key = `${tree.species}:${tree.variant}`;
          if (d < reachNear) lists.get(byKey.get(`near:${key}`)).push(tree);
          if (d > this.preset.nearTree - this.preset.band - 12 && d < reachMid) lists.get(byKey.get(`mid:${key}`)).push(tree);
        }
      }
    }
    for (const [pool, items] of lists) {
      if (items.length > pool.limit) items.length = pool.limit;
      for (const mesh of pool.meshes) this._fill(mesh, items);
    }
  }

  _loadChunk(wanted) {
    const started = performance.now();
    const items = scatterChunk(wanted.cx, wanted.cz, this.world, this.exclusion, this.preset);
    const meshes = [];
    for (const [kind, list] of Object.entries(items)) {
      if (!list.length) continue;
      const { geometry, made } = this.sharedGround[kind];
      const isShrub = kind === 'shrub';
      const mesh = new InstancedMesh(geometry, made.material, list.length);
      mesh.customDepthMaterial = made.depth;
      mesh.castShadow = isShrub && this.preset.midShadows;
      mesh.receiveShadow = true;
      if (!isShrub) mesh.layers.set(DETAIL_LAYER);
      list.forEach((item, i) => {
        mesh.setMatrixAt(i, compose(item));
        const color = kind === 'flower'
          ? new Color(FLOWER_COLORS[Math.min(3, Math.floor(item.hue * 4))])
          : variation(item.tint, kind === 'lawn' || kind === 'meadow' ? item.dry : 0.5);
        mesh.setColorAt(i, color);
      });
      mesh.computeBoundingSphere();
      this.group.add(mesh);
      meshes.push(mesh);
    }
    this.chunks.set(wanted.key, { meshes, instances: meshes.reduce((n, m) => n + m.count, 0) });
    const ms = performance.now() - started;
    this.streaming.loads++;
    this.streaming.totalMs += ms;
    this.streaming.maxMs = Math.max(this.streaming.maxMs, ms);
  }

  _unloadChunk(key) {
    for (const mesh of this.chunks.get(key)?.meshes ?? []) {
      this.group.remove(mesh);
      mesh.dispose(); // geometry and material are shared
    }
    this.chunks.delete(key);
  }

  _streamGround(x, z, budget) {
    const radius = this.preset.groundRadius;
    const wanted = chunksInRadius(x, z, radius + 4, GROUND_CHUNK);
    const keep = new Set(chunksInRadius(x, z, radius + GROUND_CHUNK, GROUND_CHUNK).map((c) => c.key));
    for (const key of [...this.chunks.keys()]) if (!keep.has(key)) this._unloadChunk(key);
    let remaining = budget;
    for (const chunk of wanted) {
      if (remaining <= 0) break;
      if (this.chunks.has(chunk.key)) continue;
      this._loadChunk(chunk);
      remaining--;
    }
  }

  /**
   * @param env { camera, focus, rain, flash, wind, wet, sun: {position, color, intensity}, push, force }
   * `force` loads everything around the camera at once (debug captures, teleports).
   */
  update(dt, env) {
    const { camera, rain = 0, flash = 0, wind: weatherWind = null, wet = 0, sun = null, push = null, force = false } = env;
    camera.layers.enable(DETAIL_LAYER);
    const wind = this.wind.update(dt, { rain, flash, wind: weatherWind });
    const u = this.uniforms;
    u.uVegWindDir.value.set(wind.dirX, wind.dirZ);
    u.uVegStrength.value = wind.strength;
    u.uVegTravel.value = wind.travel;
    u.uVegPhase.value = wind.phase;
    u.uVegWet.value = wet;
    u.uVegEye.value.copy(camera.position);
    if (push) u.uVegPush.value.copy(push);
    else u.uVegPush.value.set(1e6, 0, 1e6);
    if (sun) {
      u.uVegSunDir.value.copy(sun.position).normalize();
      u.uVegSunColor.value.copy(sun.color).multiplyScalar(sun.intensity);
    }

    const { x, z } = camera.position;
    if (force || !this._poolAt || Math.hypot(x - this._poolAt[0], z - this._poolAt[1]) > 8) {
      this._refreshPools(x, z);
      this._poolAt = [x, z];
    }
    const farStart = this.ranges.far[0];
    for (const { mesh, x0, z0 } of this.far) {
      const farthest = Math.hypot(Math.max(Math.abs(x - x0), Math.abs(x - x0 - FAR_CHUNK)), Math.max(Math.abs(z - z0), Math.abs(z - z0 - FAR_CHUNK)));
      mesh.visible = farthest > farStart;
    }
    for (const { mesh, x0, z0, size, range } of this.bushMeshes) {
      const nearest = Math.hypot(Math.max(x0 - x, 0, x - x0 - size), Math.max(z0 - z, 0, z - z0 - size));
      mesh.visible = nearest < range;
    }
    this._streamGround(x, z, force ? Infinity : this.preset.buildBudget);
  }

  /** Trunks standing inside a structure or within the road surface (computed once). */
  conflicts() {
    if (!this._conflicts) {
      const bad = this.trees.filter((t) => insideStructure(this.exclusion, t.x, t.z, t.y) || this.world.roadClearance(t.x, t.z) < -2.5);
      this._conflicts = { count: bad.length, sample: bad.slice(0, 8).map((t) => [Math.round(t.x), Math.round(t.z), +this.world.roadClearance(t.x, t.z).toFixed(1), insideStructure(this.exclusion, t.x, t.z, t.y)]) };
    }
    return this._conflicts;
  }

  diagnostics() {
    const tiers = { near: 0, mid: 0 };
    for (const pool of this.pools) tiers[pool.tier] += pool.meshes[0].count;
    const species = {};
    for (const tree of this.trees) species[tree.species] = (species[tree.species] ?? 0) + 1;
    let ground = 0;
    for (const chunk of this.chunks.values()) ground += chunk.instances;
    return {
      module: 'VEGETATION', quality: this.quality, trees: this.trees.length, species, tiers,
      farBatches: this.far.length, hedges: this.bushes.filter((b) => b.hedge).length,
      shrubs: this.bushes.filter((b) => !b.hedge).length, groundChunks: this.chunks.size, groundInstances: ground,
      palmMeshes: this.external.length,
      conflicts: this.conflicts(),
      materials: this.materialCache.size,
      streaming: { loads: this.streaming.loads, avgMs: +(this.streaming.totalMs / (this.streaming.loads || 1)).toFixed(2), maxMs: +this.streaming.maxMs.toFixed(2) },
      wind: { strength: +this.wind.strength.toFixed(3), angle: +this.wind.angle.toFixed(3), travel: +this.wind.travel.toFixed(2) },
    };
  }
}
