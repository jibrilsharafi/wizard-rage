import { nearby } from './grid.js';
// Crystals and hearts, and who gets a part of them.
import { hitWall, inside } from './arena.js';
import { H, rnd } from './math.js';
import { allies } from './teams.js';
import { TUNE } from './tuning.js';

export function gem(w, x, z) {
  if (x === undefined) {
    const a = rnd(w) * 6.283,
      d = Math.sqrt(rnd(w)) * Math.max(2, w.ring - 2);
    x = Math.cos(a) * d;
    z = Math.sin(a) * d;
  }
  if (
    !inside(w, x, z, 2) ||
    hitWall(w, x, z, 0.5) ||
    nearby(w.rocks, { x, z }, 4).some(o => H(o.x - x, o.z - z) < o.r + 0.5) ||
    nearby(w.areas, { x, z }, 13).some(o => o.t === 'lava' && H(o.x - x, o.z - z) < o.r)
  )
    return;
  w.gems.push({ x, z });
}

export function heart(w, x, z) {
  if (x === undefined) {
    const a = rnd(w) * 6.283,
      d = Math.sqrt(rnd(w)) * Math.max(2, w.ring - 3);
    x = Math.cos(a) * d;
    z = Math.sin(a) * d;
  }
  if (
    inside(w, x, z, 2) &&
    !hitWall(w, x, z, 0.9) &&
    !nearby(w.rocks, { x, z }, 4).some(o => H(o.x - x, o.z - z) < o.r + 0.8) &&
    !nearby(w.areas, { x, z }, 13).some(o => o.t === 'lava' && H(o.x - x, o.z - z) < o.r + 0.5)
  )
    w.hearts.push({ x, z });
}

/** The friends who get a part of what mage m picks up or wins: the nearest ones, when they are close. */
export function partners(w, m) {
  if (!w.teams) return [];
  const far = o => H(o.x - m.x, o.z - m.z);
  return w.mages
    .filter(o => o.alive && allies(o, m) && far(o) < TUNE.share.near)
    .sort((a, b) => far(a) - far(b))
    .slice(0, TUNE.share.most);
}
