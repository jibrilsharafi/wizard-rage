// What the host accepts from a guest. Anyone can write a program that sends other things, so every value is checked
// before the host uses it or passes it on.
import { BODIES, GRAVES, WORDS } from '../core/content.js';
import { cleanCountry } from '../core/country.js';
import { cleanPet } from '../sim/pets.js';
import { legalHand } from '../sim/duel.js';
import { cleanName } from './codec.js';

const text = v => (typeof v === 'string' ? v.slice(0, 80) : ''),
  whole = (v, low, high) => (Number.isInteger(v) ? Math.min(high, Math.max(low, v)) : low);

export const cleanElement = v => (['F', 'W', 'E'].includes(v) ? v : 'F');

const within = (v, list) => (Number.isInteger(v) && v >= 0 && v < list.length ? v : 0);
/** What others see of a person: [body, grave, last words]. */
export const cleanSelf = v => (Array.isArray(v) ? { body: within(v[0], BODIES), grave: within(v[1], GRAVES), words: within(v[2], WORDS) } : { body: 0, grave: 0, words: 0 });
/** The same, ready to be sent on. */
export const packSelf = ({ body, grave, words }) => [body, grave, words];
/** The team a person asks for, or -1 for any. Whether it exists, and has room, depends on the match: see seats() in js/sim/teams.js. */
export const cleanTeam = v => (Number.isInteger(v) && v >= 0 && v < 16 ? v : -1);

/** [game, number, x, z, cast, ultimate, choice number, choice, last event, keys, watched mage, emoji, watching], see sync.js. */
export const cleanInput = v =>
  Array.isArray(v)
    ? [
        whole(v[0], 0, 1e9),
        whole(v[1], 0, 7999),
        whole(v[2], -100, 100),
        whole(v[3], -100, 100),
        v[4] ? 1 : 0,
        v[5] ? 1 : 0,
        whole(v[6], -1, 999),
        whole(v[7], 0, 9),
        whole(v[8], 0, 7999),
        v[9] ? 1 : 0,
        whole(v[10], -1, 999),
        whole(v[11], 0, 9999),
        v[12] ? 1 : 0,
      ]
    : null;

/** A message of the chat, [number, text]: one line of at most 80 letters, without signs that hide or turn the text. Null when empty. */
export function cleanChat(v) {
  if (!Array.isArray(v) || typeof v[1] !== 'string') return null;
  const line = [...v[1].slice(0, 400).replace(/[^\P{C}\u200d]|[\p{Zl}\p{Zp}]/gu, ' ').replace(/\p{M}{3,}/gu, '')].slice(0, 80).join('').trim();
  return line ? [whole(v[0], 0, 1e9), line] : null;
}

/** The number a device gives itself, see js/core/people.js. Nothing when it is not one. */
export const cleanId = v => (typeof v === 'string' && /^[0-9a-f]{16}$/.test(v) ? v : '');

const FROM_GUEST = {
  me: cleanId,
  nm: v => cleanName(text(v)),
  el: cleanElement,
  cc: v => cleanCountry(text(v)),
  pet: cleanPet,
  self: v => packSelf(cleanSelf(v)),
  team: cleanTeam,
  chat: cleanChat,
  i: cleanInput,
  hand: v => (Array.isArray(v) && legalHand(v[2], []) ? [whole(v[0], 0, 1e9), whole(v[1], 1, 3), v[2]] : null),
  again: v => whole(v, 0, 1e9),
};

/** Keeps only the values that a guest may set, each one in its own limits. */
export const fromGuest = d =>
  Object.fromEntries(Object.entries(FROM_GUEST).flatMap(([k, clean]) => (Object.hasOwn(d || {}, k) ? [[k, clean(d[k])]] : [])));

const PHASES = ['wait', 'pick', 'show', 'fight', 'over'],
  pair = (v, clean) => (Array.isArray(v) ? [clean(v[0]), clean(v[1])] : [clean(), clean()]),
  hands = v => (Array.isArray(v) && legalHand(v[0], []) && legalHand(v[1], []) ? [v[0], v[1]] : null);
/** How a duel goes, as the device that decides tells it. Null when it makes no sense. */
export function cleanDuel(du) {
  if (!du || !PHASES.includes(du.phase)) return null;
  const clean = {
    id: whole(du.id, 0, 1e9),
    phase: du.phase,
    round: whole(du.round, 1, 3),
    wins: pair(du.wins, n => whole(n, 0, 2)),
    used: pair(du.used, list => (Array.isArray(list) ? list.slice(0, 3).filter(h => legalHand(h, [])) : [])),
    hands: hands(du.hands),
    ready: pair(du.ready, Boolean),
    again: pair(du.again, Boolean),
    tie: !!du.tie,
    left: whole(du.left, 0, 30),
    winner: du.winner === 1 ? 1 : 0,
  };
  return clean.phase === 'show' && !clean.hands ? null : clean;
}
