// Module 11 terrain streamer: chunk management, three-level LOD, Rapier trimesh collision
// for near chunks, frustum-friendly meshes, LRU-free lazy geometry release, and a hook for
// the streamed landscape detail layer.
import { Mesh } from 'three';
import RAPIER from '@dimforge/rapier3d-compat';
import { buildTerrainGeometry, cellHasTerrain, terrainCellCoords } from './chunk.js';
import { createTerrainMaterial, terrainMaterialInfo } from './material.js';
import { getTerrainTextures } from './textures.js';
import {
  TERRAIN_CHUNK_SIZE,
  TERRAIN_GRID,
  TERRAIN_RELEASE_MARGIN,
  TERRAIN_WORLD_SIZE,
  getTerrainQuality,
} from './quality.js';

export class TerrainStreamer {
  scene;
  world;
  ground;
  cells = [];
  material;
  detail = null;
  weather = null;
  colliders = 0;
  quality;

  constructor(scene, world, ground, options = {}) {
    this.scene = scene;
    this.world = world;
    this.ground = ground;
    let opts = {};
    if (typeof options === 'string') opts.quality = options;
    else if (options && typeof options === 'object') opts = { ...options };
    this.quality = getTerrainQuality(opts.quality ?? 'high');
    this.collision = opts.collision !== false;
    this.ownsTextures = !!opts.textures;
    this.textures = opts.textures ?? getTerrainTextures();
    this.material = createTerrainMaterial(this.textures, opts.material ?? {});
    this.time = 0;
    this._clockStarted = false;
    this._lastNow = typeof performance !== 'undefined' ? performance.now() : 0;
    this._needNear = [];
    this._needMid = [];
    this._byDist = (a, b) => a._dist - b._dist;
    this._buildCells();
  }

  _buildCells() {
    this.cells.length = 0;
    for (let i = 0; i < TERRAIN_GRID * TERRAIN_GRID; i++) {
      const { x0, z0 } = terrainCellCoords(i, TERRAIN_CHUNK_SIZE);
      if (!cellHasTerrain(x0, z0, TERRAIN_CHUNK_SIZE)) continue;
      const cell = {
        key: i,
        x0,
        z0,
        mesh: null,
        midMesh: null,
        nearMesh: null,
        midGeo: null,
        nearGeo: null,
        collider: null,
        _dist: 0,
        lod: 2,
      };
      this._ensureBase(cell);
      this.cells.push(cell);
    }
  }

  _ensureBase(cell) {
    const q = this.quality;
    const geo = buildTerrainGeometry({
      ground: this.ground,
      x0: cell.x0,
      z0: cell.z0,
      size: TERRAIN_CHUNK_SIZE,
      segments: q.baseSegments,
      skirt: q.skirt,
      lod: 2,
    });
    const mesh = new Mesh(geo.geometry, this.material);
    mesh.receiveShadow = true;
    mesh.castShadow = false;
    mesh.matrixAutoUpdate = false;
    mesh.name = `terrain-base-${cell.key}`;
    this.scene.add(mesh);
    cell.mesh = mesh;
    cell.baseTriangles = geo.triangles;
  }

  _ensureMid(cell) {
    if (cell.midGeo) return;
    const q = this.quality;
    const geo = buildTerrainGeometry({
      ground: this.ground,
      x0: cell.x0,
      z0: cell.z0,
      size: TERRAIN_CHUNK_SIZE,
      segments: q.midSegments,
      skirt: q.skirt,
      lod: 1,
    });
    const mesh = new Mesh(geo.geometry, this.material);
    mesh.receiveShadow = true;
    mesh.castShadow = false;
    mesh.matrixAutoUpdate = false;
    mesh.name = `terrain-mid-${cell.key}`;
    mesh.visible = false;
    this.scene.add(mesh);
    cell.midGeo = geo;
    cell.midMesh = mesh;
    mesh.visible = true;
    cell.mesh.visible = false;
    if (cell.nearMesh) cell.nearMesh.visible = false;
    cell.lod = 1;
  }

  _ensureNear(cell) {
    if (cell.nearGeo) return;
    const q = this.quality;
    const geo = buildTerrainGeometry({
      ground: this.ground,
      x0: cell.x0,
      z0: cell.z0,
      size: TERRAIN_CHUNK_SIZE,
      segments: q.nearSegments,
      skirt: q.skirt,
      lod: 0,
    });
    const mesh = new Mesh(geo.geometry, this.material);
    mesh.receiveShadow = true;
    mesh.castShadow = q.castShadow;
    mesh.matrixAutoUpdate = false;
    mesh.name = `terrain-near-${cell.key}`;
    mesh.visible = false;
    this.scene.add(mesh);
    cell.nearGeo = geo;
    cell.nearMesh = mesh;
    mesh.visible = true;
    cell.mesh.visible = false;
    if (cell.midMesh) cell.midMesh.visible = false;
    cell.lod = 0;
    if (this.collision && !cell.collider) this._createCollider(cell);
  }

  _createCollider(cell) {
    if (!this.collision || cell.collider || !cell.nearGeo) return false;
    const desc = RAPIER.ColliderDesc.trimesh(
      cell.nearGeo.colliderPositions,
      cell.nearGeo.colliderIndices,
      RAPIER.TriMeshFlags.FIX_INTERNAL_EDGES,
    ).setFriction(0.8);
    cell.collider = this.world.createCollider(desc);
    this.colliders++;
    return true;
  }

  _removeCollider(cell) {
    if (!cell.collider) return;
    this.world.removeCollider(cell.collider, false);
    cell.collider = null;
    this.colliders = Math.max(0, this.colliders - 1);
  }

  _releaseNear(cell) {
    if (cell.collider) this._removeCollider(cell);
    if (cell.nearMesh) {
      this.scene.remove(cell.nearMesh);
      cell.nearMesh.visible = false;
    }
    if (cell.nearGeo) {
      cell.nearGeo.geometry.dispose();
      cell.nearGeo = null;
    }
    cell.nearMesh = null;
  }

  _releaseMid(cell) {
    if (cell.midMesh) {
      this.scene.remove(cell.midMesh);
      cell.midMesh.visible = false;
    }
    if (cell.midGeo) {
      cell.midGeo.geometry.dispose();
      cell.midGeo = null;
    }
    cell.midMesh = null;
  }

  attachDetail(detail) {
    this.detail = detail;
  }

  setWeather(weather) {
    this.weather = weather;
    this._syncUniforms();
  }

  syncWeather(weather) {
    if (weather) this.weather = weather;
    this._syncUniforms();
  }

  _syncUniforms() {
    let wet = 0;
    let rain = 0;
    let time = this.time;
    const wu = this.weather?.uniforms;
    if (wu) {
      wet = wu.uWet?.value ?? 0;
      rain = wu.uRain?.value ?? 0;
      const t = wu.uTime?.value;
      if (Number.isFinite(t)) time = t;
    } else {
      const now = typeof performance !== 'undefined' ? performance.now() : 0;
      const dt = Math.min(0.1, Math.max(0, (now - this._lastNow) / 1000));
      this._lastNow = now;
      if (this._clockStarted) this.time += dt;
      this._clockStarted = true;
      time = this.time;
    }
    this._time = time;
    const u = this.material.terrainUniforms;
    if (u) {
      u.uWet.value = wet;
      u.uRain.value = rain;
      u.uTime.value = time;
    }
    if (this.detail) this.detail.setTime(time);
  }

  update(x, z, budget = 1) {
    if (!Number.isFinite(x) || !Number.isFinite(z)) return;
    this._syncUniforms();
    const q = this.quality;
    const S = TERRAIN_CHUNK_SIZE;
    const needNear = this._needNear;
    const needMid = this._needMid;
    needNear.length = 0;
    needMid.length = 0;
    const farRange = Math.max(q.midRange, q.nearRange) + TERRAIN_RELEASE_MARGIN;

    for (const cell of this.cells) {
      const dx = Math.max(cell.x0 - x, 0, x - cell.x0 - S);
      const dz = Math.max(cell.z0 - z, 0, z - cell.z0 - S);
      const d = Math.hypot(dx, dz);
      cell._dist = d;
      const target = d < q.nearRange ? 0 : d < q.midRange ? 1 : 2;

      if (d > farRange) {
        if (cell.nearGeo) this._releaseNear(cell);
        if (cell.midGeo) this._releaseMid(cell);
      } else if (d > q.nearRange + TERRAIN_RELEASE_MARGIN) {
        if (cell.nearGeo) this._releaseNear(cell);
      }

      if (target === 0) {
        if (cell.nearGeo) {
          cell.nearMesh.visible = true;
          if (cell.midMesh) cell.midMesh.visible = false;
          cell.mesh.visible = false;
          cell.lod = 0;
          if (this.collision && !cell.collider) this._createCollider(cell);
        } else if (cell.midGeo) {
          cell.midMesh.visible = true;
          cell.mesh.visible = false;
          if (cell.nearMesh) cell.nearMesh.visible = false;
          cell.lod = 1;
          needNear.push(cell);
        } else {
          cell.mesh.visible = true;
          if (cell.midMesh) cell.midMesh.visible = false;
          if (cell.nearMesh) cell.nearMesh.visible = false;
          cell.lod = 2;
          needNear.push(cell);
        }
      } else if (target === 1) {
        if (cell.nearMesh) cell.nearMesh.visible = false;
        if (cell.midGeo) {
          cell.midMesh.visible = true;
          cell.mesh.visible = false;
          cell.lod = 1;
        } else {
          cell.mesh.visible = true;
          if (cell.midMesh) cell.midMesh.visible = false;
          cell.lod = 2;
          needMid.push(cell);
        }
      } else {
        cell.mesh.visible = true;
        if (cell.midMesh) cell.midMesh.visible = false;
        if (cell.nearMesh) cell.nearMesh.visible = false;
        cell.lod = 2;
      }
    }

    let remaining = budget > 0 ? budget : 1;
    if (needNear.length) {
      if (needNear.length > 1) needNear.sort(this._byDist);
      for (const cell of needNear) {
        if (remaining <= 0) break;
        if (cell.nearGeo) continue;
        this._ensureNear(cell);
        remaining--;
      }
    }
    if (remaining > 0 && needMid.length) {
      if (needMid.length > 1) needMid.sort(this._byDist);
      for (const cell of needMid) {
        if (remaining <= 0) break;
        if (cell.midGeo || cell.nearGeo) continue;
        this._ensureMid(cell);
        remaining--;
      }
    }

    if (this.detail) this.detail.update(x, z, budget > 0 ? budget : 1);
  }

  setQuality(quality) {
    const next = getTerrainQuality(quality);
    if (next.name === this.quality.name) return;
    this.quality = next;
    for (const cell of this.cells) {
      if (cell.nearGeo) this._releaseNear(cell);
      if (cell.midGeo) this._releaseMid(cell);
      if (cell.mesh) {
        this.scene.remove(cell.mesh);
        cell.mesh.geometry.dispose();
        cell.mesh = null;
      }
      this._ensureBase(cell);
      if (cell.mesh) cell.mesh.visible = true;
      cell.lod = 2;
    }
    if (this.detail) this.detail.setQuality(next);
  }

  get loadedCells() {
    let n = 0;
    for (const cell of this.cells) if (cell.nearGeo) n++;
    return n;
  }

  info() {
    let nearMeshes = 0;
    let midMeshes = 0;
    let baseMeshes = 0;
    let triangles = 0;
    let vertices = 0;
    for (const cell of this.cells) {
      for (const [mesh, key] of [
        [cell.nearMesh, 'near'],
        [cell.midMesh, 'mid'],
        [cell.mesh, 'base'],
      ]) {
        if (!mesh || !mesh.visible) continue;
        if (key === 'near') nearMeshes++;
        else if (key === 'mid') midMeshes++;
        else baseMeshes++;
        const idx = mesh.geometry.index;
        triangles += (idx ? idx.count : mesh.geometry.attributes.position.count) / 3;
        vertices += mesh.geometry.attributes.position.count;
      }
    }
    return {
      quality: this.quality.name,
      cells: this.cells.length,
      loadedCells: this.loadedCells,
      nearMeshes,
      midMeshes,
      baseMeshes,
      colliders: this.colliders,
      triangles,
      vertices,
      textureBytes: this.textures.bytes,
      textureSize: this.textures.size,
      layers: ['grass', 'soil', 'sand', 'rock'],
      material: terrainMaterialInfo(this.material),
      detail: this.detail ? this.detail.info() : null,
    };
  }

  dispose() {
    for (const cell of this.cells) {
      if (cell.nearGeo) this._releaseNear(cell);
      if (cell.midGeo) this._releaseMid(cell);
      if (cell.mesh) {
        this.scene.remove(cell.mesh);
        cell.mesh.geometry.dispose();
        cell.mesh = null;
      }
    }
    this.cells.length = 0;
    if (this.detail) {
      this.detail.dispose();
      this.detail = null;
    }
    this.material.dispose();
    if (this.ownsTextures) this.textures.dispose();
  }
}

