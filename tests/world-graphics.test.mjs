import assert from 'node:assert/strict';
import test from 'node:test';
import { readFile } from 'node:fs/promises';
import {
  DEFAULT_QUALITY,
  QUALITY_PRESETS,
  normalizeQuality,
  qualityPreset,
  qualityState,
  setActiveQuality,
} from '../src/game/render/qualityPresets.js';
import { clearFrameHooks, onFrame, runFrameHooks } from '../src/game/render/frameHooks.js';
import { MOON_DIRECTION, SKY_FRAGMENT, SKY_KEYS } from '../src/game/render/skyShader.js';

const read = (path) => readFile(new URL(`../src/game/${path}`, import.meta.url), 'utf8');

test('quality presets are distinct and cover low, medium, high and ultra', () => {
  assert.deepEqual(Object.keys(QUALITY_PRESETS), ['low', 'medium', 'high', 'ultra']);
  assert.equal(DEFAULT_QUALITY, 'high');
  assert.equal(normalizeQuality('ultra'), 'ultra');
  assert.equal(normalizeQuality('bogus'), 'high');
  assert.equal(qualityPreset('low').shadowSize, 0);
  assert.equal(qualityPreset('medium').shadowSize, 1024);
  assert.equal(qualityPreset('high').shadowSize, 2048);
  assert.equal(qualityPreset('ultra').shadowSize, 4096);
  assert.equal(qualityPreset('low').bloom, false);
  assert.equal(qualityPreset('medium').bloom, false);
  assert.equal(qualityPreset('high').bloom, true);
  assert.equal(qualityPreset('ultra').bloom, true);
  assert.ok(qualityPreset('ultra').pixelRatio > qualityPreset('high').pixelRatio);
  assert.ok(qualityPreset('ultra').reflectionScale > qualityPreset('high').reflectionScale);
  assert.ok(qualityPreset('low').msaa < qualityPreset('medium').msaa);
  assert.equal(setActiveQuality('ultra'), 'ultra');
  assert.equal(qualityState.name, 'ultra');
  setActiveQuality('high');
});

test('frame hooks run and can be removed', () => {
  clearFrameHooks();
  const seen = [];
  const off = onFrame((state) => seen.push(state.night));
  onFrame((state) => seen.push(state.time));
  runFrameHooks({ night: 0.5, time: 13 });
  assert.deepEqual(seen, [0.5, 13]);
  off();
  clearFrameHooks();
});

test('sky shader data is complete and stable', () => {
  assert.equal(SKY_KEYS.length, 6);
  assert.equal(MOON_DIRECTION.length, 3);
  for (const key of ['zenith', 'horizon', 'sun']) {
    for (let i = 0; i < SKY_KEYS.length; i++) assert.match(SKY_KEYS[i][key], /^#[0-9a-f]{6}$/i);
  }
  for (const token of [
    'uniform float uCloud;',
    'uniform vec3 uMoonDir;',
    'uniform vec3 uSunDir;',
    'Crepuscular sun shafts',
    '#include <tonemapping_fragment>',
    '#include <colorspace_fragment>',
  ]) {
    assert.ok(SKY_FRAGMENT.includes(token), token);
  }
});

test('post-processing keeps GTAO as the only AO pass and applies the presets', async () => {
  const post = await read('render/postprocessing.js');
  assert.match(post, /import \{ normalizeQuality, qualityPreset, setActiveQuality \} from '\.\/qualityPresets\.js'/);
  assert.match(post, /this\.quality = setActiveQuality\(e\)/);
  assert.match(post, /samples: preset\.msaa/);
  assert.match(post, /if \(preset\.bloom\)/);
  assert.match(post, /preset\.bloomStrength/);
  assert.match(post, /qualityPreset\(this\.quality\)\.pixelRatio/);
  assert.ok(post.indexOf('composer.addPass(ao)') < post.indexOf('new UnrealBloomPass'));
  assert.ok(post.indexOf('new UnrealBloomPass') < post.indexOf('new oO()'));
  const extras = await read('game/visualExtras.js');
  assert.ok(!extras.includes('AmbientOcclusionPass'), 'visualExtras must not replace the GTAO pass');
  assert.match(extras, /GTAO pass from postprocessing\.js is the only ambient-occlusion pass/);
});

test('weather reflections scale with the quality preset and wet surfaces use puddles', async () => {
  const weather = await read('render/weather.js');
  assert.match(weather, /qualityPreset\(qualityState\.name\)\.reflectionScale/);
  assert.match(weather, /puddleField/);
  assert.match(weather, /fresnelWet/);
  assert.match(weather, /outgoingLight = mix\(outgoingLight, seen/);
});

test('day/night sky drives hooks, moon light and shadow quality', async () => {
  const dayNight = await read('render/dayNight.js');
  assert.match(dayNight, /import \{ runFrameHooks \} from '\.\/frameHooks\.js'/);
  assert.match(dayNight, /SKY_FRAGMENT, SKY_KEYS, MOON_DIRECTION/);
  assert.match(dayNight, /runFrameHooks\(\{ camera: t, focus: n, night: this\.night/);
  assert.match(dayNight, /wantedShadow = qualityPreset\(qualityState\.name\)\.shadowSize/);
  assert.match(dayNight, /uMoonDir/);
});

test('world materials and shaders include the new detail systems', async () => {
  const build = await read('world/buildWorld.js');
  assert.match(build, /surfaceTextures/);
  assert.match(build, /import \{ onFrame \} from '\.\.\/render\/frameHooks\.js'/);
  assert.match(build, /LAMP_POOL = 5/);
  assert.match(build, /new PointLight\(0xffd7a5, 0, 30, 2\)/);
  assert.match(build, /lampPositions/);

  const vice = await read('world/viceCity.js');
  assert.match(vice, /Ground-floor Art Deco base/);
  assert.match(vice, /lampPositions: lampWorld\.length/);
  assert.match(vice, /practicalLights: lampLights\.length/);
  assert.match(vice, /heroBuildings: heroCount/);

  const terrain = await read('world/terrain.js');
  assert.match(terrain, /mergeGeometries\(loGeoms\)/);
  assert.match(terrain, /this\.sink\(e, !0\)/);
  assert.match(terrain, /this\.sink\(e, !1\)/);
  assert.match(terrain, /shoreWet/);
  assert.match(terrain, /rockMask/);

  const signs = await read('world/trafficSignals.js');
  assert.match(signs, /One merged mesh per sign texture/);
  assert.ok(!signs.includes('new Mesh(d, r)'));
});

test('water shader keeps the uCloud uniform and the enhanced surface model', async () => {
  const water = await read('render/water.js');
  const declaration = water.indexOf('uniform float uCloud;');
  const firstUse = water.indexOf('uCloud * 0.92');
  assert.ok(declaration >= 0, 'uCloud uniform must be declared');
  assert.ok(firstUse > declaration, 'uCloud must be declared before its first use in the fragment shader');
  assert.equal(water.match(/uniform float uCloud;/g).length, 1);
  assert.match(water, /float edge = 1\.0 - smoothstep/);
  assert.match(water, /float roll = smoothstep/);
  assert.match(water, /uMoonDir/);
});

test('quality option is exposed in the menu and persisted by saves', async () => {
  const menus = await read('ui/menus.js');
  assert.match(menus, /data-s="quality"/);
  assert.match(menus, /`ultra`/);
  const save = await read('economy/save.js');
  assert.match(save, /\[`low`, `medium`, `high`, `ultra`\]\.includes\(i\.quality\)/);
});

test('vegetation uses foliage detail maps, geometry variants and mixed palms', async () => {
  const surface = await read('render/surfaceTextures.js');
  assert.match(surface, /foliageNormal: normalFromHeight\(leafNoise/);
  assert.match(surface, /foliageRoughness: grayFromField/);
  const build = await read('world/buildWorld.js');
  assert.match(build, /import \{ surfaceTextures, tiled \} from '\.\.\/render\/surfaceTextures\.js'/);
  assert.match(build, /fol = surfaceTextures\(\)/);
  const leafStart = build.indexOf('leafMat =');
  assert.ok(leafStart >= 0, 'leafMat helper must exist');
  const leafBlock = build.slice(leafStart, leafStart + 700);
  assert.match(leafBlock, /normalMap: tiled\(fol\.foliageNormal/);
  assert.match(leafBlock, /roughnessMap: tiled\(fol\.foliageRoughness/);
  for (const name of ['oakLeavesB', 'pineB', 'bushB', 'palmLean', 'palmGroup']) assert.ok(build.includes(name), name);
  assert.match(build, /pineGeom\(/);
  assert.match(build, /`oakLeavesB` : `oakLeavesA`, e, a - 0\.15, t/);
  assert.match(build, /i\(\) < 0\.5 \? `bushB` : `bushA`/);
});

test('hero GLB buildings get procedural upper-floor facade panels', async () => {
  const vice = await read('world/viceCity.js');
  assert.match(vice, /PlaneGeometry/);
  assert.match(vice, /function heroFacadeTextures\(\)/);
  assert.match(vice, /facadeMaterial\.name = 'HeroFacade'/);
  assert.match(vice, /facade: \[\]/);
  assert.match(vice, /facadePanel\(width - inset \* 2, panelH/);
  assert.match(vice, /hc\.facade\.push\(facadePanel\(depth - inset \* 2, panelH/);
  assert.match(vice, /\['facade', facadeMaterial\]/);
  // Panels sit above GROUND and stay below the roof line.
  assert.match(vice, /const panelH = Math\.min\(/);
  assert.match(vice, /GROUND \+ 4\.06/);
});

test('renderer profiling handle is debug-only and the GPU harness flags software renderers', async () => {
  const post = await read('render/postprocessing.js');
  assert.match(post, /\/\[\?&\]\(debug\|gpuprofile\)\\b\/\.test\(location\.search\)\) globalThis\.__bsRenderer = this/);
  const tool = (await readFile(new URL('../tools/graphics-profile.cjs', import.meta.url), 'utf8'));
  assert.match(tool, /WEBGL_debug_renderer_info/);
  assert.match(tool, /EXT_disjoint_timer_query_webgl2/);
  assert.match(tool, /hardware = !\/SwiftShader\|llvmpipe\|Software\|Basic Render\|Subzero\/i\.test/);
  assert.match(tool, /NOT hardware GPU measurements/);
});
