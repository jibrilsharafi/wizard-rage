import test, { beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import { countDuel, countPeople, myId, people, person } from '../js/core/people.js';
import { save } from '../js/core/save.js';
import * as SIM from '../js/sim/index.js';
import { everyone } from '../js/ui/history.js';

const LUCA = '1'.repeat(16),
  ADA = '2'.repeat(16);

beforeEach(() => {
  delete save.people;
  save.id = 'f'.repeat(16);
});

/** You, Luca and Ada in one match. */
function match(more = {}) {
  const w = SIM.create({ seed: 3, map: 3, humans: ['F', 'W', 'E'], ...more });
  [['Me', save.id], ['Luca', LUCA], ['Ada', ADA]].forEach(([name, who], i) => Object.assign(w.mages[i], { name, who, human: true, country: 'IT' }));
  return w;
}
const count = (w, up) => countPeople(w, w.mages[0], up);
const scores = id => {
  const { duels, matches, team } = person(id);
  return { duels, matches, team };
};

test('a device makes its number once', () => {
  delete save.id;
  const id = myId();
  assert.match(id, /^[0-9a-f]{16}$/);
  assert.equal(myId(), id);
  delete save.id;
  assert.notEqual(myId(), id, 'after Reset game it is a new person');
});

test('in a match the point goes to who lasts longer', () => {
  const w = match();
  w.mages[0].place = 5;
  // Luca was standing when you fell, and falls before the end screen opens
  w.mages[1].alive = false;
  count(w, [1, 7]);
  assert.deepEqual([person(LUCA).matches, person(ADA).matches], [[0, 1], [1, 0]]);
  const won = match();
  won.mages[0].place = 1;
  count(won, undefined);
  assert.deepEqual([person(LUCA).matches, person(ADA).matches], [[1, 1], [2, 0]]);
  assert.equal(people().length, 2, 'no bots and not yourself');
});

test('with teams you win or lose together, and the point goes to the team that wins', () => {
  const play = (teams, over, place) => {
    const w = match({ teams });
    Object.assign(w, { t: 100, over });
    if (over) w.won = place === 1 ? 0 : 1;
    w.mages[0].place = place;
    count(w);
  };
  play([0, 0, 1], true, 1);
  play([0, 0, 1], true, 2);
  play([0, 0, 1], false, 2); // you leave after a fall, the others fight on
  assert.deepEqual(scores(LUCA), { duels: [0, 0], matches: [0, 0], team: [1, 2] });
  assert.deepEqual(scores(ADA), { duels: [0, 0], matches: [1, 2], team: [0, 0] });
  const nobody = match({ teams: [0, 0, 1] });
  Object.assign(nobody, { over: true, won: -1 });
  nobody.mages[0].place = 2;
  count(nobody);
  assert.deepEqual(scores(ADA).matches, [1, 2], 'nobody won, so there is no point');
});

test('who left, who has no number and a second page of yours count nothing', () => {
  const w = match();
  w.mages[0].place = 1;
  w.mages[1].gone = true;
  w.mages[2].who = '';
  count(w);
  assert.deepEqual(people(), []);
  countDuel({ who: save.id, name: 'Me' }, true);
  countDuel({}, true);
  assert.deepEqual(people(), []);
});

test('a new name is the same person, and the last one you met comes first', () => {
  countDuel({ who: LUCA, name: 'Luca', country: 'IT' }, true);
  person(LUCA).at -= 1000;
  countDuel({ who: ADA, name: 'Ada', country: '' }, false);
  assert.deepEqual(people().map(q => q.name), ['Ada', 'Luca']);
  person(ADA).at -= 500;
  countDuel({ who: LUCA, name: 'Lucifer', country: 'IT' }, false);
  assert.deepEqual(people().map(q => [q.name, q.duels]), [['Lucifer', [1, 1]], ['Ada', [0, 1]]]);
});

test('only the last hundred are kept', () => {
  for (let i = 0; i < 105; i++) {
    countDuel({ who: String(i).padStart(16, '0'), name: `M${i}`, country: '' }, true);
    people()[0].at = i;
  }
  assert.equal(people().length, 100);
  assert.equal(person('0'.repeat(16)), undefined);
  assert.equal(people()[0].name, 'M104');
});

test('the page adds duels and matches, and a name cannot bring code', () => {
  assert.match(everyone(), /Nobody yet/);
  save.people = [{ id: LUCA, name: '<img>', cc: 'IT', at: Date.now(), duels: [4, 2], matches: [7, 9], team: [3, 1] }];
  const page = everyone();
  assert.ok(!page.includes('<img>'));
  assert.match(page, />11 : 11</);
  assert.match(page, /Times met <b>26</);
  assert.match(page, /Duels <b>4 : 2</);
  assert.match(page, /3 of 4 won/);
});
