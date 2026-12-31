import test from 'node:test';
import assert from 'node:assert/strict';
import * as SIM from '../js/sim/index.js';
import { movesOf, noteMove } from '../js/core/moves.js';
import { sideKills, standing } from '../js/core/ranking.js';
import { fresh, friendly, setMode, setWatch, setWorld, sideOf, watched, watchGroups, watchNext, watchPeople } from '../js/core/state.js';

const match = () => {
  const w = SIM.create({ seed: 3, map: 3, humans: ['F', 'W', 'E'] });
  for (const m of w.mages.slice(0, 3)) m.human = true;
  w.mages[0].alive = false;
  setWorld(w);
  fresh();
  return w;
};

test('the score counts only standing mages, including hidden ones, without listing enemies', () => {
  const solo = match();
  assert.deepEqual(standing(solo), [11]);
  assert.equal(sideKills(solo), null);
  for (const size of [2, 4]) {
    const w = SIM.create({ map: 3, player: 'F', teams: [0], size });
    setWorld(w);
    const own = w.mages[0];
    own.alive = false;
    for (const m of w.mages) {
      if (m.team === 1) m.alive = false;
      if (m.team === 2) m.hid = true;
    }
    assert.deepEqual(standing(w, 0), [size - 1, 12 / size - 1]);
    assert.deepEqual(watchGroups().map(g => g.team), [0]);
    assert.equal(sideKills(w, 0), null);
    for (const m of w.mages) if (!m.team) m.alive = false;
    own.place = 2;
    setMode('match');
    setWatch(w.mages.find(m => m.team === 2).id);
    assert.deepEqual(standing(w, sideOf().team), [size, 12 / size - 2]);
    setMode('demo');
  }
});

test('two teams count the living and all kills from the blue side', () => {
  const w = SIM.create({ map: 0, mages: 100, player: 'F', teams: [1] });
  for (const team of [0, 1]) {
    const side = w.mages.filter(m => m.team === team);
    for (const m of side.slice(team ? 23 : 31)) Object.assign(m, { alive: false, down: true, back: 3 });
    side[0].kills = 2;
    side[49].kills = team + 4;
  }
  assert.deepEqual(standing(w, 1), [23, 31]);
  assert.deepEqual(standing(w, 0), [31, 23]);
  assert.deepEqual(sideKills(w, 1), [7, 6]);
  assert.equal(sideKills(w, 0, true), null);
  w.ranked = true;
  assert.deepEqual(sideKills(w, 0, true), [6, 7]);
  w.mages[0].kills = 90;
  assert.equal(sideKills(w, 0, true), null);
  assert.deepEqual(sideKills(w, 0), [6, 95]);
});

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

test('the list has a section for each team, people first, and the arrows follow it', () => {
  const w = SIM.create({ seed: 3, map: 3, humans: ['F', 'W', 'E'], teams: [0, 2, 2], size: 4 });
  for (const m of w.mages.slice(0, 3)) m.human = true;
  setWorld(w);
  setMode('match');
  fresh();
  const own = w.mages[0],
    mate = w.mages.find(m => m !== own && m.team === 0),
    foe = w.mages[1];
  own.alive = false;
  assert.deepEqual(watchGroups().map(g => [g.team, g.mages.length]), [[0, 3]], 'only your team while it fights');
  assert.equal(sideOf(), own);
  assert.deepEqual([friendly(own, mate), friendly(own, foe), friendly(own, own)], [true, false, false]);

  for (const m of w.mages) if (m.team === 0) m.alive = false;
  own.place = 9;
  const groups = watchGroups(),
    list = groups.flatMap(g => g.mages);
  assert.deepEqual(groups.map(g => g.team), [2, 1], 'the team with people, then by number');
  assert.deepEqual(list.slice(0, 2).map(m => m.id), [1, 2]);
  assert.ok(groups.every(g => g.mages.every(m => m.team === g.team)));
  setWatch(1);
  assert.equal(sideOf(), foe, 'blue is the team you follow');
  assert.deepEqual([friendly(foe, foe), friendly(foe, w.mages[2]), friendly(foe, groups[1].mages[0])], [true, true, false]);
  assert.deepEqual(list.map(() => watchNext(1)), [...list.slice(1), list[0]].map(m => m.id));
  assert.equal(watchNext(-1), list.at(-1).id);
  setMode('demo');
});

test('without teams the list has people and bots', () => {
  match();
  const groups = watchGroups();
  assert.deepEqual(groups.map(g => g.team), [undefined, undefined]);
  assert.deepEqual(groups[0].mages.map(m => m.id), [1, 2]);
  assert.ok(groups[1].mages.every(m => !m.human));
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
