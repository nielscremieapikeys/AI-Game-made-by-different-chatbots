import assert from 'node:assert/strict';
import test from 'node:test';
import { readFile } from 'node:fs/promises';
import { DirectionalLight, LessEqualCompare, PerspectiveCamera, Vector2, Vector3 } from 'three';
import { CascadeShadow } from '../src/game/render/cascadeShadow.js';
import { uO } from '../src/game/render/postprocessing.js';
import {
  GOD_RAY_TUNING,
  evaluateGodRays,
  normalizeGodRayLevel,
  shaftColor,
} from '../src/game/render/godRayModel.js';
import { GodRaysPass } from '../src/game/render/godRays.js';
import { createSkyState, evaluateSky } from '../src/game/render/skyModel.js';

const skyAt = (time, overcast = 0) => evaluateSky(createSkyState(), { time, overcast, flash: 0, viewX: -1, viewZ: 0 });
const raysAt = (time, extra = {}) => {
  const sky = skyAt(time, extra.overcast ?? 0);
  return evaluateGodRays({
    elevation: sky.elevation, time: sky.time, overcast: sky.overcast, fogDensity: sky.fogDensity, ...extra,
  });
};

test('shafts follow the sun: off at night, strongest near the horizon, restrained at noon', () => {
  for (const hour of [0, 3, 4.5, 19.5, 23]) {
    const night = raysAt(hour);
    assert.equal(night.visible, false, `${hour}h should have no sun shafts`);
    assert.equal(night.volumetric + night.radial, 0);
  }
  const golden = raysAt(17.6);
  const noon = raysAt(12);
  assert.ok(golden.visible && noon.visible);
  assert.ok(golden.volumetric > noon.volumetric * 2, 'golden hour should be far stronger than noon');
  assert.ok(noon.radial > 0 && noon.radial < golden.radial * 0.5);
  assert.ok(raysAt(6.4).radial > noon.radial, 'sunrise should show clear rays');
});

test('rain clouds and indoor spaces remove the shafts; mist and wet ground thicken the air', () => {
  assert.equal(raysAt(17, { overcast: 1 }).visible, false, 'full overcast hides the direct sun');
  assert.equal(raysAt(17, { indoor: 1 }).visible, false);
  assert.ok(raysAt(17, { overcast: 0.45 }).radial < raysAt(17).radial, 'a clearing sky fades the rays back in');
  const dry = raysAt(17);
  const wet = raysAt(17, { wetness: 1 });
  assert.ok(wet.density > dry.density && wet.radial > dry.radial);
  // Same sun height in the morning and the evening: only the morning has mist.
  const morning = raysAt(7);
  const evening = raysAt(17);
  assert.ok(morning.density > evening.density * 1.5, 'morning mist should raise scattering');
});

test('strengths change smoothly across the whole day, so nothing pops', () => {
  let previous = raysAt(0);
  for (let time = 0.01; time < 24; time += 0.01) {
    const next = raysAt(time);
    for (const key of ['volumetric', 'radial', 'density']) {
      assert.ok(Number.isFinite(next[key]) && next[key] >= 0 && next[key] <= 1, `${key} at ${time.toFixed(2)}`);
      // Sunrise and sunset fades are the steepest part (about 0.04 per 36 game seconds).
      const limit = key === 'density' ? 0.0006 : 0.05;
      assert.ok(Math.abs(next[key] - previous[key]) < limit, `${key} jumps at ${time.toFixed(2)}h`);
    }
    previous = next;
  }
});

test('levels and shaft colour are bounded', () => {
  assert.deepEqual(['off', 'low', 'high', 'ultra', undefined].map(normalizeGodRayLevel),
    ['off', 'low', 'high', 'high', 'high']);
  const golden = shaftColor(skyAt(17.6).sunColor);
  assert.equal(Math.max(...golden), 1);
  assert.ok(golden[0] > golden[1] && golden[1] > golden[2], 'golden hour shafts stay warm');
  assert.deepEqual(shaftColor([0, 0, 0]), [0, 0, 0]);
  assert.ok(GOD_RAY_TUNING.maxDistance >= 70, 'the march should cover the shadow map');
});

// ---- Render pass against a recording renderer -------------------------------

function fakeRenderer(brokenShader) {
  const draws = [];
  let current = null;
  return {
    draws,
    setRenderTarget(next) { current = next; },
    render(mesh) { draws.push({ shader: mesh.material.name, target: current }); },
    properties: {
      get: (shader) => ({
        currentProgram: shader.name === brokenShader ? { diagnostics: { runnable: false } } : {},
      }),
    },
  };
}

const compositeUniforms = () => ({
  tShafts: { value: null },
  tShaftDepth: { value: null },
  uShaftTexel: { value: new Vector2() },
  uShaftRange: { value: new Vector2() },
  uShaftColor: { value: new Vector3() },
  uShaftsOn: { value: 0 },
});

function setup({ time = 17.6, lookAtSun = true, shadowMap = true, level = 'high', overcast = 0, preset = 'high' } = {}) {
  const sky = skyAt(time, overcast);
  const sunDirection = new Vector3(...sky.sunDir);
  const camera = new PerspectiveCamera(62, 16 / 9, 0.15, 6000);
  camera.position.set(0, 4, 0);
  const heading = sunDirection.clone().multiplyScalar(lookAtSun ? 10 : -10);
  camera.lookAt(camera.position.clone().add(new Vector3(heading.x, 0, heading.z)));
  camera.updateMatrixWorld();
  // The game's sun: a directional light with the Module 4 cascaded shadow.
  const sun = new DirectionalLight(0xffffff, 3);
  sun.position.copy(sunDirection).multiplyScalar(100);
  sun.updateMatrixWorld();
  sun.castShadow = true;
  sun.shadow = new CascadeShadow(preset);
  sun.shadow.updateMatrices(sun, camera);
  if (shadowMap) sun.shadow.map = { depthTexture: { compareFunction: LessEqualCompare } };
  const output = compositeUniforms();
  const pass = new GodRaysPass(camera, output);
  pass.setLevel(level);
  pass.setSize(1280, 720);
  pass.update({ sky, sun, sunDirection, wetness: 0, indoors: false, groundHeight: 0, dt: 0.016 });
  const readBuffer = { texture: {}, depthTexture: {} };
  return { pass, output, readBuffer, camera, sky, sun, sunDirection };
}

const shaderNames = (renderer) => renderer.draws.map((draw) => draw.shader.replace('BaysideGodRay', ''));

test('high quality marches the shadow map and blurs toward the sun', () => {
  const { pass, output, readBuffer } = setup();
  const renderer = fakeRenderer();
  pass.render(renderer, null, readBuffer);
  assert.deepEqual(shaderNames(renderer), ['Volume', 'Mask', 'Blur', 'Blur', 'Blur', 'Resolve']);
  assert.equal(renderer.draws[4].target, pass.radialTargets[1], 'the resolve reads the last blur result');
  assert.equal(pass.resolveMaterial.uniforms.tRadial.value, pass.radialTargets[1].texture);
  assert.equal(output.uShaftsOn.value, 1);
  assert.equal(output.tShaftDepth.value, readBuffer.depthTexture);
  const stats = pass.diagnostics();
  assert.ok(stats.active && stats.volumetric && stats.radial && stats.shadowBound && stats.depthBound);
  assert.ok(stats.sunScreen[1] > 0.5, 'the low evening sun sits above the middle of a level camera');
});

test('the march samples the same shadow cascades as the surfaces', () => {
  for (const preset of ['medium', 'high']) {
    const { pass, readBuffer, sun } = setup({ preset });
    pass.render(fakeRenderer(), null, readBuffer);
    const u = pass.volumeMaterial.uniforms;
    for (let i = 0; i < 3; i += 1) {
      assert.deepEqual(u.uShadowMatrix.value[i].elements, sun.shadow.getMatrix(i).elements);
      assert.deepEqual(u.uCascade.value[i].toArray(), sun.shadow._cascadeData[i].toArray());
    }
    assert.ok(u.uMaxDistance.value <= sun.shadow.shadowDistance);
    assert.deepEqual(u.uShadowFade.value.toArray(), [sun.shadow.shadowDistance * 0.85, sun.shadow.shadowDistance]);
  }
  // Medium has two cascades: the third slot can never match a view depth.
  const { sun } = setup({ preset: 'medium' });
  assert.equal(sun.shadow._cascadeData[2].x, 1e9);
});

test('moon shadows never cut sun beams', () => {
  const { pass, readBuffer, sky, sun, sunDirection } = setup();
  pass.update({ sky: { ...sky, useMoon: true }, sun, sunDirection, wetness: 0, indoors: false, groundHeight: 0, dt: 0 });
  const renderer = fakeRenderer();
  pass.render(renderer, null, readBuffer);
  assert.deepEqual(shaderNames(renderer), ['Mask', 'Blur', 'Blur', 'Blur', 'Resolve']);
});

test('each effect is skipped when it cannot contribute', () => {
  const cases = [
    [{ level: 'low' }, ['Mask', 'Blur', 'Blur', 'Blur', 'Resolve'], 'low has no volume march'],
    [{ shadowMap: false }, ['Mask', 'Blur', 'Blur', 'Blur', 'Resolve'], 'no shadow map: screen space only'],
    [{ lookAtSun: false }, ['Volume', 'Resolve'], 'sun behind the camera: no screen-space rays'],
    [{ lookAtSun: false, level: 'low' }, [], 'low and facing away: nothing to do'],
    [{ level: 'off' }, [], 'off'],
    [{ time: 23 }, [], 'night'],
    [{ overcast: 1 }, [], 'rain'],
  ];
  for (const [options, expected, label] of cases) {
    const { pass, output, readBuffer } = setup(options);
    const renderer = fakeRenderer();
    pass.render(renderer, null, readBuffer);
    assert.deepEqual(shaderNames(renderer), expected, label);
    assert.equal(output.uShaftsOn.value, expected.length ? 1 : 0, label);
  }
});

test('missing depth or a shader that does not link falls back without output', () => {
  const noDepth = setup();
  const renderer = fakeRenderer();
  noDepth.pass.render(renderer, null, { texture: {}, depthTexture: null });
  assert.equal(renderer.draws.length, 0);
  assert.equal(noDepth.output.uShaftsOn.value, 0);
  assert.equal(noDepth.pass.diagnostics().depthBound, false);

  const broken = setup();
  const warn = console.warn;
  console.warn = () => {};
  try {
    broken.pass.render(fakeRenderer('BaysideGodRayVolume'), null, broken.readBuffer);
  } finally {
    console.warn = warn;
  }
  assert.equal(broken.pass.failed, true);
  assert.equal(broken.output.uShaftsOn.value, 0);
  const next = fakeRenderer();
  broken.pass.render(next, null, broken.readBuffer);
  assert.equal(next.draws.length, 0, 'a failed pass stays off');
});

test('indoor changes fade instead of popping', () => {
  const { pass, sky, sun, sunDirection } = setup();
  const step = (indoors) => pass.update({ sky, sun, sunDirection, wetness: 0, indoors, groundHeight: 0, dt: 0.1 });
  const outside = pass.strength.radial;
  step(true);
  assert.ok(pass.strength.radial > 0 && pass.strength.radial < outside);
  for (let i = 0; i < 40; i += 1) step(true);
  assert.equal(pass.strength.visible, false);
});

test('buffers follow the canvas, stay bounded and are released', () => {
  const { pass, output } = setup();
  pass.setSize(2880, 1620);
  const { halfSize, quarterSize } = pass.diagnostics();
  assert.ok(halfSize[0] * halfSize[1] <= 960 * 540 + 1000, `half buffer too large: ${halfSize}`);
  assert.ok(Math.abs(halfSize[0] / halfSize[1] - 16 / 9) < 0.01);
  assert.deepEqual(quarterSize, [halfSize[0] >> 1, halfSize[1] >> 1]);
  pass.setSize(800, 600);
  assert.deepEqual(pass.diagnostics().halfSize, [400, 300]);
  let released = 0;
  for (const target of [pass.volumeTarget, pass.resolveTarget, ...pass.radialTargets]) {
    target.addEventListener('dispose', () => { released += 1; });
  }
  output.tShafts.value = pass.resolveTarget.texture;
  output.uShaftsOn.value = 1;
  pass.dispose();
  assert.equal(released, 4);
  assert.equal(output.tShafts.value, null);
  assert.equal(output.uShaftsOn.value, 0);
});

// ---- Integration wiring -----------------------------------------------------

// The renderer methods run against a stand-in composer: no WebGL context needed.
function fakeRendererClass(quality) {
  const renderer = Object.create(uO.prototype);
  const passes = [{ isRenderPass: true }, { isAmbientOcclusion: true }, { uniforms: compositeUniforms() }];
  Object.assign(renderer, {
    camera: new PerspectiveCamera(),
    gl: { extensions: { has: () => true } },
    quality,
    godRaysLevel: 'high',
    lightShafts: null,
    lightShaftsSupported: true,
    composer: { passes, insertPass(pass, index) { this.passes.splice(index, 0, pass); } },
    passOrder: ['scene', 'ao', 'output'],
  });
  renderer.installLightShafts();
  return renderer;
}

test('the pass runs straight after the scene pass, on medium and high graphics only', () => {
  const high = fakeRendererClass('high');
  assert.deepEqual(high.godRayDiagnostics().passOrder, ['scene', 'godRays', 'ao', 'output']);
  assert.ok(high.composer.passes[1].isGodRaysPass, 'installed before the AO pass swaps buffers');
  assert.equal(high.lightShafts.level, 'high');
  assert.equal(high.skyShaftFallback(), 0);

  const medium = fakeRendererClass('medium');
  assert.equal(medium.godRayDiagnostics().effectiveLevel, 'low', 'medium uses screen-space rays only');
  medium.setGodRays('off');
  assert.equal(medium.lightShafts.level, 'off');
  assert.equal(medium.skyShaftFallback(), 0, 'off removes the painted bands too');

  const low = fakeRendererClass('low');
  assert.equal(low.lightShafts, null);
  assert.deepEqual(low.godRayDiagnostics().passOrder, ['scene', 'ao', 'output']);
  assert.equal(low.skyShaftFallback(), 1, 'low graphics keeps the painted sky bands');
  low.setGodRays('off');
  assert.equal(low.skyShaftFallback(), 0);
});

test('renderer, sky, game loop and settings are connected', async () => {
  const read = async (path) => (await readFile(new URL(`../${path}`, import.meta.url), 'utf8')).replace(/\r\n/g, '\n');
  const post = await read('src/game/render/postprocessing.js');
  const day = await read('src/game/render/dayNight.js');
  const game = await read('src/game/game/Game.js');
  const save = await read('src/game/economy/save.js');
  const menus = await read('src/game/ui/menus.js');
  const layout = await read('src/game/world/layout.js');

  assert.ok(post.indexOf('this.installLightShafts();') > post.indexOf('this.ao = ao;'), 'installed with the composer');
  // Shafts are added in linear HDR, before tone mapping and the output grade.
  const outputShader = post.slice(post.indexOf('var aO = {'), post.indexOf('var oO = class'));
  const shafts = outputShader.indexOf('if ( uShaftsOn > 0.5 ) gl_FragColor.rgb += lightShafts();');
  assert.ok(shafts > 0 && shafts < outputShader.indexOf('ACESFilmicToneMapping( gl_FragColor.rgb )'));

  assert.ok(day.includes('uSkyShafts: { value: 1 }'));
  assert.ok(post.includes('* 0.26 * uSkyShafts;'), 'painted sky bands are only the fallback');
  assert.ok(game.includes('this.sky.uniforms.uSkyShafts.value = this.renderer.skyShaftFallback()'));
  assert.ok(game.includes('this.renderer.updateLightShafts({'));
  assert.ok(game.includes('this.renderer.setGodRays(this.save.settings.godRays)'));
  assert.ok(game.includes('godRayDiagnostics: () => this.renderer.godRayDiagnostics()'));
  assert.ok(layout.includes('godRays: `high`'));
  assert.ok(save.includes('godRays: [`off`, `low`, `high`].includes(i.godRays)'));
  assert.ok(menus.includes('data-s="godRays"') && menus.includes('t === `godRays`'));
});
