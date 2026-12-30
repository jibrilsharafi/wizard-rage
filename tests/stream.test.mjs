import test from 'node:test';
import assert from 'node:assert/strict';
import * as SIM from '../js/sim/index.js';
import { away } from '../js/sim/math.js';

const field = picks => {
  const w = SIM.create({ seed: 4, map: 3, humans: [picks[0], 'F'] });
  w.mages.length = 2;
  for (const k of ['rocks', 'areas', 'walls', 'pads', 'gems', 'hearts', 'shrines']) w[k] = [];
  Object.assign(w.mages[0], { x: 0, z: 0, fx: 1, fz: 0, picks, pet: '', hp: 100, sh: 0, cd: 0, rec: 0 });
  Object.assign(w.mages[1], { x: 0, z: 25, pet: '' });
  return w;
};
const run = (w, input, seconds) => {
  for (let i = 0; i < seconds * 60; i++) SIM.step(w, { 0: input }, 1 / 60);
};

test('a wave leaves one stream along its whole way, and it heals who walks on it', () => {
  const w = field('W');
  run(w, { x: 1, z: 0, fire: true }, 0.8);
  const list = w.zones.filter(o => o.wave);
  assert.equal(list.length, 1);
  assert.ok(list[0].x - list[0].x0 > 7);
  for (let x = list[0].x0; x < list[0].x; x += 0.5) assert.ok(away(list[0], x, 0) < list[0].r, 'no gaps');
  const before = w.mages[0].hp;
  run(w, { x: 1, z: 0 }, 1);
  assert.ok(w.mages[0].hp > before + SIM.TUNE.style.flow * 0.9);
});

/** Heals for a second on the water that a spell leaves around a target 6 m away. */
const drink = picks => {
  const w = field(picks);
  Object.assign(w.mages[1], { x: 6, z: 0, dummy: true });
  SIM.step(w, { 0: { x: 1, z: 0, fire: true } }, 1 / 60);
  let o;
  for (let i = 0; i < 300 && !o; i++) {
    SIM.step(w, { 0: { x: 0, z: 0 } }, 1 / 60);
    o = w.zones.find(o => o.t === 'p' && o.el === 'W' && !o.wave);
  }
  assert.ok(o, `${picks} leaves water`);
  w.mages[1].x = 25;
  Object.assign(w.mages[0], { x: o.x, z: o.z, hp: 100 });
  run(w, { x: 0, z: 0 }, 1);
  return { o, healed: w.mages[0].hp - 100 };
};

test('water as second element leaves a pool, as third a smaller ice that heals more', () => {
  const pool = drink('FWF'),
    ice = drink('FFW');
  assert.ok(Math.abs(pool.healed - SIM.TUNE.style.flow * SIM.TUNE.pool.heal) < 0.5, `${pool.healed}`);
  assert.ok(Math.abs(ice.healed - SIM.TUNE.style.flow * SIM.TUNE.frost.heal) < 0.5, `${ice.healed}`);
  assert.ok(ice.o.r < pool.o.r && ice.o.k === 'nova');
});

test('pool and ice do not add up', () => {
  const w = field('FWW'),
    at = { t: 'p', el: 'W', own: 0, x: 0, z: 0, r: 3, l: 9, l0: 9, tk: 0, dmg: 0 };
  w.zones.push({ ...at, heal: 1 }, { ...at, heal: 2 });
  run(w, { x: 0, z: 0 }, 1);
  assert.ok(Math.abs(w.mages[0].hp - 100 - SIM.flow(w.mages[0]) * 2) < 0.6);
});

test('a hurt bot walks to the pool it left', () => {
  const w = SIM.create({ seed: 4, map: 3, skill: 3 });
  w.mages.length = 2;
  for (const k of ['rocks', 'areas', 'walls', 'pads', 'gems', 'hearts', 'shrines']) w[k] = [];
  w.practice = true;
  Object.assign(w.mages[0], { x: 0, z: 0, picks: 'FW', hp: 120, pet: '', cd: 9 });
  Object.assign(w.mages[1], { x: 40, z: 0, dummy: true, pet: '' });
  w.zones.push({ t: 'p', el: 'W', own: 0, x: 6, z: 0, r: 2.8, l: 5, l0: 5, tk: 0, dmg: 0, heal: 1 });
  run(w, {}, 5);
  assert.ok(w.mages[0].hp > 140, `${w.mages[0].hp}`);
});

test('a stream dries, and does not heal the others', () => {
  const w = field('W');
  run(w, { x: 1, z: 0, fire: true }, 0.2);
  Object.assign(w.mages[1], { x: 3, z: 0, hp: 100 });
  w.shots = [];
  run(w, { x: 0, z: 0 }, 1);
  assert.ok(w.mages[1].hp <= 100 && w.mages[1].slow > 0);
  run(w, { x: 0, z: 0 }, 3);
  assert.equal(w.zones.filter(o => o.wave).length, 0);
});

test('a bot that is hurt and alone drinks from its stream', () => {
  const w = SIM.create({ seed: 4, map: 3, skill: 3 });
  w.mages.length = 2;
  for (const k of ['rocks', 'areas', 'walls', 'pads', 'gems', 'hearts', 'shrines']) w[k] = [];
  w.practice = true;
  Object.assign(w.mages[0], { x: 0, z: 0, picks: 'W', hp: 150, pet: '' });
  Object.assign(w.mages[1], { x: 30, z: 0, dummy: true, pet: '' });
  run(w, {}, 6);
  assert.ok(w.mages[0].hp > 165, `${w.mages[0].hp}`);
});

test('earth first and water third: the spell freezes, and the next stone shatters', () => {
  const w = field('EWW');
  Object.assign(w.mages[1], { x: 6, z: 0, dummy: true });
  let frozen = false,
    shattered = false;
  for (let i = 0; i < 240; i++) {
    SIM.step(w, { 0: { x: 1, z: 0, fire: true } }, 1 / 60);
    w.mages[0].x = w.mages[0].z = 0;
    Object.assign(w.mages[1], { x: 6, z: 0, kx: 0, kz: 0, hp: 300 });
    frozen ||= w.mages[1].frz > 0;
    shattered ||= frozen && w.ev.some(e => e.t === 'crack');
    w.ev.length = 0;
  }
  assert.ok(frozen && shattered);
});

test('with all three elements a reaction heals and reloads, with two it does not', () => {
  const after = picks => {
    const w = field(picks);
    Object.assign(w.mages[0], { cd: 1 });
    Object.assign(w.mages[1], { x: 6, z: 0, burn: 2, dummy: true });
    w.zones.push({ t: 's', k: 'nova', el: 'W', own: 0, x: 6, z: 0, r: 2, d: 0, d0: 1, dmg: 1, kn: 0 });
    SIM.step(w, {}, 1 / 60);
    return w.mages[0];
  };
  const all = after('EFW'),
    two = after('EWW');
  assert.ok(Math.abs(all.hp - two.hp - SIM.TUNE.react.heal) < 0.01);
  assert.ok(all.cd < two.cd * (1.05 - SIM.TUNE.react.reload));
});
