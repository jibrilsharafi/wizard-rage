// What a bot remembers: the enemy it was after, and who shot at it from a place it cannot see.
// Kept as plain numbers and ids inside m.ai, never as a link to the other mage.
import { nearby } from './grid.js';
import { H } from './math.js';

const SIGHT = 21;
export const sightOf = w => (w.duel ? 99 : SIGHT);
/** What every player can see too: near enough, and not hidden in a bush or in mist. */
export const visible = (w, m, o) => {
  const d = H(o.x - m.x, o.z - m.z);
  return d < sightOf(w) && (!o.hid || d <= 4);
};
const bushAt = (w, x, z, g = 0) => nearby(w.areas, { x, z }, 5).find(o => o.t === 'bush' && H(o.x - x, o.z - z) < o.r + g);

/** Seconds a bot of this skill keeps an enemy in mind. */
export const memoryOf = k => 1.5 + 8 * k;

/** Keeps where the enemy is and, from 0 to 1, how steady its walk is: who runs straight can be led, who dodges cannot. */
export function remember(w, m, e) {
  const q = m.ai.seen,
    same = q && q.id === e.id && w.t - q.t < 0.6,
    l = same ? H(q.vx, q.vz) * H(e.vx, e.vz) : 0,
    c = l > 2 ? Math.max(0, (q.vx * e.vx + q.vz * e.vz) / l) : 0.5;
  m.ai.seen = {
    steady: same ? q.steady + (c * c - q.steady) * 0.25 : 0.5,
    id: e.id,
    x: e.x,
    z: e.z,
    vx: e.vx,
    vz: e.vz,
    hp: e.hp,
    sh: e.sh,
    t: w.t,
  };
}
/** A shot flying toward me from nobody in sight: it came from where it started. */
export function noticeShot(w, m, p) {
  const o = w.mages[p.own];
  if (!o || !o.alive) return;
  m.ai.foe = p.own;
  m.ai.foeT = w.t;
  if (visible(w, m, o)) return;
  const s = (p.range - p.left) / p.sp;
  if (m.ai.seen?.id !== p.own || m.ai.seen.t < w.t - s)
    m.ai.seen = { id: p.own, x: p.x - p.vx * s, z: p.z - p.vz * s, vx: 0, vz: 0, hp: o.max, sh: 0, t: w.t - s, steady: 0.5 };
}
/** The remembered enemy where it probably is now, or null when it is forgotten, found or gone. */
export function ghost(w, m) {
  const a = m.ai,
    q = a.seen;
  if (!q) return null;
  const o = w.mages[q.id],
    age = w.t - q.t;
  if (!o || !o.alive || age > memoryOf(a.k)) return (a.seen = null);
  if (visible(w, m, o)) return null;
  // Into a bush it went, and there it waits. Otherwise it kept walking for a moment
  const go = Math.min(age, 0.8);
  let x = q.x + q.vx * go,
    z = q.z + q.vz * go;
  const b = bushAt(w, q.x, q.z, 0.3) || bushAt(w, x, z, 0.3);
  if (b) {
    const c = Math.min(1, age / 3);
    x += (b.x - x) * c;
    z += (b.z - z) * c;
  }
  const d = H(x - m.x, z - m.z);
  if (d < (b ? 1.5 : 2.5)) return (a.seen = null); // looked there, nobody
  return { ...q, x, z, vx: 0, vz: 0, d, age, bush: !!b, ghost: true };
}

/** In a duel with nobody in sight: one bush after the other. */
export function searchBush(w, m) {
  const l = w.areas.filter(o => o.t === 'bush' && H(o.x, o.z) < w.ring);
  if (!l.length) return null;
  const b = l[(m.ai.bush || 0) % l.length];
  if (H(b.x - m.x, b.z - m.z) < 1.5) m.ai.bush = (m.ai.bush || 0) + 1;
  return b;
}
