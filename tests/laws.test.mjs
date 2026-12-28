import test from 'node:test';
import assert from 'node:assert/strict';
import { LAWS } from '../js/core/content.js';
import * as SIM from '../js/sim/index.js';

const run = (w, seconds) => {
  for (let i = 0; i < seconds * 60; i++) SIM.step(w, {}, 1 / 60);
  return w;
};

test('each Rage level adds something to the one before, for ever', () => {
  const sum = laws => Object.values(laws || {}).reduce((a, b) => a + b, 0);
  for (let level = 1; level < 80; level++) {
    assert.equal(sum(SIM.rageLaws(level)), level, `level ${level}`);
    assert.ok(LAWS[SIM.rageRule(level)]);
  }
  assert.equal(new Set(Array.from({ length: SIM.RAGE_RULES }, (_, i) => SIM.rageRule(i + 1))).size, SIM.RAGE_RULES);
});

test('unknown rules are dropped, and a match without rules has none', () => {
  assert.equal(SIM.cleanLaws({ nope: 1, storm: 0, lava: -2, power: 'x' }), null);
  assert.deepEqual(SIM.cleanLaws({ boom: 9, nope: 1 }), { boom: 1 });
  assert.equal('laws' in SIM.create({ seed: 1, map: 3 }), false);
  assert.deepEqual(SIM.create({ seed: 1, map: 3, laws: null }), SIM.create({ seed: 1, map: 3 }));
});

test('every map can be built and played to the end with all the rules', () => {
  for (const [i, map] of SIM.BY_SIZE.entries()) {
    const w = SIM.create({ seed: 5 + i, map, skill: 3, laws: SIM.rageLaws(10 + i * 9) });
    assert.ok(w.mages.length <= 120 && w.mages.length > SIM.ARENA[map].mages);
    assert.ok(w.areas.some(a => a.t === 'lava'));
    while (!w.over && w.t < 300) {
      SIM.step(w, {}, 1 / 30);
      w.ev.length = 0;
    }
    assert.ok(w.over, SIM.ARENA[map].name);
  }
});

test('new lava never closes anybody in and never covers a shrine', () => {
  for (const map of SIM.BY_SIZE)
    for (let seed = 1; seed < 8; seed++) {
      const w = SIM.create({ seed, map, laws: { lava: 2 } });
      for (const s of w.shrines) assert.ok(w.areas.every(a => a.t !== 'lava' || Math.hypot(a.x - s.x, a.z - s.z) > a.r + 2));
      // From every mage the way to the center goes on until it arrives
      for (const m of w.mages) {
        let { x, z } = m;
        for (let i = 0; i < 900 && Math.hypot(x, z) > 3; i++) {
          const d = SIM.inward(w, x, z);
          x += d.x * 0.5;
          z += d.z * 0.5;
        }
        assert.ok(Math.hypot(x, z) <= 3, `map ${map}, seed ${seed}, mage ${m.id}`);
      }
    }
});

test('the rules do what they say', () => {
  const make = laws => SIM.create({ seed: 9, map: 3, humans: ['F', 'E'], laws }),
    [plain, frail, ready] = [make(null), make({ frail: 1 }), make({ ready: 1 })];
  assert.ok(frail.mages.every(m => m.max < 300 && m.hp === m.max));
  assert.ok(ready.mages.every(m => m.picks.length === 3));
  assert.equal(ready.mages[0].picks[0], 'F', 'the element you chose stays first');
  assert.ok(make({ hearts: 1 }).hearts.length < plain.hearts.length);
  assert.ok(make({ feast: 1 }).gems.length > plain.gems.length * 1.5);
  assert.ok(run(make({ storm: 2 }), 60).ring < run(make(null), 60).ring);
});

test('a fallen mage explodes and hurts who is near, not who is far', () => {
  const w = SIM.create({ seed: 9, map: 3, humans: ['F', 'E', 'W'], laws: { boom: 1 } });
  w.mages.length = 3;
  for (const k of ['rocks', 'areas', 'walls', 'pads', 'gems', 'hearts', 'shrines']) w[k] = [];
  w.mages.forEach((m, i) => Object.assign(m, { x: [0, 2, 12][i], z: 0, sh: 0, last: 0, pet: '' }));
  SIM.fall(w, w.mages[0], -1);
  run(w, 1);
  assert.ok(w.mages[1].hp < 300);
  assert.equal(w.mages[2].hp, 300);
});
