// Everybody in the match in order, with what they did.
import { allies, twoTeams } from '../sim/index.js';

/** Those still fighting come first, then by place. Two teams share a place each, so there only what each mage did counts. */
export function ranking(w, own) {
  const all = twoTeams(w),
    place = m => (all ? 0 : m.place || 0);
  return [...w.mages]
    .sort((a, b) => place(a) - place(b) || b.kills - a.kills || b.dealt - a.dealt)
    .map((m, i) => ({ m, place: all ? i + 1 : place(m), mine: m === own, friend: allies(own, m), rival: all && m.team !== own.team }));
}
