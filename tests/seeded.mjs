// Full simulation regression, run separately with node tests/seeded.mjs.
// SHA-256 of JSON state including events every 300 ticks and at the finish, captured on 1.7.3.
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { create, createDuel, step } from '../js/sim/index.js';

const expected = [
  '9e0ebbe48dd5e18520be4fc483f7e0192a46f084f289db1e5f6e186317415c73', // 0 solo
  '075181ee81da5b294ee4664228c39cff1f28e242b48ddb1e6c880391672db0c9', // 0 teams
  'e6713a95b42ce7f169f64dd388d80dbdc7fb95b4640e2b2ead188110e45d7a8f', // 1 solo
  '66bf1df940f7c6de568fb87fd9f3bd96606e26086aad2b4efada9d8943d2ed60', // 1 teams
  '7f4709455ddb1e01083069a9b96d729b3ece4e824e9e424c7f932edcb80a4bd1', // 2 solo
  'dae7cad9aa1b2fc0bc0658ede42b43344acafaa42c581f8d399789b937eed976', // 2 teams
  '36f2388f47895c869bffd239a2b68369934843d6b0d707af1782f18ac1098bf5', // 3 solo
  '5817a862d12ed1a9d29ea8be617d93f8eb22e14c435e3593d5ee336efb8a38ae', // 3 teams
  '9eec2aa297512745445fa9d643b35db6a9ae7db6c0be184c34c57be0bc3e7f32', // 4 solo
  '904de8a87358b85893967323505bd8bd9810d79113dc1cb66d3c5c257898aa13', // 4 teams
  '11e1fb6790caf91b79cb63ac8804f1df412f9a7568ab57184e86ebf8195cf090', // custom solo
  '967195a5f09ba669407bc34da54517a40030e6e2e241a74fdacd35e539a6d469', // custom teams
  '0096380fa2c0706d7b1cc828301f0d5322e6ab8fc08585859df04b90a5fd5c45', // 5 solo
];
const seed = 843, skill = 3;
for (const map of [0, 1, 2, 3, 4, 'custom', 5]) {
  for (const teams of map === 5 ? [null] : [null, []]) {
    const custom = map === 'custom' ? { grid: 'w.r.b.i.p.l.s....' + '.'.repeat(64), mages: 20 } : null,
      w = map === 5
        ? createDuel({ seed, skill, hands: ['FWE', 'EEF'], humans: 0 })
        : create({ seed, skill, map, teams, custom }),
      hash = createHash('sha256');
    for (let i = 0; !w.over && i < 20000; i++) {
      step(w, {}, 1 / 60);
      if (i % 300 === 0 || w.over) hash.update(JSON.stringify(w));
      w.ev.length = 0;
    }
    assert.ok(w.over);
    assert.equal(hash.digest('hex'), expected.shift());
    console.log(map, teams ? 'teams' : 'solo', 'identical');
  }
}
assert.equal(expected.length, 0);
