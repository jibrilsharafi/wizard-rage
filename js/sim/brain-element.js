// How a bot uses the style of its elements: heat, stream and shield.
import { TIMES } from './constants.js';
import { cnt, hitDamage, pw, shCap } from './rules.js';
import { TUNE } from './tuning.js';
import { MIND } from './brain-mind.js';

/** Damage of my next direct hit, more or less. */
const hit = m => hitDamage(m.picks[0]) * TUNE.power * (1 + (m.up.dmg || 0) * TUNE.up.dmg) * (1 + TUNE.style.heat * m.heat * pw(m));

/** How much better this enemy is as a target for my elements, in meters. */
export function prey(m, o) {
  let q = 0;
  // Two fires: a kill heals me and gives my spell back
  if (cnt(m, 'F') > 1 && o.hp + o.sh < hit(m) * 1.3) q += MIND.finish;
  // Two waters: who is slow takes more
  if (cnt(m, 'W') > 1 && (o.slow > 0 || o.frz > 0)) q += MIND.slowed;
  // Its shield is down and comes back soon
  if (cnt(o, 'E') && o.sh < 6 && o.last < TIMES.shield) q += MIND.bare;
  return q;
}

/** Meters to add to the distance I keep. An empty shield waits farther away until it is back. */
export function space(m, e) {
  const e1 = cnt(m, 'E');
  if (!e1) return 0;
  const left = m.sh / shCap(m);
  // Three earths: when the shield breaks the ground erupts, so it has to break near the enemy
  if (e1 > 2 && m.shcd <= 0 && left > 0) return -MIND.erupt;
  return m.cd > 0.5 && e.cd < 0.8 ? MIND.wait * (1 - left) * Math.min(1, e1 / 2) : 0;
}

/** What a few quiet seconds would give back, as a share of my health: the shield of earth, and what my own water heals. */
const back = m => {
  const drink = m.picks[0] === 'W' ? Math.min(m.max - m.hp, TUNE.style.flow * cnt(m, 'W') * pw(m) * 4) : 0;
  return (Math.max(0, shCap(m) - m.sh) + drink) / m.max;
};
/** Tired: better to rest out of reach than to look for a fight. An enemy that is almost down is no reason to stop. */
export const tired = (m, e) => MIND.rest && back(m) > MIND.rest && !(e && e.hp + e.sh < m.max * 0.25);

/** Running away with a wave ready: cast it ahead and run on the water, faster and healing. */
export const surfs = (m, d) => MIND.escape && m.picks[0] === 'W' && m.cd <= 0 && m.stun <= 0 && d > 4;

/** Hurt, with a wave ready and nobody near: cast it and walk along the stream. */
export const drinks = m => MIND.drink && m.picks[0] === 'W' && m.cd <= 0 && m.stun <= 0 && m.hp < m.max * MIND.drink;
