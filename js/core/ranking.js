// Everybody in the match in order, with what they did.
import { allies, teamLeft, teamsLeft, twoTeams } from '../sim/index.js';

/** Alive in all, on each side, or in one squad and how many squads remain. */
export function standing(w, team) {
  if (!w.teams) return [w.mages.filter(m => m.alive).length];
  return [teamLeft(w, team), w.size ? teamsLeft(w) : teamLeft(w, 1 - team)];
}

/** A guest needs a full ranking. A single packed kill count stops at 90. */
export function sideKills(w, team, guest) {
  if (!twoTeams(w) || (guest && !w.ranked)) return null;
  const kills = [0, 0];
  for (const m of w.mages) {
    if (guest && m.kills >= 90) return null;
    kills[m.team === team ? 0 : 1] += m.kills;
  }
  return kills;
}

/** Those still fighting come first, then by place. Two teams share a place each, so there only what each mage did counts. */
export function ranking(w, own) {
  const all = twoTeams(w),
    place = m => (all ? 0 : m.place || 0);
  return [...w.mages]
    .sort((a, b) => place(a) - place(b) || b.kills - a.kills || b.dealt - a.dealt)
    .map((m, i) => ({ m, place: all ? i + 1 : place(m), mine: m === own, friend: allies(own, m), rival: all && m.team !== own.team }));
}
