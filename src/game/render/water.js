// Water module entry point (Module 10). The implementation lives in ./water/.
// Re-exports keep the recovered Bayside imports (`TA`, `EA`, `bA`) working.
import { CatmullRomCurve3, Vector3 } from 'three';
import { xT } from '../ui/mapDrawing.js';

export {
  Ocean,
  Ocean as TA,
  WATER_GEOMETRY_DEFAULTS,
  createWaterGeometry,
  waterRingRadii,
  DETAIL_WAVES,
  GRAVITY,
  VERTEX_WAVE_COUNT,
  WAVES,
  WAVE_SPECS,
  WIND_ANGLE,
  maxGerstnerCompression,
  sampleOceanSurface,
  waveDamping,
  waveParameters,
  WATER_QUALITY,
  getWaterQuality,
  waterPassSize,
  SEABED_SIZE,
  buildSeabedData,
  createSeabedTexture,
  sampleSeabedData,
  MAX_FOAM_SOURCES,
  addFoamSource,
  createPierFoamSources,
  packFoamSources,
  createPlanarReflection,
  mirrorView,
  createRefractionTarget,
  linearizeDepth,
  buildOceanShaders,
  oceanFragmentShader,
  oceanVertexShader,
} from './water/index.js';

/** Sidewalk/road surface offset used by the world builder. */
export var EA = 0.04;

/** Recovered road-centreline builder (points with smoothed terrain height). Not water rendering. */
export function bA(e) {
  let t = new CatmullRomCurve3(
      e.points.map(([e, t]) => new Vector3(e, 0, t)),
      !1,
      `centripetal`,
    ),
    n = t.getLength(),
    r = Math.max(2, Math.ceil(n / 4)),
    i = t.getSpacedPoints(r),
    a = i.map((e) => xT(e.x, e.z));
  (e.startHeight !== void 0 && (a[0] = e.startHeight), e.endHeight !== void 0 && (a[r] = e.endHeight));
  let o = e.sidewalk ? 10 : 30;
  for (let e = 0; e < 7; e++) {
    let e = a.slice();
    for (let t = 1; t < r; t++) {
      let n = Math.min(o, t, r - t),
        i = 0;
      for (let e = t - n; e <= t + n; e++) i += a[e];
      e[t] = i / (2 * n + 1);
    }
    a = e;
  }
  return {
    def: e,
    points: i.map((e, t) => {
      let o = i[Math.max(0, t - 1)],
        s = i[Math.min(r, t + 1)],
        c = Math.hypot(s.x - o.x, s.z - o.z) || 1;
      return { x: e.x, y: a[t] ?? 3, z: e.z, tx: (s.x - o.x) / c, tz: (s.z - o.z) / c, s: (n * t) / r };
    }),
    halfTotal: 6 + (e.sidewalk ? 3 : 0),
  };
}
