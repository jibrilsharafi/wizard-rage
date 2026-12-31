// Arena editor: pick a tile, then tap or drag over the grid.
import { $, face, show } from '../core/dom.js';
import { t } from '../core/lang.js';
import { customUnlocked } from '../core/progress.js';
import { save, store } from '../core/save.js';
import { cleanCustom, CUSTOM_MAGES, emptyGrid, fits, GRID, gridWidth, resize, sealedTiles, sideOf } from '../sim/custom.js';
import { net } from '../core/state.js';
import { pickArena } from '../net/lobby.js';
import { demo } from './flow.js';
import { drawMaps } from './maps.js';

const TILES = {
  w: ['wall', t('Wall')],
  r: ['rocks', t('Rocks')],
  b: ['bush', t('Bush')],
  i: ['ice', t('Ice')],
  l: ['lava', t('Lava')],
  p: ['pad', t('Jump')],
  s: ['shrine', t('Shrine')],
  '.': ['grass', t('Erase')],
};

/** What the slider stops at: one by one for a few mages, by twenty for a crowd. */
const CROWDS = [];
for (let n = CUSTOM_MAGES.min; n <= CUSTOM_MAGES.max; n += n < 20 ? 1 : n < 50 ? 2 : n < 120 ? 5 : 20) CROWDS.push(n);
/** The saved arena, or an empty one. */
export const arena = () => cleanCustom(save.customArena) || cleanCustom({ grid: emptyGrid(GRID.usual) });

let brush = 'w',
  painting = null, // pointer that is drawing
  whole = null; // the drawing before its size changed, so that nothing is lost while the slider moves

const tileLook = tile => 'tile-' + TILES[tile][0];

export function plan(grid) {
  const side = sideOf(grid),
    tiles = [...grid].map((tile, i) => fits(side, i) ? '<i class="' + tileLook(tile) + '"></i>' : '<i></i>');
  return `<div class="plan ground" aria-hidden="true"><div style="--side:${side};--width:${gridWidth(side)}">${tiles.join('')}</div></div>`;
}

const change = changes => {
  save.customArena = cleanCustom({ ...arena(), ...changes });
  store();
};

function draw() {
  const { grid, mages } = arena(),
    side = sideOf(grid),
    map = $('mapGrid');
  if (map.children.length !== grid.length) {
    map.innerHTML = '<button></button>'.repeat(grid.length);
    map.style.setProperty('--width', gridWidth(side));
    map.style.setProperty('--side', side);
  }
  [...map.children].forEach((b, i) => {
    if (!fits(side, i)) {
      b.style.visibility = 'hidden';
      return;
    }
    b.className = tileLook(grid[i]);
    b.setAttribute(
      'aria-label',
      t('Row {row}, column {column}: {tile}', {
        row: Math.floor(i / side) + 1,
        column: (i % side) + 1,
        tile: grid[i] !== '.' ? TILES[grid[i]][1] : t('Grass'),
      }),
    );
  });
  for (const b of $('brush').children) b.setAttribute('aria-pressed', b.dataset.tile === brush);
  $('arenaMages').value = CROWDS.findLastIndex(n => n <= mages);
  $('arenaMages').setAttribute('aria-valuetext', mages);
  $('arenaCount').textContent = mages;
  $('arenaSize').value = side;
  $('arenaSide').textContent = `${side} × ${side}`;
  const closed = sealedTiles(grid).length > 0;
  $('arenaNote').textContent = t(closed ? 'Some ground is closed in by walls. Open a gap to play here.' : 'Tap or drag to paint.');
}

function paint(...indices) {
  const { grid } = arena(),
    side = sideOf(grid),
    tiles = [...grid];
  for (const i of indices) if (i >= 0 && fits(side, i)) tiles[i] = brush;
  const painted = tiles.join('');
  if (painted === grid) return;
  whole = null;
  change({ grid: painted });
  draw();
}

/** A new arena, the same seen from both sides, that never closes anyone in. */
function surprise(side) {
  const center = (side ** 2 - 1) / 2,
    more = side ** 2 / GRID.usual ** 2; // as full as an arena of the usual size
  for (;;) {
    const tiles = [...emptyGrid(side)];
    const put = (i, tile) => {
      if (i !== center && fits(side, i)) tiles[i] = tiles[tiles.length - 1 - i] = tile;
    };
    const any = n => Math.floor(Math.random() * n);
    for (let k = 0; k < 4 * more; k++) {
      let x = any(side),
        y = any((side + 1) / 2);
      const across = any(2);
      for (let n = 2 + any(3); n--; ) {
        if (x < side && y < side) put(y * side + x, 'w');
        if (across) x++;
        else y++;
      }
    }
    for (const tile of 'rrrbbbiillp'.repeat(Math.ceil(more))) if (Math.random() < more || side >= GRID.usual) put(any(center), tile);
    const grid = tiles.join('');
    if (!sealedTiles(grid).length) return grid;
  }
}

function open() {
  whole = null;
  if (net) face($('arenaDone'), 'arrow', t('Back to lobby'));
  else face($('arenaDone'), 'house', t('Home'));
  draw();
  show('custom');
  $('custom').scrollTop = 0;
}

export function initCustom() {
  const grid = $('mapGrid');
  $('brush').innerHTML = Object.entries(TILES)
    .map(([tile, [look, name]]) => `<button data-tile="${tile}"><i class="tile-${look}"></i>${name}</button>`)
    .join('');
  Object.assign($('arenaMages'), { min: 0, max: CROWDS.length - 1 });
  for (const id of ['home', 'lobby']) $(id).addEventListener('click', e => (!net || net.host) && e.target.closest('.on .edit') && open());
  // Back where you were, with the arena as it is now
  $('arenaDone').onclick = () => {
    if (!net) return demo();
    show('lobby');
    drawMaps();
    pickArena();
  };
  Object.assign($('arenaSize'), { min: GRID.min, max: GRID.max, step: 2 });
  $('arenaSize').oninput = () => {
    whole ??= arena().grid;
    change({ grid: resize(whole, Number($('arenaSize').value)) });
    draw();
  };
  $('arenaMages').oninput = () => {
    change({ mages: CROWDS[Number($('arenaMages').value)] });
    draw();
  };
  $('brush').onclick = e => {
    const b = e.target.closest('button');
    if (!b) return;
    brush = b.dataset.tile;
    draw();
  };
  // The finger may move faster than its events, so fill in the tiles between two of them
  let last = null;
  const under = (e, side) => {
    const r = grid.getBoundingClientRect(),
      x = Math.floor(((e.clientX - r.left) / r.width) * side),
      y = Math.floor(((e.clientY - r.top) / r.height) * side);
    return { x, y };
  };
  const stroke = e => {
    const side = sideOf(arena().grid),
      to = under(e, side),
      indices = [],
      a = last || to,
      n = Math.max(1, Math.abs(to.x - a.x), Math.abs(to.y - a.y));
    for (let k = 0; k <= n; k++) {
      const x = Math.round(a.x + ((to.x - a.x) * k) / n),
        y = Math.round(a.y + ((to.y - a.y) * k) / n);
      if (x >= 0 && y >= 0 && x < side && y < side) indices.push(y * side + x);
    }
    paint(...indices);
    last = to.x >= 0 && to.y >= 0 && to.x < side && to.y < side && fits(side, to.y * side + to.x) ? to : null;
  };
  grid.addEventListener('pointerdown', e => {
    if (e.button || painting !== null) return;
    painting = e.pointerId;
    last = null;
    grid.setPointerCapture(e.pointerId);
    stroke(e);
  });
  grid.addEventListener('pointermove', e => {
    if (e.pointerId === painting) stroke(e);
  });
  for (const type of ['pointerup', 'pointercancel'])
    grid.addEventListener(type, e => {
      if (e.pointerId === painting) painting = null;
    });
  grid.addEventListener('click', e => {
    if (e.detail === 0) paint([...grid.children].indexOf(e.target)); // keyboard and screen readers
  });
  $('clearMap').onclick = () => {
    whole = null;
    change({ grid: emptyGrid(sideOf(arena().grid)) });
    draw();
  };
  $('mixMap').onclick = () => {
    whole = null;
    change({ grid: surprise(sideOf(arena().grid)) });
    draw();
  };
}

/** The saved arena, ready to play, or null while it is locked or closed in. */
export const myArena = () => {
  const a = arena();
  return customUnlocked() && !sealedTiles(a.grid).length ? a : null;
};
