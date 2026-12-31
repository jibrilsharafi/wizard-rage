import { nearby } from './grid.js';
// Damage, status effects, reactions and breaking rocks.
import { TIMES } from './constants.js';
import { LAW, law } from './laws.js';
import { H, rnd } from './math.js';
import { keep } from './near.js';
import { TUNE } from './tuning.js';
import { gem, heart, partners } from './pickups.js';
import { outOfLava, waitOrLose } from './raise.js';
import { both, cnt, heal, killXp, pure, pw, shCap, spellDamage, trio } from './rules.js';
import { allies } from './teams.js';

export const safe = m => m.air > 0;

export const blocked = (w, a, b) =>
  nearby(w.rocks, a, H(b.x - a.x, b.z - a.z) + 4).some(o => {
    const dx = b.x - a.x,
      dz = b.z - a.z,
      l = dx * dx + dz * dz || 1,
      t = Math.max(0, Math.min(1, ((o.x - a.x) * dx + (o.z - a.z) * dz) / l));
    return H(a.x + dx * t - o.x, a.z + dz * t - o.z) < o.r + 0.3;
  });

export function hurt(w, m, d, by, dot) {
  if (!m.alive || safe(m) || (w.practice && !m.dummy)) return;
  const src = w.mages[by],
    foe = src && src !== m;
  if (foe) {
    d *= pure(src.picks) * (1 + TUNE.style.heat * src.heat * pw(src)) * (1 + LAW.power * law(w, 'power'));
    d *= spellDamage(src.picks);
    if (cnt(src, 'W') > 1 && (m.slow > 0 || m.frz > 0)) d *= 1.2;
    src.dealt += Math.min(d, m.hp);
    if (!dot && src.alive) {
      const f = cnt(src, 'F'),
        e = cnt(src, 'E');
      if (f) {
        src.heat = Math.min(2 * f, src.heat + 1);
        src.heatT = TIMES.heat;
      }
      if (e) src.sh = Math.min(shCap(src), src.sh + 4 * e * pw(src));
    }
  }
  const all = d;
  if (m.sh > 0) {
    const a = Math.min(m.sh, d);
    m.sh -= a;
    d -= a;
    if (m.sh <= 0 && cnt(m, 'E') > 2 && m.shcd <= 0) {
      m.shcd = TIMES.erupt;
      w.zones.push({
        t: 's',
        k: 'quake',
        el: 'E',
        own: m.id,
        x: m.x,
        z: m.z,
        r: 4,
        d: 0.05,
        d0: 0.05,
        dmg: 45,
        kn: 12,
      });
    }
  }
  m.hurt += Math.min(d, m.hp);
  m.hp -= d;
  m.last = 0;
  w.ev.push({ t: 'dmg', x: m.x, z: m.z, d: all, id: m.id, by });
  if (m.hp > 0) {
    if (m.hp < m.max * 0.35 && cnt(m, 'W') > 2 && m.mcd <= 0) {
      m.mist = 1.8;
      m.mcd = TIMES.mist;
      m.slow = m.stun = m.frz = 0;
      w.ev.push({ t: 'mist', id: m.id, x: m.x, z: m.z });
    }
    return;
  }
  fall(w, m, by);
}

/** The end of a mage. By a mage, by the storm (-1), or because the player left (-2). */
export function fall(w, m, by) {
  if (w.teams) outOfLava(w, m);
  w.ev.push({ t: 'die', x: m.x, z: m.z, id: m.id, by });
  if (m.dummy) {
    m.hp = m.max;
    m.burn = m.frz = m.stun = 0;
    return;
  }
  m.alive = false;
  if (law(w, 'boom'))
    w.zones.push({ t: 's', k: 'blast', el: 'F', own: m.id, x: m.x, z: m.z, r: 4, d: 0.7, d0: 0.7, dmg: 60, kn: 9 });
  if (w.teams) m.falls = (m.falls || 0) + 1;
  // A team wins or loses together: step() gives the first place to all of the winners
  if (!w.teams) m.place = w.mages.filter(q => q.alive).length + 1;
  else if (!w.over) waitOrLose(w, m, by === -2);
  if (w.duel) {
    m.lives = by === -2 ? 0 : m.lives - 1;
    m.back = TUNE.duel.back;
    // Both choose an upgrade after every fall: the fight grows, and nobody runs away with it
    if (m.lives > 0) for (const o of w.mages) o.lvl++;
  }
  const k = w.mages[by];
  if (k && k !== m && k.alive) {
    k.kills++;
    if (!w.duel) {
      const x = Math.round(killXp(k, m) / (m.falls || 1)); // who has come back is worth less each time
      k.xp += x;
      w.ev.push({ t: 'xp', id: k.id, x: m.x, z: m.z, d: x });
      for (const o of partners(w, k)) {
        const d = Math.round(x * TUNE.share.part);
        o.xp += d;
        w.ev.push({ t: 'xp', id: o.id, x: o.x, z: o.z, d });
      }
    }
    heal(k, 25);
    if (cnt(k, 'F') > 1) {
      k.cd = Math.min(k.cd, 0.15);
      heal(k, 70);
    }
    if (cnt(k, 'F') > 2)
      w.zones.push({
        t: 's',
        k: 'blast',
        el: 'F',
        own: k.id,
        x: m.x,
        z: m.z,
        r: 3.4,
        d: 0.12,
        d0: 0.12,
        dmg: 40,
        kn: 7,
      });
  }
  if (w.duel || m.falls > 1) return; // no hearts and no crystals
  if (rnd(w) < 0.5) heart(w, m.x, m.z);
  for (let i = 0; i < Math.min(9, 3 + m.lvl); i++) {
    const a = rnd(w) * 6.28,
      q = rnd(w) * 2.4;
    gem(w, m.x + Math.cos(a) * q, m.z + Math.sin(a) * q);
  }
}

/** How much harder a reaction hits: for who owns both elements, or when a friend brought the first one. other is who did, told
 * the percent more to show when two friends made it. */
function react(w, own, other, a, b) {
  const me = w.mages[own],
    pair = allies(w.mages[other], me);
  reward(me, pair);
  if (pair) reward(w.mages[other], true);
  const harder = Math.max(both(me, a, b), pair ? TUNE.react.pair : 1);
  return { harder, told: pair ? { d: Math.round((harder - 1) * 100) } : {} };
}

export function status(w, m, el, own, wild) {
  if (safe(m) || !m.alive) return;
  if (el === 'F') {
    m.burn = 2.6;
    m.by = own;
    if (w.teams) m.lit = own;
    if (wild) m.wild = 2.6;
  }
  if (el === 'W') {
    if (m.burn > 0) {
      m.burn = m.wild = 0;
      const { harder, told } = react(w, own, m.lit, 'F', 'W');
      w.ev.push({ t: 'steam', x: m.x, z: m.z, id: m.id, by: own, ...told });
      w.zones.push({
        t: 's',
        k: 'steam',
        el: '',
        own,
        x: m.x,
        z: m.z,
        r: 2.6,
        d: 0.02,
        d0: 0.02,
        dmg: 22 * harder,
        kn: 3,
      });
      m.slow = 0;
      m.imm = Math.max(m.imm, 1.5);
      m.cold = Math.max(m.cold, 1.5);
      return;
    } // water on fire: a steam burst that also clears slows
    m.slow = Math.max(m.slow, 1.5);
  }
  if (el === 'E') {
    if (m.frz > 0) {
      m.frz = m.stun = 0;
      const { harder, told } = react(w, own, m.iced, 'W', 'E');
      w.ev.push({ t: 'crack', x: m.x, z: m.z, id: m.id, by: own, ...told });
      hurt(w, m, 45 * harder, own);
    } // rock on ice: shatter
    else if (m.burn > 0) {
      m.burn = m.wild = 0;
      const { harder, told } = react(w, own, m.lit, 'F', 'E');
      w.ev.push({ t: 'magma', x: m.x, z: m.z, id: m.id, by: own, ...told }); // rock on fire: the ground melts
      w.zones.push(
        {
          t: 's',
          k: 'blast',
          el: '',
          own,
          x: m.x,
          z: m.z,
          r: 2.4,
          d: 0.02,
          d0: 0.02,
          dmg: 20 * harder,
          kn: 5,
        },
        { t: 'p', el: 'F', own, x: m.x, z: m.z, r: 2, l: 2.2, l0: 2.2, tk: 0.4, dmg: 5 },
      );
    } else if (m.imm <= 0) {
      m.stun = 0.35;
      m.imm = 4;
    }
  }
}

/** A reaction pays back a mage with all three elements, and two friends who made it together. */
function reward(m, pair) {
  if (!m || !m.alive || !(pair || trio(m))) return;
  heal(m, TUNE.react.heal);
  m.cd *= 1 - TUNE.react.reload;
}

export function breakRocks(w, x, z, r, d, own) {
  let broken = false;
  for (const o of nearby(w.rocks, { x, z }, r + 3))
    if (o.hp > 0 && H(o.x - x, o.z - z) < r + o.r) {
      o.hp -= d;
      if (o.hp <= 0) {
        broken = true;
        w.ev.push({ t: 'break', x: o.x, z: o.z, id: o.id, k: o.k });
        if (o.k === 2)
          w.zones.push({
            t: 's',
            k: 'blast',
            el: 'F',
            own,
            x: o.x,
            z: o.z,
            r: 3.8,
            d: 0.12,
            d0: 0.12,
            dmg: 65,
            kn: 8,
            all: 1,
          });
      }
    }
  if (broken) w.rocks = keep(w.rocks, o => o.hp > 0);
}
