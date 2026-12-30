// When a team match counts for you. The team decides it, so it can end long after you fell, on any screen, or after you left.
import { t } from './lang.js';
import { countPeople } from './people.js';
import { ordinal } from './place.js';
import { keepRun } from './runs.js';
import { save } from './save.js';
import { settle } from './tally.js';
import { teamsLeft } from '../sim/teams.js';

/** How the match of mage p ended for its team, once it has a place. */
export const teamTitle = (w, p) =>
  p.place === 1 ? t('Your team won!') : w.size && p.place ? t('Your team placed {place}', { place: ordinal(p.place) }) : t('Your team lost');

/**
 * Counts the match of mage p, and tells whether it did. It can be called at any time and as often as you like:
 * - when the match is over, or nobody of the team stands, the result is the one of the team, also for who fell before
 * - when a fallen mage goes away before that (gone: they leave the game, or the next match starts), it is lost
 * - in every other case nothing counts yet, also for who is about to come back alone
 * Who leaves gets the place the team would have if it fell now. The game is remembered by its number, because a page that reloads goes into the same match again.
 */
export function settleTeam(w, p, { T, by = '', gone = false, online = true }) {
  if (!w.teams || !p || save.teamGame === w.gid || !(w.over || p.place || (gone && !p.alive && !(p.back > 0)))) return false;
  save.teamGame = w.gid;
  p.place ||= Math.max(2, teamsLeft(w));
  p.note = keepRun(w, p, T, p.place === 1 ? '' : by, online);
  p.got = settle(w, p);
  countPeople(w, p);
  return true;
}
