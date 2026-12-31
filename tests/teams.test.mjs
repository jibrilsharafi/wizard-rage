import test from 'node:test';
import assert from 'node:assert/strict';
import { allies, cleanTeams, create, foes, step, teamMages, teamSum, winningTeam } from '../js/sim/index.js';
import { readSnap } from '../js/net/guest.js';
import { snap } from '../js/net/host.js';
import { setMeId, setNet, setWorld } from '../js/core/state.js';

test('without teams everyone is an enemy', () => {
  const w = create({ seed: 1, map: 3, player: 'F' }),
    [a, b] = w.mages;
  assert.ok(foes(a, b) && !allies(a, b) && !foes(a, a));
  assert.equal(w.teams, undefined);
  assert.equal(winningTeam({ ...w, over: true }), undefined);
});

test('both teams have the same number of mages, and people keep the team they chose', () => {
  for (const teams of [[0], [1, 1, 1], [0, 1, 0, 1], Array(16).fill(1)]) {
    const w = create({ seed: 5, map: 3, humans: teams.map(() => 'F'), teams });
    assert.deepEqual(w.mages.slice(0, teams.length).map(m => m.team), teams);
    assert.equal(w.mages.filter(m => m.team === 0).length, w.mages.filter(m => m.team === 1).length);
    assert.equal(w.mages.length, teamMages(12, teams));
  }
  assert.equal(teamMages(12, Array(16).fill(1)), 32);
  assert.equal(teamMages(7, [0, 1]), 8);
});

test('the teams that come from outside are always 0 or 1', () => {
  assert.deepEqual(cleanTeams([1, 'x', 5], 4), [1, 0, 0, 0]);
  assert.equal(cleanTeams(null, 4), null);
});

test('the winner stays the winner', () => {
  const w = { teams: true, over: false, mages: [{ alive: true, team: 1 }, { alive: false, team: 0 }] };
  assert.equal(winningTeam(w), undefined);
  w.over = true;
  assert.equal(winningTeam(w), 1);
  w.mages[0].alive = false;
  assert.equal(winningTeam(w), 1);
});

test('the bars of two teams count who stands: mages, health, and levels split between the elements', () => {
  const mage = (team, lvl, hp, picks, alive = true) => ({ team, lvl, hp, max: 100, picks, alive }),
    w = { mages: [mage(0, 6, 50, 'FFW'), mage(0, 4, 100, 'E'), mage(0, 9, 100, 'F', false), mage(1, 3, 80, 'WE')] };
  assert.deepEqual(teamSum(w, 0), { mages: 2, health: 150, levels: 10, F: 4, W: 2, E: 4 });
  assert.deepEqual(teamSum(w, 1), { mages: 1, health: 80, levels: 3, F: 0, W: 1.5, E: 1.5 });
  assert.equal(teamSum({ mages: [] }, 0).levels, 0);
});

test('a guest sees the same bars as the host', () => {
  const start = { seed: 3, map: 3, humans: ['F', 'W'], teams: [0, 1], size: 0 },
    host = create(start),
    guest = create(start);
  for (let n = 0; n < 300; n++) step(host, {}, 1 / 30);
  setWorld(host);
  setNet({ ids: ['host', 'g1'], ack: {}, gone: {}, lines: [], look: {}, eyes: {}, said: {}, saidAt: {}, sq: 4, rocks: [...host.rocks] });
  const s = snap(1);
  setWorld(guest);
  setNet({ rocks: [...guest.rocks], hist: [], lastSq: -1, lastEv: 7999, pend: null });
  setMeId(1);
  readSnap(s);
  for (const team of [0, 1]) {
    const a = teamSum(host, team),
      b = teamSum(guest, team);
    assert.ok(Math.abs(a.health - b.health) <= host.mages.length);
    assert.deepEqual({ ...b, health: 0 }, { ...a, health: 0 });
  }
  setNet(null);
  setMeId(0);
});
