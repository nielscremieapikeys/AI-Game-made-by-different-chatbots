// Module 13 - weather simulation. Pure JavaScript (no Three.js): transitions,
// wind, surface wetness, puddles and lightning. Renderers, audio and gameplay
// only read the state it produces.
import {
  DYNAMIC_WEATHER,
  WEATHER_PARAMS,
  normalizeWeatherType,
  weatherType,
} from './weatherTypes.js';

const clamp01 = (v) => Math.min(1, Math.max(0, v));
const lerp = (a, b, t) => a + (b - a) * t;
const ease = (t) => {
  const x = clamp01(t);
  return x * x * (3 - 2 * x);
};
const hash = (n) => {
  const s = Math.sin(n * 127.1 + 31.7) * 43758.5453;
  return s - Math.floor(s);
};
/** Smooth 1D value noise in 0..1. */
const noise = (x) => lerp(hash(Math.floor(x)), hash(Math.floor(x) + 1), ease(x - Math.floor(x)));

export const BASE_WIND_ANGLE = 0.7;
export const DEFAULT_TRANSITION = 5;
export const DYNAMIC_TRANSITION = 25;
const WET_SECONDS = 5; // full rain soaks a surface in this time
const DRY_SECONDS = 30; // baseline drying time
const PUDDLE_FILL_SECONDS = 18;
const PUDDLE_DRAIN_SECONDS = 75;

// Arriving weather: clouds build first, then rain. Clearing: rain stops first.
function paramProgress(key, rising, t) {
  if (key === 'rain') return ease(rising ? (t - 0.15) / 0.85 : t * 1.5);
  if (key === 'cloudCover' || key === 'overcast') return ease(rising ? t * 1.35 : (t - 0.15) / 0.85);
  return ease(t);
}

export class WeatherModel {
  constructor({ type = 'clear', random = Math.random, transitionDuration = DEFAULT_TRANSITION } = {}) {
    this.random = random;
    this.transitionDuration = DEFAULT_TRANSITION;
    this.setTransitionDuration(transitionDuration);
    this.reset(type);
  }

  /** Back to a settled, dry state of `type`, with every override removed. */
  reset(type = 'clear') {
    const def = weatherType(type) ?? weatherType('clear');
    this.type = def.id;
    this.params = pick(def);
    this.from = pick(def);
    this.to = pick(def);
    this.elapsed = 0;
    this.duration = 0;
    this.time = 0;
    this.dynamic = false;
    this.holdLeft = 0;
    this.windOverride = null;
    this.windBase = def.wind;
    this.wind = { strength: def.wind, angle: BASE_WIND_ANGLE, dirX: Math.cos(BASE_WIND_ANGLE), dirZ: Math.sin(BASE_WIND_ANGLE), gust: 0 };
    this.wetness = 0;
    this.puddles = 0;
    this.flash = 0;
    this.struck = false;
    this.nextStrike = 12;
    return this;
  }

  get transitioning() {
    return this.elapsed < this.duration;
  }

  get progress() {
    return this.duration > 0 ? clamp01(this.elapsed / this.duration) : 1;
  }

  /** Value to store in settings: the type id, or `dynamic`. */
  get setting() {
    return this.dynamic ? DYNAMIC_WEATHER : this.type;
  }

  setTransitionDuration(seconds) {
    if (Number.isFinite(seconds) && seconds >= 0) this.transitionDuration = seconds;
    return this.transitionDuration;
  }

  /**
   * Start a transition towards `type` (or switch dynamic weather on). Retargeting
   * during a transition continues from the current values, so nothing jumps.
   */
  setWeather(type, { duration = this.transitionDuration, immediate = false } = {}) {
    if (type === DYNAMIC_WEATHER) {
      if (!this.dynamic) {
        this.dynamic = true;
        this.holdLeft = 20 + this.random() * 40;
      }
      return true;
    }
    const id = normalizeWeatherType(type);
    if (!id) return false;
    this.dynamic = false;
    this.begin(id, immediate ? 0 : duration);
    return true;
  }

  begin(id, duration) {
    const def = weatherType(id);
    this.type = id;
    this.from = { ...this.params };
    this.to = pick(def);
    this.elapsed = 0;
    this.duration = Math.max(0, Number(duration) || 0);
    if (this.duration === 0) {
      this.params = { ...this.to };
      this.windBase = this.windOverride?.strength ?? this.to.wind;
    }
  }

  /** Saturate surfaces to match the current rain (loading straight into rain). */
  soak(amount = this.params.rain > 0 ? 1 : 0) {
    this.wetness = clamp01(amount);
    this.puddles = clamp01(amount * this.params.rain);
  }

  /** Force wind strength (0..1) and/or direction (radians in the XZ plane). */
  setWind({ strength, direction } = {}) {
    const next = { ...this.windOverride };
    if (Number.isFinite(strength)) next.strength = clamp01(strength);
    if (Number.isFinite(direction)) next.direction = direction;
    this.windOverride = next.strength === undefined && next.direction === undefined ? null : next;
    return this.windOverride;
  }

  clearWind() {
    this.windOverride = null;
  }

  update(dt, { daylight = 1 } = {}) {
    const step = Number.isFinite(dt) ? Math.min(Math.max(dt, 0), 1) : 0;
    this.struck = false;
    if (step === 0) return this;
    this.time += step;
    this.updateDynamic(step);
    this.updateTransition(step);
    this.updateWind(step);
    this.updateSurfaces(step, daylight);
    this.updateLightning(step);
    return this;
  }

  updateDynamic(step) {
    if (!this.dynamic || this.transitioning) return;
    this.holdLeft -= step;
    if (this.holdLeft > 0) return;
    const options = Object.entries(weatherType(this.type).next).filter(([id]) => normalizeWeatherType(id));
    const total = options.reduce((sum, [, weight]) => sum + weight, 0);
    this.holdLeft = 90 + this.random() * 150;
    if (!total) return;
    let roll = this.random() * total;
    const [id] = options.find(([, weight]) => (roll -= weight) < 0) ?? options.at(-1);
    this.begin(normalizeWeatherType(id), Math.max(this.transitionDuration, DYNAMIC_TRANSITION));
  }

  updateTransition(step) {
    if (!this.transitioning) return;
    this.elapsed = Math.min(this.duration, this.elapsed + step);
    const t = this.elapsed / this.duration;
    for (const key of WEATHER_PARAMS) {
      const rising = this.to[key] > this.from[key];
      this.params[key] = t >= 1 ? this.to[key] : lerp(this.from[key], this.to[key], paramProgress(key, rising, t));
    }
  }

  updateWind(step) {
    const override = this.windOverride;
    const target = override?.strength ?? this.params.wind;
    // Wind picks up faster than it settles.
    const tau = target > this.windBase ? 2.5 : 6;
    this.windBase += (target - this.windBase) * (1 - Math.exp(-step / tau));
    // Two incommensurate gust bands so strength never pulses periodically.
    const gust = (noise(this.time / 4.3) * 0.65 + noise(this.time / 1.7 + 19) * 0.35 - 0.5) * this.params.gust;
    const angleTarget = override?.direction ?? BASE_WIND_ANGLE + (noise(this.time / 90 + 5) - 0.5) * 1.1;
    const delta = Math.atan2(Math.sin(angleTarget - this.wind.angle), Math.cos(angleTarget - this.wind.angle));
    const turn = delta * (1 - Math.exp(-step / 3));
    const limit = 0.25 * step; // radians per second
    this.wind.angle += Math.min(limit, Math.max(-limit, turn));
    this.wind.gust = gust;
    this.wind.strength = clamp01(this.windBase * (1 + gust * 0.7));
    this.wind.dirX = Math.cos(this.wind.angle);
    this.wind.dirZ = Math.sin(this.wind.angle);
  }

  updateSurfaces(step, daylight) {
    // Only rain that is still coming counts: once a dry type is selected the
    // surfaces start drying while the last drops fall.
    const falling = Math.min(this.params.rain, this.to.rain);
    const { overcast, mist } = this.params;
    const drying = (0.55 + 0.6 * clamp01(daylight) * (1 - overcast) + 0.5 * this.wind.strength) * (1 - 0.55 * mist);
    if (falling > 0.01) {
      this.wetness = clamp01(this.wetness + (step * falling) / WET_SECONDS);
      if (this.wetness > 0.6) this.puddles = clamp01(this.puddles + (step * falling) / PUDDLE_FILL_SECONDS);
    } else {
      this.wetness = clamp01(this.wetness - (step * drying) / DRY_SECONDS);
      this.puddles = clamp01(this.puddles - (step * drying) / PUDDLE_DRAIN_SECONDS);
    }
  }

  updateLightning(step) {
    this.flash = Math.max(0, this.flash - step * 3.5);
    if (this.to.rain > 0.9 && this.params.rain > 0.9 && (this.nextStrike -= step) <= 0) {
      this.flash = 1;
      this.struck = true;
      this.nextStrike = 18 + this.random() * 35;
    }
  }

  getState() {
    return {
      type: this.type,
      setting: this.setting,
      dynamic: this.dynamic,
      transitioning: this.transitioning,
      progress: this.progress,
      ...this.params,
      windStrength: this.wind.strength,
      windDirection: this.wind.angle,
      windDirX: this.wind.dirX,
      windDirZ: this.wind.dirZ,
      windOverridden: this.windOverride !== null,
      wetness: this.wetness,
      puddles: this.puddles,
      flash: this.flash,
    };
  }
}

function pick(source) {
  const out = {};
  for (const key of WEATHER_PARAMS) out[key] = source[key];
  return out;
}
