import assert from 'node:assert/strict';
import test from 'node:test';
import { hitWall } from '../js/sim/arena.js';
import { power } from '../js/sim/brain-fight.js';
import { teamAround } from '../js/sim/brain-team.js';
import * as SIM from '../js/sim/index.js';

const gap = (a, b) => Math.hypot(a.x - b.x, a.z - b.z),
  tick = w => {
    SIM.step(w, {}, 1 / 60);
    const ev = w.ev;
    w.ev = [];
    return ev;
  };

test('each team starts on its own half, people next to each other, and every device builds the same match', () => {
  const teams = [0, 1, 0, 1, 0],
    lines = [],
    drawn = { custom: { grid: 'w..b..l.s'.repeat(4) + 'w...' + '.' + 'r..p' + '.i..w..b.'.repeat(4), mages: 20 } };
  for (const map of [...SIM.BY_SIZE, drawn])
    for (const seed of [1, 2, 3, 4]) {
      const start = { seed, ...(map === drawn ? drawn : { map }), humans: [...'FWEFW'], pets: ['owl', '', 'elf'] },
        w = SIM.create({ ...start, teams }),
        of = team => w.mages.filter(m => m.team === team);
      assert.equal(!!w.custom, map === drawn);
      assert.deepEqual(SIM.create({ ...start, teams: [...teams] }), w);
      // The same places as without teams, only given to others
      const places = l => l.map(m => `${m.x} ${m.z}`).sort();
      assert.deepEqual(places(w.mages), places(SIM.create({ ...start, mages: w.mages.length }).mages));
      for (const m of w.mages) assert.ok(!hitWall(w, m.x, m.z, 0.5));
      const cut = Array.from({ length: 720 }, (_, i) => i * (Math.PI / 360)).find(a => {
        const [sun, moon] = [0, 1].map(team => of(team).map(m => m.x * Math.cos(a) + m.z * Math.sin(a)));
        return Math.max(...sun) <= Math.min(...moon);
      });
      assert.ok(cut !== undefined, `map ${w.map} seed ${seed}: a line parts the teams`);
      lines.push(cut);
      for (const team of [0, 1]) {
        const [first, ...others] = of(team),
          far = others.filter(m => !m.bot).map(m => gap(m, first)),
          near = others.filter(m => m.bot).map(m => gap(m, first));
        assert.ok(Math.max(...far) <= Math.min(...near), 'nobody stands between the people of a team');
      }
    }
  assert.ok(Math.max(...lines) - Math.min(...lines) > 3, 'not always the same line');
});

test('the bots of both teams bring the same pets', () => {
  for (const seed of [1, 2, 3, 4]) {
    const w = SIM.create({ seed, map: 3, teams: [] }),
      pets = team => w.mages.filter(m => m.team === team).map(m => m.pet).sort();
    assert.equal(w.mages.length, 12);
    assert.deepEqual(pets(0), pets(1));
  }
});

/** One tick later, for a bot that thinks now while everybody else keeps walking. */
function after(w, id, casts) {
  const c = JSON.parse(JSON.stringify({ ...w, walls: [], zones: w.zones.filter(casts), shots: w.shots.filter(casts) }));
  c.walls = w.walls;
  for (const m of c.mages) m.ai.t = m.id === id ? 0 : 1;
  tick(c);
  const { place, ...m } = c.mages[id]; // the spell of a friend may just have won the match
  return m;
}

test('in whole matches, what friends cast changes nothing for a bot: not its health, not its walk, not what it decides', t => {
  let tried = 0;
  SIM.applyTuning({ 'share.most': 0 }); // a kill of a friend pays its friends too, and that is not what is tried here
  t.after(() => SIM.applyTuning());
  for (const map of SIM.BY_SIZE) {
    const w = SIM.create({ seed: 20 + map, map, skill: 3, teams: [] });
    for (let i = 0; !w.over && i < 60 * 200; i++) {
      const ev = tick(w);
      for (const e of ev) if (e.t === 'dmg') assert.ok(!SIM.allies(w.mages[e.by], w.mages[e.id]), `map ${map}: ${e.by} hurt its friend ${e.id}`);
      for (const m of w.mages) if (m.alive && m.by >= 0) assert.ok(m.by === m.id || SIM.foes(w.mages[m.by], m), `map ${map}: ${m.by} set fire to its friend ${m.id}`);
      if (i % 60) continue;
      const casts = [...w.zones, ...w.shots],
        m = w.mages.find(m => m.alive && casts.some(o => SIM.allies(w.mages[o.own], m) && gap(o, m) < o.r + 1));
      if (!m) continue;
      tried++;
      assert.deepEqual(after(w, m.id, () => true), after(w, m.id, o => !SIM.allies(w.mages[o.own], m)), `map ${map}, second ${w.t}`);
    }
    assert.ok(w.over, `map ${map} ends`);
    const won = SIM.winningTeam(w);
    assert.ok(w.mages.every(m => m.place === (m.team === won ? 1 : 2)));
    assert.ok(w.mages.every(m => !m.alive || m.team === won));
  }
  assert.ok(tried > 100, `only ${tried} times under the spell of a friend`);
});

/** Flat open ground with a person on each side. The bots of the first team start where at says. */
function field(bots, at, people) {
  const w = SIM.create({ seed: 6, map: 0, skill: 3, humans: ['F', 'F'], teams: [0, 1] });
  Object.assign(w, { rocks: [], areas: [], walls: [], pads: [], shrines: [], gems: [], hearts: [] });
  w.mages.forEach((m, i) => (m.alive = i < 2));
  people.forEach((p, i) => Object.assign(w.mages[i], p));
  const mine = w.mages.filter(m => m.bot && m.team === 0).slice(0, bots);
  mine.forEach((m, i) => Object.assign(m, at(i), { alive: true }));
  return { w, mine };
}
const play = (w, seconds) => {
  for (let i = 0; i < seconds * 60; i++) {
    tick(w);
    w.gems = [];
    w.hearts = [];
  }
};

test('with nobody to fight bots go back to the closest person of the team, a little ahead, and leave room to each other', () => {
  const { w, mine } = field(8, i => ({ x: -40 + i, z: 10 }), [{ x: 50, z: 0 }, { x: 0, z: -85 }]);
  play(w, 25);
  for (const m of mine) {
    assert.ok(gap(m, { x: 25, z: 0 }) < 20, `${m.id} is at ${m.x} ${m.z}`);
    for (const o of [w.mages[0], ...mine]) if (o !== m) assert.ok(gap(m, o) > 1);
  }
});

test('without people they gather around the middle of the team', () => {
  const { w, mine } = field(8, i => ({ x: i % 2 ? 50 : -50, z: i * 3 }), [{ alive: false }, { x: 0, z: -85 }]);
  play(w, 20);
  const x = mine.reduce((n, m) => n + m.x, 0) / 8,
    z = mine.reduce((n, m) => n + m.z, 0) / 8;
  for (const m of mine) assert.ok(gap(m, { x, z }) < 30);
});

test('they do not follow a person into the storm', () => {
  const { w, mine } = field(8, i => ({ x: 5 * i, z: 0 }), [{ x: 80, z: 0, hp: 1e6, max: 1e6 }, { x: 0, z: -85, hp: 1e6, max: 1e6 }]);
  w.t = 130;
  play(w, 12);
  assert.ok(w.ring < 50);
  for (const m of mine) assert.equal(m.hp, m.max);
});

test('friends near make a bot stronger, and it steps aside for who is too close', () => {
  const { w, mine } = field(3, i => ({ x: [0, 2, 30][i], z: 0 }), [{ x: -8, z: 0 }, { x: 80, z: 0 }]),
    [m, near, far] = mine,
    team = teamAround(m, [w.mages[0], near, far]);
  assert.equal(team.friends, 2);
  assert.equal(team.help, power(w.mages[0]) + power(near));
  assert.ok(team.px < 0 && team.pz === 0);
  assert.equal(team.home, null);
  assert.ok(teamAround(far, [w.mages[0], near, m]).home.x < -0.9);
  assert.deepEqual(teamAround(m, []), { friends: 0, help: 0, px: 0, pz: 0, home: null });
});
