import assert from 'node:assert/strict';
import test from 'node:test';
import { readFile } from 'node:fs/promises';
import { PerspectiveCamera } from 'three';
import {
  VOLUME_PRESETS,
  VOLUME_QUALITY_ORDER,
  VOLUME_MAX_STEPS,
  VOLUME_MAX_JITTER,
  volumePreset,
  volumeSampleCount,
  volumeResolution,
  estimateVolumeMemoryBytes,
  volumeAt,
  volumeHorizon,
  volumeSettingsFor,
  VOLUME_DEFINITIONS,
} from '../src/game/render/volumeModel.js';
import { VolumeFogPass } from '../src/game/render/volumeFog.js';

function makeCamera() {
  const camera = new PerspectiveCamera(60, 16 / 9, 0.1, 500);
  camera.position.set(4, 3, 14);
  camera.lookAt(0, 1, 0);
  camera.updateMatrixWorld();
  camera.updateProjectionMatrix();
  return camera;
}

test('volume quality presets scale resolution, samples, density budget and intensity sensibly', () => {
  assert.deepEqual(VOLUME_QUALITY_ORDER, ['low', 'medium', 'high']);
  assert.ok(VOLUME_PRESETS.low.resolutionScale < VOLUME_PRESETS.medium.resolutionScale);
  assert.ok(VOLUME_PRESETS.medium.resolutionScale < VOLUME_PRESETS.high.resolutionScale);
  assert.deepEqual([VOLUME_PRESETS.low.resolutionScale, VOLUME_PRESETS.medium.resolutionScale, VOLUME_PRESETS.high.resolutionScale], [0.5, 0.75, 1]);
  assert.ok(VOLUME_PRESETS.low.maxSteps < VOLUME_PRESETS.medium.maxSteps);
  assert.ok(VOLUME_PRESETS.medium.maxSteps < VOLUME_PRESETS.high.maxSteps);
  assert.ok(VOLUME_PRESETS.low.jitterSamples < VOLUME_PRESETS.medium.jitterSamples);
  assert.ok(VOLUME_PRESETS.medium.jitterSamples < VOLUME_PRESETS.high.jitterSamples);
  assert.ok(VOLUME_PRESETS.low.intensity < VOLUME_PRESETS.medium.intensity);
  assert.ok(VOLUME_PRESETS.medium.intensity < VOLUME_PRESETS.high.intensity);
  assert.ok(VOLUME_PRESETS.high.intensity <= 0.95, 'high stays subtle');
  assert.ok(VOLUME_MAX_STEPS >= VOLUME_PRESETS.high.maxSteps && VOLUME_PRESETS.high.maxSteps <= VOLUME_MAX_STEPS);
  assert.ok(VOLUME_MAX_JITTER >= VOLUME_PRESETS.high.jitterSamples && VOLUME_PRESETS.high.jitterSamples <= VOLUME_MAX_JITTER);
  assert.equal(volumePreset('missing'), VOLUME_PRESETS.high, 'unknown tiers fall back to high');
  assert.equal(volumePreset(undefined), VOLUME_PRESETS.high);
  assert.equal(volumePreset('medium'), VOLUME_PRESETS.medium);
});

test('volume sample counts, resolutions, memory estimates and local volumes behave as specified', () => {
  assert.deepEqual([volumeSampleCount(VOLUME_PRESETS.low), volumeSampleCount(VOLUME_PRESETS.medium), volumeSampleCount(VOLUME_PRESETS.high)], [4, 16, 64]);
  assert.deepEqual(volumeResolution(1920, 1080, VOLUME_PRESETS.low), { width: 960, height: 540 });
  assert.deepEqual(volumeResolution(1920, 1080, VOLUME_PRESETS.medium), { width: 1440, height: 810 });
  assert.deepEqual(volumeResolution(1920, 1080, VOLUME_PRESETS.high), { width: 1920, height: 1080 });
  assert.deepEqual(volumeResolution(1, 1, VOLUME_PRESETS.low), { width: 1, height: 1 }, 'never allocates zero-sized targets');
  assert.deepEqual(volumeResolution(0, -4, VOLUME_PRESETS.high), { width: 1, height: 1 });
  const lowMem = estimateVolumeMemoryBytes(VOLUME_PRESETS.low, 1920, 1080);
  const medMem = estimateVolumeMemoryBytes(VOLUME_PRESETS.medium, 1920, 1080);
  const highMem = estimateVolumeMemoryBytes(VOLUME_PRESETS.high, 1920, 1080);
  assert.ok(lowMem < medMem && medMem < highMem, 'volume memory grows with resolution');
  assert.equal(lowMem, 960 * 540 * 4 * 2, 'two RGBA targets at half resolution');
  assert.ok(volumeAt(0, 1, -3) > 0, 'city canyon volume has density');
  assert.equal(volumeAt(0, 1, 0), 0, 'volumes do not reach the horizon');
  assert.equal(volumeAt(0, 1, 0, []), 0, 'no volumes means no local density');
  assert.equal(volumeHorizon(0, 170), 0, 'no mist near the camera');
  assert.ok(volumeHorizon(170, 170) > 0.99, 'mist is fully active at max distance');
  assert.ok(volumeHorizon(85, 170) < volumeHorizon(170, 170), 'horizon fade is monotonic');
});

test('volume settings snapshot reads fog, weather and light state with sane defaults', () => {
  const s = volumeSettingsFor({});
  assert.ok(Math.abs(s.baseDensity - 0.0009) < 1e-12, 'scene fog density is the default');
  assert.equal(s.rain, 0);
  assert.equal(s.night, 0);
  assert.ok(Array.isArray(s.fogColor) && s.fogColor.length === 3);
  assert.ok(Array.isArray(s.horizonColor));
  assert.ok(Array.isArray(s.sunDir) && s.sunDir.length === 3);
  assert.equal(s.lights.length, 0);
  assert.ok(s.localVolumeMax > 0, 'local volumes are known');
  const r = volumeSettingsFor({ fogDensity: 0.002, rain: 1, night: 0.8, fogColor: [0.1, 0.2, 0.3], horizonColor: [0.4, 0.45, 0.5], sunDir: [0, 1, 0.5], sunColor: [1, 0.9, 0.8], sunIntensity: 0.5, maxDistance: 120 });
  assert.equal(r.baseDensity, 0.002);
  assert.equal(r.rain, 1);
  assert.equal(r.night, 0.8);
  assert.deepEqual(r.fogColor, [0.1, 0.2, 0.3]);
  assert.deepEqual(r.horizonColor, [0.4, 0.45, 0.5]);
  assert.deepEqual(r.sunDir, [0, 1, 0.5]);
  assert.equal(r.sunIntensity, 0.5);
  assert.equal(r.maxDistance, 120);
  const bad = volumeSettingsFor({ fogDensity: NaN, night: 5, rain: -3, fogColor: [9, -1, 0.5] });
  assert.ok(bad.baseDensity >= 0 && bad.baseDensity <= 1, 'invalid density is clamped');
  assert.equal(bad.night, 1, 'night is clamped to 1');
  assert.equal(bad.rain, 0, 'negative rain clamps to 0');
  assert.ok(bad.fogColor[0] >= 0 && bad.fogColor[0] <= 1, 'colors are clamped');
});

test('VolumeFogPass configures presets, targets, uniforms, resize and cleanup', () => {
  const camera = makeCamera();
  const pass = new VolumeFogPass(camera, 'low');
  assert.equal(pass.enabled, true);
  assert.equal(pass.needsSwap, true, 'composited colour is written to the write buffer');
  assert.equal(pass.preset.name, 'low');
  pass.setSize(320, 180);
  assert.equal(pass.fullWidth, 320);
  assert.equal(pass.fullHeight, 180);
  assert.equal(pass.volumeWidth, 160);
  assert.equal(pass.volumeHeight, 90);
  assert.equal(pass.volumeTargets[0].width, 160);
  assert.equal(pass.volumeTargets[0].height, 90);
  assert.equal(pass.volumeMaterial.uniforms.uSteps.value, 4);
  assert.equal(pass.volumeMaterial.uniforms.uJitter.value, 1);
  assert.equal(pass.volumeMaterial.uniforms.uMaxDistance.value, 60);
  assert.equal(pass.volumeMaterial.uniforms.uVolumeCount.value, VOLUME_DEFINITIONS.length);
  assert.equal(pass.volumeMaterial.uniforms.uDensityBase.value, 0.0009);
  pass.configure('high');
  assert.equal(pass.preset.name, 'high');
  assert.equal(pass.volumeMaterial.uniforms.uSteps.value, 16);
  assert.equal(pass.volumeMaterial.uniforms.uJitter.value, 4);
  assert.equal(pass.volumeWidth, 320, 'full-resolution volume at high quality');
  pass.setSettings({ fogDensity: 0.002, rain: 1, night: 0.5 });
  assert.equal(pass.volumeMaterial.uniforms.uDensityBase.value, 0.002);
  assert.equal(pass.volumeMaterial.uniforms.uRain.value, 1);
  assert.equal(pass.volumeMaterial.uniforms.uNight.value, 0.5);
  pass.setEnvironment({ fogDensity: 0.001, night: 0.2 });
  assert.equal(pass.volumeMaterial.uniforms.uDensityBase.value, 0.001);
  assert.equal(pass.volumeMaterial.uniforms.uNight.value, 0.2);
  const diag = pass.diagnostics();
  assert.equal(diag.technique, 'SSVF');
  assert.equal(diag.quality, 'high');
  assert.equal(diag.samples, 64);
  assert.ok(diag.memoryBytes > 0 || diag.targets > 0);
  let disposedTargets = 0;
  let disposedMaterials = 0;
  for (const target of pass.volumeTargets) {
    const original = target.dispose.bind(target);
    target.dispose = () => { disposedTargets += 1; original(); };
  }
  for (const material of [pass.volumeMaterial, pass.compositeMaterial, pass.copyMaterial]) {
    const original = material.dispose.bind(material);
    material.dispose = () => { disposedMaterials += 1; original(); };
  }
  const originalGeometry = pass.quadGeometry.dispose.bind(pass.quadGeometry);
  pass.quadGeometry.dispose = () => originalGeometry();
  pass.dispose();
  assert.equal(disposedTargets, 2, 'both volume targets are disposed');
  assert.equal(disposedMaterials, 3, 'all volume materials are disposed');
});

test('volume pass source contains ray marching, depth awareness, jitter and light scattering', async () => {
  const fs = await import('node:fs/promises');
  const source = await fs.readFile(new URL('../src/game/render/volumeFog.js', import.meta.url), 'utf8');
  assert.ok(source.includes('SSVF'), 'identifies the technique');
  assert.ok(source.includes('tDepth'), 'reads the scene depth buffer');
  assert.ok(source.includes('texture2D(tDepth'), 'depth is sampled during the march');
  assert.ok(source.includes('for (int i = 0; i < '), 'march loops are budgeted');
  assert.ok(source.includes('if (float(i) >= uSteps) break'), 'runtime sample budget');
  assert.ok(source.includes('hash(uv'), 'blue-noise style jitter');
  assert.ok(source.includes('horizonMask'), 'mist fades in from the horizon');
  assert.ok(source.includes('volumeDensityAt'), 'local volumes add density');
  assert.ok(source.includes('uLightCount'), 'practical lights are supported');
  assert.ok(source.includes('uNight'), 'night integration');
  assert.ok(source.includes('uRain'), 'weather integration');
  assert.ok(source.includes('fogAmount'), 'depth-aware transmittance');
  const post = await fs.readFile(new URL('../src/game/render/postprocessing.js', import.meta.url), 'utf8');
  assert.ok(post.includes("import { VolumeFogPass } from './volumeFog.js'"));
  assert.ok(post.includes('new VolumeFogPass(this.camera, tier)'));
  assert.ok(post.includes('composer.addPass(volume)'));
  assert.ok(post.includes('this.passOrder.push(`volume`)'));
  assert.ok(post.includes('volumeFogDiagnostics()'));
  const game = await fs.readFile(new URL('../src/game/game/Game.js', import.meta.url), 'utf8');
  assert.ok(game.includes('volumeFogDiagnostics: () => this.renderer.volumeFogDiagnostics()'));
  assert.ok(game.includes('volumeFog?.setEnvironment'));
});
