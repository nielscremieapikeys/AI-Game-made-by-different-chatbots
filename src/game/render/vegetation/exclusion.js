// Where nothing may grow: physics footprints (buildings, posts, walls) and paved rectangles.
export class ExclusionIndex {
  constructor(cell = 12) {
    this.cell = cell;
    this.map = new Map();
    this.count = 0;
  }

  _insert(shape, minX, minZ, maxX, maxZ) {
    const c = this.cell;
    for (let x = Math.floor(minX / c); x <= Math.floor(maxX / c); x++) {
      for (let z = Math.floor(minZ / c); z <= Math.floor(maxZ / c); z++) {
        const key = `${x}:${z}`;
        let list = this.map.get(key);
        if (!list) this.map.set(key, (list = []));
        list.push(shape);
      }
    }
    this.count++;
  }

  /** Oriented box footprint; yaw is the rotation about +Y. */
  addBox(x, z, hx, hz, yaw = 0, top = Infinity) {
    const cos = Math.cos(yaw), sin = Math.sin(yaw);
    const ex = Math.abs(cos) * hx + Math.abs(sin) * hz;
    const ez = Math.abs(sin) * hx + Math.abs(cos) * hz;
    this._insert({ box: true, x, z, hx, hz, cos, sin, top }, x - ex - 4, z - ez - 4, x + ex + 4, z + ez + 4);
  }

  addCircle(x, z, radius, top = Infinity) {
    this._insert({ box: false, x, z, radius, top }, x - radius - 4, z - radius - 4, x + radius + 4, z + radius + 4);
  }

  addRect(x0, z0, x1, z1) {
    this.addBox((x0 + x1) / 2, (z0 + z1) / 2, Math.abs(x1 - x0) / 2, Math.abs(z1 - z0) / 2);
  }

  /**
   * True when (x,z) is within `margin` (<= 4 m) of a footprint. A footprint whose top lies
   * below `ground` (buried foundations, road beds) does not block.
   */
  blocked(x, z, margin = 0, ground = -Infinity) {
    const list = this.map.get(`${Math.floor(x / this.cell)}:${Math.floor(z / this.cell)}`);
    if (!list) return false;
    for (const s of list) {
      if (s.top < ground - 0.05) continue;
      const dx = x - s.x, dz = z - s.z;
      if (!s.box) {
        const r = s.radius + margin;
        if (dx * dx + dz * dz <= r * r) return true;
      } else if (Math.abs(dx * s.cos - dz * s.sin) <= s.hx + margin && Math.abs(dx * s.sin + dz * s.cos) <= s.hz + margin) {
        return true;
      }
    }
    return false;
  }
}

/** True inside a solid box (building, wall, container) rising over 1 m above `ground`; ignores paving and posts. */
export function insideStructure(index, x, z, ground) {
  const list = index.map.get(`${Math.floor(x / index.cell)}:${Math.floor(z / index.cell)}`) ?? [];
  return list.some((s) => s.box && Number.isFinite(s.top) && s.top > ground + 1 &&
    Math.abs((x - s.x) * s.cos - (z - s.z) * s.sin) <= s.hx && Math.abs((x - s.x) * s.sin + (z - s.z) * s.cos) <= s.hz);
}

/** Adds the XZ footprint of every static cuboid / cylinder collider in a Rapier world. */
export function indexColliders(index, physics, shapeTypes) {
  let added = 0;
  physics.forEachCollider((collider) => {
    const body = collider.parent?.();
    if (body && !body.isFixed()) return;
    const type = collider.shapeType();
    const t = collider.translation();
    if (type === shapeTypes.Cuboid || type === shapeTypes.RoundCuboid) {
      const h = collider.halfExtents();
      const q = collider.rotation();
      const yaw = Math.atan2(2 * (q.w * q.y + q.x * q.z), 1 - 2 * (q.y * q.y + q.x * q.x));
      index.addBox(t.x, t.z, h.x, h.z, yaw, t.y + h.y);
      added++;
    } else if (type === shapeTypes.Cylinder || type === shapeTypes.RoundCylinder) {
      index.addCircle(t.x, t.z, collider.radius(), t.y + collider.halfHeight());
      added++;
    }
  });
  return added;
}
