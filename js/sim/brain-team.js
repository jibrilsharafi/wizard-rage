// How a bot plays with its team. In a match without teams nobody is on its side, and nothing here changes what it does.
import { power } from './brain-fight.js';
import { MIND } from './brain-mind.js';
import { H } from './math.js';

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
