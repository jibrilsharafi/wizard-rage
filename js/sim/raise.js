// In a team a fallen mage can come back: a friend stands next to it for a few seconds. When the last one falls, the team is out.
// With two teams it first comes back alone, until the last stand.
import { hitWall, inside } from './arena.js';
import { groundOf } from './constants.js';
import { closeTime } from './laws.js';
import { H, rnd } from './math.js';
import { shCap } from './rules.js';
import { allies, foes, teamsLeft } from './teams.js';
import { TUNE } from './tuning.js';

/** Two big teams, and not squads. */
export const twoTeams = w => !!w.teams && !w.size;
/** Seconds until the last stand of two teams, when nobody comes back alone any more. A faster storm brings it sooner. 0 in the other matches. */
export const untilStand = w => (twoTeams(w) ? Math.max(0, Math.min(TUNE.two.until, groundOf(w).wait + closeTime(w) / 2) - w.t) : 0);

const free = (w, x, z) => !inLava(w, x, z, 1) && inside(w, x, z, 1) && !hitWall(w, x, z, 0.6) && !w.rocks.some(o => H(o.x - x, o.z - z) < o.r + 0.6);
const inLava = (w, x, z, room) => w.areas.some(a => a.t === 'lava' && H(a.x - x, a.z - z) < a.r + room);

/** Nobody can stand by who fell in the lava, so the body lies on the nearest ground where a mage can walk. */
export function outOfLava(w, m) {
  if (!inLava(w, m.x, m.z, 0)) return;
  for (let far = 1; far < 16; far++)
    for (let i = 0; i < 16; i++) {
      const x = m.x + Math.cos(i * 0.3927) * far,
        z = m.z + Math.sin(i * 0.3927) * far;
      if (free(w, x, z)) return Object.assign(m, { x, z });
    }
}

/** Mage m has just fallen: it waits for its friends or for its time, or the whole team gets its place. Who left the match does not wait. */
export function waitOrLose(w, m, left) {
  const team = w.mages.filter(o => o.team === m.team);
  m.back = !left && untilStand(w) > 0 ? TUNE.two.back : 0;
  if (team.some(o => o.alive || o.back > 0)) return Object.assign(m, { down: !left, rise: 0 });
  const place = Math.max(2, teamsLeft(w) + 1); // when the last two fall together nobody is first
  for (const o of team) Object.assign(o, { down: false, place });
}

/** Seconds a friend has to stay. In a squad each fall of the same mage takes longer. */
export const raiseTime = (w, m) => (w.size ? TUNE.raise.time + TUNE.raise.more * ((m.falls || 1) - 1) : TUNE.two.time);

/** A mage stands up again, free from everything it had. */
export function standUp(m, more) {
  Object.assign(m, { alive: true, place: 0, cd: 0.6, last: 0, ...more });
  for (const k of ['vx', 'vz', 'kx', 'kz', 'air', 'burn', 'slow', 'stun', 'frz', 'wild', 'heat', 'mist', 'rec']) m[k] = 0;
}

const TRIES = 14,
  CALM = 24; // meters from the nearest enemy, more than this is not better
/** Where mage m comes back alone: free ground inside the storm, away from the enemies and close to a friend. */
function comeBack(w, m) {
  const far = (list, x, z, most) => list.reduce((d, o) => Math.min(d, H(o.x - x, o.z - z)), most),
    up = w.mages.filter(o => o.alive),
    enemies = up.filter(o => foes(o, m)),
    friends = up.filter(o => allies(o, m));
  let best = null;
  for (let i = 0; i < TRIES; i++) {
    const a = rnd(w) * 6.283,
      d = Math.sqrt(rnd(w)) * w.ring * 0.88,
      x = Math.cos(a) * d,
      z = Math.sin(a) * d;
    if (!free(w, x, z)) continue;
    const v = 1.5 * far(enemies, x, z, CALM) - far(friends, x, z, 40);
    if (!best || v > best.v) best = { x, z, v };
  }
  return best ? { x: best.x, z: best.z } : {};
}

/** Friends next to the fallen bring them back, as long as no enemy is there too. Before the last stand they also come back alone. */
export function raise(w, dt) {
  for (const m of w.mages) {
    if (!m.down) continue;
    if (m.back > 0 && (m.back -= dt) <= 0) {
      standUp(m, { ...comeBack(w, m), down: false, rise: 0, back: 0, hp: m.max, sh: shCap(m) });
      w.ev.push({ t: 'return', id: m.id, x: m.x, z: m.z });
      continue;
    }
    // In one second a group could keep each other on its feet in the storm for ever, so there two teams lose who lies on the ground
    if (twoTeams(w) && !(m.back > 0) && H(m.x, m.z) > w.ring) {
      Object.assign(m, { down: false, rise: 0 });
      continue;
    }
    const near = w.mages.filter(o => o.alive && !(o.air > 0) && H(o.x - m.x, o.z - m.z) < TUNE.raise.near),
      friend = near.find(o => allies(o, m));
    if (!friend) m.rise = Math.max(0, m.rise - dt / raiseTime(w, m) / 2);
    else if (near.every(o => allies(o, m))) m.rise += dt / raiseTime(w, m);
    if (m.rise < 1) continue;
    standUp(m, { down: false, rise: 0, back: 0, hp: Math.round(m.max * TUNE.raise.health), sh: 0 });
    friend.raised++;
    w.ev.push({ t: 'raise', id: m.id, by: friend.id, x: m.x, z: m.z });
  }
}
