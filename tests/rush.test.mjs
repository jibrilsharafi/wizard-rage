import test from 'node:test';
import assert from 'node:assert/strict';
import { arenaCount, cachedCount, capacity, checkPace, rememberArena, rememberCount } from '../js/core/capacity.js';
import { save } from '../js/core/save.js';
import { challenge } from '../js/core/daily.js';
import { cleanMap } from '../js/net/codec.js';
import { ARENA, BY_SIZE, create, DUEL_MAP, inward, rageLaws, RUSH, SHARED, step, walk } from '../js/sim/index.js';
import { biome, hitWall, SECTORS } from '../js/sim/arena.js';
import { openGate } from '../js/sim/gates.js';
import { index, move, nearby, take } from '../js/sim/grid.js';
import { think } from '../js/sim/bots.js';

test('Rush Hour is on the ladder and online, never in the daily challenge', () => {
  assert.deepEqual(SHARED, [3, 4, 2, 1, 0]);
  assert.deepEqual(BY_SIZE, [...SHARED, 6]);
  assert.equal(DUEL_MAP, 5);
  assert.equal(cleanMap(RUSH), RUSH);
  assert.equal(cleanMap(DUEL_MAP), 0);
  for (let day = -700; day <= 700; day++) assert.ok(SHARED.includes(challenge(day).map));
  const w = create({ map: RUSH, humans: ['F', 'E'], teams: [0, 1], mages: 501 });
  assert.ok(!w.teams, 'nobody comes back alone, so there are no two teams');
  assert.equal(w.mages.filter(m => !m.bot).length, 2);
  const pairs = create({ map: RUSH, humans: ['F', 'E'], teams: [0, 0], size: 2, mages: 100 });
  assert.equal(pairs.mages.length, 100);
  assert.equal(pairs.mages[0].team, pairs.mages[1].team);
  assert.equal(w.mages.length, 500);
  assert.equal(w.ground.hx, ARENA[RUSH].hx);
  assert.ok(w.gates.length && w.gates.length === w.pads.length);
  assert.ok(w.gates.every(g => openGate(w, g)));
  for (const o of w.walls.slice(-40)) assert.ok(hitWall(w, o.x, o.z, 0.1));
  assert.ok(inward(w, 300, 20).x < 0);
  for (let i = 0; i < 10; i++) step(w, {}, 1 / 60);
  assert.ok(w.mages.every(m => Number.isFinite(m.x + m.z)));
});

test('Rage packs the crowd tighter without exceeding the measured limit and the match ends', () => {
  const match = { map: RUSH, mages: 50, seed: 35, skill: 3 };
  const w = create({ ...match, laws: rageLaws(23) });
  assert.equal(w.mages.length, 50);
  assert.ok(w.ground.hx < create(match).ground.hx);
  assert.ok(w.gates.length && w.gates.every(g => openGate(w, g)));
  while (!w.over && w.t < 300) {
    step(w, {}, 1 / 30);
    w.ev.length = 0;
  }
  assert.ok(w.over);
  assert.equal(w.mages.filter(m => m.place === 1).length, 1);
});

test('the city has solid houses and no other map has them', () => {
  const w = create({ map: RUSH, seed: 35, mages: 250 }),
    houses = w.walls.filter(o => o.h);
  assert.ok(houses.length > 100);
  assert.ok(houses.every(o => biome(o.x, o.z, RUSH) === 'C'));
  assert.deepEqual([...new Set(w.rocks.map(o => o.b))].sort().join(''), 'CEFGMW');
  for (const map of SHARED) assert.ok(create({ map, seed: 35 }).walls.every(o => !o.h));
  assert.ok(w.mages.every(m => !hitWall(w, m.x, m.z, 0.5)));
});

test('every guarded shrine can be reached on foot, also with the most lava', () => {
  for (const [seed, mages, laws] of [[1, 50, null], [2, 500, null], [3, 150, rageLaws(30)]]) {
    const w = create({ map: RUSH, seed, mages, laws }),
      lava = w.areas.filter(a => a.t === 'lava'),
      hard = w.shrines.filter(s => s.row);
    assert.equal(hard.length, SECTORS.length * (mages === 500 ? 2 : 1));
    for (const s of hard) {
      const seen = new Set(['0,0']),
        todo = [[0, 0]];
      let out = false;
      while (todo.length && !out) {
        const [i, j] = todo.pop();
        for (const [a, b] of [[i + 1, j], [i - 1, j], [i, j + 1], [i, j - 1]]) {
          const at = { x: s.x + a / 2, z: s.z + b / 2 },
            hits = (l, r) => l.some(o => Math.hypot(o.x - at.x, o.z - at.z) < o.r + r);
          if (seen.has(a + ',' + b) || hitWall(w, at.x, at.z, 0.55) || hits(lava, 0) || hits(w.rocks, 0.55)) continue;
          seen.add(a + ',' + b);
          todo.push([a, b]);
          out ||= Math.hypot(a, b) > 40;
        }
      }
      assert.ok(out, `seed ${seed}: closed in`);
    }
  }
});

test('a guarded shrine gives spells in a row, and only for a while', () => {
  const w = create({ map: RUSH, seed: 35, mages: 50, humans: ['F'] }),
    m = w.mages[0],
    s = w.shrines.find(o => o.row === 4);
  for (const o of w.mages.slice(1)) o.dummy = true;
  w.mages.slice(1).forEach(o => Object.assign(o, { x: 0, z: 0 }));
  Object.assign(m, { x: s.x, z: s.z, hp: 50, cd: 0 });
  const run = (t, input) => {
    let casts = 0;
    for (let k = 0; k < t * 60; k++) {
      Object.assign(m, { x: s.x, z: s.z });
      step(w, { 0: { x: 0, z: 0, ...input } }, 1 / 60);
      casts += w.ev.filter(e => e.t === 'cast' && e.id === 0).length;
      w.ev.length = 0;
    }
    return casts;
  };
  run(3.1);
  assert.ok(m.hp === m.max && m.volley > 19);
  m.cd = 0;
  assert.equal(run(0.05, { fire: true }), 1);
  assert.equal(run(0.6), 3);
  run(20);
  m.cd = 0;
  assert.equal(run(0.05, { fire: true }), 1);
  assert.equal(run(0.6), 0);
});

test('a drawn arena holds as many mages as the device can, and never fewer than 120', () => {
  const custom = { format: 2, grid: '.'.repeat(81), mages: 400 };
  save.arenaCapacity = null;
  assert.equal(arenaCount({ ...custom, mages: 120 }), 120);
  assert.equal(arenaCount(custom), 0);
  assert.equal(rememberArena(custom, Array(20).fill(8)), 400);
  assert.equal(arenaCount({ ...custom, mages: 300 }), 300);
  assert.equal(arenaCount({ ...custom, mages: 500 }), 0);
  assert.equal(rememberArena(custom, Array(20).fill(46)), 200);
  assert.equal(arenaCount(custom), 200);
  assert.equal(rememberArena(custom, Array(20).fill(400)), 120);
  const w = create({ custom, seed: 3, player: 'F' });
  assert.equal(w.mages.length, 400);
  assert.ok(w.crowd);
  assert.equal(new Set(w.mages.map(m => m.name)).size, 400);
  save.arenaCapacity = null;
});

test('bot goes for a gate and a landing is checked on the actual tick', () => {
  const w = create({ map: RUSH, seed: 13, mages: 50 });
  const [m] = w.mages, [gate] = w.gates, { exit } = gate;
  w.mages.length = 1;
  w.walls = w.rocks = w.areas = w.pads = [];
  Object.assign(m, { x: gate.x - 4, z: gate.z, fx: 1, fz: 0 });
  assert.ok(think(w, m, 1 / 60).x > 0.9);
  const enter = () => {
    Object.assign(m, { x: gate.x, z: gate.z });
    walk(w, m, { x: 0, z: 0 }, 1 / 60);
    return m.x === exit.x && m.z === exit.z;
  };
  assert.ok(enter());
  assert.equal(w.ev.at(-1).t, 'teleport');
  for (const key of ['walls', 'rocks', 'areas']) {
    w[key] = [{ ...exit, r: 2, t: 'lava' }];
    assert.ok(!enter(), key);
    w[key] = [];
  }
  w.ring = 1;
  assert.ok(!enter());
});

test('grid preserves order through crossing, removing and dropping in the same tick', () => {
  const all = [{ x: 301, z: -13 }, { x: -300, z: 0 }, { x: 299, z: -12 }];
  const [a, b, c] = all;
  index(all);
  const near = () => nearby(all, a, 5);
  assert.deepEqual(near(), [a, c]);
  Object.assign(b, a);
  move(all, b);
  assert.deepEqual(near(), [a, b, c]);
  take(all, b);
  all.push({ ...a });
  assert.deepEqual(near(), all);
});

test('capacity has a margin, expires by version and drops after sustained slow play', () => {
  const samples = ms => Array(20).fill(ms);
  assert.equal(capacity(samples(4)), 500);
  assert.equal(capacity(samples(23)), 250);
  assert.equal(capacity(samples(200)), 50);
  assert.equal(rememberCount(samples(10)), 500);
  save.capacity.version = '1.7.2';
  assert.equal(cachedCount(), 0);
  rememberCount(samples(10));
  const w = { mages: Array.from({ length: 500 }, () => ({})) };
  for (let i = 0; i < 100; i++) checkPace(w, 40);
  assert.equal(cachedCount(), 500);
  for (let i = 0; i < 30; i++) checkPace(w, 40);
  assert.equal(cachedCount(), 0);
  assert.equal(rememberCount(samples(9)), 375);
});
