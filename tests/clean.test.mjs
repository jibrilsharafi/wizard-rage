import test from 'node:test';
import assert from 'node:assert/strict';
import { cleanId, cleanInput, fromGuest } from '../js/net/clean.js';
import { queueEvents, hostInputs } from '../js/net/host.js';
import { setNet, setWorld } from '../js/core/state.js';
import * as SIM from '../js/sim/index.js';

test('strange values from a guest become harmless', () => {
  const evil = JSON.parse('{"nm":{"toString":1},"el":"FW","cc":["IT"],"pet":"dragon","i":[1,1e999],"r":"h","g":{}}');
  assert.deepEqual(fromGuest(evil), { nm: 'Mage', el: 'F', cc: '', pet: '', i: [1, 0, -100, -100, 0, 0, -1, 0, 0, 0, -1, 0, 0] });
  assert.ok(fromGuest({ nm: 'a'.repeat(1e6) }).nm.length <= 12);
  assert.deepEqual(fromGuest(null), {});
  assert.equal(cleanInput('hello'), null);
});

test('the number of a device is sixteen signs or nothing', () => {
  assert.equal(cleanId('00aa11bb22cc33dd'), '00aa11bb22cc33dd');
  for (const bad of ['', '00AA11BB22CC33DD', '<b>11bb22cc33dd', ['00aa11bb22cc33dd'], 7, null, '00aa11bb22cc33dd\n']) assert.equal(cleanId(bad), '');
  assert.deepEqual(fromGuest({ me: '__proto__' }), { me: '' });
});

test('a guest cannot stop the match of the host', () => {
  const w = SIM.create({ seed: 3, map: 3, humans: ['F', 'W'] });
  for (const bad of [
    [7, 1, 1e999, -1e999, 1, 1, 1e999, 1e999, 30000, 1, 1e9, 0.5],
    [7, -5, 'x', {}, [], 'a', null, null, -1e9, 0, -7, 'word'],
  ]) {
    setWorld(w);
    setNet({
      gid: 7, ids: ['host', 'g1'], ack: {}, gone: {}, lines: [], look: {}, eyes: {}, said: {}, saidAt: {}, sq: 0, rocks: [...w.rocks],
      rm: { peers: () => [{ peer: 'g1', presence: fromGuest(JSON.parse(JSON.stringify({ i: bad }).replaceAll('null', '1e999'))) }] },
    });
    for (let i = 0; i < 60; i++) {
      const o = hostInputs({ x: 0, z: 0 });
      SIM.step(w, o, 1 / 60);
      queueEvents();
      w.ev.length = 0;
    }
    assert.ok(Number.isFinite(w.mages[1].x) && Number.isFinite(w.mages[1].z));
  }
});

test('a duel told by a stranger is checked too', async () => {
  const { cleanDuel } = await import('../js/net/clean.js');
  assert.equal(cleanDuel({ phase: 'cheat' }), null);
  assert.equal(cleanDuel({ phase: 'show', hands: ['FWEF', '<b>'] }), null);
  const d = cleanDuel({ id: 5, phase: 'pick', round: 99, wins: [7, -1], used: [['FFFF', 4], 'x'], left: 1e9 });
  assert.deepEqual([d.round, d.wins, d.used, d.left], [3, [2, 0], [['FFFF'], []], 30]);
  assert.deepEqual(fromGuest({ hand: [5, 1, 'FWEF'], again: 5 }), { hand: [5, 1, 'FWEF'], again: 5 });
  assert.equal(fromGuest({ hand: [5, 1, 'XXXX'] }).hand, null);
});

test('a look or a team from outside is always one that exists', async () => {
  const { cleanSelf, cleanTeam } = await import('../js/net/clean.js');
  assert.deepEqual(cleanSelf([1, 3, 2]), { body: 1, grave: 3, words: 2 });
  assert.deepEqual(cleanSelf([7, -1, 'x']), { body: 0, grave: 0, words: 0 });
  assert.deepEqual(cleanSelf('no'), { body: 0, grave: 0, words: 0 });
  assert.deepEqual([1, 0, 15, 16, -1, '1', null].map(cleanTeam), [1, 0, 15, -1, -1, -1, -1]);
});
