// Weather-driven wind state. Pure: the renderer copies these numbers into shader uniforms.
import { valueNoise } from './random.js';

const clamp01 = (v) => Math.min(1, Math.max(0, v));

/** Target strength (0..1) for a weather sample; `time` adds slow lulls and freshening. */
export function windTarget({ rain = 0, flash = 0 } = {}, time = 0) {
  const lull = valueNoise(time / 23, 0.5, 11) - 0.5;
  const calm = 0.3 + lull * 0.24;
  const wet = 0.72 + lull * 0.2;
  const storm = clamp01((rain - 0.85) / 0.15) * 0.16;
  return clamp01(calm + (wet - calm) * clamp01(rain) + storm + clamp01(flash) * 0.2);
}

export class WindModel {
  constructor() {
    this.time = 0;
    this.strength = 0.3;
    this.angle = 0.7;
    this.travel = 0; // metres the gust field has moved
    this.phase = 0;  // integrated oscillation phase: speed changes never make foliage jump
    this.dirX = Math.cos(this.angle);
    this.dirZ = Math.sin(this.angle);
  }

  update(dt, weather) {
    const step = Math.min(Math.max(dt, 0), 0.25);
    if (step === 0) return this;
    this.time += step;
    // The weather system (Module 13) drives the wind; `windTarget` remains the
    // fallback for callers that only know rain and lightning.
    const driven = weather?.wind;
    const target = driven ? clamp01(driven.strength) : windTarget(weather, this.time);
    // Wind picks up faster than it settles.
    const tau = target > this.strength ? 2.5 : 6;
    this.strength += (target - this.strength) * (1 - Math.exp(-step / tau));
    this.angle = driven ? driven.angle : 0.7 + (valueNoise(this.time / 90, 3.5, 5) - 0.5) * 1.1;
    this.dirX = Math.cos(this.angle);
    this.dirZ = Math.sin(this.angle);
    this.travel = (this.travel + step * (3 + this.strength * 9)) % 4096;
    this.phase = (this.phase + step * (0.8 + this.strength * 1.1)) % (Math.PI * 200);
    return this;
  }
}
