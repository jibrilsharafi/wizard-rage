import assert from 'node:assert/strict';
import test from 'node:test';
import { ghost, memoryOf, noticeShot, remember } from '../js/sim/brain-memory.js';
import { ultHits } from '../js/sim/brain-fight.js';
import { measure } from '../tools/bots.mjs';
import * as SIM from '../js/sim/index.js';

/** Two mages on the empty ring of the duels, with one bush. */
const scene = () => {
  const w = SIM.createDuel({ seed: 1, hands: ['FWEF', 'EEWW'], humans: 0, skill: 3 }),
    [a, b] = w.mages;
  Object.assign(w, { rocks: [], areas: [{ t: 'bush', x: 10, z: 0, r: 2.5 }], t: 20 });
  Object.assign(a, { x: 0, z: 0 });
  Object.assign(b, { x: 8, z: 0, vx: 4, vz: 0 });
  return { w, a, b };
};

test('an enemy that enters a bush is remembered there, and only as long as the skill allows', () => {
  for (const k of [0.2, 1]) {
    const { w, a, b } = scene();
    a.ai.k = k;
    remember(w, a, b);
    Object.assign(b, { x: 10, hid: true });
    w.t += 1;
    const g = ghost(w, a);
    assert.ok(g.bush && Math.hypot(g.x - 10, g.z) < 1.5);
    b.x = -20; // it left unseen: the memory must not know
    assert.equal(ghost(w, a).x, g.x);
    w.t += memoryOf(k);
    assert.equal(ghost(w, a), null);
  }
  assert.ok(memoryOf(1) > memoryOf(0.2) * 2);
});

test('a bush where nobody was found is forgotten', () => {
  const { w, a, b } = scene();
  remember(w, a, b);
  Object.assign(b, { x: -15, hid: true });
  w.t += 4;
  a.x = 9.5;
  assert.equal(ghost(w, a), null);
});

test('a shot from a hidden mage tells where it came from', () => {
  const { w, a, b } = scene();
  Object.assign(b, { hid: true });
  noticeShot(w, a, { own: b.id, x: 5, z: 0, vx: -12, vz: 0, sp: 12, range: 12, left: 9 });
  const g = ghost(w, a);
  assert.equal(g.id, b.id);
  assert.ok(g.x > 7);
});

test('each ultimate is counted where it lands', () => {
  const { a, b } = scene();
  b.vx = 0;
  const hits = (picks, x) => ultHits({ ...a, picks }, [{ o: { ...b, x } }], 1, 0);
  assert.equal(hits('FEEE', 12), 1); // a line ahead
  assert.equal(hits('FEEE', -12), 0);
  assert.equal(hits('WWWW', -7), 1); // all around
  assert.equal(hits('WWWW', 14), 0);
  for (const picks of Object.keys(SIM.ULT)) assert.equal(hits(picks, 5), 1, picks);
});

test('what a bot thinks is plain data, and the same seed plays the same match', () => {
  const play = () => {
    const w = SIM.create({ seed: 9, map: 3, skill: 3 });
    for (let i = 0; i < 60 * 40; i++) {
      SIM.step(w, {}, 1 / 60);
      w.ev.length = 0;
    }
    return w;
  };
  const w = play();
  assert.deepEqual(play(), w);
  assert.deepEqual(JSON.parse(JSON.stringify(w.mages.map(m => m.ai))), w.mages.map(m => m.ai));
});

test('every difficulty beats the one before it', async () => {
  for (const s of await measure('steps', { n: 60 })) assert.ok(s.win > 0.65 && s.win < 0.98, `${s.name}: ${s.win}`);
});

test('Master finds who hides in a bush, and Easy can still be beaten by walking straight in', async () => {
  const r = await measure('play', { n: 60 }),
    of = (habit, k) => r.find(x => x.habit === habit && x.k === k).win;
  assert.ok(of('hider', 1) > 0.85);
  assert.ok(of('rusher', 0.2) < 0.25);
  assert.ok(of('rusher', 1) > 0.55);
});
