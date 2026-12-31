// Map carousel and difficulty ladder, shared by the home screen and the lobby.
import * as SIM from '../sim/index.js';
import { lawText, levelName, MAPS, MAP_NOTE, SKILL } from '../core/content.js';
import { $, ic } from '../core/dom.js';
import { t } from '../core/lang.js';
import {
  beaten,
  customSkill,
  customUnlocked,
  mapUnlocked,
  MASTER,
  ownChosen,
  rageLimit,
  selectedMap,
  selectedRage,
  selectedSkill,
  skillLimit,
} from '../core/progress.js';
import { save, store } from '../core/save.js';
import { mode, net, w } from '../core/state.js';
import { cleanMap } from '../net/codec.js';
import { pickArena } from '../net/lobby.js';
import { preview } from './flow.js';
import { arena, myArena, plan } from './custom.js';
import { duelSkill } from './duel.js';
import { openLadder } from './ladder.js';
import { dailyMode, duelMode } from './modes.js';
import { drawSplit, mySplit } from './split.js';

const OWN = 'own'; // the last card, the arena you draw
const ORDER = [...SIM.BY_SIZE, OWN];
const ONLINE = [...SIM.SHARED, OWN];
const REST = 90; // milliseconds without scrolling before the carousel counts as still
const reels = []; // one per screen: { root, reel, cards, at, sel, held, timer }

const isGuest = () => !!(net && !net.host);
/** The map this phone is looking at: a guest follows the host. */
export const mapNow = () => (isGuest() ? (net.mp ?? ORDER[0]) : net ? cleanMap(selectedMap()) : selectedMap());
const reelOf = screen => reels.find(c => c.root.closest('.screen').id === screen);
const isOpen = card => (card === OWN ? customUnlocked() : mapUnlocked(card));
const chosen = () => (isGuest() ? mapNow() : ownChosen() ? OWN : mapNow());
/** True while the card in the middle is still locked. */
export const onLocked = screen => {
  const c = reelOf(screen);
  return !isGuest() && !!c && !isOpen(c.order[c.at]);
};

/* ---- carousel: the browser scrolls and snaps, this only reads where it stopped ---- */
const nearest = c => {
  const middle = c.reel.scrollLeft + c.reel.clientWidth / 2;
  let best = 0,
    gap = Infinity;
  c.cards.forEach((card, i) => {
    const d = Math.abs(card.offsetLeft + card.offsetWidth / 2 - middle);
    if (d < gap) {
      gap = d;
      best = i;
    }
  });
  return best;
};

function goTo(c, i, smooth) {
  const card = c.cards[Math.max(0, Math.min(c.order.length - 1, i))];
  c.reel.scrollTo({
    left: card.offsetLeft + card.offsetWidth / 2 - c.reel.clientWidth / 2,
    behavior: smooth ? 'smooth' : 'instant',
  });
}

function mark(c, i) {
  if (c.at === i) return;
  c.at = i;
  paint(c);
}

/** The carousel stopped: the card in the middle is the choice, unless it is locked. */
function settle(c) {
  if (c.held || !c.reel.clientWidth || isGuest()) return;
  mark(c, nearest(c));
  const card = c.order[c.at];
  if (!isOpen(card)) return drawSkills();
  c.sel = card;
  if (card !== chosen()) {
    save.playOwn = card === OWN;
    if (card !== OWN) save.map = card;
    store();
    if (net) pickArena();
    drawTag();
  }
  drawSkills();
  showBehind();
}

let behind = 0;
const sameAsBehind = () =>
  ownChosen() ? w.custom?.grid === arena().grid : !w.custom && w.map === selectedMap();
/** Shows the chosen map behind the menu, once the finger has really stopped. */
function showBehind() {
  clearTimeout(behind);
  behind = setTimeout(() => {
    if (document.body.inert || mode !== 'demo' || sameAsBehind()) return;
    if (reels.some(c => c.held)) return showBehind();
    preview();
  }, 160);
}

function paint(c) {
  const guest = isGuest();
  c.root.classList.toggle('fixed', guest);
  c.cards.forEach((card, i) => {
    const map = c.order[i],
      locked = !guest && !isOpen(map),
      won = beaten(map);
    card.classList.toggle('on', i === c.at);
    card.classList.toggle('locked', locked);
    if (map === OWN) return paintOwn(card, locked);
    card.querySelector('.state').innerHTML = guest
      ? ''
      : locked
        ? `${ic('lock')}${t('Win on {map}', { map: MAPS[c.order[i - 1]] })}`
        : won < 0
          ? ''
          : `${ic('check')}${t('Won on {skill}', { skill: SKILL[won] })}`;
  });
  [...c.dots.children].forEach((dot, i) => dot.classList.toggle('on', i === c.at));
  c.root.querySelector('[data-turn="-1"]').disabled = c.at === 0;
  c.root.querySelector('[data-turn="1"]').disabled = c.at === c.order.length - 1;
}

/** Your own arena: a small plan of it and the way to the editor. */
function paintOwn(card, locked) {
  const { mages, grid } = arena(),
    key = `${locked}${mages}${grid}`;
  // Only when it changed: a finger on a replaced element never tells the carousel that it lifted
  if (card.dataset.key === key) return;
  card.dataset.key = key;
  card.innerHTML = locked
    ? `<h3>${t('Custom arena')}</h3><p>${t('Draw it, then play it')}</p><p class="state">${ic('lock')}${t('Win on Master on any map')}</p>`
    : `<h3>${t('Custom arena')}</h3><p>${t('{n} mages', { n: mages })}</p><button class="plain edit">${ic('pencil')}<span>${t('Edit')}</span></button>${plan(grid)}`;
}

function build(root) {
  const order = root.closest('#home') ? ORDER : ONLINE;
  root.innerHTML = `<div class="reel" tabindex="0" role="group" aria-label="${t('Maps, swipe or use the arrow keys')}">${order.map(
    map => map === OWN ? '<article class="map own"></article>' : `<article class="map m${map}"><h3>${MAPS[map]}</h3><p>${MAP_NOTE[map]}</p><p class="count">${ic('mage')}${map === SIM.RUSH ? t('Up to 500') : t('{n} mages', { n: SIM.ARENA[map].mages })}</p><p class="state"></p></article>`,
  ).join('')}</div>
  <button class="turn" data-turn="-1" aria-label="${t('Previous map')}">‹</button><button class="turn" data-turn="1" aria-label="${t('Next map')}">›</button>
  <div class="dots" aria-hidden="true">${'<i></i>'.repeat(order.length)}</div>`;
  const reel = root.querySelector('.reel'),
    c = { order, root, reel, cards: [...reel.children], dots: root.querySelector('.dots'), at: 0, sel: null, held: false, timer: 0 };
  reels.push(c);
  const rest = () => {
    clearTimeout(c.timer);
    c.timer = setTimeout(() => settle(c), REST);
  };
  reel.addEventListener('scroll', () => {
    if (isGuest()) return;
    mark(c, nearest(c));
    rest();
  });
  // While a finger is down nothing is decided, even if it stops for a moment
  reel.addEventListener('touchstart', () => (c.held = true), { passive: true });
  for (const type of ['touchend', 'touchcancel'])
    reel.addEventListener(type, () => {
      c.held = false;
      rest();
    });
  reel.addEventListener('click', e => {
    const card = e.target.closest('.map');
    if (card && !isGuest() && !(card.classList.contains('on') && e.target.closest('.edit'))) goTo(c, c.cards.indexOf(card), true);
  });
  reel.addEventListener('keydown', e => {
    const step = { ArrowLeft: -1, ArrowRight: 1 }[e.key];
    if (!step || isGuest()) return;
    e.preventDefault();
    goTo(c, c.at + step, true);
  });
  root.addEventListener('click', e => {
    const b = e.target.closest('.turn');
    if (b) goTo(c, c.at + Number(b.dataset.turn), true);
  });
  // A hidden carousel forgets where it was, and a turned phone changes the size of the cards
  new ResizeObserver(() => {
    if (reel.clientWidth) goTo(c, c.at, false);
  }).observe(reel);
}

/** Puts the choice in the middle, unless the player is looking around. */
function follow(c) {
  const picked = chosen(),
    card = c.order.includes(picked) ? picked : 0;
  if (c.held || c.sel === card) return;
  c.sel = card;
  c.at = c.order.indexOf(card);
  if (c.reel.clientWidth) goTo(c, c.at, isGuest());
}

/* ---- difficulty ---- */
const usesCustom = d => {
  const c = reelOf(d.closest('.screen').id);
  return !isGuest() && customUnlocked() && !!c && c.order[c.at] === OWN;
};

/** The difficulty of the bot you duel: every one is open. */
const forDuel = d => duelMode() && !!d.closest('#home');

/** The daily challenge has its own card, with everything already chosen. */
const forDaily = d => dailyMode() && !!d.closest('#home');

function hint(d, custom, locked) {
  if (isGuest() || forDuel(d)) return '';
  if (custom) return myArena() ? '' : t('Walls close in some ground. Edit your arena and open a gap.');
  const c = reelOf(d.closest('.screen').id);
  if (locked && c.order[c.at] === OWN) return t('Win on Master on any map to build your own arena.');
  if (locked) return t('Win on {map} to open this map.', { map: MAPS[c.order[c.at - 1]] });
  const map = selectedMap(),
    limit = skillLimit(map);
  if (net) return t('Only solo wins open new maps and difficulties.');
  if (mySplit()) return t('Team wins open no new maps and difficulties.');
  if (limit < MASTER) return t('Win on {skill} here to open {next}.', { skill: SKILL[limit], next: SKILL[limit + 1] });
  if (beaten(map) < MASTER) return t('Win on {skill} here to open {next}.', { skill: SKILL[MASTER], next: levelName(MASTER, 1) });
  return beaten(map) === MASTER ? t('You mastered {map}.', { map: MAPS[map] }) : '';
}

export function drawSkills() {
  for (const d of document.querySelectorAll('.skill')) {
    const duel = forDuel(d),
      custom = !duel && usesCustom(d),
      locked = !duel && !custom && onLocked(d.closest('.screen').id),
      map = net ? mapNow() : selectedMap(),
      now = duel ? duelSkill() : custom ? customSkill() : selectedSkill(map),
      limit = duel || custom ? MASTER : locked ? -1 : skillLimit(map);
    d.hidden = isGuest() || forDaily(d);
    d.innerHTML = SKILL.map((name, k) => {
      const open = k <= limit,
        won = !duel && !custom && !locked && k <= beaten(map);
      return `<button data-k="${k}" aria-pressed="${!locked && k === now}" ${open ? '' : 'disabled'}>${open ? (won ? ic('check') : '') : ic('lock')}${name}</button>`;
    }).join('');
    // After Master the ladder goes on, on the home screen only
    const top = d.closest('#home') && !duel && !custom && !locked ? rageLimit(map) : 0,
      rage = top ? selectedRage() : 0;
    d.classList.toggle('five', !!top);
    if (top) {
      if (rage) d.children[MASTER].setAttribute('aria-pressed', false);
      d.insertAdjacentHTML('beforeend', `<button data-k="rage" aria-pressed="${!!rage}">${levelName(MASTER, rage || top)}</button>`);
    }
    const line = d.nextElementSibling;
    if (!line?.classList.contains('hint')) continue;
    line.hidden = forDaily(d);
    if (rage) {
      const rule = SIM.rageRule(rage),
        text = mySplit() ? t('Team wins open no new maps and difficulties.') : lawText(rule, SIM.rageLaws(rage)[rule], map);
      line.innerHTML = `<button class="more-rules">${text} <u>${t('All rules')}</u></button>`;
    } else line.textContent = hint(d, custom, locked);
  }
  const locked = onLocked('home') || (ownChosen() && ORDER[reelOf('home').at] === OWN && !myArena());
  for (const b of $('first').children) b.disabled = locked;
}

function drawTag() {
  drawSplit();
  if (dailyMode()) return void ($('tag').textContent = t('One challenge a day, the same for everyone.'));
  if (duelMode()) return void ($('tag').textContent = t('Two mages, one ring. You cast where you walk.'));
  if (!ownChosen() && selectedMap() === SIM.RUSH) return void ($('tag').textContent = t('Up to 500 mages. Just you and the bots.'));
  const { mages } = ownChosen() ? arena() : SIM.ARENA[selectedMap()];
  const split = mySplit(),
    size = split === 'two' ? 0 : split,
    all = SIM.teamMages(mages, [0], size);
  $('tag').textContent = !split
    ? t('{n} mages, one storm. You cast where you walk.', { n: mages })
    : size
      ? t('{n} teams of {size}, one storm. You cast where you walk.', { n: all / size, size })
      : t('Two teams of {n}, one storm. You cast where you walk.', { n: all / 2 });
}

export function drawMaps() {
  drawTag();
  for (const c of reels) {
    follow(c);
    paint(c);
    if (ORDER[c.at] !== chosen() && isOpen(ORDER[c.at])) settle(c); // the card in the middle has just opened
  }
  drawSkills();
}

export function initMaps() {
  document.querySelectorAll('.carousel').forEach(build);
  addEventListener('click', e => {
    if (e.target.closest('.more-rules')) return openLadder();
    const b = e.target.closest('.skill button');
    if (!b || isGuest()) return;
    if (b.dataset.k === 'rage') {
      if (selectedRage()) return openLadder();
      save.skill = MASTER;
      save.rageLevel = rageLimit(selectedMap());
      store();
      return drawSkills();
    }
    save.rageLevel = 0;
    const row = b.parentElement,
      k = Number(b.dataset.k);
    save[forDuel(row) ? 'duelSkill' : usesCustom(row) ? 'customSkill' : 'skill'] = k;
    store();
    drawSkills();
    row.children[k].focus({ preventScroll: true });
  });
}
