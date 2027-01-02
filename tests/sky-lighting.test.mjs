import assert from 'node:assert/strict';
import test from 'node:test';
import { fO, pO } from '../src/game/render/postprocessing.js';

test('sky shader contains directional atmospheric sun shafts', () => {
  assert.match(fO, /sunAngle/);
  assert.match(fO, /sunRayBands/);
  assert.match(fO, /sunShafts/);
  assert.match(fO, /sunRayNoise/);
  assert.match(fO, /uSunDir/);
  assert.match(fO, /uNight/);
});

test('night sky has animated stars with varied brightness', () => {
  assert.match(fO, /starTwinkle/);
  assert.match(fO, /starTone/);
  assert.match(fO, /uNight/);
});

test('sky lighting keyframes are sorted and cover twilight through daytime', () => {
  assert.ok(pO.length >= 6);
  for (let index = 1; index < pO.length; index += 1) {
    assert.ok(pO[index].e > pO[index - 1].e, 'sky keyframes must be sorted');
  }
  assert.ok(pO[0].e < 0);
  assert.ok(pO.at(-1).e >= 1);
  assert.ok(pO.some((keyframe) => keyframe.light === 0));
  assert.ok(pO.some((keyframe) => keyframe.light >= 3));
});

test('renderer bloom adapts threshold and strength to night level', async () => {
  const source = await (await import('node:fs/promises')).readFile(
    new URL('../src/game/render/postprocessing.js', import.meta.url),
    'utf8',
  );
  assert.match(source, /bloom\.threshold = 4\.5 - this\.nightLevel \* 2\.1/);
  assert.match(source, /bloom\.strength = 0\.18 \+ this\.nightLevel \* 0\.13/);
  assert.match(source, /bloomDiagnostics\(\)/);
});

test('daytime sky uses rounded, domain-warped clouds with a soft horizon fade', () => {
  assert.match(fO, /cloudWarpA/);
  assert.match(fO, /cloudWarpB/);
  assert.match(fO, /cloudPuffs/);
  assert.match(fO, /cloudUnderside/);
  assert.match(fO, /cloudHorizonFade/);
  assert.match(fO, /cloudZenithFade/);
});

test('lighting uses soft filtered shadows, stronger sky fill and a restrained colour lift', async () => {
  const fs = await import('node:fs/promises');
  const post = await fs.readFile(new URL('../src/game/render/postprocessing.js', import.meta.url), 'utf8');
  const day = await fs.readFile(new URL('../src/game/render/dayNight.js', import.meta.url), 'utf8');
  assert.ok(post.includes('this.gl.shadowMap.type = 1'));
  assert.ok(post.includes('sceneLuma'));
  assert.ok(post.includes('1.035'));
  assert.ok(day.includes('this.shadows = new ShadowSystem'));
  assert.ok(day.includes('this.shadows.update(dt, camera, focus, state)'));
  assert.ok(day.includes('1.08 + 0.2 * f'));
  assert.ok(day.includes('Tx(0.8, 0.48, this.night)'));
});

test('cloud shaping uses a reduced octave budget for environment-map performance', () => {
  assert.ok(fO.includes('float cloudFbm(vec2 p)'));
  assert.ok(fO.includes('cloudFbm(cloudP * 1.28)'));
  assert.ok(fO.includes('cloudFbm(cloudP * 2.55'));
  assert.ok(fO.includes('cloudWarpA = noise'));
  assert.ok(fO.includes('cloudWarpB = noise'));
});

test('environment-map sky rendering uses a low-cost cloud path', () => {
  assert.ok(fO.includes('if (uDisc < 0.5)'));
  assert.ok(fO.includes('float envCloud = smoothstep'));
  assert.ok(fO.includes('sunRayNoise = noise'));
  assert.ok(fO.includes('hazeVariation = 0.55 + 0.45 * noise'));
});

test('cloud coverage is shared by day clouds and night-star visibility', () => {
  assert.ok(fO.includes('float cloudCover = 0.0'));
  assert.ok(fO.includes('cloudCover = envCloud'));
  assert.ok(fO.includes('cloudCover = cloudBody'));
  assert.ok(fO.includes('(1.0 - cloudCover)'));
  assert.ok(!fO.includes('(1.0 - c) * smoothstep(0.04, 0.28, d.y)'));
});

test('road, sidewalk and concrete surfaces use linear-space roughness variation', async () => {
  const source = await (await import('node:fs/promises')).readFile(
    new URL('../src/game/world/buildWorld.js', import.meta.url),
    'utf8',
  );
  assert.ok(source.includes('roughnessMap: loadTexture(`asphaltRoughness`, 4)'));
  assert.ok(source.includes('roughnessMap: q(52, 228, 34, 3600)'));
  assert.ok(source.includes('roughnessMap: q(53, 214, 42, 2400)'));
  assert.match(source, /S5\(\s+canvasTexture\(256, 256, seed/);
  assert.ok(source.includes('normalScale: new Vector2(n, n)'));
});
