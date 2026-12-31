import test from 'node:test';
import assert from 'node:assert/strict';
import { centerOf, cleanCustom, emptyGrid, fits, GRID, resize, sealedTiles, sideOf } from '../js/sim/custom.js';
import { hitWall, inside } from '../js/sim/arena.js';
import { ARENA, WR } from '../js/sim/constants.js';
import { create, step } from '../js/sim/index.js';

const GRID_SIZE = GRID.usual,
  EMPTY_GRID = emptyGrid(GRID_SIZE),
  CENTER = centerOf(EMPTY_GRID);
/** Draws tiles on an empty grid: grid({ w: [[x, y], ...] }). */
const grid = tiles => {
  const g = [...EMPTY_GRID];
  for (const [tile, list] of Object.entries(tiles)) for (const [x, y] of list) g[y * GRID_SIZE + x] = tile;
  return g.join('');
};
const row = (y, from, to) => Array.from({ length: to - from + 1 }, (_, i) => [from + i, y]);
const world = (g, more) => create({ seed: 33, custom: { grid: g, mages: 12 }, player: 'F', ...more });

test('host and guest build the same arena from the blueprint', () => {
  const custom = { mages: 20, grid: grid({ w: [[4, 0]], b: [[1, 0]], i: [[2, 0]], l: [[3, 0]], r: [[5, 0]], p: [[6, 0]], s: [[7, 0]] }) };
  const opts = { seed: 33, custom, skill: 3, humans: ['F', 'W'] };
  const host = create(opts),
    guest = create({ ...opts, custom: JSON.parse(JSON.stringify(cleanCustom(custom))) });
  assert.deepEqual(host, guest);
  assert.equal(host.mages.length, 20);
  assert.deepEqual(host.areas.map(a => a.t), ['bush', 'ice', 'lava']);
  assert.equal(host.pads.length, 1);
  assert.equal(host.shrines.length, 2);
  for (let i = 0; i < 600; i++) step(host, {}, 1 / 30);
  assert.ok(host.mages.every(m => Number.isFinite(m.x) && Number.isFinite(m.z)));
});

test('blueprints with a wrong shape are refused', () => {
  for (const bad of [null, {}, { grid: '.' }, { grid: emptyGrid(1) }, { grid: emptyGrid(8) }, { grid: emptyGrid(25) }, { grid: '.'.repeat(80) }, { grid: 'x'.repeat(GRID_SIZE ** 2) }, { grid: EMPTY_GRID, format: 3 }])
    assert.equal(cleanCustom(bad), null);
  for (const mages of [5000, 501, 1, 0, -3, 7.5, '20', undefined]) assert.equal(cleanCustom({ grid: EMPTY_GRID, mages }).mages, 12, mages);
  for (const mages of [2, 47, 120, 500]) assert.equal(cleanCustom({ grid: EMPTY_GRID, mages }).mages, mages);
});

test('from 2 to 120 mages start on free ground, and every painted rock stays', () => {
  const drawn = grid({ r: [[1, 1], [2, 5], [5, 2], [6, 6], [7, 3]], l: [[3, 3], [6, 1]], w: row(7, 1, 6) });
  for (const mages of [2, 47, 120])
    for (let seed = 1; seed < 6; seed++) {
      const w = create({ seed, custom: { grid: drawn, mages }, player: 'F' });
      assert.equal(w.mages.length, mages);
      assert.equal(w.rocks.length, 15);
      for (const m of w.mages) assert.ok(w.rocks.every(o => Math.hypot(o.x - m.x, o.z - m.z) > o.r + 0.55), `${mages} mages, seed ${seed}: one starts in a rock`);
    }
});

test('even on a solid drawing, starts are clear of obstacles, lava and pads', () => {
  for (const tile of 'wrlp') for (const size of [0, 4]) {
    const w = create({ custom: { grid: tile.repeat(529), mages: 120 }, teams: [0], player: 'F', size });
    for (const { x, z } of w.mages) {
      assert.ok(inside(w, x, z) && !hitWall(w, x, z, 0.55));
      assert.ok([...w.rocks, ...w.areas].every(o => Math.hypot(x - o.x, z - o.z) > o.r + 0.55));
      assert.ok(w.pads.every(o => Math.hypot(x - o.x, z - o.z) >= 1.5));
    }
  }
});

test('old saves keep their shrine and new saves keep an erased center', () => {
  const grid = '.'.repeat(81),
    old = cleanCustom({ grid, mages: 20 }),
    erased = cleanCustom(JSON.parse(JSON.stringify({ ...old, grid })));
  assert.equal(old.grid, EMPTY_GRID);
  assert.equal(old.mages, 20);
  assert.equal(erased.grid, grid);
  assert.equal(resize(erased.grid, 3), '.'.repeat(9));
  assert.equal(create({ custom: erased }).shrines.length, 0);
});

test('only whole tiles fit, including after resizing or receiving an arena', () => {
  for (let side = 3; side <= 23; side += 2) {
    const grid = 's'.repeat(side ** 2),
      cleaned = cleanCustom({ grid }).grid,
      w = world(grid),
      half = (side - 1) / 2;
    assert.equal(w.ground.hx, side * 3.5 + 12.5);
    assert.equal(resize('s'.repeat(529), side), cleaned);
    for (let i = 0; i < grid.length; i++) {
      const x = (i % side - half) * 7,
        z = (Math.floor(i / side) - half) * 7,
        inside = Math.hypot(Math.abs(x) + 3.5, Math.abs(z) + 3.5) <= w.ground.hx;
      assert.equal(fits(side, i), inside);
      assert.equal(cleaned[i], inside ? 's' : '.');
      assert.equal(w.shrines.some(s => s.x === x && s.z === z), inside);
    }
  }
});

test('every center brush lets small and crowded matches end', () => {
  for (const side of [3, 9, 23]) for (const mages of [2, 120]) for (const tile of '.wrbilps') {
    const grid = emptyGrid(side).replace('s', tile),
      w = create({ seed: 3, skill: 2, custom: { format: 2, grid, mages } }),
      label = [side, mages, tile].join('/');
    assert.equal(w.shrines.length, Number(tile === 's'));
    assert.equal(w.pads.length, Number(tile === 'p'));
    assert.equal(w.walls.length, tile === 'w' ? 3 : 0);
    assert.equal(w.rocks.length, tile === 'r' ? 3 : 0);
    assert.equal(w.areas[0]?.t, { b: 'bush', i: 'ice', l: 'lava' }[tile]);
    while (!w.over && w.t < 300) {
      step(w, {}, 1 / 30);
      w.ev.length = 0;
      assert.ok(w.mages.every(m => Math.hypot(m.x, m.z) < w.ground.hx + 0.01), label);
    }
    assert.ok(w.over, label);
  }
});

test('the storm reaches even a mage standing exactly in the middle', () => {
  const w = create({ custom: { grid: '....p....', mages: 2 }, humans: ['F', 'W'] }),
    m = w.mages[0];
  Object.assign(m, { x: 0, z: 0 });
  step(w, {}, 1 / 30);
  assert.deepEqual([m.dx, m.dz], [0, -1]);
  w.t = w.ground.wait + w.ground.close;
  m.air = 0;
  step(w, {}, 1 / 30);
  assert.equal(m.air, 0);
  while (!w.over && w.t < 300) step(w, {}, 1 / 30);
  assert.ok(w.over);
  assert.ok(m.hp < m.max);
});

test('a match on nothing but jump pads ends too', () => {
  const pads = 'p'.repeat(40),
    w = create({ seed: 2, skill: 3, custom: { grid: `${pads}p${pads}`, mages: 60 } });
  while (!w.over && w.t < 300) {
    step(w, {}, 1 / 30);
    w.ev.length = 0;
  }
  assert.ok(w.over);
});

test('the usual size is the Courtyard, and a new size keeps the drawing in the middle', () => {
  const { gems, hearts, close, hx } = world(EMPTY_GRID).ground;
  assert.deepEqual([gems, hearts, close, hx], [ARENA[3].gems, ARENA[3].hearts, ARENA[3].close, ARENA[3].hx]);
  const drawn = grid({ w: [[4, 3]], l: [[1, 0]] }),
    wide = resize(drawn, 23);
  assert.equal(sideOf(wide), 23);
  assert.equal(wide[centerOf(wide) - 23], 'w');
  assert.equal(resize(wide, GRID_SIZE), drawn);
  assert.equal(resize(drawn, 3), '.w..s....');
});

test('nobody walks through walls painted side by side', () => {
  for (const turned of [false, true]) {
    const line = row(2, 0, GRID_SIZE - 1).map(([x, y]) => (turned ? [y, x] : [x, y])),
      w = world(grid({ w: line })),
      wall = turned ? 'x' : 'z',
      along = turned ? 'z' : 'x',
      at = -14; // third row, 7 metres a tile
    w.mages.length = 1;
    w.gems = [];
    const m = w.mages[0];
    for (let s = -28; s <= 28; s += 0.5) {
      Object.assign(m, { [along]: s, [wall]: at + 3, vx: 0, vz: 0, kx: 0, kz: 0, hp: 300, alive: true });
      for (let i = 0; i < 60; i++) {
        w.over = true;
        step(w, { 0: { x: turned ? -1 : 0, z: turned ? 0 : -1 } }, 1 / 30);
      }
      assert.ok(m[wall] > at, `slipped through at ${s}`);
    }
  }
});

test('walls that touch only at a corner leave room to pass', () => {
  const w = world(grid({ w: [[3, 2], [4, 3]] }));
  const gap = Math.min(...w.walls.flatMap(a => w.walls.filter(b => b.z > a.z + 1).map(b => Math.hypot(a.x - b.x, a.z - b.z))));
  assert.ok(gap > 2 * (WR + 0.55));
});

test('closed rooms are found', () => {
  const ring = [];
  for (let i = 3; i < 6; i++) for (let j = 3; j < 6; j++) if (i !== 4 || j !== 4) ring.push([i, j]);
  assert.deepEqual(sealedTiles(grid({ w: ring })), [CENTER]);
  assert.deepEqual(sealedTiles(grid({ w: ring.slice(1) })), [], 'a missing corner is a way out');
  assert.deepEqual(sealedTiles(EMPTY_GRID), []);
});

test('levels and shrines stay off in practice and work in the tutorial', () => {
  for (const school of [false, true]) {
    const w = create({ seed: 5, player: 'F', practice: true }),
      m = w.mages[0];
    if (school) w.school = true;
    Object.assign(m, { x: 0, z: 0, xp: 5 });
    for (let i = 0; i < 240; i++) step(w, { 0: { x: 0, z: 0 } }, 1 / 60);
    assert.equal(m.lvl > 1, school);
    assert.equal(w.shrines[0].cool > 0, school);
  }
});
