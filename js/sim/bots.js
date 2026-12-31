import { nearby } from './grid.js';
import { gateNear } from './gates.js';
import { clear, inside, inward } from './arena.js';
import { landing, look, safest, steer, waters } from './brain-danger.js';
import { drinks, prey, space, surfs, tired } from './brain-element.js';
import { ahead, distance, power, reaction, toughness, ultHits } from './brain-fight.js';
import { ghost, noticeShot, remember, searchBush, sightOf } from './brain-memory.js';
import { MIND } from './brain-mind.js';
import { rescue, teamAround } from './brain-team.js';
import { blocked } from './combat.js';
import { FAV, TURN } from './constants.js';
import { H, rnd } from './math.js';
import { PET } from './pets.js';
import { cnt, main, ptype, spell } from './rules.js';
import { allies, foes as against } from './teams.js';
import { TUNE } from './tuning.js';

export { MIND };

/* ---- bots ----
   They have exactly the player's body: same speed, same turning, same health, same spells, and they see what a
   player sees. Only the brain changes with k (0 clumsy, 1 expert): reaction time, aim, dodging, memory, choices. */
export function botPick(w, m) {
  const k = m.ai.k,
    o = m.offer,
    build = m.ai.build; // set by the balance lab only: the elements and favorite upgrade to go for
  if (build) {
    const i = o.indexOf(ptype(m) === 'el' ? build.picks[m.picks.length] : build.up);
    if (i >= 0) return i;
  }
  if (rnd(w) > k) return (rnd(w) * o.length) | 0;
  const a = main(m),
    p = m.picks;
  // Builds that did best over thousands of simulated matches, mixed with pure ones so rivals stay varied
  if (ptype(m) === 'el')
    return 'FWE'.indexOf(
      rnd(w) < 0.55
        ? { F: 'E', W: 'E', E: 'F', FF: 'E', FE: 'W', FW: 'E', EE: 'F', EF: 'F', EW: 'F', WW: 'F', WE: 'F', WF: 'W' }[p] ||
            (cnt(m, 'E') < 2 ? 'E' : 'F')
        : a,
    );
  const r = ['rate', 'dmg', ...FAV[a], 'hp', 'style', 'size', 'range', 'move']; // every fight is a race of spells
  let b = 0,
    q = 99;
  o.forEach((x, i) => {
    const v = r.indexOf(x);
    if (v < q) {
      q = v;
      b = i;
    }
  });
  return b;
}

export function think(w, m, dt) {
  const a = m.ai,
    k = a.k;
  a.t -= dt;
  const out = { x: a.x, z: a.z, fire: a.fire, ult: false };
  if (a.t > 0) return out;
  a.t = 0.3 - 0.23 * k + rnd(w) * (0.2 - 0.16 * k);
  if (rnd(w) < 0.06) a.side *= -1;
  a.fire = false;
  const R = H(m.x, m.z),
    s = spell(m.picks, m.up),
    v = 4.7 * (1 + (m.up.move || 0) * TUNE.up.move) * (m.slow > 0 ? 0.65 : 1),
    low = m.hp + m.sh < m.max * MIND.flee * (0.6 + 0.4 * k);

  // --- who is around
  const foes = [],
    mates = [],
    sight = sightOf(w);
  const shots = nearby(w.shots, m, 17);
  for (const p of shots)
    if (
      against(w.mages[p.own], m) &&
      Math.abs(p.x - m.x) < 9 &&
      Math.abs(p.z - m.z) < 9 &&
      Math.abs((p.x - m.x) * p.vz - (p.z - m.z) * p.vx) < 2 * p.sp &&
      (m.x - p.x) * p.vx + (m.z - p.z) * p.vz > 0
    )
      noticeShot(w, m, p);
  for (const o of w.teams ? w.mages : nearby(w.mages, m, sight)) {
    if (!o.alive || o === m) continue;
    if (allies(m, o)) {
      mates.push(o);
      continue;
    }
    const x = o.x - m.x,
      z = o.z - m.z;
    if (Math.abs(x) > sight || Math.abs(z) > sight) continue;
    const d = H(x, z) || 0.01;
    if (d > sight || (o.hid && d > 4)) continue;
    foes.push({ o, d, ux: x / d, uz: z / d, aims: 0 });
  }
  const g = ghost(w, m),
    team = teamAround(m, mates);

  // --- who to fight
  let t = null,
    best = 1e9,
    crowd = 0;
  const angry = w.t - (a.foeT ?? -99) < 1 + 4 * k;
  for (const f of foes) {
    const { o, d } = f;
    if (d < 11) crowd++;
    if (o.stun <= 0 && o.cd < 0.4 && d < 13) f.aims = Math.max(0, -(o.fx * f.ux + o.fz * f.uz)) * k;
    let q =
      d - k * (8 * (1 - toughness(o) / o.max) + (o.stun > 0 ? 4 : 0) + (o.cd > 0.6 ? 1.5 : 0) + 3 * reaction(m, o) + prey(m, o));
    if (q - 4 > best) continue;
    if (o.air > 0) q += 5;
    if (o.pet === 'golem' && !w.duel && !(o.wait > 0) && -(o.fx * f.ux + o.fz * f.uz) > PET.golem.front) q += 2 * k; // it would only wake the golem
    if (o.id === a.foe && angry) q -= 2;
    if (o.id === a.seen?.id) q -= 1.5 * k;
    if (q < best && d < 14 && !clear(w, m, o)) q += 7;
    if (q < best) {
      best = q;
      t = f;
    }
  }
  if (g && g.d + 4 < best)
    t = { o: { ...w.mages[g.id], ...g, stun: 0, frz: 0, cd: 0 }, d: g.d, ux: (g.x - m.x) / g.d, uz: (g.z - m.z) / g.d, aims: 0 };
  else if (t) remember(w, m, t.o);
  const e = t && t.o,
    d = t ? t.d : 99,
    ex = t ? t.ux : 0,
    ez = t ? t.uz : 0,
    lost = !!e?.ghost,
    see = e && clear(w, m, e);
  const risk = look(w, m, v, foes.length > 5 ? foes.sort((p, q) => p.d - q.d).slice(0, 5) : foes, shots),
    walk = (x, z) => {
      const q = steer(m, x, z, risk);
      a.x = out.x = q.x;
      a.z = out.z = q.z;
      return out;
    },
    face = (x, z) => {
      a.x = out.x = x;
      a.z = out.z = z;
      return out;
    };

  // --- ultimate: when it reaches somebody, and with a look in the right direction
  if (e && !lost && m.picks.length > 3 && m.ucd <= 0.1 && d < 16 && see && m.stun <= 0 && (k > 0.4 || rnd(w) < 0.4)) {
    const n = ultHits(m, foes, ex, ez);
    if (n && (n > 1 || toughness(e) > 45 || m.cd > 0.5)) {
      if (!ahead(m) || m.fx * ex + m.fz * ez > 0.93) {
        out.ult = true;
        return out;
      }
      if (risk(ex, ez) < 3) return face(ex, ez);
    }
  }

  // --- a friend to bring back, when nobody is near enough to stop it
  const help = w.teams && !(low && d < 14) && rescue(w, m, mates),
    calm = help && !foes.some(f => f.d < MIND.safe || H(f.o.x - help.o.x, f.o.z - help.o.z) < MIND.free);

  if (w.gates && (low || !e || R > w.ring - 16)) {
    const gate = gateNear(w, m, TUNE.gate.seek);
    if (gate && clear(w, m, gate, true)) return walk(gate.x - m.x, gate.z - m.z);
  }

  // --- the storm
  if (!(calm && R < w.ring - 1) && R > w.ring - 6 - 7 * k) {
    const q = inward(w, m.x, m.z);
    if (!(see && m.cd < 0.1 && R < w.ring - 2 && d < s.range * 0.9 && rnd(w) < k * 0.5)) return walk(q.x * 2.4, q.z * 2.4);
  }

  // --- shoot. Turning takes time, so a good bot starts to turn before the spell is ready
  const green = m.lvl < 3 && !w.duel;
  if (e && see && m.stun <= 0) {
    const ld = (MIND.lead + MIND.trust * (a.seen?.steady ?? 0.5) ** 3) * (0.25 + 0.75 * k);
    let l = d / s.speed;
    for (let i = 0; i < 2; i++) l = H(e.x + e.vx * l * ld - m.x, e.z + e.vz * l * ld - m.z) / s.speed;
    const tx = e.x + e.vx * l * ld,
      tz = e.z + e.vz * l * ld,
      tl = H(tx - m.x, tz - m.z) || 1,
      dx = (tx - m.x) / tl,
      dz = (tz - m.z) / tl,
      turn = Math.acos(Math.max(-1, Math.min(1, dx * m.fx + dz * m.fz))) / TURN,
      ready = m.cd < 0.06 + turn * k,
      to = { x: tx, z: tz };
    if (
      ready &&
      tl < Math.min(s.range * 0.97, green && toughness(e) > e.max * 0.6 ? MIND.green + 2 : 99) &&
      (m.picks[0] === 'E' || !blocked(w, m, to)) &&
      (e.air > 0 ? e.air < l : true)
    ) {
      if (rnd(w) < 0.45 + 0.55 * k && (!lost || g.bush || g.age < 1)) {
        const q = Math.atan2(dz, dx) + (rnd(w) - 0.5) * 0.5 * (1 - k),
          fx = Math.cos(q),
          fz = Math.sin(q); // never walk into a spell just to cast one, unless it wins the trade
        const bad = risk(fx, fz) * k;
        if (bad < 1 || bad - safest(risk) * k < (toughness(e) < 90 ? 6 : low ? MIND.dare / 2 : MIND.dare)) {
          a.fire = out.fire = true;
          return face(fx, fz);
        }
      }
    }
  }

  // --- a wall or a corner holds it: pick an open way and keep to it for a while
  if (w.t - (a.at?.t ?? -9) > 1.6) {
    const near =
      a.at &&
      w.t - a.at.t < 2.2 &&
      H(a.at.x - m.x, a.at.z - m.z) < 0.9 &&
      !w.shrines.some(o => H(o.x - m.x, o.z - m.z) < 3) &&
      !(help && help.d < 3);
    a.at = { x: m.x, z: m.z, t: w.t };
    a.way = null;
    if (near)
      for (let i = 0; i < 6 && !a.way; i++) {
        const q = rnd(w) * 6.283,
          to = { x: m.x + Math.cos(q) * 7, z: m.z + Math.sin(q) * 7 };
        if (inside(w, to.x, to.z, 1) && H(to.x, to.z) < w.ring - 4 && clear(w, m, to, 1))
          a.way = { x: Math.cos(q), z: Math.sin(q) };
      }
  }
  if (a.way && (!e || d > 9)) return walk(a.way.x * 1.8, a.way.z * 1.8);
  if (calm) return walk(help.x * 1.4, help.z * 1.4);

  // --- a drink from my own stream
  if ((!e || d > 11) && drinks(m)) {
    a.fire = out.fire = true;
    if (R > w.ring - 14) {
      const q = inward(w, m.x, m.z);
      return face(q.x, q.z);
    }
    return face(m.fx, m.fz);
  }

  // --- where to go
  const pick = (l, r, val, ok) => {
    const c = [];
    for (const o of l) {
      const g = H(o.x - m.x, o.z - m.z);
      if (g < r && H(o.x, o.z) < w.ring - 6 && (!ok || ok(o))) c.push({ o, d: g || 1, v: val ? val(o, g) : -g });
    }
    c.sort((p, q) => q.v - p.v);
    for (let i = 0; i < Math.min(5, c.length); i++) if (clear(w, m, c[i].o, 1)) return c[i];
    return null;
  };
  // The others around push it away, the nearer the more. Friends only when they are too near
  let sx = team.px,
    sz = team.pz;
  if (crowd > 1 + team.friends || (crowd > team.friends && (low || lost)))
    for (const f of foes)
      if (f !== t && f.d < 13) {
        const q = MIND.shy * k * (1 - f.d / 13) * (f.o.stun > 0 ? 0.4 : 1);
        sx -= f.ux * q;
        sz -= f.uz * q;
      }
  const go = (t, f = 1) => walk(((t.o.x - m.x) / t.d) * f + sx, ((t.o.z - m.z) / t.d) * f + sz);
  const hurtful = m.hp < m.max * (0.6 + 0.25 * k),
    heart =
      hurtful &&
      w.hearts.length &&
      pick(nearby(w.hearts, m, 32), 18 + 14 * k, k > 0.4 ? (o, g) => -g - (e && !lost && H(o.x - e.x, o.z - e.z) < g ? 8 : 0) : null);
  // The friends of the enemy count too. Without teams it has none: the others around fight it as well
  const threat = w.teams ? foes.reduce((n, f) => n + (f !== t && f.d < MIND.side && allies(f.o, e) ? power(f.o) : 0), 0) : 0,
    mine = e ? (power(m) + team.help) / (power(e) + threat) : 9,
    weak = e && toughness(e) < e.max * 0.35,
    rest = e && !lost && k > 0.3 && R < w.ring - 10 && d > spell(e.picks, e.up).range * 0.75 && tired(m, e),
    brave = !rest && (w.duel || (mine > MIND.brave - 0.3 * a.mood * k + (1 - k) * 0.2 && crowd - team.friends < 3) || (weak && !low));
  if (e && !lost && low && d < 14 && !w.duel && !(weak && mine > 1) && !(heart && heart.d < d * 1.2)) {
    const pad =
      k > 0.4 &&
      nearby(w.pads, m, 7).find(
        o =>
          H(o.x - m.x, o.z - m.z) < 7 && landing(w, o) && o.dx * ex + o.dz * ez < 0.3 && (o.x - m.x) * ex + (o.z - m.z) * ez < 2,
      );
    if (pad) return walk((pad.x - m.x) / 3, (pad.z - m.z) / 3);
    const q = inward(w, m.x, m.z);
    if (surfs(m, d)) {
      const x = -ex + q.x * 0.4,
        z = -ez + q.z * 0.4,
        l = H(x, z) || 1;
      if (R < w.ring - 12 && risk(x / l, z / l) < 2) {
        a.fire = out.fire = true;
        return face(x / l, z / l);
      }
    }
    return walk(-ex * 1.5 - ez * a.side * 0.5 + q.x * 0.3 + sx, -ez * 1.5 + ex * a.side * 0.5 + q.z * 0.3 + sz);
  }
  if (heart && !(w.duel || (weak && d < 7))) return go(heart, 1.4);
  // A pool or the ice I left, when I get there in time
  if (MIND.sip && k > 0.3 && m.hp < m.max * 0.9 && !(weak && d < 7)) {
    const c = waters(w, m)
      .filter(o => !o.wave)
      .map(o => ({ o, d: H(o.x - m.x, o.z - m.z) }))
      .filter(q => q.d / 4.7 + 0.8 < q.o.l && !(e && !lost && H(q.o.x - e.x, q.o.z - e.z) < 3))
      .sort((p, q) => p.d - q.d)[0];
    if (c) return c.d > c.o.r * 0.5 ? walk(((c.o.x - m.x) / c.d) * MIND.sip + sx, ((c.o.z - m.z) / c.d) * MIND.sip + sz) : walk(((c.o.x - m.x) / (c.d || 1)) * 0.3, ((c.o.z - m.z) / (c.d || 1)) * 0.3);
  }
  if (lost && brave && !green && d < MIND.hunt) return walk(ex * 1.1 + sx, ez * 1.1 + sz);
  if (e && !lost && d < MIND.hunt + (w.duel ? 99 : 0) && (d < 9 || ((!green || weak) && brave && clear(w, m, e, 1)))) {
    const er = spell(e.picks, e.up),
      want = brave ? Math.max(1.5, distance(m, e, s, er) + space(m, e) * k) : er.range + 2,
      f = Math.max(-1, Math.min(1, (d - want) / 3)) * MIND.push;
    let cx = 0,
      cz = 0;
    // Behind a rock while my spell comes back. Earth drills through, so only from the other two
    if (m.cd > 0.5 && e.cd < 0.7 && er.form !== 'E' && k > 0.4 && MIND.cover) {
      let n = 5;
      for (const o of nearby(w.rocks, m, 5)) {
        if (o.k === 2 || Math.abs(o.x - m.x) > 5 || Math.abs(o.z - m.z) > 5) continue;
        const l = H(o.x - e.x, o.z - e.z) || 1,
          x = o.x + ((o.x - e.x) / l) * (o.r + 1) - m.x,
          z = o.z + ((o.z - e.z) / l) * (o.r + 1) - m.z,
          q = H(x, z);
        if (q < n) {
          n = q;
          cx = (x / (q || 1)) * MIND.cover * 2 * k;
          cz = (z / (q || 1)) * MIND.cover * 2 * k;
        }
      }
    }
    const st = MIND.strafe * a.side * Math.min(1, d / 3);
    return walk(ex * f - ez * st + sx + cx, ez * f + ex * st + sz + cz);
  }
  if (w.duel && !e && k > 0.25) {
    const b = searchBush(w, m);
    if (b) return walk((b.x - m.x) / 4, (b.z - m.z) / 4);
  }
  const sr = k > 0.25 && pick(w.shrines, 16 + 20 * k, null, o => o.cool <= 0);
  if (sr && (sr.d < 12 || a.mood > 0.45)) return sr.d > 1.4 ? go(sr) : walk(team.px, team.pz);
  const { home } = team,
    near = nearby(w.gems, m, 15).filter(g => Math.abs(g.x - m.x) < 15 && Math.abs(g.z - m.z) < 15),
    gem = pick(
      near,
      15,
      k > 0.4 || home
        ? (o, q) => {
            let n = k > 0.4 ? 0 : 1;
            if (!n) for (const j of near) if (Math.abs(j.x - o.x) < 3.5 && Math.abs(j.z - o.z) < 3.5) n++;
            // Those on the way back to the team are worth more
            const pull = home ? 1 + (0.8 * ((o.x - m.x) * home.x + (o.z - m.z) * home.z)) / (q || 1) : 1;
            return (n * pull) / (q + 2.5);
          }
        : null,
    );
  if (gem) return go(gem);
  if (e && !lost && m.lvl > 3 && brave) return walk(ex, ez);
  // Back to the team, when the way is open. Otherwise toward the center, where everyone ends up
  if (home && clear(w, m, { x: m.x + home.x * 9, z: m.z + home.z * 9 }, 1)) return walk(home.x + sx, home.z + sz);
  // Around the center, 24 m from it. The mages of a team each at their own distance, or the two sides would stop out of sight of each other
  const q = inward(w, m.x, m.z),
    f = R < 24 * (w.teams ? a.mood : 1) ? -1 : 1;
  return walk(q.x * f + q.z * a.side * 0.4 + sx, q.z * f - q.x * a.side * 0.4 + sz);
}
