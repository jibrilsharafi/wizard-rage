// The message a player sends to friends after a match.
import * as SIM from '../sim/index.js';
import { levelName, MAPS } from './content.js';
import { t } from './lang.js';
import { crowd, humansIn, ordinal } from './place.js';

export const GAME = 'https://jibrilsharafi.github.io/wizard-rage/'; // friends need the public page, wherever this one is open
const SIGN = { F: '🔥', W: '💧', E: '⛰️' };
/** The elements of a mage, as emojis. */
export const signs = picks => [...picks].map(e => SIGN[e]).join('');
const time = s => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;

/** How proud you can be of a result: the button that shares it, its sign, a comment and the challenge at the end. */
const MOODS = {
  triumph: { button: t('Share triumph'), sign: '🏆', dare: t('Can you do better?') },
  close: { button: t('Share near miss'), sign: '🥈', comment: t('So close.'), dare: t('Can you do better?') },
  usual: { button: t('Share result'), sign: '🧙', dare: t('Can you do better?') },
  disgrace: { button: t('Share disgrace'), sign: '💀', comment: t('What a disgrace.'), dare: t('Can you do worse?') },
};
/** Second and third are a near miss, the last quarter is a disgrace. */
export const moodAt = (place, of) => MOODS[place === 1 ? 'triumph' : place > of * 0.75 ? 'disgrace' : place <= 3 ? 'close' : 'usual'];
export const moodOfDuel = won => MOODS[won ? 'triumph' : 'disgrace'];
/** The mood of the match of mage p, by its place or by how the team did. */
export const moodOfMatch = (w, p) => (w.size ? moodAt(p.place, SIM.teamsIn(w)) : w.teams ? moodOfDuel(p.place === 1) : moodAt(p.place, w.mages.length));
/** The first line of what you share: its sign, the comment and what happened. */
export const opening = ({ sign, comment }, text) => [sign, comment, text].filter(Boolean).join(' ');

/** Tells how the match of mage p went, after T seconds in it. */
export function shareText(w, p, T, online) {
  const where = `${w.custom ? t('Custom arena') : MAPS[w.map]}, ${online ? t('online') : levelName(w.skill, w.rage)}`,
    rivals = crowd(w.mages.length, humansIn(w)),
    spell = SIM.NAMES[p.picks.slice(0, 3)] && t(SIM.NAMES[p.picks.slice(0, 3)]),
    ultimate = p.picks.length > 3 && SIM.ULT[SIM.recipe(p.picks)],
    mood = moodOfMatch(w, p);
  return [
    opening(
      mood,
      w.teams
        ? w.size && p.place > 1
          ? t('My team placed {place} of {n} in Wizard Rage ({where}, {rivals})', { place: ordinal(p.place), n: SIM.teamsIn(w), where, rivals })
          : t(p.place === 1 ? 'My team won in Wizard Rage! ({where}, {rivals})' : 'My team lost in Wizard Rage ({where}, {rivals})', { where, rivals })
        : p.place === 1
          ? t(w.mages.length === 2 ? 'I beat {n} mage in Wizard Rage! ({where})' : 'I beat {n} mages in Wizard Rage! ({where})', { n: w.mages.length - 1, where })
          : t('I placed {place} in Wizard Rage ({where}, {rivals})', { place: ordinal(p.place), where, rivals }),
    ),
    `⚔️ ${t(p.kills === 1 ? '{n} kill, {damage} damage, {time} survived' : '{n} kills, {damage} damage, {time} survived', { n: p.kills, damage: Math.round(p.dealt), time: time(T) })}`,
    `${signs(p.picks)} ${[spell, t('level {n}', { n: p.lvl }), ultimate && t('ultimate {name}', { name: t(ultimate) })].filter(Boolean).join(', ')}`,
    '',
    `${mood.dare} ${GAME}`,
  ].join('\n');
}

async function copy(text) {
  try {
    await navigator.clipboard.writeText(text);
  } catch (e) {
    // In a frame of another site, such as itch.io, or without https, only the old way may copy
    const box = Object.assign(document.createElement('textarea'), { value: text });
    document.body.append(box);
    box.select();
    const done = document.execCommand('copy');
    box.remove();
    if (!done) throw e;
  }
}

/** Opens the share menu of the device, or copies the text or link where there is none. True when it was copied. */
export async function share(data) {
  if (navigator.share) {
    try {
      await navigator.share(data);
      return false;
    } catch (e) {
      if (e.name === 'AbortError') return false; // closed without choosing
    }
  }
  await copy(data.url || data.text);
  return true;
}
