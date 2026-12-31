// Packs numbers into printable characters for the snapshots.
import * as SIM from '../sim/index.js';

export const KEYS = Object.keys(SIM.TUNE.up);

export const EVS = [
  'dmg',
  'hit',
  'boom',
  'die',
  'cast',
  'steam',
  'crack',
  'heart',
  'gem',
  'xp',
  'lvl',
  'pick',
  'jump',
  'shrine',
  'ult',
  'mist',
  'magma',
  'arrow',
  'mend',
  'guard',
  'say',
  'raise',
  'share',
  'left',
  'back',
  'return',
  'teleport',
];

export const BK = ['blast', 'meteor', 'nova', 'quake', 'collapse', 'steam'];
export const ELS = ['', 'F', 'W', 'E'];
export const PK = ['F', 'W', 'E', ...KEYS];
const AB = [];
for (let c = 35; c < 127; c++) if (c !== 92) AB.push(String.fromCharCode(c));
const IX = {};
AB.forEach((c, i) => (IX[c] = i));
const lim = (n, a, b) => (n > a ? (n < b ? n : b) : a);
export const e1 = n => AB[Math.round(lim(n, 0, 90))];
export const e2 = n => {
  n = Math.round(lim(n, 0, 8280));
  return AB[(n / 91) | 0] + AB[n % 91];
};
export const ex = v => e2((v + 103) * 40);
/** The same step of 2.5 cm on maps wider than that. */
export const exFar = v => {
  const n = Math.round(lim((v + 1000) * 40, 0, 91 ** 3 - 1));
  return AB[(n / 8281) | 0] + AB[((n / 91) | 0) % 91] + AB[n % 91];
};
/** Matches too wide or too full for the usual snapshot, see snap(). Host and guest build the same world, so both know. */
export const isBig = w => w.map === SIM.RUSH || w.mages.length > SIM.MOST_MAGES;
export const PART = 100; // mages far away travel by the hundred

export const reader = (s, big) => {
  let i = 0;
  const a = () => {
      const v = IX[s[i++]];
      if (v === undefined) throw Error('short snapshot');
      return v;
    },
    b = () => a() * 91 + a();
  return { a, b, more: () => i < s.length, x: () => (big ? (a() * 91 + a()) * 91 + a() - 40000 : b() - 4120) / 40 };
};

export const pc = p => {
  let n = 0;
  for (const c of p) n = n * 4 + ELS.indexOf(c);
  return n;
};
export const pd = n => {
  let s = '';
  while (n > 0) {
    s = (ELS[n % 4] || '') + s;
    n = n >> 2;
  }
  return s || 'F';
};
export const cleanName = s =>
  (typeof s === 'string' ? s : '')
    .replace(/[^\p{L}\p{N} _.-]/gu, '')
    .trim()
    .slice(0, 12) || 'Mage';
export const cleanMap = v => (SIM.BY_SIZE.includes(v) ? v : 0);
