import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { CHANGES, isNewer, VERSION } from '../js/core/version.js';

const page = readFileSync(new URL('../index.html', import.meta.url), 'utf8');

test('the version is the same everywhere, and every version is newer than the one under it', () => {
  assert.equal(JSON.parse(readFileSync(new URL('../package.json', import.meta.url))).version, VERSION);
  for (let i = 1; i < CHANGES.length; i++) assert.ok(isNewer(CHANGES[i - 1].version, CHANGES[i].version));
  for (const { version, notes = [], fixes = [] } of CHANGES) {
    const all = [...notes, ...fixes];
    assert.ok(all.length && all.length <= 6, version);
    for (const n of all) assert.ok(Array.isArray(n) && page.includes(`<symbol id="${n[0]}"`), `${version}: every note has an icon`);
  }
});
test('versions compare as numbers', () => {
  assert.equal(isNewer('1.10.0', '1.9.3'), true);
  assert.equal(isNewer('1.0.1', '1.0.0'), true);
  assert.equal(isNewer('1.0.0', '1.0.0'), false);
  assert.equal(isNewer('1.9.9', '2.0.0'), false);
  assert.equal(isNewer('<b>', '1.0.0'), false);
});
