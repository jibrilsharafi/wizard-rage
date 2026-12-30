import assert from 'node:assert/strict';
import test from 'node:test';
import { hitWall, inside, toward } from '../js/sim/arena.js';
import { status } from '../js/sim/combat.js';
import * as SIM from '../js/sim/index.js';

const STILL = { x: 0, z: 0, pick: 0 },
  gap = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);

/** People on empty ground, one for each of the places given: [team, x, z]. */
function scene(places, size = 4) {
  const w = SIM.create({ seed: 3, map: 3, humans: places.map(() => 'F'), teams: places.map(p => p[0]), size });
  w.mages = w.mages.slice(0, places.length);
  Object.assign(w, { rocks: [], areas: [], walls: [], pads: [], shrines: [], gems: [], hearts: [] });
  places.forEach(([, x, z], i) => Object.assign(w.mages[i], { x, z, fx: 1, fz: 0, cd: 9, sh: 0, shcd: 99 }));
  return w;
}
/** Plays with everybody standing still, and gives back all the events. */
function run(w, seconds) {
  const seen = [];
  for (let i = 0; i < Math.round(seconds * 60); i++) {
    SIM.step(w, Object.fromEntries(w.mages.map(m => [m.id, STILL])), 1 / 60);
    seen.push(...w.ev);
    w.ev = [];
  }
  return seen;
}

test('people sit where they ask, and with others when there is no room', () => {
  assert.deepEqual(SIM.seats([-1, -1, -1], 2), [0, 0, 1]);
  assert.deepEqual(SIM.seats([-1, 1, -1, 1, 1], 2), [0, 1, 0, 1, 2]);
  assert.deepEqual(SIM.seats([3, -1, 'x', 99], 4), [3, 0, 0, 0]);
  assert.deepEqual(SIM.seats([1, -1, 0, 7], 0), [1, 0, 0, 0], 'two teams');
  assert.equal(SIM.seats(Array(16).fill(-1), 2).at(-1), 7);
  assert.deepEqual([2, 4, 'two', 0, true, 3, '2', null].map(SIM.cleanSplit), [2, 4, 'two', 0, 0, 0, 0, 0]);
});

test('the lobby always shows the squads with people and one more with room', () => {
  assert.equal(SIM.choices([0], 6), 4);
  assert.equal(SIM.choices([0], 3), 3);
  assert.equal(SIM.choices([0, 3], 6), 5);
  assert.equal(SIM.choices([0, 4], 6), 6, 'also when the one before is empty');
  assert.equal(SIM.choices([0, 0, 1, 1, 2, 2, 3, 3, 4, 4, 5, 5], 6), 7, 'also when the map is full');
  assert.equal(SIM.choices([0, 0, 0, 0, 1, 1, 1, 1], 2), 3);
  assert.equal(SIM.choices([15], 50), 16);
});

test('squads are whole, start together on free ground and far from each other, the same on every device', () => {
  for (const map of SIM.BY_SIZE)
    for (const size of [2, 4])
      for (const seed of [1, 2, 3]) {
        const start = { seed, map, humans: [...'FWE'], teams: [2, -1, 2], size },
          w = SIM.create(start),
          of = team => w.mages.filter(m => m.team === team);
        assert.deepEqual(SIM.create({ ...start }), w);
        assert.equal(w.mages.length % size, 0);
        assert.ok(w.mages.length >= SIM.ARENA[map].mages);
        assert.deepEqual(w.mages.slice(0, 3).map(m => m.team), [2, 0, 2]);
        assert.equal(SIM.teamsIn(w), w.mages.length / size);
        const squads = Array.from({ length: SIM.teamsIn(w) }, (_, i) => of(i));
        for (const squad of squads) {
          assert.equal(squad.length, size);
          for (const m of squad) {
            assert.ok(gap(m, squad[0]) < 2.6);
            assert.ok(inside(w, m.x, m.z, 0.5) && !hitWall(w, m.x, m.z, 0.5));
          }
        }
        const apart = squads.flatMap((a, i) => squads.slice(i + 1).map(b => gap(a[0], b[0])));
        assert.ok(Math.min(...apart) > (map === 3 ? 12 : 6), `map ${map} size ${size}: ${Math.min(...apart)}`);
      }
});

test('a friend who stays close brings back a fallen mage, slower at each fall', () => {
  const w = scene([[0, 0, 0], [0, 1.5, 0], [1, 30, 0]]),
    [m, friend, enemy] = w.mages;
  Object.assign(m, { burn: 3, slow: 2, xp: 3 });
  SIM.fall(w, m, enemy.id);
  assert.deepEqual([m.down, m.place, m.alive], [true, 0, false]);
  w.gems = w.hearts = [];
  assert.ok(!run(w, 2.8).some(e => e.t === 'raise'));
  assert.ok(m.rise > 0.9);
  assert.deepEqual(run(w, 0.4).filter(e => e.t === 'raise').map(e => [e.id, e.by]), [[m.id, friend.id]]);
  assert.deepEqual([m.alive, m.down, m.place, m.burn, m.slow, m.xp], [true, false, 0, 0, 0, 3]);
  assert.equal(m.hp, Math.round(m.max * 0.4));
  SIM.fall(w, m, -1);
  run(w, 4.8);
  assert.ok(!m.alive);
  run(w, 0.4);
  assert.ok(m.alive);
  assert.equal(SIM.raiseTime(w, { falls: 3 }), 7);
});

test('no enemy may be there, and the work done fades when the friend walks away', () => {
  const w = scene([[0, 0, 0], [0, 1.5, 0], [1, -2, 0]]),
    [m, friend, enemy] = w.mages;
  SIM.fall(w, m, enemy.id);
  run(w, 4);
  assert.equal(m.rise, 0);
  enemy.x = -30;
  run(w, 2);
  const half = m.rise;
  assert.ok(half > 0.6);
  friend.x = 30;
  run(w, 1);
  assert.ok(m.rise < half && m.rise > 0);
  run(w, 5);
  assert.equal(m.rise, 0);
});

test('with the last mage standing the whole team is out, and its place is how many teams are left plus one', () => {
  const w = scene([[0, 0, 0], [0, 9, 0], [1, 30, 0], [2, 0, 30], [3, 0, -30]]),
    [a, b, c, d, e] = w.mages;
  SIM.fall(w, a, -1);
  SIM.fall(w, b, -1);
  assert.deepEqual([a.place, b.place, a.down, b.down], [4, 4, false, false]);
  b.alive = false;
  assert.ok(!run(w, 5).some(q => q.t === 'raise'));
  SIM.fall(w, c, -1);
  assert.equal(c.place, 3);
  SIM.fall(w, d, -1);
  run(w, 0.1);
  assert.deepEqual([w.over, SIM.winningTeam(w), e.place, d.place], [true, 3, 1, 2]);
});

test('who falls while the friends win gets the first place too, and who left does not wait for them', () => {
  const w = scene([[0, 0, 0], [0, 9, 0], [0, 12, 0], [1, 30, 0]]),
    [a, b, , enemy] = w.mages;
  SIM.fall(w, a, enemy.id);
  SIM.fall(w, b, -2);
  assert.deepEqual([a.down, b.down], [true, false]);
  SIM.fall(w, enemy, -1);
  run(w, 0.1);
  assert.deepEqual([w.over, a.place, a.down, b.place], [true, 1, false, 1]);
});

test('who falls in the lava lies on the nearest ground, where a friend can stand', () => {
  const w = scene([[0, 1, 0], [0, 20, 0], [1, -30, 0]]);
  w.areas = [{ t: 'lava', x: 0, z: 0, r: 6 }];
  SIM.fall(w, w.mages[0], -1);
  const d = gap(w.mages[0], { x: 0, z: 0 });
  assert.ok(d >= 7 && d < 9, `${d}`);
});

test('a second fall leaves no crystals and pays less', () => {
  const w = scene([[0, 0, 0], [0, 40, 0], [1, 5, 0]]),
    [m, , enemy] = w.mages;
  SIM.fall(w, m, enemy.id);
  const first = enemy.xp,
    left = w.gems.length;
  assert.ok(left > 0);
  Object.assign(m, { alive: true, down: false });
  SIM.fall(w, m, enemy.id);
  assert.equal(w.gems.length, left);
  assert.ok(enemy.xp - first <= Math.ceil(first / 2));
});

test('two friends make a stronger reaction, and both are paid for it', () => {
  // [who set fire, how many times the damage of the crack, told]
  const crack = (by, picks) => {
    const w = scene([[0, 0, 0], [0, 5, 0], [1, 10, 0], [2, 20, 0]]),
      [me, friend, enemy] = w.mages;
    Object.assign(me, { picks, hp: 100 });
    friend.hp = 100;
    Object.assign(enemy, { frz: 1, iced: by, hp: 1e4, max: 1e4 });
    status(w, enemy, 'E', me.id);
    return { hit: 1e4 - enemy.hp, me: me.hp, friend: friend.hp, d: w.ev.find(e => e.t === 'crack').d };
  };
  const enemies = crack(3, 'E');
  assert.deepEqual([enemies.me, enemies.friend, enemies.d], [100, 100, undefined]);
  const pair = crack(1, 'E');
  assert.ok(Math.abs(pair.hit / enemies.hit - 1.6) < 0.05);
  assert.deepEqual([pair.me, pair.friend, pair.d], [115, 115, 60]);
  const both = crack(1, 'WE');
  assert.ok(Math.abs(both.hit / crack(3, 'WE').hit - 1) < 0.05, 'who owns both elements already hits double');
  assert.equal(both.d, 100);
});

test('fire from lava is nobody\'s, also when a friend had burned the same enemy before', () => {
  const w = scene([[0, -20, 0], [0, -20, 8], [1, 0, 0]]),
    [me, friend, enemy] = w.mages;
  Object.assign(enemy, { hp: 900, max: 900 });
  status(w, enemy, 'F', friend.id);
  run(w, 3);
  assert.ok(enemy.burn <= 0);
  w.areas = [{ t: 'lava', x: 0, z: 0, r: 6 }];
  run(w, 0.6);
  assert.ok(enemy.burn > 0);
  w.ev = [];
  status(w, enemy, 'W', me.id);
  const steam = w.ev.find(e => e.t === 'steam');
  assert.ok(steam);
  assert.equal(steam.d, undefined);
});

test('hearts, crystals and kills pay a part to the friends who are close', () => {
  const w = scene([[0, 0, 0], [0, 5, 0], [0, 30, 0], [1, 6, 3], [1, 40, 0]]),
    [me, near, far, enemy] = w.mages;
  for (const m of w.mages) m.hp = 100;
  w.hearts = [{ x: 0, z: 0 }];
  w.gems = [{ x: 0, z: 0 }];
  const ev = run(w, 0.05);
  assert.deepEqual([me.hp, near.hp, far.hp, enemy.hp], [180, 140, 100, 100]);
  assert.deepEqual([me.xp, near.xp, far.xp, enemy.xp], [1, 0.5, 0, 0]);
  assert.deepEqual(ev.filter(e => e.t === 'share').map(e => [e.id, e.d]), [[near.id, 40]]);
  w.gems = [];
  const had = near.xp;
  SIM.fall(w, enemy, me.id);
  const won = w.ev.filter(e => e.t === 'xp');
  assert.deepEqual(won.map(e => e.id), [me.id, near.id]);
  assert.equal(won[1].d, Math.round(won[0].d / 2));
  assert.equal(near.xp, had + won[1].d);
});

test('a bot goes back for a fallen friend, also around walls', () => {
  let raised = 0;
  for (const seed of [1, 2, 3, 4]) {
    const w = SIM.create({ seed, map: 1, skill: 2, player: 'F', teams: [0], size: 4 }),
      [me] = w.mages;
    for (const m of w.mages) if (m.team > 1) m.alive = false;
    const mates = w.mages.filter(m => m.team === 0 && m.bot);
    for (const m of mates) Object.assign(m, { x: me.x + 3, z: me.z });
    const enemy = w.mages.find(m => m.team === 1);
    for (const m of w.mages) if (m.team === 1 && m !== enemy) m.alive = false;
    Object.assign(enemy, { x: -me.x, z: -me.z });
    SIM.fall(w, me, -1);
    for (let i = 0; i < 60 * 15 && !me.alive; i++) SIM.step(w, {}, 1 / 60);
    if (me.alive) raised++;
  }
  assert.ok(raised >= 3, `${raised} of 4`);
  const w = SIM.create({ seed: 1, map: 1 }),
    [a, b] = w.mages,
    at = { x: a.x, z: a.z };
  for (let i = 0; i < 4000 && gap(at, b) > 2.5; i++) {
    const q = toward(w, at.x, at.z, b);
    at.x += q.x * 0.2;
    at.z += q.z * 0.2;
  }
  assert.ok(gap(at, b) <= 2.5, 'the way reaches the place');
});

test('matches with squads end on every map', () => {
  for (const [map, size, seed] of [[3, 2, 5], [3, 4, 6], [4, 2, 7], [2, 4, 8]]) {
    const w = SIM.create({ seed, map, skill: 2, teams: [], size });
    for (let i = 0; i < 60 * 300 && !w.over; i++) {
      SIM.step(w, {}, 1 / 60);
      w.ev.length = 0;
    }
    assert.ok(w.over);
    const places = new Set(w.mages.map(m => m.place));
    assert.ok(w.mages.every(m => m.place > 0));
    for (let team = 0; team < SIM.teamsIn(w); team++) assert.equal(new Set(w.mages.filter(m => m.team === team).map(m => m.place)).size, 1);
    assert.ok(places.has(1));
  }
});
