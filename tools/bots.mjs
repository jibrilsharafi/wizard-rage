// Measures the bots of this folder against those of another commit, or against each other.
//   node tools/bots.mjs duel  --ref main --n 2000 --k 1       same hands on both sides, share of rounds won by the new ones
//   node tools/bots.mjs match --ref main --n 60 --map 3       half new, half old in the same match
//   node tools/bots.mjs steps --n 1000                        each difficulty against the one before it
//   node tools/bots.mjs cross --ref main --n 1000             new Easy against old Normal, and so on
//   node tools/bots.mjs spells --n 6000                       share of duels won by each spell
//   node tools/bots.mjs game  --n 40 --skill 3                normal matches: length, storm, lava
//   node tools/bots.mjs teams --n 80 --skill 3 --map 3        everyone alone, squads of 2 and 4, two teams: length, falls, who comes back, and
//                                                            for two teams how often who is ahead at half wins (ahead) and how often the lead changes
//   node tools/bots.mjs play  --n 300                         simple players with one habit against each difficulty
//   node tools/bots.mjs cost  --ref main                      milliseconds for a tick, with 100 mages
// --set far.F=0.5,rush=2 changes numbers of the new brain for one run.
import { execFileSync } from 'node:child_process';
import { cpSync, mkdirSync, mkdtempSync, renameSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { isMainThread, parentPort, Worker, workerData } from 'node:worker_threads';

const ROOT = fileURLToPath(new URL('../', import.meta.url)),
  K = [0.2, 0.48, 0.7, 1],
  NAMES = ['Easy', 'Normal', 'Hard', 'Master'];

/* ---- the players with one habit ---- */
export const HABITS = {
  // Stands in a bush and shoots at whoever comes near, then moves to another bush
  hider(w, m, s) {
    const b = w.areas.filter(a => a.t === 'bush' && Math.hypot(a.x, a.z) < w.ring - 3),
      e = s.foe(m),
      c = b.sort((p, q) => s.gap(m, p) - s.gap(m, q))[m.cd > 0.8 && b.length > 1 && s.gap(m, b[0]) < 1.5 ? 1 : 0];
    if (e && m.cd <= 0.1 && s.gap(m, e) < 9) return s.at(m, e, 0.8);
    return c && s.gap(m, c) > 0.8 ? s.to(m, c) : { x: 0, z: 0 };
  },
  // Keeps away and shoots from as far as it can
  kiter(w, m, s) {
    const e = s.foe(m);
    if (!e) return s.to(m, { x: 0, z: 0 });
    const d = s.gap(m, e);
    if (m.cd <= 0.1 && d < 10) return s.at(m, e, 0.8);
    const u = s.to(m, e),
      q = Math.hypot(m.x, m.z) > w.ring - 5 ? s.to(m, { x: 0, z: 0 }) : { x: 0, z: 0 };
    return { x: (d < 9 ? -u.x : u.x) + q.x * 1.6 - u.z * 0.5, z: (d < 9 ? -u.z : u.z) + q.z * 1.6 + u.x * 0.5 };
  },
  // Walks straight at the nearest one and shoots
  rusher(w, m, s) {
    const e = s.foe(m);
    if (!e) return s.to(m, { x: 0, z: 0 });
    return s.at(m, e, 0.4);
  },
};
export const helpers = w => ({
  gap: (a, b) => Math.hypot(a.x - b.x, a.z - b.z),
  to(a, b) {
    const d = Math.hypot(b.x - a.x, b.z - a.z) || 1;
    return { x: (b.x - a.x) / d, z: (b.z - a.z) / d };
  },
  foe(m) {
    let b = null;
    for (const e of w.mages)
      if (e.alive && e !== m && (!e.hid || this.gap(m, e) < 4) && (!b || this.gap(m, e) < this.gap(m, b))) b = e;
    return b;
  },
  at(m, e, lead) {
    const t = (this.gap(m, e) / 13) * lead;
    return { ...this.to(m, { x: e.x + e.vx * t, z: e.z + e.vz * t }), fire: true, ult: this.gap(m, e) < 7, device: 'touch' };
  },
});

/* ---- worker: plays what it is told ---- */
const seeded = seed => () => {
  seed = (seed + 0x9e3779b9) | 0;
  let t = Math.imul(seed ^ (seed >>> 16), 0x21f0aaad);
  t = Math.imul(t ^ (t >>> 15), 0x735a2d97);
  return ((t ^ (t >>> 15)) >>> 0) / 4294967296;
};
async function work({ dir, set }) {
  const SIM = await import(pathToFileURL(join(dir, 'new/index.js'))),
    brain = await import(pathToFileURL(join(dir, 'new/bots-new.js')));
  for (const [path, v] of Object.entries(set)) {
    const keys = path.split('.'),
      last = keys.pop(),
      at = keys.reduce((o, k) => o[k], brain.MIND);
    if (!(last in at)) throw Error(`No ${path}`);
    at[last] = v;
  }
  const play = (w, extra = () => ({}), limit = 480, counts = null) => {
    const dead = {};
    while (!w.over && w.t < limit) {
      if (counts && w.t >= counts.length) counts.push([0, 1].map(team => SIM.teamLeft(w, team)));
      SIM.step(w, extra(w), 1 / 60);
      for (const e of w.ev) if (e.t === 'die') dead[e.id] = e.by;
      w.ev.length = 0;
    }
    return dead;
  };
  const jobs = {
    // sides: [{ k, old }, ...]
    duel({ seed, hands, sides, habit }) {
      const w = SIM.createDuel({ seed, hands, humans: habit ? 1 : 0, skill: 3 });
      sides.forEach((s, i) => Object.assign(w.mages[i].ai, s));
      const s = helpers(w);
      play(
        w,
        habit
          ? w => ({ 0: w.mages[0].alive ? { ...HABITS[habit](w, w.mages[0], s), pick: 0 } : { x: 0, z: 0, pick: 0 } })
          : undefined,
      );
      return { winner: w.winner ?? -1, t: w.t, kills: w.mages.map(m => m.kills), dealt: w.mages.map(m => m.dealt) };
    },
    match({ seed, map, skill, mixed, all, k, odd, habit, split }) {
      const w = SIM.create({ seed, map, skill, player: habit && 'FWE'[seed % 3], ...SIM.teamsOf(split, []) }),
        s = helpers(w);
      if (all) w.mages.forEach(m => (m.ai.old = true));
      if (mixed) w.mages.forEach((m, i) => (m.ai.old = i % 2 === odd));
      if (k) w.mages.forEach((m, i) => (m.ai.k = k[(i + odd) % k.length]));
      const counts = split === 'two' ? [] : null, // who stands in each team, second by second
        by = play(w, habit ? w => ({ 0: { ...HABITS[habit](w, w.mages[0], s), pick: 0 } }) : undefined, 480, counts);
      return {
        t: w.t,
        counts,
        won: SIM.winningTeam(w),
        over: w.over,
        falls: w.mages.reduce((n, m) => n + (m.falls || 0), 0),
        last: w.mages.filter(m => !m.alive).length,
        left: w.mages.filter(m => m.alive).length,
        mages: w.mages.map(m => ({
          old: !!m.ai.old,
          k: m.ai.k,
          place: m.place || 1,
          kills: m.kills,
          lvl: m.lvl,
          picks: m.picks,
          up: m.up,
          by: by[m.id],
        })),
      };
    },
  };
  parentPort.on('message', ({ i, job }) => parentPort.postMessage({ i, r: jobs[job.type](job) }));
  parentPort.postMessage({ ready: true });
}

/* ---- main ---- */
function prepare(ref) {
  const dir = mkdtempSync(join(tmpdir(), 'bots-'));
  writeFileSync(join(dir, 'package.json'), '{"type":"module"}');
  cpSync(join(ROOT, 'js/sim'), join(dir, 'new'), { recursive: true });
  mkdirSync(join(dir, 'old'));
  if (ref === 'here') cpSync(join(ROOT, 'js/sim'), join(dir, 'old'), { recursive: true });
  else
    for (const f of execFileSync('git', ['ls-tree', '--name-only', `${ref}:js/sim`], { cwd: ROOT, encoding: 'utf8' })
      .trim()
      .split('\n'))
      writeFileSync(join(dir, 'old', f), execFileSync('git', ['show', `${ref}:js/sim/${f}`], { cwd: ROOT }));
  renameSync(join(dir, 'new/bots.js'), join(dir, 'new/bots-new.js'));
  writeFileSync(
    join(dir, 'new/bots.js'),
    `import * as a from './bots-new.js'; import * as b from '../old/bots.js';
export const think = (w, m, dt) => (m.ai.old ? b : a).think(w, m, dt);
export const botPick = (w, m) => (m.ai.old ? b : a).botPick(w, m);`,
  );
  return dir;
}
function runAll(dir, set, jobs) {
  return new Promise((resolve, reject) => {
    const out = Array(jobs.length),
      threads = [];
    let next = 0,
      done = 0;
    if (!jobs.length) return resolve(out);
    for (let n = 0; n < Math.min(3, jobs.length); n++) {
      const k = new Worker(fileURLToPath(import.meta.url), { workerData: { dir, set } });
      threads.push(k);
      const feed = () => next < jobs.length && k.postMessage({ i: next, job: jobs[next++] });
      k.on('error', reject);
      k.on('message', d => {
        if (!d.ready) {
          out[d.i] = d.r;
          if (++done === jobs.length) {
            threads.forEach(t => t.terminate());
            return resolve(out);
          }
        }
        feed();
      });
    }
  });
}
/** With two teams: how often the one with more mages after half of the match wins it. 0.5 is a coin, 1 is decided. */
const ahead = out => {
  const r = out.filter(x => x.won >= 0).map(({ counts, won }) => {
    const [a, b] = counts[counts.length >> 1];
    return a === b ? 0.5 : (a > b ? 0 : 1) === won ? 1 : 0;
  });
  return r.reduce((a, b) => a + b, 0) / r.length;
};
/** How many times in a match the other team takes the lead, by two mages at least. */
const swaps = out =>
  out.reduce((n, { counts }) => {
    const leads = counts.filter(([a, b]) => Math.abs(a - b) > 1).map(([a, b]) => a > b);
    return n + leads.filter((q, i) => i && q !== leads[i - 1]).length;
  }, 0) / out.length;
const median = l => [...l].sort((a, b) => a - b)[l.length >> 1];

export async function measure(what, o = {}) {
  const { ref = 'here', set = {}, n = 600, from = 1 } = o,
    dir = prepare(ref),
    seeds = Array.from({ length: n }, (_, i) => from + i);
  const handOf = (
    SIM => (seed, i) =>
      SIM.randomHand([], seeded(seed * 7 + i))
  )(await import('../js/sim/duel.js'));
  const duels = (a, b, more = {}) =>
    seeds.flatMap(seed => {
      const h = [handOf(seed, 0), handOf(seed, 1)];
      return [
        { type: 'duel', seed, hands: h, sides: [a, b], first: 0, ...more },
        { type: 'duel', seed, hands: h, sides: [b, a], first: 1, ...more },
      ];
    });
  const score = async (a, b) => {
    const jobs = duels(a, b),
      r = await runAll(dir, set, jobs),
      ok = r.filter(x => x.winner >= 0).length;
    return { win: r.filter((x, i) => x.winner === jobs[i].first).length / ok, n: ok, t: median(r.map(x => x.t)) };
  };
  try {
    if (what === 'duel') {
      const r = [];
      for (const k of o.k ? [o.k] : K) r.push({ k, ...(await score({ k }, { k, old: true })) });
      return r;
    }
    if (what === 'steps' || what === 'cross') {
      const r = [];
      for (let i = 0; i < 3; i++) {
        const s =
          what === 'steps' ? await score({ k: K[i + 1] }, { k: K[i] }) : await score({ k: K[i] }, { k: K[i + 1], old: true });
        r.push({
          name: what === 'steps' ? `${NAMES[i + 1]} against ${NAMES[i]}` : `new ${NAMES[i]} against old ${NAMES[i + 1]}`,
          ...s,
        });
      }
      return r;
    }
    if (what === 'spells') {
      const r = {};
      for (const k of o.k ? [o.k] : [K[1], K[2], K[3]]) {
        const jobs = seeds.map(seed => ({
            type: 'duel',
            seed,
            hands: [handOf(seed, 0), handOf(seed, 1)],
            sides: [{ k }, { k }],
          })),
          out = await runAll(dir, set, jobs),
          t = {};
        out.forEach((x, i) =>
          jobs[i].hands.forEach((h, side) => {
            if (x.winner < 0) return;
            for (const key of [h.slice(0, 3), h[0], `ult ${[...h].sort().join('')}`]) {
              t[key] ??= [0, 0];
              t[key][0] += x.winner === side;
              t[key][1]++;
            }
          }),
        );
        r[k] = { t: Object.fromEntries(Object.entries(t).map(([s, [a, b]]) => [s, a / b])), median: median(out.map(x => x.t)) };
        const v = Object.entries(r[k].t)
          .filter(([s]) => s.length === 3)
          .map(([, q]) => q - 0.5);
        r[k].spread = Math.sqrt(v.reduce((a, b) => a + b * b, 0) / v.length);
      }
      return r;
    }
    if (what === 'play') {
      const r = [];
      for (const habit of Object.keys(HABITS))
        for (const k of o.k ? [o.k] : K) {
          if (o.map !== undefined) {
            // The player's place in a whole match
            const out = await runAll(
              dir,
              set,
              seeds.map(seed => ({ type: 'match', seed, map: o.map, skill: K.indexOf(k), all: !!o.old, habit })),
            );
            r.push({
              habit,
              k,
              playerWins: out.filter(x => x.mages[0].place === 1).length / n,
              place: out.reduce((a, x) => a + x.mages[0].place, 0) / n,
            });
            continue;
          }
          const out = await runAll(
            dir,
            set,
            seeds.map(seed => ({
              type: 'duel',
              seed,
              hands: [handOf(seed, 0), handOf(seed, 1)],
              sides: [{}, { k, ...(o.old ? { old: true } : {}) }],
              habit,
            })),
          );
          r.push({ habit, k, win: out.filter(x => x.winner === 1).length / out.length, t: median(out.map(x => x.t)) });
        }
      return r;
    }
    if (what === 'match' || what === 'game' || what === 'levels') {
      const r = [];
      for (const map of o.map === undefined ? [3, 4, 2, 1, 0] : [o.map]) {
        const out = await runAll(
            dir,
            set,
            seeds.map((seed, i) => ({
              type: 'match',
              seed,
              map,
              skill: o.skill ?? 3,
              mixed: what === 'match',
              all: !!o.old,
              odd: what === 'levels' ? (i >> 2) % 4 : (i >> 1) % 2,
              ...(what === 'levels' ? { k: K } : {}),
            })),
          ),
          // Pets follow the seed, so the sides change every second match and not every one
          all = out.flatMap(x => x.mages),
          sum = (list, f) => list.reduce((a, m) => a + f(m), 0) / (list.length || 1),
          of = list => ({
            wins: list.filter(m => m.place === 1).length / out.length,
            place: sum(list, m => m.place),
            kills: sum(list, m => m.kills),
            lvl: sum(list, m => m.lvl),
            storm: list.filter(m => m.by === -1).length / list.length,
          });
        const groups =
          what === 'match'
            ? { new: all.filter(m => !m.old), old: all.filter(m => m.old) }
            : what === 'levels'
              ? Object.fromEntries(K.map((k, i) => [NAMES[i], all.filter(m => m.k === k)]))
              : { all };
        r.push({
          map,
          t: median(out.map(x => x.t)),
          ...Object.fromEntries(Object.entries(groups).map(([g, l]) => [g, of(l)])),
          raw: o.raw ? all : undefined,
        });
      }
      return r;
    }
    if (what === 'teams') {
      const r = [];
      for (const map of o.map === undefined ? [3, 4, 2, 1, 0] : [o.map])
        for (const split of [0, 2, 4, 'two']) {
          const out = await runAll(dir, set, seeds.map(seed => ({ type: 'match', seed, map, skill: o.skill ?? 3, split }))),
            all = out.flatMap(x => x.mages),
            won = team => out.filter(x => x.won === team).length / n;
          r.push({
            map,
            split,
            t: median(out.map(x => x.t)),
            longest: Math.max(...out.map(x => x.t)),
            endless: out.filter(x => !x.over).length,
            storm: all.filter(m => m.by === -1).length / all.length,
            ...(split ? { nobody: won(-1), back: out.reduce((a, x) => a + x.falls - x.last, 0) / n } : {}), // times somebody came back, for each match
            ...(split === 'two' ? { sun: won(0), moon: won(1), ahead: ahead(out), swaps: swaps(out) } : {}),
          });
        }
      return r;
    }
    if (what === 'cost') {
      const SIM = await import(pathToFileURL(join(dir, 'new/index.js'))),
        ms = [0, 0];
      for (let round = 0; round < 4; round++)
        for (const old of [0, 1]) {
          const w = SIM.create({ seed: 5 + round, map: 0, skill: 3 });
          w.mages.forEach(m => (m.ai.old = !!old));
          const t0 = performance.now();
          for (let i = 0; i < 3000; i++) {
            SIM.step(w, {}, 1 / 60);
            w.ev.length = 0;
          }
          if (round) ms[old] += (performance.now() - t0) / 9000;
        }
      return { new: ms[0], old: ms[1], ratio: ms[0] / ms[1] };
    }
    throw Error(`Unknown measure: ${what}`);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
}

if (!isMainThread) work(workerData);
else if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const [what, ...rest] = process.argv.slice(2),
    o = {};
  for (let i = 0; i < rest.length; i += 2) {
    const k = rest[i].slice(2),
      v = rest[i + 1];
    o[k] =
      k === 'set'
        ? Object.fromEntries(
            v
              .split(',')
              .map(p => p.split('='))
              .map(([a, b]) => [a, Number(b)]),
          )
        : k === 'ref'
          ? v
          : Number(v);
  }
  const show = v =>
    typeof v === 'number' && !Number.isInteger(v)
      ? Number(v.toFixed(3))
      : v && typeof v === 'object'
        ? Object.fromEntries(Object.entries(v).map(([k, q]) => [k, show(q)]))
        : v;
  const r = await measure(what, o);
  for (const line of Array.isArray(r) ? r : [r]) console.log(JSON.stringify(show(line)));
}
