import test, { beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import { save } from '../js/core/save.js';
import { did, importHistory, settle, settleDuel, watchMatch } from '../js/core/tally.js';
import { award, reached, share, tally, TROPHIES, won } from '../js/core/trophies.js';
import { create, step } from '../js/sim/index.js';

beforeEach(() => {
  for (const k of Object.keys(save)) delete save[k];
  Object.assign(save, { seen: [], wins: 0, runs: [], beaten: {} });
  importHistory();
});

/** A bare match on Courtyard: you and one enemy six meters apart. */
function match(more = {}) {
  const w = create({ seed: 4, map: 3, player: 'F', pets: ['golem'], ...more });
  w.mages.length = 2;
  for (const k of ['rocks', 'areas', 'walls', 'pads', 'gems', 'hearts', 'shrines']) w[k] = [];
  Object.assign(w.mages[0], { x: 0, z: 0 });
  Object.assign(w.mages[1], { x: 6, z: 0 });
  return w;
}
const see = (w, ...ev) => {
  w.ev = ev;
  watchMatch(w, w.mages[0], 1 / 60);
};
const end = (w, place, more = {}) => {
  w.over = true;
  Object.assign(w.mages[0], { place, kills: 3, ...more });
  see(w);
  return settle(w, w.mages[0]).map(t => t.id);
};

test('a new player has nothing, and ids are unique', () => {
  assert.deepEqual(TROPHIES.filter(t => won(t.id)), []);
  assert.equal(new Set(TROPHIES.map(t => t.id)).size, TROPHIES.length);
  for (const t of TROPHIES) assert.equal(reached(t), 0, t.id);
});

test('the first match gives its trophy once', () => {
  assert.deepEqual(end(match(), 7), ['play1']);
  assert.deepEqual(end(match(), 7), []);
  assert.equal(tally().losses, 2);
});

test('a win counts its element, pet, health, kills and ultimate', () => {
  save.wins = 1;
  const got = end(match(), 1, { hp: 60, kills: 1, picks: 'FFFF' });
  assert.deepEqual(got.sort(), ['close', 'noult', 'peace', 'play1', 'win1']);
  assert.deepEqual([tally().elements, tally().pets], [['F'], ['golem']]);
});

test('no ultimate means you had one and kept it', () => {
  assert.ok(!end(match(), 1, { picks: 'FFF' }).includes('noult'));
  const w = match();
  see(w, { t: 'ult', id: 0, k: 'FFFF' });
  assert.ok(!end(w, 1, { picks: 'FFFF' }).includes('noult'));
  assert.ok(won('ult1'));
});

test('an arena you drew gives its own trophy and nothing else', () => {
  const drawn = mages => {
    const w = create({ seed: 4, player: 'F', custom: { grid: '.'.repeat(81), mages } });
    see(w, { t: 'gem', id: 0 }, { t: 'die', id: 1, by: 0 });
    return w;
  };
  assert.deepEqual(end(drawn(2), 1), [], 'one bot is not enough');
  assert.deepEqual(end(drawn(8), 2), []);
  assert.deepEqual(end(drawn(8), 1), ['arena']);
  assert.deepEqual([tally().matches, tally().losses, tally().kills, tally().gems, tally().bestKills], [0, 0, 0, 0, 0]);
});

test('only what you do counts', () => {
  const w = match();
  see(w, { t: 'gem', id: 0 }, { t: 'gem', id: 1 }, { t: 'steam', id: 1, by: 0 }, { t: 'magma', id: 0, by: 1 });
  assert.equal(tally().gems, 1);
  assert.deepEqual(tally().reactions, ['steam']);
});

test('two quick kills are a double, slow ones are not', () => {
  const w = match();
  w.t = 10;
  see(w, { t: 'die', id: 1, by: 0 });
  w.t = 14;
  see(w, { t: 'die', id: 1, by: 0 });
  assert.ok(!tally().done.includes('double'));
  w.t = 16;
  see(w, { t: 'die', id: 1, by: 0 });
  assert.ok(tally().done.includes('double'));
  assert.equal(tally().kills, 3);
});

test('the storm counts only outside its ring, lava does not', () => {
  const w = match();
  see(w, { t: 'die', id: 0, by: -1 });
  assert.ok(!tally().done.includes('storm'));
  w.mages[0].x = w.ring + 2;
  see(w, { t: 'die', id: 0, by: -1 });
  assert.ok(tally().done.includes('storm'));
});

test('bush time is one match long, and mist is not a bush', () => {
  const w = match();
  w.mages[0].hid = true;
  for (let i = 0; i < 600; i++) see(w);
  assert.ok(Math.abs(tally().bestBush - 10) < 0.1);
  w.mages[0].mist = 1;
  for (let i = 0; i < 600; i++) see(w);
  assert.ok(Math.abs(tally().bestBush - 10) < 0.1);
  const next = match();
  next.mages[0].hid = true;
  see(next);
  assert.ok(Math.abs(tally().bestBush - 10) < 0.1);
});

test('a real match tells who caused a reaction', () => {
  const w = match({ humans: ['W', 'F'], player: undefined });
  const [me, foe] = w.mages;
  Object.assign(me, { fx: 1, fz: 0, cd: 0 });
  foe.burn = 5;
  const by = [];
  for (let i = 0; i < 90; i++) {
    step(w, { 0: { x: 0, z: 0, fire: true } }, 1 / 60);
    by.push(...w.ev.splice(0).filter(e => e.t === 'steam').map(e => e.by));
  }
  assert.equal(by[0], 0);
});

test('older players get what their history proves and keep their look', () => {
  for (const k of Object.keys(save)) delete save[k];
  const run = { pl: 1, of: 12, hu: 1, k: 6, pk: 'EFF', by: '' };
  Object.assign(save, { seen: [], wins: 6, runs: [run, { ...run, pl: 2, k: 0 }], beaten: { 3: 2 }, hat: 2 });
  importHistory();
  for (const id of ['play1', 'win1', 'win5', 'kills5', 'second', 'hard']) assert.ok(won(id), id);
  assert.ok(!won('win25'));
  assert.deepEqual(save.kept, { pet: 'owl', hat: 2 });
  const before = structuredClone(save.tally);
  importHistory();
  assert.deepEqual(save.tally, before);
});

test('the platinum needs every other one', () => {
  for (const t of TROPHIES.slice(0, -2)) save.trophies[t.id] = 1;
  assert.deepEqual(award(), []);
  assert.equal(TROPHIES.at(-2).id, 'daily5');
  assert.equal(share(), Math.floor(((TROPHIES.length - 2) / TROPHIES.length) * 100));
  save.daily = { wins: 5 };
  award();
  assert.ok(won('platinum'));
  assert.equal(share(), 100);
});

/** A team match: you and a friend against one enemy. */
function teamMatch(size = 2) {
  const w = create({ seed: 4, map: 3, humans: ['F'], teams: [0], size });
  const [me] = w.mages,
    mate = w.mages.find(m => m !== me && m.team === 0);
  return { w, me, mate };
}
const finish = ({ w, me }) => {
  w.over = true;
  me.place = 1;
  see(w);
  return settle(w, me).map(t => t.id);
};

test('a team win has its own trophies: with the friend, alone, or from the ground', () => {
  assert.deepEqual(finish(teamMatch()).sort(), ['play1', 'team1']);
  const alone = teamMatch();
  alone.mate.alive = false;
  assert.deepEqual(finish(alone), ['carry']);
  const down = teamMatch(4);
  down.me.alive = false;
  assert.deepEqual(finish(down), ['fallenwin']);
  assert.deepEqual(finish(teamMatch(0)), ['splits']);
  assert.equal(tally().teamWins, 4);
  assert.equal(save.wins, 0);
});

test('a comeback starts the last stand with fewer mages and still wins', () => {
  const play = (behind, last) => {
    const m = teamMatch(0);
    m.w.mages.filter(o => o !== m.me && o.team === (behind ? 0 : 1)).slice(0, 2).forEach(o => (o.alive = false));
    m.w.t = 20;
    see(m.w);
    if (last) m.w.t = 90;
    see(m.w);
    // It looks only at the moment when the last stand begins
    for (const o of m.w.mages) o.alive = o === m.me || !behind === (o.team === 0);
    return finish(m);
  };
  assert.ok(!play(true, false).includes('comeback'), 'won before the last stand');
  assert.ok(!play(false, true).includes('comeback'), 'ahead');
  assert.ok(play(true, true).includes('comeback'));
});

test('kills with two teams have a trophy of their own', () => {
  const m = teamMatch(0);
  m.me.kills = 20;
  const got = finish(m);
  assert.ok(got.includes('crowd20') && !got.includes('kills5'));
  assert.deepEqual([tally().crowdKills, tally().bestKills], [20, 0]);
  const pair = teamMatch();
  pair.me.kills = 5;
  assert.ok(finish(pair).includes('kills5'), 'in a squad the enemies do not come back alone');
});

test('who falls after the match is won did not win from the ground', () => {
  const m = teamMatch();
  m.w.over = true;
  see(m.w);
  m.me.alive = false;
  assert.ok(!finish(m).includes('fallenwin'));
});

test('friends brought back and reactions made by two', () => {
  const { w, mate } = teamMatch();
  see(w, { t: 'raise', id: mate.id, by: 0 }, { t: 'raise', id: 0, by: mate.id }, { t: 'steam', id: 5, by: 0, d: 60 }, { t: 'steam', id: 5, by: 0 }, { t: 'magma', id: 5, by: mate.id, d: 60 });
  assert.deepEqual([tally().raises, tally().combos], [1, 1]);
  assert.ok(tally().done.includes('raised'));
});

test('duels give only their own trophies', () => {
  const ids = duel => settleDuel(duel).map(t => t.id);
  assert.deepEqual(ids({ won: false, skill: 3, lost: 2 }), []);
  assert.deepEqual(ids({ won: true, skill: -1, lost: 0 }), ['duel1']);
  assert.deepEqual(ids({ won: true, skill: 2, lost: 1 }), []);
  assert.deepEqual(ids({ won: true, skill: 2, lost: 0 }), ['duelclean']);
  assert.deepEqual(ids({ won: true, skill: 3, lost: 1 }), ['duelmaster']);
  assert.deepEqual([tally().duels, tally().duelWins, tally().matches], [5, 4, 0]);
});

test('what was already counted gives its trophies when a new version opens', () => {
  save.tally.duelWins = 25;
  importHistory();
  assert.ok(won('duel1') && won('duel25'));
});

test('Rush Hour has its own goals and never adds kills or jumps to the old ones', () => {
  const w = match({ map: 6, mages: 50 });
  see(w, { t: 'teleport', id: 1 }, { t: 'die', id: 1, by: 0 });
  assert.deepEqual(end(w, 2, { kills: 12 }), []);
  see(w, { t: 'teleport', id: 0 });
  assert.deepEqual(end(w, 1, { kills: 12 }), ['rush', 'express']);
  assert.deepEqual([tally().kills, tally().bestKills, tally().pads], [0, 0, 0]);
});

test('new collections need all six maps and old awards survive', () => {
  save.beaten = { 0: 3, 1: 3, 2: 3, 3: 3, 4: 3 };
  save.trophies.maps = 123;
  award();
  assert.equal(won('maps'), 123);
  assert.ok(!won('masters'));
  save.beaten[6] = 3;
  award();
  assert.ok(won('masters'));
});
