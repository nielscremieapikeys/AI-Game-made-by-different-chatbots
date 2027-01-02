// Module 13 - dynamic weather and atmosphere.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { MeshStandardMaterial, Scene, ShaderLib, Vector3 } from 'three';

import { validateSave } from '../src/game/economy/save.js';
import { Precipitation } from '../src/game/render/precipitation.js';
import { createSkyState, evaluateSky } from '../src/game/render/skyModel.js';
import { WindModel } from '../src/game/render/vegetation/wind.js';
import { Weather, patchWetShader } from '../src/game/render/weather.js';
import { environmentState } from '../src/game/traffic/laneNetwork.js';
import { WeatherModel } from '../src/game/weather/weatherModel.js';
import { WEATHER_QUALITY, resolveWeatherQuality } from '../src/game/weather/weatherQuality.js';
import {
  WEATHER_PARAMS,
  nextWeatherSetting,
  normalizeWeatherSetting,
  registerWeatherType,
  weatherType,
  weatherTypeIds,
} from '../src/game/weather/weatherTypes.js';
import { createSave } from '../src/game/world/layout.js';

/** Small deterministic generator so failures reproduce. */
const seeded = (seed = 7) => () => (seed = (seed * 16807) % 2147483647) / 2147483647;
const run = (target, seconds, env, step = 1 / 30) => {
  for (let i = 0; i < Math.round(seconds / step); i++) target.update(step, env);
};

test('registry offers the six weather types and validates new ones', () => {
  assert.deepEqual(weatherTypeIds(), ['clear', 'partlyCloudy', 'overcast', 'lightRain', 'heavyRain', 'fog']);
  for (const id of weatherTypeIds()) {
    for (const key of WEATHER_PARAMS) assert.ok(weatherType(id)[key] >= 0 && weatherType(id)[key] <= 1, `${id}.${key}`);
  }
  assert.equal(normalizeWeatherSetting('rain'), 'heavyRain', 'pre-Module 13 saves keep raining');
  assert.equal(normalizeWeatherSetting('dynamic'), 'dynamic');
  assert.equal(normalizeWeatherSetting('hail'), 'clear');
  assert.throws(() => registerWeatherType({ id: 'broken', label: 'Broken', rain: 2 }));

  let setting = 'clear';
  const seen = new Set();
  for (let i = 0; i < 7; i++) seen.add((setting = nextWeatherSetting(setting)));
  assert.equal(seen.size, 7, 'the keyboard cycle reaches every type and dynamic');
});

test('transitions interpolate smoothly, clouds lead the rain and retargeting never jumps', () => {
  const model = new WeatherModel({ random: seeded() });
  model.setWeather('heavyRain', { duration: 10 });
  let previous = { ...model.params };
  for (let i = 0; i < 150; i++) {
    model.update(1 / 30);
    for (const key of WEATHER_PARAMS) {
      assert.ok(Math.abs(model.params[key] - previous[key]) < 0.03, `${key} stepped at frame ${i}`);
    }
    previous = { ...model.params };
  }
  assert.ok(model.transitioning && model.progress > 0.45 && model.progress < 0.55);
  assert.ok(model.params.overcast > model.params.rain, 'cloud cover builds before the rain');

  model.setWeather('clear', { duration: 4 });
  for (const key of WEATHER_PARAMS) assert.equal(model.params[key], previous[key], `${key} jumped on retarget`);
  run(model, 4.1);
  for (const key of WEATHER_PARAMS) assert.equal(model.params[key], weatherType('clear')[key]);

  model.setTransitionDuration(2);
  model.setWeather('fog');
  run(model, 1);
  assert.ok(model.params.mist > 0.4 && model.params.mist < 0.6);
  model.setWeather('overcast', { immediate: true });
  assert.equal(model.params.overcast, weatherType('overcast').overcast);
  assert.equal(model.setWeather('hail'), false);
});

test('dynamic weather evolves through natural neighbours on its own', () => {
  const model = new WeatherModel({ random: seeded(42) });
  model.setWeather('dynamic');
  assert.equal(model.setting, 'dynamic');
  const visited = [model.type];
  for (let i = 0; i < 3600; i++) {
    model.update(1);
    if (model.type !== visited.at(-1)) {
      assert.ok(model.type in weatherType(visited.at(-1)).next, `${visited.at(-1)} -> ${model.type}`);
      visited.push(model.type);
    }
  }
  assert.ok(new Set(visited).size >= 3, visited.join(','));
  model.setWeather('clear');
  assert.equal(model.setting, 'clear', 'choosing a type stops the automatic changes');
});

test('wind follows the weather, gusts irregularly and accepts overrides', () => {
  const calm = new WeatherModel({ type: 'fog' });
  const storm = new WeatherModel({ type: 'heavyRain' });
  const strengths = [];
  for (let i = 0; i < 900; i++) {
    calm.update(1 / 30);
    storm.update(1 / 30);
    strengths.push(storm.wind.strength);
  }
  assert.ok(storm.wind.strength > calm.wind.strength + 0.4, 'rain and wind are coordinated');
  assert.ok(Math.max(...strengths) - Math.min(...strengths) > 0.05, 'gusts vary the strength');

  calm.setWind({ strength: 0.9, direction: Math.PI });
  const before = calm.wind.angle;
  calm.update(1 / 30);
  assert.ok(Math.abs(calm.wind.angle - before) <= 0.25 / 30 + 1e-9, 'direction turns gradually');
  run(calm, 30);
  assert.ok(Math.abs(calm.wind.angle - Math.PI) < 0.01);
  assert.ok(calm.wind.strength > 0.75);
  assert.ok(Math.abs(Math.hypot(calm.wind.dirX, calm.wind.dirZ) - 1) < 1e-9);
  calm.clearWind();
  run(calm, 40);
  assert.ok(calm.wind.strength < 0.2);
});

test('vegetation wind is driven by the weather wind', () => {
  const wind = new WindModel();
  for (let i = 0; i < 600; i++) wind.update(1 / 30, { rain: 0, wind: { strength: 0.85, angle: 2 } });
  assert.ok(Math.abs(wind.strength - 0.85) < 0.01);
  assert.equal(wind.angle, 2);
});

test('surfaces wet gradually, puddle after sustained rain and dry once it stops', () => {
  const model = new WeatherModel();
  model.setWeather('heavyRain');
  run(model, 2);
  assert.ok(model.wetness > 0 && model.wetness < 0.5);
  assert.equal(model.puddles, 0, 'no puddles on a barely damp street');
  run(model, 4);
  assert.ok(model.params.rain > 0.99 && model.wetness > 0.5);
  run(model, 30);
  assert.equal(model.wetness, 1);
  assert.ok(model.puddles > 0.95);

  model.setWeather('clear');
  run(model, 2);
  assert.ok(model.wetness < 1, 'drying starts while the last drops fall');
  run(model, 30);
  assert.equal(model.wetness, 0);
  assert.ok(model.puddles > 0.3, 'puddles outlast the damp film');
  run(model, 90);
  assert.equal(model.puddles, 0);

  const light = new WeatherModel();
  light.setWeather('lightRain');
  run(light, 6);
  assert.ok(light.wetness > 0 && light.wetness < 0.4, 'drizzle soaks slowly');

  const day = new WeatherModel();
  const night = new WeatherModel();
  day.wetness = night.wetness = 1;
  run(day, 10, { daylight: 1 });
  run(night, 10, { daylight: 0 });
  assert.ok(day.wetness < night.wetness, 'sunshine dries faster');
});

test('lightning belongs to heavy rain only', () => {
  const strikes = (type) => {
    const model = new WeatherModel({ type, random: seeded(3) });
    let count = 0;
    for (let i = 0; i < 3000; i++) count += model.update(1 / 10).struck ? 1 : 0;
    return count;
  };
  assert.equal(strikes('lightRain'), 0);
  assert.ok(strikes('heavyRain') > 3);
});

test('quality tiers scale the draw counts without allocating new buffers', () => {
  const tiers = ['low', 'medium', 'high', 'ultra'].map((name) => WEATHER_QUALITY[name]);
  for (let i = 1; i < tiers.length; i++) assert.ok(tiers[i].streaks > tiers[i - 1].streaks);
  assert.equal(WEATHER_QUALITY.low.splashes, 0);
  assert.equal(resolveWeatherQuality('auto', 'medium').name, 'medium');
  assert.equal(resolveWeatherQuality('ultra', 'low').name, 'ultra');

  let lookups = 0;
  const rain = new Precipitation(new Scene(), { heightAt: () => (lookups++, 3), random: seeded() });
  const buffers = [rain.streaks.geometry.getAttribute('seed').array, rain.splashPosition.array];
  const eye = new Vector3(0, 5, 0);
  for (const tier of tiers) {
    rain.setQuality(tier);
    rain.update(1 / 30, { eye, rain: 1 });
    assert.equal(rain.streaks.geometry.instanceCount, tier.streaks);
    assert.equal(rain.splashes.geometry.drawRange.count, tier.splashes);
  }
  rain.update(1 / 30, { eye, rain: 0.35 });
  assert.ok(rain.streaks.geometry.instanceCount < WEATHER_QUALITY.ultra.streaks, 'light rain is sparser');
  for (let i = 0; i < 120; i++) rain.update(1 / 30, { eye, rain: 1 });
  assert.equal(rain.streaks.geometry.getAttribute('seed').array, buffers[0]);
  assert.equal(rain.splashPosition.array, buffers[1]);
  assert.ok(lookups > 640, 'splashes respawn on the ground');

  rain.update(1 / 30, { eye, rain: 1, sheltered: true });
  assert.equal(rain.streaks.visible, false, 'no rain inside buildings');
  rain.update(1 / 30, { eye, rain: 0 });
  assert.equal(rain.splashes.visible, false, 'dry weather adds no draw calls');
});

test('renderer front-end applies settings, shares wetness with gameplay and disposes cleanly', () => {
  const scene = new Scene();
  const weather = new Weather(scene, [0, 0, 1, 1], { random: seeded() });
  const plain = new MeshStandardMaterial();
  const patched = new MeshStandardMaterial();
  const original = (shader) => {
    shader.patchedBefore = true;
  };
  patched.onBeforeCompile = original;
  weather.wetten(plain, 1, 0.45);
  weather.wetten(patched, 0.5, 0.2);
  const shader = { uniforms: {}, vertexShader: ShaderLib.standard.vertexShader, fragmentShader: ShaderLib.standard.fragmentShader };
  patched.onBeforeCompile(shader);
  assert.ok(shader.patchedBefore, 'an existing shader patch is kept');
  assert.equal(shader.uniforms.uPuddle, weather.uniforms.uPuddle);
  assert.notEqual(plain.customProgramCacheKey(), patched.customProgramCacheKey());

  weather.update(1 / 30, { setting: 'clear' });
  weather.update(1 / 30, { setting: 'rain' });
  for (let i = 0; i < 180; i++) weather.update(1 / 30, { setting: 'rain' });
  weather.follow(new Vector3(0, 5, 0));
  assert.ok(weather.rain > 0.95 && environmentState.wet > 0.5);
  assert.equal(weather.drops.visible, true);
  assert.equal(weather.uniforms.uWet.value, environmentState.wet);
  assert.equal(weather.getState().type, 'heavyRain');

  weather.setWeather('fog', { immediate: true });
  weather.update(1 / 30, { setting: 'rain' });
  assert.equal(weather.getState().type, 'fog', 'an unchanged setting does not override the API');

  weather.reset();
  assert.equal(environmentState.wet, 0);
  assert.equal(weather.getState().type, 'clear');

  const disposed = [];
  for (const resource of [weather.drops.geometry, weather.drops.material, weather.precipitation.splashes.geometry, weather.target, weather.blank]) {
    resource.addEventListener('dispose', () => disposed.push(resource));
  }
  weather.dispose();
  weather.dispose();
  assert.equal(disposed.length, 5);
  assert.equal(scene.children.length, 0);
  assert.equal(patched.onBeforeCompile, original);
  assert.equal(Object.prototype.hasOwnProperty.call(plain, 'onBeforeCompile'), false);
});

test('wet shader patch lands in every hook of the standard material', () => {
  const shader = { uniforms: {}, vertexShader: ShaderLib.standard.vertexShader, fragmentShader: ShaderLib.standard.fragmentShader };
  patchWetShader(shader, {}, 0.7, 0.3);
  assert.match(shader.vertexShader, /vWetPos = /);
  for (const marker of ['float wetSide', 'roughnessFactor = mix', 'wetRings = rainRipple', 'textureLod( uReflection']) {
    assert.ok(shader.fragmentShader.includes(marker), marker);
  }
});

test('sky reacts to the weather type and keeps the previous look without one', () => {
  const sky = (weather, overcast = 0) => evaluateSky(createSkyState(), { time: 12, overcast, weather });
  const legacy = sky(null);
  assert.equal(legacy.cloudCoverage, 0.34);
  const of = (id) => sky(weatherType(id), weatherType(id).rain);
  assert.ok(of('clear').cloudCoverage < of('partlyCloudy').cloudCoverage);
  assert.ok(of('partlyCloudy').cloudCoverage < of('overcast').cloudCoverage);
  assert.ok(of('overcast').sunIntensity < of('partlyCloudy').sunIntensity);
  assert.ok(of('fog').fogDensity > 0.004);
  assert.ok(of('fog').sunIntensity < of('clear').sunIntensity);
  assert.ok(of('heavyRain').fogDensity > of('clear').fogDensity && of('heavyRain').fogDensity <= 0.001);
  assert.equal(of('clear').fogDensity, legacy.fogDensity);
});

test('saves keep the weather choice and quality', () => {
  const load = (settings) => {
    const save = createSave();
    Object.assign(save.settings, settings);
    return validateSave(JSON.parse(JSON.stringify(save))).data.settings;
  };
  assert.equal(load({}).weather, 'clear');
  assert.equal(load({}).weatherQuality, 'auto');
  assert.equal(load({ weather: 'rain' }).weather, 'heavyRain');
  assert.equal(load({ weather: 'dynamic', weatherQuality: 'ultra' }).weather, 'dynamic');
  assert.equal(load({ weatherQuality: 'extreme' }).weatherQuality, 'auto');
});

test('the game drives the weather system', () => {
  const game = readFileSync(new URL('../src/game/game/Game.js', import.meta.url), 'utf8');
  for (const call of [
    'this.weather.update(e, { setting: this.save.settings.weather',
    'this.weather.setQuality(',
    'this.sky.weather = this.weather.skyInput()',
    'this.world.ocean.setWeather?.(',
    'wind: this.weather.model.wind',
    'this.vice.wetSurfaces',
    'this.presentWeather(l)',
  ]) {
    assert.ok(game.includes(call), call);
  }
});
