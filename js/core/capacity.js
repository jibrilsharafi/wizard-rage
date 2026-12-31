// Budget for two ticks and a picture, leaving headroom for a warm device.
import { ARENA, MIN_RUSH as MIN, MOST_MAGES, RUSH } from '../sim/constants.js';
import { save, store } from './save.js';
import { VERSION } from './version.js';

export const SAMPLE = 250;
const MAX = ARENA[RUSH].mages;
const clamp = n => Math.max(MIN, Math.min(MAX, Math.floor(n / 25) * 25));

export const cachedCount = () => {
  const c = save.capacity;
  return c?.version === VERSION && Number.isInteger(c.count) ? clamp(c.count) : 0;
};

export function capacity(samples) {
  if (samples.length < 4) return MIN;
  const cost = samples.sort((a, b) => a - b)[Math.floor(samples.length * 0.8)];
  return clamp(SAMPLE * 23 / Math.max(1, cost));
}

/** Mages this device can hold on this arena. Up to MOST_MAGES they always play. */
export const arenaCount = custom => {
  const c = save.arenaCapacity;
  if (custom.mages <= MOST_MAGES) return custom.mages;
  // A crowd that ran holds for a smaller one too, on the same ground
  return c?.version === VERSION && c.side === custom.grid.length && custom.mages <= c.asked ? Math.min(custom.mages, c.count) : 0;
};
export function rememberArena(custom, samples) {
  const cost = samples.length < 4 ? Infinity : samples.sort((a, b) => a - b)[Math.floor(samples.length * 0.8)],
    count = Math.max(MOST_MAGES, Math.min(custom.mages, Math.floor((custom.mages * 23) / Math.max(1, cost) / 10) * 10));
  save.arenaCapacity = { version: VERSION, side: custom.grid.length, asked: custom.mages, count };
  store();
  return count;
}

export function rememberCount(samples) {
  const ceiling = save.capacity?.version === VERSION ? save.capacity.ceiling : null;
  const count = Math.min(capacity(samples), Number.isFinite(ceiling) ? clamp(ceiling) : MAX);
  save.capacity = { version: VERSION, count };
  store();
  return count;
}

// Give pixel scaling the first chance. One long frame or a hidden tab is not a slow match.
let match, duration, frames;
export function checkPace(w, ms) {
  if (w.puppet || (w.custom && w.mages.length <= MOST_MAGES)) return; // it says nothing about how large a crowd fits
  if (match !== w.mages[0] || ms > 250) {
    match = w.mages[0];
    duration = frames = 0;
  }
  if (!(w.custom ? save.arenaCapacity : cachedCount()) || ms > 250) return;
  duration += ms;
  frames++;
  if (duration < 5000) return;
  if (duration / frames > 1000 / 30) {
    if (w.custom) save.arenaCapacity.count = Math.max(MOST_MAGES, Math.floor(w.mages.length * 0.75));
    else save.capacity = { version: VERSION, ceiling: clamp(w.mages.length * 0.75) };
    store();
  }
  duration = frames = 0;
}
