// Module 13 - rain streaks and ground splashes. Buffers are allocated once for the
// ultra tier; quality and intensity only change how much of them is drawn.
import {
  BufferAttribute,
  BufferGeometry,
  DynamicDrawUsage,
  InstancedBufferAttribute,
  InstancedBufferGeometry,
  Mesh,
  Points,
  ShaderMaterial,
  Vector2,
  Vector3,
  Vector4,
} from 'three';
import { WEATHER_QUALITY } from '../weather/weatherQuality.js';

export const RAIN_BOX = Object.freeze({ x: 48, y: 26, z: 48 });
const FALL_SPEED = 14; // m/s of the slowest drops
const WIND_SPEED = 9; // m/s of horizontal drift at full wind
const SPLASH_LIFE = 0.28;
const SPLASH_RADIUS = 17;
const SPLASH_LIFT = 0.12; // above the terrain so road surfaces do not bury them

const STREAK_VERTEX = `
uniform float uFall; uniform vec2 uDrift; uniform vec2 uWind; uniform float uAlpha;
uniform vec3 uEye; uniform vec4 uDry;
attribute vec4 seed;
varying float vAlpha; varying float vAcross;
void main() {
  vec3 box = vec3(${RAIN_BOX.x.toFixed(1)}, ${RAIN_BOX.y.toFixed(1)}, ${RAIN_BOX.z.toFixed(1)});
  float speed = 1.0 + floor(seed.w * 4.0) * 0.25;
  vec3 p = seed.xyz * box + vec3(uDrift.x, -uFall * speed, uDrift.y);
  p = mod(p - uEye, box) - box * 0.5 + uEye;
  vec3 dir = normalize(vec3(uWind.x, -${FALL_SPEED.toFixed(1)} * speed, uWind.y));
  vec3 side = normalize(cross(dir, p - cameraPosition) + vec3(0.0001, 0.0, 0.0));
  float len = 0.34 + 0.4 * fract(seed.w * 7.31);
  vec3 world = p - dir * position.y * len + side * position.x * 0.016;
  float near = length(p.xz - uEye.xz);
  // No rain inside the cabin around your eye, nor under the garage roof.
  bool indoors = p.x > uDry.x && p.z > uDry.y && p.x < uDry.z && p.z < uDry.w;
  vAlpha = indoors ? 0.0 : uAlpha * smoothstep(1.4, 3.2, near) * (1.0 - smoothstep(16.0, 24.0, near)) * (1.0 - position.y * 0.85);
  vAcross = position.x * 2.0;
  gl_Position = projectionMatrix * viewMatrix * vec4(world, 1.0);
}`;

const STREAK_FRAGMENT = `
uniform float uLight;
varying float vAlpha; varying float vAcross;
void main() {
  float a = vAlpha * (1.0 - vAcross * vAcross) * 0.62;
  if (a < 0.006) discard;
  gl_FragColor = vec4(vec3(0.72, 0.8, 0.9) * uLight, a);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`;

const SPLASH_VERTEX = `
uniform float uTime; uniform float uScale; uniform vec4 uDry;
attribute float birth;
varying float vAge;
void main() {
  vAge = clamp((uTime - birth) / ${SPLASH_LIFE.toFixed(2)}, 0.0, 1.0);
  bool indoors = position.x > uDry.x && position.z > uDry.y && position.x < uDry.z && position.z < uDry.w;
  vec4 mv = viewMatrix * vec4(position, 1.0);
  gl_Position = projectionMatrix * mv;
  gl_PointSize = indoors ? 0.0 : clamp(uScale * (0.09 + 0.17 * vAge) / max(-mv.z, 0.5), 0.0, 48.0);
}`;

const SPLASH_FRAGMENT = `
uniform float uAlpha; uniform float uLight;
varying float vAge;
void main() {
  vec2 q = gl_PointCoord - 0.5;
  float crown = 1.0 - smoothstep(0.02, 0.1, length(q * vec2(2.2, 1.0) + vec2(0.0, 0.16 * (1.0 - vAge))));
  q.y *= 2.6;
  float ring = 1.0 - smoothstep(0.0, 0.09, abs(length(q) - (0.12 + 0.34 * vAge)));
  float a = max(ring, crown * (1.0 - vAge * 2.0)) * (1.0 - vAge) * uAlpha * 0.6;
  if (a < 0.01) discard;
  gl_FragColor = vec4(vec3(0.8, 0.86, 0.94) * uLight, a);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`;

export class Precipitation {
  constructor(scene, { dryBox = new Vector4(), heightAt = () => 0, random = Math.random } = {}) {
    this.scene = scene;
    this.heightAt = heightAt;
    this.random = random;
    this.quality = WEATHER_QUALITY.high;
    this.time = 0;
    this._size = new Vector2();

    const capacity = WEATHER_QUALITY.ultra;
    const streakGeometry = new InstancedBufferGeometry();
    streakGeometry.setAttribute('position', new BufferAttribute(new Float32Array([-0.5, 0, 0, 0.5, 0, 0, 0.5, 1, 0, -0.5, 1, 0]), 3));
    streakGeometry.setIndex([0, 1, 2, 0, 2, 3]);
    const seeds = new Float32Array(capacity.streaks * 4);
    for (let i = 0; i < seeds.length; i++) seeds[i] = random();
    streakGeometry.setAttribute('seed', new InstancedBufferAttribute(seeds, 4));
    streakGeometry.instanceCount = 0;
    this.uniforms = {
      uFall: { value: 0 },
      uDrift: { value: new Vector2() },
      uWind: { value: new Vector2() },
      uAlpha: { value: 0 },
      uLight: { value: 1 },
      uEye: { value: new Vector3() },
      uDry: { value: dryBox },
    };
    this.streaks = new Mesh(streakGeometry, new ShaderMaterial({
      uniforms: this.uniforms,
      vertexShader: STREAK_VERTEX,
      fragmentShader: STREAK_FRAGMENT,
      transparent: true,
      depthWrite: false,
      side: 2,
    }));

    const splashGeometry = new BufferGeometry();
    this.splashPosition = new BufferAttribute(new Float32Array(capacity.splashes * 3), 3).setUsage(DynamicDrawUsage);
    this.splashBirth = new BufferAttribute(new Float32Array(capacity.splashes).fill(-1), 1).setUsage(DynamicDrawUsage);
    splashGeometry.setAttribute('position', this.splashPosition);
    splashGeometry.setAttribute('birth', this.splashBirth);
    splashGeometry.setDrawRange(0, 0);
    this.splashUniforms = {
      uTime: { value: 0 },
      uScale: { value: 500 },
      uAlpha: this.uniforms.uAlpha,
      uLight: this.uniforms.uLight,
      uDry: this.uniforms.uDry,
    };
    this.splashes = new Points(splashGeometry, new ShaderMaterial({
      uniforms: this.splashUniforms,
      vertexShader: SPLASH_VERTEX,
      fragmentShader: SPLASH_FRAGMENT,
      transparent: true,
      depthWrite: false,
    }));
    this.splashes.onBeforeRender = (renderer, _scene, camera) => {
      renderer.getDrawingBufferSize?.(this._size);
      if (this._size.y > 0) this.splashUniforms.uScale.value = (this._size.y * camera.projectionMatrix.elements[5]) / 2;
    };

    for (const object of [this.streaks, this.splashes]) {
      object.frustumCulled = false;
      object.visible = false;
      object.renderOrder = 3; // after the transparent ocean
      scene.add(object);
    }
  }

  setQuality(quality) {
    this.quality = quality;
  }

  /** Draw counts for an intensity: light rain is sparser, not just fainter. */
  counts(rain) {
    if (rain <= 0.01) return { streaks: 0, splashes: 0 };
    const density = 0.3 + 0.7 * Math.min(1, rain);
    return {
      streaks: Math.round(this.quality.streaks * density),
      splashes: Math.round(this.quality.splashes * density),
    };
  }

  update(dt, { eye, rain = 0, windX = 0, windZ = 0, daylight = 1, sheltered = false }) {
    const counts = this.counts(sheltered ? 0 : rain);
    this.streaks.visible = counts.streaks > 0;
    this.splashes.visible = counts.splashes > 0;
    this.streaks.geometry.instanceCount = counts.streaks;
    this.splashes.geometry.setDrawRange(0, counts.splashes);

    const u = this.uniforms;
    const vx = windX * WIND_SPEED;
    const vz = windZ * WIND_SPEED;
    // Offsets are integrated, so a changing wind never makes drops jump.
    u.uFall.value = (u.uFall.value + dt * FALL_SPEED) % (RAIN_BOX.y * 4);
    u.uDrift.value.set((u.uDrift.value.x + dt * vx) % RAIN_BOX.x, (u.uDrift.value.y + dt * vz) % RAIN_BOX.z);
    u.uWind.value.set(vx, vz);
    u.uAlpha.value = Math.min(1, rain * 1.6) * (0.65 + 0.35 * rain);
    u.uLight.value = 0.3 + 0.7 * Math.min(1, Math.max(0, daylight));
    u.uEye.value.copy(eye);

    this.time += dt;
    if (this.time > 3600) {
      this.time -= 3600;
      this.splashBirth.array.fill(-1);
    }
    this.splashUniforms.uTime.value = this.time;
    if (counts.splashes > 0) this.respawn(counts.splashes, eye);
  }

  respawn(count, eye) {
    const position = this.splashPosition.array;
    const birth = this.splashBirth.array;
    let changed = false;
    for (let i = 0; i < count; i++) {
      if (birth[i] >= 0 && this.time - birth[i] < SPLASH_LIFE) continue;
      const angle = this.random() * Math.PI * 2;
      const radius = 1.5 + Math.sqrt(this.random()) * SPLASH_RADIUS;
      const x = eye.x + Math.cos(angle) * radius;
      const z = eye.z + Math.sin(angle) * radius;
      position[i * 3] = x;
      position[i * 3 + 1] = Math.max(0, this.heightAt(x, z)) + SPLASH_LIFT;
      position[i * 3 + 2] = z;
      // Staggered births keep the splashes from pulsing together.
      birth[i] = this.time - this.random() * SPLASH_LIFE * 0.4;
      changed = true;
    }
    if (changed) {
      this.splashPosition.needsUpdate = true;
      this.splashBirth.needsUpdate = true;
    }
  }

  hide() {
    this.streaks.visible = false;
    this.splashes.visible = false;
  }

  dispose() {
    for (const object of [this.streaks, this.splashes]) {
      this.scene.remove(object);
      object.geometry.dispose();
      object.material.dispose();
    }
  }
}
