// The people you have met online and how it went between you, kept on this device only.
// Each device makes a number for itself and sends it to who plays with it. So a person is the same after a new name, and no server
// or account is needed. It proves nothing: a changed program can send the number of somebody else, and only spoil your own list.
import { allies, teamLeft, winningTeam } from '../sim/index.js';
import { save, store } from './save.js';

const KEPT = 100;

/** The number of this device, made the first time it goes online. */
export function myId() {
  if (!save.id) {
    save.id = [...crypto.getRandomValues(new Uint8Array(8))].map(n => n.toString(16).padStart(2, '0')).join('');
    store();
  }
  return save.id;
}

/** What is known about each person: { id, name, cc, at, duels, matches, team }. The last three are [you, they], or [won, lost] together. */
const list = () => (Array.isArray(save.people) ? save.people : (save.people = []));
/** The last one you met comes first. */
export const people = () => [...list()].sort((a, b) => b.at - a.at);
export const person = id => list().find(q => q.id === id);

/** One more result with a person. what is 'duels', 'matches' or 'team', good is true when the point is yours. */
function count({ who, name, country }, what, good) {
  if (!who || who === save.id) return; // an old version, or two pages on the same device
  let q = person(who);
  if (!q) list().push((q = { id: who, duels: [0, 0], matches: [0, 0], team: [0, 0] }));
  Object.assign(q, { name, cc: country || '', at: Date.now() });
  q[what][good ? 0 : 1]++;
  save.people = people().slice(0, KEPT);
}

/** A finished duel with the person { who, name, country }. */
export function countDuel(foe, won) {
  count(foe, 'duels', won);
  store();
}

/**
 * The end of a match for mage p. Between two people who does better is who lasts longer, or the one whose team does. With friends of
 * the team it is won or lost together. up: who was standing when p fell, as a list of ids. Who left the match counts nothing.
 */
export function countPeople(w, p, up = w.mages.filter(m => m.alive).map(m => m.id)) {
  const winner = winningTeam(w),
    better = m => (w.teams ? (w.over ? winner === m.team : teamLeft(w, m.team) > 0) : up.includes(m.id));
  for (const m of w.mages) {
    if (m === p || !m.human || m.gone) continue;
    if (allies(m, p)) count(m, 'team', p.place === 1);
    else if (winner !== -1) count(m, 'matches', p.place === 1 || !better(m));
  }
  store();
}
