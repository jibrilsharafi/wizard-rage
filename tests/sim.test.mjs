import test from 'node:test';
import assert from 'node:assert/strict';
import * as SIM from '../js/sim/index.js';
import { runMatch } from '../js/lab/runner.js';

for (const map of SIM.BY_SIZE)
  test(`map ${map}: a match ends with one winner and valid places`, () => {
    const r = runMatch({ seed: 11 + map, map });
    assert.equal(r.mages.length, SIM.ARENA[map].mages);
    assert.ok(r.winner >= 0);
    assert.equal(r.mages[r.winner].place, 1);
    assert.deepEqual(
      r.mages.map(m => m.place).sort((a, b) => a - b),
      Array.from({ length: SIM.ARENA[map].mages }, (_, i) => i + 1),
    );
    assert.ok(r.mages.every(m => m.picks === m.goal.slice(0, m.picks.length)));
  });

test('the same seed gives the same match, and changed numbers do not leak into the next one', () => {
  const job = { seed: 5, map: 1 },
    first = runMatch(job),
    changed = runMatch({ ...job, tuning: { 'dmg.hit.F': 40 } });
  assert.notDeepEqual(changed, first);
  assert.deepEqual(runMatch(job), first);
});

test('unknown or broken tuning values are refused', () => {
  assert.throws(() => SIM.applyTuning({ 'form.F.nope': 1 }));
  assert.throws(() => SIM.applyTuning({ power: NaN }));
  SIM.applyTuning();
});

test('the factor of a spell does not touch the ultimate', () => {
  const cast = picks => {
    const w = SIM.createDuel({ seed: 3, hands: [picks, 'FFFF'], humans: 2 });
    Object.assign(w, { rocks: [], areas: [] });
    Object.assign(w.mages[0], { x: 0, z: 0, fx: 1, fz: 0, ucd: 0, cd: 9 });
    Object.assign(w.mages[1], { x: 40, z: 0 });
    SIM.step(w, { 0: { x: 0, z: 0, ult: true } }, 1 / 60);
    const o = w.zones.find(o => o.t === 'v');
    return { real: o.dmg * SIM.spellDamage(picks), pull: o.pull };
  };
  const a = cast('EWFW'),
    b = cast('FWEW');
  assert.notEqual(SIM.spellDamage('EWFW'), SIM.spellDamage('FWEW'));
  assert.ok(Math.abs(a.real - b.real) < 1e-9, `${a.real} ${b.real}`);
  assert.ok(a.pull > 1, 'the Typhoon drags harder than a vortex');
});

test('every spell and ultimate can be cast', () => {
  for (const picks of [...Object.keys(SIM.NAMES), ...Object.keys(SIM.ULT)]) {
    const w = SIM.create({ seed: 1, player: 'F', practice: true }),
      seen = new Set();
    w.mages[0].picks = picks;
    for (let i = 0; i < 300; i++) {
      SIM.step(w, { 0: { x: Math.cos(i / 40), z: Math.sin(i / 40), fire: true, ult: i > 60 } }, 1 / 60);
      w.ev.forEach(e => seen.add(e.t));
      w.ev.length = 0;
    }
    assert.ok(seen.has('cast'), picks);
    assert.equal(seen.has('ult'), picks.length === 4, picks);
  }
});

test('three equal elements hit harder, a mix does not', () => {
  assert.equal(SIM.pure('FFW'), 1);
  assert.equal(SIM.pure('FF'), 1);
  for (const e of 'FWE') {
    assert.ok(SIM.pure(e.repeat(3)) > 1);
    assert.equal(SIM.pure(e.repeat(3) + 'W'), SIM.pure(e.repeat(3)), 'the ultimate keeps it');
  }
});
