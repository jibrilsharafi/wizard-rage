import assert from 'node:assert/strict';
import { test } from 'node:test';
import { decisions, index } from '../tools/decisions.mjs';

test('the index of the decisions is up to date, run npm run decisions', async () => {
  const { now, next } = await index();
  assert.equal(now, next);
});

test('every decision says what, why and when, under a title of its own', async () => {
  const all = (await decisions()).flatMap(f => f.list.map(d => ({ ...d, file: f.file })));
  assert.equal(new Set(all.map(d => d.title)).size, all.length);
  for (const d of all)
    for (const part of ['Decided', 'Why', 'When'])
      assert.match(d.text, new RegExp(`^- ${part}: \\S`, 'm'), `${d.file}, "${d.title}" has no ${part}`);
});
