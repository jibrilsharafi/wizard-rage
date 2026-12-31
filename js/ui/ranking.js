// The ranking at the end of a match: every mage, and what they did. While others still fight it goes on by itself.
import { $, esc, ic, show } from '../core/dom.js';
import { label } from '../core/label.js';
import { t } from '../core/lang.js';
import { number, ordinal } from '../core/place.js';
import { ranking } from '../core/ranking.js';
import { me, net, w } from '../core/state.js';

let from = 'end',
  drawn = '';

/** A guest knows what the others did only after the host has told, see snap() in js/net/host.js. */
const known = () => !net || net.host || w.ranked;

/** The button under your result. */
export const rankButton = () =>
  w.practice || w.duel || (w.teams && !(me().place > 0)) ? '' : `<button class="plain wide rank"${known() ? '' : ' hidden'}>${ic('rise')}<span>${t('Ranking')}</span></button>`;

/** What is counted, with its name. Only a team can bring somebody back. */
const columns = () =>
  [
    [t('kills'), m => m.kills],
    [t('damage'), m => m.dealt],
    [t('taken'), m => m.hurt],
    [t('healed'), m => m.cured],
    w.teams && [t('rescues'), m => m.raised],
  ].filter(Boolean);

const row = ({ m, place, mine, friend, rival }) =>
  `<tr class="${mine ? 'mine' : friend ? 'friend' : rival ? 'rival' : ''}"><td>${place ? ordinal(place) : '…'}</td><th scope="row"><b>${m.name === 'You' ? t('You') : esc(label(m))}</b><span>${[...m.picks].map(ic).join('')}${t('Lv {n}', { n: m.lvl })}</span></th>${columns()
    .map(([name, of]) => `<td data-name="${name}">${number(Math.round(of(m)))}</td>`)
    .join('')}</tr>`;

function draw() {
  const list = ranking(w, me()),
    left = w.over ? 0 : w.mages.filter(m => m.alive).length,
    page = `${left ? `<p class="note">${t(left === 1 ? '{n} mage still in the match' : '{n} mages still in the match', { n: left })}</p>` : ''}<table><thead><tr><td></td><th scope="col">${t('Mage')}</th>${columns()
      .map(([name]) => `<th scope="col">${name}</th>`)
      .join('')}</tr></thead><tbody>${list.map(row).join('')}</tbody></table>`;
  if (page !== drawn) $('rankBody').innerHTML = drawn = page;
}

/** Runs at every frame of a match: the button when the host has told, and the page while it is open. */
export function rankStep() {
  if (known()) for (const b of document.querySelectorAll('.rank[hidden]')) b.hidden = false;
  if (!$('ranking').hidden) draw();
}

export function initRanking() {
  addEventListener('click', e => {
    const b = e.target.closest('.rank');
    if (!b) return;
    from = b.closest('.screen').id;
    drawn = '';
    draw();
    show('ranking');
    $('ranking').scrollTop = 0; // from the first place, also when it was left further down
  });
  $('rankBack').onclick = () => show(from);
}
