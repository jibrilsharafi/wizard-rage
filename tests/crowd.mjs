// node tests/crowd.mjs [wild] on this checkout or with the 1.7.2 simulation.
import { ARENA, create, step } from '../js/sim/index.js';

const mages = 500, map = process.argv[2] === 'wild' ? 0 : 6;
if (!map) {
  const radius = 92 * Math.sqrt(mages / 100);
  Object.assign(ARENA[0], { hx: radius, hz: radius, r0: radius, gems: 2100, hearts: 220, rocks: 875 });
}
const w = create({ seed: 843, skill: 3, map, mages }), times = [];
for (let i = 0; i < 1200; i++) {
  const start = performance.now();
  step(w, {}, 1 / 60);
  times.push(performance.now() - start);
  w.ev.length = 0;
}
const mean = times.reduce((a, b) => a + b) / times.length;
console.log({ mean, p95: times.sort((a, b) => a - b)[1139], alive: w.mages.filter(m => m.alive).length });
