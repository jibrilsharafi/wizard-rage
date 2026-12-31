import { move, nearby } from './grid.js';
// Casting, flying shots and the zones they leave behind.
import { aim } from './aim.js';
import { hitWall } from './arena.js';
import { breakRocks, hurt, safe, status } from './combat.js';
import { LAW, law } from './laws.js';
import { away, H, rnd } from './math.js';
import { petGuards } from './pets.js';
import { pw, spell } from './rules.js';
import { foes } from './teams.js';
import { TUNE } from './tuning.js';

export function cast(w, m, device) {
  const s = spell(m.picks, m.up);
  launch(w, m, s, aim(w, m, device), 1);
  if (m.volley > 0) Object.assign(m, { more: m.row - 1, next: TUNE.volley.gap });
  m.cd = s.cd * (law(w, 'quick') ? 1 - LAW.quick : 1) * (1 - Math.min(0.35, 0.03 * m.heat * pw(m)));
}

/** The spells in a row after the first, from the prize of a guarded shrine. */
export function volley(w, m, dt, device) {
  m.volley -= dt;
  if (!m.more || m.stun > 0 || m.air > 0) return;
  m.next -= dt;
  if (m.next > 0) return;
  m.more--;
  m.next += TUNE.volley.gap;
  launch(w, m, spell(m.picks, m.up), aim(w, m, device), TUNE.volley.dmg);
}

function launch(w, m, s, [ax, az], part) {
  w.shots.push({
    id: w.nid++,
    own: m.id,
    p: m.picks,
    form: s.form,
    x: m.x + ax * 0.9,
    z: m.z + az * 0.9,
    vx: ax * s.speed,
    vz: az * s.speed,
    sp: s.speed,
    r: s.r,
    r0: s.r,
    left: s.range,
    range: s.range,
    dmg: s.dmg * part,
    size: s.size,
    dur: s.dur,
    hit: [],
    rk: [],
    tr: 0,
    done: false,
  });
  const { r, stay } = TUNE.stream,
    p = w.shots.at(-1);
  // One stream along the whole way of the wave. It grows with the wave and starts to dry when that is over
  if (s.form === 'W')
    w.zones.push({ t: 'p', el: 'W', own: m.id, wave: p.id, x0: p.x, z0: p.z, x: p.x, z: p.z, r: r * s.size, l: stay * s.dur, l0: stay * s.dur, tk: 0, dmg: 0 });
  w.ev.push({ t: 'cast', x: m.x, z: m.z, f: s.form, id: m.id, a: Math.atan2(az, ax) });
}

function impact(w, p, x, z) {
  // all three choices play out here
  if (p.done) return;
  p.done = true;
  const { burst, second, third } = TUNE.dmg;
  const ux = p.vx / p.sp,
    uz = p.vz / p.sp,
    S = (k, el, x, z, r, d, dmg, kn, o) =>
      w.zones.push({ t: 's', k, el, own: p.own, x, z, r: r * p.size, d, d0: d || 0.01, dmg: dmg * p.dmg, kn, ...o }),
    P = (el, r, l, o) =>
      w.zones.push({
        t: 'p',
        el,
        own: p.own,
        x,
        z,
        r: r * p.size,
        l: l * p.dur,
        l0: l * p.dur,
        tk: 0,
        dmg: 2.4 * p.dmg,
        ...o,
      });
  if (p.form === 'F') {
    S('blast', 'F', x, z, 2.7, 0, burst.F, 6);
    P('F', 2, 1.8);
  }
  if (p.form === 'E') S('quake', 'E', x, z, 2.6, 0.12, burst.E, 3);
  if (p.p[1] === 'F')
    for (let i = 1; i < 5; i++) {
      const o = (rnd(w) - 0.5) * 2.6;
      S('blast', 'F', x + ux * 2.3 * i - uz * o, z + uz * 2.3 * i + ux * o, 2.1, 0.14 + 0.15 * i, second.F, 4);
    }
  if (p.p[1] === 'W')
    w.zones.push({
      t: 'v',
      own: p.own,
      x,
      z,
      r: 5 * p.size,
      l: 1.7 * p.dur,
      l0: 1.7 * p.dur,
      tk: 0,
      dmg: second.W * p.dmg,
      size: p.size, // it leaves a pool, the vortexes of the ultimates do not
      dur: p.dur,
    });
  if (p.p[1] === 'E') S('meteor', 'F', x + ux, z + uz, 3.5, 0.85, second.E, 11);
  if (p.p[2] === 'F') P('F', 4, 4.5, { wild: 1, dmg: third.F * p.dmg, x: x + ux, z: z + uz });
  if (p.p[2] === 'W') S('nova', 'W', x, z, 3.3, 0.8, third.W, 0, { frz: 1, size: p.size, dur: p.dur }); // freezes the middle, only slows the rest
  if (p.p[2] === 'E') {
    S('quake', 'E', x, z, 3.4, 0.6, third.E, 3);
    S('quake', 'E', x, z, 5, 1.2, third.E, 5);
  }
}

/** Water that stays on the ground and heals its mage. what: pool or frost. */
const well = (w, o, what, size, dur) => {
  const { r, stay, heal } = TUNE[what];
  w.zones.push({ t: 'p', k: what === 'frost' ? 'nova' : undefined, el: 'W', own: o.own, x: o.x, z: o.z, r: r * size, l: stay * dur, l0: stay * dur, tk: 0, dmg: 0, heal });
};

export function zones(w, dt) {
  const all = w.zones;
  w.zones = [];
  for (const o of all) {
    const caster = w.mages[o.own];
    if (o.t === 's') {
      o.d -= dt;
      if (o.d > 0) {
        w.zones.push(o);
        continue;
      }
      w.ev.push({ t: 'boom', k: o.k, el: o.el, x: o.x, z: o.z, r: o.r });
      for (const m of nearby(w.mages, o, o.r + 0.5)) {
        if (!m.alive || !(foes(caster, m) || (m === caster && o.all)) || safe(m)) continue;
        const dx = m.x - o.x,
          dz = m.z - o.z,
          d = H(dx, dz) || 0.01;
        if (d > o.r + 0.5) continue;
        hurt(w, m, o.dmg * (m.id === o.own ? 0.5 : 1), o.own);
        m.kx += (dx / d) * o.kn * 1.5;
        m.kz += (dz / d) * o.kn * 1.5;
        // The ice stays longer than the stun, so there is time to shatter it. A stone that stunned before does not stop it
        if (o.frz && m.cold <= 0 && (o.frz > 1 || d < o.r * TUNE.ice.middle)) {
          m.stun = o.frz > 1 ? 0.8 : 0.6;
          m.frz = TUNE.ice.stay;
          if (w.teams) m.iced = o.own;
          m.imm = m.cold = 4.5;
          m.slow = 1.8;
        } else status(w, m, o.el, o.own);
      }
      breakRocks(w, o.x, o.z, o.r * 0.8, o.dmg * 1.6, o.own);
      if (o.size) well(w, o, 'frost', o.size, o.dur);
      continue;
    }
    o.l -= dt;
    o.tk -= dt;
    if (o.vx) {
      o.x += o.vx * dt;
      o.z += o.vz * dt;
    }
    const tick = o.tk <= 0;
    if (tick) o.tk = 0.4;
    if (tick || o.t === 'v')
      for (const m of nearby(w.mages, o, o.r + 0.3 + (o.x0 === undefined ? 0 : H(o.x - o.x0, o.z - o.z0)))) {
        if (!m.alive || !foes(caster, m) || safe(m)) continue;
        const dx = o.x - m.x,
          dz = o.z - m.z,
          d = away(o, m.x, m.z) || 0.01;
        if (d > o.r + 0.3) continue;
        if (o.t === 'v') {
          const f = (m.stun > 0 ? 1 : 2.1) * (o.pull || 1);
          m.x += ((dx / d) * f + (dz / d) * 0.8) * dt * Math.min(1, d);
          m.z += ((dz / d) * f - (dx / d) * 0.8) * dt * Math.min(1, d);
          move(w.mages, m);
          if (tick) {
            hurt(w, m, o.dmg, o.own, 1);
            if (o.hot) status(w, m, 'F', o.own);
          }
        } else if (tick) {
          if (o.el === 'F') {
            hurt(w, m, o.dmg, o.own, 1);
            status(w, m, 'F', o.own, o.wild);
          } else m.slow = Math.max(m.slow, 0.7);
        }
      }
    if (o.l > 0) w.zones.push(o);
    else if (o.t === 'v') {
      if (o.size) well(w, o, 'pool', o.size, o.dur);
      w.zones.push({
        t: 's',
        k: 'collapse',
        el: 'W',
        own: o.own,
        x: o.x,
        z: o.z,
        r: o.r * 0.65,
        d: 0.01,
        d0: 0.01,
        dmg: o.dmg * 4.5,
        kn: 9,
      });
    }
  }
}

export function shots(w, dt) {
  const all = w.shots;
  w.shots = [];
  for (const p of all) {
    p.x += p.vx * dt;
    p.z += p.vz * dt;
    p.left -= p.sp * dt;
    p.tr += p.sp * dt;
    let dead = p.left <= 0,
      guarded = false; // stopped by a golem, so it does not even explode
    if (p.form === 'W') {
      p.r = p.r0 * (1 + 0.7 * (1 - p.left / p.range));
      const s = w.zones.find(o => o.wave === p.id);
      if (s) Object.assign(s, { x: p.x, z: p.z, l: s.l0 });
    }
    if (p.form === 'E' && p.tr > 1.5) {
      p.tr = 0;
      w.ev.push({ t: 'spike', x: p.x, z: p.z, r: p.r });
    }
    for (const m of nearby(w.mages, p, p.r + 0.55)) {
      if (!m.alive || !foes(w.mages[p.own], m) || p.hit.includes(m.id) || safe(m) || H(m.x - p.x, m.z - p.z) > p.r + 0.55)
        continue;
      if (petGuards(w, m, p)) {
        guarded = true;
        break;
      }
      p.hit.push(m.id);
      hurt(w, m, TUNE.dmg.hit[p.form] * p.dmg, p.own);
      status(w, m, p.form, p.own);
      const k = { F: 3, W: 17, E: 4 }[p.form];
      m.kx += (p.vx / p.sp) * k;
      m.kz += (p.vz / p.sp) * k;
      w.ev.push({ t: 'hit', x: m.x, z: m.z, f: p.form });
      impact(w, p, m.x, m.z);
      if (p.form === 'F' || (p.form === 'W' && p.hit.length > 2)) {
        dead = true;
        break;
      } // a wave is spent after three mages
    }
    if (guarded) continue;
    // Walls stop every spell. Rocks stop fire and water; earth drills through them.
    if (!dead && hitWall(w, p.x, p.z, p.form === 'W' ? 0.3 : p.r * 0.5)) {
      dead = true;
      p.x -= p.vx * dt;
      p.z -= p.vz * dt;
    }
    let br = null;
    for (const o of nearby(w.rocks, p, p.r + 3))
      if (!p.rk.includes(o.id) && H(o.x - p.x, o.z - p.z) < o.r + (p.form === 'W' ? 0.4 : p.r * 0.7)) {
        p.rk.push(o.id);
        br = o;
        if (p.form !== 'E' && !dead) {
          dead = true;
          p.x -= p.vx * dt;
          p.z -= p.vz * dt;
        }
        break;
      }
    if (br) breakRocks(w, br.x, br.z, 0.01, 30 * p.dmg, p.own);
    if (dead) impact(w, p, p.x, p.z);
    else w.shots.push(p);
  }
}
