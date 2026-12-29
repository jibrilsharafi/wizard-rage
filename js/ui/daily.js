// The daily challenge on the home screen, and what you share about it.
import { EL, LAWS, lawText, levelName, MAP_NOTE, MAPS, PETS } from '../core/content.js';
import { challenge, finishDaily, mark, resultOf, squares, streak, today, untilNext, weekday } from '../core/daily.js';
import { $, face, ic } from '../core/dom.js';
import { t } from '../core/lang.js';
import { locale, ordinal } from '../core/place.js';
import { save } from '../core/save.js';
import { moodAt, moodOfDuel, opening, signs } from '../core/share.js';
import { ARENA, crowdOf, NAMES } from '../sim/index.js';
import { startDailyDuel } from './duel.js';
import { startDaily } from './flow.js';
import { showMode } from './modes.js';
import { beforeMatch } from './tutorial.js';
import { mmss, shareButton } from './widgets.js';

const LINK = 'https://jibrilsharafi.github.io/wizard-rage/#daily';
const PET_ICON = { owl: 'eye', elf: 'bow', wisp: 'hp', golem: 'guard' };
const MONDAY = 345600000; // the first Monday of 1970, only to write the names of the days
const dayLetter = i => new Date(MONDAY + i * 864e5).toLocaleDateString(locale, { weekday: 'narrow', timeZone: 'UTC' });
const dayName = i => new Date(MONDAY + i * 864e5).toLocaleDateString(locale, { weekday: 'long', timeZone: 'UTC' });

const left = () => {
  const m = Math.ceil(untilNext() / 6e4);
  return t('Next in {time}', { time: m < 60 ? `${m} min` : `${Math.floor(m / 60)} h ${m % 60} min` });
};
const days = n => t(n === 1 ? '{n} day in a row' : '{n} days in a row', { n });
const magesIn = c => (c.duel ? 2 : crowdOf(c.laws, ARENA[c.map].mages));
export const twistText = c => Object.entries(c.laws).map(([k, n]) => lawText(k, n)).join('. ');

const dailyMood = r => (r.rounds ? moodOfDuel(r.won) : moodAt(r.place, r.of));
/** What the share menu sends, without giving away more than the result. */
export const dailyText = r => {
  const c = challenge(r.n);
  return [
    opening(dailyMood(r), t('Wizard Rage, daily challenge {n}', { n: r.n })),
    `${c.duel ? t('Duel') : MAPS[c.map]}, ${levelName(c.skill)}: ${r.rounds ? t(r.won ? 'won' : 'lost') : t('{place} of {n}', { place: ordinal(r.place), n: r.of })}`,
    `${squares(r)}${r.rounds ? '' : ` ⚔️ ${r.kills}`}`,
    `${signs(r.picks)}${NAMES[r.picks.slice(0, 3)] ? ` ${t(NAMES[r.picks.slice(0, 3)])}` : ''}`,
    ...(streak(r.n) > 1 ? [`📅 ${days(streak(r.n))}`] : []),
    '',
    `${dailyMood(r).dare} ${LINK}`,
  ].join('\n');
};

/** The seven days of this week: won, played, missed, today and still to come. */
function week(n) {
  const from = n - weekday(n);
  return `<ol class="week">${Array.from({ length: 7 }, (_, i) => {
    const d = from + i,
      state = mark(d),
      what = d > n ? t('to come') : state === 'won' ? t('won') : state === 'played' ? t('played') : d === n ? t('today') : t('missed'),
      duel = challenge(d).duel;
    return `<li class="${state}${d === n ? ' now' : ''}${d > n ? ' later' : ''}" aria-label="${dayName(i)}, ${what}"><span>${dayLetter(i)}</span><i>${state === 'won' ? ic('cup') : state ? ic('check') : ic(duel ? 'swords' : 'mage')}</i></li>`;
  }).join('')}</ol>`;
}

function result(r) {
  const spell = NAMES[r.picks.slice(0, 3)];
  return `<div class="day-result${r.won ? ' won' : ''}"><b>${r.rounds ? t(r.won ? 'You won the duel!' : 'You lost the duel') : r.won ? t('You won!') : t('{place} of {n}', { place: ordinal(r.place), n: r.of })}</b><span class="squares" aria-hidden="true">${squares(r)}</span><small>${[
    !r.rounds && t(r.kills === 1 ? '{n} kill' : '{n} kills', { n: r.kills }),
    mmss(r.time),
    spell && t(spell),
  ]
    .filter(Boolean)
    .join(', ')}</small></div>`;
}

let drawn = '';
export function drawDaily() {
  const n = today(),
    c = challenge(n),
    r = resultOf(n),
    row = streak(n),
    key = [n, !!r, row].join();
  for (const b of document.querySelectorAll('[data-mode="daily"]')) b.classList.toggle('fresh', !r);
  if (drawn !== key) {
    drawn = key;
    $('daily').innerHTML = `<article class="challenge m${c.duel ? 'duel' : c.map}${r ? ' over' : ''}"><p class="top"><b>${t('Daily challenge {n}', { n })}</b><span id="dailyLeft"></span></p>
<h3>${c.duel ? t('Duel') : MAPS[c.map]}</h3><p class="what">${c.duel ? t('One on one, best of three') : MAP_NOTE[c.map]}</p>
<div class="pills"><span class="pill">${ic('rise')}${levelName(c.skill)}</span><span class="pill">${ic('mage')}${c.duel ? c.foe : t('{n} mages', { n: magesIn(c) })}</span>${
      c.duel ? '' : `<span class="pill">${ic(c.element)}${EL[c.element]}</span><span class="pill">${ic(PET_ICON[c.pet])}${PETS[c.pet][0]}</span>`
    }</div>
<ul class="twists">${Object.entries(c.laws)
      .map(([k, k2]) => `<li>${ic(LAWS[k][0])}<span>${lawText(k, k2)}</span></li>`)
      .join('')}</ul>${r ? result(r) : ''}</article>
<div class="week-row">${week(n)}<p><b>${row}</b><span>${days(row).replace(/^\d+\s*/, '')}</span></p></div>
${r ? '<div class="row"><button class="big" id="dailyShare"></button><button class="plain" id="dailyGo"></button></div>' : '<button class="big" id="dailyGo"></button><p class="hint" id="dailyNote"></p>'}`;
    face($('dailyGo'), 'start', r ? t('Play again') : t('Play'));
    $('dailyGo').onclick = playDaily;
    if (r) shareButton($('dailyShare'), dailyMood(r).button, () => ({ text: dailyText(r) }));
    else $('dailyNote').textContent = t('Same for everyone. Only the first try counts.');
  }
  $('dailyLeft').textContent = left();
}

/** Starts the challenge of today, after the tutorial for who is new. */
export function playDaily() {
  const c = challenge(today());
  beforeMatch(c.element, () => (c.duel ? startDailyDuel(c) : startDaily(c)));
}

/** Keeps the result of the challenge you are in. Leaving counts too, with the place you had. True when this try counted. */
export function settleDaily(w, p, time) {
  if (!w?.daily || !p) return false;
  return finishDaily({
    n: w.daily,
    won: p.place === 1,
    place: p.place || w.mages.filter(m => m.alive).length,
    of: w.mages.length,
    kills: p.kills,
    time: Math.round(time),
    picks: p.picks,
  });
}
export const settleDailyDuel = (n, { rounds, won, time, picks }) =>
  finishDaily({ n, won, rounds, place: won ? 1 : 2, of: 2, kills: rounds.filter(Boolean).length, time: Math.round(time), picks });

const fromLink = () => {
  if (location.hash !== '#daily') return;
  history.replaceState(null, '', location.pathname + location.search);
  save.mode = 'daily';
  showMode();
};

export function initDaily() {
  fromLink();
  addEventListener('hashchange', fromLink);
  drawDaily();
  setInterval(() => !document.hidden && !$('home').hidden && drawDaily(), 15000);
}
