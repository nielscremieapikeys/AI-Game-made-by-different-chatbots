import assert from 'node:assert/strict';
import test from 'node:test';
import { readFile } from 'node:fs/promises';
import {
  FOG_DENSITY_RAIN,
  SKY_PHASES,
  SKY_PROFILES,
  SKY_QUALITY,
  airMass,
  computeSunPath,
  createSkyState,
  environmentNeedsRefresh,
  evaluateSky,
  horizonFogColor,
  phaseForTime,
  skyBaseAt,
} from '../src/game/render/skyModel.js';

const lum = (c) => c[0] * 0.2126 + c[1] * 0.7152 + c[2] * 0.0722;
const fogFactor = (density, distance) => 1 - Math.exp(-((density * distance) ** 2));
const allFinite = (values) => values.every((v) => Number.isFinite(v));

const PHASE_HOURS = {
  sunrise: 5.8,
  morning: 9,
  midday: 12,
  afternoon: 15,
  sunset: 17.9,
  blueHour: 19.1,
  night: 23,
};

test('all seven day phases evaluate to finite sun-earth-sky states', () => {
  assert.deepEqual(SKY_PHASES, ['sunrise', 'morning', 'midday', 'afternoon', 'sunset', 'blueHour', 'night']);
  const state = createSkyState();
  const readings = {};
  for (const [phase, hour] of Object.entries(PHASE_HOURS)) {
    evaluateSky(state, { time: hour, overcast: 0, flash: 0, viewX: 0, viewZ: -1 });
    assert.equal(state.phase, phase, `${hour}h should map to ${phase}`);
    assert.equal(phaseForTime(hour), phase);
    readings[phase] = {
      night: state.night,
      daylight: state.daylight,
      sun: [...state.sunDir],
      moon: [...state.moonDir],
      zenith: [...state.zenith],
      horizon: [...state.horizon],
      fog: [...state.fogColor],
      sunIntensity: state.sunIntensity,
      moonIntensity: state.moonIntensity,
      lightIntensity: state.lightIntensity,
      fogDensity: state.fogDensity,
      turbidity: state.turbidity,
      useMoon: state.useMoon,
    };
    const sunLength = Math.hypot(...state.sunDir);
    const moonLength = Math.hypot(...state.moonDir);
    assert.ok(Math.abs(sunLength - 1) < 1e-6, `${phase}: sun direction must be a unit vector`);
    assert.ok(Math.abs(moonLength - 1) < 1e-6, `${phase}: moon direction must be a unit vector`);
    assert.ok(
      allFinite([
        ...state.sunDir, ...state.moonDir, ...state.zenith, ...state.horizon, ...state.sunColor,
        ...state.groundColor, ...state.cloudLit, ...state.cloudShade, ...state.cloudRim, ...state.fogColor,
        state.night, state.daylight, state.fogDensity, state.sunIntensity, state.moonIntensity,
        state.lightIntensity, state.turbidity, state.rayleigh, state.haze, state.cloudCoverage, state.cloudThreshold,
      ]),
      `${phase}: every sky value must be finite`,
    );
  }
  assert.ok(readings.midday.night < 0.05, 'midday must be full day');
  assert.ok(readings.sunset.night > 0.1 && readings.sunset.night < 0.95, 'sunset blends day and night');
  assert.ok(readings.blueHour.night > readings.sunset.night, 'blue hour is darker than sunset');
  assert.ok(readings.night.night > 0.95, 'late night must be full night');
  assert.ok(readings.sunrise.night > 0.9, 'pre-dawn sunrise hour is still dark before the sun crosses the horizon');
  assert.ok(readings.midday.sunIntensity > 3, 'midday sun key light stays strong');
  assert.ok(readings.night.sunIntensity === 0, 'the sun key light must switch off at night');
  assert.ok(readings.night.moonIntensity > 0.5, 'moonlight provides blue night fill');
  assert.ok(readings.blueHour.moonIntensity > 0.5 && readings.blueHour.useMoon, 'moon rises during blue hour');
  assert.ok(readings.morning.sunIntensity > 2.5 && readings.afternoon.sunIntensity > 2.5);
  assert.ok(Math.abs(readings.morning.sunIntensity - readings.afternoon.sunIntensity) < 1e-6,
    'mirrored morning/afternoon hours receive equal daylight');
  assert.ok(readings.midday.lightIntensity > readings.sunset.lightIntensity, 'sunset light is softer than midday');
});

test('sun and moon paths follow opposite arcs across the sky', () => {
  const state = createSkyState();
  const path = {};
  computeSunPath(6, path);
  assert.ok(path.sunDir[0] > 0.9 && Math.abs(path.sunDir[1]) < 0.01, 'sun rises in the east at 06:00');
  assert.ok(path.moonDir[0] < -0.9, 'moon sets in the west at sunrise');
  computeSunPath(12, path);
  assert.ok(path.sunDir[1] > 0.7, 'sun stands high at noon');
  computeSunPath(18, path);
  assert.ok(path.sunDir[0] < -0.9 && Math.abs(path.sunDir[1]) < 0.01, 'sun sets in the west at 18:00');
  assert.ok(path.moonDir[0] > 0.9, 'moon rises in the east at sunset');
  computeSunPath(0, path);
  assert.ok(path.sunDir[1] < -0.9, 'sun is below the world at midnight');
  assert.ok(path.moonDir[1] > 0.7, 'moon is high at midnight');
  // Solar arc is symmetric around noon.
  computeSunPath(9, path);
  const morning = [...path.sunDir];
  computeSunPath(15, path);
  assert.ok(Math.abs(morning[1] - path.sunDir[1]) < 1e-6);
  assert.ok(Math.abs(morning[0] + path.sunDir[0]) < 1e-6);
});

test('sky, fog and light transition smoothly over the full 24-hour cycle', () => {
  const state = createSkyState();
  evaluateSky(state, { time: 0, overcast: 0, viewX: 0, viewZ: -1 });
  const colorKeys = ['zenith', 'horizon', 'fogColor', 'sunColor'];
  const snapshot = () => ({
    zenith: [...state.zenith], horizon: [...state.horizon], fogColor: [...state.fogColor],
    sunColor: [...state.sunColor], light: state.lightIntensity, hemi: state.hemiIntensity, fogDensity: state.fogDensity,
  });
  let prev = snapshot();
  let maxColorStep = 0;
  let maxLightStep = 0;
  let maxFogStep = 0;
  for (let i = 1; i <= 2400; i += 1) {
    const time = (i * 0.01) % 24;
    evaluateSky(state, { time, overcast: 0, flash: 0, viewX: 0, viewZ: -1 });
    for (const key of colorKeys) {
      for (let c = 0; c < 3; c += 1) {
        maxColorStep = Math.max(maxColorStep, Math.abs(state[key][c] - prev[key][c]));
      }
    }
    maxLightStep = Math.max(maxLightStep, Math.abs(state.lightIntensity - prev.light));
    maxFogStep = Math.max(maxFogStep, Math.abs(state.fogDensity - prev.fogDensity));
    prev = snapshot();
  }
  assert.ok(maxColorStep < 0.05, `sky colours must not jump between 36 s steps (max ${maxColorStep})`);
  assert.ok(maxLightStep < 0.3, `key light must not jump between 36 s steps (max ${maxLightStep})`);
  assert.ok(maxFogStep < 5e-5, `fog density must not jump between 36 s steps (max ${maxFogStep})`);

  // Wrapping past midnight must be continuous as well.
  evaluateSky(state, { time: 23.99, viewX: 0, viewZ: -1 });
  const beforeMidnight = { zenith: [...state.zenith], horizon: [...state.horizon], fogColor: [...state.fogColor] };
  evaluateSky(state, { time: 0.01, viewX: 0, viewZ: -1 });
  for (const key of ['zenith', 'horizon', 'fogColor']) {
    for (let c = 0; c < 3; c += 1) {
      assert.ok(Math.abs(state[key][c] - beforeMidnight[key][c]) < 0.01, `${key}[${c}] jumps across midnight`);
    }
  }
});

test('keyframes cover blue hour through noon with sorted elevation bands', () => {
  assert.ok(SKY_PROFILES.length >= 9, 'blue hour and twilight profiles must be explicit');
  for (let i = 1; i < SKY_PROFILES.length; i += 1) {
    assert.ok(SKY_PROFILES[i].e > SKY_PROFILES[i - 1].e, 'profiles must be sorted by sun elevation');
  }
  assert.ok(SKY_PROFILES.some((p) => p.name === 'blueHour'));
  assert.ok(SKY_PROFILES[0].e < -0.5 && SKY_PROFILES.at(-1).e >= 1);
});

test('blue hour is darker and bluer than sunset, and night is darker than blue hour', () => {
  const state = createSkyState();
  const sample = (time) => {
    evaluateSky(state, { time, overcast: 0, viewX: 0, viewZ: -1 });
    return { horizon: [...state.horizon], zenith: [...state.zenith], night: state.night };
  };
  const noon = sample(12);
  const sunset = sample(18.1);
  const blueHour = sample(19.1);
  const night = sample(23);
  assert.ok(lum(noon.zenith) > lum(noon.horizon) * 0.12, 'noon zenith holds visible blue');
  assert.ok(noon.zenith[2] > noon.zenith[0], 'noon zenith is blue-weighted');
  assert.ok(lum(sunset.horizon) > lum(blueHour.horizon), 'sunset horizon is brighter than blue hour');
  assert.ok(lum(blueHour.horizon) > lum(night.horizon), 'blue hour horizon is brighter than deep night');
  assert.ok(blueHour.horizon[2] / Math.max(blueHour.horizon[0], 1e-6) >
    sunset.horizon[2] / Math.max(sunset.horizon[0], 1e-6), 'blue hour horizon is cooler than sunset');
  assert.ok(blueHour.zenith[2] / Math.max(blueHour.zenith[0], 1e-6) > 4, 'blue hour zenith is strongly blue');
  assert.ok(lum(night.zenith) < 0.01 && lum(night.horizon) < 0.02, 'deep night stays dark');
});

test('weather drives overcast clouds, haze, darkness and bounded fog depth', () => {
  const state = createSkyState();
  evaluateSky(state, { time: 12, overcast: 0, flash: 0, viewX: 0, viewZ: -1 });
  const clear = {
    cloudCoverage: state.cloudCoverage,
    cloudThreshold: state.cloudThreshold,
    fogDensity: state.fogDensity,
    sunIntensity: state.sunIntensity,
    turbidity: state.turbidity,
    haze: state.haze,
    rayleigh: state.rayleigh,
    environmentScale: state.environmentScale,
    cloudLit: lum(state.cloudLit),
    zenith: [...state.zenith],
  };
  evaluateSky(state, { time: 12, overcast: 1, flash: 0, viewX: 0, viewZ: -1 });
  const rain = {
    cloudCoverage: state.cloudCoverage,
    cloudThreshold: state.cloudThreshold,
    fogDensity: state.fogDensity,
    sunIntensity: state.sunIntensity,
    turbidity: state.turbidity,
    haze: state.haze,
    rayleigh: state.rayleigh,
    environmentScale: state.environmentScale,
    cloudLit: lum(state.cloudLit),
  };
  assert.ok(clear.cloudCoverage < 0.4 && rain.cloudCoverage > 0.9, 'rain closes the cloud deck');
  assert.ok(rain.cloudThreshold < clear.cloudThreshold, 'lower threshold covers more of the sky');
  assert.ok(rain.fogDensity > clear.fogDensity, 'rain thickens aerial perspective');
  assert.ok(Math.abs(rain.fogDensity - FOG_DENSITY_RAIN) < 1e-9 && FOG_DENSITY_RAIN <= 0.001,
    'rain fog density stays bounded');
  assert.ok(rain.sunIntensity < clear.sunIntensity * 0.4, 'overcast dims direct sunlight');
  assert.ok(rain.sunIntensity > 0.5, 'overcast daylight remains present');
  assert.ok(rain.turbidity > clear.turbidity && rain.haze > clear.haze, 'overcast increases Mie haze');
  assert.ok(rain.rayleigh < clear.rayleigh, 'clouds suppress blue Rayleigh saturation');
  assert.ok(rain.environmentScale < clear.environmentScale, 'overcast reduces environment light');
  assert.ok(rain.cloudLit < clear.cloudLit * 0.75, 'storm clouds are darker than fair-weather clouds');
  // Distant city must keep depth: light haze at 1 km clear, visible structures at 500 m in rain.
  assert.ok(fogFactor(clear.fogDensity, 1000) < 0.15, 'clear air stays crisp at 1 km');
  assert.ok(fogFactor(rain.fogDensity, 500) < 0.35, 'rain at 500 m keeps buildings readable');
  assert.ok(fogFactor(rain.fogDensity, 2500) > 0.8, 'rain still dissolves the far horizon');
  for (const overcast of [0, 0.25, 0.5, 0.75, 1]) {
    for (const time of [3, 6, 12, 18, 19.2, 23]) {
      evaluateSky(state, { time, overcast, flash: 0.7, viewX: 0.3, viewZ: -0.9 });
      assert.ok(Number.isFinite(state.fogDensity) && state.fogDensity > 0 && state.fogDensity <= FOG_DENSITY_RAIN + 1e-9);
      assert.equal(state.flash, 0.7, 'lightning flash reaches the shader and light uniforms');
      assert.ok(fogFactor(state.fogDensity, 300) < 0.25, `city stays readable at 300 m (${time}h, overcast ${overcast})`);
    }
  }
});

test('storm flash is transient input and never leaks into the fog colour', () => {
  const state = createSkyState();
  evaluateSky(state, { time: 22, overcast: 1, flash: 0, viewX: 0, viewZ: -1 });
  const calm = [...state.fogColor];
  evaluateSky(state, { time: 22, overcast: 1, flash: 1, viewX: 0, viewZ: -1 });
  assert.equal(state.flash, 1);
  assert.deepEqual(state.fogColor, calm, 'fog colour must not bake in the lightning flash');
});

test('fog colour matches the horizon radiance in the camera view direction', () => {
  const state = createSkyState();
  evaluateSky(state, { time: 12, overcast: 0, viewX: 0, viewZ: -1 });
  const dir = [state.sunDir[0], state.sunDir[2]];
  let len = Math.hypot(dir[0], dir[1]);
  const sunX = dir[0] / len;
  const sunZ = dir[1] / len;
  evaluateSky(state, { time: 12, overcast: 0, viewX: sunX, viewZ: sunZ });
  const mirror = [0, 0, 0];
  skyBaseAt(state, sunX, 0, sunZ, mirror);
  for (let c = 0; c < 3; c += 1) {
    assert.ok(Math.abs(state.fogColor[c] - mirror[c]) < 1e-9, 'fog colour equals horizon sky radiance');
  }
  // Explicit helper agrees with the state.
  const helper = horizonFogColor(state, sunX, sunZ, [0, 0, 0]);
  for (let c = 0; c < 3; c += 1) assert.ok(Math.abs(helper[c] - state.fogColor[c]) < 1e-9);

  // Sunset: looking toward the sun gives a warmer, redder horizon than looking away.
  evaluateSky(state, { time: 18.2, overcast: 0, viewX: 0, viewZ: -1 });
  len = Math.hypot(state.sunDir[0], state.sunDir[2]);
  const toward = horizonFogColor(state, state.sunDir[0] / len, state.sunDir[2] / len, [0, 0, 0]);
  const away = horizonFogColor(state, -state.sunDir[0] / len, -state.sunDir[2] / len, [0, 0, 0]);
  assert.ok(toward[0] > away[0], 'sun-facing sunset horizon is brighter in red');
  assert.ok(toward[2] / Math.max(toward[0], 1e-6) < away[2] / Math.max(away[0], 1e-6),
    'sun-facing sunset horizon is warmer (less blue) than the opposite side');
  assert.ok(lum(away) > 0.01, 'sunset fog never goes black');

  // Daytime horizon is brighter than the zenith; night fog stays dark.
  evaluateSky(state, { time: 12, overcast: 0, viewX: 0, viewZ: -1 });
  const zenith = state.zenith;
  const horizon = skyBaseAt(state, 0, 0, -1, [0, 0, 0]);
  assert.ok(lum(horizon) > lum(zenith), 'day horizon haze is brighter than the zenith');
  evaluateSky(state, { time: 23, overcast: 0, viewX: 0, viewZ: -1 });
  assert.ok(lum(state.fogColor) < 0.03, 'night fog stays dark');
});

test('relative air mass and scattering helpers stay physical and finite', () => {
  assert.ok(Math.abs(airMass(1) - 1) < 0.01, 'air mass is 1 at the zenith');
  assert.ok(airMass(0.5) > 1 && airMass(0.1) > 5, 'air mass grows toward the horizon');
  assert.ok(airMass(0) > 30 && airMass(0) <= 42, 'horizon air mass is clamped');
  assert.equal(airMass(-1), airMass(0), 'below-horizon rays clamp to the horizon air mass');
  assert.ok(airMass(0) > 30, 'horizon air mass stays large');
  assert.ok(airMass(0.5) < airMass(0.1));
});

test('PMREM environment refresh policy throttles work and follows time, weather and quality', () => {
  const state = createSkyState();
  const high = SKY_QUALITY.high;
  evaluateSky(state, { time: 12, overcast: 0, viewX: 0, viewZ: -1 });
  const env = { time: null, overcast: 0, cloudCoverage: 0.34, quality: null };
  assert.equal(environmentNeedsRefresh(env, state, high, {}), true, 'first frame always captures an environment');
  env.time = state.time;
  env.overcast = state.overcast;
  env.cloudCoverage = state.cloudCoverage;
  env.quality = 'high';
  assert.equal(environmentNeedsRefresh(env, state, high, {}), false, 'steady state needs no capture');
  assert.equal(environmentNeedsRefresh(env, state, high, { force: true }), true, 'quality changes force a capture');
  assert.equal(environmentNeedsRefresh(env, state, SKY_QUALITY.low, {}), true, 'a different quality tier recaptures');

  evaluateSky(state, { time: 12.05, overcast: 0, viewX: 0, viewZ: -1 });
  assert.equal(environmentNeedsRefresh(env, state, high, { cooldown: 0.2 }), false, 'small time steps wait for cooldown');
  assert.equal(environmentNeedsRefresh(env, state, high, { cooldown: 0 }), false, '0.05 h is below the high-tier interval');
  evaluateSky(state, { time: 12.11, overcast: 0, viewX: 0, viewZ: -1 });
  assert.equal(environmentNeedsRefresh(env, state, high, { cooldown: 0.2 }), false, 'throttled while cooldown is active');
  assert.equal(environmentNeedsRefresh(env, state, high, { cooldown: 0 }), true, 'time drift triggers a recapture');
  evaluateSky(state, { time: 15, overcast: 0, viewX: 0, viewZ: -1 });
  assert.equal(environmentNeedsRefresh(env, state, high, { cooldown: 0.2 }), true, 'debug time jumps bypass cooldown');

  evaluateSky(state, { time: 12.11, overcast: 0.5, viewX: 0, viewZ: -1 });
  assert.equal(environmentNeedsRefresh(env, state, high, { cooldown: 0.2 }), false, 'weather ramp respects cooldown');
  assert.equal(environmentNeedsRefresh(env, state, high, { cooldown: 0 }), true, 'weather change triggers when cooldown ends');

  // Midnight wrap-around: 23.98 -> 00.02 is a 0.04 h drift, not a 23.96 h jump.
  const wrapState = createSkyState();
  evaluateSky(wrapState, { time: 0.02, overcast: 0, viewX: 0, viewZ: -1 });
  const wrapEnv = { time: 23.98, overcast: 0, cloudCoverage: wrapState.cloudCoverage, quality: 'high' };
  assert.equal(environmentNeedsRefresh(wrapEnv, wrapState, high, { cooldown: 0 }), false, 'midnight wrap stays below interval');
  evaluateSky(wrapState, { time: 0.2, overcast: 0, viewX: 0, viewZ: -1 });
  assert.equal(environmentNeedsRefresh(wrapEnv, wrapState, high, { cooldown: 0 }), true, 'wrap drift above interval recaptures');
});

test('quality tiers scale cloud detail, shadows and PMREM cadence monotonically', () => {
  const { low, medium, high } = SKY_QUALITY;
  assert.deepEqual([low.shadowSize, medium.shadowSize, high.shadowSize], [1024, 1280, 1536]);
  assert.ok(low.cloudLayers >= 2 && medium.cloudLayers >= 3 && high.cloudLayers >= 3,
    'every tier keeps multiple cloud layers; higher tiers add the storm deck');
  assert.ok(low.cloudOctaves < medium.cloudOctaves && medium.cloudOctaves < high.cloudOctaves);
  assert.ok(low.cirrusOctaves <= medium.cirrusOctaves && medium.cirrusOctaves <= high.cirrusOctaves);
  assert.ok(low.stormOctaves <= high.stormOctaves);
  assert.equal(low.cloudSelfShadow, 0);
  assert.equal(high.cloudSelfShadow, 1);
  assert.ok(low.envInterval > medium.envInterval && medium.envInterval > high.envInterval);
  assert.ok(low.envCooldown > medium.envCooldown && medium.envCooldown > high.envCooldown);
});

test('sky shader implements scattering, layered clouds, moon, lightning, dithering and quality uniforms', async () => {
  const post = await readFile(new URL('../src/game/render/postprocessing.js', import.meta.url), 'utf8');
  const day = await readFile(new URL('../src/game/render/dayNight.js', import.meta.url), 'utf8');
  const water = await readFile(new URL('../src/game/render/water.js', import.meta.url), 'utf8');
  const game = await readFile(new URL('../src/game/game/Game.js', import.meta.url), 'utf8');
  const fO = post.slice(post.indexOf('export var fO'));

  // Physical atmosphere.
  for (const symbol of [
    'skyAirMass', 'skyPhaseRayleigh', 'skyPhaseMie', 'skyScattering',
    'uTurbidity', 'uRayleigh', 'uMieG', 'uDaylight', 'uGroundColor',
  ]) {
    assert.ok(post.includes(symbol), `sky library should define/use ${symbol}`);
  }
  assert.ok(post.includes('skyScattering(d, sunTransmittance) * 15.0'), 'physical scattering shapes the dome');
  assert.ok(post.includes('smoothstep(0.0, 0.4, -d.y)'), 'below-horizon dome falls to the ground bounce colour');

  // Multi-layer clouds with separate motion, scale and quality budgets.
  for (const symbol of [
    'cirrusUv', 'cirrusShape', 'stormUv', 'stormShape', 'uCloudLayers', 'uCloudOctaves',
    'uCirrusOctaves', 'uStormOctaves', 'uCloudSelfShadow', 'cloudLookup', 'starLayer',
    'uCloudLit', 'uCloudShade', 'uCloudRim', 'uCloudMoon', 'uMoonDir', 'moonDisc', 'uFlash', 'skyDither',
  ]) {
    assert.ok(fO.includes(symbol), `sky shader should contain ${symbol}`);
  }
  assert.ok(fO.includes('if (float(i) >= octaves) break;'), 'cloud octaves use a uniform budget instead of defines');
  assert.ok(fO.includes('if (uCloudSelfShadow > 0.5)'), 'self-shadowing is a uniform quality switch');
  assert.ok(fO.includes('if (uCloudLayers > 2.5 && uOvercast > 0.04)'), 'storm deck is a uniform layer switch');
  assert.ok(fO.indexOf('cirrusUv') < fO.indexOf('cloudUv * 1.18') && fO.indexOf('cloudUv * 1.18') < fO.indexOf('stormUv'),
    'high cirrus, cumulus and low storm layers composite in altitude order');
  assert.ok(fO.includes('(1.0 - cloudCover) * smoothstep(0.04, 0.28, d.y)'), 'stars are occluded by combined cloud coverage');
  assert.ok(fO.includes('if (uNight > 0.01 && uDisc > 0.5)'), 'env capture skips the star field');
  assert.ok(fO.includes('skyDither / 255.0'), 'dome output adds sub-LSB dither to fight banding');
  assert.ok(post.includes('ditherNoise / 255.0'), 'post output pass adds a final dither for high quality');

  // DayNightSky wiring and resource management.
  assert.ok(day.includes('u.uCloudLayers.value = preset.cloudLayers'));
  assert.ok(day.includes('u.uCloudOctaves.value = preset.cloudOctaves'));
  assert.ok(day.includes('u.uCirrusOctaves.value = preset.cirrusOctaves'));
  assert.ok(day.includes('u.uStormOctaves.value = preset.stormOctaves'));
  assert.ok(day.includes('u.uCloudSelfShadow.value = preset.cloudSelfShadow'));
  assert.ok(!day.includes('.defines'), 'quality tiers must not recompile the sky shader with defines');
  assert.ok(day.includes('u.uDisc.value = 0') && day.includes('u.uFlash.value = 0'), 'PMREM capture uses the cheap path without flash');
  assert.ok(day.includes('previous?.dispose()'), 'old PMREM targets are disposed to prevent GPU leaks');
  assert.ok(day.includes('fog.color.setRGB(state.fogColor[0]') && day.includes('fog.density = state.fogDensity'));
  assert.ok(day.includes('setColor(this.hemi.groundColor, state.hemiGround)'), 'hemisphere ground bounce follows the sky');
  assert.ok(day.includes('this.dome.position.copy(camera.position)'), 'sky dome follows the player camera');
  assert.ok(day.includes('dispose()'));

  // Shared ocean reflection library + weather/time integration.
  assert.ok(water.includes('${dO}') && water.includes('skyBase(r)'), 'ocean reflections use the shared sky library');
  assert.ok(!/uniform float uNight;/.test(water), 'ocean shader must not redeclare uniforms that dO already provides');
  assert.ok(game.includes('this.sky.setQuality(t)'), 'graphics settings drive sky quality');
  assert.ok(game.includes('this.sky.overcast = this.weather.rain'));
  assert.ok(game.includes('this.sky.flash = this.weather.flash'));
  assert.ok(game.includes('...this.sky.diagnostics()'), 'debug diagnostics expose the sky/atmosphere state');
});

test('sky model update stays lightweight for per-frame use', () => {
  const state = createSkyState();
  const iterations = 4000;
  const start = performance.now();
  for (let i = 0; i < iterations; i += 1) {
    evaluateSky(state, {
      time: (i % 240) / 10,
      overcast: (i % 50) / 50,
      flash: i % 40 === 0 ? 0.8 : 0,
      viewX: Math.sin(i),
      viewZ: Math.cos(i),
    });
  }
  const perUpdate = (performance.now() - start) / iterations;
  assert.ok(Number.isFinite(state.fogColor[0]));
  assert.ok(perUpdate < 0.5, `evaluateSky should stay well below 0.5 ms/frame (measured ${perUpdate.toFixed(4)} ms)`);
});
