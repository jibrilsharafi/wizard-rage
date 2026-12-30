// The pets on the home screen, under the first element: a tap changes yours. The same choice as in the online lobby.
import { PETS } from '../core/content.js';
import { $, ic } from '../core/dom.js';
import { t } from '../core/lang.js';
import { save, store } from '../core/save.js';
import { isOpen } from '../core/unlocks.js';
import { petPicture } from '../render/thumbs.js';
import { myPet } from './pets.js';
import { openBook, PET_TAB } from './guide.js';

/** Nothing to choose before the first pet opens, and a new player has enough to look at. */
export function drawPetRow() {
  const row = $('pets');
  row.classList.toggle('none', !myPet());
  if (!myPet()) return;
  row.innerHTML = Object.keys(PETS)
    .map(p => {
      const open = isOpen('pet', p),
        name = PETS[p][0];
      return `<button data-pet="${p}" class="${open ? '' : 'locked'}" aria-pressed="${p === myPet()}"${open ? '' : ` aria-label="${t('{name}, locked', { name })}"`}><img src="${petPicture(p)}" alt="">${open ? `<span>${name}</span>` : ic('lock')}</button>`;
    })
    .join('');
}

export function initPetRow() {
  $('pets').onclick = e => {
    const pet = e.target.closest('button')?.dataset.pet;
    if (!pet) return;
    if (!isOpen('pet', pet)) return openBook(PET_TAB); // it says how to win it
    save.pet = pet;
    store();
    drawPetRow();
    $('pets').querySelector(`[data-pet="${pet}"]`).focus({ preventScroll: true });
  };
}
