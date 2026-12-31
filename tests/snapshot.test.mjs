import test from 'node:test';
import assert from 'node:assert/strict';
import * as SIM from '../js/sim/index.js';
import { sideKills, standing } from '../js/core/ranking.js';
import { setMeId, setNet, setWorld } from '../js/core/state.js';
import { hostInputs, queueEvents, say, snap, watchers } from '../js/net/host.js';
import { readSnap } from '../js/net/guest.js';

const near = (a, b, by) => assert.ok(Math.abs(a - b) <= by, `${a} is not close to ${b}`);

for (const map of SIM.SHARED)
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

const GRID = { mages: 500, grid: '.'.repeat(23 * 23) };
for (const [name, start] of Object.entries({
  'Rush Hour': { map: SIM.RUSH, mages: 500 },
  'Rush Hour in fours': { map: SIM.RUSH, mages: 500, teams: [0, 0], size: 4 },
  'a drawn arena': { custom: GRID },
}))
  test(`${name} with 500 mages reaches a guest`, () => {
    const about = { seed: 3, humans: ['F', 'W'], ...start },
      host = SIM.create(about),
      guest = SIM.create(about),
      hostNet = { host: true, ids: ['host', 'g1'], ack: {}, gone: {}, lines: [], look: {}, eyes: {}, said: {}, saidAt: {}, sq: 0, rocks: [...host.rocks] },
      guestNet = { rocks: [...guest.rocks], hist: [], lastSq: -1, lastEv: 7999, pend: null },
      mine = host.mages[1];
    assert.equal(host.mages.length, 500);
    assert.deepEqual(guest.mages.map(m => [m.x, m.z]), host.mages.map(m => [m.x, m.z]));
    host.mages.forEach(m => (m.bot = true));
    // A crowd around the guest is the most that has to travel
    for (const m of host.mages.slice(2, 120)) Object.assign(m, { x: mine.x + (m.id % 11) - 5, z: mine.z + (m.id % 13) - 6, picks: 'FFWE' });
    let biggest = 0;
    const tell = () => {
      setWorld(host);
      setNet(hostNet);
      queueEvents();
      host.ev.length = 0;
      hostNet.sq++;
      const s = snap(1);
      biggest = Math.max(biggest, s.length);
      setWorld(guest);
      setNet(guestNet);
      setMeId(1);
      readSnap(s);
      guest.ev.length = 0;
    };
    for (let i = 0; i < 400; i++) {
      SIM.step(host, {}, 1 / 60);
      if (i % 3 === 0) tell();
    }
    for (let i = 0; i < 20; i++) tell(); // everybody has come round once
    host.mages.forEach((m, k) => {
      assert.equal(guest.mages[k].alive, m.alive, `mage ${k}`);
      if (!m.alive) return;
      near(guest.mages[k].tx, m.x, 0.06);
      near(guest.mages[k].tz, m.z, 0.06);
      assert.equal(guest.mages[k].lvl, m.lvl);
      assert.equal(guest.mages[k].picks, m.picks);
    });
    assert.equal(guest.rocks.length, host.rocks.length);
    host.over = true;
    for (let i = 0; i < 24; i++) tell();
    assert.ok(guest.ranked);
    host.mages.forEach((m, k) => assert.equal(guest.mages[k].place, m.place));
    host.mages.forEach((m, k) => k !== 1 && assert.equal(guest.mages[k].kills, m.kills));
    assert.ok(biggest < 8000, `${biggest} characters`);
  });

test('the prize of a guarded shrine and a trip by teleport reach a guest', () => {
  const about = { seed: 3, map: SIM.RUSH, mages: 50, humans: ['F', 'W'] },
    host = SIM.create(about),
    guest = SIM.create(about),
    { x, z } = host.mages[1];
  setNet({ ids: ['host', 'g1'], ack: {}, gone: {}, lines: [], look: {}, eyes: {}, said: {}, saidAt: {}, sq: 0, rocks: [...host.rocks] });
  setWorld(host);
  host.ev = [{ t: 'shrine', id: 1, x, z, row: 4 }, { t: 'teleport', id: 1, x, z }];
  queueEvents();
  const s = snap(1);
  setWorld(guest);
  setNet({ rocks: [...guest.rocks], hist: [], lastSq: -1, lastEv: 7999, pend: null });
  setMeId(1);
  readSnap(s);
  assert.deepEqual(guest.ev.map(e => e.t), ['shrine', 'teleport']);
  assert.equal(guest.ev[0].row, 4);
  assert.equal(guest.mages[1].volley, SIM.TUNE.guarded[4].last);
  near(guest.ev[1].x, x, 0.02);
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
  for (const map of SIM.SHARED) {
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

const online = (rocks, more = {}) => ({ host: true, ids: ['host', 'g1', 'g2'], ack: {}, gone: {}, lines: [], look: {}, eyes: {}, said: {}, saidAt: {}, sq: 0, rocks: [...rocks], ...more });
const listening = guest => ({ rocks: [...guest.rocks], hist: [], lastSq: -1, lastEv: 7999, pend: null });
const receive = (guest, net, id, s) => {
  setWorld(guest);
  setNet(net);
  setMeId(id);
  readSnap(s);
};

test('a guest counts both sides but waits for fresh kill totals after each fall', () => {
  const start = { map: 3, humans: ['F', 'W'], teams: [0, 1] },
    host = SIM.create(start),
    guest = SIM.create(start),
    server = online(host.rocks),
    client = listening(guest);
  for (const sq of [4, 20, 24, 28, 40]) {
    const m = host.mages[1];
    if (sq === 24) Object.assign(m, { alive: true, down: false, back: 0 });
    else if (m.alive) SIM.fall(host, m, 0);
    setWorld(host);
    setNet(server);
    server.sq = sq;
    receive(guest, client, 1, snap(1));
    assert.deepEqual(standing(guest, 1), standing(host, 1));
    assert.deepEqual(sideKills(guest, 1, true), sq % 20 ? null : sideKills(host, 1));
  }
});

test('a guest can take an element and the next upgrade while down, once each', () => {
  for (const size of [0, 2]) {
    const start = { map: 3, humans: ['F', 'W'], teams: [0, 0], size },
      host = SIM.create(start),
      guest = SIM.create(start),
      m = host.mages[1],
      p = guest.mages[1],
      client = listening(guest),
      input = [7, 1, 0, 0, 0, 0, -1, 0],
      server = online(host.rocks, { gid: 7, rm: { peers: () => [{ peer: 'g1', presence: { i: input } }] } });
    const tick = () => {
      setWorld(host);
      setNet(server);
      SIM.step(host, hostInputs({ x: 0, z: 0 }), 1 / 60);
      server.sq++;
      receive(guest, client, 1, snap(1));
    };
    Object.assign(m, { lvl: 6, n: 3 });
    SIM.fall(host, m, -1);
    tick();
    assert.ok(!p.alive && p.down);
    assert.equal(p.back > 0, !size);
    assert.equal(p.lvl, 6);
    assert.deepEqual(p.offer, ['F', 'W', 'E']);
    input[6] = p.n;
    input[7] = 2;
    client.pend = [p.n, 2];
    tick();
    assert.equal(client.pend, null);
    assert.equal(p.picks, 'WE');
    tick();
    assert.equal(p.n, 4);
    assert.deepEqual(p.offer, m.offer);
    const upgrade = p.offer[0];
    input[6] = p.n;
    input[7] = 0;
    tick();
    assert.equal(p.up[upgrade], 1);
    assert.equal(p.max, m.max);
    assert.equal(p.alive, false);
  }
});

test('two teams: host and guest have the same sides, rocks and winner', () => {
  for (const [winner, id] of [[0, 1], [1, 2], [0, 2], [-1, 1]]) {
    const start = { seed: 6, map: 3, humans: ['F', 'W', 'E'], teams: [0, 0, 1] },
      host = SIM.create(start),
      guest = SIM.create(start),
      hostNet = online(host.rocks),
      guestNet = listening(guest);
    const read = () => {
      setWorld(host);
      setNet(hostNet);
      hostNet.sq++;
      receive(guest, guestNet, id, snap(id));
    };
    assert.deepEqual(guest.mages.map(m => [m.team, m.x, m.z]), host.mages.map(m => [m.team, m.x, m.z]));
    host.mages.forEach(m => (m.bot = true));
    for (let i = 0; i < 300; i++) {
      SIM.step(host, {}, 1 / 60);
      host.ev.length = 0;
      if (i % 3 === 0) read();
    }
    host.t = SIM.TUNE.two.until; // the last stand
    read();
    assert.deepEqual(guest.rocks.map(o => o.id), host.rocks.map(o => o.id));
    assert.equal(SIM.winningTeam(guest), undefined);
    for (const m of host.mages) if (m.alive && m.team !== winner) SIM.fall(host, m, -1);
    SIM.step(host, {}, 1 / 60);
    // The storm gets the winners too, and the first snapshot after the end was lost
    for (const m of host.mages) if (m.alive) SIM.fall(host, m, -1);
    read();
    assert.ok(guest.over);
    assert.equal(guest.mages[id].place, winner === host.mages[id].team ? 1 : 2);
    if (winner === host.mages[id].team) assert.equal(SIM.winningTeam(guest), winner);
    assert.equal(SIM.winningTeam(host), winner);
  }
});

test('a fallen guest never gets what is around an enemy, whatever they ask for', () => {
  const start = { seed: 3, map: 0, humans: ['F', 'W', 'E'], teams: [0, 0, 1] },
    host = SIM.create(start),
    [friend, me, enemy] = host.mages;
  for (const m of host.mages.slice(3)) Object.assign(m, { x: 0, z: m.team ? 60 : -60 });
  Object.assign(friend, { x: -60, z: 0 });
  Object.assign(enemy, { x: 60, z: 0 });
  me.alive = false;
  host.gems = [{ x: -60, z: 2 }, { x: 61, z: 2 }, { x: 1, z: 61 }];
  const ask = look => {
    host.ev = [{ t: 'cast', id: 2, a: 0, x: 60, z: 0 }];
    setWorld(host);
    setNet(online(host.rocks, { look: { 1: look }, eyes: { 1: look }, sq: 1 }));
    queueEvents();
    const guest = SIM.create(start);
    receive(guest, listening(guest), 1, snap(1));
    return guest;
  };
  const theirs = host.mages.findIndex((m, i) => i > 2 && m.team === 1);
  for (const look of [2, theirs, -1, 999]) {
    const guest = ask(look);
    assert.deepEqual(guest.gems.map(g => Math.round(g.x)), [-60], `asked for ${look}`);
    assert.equal(guest.ev.length, 0);
    assert.ok(!guest.mages[2].told);
  }
  // With no friend left it is a bot of the team
  friend.alive = false;
  assert.deepEqual(ask(2).gems, []);
  setWorld(host);
  setNet(online(host.rocks, { look: { 1: 2 } }));
  say(1, 3);
  assert.deepEqual([host.ev.at(-1).t, host.mages[host.ev.at(-1).id].team], ['say', 0], 'and the emoji goes there too');
});

test('the arrow to a friend far away in a crowd is right, because everyone travels often enough', () => {
  const start = { seed: 5, map: 0, humans: ['F', 'W'], teams: [0, 0] },
    host = SIM.create(start),
    guest = SIM.create(start),
    [friend, me] = host.mages,
    hostNet = online(host.rocks),
    guestNet = listening(guest);
  Object.assign(me, { x: -60, z: 0 });
  Object.assign(friend, { x: 40, z: 0, vx: 0, vz: 7 });
  for (let i = 0; i < 24; i++) {
    friend.z += 7 / 20; // a snapshot every twentieth of a second
    setWorld(host);
    setNet(hostNet);
    hostNet.sq++;
    receive(guest, guestNet, 1, snap(1));
    if (i < 4) continue;
    assert.ok(host.mages.filter(m => m.alive).length === 100 && guest.mages[0].alive);
    assert.ok(Math.hypot(guest.mages[0].tx - friend.x, guest.mages[0].tz - friend.z) < 1.5, `after ${i} snapshots`);
  }
});

test('who watches a mage sees it fall, also when the next one is far away', () => {
  const start = { seed: 3, map: 0, humans: ['F', 'W', 'E'], teams: [0, 0, 1] };
  /** What guest 1 hears of the fall of mage id, seen from far away. */
  const hears = (id, { look = id, alive = false, teams } = {}) => {
    const host = SIM.create({ ...start, teams }),
      { x, z } = Object.assign(host.mages[id], { x: 60, z: 0, alive: false });
    host.mages.forEach((m, i) => i !== id && Object.assign(m, { x: -60, z: 0 }));
    host.mages[1].alive = alive;
    host.ev = [{ t: 'die', id, by: 5, d: 0, x, z }];
    setWorld(host);
    setNet(online(host.rocks, { look: { 1: look }, eyes: { 1: look }, sq: 1 }));
    queueEvents();
    const guest = SIM.create({ ...start, teams });
    receive(guest, listening(guest), 1, snap(1));
    return guest.ev.map(e => [e.t, e.id]);
  };
  const { teams } = start;
  assert.deepEqual(hears(0, { teams }), [['die', 0]], 'a friend');
  assert.deepEqual(hears(2), [['die', 2]], 'anyone in a match without teams');
  // A changed program could ask for these
  assert.deepEqual(hears(2, { teams }), [], 'an enemy');
  assert.deepEqual(hears(2, { alive: true }), [], 'by who is still alive');
  assert.deepEqual(hears(2, { look: 0 }), [], 'somebody else');
});

test('a guest knows which friends wait to come back, where, and how far that is', () => {
  const start = { seed: 3, map: 0, humans: ['F', 'W', 'E'], teams: [0, 0, 1], size: 4 },
    host = SIM.create(start),
    guest = SIM.create(start),
    hostNet = online(host.rocks),
    guestNet = listening(guest),
    [friend, me, enemy] = host.mages;
  const read = ev => {
    host.ev = ev || [];
    setWorld(host);
    setNet(hostNet);
    queueEvents();
    hostNet.sq += 4;
    receive(guest, guestNet, 1, snap(1));
  };
  assert.equal(guest.mages.filter(m => m.team === 0).length, 4);
  Object.assign(friend, { x: 50, z: 8 });
  SIM.fall(host, friend, 2);
  SIM.fall(host, enemy, -1);
  friend.rise = 0.5;
  read();
  assert.deepEqual([guest.mages[0].alive, guest.mages[0].down], [false, true]);
  near(guest.mages[0].x, 50, 0.02);
  near(guest.mages[0].rise, 0.5, 0.02);
  assert.ok(!guest.mages[2].down, 'an enemy is not told');
  // My own mage, and then it stands up
  SIM.fall(host, me, 2);
  me.rise = 0.9;
  read();
  assert.deepEqual([guest.mages[1].down, guest.mages[1].place], [true, 0]);
  near(guest.mages[1].rise, 0.9, 0.02);
  Object.assign(me, { alive: true, down: false, xp: 3.5 });
  read([{ t: 'raise', id: 1, by: 6, x: me.x, z: me.z }, { t: 'share', id: 1, x: me.x, z: me.z, d: 40 }, { t: 'share', id: 6, x: me.x, z: me.z, d: 40 }]);
  assert.deepEqual([guest.mages[1].alive, guest.mages[1].down, guest.mages[1].xp], [true, false, 3]);
  assert.deepEqual(guest.ev.filter(e => ['raise', 'share'].includes(e.t)).map(e => [e.t, e.id, e.d]), [['raise', 1, undefined], ['share', 1, 40]]);
  // The whole team falls: nobody waits, and it has a place
  for (const m of host.mages) if (m.alive && m.team === 0) SIM.fall(host, m, -1);
  read();
  assert.ok(guest.mages.every(m => !m.down));
  assert.equal(guest.mages[1].place, SIM.teamsLeft(host) + 1);
});

test('a guest knows in how many seconds it comes back alone, and sees it happen', () => {
  const start = { seed: 3, map: 0, humans: ['F', 'W', 'E'], teams: [0, 0, 1] },
    host = SIM.create(start),
    guest = SIM.create(start),
    hostNet = online(host.rocks),
    guestNet = listening(guest);
  const read = () => {
    setWorld(host);
    setNet(hostNet);
    queueEvents();
    host.ev.length = 0;
    hostNet.sq += 4;
    receive(guest, guestNet, 1, snap(1));
  };
  host.mages = host.mages.slice(0, 3); // no bots, and the friend is far away
  guest.mages = guest.mages.slice(0, 3);
  host.mages.forEach((m, i) => Object.assign(m, { x: 30 * (i - 1), z: 0 }));
  SIM.fall(host, host.mages[1], 2);
  read();
  assert.deepEqual([guest.mages[1].alive, guest.mages[1].down, guest.mages[1].place], [false, true, 0]);
  near(guest.mages[1].back, SIM.TUNE.two.back, 0.1);
  guest.ev.length = 0;
  for (let i = 0; i < (SIM.TUNE.two.back + 0.1) * 60; i++) {
    SIM.step(host, {}, 1 / 60);
    setWorld(host);
    setNet(hostNet);
    queueEvents();
    host.ev.length = 0;
    if (i % 3 === 0) read();
  }
  read();
  assert.deepEqual([guest.mages[1].alive, guest.mages[1].down, guest.mages[1].back], [true, false, 0]);
  assert.ok(guest.ev.some(e => e.t === 'return' && e.id === 1));
  near(guest.mages[1].tx ?? guest.mages[1].x, host.mages[1].x, 0.05);
});

test('when the team is out a guest may watch anybody', () => {
  const start = { seed: 3, map: 0, humans: ['F', 'W', 'E'], teams: [0, 0, 1], size: 2 },
    host = SIM.create(start),
    [friend, me, enemy] = host.mages;
  Object.assign(enemy, { x: 60, z: 0 });
  host.gems = [{ x: 61, z: 2 }];
  const ask = () => {
    setWorld(host);
    setNet(online(host.rocks, { look: { 1: 2 }, eyes: { 1: 2 }, sq: 1 }));
    const guest = SIM.create(start);
    receive(guest, listening(guest), 1, snap(1));
    return guest;
  };
  Object.assign(friend, { x: -60, z: 0 });
  SIM.fall(host, me, 2);
  assert.equal(ask().gems.length, 0);
  SIM.fall(host, friend, 2);
  host.gems = [{ x: 61, z: 2 }];
  const guest = ask();
  assert.equal(guest.gems.length, 1);
  assert.ok(guest.mages[2].told);
});

test('everybody is told once when a bot takes over, also far away, and when the player is back', () => {
  const start = { seed: 3, map: 3, humans: ['F', 'W', 'E'] },
    host = SIM.create(start),
    guest = SIM.create(start),
    here = { host: true, g1: true, g2: true },
    rm = { peers: () => Object.keys(here).filter(id => here[id]).map(id => ({ peer: id, sameTab: id === 'host', presence: {} })) },
    hostNet = { rm, host: true, gid: 1, ids: ['host', 'g1', 'g2'], ack: {}, gone: {}, lines: [], look: {}, eyes: {}, said: {}, saidAt: {}, sq: 0, rocks: [...host.rocks] },
    play = frames => {
      const told = [];
      setWorld(host);
      setNet(hostNet);
      for (let i = 0; i < frames; i++) {
        hostInputs({ x: 0, z: 0 });
        queueEvents();
        told.push(...host.ev.map(e => [e.t, e.id]));
        host.ev.length = 0;
      }
      return told;
    };
  Object.assign(host.mages[1], { x: -30, z: -30 });
  Object.assign(host.mages[2], { x: 30, z: 30 });
  assert.deepEqual(play(200), []);
  here.g2 = false;
  assert.deepEqual(play(150), [], 'a short pause is not told');
  assert.deepEqual(play(300), [['left', 2]]);
  assert.ok(host.mages[2].bot);
  const s = snap(1);
  setWorld(guest);
  setNet({ rocks: [...guest.rocks], hist: [], lastSq: -1, lastEv: 7999, pend: null });
  setMeId(1);
  readSnap(s);
  assert.deepEqual(guest.ev.map(e => [e.t, e.id]), [['left', 2]]);
  here.g2 = true;
  assert.deepEqual(play(5), [['back', 2]]);
  assert.ok(!host.mages[2].bot);
  host.mages[2].alive = false;
  here.g2 = false;
  assert.deepEqual(play(300), [], 'no bot takes the place of who is out');
});
