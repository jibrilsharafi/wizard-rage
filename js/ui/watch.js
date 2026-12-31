// Watching the mages still alive: whom you follow, how they are doing and what they do.
import * as SIM from '../sim/index.js';
import { EL, upIcon, upName } from '../core/content.js';
import { $, esc, face, ic, show } from '../core/dom.js';
import { label } from '../core/label.js';
import { t } from '../core/lang.js';
import { movesOf } from '../core/moves.js';
import { sideKills, standing } from '../core/ranking.js';
import { friendly, me, net, setWatch, sideOf, w, watched, watchGroups, watchNext, watchPeople } from '../core/state.js';
import { did } from '../core/tally.js';
import { ultIcon } from '../core/ult-icons.js';
import { watchers } from '../net/host.js';
import { sayEmoji } from '../net/sync.js';
import { drawTrophyButton } from './trophies.js';
import { mmss } from './widgets.js';
import { aliveText, drawLead, eyesText, leftText, sayButtons, spellName, standText } from './hud.js';

let from = 'dead',
  goOn = () => {},
  drawn = '',
  listed = '', // the teams and the names in the list, in order
  titled = '',
  counted = '',
  finalTime = '',
  chosen = -1,
  open = false;
const roomy = matchMedia('(min-width: 900px) and (min-height: 521px)'); // the list has a place of its own, see results.css

/** Watches the mages still alive, only your team while it fights, from the screens after a fall or from the lobby. People come first. */
export function openWatch(screen) {
  if (w.over) return;
  from = screen;
  finalTime = '';
  watchPeople();
  open = roomy.matches;
  chosen = -1;
  show('watch');
  drawWatch();
}

/** Somebody else was chosen, from the list or with the arrows. */
function chose() {
  did('backseat');
  drawTrophyButton();
}

/** One move in words, with its icon. */
function moveLine(m, { kind, what, n }) {
  const [icon, text] = {
    cast: () => [ic(what[0]), spellName({ picks: what })],
    ult: () => [ultIcon(what), `${t(SIM.ULT[what])}!`],
    pick: () => (EL[what] ? [ic(what), t('Takes {name}', { name: EL[what] })] : [ic(upIcon(m, what)), t('Takes {name}', { name: upName(m, what)[0] })]),
    kill: () => [ic('skull'), t('Kills {name}', { name: esc(label(w.mages[what])) })],
  }[kind]();
  return `<li class="${kind}">${icon}<span>${text}</span>${n > 1 ? `<b>×${n}</b>` : ''}</li>`;
}

/** How the mage is doing. A guest knows it only after the host has told, see snap() in js/net/host.js. */
function sheet(m) {
  const known = !net || net.host || m.told,
    say = v => (known ? v : '…'),
    ult = m.picks.length > 3 && SIM.recipe(m.picks),
    wait = Math.ceil(Math.max(0, m.ucd));
  return (
    `<div class="bd"><span class="ics">${[...m.picks.slice(0, 3)].map(ic).join('')}</span><b>${spellName(m)}</b>${eyesText(watchers(m.id))}${
      ult ? `<span class="ready${known && !wait ? ' on' : ''}">${ultIcon(ult)}${say(wait ? `${wait} s` : ic('check'))}</span>` : ''
    }</div><div class="st">${[
      [say(m.kills), t(m.kills === 1 ? 'kill' : 'kills')],
      [say(Math.round(m.dealt)), t('damage')],
      [`${Math.max(1, Math.ceil(m.hp))}/${Math.round(m.max)}`, t('health')],
    ]
      .map(([a, b]) => `<div><b>${a}</b>${b}</div>`)
      .join('')}</div>` +
    `<div class="uc">${Object.keys(m.up)
      .filter(k => m.up[k])
      .map(k => `<span role="img" aria-label="${upName(m, k)[0]} ${m.up[k]}">${ic(upIcon(m, k))}${m.up[k]}</span>`)
      .join('')}</div>`
  );
}

const ours = () => from !== 'lobby' && !me().place;
const teamName = team => {
  if (ours() && team === me().team) return t('Your team');
  return w.size ? t('Team {n}', { n: team + 1 }) : t(team ? 'Moon' : 'Sun');
};

function score(team) {
  const left = standing(w, team);
  if (!w.teams) return aliveText(left[0]);
  const blue = teamName(team);
  if (w.size) return `<b>${blue} ${left[0]}/${w.size}</b> · ${leftText(left)}`;
  const pink = ours() ? t('Others') : teamName(1 - team),
    kills = sideKills(w, team, net && !net.host),
    total = i => kills ? `<small role="img" aria-label="${t(kills[i] === 1 ? '{n} kill' : '{n} kills', { n: kills[i] })}">${ic('skull')}${kills[i]}</small>` : '';
  return `<b>${total(0)}${blue} <strong>${left[0]}</strong></b> : <b><strong>${left[1]}</strong> ${pink}${total(1)}</b>`;
}

function stormText() {
  const wait = SIM.groundOf(w).wait - w.t;
  if (wait > 0) return t('Storm in {time}', { time: mmss(Math.ceil(wait)) });
  return w.ring > SIM.ringAt(w, Infinity) ? t('Storm closing') : t('Storm closed');
}

function drawScore() {
  const team = sideOf().team,
    counts = score(team),
    stand = SIM.twoTeams(w) && (SIM.untilStand(w) ? standText() : t('Last stand')),
    clock = w.over ? (finalTime ||= mmss(w.t)) : [mmss(w.t), stand, stormText()].filter(Boolean).join(' · ');
  if (counts !== counted) $('watchCount').innerHTML = counted = counts;
  if ($('watchTime').textContent !== clock) $('watchTime').textContent = clock;
  drawLead($('watchLead'), team);
}

/**
 * Everyone you can watch, team by team. The buttons are made again only when somebody falls or comes back, and in between they only
 * change: a button made again between press and release never gets the click.
 */
function drawList(k) {
  const box = $('watchList');
  box.hidden = !open || w.over || !k;
  if (box.hidden) return;
  const groups = watchGroups(),
    key = ours() + JSON.stringify(groups.map(g => [g.team, w.size, ...g.mages.map(m => [m.id, label(m)])])),
    side = sideOf();
  if (key !== listed) {
    listed = key;
    chosen = -1;
    box.innerHTML = groups
      .map(({ team, mages }) => {
        const name = team === undefined ? t(mages[0].human ? 'People' : 'Bots') : teamName(team);
        return `<h3 data-team="${team ?? ''}">${name}<span>${w.size ? `${mages.length}/${w.size}` : mages.length}</span></h3>${mages
          .map(m => `<button data-id="${m.id}"><b>${esc(label(m))}</b><span></span><i></i></button>`)
          .join('')}`;
      })
      .join('');
  }
  for (const b of box.querySelectorAll('button')) {
    const m = w.mages[b.dataset.id],
      level = t('Lv {n}', { n: m.lvl }),
      [, lv, bar] = b.children;
    if (lv.textContent !== level) lv.textContent = level;
    const health = Math.min(100, Math.ceil((m.hp / m.max) * 100)) + '%';
    if (bar.style.getPropertyValue('--p') !== health) bar.style.setProperty('--p', health);
    b.classList.toggle('friend', friendly(side, m));
    if (chosen !== k.id) b.setAttribute('aria-pressed', m === k);
    if (m === k && chosen !== k.id) b.scrollIntoView({ block: 'nearest' });
  }
  for (const h of box.querySelectorAll('h3')) h.classList.toggle('friend', h.dataset.team !== '' && +h.dataset.team === side.team);
  chosen = k.id;
}

/** What the line at the bottom says. */
function title(k) {
  if (w.over && w.teams) {
    const winner = SIM.winningTeam(w);
    return winner >= 0 ? t('{name} won the match', { name: teamName(winner) }) : t('Nobody won the match');
  }
  if (!k) return w.over ? t('Nobody won the match') : '';
  if (w.over) return t('{name} won the match', { name: label(k) });
  return label(k) + ' · ' + t('Lv {n}', { n: k.lvl }).replace(' ', '\u00a0');
}

/** How far your own mage is from coming back, or how far the nearest friend is. */
function drawRise(p) {
  const far = Math.min(...w.mages.filter(m => m.alive && SIM.allies(p, m)).map(m => Math.hypot(m.x - p.x, m.z - p.z)));
  $('lift').hidden = !p.down || (far === Infinity && !(p.back > 0));
  if ($('lift').hidden) return;
  const text = p.back > 0 ? t('Back in {n} s', { n: Math.ceil(p.back) }) : p.rise > 0.02 ? t('You are coming back...') : t('A friend can bring you back. The nearest is {n} m away.', { n: Math.round(far) }),
    [line, bar] = $('lift').children;
  if (line.textContent !== text) line.textContent = text;
  bar.style.setProperty('--p', `${p.rise * 100}%`);
}

/** Runs at every frame while you watch. When the match ends there is nobody else to watch, and the only way is the lobby. */
export function drawWatch() {
  drawScore();
  const k = watched(),
    text = `${k && w.teams && !w.over ? `<b class="side">${teamName(k.team)}</b>` : ''}<span>${k && !w.over ? ic('eye') : ''}${esc(title(k))}</span>`;
  if (titled !== text) $('watchT').innerHTML = titled = text;
  $('watchT').disabled = w.over || !k;
  const expanded = String(open && !w.over && !!k);
  if ($('watchT').getAttribute('aria-expanded') !== expanded) $('watchT').setAttribute('aria-expanded', expanded);
  drawList(k);
  for (const b of $('watch').querySelectorAll('[data-watch]')) b.hidden = w.over || !k;
  $('watch').classList.toggle('over', w.over || !k);
  drawRise(me());
  face($('watchX'), 'arrow', net && (w.over || from === 'lobby') ? t('Back to lobby') : t('Back'));
  $('watchSee').hidden = !k;
  $('cheer').hidden = !k || !net;
  if (!k || !$('pick').hidden) return;
  const page = `${sheet(k)}<ul aria-label="${t('Last moves')}">${movesOf(w, k.id).map(q => moveLine(k, q)).join('')}</ul>`;
  if (page !== drawn) $('watchSee').innerHTML = drawn = page;
}

/** leave: where the way out goes when there is nothing to go back to. */
export function initWatch(leave) {
  goOn = leave;
  $('cheer').innerHTML = sayButtons();
  $('cheer').onclick = e => {
    const b = e.target.closest('button');
    if (b && net) sayEmoji(+b.dataset.say);
  };
  $('deadEye').onclick = () => openWatch('dead');
  $('endEye').onclick = () => openWatch('end');
  $('watchX').onclick = () => (net && (w.over || from === 'lobby') ? goOn() : show(from));
  $('watchT').onclick = () => {
    open = !open;
    chosen = -1;
  };
  $('watchList').onclick = e => {
    const b = e.target.closest('button');
    if (!b) return;
    setWatch(+b.dataset.id);
    chose();
    open = roomy.matches;
  };
  for (const b of $('watch').querySelectorAll('[data-watch]')) b.onclick = () => (watchNext(+b.dataset.watch), chose());
  addEventListener('keydown', e => {
    if ($('watch').hidden || w.over || !/^Arrow(Left|Right)$/.test(e.code)) return;
    watchNext(e.code === 'ArrowLeft' ? -1 : 1);
    chose();
  });
}
