// The history page. Matches: one line each, and the rest when you open it. People: how it went with everybody you met online.
import * as SIM from '../sim/index.js';
import { levelName, MAPS, SKILL, SPLIT, upIcon, upName } from '../core/content.js';
import { flag } from '../core/country.js';
import { $, esc, ic, show } from '../core/dom.js';
import { t } from '../core/lang.js';
import { people } from '../core/people.js';
import { crowd, locale, number, ordinal } from '../core/place.js';
import { placed } from '../core/runs.js';
import { save } from '../core/save.js';
import { tally } from '../core/trophies.js';
import { mmss } from './widgets.js';

const DAY = 864e5;
const midnight = at => new Date(at).setHours(0, 0, 0, 0);
/** "Today", "Yesterday", "24 December", with the year when it is another one. */
export function dayName(at, now = Date.now()) {
  const days = Math.round((midnight(now) - midnight(at)) / DAY);
  if (days === 0) return t('Today');
  if (days === 1) return t('Yesterday');
  const other = new Date(at).getFullYear() !== new Date(now).getFullYear();
  return new Date(at).toLocaleDateString(locale, { day: 'numeric', month: 'long', ...(other && { year: 'numeric' }) });
}
const clock = at => new Date(at).toLocaleTimeString(locale, { hour: '2-digit', minute: '2-digit' });

/** Older online matches did not keep how many were people. */
const rivals = q => (q.hu || q.sk >= 0 ? crowd(q.of, q.hu || 1) : t('{n} mages', { n: q.of }));

/** What got you: a name is never translated. */
const killer = by => (by === 'Yourself' ? t('Yourself') : by === 'Storm' ? t('Storm') : esc(by));

const tiles = list => `<div class="tiles">${list.map(([n, name]) => `<div><b>${n}</b>${name}</div>`).join('')}</div>`;

const pill = (icon, text) => `<span class="pill">${ic(icon)}${text}</span>`;

/** The place, the rounds of a duel, or how the team did. */
const outcome = q => (q.duel ? `${q.duel[0]} : ${q.duel[1]}` : q.team === undefined || q.size ? ordinal(q.pl) : `<span>${q.team ? t('Won') : t('Lost')}</span>`);

/** How hard it was, to read without opening the match: a color, one bar more for each step, and the name. */
function hardness(q) {
  if (q.sk < 0) return `<span class="hardness online">${ic('friends')}${t('Online')}</span>`;
  const step = q.rage ? 'rage' : q.sk;
  return `<span class="hardness" data-step="${step}"><i>${SKILL.map((_, k) => `<u${k <= q.sk ? ' class="on"' : ''}></u>`).join('')}</i>${levelName(q.sk, q.rage)}</span>`;
}

function match(q) {
  const mage = { picks: q.pk },
    ups = Object.entries(q.up || {}),
    ultimate = q.pk.length > 3 && SIM.ULT[SIM.recipe(q.pk)];
  return `<details class="match${q.pl === 1 ? ' first' : ''}"><summary><b>${outcome(q)}</b>${hardness(q)}<span class="picks">${[...q.pk].map(ic).join('')}</span></summary>
<div class="inside"><div class="pills">${q.duel ? pill('swords', t('Duel')) : pill('atlas', esc(q.custom ? t(q.custom) : MAPS[q.mp] || ''))}${q.team === undefined ? '' : pill('sun', ic('moon') + SPLIT[q.size || 'two'])}${q.daily ? pill('day', t('Daily')) : ''}${pill('mage', q.duel && q.foe ? esc(q.foe) : rivals(q))}${pill('past', clock(q.at))}<span class="pill">${t('Lv {n}', { n: q.lv })}</span></div>${tiles([
    q.duel ? [q.k, t(q.k === 1 ? 'round won' : 'rounds won')] : [q.k, t(q.k === 1 ? 'kill' : 'kills')],
    [number(Math.round(q.dd)), t('damage')],
    [mmss(q.t), t(q.duel ? 'of fighting' : 'survived')],
  ])}<dl>${[
    [t('Spell'), t(SIM.NAMES[q.pk.slice(0, 3)] || 'Unfinished')],
    ultimate && [t('Ultimate'), t(ultimate)],
    q.by && [t('Lost to'), killer(q.by)],
  ]
    .filter(Boolean)
    .map(([k, v]) => `<dt>${k}</dt><dd>${v}</dd>`)
    .join('')}</dl>${
    ups.length ? `<div class="pills">${ups.map(([k, n]) => pill(upIcon(mage, k), `${upName(mage, k)[0]} ${n}`)).join('')}</div>` : ''
  }</div></details>`;
}

export function matches() {
  const runs = save.runs;
  if (!runs.length) return `<p>${t('No matches yet. Every match you finish shows up here, saved on this device only.')}</p>`;
  const c = tally(),
    alone = runs.filter(q => placed(q) && !q.custom),
    best = key => Math.max(0, ...alone.map(q => q[key])),
    played = Math.max(c.matches, alone.length);
  let day = '';
  return (
    tiles([
      [number(played), t(played === 1 ? 'match' : 'matches')],
      [number(save.wins), t(save.wins === 1 ? 'win' : 'wins')],
      [`${Math.round((save.wins / (played || 1)) * 100)}%`, t('win rate')],
      [number(Math.max(c.bestKills, best('k'))), t('most kills')],
      [number(Math.round(Math.max(c.bestDamage, best('dd')))), t('most damage')],
      [Math.max(c.bestLevel, best('lv')), t('highest level')],
    ]) +
    (c.duels || c.teams
      ? `<div class="pills">${c.duels ? pill('swords', t('{won} of {all} duels won', { won: c.duelWins, all: c.duels })) : ''}${
          c.teams ? pill('sun', ic('moon') + t('{won} of {all} team matches won', { won: c.teamWins, all: c.teams })) : ''
        }</div>`
      : '') +
    runs
      .map(q => {
        const name = dayName(q.at),
          title = name === day ? '' : `<h3>${name}</h3>`;
        day = name;
        return title + match(q);
      })
      .join('')
  );
}

const score = ([a, b]) => `${number(a)} : ${number(b)}`;
const sum = (...pairs) => pairs.reduce((all, q) => [all[0] + q[0], all[1] + q[1]], [0, 0]);

/** One person: all the times you were against each other, then what they were made of. */
function met({ name, cc, at, duels, matches, team }) {
  const [mine, theirs] = sum(duels, matches),
    parts = [
      [t('Times met'), number(sum(duels, matches, team).reduce((a, b) => a + b))],
      duels[0] + duels[1] > 0 && [t('Duels'), score(duels)],
      matches[0] + matches[1] > 0 && [t('Matches'), score(matches)],
      team[0] + team[1] > 0 && [t('Same team'), t('{won} of {all} won', { won: team[0], all: team[0] + team[1] })],
    ].filter(Boolean);
  return `<li class="person${mine > theirs ? ' ahead' : ''}"><div><b>${esc(name)} ${flag(cc)}</b><small>${dayName(at)}</small></div>${
    mine + theirs ? `<strong aria-label="${t('You {mine}, {name} {theirs}', { mine, theirs, name: esc(name) })}">${score([mine, theirs])}</strong>` : ''
  }<p>${parts.map(([k, v]) => `<span>${k} <b>${v}</b></span>`).join('')}</p></li>`;
}

export function everyone() {
  const list = people();
  if (!list.length) return `<p>${t('Nobody yet. Play online, and everybody you meet shows up here with your score against them.')}</p>`;
  return `<p class="note">${t('Your points first, then theirs. In a duel the point goes to the winner, in a match to who lasts longer. A new name changes nothing, a new device is a new person.')}</p><ul class="people">${list.map(met).join('')}</ul>`;
}

function draw(tab) {
  for (const b of $('historyTabs').children) b.setAttribute('aria-pressed', b.dataset.tab === tab);
  $('historyBody').innerHTML = { matches, people: everyone }[tab]();
  $('history').scrollTop = 0;
}

export function initHistory() {
  $('historyTabs').onclick = e => {
    const b = e.target.closest('button');
    if (b) draw(b.dataset.tab);
  };
  $('toHistory').onclick = () => {
    show('history');
    draw('matches');
  };
}
