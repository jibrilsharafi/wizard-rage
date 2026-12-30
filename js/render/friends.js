// Which friends get an arrow: the nearest ones who are out of sight.
import { allies } from '../sim/index.js';

const MOST = 3,
  APART = 0.45; // radians: two arrows closer than this would cover each other, and the nearer one says enough

/**
 * The friends that mage p should find: { x, z, d, down }, with d in meters. Who has fallen comes first, then the nearest. Of two big
 * teams only the people, of a squad everybody. seen(m) is true for who is on the screen.
 */
export function farFriends(w, p, seen) {
  const list = w.mages
    .filter(m => (m.alive || m.down) && (m.human || w.size) && allies(p, m) && !seen(m))
    .map(({ x, z, down }) => ({ x, z, down: !!down, a: Math.atan2(z - p.z, x - p.x), d: Math.hypot(x - p.x, z - p.z) }))
    .sort((a, b) => b.down - a.down || a.d - b.d);
  const shown = [];
  for (const o of list) if (shown.length < MOST && shown.every(q => Math.cos(q.a - o.a) < Math.cos(APART))) shown.push(o);
  return shown;
}
