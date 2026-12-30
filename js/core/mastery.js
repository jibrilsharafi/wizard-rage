// The spells you have won with: 1 for any win, 2 for a win on Hard, 3 for one on Master.
import { NAMES } from '../sim/constants.js';
import { placed } from './runs.js';
import { save } from './save.js';

export const SPELLS = Object.keys(NAMES);
/** By difficulty. Online, on your own arena and on Easy or Normal it is the first step. */
const STEP = [1, 1, 2, 3];
const note = (picks, skill) => {
  const spell = picks.slice(0, 3),
    n = STEP[skill] ?? 1;
  if (!NAMES[spell] || n <= mastery(spell)) return null;
  save.mastery[spell] = n;
  return { spell, step: n };
};

export const mastery = spell => save.mastery?.[spell] || 0;
/** How many spells have at least this step. */
export const mastered = (step = 1) => SPELLS.filter(s => mastery(s) >= step).length;

/** Keeps a win. Returns { spell, step } when it is a new step, or null. */
export const recordSpell = (picks, skill = 0) => ((save.mastery ??= {}), note(picks, skill));

/** Wins from before the spells were counted, as far as the match history remembers. */
export function importSpells() {
  if (save.mastery) return;
  save.mastery = {};
  for (const q of save.runs) if (q.pl === 1 && placed(q)) note(q.pk, q.custom ? 0 : q.sk);
}
importSpells();
