import test, { beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import { placed } from '../js/core/runs.js';
import { save } from '../js/core/save.js';
import { shareText } from '../js/core/share.js';
import { settleTeam, teamTitle } from '../js/core/team-result.js';
import { tally, won } from '../js/core/trophies.js';
import * as SIM from '../js/sim/index.js';
import { matches as history } from '../js/ui/history.js';

beforeEach(() => {
  for (const k of Object.keys(save)) delete save[k];
  Object.assign(save, { seen: [], wins: 0, runs: [], beaten: {}, mastery: {}, trophies: {} });
});

/** A match of two people on Sun and one on Moon, as seen by each device. */
function match(gid = 7) {
  const w = SIM.create({ seed: 3, map: 3, humans: ['F', 'W', 'E'], teams: [0, 0, 1] });
  w.gid = gid;
  w.t = SIM.TUNE.two.until; // the last stand
  for (const m of w.mages.slice(0, 3)) m.human = true;
  return w;
}
const fell = (w, ...ids) => ids.forEach(i => SIM.fall(w, w.mages[i], -1));
/** Every mage of the other team falls, or all of them. */
const end = (w, team) => {
  for (const m of w.mages) if (m.alive && m.team !== team) SIM.fall(w, m, -1);
  SIM.step(w, {}, 1 / 60);
  assert.ok(w.over);
};
const see = (w, i, more = {}) => settleTeam(w, w.mages[i], { T: 60, by: 'Storm', ...more });
const counts = () => [tally().teams, tally().teamWins, save.runs.map(q => q.team)];

test('a win of the team counts once, for who is alive and for who fell', () => {
  for (const i of [0, 1]) {
    save.runs = [];
    delete save.tally;
    const w = match(20 + i);
    fell(w, 1);
    assert.equal(see(w, i), false, 'the team fights on');
    end(w, 0);
    assert.equal(see(w, i), true);
    for (let k = 0; k < 3; k++) assert.equal(see(w, i, { gone: k > 0 }), false);
    assert.deepEqual(counts(), [1, 1, [1]]);
    assert.equal(save.runs[0].by, '', 'who won was not beaten');
  }
});

test('a defeat, also when nobody is left', () => {
  const w = match();
  end(w, 1);
  see(w, 0);
  assert.deepEqual([...counts(), save.runs[0].by], [1, 0, [0], 'Storm']);
  const none = match(8);
  end(none, -1);
  see(none, 2);
  assert.deepEqual(counts(), [2, 0, [0, 0]]);
});

test('who goes away after falling has lost, who does it alive has no result', () => {
  const w = match();
  assert.equal(see(w, 1, { gone: true }), false);
  fell(w, 1);
  assert.equal(see(w, 1), false, 'the host vanished, or the page only looks');
  assert.equal(see(w, 1, { gone: true }), true);
  assert.deepEqual(counts(), [1, 0, [0]]);
  // They come back with the code, and the team wins without them
  end(w, 0);
  assert.equal(see(w, 1), false);
  assert.deepEqual(counts(), [1, 0, [0]]);
});

test('who leaves while about to come back alone has no result, as who leaves alive', () => {
  const w = match();
  w.t = 20;
  fell(w, 0);
  assert.ok(w.mages[0].back > 0);
  assert.equal(see(w, 0, { gone: true }), false);
  assert.deepEqual(counts(), [0, 0, []]);
});

test('the next match starts before the end of this one', () => {
  const w = match(1),
    next = match(2);
  fell(w, 0, 1, 2);
  assert.equal(see(w, 0, { gone: true }), true);
  end(next, 0);
  assert.equal(see(next, 0), true);
  assert.deepEqual(counts(), [2, 1, [1, 0]]);
});

test('a page behind others counts the real result when the next match starts', () => {
  const w = match();
  fell(w, 1);
  end(w, 0);
  assert.equal(see(w, 1, { gone: true }), true);
  assert.deepEqual(counts(), [1, 1, [1]]);
});

test('a reload goes into the same match again, and it counts once', () => {
  // Every reload builds the world anew, with the same number
  const before = match(),
    after = match();
  end(before, 0);
  end(after, 0);
  assert.equal(see(before, 1), true, 'back before the end');
  assert.equal(see(after, 1), false, 'back after it');
  assert.deepEqual(counts(), [1, 1, [1]]);
});

test('a match without teams never comes here', () => {
  const w = SIM.create({ seed: 3, map: 3, humans: ['F', 'W'] });
  for (const m of w.mages.slice(1)) SIM.fall(w, m, 0);
  SIM.step(w, {}, 1 / 60);
  assert.ok(w.over && !w.teams);
  assert.equal(see(w, 0, { gone: true }), false);
  assert.equal(settleTeam(w, null, { T: 1 }), false);
  assert.deepEqual(save.runs, []);
});

test('teams are apart from the wins, the places and what a win opens', () => {
  const w = match();
  Object.assign(w.mages[0], { kills: 6, dealt: 900, lvl: 9, picks: 'FWE', hp: 20 });
  end(w, 0);
  see(w, 0);
  assert.deepEqual(Object.keys(save.trophies).sort(), ['friend', 'play1', 'team1']);
  const lost = match(8);
  end(lost, 1);
  see(lost, 0);
  assert.equal(tally().crowdKills, 6, 'the enemies come back, so these kills have a count of their own');
  const { matches, losses, bestKills, bestDamage, bestLevel, elements, done } = tally();
  assert.deepEqual({ matches, losses, bestKills, bestDamage, bestLevel, elements, done }, { matches: 0, losses: 0, bestKills: 0, bestDamage: 0, bestLevel: 0, elements: [], done: ['friend'] });
  assert.deepEqual([save.wins, save.beaten, save.mastery, won('second')], [0, {}, {}, undefined]);
});

test('records on a map look only at matches of the same kind', () => {
  const solo = { pl: 5, of: 12, mp: 3, k: 9, dd: 5000, lv: 4, pk: 'F', sk: 0 };
  save.runs = [solo];
  const w = match(),
    p = w.mages[0];
  Object.assign(p, { kills: 2, dealt: 100 });
  end(w, 1);
  see(w, 0);
  assert.equal(p.note, '', 'the first match in a team');
  const next = match(8);
  Object.assign(next.mages[0], { kills: 3, dealt: 50 });
  end(next, 0);
  see(next, 0);
  assert.equal(next.mages[0].note, 'Your most kills yet');
  assert.deepEqual(save.runs.map(placed), [false, false, true]);
  assert.equal(placed({ duel: [2, 0] }), false);
});

test('the history keeps team matches apart from places and win rate', () => {
  Object.assign(save, { wins: 1, runs: [{ pl: 1, of: 12, hu: 1, mp: 3, k: 2, dd: 100, t: 60, lv: 4, pk: 'F', sk: 0, at: 5, by: '' }] });
  tally().matches = 2;
  const w = match();
  Object.assign(w.mages[0], { kills: 7, dealt: 100 });
  end(w, 0);
  see(w, 0);
  const lost = match(8);
  end(lost, 1);
  see(lost, 0);
  const page = history();
  assert.match(page, /<b>2<\/b>matches/);
  assert.match(page, /<b>50%<\/b>win rate/);
  assert.match(page, /<b>2<\/b>most kills/);
  assert.match(page, /1 of 2 team matches won/);
  assert.match(page, /<b><span>Won<\/span><\/b>/);
  assert.match(page, /<b><span>Lost<\/span><\/b>/);
  assert.equal(page.match(/Two teams<\/span>/g).length, 2);
});

test('sharing tells about the team, not about a place', () => {
  const w = match();
  end(w, 0);
  assert.match(shareText(w, w.mages[1], 90, true), /^🏆 My team won in Wizard Rage! \(Courtyard, online, 9 bots, 3 humans\)/);
  const text = shareText(w, w.mages[2], 90, true);
  assert.match(text, /^💀 What a disgrace\. My team lost in Wizard Rage \(/);
  assert.match(text, /Can you do worse\?/);
});

test('in the lobby a death from the match before counts nothing, also when nobody caused it', async () => {
  const element = () => ({ getContext: () => ({}), classList: { toggle() {}, add() {}, remove() {} }, style: {}, addEventListener() {} });
  Object.assign(globalThis, { document: { getElementById: element, addEventListener() {}, querySelectorAll: () => [] }, matchMedia: () => ({ matches: false, addEventListener() {} }) });
  Object.assign(globalThis, { innerWidth: 390, innerHeight: 844, addEventListener() {}, self: 0, top: 0 });
  const { countTeam } = await import('../js/ui/results.js'),
    { me, setDeath, setMode, setWorld } = await import('../js/core/state.js');
  setWorld(match());
  setMode('demo');
  setDeath({ by: -1, k: null, at: 5 }); // the storm
  assert.equal(me(), null);
  countTeam();
  countTeam(true); // Home, or Start match
  assert.deepEqual(save.runs, []);
});

/** A match of squads of two: one person with a bot. */
function squads(gid = 30) {
  const w = SIM.create({ seed: 3, map: 3, humans: ['F'], teams: [0], size: 2 });
  w.gid = gid;
  w.mages[0].human = true;
  return w;
}
const out = (w, team) => w.mages.filter(m => m.alive && m.team === team).forEach(m => SIM.fall(w, m, -1));

test('a squad has its result when its last mage falls, while the others fight on', () => {
  const w = squads();
  fell(w, 0);
  assert.equal(see(w, 0, { online: false }), false, 'the friend can still bring them back');
  out(w, 0);
  assert.equal(w.over, false);
  assert.equal(see(w, 0, { online: false }), true);
  const [q] = save.runs;
  assert.deepEqual([q.pl, q.size, q.teams, q.team, q.mp], [6, 2, 6, 0, 3]);
  assert.equal(teamTitle(w, w.mages[0]), 'Your team placed 6th');
  assert.match(shareText(w, w.mages[0], 90), /^\S+ .*My team placed 6th of 6 in Wizard Rage \(Courtyard/);
  assert.match(history(), /Pairs<\/span>/);
});

test('who leaves a squad that still fights gets the place it would have now', () => {
  const w = squads();
  out(w, 1);
  out(w, 2);
  fell(w, 0);
  assert.equal(see(w, 0, { gone: true, online: false }), true);
  assert.deepEqual([save.runs[0].pl, save.runs[0].team], [4, 0]);
});

test('the best place of a squad is compared with squads of the same size only', () => {
  save.runs = [{ pl: 1, of: 12, mp: 3, k: 0, dd: 0, team: 1, at: 1 }, { pl: 2, of: 12, mp: 3, k: 0, dd: 0, team: 0, size: 4, teams: 3, at: 2 }];
  const w = squads(31);
  out(w, 0);
  see(w, 0);
  assert.equal(w.mages[0].note, '', 'the first match in a pair');
  const next = squads(32);
  for (const team of [1, 2, 3]) out(next, team);
  out(next, 0);
  see(next, 0);
  assert.equal(next.mages[0].note, 'Your best placement yet');
});
