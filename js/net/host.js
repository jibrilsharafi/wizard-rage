// Host side: reads the guests' input and packs the world into snapshots.
import { inReach, mode, net, w } from '../core/state.js';
import { BK, ELS, EVS, KEYS, PART, PK, e1, e2, ex as exNear, exFar, isBig, pc } from './codec.js';
import { SAY } from '../core/content.js';
import { seen } from './room.js';
import { groundOf } from '../sim/index.js';

const MOST_NEAR = 70, // mages sent with every detail in a big match
  ex = v => (isBig(w) ? exFar : exNear)(v);

/** A guest nobody has heard of for three seconds. */
export const away = i => net.gone[i] > 180;
/** The guests still in the match, standing or waiting for a friend: until they finish, the host cannot start another or close the game. */
export const stillPlaying = () =>
  mode === 'match' && !w.over && net?.host && net.gid ? w.mages.filter((m, i) => i && i < net.ids.length && (m.alive || m.down) && !away(i)) : [];

/** Tells everybody that a bot plays for who left, or that they are back. In a duel the screen of the duel says it. */
const changed = (t, m) => {
  if (!w.duel && !w.over && (m.alive || m.down)) w.ev.push({ t, id: m.id, x: m.x, z: m.z });
};

export function hostInputs(own) {
  const o = { 0: own },
    ps = seen();
  net.ids.forEach((id, i) => {
    if (!i) return;
    const m = w.mages[i],
      p = ps.find(p => p.peer === id),
      v = p && p.presence.i;
    if (!p) {
      const before = away(i);
      net.gone[i] = (net.gone[i] || 0) + 1;
      if (away(i)) m.bot = true;
      if (away(i) && !before) changed('left', m);
    } else {
      if (away(i)) changed('back', m);
      net.gone[i] = 0;
      m.bot = false;
    } // a bot takes over for whoever leaves
    if (Array.isArray(v) && v[0] === net.gid) {
      net.ack[i] = [v[1] | 0, v[8] | 0];
      o[i] = {
        x: (+v[2] || 0) / 100,
        z: (+v[3] || 0) / 100,
        fire: !!v[4],
        ult: !!v[5],
        pick: v[6] === m.n ? v[7] | 0 : null,
        device: v[9] ? 'keys' : 'touch',
      };
      net.look[i] = v[10] | 0;
      net.eyes[i] = v[12] ? net.look[i] : -1;
      if (v[11] && v[11] !== net.said[i]) {
        net.said[i] = v[11];
        say(i, v[11] % SAY.length);
      }
    } else o[i] = { x: 0, z: 0 };
  });
  return o;
}

/** Whose surroundings guest i gets: their own mage, or the one they watch after it died, never an enemy while their team fights. */
function focus(i) {
  const own = w.mages[i],
    mate = m => !!m && m.alive && inReach(own, m);
  if (own.alive || own.back > 0) return own; // who comes back alone keeps looking at where they fell
  const look = w.mages[net.look[i]];
  return mate(look) ? look : w.mages.find(mate) || own;
}

/** The fall of the mage guest i was watching. By now focus() is on the next one, who can be far away. */
const followed = (i, e) => e.t === 'die' && e.id === net.look[i] && !w.mages[i].alive && inReach(w.mages[i], w.mages[e.id]);

/** The fallen friends of mage i, i too: people first, then the nearest. */
function fallen(i) {
  const own = w.mages[i],
    far = m => (m.id === i ? -2 : m.bot ? Math.hypot(m.x - own.x, m.z - own.z) : -1);
  return w.mages
    .filter(m => m.down && m.team === own.team)
    .sort((a, b) => far(a) - far(b))
    .slice(0, 16);
}

/** How many people who died have this mage on their screen. A guest knows it only for the mage they follow. */
export const watchers = id => (!net ? 0 : net.host ? net.ids.filter((_, i) => net.eyes[i] === id && !w.mages[i].alive && !away(i)).length : net.watching || 0);

/** Shows an emoji to everyone nearby, one every second and a half at most: over your mage, or by the one you watch after dying. */
export function say(i, d) {
  const m = w.duel ? w.mages[i] : focus(i);
  if (!m.alive || w.t - (net.saidAt[i] ?? -9) < 1.5) return;
  net.saidAt[i] = w.t;
  w.ev.push({ t: 'say', id: m.id, ...(m.id === i ? {} : { by: i }), d, x: m.x, z: m.z });
}

/** What a guest can see around the mage they follow, and a little more. */
const sees = (f, o, more = 0) => Math.abs(f.x - o.x) < 23 + more && Math.abs(f.z - o.z) < 33 + more;

function pack(e, c) {
  const b = e.t === 'boom',
    v =
      e.t === 'dmg'
        ? e.d * 10
        : e.t === 'hit'
          ? ELS.indexOf(e.f)
          : b
            ? e.r * 100
            : e.t === 'cast'
              ? (e.a + Math.PI) * 1000
              : e.t === 'pick'
                ? PK.indexOf(e.f)
                : e.row || e.d || 0;
  return (
    e1(c) +
    (b ? e1(BK.indexOf(e.k)) + e1(ELS.indexOf(e.el)) : e2((e.id ?? -1) + 1) + e2((e.by ?? -1) + 1)) +
    ex(e.x) +
    ex(e.z) +
    e2(v)
  );
}

/** Each guest has a line of events, sent again until they say they got them. */
const lineOf = i => (net.lines[i] ??= { next: 0, list: [] });

export function queueEvents() {
  const now = performance.now(),
    guests = net.ids.map((_, i) => i).filter(i => i && !away(i));
  for (const e of w.ev) {
    const c = EVS.indexOf(e.t);
    if (c < 0) continue;
    let s = '';
    for (const i of guests) {
      const f = focus(i).id,
        own = [e.id, e.by].includes(i) || (e.t === 'dmg' && [e.id, e.by].includes(f)) || followed(i, e); // f is another mage only after dying
      if ((e.t === 'gem' || e.t === 'xp' || e.t === 'share') && e.id !== i) continue;
      if (!own && !['left', 'back'].includes(e.t) && (e.t === 'dmg' || !sees(focus(i), e, 1))) continue;
      const line = lineOf(i);
      line.list.push({ at: now, s: (s ||= pack(e, c)) });
      line.next = (line.next + 1) % 8000;
    }
  }
  for (const i of guests) {
    const { list, next } = lineOf(i);
    while (list.length > 70 || (list.length && now - list[0].at > 1500)) list.shift();
    const missing = net.ack[i] ? (next - 1 - net.ack[i][1] + 16000) % 8000 : 8000;
    if (missing < 4000) while (list.length > missing) list.shift();
  }
}

/** One bit for each of a list, six in a character. */
function bits(list, yes) {
  let s = '';
  for (let j = 0; j < list.length; j += 6) {
    let v = 0;
    for (let k = 0; k < 6; k++) if (list[j + k] && yes(list[j + k])) v |= 1 << k;
    s += e1(v);
  }
  return s;
}

/** In a big match: who is alive, and where a hundred of them are. The next hundred comes with the next one. */
function crowd() {
  const { hx, hz } = groundOf(w),
    part = Math.floor(net.sq / 4) % Math.ceil(w.mages.length / PART),
    at = (v, h) => e2(((v + h) / (2 * h)) * 8280);
  return (
    bits(w.mages, m => m.alive) +
    e1(part) +
    w.mages
      .slice(part * PART, (part + 1) * PART)
      .filter(m => m.alive)
      .map(m => at(m.x, hx) + at(m.z, hz) + e1(m.lvl) + e2(pc(m.picks)) + e1(m.hp / 12))
      .join('')
  );
}

/** The world as guest i sees it. Mages far away travel only in one snapshot out of four. */
export function snap(i) {
  const f = focus(i),
    close = (o, more = 0) => sees(f, o, more),
    big = isBig(w),
    all = big ? net.sq % 4 === 0 : w.over || net.sq % 4 === 0,
    far = o => Math.hypot(o.x - f.x, o.z - f.z),
    nearest = (list, most) => (big && list.length > most ? list.sort((a, b) => far(a) - far(b)).slice(0, most) : list);
  const [a, b] = w.duel ? w.mages.map(m => m.lives) : [0, 0]; // up to three falls each
  let s = e2(net.sq) + e2(w.t * 20) + e1((w.over ? 1 : 0) + (all ? 2 : 0) + a * 4 + b * 16);
  const al = nearest(w.mages.filter(m => m.alive && ((all && !big) || m.id === i || close(m, 8))), MOST_NEAR);
  s += e2(al.length);
  for (const m of al)
    s +=
      e2(m.id) +
      ex(m.x) +
      ex(m.z) +
      e1((m.vx + 25) * 1.8) +
      e1((m.vz + 25) * 1.8) +
      e1((Math.atan2(m.fz, m.fx) + Math.PI) * 14.3) +
      e2(m.hp) +
      e2(m.max) +
      e1(m.lvl) +
      e2(pc(m.picks)) +
      e1(
        (m.burn > 0 ? 1 : 0) +
          (m.slow > 0 ? 2 : 0) +
          (m.stun > 0 ? 4 : 0) +
          (m.frz > 0 ? 8 : 0) +
          (m.hid ? 16 : 0) +
          (m.cd < 0.15 ? 32 : 0),
      ) +
      e1(m.air > 0 ? m.air * 100 : 0) +
      e1(m.sh / 2.5);
  if (big && all) s += crowd();
  {
    const m = w.mages[i];
    s +=
      e2(net.ack[i] ? net.ack[i][0] % 8000 : 0) +
      e2(m.cd > 0 ? m.cd * 100 : 0) +
      e2(m.ucd > 0 ? m.ucd * 100 : 0) +
      e1(m.rec > 0 ? m.rec * 100 : 0) +
      e1(m.heat) +
      e1(m.mist * 30) +
      e1(m.heatT > 0 ? m.heatT * 20 : 0) +
      e1(Math.min(m.last, 3) * 25) +
      e1(m.shcd > 0 ? m.shcd * 10 : 0) +
      e1(m.mcd > 0 ? m.mcd * 6 : 0) +
      (m.alive ? '' : e1(m.lvl) + e2(pc(m.picks)) + e2(m.max)) +
      e2(Math.floor(m.xp)) + // friends share halves
      e1(m.n) +
      KEYS.map(k => e1(m.up[k] || 0)).join('') +
      e1(m.kills) +
      e2(m.place) +
      e2(m.dealt / 10) +
      e1(m.offer ? m.offer.length : 0) +
      (m.offer || []).map(o => e1(PK.indexOf(o))).join('');
  }
  const { next, list } = lineOf(i);
  s += e2((next - list.length + 8000) % 8000) + e1(list.length) + list.map(e => e.s).join('');
  const sh = nearest(w.shots.filter(p => close(p, 4)), 48).slice(0, big ? 48 : 32);
  s += e1(sh.length);
  for (const p of sh)
    s +=
      e2(p.id % 8000) +
      e2(p.own) +
      e2(pc(p.p)) +
      ex(p.x) +
      ex(p.z) +
      e2((Math.atan2(p.vz, p.vx) + Math.PI) * 1000) +
      e1(p.sp * 3) +
      e1(p.r * 15) +
      e1(p.left * 3);
  if (!big || all) {
    const left = new Set(w.rocks.map(o => o.id));
    s += bits(net.rocks, o => left.has(o.id));
  }
  for (const q of w.shrines) s += e1(q.cool > 0 ? 90 : q.p * 80);
  const he = w.hearts.filter(h => close(h)).slice(0, 24);
  s += e1(he.length) + he.map(h => ex(h.x) + ex(h.z)).join('');
  const ge = w.gems.filter(g => close(g)).slice(0, 75);
  s += e1(ge.length) + ge.map(g => ex(g.x) + ex(g.z)).join('');
  const room = Math.max(0, Math.floor(((big ? 7500 : 4900) - s.length) / (big ? 14 : 12))),
    zo = w.zones
      .filter(z => close(z, z.r) || (z.wave && close({ x: z.x0, z: z.z0 }, z.r)))
      .sort((a, b) => (a.t === 'p') - (b.t === 'p'))
      .slice(0, Math.max(0, Math.min(90, room))); // warnings first, puddles last
  s += e1(zo.length);
  for (const z of zo)
    s +=
      e1('spv'.indexOf(z.t) * 28 + (BK.indexOf(z.k) + 1) * 4 + ELS.indexOf(z.el || '')) +
      ex(z.x) +
      ex(z.z) +
      e1(z.r * 5) +
      e2((z.t === 's' ? z.d : z.l) * 100) +
      e2((z.t === 's' ? z.d0 : z.l0) * 100) +
      e2(z.own);
  // Where each stream starts. It is at the end, so a device that does not know streams can leave it out
  const streams = zo.filter(z => z.wave).slice(0, 18);
  s += e1(streams.length) + streams.map(z => e1(zo.indexOf(z)) + ex(z.x0) + ex(z.z0)).join('');
  s += e1(watchers(f.id));
  // Who waits for me to come back, how far that is, and in how many seconds they come back alone
  const down = fallen(i);
  s += e1(down.length) + down.map(m => e2(m.id) + ex(m.x) + ex(m.z) + e1(m.rise * 90) + e1(m.back * 10)).join('');
  // How the mage they watch is doing, also left out by a device that does not know it
  const rank = big ? (w.over || !w.mages[i].alive) && net.sq % 4 === 2 : !w.duel && (w.over ? net.sq % 4 === 0 : !w.mages[i].alive && net.sq % 20 === 0);
  if (f.id !== i || rank)
    s += e2(f.id) + e1(f.kills) + e2(f.dealt / 10) + e2(f.ucd > 0 ? f.ucd * 100 : 0) + KEYS.map(k => e1(f.up[k] || 0)).join('');
  // What everybody did, for the ranking of who has finished. A device that does not know it leaves it out too
  const part = big ? Math.floor(net.sq / 4) % Math.ceil(w.mages.length / PART) : 0;
  if (rank && big) s += e1(part);
  if (rank) s += (big ? w.mages.slice(part * PART, (part + 1) * PART) : w.mages).map(m => e2(m.place) + e1(m.kills) + e2(m.dealt / 10) + e1(m.lvl) + e2(pc(m.picks)) + e2(m.hurt / 10) + e2(m.cured / 10) + e1(m.raised)).join('');
  return s;
}
