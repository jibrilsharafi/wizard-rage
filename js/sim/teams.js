// Teams in one match: two halves of the map, or many squads of 2 or 4. A mage without a team, as in every other match, is an
// enemy of everyone.

/** How a match can be split: everyone alone, squads of 2, squads of 4, or two teams. */
export const SPLITS = [0, 2, 4, 'two'];
export const cleanSplit = v => (SPLITS.includes(v) ? v : 0);
/** What create() wants to know: the team each person asks for, and how many mages a squad has. */
export const teamsOf = (split, wishes) => (split ? { teams: wishes, size: split === 'two' ? 0 : split } : {});

/** True when mage a may hurt mage b. */
export const foes = (a, b) => a !== b && (a?.team === undefined || a.team !== b?.team);
/** True for two different mages of the same team. */
export const allies = (a, b) => a !== b && a?.team !== undefined && a.team === b?.team;
export const teamLeft = (w, team) => w.mages.filter(m => m.alive && m.team === team).length;
/** How strong a team is right now: the levels of who stands, each one worth less when it is hurt. */
export const teamForce = (w, team) => w.mages.reduce((sum, m) => (m.alive && m.team === team ? sum + (m.lvl * m.hp) / m.max : sum), 0);
/** The share of all the strength on the map that a team has, with two teams. Half when nobody is left. */
export function teamShare(w, team) {
  const ours = teamForce(w, team),
    all = ours + teamForce(w, 1 - team);
  return all ? ours / all : 0.5;
}
/** How many teams still have somebody standing. */
export const teamsLeft = w => new Set(w.mages.filter(m => m.alive).map(m => m.team)).size;
/** How many teams started the match. */
export const teamsIn = w => (w.size ? w.mages.length / w.size : 2);

/**
 * The team that won, or -1 when nobody was left. undefined while the match runs, and in every match without teams.
 * Who is about to come back alone still counts. It is kept in the world the first time, because the storm can still get a winner after the end.
 */
export function winningTeam(w) {
  if (!w.teams || !w.over) return undefined;
  return (w.won ??= w.mages.find(m => m.alive || m.back > 0)?.team ?? -1);
}

const MOST = 16; // squads people can choose from
/**
 * The team of each person. Of two teams everybody starts on the first. In squads, who asks for nothing or finds no room goes to
 * the first one that has some.
 */
export function seats(wishes, size) {
  if (!size) return wishes.map(team => (team === 1 ? 1 : 0));
  const people = Array(MOST).fill(0),
    sit = team => (people[team]++, team);
  return wishes
    .map(team => (Number.isInteger(team) && people[team] < size ? sit(team) : -1))
    .map(team => (team < 0 ? sit(people.findIndex(n => n < size)) : team));
}
/** How many squads to choose from in the lobby: a few, all those with people, and always one with room. */
export function choices(taken, most) {
  let n = Math.max(2, Math.min(4, most));
  while (n < MOST && (taken.includes(n - 1) || taken.some(team => team >= n))) n++;
  return n;
}
/** The team of each person as numbers that are always right, or null for a match without teams. */
export const cleanTeams = (teams, people, size) => (Array.isArray(teams) ? seats(Array.from({ length: people }, (_, i) => teams[i]), size) : null);

/** Mages of a match with these people: whole teams, all of the same size, and more than the map asks for when people need them. */
export function teamMages(mages, teams, size) {
  if (size) return size * Math.max(2, Math.ceil(mages / size), ...teams.map(team => team + 1));
  const moon = teams.filter(t => t === 1).length;
  return 2 * Math.max(Math.ceil(mages / 2), moon, teams.length - moon);
}
