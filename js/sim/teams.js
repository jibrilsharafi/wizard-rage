// Two teams in one match. A mage without a team, as in every other match, is an enemy of everyone.

/** True when mage a may hurt mage b. */
export const foes = (a, b) => a !== b && (a?.team === undefined || a.team !== b?.team);
/** True for two different mages of the same team. */
export const allies = (a, b) => a !== b && a?.team !== undefined && a.team === b?.team;
export const teamLeft = (w, team) => w.mages.filter(m => m.alive && m.team === team).length;

/**
 * The team that won, 0 or 1, or -1 when nobody was left. undefined while the match runs, and in every match without teams.
 * It is kept in the world the first time, because the storm can still get a winner after the end.
 */
export function winningTeam(w) {
  if (!w.teams || !w.over) return undefined;
  return (w.won ??= w.mages.find(m => m.alive)?.team ?? -1);
}

/** The team of each person as numbers that are always right, or null for a match without teams. */
export const cleanTeams = (teams, people) => (Array.isArray(teams) ? Array.from({ length: people }, (_, i) => (teams[i] === 1 ? 1 : 0)) : null);
/** Mages of a match with these people: the same number on both sides, and more than the map asks for when one side has many people. */
export function teamMages(mages, teams) {
  const moon = teams.filter(t => t === 1).length;
  return 2 * Math.max(Math.ceil(mages / 2), moon, teams.length - moon);
}
