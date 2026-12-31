import { nearby } from './grid.js';
// How bad each way to walk would be in the next second.
import { hitWall, inside } from './arena.js';
import { TURN } from './constants.js';
import { away, H } from './math.js';
import { areasNear, rocksNear } from './near.js';
import { MIND } from './brain-mind.js';
import { foes as against } from './teams.js';

const STEP = 0.12,
  N = 9, // steps ahead
  WAYS = 17; // sixteen directions and standing still
const DX = Array.from({ length: WAYS }, (_, i) => (i < 16 ? Math.cos(i * 0.3927) : 0)),
  DZ = Array.from({ length: WAYS }, (_, i) => (i < 16 ? Math.sin(i * 0.3927) : 0));
const PX = new Float64Array(N + 1),
  PZ = new Float64Array(N + 1);

/** Fills PX and PZ with where this mage will be, turning and picking up speed as it really does. */
function path(m, dx, dz, v) {
  let x = m.x,
    z = m.z,
    vx = m.vx + m.kx,
    vz = m.vz + m.kz,
    fx = m.fx,
    fz = m.fz;
  const go = dx || dz,
    stun = m.stun > 0 ? Math.ceil(m.stun / STEP) : 0,
    most = Math.cos(TURN * STEP),
    side = Math.sin(TURN * STEP);
  PX[0] = x;
  PZ[0] = z;
  for (let i = 1; i <= N; i++) {
    let s = 0;
    if (go && i > stun) {
      const c = fx * dx + fz * dz;
      if (c >= most) {
        fx = dx;
        fz = dz;
      } else {
        const q = fx * dz - fz * dx > 0 ? side : -side,
          t = fx * most - fz * q;
        fz = fx * q + fz * most;
        fx = t;
      }
      s = v * Math.max(0.3, c);
    }
    vx += (fx * s - vx) * 0.66;
    vz += (fz * s - vz) * 0.66;
    x += vx * STEP;
    z += vz * STEP;
    PX[i] = x;
    PZ[i] = z;
  }
}

/** True when a jump pad ends on good ground. */
export const landing = (w, o) => {
  const x = o.x + o.dx * 20.4,
    z = o.z + o.dz * 20.4;
  return H(x, z) < w.ring - 4 && inside(w, x, z, 1) && !w.areas.some(a => a.t === 'lava' && H(a.x - x, a.z - z) < a.r + 0.5);
};

/** Looks around once. The answer is a function that says how bad it is to walk toward (dx, dz). */
export function look(w, m, v, foes, shots = w.shots) {
  const k = m.ai.k,
    // A clumsy bot does not notice some spells at all, an expert misses almost none
    sees = n => ((n * 37 + m.id * 53) % 100) / 100 < 0.2 + 0.8 * k,
    near = (o, r) => Math.abs(o.x - m.x) < r && Math.abs(o.z - m.z) < r,
    S = [],
    Z = [];
  for (const p of shots) {
    if (!against(w.mages[p.own], m) || !near(p, 17) || p.hit.includes(m.id) || !sees(p.id)) continue;
    const T = Math.min(p.left / p.sp, N * STEP),
      rx = m.x - p.x,
      rz = m.z - p.z,
      t = Math.max(0, Math.min(T, (rx * p.vx + rz * p.vz) / (p.sp * p.sp))),
      q = H(rx - p.vx * t, rz - p.vz * t);
    if (q < p.r + 1.2 + v * (t + 0.2) || (p.left / p.sp < 1.1 && H(rx - p.vx * T, rz - p.vz * T) < 4 + v * T)) S.push(p);
  }
  // Even the last quake of Tectonic Doom fits here with five size upgrades and six meters of warning.
  for (const o of nearby(w.zones, m, 30))
    if (
      (against(w.mages[o.own], m) || (o.own === m.id && o.all)) &&
      near(o, o.r + 6) &&
      !(o.t === 'p' && o.el === 'W' && !o.dmg) &&
      sees(Math.round(o.x * 9 + o.z * 7) + 900)
    )
      Z.push(o);
  // The seventeen candidate directions all stay within 2.5 m of these feet.
  const walls = nearby(w.walls, m, 4.3),
    K = rocksNear(w, m).filter(o => near(o, o.r + 3.2)),
    L = areasNear(w, m).filter(o => o.t === 'lava'),
    J = nearby(w.pads, m, 4).filter(o => near(o, 4)),
    R = H(m.x, m.z),
    busy = S.length || Z.length,
    // My own water: it heals and it is fast
    mine = waters(w, m),
    thirst = foes.some(f => f.aims > 0.4) ? 0 : MIND.water * (m.hp < m.max ? 1 + 2 * (1 - m.hp / m.max) : 0.5) * k;

  return (dx, dz) => {
    let g = 0;
    if (busy) {
      path(m, dx, dz, v);
      for (const p of S) {
        const T = p.left / p.sp,
          last = Math.min(N, Math.ceil(T / STEP)),
          r = p.r + 0.6;
        let best = 9,
          at = 0;
        for (let i = 0; i < last; i++) {
          // closest approach during this step, seen from the shot
          const ax = PX[i] - p.x - p.vx * STEP * i,
            az = PZ[i] - p.z - p.vz * STEP * i,
            bx = PX[i + 1] - PX[i] - p.vx * STEP,
            bz = PZ[i + 1] - PZ[i] - p.vz * STEP,
            t = Math.max(0, Math.min(1, -(ax * bx + az * bz) / (bx * bx + bz * bz || 1))),
            q = H(ax + bx * t, az + bz * t) - r;
          if (q < best) {
            best = q;
            at = i;
          }
          if (q < 0) break;
        }
        if (best < 0) g += MIND.shot * (1.15 - at * 0.05);
        else {
          if (best < 0.5) g += 0.8 * (1 - best);
          // It ends here: fire bursts, the others leave something behind
          if (T < N * STEP) {
            const e = H(p.x + p.vx * T - PX[last], p.z + p.vz * T - PZ[last]);
            if (e < (p.form === 'F' ? 2.7 : 2.4) * p.size + 0.6) g += p.form === 'F' ? 1.5 : 0.8;
          }
        }
      }
      for (const o of Z) {
        if (o.t === 's') {
          const i = Math.min(N, Math.max(0, Math.round(o.d / STEP))),
            q = H(o.x - PX[i], o.z - PZ[i]) - o.r - 0.5;
          if (q < 0.25) g += MIND.blast * (o.d > 1.3 ? 0.5 : 1) * (0.5 + o.dmg / 45 + (o.frz ? 1 : 0)) * (q < 0 ? 1 : 0.4);
          else continue;
        } else {
          const bad = o.t === 'v' ? 0.45 : o.el === 'F' ? 0.5 : 0.12;
          for (const i of [2, 4, 8])
            if (o.l > i * STEP && (o.x0 === undefined ? H(o.x + (o.vx || 0) * i * STEP - PX[i], o.z + (o.vz || 0) * i * STEP - PZ[i]) : away(o, PX[i], PZ[i])) < o.r + 0.4)
              g += bad;
        }
      }
    }
    if (mine.length && (dx || dz))
      for (const f of [1.5, 3]) if (mine.some(o => away(o, m.x + dx * f, m.z + dz * f) < o.r)) g -= thirst;
    // The ground
    if (dx || dz) {
      for (const f of [1.2, 2.5]) {
        const x = m.x + dx * f,
          z = m.z + dz * f,
          c = f < 2 ? 1 : 0.4,
          q = H(x, z);
        if (!inside(w, x, z, 0.6) || (walls.length && hitWall(w, x, z, 0.6))) g += 2.6 * c;
        if (q > w.ring - 1.2 && q > R) g += 5 * c;
        for (const o of K) if (H(o.x - x, o.z - z) < o.r + 0.65) g += 1.8 * c;
        for (const o of L) if (H(o.x - x, o.z - z) < o.r + 0.5) g += 8 * c;
        for (const o of J) if (H(o.x - x, o.z - z) < 1.6 && !landing(w, o)) g += 4 * c;
      }
    }
    // Standing still or walking along the line of a loaded mage makes its aim easy
    for (const f of foes) if (f.aims) g += MIND.line * f.aims * (1 - Math.abs(dx * f.uz - dz * f.ux));
    return g;
  };
}

/** The streams, pools and ice of this mage that do not dry at once. */
export const waters = (w, m) => (m.picks.includes('W') ? w.zones.filter(o => o.t === 'p' && o.el === 'W' && o.own === m.id && !o.dmg && o.l > 0.4) : []);

/** The best way to walk for a goal: gx and gz say where, their length how much it matters. */
export function steer(m, gx, gz, risk) {
  let best = -1e9,
    x = 0,
    z = 0;
  const c = 0.35 + 0.65 * m.ai.k;
  for (let i = 0; i < WAYS; i++) {
    const dx = DX[i],
      dz = DZ[i],
      q = dx * gx + dz * gz - risk(dx, dz) * c - (i < 16 ? 0.12 * (1 - dx * m.fx - dz * m.fz) : 0.25);
    if (q > best) {
      best = q;
      x = dx;
      z = dz;
    }
  }
  return { x, z };
}

/** How bad the best way out is. A spell that hits everywhere is no reason to hold back mine. */
export function safest(risk) {
  let g = 1e9;
  for (let i = 0; i < 16; i += 2) g = Math.min(g, risk(DX[i], DZ[i]));
  return g;
}
