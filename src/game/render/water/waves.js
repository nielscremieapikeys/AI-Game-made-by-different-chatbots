// Gerstner wave spectrum for the BAYSIDE ocean (Module 10).
// Pure math shared by the vertex/fragment shaders (constants are baked into GLSL)
// and by CPU helpers such as buoyancy or tests.

export const GRAVITY = 9.81;

/** Dominant travel direction of the swell (radians, 0 = +Z). Waves move toward the island's south shore. */
export const WIND_ANGLE = Math.PI + 0.35;

// Wavelength (m), amplitude (m), horizontal steepness Q, direction offset (deg), phase offset (rad).
// Amplitudes fall off with wavelength (Pierson-Moskowitz style) so the sea reads as swell + chop.
export const WAVE_SPECS = Object.freeze([
  Object.freeze({ wavelength: 64, amplitude: 0.36, steepness: 0.85, angleDeg: 0, phase: 0 }),
  Object.freeze({ wavelength: 41, amplitude: 0.24, steepness: 0.85, angleDeg: 24, phase: 1.7 }),
  Object.freeze({ wavelength: 27, amplitude: 0.15, steepness: 0.8, angleDeg: -31, phase: 4.2 }),
  Object.freeze({ wavelength: 18, amplitude: 0.1, steepness: 0.75, angleDeg: 52, phase: 2.6 }),
  Object.freeze({ wavelength: 11.5, amplitude: 0.06, steepness: 0.7, angleDeg: -18, phase: 5.1 }),
  Object.freeze({ wavelength: 7.4, amplitude: 0.038, steepness: 0.65, angleDeg: 67, phase: 0.9 }),
  Object.freeze({ wavelength: 4.7, amplitude: 0.024, steepness: 0.6, angleDeg: -44, phase: 3.3 }),
  Object.freeze({ wavelength: 3.1, amplitude: 0.015, steepness: 0.55, angleDeg: 15, phase: 1.2 }),
]);

/** Waves that displace vertices. The three shortest trains are added per-pixel as normal detail. */
export const VERTEX_WAVE_COUNT = 6;

const DEG = Math.PI / 180;

export const WAVES = Object.freeze(
  WAVE_SPECS.map((spec, index) => {
    const k = (2 * Math.PI) / spec.wavelength;
    const heading = WIND_ANGLE + spec.angleDeg * DEG;
    return Object.freeze({
      index,
      wavelength: spec.wavelength,
      amplitude: spec.amplitude,
      steepness: spec.steepness,
      phase: spec.phase,
      k,
      omega: Math.sqrt(GRAVITY * k),
      dirX: Math.sin(heading),
      dirZ: Math.cos(heading),
    });
  }),
);

// Short detail wavelets that only perturb the per-pixel normal. Same convention as WAVES.
export const DETAIL_WAVE_SPECS = Object.freeze([
  Object.freeze({ wavelength: 5.9, amplitude: 0.032, angleDeg: 72, phase: 0.4 }),
  Object.freeze({ wavelength: 3.6, amplitude: 0.019, angleDeg: -37, phase: 2.1 }),
  Object.freeze({ wavelength: 2.15, amplitude: 0.01, angleDeg: 18, phase: 4.7 }),
  Object.freeze({ wavelength: 1.35, amplitude: 0.0055, angleDeg: -65, phase: 1.3 }),
]);

export const DETAIL_WAVES = Object.freeze(
  DETAIL_WAVE_SPECS.map((spec) => {
    const k = (2 * Math.PI) / spec.wavelength;
    const heading = WIND_ANGLE + spec.angleDeg * DEG;
    return Object.freeze({
      wavelength: spec.wavelength,
      amplitude: spec.amplitude,
      phase: spec.phase,
      k,
      omega: Math.sqrt(GRAVITY * k),
      dirX: Math.sin(heading),
      dirZ: Math.cos(heading),
    });
  }),
);

const clamp01 = (v) => (v < 0 ? 0 : v > 1 ? 1 : v);

/**
 * Weather response of the sea. `storm` is 0 (calm) .. 1 (heavy rain).
 * All values are bounded so the summed Gerstner steepness stays well below the
 * point where crests fold over (sum Q*k*A < 1).
 */
export function waveParameters(storm = 0) {
  const s = clamp01(Number.isFinite(storm) ? storm : 0);
  return {
    storm: s,
    waveScale: 1 + 0.55 * s,
    choppiness: 1 + 0.32 * s,
    whitecap: 0.1 + 0.9 * s,
    ripple: 0.55 + 0.7 * s,
  };
}

/** Upper bound of the summed Gerstner horizontal compression for a weather state. */
export function maxGerstnerCompression(params = waveParameters(0)) {
  let sum = 0;
  for (const w of WAVES) sum += w.steepness * w.k * w.amplitude * params.waveScale * params.choppiness;
  return sum;
}

/**
 * CPU evaluation of the same Gerstner sum as the vertex shader.
 * Returns the displaced position, height and analytic normal in world space (XZ in, Y up).
 */
export function sampleOceanSurface(x, z, time, options = {}) {
  const waveScale = options.waveScale ?? 1;
  const choppiness = options.choppiness ?? 1;
  const damping = options.damping ?? 1;
  const windRotation = options.windAngle ?? 0;
  const maxWaves = Math.min(WAVES.length, options.maxWaves ?? WAVES.length);
  const cr = Math.cos(windRotation);
  const sr = Math.sin(windRotation);

  let offsetX = 0;
  let offsetZ = 0;
  let height = 0;
  let gxx = 0;
  let gxz = 0;
  let gzz = 0;
  let hx = 0;
  let hz = 0;

  for (let i = 0; i < maxWaves; i++) {
    const w = WAVES[i];
    const dx = w.dirX * cr - w.dirZ * sr;
    const dz = w.dirX * sr + w.dirZ * cr;
    const amp = w.amplitude * waveScale * damping;
    const theta = w.k * (dx * x + dz * z) - w.omega * time + w.phase;
    const s = Math.sin(theta);
    const c = Math.cos(theta);
    const steep = w.steepness * choppiness;
    const ka = w.k * amp;
    offsetX += dx * steep * amp * c;
    offsetZ += dz * steep * amp * c;
    height += amp * s;
    gxx += steep * ka * dx * dx * s;
    gxz += steep * ka * dx * dz * s;
    gzz += steep * ka * dz * dz * s;
    hx += ka * dx * c;
    hz += ka * dz * c;
  }

  // Tangents of the Gerstner surface: Tx = dP/dx, Tz = dP/dz. Normal = Tz x Tx.
  const txX = 1 - gxx;
  const txY = hx;
  const txZ = -gxz;
  const tzX = -gxz;
  const tzY = hz;
  const tzZ = 1 - gzz;
  let nx = tzY * txZ - tzZ * txY;
  let ny = tzZ * txX - tzX * txZ;
  let nz = tzX * txY - tzY * txX;
  const len = Math.hypot(nx, ny, nz) || 1;
  nx /= len;
  ny /= len;
  nz /= len;

  return {
    x: x + offsetX,
    z: z + offsetZ,
    height,
    offsetX,
    offsetZ,
    jacobian: 1 - (gxx + gzz),
    crest: (gxx + gzz) * 2.2 + height * 0.52,
    normal: { x: nx, y: Math.abs(ny) || 1, z: nz },
  };
}

/** Smooth shallow-water damping shared with the vertex shader. */
export function waveDamping(depth) {
  const t = Math.min(1, Math.max(0, (depth - 0.08) / (2.6 - 0.08)));
  return t * t * (3 - 2 * t);
}
