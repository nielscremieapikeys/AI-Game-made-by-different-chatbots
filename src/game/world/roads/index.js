// Module 12 road & infrastructure system. Owns all road, sidewalk, curb, bridge, marking
// and street-furniture rendering, its chunk meshes / static colliders and weather/night
// response. Road topology and the ground physics query stay in the shared layout / vA code.
import { Matrix4, Quaternion, Vector3 } from 'three';
import { ROAD_GRID_NODES } from '../layout.js';
import { xT } from '../../ui/mapDrawing.js';
import { archCausewayRoad, crossSection, roadClass } from './classify.js';
import { ROAD_CHUNK_SIZE, getRoadQuality } from './quality.js';
import { createRoadTextures } from './textures.js';
import { createRoadMaterials } from './materials.js';
import { RoadChunkStore, appendTransformed } from './meshBuilder.js';
import { buildJunctionGeometry, buildRoadGeometry } from './geometry.js';
import { planRoadProps } from './plan.js';
import { addRoadPropColliders, buildRoadFurniture, busStopGeometry } from './furniture.js';

export class RoadSystem {
  constructor(scene, physics, ground, options = {}) {
    this.scene = scene;
    this.physics = physics;
    this.ground = ground;
    this.roads = ground.roads;
    const initial = typeof options === 'string' ? options : options?.quality;
    this.quality = getRoadQuality(initial ?? 'high');
    this.textures = createRoadTextures(this.quality.textureSize);
    this.materials = createRoadMaterials(this.textures);
    this.bridge = archCausewayRoad(this.roads);
    for (const road of this.roads) road.crossSection = crossSection(road.def, road.halfTotal);

    this.store = new RoadChunkStore(ROAD_CHUNK_SIZE);
    this.stats = this.store.stats;
    const ctx = { ground, store: this.store, terrainHeight: (x, z) => xT(x, z) };
    for (const road of this.roads) buildRoadGeometry(road, ctx);
    ROAD_GRID_NODES.forEach((node, index) => buildJunctionGeometry(node, index, ctx));

    this.plan = planRoadProps(this.roads, ROAD_GRID_NODES, ground);
    const shelter = busStopGeometry();
    const m4 = new Matrix4();
    const q4 = new Quaternion();
    const p4 = new Vector3();
    const one = new Vector3(1, 1, 1);
    const up = new Vector3(0, 1, 0);
    for (const stop of this.plan.busStops) {
      q4.setFromAxisAngle(up, stop.rot);
      p4.set(stop.x, stop.y, stop.z);
      m4.compose(p4, q4, one);
      appendTransformed(this.store.writerAt(stop.x, stop.z, 'prop'), shelter, m4);
    }
    shelter.dispose();

    const built = this.store.build(scene, physics, this.materials, this.quality);
    this.chunkMeshes = built.meshes;
    this.colliders = built.colliders;
    this.propColliders = addRoadPropColliders(physics, this.plan);
    this.furniture = buildRoadFurniture(scene, this.plan, this.materials, this.quality, this.textures);

    this.night = 0;
    this.wet = 0;
    this.rain = 0;
    this.weather = null;
    this._lastX = 0;
    this._lastZ = 0;
    this._applyNight();
    this._applyQuality();
    this._syncUniforms();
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
    const wu = this.weather?.uniforms;
    const wet = wu?.uWet?.value ?? 0;
    const rain = wu?.uRain?.value ?? 0;
    const time = wu?.uTime?.value ?? 0;
    this.wet = wet;
    this.rain = rain;
    const u = this.materials.uniforms;
    if (u) {
      u.uWet.value = wet;
      u.uRain.value = rain;
      u.uTime.value = time;
    }
  }

  /** Light per-frame LOD update: marks are hidden beyond the quality range. */
  update(x, z) {
    if (!Number.isFinite(x) || !Number.isFinite(z)) return;
    this._lastX = x;
    this._lastZ = z;
    this._syncUniforms();
    const range = this.quality.markingRange;
    const decalRange = range * 0.85;
    for (const chunk of this.store.chunkList) {
      const d = Math.hypot(chunk.centerX - x, chunk.centerZ - z);
      const marking = chunk.meshes.marking;
      if (marking) marking.visible = d - chunk.radius < range;
      const decal = chunk.meshes.decal;
      if (decal) decal.visible = d - chunk.radius < decalRange;
    }
  }

  setNight(night) {
    this.night = Math.max(0, Math.min(1, night));
    this._applyNight();
  }

  _applyNight() {
    this.materials.lampHead.emissiveIntensity = 0.06 + this.night * 3.4;
    this.materials.pool.opacity = this.night * 0.32;
  }

  setQuality(quality) {
    this.quality = getRoadQuality(quality);
    this._applyQuality();
    this.update(this._lastX, this._lastZ);
  }

  _applyQuality() {
    const q = this.quality;
    if (this.furniture) {
      this.furniture.group.visible = !!q.props;
      if (this.furniture.poolMesh) this.furniture.poolMesh.visible = !!q.pools;
      for (const kind in this.furniture.propMeshes) this.furniture.propMeshes[kind].castShadow = !!q.shadows;
      if (this.furniture.lampBody) this.furniture.lampBody.castShadow = !!q.shadows;
    }
    for (const mesh of this.chunkMeshes) {
      const shadowBucket = !mesh.name.includes('-road-') && !mesh.name.includes('-sidewalk-') && !mesh.name.includes('-curb-') && !mesh.name.includes('-marking-') && !mesh.name.includes('-decal-');
      mesh.castShadow = !!q.shadows && shadowBucket;
    }
  }

  info() {
    let triangles = 0;
    for (const mesh of this.chunkMeshes) {
      const g = mesh.geometry;
      triangles += (g.index ? g.index.count : g.getAttribute('position').count) / 3;
    }
    const classes = { highway: 0, bridge: 0, mountain: 0, arterial: 0, street: 0 };
    for (const road of this.roads) classes[roadClass(road.def)]++;
    return {
      quality: this.quality.name,
      chunks: this.store.chunkList.length,
      meshes: this.chunkMeshes.length,
      triangles,
      colliders: this.colliders.length + this.propColliders.length,
      roadColliders: this.colliders.length,
      propColliders: this.propColliders.length,
      stats: { ...this.stats },
      props: {
        lamps: this.plan.lamps.length,
        busStops: this.plan.busStops.length,
        meters: this.plan.meters.length,
        benches: this.plan.benches.length,
        bins: this.plan.bins.length,
        hydrants: this.plan.hydrants.length,
        boxes: this.plan.boxes.length,
      },
      classes,
      bridge: this.bridge ? { id: this.bridge.id, lift: this.bridge.lift, peak: this.bridge.peak } : null,
      wet: this.wet,
      rain: this.rain,
      night: this.night,
      textureSize: this.textures.size,
      textureBytes: this.textures.bytes,
      visibleProps: this.furniture ? this.furniture.group.visible : false,
      materials: {
        road: { normalMap: !!this.materials.road.normalMap, roughnessMap: !!this.materials.road.roughnessMap, wet: this.materials.uniforms.uWet.value },
        sidewalk: { normalMap: !!this.materials.sidewalk.normalMap, roughnessMap: !!this.materials.sidewalk.roughnessMap },
        markingPolygonOffset: this.materials.marking.polygonOffsetFactor,
        decalPolygonOffset: this.materials.decal.polygonOffsetFactor,
      },
    };
  }

  dispose() {
    this.store.dispose(this.scene, this.physics);
    if (this.physics) {
      for (const c of this.propColliders) this.physics.removeCollider(c, false);
    }
    this.propColliders.length = 0;
    if (this.furniture) {
      const meshes = [this.furniture.lampBody, this.furniture.lampLens, this.furniture.poolMesh, ...Object.values(this.furniture.propMeshes)];
      for (const mesh of meshes) {
        if (!mesh) continue;
        this.scene.remove(mesh);
        mesh.geometry.dispose();
      }
      this.scene.remove(this.furniture.group);
      for (const g of this.furniture.geometries) g.dispose();
    }
    for (const key in this.materials) {
      const m = this.materials[key];
      if (m && m.isMaterial) m.dispose();
    }
    for (const key in this.textures) {
      const t = this.textures[key];
      if (t && t.isTexture) t.dispose();
    }
  }
}
