// The trophies: what they ask for and how far you are. What happened in your matches is counted in tally.js.
import { BY_SIZE, ULT } from '../sim/constants.js';
import { mastered, SPELLS } from './mastery.js';
import { beaten, MASTER, rageWon } from './progress.js';
import { save, store } from './save.js';

const HARD = 2;
/** What the counters hold before the first match. */
const EMPTY = {
  matches: 0, losses: 0, kills: 0, pads: 0, shrines: 0, gems: 0, hearts: 0, meters: 0, guards: 0,
  bestKills: 0, crowdKills: 0, bestDamage: 0, bestLevel: 0, bestBush: 0, duels: 0, duelWins: 0, teams: 0, teamWins: 0, raises: 0, combos: 0, splits: [], ults: [], reactions: [], elements: [], pets: [], done: [],
};
const fill = () => (save.tally = { ...structuredClone(EMPTY), ...save.tally });
export const tally = () => (save.tally?.done ? save.tally : fill());

const total = key => () => tally()[key];
const variety = key => () => tally()[key].length;
/** Something that happens once. tally.js marks it as done. */
const once = id => () => (tally().done.includes(id) ? 1 : 0);
const mapsBeaten = skill => () => BY_SIZE.filter(map => beaten(map) >= skill).length;

/* id, tier, goal, how far you are. Names, texts and icons are in trophy-content.js. */
const RULES = [
  ['play1', 'bronze', 1, () => tally().matches + tally().teams],
  ['win1', 'bronze', 1, () => save.wins],
  ['win5', 'silver', 5, () => save.wins],
  ['win25', 'silver', 25, () => save.wins],
  ['win100', 'gold', 100, () => save.wins],
  ['lose10', 'bronze', 10, total('losses')],
  ['second', 'bronze', 1, once('second')],
  ['last', 'bronze', 1, once('last')],
  ['storm', 'bronze', 1, once('storm')],
  ['self', 'bronze', 1, once('self')],
  ['kills5', 'bronze', 5, total('bestKills')],
  ['kills10', 'silver', 10, total('bestKills')],
  ['kills100', 'silver', 100, total('kills')],
  ['kills500', 'gold', 500, total('kills')],
  ['double', 'silver', 1, once('double')],
  ['ult1', 'bronze', 1, variety('ults')],
  ['ult15', 'gold', Object.keys(ULT).length, variety('ults')],
  ['spells27', 'gold', 27, () => save.seen.length],
  ['elements', 'silver', 3, variety('elements')],
  ['reactions', 'bronze', 3, variety('reactions')],
  ['maps', 'silver', BY_SIZE.length, mapsBeaten(0)],
  ['hard', 'silver', 1, mapsBeaten(HARD)],
  ['master', 'gold', 1, mapsBeaten(MASTER)],
  ['masters', 'gold', BY_SIZE.length, mapsBeaten(MASTER)],
  ['rush', 'gold', 1, once('rush')],
  ['heist', 'silver', 1, once('heist')],
  ['express', 'bronze', 1, once('express')],
  ['arena', 'gold', 1, once('arena')],
  ['pets', 'silver', 4, variety('pets')],
  ['guard', 'bronze', 10, total('guards')],
  ['close', 'silver', 1, once('close')],
  ['peace', 'gold', 1, once('peace')],
  ['noult', 'silver', 1, once('noult')],
  ['bush', 'bronze', 20, total('bestBush')],
  ['ambush', 'bronze', 1, once('ambush')],
  ['pads', 'bronze', 25, total('pads')],
  ['shrines', 'silver', 25, total('shrines')],
  ['gems', 'silver', 2500, total('gems')],
  ['hearts', 'bronze', 50, total('hearts')],
  ['walk', 'silver', 42195, total('meters')],
  ['manual', 'bronze', 1, once('manual')],
  ['streak7', 'silver', 7, () => save.daily?.best || 0],
  ['grimoire', 'gold', SPELLS.length, () => mastered()],
  ['rage5', 'gold', 5, () => Math.max(...BY_SIZE.map(rageWon))],
  ['friend', 'bronze', 1, once('friend')],
  ['team1', 'bronze', 1, total('teamWins')],
  ['team10', 'silver', 10, total('teamWins')],
  ['splits', 'silver', 3, variety('splits')],
  ['raise10', 'silver', 10, total('raises')],
  ['raised', 'bronze', 1, once('raised')],
  ['combo', 'silver', 10, total('combos')],
  ['fallenwin', 'bronze', 1, once('fallenwin')],
  ['carry', 'silver', 1, once('carry')],
  ['comeback', 'bronze', 1, once('comeback')],
  ['crowd20', 'silver', 20, total('crowdKills')],
  ['backseat', 'bronze', 1, once('backseat')],
  ['duel1', 'bronze', 1, total('duelWins')],
  ['duel25', 'silver', 25, total('duelWins')],
  ['duelclean', 'silver', 1, once('duelclean')],
  ['duelmaster', 'gold', 1, once('duelmaster')],
  ['daily5', 'silver', 5, () => save.daily?.wins || 0],
];
export const TROPHIES = [
  ...RULES.map(([id, tier, goal, count]) => ({ id, tier, goal, count })),
  { id: 'platinum', tier: 'platinum', goal: RULES.length, count: () => RULES.filter(([id]) => won(id)).length },
];

/** When a trophy was won, or undefined. */
export const won = id => save.trophies?.[id];
/** How much of the whole collection is won, in percent. */
export const share = () => Math.floor((TROPHIES.filter(x => won(x.id)).length / TROPHIES.length) * 100);
/** How far a trophy is, never past its goal. */
export const reached = t => Math.min(t.goal, Math.floor(t.count()));

/** Gives every trophy that is due and returns them. The platinum is last in the list, so it sees all the others. */
export function award() {
  save.trophies ??= {};
  const got = TROPHIES.filter(t => {
    if (won(t.id) || t.count() < t.goal) return false;
    save.trophies[t.id] = Date.now();
    return true;
  });
  if (got.length) store();
  return got;
}

fill(); // or a counter added by a newer version would be missing
