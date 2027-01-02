import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import test from 'node:test';
import { SOUND_URLS } from '../src/game/audio/sounds.js';

const EXPECTED_AUDIO = [
  'hum', 'whine', 'regen', 'tire', 'wind', 'brake', 'drift',
  'engage', 'disengage', 'pickup', 'dropoff', 'glass', 'crash', 'knock',
  'thumpHeavy', 'thumpLight', 'passSports', 'passSuv', 'passVan',
  'cruise', 'pursuit', 'downpour', 'drizzle', 'thunder', 'rumble', 'lounge', 'sirenWail', 'sirenYelp',
];

test('shared gameplay audio maps to real Cybercab audio files', () => {
  for (const key of EXPECTED_AUDIO) {
    const source = SOUND_URLS[key];
    assert.ok(source, `missing audio mapping: ${key}`);
    assert.ok(source.startsWith('./assets/cybercab/audio/'), `${key} should use Cybercab source audio`);
    const file = new URL(`../public/${source.replace(/^\.\//, '')}`, import.meta.url);
    assert.ok(existsSync(fileURLToPath(file)), `audio file does not exist: ${source}`);
  }
});
