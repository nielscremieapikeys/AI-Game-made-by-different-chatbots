import assert from 'node:assert/strict';
import test from 'node:test';
import { execFileSync } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const extractor = resolve(root, 'tools/extract-cybercab-world.mjs');

test('static world extractor reads JSON.parse string datasets without executing bundle code', () => {
  const temp = mkdtempSync(join(tmpdir(), 'cybercab-extractor-'));
  const bundle = join(temp, 'fixture.js');
  const output = join(temp, 'out');
  const fixture = [
    "const Vm = { layout: 'fixture' };",
    "const eb = [{ id: 'stop_fixture' }];",
    "const rb = [{ id: 'socket_fixture' }];",
    "const ib = [{ id: 'connector_fixture' }];",
    "const sb = 'RHT';",
    "const ab = [{ id: 'pole_fixture' }];",
    "const ob = JSON.parse('[{\\\"id\\\":\\\"curb_fixture\\\"},{\\\"id\\\":\\\"curb_fixture_2\\\"}]');",
    "throw new Error('The extractor must never execute the source bundle');",
  ].join('\\n');

  try {
    writeFileSync(bundle, fixture, 'utf8');
    execFileSync(process.execPath, [
      extractor,
      '--bundle', bundle,
      '--out', output,
    ], {
      cwd: root,
      encoding: 'utf8',
      stdio: 'pipe',
    });

    const zones = JSON.parse(readFileSync(join(output, 'curb-pickup-zones.json'), 'utf8'));
    const manifest = JSON.parse(readFileSync(join(output, 'manifest.json'), 'utf8'));
    assert.deepEqual(zones, [
      { id: 'curb_fixture' },
      { id: 'curb_fixture_2' },
    ]);
    assert.equal(manifest.datasets.length, 7);
    assert.deepEqual(
      manifest.datasets.find((dataset) => dataset.variable === 'ob'),
      {
        variable: 'ob',
        file: 'curb-pickup-zones.json',
        description: 'Source curb pickup/drop-off zones with curb and sidewalk polylines.',
        recordsOrKeys: 2,
        sourceLine: 7,
      },
    );
  } finally {
    rmSync(temp, { recursive: true, force: true });
  }
});
