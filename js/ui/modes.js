// Battle royale, duel or daily challenge: one switch on the home screen, and the first two in Play online.
// The mode says what you play. The screen says against whom: bots at home, people in Play online.
import { ic } from '../core/dom.js';
import { t } from '../core/lang.js';
import { save, store } from '../core/save.js';

export const duelMode = () => save.mode === 'duel';
/** Only on the home screen: online there is no daily challenge. */
export const dailyMode = () => save.mode === 'daily';

/** Shows the parts of the page made for the chosen mode. */
function draw() {
  for (const row of document.querySelectorAll('.modes'))
    for (const b of row.children) b.setAttribute('aria-pressed', b.dataset.mode === modeOf(row));
  for (const part of document.querySelectorAll('[data-for]')) part.hidden = !part.dataset.for.split(' ').includes(modeOf(part));
}
const modeOf = part => (duelMode() ? 'duel' : dailyMode() && part.closest('#home') ? 'daily' : 'battle');
let redraw = () => {};
/** Shows a mode chosen by something else than the switch, such as a link. */
export function showMode() {
  draw();
  redraw();
}

export function initModes(changed) {
  redraw = changed;
  for (const row of document.querySelectorAll('.modes'))
    row.innerHTML = `<button data-mode="battle">${t('Battle royale')}</button><button data-mode="duel">${t('Duel')}</button>${
      row.closest('#home') ? `<button data-mode="daily">${t('Daily')}</button>` : ''
    }`;
  document.querySelector('.rules').innerHTML = [
    ['swords', t('One on one, best of three')],
    ['eye', t('You both choose in secret')],
    ['check', t('Every card works once per duel')],
    ['skull', t('Three kills win a round')],
  ]
    .map(([icon, text]) => `<li>${ic(icon)}<span>${text}</span></li>`)
    .join('');
  addEventListener('click', e => {
    const b = e.target.closest('.modes button');
    if (!b) return;
    save.mode = b.dataset.mode;
    store();
    showMode();
  });
  draw();
}
