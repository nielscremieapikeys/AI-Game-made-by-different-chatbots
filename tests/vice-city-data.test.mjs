import assert from 'node:assert/strict';
import test from 'node:test';
import { readFileSync } from 'node:fs';

const source = JSON.parse(readFileSync(new URL('../public/assets/cybercab/vice.json', import.meta.url), 'utf8'));

test('Vice Coast retains the complete source-world placement datasets', () => {
  assert.equal(source.buildings.length, 382);
  assert.equal(source.palms.length, 1702);
  assert.equal(source.lamps.length, 1232);
  assert.equal(source.furniture.length, 928);
});

test('source buildings preserve dimensions, colour palette and archetypes', () => {
  for (const [x, z, rotation, width, depth, height, stucco, trim, neon, archetype] of source.buildings) {
    assert.ok([x, z, rotation, width, depth, height].every(Number.isFinite));
    assert.ok(width > 0 && depth > 0 && height > 0);
    for (const colour of [stucco, trim, neon]) assert.match(colour, /^#[0-9a-f]{6}$/i);
    assert.ok(['boutique_hotel', 'neon_club', 'parking_garage', 'deco_midrise', 'deco_lowrise', 'supercharger_lounge', 'marina_clubhouse', 'corner_landmark', 'neon_diner', 'tropical_deco', 'streamline_moderne', 'rooftop_lounge'].includes(archetype));
  }
});

test('source palms and street lamps retain finite placement transforms', () => {
  assert.ok(source.palms.every(([x, z, height, rotation, kind]) =>
    [x, z, height, rotation].every(Number.isFinite) && height > 0 && typeof kind === 'string'));
  assert.ok(source.lamps.every(([x, z, rotation]) => [x, z, rotation].every(Number.isFinite)));
});

test('source street furniture retains recognised types and valid positions', () => {
  const types = new Set(['bench', 'terrace_chair', 'terrace_table', 'terrace_umbrella', 'terrace_partition']);
  assert.ok(source.furniture.every(([kind, x, z, rotation, colour]) =>
    types.has(kind) && [x, z, rotation].every(Number.isFinite) && /^#[0-9a-f]{6}$/i.test(colour)));
});

test('source palm species are preserved as explicit renderer variants', () => {
  const species = source.palms.reduce((counts, row) => {
    const kind = row[4];
    counts[kind] = (counts[kind] ?? 0) + 1;
    return counts;
  }, {});
  assert.deepEqual(species, {
    royal_palm: 891,
    coconut_palm: 803,
    fan_palm: 8,
  });
});
