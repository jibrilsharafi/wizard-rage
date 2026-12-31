// The Rage levels of the chosen map: what each one adds, how far you are, and which one to play.
import { LAWS, lawText, MAPS } from '../core/content.js';
import { $, ic, show } from '../core/dom.js';
import { t } from '../core/lang.js';
import { rageLimit, rageWon, selectedMap, selectedRage } from '../core/progress.js';
import { save, store } from '../core/save.js';
import { RAGE_RULES, rageLaws, rageRule } from '../sim/index.js';
import { drawSkills } from './maps.js';

const AHEAD = 3; // levels to show after the last one open

function draw() {
  const map = selectedMap(),
    won = rageWon(map),
    open = rageLimit(map),
    now = selectedRage(),
    last = Math.max(RAGE_RULES, open + AHEAD);
  $('ladderNote').textContent = t('On {map} each level adds a rule to Master, the same for you and for the bots. All the rules before it stay.', { map: MAPS[map] });
  $('rageLevels').innerHTML =
    Array.from({ length: last }, (_, i) => {
      const level = i + 1,
        kind = rageRule(level),
        state = level <= won ? 'check' : level <= open ? 'start' : 'lock';
      return `<li><button data-level="${level}" aria-pressed="${level === now}"${level > open ? ' disabled' : ''}><b>${level}</b>${ic(LAWS[kind][0])}<span>${lawText(kind, rageLaws(level)[kind], map)}</span>${ic(state)}</button></li>`;
    }).join('') + `<li class="endless">${t('It never ends: after level {n} the rules keep growing.', { n: RAGE_RULES })}</li>`;
}

export function openLadder() {
  draw();
  show('ladder');
  $('ladder').scrollTop = 0;
  $('rageLevels').querySelector('[aria-pressed="true"]')?.scrollIntoView({ block: 'nearest' });
}

export function initLadder() {
  $('rageLevels').onclick = e => {
    const b = e.target.closest('button');
    if (!b) return;
    save.rageLevel = Number(b.dataset.level);
    store();
    draw();
    drawSkills();
    $('rageLevels').children[save.rageLevel - 1].firstChild.focus({ preventScroll: true });
  };
}
