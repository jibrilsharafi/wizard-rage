// Entry point: wires every module, then runs the frame loop.
import * as SIM from './sim/index.js';
import { beep, initAudio } from './core/audio.js';
import { $, show, initIcons } from './core/dom.js';
import { t, translatePage } from './core/lang.js';
import { moodOf, music } from './core/music.js';
import { rageTaps, tapRage } from './core/progress.js';
import {
  ended,
  me,
  meId,
  mode,
  net,
  pickAsk,
  setMode,
  setWait,
  setWorld,
  w,
  wait,
} from './core/state.js';
import { save } from './core/save.js';
import { watchMatch } from './core/tally.js';
import { initLobby, openInvite, pickArena, renderLobby } from './net/lobby.js';
import { initWake } from './net/wake.js';
import { netStep, netWatch } from './net/sync.js';
import { initWhole, wholeStep } from './ui/overview.js';
import { events } from './render/events.js';
import { checkPace } from './core/capacity.js';
import { testing } from './render/probe.js';
import { render } from './render/render.js';
import { initScene } from './render/scene.js';
import { fit, pace, resize } from './render/viewport.js';
import { buildWorld } from './render/world.js';
import { demo, initHome, play, practice, preview } from './ui/flow.js';
import { initCustom } from './ui/custom.js';
import { initDaily } from './ui/daily.js';
import { duelPaused, duelStep, initDuel } from './ui/duel.js';
import { initFullscreen } from './ui/fullscreen.js';
import { initGuide } from './ui/guide.js';
import { hud, initHud } from './ui/hud.js';
import { initNews } from './ui/news.js';
import { initInput, input } from './ui/input.js';
import { initLanguage } from './ui/language.js';
import { initLadder } from './ui/ladder.js';
import { drawMaps, initMaps } from './ui/maps.js';
import { initModes } from './ui/modes.js';
import { drawPetRow, initPetRow } from './ui/pet-row.js';
import { initSplit } from './ui/split.js';
import { rankStep } from './ui/ranking.js';
import { standStep } from './ui/stand.js';
import { askPick, initPicks, setShown } from './ui/picks.js';
import { backOnFeet, finishMatch, initResults, showDeath, teamOver, waitForFriends } from './ui/results.js';
import { initProfile } from './ui/profile.js';
import { initHistory } from './ui/history.js';
import { initTrophies } from './ui/trophies.js';
import { coach, initTutorial } from './ui/tutorial.js';
import { drawWatch } from './ui/watch.js';
import { hideTip, initMute, setTipT, setToastT, tipT, toastT } from './ui/widgets.js';

let prev = 0;

function frame(ms) {
  requestAnimationFrame(frame);
  fit();
  if (testing) {
    prev = ms;
    return;
  }
  const crowd = mode === 'match' && !!w.crowd && !w.over && !document.hidden && $('book').hidden;
  if (prev) pace(Math.min(60, ms - prev), crowd);
  if (prev && crowd) checkPace(w, ms - prev);
  let dt = Math.min(0.05, (ms - prev) / 1000 || 0.016);
  prev = ms;
  const p = me(),
    waiting = p && SIM.waitingToReturn(w, p),
    canPick = p && (p.alive || p.lives > 0 || waiting),
    choosing = canPick && !w.over && p.offer?.length && (!$('hud').hidden || (waiting && !$('watch').hidden));
  if (choosing && pickAsk === null && !net?.pend) askPick();
  if (!choosing && !$('pick').hidden) {
    $('pick').hidden = true;
    setShown('');
  }
  if ($('book').hidden) {
    if (w.booth || duelPaused()) {
      // Only a mage standing for the account screen, or a field behind the cards of a duel
    } else if (net && mode === 'match') {
      const o = input();
      netStep(o, dt);
    } else {
      const n = dt > 0.02 ? 2 : 1,
        i = p ? { 0: input() } : {};
      for (let k = 0; k < n; k++) {
        SIM.step(w, i, dt / n);
        if (i[0]) i[0].pick = null;
      }
    }
    if (w.lesson) coach(dt);
    if (p && mode === 'match' && !w.duel) watchMatch(w, p, dt);
    events();
    render(dt, ms / 1000);
  }
  if (p) {
    if (!$('hud').hidden) {
      hud();
      wholeStep(dt);
    }
    if (w.teams && mode === 'match') {
      if (p.fell && p.alive && !w.over) backOnFeet();
      p.fell = !p.alive;
      standStep();
    }
    if (w.teams && (w.over || p.place)) teamOver(dt);
    else if (mode === 'match' && !w.duel && (!p.alive || w.over) && !ended && (w.teams || p.place) && !(p.back > 0)) {
      setWait(wait + dt);
      if (wait > 1.3) p.place === 1 || w.practice ? finishMatch() : w.teams ? waitForFriends() : showDeath();
    }
    if (!$('watch').hidden) drawWatch();
    if (mode === 'match') rankStep();
    // Nobody you know is left in a match with bots only, unless they are your team
    $('deadEye').hidden = w.over || !(net || (w.teams && !p.place));
    $('endEye').hidden = w.over || !net;
  } else if (w.over) {
    setWait(wait + dt);
    if (wait > 3) {
      setWait(0);
      preview();
    }
  }
  if (net) {
    netWatch();
    if (net && !$('lobby').hidden) renderLobby();
  }
  duelStep(dt);
  if (tipT > 0 && (setTipT(tipT - dt) <= 0 || !choosing)) hideTip();
  if (toastT > 0 && setToastT(toastT - dt) <= 0) $('toast').style.opacity = 0;
  music({ ...moodOf(w, me(), mode), muted: !!save.mute, hidden: document.hidden });
}

// The balance lab opens the game with changed numbers in the address
function readTuning() {
  const hash = location.hash;
  if (!hash.startsWith('#tune=')) return;
  try {
    SIM.applyTuning(JSON.parse(decodeURIComponent(hash.slice(6))));
  } catch (e) {
    console.warn('tuning ignored', e);
  }
}

function boot(d) {
  readTuning();
  if (!window.THREE) {
    $('tag').textContent =
      t('The 3D library did not load. Check your connection and reload the page.');
    return;
  }
  try {
    initScene();
    initWhole();
  } catch {
    $('tag').textContent = t('This browser cannot show 3D graphics, so the game cannot start here.');
    return;
  }
  resize();
  addEventListener('resize', resize);
  if (d && d.v === 10 && d.w && d.mode !== 'demo' && d.w.mages) {
    setMode(d.mode);
    setWorld(d.w);
    buildWorld();
    show('hud');
    hud(true);
  } else demo();
  openInvite();
  window.wizardRage = {
    get world() {
      return w;
    },
    get net() {
      return net;
    },
    play,
    practice,
  };
  requestAnimationFrame(frame);
}

const hot = window.claude && window.claude.hot;

initIcons();
translatePage();
// The name of the game stays, though its words have translations of their own
$('rage').previousSibling.data = 'Wizard ';
$('rage').textContent = 'Rage';
initAudio();
initInput();
initMute();
initFullscreen();
initMaps();
initModes(() => {
  drawMaps();
  renderLobby();
});
initSplit(() => {
  drawMaps();
  pickArena(); // tells the room, when there is one
});
initHome();
initPetRow();
initDaily();
initLadder();
initHud();
initPicks();
initResults();
initGuide();
initTrophies();
initHistory();
initLobby();
initDuel();
initTutorial();
initProfile();
initLanguage();
initCustom();
initWake();
initNews();
/** Rage takes every tap a little worse, so that someone gets curious. */
function tease(taps) {
  const small = 1 - taps * 0.035,
    turn = taps * 1.1;
  $('rage').animate(
    [
      { transform: `scale(${small - 0.08})` },
      { transform: `scale(${small}) rotate(${-turn}deg)` },
      { transform: `scale(${small}) rotate(${turn}deg)` },
      { transform: `scale(${small}) rotate(${-turn / 2}deg)` },
      { transform: 'none' },
    ],
    { duration: 220 + taps * 45, easing: 'ease-out' },
  );
  if (taps) beep(170 + taps * 28, 120 + taps * 34, 0.09, 'triangle', 0.05);
}

$('rage').onclick = () => {
  const changed = tapRage(performance.now());
  tease(rageTaps());
  if (!changed) return;
  drawMaps();
  drawPetRow();
  $('tag').hidden = true;
  $('rageStatus').hidden = false;
  $('rageStatus').textContent = t(save.rageUnlocked ? 'Everything is open.' : 'Back to what you have won.');
  if (!save.rageUnlocked) beep(880, 220, 0.7, 'sawtooth', 0.08);
  else beep(220, 880, 0.7, 'sawtooth', 0.08);
};
if (hot && hot.snapshot) hot.snapshot(() => (mode === 'demo' || net || w.over ? {} : { v: 10, mode, w }));
hot && hot.ready ? hot.ready(boot) : boot(hot && hot.data);
