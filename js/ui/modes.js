// Battle royale or duel: one switch, on the home screen and in Play online.
// The mode says what you play. The screen says against whom: bots at home, people in Play online.
import { ic } from '../core/dom.js';
import { t } from '../core/lang.js';
import { save, store } from '../core/save.js';

export const duelMode = () => save.mode === 'duel';

/** Shows the parts of the page made for the chosen mode. */
function draw() {
  for (const row of document.querySelectorAll('.modes'))
    for (const b of row.children) b.setAttribute('aria-pressed', (b.dataset.mode === 'duel') === duelMode());
  for (const part of document.querySelectorAll('[data-for]')) part.hidden = (part.dataset.for === 'duel') !== duelMode();
}

export function initModes(changed) {
  for (const row of document.querySelectorAll('.modes'))
    row.innerHTML = `<button data-mode="battle">${t('Battle royale')}</button><button data-mode="duel">${t('Duel')}</button>`;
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
    draw();
    changed();
  });
  draw();
}
