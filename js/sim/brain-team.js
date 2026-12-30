// How a bot plays with its team. In a match without teams nobody is on its side, and nothing here changes what it does.
import { clear, toward } from './arena.js';
import { power } from './brain-fight.js';
import { MIND } from './brain-mind.js';
import { H } from './math.js';
import { allies } from './teams.js';

const ALONE = { friends: 0, help: 0, px: 0, pz: 0, home: null };

/**
 * What the team means to a bot now. friends: how many can help in a fight here, help: how strong they are.
 * px and pz: a push away from who stands too close. home: the way to the team, or null when it is near enough.
 */
export function teamAround(m, mates) {
  if (!mates.length) return ALONE;
  const out = { ...ALONE };
  let x = 0,
    z = 0,
    lead = null,
    gap = Infinity,
    people = 0;
  for (const o of mates) {
    const dx = m.x - o.x,
      dz = m.z - o.z,
      d = H(dx, dz) || 0.01;
    x += o.x;
    z += o.z;
    if (d < MIND.side) {
      out.friends++;
      out.help += power(o);
    }
    if (d < MIND.elbow) {
      const q = 1.2 * (1 - d / MIND.elbow);
      out.px += (dx / d) * q;
      out.pz += (dz / d) * q;
    }
    if (o.bot) continue;
    people++;
    if (d < gap) {
      gap = d;
      lead = o;
    }
  }
  // Near the closest person of the team, or the middle of it when there is none, but ahead toward the center of the map, where
  // the enemies are: teams that only look for their own never meet, and a person who stands still would keep the others away
  const n = mates.length,
    q = 1 - MIND.front,
    hx = (lead ? lead.x : x / n) * q - m.x,
    hz = (lead ? lead.z : z / n) * q - m.z,
    d = H(hx, hz);
  // The more they are, the more room they take
  if (d > MIND.room * Math.sqrt((n + 1) / (people || 1))) out.home = { x: hx / d, z: hz / d };
  return out;
}

/**
 * The fallen friend that bot m should bring back, with the way to it, or null: { o, d, x, z }. People come first, then the nearest.
 * Who comes back alone needs nobody. Only the closest standing bot goes, so the others go on fighting. In a squad no friend is too far.
 */
export function rescue(w, m, mates) {
  const far = w.size ? Infinity : MIND.rescue,
    gap = (a, b) => H(a.x - b.x, a.z - b.z);
  let best = null;
  for (const o of w.mages) {
    if (!o.down || o.back > 0 || !allies(m, o)) continue;
    const d = gap(o, m);
    if (d > far * (o.bot ? 1 : 2) || H(o.x, o.z) > w.ring - 3) continue;
    if (best && (best.o.bot === o.bot ? best.d <= d : !best.o.bot)) continue;
    if (!mates.some(q => q.bot && gap(q, o) < d)) best = { o, d };
  }
  if (!best) return null;
  const { o, d } = best;
  if (d < 1.2) return { ...best, x: 0, z: 0 };
  return { ...best, ...(clear(w, m, o, 1) ? { x: (o.x - m.x) / d, z: (o.z - m.z) / d } : toward(w, m.x, m.z, o)) };
}
