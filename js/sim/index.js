/* ---------- Simulation: plain JSON state, no DOM, no rendering. ----------
   step(world, inputs, dt) is all a future multiplayer host needs to run.
   Spells are built from "zones": delayed strikes, lingering pools and vortexes. */

export { TUNE, DEFAULTS, applyTuning } from './tuning.js';
export { WR, NAMES, ARENA, BY_SIZE, SHARED, MIN_RUSH, MOST_CUSTOM, MOST_MAGES, RUSH, STREET, DUEL_MAP, groundOf, MAXUP, ULT } from './constants.js';
export { create } from './worldgen.js';
export { cardsLeft, createDuel, dealBot, DUEL_WINS, legalHand, newSeries, openHand, randomHand, scoreRound } from './duel.js';
export { TIMES } from './constants.js';
export { PET, cleanPet, nearestFoe } from './pets.js';
export { cleanLaws, crowdOf, LAW, law, RAGE_RULES, rageLaws, rageRule } from './laws.js';
export { fall } from './combat.js';
export { aim } from './aim.js';
export { allies, choices, cleanSplit, cleanTeams, foes, seats, SPLITS, teamLeft, teamMages, teamsIn, teamsLeft, teamsOf, teamSum, winningTeam } from './teams.js';
export { raiseTime, twoTeams, untilStand } from './raise.js';
export { step, waitingToReturn, walk } from './step.js';
export { ringAt, inward, biome } from './arena.js';
export { spellDamage, pure, spell, need, main, cnt, shCap, flow, trio, pw, ptype, recipe, hitDamage, ultCooldown } from './rules.js';
