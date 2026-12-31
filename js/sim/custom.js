// Compact, deterministic arena blueprint shared by the editor and the room protocol: one letter per tile.
import { ARENA, MOST_CUSTOM } from './constants.js';
import { H, rnd } from './math.js';

export const CUSTOM_BASE = 3; // built on the ground of the Courtyard
/** Tiles on a side, always odd so that there is a middle. The largest is as wide as Wildlands. */
export const GRID = { min: 3, max: 23, usual: 9 };
export const sideOf = grid => Math.sqrt(grid.length);
export const centerOf = grid => (grid.length - 1) / 2;
export function emptyGrid(side) {
  const tiles = Array(side ** 2).fill('.');
  tiles[centerOf(tiles)] = 's';
  return tiles.join('');
}
export const CUSTOM_MAGES = { min: 2, max: MOST_CUSTOM, usual: 12 };
const CELL = 7, // metres
  EDGE = 12.5; // metres of grass around the tiles

const radius = side => (side * CELL) / 2 + EDGE;
export const gridWidth = side => (side * CELL) / (2 * radius(side));

/** The farthest corner of the tile must still be on the ground. */
export function fits(side, i) {
  const half = (side - 1) / 2,
    x = Math.abs((i % side) - half) + 0.5,
    z = Math.abs(Math.floor(i / side) - half) + 0.5;
  return H(x, z) * CELL <= radius(side);
}

function isGrid(g) {
  if (typeof g !== 'string' || !/^[.wrbilps]+$/.test(g)) return false;
  const side = sideOf(g);
  return side % 2 === 1 && side >= GRID.min && side <= GRID.max;
}

/** The ground of the Courtyard, as large as the grid needs: what lies on it follows the area, the storm the distance. */
export function groundFor(grid) {
  const base = ARENA[CUSTOM_BASE],
    hx = radius(sideOf(grid)),
    area = (hx / base.hx) ** 2;
  return {
    ...base,
    hx,
    hz: hx,
    r0: hx,
    close: Math.round(base.close + (hx - base.hx) * 1.35), // as fast as on the other maps
    gems: Math.round(base.gems * area),
    hearts: Math.round(base.hearts * area),
  };
}

/** The same drawing on a grid of another size, cut or widened around the middle. */
export function resize(grid, side) {
  const old = sideOf(grid),
    d = (old - side) / 2;
  return Array.from({ length: side ** 2 }, (_, i) => {
    const x = (i % side) + d,
      y = Math.floor(i / side) + d;
    return x < 0 || y < 0 || x >= old || y >= old || !fits(side, i) || !fits(old, y * old + x) ? '.' : grid[y * old + x];
  }).join('');
}

export function cleanCustom(value) {
  if (!value || !isGrid(value.grid) || (value.format !== undefined && value.format !== 2)) return null;
  const { min, max, usual } = CUSTOM_MAGES,
    { mages } = value,
    side = sideOf(value.grid),
    tiles = [...value.grid],
    center = centerOf(tiles);
  // Before format 2 an empty center stood for a permanent shrine.
  if (!value.format && tiles[center] === '.') tiles[center] = 's';
  tiles.forEach((tile, i) => {
    if (tile !== '.' && !fits(side, i)) tiles[i] = '.';
  });
  return { format: 2, grid: tiles.join(''), mages: Number.isInteger(mages) && mages >= min && mages <= max ? mages : usual };
}

const at = (i, side) => [i % side, Math.floor(i / side)];
const isWall = (grid, side, x, y) => x >= 0 && y >= 0 && x < side && y < side && fits(side, y * side + x) && grid[y * side + x] === 'w';

/** Tiles that walls cut off from the rest. Walls side by side join, walls corner to corner leave a gap. */
export function sealedTiles(grid) {
  const side = sideOf(grid),
    seen = new Set(),
    todo = [];
  const visit = (x, y) => {
    const i = y * side + x;
    if (x < 0 || y < 0 || x >= side || y >= side || seen.has(i) || grid[i] === 'w') return;
    seen.add(i);
    todo.push(i);
  };
  // Everyone can walk around the outside of the grid
  for (let i = 0; i < side; i++)
    for (const [x, y] of [
      [i, 0],
      [i, side - 1],
      [0, i],
      [side - 1, i],
    ])
      visit(x, y);
  while (todo.length) {
    const [x, y] = at(todo.pop(), side);
    for (let a = -1; a < 2; a++) for (let b = -1; b < 2; b++) visit(x + a, y + b);
  }
  return [...grid].flatMap((tile, i) => (tile === 'w' || seen.has(i) ? [] : [i]));
}

export function placeTiles(w, grid) {
  const side = sideOf(grid),
    half = (side - 1) / 2;
  for (let i = 0; i < grid.length; i++) {
    if (grid[i] === '.' || !fits(side, i)) continue;
    const tile = grid[i],
      [gx, gy] = at(i, side),
      x = (gx - half) * CELL,
      z = (gy - half) * CELL;
    if (tile === 'w') {
      const wall = (a, b) => isWall(grid, side, a, b),
        right = wall(gx + 1, gy),
        down = wall(gx, gy + 1),
        flat = right || wall(gx - 1, gy),
        pole = down || wall(gx, gy - 1);
      w.walls.push({ x, z, a: pole && !flat ? 1.571 : 0 });
      // Blocks up to the next wall tile, close enough that nobody slips through
      for (let d = CELL / 4; d < CELL - 0.1; d += CELL / 4) {
        if (right) w.walls.push({ x: x + d, z, a: 0 });
        if (down) w.walls.push({ x, z: z + d, a: 1.571 });
      }
      if (!flat && !pole) for (const d of [-1.75, 1.75]) w.walls.push({ x: x + d, z, a: 0 });
    } else if (tile === 'p') {
      const l = H(x, z);
      w.pads.push({ x, z, dx: l ? -x / l : 0, dz: l ? -z / l : -1 }); // north at the center
    } else if (tile === 's') w.shrines.push({ x, z, p: 0, by: -1, cool: 0 });
    else if (tile === 'r') {
      const turn = rnd(w) * 6.283;
      for (let k = 0; k < 3; k++) {
        const a = turn + k * 2.0944,
          r = 0.8 + rnd(w) * 0.7;
        w.rocks.push({
          id: w.nid++,
          x: x + Math.cos(a) * 2.1,
          z: z + Math.sin(a) * 2.1,
          r,
          k: k ? 0 : 1,
          b: 'M',
          hp: r * 42,
        });
      }
    } else {
      const [t, r] = { b: ['bush', 3.2], i: ['ice', 4], l: ['lava', 3.1] }[tile];
      w.areas.push({ x, z, t, r });
    }
  }
}
