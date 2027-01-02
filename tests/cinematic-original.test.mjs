import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { CINEMATIC_SCENES } from '../src/loading/cinematicTimeline.js';

const generatorUrl = new URL('../tools/cinematic/render_scenes.py', import.meta.url);
const provenanceUrl = new URL('../public/assets/cinematic/LICENSES.md', import.meta.url);

test('original cinematic generator declares seven deterministic 1080p24 scenes', async () => {
  const source = await readFile(generatorUrl, 'utf8');
  assert.match(source, /FPS = 24/);
  assert.match(source, /FRAMES = 240/);
  assert.match(source, /scene\.render\.resolution_x = 1920/);
  assert.match(source, /scene\.render\.resolution_y = 1080/);
  assert.match(source, /scene\['external_assets_used'\] = False/);
  for (const scene of CINEMATIC_SCENES) {
    assert.ok(source.includes(`'${scene.id}'`), `missing generator scene ${scene.id}`);
    assert.equal(scene.sourceResolution, '1080p');
    assert.equal(scene.mediaDuration, 10);
  }
});

test('vehicle cameras follow the actual animated vehicles', async () => {
  const source = await readFile(generatorUrl, 'utf8');
  assert.match(source, /sports_car = car\('Original sports car'/);
  assert.match(source, /follow=sports_car/);
  assert.match(source, /coastal_car = car\('Coastal car'/);
  assert.match(source, /follow=coastal_car/);
  assert.match(source, /follow_offset=\(20, 0, 1\)/);
  assert.match(source, /target\.parent = follow/);
});

test('cinematic provenance contains no third-party stock-footage references', async () => {
  const provenance = await readFile(provenanceUrl, 'utf8');
  assert.doesNotMatch(provenance, /stock-video|https?:\/\//i);
  assert.match(provenance, /original, locally rendered/);
  const generator = await readFile(generatorUrl, 'utf8');
  assert.doesNotMatch(generator, /bpy\.data\.images\.load|bpy\.ops\.import|requests\.|urllib\./);
});
