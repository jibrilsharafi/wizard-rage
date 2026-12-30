// The trophy page, shared with the match history, and the lines that tell what you have just won.
import { BEARD_COLORS, BEARDS, GRAVES, HAIRS, HATS, PETS, ROBES, WORDS } from '../core/content.js';
import { $, ic, show } from '../core/dom.js';
import { t } from '../core/lang.js';
import { number } from '../core/place.js';
import { save, store } from '../core/save.js';
import { TROPHY_TEXT } from '../core/trophy-content.js';
import { trophyIcon } from '../core/trophy-icons.js';
import { mastered, mastery, SPELLS } from '../core/mastery.js';
import { award, reached, share, TROPHIES, won } from '../core/trophies.js';
import { prizes } from '../core/unlocks.js';
import { history } from './history.js';
import { tree } from './tree.js';

const TIERS = { bronze: t('Bronze'), silver: t('Silver'), gold: t('Gold') };
const NEXT = 3; // how many of the closest ones to show first

const text = (kind, value) =>
  ({
    pet: () => t('{name} pet', { name: PETS[value][0] }),
    robe: () => t('{name} robe', { name: ROBES[value][0] }),
    hat: () => t('{name} hat', { name: HATS[value] }),
    beard: () => t('{name} beard', { name: BEARDS[value][0] }),
    beardColor: () => t('{name} hair and beard', { name: BEARD_COLORS[value][0] }),
    hair: () => HAIRS[value],
    grave: () => t('{name} farewell', { name: GRAVES[value][0] }),
    words: () => t('Last words “{words}”', { words: WORDS[value] }),
  })[kind]();
/** "Owl pet, Plum robe", or nothing. */
export const prizeText = id => prizes(id).map(([kind, value]) => text(kind, value)).join(', ');

function card(trophy) {
  const [name, how] = TROPHY_TEXT[trophy.id],
    { goal } = trophy,
    done = !!won(trophy.id),
    n = reached(trophy),
    prize = prizeText(trophy.id);
  return `<li class="trophy ${trophy.tier}${done ? ' won' : ''}"><span class="medal">${trophyIcon(trophy.id)}</span><div><b>${name}</b><p>${how}</p>${
    prize ? `<p class="prize">${ic(done ? 'check' : 'lock')}${prize}</p>` : ''
  }${!done && goal > 1 ? `<div class="far"><i style="width:${(n / goal) * 100}%"></i></div><small>${t('{n} of {all}', { n: number(n), all: number(goal) })}</small>` : ''}</div></li>`;
}

const list = (title, items) => (items.length ? `<h3>${title}</h3><ul class="trophies">${items.map(card).join('')}</ul>` : '');

function trophies() {
  const got = TROPHIES.filter(x => won(x.id)),
    last = TROPHIES.at(-1),
    done = share(),
    next = TROPHIES.filter(x => !won(x.id) && x !== last && x.goal > 1 && reached(x) > 0)
      .sort((a, b) => reached(b) / b.goal - reached(a) / a.goal)
      .slice(0, NEXT);
  return (
    `<div class="complete"><b>${done}%</b><span>${t('{n} of {all} trophies', { n: got.length, all: TROPHIES.length })}</span><div class="far"><i style="width:${done}%"></i></div></div>` +
    `<ul class="trophies">${card(last)}</ul>` +
    list(t('Almost there'), next) +
    Object.entries(TIERS)
      .map(([tier, name]) => {
        const all = TROPHIES.filter(x => x.tier === tier);
        return list(t('{tier}, {n} of {all}', { tier: name, n: all.filter(x => won(x.id)).length, all: all.length }), all.filter(x => !next.includes(x)));
      })
      .join('')
  );
}

/** The spells you won with, on the same tree as in the guide. */
const spells = () =>
  `<div class="complete"><b>${mastered()}</b><span>${t('of {all} spells won with', { all: SPELLS.length })}</span><div class="far"><i style="width:${(mastered() / SPELLS.length) * 100}%"></i></div></div>
<p class="note">${t('Win a match with a spell to light it up. A win on Hard makes it silver, one on Master makes it gold.')}</p>
<div class="medals">${[t('Any win'), t('Hard'), t('Master')].map((name, i) => `<span class="step${i + 1}"><i></i>${name} <b>${mastered(i + 1)}</b></span>`).join('')}</div>
<div class="tree won-with">${tree('', [], mastery)}</div>`;

/** One line for each trophy just won, for the last screen of a match. */
export const trophyLines = got =>
  got
    .map(({ id, tier }) => {
      const prize = prizeText(id);
      return `<p class="opened ${tier}">${trophyIcon(id)}<span><b>${TROPHY_TEXT[id][0]}</b>${prize ? `<br>${t('Now yours: {prize}', { prize })}` : ''}</span></p>`;
    })
    .join('');

/** The button on the home screen: a ring that closes as you win trophies, and a dot while there are some you have not looked at. */
export function drawTrophyButton() {
  const p = share(),
    fresh = TROPHIES.filter(x => won(x.id)).length - (save.trophiesSeen || 0);
  $('toRuns').classList.toggle('fresh', fresh > 0);
  $('toRuns').style.setProperty('--p', `${p}%`);
  $('toRuns').querySelector('span').textContent = `${p}%`;
  $('toRuns').setAttribute('aria-label', fresh > 0 ? t('Trophies and matches, {p}% of the trophies won, {n} new', { p, n: fresh }) : t('Trophies and matches, {p}% of the trophies won', { p }));
}

function draw(tab) {
  for (const b of $('runTabs').children) b.setAttribute('aria-pressed', b.dataset.tab === tab);
  $('runsBody').innerHTML = { trophies, spells, matches: history }[tab]();
  $('runs').scrollTop = 0;
}

export function initTrophies() {
  $('runTabs').onclick = e => {
    const b = e.target.closest('button');
    if (b) draw(b.dataset.tab);
  };
  $('toRuns').onclick = () => {
    award();
    save.trophiesSeen = TROPHIES.filter(x => won(x.id)).length;
    store();
    drawTrophyButton();
    show('runs');
    draw('trophies');
  };
  drawTrophyButton();
}
