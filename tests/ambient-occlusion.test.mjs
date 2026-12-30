import assert from 'node:assert/strict';
import test from 'node:test';
import { readFile } from 'node:fs/promises';
import { PerspectiveCamera } from 'three';
import {
  AO_MAX_DIRECTIONS,
  AO_MAX_STEPS,
  AO_PRESETS,
  aoPreset,
  aoResolution,
  aoSampleCount,
  depthEdgeWeight,
  estimateAoMemoryBytes,
  relativeDepthDifference,
} from '../src/game/render/aoModel.js';
import { AmbientOcclusionPass, aoBlendFactor } from '../src/game/render/ambientOcclusion.js';

function makeCamera() {
  const camera = new PerspectiveCamera(60, 16 / 9, 0.1, 500);
  camera.position.set(4, 3, 14);
  camera.lookAt(0, 1, 0);
  camera.updateMatrixWorld();
  camera.updateProjectionMatrix();
  return camera;
}

test('AO quality presets scale resolution, samples, radius, filtering and intensity sensibly', () => {
  const { low, medium, high } = AO_PRESETS;
  assert.ok(low.resolutionScale < medium.resolutionScale && medium.resolutionScale < high.resolutionScale);
  assert.deepEqual([low.resolutionScale, medium.resolutionScale, high.resolutionScale], [0.5, 0.75, 1]);
  assert.ok(aoSampleCount(low) < aoSampleCount(medium) && aoSampleCount(medium) < aoSampleCount(high));
  assert.deepEqual([aoSampleCount(low), aoSampleCount(medium), aoSampleCount(high)], [8, 15, 24]);
  assert.ok(low.radius < medium.radius && medium.radius < high.radius, 'AO radius grows with quality');
  assert.ok(low.thickness < medium.thickness && medium.thickness < high.thickness);
  assert.ok(low.intensity < medium.intensity && medium.intensity < high.intensity);
  assert.ok(high.intensity <= 0.95, 'AO stays subtle and never darkens the whole scene flatly');
  assert.ok(low.denoiseRadius <= high.denoiseRadius);
  assert.ok(high.denoisePasses >= medium.denoisePasses && medium.denoisePasses >= low.denoisePasses);
  assert.ok(low.directions <= AO_MAX_DIRECTIONS && high.directions === AO_MAX_DIRECTIONS);
  assert.ok(low.steps <= AO_MAX_STEPS && high.steps === AO_MAX_STEPS);
  assert.ok(low.maxDistance < medium.maxDistance && medium.maxDistance < high.maxDistance);
  assert.equal(aoPreset('missing'), AO_PRESETS.high, 'unknown tiers fall back to high');
  assert.equal(aoPreset(undefined), AO_PRESETS.high);
  assert.equal(aoPreset('medium'), AO_PRESETS.medium);
});

test('AO target sizes, memory estimates and edge-aware weights behave as specified', () => {
  assert.deepEqual(aoResolution(1920, 1080, AO_PRESETS.low), { width: 960, height: 540 });
  assert.deepEqual(aoResolution(1920, 1080, AO_PRESETS.medium), { width: 1440, height: 810 });
  assert.deepEqual(aoResolution(1920, 1080, AO_PRESETS.high), { width: 1920, height: 1080 });
  assert.deepEqual(aoResolution(1, 1, AO_PRESETS.low), { width: 1, height: 1 }, 'never allocates zero-sized targets');
  assert.deepEqual(aoResolution(0, -4, AO_PRESETS.high), { width: 1, height: 1 });
  const lowMem = estimateAoMemoryBytes(AO_PRESETS.low, 1920, 1080);
  const medMem = estimateAoMemoryBytes(AO_PRESETS.medium, 1920, 1080);
  const highMem = estimateAoMemoryBytes(AO_PRESETS.high, 1920, 1080);
  assert.ok(lowMem < medMem && medMem < highMem, 'AO memory grows with resolution');
  assert.equal(lowMem, 960 * 540 * 8 * 2, 'two RGBA16F targets at half resolution');

  const same = depthEdgeWeight(AO_PRESETS.high, 10, 10);
  const close = depthEdgeWeight(AO_PRESETS.high, 10, 10.05);
  const edge = depthEdgeWeight(AO_PRESETS.high, 10, 12);
  assert.equal(same, 1, 'equal depths have full weight');
  assert.ok(close > 0.7 && close < 1, 'nearby depths blend smoothly');
  assert.ok(edge < 0.05, 'depth discontinuities reject neighbour samples');
  assert.ok(relativeDepthDifference(10, 12) > relativeDepthDifference(10, 10.1));

  // AO only blends toward the computed value by preset intensity and fades out far away.
  assert.equal(aoBlendFactor(AO_PRESETS.high, 0, 0), 1 - AO_PRESETS.high.intensity);
  assert.equal(aoBlendFactor(AO_PRESETS.high, 1, 0), 1);
  assert.equal(aoBlendFactor(AO_PRESETS.low, 0, AO_PRESETS.low.maxDistance * 2), 1, 'far distance fades AO out');
  assert.ok(aoBlendFactor(AO_PRESETS.high, 0, 0) < aoBlendFactor(AO_PRESETS.low, 0, 0),
    'high quality applies a stronger local AO than low');
});

test('GTAO pass configures uniforms, targets, resize and cleanup', () => {
  const camera = makeCamera();
  const pass = new AmbientOcclusionPass(camera, 'low');
  assert.equal(pass.enabled, true);
  assert.equal(pass.needsSwap, true, 'composited colour is written to the write buffer');
  assert.equal(pass.preset.name, 'low');
  pass.setSize(320, 180);
  assert.equal(pass.fullWidth, 320);
  assert.equal(pass.fullHeight, 180);
  assert.equal(pass.aoWidth, 160);
  assert.equal(pass.aoHeight, 90);
  assert.equal(pass.aoTargets[0].width, 160);
  assert.equal(pass.aoTargets[1].height, 90);
  assert.equal(pass.aoMaterial.uniforms.uDirections.value, 2);
  assert.equal(pass.aoMaterial.uniforms.uSteps.value, 4);
  assert.ok(Math.abs(pass.aoMaterial.uniforms.uRadius.value - 0.55) < 1e-9);
  assert.ok(Math.abs(pass.compositeMaterial.uniforms.uIntensity.value - 0.65) < 1e-9);
  assert.equal(pass.compositeMaterial.uniforms.uAOResolution.value.x, 160);
  assert.ok(Math.abs(pass.denoiseMaterial.uniforms.uTexel.value.x - 1 / 160) < 1e-9);
  let diag = pass.diagnostics();
  assert.equal(diag.technique, 'GTAO');
  assert.equal(diag.quality, 'low');
  assert.equal(diag.samples, 8);
  assert.equal(diag.depthSource, 'sceneDepthTexture');
  assert.equal(diag.normalSource, 'depthReconstruction');
  assert.equal(diag.upsampling, 'depthAwareBilinear');
  assert.equal(diag.targets, 2);
  assert.ok(diag.memoryBytes > 0);

  pass.configure('high');
  assert.equal(pass.preset.name, 'high');
  assert.equal(pass.aoMaterial.uniforms.uDirections.value, 4);
  assert.equal(pass.aoMaterial.uniforms.uSteps.value, 6);
  assert.equal(pass.compositeMaterial.uniforms.uIntensity.value, 0.9);
  assert.equal(pass.aoWidth, 320, 'full-resolution AO at high quality');
  assert.equal(pass.aoWidth, pass.fullWidth);
  diag = pass.diagnostics();
  assert.equal(diag.samples, 24);
  assert.equal(diag.denoisePasses, 2);
  assert.equal(diag.aoWidth, 320);

  pass.setSize(64, 64);
  assert.equal(pass.aoWidth, 64);
  let disposedTargets = 0;
  let disposedMaterials = 0;
  let disposedGeometry = 0;
  for (const target of pass.aoTargets) {
    const original = target.dispose.bind(target);
    target.dispose = () => { disposedTargets += 1; original(); };
  }
  for (const material of [pass.aoMaterial, pass.denoiseMaterial, pass.compositeMaterial, pass.copyMaterial]) {
    const original = material.dispose.bind(material);
    material.dispose = () => { disposedMaterials += 1; original(); };
  }
  const originalGeometry = pass.quadGeometry.dispose.bind(pass.quadGeometry);
  pass.quadGeometry.dispose = () => { disposedGeometry += 1; originalGeometry(); };
  pass.dispose();
  assert.equal(disposedTargets, 2, 'both ping-pong targets are disposed');
  assert.equal(disposedMaterials, 4, 'all AO materials are disposed');
  assert.equal(disposedGeometry, 1, 'fullscreen geometry is disposed');
});

test('AO shaders implement real GTAO horizon integration, depth-aware denoise and upsampling', async () => {
  const fs = await import('node:fs/promises');
  const source = await fs.readFile(new URL('../src/game/render/ambientOcclusion.js', import.meta.url), 'utf8');
  assert.ok(source.includes('GTAO'), 'identifies the GTAO technique');
  assert.ok(source.includes('uThickness') && source.includes('uRadius'), 'configurable radius and depth thickness');
  assert.ok(source.includes('sliceBitangent') && source.includes('projN'), 'projects the normal into each slice');
  assert.ok(source.includes('cosH') && source.includes('termPos') && source.includes('termNeg'),
    'computes horizon angles and the closed-form cosine integral');
  assert.ok(source.includes('sampleDist = t * t'), 'quadratic ray stepping concentrates near samples');
  assert.ok(source.includes('float t = (float(j) + stepJitter) * invSteps'), 'per-pixel step jitter reduces banding');
  assert.ok(source.includes('abs(delta.z) < uThickness'), 'rejects samples beyond the depth thickness');
  assert.ok(source.includes('if (float(i) >= uDirections) break'), 'sample budget is uniform-driven (no per-tier recompile)');
  assert.ok(source.includes('if (float(j) >= uSteps) break'));
  assert.ok(source.includes('reconstructNormal'), 'reconstructs view normals from depth');
  assert.ok(source.includes('float rel = abs(sL - centerL) / max(centerL, 0.05)'), 'bilateral denoise is depth-aware');
  assert.ok(source.includes('float w = bw * max(exp(-rel * uDepthTolerance), 0.0001)'),
    'composite upsample weights AO texels by depth similarity');
  assert.ok(source.includes('float farFade = 1.0 - smoothstep(uMaxDistance * 0.6, uMaxDistance, centerZ)'),
    'AO fades out with view distance');
  assert.ok(source.includes('ao = mix(1.0, ao, uIntensity * farFade)'),
    'AO only blends toward occlusion instead of uniformly darkening the scene');
  assert.ok(!source.includes('gl_FragColor.rgb *='), 'no flat full-screen darkening');
});

test('AO pass is wired into the post chain on every quality tier and replaces the old AO hook', async () => {
  const read = async (path) => readFile(new URL(path, import.meta.url), 'utf8');
  const [post, visualExtras, game, menus] = await Promise.all([
    read('../src/game/render/postprocessing.js'),
    read('../src/game/game/visualExtras.js'),
    read('../src/game/game/Game.js'),
    read('../src/game/ui/menus.js'),
  ]);
  assert.ok(post.includes("import { AmbientOcclusionPass } from './ambientOcclusion.js'"));
  assert.ok(post.includes('new AmbientOcclusionPass(this.camera, tier)'));
  assert.ok(!post.includes("e === `high`)) {\r\n      let e = new WebGLRenderTarget"), 'composer is no longer high-only');
  assert.ok(post.includes('composer.addPass(ao)'), 'AO pass runs after the scene pass');
  assert.ok(post.includes('composer.addPass(new sO(this.scene, this.camera))'));
  assert.ok(post.indexOf('composer.addPass(ao)') < post.indexOf('new UnrealBloomPass'), 'AO runs before bloom');
  assert.ok(post.indexOf('new UnrealBloomPass') < post.indexOf('new oO()'), 'bloom runs before output/tone mapping');
  assert.ok(post.includes('this.passOrder = [`scene`, `ao`]'));
  assert.ok(post.includes('composer.renderTarget1.depthTexture = depthA'));
  assert.ok(post.includes('composer.renderTarget2.depthTexture = depthB'),
    'both ping-pong targets expose scene depth for AO');
  assert.ok(post.includes('for (const pass of this.passes) pass.dispose?.()'),
    'composer disposal releases pass resources');
  assert.ok(post.includes('aoDiagnostics()'));
  assert.ok(post.includes('depthA.name = `sceneDepthA`'));

  assert.ok(visualExtras.includes('BAYSIDE_OUTPUT_GRADE'), 'output grade is kept');
  assert.ok(!visualExtras.includes('softAO'), 'the old blurred half-res AO was removed');
  assert.ok(!visualExtras.includes('uAoTexel'), 'the old AO uniforms were removed');
  assert.ok(!visualExtras.includes('composer.insertPass(pass, 1)'), 'the old AO pass insertion was removed');
  assert.ok(visualExtras.includes('attachVehicleContactShadow(model.root, spec'),
    'Module 4 contact shadows stay in place');

  assert.ok(game.includes('aoDiagnostics: () => this.renderer.aoDiagnostics()'));
  assert.ok(game.includes('renderFrame: () => this.renderer.render()'));
  assert.ok(menus.includes('Low (fast shadows)') && menus.includes('Medium (cascaded shadows)'));
  assert.ok(menus.includes('light AO') && menus.includes('full AO'));
});
