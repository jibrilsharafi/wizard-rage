import test from 'node:test';
import assert from 'node:assert/strict';
import * as SIM from '../js/sim/index.js';
import { movesOf, noteMove } from '../js/core/moves.js';
import { fresh, setWatch, setWorld, watched, watchNext, watchPeople } from '../js/core/state.js';

const match = () => {
  const w = SIM.create({ seed: 3, map: 3, humans: ['F', 'W', 'E'] });
  for (const m of w.mages.slice(0, 3)) m.human = true;
  w.mages[0].alive = false;
  setWorld(w);
  fresh();
  return w;
};

test('watching starts from a person, not from the bot that won', () => {
  const w = match();
  setWatch(7);
  watchPeople();
  assert.equal(watched().id, 1);
  setWatch(2);
  watchPeople();
  assert.equal(watched().id, 2, 'it stays on a person');
  w.mages[1].alive = w.mages[2].alive = false;
  setWatch(7);
  watchPeople();
  assert.equal(watched().id, 7, 'only bots are left');
});

test('in a team you watch only the team, people first', () => {
  const w = SIM.create({ seed: 3, map: 3, humans: ['F', 'W', 'E'], teams: [0, 1, 0] });
  for (const m of w.mages.slice(0, 3)) m.human = true;
  w.mages[0].alive = false;
  setWorld(w);
  fresh();
  setWatch(1); // who beat you
  assert.equal(watched().id, 2);
  const seen = new Set();
  for (const step of [1, 1, 1, 1, 1, 1, -1, -1]) seen.add(w.mages[watchNext(step)].team);
  assert.deepEqual([...seen], [0]);
  w.mages[2].alive = false;
  setWatch(1);
  watchPeople();
  assert.deepEqual([watched().team, watched().human], [0, undefined], 'a bot of the team before a person of the other');
  for (const m of w.mages) if (m.team === 0) m.alive = false;
  assert.equal(watched(), undefined);
  w.mages[0].place = 2;
  assert.equal(watched().id, 1, 'anybody when the team is out');
});

test('the last moves of a mage, the same spell counted once', () => {
  const w = match();
  w.mages[1].picks = 'FW';
  for (const e of [
    { t: 'cast', id: 1 },
    { t: 'cast', id: 1 },
    { t: 'pick', id: 1, f: 'dmg' },
    { t: 'die', id: 5, by: 1 },
    { t: 'die', id: 6, by: -1 },
    { t: 'cast', id: 2 },
  ])
    noteMove(w, e);
  assert.deepEqual(movesOf(w, 1), [
    { kind: 'kill', what: 5, n: 1 },
    { kind: 'pick', what: 'dmg', n: 1 },
    { kind: 'cast', what: 'FW', n: 2 },
  ]);
  assert.deepEqual(movesOf(match(), 1), [], 'a new match starts from nothing');
});
