import assert from 'node:assert/strict';
import test from 'node:test';
import { status } from '../js/sim/combat.js';
import * as SIM from '../js/sim/index.js';

const STILL = { x: 0, z: 0, pick: 0 },
  UNTOUCHED = { hp: 300, sh: 0, kx: 0, kz: 0, vx: 0, vz: 0, burn: 0, wild: 0, slow: 0, stun: 0, frz: 0, cold: 0, imm: 0, by: -1 };

/** People on empty ground, one for each of the places given: [team, x, z]. They cannot fall. */
function scene(places, more = {}) {
  const teams = places.map(p => p[0]),
    w = SIM.create({ seed: 3, map: 3, humans: teams.map(() => 'F'), teams, ...more });
  w.mages = w.mages.slice(0, places.length);
  Object.assign(w, { rocks: [], areas: [], walls: [], pads: [], shrines: [], gems: [], hearts: [] });
  places.forEach(([, x, z], i) => Object.assign(w.mages[i], { x, z, fx: 1, fz: 0, cd: 0 }));
  return w;
}

test('only people who can come back can spend a choice while down', () => {
  for (const size of [0, 2]) {
    const w = scene([[0, 0, 0], [0, 10, 0], [1, 20, 0], [1, 23, 0]], { size }),
      [m, friend] = w.mages;
    m.lvl = friend.lvl = 3;
    SIM.fall(w, m, -1);
    SIM.step(w, {}, 1 / 60);
    assert.ok(m.offer);
    SIM.step(w, { 0: STILL }, 1 / 60);
    assert.equal(m.n, 1);
    assert.equal(m.alive, false);
    friend.bot = true;
    SIM.fall(w, friend, -1);
    SIM.step(w, { 0: STILL }, 1 / 60);
    assert.equal(friend.n, 0);
    assert.equal(m.n, size ? 1 : 2);
    assert.equal(SIM.waitingToReturn(w, m), !size);
  }
});

const run = (w, seconds, inputs = {}, each = () => {}) => {
  const all = Object.fromEntries(w.mages.map(m => [m.id, inputs[m.id] || STILL]));
  for (let i = 0; i < seconds * 60; i++) {
    SIM.step(w, i ? Object.fromEntries(w.mages.map(m => [m.id, STILL])) : all, 1 / 60);
    each(w.ev);
    w.ev.length = 0;
  }
};
const assertUntouched = (m, x, z, about) => {
  for (const [k, v] of Object.entries({ ...UNTOUCHED, x, z })) assert.equal(m[k], v, `${about}: ${k}`);
};
const EVERY = [...'FWE'].flatMap(a => [...'FWE'].flatMap(b => [...'FWE'].map(c => a + b + c)));

test('no spell touches who is on the same team, and it flies through them', () => {
  for (const picks of EVERY) {
    const w = scene([[0, 0, 0], [0, 5, 0], [1, 6.5, 0]], { pets: ['', 'golem', ''] }),
      [a, friend, enemy] = w.mages;
    a.picks = picks;
    Object.assign(friend, { fx: -1 });
    Object.assign(enemy, { hp: 1e5, max: 1e5 });
    run(w, 6, { 0: { x: 1, z: 0, fire: true } });
    assertUntouched(friend, 5, 0, picks);
    assert.equal(friend.wait, 0, `${picks}: the golem of a friend stays asleep`);
    assert.ok(enemy.hp < 1e5 - 40, `${picks}: the enemy behind is hit`);
  }
});

test('no ultimate touches who is on the same team', () => {
  for (const picks of Object.keys(SIM.ULT)) {
    let hurt = 0;
    for (const seed of [1, 2, 3]) {
      const w = scene([[0, 0, 0], [0, 5, 0.5], [0, 1, 1], [1, 6, 0], [1, -2, 1], [1, 9, 0]], { seed });
      w.mages[0].picks = picks;
      for (const m of w.mages.slice(3)) Object.assign(m, { hp: 1e5, max: 1e5 });
      run(w, 6, { 0: { x: 1, z: 0, ult: true } });
      assertUntouched(w.mages[1], 5, 0.5, picks);
      assertUntouched(w.mages[2], 1, 1, picks);
      hurt += w.mages.slice(3).filter(m => m.hp < 1e5).length;
    }
    assert.ok(hurt > 3, `${picks}: the enemies are hit`);
  }
});

test('friends do not use up a wave: it still hits three enemies', () => {
  const w = scene([[0, 0, 0], [0, 3, 0], [0, 4, 0.4], [0, 5, -0.4], [1, 6, 0], [1, 7.5, 0], [1, 9, 0]]),
    hit = [];
  w.mages[0].picks = 'W';
  run(w, 2, { 0: { x: 1, z: 0, fire: true } }, ev => hit.push(...ev.filter(e => e.t === 'dmg').map(e => e.id)));
  assert.deepEqual([...new Set(hit)], [4, 5, 6]);
});

test('wildfire jumps to the other enemies of who cast it, never to the team', () => {
  const w = scene([[0, -20, 0], [0, 1, 0], [1, 0, 0], [1, 0, 2]]),
    [caster, friend, burning, next] = w.mages;
  status(w, burning, 'F', caster.id, true);
  run(w, 2);
  assertUntouched(friend, 1, 0, 'wildfire');
  assert.ok(next.hp < 300 && next.by === caster.id);
  // Nobody cast it: no team to spare, and nothing breaks
  Object.assign(burning, { burn: 2, wild: 2, by: -1 });
  run(w, 1);
});

test('an exploding crystal hurts enemies, half as much who set it off, and none of the friends', () => {
  const w = scene([[0, 0, 0], [0, 4, 2], [1, 4, -2]]),
    [caster, friend, enemy] = w.mages;
  w.rocks = [{ id: 900, x: 4, z: 0, r: 0.8, k: 2, b: 'F', hp: 1 }];
  Object.assign(caster, { picks: 'E', x: 1.5 });
  const crystal = [];
  run(w, 1.5, { 0: { x: 1, z: 0, fire: true } }, ev => crystal.push(...ev.filter(e => e.t === 'dmg')));
  assertUntouched(friend, 4, 2, 'crystal');
  assert.ok(caster.hp < 300 && caster.hp > enemy.hp);
  assert.ok(crystal.every(e => e.id !== friend.id));
});

test('aim, elf and owl see only the enemies', () => {
  const w = scene([[0, 0, 0], [0, 5, 0.6], [1, 7, -0.8]], { pets: ['elf', '', ''] }),
    [a, friend, enemy] = w.mages;
  assert.equal(SIM.nearestFoe(w, a), enemy);
  assert.ok(SIM.aim(w, a, 'keys')[1] < 0, 'toward the enemy');
  run(w, 3);
  assertUntouched(friend, 5, 0.6, 'elf');
  assert.ok(enemy.hp < 300);
  enemy.alive = false;
  assert.equal(SIM.nearestFoe(w, a), null);
  assert.deepEqual(SIM.aim(w, a, 'keys'), [1, 0]);
});

test('a shrine is for the team that is alone on it, and everyone on it gets the reward', () => {
  const start = places => {
    const w = scene(places);
    w.shrines = [{ x: 0, z: 0, p: 0, by: -1, cool: 0 }];
    for (const m of w.mages) m.hp = 100;
    return w;
  };
  let w = start([[0, 1, 0], [0, -1, 0], [0, 20, 0], [1, 25, 0]]);
  const told = [];
  run(w, 3.2, {}, ev => told.push(...ev.filter(e => e.t === 'shrine').map(e => e.id)));
  assert.deepEqual(told, [0, 1]);
  assert.deepEqual(w.mages.map(m => m.hp), [190, 190, 100, 100]); // 60 from the shrine and 15 for each of two levels
  assert.ok(w.shrines[0].cool > 0);

  w = start([[0, 1, 0], [0, -1, 0], [1, 0, 1]]);
  run(w, 4);
  assert.equal(w.shrines[0].p, 0, 'not while an enemy is on it');

  // One takes over from the other: the work already done stays
  w = start([[0, 20, 0], [0, 1, 0], [1, 25, 0]]);
  run(w, 2);
  w.mages[0].x = -1;
  run(w, 0.5);
  w.mages[1].x = 20;
  run(w, 0.7);
  assert.ok(w.shrines[0].cool > 0);
  // Not for the other team
  w = start([[0, 1, 0], [1, 25, 0]]);
  run(w, 2);
  Object.assign(w.mages[0], { x: 20 });
  Object.assign(w.mages[1], { x: 1 });
  run(w, 1.5);
  assert.equal(w.shrines[0].cool, 0);
});

test('the match ends with one team standing, the whole team wins, and that never changes', () => {
  const w = scene([[1, 0, 0], [0, 5, 0], [1, 10, 0], [0, 15, 0], [1, 20, 0]]),
    [a, b, c, d, e] = w.mages;
  w.t = SIM.TUNE.two.until;
  SIM.fall(w, a, -1);
  assert.equal(a.place, 0, 'a team that still fights has no place yet');
  assert.ok(a.down);
  SIM.fall(w, b, a.id);
  run(w, 0.1);
  assert.ok(!w.over);
  SIM.fall(w, d, c.id);
  assert.deepEqual([b.place, d.place, b.down], [2, 2, false], 'the whole team is out');
  run(w, 0.1);
  assert.ok(w.over);
  assert.equal(SIM.winningTeam(w), 1);
  assert.deepEqual(w.mages.map(m => m.place), [1, 2, 1, 2, 1]);
  // The storm goes on after the end
  Object.assign(c, { x: 43, hp: 1 });
  w.t = 300;
  run(w, 2);
  SIM.fall(w, e, -2);
  assert.ok(!c.alive && !e.alive);
  assert.equal(SIM.winningTeam(w), 1);
  assert.deepEqual(w.mages.map(m => m.place), [1, 2, 1, 2, 1]);
});

test('with nobody left both teams lose', () => {
  const w = scene([[0, 0, 0], [1, 5, 0]]);
  w.t = SIM.TUNE.two.until;
  for (const m of w.mages) SIM.fall(w, m, -1);
  run(w, 0.1);
  assert.ok(w.over);
  assert.equal(SIM.winningTeam(w), -1);
  assert.deepEqual(w.mages.map(m => m.place), [2, 2]);
});

test('until the last stand who falls comes back alone, healthy, near friends and away from enemies', () => {
  const w = scene([[0, -20, 0], [0, -10, 0], [1, 20, 0], [1, 18, 0]]),
    [a, friend, enemy] = w.mages,
    told = [];
  Object.assign(a, { sh: 0, burn: 2, lvl: 6, picks: 'FWEF' });
  SIM.fall(w, a, enemy.id);
  assert.ok(a.down && a.place === 0);
  run(w, SIM.TUNE.two.back - 0.2);
  assert.ok(!a.alive);
  run(w, 0.4, {}, ev => told.push(...ev.filter(e => e.t === 'return').map(e => e.id)));
  assert.deepEqual(told, [a.id]);
  assert.ok(a.alive && !a.down && a.hp === a.max && !a.burn);
  assert.deepEqual([a.lvl, a.picks], [6, 'FWEF'], 'it keeps what it has learned');
  const far = m => Math.hypot(m.x - a.x, m.z - a.z);
  assert.ok(far(enemy) > far(friend));
});

test('a team is not out while somebody is about to come back', () => {
  const w = scene([[0, 0, 0], [1, 5, 0]]),
    [a, b] = w.mages;
  SIM.fall(w, a, b.id);
  run(w, 1);
  assert.ok(!w.over && a.place === 0);
  SIM.fall(w, b, a.id);
  run(w, 1);
  assert.ok(!w.over, 'also when both are on the ground');
  run(w, SIM.TUNE.two.back);
  assert.ok(a.alive && b.alive && !w.over);
});

test('in the last stand only a friend brings you back, in one second at every fall', () => {
  const w = scene([[0, 0, 0], [0, 10, 0], [1, 0, 14]]),
    [a, friend] = w.mages;
  w.t = SIM.TUNE.two.until - 1;
  assert.equal(Math.round(SIM.untilStand(w)), 1);
  run(w, 1.1);
  assert.equal(SIM.untilStand(w), 0);
  for (let i = 0; i < 3; i++) {
    Object.assign(friend, { x: a.x + 10, z: a.z });
    SIM.fall(w, a, 2);
    run(w, SIM.TUNE.two.back + 1);
    assert.ok(!a.alive && a.down, 'nobody came');
    Object.assign(friend, { x: a.x + 1, z: a.z });
    run(w, SIM.TUNE.two.time + 0.1);
    assert.ok(a.alive && a.hp < a.max / 2);
  }
});

test('who fell just before the last stand still comes back, who left the match does not', () => {
  const w = scene([[0, 0, 0], [0, 10, 0], [1, 30, 0], [1, 34, 0]]),
    [a, , b] = w.mages;
  w.t = SIM.TUNE.two.until - 1;
  SIM.fall(w, a, 2);
  SIM.fall(w, b, -2);
  run(w, SIM.TUNE.two.back + 0.2);
  assert.ok(a.alive);
  assert.ok(!b.alive && !b.down);
});

test('a faster storm brings the last stand sooner, and other matches have none', () => {
  const start = more => SIM.create({ seed: 3, map: 0, humans: ['F'], ...more });
  assert.equal(SIM.untilStand(start({ teams: [0] })), SIM.TUNE.two.until);
  const fast = SIM.untilStand(start({ teams: [0], laws: { storm: 6 } }));
  assert.ok(fast > 20 && fast < SIM.TUNE.two.until, `${fast}`);
  assert.equal(SIM.untilStand(start({})), 0);
  assert.equal(SIM.untilStand(start({ teams: [0], size: 4 })), 0);
});

test('in the last stand the storm takes who lies on the ground, so no group lives in it for ever', () => {
  const w = scene([[0, 34, 0], [0, 35, 0], [0, 34, 1], [0, 35, 1], [1, 0, 0]]);
  w.t = SIM.TUNE.two.until;
  for (const m of w.mages) Object.assign(m, { hp: 60 });
  Object.assign(w.mages[4], { hp: 300, picks: 'W' });
  run(w, 60);
  assert.ok(w.over);
  assert.equal(SIM.winningTeam(w), 1);
  assert.ok(w.mages.slice(0, 4).every(m => !m.falls || m.falls < 3));
});
