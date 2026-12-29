// What each mage did last, for who watches them after dying.
const KEPT = 4;
let world = null,
  list = [];

/** Reads one event of the match. The same spell again only counts up. */
export function noteMove(w, e) {
  if (world !== w) {
    world = w;
    list = [];
  }
  const kind = { cast: 'cast', ult: 'ult', pick: 'pick', die: 'kill' }[e.t],
    m = w.mages[kind === 'kill' ? e.by : e.id];
  if (!kind || !m || (kind === 'kill' && e.by === e.id)) return;
  const what = kind === 'kill' ? e.id : kind === 'pick' ? e.f : kind === 'ult' ? e.k : m.picks.slice(0, 3),
    mine = (list[m.id] ??= []),
    last = mine[0];
  if (last && last.kind === kind && last.what === what) last.n++;
  else mine.unshift({ kind, what, n: 1 });
  mine.length = Math.min(mine.length, KEPT);
}

/** The last moves of a mage, the newest first: { kind, what, n }. */
export const movesOf = (w, id) => (world === w && list[id]) || [];
