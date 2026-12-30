// Shared state of the running game. Other modules read these values and change them through the setters.
export let w = null;
export let mode = 'demo';
export let seed = (Date.now() % 1e6) | 0;
export let wait = 0;
export const stick = { on: false, id: null, ox: 0, oy: 0, x: 0, z: 0 };
export const keys = {};
export let castOn = false;
export let ultAsk = 0;
export let castAsk = false;
export let pickAsk = null;
export const me = () => (mode === 'demo' ? null : w.mages[meId]);
export let meId = 0;
export let net = null;
export let ended = false;
export let hits = [];
export let death = null;
let watch = -1;
export const floats = [];
export const fresh = () => {
  ended = false;
  hits = [];
  death = null;
  watch = -1;
};

/** Whom a fallen mage may watch: everybody, but only its team while that still fights. */
export const inReach = (own, m) => m.team === own.team || own.place > 0;
const inSight = m => !!m && m.alive && inReach(w.mages[meId], m);
// After death the camera follows the killer, then whoever is still standing, people first
export const watched = () => {
  const k = w.mages[watch];
  if (inSight(k)) return k;
  // People come first in the list. In a team the nearest bot comes after them
  const own = w.mages[meId],
    all = w.mages.filter(inSight),
    far = m => Math.hypot(m.x - own.x, m.z - own.z),
    n = !w.teams || all[0]?.human ? all[0] : all.sort((a, b) => far(a) - far(b))[0];
  if (n) watch = n.id;
  return n;
};
/** Starts from a person, unless you already follow one or no other is left. */
export const watchPeople = () => {
  if (watched()?.human) return;
  const m = w.mages.find(m => inSight(m) && m.human);
  if (m) watch = m.id;
};
/** Follows the next mage still standing, or the one before with -1. */
export const watchNext = step => {
  const n = w.mages.length,
    from = watched()?.id ?? 0;
  for (let i = 1; i <= n; i++) {
    const id = (from + step * i + n * i) % n;
    if (inSight(w.mages[id])) return (watch = id);
  }
  return watch;
};

// Imported values are read-only, so other modules write through these
export const setWait = v => (wait = v);
export const setWorld = v => (w = v);
export const setSeed = v => (seed = v);
export const setMode = v => (mode = v);
export const setDeath = v => (death = v);
export const setWatch = v => (watch = v);
export const setCastOn = v => (castOn = v);
export const setCastAsk = v => (castAsk = v);
export const setUltAsk = v => (ultAsk = v);
export const setPickAsk = v => (pickAsk = v);
export const setMeId = v => (meId = v);
export const setEnded = v => (ended = v);
export const setNet = v => (net = v);
