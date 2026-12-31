// Full simulation regression, run separately with node tests/seeded.mjs.
// SHA-256 of JSON state including events every 300 ticks and at the finish, captured on 1.7.2.
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { create, createDuel, step } from '../js/sim/index.js';

const expected = [
  '482627e192e7d4f96d77ee1bd0d0c91db017d1c97b384cb0f26d7356a9c97819', // 0 solo
  'd45cd1db393cbf9d35ff7a41152f20be24391408ec43beae02600a13cb36aa93', // 0 teams
  '4e9206037577962d084548e7cf3dfc3c8ba3c651865c65ae651420a8af8ead21', // 1 solo
  'f4178821489849695fd2f72a6fb83648fd8632b12ab7cfc9139b148b2fcc10d8', // 1 teams
  'a39b8902651f32852e14b3ee41e0886a444f30b0fe118b64f143e24c7ea4630c', // 2 solo
  '91f30f8ae229c12232325afb3ddbe1fe69f3a1de7351697f88ddf50a6e157fd8', // 2 teams
  'b3bdc8733d633906994c01bc82ececa0c6664182ee7160baf02618a2a1db9c2c', // 3 solo
  '7a6d5f11d940136d3378664956a8995f926efa343f2c495a427864638df2b875', // 3 teams
  'baf021888f000389854022ce456c07d9b4b255728b232a68c4a4affdbd91fc8e', // 4 solo
  '362a6349c5defe560ef6e54026faeb89e52a92cfe1498693e0a39d8f0feadd8e', // 4 teams
  'db09f1d160fc9e407895d041fa69111f110ad50889b253a9c3272ee76a4f1bb0', // custom solo
  '77fe511f80dcd293824031ea2176e96ffd2b15a840ef0e983a2a68991546aedb', // custom teams
  '4b959957c46fdb96576aeb8fea42379f6d8bd8a62c383d97f6173eb5a5d3ec0c', // 5 solo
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
