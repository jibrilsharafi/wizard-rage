// Alone, in squads or in two teams. One choice for the home screen and for the games you host.
import { SPLIT } from '../core/content.js';
import { save, store } from '../core/save.js';
import { ownChosen, selectedMap } from '../core/progress.js';
import { net } from '../core/state.js';
import { cleanSplit, RUSH, SPLITS } from '../sim/index.js';

/** Rush Hour is played alone, and with friends also in pairs or fours. */
const closed = k => !ownChosen() && selectedMap() === RUSH && (net ? k === 'two' : !!k);
export const mySplit = () => closed(cleanSplit(save.teams)) ? 0 : cleanSplit(save.teams);

export function drawSplit() {
  for (const row of document.querySelectorAll('.split'))
    for (const b of row.children) {
      b.disabled = closed(SPLITS.find(k => String(k) === b.dataset.split));
      b.setAttribute('aria-pressed', b.dataset.split === String(mySplit()));
    }
}

/** changed() runs after another choice. */
export function initSplit(changed) {
  for (const row of document.querySelectorAll('.split'))
    row.innerHTML = SPLITS.map(k => `<button data-split="${k}">${SPLIT[k]}</button>`).join('');
  addEventListener('click', e => {
    const b = e.target.closest('.split button');
    if (!b) return;
    save.teams = SPLITS.find(k => String(k) === b.dataset.split);
    store();
    drawSplit();
    changed();
  });
  drawSplit();
}
