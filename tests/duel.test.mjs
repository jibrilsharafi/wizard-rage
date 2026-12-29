import test from 'node:test';
import assert from 'node:assert/strict';
import { hurt } from '../js/sim/combat.js';
import * as SIM from '../js/sim/index.js';

const seeded = seed => () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646;
/** Two bots fight one round. */
function fight(seed, hands, skill = 3) {
  const w = SIM.createDuel({ seed, hands, humans: 0, skill });
  while (!w.over && w.t < 300) {
    SIM.step(w, {}, 1 / 60);
    w.ev.length = 0;
  }
  return w;
}

test('each card can be used once, so the third hand is forced', () => {
  const used = ['FWEF', 'WEFF'.replace(/F$/, 'W')];
  assert.deepEqual([0, 1, 2, 3].map(slot => SIM.cardsLeft(used, slot).join('')), ['E', 'F', 'W', 'E']);
  assert.equal(SIM.randomHand(used), 'EFWE');
  assert.equal(SIM.legalHand('EFWE', used), true);
  for (const bad of ['FFWE', 'EFW', 'EFWEE', 'efwe', null, ['E', 'F', 'W', 'E'], { length: 4 }]) assert.equal(SIM.legalHand(bad, used), false);
});

test('a card stays in its place while the others are missing', () => {
  assert.equal(SIM.openHand(['', 'W', 'E', 'W']), ' WEW');
  assert.equal(SIM.openHand(['F', '', '', 'E']), 'F  E');
  assert.equal(SIM.openHand(['F', 'W', 'E', 'F']), 'FWEF');
});

test('two rounds win the duel, and falling together plays the same hands again', () => {
  const hands = ['FFFF', 'WWWW'];
  let s = SIM.newSeries();
  const tie = SIM.scoreRound(s, hands, -1);
  assert.deepEqual([tie.round, tie.wins, tie.used, tie.again], [1, [0, 0], [[], []], true]);
  s = SIM.scoreRound(tie, hands, 1);
  assert.deepEqual(s, { round: 2, wins: [0, 1], used: [['FFFF'], ['WWWW']] });
  s = SIM.scoreRound(s, ['WWWW', 'FFFF'], 1);
  assert.equal(s.winner, 1);
});

test('bots always have three legal hands', () => {
  for (let i = 1; i < 200; i++) {
    const hands = SIM.dealBot(i % 4, seeded(i));
    hands.forEach((h, r) => assert.ok(SIM.legalHand(h, hands.slice(0, r)), hands.join()));
  }
});

test('both sides start equal, on the same ground, with nothing to pick up', () => {
  for (let seed = 1; seed < 30; seed++) {
    const w = SIM.createDuel({ seed, hands: ['FWEF', 'EEWW'], humans: 2, pets: ['golem', 'elf'] }),
      [a, b] = w.mages;
    assert.equal(w.mages.length, 2);
    assert.ok(Math.abs(a.x + b.x) < 1e-9 && Math.abs(a.z + b.z) < 1e-9);
    for (const k of ['hp', 'max', 'lvl', 'cd', 'ucd']) assert.equal(a[k], b[k]);
    for (const list of [w.rocks, w.areas])
      for (const o of list) assert.ok(list.some(q => Math.abs(q.x + o.x) < 1e-9 && Math.abs(q.z + o.z) < 1e-9 && q.r === o.r));
    assert.equal(w.rocks.length, 12);
    for (let i = 0; i < 600; i++) SIM.step(w, {}, 1 / 60);
    assert.equal(w.gems.length + w.hearts.length + w.shrines.length, 0);
    assert.ok(!w.ev.some(e => ['arrow', 'mend', 'guard', 'lvl', 'xp'].includes(e.t)));
  }
});

test('a duel is played with the health, the upgrades and the shield of every match', () => {
  const w = SIM.createDuel({ seed: 3, hands: ['EEEE', 'FFFF'], humans: 2 }),
    normal = SIM.create({ seed: 3, player: 'F' }).mages[0];
  for (const m of w.mages) {
    assert.deepEqual([m.hp, m.max, m.up, m.lives], [normal.hp, normal.max, {}, SIM.TUNE.duel.lives]);
    assert.equal(m.sh, SIM.shCap(m));
  }
});

test('who falls chooses an upgrade, then comes back whole and far away', () => {
  for (let seed = 1; seed < 40; seed++) {
    const w = SIM.createDuel({ seed, hands: ['EEEE', 'FFFF'], humans: 2 }),
      [a, b] = w.mages,
      walk = { 0: { x: 0, z: 0 }, 1: { x: 0, z: 0 } };
    b.hp = 40;
    SIM.fall(w, a, 1);
    assert.deepEqual([a.alive, a.lives, b.kills, w.over], [false, 2, 1, false]);
    assert.equal(b.hp, 135, 'a kill heals, and more with two fires');
    SIM.step(w, walk, 1 / 60);
    assert.equal(w.over, false);
    assert.equal(a.offer.length, 3);
    assert.equal(b.offer.length, 3);
    const wanted = a.offer[1];
    SIM.step(w, { ...walk, 0: { x: 0, z: 0, pick: 1 } }, 1 / 60);
    assert.equal(a.up[wanted], 1, 'the choice is made while waiting');
    for (let i = 0; i < 60 * SIM.TUNE.duel.back; i++) SIM.step(w, walk, 1 / 60);
    assert.deepEqual([a.alive, a.hp, a.place], [true, a.max, 0]);
    assert.ok(Math.hypot(a.x - b.x, a.z - b.z) > 14);
    assert.ok(w.rocks.every(o => Math.hypot(o.x - a.x, o.z - a.z) > o.r));
  }
});

test('the third fall loses the round, and so does leaving', () => {
  const start = () => SIM.createDuel({ seed: 8, hands: ['FWEF', 'WEFW'], humans: 2 });
  let w = start();
  w.mages[0].lives = 1;
  SIM.fall(w, w.mages[0], 1);
  SIM.step(w, {}, 1 / 60);
  assert.deepEqual([w.over, w.winner, w.mages[1].place], [true, 1, 1]);
  w = start();
  for (const m of w.mages) m.lives = 1;
  for (const m of w.mages) SIM.fall(w, m, -1);
  SIM.step(w, {}, 1 / 60);
  assert.deepEqual([w.over, w.winner], [true, -1], 'both at once');
  w = start();
  SIM.fall(w, w.mages[1], -2);
  SIM.step(w, {}, 1 / 60);
  assert.deepEqual([w.over, w.winner], [true, 0]);
});

test('every spell has one damage in a duel and another in a match', () => {
  assert.deepEqual(Object.keys(SIM.TUNE.duel.spell).sort(), Object.keys(SIM.NAMES).sort());
  const hit = duel => {
    const w = SIM.createDuel({ seed: 1, hands: ['FFWF', 'FEWF'], humans: 2 });
    w.duel = duel;
    w.ev.length = 0;
    hurt(w, w.mages[1], 10, 0);
    return w.ev.find(e => e.t === 'dmg').d;
  };
  assert.ok(Math.abs(hit(true) / hit(false) - SIM.TUNE.duel.spell.FFW / SIM.TUNE.spell.FFW) < 1e-9);
});

test('no element is a mistake', () => {
  // Averages over bots of three skills. The full measure has 30,000 rounds, this one only stops a bad change
  const won = { F: [0, 0], W: [0, 0], E: [0, 0] };
  for (let s = 1; s <= 900; s++) {
    const r = seeded(s * 71),
      hands = [SIM.randomHand([], r), SIM.randomHand([], r)],
      { winner } = fight(s + 5000, hands, 1 + (s % 3));
    if (winner < 0) continue;
    hands.forEach((h, i) => {
      won[h[0]][0] += winner === i;
      won[h[0]][1]++;
    });
  }
  for (const [e, [n, all]] of Object.entries(won)) assert.ok(n / all > 0.4 && n / all < 0.6, `${e} ${((n / all) * 100).toFixed(0)}%`);
});

test('every round ends, also when nobody fights', () => {
  const w = SIM.createDuel({ seed: 5, hands: ['FFFF', 'WWWW'], humans: 2 });
  while (!w.over && w.t < 200) SIM.step(w, {}, 1 / 60);
  assert.ok(w.over && w.t < 150, `${w.t}`);
  assert.ok([-1, 0, 1].includes(w.winner));
});

test('a round is short, and neither side of the ring wins more', () => {
  let first = 0;
  const times = [],
    N = 160;
  for (let s = 1; s <= N; s++) {
    const hands = [SIM.dealBot(0, seeded(s))[0], SIM.dealBot(0, seeded(s + 999))[0]],
      w = fight(s, hands);
    first += w.winner === 0;
    times.push(w.t);
  }
  times.sort((a, b) => a - b);
  assert.ok(first > N * 0.35 && first < N * 0.65, `${first} of ${N}`);
  assert.ok(times[N / 2] > 22 && times[N / 2] < 55, `median ${times[N / 2]}`);
});

test('the ring of the duels is not one of the maps to choose', () => {
  assert.ok(!SIM.BY_SIZE.includes(SIM.DUEL_MAP));
  assert.equal(SIM.BY_SIZE.length, SIM.ARENA.length - 1);
});
