// Camera-centred radial ocean mesh. Dense rings near the player preserve short
// Gerstner waves; the rings then widen so one draw call reaches the horizon.
import { BufferAttribute, BufferGeometry, Float32BufferAttribute, Sphere, Vector3 } from 'three';

export const WATER_GEOMETRY_DEFAULTS = Object.freeze({
  segments: 384,
  nearRadius: 224,
  nearStep: 4,
  midRadius: 400,
  midStep: 8,
  farRadius: 9000,
  growth: 1.07,
});

/** Radial distances of every vertex ring, from the centre out to `farRadius`. */
export function waterRingRadii(options = {}) {
  const o = { ...WATER_GEOMETRY_DEFAULTS, ...options };
  const nearStep = Math.max(0.25, o.nearStep);
  const nearRadius = Math.max(nearStep, o.nearRadius);
  const midStep = Math.max(nearStep, o.midStep);
  const midRadius = Math.max(nearRadius, o.midRadius);
  const farRadius = Math.max(midRadius, o.farRadius);
  const growth = Math.max(1.01, o.growth);

  const radii = [0];
  for (let r = nearStep; r <= nearRadius + 1e-6; r += nearStep) radii.push(Math.min(r, nearRadius));
  let last = radii[radii.length - 1];
  for (let r = last + midStep; r <= midRadius + 1e-6; r += midStep) {
    radii.push(Math.min(r, midRadius));
    last = radii[radii.length - 1];
  }
  while (last < farRadius - 1e-6) {
    last = Math.min(farRadius, last * growth);
    radii.push(last);
  }
  return radii;
}

/**
 * Build the ocean surface geometry. Triangles wind counter-clockwise seen from above
 * (+Y normal) so the default front face is the visible one.
 */
export function createWaterGeometry(options = {}) {
  const o = { ...WATER_GEOMETRY_DEFAULTS, ...options };
  const segments = Math.max(8, Math.floor(o.segments));
  const radii = waterRingRadii(o);
  const rings = radii.length;
  const vertexCount = rings * segments;
  const positions = new Float32Array(vertexCount * 3);
  const indices = new Uint32Array((rings - 1) * segments * 6);

  let vi = 0;
  for (let ring = 0; ring < rings; ring++) {
    const radius = radii[ring];
    for (let segment = 0; segment < segments; segment++) {
      const angle = (segment / segments) * Math.PI * 2;
      positions[vi++] = Math.cos(angle) * radius;
      positions[vi++] = 0;
      positions[vi++] = Math.sin(angle) * radius;
    }
  }

  let ii = 0;
  for (let ring = 0; ring < rings - 1; ring++) {
    for (let segment = 0; segment < segments; segment++) {
      const next = (segment + 1) % segments;
      const a = ring * segments + segment;
      const b = ring * segments + next;
      const c = a + segments;
      const d = b + segments;
      indices[ii++] = a;
      indices[ii++] = b;
      indices[ii++] = c;
      indices[ii++] = b;
      indices[ii++] = d;
      indices[ii++] = c;
    }
  }

  const geometry = new BufferGeometry();
  geometry.setAttribute('position', new Float32BufferAttribute(positions, 3));
  geometry.setIndex(new BufferAttribute(indices, 1));
  geometry.boundingSphere = new Sphere(new Vector3(0, 0, 0), radii[radii.length - 1]);
  return geometry;
}
