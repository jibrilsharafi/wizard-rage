import test from 'node:test';
import assert from 'node:assert/strict';
import * as SIM from '../js/sim/index.js';
import { setMeId, setNet, setWorld } from '../js/core/state.js';
import { queueEvents, say, snap, watchers } from '../js/net/host.js';
import { readSnap } from '../js/net/guest.js';

const near = (a, b, by) => assert.ok(Math.abs(a - b) <= by, `${a} is not close to ${b}`);

for (const map of SIM.BY_SIZE)
  test(`map ${map}: a guest sees the same match as the host`, () => {
    const start = { seed: 3, map, humans: ['F', 'W'] },
      host = SIM.create(start),
      guest = SIM.create(start),
      last = host.mages.length - 1,
      rocks = [...host.rocks];
    host.mages.forEach(m => (m.bot = true));
    // The last mage stands by the guest and shoots, so the largest number travels everywhere
    const strong = host.mages[last];
    strong.picks = 'FFWE';
    strong.hp = strong.max = 5000;
    host.mages[1].hp = host.mages[1].max = 5000;
    const hostNet = { host: true, ids: ['host', 'g1'], ack: {}, gone: {}, lines: [], look: {}, eyes: {}, said: {}, saidAt: {}, sq: 0, rocks },
      guestNet = { rocks, hist: [], lastSq: -1, lastEv: 7999, pend: null };
    let biggest = 0;
    const seen = { shot: false, zone: false, stream: false, event: false };
    for (let i = 0; i < 900; i++) {
      setWorld(host);
      setNet(hostNet);
      strong.x = host.mages[1].x + 5;
      strong.z = host.mages[1].z;
      SIM.step(host, {}, 1 / 60);
      queueEvents();
      host.ev.length = 0;
      if (i % 3) continue;
      hostNet.sq++;
      const s = snap(1),
        all = hostNet.sq % 4 === 0;
      biggest = Math.max(biggest, s.length);
      setWorld(guest);
      setNet(guestNet);
      setMeId(1);
      readSnap(s);
      seen.shot ||= guest.shots.some(p => p.own === last);
      seen.zone ||= guest.zones.some(z => z.own === last);
      // A stream keeps both of its ends, also for who sees only one of them
      for (const z of guest.zones)
        if (z.x0 !== undefined) {
          const real = host.zones.find(o => o.wave && o.own === z.own && Math.hypot(o.x - z.x, o.z - z.z) < 0.05);
          assert.ok(real && Math.hypot(real.x0 - z.x0, real.z0 - z.z0) < 0.05);
          seen.stream = true;
        }
      seen.event ||= guest.ev.some(e => e.t === 'cast' && e.id === last);
      guest.ev.length = 0;
      host.mages.forEach((m, k) => {
        // Those far away come once in four
        if (!all && Math.hypot(m.x - host.mages[1].x, m.z - host.mages[1].z) > 23) return;
        assert.equal(guest.mages[k].alive, m.alive);
        if (!m.alive) return;
        near(guest.mages[k].tx, m.x, 0.02);
        near(guest.mages[k].tz, m.z, 0.02);
        assert.equal(guest.mages[k].picks, m.picks);
        assert.equal(guest.mages[k].lvl, m.lvl);
      });
      assert.equal(guest.rocks.length, host.rocks.length);
    }
    assert.deepEqual(seen, { shot: true, zone: true, stream: true, event: true });
    assert.ok(biggest < 8000, `${biggest} characters`);
  });

test('a guest sees what the pets do and their own timers', () => {
  const start = { seed: 3, map: 3, humans: ['F', 'W'], pets: ['golem', 'wisp'] },
    host = SIM.create(start),
    guest = SIM.create(start);
  setNet({ ids: ['host', 'g1'], ack: {}, gone: {}, lines: [], look: {}, eyes: {}, said: {}, saidAt: {}, sq: 0, rocks: [...host.rocks] });
  setWorld(host);
  const { x, z } = host.mages[1];
  Object.assign(host.mages[1], { heat: 2, heatT: 3, last: 1, shcd: 6, mcd: 12 });
  host.ev = [
    { t: 'arrow', id: 1, by: 2, x, z },
    { t: 'mend', id: 1, x, z, d: SIM.PET.wisp.heal },
    { t: 'guard', id: 0, by: 1, x, z },
  ];
  queueEvents();
  const s = snap(1);
  setWorld(guest);
  setNet({ rocks: [...guest.rocks], hist: [], lastSq: -1, lastEv: 7999, pend: null });
  setMeId(1);
  readSnap(s);
  assert.deepEqual(
    guest.ev.map(e => [e.t, e.id, e.d]),
    [
      ['arrow', 1, undefined],
      ['mend', 1, SIM.PET.wisp.heal],
      ['guard', 0, undefined],
    ],
  );
  assert.equal(guest.mages[0].wait, SIM.PET.golem.every, 'the shield is down on the guest too');
  assert.equal(guest.mages[1].wait, SIM.PET.wisp.every);
  const { heatT, last, shcd, mcd } = guest.mages[1];
  [heatT, last, shcd, mcd].forEach((v, i) => near(v, [3, 1, 6, 12][i], 0.2));
});

test('a guest who died knows how the mage they watch is doing', () => {
  const start = { seed: 3, map: 3, humans: ['F', 'W', 'E'] },
    host = SIM.create(start),
    guest = SIM.create(start),
    read = s => {
      setWorld(guest);
      setNet({ rocks: [...guest.rocks], hist: [], lastSq: -1, lastEv: 7999, pend: null });
      setMeId(1);
      readSnap(s);
    };
  const hostNet = { host: true, ids: ['host', 'g1', 'g2'], ack: {}, gone: {}, lines: [], look: { 1: 2 }, eyes: { 1: 2 }, said: {}, saidAt: {}, sq: 0, rocks: [...host.rocks] };
  const { x, z } = host.mages[2];
  Object.assign(host.mages[2], { kills: 3, dealt: 420, ucd: 7, up: { dmg: 2, hp: 1 } });
  host.ev = [{ t: 'dmg', id: 5, by: 2, d: 12, x, z }];
  setWorld(host);
  setNet(hostNet);
  read(snap(1));
  assert.ok(!guest.mages[2].told, 'who still plays is told nothing');
  host.mages[1].alive = false;
  setWorld(host);
  setNet(hostNet);
  queueEvents();
  read(snap(1));
  const { kills, dealt, ucd, up } = guest.mages[2];
  assert.deepEqual({ kills, dealt, ucd, up }, { kills: 3, dealt: 420, ucd: 7, up: { dmg: 2, hp: 1 } });
  assert.deepEqual(guest.ev.map(e => [e.t, e.by, e.d]), [['dmg', 2, 12]]);
  // An emoji from the dead goes to the mage they watch, with who sent it
  host.ev = [];
  setWorld(host);
  setNet(hostNet);
  assert.equal(watchers(2), 1);
  say(1, 3);
  assert.deepEqual(host.ev.map(e => [e.t, e.id, e.by, e.d]), [['say', 2, 1, 3]]);
});

test('each guest gets what is around their own mage', () => {
  const start = { seed: 3, map: 0, humans: ['F', 'W', 'E'] },
    host = SIM.create(start),
    [, a, b] = host.mages;
  Object.assign(a, { x: -60, z: 0 });
  Object.assign(b, { x: 60, z: 0 });
  host.gems = [{ x: -60, z: 2 }, { x: 61, z: 2 }];
  host.ev = [{ t: 'cast', id: 1, a: 0, x: -60, z: 0 }];
  setWorld(host);
  setNet({ ids: ['host', 'g1', 'g2'], ack: {}, gone: {}, lines: [], look: {}, eyes: {}, said: {}, saidAt: {}, sq: 1, rocks: [...host.rocks] });
  queueEvents();
  const sent = [snap(1), snap(2)];
  sent.forEach((s, k) => {
    const guest = SIM.create(start);
    setWorld(guest);
    setNet({ rocks: [...guest.rocks], hist: [], lastSq: -1, lastEv: 7999, pend: null });
    setMeId(k + 1);
    readSnap(s);
    assert.equal(guest.gems.length, 1);
    near(guest.gems[0].x, [-60, 61][k], 0.02);
    assert.equal(guest.ev.length, k ? 0 : 1);
  });
});

test('a small map makes room for everyone', () => {
  const humans = Array(16).fill('F');
  for (const map of SIM.BY_SIZE) {
    const w = SIM.create({ seed: 5, map, humans });
    assert.ok(w.mages.length >= 16);
    assert.equal(w.mages.filter(m => !m.bot).length, 16);
  }
});

test('a dead guest gets what is around the mage they watch, and emojis arrive', () => {
  const start = { seed: 3, map: 0, humans: ['F', 'W', 'E'] },
    host = SIM.create(start);
  host.mages[1].alive = false;
  Object.assign(host.mages[2], { x: 60, z: 0 });
  Object.assign(host.mages[0], { x: -60, z: 0 });
  host.gems = [{ x: 61, z: 2 }];
  setWorld(host);
  setNet({ ids: ['host', 'g1', 'g2'], ack: {}, gone: {}, lines: [], look: { 1: 2 }, eyes: { 1: 2 }, said: {}, saidAt: {}, sq: 1, rocks: [...host.rocks] });
  say(2, 4);
  say(2, 1); // too soon
  queueEvents();
  const s = snap(1),
    guest = SIM.create(start);
  setWorld(guest);
  setNet({ rocks: [...guest.rocks], hist: [], lastSq: -1, lastEv: 7999, pend: null });
  setMeId(1);
  readSnap(s);
  assert.equal(guest.gems.length, 1);
  assert.deepEqual(
    guest.ev.map(e => [e.t, e.id, e.d]),
    [['say', 2, 4]],
  );
});

test('a duel arrives with both hands, the storm and the winner', () => {
  const start = { seed: 9, hands: ['FWEF', 'EFWW'], humans: 2, pets: ['owl', 'cat'] },
    host = SIM.createDuel(start);
  assert.equal(host.mages.filter(m => m.bot).length, 0);
  Object.assign(host, { t: 50 });
  host.mages[1].hp = 221;
  host.mages[0].lives = 1;
  host.mages[1].lives = 2;
  setWorld(host);
  setNet({ ids: ['host', 'g1'], ack: {}, gone: {}, lines: [], look: {}, eyes: {}, said: {}, saidAt: {}, sq: 1, rocks: [...host.rocks] });
  const s = snap(1),
    guest = SIM.createDuel(start);
  setWorld(guest);
  setNet({ rocks: [...guest.rocks], hist: [], lastSq: -1, lastEv: 7999, pend: null });
  setMeId(1);
  readSnap(s);
  near(guest.mages[1].hp, 221, 1);
  assert.deepEqual(guest.mages.map(m => m.lives), [1, 2]);
  near(guest.t, 50, 0.2);
  assert.deepEqual(guest.mages.map(m => m.picks), host.mages.map(m => m.picks));
  assert.equal(guest.mages[0].max, 300);
});

test('the host waits for the guests still in the match', async () => {
  const { stillPlaying } = await import('../js/net/host.js'),
    { setMode } = await import('../js/core/state.js'),
    host = SIM.create({ seed: 3, map: 0, humans: ['F', 'W', 'E'] });
  setWorld(host);
  setNet({ host: true, gid: 5, ids: ['host', 'g1', 'g2'], gone: {} });
  assert.equal(stillPlaying().length, 0); // on the home screen
  setMode('match');
  host.mages[0].alive = false;
  assert.deepEqual(stillPlaying().map(m => m.id), [1, 2]);
  lose(1);
  assert.deepEqual(stillPlaying().map(m => m.id), [2]);
  host.mages[2].alive = false;
  assert.equal(stillPlaying().length, 0); // only bots are left
  setMode('demo');
  function lose(i) {
    setNet({ host: true, gid: 5, ids: ['host', 'g1', 'g2'], gone: { [i]: 200 } });
  }
});
