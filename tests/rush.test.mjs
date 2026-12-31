import test from 'node:test';
import assert from 'node:assert/strict';
import { cachedCount, capacity, checkPace, rememberCount } from '../js/core/capacity.js';
import { save } from '../js/core/save.js';
import { challenge } from '../js/core/daily.js';
import { cleanMap } from '../js/net/codec.js';
import { ARENA, BY_SIZE, create, DUEL_MAP, inward, rageLaws, RUSH, SHARED, step, walk } from '../js/sim/index.js';
import { hitWall } from '../js/sim/arena.js';
import { openGate } from '../js/sim/gates.js';
import { index, move, nearby, take } from '../js/sim/grid.js';
import { think } from '../js/sim/bots.js';

test('only the solo ladder adds Rush Hour', () => {
  assert.deepEqual(SHARED, [3, 4, 2, 1, 0]);
  assert.deepEqual(BY_SIZE, [...SHARED, 6]);
  assert.equal(DUEL_MAP, 5);
  assert.equal(cleanMap(RUSH), 0);
  for (let day = -700; day <= 700; day++) assert.ok(SHARED.includes(challenge(day).map));
  const w = create({ map: RUSH, humans: ['F', 'E'], teams: [0, 1], mages: 501 });
  assert.equal(w.teams, undefined);
  assert.equal(w.mages.filter(m => !m.bot).length, 1);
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
