// What a match with two teams tells you: that you come back, and that the last stand has begun. The seconds are over your mage, see overlay.js.
import { beep } from '../core/audio.js';
import { t } from '../core/lang.js';
import { w } from '../core/state.js';
import { twoTeams, untilStand } from '../sim/index.js';
import { toast, toastT } from './widgets.js';

/** Runs at every frame of a team match. */
export function standStep() {
  if (!twoTeams(w) || w.over) return;
  const said = (w.said ??= {});
  if (!untilStand(w)) {
    if (said.stand) return;
    said.stand = true;
    toast(t('The last stand. Now only a friend can bring you back.'), 3.5);
    beep(196, 294, 0.9, 'sawtooth', 0.07);
  } else if (!said.rule && w.t > 2 && toastT <= 0) {
    said.rule = true;
    toast(t('Who falls comes back, until the last stand.'), 3);
  }
}
