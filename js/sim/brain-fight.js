// How a bot judges a fight: strength, distance, chance of a hit, and when an ultimate is worth it.
import { cnt, pw, recipe, spell } from './rules.js';
import { H } from './math.js';
import { MIND } from './brain-mind.js';

/** Health that counts, with what the build adds in a long fight. */
export const toughness = o => o.hp + o.sh * (1 + 0.15 * cnt(o, 'E'));
export const power = o =>
  toughness(o) *
  (1 + 0.3 * (o.picks.length - 1)) *
  (1 + 0.15 * ((o.up.dmg || 0) + (o.up.rate || 0)) + 0.05 * (o.lvl - 1)) *
  (1 + 0.05 * o.heat * pw(o));

/** Meters to keep from this enemy now. */
export function distance(m, e, mine, his) {
  const loaded = m.cd < 0.45,
    f = m.picks[0],
    threat = e.stun <= 0 && e.cd < 0.4;
  if (e.stun > 0.2 || e.frz > 0) return MIND.near[f];
  if (loaded || !threat) return MIND.near[f];
  return Math.min(MIND.far[f], his.range + 1);
}

/* Where each ultimate lands: around the mage or ahead of it, from and to how many meters, how wide, after how long */
const REACH = {
  FFFF: [0, 0, 8.5, 0, 1],
  FFFW: [0, 0, 8.5, 0, 0.9],
  FFFE: [1, 2, 16, 4.5, 1],
  FFWW: [0, 0, 9, 0, 0.6],
  FFWE: [1, 1, 14, 6, 0.8],
  FFEE: [0, 1.5, 11, 0, 0.6],
  FWWW: [0, 0, 8, 0, 0.6],
  FWWE: [1, 0, 13, 5, 0.3],
  FWEE: [0, 0, 6, 0, 0.8],
  FEEE: [1, 0, 17, 3, 0.5],
  WWWW: [0, 0, 10, 0, 0.9],
  WWWE: [1, 0.5, 15, 5, 0.6],
  WWEE: [1, 0, 15, 4, 0.5],
  WEEE: [1, 0, 14, 6.5, 0.5],
  EEEE: [0, 0, 10, 0, 0.5],
};
/** Needs a look in the right direction. */
export const ahead = m => !!REACH[recipe(m.picks)][0];
/** How many enemies the ultimate would reach, thrown toward (ux, uz). */
export function ultHits(m, foes, ux, uz) {
  const [front, from, to, wide, wait] = REACH[recipe(m.picks)],
    size = Math.min(1.35, spell(m.picks, m.up).size);
  let n = 0;
  for (const { o } of foes) {
    if (o.air > 0) continue;
    const t = o.stun > 0 ? 0 : wait * 0.7,
      x = o.x + o.vx * t - m.x,
      z = o.z + o.vz * t - m.z;
    if (front) {
      const a = x * ux + z * uz;
      if (a > from && a < to * size && Math.abs(x * uz - z * ux) < wide * size) n++;
    } else {
      const d = H(x, z);
      if (d >= from && d < to * size) n++;
    }
  }
  return n;
}

/** What touching this enemy with my element would set off, from 0 to 1. */
export const reaction = (m, e) => {
  const f = m.picks[0];
  if (f === 'E' && (e.frz > 0 || e.burn > 0)) return 1;
  if (f === 'W' && e.burn > 0) return 0.7;
  return 0;
};
