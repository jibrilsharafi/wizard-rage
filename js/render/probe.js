// A private match. No input, sounds, trophies or results pass through the main loop.
import { arenaCount, cachedCount, rememberArena, rememberCount, SAMPLE } from '../core/capacity.js';
import { $ } from '../core/dom.js';
import { t } from '../core/lang.js';
import { mode, setMode, setWorld, w } from '../core/state.js';
import { ARENA, create, RUSH, step } from '../sim/index.js';
import { render } from './render.js';
import { buildWorld } from './world.js';

export let testing = false;
const frame = () => new Promise(requestAnimationFrame);
const READ = 1600; // milliseconds to read the result

/** Tells the player what is going on. done: how much of the test is over, from 0 to 1. */
function tell(title, text, done) {
  $('probeT').textContent = title;
  $('probeP').textContent = text;
  progress(done);
  $('probe').hidden = false;
}
const progress = done => ($('probeBar').firstElementChild.style.transform = `scaleX(${done})`);

/** How many mages this device can hold: in Rush Hour, or on the drawn arena with the crowd that was asked for. */
export async function measure(laws, custom) {
  const known = custom ? arenaCount(custom) : cachedCount();
  if (known) return known;
  const previous = w,
    before = mode,
    costs = [];
  testing = document.body.inert = true;
  $('gl').style.opacity = $('fx').style.opacity = '0';
  try {
    tell(t('Testing your device'), t('A short fight behind the curtain shows how many mages it can hold.'), 0.1);
    await frame();
    await frame(); // the words are on screen before the slow part
    setMode('demo');
    setWorld(create(custom ? { custom, seed: 35, skill: 3 } : { map: RUSH, seed: 35, skill: 3, mages: SAMPLE, laws }));
    for (const m of w.mages) m.cd *= 0.1; // include shots during the sample
    buildWorld();
    let last = await frame();
    const start = last;
    do {
      const now = performance.now();
      step(w, {}, 1 / 60);
      step(w, {}, 1 / 60);
      render(1 / 30, last / 1000);
      w.ev.length = 0;
      const work = performance.now() - now,
        next = await frame();
      // A missed refresh can mean the GPU is still busy even after render() returned.
      if (last > start) costs.push(Math.max(work, next - last > 25 ? next - last : 0));
      last = next;
      progress(Math.min(1, 0.25 + (0.75 * (last - start)) / 900));
    } while (last - start < 900);
    const count = custom ? rememberArena(custom, costs) : rememberCount(costs),
      all = count >= (custom ? custom.mages : ARENA[RUSH].mages);
    tell(t('All set'), all ? t('Your device can hold all {n} mages.', { n: count }) : t('Your device can hold about {n} mages.', { n: count }), 1);
    await new Promise(done => setTimeout(done, READ));
    return count;
  } finally {
    setWorld(previous);
    setMode(before);
    $('gl').style.opacity = $('fx').style.opacity = '';
    $('probe').hidden = true;
    testing = document.body.inert = false;
  }
}
