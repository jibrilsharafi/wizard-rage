import { TUNE } from './tuning.js';
// Builds a new match: walls, rivers, rocks, pads and mages.
import { biome, hitWall, inside, SECTORS } from './arena.js';
import { ARENA, BOTS, groundOf, MIN_RUSH, RUSH, STREET } from './constants.js';
import { cleanCustom, CUSTOM_BASE, groundFor, placeTiles } from './custom.js';
import { cleanLaws, crowdOf, LAW, law } from './laws.js';
import { index } from './grid.js';
import { H, rnd } from './math.js';
import { gem, heart } from './pickups.js';
import { cleanPet, PET_KINDS } from './pets.js';
import { pickOf } from './rules.js';
import { cleanTeams, teamMages } from './teams.js';

/** Buildings in the city of Rush Hour, one for each block between the streets. Some blocks stay empty, as squares. */
function city(w, free) {
  const { hx } = groundOf(w),
    n = Math.ceil(hx / STREET);
  for (let i = -n; i < n; i++)
    for (let j = -n; j < n; j++) {
      const x = (i + 0.5) * STREET,
        z = (j + 0.5) * STREET,
        [a, b] = [[2, 2], [2, 1], [1, 2]][(rnd(w) * 3) | 0], // blocks on each side of the middle one
        h = 1 + ((rnd(w) * 4) | 0),
        corners = [-9, 9].flatMap(p => [-9, 9].map(q => [x + p, z + q]));
      if (rnd(w) < 0.18 || H(x, z) < 34 || !free(x, z, 7)) continue;
      if (!corners.every(([p, q]) => biome(p, q, w.map) === 'C' && inside(w, p, q, 3))) continue;
      // Full to the middle, or somebody could end up inside
      for (let p = -a; p <= a; p++) for (let q = -b; q <= b; q++) w.walls.push({ x: x + p * 1.9, z: z + q * 1.9, a: 0, h });
    }
}

/** Shrines that are hard to reach, in every sector of Rush Hour: behind lava for 3 spells in a row, in a maze for 4. */
function guarded(w) {
  const { hx } = groundOf(w);
  (hx < 200 ? [0.68] : [0.58, 0.84]).forEach((far, ring) => {
    for (let i = 0; i < SECTORS.length; i++) {
      const a = -Math.PI + ((i + 0.5) / SECTORS.length) * 2 * Math.PI,
        x = Math.cos(a) * hx * far,
        z = Math.sin(a) * hx * far,
        maze = (i + ring) % 2 > 0,
        door = rnd(w) * 6.283,
        // Everything on a circle but where the door is
        circle = (R, n, open, put) => {
          for (let k = 0; k < n; k++) {
            const q = (k / n) * 6.283,
              d = Math.atan2(Math.sin(q - open), Math.cos(q - open));
            if (Math.abs(d) * R > 3.6) put(x + Math.cos(q) * R, z + Math.sin(q) * R, q + 1.571);
          }
        },
        wall = (x, z, a) => w.walls.push({ x, z, a });
      w.shrines.push({ x, z, p: 0, by: -1, cool: 0, row: maze ? 4 : 3, room: maze ? 15 : 10 });
      if (maze) {
        // Two rings with the doors on opposite sides, and a pool of lava on each way round
        circle(6.5, 22, door, wall);
        circle(13, 43, door + Math.PI, wall);
        for (const side of [1, -1]) {
          const q = door + side * 1.571;
          w.areas.push({ t: 'lava', x: x + Math.cos(q) * 8.7, z: z + Math.sin(q) * 8.7, r: 1.2 });
        }
      } else circle(6.6, 13, door, (x, z) => w.areas.push({ t: 'lava', x, z, r: 1.9 }));
    }
  });
}

function layout(w, spot, free) {
  const wall = (x, z, a) => {
      if (inside(w, x, z, 1) && free(x, z, 1)) w.walls.push({ x, z, a });
    },
    line = (x, z, a, len, bend = 0) => {
      for (let s = 0; s < len; s += 1.9) {
        wall(x, z, a);
        x += Math.cos(a) * 1.9;
        z += Math.sin(a) * 1.9;
        a += bend;
      }
    },
    gaps = (R, n, width) => {
      const o = rnd(w) * 6.283;
      return a => {
        for (let i = 0; i < n; i++) {
          let d = a - o - (i / n) * 6.283;
          d = Math.atan2(Math.sin(d), Math.cos(d));
          if (Math.abs(d) * R < width / 2) return true;
        }
        return false;
      };
    };
  if (w.map === 0 || w.map === RUSH)
    for (let i = 0; i < (w.map === RUSH ? groundOf(w).pads * 1.6 : 32); i++) {
      const p = spot(16, 10);
      if (w.map === RUSH && biome(p.x, p.z, w.map) === 'C') continue;
      line(p.x, p.z, rnd(w) * 6.283, 7 + rnd(w) * 13, (rnd(w) - 0.5) * 0.34);
    }
  if (w.map === RUSH) city(w, free);
  if (w.map === 1) {
    // A real maze: carve a path through every cell, then knock down extra walls so there is always a second way round
    const n = 11,
      s = 14,
      o = -77,
      seen = new Set([60]),
      open = new Set(),
      st = [60],
      D = [
        [1, 0],
        [-1, 0],
        [0, 1],
        [0, -1],
      ],
      key = (a, b) => Math.min(a, b) + ':' + Math.max(a, b);
    while (st.length) {
      const c = st[st.length - 1],
        x = c % n,
        y = (c / n) | 0,
        l = D.map(([a, b]) => [x + a, y + b]).filter(
          ([a, b]) => a >= 0 && b >= 0 && a < n && b < n && !seen.has(b * n + a),
        );
      if (!l.length) {
        st.pop();
        continue;
      }
      const [a, b] = l[(rnd(w) * l.length) | 0],
        e = b * n + a;
      seen.add(e);
      open.add(key(c, e));
      st.push(e);
    }
    for (let y = 0; y < n; y++)
      for (let x = 0; x < n; x++)
        for (const [a, b] of [
          [1, 0],
          [0, 1],
        ]) {
          if (x + a >= n || y + b >= n) continue;
          const c = y * n + x;
          if (open.has(key(c, (y + b) * n + x + a)) || rnd(w) < 0.42) continue;
          const X = o + (x + a) * s,
            Z = o + (y + b) * s;
          for (let q = 0; q <= s; q += 2) wall(a ? X : o + x * s + q, a ? o + y * s + q : Z, a ? 1.571 : 0);
        }
  }
  if (w.map === 3) {
    // Two broken rings of hedge around the shrine
    for (const [R, n, width] of [
      [14, 3, 8],
      [29, 5, 11],
    ]) {
      const gap = gaps(R, n, width);
      for (let a = 0; a < 6.283; a += 1.9 / R) if (!gap(a)) wall(Math.cos(a) * R, Math.sin(a) * R, a + 1.571);
    }
  }
  if (w.map === 4)
    for (let i = 0; i < 14; i++) {
      const p = spot(12, 8);
      line(p.x, p.z, rnd(w) * 6.283, 6 + rnd(w) * 8, (rnd(w) - 0.5) * 0.34);
    }
  if (w.map === 2)
    for (let i = 0; i < 12; i++) {
      const p = spot(9);
      line(p.x, p.z, rnd(w) * 6.283, 5 + rnd(w) * 7, (rnd(w) - 0.5) * 0.4);
    }
}

function rivers(w) {
  const hot = (x, z, r) => {
    if (w.shrines.every(o => H(o.x - x, o.z - z) > r + 4.5)) w.areas.push({ t: 'lava', x, z, r });
  };
  // Six rivers cross the long arena; each has two or three fords
  [-78, -50, -22, 22, 50, 78].forEach((X, k) => {
    const o = rnd(w) * 6.283,
      n = k % 2 ? 2 : 3,
      b = [];
    for (let i = 0; i < n; i++) b.push(-56 + (112 * (i + 0.25 + rnd(w) * 0.5)) / n);
    for (let z = -56; z < 57; z += 3) {
      if (b.some(q => Math.abs(q - z) < 5.4)) continue;
      hot(X + Math.sin(z * 0.09 + o) * 4.5, z, 2.2 + rnd(w) * 0.8);
    }
    const z = (rnd(w) - 0.5) * 70;
    if (b.every(q => Math.abs(q - z) > 9))
      for (let s = 3; s < 11; s += 3) hot(X + Math.sin(z * 0.09 + o) * 4.5 + s * (k % 2 ? 1 : -1), z, 2);
  });
}

/** Pools of lava on open ground. They leave a way round, also next to walls and rivers. */
function moreLava(w, spot, free) {
  const { r, hx, hz } = groundOf(w),
    many = Math.round(((r ? Math.PI : 4) * hx * hz * LAW.lava * law(w, 'lava')) / 1000);
  for (let k = 0, c = 0; k < many * 40 && c < many; k++) {
    const size = 1.8 + rnd(w) * 1.4,
      p = spot(11, size + 3);
    if (!free(p.x, p.z, size + 3.2) || hitWall(w, p.x, p.z, size + 1.6)) continue;
    w.areas.push({ t: 'lava', ...p, r: size });
    c++;
  }
}

function lawsOnMages(w) {
  const weak = LAW.frail ** law(w, 'frail');
  for (const m of w.mages) {
    if (weak < 1) m.hp = m.max = Math.round(m.max * weak);
    if (law(w, 'ready')) while (m.picks.length < 3) m.picks += pickOf(w);
  }
}

/** Squads: people go where they chose and bots fill the rest. Each squad starts together, as far as it can from the others. */
function makeSquads(w, teams, size) {
  const room = Array(w.mages.length / size).fill(size);
  for (const team of teams) room[team]--;
  w.mages.forEach((m, i) => {
    m.team = teams[i] ?? room.findIndex(n => n > 0);
    if (i >= teams.length) room[m.team]--;
  });
  const places = w.mages.map(({ x, z }) => ({ x, z })),
    gaps = places.map(() => Infinity);
  let at = places[(rnd(w) * places.length) | 0];
  for (let team = 0; team < room.length; team++) {
    const a = rnd(w) * 6.283;
    w.mages
      .filter(m => m.team === team)
      .forEach((m, i) => Object.assign(m, i ? beside(w, at, a + (i / (size - 1)) * 6.283) : at));
    places.forEach((p, i) => (gaps[i] = Math.min(gaps[i], H(p.x - at.x, p.z - at.z))));
    at = places[gaps.indexOf(Math.max(...gaps))];
  }
}

const onPad = (w, x, z) => w.pads.some(o => H(o.x - x, o.z - z) < 1.5);

/** Free ground 2.5 m from a place, near this direction. */
function beside(w, at, a) {
  for (let i = 0; i < 12; i++) {
    const q = a + (i % 2 ? 1 : -1) * Math.ceil(i / 2) * 0.5,
      x = at.x + Math.cos(q) * 2.5,
      z = at.z + Math.sin(q) * 2.5;
    if (
      inside(w, x, z, 1) &&
      !hitWall(w, x, z, 0.6) &&
      !(w.custom && onPad(w, x, z)) &&
      !w.areas.some(o => o.t === 'lava' && H(o.x - x, o.z - z) < o.r + 0.6) &&
      !w.rocks.some(o => H(o.x - x, o.z - z) < o.r + 0.6)
    )
      return { x, z };
  }
  return at;
}

/** Two teams: people go where they chose, and bots fill both to the same size. */
function makeTeams(w, teams) {
  const half = w.mages.length / 2,
    free = [0, 1].map(team => half - teams.filter(t => t === team).length),
    pet = (rnd(w) * PET_KINDS.length) | 0;
  w.mages.forEach((m, i) => {
    m.team = teams[i] ?? (free[0] > 0 && (i % 2 || free[1] <= 0) ? 0 : 1);
    // The bots of each team bring all the pets in turn, so no team has the better ones
    if (i >= teams.length) m.pet = PET_KINDS[(pet + free[m.team]--) % PET_KINDS.length];
  });
  // Each team takes its half of the places already found, cut by a random line through the center
  const a = rnd(w) * 6.283,
    side = p => p.x * Math.cos(a) + p.z * Math.sin(a),
    places = w.mages.map(({ x, z }) => ({ x, z })).sort((p, q) => side(p) - side(q));
  for (const team of [0, 1]) {
    const mine = places.splice(0, half),
      { x, z } = mine[(rnd(w) * half) | 0];
    mine.sort((p, q) => H(p.x - x, p.z - z) - H(q.x - x, q.z - z));
    for (const m of w.mages) if (m.team === team) Object.assign(m, mine.shift()); // people come first, so they start together
  }
}

export function create({
  seed = 1,
  map = 0,
  mages,
  skill = 1,
  player = '',
  practice = false,
  humans = null,
  custom = null,
  pets = [],
  laws = null,
  teams = null, // the team each person asks for, or null when everyone is alone
  size = 0, // mages of a squad, or 0 for two teams
} = {}) {
  custom = practice ? null : cleanCustom(custom);
  if (custom) map = CUSTOM_BASE;
  mages = custom ? custom.mages : mages ?? ARENA[map].mages;
  laws = practice || custom ? null : cleanLaws(laws);
  if (map === RUSH) {
    if (!size) teams = null; // pairs and fours only: nobody comes back alone
    mages = Math.min(ARENA[map].mages, Math.max(MIN_RUSH, Math.floor(mages) || MIN_RUSH));
  } else mages = crowdOf(laws, mages);
  const hs = humans || (player ? [player] : []);
  mages = Math.max(mages, hs.length); // a small map makes room for everyone
  teams = practice ? null : cleanTeams(teams, hs.length, size);
  if (teams) mages = teamMages(mages, teams, size);
  let A = custom ? groundFor(custom.grid) : ARENA[map];
  if (map === RUSH) {
    // Once the device is full, the crowd rule packs the same mages into less ground.
    const share = mages / (A.mages * (1 + LAW.crowd * (laws?.crowd || 0))),
      radius = Math.round(A.hx * Math.sqrt(share));
    A = { ...A, mages, hx: radius, hz: radius, r0: radius, shrines: radius * 0.4 };
    for (const k of ['rocks', 'pads', 'bush']) A[k] = Math.ceil(A[k] * share);
    for (const k of ['gems', 'hearts']) A[k] = Math.ceil(A[k] * mages / ARENA[map].mages);
  }
  const w = {
    seed,
    map,
    walls: [],
    t: 0,
    skill,
    practice,
    nid: 1,
    ring: A.r0,
    mages: [],
    shots: [],
    zones: [],
    gems: [],
    hearts: [],
    rocks: [],
    areas: [],
    pads: [],
    shrines: [],
    ev: [],
    over: false,
  };
  if (map === RUSH) Object.assign(w, { ground: A, gates: [] });
  if (custom) Object.assign(w, { custom, ground: A });
  if (map === RUSH || (custom && mages >= 40)) w.crowd = true; // draw and look up only what is near
  if (laws) w.laws = laws;
  const near = Math.min(1, A.hx / 77), // small maps keep less room free around the center
    spot = (min, g = 6) => {
      for (;;) {
        const x = (rnd(w) * 2 - 1) * A.hx,
          z = (rnd(w) * 2 - 1) * A.hz;
        if (H(x, z) > min && inside(w, x, z, g)) return { x, z };
      }
    };
  const free = (x, z, g) =>
    w.areas.every(o => H(o.x - x, o.z - z) > o.r + g) &&
    (!w.gates || w.gates.every(o => H(o.x - x, o.z - z) > 2 + g && H(o.exit.x - x, o.exit.z - z) > 2 + g)) &&
    w.pads.every(o => H(o.x - x, o.z - z) > 2 + g) &&
    w.shrines.every(o => H(o.x - x, o.z - z) > (o.room || 4) + g);
  if (!custom) w.shrines.push({ x: 0, z: 0, p: 0, by: -1, cool: 0 });
  for (let i = 0; A.shrines && i < 3; i++) {
    const a = -Math.PI + (i + 0.5) * 2.0944;
    w.shrines.push({ x: Math.cos(a) * A.shrines, z: Math.sin(a) * A.shrines, p: 0, by: -1, cool: 0 });
  }
  const put = (t, b, n, r0, r1) => {
    for (let k = 0, c = 0; k < 500 && c < n; k++) {
      const p = spot((b ? 23 : 9) * near),
        r = r0 + rnd(w) * (r1 - r0);
      if ((!b || biome(p.x, p.z, map) === b) && free(p.x, p.z, r + 1)) {
        w.areas.push({ t, ...p, r });
        c++;
      }
    }
  };
  if (map === RUSH) {
    guarded(w);
    put('lava', 'F', A.pads, 2.4, 4.6);
    put('ice', 'W', A.pads, 4, 8);
    put('bush', 'G', A.pads * 0.6, 2.4, 3.4);
  }
  if (map === 0) {
    put('lava', 'F', 10, 2.4, 4.6);
    put('ice', 'W', 8, 5.5, 9);
  }
  if (map === 2 && !practice) rivers(w);
  if (map === 4) {
    put('ice', 'W', 3, 9, 12);
    put('ice', 'W', 6, 4, 6.5);
  }
  if (custom) placeTiles(w, custom.grid);
  else put('bush', '', A.bush, 2.1, 3);
  for (let k = 0, c = 0; !custom && k < 200 && c < A.pads; k++) {
    const p = spot((map ? 12 : 22) * near, 14 * near);
    if (!free(p.x, p.z, 3)) continue;
    const a = Math.atan2(-p.z, -p.x) + (rnd(w) - 0.5) * 2.4;
    if (w.gates) {
      // The violet express leaves beside a jump pad and skips almost half the walk home.
      const x = p.x + 5 * Math.sin(a),
        z = p.z - 5 * Math.cos(a),
        exit = { x: x * TUNE.gate.destination, z: z * TUNE.gate.destination };
      if (!free(x, z, 2) || !free(exit.x, exit.z, 2) || H(x, z) < 30) continue;
      w.gates.push({ x, z, exit });
    }
    w.pads.push({ ...p, dx: Math.cos(a), dz: Math.sin(a) });
    c++;
  }
  if (!practice && !custom) layout(w, spot, free);
  moreLava(w, spot, free);
  if (w.gates && law(w, 'lava')) w.walls = w.walls.slice(); // rebuild paths with the extra lava
  for (let k = 0; !custom && k < 2500 && w.rocks.length < A.rocks; k++) {
    const p = spot(8 * near, 3),
      b = biome(p.x, p.z, map),
      q = rnd(w),
      kind =
        b === 'F'
          ? q < 0.35
            ? 2
            : q < 0.75
              ? 1
              : 0
          : b === 'W'
            ? q < 0.6
              ? 0
              : 1
            : b === 'E'
              ? q < 0.12
                ? 2
                : q < 0.9
                  ? 1
                  : 0
              : q < (b === 'G' ? 0.93 : b === 'C' ? 0.5 : 0.7)
                ? 0
                : 1,
      r = kind === 2 ? 0.8 : 0.8 + rnd(w) * (b === 'E' ? 1.5 : 0.9);
    if (
      free(p.x, p.z, r) &&
      !hitWall(w, p.x, p.z, r + 1.5) &&
      w.rocks.every(o => H(o.x - p.x, o.z - p.z) > o.r + r + 2.6)
    )
      w.rocks.push({ id: w.nid++, ...p, r, k: kind, b, hp: kind === 2 ? 1 : r * 42 });
  }
  // The trees that make a forest of it
  for (let k = 0, c = 0; map === RUSH && k < 3000 && c < A.rocks * 0.4; k++) {
    const p = spot(23, 3),
      r = 0.9 + rnd(w) * 0.8;
    if (biome(p.x, p.z, map) !== 'G' || !free(p.x, p.z, r) || hitWall(w, p.x, p.z, r + 1.5)) continue;
    if (w.rocks.some(o => H(o.x - p.x, o.z - p.z) < o.r + r + 2.6)) continue;
    w.rocks.push({ id: w.nid++, ...p, r, k: 0, b: 'G', hp: r * 42 });
    c++;
  }
  if (law(w, 'crystal'))
    for (const o of w.rocks) if (rnd(w) < LAW.crystal * law(w, 'crystal')) Object.assign(o, { k: 2, r: 0.8, hp: 1 });
  const n = practice ? 7 : mages,
    off = rnd(w) * 6;
  for (let i = 0; i < n; i++) {
    const me = i < hs.length,
      a = off + (i / n) * 6.283,
      d = practice ? 7 + i : Math.sqrt((i + 0.5 + rnd(w) * 0.3) / n) * (A.hx - 7) + 3,
      b = practice ? a : off + i * 2.39996;
    let x = practice && me ? 0 : Math.cos(b) * d,
      z = practice && me ? 5 : Math.sin(b) * d;
    if (!A.r && !practice) {
      x = (((i * 0.75488 + off) % 1) * 2 - 1) * (A.hx - 6);
      z = (((i * 0.56984 + off) % 1) * 2 - 1) * (A.hz - 6);
    } // even spread on a rectangle
    const sx = x,
      sz = z;
    let q = 0;
    while (
      q < 30 &&
      (hitWall(w, x, z, 1) ||
        w.areas.some(o => o.t === 'lava' && H(o.x - x, o.z - z) < o.r + 1.2) ||
        (custom && (!inside(w, x, z, 1) || onPad(w, x, z) || w.rocks.some(o => H(o.x - x, o.z - z) < o.r + 1))))
    ) {
      x = sx + (rnd(w) - 0.5) * (4 + q * 0.4);
      z = sz + (rnd(w) - 0.5) * (4 + q * 0.4);
      q++;
    }
    // A dense drawing can exhaust the retries. The grass beyond each axis is always clear.
    if (custom && q === 30) {
      const axis = Math.round(b / (Math.PI / 2)) * (Math.PI / 2),
        angle = axis + (rnd(w) - 0.5) * 0.7;
      x = Math.cos(angle) * (A.hx - 2);
      z = Math.sin(angle) * (A.hx - 2);
    }
    const pet = me ? cleanPet(pets[i]) : practice ? '' : PET_KINDS[(i + (seed >>> 0)) % PET_KINDS.length];
    w.mages.push({
      id: i,
      name: me ? 'You' : practice ? 'Dummy' : BOTS[(i + (seed % 7)) % BOTS.length],
      bot: !me,
      dummy: practice && !me,
      x,
      z,
      vx: 0,
      vz: 0,
      kx: 0,
      kz: 0,
      fx: -Math.cos(a),
      fz: -Math.sin(a),
      hp: 300,
      max: 300,
      lvl: 1,
      xp: 0,
      n: 0,
      up: {},
      ...(pet ? { pet, wait: 0 } : {}),
      offer: null,
      picks: me ? hs[i] : pickOf(w),
      cd: 1 + rnd(w),
      air: 0,
      dx: 0,
      dz: 0,
      slow: 0,
      stun: 0,
      frz: 0,
      cold: 0, // before it can be frozen again
      imm: 0,
      burn: 0,
      wild: 0,
      by: -1,
      hid: false,
      ucd: 0,
      rec: 0,
      dealt: 0,
      hurt: 0, // health lost, without what the shield took
      cured: 0, // health won back
      raised: 0, // friends brought back
      heat: 0,
      heatT: 0,
      sh: 0,
      shcd: 0,
      mist: 0,
      mcd: 0,
      tick: 0,
      lv: 0,
      st: 0,
      last: 9,
      alive: true,
      kills: 0,
      place: 0,
      ai: {
        t: 0,
        x: 0,
        z: 0,
        fire: false,
        side: rnd(w) < 0.5 ? -1 : 1,
        mood: 0.25 + rnd(w) * 0.75,
        k: Math.min(1, [0.2, 0.48, 0.7, 1][skill] + (skill < 3 ? (rnd(w) - 0.5) * 0.14 : 0)),
      },
    });
    if (w.crowd && !me && i >= BOTS.length) w.mages[i].name += ' ' + (1 + Math.floor(i / BOTS.length));
    if (!custom) w.rocks = w.rocks.filter(o => H(o.x - x, o.z - z) > o.r + 3); // what a player painted stays
  }
  if (!practice && n > 8)
    for (let q = 0; q < Math.max(1, hs.length); q++) {
      const j = 8 + ((rnd(w) * (n - 8)) | 0),
        a = w.mages[q],
        b = w.mages[j];
      [a.x, a.z, b.x, b.z] = [b.x, b.z, a.x, a.z];
    } // the player does not always start in the middle
  if (teams) {
    w.teams = true;
    if (size) w.size = size;
    if (size) makeSquads(w, teams, size);
    else makeTeams(w, teams);
  }
  lawsOnMages(w);
  if (w.crowd) {
    index(w.rocks);
    index(w.areas);
  }
  for (let i = 0; i < A.gems * (law(w, 'feast') ? LAW.feast : 1); i++) gem(w);
  for (let i = 0; i < A.hearts * LAW.hearts ** law(w, 'hearts'); i++) heart(w);
  return w;
}
