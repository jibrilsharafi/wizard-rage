import test from 'node:test';
import assert from 'node:assert/strict';
import * as SIM from '../js/sim/index.js';
import { hurt } from '../js/sim/combat.js';
import { raise } from '../js/sim/raise.js';
import { heal } from '../js/sim/rules.js';
import { ranking } from '../js/core/ranking.js';
import { setMeId, setNet, setWorld } from '../js/core/state.js';
import { snap } from '../js/net/host.js';
import { readSnap } from '../js/net/guest.js';

const mage = (id, more) => ({ id, place: 0, kills: 0, dealt: 0, ...more }),
  ids = (w, own) => ranking(w, w.mages[own]).map(q => q.m.id);

test('alone the order is by place, and those still fighting come first', () => {
  const w = { mages: [mage(0, { place: 4, kills: 9 }), mage(1, { place: 3 }), mage(2, { kills: 1 }), mage(3, { kills: 5 })] };
  assert.deepEqual(ids(w, 0), [3, 2, 1, 0]);
  assert.deepEqual(ranking(w, w.mages[0]).map(q => q.place), [0, 0, 3, 4]);
  assert.ok(ranking(w, w.mages[0])[3].mine);
});

test('with two teams what each one did counts, not the team', () => {
  const w = { teams: true, mages: [mage(0, { team: 0, place: 1, kills: 2 }), mage(1, { team: 1, place: 2, kills: 7 }), mage(2, { team: 0, place: 1, kills: 2, dealt: 50 })] },
    list = ranking(w, w.mages[0]);
  assert.deepEqual(list.map(q => [q.m.id, q.place]), [[1, 1], [2, 2], [0, 3]]);
  assert.ok(list[0].rival && list[1].friend && !list[1].rival);
});

test('squads go by the place of the squad, then by kills', () => {
  const w = { teams: true, size: 2, mages: [mage(0, { team: 0, place: 2, kills: 8 }), mage(1, { team: 0, place: 2 }), mage(2, { team: 1, place: 1 }), mage(3, { team: 1, place: 1, kills: 1 })] };
  assert.deepEqual(ids(w, 0), [3, 2, 0, 1]);
});

test('a guest hears what everybody did only after falling or at the end', () => {
  const start = { seed: 3, map: 3, humans: ['F', 'W'] },
    host = SIM.create(start),
    guest = SIM.create(start),
    hostNet = { ids: ['host', 'g1'], ack: {}, gone: {}, lines: [], look: {}, eyes: {}, said: {}, saidAt: {}, sq: 0, rocks: [...host.rocks] },
    guestNet = { rocks: hostNet.rocks, hist: [], lastSq: -1, lastEv: 7999, pend: null },
    send = sq => {
      setWorld(host);
      setNet(Object.assign(hostNet, { sq }));
      const s = snap(1);
      setWorld(guest);
      setNet(guestNet);
      setMeId(1);
      readSnap(s);
    };
  Object.assign(host.mages[4], { alive: false, place: 9, kills: 6, dealt: 1230, lvl: 7, picks: 'FWE', hurt: 640, cured: 320, raised: 2 });
  Object.assign(host.mages[1], { hurt: 300, cured: 50 });
  send(20);
  assert.ok(!guest.ranked);
  Object.assign(host.mages[1], { alive: false, place: 8 });
  send(40);
  assert.ok(guest.ranked);
  const { place, kills, dealt, lvl, picks, hurt, cured, raised } = guest.mages[4];
  assert.deepEqual({ place, kills, dealt, lvl, picks, hurt, cured, raised }, { place: 9, kills: 6, dealt: 1230, lvl: 7, picks: 'FWE', hurt: 640, cured: 320, raised: 2 });
  assert.equal(guest.mages[1].hurt, 300, 'my own too');
  host.mages[4].kills = 7;
  host.over = true;
  send(44);
  assert.equal(guest.mages[4].kills, 7);
});

test('health lost and won back is counted, and always adds up', () => {
  const w = SIM.create({ seed: 4, map: 3, player: '' });
  w.mages.forEach(m => (m.bot = true));
  const first = w.mages[2],
    full = first.hp;
  hurt(w, first, 100, -1);
  assert.equal(first.hurt, 100);
  heal(first, 40);
  assert.equal(first.cured, 40);
  heal(first, 1000);
  assert.equal(first.cured, 100, 'not more than was missing');
  assert.equal(first.hp, full);
  hurt(w, first, 9999, -1);
  assert.equal(first.hurt, 100 + full, 'not more than it had');
});

test('who brings a friend back gets the credit', () => {
  const w = SIM.create({ seed: 4, map: 3, player: 'F', teams: [0], size: 2 }),
    [m] = w.mages,
    friend = w.mages.find(o => SIM.allies(o, m));
  w.mages.forEach(o => o !== m && o !== friend && Object.assign(o, { x: 500, z: 500 }));
  SIM.fall(w, m, -1);
  Object.assign(friend, { x: m.x + 1, z: m.z });
  for (let i = 0; i < 400 && !m.alive; i++) raise(w, 1 / 60);
  assert.ok(m.alive);
  assert.equal(friend.raised, 1);
});

test('what a guest receives at the end of the largest match still fits', () => {
  const host = SIM.create({ seed: 3, map: SIM.BY_SIZE.at(-1), humans: ['F', 'W'], rage: 30 });
  for (let i = 0; i < 600; i++) SIM.step(host, {}, 1 / 60);
  host.over = true;
  setWorld(host);
  setNet({ ids: ['host', 'g1'], ack: {}, gone: {}, lines: [], look: {}, eyes: {}, said: {}, saidAt: {}, sq: 4, rocks: [...host.rocks] });
  const { length } = snap(1);
  assert.ok(length < 8000, `${length} characters`);
});

test('once the match is over the mages play on, but the ranking stays the same', () => {
  for (const about of [{ player: 'F' }, { player: 'F', teams: [0], size: 0 }]) {
    const w = SIM.create({ seed: 5, map: 3, ...about }),
      page = () => ranking(w, w.mages[0]).map(({ m, place }) => [m.id, place, m.kills, m.dealt, m.hurt, m.cured, m.raised, m.lvl, m.picks]);
    for (let n = 0; !w.over && n < 60 * 600; n++) SIM.step(w, {}, 1 / 30);
    assert.ok(w.over);
    const end = page(),
      winner = w.mages.find(m => m.place === 1),
      last = w.mages.find(m => m.alive);
    if (last) Object.assign(last, { hp: last.max / 2, xp: 999 });
    for (let n = 0; n < 30; n++) SIM.step(w, {}, 1 / 30);
    if (last) hurt(w, last, 9999, -1);
    for (let n = 0; n < 30 * 20; n++) SIM.step(w, {}, 1 / 30);
    assert.deepEqual(page(), end);
    assert.equal(winner.place, 1);
  }
});
