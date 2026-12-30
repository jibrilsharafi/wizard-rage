// Every number worth balancing. Edit it here, or try changes in lab.html first.
export const TUNE = {
  power: 2.3, // multiplies all spell damage
  heal: 80, // health from a heart
  // Damage of three equal elements, against the reactions and styles that a mix has
  pure: { F: 1.6, W: 1.15, E: 1.05 },
  // Damage of the spells that were too weak in a match, the others are 1. A duel has its own numbers
  // prettier-ignore
  spell: { FFW: 1.25, FFE: 1.08, FWF: 1.25, FWW: 1.25, FEF: 1.18, FEW: 1.15, FEE: 1.12, WFF: 1.08, WWF: 1.1, WWE: 1.2, EWE: 1.3 },
  ultCooldown: 16,
  // Degrees a player's spell may bend toward an enemy. Keys only have eight directions, 45 degrees apart
  aim: { keys: 15, touch: 6 },
  // First element: how the shot flies
  form: {
    F: { speed: 14.5, r: 0.6, cd: 1.35, range: 11 },
    W: { speed: 12, r: 1, cd: 1.7, range: 12 },
    E: { speed: 14.5, r: 1.05, cd: 1.85, range: 11.5 },
  },
  // Damage of each spell piece, before `power`
  dmg: {
    hit: { F: 9, W: 29, E: 24 }, // the shot itself
    burst: { F: 22, E: 10 }, // first blast or quake
    second: { F: 11, W: 2.6, E: 27 }, // each chain blast, each vortex tick, meteor
    third: { F: 4, W: 15, E: 8 }, // each wildfire tick, deep freeze, each aftershock
  },
  // Damage of each ultimate, 1 is normal
  ult: {
    FFFF: 1,
    FFFW: 1,
    FFFE: 1,
    FFWW: 1,
    FFWE: 1,
    FFEE: 1,
    FWWW: 1,
    FWWE: 1,
    FWEE: 1,
    FEEE: 1,
    WWWW: 1,
    WWWE: 1,
    WWEE: 1,
    WEEE: 1,
    EEEE: 1,
  },
  // Damage of a reaction for who owns both its elements. With all three, each reaction also heals
  // and takes away a share of the wait for the next spell. In a team also when the two elements come from two friends, for both
  react: { own: 2, pair: 1.6, heal: 15, reload: 0.3 },
  // Per element owned: damage per heat stack, healing in own water, shield points. Each water after the first heals `more`
  style: { heat: 0.055, flow: 10, more: 5, shield: 28 },
  // Deep freeze: the part of its circle that freezes, and how long the ice stays, in seconds
  ice: { middle: 0.6, stay: 2.5 },
  // The stream a wave leaves: half its width and how long it stays, in meters and seconds. How much faster its mage walks on it
  stream: { r: 1.4, stay: 2.6, speed: 0.3 },
  // What water leaves as second and as third element: a pool where the vortex closes, and a small patch of ice. Radius, seconds
  // and how much they heal compared to a stream
  pool: { r: 2.8, stay: 5, heal: 1 },
  frost: { r: 1.6, stay: 5, heal: 2 },
  // In a team: how near a friend must stand to a fallen mage and for how many seconds, how many more at each later fall, and the
  // share of health it comes back with
  raise: { near: 3, time: 3, more: 2, health: 0.4 },
  // What friends within `near` meters get of the crystals, the kills and the hearts of a mage, the `most` nearest ones
  share: { near: 10, part: 0.5, most: 3 },
  // Duels: falls before a round is lost, seconds before a mage comes back, and what each spell does to the damage there.
  // A blast is worth less with one rival than in a crowd. Why and how: docs/decisions/duel.md
  duel: {
    lives: 3,
    back: 2,
    // prettier-ignore
    spell: {
      FFF: 0.97, FFW: 1.31, FFE: 1.09, FWF: 1.09, FWW: 1.01, FWE: 0.83, FEF: 1.24, FEW: 1.11, FEE: 0.95,
      WFF: 0.88, WFW: 0.83, WFE: 0.63, WWF: 0.71, WWW: 0.78, WWE: 0.83, WEF: 0.72, WEW: 0.74, WEE: 0.7,
      EFF: 0.87, EFW: 1.05, EFE: 0.92, EWF: 0.6, EWW: 0.86, EWE: 1.11, EEF: 0.73, EEW: 0.78, EEE: 0.84,
    },
  },
  // Gain per upgrade level. Range also speeds spells up and widens the view; area also makes effects last longer.
  up: { dmg: 0.15, rate: 0.19, range: 0.2, size: 0.13, move: 0.085, hp: 0, style: 0.28 },
};

const leaves = (o, at = '') =>
  Object.entries(o).flatMap(([k, v]) => (typeof v === 'object' ? leaves(v, `${at}${k}.`) : [[at + k, v]]));

/** Original values by path, such as "form.F.cd". */
export const DEFAULTS = Object.freeze(Object.fromEntries(leaves(TUNE)));

/** Go back to the original values, then apply changes such as { "form.F.cd": 1.5 }. */
export function applyTuning(changes = {}) {
  for (const [path, v] of Object.entries({ ...DEFAULTS, ...changes })) {
    if (!(path in DEFAULTS)) throw Error(`Unknown tuning value: ${path}`);
    if (!Number.isFinite(v)) throw Error(`${path} is not a number`);
    const keys = path.split('.'),
      last = keys.pop();
    keys.reduce((o, k) => o[k], TUNE)[last] = v;
  }
}
