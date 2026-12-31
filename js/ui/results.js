// Death and end screens, and the match history.
import { label } from '../core/label.js';
import * as SIM from '../sim/index.js';
import { beep } from '../core/audio.js';
import { levelName, MAPS, SKILL, upIcon, upName } from '../core/content.js';
import { $, face, ic, show } from '../core/dom.js';
import { t } from '../core/lang.js';
import { countPeople } from '../core/people.js';
import { crowd, humansIn, ordinal } from '../core/place.js';
import { deathLine, teamLine, winLine } from '../core/quips.js';
import { mastered, recordSpell, SPELLS } from '../core/mastery.js';
import { MASTER, recordWin } from '../core/progress.js';
import { keepRun } from '../core/runs.js';
import { moodOfMatch, shareText } from '../core/share.js';
import { resultOf } from '../core/daily.js';
import { save, store } from '../core/save.js';
import { death, fresh, hits, me, net, setEnded, setWait, w } from '../core/state.js';
import { renderLobby, setLobKey } from '../net/lobby.js';
import { settle } from '../core/tally.js';
import { settleTeam, teamTitle } from '../core/team-result.js';
import { dailyText, settleDaily } from './daily.js';
import { again, demo } from './flow.js';
import { hud, spellName } from './hud.js';
import { drop } from './input.js';
import { drawTrophyButton, trophyLines } from './trophies.js';
import { initRanking, rankButton } from './ranking.js';
import { initWatch, openWatch } from './watch.js';
import { hideTip, mmss, shareButton } from './widgets.js';

/** Keeps the match and returns what is worth saying about it: records, then trophies. */
function addRun(p, T, by) {
  if (w.practice || p.saved) return '';
  p.saved = true;
  const note = keepRun(w, p, T, by, !!net);
  settleDaily(w, p, T);
  p.got = settle(w, p);
  countPeople(w, p, death?.up);
  drawTrophyButton();
  return note;
}

/** How long you were in the match, and what got you, in English. */
const lasted = () => (death ? death.at : w.t);
const lostTo = p => (death?.k ? death.k.name : death?.by === p.id ? 'Yourself' : 'Storm');

/** Counts the match of your team when its time has come. gone: you leave the game, or the next match starts. */
export function countTeam(gone = false) {
  const p = me();
  if (!p) return; // in the lobby before a match there is no mage, but the last death is still there
  if (settleTeam(w, p, { T: lasted(), by: death ? lostTo(p) : '', gone, online: !!net })) drawTrophyButton();
}

const PAUSE = 1.3; // seconds between the last fall and the end screen
/**
 * Runs at every frame after your team has won or is out. The end screen opens once, on who plays, fell or watches, and not on who
 * went back to the lobby. From there you can still watch the other squads.
 */
export function teamOver(dt) {
  countTeam();
  if (!$('lobby').hidden) w.told = true; // it is written there
  if (w.told || ['hud', 'dead', 'watch'].every(id => $(id).hidden)) return;
  w.after = (w.after || 0) + dt;
  if (w.after > PAUSE) finishMatch();
}

/** You fell and your team fights on: there is time for how it happened later, behind Back. Now watch who may come for you. */
export function waitForFriends() {
  showDeath();
  if (death?.by !== -2) openWatch('dead');
}

/** A friend brought you back: the match goes on, from any screen. */
export function backOnFeet() {
  fresh();
  setWait(0);
  drop();
  show('hud');
  hud(true);
}

function report(p, T, note) {
  const s = p.picks.slice(0, 3),
    left = 3 - s.length,
    level =
      p.picks.length > 3
        ? t('Level {n}, ultimate {name}', { n: p.lvl, name: t(SIM.ULT[SIM.recipe(p.picks)]) })
        : left
          ? t(left === 1 ? 'Level {n}, {left} more element to complete it' : 'Level {n}, {left} more elements to complete it', { n: p.lvl, left })
          : t('Level {n}', { n: p.lvl });
  return (
    trophyLines(p.got || []) +
    (note ? `<p class="best">${note}</p>` : '') +
    `<div class="st">${[
      w.teams
        ? p.place > 0 && (w.size ? [ordinal(p.place), t('of {n} teams', { n: SIM.teamsIn(w) })] : [`<span>${p.place === 1 ? t('Won') : t('Lost')}</span>`, crowd(w.mages.length, humansIn(w))])
        : [ordinal(p.place), crowd(w.mages.length, humansIn(w))],
      [mmss(T), t('survived')],
      [p.kills, t(p.kills === 1 ? 'kill' : 'kills')],
      [Math.round(p.dealt), t('damage')],
    ]
      .filter(Boolean)
      .map(([a, b]) => `<div><b>${a}</b>${b}</div>`)
      .join('')}</div>
  <div class="bd"><span class="ics">${[...p.picks].map(ic).join('')}</span><span><b>${spellName(p)}</b>${level}</span></div>` +
    (Object.keys(p.up).length
      ? `<div class="uc">${Object.keys(p.up)
          .map(k => `<span>${ic(upIcon(p, k))}${upName(p, k)[0]} ${p.up[k]}</span>`)
          .join('')}</div>`
      : '') +
    rankButton()
  );
}

/** What a win has just opened, one line each. */
function unlocks(got) {
  return [
    got.map !== null && t('{map} is open.', { map: MAPS[got.map] }),
    got.skill !== null && t('{skill} is open on {map}.', { skill: SKILL[got.skill], map: MAPS[w.map] }),
    got.rage !== null && t('{skill} is open on {map}.', { skill: levelName(MASTER, got.rage), map: MAPS[w.map] }),
    got.custom && t('You can build your own arena, it is after the last map.'),
  ]
    .filter(Boolean)
    .map(line => `<p class="opened">${ic('check')}${line}</p>`)
    .join('');
}

/** Which medal a spell has after this win. */
const spellLine = got =>
  got
    ? `<p class="opened step${got.step}">${ic('cup')}${
        got.step < 2
          ? t('First win with {spell}. {n} of {all} spells.', { spell: t(SIM.NAMES[got.spell]), n: mastered(), all: SPELLS.length })
          : t('First win with {spell} on {skill}.', { spell: t(SIM.NAMES[got.spell]), skill: SKILL[got.step] })
      }</p>`
    : '';

/** Play again, or the harder match that this win has opened. The next click plays it. */
function drawAgain(id, got) {
  $(id).hidden = !!net || !!w.practice;
  const harder = got && (got.rage ? levelName(MASTER, got.rage) : got.skill !== null && SKILL[got.skill]);
  if (harder) {
    if (got.rage) save.rageLevel = got.rage;
    else save.skill = got.skill;
    store();
  }
  face($(id), 'start', harder ? t('Try {skill}', { skill: harder }) : t('Play again'));
}

const drawGo = id => ($(id).className = net || w.practice ? 'big' : 'plain') && (net ? face($(id), 'arrow', t('Back to lobby')) : face($(id), 'house', t('Home')));

function drawShare(id, p, T) {
  $(id).hidden = !!w.practice;
  const daily = w.daily && resultOf(w.daily),
    text = daily ? dailyText(daily) : shareText(w, p, T, !!net);
  shareButton($(id), moodOfMatch(w, p).button, () => ({ text }));
}

export function showDeath() {
  const p = me(),
    k = death && death.k,
    T = lasted(),
    by = $('deadBy');
  setEnded(true);
  hideTip();
  drop();
  const quit = death?.by === -2;
  $('deadJoke').textContent = quit ? '' : deathLine(k?.picks, death?.by === p.id);
  by.textContent = k
    ? `${t('{name} got you, level {level} with {hp} health left', { name: k.name, level: k.lvl, hp: k.hp })} `
    : death && death.by === p.id
      ? t('Your own explosion got you')
      : quit ? t('You left the match') : t('The storm got you');
  if (k) {
    const s = document.createElement('span');
    s.innerHTML = [...k.picks].map(ic).join('');
    by.append(s);
  }
  // A fallen mage has no result before the team has one
  $('deadS').innerHTML = report(
    p,
    T,
    !w.teams
      ? addRun(p, T, lostTo(p))
      : quit
        ? t('Your team fights on. If it wins, you win too.')
        : net
          ? t('A friend can bring you back. If your team wins, you win too.')
          : t('A friend can bring you back. If you start again or leave now, it counts as lost.'),
  );
  const sum = {};
  for (const q of hits) if (T - q.at < 8) sum[q.by] = (sum[q.by] || 0) + q.d;
  const l = Object.entries(sum)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 4),
    mx = l.length ? l[0][1] : 1,
    ul = $('deadL');
  ul.textContent = '';
  for (const [id, v] of l) {
    const li = document.createElement('li'),
      n = document.createElement('span'),
      b = document.createElement('span'),
      i = document.createElement('i'),
      d = document.createElement('span'),
      m = w.mages[id];
    n.textContent = +id === p.id ? t('Yourself') : m ? label(m) : t('Storm, lava');
    i.style.width = (v / mx) * 100 + '%';
    b.append(i);
    d.textContent = Math.round(v);
    li.append(n, b, d);
    ul.append(li);
  }
  drawAgain('deadAgain');
  drawGo('deadGo');
  $('dead').classList.toggle('waits', !!w.teams);
  $('deadEye').className = w.teams ? 'big' : 'plain wide';
  $('deadAgain').className = w.teams ? 'plain wide' : 'big';
  if (w.teams) {
    $('deadGo').className = 'plain';
    $('deadShare').hidden = true;
  } else drawShare('deadShare', p, T);
  show('dead');
}

export function finishMatch() {
  const p = me(),
    won = p.place === 1;
  w.told = true;
  let news = '',
    got = null;
  if (won && !w.teams && !w.practice && !p.saved) {
    save.wins++;
    if (!net && !w.custom && !w.daily) news = unlocks((got = recordWin(w.map, w.skill, w.rage)));
    news += spellLine(recordSpell(p.picks, net || w.custom ? 0 : w.skill));
  }
  $('endT').textContent = w.teams ? teamTitle(w, p) : won ? t('You won!') : t('You placed {place}', { place: ordinal(p.place) });
  $('endJoke').textContent = w.teams ? teamLine(won) : won ? winLine() : '';
  $('endD').innerHTML = news + report(p, lasted(), w.teams ? p.note : won ? addRun(p, w.t, '') : '');
  drawAgain('endAgain', got);
  drawGo('endGo');
  drawShare('endShare', p, lasted());
  setEnded(true);
  hideTip();
  drop();
  show('end');
  if (won) beep(520, 1040, 0.6, 'triangle', 0.1);
  else if (w.teams) beep(300, 150, 0.6, 'triangle', 0.1);
}

/** With friends the way out is the lobby, so the group stays together. */
function goOn() {
  if (!net) {
    countTeam(true);
    return demo();
  }
  show('lobby');
  setLobKey('');
  renderLobby();
}

export function initResults() {
  $('deadGo').onclick = $('endGo').onclick = goOn;
  $('deadAgain').onclick = $('endAgain').onclick = again;
  initWatch(goOn);
  initRanking();
}
