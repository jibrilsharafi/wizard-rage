import { TUNE } from './tuning.js';
import { hitWall, inside } from './arena.js';
import { nearby } from './grid.js';
import { H } from './math.js';

// Check at arrival too. A gate that the storm has caught is just paint.
export function openGate(w, { x, z, exit }) {
  const d = H(exit.x, exit.z);
  return H(x, z) < w.ring && d + 1 < w.ring && inside(w, exit.x, exit.z, 1) &&
    !hitWall(w, exit.x, exit.z, 1) &&
    !nearby(w.rocks, exit, 4).some(o => H(o.x - exit.x, o.z - exit.z) < o.r + 1) &&
    !nearby(w.areas, exit, 13).some(o => o.t === 'lava' && H(o.x - exit.x, o.z - exit.z) < o.r + 1);
}

export function gateNear(w, m, reach = TUNE.gate.reach) {
  return nearby(w.gates, m, reach).find(o => H(o.x - m.x, o.z - m.z) < reach && openGate(w, o));
}
