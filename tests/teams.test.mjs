import test from 'node:test';
import assert from 'node:assert/strict';
import { allies, cleanTeams, create, foes, teamMages, winningTeam } from '../js/sim/index.js';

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
