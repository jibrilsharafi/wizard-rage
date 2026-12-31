// A private match. No input, sounds, trophies or results pass through the main loop.
import { cachedCount, rememberCount, SAMPLE } from '../core/capacity.js';
import { $ } from '../core/dom.js';
import { mode, setMode, setWorld, w } from '../core/state.js';
import { create, RUSH, step } from '../sim/index.js';
import { render } from './render.js';
import { buildWorld } from './world.js';

export let testing = false;
const frame = () => new Promise(requestAnimationFrame);

export async function measure(laws) {
  if (cachedCount()) return cachedCount();
  const previous = w,
    before = mode,
    costs = [];
  testing = document.body.inert = true;
  $('gl').style.opacity = $('fx').style.opacity = '0';
  try {
    await frame();
    setMode('demo');
    setWorld(create({ map: RUSH, seed: 35, skill: 3, mages: SAMPLE, laws }));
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
    } while (last - start < 900);
    return rememberCount(costs);
  } finally {
    setWorld(previous);
    setMode(before);
    $('gl').style.opacity = $('fx').style.opacity = '';
    testing = document.body.inert = false;
  }
}
