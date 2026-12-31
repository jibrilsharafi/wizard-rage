// In-match buttons, level menu and upgrade values.
import * as SIM from '../sim/index.js';
import { lawText, levelName, MAPS, PERK, pureText, trioText, ROM, SAY, SAY_NAME, STEP, STY, ULTD, UPS, upIcon, upName } from '../core/content.js';
import { $, face, ic } from '../core/dom.js';
import { decimals, t } from '../core/lang.js';
import { standing } from '../core/ranking.js';
import { me, net, w } from '../core/state.js';
import { ultIcon } from '../core/ult-icons.js';
import { stillPlaying, watchers } from '../net/host.js';
import { sayEmoji } from '../net/sync.js';
import { duelLine } from './duel.js';
import { countTeam } from './results.js';
import { demo } from './flow.js';
import { stopTutorial } from './tutorial.js';
import { openBook } from './guide.js';
import { showWhole } from './overview.js';
import { mmss } from './widgets.js';

export const spellName = p =>
  t(SIM.NAMES[p.picks.slice(0, 3)]) || [STEP[0][p.picks[0]], STEP[1][p.picks[1]]].filter(Boolean).join(' + ');

/** How many people watch a mage, or nothing. */
export const eyesText = n => (n ? `<span class="eyes" role="img" aria-label="${t('Watching: {n}', { n })}">${ic('eye')}${n}</span>` : '');
/** The six emojis, in the match and while you watch. */
export const sayButtons = () => SAY.map((s, i) => `<button data-say="${i}" aria-label="${SAY_NAME[i]}">${s}</button>`).join('');

export const aliveText = n => t('{n} of {all} alive', { n, all: w.mages.length });
const teamsLeft = ([ours, theirs]) =>
  w.size
    ? t(theirs === 1 ? '{ours} of your team alive, {n} team left' : '{ours} of your team alive, {n} teams left', { ours, n: theirs })
    : t('{ours} of your team alive, {theirs} of the others', { ours, theirs });
/** The same in few words. */
export const leftText = ([a, b]) =>
  w.size ? t(b === 1 ? '{n} team' : '{n} teams', { n: b }) : t('{n} alive', { n: w.teams ? `${a}\u00a0:\u00a0${b}` : a });
const sides = left =>
  `<span class="sides" role="img" aria-label="${teamsLeft(left)}"><b>${left[0]}</b>/${w.size}</span> · ${leftText(left)}`;

/** With two teams, how long the fallen still come back alone. */
export const standText = () => t('Last stand in {time}', { time: mmss(Math.ceil(SIM.untilStand(w))) });
const stand = () => (SIM.untilStand(w) ? `<span class="stand" role="img" aria-label="${standText()}">${ic('glass')}${mmss(Math.ceil(SIM.untilStand(w)))}</span>` : '');

const BARS = [
  ['rise', 'levels', 'levels', ['F', 'W', 'E']], // icon, number at the ends, what fills the bar, its pieces from the middle outwards
  ['hp', 'mages', 'health', ['health']],
];
/** With two teams, two bars that grow from the middle: levels by element, and health. The longer side is ahead. */
export function drawLead(box, team) {
  const hidden = !SIM.twoTeams(w);
  if (box.hidden !== hidden) box.hidden = hidden;
  if (hidden) return;
  const sums = [SIM.teamSum(w, team), SIM.teamSum(w, 1 - team)],
    html = BARS.map(([icon, count, fill, parts]) => {
      const most = Math.max(1, sums[0][fill], sums[1][fill]),
        half = (sum, i) =>
          `<span class="half ${i ? 'them' : 'us'}">${parts.map(k => `<i class="${k}" style="width:${Math.round((sum[k] / most) * 100)}%"></i>`).join('')}</span>`;
      return `<b>${sums[0][count]}</b>${half(sums[0], 0)}${ic(icon)}${half(sums[1], 1)}<b>${sums[1][count]}</b>`;
    }).join('');
  if (box.drawn === html) return;
  box.innerHTML = box.drawn = html;
  box.setAttribute(
    'aria-label',
    t('Your side: {mages} alive, {levels} levels. The other: {mages2} alive, {levels2} levels.', { mages: sums[0].mages, levels: sums[0].levels, mages2: sums[1].mages, levels2: sums[1].levels }),
  );
}

let hk = '',
  ultShown = '';

export function hud(force) {
  const p = me(),
    left = standing(w, p.team);
  drawLead($('lead'), p.team);
  const c = $('cast'),
    q = Math.max(0, p.cd) / SIM.spell(p.picks, p.up).cd;
  c.style.setProperty('--p', (1 - q) * 100 + '%');
  c.className = p.picks[0] + (p.cd > 0 ? ' wait' : '');
  const ct = p.cd > 0 ? decimals(p.cd.toFixed(1)) : '';
  if ($('cd').textContent !== ct) $('cd').textContent = ct;
  const U = $('ult');
  U.hidden = p.picks.length < 4;
  if (!U.hidden) {
    const u = Math.max(0, p.ucd),
      recipe = SIM.recipe(p.picks);
    if (recipe !== ultShown) {
      ultShown = recipe;
      $('ui').innerHTML = ultIcon(recipe);
      U.setAttribute('aria-label', t('Cast ultimate, {name}: {effect}', { name: t(SIM.ULT[recipe]), effect: ULTD[recipe] }));
      [...recipe].forEach((e, i) => U.style.setProperty(`--u${i}`, `var(--${e})`)); // its own elements around it
    }
    U.className = u > 0 ? 'wait' : '';
    U.style.setProperty('--p', (1 - u / SIM.ultCooldown(w, p)) * 100 + '%');
    const secs = u > 0 ? String(Math.ceil(u)) : '';
    if ($('ucd').textContent !== secs) $('ucd').textContent = secs;
  }
  const ping = net && !net.host && net.ping ? Math.round(net.ping / 10) * 10 : 0,
    eyes = w.duel ? 0 : watchers(p.id),
    xp = Math.floor(p.xp), // friends share halves
    k = [eyes, left, p.kills, p.picks, p.lvl, p.n, xp, p.max, ping, $('menu').hidden ? 0 : Math.floor(w.t), Math.ceil(SIM.untilStand(w)), w.duel && w.mages.map(m => m.lives)].join();
  if (k === hk && !force) return;
  hk = k;
  const kills = t(p.kills === 1 ? '{n} kill' : '{n} kills', { n: p.kills });
  $('talk').hidden = !net;
  $('back').hidden = !w.practice || !!w.lesson;
  $('alive').hidden = w.practice || !!w.lesson;
  $('alive').innerHTML = w.practice
    ? ''
    : w.duel ? `${duelLine()}${ping ? `<small>${ping} ms</small>` : ''}`
    : [w.size || !w.teams ? (w.teams ? sides(left) : leftText(left)) : stand(), p.kills && kills, ping && `${ping} ms`].filter(Boolean).join(' · ') + eyesText(eyes);
  $('lv').textContent = `${t('Lv {n}', { n: p.lvl })} ▾`;
  face($('quit'), w.practice && !w.lesson ? 'arrow' : 'leave', w.lesson ? t('Leave tutorial') : w.practice ? t('Back to guide') : t(w.duel ? 'Leave duel' : 'Leave match'));
  $('facts').innerHTML = w.practice || w.lesson
    ? `<b>${t(w.lesson ? 'Tutorial' : 'Practice')}</b>`
    : `<b>${w.duel ? t('Duel') : w.custom ? t('Custom arena') : MAPS[w.map]}, ${net ? t('online') : levelName(w.skill, w.rage)}</b><span>${w.duel ? duelLine() : w.teams ? teamsLeft(left) : aliveText(left[0])}, ${mmss(w.t)}</span>${SIM.untilStand(w) ? `<span>${standText()}</span>` : ''}<span>${kills}, ${t('{n} damage', { n: Math.round(p.dealt) })}</span>${w.laws ? `<span class="laws">${Object.entries(w.laws).map(([k, n]) => lawText(k, n, w.map)).join(' · ')}</span>` : ''}`;
  $('lv').style.setProperty('--x', ((w.practice && !w.lesson) || w.duel ? 100 : (p.xp / SIM.need(p.lvl)) * 100) + '%');
  $('ics').innerHTML = [...p.picks.slice(0, 3)].map(ic).join('');
  $('ups').innerHTML =
    `<li><span></span><b>${spellName(p)}</b><span>${(w.practice && !w.lesson) || w.duel ? '' : t('{n} XP', { n: `${xp}/${SIM.need(p.lvl)}` })}</span></li>` +
    [...'FWE']
      .filter(e => SIM.cnt(p, e))
      .map(
        e =>
          `<li>${ic(e)}<span>${STY[e]} ${ROM[SIM.cnt(p, e) - 1]}<br><span style="font-size:13px;color:var(--dim)">${PERK[e][SIM.cnt(p, e) - 1]}</span></span><span></span></li>`,
      )
      .join('') +
    (SIM.pure(p.picks) > 1 ? `<li>${ic(p.picks[0])}<span>${pureText(p.picks)}</span><span></span></li>` : '') +
    (SIM.trio(p) ? `<li><svg class="i" aria-hidden="true"><use href="#rate"/></svg><span>${trioText()}</span><span></span></li>` : '') +
    Object.keys(UPS)
      .map(k => {
        const n = p.up[k] || 0;
        return `<li class="${n ? '' : 'z'}"><svg class="i" aria-hidden="true"><use href="#${upIcon(p, k)}"/></svg><span>${upName(p, k)[0]} ${val(p, k, n)}</span><span class="pips">${[1, 2, 3, 4, 5].map(q => `<i class="${q <= n ? 'on' : ''}"></i>`).join('')}</span></li>`;
      })
      .join('');
}

// Exact before and after values for an upgrade card: the number, its decimals and how it is written
function stat(p, o, n) {
  const s = SIM.spell(p.picks, { ...p.up, [o]: n }),
    q = 1 + n * SIM.TUNE.up[o];
  return {
    dmg: [s.dmg * SIM.hitDamage(p.picks[0]) * SIM.pure(p.picks) * SIM.spellDamage(p.picks), 0, '{n}'],
    rate: [s.cd, 2, '{n} s'],
    range: [s.range, 0, '{n} m'],
    size: [s.size * 100, 0, '{n}%'],
    move: [4.7 * q, 1, '{n} m/s'],
    hp: [p.max + (n - (p.up.hp || 0)) * 22, 0, '{n}'],
    style: {
      F: [SIM.TUNE.style.heat * 100 * q, 1, t('{n}% per hit')],
      W: [SIM.flow({ ...p, up: { style: n } }), 0, t('{n} HP/s')],
      E: [SIM.TUNE.style.shield * SIM.cnt(p, 'E') * q, 0, t('{n} shield')],
    }[SIM.main(p)],
  }[o];
}

const val = (p, o, n) => {
  const x = stat(p, o, n);
  return x[2].replace('{n}', decimals(x[0].toFixed(x[1])));
};
export const change = (p, o, a, b) => `${decimals(stat(p, o, a)[0].toFixed(stat(p, o, a)[1]))} → ${val(p, o, b)}`;
/** Opens 'menu' (the match and your choices), 'opts' (sound, leave) or 'says' (emojis); anything else closes them. */
export const menu = id => {
  if (id) $('tip').hidden = true;
  for (const [panel, button] of [
    ['menu', 'lv'],
    ['opts', 'gear'],
    ['says', 'talk'],
  ]) {
    $(panel).hidden = panel !== id;
    $(button).setAttribute('aria-expanded', panel === id);
  }
  $('pick').style.visibility = id ? 'hidden' : '';
  if (id) hud(true);
};

export function initHud() {
  $('lv').onclick = () => menu($('menu').hidden ? 'menu' : '');
  $('talk').onclick = () => menu($('says').hidden ? 'says' : '');
  $('says').innerHTML = sayButtons();
  $('says').onclick = e => {
    const b = e.target.closest('button');
    if (!b || !net) return;
    sayEmoji(+b.dataset.say);
    menu('');
  };
  $('gear').onclick = () => menu($('opts').hidden ? 'opts' : '');
  $('seeMap').onclick = () => {
    menu('');
    showWhole(true);
  };
  $('quit').onclick = () => {
    if (w.practice && !w.lesson) return openBook();
    // This device runs the match: the host's mage falls, and the others play on
    if (!w.duel && stillPlaying().length) {
      if (me().alive || me().back > 0) SIM.fall(w, me(), -2);
      return menu('');
    }
    stopTutorial();
    countTeam(true);
    demo();
  };
  // A clicked button keeps the keyboard focus, and then Space would press it again instead of casting
  $('hud').addEventListener('click', e => {
    if (e.detail) e.target.closest('button')?.blur();
  });
}
