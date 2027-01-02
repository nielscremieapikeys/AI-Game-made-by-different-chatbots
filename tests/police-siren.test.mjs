import assert from 'node:assert/strict';
import test from 'node:test';
import { Group } from 'three';
import { addPoliceLightbar, setPoliceLightbar } from '../src/game/vehicles/cybercabModel.js';
import { SOUND_URLS } from '../src/game/audio/sounds.js';

test('police lightbar alternates red and blue and fully dims when disabled', () => {
  const root = new Group();
  const bar = addPoliceLightbar(root, 1.5);

  setPoliceLightbar(bar, true, 0);
  assert.ok(bar.userData.redMaterial.emissiveIntensity > 5);
  assert.ok(bar.userData.blueMaterial.emissiveIntensity < 0.1);

  setPoliceLightbar(bar, true, 0.3);
  assert.ok(bar.userData.blueMaterial.emissiveIntensity > 5);
  assert.ok(bar.userData.redMaterial.emissiveIntensity < 0.1);

  setPoliceLightbar(bar, false, 0.6);
  assert.ok(bar.userData.redMaterial.emissiveIntensity < 0.1);
  assert.ok(bar.userData.blueMaterial.emissiveIntensity < 0.1);
  assert.equal(root.children.length, 1);
});

test('both police siren loops map to the supplied source OGG assets', () => {
  assert.equal(SOUND_URLS.sirenWail, './assets/cybercab/audio/police_siren_wail_loop.ogg');
  assert.equal(SOUND_URLS.sirenYelp, './assets/cybercab/audio/police_siren_yelp_loop.ogg');
});
