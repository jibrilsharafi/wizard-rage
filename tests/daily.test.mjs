import test, { beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import { challenge, finishDaily, mark, resultOf, squares, streak, today, untilNext, weekday } from '../js/core/daily.js';
import { importSpells, mastered, mastery, recordSpell } from '../js/core/mastery.js';
import { save } from '../js/core/save.js';
import * as SIM from '../js/sim/index.js';

beforeEach(() => {
  for (const k of Object.keys(save)) delete save[k];
  Object.assign(save, { seen: [], wins: 0, runs: [] });
});
const played = (n, more = {}) => finishDaily({ n, won: false, place: 5, of: 30, kills: 2, time: 90, picks: 'FWE', ...more });

test('days change at midnight UTC and the first one is a Monday', () => {
  const first = Date.UTC(2026, 11, 28);
  assert.deepEqual([today(first), today(first - 1), today(first + 864e5)], [1, 0, 2]);
  assert.equal(new Date(first).getUTCDay(), 1);
  assert.deepEqual([1, 7, 8, 0].map(weekday), [0, 6, 0, 6]);
  assert.equal(untilNext(first + 1000), 864e5 - 1000);
});

test('the challenge of a day is always the same, and can be played', () => {
  assert.deepEqual(challenge(40), challenge(40));
  // Changing what a past day was would change what people shared: only on purpose
  assert.deepEqual(challenge(1), { ...challenge(1), duel: false, skill: 0 });
  for (let n = 1; n < 400; n++) {
    const c = challenge(n);
    assert.ok('FWE'.includes(c.element) && SIM.PET !== null && c.foe && Number.isInteger(c.seed));
    assert.deepEqual(SIM.cleanLaws(c.laws), c.laws, `day ${n}`);
    assert.ok(Object.keys(c.laws).length >= 1);
    if (!c.duel) assert.ok(SIM.BY_SIZE.includes(c.map));
  }
});

test('a week plays every map once, has two duels and never gets easier', () => {
  for (let week = 0; week < 30; week++) {
    const days = Array.from({ length: 7 }, (_, i) => challenge(week * 7 + 1 + i));
    assert.equal(new Set(days.filter(d => !d.duel).map(d => d.map)).size, 5);
    assert.equal(days.filter(d => d.duel).length, 2);
    for (let i = 1; i < 7; i++) assert.ok(days[i].skill >= days[i - 1].skill);
    const twists = days.filter(d => !d.duel).flatMap(d => Object.keys(d.laws));
    assert.equal(new Set(twists).size, twists.length, 'no twist twice in a week');
  }
});

test('only the first try counts, and the days in a row stop when one is missed', () => {
  assert.equal(played(5), true);
  assert.equal(played(5, { won: true, place: 1 }), false);
  assert.equal(resultOf(5).place, 5);
  assert.equal(played(4), false, 'a match that ends after a later one');
  played(6, { won: true, place: 1 });
  assert.deepEqual([streak(6), streak(7), streak(8)], [2, 2, 0]);
  assert.deepEqual([mark(5), mark(6), mark(7)], ['played', 'won', '']);
  played(9);
  assert.deepEqual([streak(9), save.daily.best, save.daily.played, save.daily.wins], [1, 2, 3, 1]);
  played(40);
  assert.deepEqual(Object.keys(save.daily.log), ['40'], 'old days are forgotten');
});

test('the squares tell how far you got, all green only for a win', () => {
  const green = r => squares(r).split('🟩').length - 1;
  assert.deepEqual([1, 2, 15, 30].map(place => green({ place, of: 30 })), [10, 9, 5, 0]);
  assert.equal(squares({ rounds: [true, false, true] }), '🟩🟥🟩');
});

test('a spell keeps its best medal', () => {
  assert.deepEqual(recordSpell('FFFW', 0), { spell: 'FFF', step: 1 });
  assert.equal(recordSpell('FFF', 1), null);
  assert.deepEqual(recordSpell('FFF', 3), { spell: 'FFF', step: 3 });
  assert.equal(recordSpell('FFF', 2), null);
  assert.equal(recordSpell('FF', 3), null, 'not a whole spell');
  recordSpell('EWF', 2);
  assert.deepEqual([mastery('FFF'), mastery('EWF'), mastered(), mastered(2), mastered(3)], [3, 2, 2, 2, 1]);
});

test('wins from before the medals count, as far as the history goes', () => {
  save.runs = [{ pl: 1, pk: 'FWEE', sk: 3 }, { pl: 1, pk: 'EEE', sk: 3, custom: 'Mine' }, { pl: 2, pk: 'WWW', sk: 3 }, { pl: 1, pk: 'FFFF', sk: 3, duel: [2, 0] }, { pl: 1, pk: 'WW', sk: 2 }];
  importSpells();
  assert.deepEqual(save.mastery, { FWE: 3, EEE: 1 });
});
