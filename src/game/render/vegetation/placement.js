// Deterministic placement rules. `world` is an adapter:
// heightAt(x,z), surfaceAt(x,z), roadClearance(x,z), zone(x,z), forest(x,z) -> noise (>0.04 is woodland)
import { GROUND_CHUNK, ROAD_MARGIN, SHRUB_ROAD_MARGIN, TREE_VARIANTS } from './config.js';
import { hash2, mulberry32, valueNoise } from './random.js';

/** Picks a species for an authored tree; low-frequency noise makes groves instead of salt-and-pepper. */
export function speciesFor(kind, x, z, zone) {
  const grove = valueNoise(x / 85, z / 85, 21);
  const roll = hash2(x, z, 7);
  if (kind === 'pine') return grove + (roll - 0.5) * 0.3 > 0.54 ? 'stonepine' : 'spruce';
  if (zone === 'town') return roll < 0.55 ? 'linden' : 'oak';
  if (grove > 0.63) return roll < 0.8 ? 'birch' : 'linden';
  return grove < 0.38 || roll < 0.55 ? 'oak' : 'linden';
}

export function assignTree(source, kind, zone) {
  return {
    ...source,
    species: speciesFor(kind, source.x, source.z, zone),
    variant: Math.floor(hash2(source.x, source.z, 9) * TREE_VARIANTS),
    tint: hash2(source.x, source.z, 13),
  };
}

/** Bushes authored in tight rows are hedges; returns each one with `hedge` and its row yaw. */
export function classifyBushes(bushes, reach = 1.9) {
  const grid = new Map();
  const key = (x, z) => `${Math.floor(x / reach)}:${Math.floor(z / reach)}`;
  for (const b of bushes) {
    const k = key(b.x, b.z);
    if (!grid.has(k)) grid.set(k, []);
    grid.get(k).push(b);
  }
  return bushes.map((b) => {
    let best = null, bestDistance = reach, neighbours = 0;
    for (let i = -1; i <= 1; i++) {
      for (let j = -1; j <= 1; j++) {
        for (const other of grid.get(key(b.x + i * reach, b.z + j * reach)) ?? []) {
          if (other === b) continue;
          const d = Math.hypot(other.x - b.x, other.z - b.z);
          if (d < reach) neighbours++;
          if (d < bestDistance) { best = other; bestDistance = d; }
        }
      }
    }
    // Model hedge segments run along local X.
    return { ...b, hedge: neighbours >= 1, rowYaw: best ? Math.atan2(-(best.z - b.z), best.x - b.x) : b.yaw };
  });
}

function allowedGround(world, exclusion, x, z, roadMargin, footprintMargin) {
  if (world.roadClearance(x, z) < roadMargin) return null;
  const zone = world.zone(x, z);
  if (zone === 'none') return null;
  if (world.surfaceAt(x, z) !== 'grass') return null;
  const y = world.heightAt(x, z);
  if (y < 0.7) return null;
  if (exclusion.blocked(x, z, footprintMargin, y)) return null;
  return { y, zone };
}

/**
 * Ground cover for one chunk. Heights come from a coarse lattice (bilinear), so a chunk costs a few
 * hundred terrain samples instead of thousands.
 */
export function scatterChunk(cx, cz, world, exclusion, preset) {
  const size = GROUND_CHUNK;
  const x0 = cx * size, z0 = cz * size;
  const N = 16, step = size / N;
  const cells = new Array((N + 1) * (N + 1));
  const sample = (i, j) => {
    const k = j * (N + 1) + i;
    if (cells[k] === undefined) {
      const x = x0 + i * step, z = z0 + j * step;
      cells[k] = { y: world.heightAt(x, z), ok: !!allowedGround(world, exclusion, x, z, ROAD_MARGIN, 0.5) };
    }
    return cells[k];
  };
  const locate = (x, z) => {
    const fx = (x - x0) / step, fz = (z - z0) / step;
    const i = Math.min(N - 1, Math.floor(fx)), j = Math.min(N - 1, Math.floor(fz));
    const u = fx - i, v = fz - j;
    const a = sample(i, j), b = sample(i + 1, j), c = sample(i, j + 1), d = sample(i + 1, j + 1);
    if (!(a.ok && b.ok && c.ok && d.ok)) return null;
    return a.y + (b.y - a.y) * u + (c.y - a.y) * v + (a.y - b.y - c.y + d.y) * u * v;
  };

  const out = { lawn: [], meadow: [], fern: [], flower: [], litter: [], shrub: [] };
  const rand = mulberry32((Math.imul(cx, 73856093) ^ Math.imul(cz, 19349663)) >>> 0);
  const spacing = preset.grassSpacing;
  const count = Math.round(size / spacing);
  for (let i = 0; i < count; i++) {
    for (let j = 0; j < count; j++) {
      const x = x0 + ((i + rand()) * size) / count;
      const z = z0 + ((j + rand()) * size) / count;
      const roll = rand(), yaw = rand() * Math.PI * 2, tint = rand(), grow = rand();
      const y = locate(x, z);
      if (y === null) continue;
      const zone = world.zone(x, z);
      const clump = valueNoise(x / 5.5, z / 5.5, 31);
      const patch = valueNoise(x / 19, z / 19, 33);
      const item = { x, y: y - 0.02, z, yaw, tint, dry: patch };
      if (zone === 'town') {
        // Gardens and parks: short lawn with flower beds gathered in patches.
        if (patch > 0.66 && clump > 0.55 && roll < 0.3) out.flower.push({ ...item, scale: 0.7 + grow * 0.5, hue: valueNoise(x / 7, z / 7, 37) });
        else out.lawn.push({ ...item, scale: 0.75 + grow * 0.45 });
        continue;
      }
      if (world.forest(x, z) > 0.04) {
        if (roll < 0.07 && clump > 0.45) out.fern.push({ ...item, scale: 0.65 + grow * 0.8 });
        else if (roll < 0.34) out.litter.push({ ...item, scale: 0.7 + grow * 0.8 });
        else if (roll < 0.62 && clump > 0.4) out.meadow.push({ ...item, scale: 0.45 + grow * 0.4 });
        continue;
      }
      // Open country: tall drifts, short gaps and the occasional bald spot.
      if (clump < 0.2 && roll < 0.8) continue;
      const verge = world.roadClearance(x, z) < 5;
      if (!verge && patch > 0.7 && roll < 0.08) out.flower.push({ ...item, scale: 0.8 + grow * 0.6, hue: valueNoise(x / 11, z / 11, 37) });
      else if (!verge && clump > 0.52) out.meadow.push({ ...item, scale: 0.6 + (clump - 0.52) * 1.4 + grow * 0.45 });
      else out.lawn.push({ ...item, scale: (verge ? 0.8 : 1.1) + grow * 0.7 });
    }
  }

  // Shrubs: sparse in gardens, thicker on woodland edges.
  const tries = Math.round(14 * preset.shrubs);
  for (let i = 0; i < tries; i++) {
    const x = x0 + rand() * size, z = z0 + rand() * size;
    const roll = rand(), yaw = rand() * Math.PI * 2, grow = rand(), tint = rand();
    const spot = allowedGround(world, exclusion, x, z, SHRUB_ROAD_MARGIN, 1.2);
    if (!spot) continue;
    const forest = world.forest(x, z);
    const chance = spot.zone === 'town' ? 0.16 : forest > 0.04 ? 0.55 : forest > -0.08 ? 0.4 : 0.07;
    if (roll < chance) out.shrub.push({ x, y: spot.y - 0.08, z, yaw, tint, scale: 0.45 + grow * grow * 0.85 });
  }
  return out;
}
