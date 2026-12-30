// In a team a fallen mage can come back: a friend stands next to it for a few seconds. When the last one falls, the team is out.
import { hitWall, inside } from './arena.js';
import { H } from './math.js';
import { allies, teamsLeft } from './teams.js';
import { TUNE } from './tuning.js';

const inLava = (w, x, z, room) => w.areas.some(a => a.t === 'lava' && H(a.x - x, a.z - z) < a.r + room);

/** Nobody can stand by who fell in the lava, so the body lies on the nearest ground where a mage can walk. */
export function outOfLava(w, m) {
  if (!inLava(w, m.x, m.z, 0)) return;
  for (let far = 1; far < 16; far++)
    for (let i = 0; i < 16; i++) {
      const x = m.x + Math.cos(i * 0.3927) * far,
        z = m.z + Math.sin(i * 0.3927) * far;
      if (inLava(w, x, z, 1) || !inside(w, x, z, 1) || hitWall(w, x, z, 0.6) || w.rocks.some(o => H(o.x - x, o.z - z) < o.r + 0.6)) continue;
      return Object.assign(m, { x, z });
    }
}

/** Mage m has just fallen: it waits for its friends, or the whole team gets its place. Who left the match does not wait. */
export function waitOrLose(w, m, left) {
  const team = w.mages.filter(o => o.team === m.team);
  if (team.some(o => o.alive)) return Object.assign(m, { down: !left, rise: 0 });
  const place = Math.max(2, teamsLeft(w) + 1); // when the last two fall together nobody is first
  for (const o of team) Object.assign(o, { down: false, place });
}

/** Seconds a friend has to stay. Each fall of the same mage takes longer. */
export const raiseTime = m => TUNE.raise.time + TUNE.raise.more * ((m.falls || 1) - 1);

/** A mage stands up again, free from everything it had. */
export function standUp(m, more) {
  Object.assign(m, { alive: true, place: 0, cd: 0.6, last: 0, ...more });
  for (const k of ['vx', 'vz', 'kx', 'kz', 'air', 'burn', 'slow', 'stun', 'frz', 'wild', 'heat', 'mist', 'rec']) m[k] = 0;
}

/** Friends next to the fallen bring them back, as long as no enemy is there too. */
export function raise(w, dt) {
  for (const m of w.mages) {
    if (!m.down) continue;
    const near = w.mages.filter(o => o.alive && !(o.air > 0) && H(o.x - m.x, o.z - m.z) < TUNE.raise.near),
      friend = near.find(o => allies(o, m));
    if (!friend) m.rise = Math.max(0, m.rise - dt / raiseTime(m) / 2);
    else if (near.every(o => allies(o, m))) m.rise += dt / raiseTime(m);
    if (m.rise < 1) continue;
    standUp(m, { down: false, rise: 0, hp: Math.round(m.max * TUNE.raise.health), sh: 0 });
    w.ev.push({ t: 'raise', id: m.id, by: friend.id, x: m.x, z: m.z });
  }
}
