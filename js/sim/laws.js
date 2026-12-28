// Extra rules of a match: the Rage levels after Master, and the twists of the daily challenge.
// Each one is the same for everybody, bots included. w.laws says how strong each is: { storm: 2 }. Without it a match is normal.
import { ARENA } from './constants.js';

/** What each step of a rule does. */
export const LAW = {
  storm: 0.84, // time the storm takes to close, for each step
  hearts: 0.5, // hearts on the map
  crystal: 0.4, // share of the rocks that become exploding crystals
  power: 0.12, // more damage between mages
  lava: 5, // more lava pools for every 1000 square meters
  crowd: 0.15, // more mages
  bite: 0.6, // more damage from the storm
  ult: 0.5, // wait between two ultimates
  frail: 0.88, // health at the start
  swift: 0.25, // faster walk
  quick: 0.3, // shorter wait between two spells
  feast: 2, // crystals to pick up
};
const LIMIT = { storm: 6, hearts: 2, crystal: 2, lava: 2, crowd: 4, ult: 1, frail: 5, swift: 1, quick: 1, feast: 1, boom: 1, ready: 1 },
  KINDS = ['storm', 'hearts', 'crystal', 'power', 'lava', 'crowd', 'boom', 'bite', 'ult', 'frail', 'swift', 'quick', 'feast', 'ready'],
  MOST_MAGES = 120; // more would be too slow on a phone

/** How strong a rule is in this match, 0 when it is not there. */
export const law = (w, kind) => w.laws?.[kind] || 0;

/** Only rules that exist, or null when there are none. */
export function cleanLaws(value) {
  const out = {};
  for (const k of KINDS) {
    const n = value?.[k];
    if (Number.isInteger(n) && n > 0) out[k] = Math.min(LIMIT[k] ?? 999, n);
  }
  return Object.keys(out).length ? out : null;
}

/* The ladder after Master. The first ten levels add one rule each, and all of them stay.
   From there on one of the rules grows at each level, without end. */
const LADDER = ['storm', 'hearts', 'crystal', 'power', 'lava', 'crowd', 'boom', 'bite', 'ult', 'frail'],
  GROW = ['power', 'crowd', 'storm', 'bite', 'frail'];

export const RAGE_RULES = LADDER.length;
/** The rule that a level adds or makes stronger. One that cannot grow any more leaves its place to the damage. */
export function rageRule(level) {
  if (level <= LADDER.length) return LADDER[level - 1];
  const n = level - LADDER.length - 1,
    kind = GROW[n % GROW.length];
  return 2 + Math.floor(n / GROW.length) > (LIMIT[kind] ?? Infinity) ? 'power' : kind;
}
export function rageLaws(level) {
  const out = {};
  for (let i = 1; i <= level; i++) out[rageRule(i)] = (out[rageRule(i)] || 0) + 1;
  return cleanLaws(out);
}

export const crowdOf = (laws, mages) => Math.max(mages, Math.min(MOST_MAGES, Math.round(mages * (1 + LAW.crowd * (laws?.crowd || 0)))));
/** Seconds the storm takes to close. */
export const closeTime = w => ARENA[w.map].close * LAW.storm ** law(w, 'storm');
export const speedOf = w => 1 + LAW.swift * law(w, 'swift');
