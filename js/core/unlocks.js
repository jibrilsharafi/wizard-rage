// Pets and looks that open with a trophy. Fire, water, earth and one look are there from the start.
import { save } from './save.js';
import { won } from './trophies.js';

/* For each choice, the trophy that opens each value. A value that is not here is always open.
   Robes, hats, beards, hair, graves and last words go by their position in js/core/content.js. A trophy opens two things at most, of different kinds. */
export const OPENS = {
  pet: { owl: 'play1', wisp: 'win1', elf: 'win5', golem: 'hard' },
  robe: {
    1: 'ult1', 2: 'bush', 3: 'kills5', 4: 'maps', 5: 'hearts', 6: 'storm', 7: 'self',
    8: 'gems', 9: 'kills100', 10: 'pets', 11: 'noult', 12: 'peace', 13: 'ult15', 14: 'masters', 15: 'platinum',
    16: 'team1', 17: 'duel1', 18: 'raised', 19: 'carry', 20: 'splits', 21: 'duelmaster', 22: 'rush', 23: 'express',
  },
  hat: {
    1: 'elements', 2: 'shrines',
    3: 'last', 4: 'walk', 5: 'ambush', 6: 'pads', 7: 'second', 8: 'arena', 9: 'guard', 10: 'friend', 11: 'win100',
    12: 'raise10', 13: 'duel25',
  },
  beard: { 1: 'close', 3: 'win25', 4: 'arena', 5: 'kills10', 6: 'kills500', 7: 'master', 8: 'walk' },
  beardColor: { 1: 'manual', 2: 'reactions', 3: 'lose10', 4: 'double', 5: 'spells27', 6: 'guard', 7: 'win100' },
  hair: { 2: 'ult1', 3: 'kills5', 4: 'maps', 5: 'win5', 6: 'noult', 7: 'ult15' },
  grave: { 1: 'lose10', 2: 'hearts', 3: 'pads', 4: 'reactions', 5: 'shrines', 6: 'double', 7: 'masters' },
  words: {
    2: 'peace', 3: 'self', 4: 'second', 5: 'friend', 6: 'storm', 7: 'manual',
    8: 'kills100', 9: 'bush', 10: 'streak7', 11: 'rage5', 12: 'grimoire', 13: 'platinum',
    14: 'team10', 15: 'raised', 16: 'combo', 17: 'fallenwin', 18: 'backseat', 19: 'duelclean', 20: 'daily5',
    21: 'comeback', 22: 'crowd20',
  },
};

/** The id of the trophy that opens this value, or undefined when it is always open. */
export const opener = (kind, value) => OPENS[kind]?.[value];

/** True when you can wear it: always open, won, opened by Rage, or worn since before the trophies. */
export const isOpen = (kind, value) => {
  const trophy = opener(kind, value);
  return !trophy || !!save.rageUnlocked || !!won(trophy) || (save.kept?.[kind] ?? null) === value;
};

/** Everything a trophy opens, as a list of [kind, value]. */
export const prizes = trophy =>
  Object.entries(OPENS).flatMap(([kind, values]) =>
    Object.entries(values)
      .filter(([, id]) => id === trophy)
      .map(([value]) => [kind, kind === 'pet' ? value : Number(value)]),
  );
