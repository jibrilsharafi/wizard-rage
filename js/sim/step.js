import { beginTick, endTick, move, nearby, take } from './grid.js';
// Advances the world by one tick.
import { gateNear } from './gates.js';
import { around, ringAt } from './arena.js';
import { botPick, think } from './bots.js';
import { hurt, safe, status } from './combat.js';
import { groundOf, TURN, WR, TIMES } from './constants.js';
import { comeBack } from './duel.js';
import { LAW, law, speedOf } from './laws.js';
import { TUNE } from './tuning.js';
import { away, H, rnd } from './math.js';
import { areasNear, keep, rocksNear } from './near.js';
import { petStep } from './pets.js';
import { gem, heart, partners } from './pickups.js';
import { raise, standUp } from './raise.js';
import { cnt, flow, heal, need, offer, ptype, pw, shCap } from './rules.js';
import { cast, shots, volley, zones } from './spells.js';
import { allies, foes, winningTeam } from './teams.js';
import { ultimate } from './ultimates.js';

export function walk(w, m, i, dt, water = w.zones) {
  const R = H(m.x, m.z),
    l = H(i.x, i.z),
    k = l > 1 ? 1 / l : 1,
    air = m.air > 0;
  // Turning takes time: the body swings around, loses speed while reversing, then picks up again.
  let face = 1;
  if (l > 0.1 && m.stun <= 0) {
    const a = Math.atan2(m.fz, m.fx);
    let d = Math.atan2(i.z, i.x) - a;
    d = Math.atan2(Math.sin(d), Math.cos(d));
    face = Math.cos(d);
    const q = TURN * (m.rec > 0 ? 0.5 : 1) * (H(m.vx, m.vz) < 1.2 ? 1.8 : 1) * dt,
      b = a + Math.max(-q, Math.min(q, d));
    m.fx = Math.cos(b);
    m.fz = Math.sin(b);
  }
  let on = '';
  if (!air) for (const a of areasNear(w, m)) if (H(a.x - m.x, a.z - m.z) < a.r) on = a.t;
  const fl = cnt(m, 'W'),
    er = cnt(m, 'E'),
    // How much the water under it heals, the best of what is there: 0 is dry, 1 a stream
    wet = fl
      ? water.reduce((n, o) => (o.t === 'p' && o.el === 'W' && o.own === m.id && away(o, m.x, m.z) < o.r ? Math.max(n, o.heal ?? 1) : n), on === 'ice' ? 1 : 0)
      : 0;
  m.hid = (on === 'bush' && m.cd < 0.8) || m.mist > 0;
  const sp =
      4.7 *
      speedOf(w) *
      (1 + (m.up.move || 0) * TUNE.up.move) *
      (m.slow > 0 ? (er > 1 ? 0.85 : 0.65) : 1) *
      (1 + 0.035 * fl * pw(m)) *
      (wet ? 1 + TUNE.stream.speed : 1) *
      (m.mist > 0 ? 1.3 : 1) *
      (m.stun > 0 ? 0 : 1) *
      (on === 'ice' ? 1.35 : 1) *
      (m.rec > 0 ? 0.6 : 1) *
      Math.max(0.3, face) *
      (l > 0.1 ? k * l : 0),
    g = Math.min(1, dt * (on === 'ice' ? 1.8 : 9));
  m.vx += (m.fx * sp - m.vx) * g;
  m.vz += (m.fz * sp - m.vz) * g;
  if (air) {
    m.air -= dt;
    m.vx = m.dx * 24;
    m.vz = m.dz * 24;
    if (m.air <= 0) {
      m.vx = m.vz = 0;
      w.zones.push({
        t: 's',
        k: 'quake',
        el: 'E',
        own: m.id,
        x: m.x,
        z: m.z,
        r: 2.6,
        d: 0.01,
        d0: 0.01,
        dmg: 25,
        kn: 7,
      });
    }
  }
  const kr = er > 1 ? 0.5 : 1;
  m.x += (m.vx + m.kx * kr) * dt;
  m.z += (m.vz + m.kz * kr) * dt;
  const f = Math.exp(-7 * dt);
  m.kx *= f;
  m.kz *= f;
  if (m.air <= 0) {
    for (const o of rocksNear(w, m)) {
      const dx = m.x - o.x,
        dz = m.z - o.z,
        d = H(dx, dz) || 0.01,
        q = o.r + 0.55;
      if (d < q) {
        m.x = o.x + (dx / d) * q;
        m.z = o.z + (dz / d) * q;
      }
    }
    if (w.walls.length)
      around(w, m.x, m.z, o => {
        const dx = m.x - o.x,
          dz = m.z - o.z,
          d = H(dx, dz) || 0.01,
          q = WR + 0.55;
        if (d < q) {
          m.x = o.x + (dx / d) * q;
          m.z = o.z + (dz / d) * q;
        }
      });
    const gate = w.gates && !w.puppet && gateNear(w, m); // online only the host moves who steps in
    if (gate) {
      m.x = gate.exit.x;
      m.z = gate.exit.z;
      m.kx = m.kz = m.vx = m.vz = 0;
      w.ev.push({ t: 'teleport', id: m.id, x: m.x, z: m.z });
      return { face, on: '', R: H(m.x, m.z), wet: 0 };
    }
    if (!m.dummy && !w.puppet)
      for (const o of nearby(w.pads, m, 1.5))
        // On a drawn arena full of pads nobody would ever land, so the storm switches them off
        if (H(o.x - m.x, o.z - m.z) < 1.5 && !(w.custom && H(o.x, o.z) >= w.ring)) {
          m.air = 0.85;
          m.dx = o.dx;
          m.dz = o.dz;
          m.kx = m.kz = 0;
          w.ev.push({ t: 'jump', id: m.id, x: m.x, z: m.z });
          break;
        }
  }
  const A = groundOf(w);
  if (A.r) {
    if (R > A.hx) {
      m.x *= A.hx / R;
      m.z *= A.hx / R;
    }
  } else {
    m.x = Math.max(-A.hx, Math.min(A.hx, m.x));
    m.z = Math.max(-A.hz, Math.min(A.hz, m.z));
  }
  return { face, on, R, wet };
}

export const waitingToReturn = (w, m) => !!w.teams && !w.over && !m.place && (m.down || m.back > 0);

const COUNTED = ['place', 'kills', 'dealt', 'hurt', 'cured', 'raised'];
/** The mages play on behind the result, but what they did in the match stays as it was at its last moment. */
function closeCount(w) {
  w.final ??= w.mages.map(m => COUNTED.map(k => m[k]));
  w.mages.forEach((m, i) => COUNTED.forEach((k, j) => (m[k] = w.final[i][j])));
}

/** One choice at a time: the state owns the offer, players only send an index. */
function choose(w, m, i) {
  if (w.over || m.lvl - 1 <= m.n) return;
  if (!m.offer) m.offer = offer(w, m);
  const c = m.bot ? botPick(w, m) : i.pick,
    o = m.offer[c];
  if (!m.offer.length) {
    m.n++;
    m.offer = null;
  } else if (o) {
    if (ptype(m) === 'el') m.picks += o;
    else {
      m.up[o] = (m.up[o] || 0) + 1;
      if (o === 'hp') {
        m.max += 22;
        if (m.alive) m.hp += 30;
      }
    }
    m.hp = Math.min(m.max, m.hp);
    m.n++;
    m.offer = null;
    w.ev.push({ t: 'pick', id: m.id, x: m.x, z: m.z, f: o });
  }
}

/** A fallen mage of a duel chooses its upgrade, then comes back whole, far from the other one. */
function waitToReturn(w, m, i, dt) {
  if (m.lives <= 0) return;
  choose(w, m, i);
  m.back -= dt;
  if (m.back > 0) return;
  standUp(m, { ...comeBack(w, m), hp: m.max, sh: shCap(m), back: 0 });
  w.ev.push({ t: 'jump', id: m.id, x: m.x, z: m.z });
}

export function step(w, inputs, dt) {
  beginTick(w);
  // Each mage walks before casting, so its water is already present at the start of the tick.
  const streams = new Map();
  for (const o of w.zones)
    if (o.t === 'p' && o.el === 'W') {
      if (!streams.has(o.own)) streams.set(o.own, []);
      streams.get(o.own).push(o);
    }
  w.t += dt;
  if (!w.practice) w.ring = ringAt(w, w.t);
  for (const m of w.mages) {
    if (!m.alive) {
      if (w.duel) waitToReturn(w, m, inputs[m.id] || {}, dt);
      else if (!m.bot && waitingToReturn(w, m)) choose(w, m, inputs[m.id] || {});
      continue;
    }
    const i = m.dummy ? { x: 0, z: 0 } : m.bot ? think(w, m, dt) : inputs[m.id] || { x: 0, z: 0 };
    if (m.cd > 0) m.cd -= dt;
    if (m.ucd > 0) m.ucd -= dt;
    if (m.rec > 0) m.rec -= dt;
    if (m.mist > 0) m.mist -= dt;
    if (m.mcd > 0) m.mcd -= dt;
    if (m.shcd > 0) m.shcd -= dt;
    if (m.heatT > 0) m.heatT -= dt;
    if (m.imm > 0) m.imm -= dt;
    if (m.cold > 0) m.cold -= dt;
    if (m.stun > 0) m.stun -= dt;
    if (m.slow > 0) m.slow -= dt;
    if (m.frz > 0) m.frz -= dt;
    if (m.wild > 0) m.wild -= dt;
    m.last += dt;
    choose(w, m, i);
    const { face, on, R, wet } = walk(w, m, i, dt, streams.get(m.id) || []);
    move(w.mages, m);
    if (on === 'lava') {
      m.lv = (m.lv || 0) + dt;
      if (m.lv > 0.4) {
        m.lv = 0;
        hurt(w, m, 12, m.by, 1);
        if (m.alive && !safe(m)) {
          if (w.teams && m.burn <= 0) m.lit = -1; // no friend lit this fire
          m.burn = Math.max(m.burn, 1.2);
        }
      }
    }
    if (m.burn > 0) {
      m.burn -= dt;
      m.tick = (m.tick || 0) + dt;
      if (m.tick > 0.5) {
        m.tick = 0;
        hurt(w, m, 5, m.by, 1);
        if (m.wild > 0)
          for (const e of nearby(w.mages, m, 3))
            if (e.alive && e !== m && foes(w.mages[m.by], e) && e.burn <= 0 && H(e.x - m.x, e.z - m.z) < 3) {
              status(w, e, 'F', m.by, 1);
            }
      }
    }
    if (R > w.ring || (w.custom && !w.ring)) {
      m.st = (m.st || 0) + dt;
      if (m.st > 0.5) {
        m.st = 0;
        hurt(w, m, (8 + w.t * 0.06) * (1 + LAW.bite * law(w, 'bite')), -1);
      }
    }
    if (!m.alive || m.dummy) continue;
    if (m.pet) petStep(w, m, dt);
    if (wet) heal(m, flow(m) * wet * dt);
    if (m.heat > 0 && m.heatT <= 0) {
      m.heat--;
      m.heatT = TIMES.cool;
    }
    if (m.last > TIMES.shield) m.sh = Math.min(shCap(m), m.sh + 8 * cnt(m, 'E') * dt);
    // Health never comes back by itself: hearts, shrines, kills and your own water only
    const mg = 3.2,
      gems = nearby(w.gems, m, mg);
    for (let j = gems.length; j--;) {
      const g = gems[j],
        dx = m.x - g.x,
        dz = m.z - g.z;
      if (Math.abs(dx) > mg || Math.abs(dz) > mg) continue;
      const d = H(dx, dz);
      if (d < 0.8) {
        take(w.gems, g);
        m.xp++;
        for (const o of partners(w, m)) o.xp += TUNE.share.part;
        w.ev.push({ t: 'gem', id: m.id, x: g.x, z: g.z });
      } else if (d < mg) {
        g.x += (dx / d) * 10 * dt;
        g.z += (dz / d) * 10 * dt;
        move(w.gems, g);
      }
    }
    if (m.hp < m.max) {
      const hearts = nearby(w.hearts, m, 1.2);
      for (let j = hearts.length; j--;) {
        const h = hearts[j];
        if (H(h.x - m.x, h.z - m.z) < 1.2) {
          take(w.hearts, h);
          heal(m, TUNE.heal);
          w.ev.push({ t: 'heart', id: m.id, x: m.x, z: m.z, d: TUNE.heal });
          for (const o of partners(w, m)) {
            const d = Math.min(o.max - o.hp, TUNE.heal * TUNE.share.part);
            if (d <= 0) continue;
            heal(o, d);
            w.ev.push({ t: 'share', id: o.id, x: o.x, z: o.z, d: Math.ceil(d) });
          }
          break;
        }
      }
    }
    while (!w.over && (!w.practice || w.school) && m.xp >= need(m.lvl)) {
      m.xp -= need(m.lvl);
      m.lvl++;
      m.max += 5;
      heal(m, 15);
      w.ev.push({ t: 'lvl', id: m.id, x: m.x, z: m.z });
    }
    if (m.volley > 0) volley(w, m, dt, i.device);
    const can = m.stun <= 0 && m.air <= 0 && m.rec <= 0;
    if (i.ult && can && m.picks.length > 3 && m.ucd <= 0) {
      ultimate(w, m);
      m.rec = 0.6;
    } else if (i.fire && can && m.cd <= 0 && (!m.bot || face > 0.955 + 0.035 * m.ai.k)) {
      cast(w, m, i.device);
      m.rec = 0.35 / (1 + (m.up.rate || 0) * TUNE.up.rate);
    }
  }
  shots(w, dt);
  zones(w, dt);
  for (const s of w.shrines) {
    // stand on a shrine with no enemy on it to earn a level, for you and for the team that is there with you
    if (s.cool > 0) {
      s.cool -= dt;
      continue;
    }
    const a = nearby(w.mages, s, 3).filter(m => m.alive && !m.dummy && H(m.x - s.x, m.z - s.z) < 3);
    if (a.length && !a.some(m => foes(a[0], m)) && (!w.practice || w.school)) {
      if (s.by !== a[0].id && !allies(w.mages[s.by], a[0])) {
        s.by = a[0].id;
        s.p = 0;
      }
      s.p += dt / 3;
      if (s.p >= 1) {
        s.p = 0;
        const prize = TUNE.guarded[s.row];
        s.cool = prize ? TUNE.guarded.rest : 35;
        for (const m of a) {
          m.xp += prize ? prize.xp : 20;
          heal(m, prize ? prize.hp : 60);
          if (prize) Object.assign(m, { volley: prize.last, row: s.row, more: 0 });
          w.ev.push({ t: 'shrine', id: m.id, x: s.x, z: s.z, ...(prize && { row: s.row }) });
        }
      }
    } else if (!a.length) s.p = Math.max(0, s.p - dt * 0.4);
  }
  endTick(w);
  if (w.teams && !w.over) raise(w, dt);
  const share = w.mages.length / 70, // more mages, more to pick up
    fewer = LAW.hearts ** law(w, 'hearts'),
    feast = law(w, 'feast') ? LAW.feast : 1;
  if (!w.duel && w.hearts.length < Math.min(36, w.ring * w.ring * 0.0065) * fewer && rnd(w) < dt * 0.7 * share * fewer) heart(w);
  if (!w.practice) {
    w.hearts = keep(w.hearts, h => H(h.x, h.z) < w.ring + 1);
    w.gems = keep(w.gems, g => H(g.x, g.z) < w.ring + 1);
    w.rocks = keep(w.rocks, o => H(o.x, o.z) < w.ring + 45);
  }
  if (!w.duel && w.gems.length < Math.min(330, w.ring * w.ring * 0.055 * feast) && rnd(w) < dt * 7 * share * feast) gem(w);
  if (!w.practice && !w.over) {
    const a = w.mages.filter(m => (w.duel ? m.lives > 0 : m.alive || m.back > 0));
    if (!a.some(m => foes(a[0], m))) {
      w.over = true;
      if (w.teams) {
        for (const m of w.mages) if (m.team === winningTeam(w)) Object.assign(m, { place: 1, down: false, back: 0 });
      } else if (a[0]) a[0].place = 1;
      if (w.duel) w.winner = a[0] ? a[0].id : -1; // -1 when both lost their last life at once
    }
  }
  if (w.over) closeCount(w);
}
