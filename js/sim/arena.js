// Arena shape, biomes, walls, path to the center and the storm ring.
import { ARENA, groundOf, RUSH, WR } from './constants.js';
import { closeTime } from './laws.js';
import { index, nearby } from './grid.js';
import { H } from './math.js';

export const ISLES_START = -ARENA[2].hx - 12; // origin of the six lava stripes
export const inside = (w, x, z, g = 0) => {
  const a = groundOf(w);
  return a.r ? H(x, z) < a.hx - g : Math.abs(x) < a.hx - g && Math.abs(z) < a.hz - g;
};

// Map 0 Wildlands: meadow center, then volcano, snow and canyon. 1 Labyrinth. 2 Lava Isles.
// 3 Courtyard and 5 Ring: meadow. 4 Frozen Lake: snow around a meadow. 6 Rush Hour: the Wildlands sectors, a city and a forest.
/** The sectors of Rush Hour, all of the same size. C is the city, G the forest. */
export const SECTORS = 'FCWGE';
export const biome = (x, z, map = 0) => {
  const R = H(x, z),
    a = Math.atan2(z, x) + Math.PI;
  if (map === 3 || map === 5) return 'M';
  if (map === 4) return R < 11 ? 'M' : 'W';
  if (map === RUSH) return R < 20 ? 'M' : SECTORS[Math.floor((a / (2 * Math.PI)) * SECTORS.length) % SECTORS.length];
  return map === 1
    ? Math.max(Math.abs(x), Math.abs(z)) < 49
      ? 'M'
      : 'E'
    : map === 2
      ? R < 14
        ? 'M'
        : Math.floor((x - ISLES_START) / 36.7) % 2
          ? 'E'
          : 'F'
      : R < 20
        ? 'M'
        : 'FWE'[Math.floor(a / 2.0944) % 3];
};

/* Walls never change during a match, so lookups and the way to the center are computed once. */
const CACHE = new WeakMap();

const cell = (v, n) => Math.max(0, Math.min(n - 1, Math.floor(v / 2) + n / 2));
// Keep the original wall grid alignment, including on the negative side.
const block = x => Math.floor((x + 2) / 4);

function nav(w) {
  let c = CACHE.get(w.walls);
  if (c) return c;
  const a = groundOf(w),
    n = 2 * Math.ceil(Math.max(a.hx, a.hz) / 2 + 3),
    g = new Map();
  for (const o of w.walls) {
    const k = block(o.x) * n + block(o.z);
    g.has(k) ? g.get(k).push(o) : g.set(k, [o]);
  }
  const shut = new Uint8Array(n * n),
    lava = w.areas.filter(a => a.t === 'lava');
  if (lava.length > 40) index(lava);
  c = { n, g, by: new Map(), lava, shut, to: new Map() };
  CACHE.set(w.walls, c);
  for (let i = 0; i < n; i++)
    for (let j = 0; j < n; j++) {
      const x = i * 2 + 1 - n,
        z = j * 2 + 1 - n;
      if (!inside(w, x, z) || hitWall(w, x, z, 0.75) || nearby(lava, { x, z }, 6).some(a => H(a.x - x, a.z - z) < a.r + 0.4))
        shut[i * n + j] = 1;
    }
  c.d = flood(shut, (n / 2) * (n + 1), n);
  return c;
}

/** Steps from every cell to this one, around walls and lava. */
function flood(shut, from, n) {
  const d = new Float32Array(n * n).fill(1e9),
    q = [from];
  d[from] = 0;
  for (let head = 0; head < q.length; head++) {
    const k = q[head],
      i = (k / n) | 0,
      j = k % n;
    for (let a = -1; a < 2; a++)
      for (let b = -1; b < 2; b++) {
        const x = i + a,
          z = j + b,
          e = x * n + z;
        if (x < 0 || z < 0 || x >= n || z >= n || shut[e] || (a && b && (shut[i * n + z] || shut[x * n + j])))
          continue;
        const v = d[k] + (a && b ? 1.41 : 1);
        if (v < d[e] - 0.01) {
          d[e] = v;
          q.push(e);
        }
      }
  }
  return d;
}

function wallsNear(w, x, z) {
  const { n, g, by } = nav(w),
    k = block(x) * n + block(z);
  let l = by.get(k);
  if (!l) {
    l = [];
    for (let a = -1; a < 2; a++) for (let b = -1; b < 2; b++) l.push(...(g.get(k + a * n + b) || []));
    by.set(k, l);
  }
  return l;
}

export function around(w, x, z, fn) {
  for (const o of wallsNear(w, x, z)) if (fn(o)) return o;
  return null;
}

export const hitWall = (w, x, z, r) => (w.walls.length ? around(w, x, z, o => H(o.x - x, o.z - z) < WR + r) : null);

/** Unit step along the shortest open way to the center. */
export const inward = (w, x, z) => along(nav(w).d, x, z, 0, 0);

const WAYS = 24; // places whose ways are remembered
/** Unit step along the shortest open way to the place at. */
export function toward(w, x, z, at) {
  const { n, to, shut } = nav(w),
    k = cell(at.x, n) * n + cell(at.z, n);
  if (!to.has(k)) {
    if (to.size >= WAYS) to.delete(to.keys().next().value);
    to.set(k, flood(shut, k, n));
  }
  return along(to.get(k), x, z, at.x, at.z);
}

/** Follows the steps down from (x, z) to (tx, tz), or goes straight when they do not help. */
function along(d, x, z, tx, tz) {
  const n = Math.sqrt(d.length);
  let i = cell(x, n),
    j = cell(z, n);
  for (let s = 0; s < 3; s++) {
    let b = d[i * n + j],
      bi = i,
      bj = j;
    for (let a = -1; a < 2; a++)
      for (let c = -1; c < 2; c++) {
        const p = i + a,
          q = j + c;
        if (p < 0 || q < 0 || p >= n || q >= n) continue;
        if (d[p * n + q] < b) {
          b = d[p * n + q];
          bi = p;
          bj = q;
        }
      }
    i = bi;
    j = bj;
  }
  let dx = i * 2 + 1 - n - x,
    dz = j * 2 + 1 - n - z,
    l = H(dx, dz);
  if (l < 0.5 || d[i * n + j] > 1e8) {
    dx = tx - x;
    dz = tz - z;
    l = H(dx, dz) || 1;
  }
  return { x: dx / l, z: dz / l };
}

export function clear(w, a, b, feet) {
  const dx = b.x - a.x,
    dz = b.z - a.z,
    n = Math.ceil(H(dx, dz) / 1.2);
  const lava = feet ? nav(w).lava : [];
  for (let i = 1; i < n; i++) {
    const x = a.x + (dx * i) / n,
      z = a.z + (dz * i) / n;
    if (hitWall(w, x, z, feet ? 0.5 : 0.15) || (feet && nearby(lava, { x, z }, 6).some(o => H(o.x - x, o.z - z) < o.r))) return false;
  }
  return true;
}

export const ringAt = (w, t) => {
  const { r0, wait, duel } = groundOf(w);
  return Math.max(duel || w.custom ? 0 : 1, r0 - (Math.max(0, t - wait) * r0) / closeTime(w));
};
