// When a team match counts for you. The team decides it, so it can end long after you fell, on any screen, or after you left.
import { t } from './lang.js';
import { keepRun } from './runs.js';
import { save } from './save.js';
import { settle } from './tally.js';

/** How the match of mage p ended, once it is over. */
export const teamTitle = p => t(p.place === 1 ? 'Your team won!' : 'Your team lost');

/**
 * Counts the match of mage p, and tells whether it did. It can be called at any time and as often as you like:
 * - when the match is over, the result is the one of the team, also for who fell before
 * - when a fallen mage goes away before that (gone: they leave the game, or the next match starts), it is lost
 * - in every other case nothing counts yet
 * The game is remembered by its number, because a page that reloads goes into the same match again.
 */
export function settleTeam(w, p, { T, by = '', gone = false }) {
  if (!w.teams || !p || save.teamGame === w.gid || !(w.over || (gone && !p.alive))) return false;
  save.teamGame = w.gid;
  p.note = keepRun(w, p, T, p.place === 1 ? '' : by, true);
  p.got = settle(w, p);
  return true;
}
