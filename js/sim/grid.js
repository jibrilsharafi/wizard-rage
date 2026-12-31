// The grid lives outside the JSON world. Replacing a filtered array drops its index too.
const grids = new WeakMap();
const SIDE = 12;
const cell = x => Math.floor(x / SIDE);
const key = (x, z) => x * 65536 + z;
const square = o => key(cell(o.x), cell(o.z));

function insert(g, entry) {
  const k = square(entry.o);
  let list = g.cells.get(k);
  if (!list) g.cells.set(k, (list = []));
  list.push(entry);
  entry.k = k;
}

// New shots and drops must be visible to the very next bot.
function extend(g, all) {
  while (g.length < all.length) {
    const o = all[g.length++],
      entry = { o, order: g.next++ };
    g.entries.set(o, entry);
    insert(g, entry);
  }
}

export function index(all) {
  const g = { cells: new Map(), entries: new Map(), length: 0, next: 0 };
  grids.set(all, g);
  extend(g, all);
}

export function beginTick(w) {
  // The host can move mages between ticks. Drops and scenery only change here.
  if (w.mages.length >= 40) index(w.mages);
  if (w.gates) index(w.zones);
  if (w.shots.length >= 40 || w.gates) index(w.shots);
  for (const all of [w.gems, w.hearts, w.rocks, w.pads, w.areas, w.gates, w.walls])
    if (all && all.length >= 40 && !grids.has(all)) index(all);
}

export function endTick(w) {
  grids.delete(w.mages);
}

export function move(all, o) {
  const g = grids.get(all),
    entry = g?.entries.get(o);
  if (!entry || square(o) === entry.k) return;
  const list = g.cells.get(entry.k);
  list.splice(list.indexOf(entry), 1);
  insert(g, entry);
}

export function take(all, o) {
  const g = grids.get(all);
  if (g) {
    const entry = g.entries.get(o),
      list = g.cells.get(entry.k);
    list.splice(list.indexOf(entry), 1);
    g.entries.delete(o);
    g.length--;
  }
  all.splice(all.indexOf(o), 1);
}

// Cell order must never decide who gets hit or which way a bot turns.
export function nearby(all, at, r) {
  const g = grids.get(all);
  if (!g || !Number.isFinite(r) || r * r > SIDE * SIDE * all.length) return all;
  extend(g, all);
  const hits = [],
    right = cell(at.x + r),
    top = cell(at.z + r);
  for (let x = cell(at.x - r); x <= right; x++)
    for (let z = cell(at.z - r); z <= top; z++) {
      const bucket = g.cells.get(key(x, z));
      if (bucket) for (const e of bucket)
        if (Math.abs(e.o.x - at.x) <= r && Math.abs(e.o.z - at.z) <= r) hits.push(e);
    }
  if (hits.length > 1) hits.sort((a, b) => a.order - b.order);
  for (let i = 0; i < hits.length; i++) hits[i] = hits[i].o;
  return hits;
}
