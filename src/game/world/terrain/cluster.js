// Clustered foliage card geometry (recovered from the original terrain module, kept as a
// shared helper so the terrain wrapper still exports `yj`).
import { PlaneGeometry, Vector3 } from 'three';
import { mergeGeometries } from '../../core/geometry.js';

export function clusteredFoliage(random, count, radius, verticalRadius, centerY, cardSize) {
  const parts = [];
  for (let i = 0; i < count; i++) {
    const dir = new Vector3(random() - 0.5, random() - 0.45, random() - 0.5).normalize();
    const s = 0.45 + random() * 0.55;
    const center = new Vector3(dir.x * radius * s, centerY + dir.y * verticalRadius * s, dir.z * radius * s);
    const card = new PlaneGeometry(cardSize, cardSize);
    card.rotateX((random() - 0.5) * 1.8);
    card.rotateY(random() * Math.PI * 2);
    card.translate(center.x, center.y, center.z);
    const pos = card.getAttribute('position');
    const nrm = card.getAttribute('normal');
    for (let v = 0; v < pos.count; v++) {
      const n = new Vector3(pos.getX(v), pos.getY(v) - centerY + 0.8, pos.getZ(v)).normalize();
      nrm.setXYZ(v, n.x, n.y, n.z);
    }
    parts.push(card);
  }
  return mergeGeometries(parts);
}

export const yj = clusteredFoliage;
