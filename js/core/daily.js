// The daily challenge: the same match or duel for everybody, made from the number of the day. No server is needed.
// It starts at midnight UTC, gets harder from Monday to Sunday, and only the first try counts.
import { BOTS, BY_SIZE } from '../sim/constants.js';
import { PET_KINDS } from '../sim/pets.js';
import { save, store } from './save.js';

const DAY = 864e5,
  FIRST = Date.UTC(2026, 11, 28) / DAY, // challenge number 1, a Monday
  KEEP = 14, // days kept in the log
  SQUARES = 10;
/** From Monday to Sunday: a match or a duel, the difficulty and how many twists. */
export const WEEK = [
  { duel: false, skill: 0, twists: 1 },
  { duel: false, skill: 1, twists: 1 },
  { duel: true, skill: 1, twists: 1 },
  { duel: false, skill: 1, twists: 2 },
  { duel: false, skill: 2, twists: 2 },
  { duel: true, skill: 2, twists: 1 },
  { duel: false, skill: 3, twists: 2 },
];
/* How strong each twist is. A duel has no map to change. */
const TWISTS = { ready: 1, swift: 1, quick: 1, feast: 1, ult: 1, boom: 1, power: 2, storm: 2, lava: 1, crystal: 1, crowd: 2, hearts: 1 },
  DUEL_TWISTS = ['swift', 'quick', 'boom', 'power', 'ult'];

/** Numbers from 0 to 1 that are the same on every device. */
export const dice = seed => () => {
  seed = (seed + 0x9e3779b9) | 0;
  let t = Math.imul(seed ^ (seed >>> 16), 0x21f0aaad);
  t = Math.imul(t ^ (t >>> 15), 0x735a2d97);
  return ((t ^ (t >>> 15)) >>> 0) / 4294967296;
};
const shuffled = (list, random) => {
  const a = [...list];
  for (let i = a.length; i > 1;) {
    const j = Math.floor(random() * i--);
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
};

export const today = (now = Date.now()) => Math.floor(now / DAY) - FIRST + 1;
/** Milliseconds before the next challenge. */
export const untilNext = (now = Date.now()) => DAY - (now % DAY);
export const weekday = n => (((n - 1) % 7) + 7) % 7;

/** Everything about the challenge of a day. A week plays every map once and never the same twist twice in a match. */
export function challenge(n) {
  const day = weekday(n),
    { duel, skill, twists } = WEEK[day],
    week = dice(Math.floor((n - 1) / 7) * 7919 + 11),
    maps = shuffled(BY_SIZE, week),
    forMatch = shuffled(Object.keys(TWISTS), week),
    forDuel = shuffled(DUEL_TWISTS, week),
    before = WEEK.slice(0, day).filter(d => d.duel === duel),
    from = before.reduce((sum, d) => sum + d.twists, 0),
    kinds = (duel ? forDuel : forMatch).slice(from, from + twists),
    own = dice(n * 104729 + 5);
  return {
    n,
    duel,
    skill,
    map: maps[before.length],
    laws: Object.fromEntries(kinds.map(k => [k, TWISTS[k]])),
    element: 'FWE'[Math.floor(own() * 3)],
    pet: PET_KINDS[Math.floor(own() * PET_KINDS.length)],
    foe: BOTS[Math.floor(own() * BOTS.length)],
    seed: Math.floor(own() * 1e6),
  };
}

const log = () => (save.daily ??= { last: null, best: 0, streak: 0, played: 0, wins: 0, log: {} });
/** The result of a day, or null. */
export const resultOf = (n = today()) => (save.daily?.last?.n === n ? save.daily.last : null);
/** Days in a row, today or up to yesterday. */
export const streak = (n = today()) => (save.daily?.last && save.daily.last.n >= n - 1 ? save.daily.streak : 0);
/** What happened on a day of the last two weeks: 'won', 'played' or ''. */
export const mark = n => save.daily?.log?.[n] || '';

/** Keeps the first result of a day. False when that day already has one, or is older than the last one played. */
export function finishDaily(result) {
  const d = log(),
    { n } = result;
  if (d.last && d.last.n >= n) return false;
  d.streak = d.last?.n === n - 1 ? d.streak + 1 : 1;
  d.best = Math.max(d.best, d.streak);
  d.played++;
  if (result.won) d.wins++;
  d.last = result;
  d.log = Object.fromEntries(Object.entries({ ...d.log, [n]: result.won ? 'won' : 'played' }).filter(([k]) => k > n - KEEP));
  store();
  return true;
}

/** Ten squares, green for the share of mages you outlived. In a duel one for each round. */
export function squares({ rounds, place, of }) {
  if (rounds) return rounds.map(won => (won ? '🟩' : '🟥')).join('');
  const green = place === 1 ? SQUARES : Math.min(SQUARES - 1, Math.floor(((of - place) / Math.max(1, of - 1)) * SQUARES));
  return '🟩'.repeat(green) + '⬛'.repeat(SQUARES - green);
}
