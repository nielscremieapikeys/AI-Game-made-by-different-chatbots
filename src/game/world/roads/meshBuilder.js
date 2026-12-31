// Module 12 road geometry accumulation: per-chunk attribute writers, merged meshes and
// one Rapier trimesh collider per road chunk built from the same vertices as the visuals.
import { BufferAttribute, BufferGeometry, Float32BufferAttribute, Mesh, Vector3 } from 'three';
import RAPIER from '@dimforge/rapier3d-compat';

export const BUCKETS = {
  road: { uv: true, lateral: true },
  sidewalk: { uv: true, lateral: true },
  curb: { uv: true, lateral: true },
  bridge: { uv: true, lateral: true },
  metal: { uv: true },
  prop: { uv: true, color: true },
  marking: { uv: true, color: true },
  decal: { uv: true },
};

/** Buckets whose geometry also forms the drivable / walkable Rapier collider. */
export const COLLIDABLE_BUCKETS = ['road', 'sidewalk', 'curb', 'bridge', 'metal', 'prop'];
/** Buckets that may cast shadows on high quality. */
export const SHADOW_BUCKETS = ['prop', 'metal', 'bridge'];

export class GeoWriter {
  constructor(attrs) {
    this.attrs = attrs;
    this.position = [];
    this.uv = attrs.uv ? [] : null;
    this.color = attrs.color ? [] : null;
    this.lateral = attrs.lateral ? [] : null;
    this.vertexCount = 0;
  }

  vertex(x, y, z, u = 0, v = 0, color = null, lateral = 0) {
    this.position.push(x, y, z);
    if (this.uv) this.uv.push(u, v);
    if (this.color) {
      if (color) this.color.push(color[0], color[1], color[2]);
      else this.color.push(1, 1, 1);
    }
    if (this.lateral) this.lateral.push(lateral);
    this.vertexCount++;
  }

  geometry() {
    const g = new BufferGeometry();
    g.setAttribute('position', new Float32BufferAttribute(this.position, 3));
    if (this.uv) g.setAttribute('uv', new Float32BufferAttribute(this.uv, 2));
    if (this.color) g.setAttribute('color', new Float32BufferAttribute(this.color, 3));
    if (this.lateral) g.setAttribute('aLateral', new Float32BufferAttribute(this.lateral, 1));
    g.computeVertexNormals();
    g.computeBoundingSphere();
    return g;
  }
}

/**
 * Spatial store of road geometry writers. Geometry is grouped into square chunks so
 * frustum culling, marking LOD and collider count stay bounded.
 */
export class RoadChunkStore {
  constructor(size = 300) {
    this.size = size;
    this.chunks = new Map();
    this.chunkList = [];
    this.stats = {
      markings: 0,
      decals: 0,
      manholes: 0,
      arrows: 0,
      crosswalks: 0,
      stopBars: 0,
      parkingTicks: 0,
      bikeLanes: 0,
      guardrailPosts: 0,
      piers: 0,
      bridgeTiles: 0,
    };
  }

  keyAt(x, z) {
    return `${Math.floor(x / this.size)}:${Math.floor(z / this.size)}`;
  }

  writerAt(x, z, bucket) {
    const key = this.keyAt(x, z);
    let chunk = this.chunks.get(key);
    if (!chunk) {
      chunk = { key, buckets: new Map(), meshes: {}, collider: null, centerX: 0, centerZ: 0, radius: 0 };
      this.chunks.set(key, chunk);
      this.chunkList.push(chunk);
    }
    let writer = chunk.buckets.get(bucket);
    if (!writer) {
      writer = new GeoWriter(BUCKETS[bucket]);
      chunk.buckets.set(bucket, writer);
    }
    return writer;
  }

  /**
   * Convert every writer to one mesh per bucket. Returns chunk meshes and the static
   * colliders created in the Rapier world.
   */
  build(scene, physics, materials, quality) {
    const meshes = [];
    const colliders = [];
    for (const chunk of this.chunkList) {
      const collidable = [];
      for (const [bucket, writer] of chunk.buckets) {
        if (!writer.vertexCount) continue;
        const geometry = writer.geometry();
        const mesh = new Mesh(geometry, materials[bucket]);
        mesh.name = `road-${bucket}-${chunk.key}`;
        mesh.receiveShadow = bucket !== 'decal';
        mesh.castShadow = !!quality.shadows && SHADOW_BUCKETS.includes(bucket);
        mesh.matrixAutoUpdate = false;
        mesh.updateMatrix();
        scene.add(mesh);
        chunk.meshes[bucket] = mesh;
        meshes.push(mesh);
        const bs = geometry.boundingSphere;
        if (bs) {
          chunk.centerX = bs.center.x;
          chunk.centerZ = bs.center.z;
          chunk.radius = bs.radius;
        }
        if (COLLIDABLE_BUCKETS.includes(bucket)) collidable.push(writer.position);
      }
      if (physics && collidable.length) {
        let total = 0;
        for (const list of collidable) total += list.length;
        const positions = new Float32Array(total);
        let offset = 0;
        for (const list of collidable) {
          positions.set(list, offset);
          offset += list.length;
        }
        const vertexCount = total / 3;
        const indices = new Uint32Array(vertexCount);
        for (let i = 0; i < vertexCount; i++) indices[i] = i;
        const desc = RAPIER.ColliderDesc.trimesh(positions, indices, RAPIER.TriMeshFlags.FIX_INTERNAL_EDGES).setFriction(0.8);
        chunk.collider = physics.createCollider(desc);
        colliders.push(chunk.collider);
      }
      // Writers are no longer needed once GPU buffers exist.
      chunk.buckets.clear();
    }
    return { meshes, colliders };
  }

  dispose(scene, physics) {
    for (const chunk of this.chunkList) {
      for (const bucket in chunk.meshes) {
        const mesh = chunk.meshes[bucket];
        scene.remove(mesh);
        mesh.geometry.dispose();
      }
      if (chunk.collider && physics) physics.removeCollider(chunk.collider, false);
      chunk.meshes = {};
      chunk.collider = null;
    }
    this.chunkList.length = 0;
    this.chunks.clear();
  }
}

const _v = new Vector3();

/** Append an existing non-indexed coloured geometry (e.g. a bus shelter) to a chunk writer. */
export function appendTransformed(writer, geometry, matrix) {
  const pos = geometry.getAttribute('position');
  const uv = geometry.getAttribute('uv');
  const col = geometry.getAttribute('color');
  for (let i = 0; i < pos.count; i++) {
    _v.fromBufferAttribute(pos, i).applyMatrix4(matrix);
    writer.vertex(
      _v.x,
      _v.y,
      _v.z,
      uv ? uv.getX(i) : 0,
      uv ? uv.getY(i) : 0,
      col ? [col.getX(i), col.getY(i), col.getZ(i)] : null,
      0,
    );
  }
}
