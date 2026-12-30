// Which people of your team get an arrow: the nearest ones who are out of sight.
import { allies } from '../sim/index.js';

const MOST = 3,
  APART = 0.45; // radians: two arrows closer than this would cover each other, and the nearer one says enough

/** The people that mage p should find, the nearest first: { x, z, d }, with d in meters. seen(m) is true for who is on the screen. */
export function farFriends(w, p, seen) {
  const list = w.mages
    .filter(m => m.alive && m.human && allies(p, m) && !seen(m))
    .map(({ x, z }) => ({ x, z, a: Math.atan2(z - p.z, x - p.x), d: Math.hypot(x - p.x, z - p.z) }))
    .sort((a, b) => a.d - b.d);
  const shown = [];
  for (const o of list) if (shown.length < MOST && shown.every(q => Math.cos(q.a - o.a) < Math.cos(APART))) shown.push(o);
  return shown;
}
