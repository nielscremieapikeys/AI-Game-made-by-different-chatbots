// Binds the pure placement rules to the running Bayside / Vice Coast world.
import { ShapeType } from '@dimforge/rapier3d-compat';
import { a5 } from '../../audio/audioEngine.js';
import { yT } from '../../ui/mapDrawing.js';
import { yA } from '../../vehicles/vehiclePhysics.js';
import { inViceCity } from '../../world/viceLayout.js';
import { ExclusionIndex, indexColliders } from './exclusion.js';

export function createWorldAdapter(ground) {
  return {
    heightAt: (x, z) => ground.heightAt(x, z),
    surfaceAt: (x, z) => ground.surfaceAt(x, z),
    /** Distance beyond the edge of the nearest road including its sidewalk. */
    roadClearance(x, z) {
      let clearance = Infinity;
      for (const [index, hit] of ground.near(x, z)) clearance = Math.min(clearance, hit.dist - ground.roads[index].halfTotal);
      return clearance;
    },
    zone(x, z) {
      // Paved Vice Coast blocks, the container yard, the sea front and anything off land stay bare.
      if (inViceCity(x, z) || yA(x, z) || yT(x, z) < 4) return 'none';
      if (x > 930 && x < 1060 && z > 60 && z < 250) return 'none';
      return Math.abs(x) < 455 && z > 895 ? 'town' : 'wild';
    },
    forest: (x, z) => a5(x * 0.0055 + 11, z * 0.0055, 3),
  };
}

export function createExclusion(physics, pavedRects) {
  const index = new ExclusionIndex();
  indexColliders(index, physics, ShapeType);
  for (const [x0, z0, x1, z1] of pavedRects) index.addRect(x0, z0, x1, z1);
  return index;
}
