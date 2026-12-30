// The finished matches, kept on this device: the last 60.
import { t } from './lang.js';
import { humansIn } from './place.js';
import { teamsIn } from '../sim/teams.js';
import { save } from './save.js';

const KEPT = 60;

/** True for a match everyone plays alone. Duels and team matches have a count of their own. */
export const placed = q => !q.duel && q.team === undefined;

/** Keeps the match of mage p, T seconds long, and says which record it is. by is who got p, in English. */
export function keepRun(w, p, T, by, online) {
  const same = q => q.mp === w.map && (q.custom || '') === (w.custom?.name || '') && q.of === w.mages.length,
    old = save.runs.filter(q => same(q) && (w.teams ? q.team !== undefined && (q.size || 0) === (w.size || 0) : placed(q))),
    best = Math.min(99, ...old.map(q => q.pl)),
    top = key => Math.max(0, ...old.map(q => q[key]));
  const note = !old.length
    ? ''
    : p.place < best && (!w.teams || w.size)
      ? t('Your best placement yet')
      : p.kills > top('k')
        ? t('Your most kills yet')
        : p.dealt > top('dd')
          ? t('Your most damage yet')
          : '';
  save.runs = [
    {
      at: Date.now(),
      pl: p.place,
      of: w.mages.length,
      hu: humansIn(w),
      k: p.kills,
      dd: Math.round(p.dealt),
      t: Math.round(T),
      lv: p.lvl,
      pk: p.picks,
      up: { ...p.up },
      mp: w.map,
      sk: online ? -1 : w.skill,
      ...(w.custom ? { custom: w.custom.name } : {}),
      ...(w.rage ? { rage: w.rage } : {}),
      ...(w.daily ? { daily: w.daily } : {}),
      ...(w.teams ? { team: p.place === 1 ? 1 : 0 } : {}),
      ...(w.size ? { size: w.size, teams: teamsIn(w) } : {}),
      by,
    },
    ...save.runs,
  ].slice(0, KEPT);
  return note;
}
