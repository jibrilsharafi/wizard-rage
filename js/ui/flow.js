// Starts the demo, a match or a practice.
import * as SIM from '../sim/index.js';
import { lawText, levelName } from '../core/content.js';
import { show } from '../core/dom.js';
import { t } from '../core/lang.js';
import { customSkill, MASTER, ownChosen, selectedMap, selectedRage, selectedSkill } from '../core/progress.js';
import { arenaCount, cachedCount } from '../core/capacity.js';
import { save, store } from '../core/save.js';
import { floats, fresh, me, mode, seed, setMeId, setMode, setSeed, setWait, setWorld, w } from '../core/state.js';
import { leaveNet } from '../net/lobby.js';
import { measure, testing } from '../render/probe.js';
import { buildWorld } from '../render/world.js';
import { hud } from './hud.js';
import { arena, myArena } from './custom.js';
import { drawDaily, playDaily, settleDaily, twistText } from './daily.js';
import { endDuel } from './duel.js';
import { drop, walkTip } from './input.js';
import { countTeam } from './results.js';
import { mySplit } from './split.js';
import { drawMaps } from './maps.js';
import { played } from './news.js';
import { drawPetRow } from './pet-row.js';
import { myPet } from './pets.js';
import { beforeMatch } from './tutorial.js';
import { start, toast, trio } from './widgets.js';

// Never start the full crowd behind a menu.
export function preview() {
  const map = selectedMap();
  setWorld(SIM.create({
    seed: setSeed(seed + 1), map,
    mages: map === SIM.RUSH ? SIM.MIN_RUSH : undefined,
    custom: ownChosen() ? { ...arena(), mages: Math.min(arena().mages, SIM.MIN_RUSH) } : null,
  }));
  buildWorld();
}

export function demo() {
  if (mode === 'match') settleDaily(w, me(), w.t); // leaving the challenge of the day is a result too
  store(); // what you picked up counts, even when you leave before the end
  endDuel();
  leaveNet();
  setMeId(0);
  setMode('demo');
  preview();
  drawMaps();
  drawDaily();
  drawPetRow();
  show('home');
}

async function startMatch(element) {
  if (testing) return;
  const custom = ownChosen() ? myArena() : null,
    rage = custom ? 0 : selectedRage(),
    laws = SIM.rageLaws(rage),
    known = custom ? arenaCount(custom) : cachedCount(),
    mages = custom || selectedMap() === SIM.RUSH ? await measure(laws, custom) : undefined;
  begin(
    {
      player: element,
      map: selectedMap(),
      skill: custom ? customSkill() : selectedSkill(),
      custom: custom && { ...custom, mages },
      pets: [myPet()],
      laws,
      mages,
      ...SIM.teamsOf(mySplit(), [-1]),
    },
    rage ? { rage } : {},
  );
  if (mages && !known && mages < (custom ? custom.mages : Infinity)) return toast(t('Your device can hold about {n} mages.', { n: mages }), 3);
  if (!rage) return toast(walkTip());
  const rule = SIM.rageRule(rage); // the newest one, the others are in the menu of the match
  toast(`${levelName(MASTER, rage)}: ${lawText(rule, w.laws[rule])}`, 3);
}

/** The match of the daily challenge, with its element and its pet. */
export function startDaily(c) {
  begin({ seed: c.seed, player: c.element, map: c.map, skill: c.skill, pets: [c.pet], laws: c.laws }, { daily: c.n });
  toast(twistText(c), 4);
}

/** The same choices once more. After a win that opened something harder, that one. */
export function again() {
  if (w.daily) playDaily();
  else startMatch(me().picks[0]);
}

/** A solo match. about is what the world has to remember: the Rage level, or the day of the challenge. */
function begin(match, about) {
  countTeam(true); // the match before this one, if the team was still fighting
  leaveNet();
  setMeId(0);
  fresh();
  setMode('match');
  setWait(0);
  setWorld(Object.assign(SIM.create({ seed: setSeed(seed + 1), ...match }), about));
  if (w.teams) w.gid = Math.random(); // see settleTeam()
  if (save.nick) me().name = save.nick;
  floats.length = 0;
  drop();
  buildWorld();
  show('hud');
  hud(true);
  played();
}

export function practice(p) {
  leaveNet();
  setMeId(0);
  setMode('practice');
  setWorld(SIM.create({ seed: setSeed(seed + 1), player: p, practice: true, pets: [myPet()] }));
  floats.length = 0;
  drop();
  buildWorld();
  show('hud');
  hud(true);
  toast(
    t(
      save.oneHand
        ? 'Tap anywhere for the spell, tap the small button for the ultimate.'
        : 'Hold the big button for the spell, tap the small one for the ultimate.',
    ),
  );
}

/** Starts a solo match on the chosen map or arena, after the tutorial for a new player. */
export const play = element => beforeMatch(element, () => startMatch(element));

export function initHome() {
  trio('first', 0, play, start);
}
