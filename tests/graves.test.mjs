import test from 'node:test';
import assert from 'node:assert/strict';
import { GRAVES, RARE, WORDS } from '../js/core/content.js';
import { save } from '../js/core/save.js';
import { setMode, setWorld } from '../js/core/state.js';
import { otherLook } from '../js/render/gear.js';
import { create, createDuel, step } from '../js/sim/index.js';

// The size of the screen is read from the page
globalThis.document = { getElementById: () => ({ getContext: () => ({}) }), addEventListener() {} };
globalThis.matchMedia = () => ({ matches: false });
Object.assign(globalThis, { innerWidth: 390, innerHeight: 844 });
const { drawWords, leave, LIMIT, pass, SPEAK, VOICES } = await import('../js/render/graves.js');

/** A match on bare ground that is on the screen. */
const match = (more = {}) => {
  const w = create({ seed: 5, map: 3, humans: ['F', 'W'] });
  for (const k of ['rocks', 'areas', 'walls', 'hearts', 'gems']) w[k] = [];
  Object.assign(w, more);
  setMode('match');
  setWorld(w);
  return w;
};
const die = (w, id, x = id * 5, z = 0) => leave(w, { t: 'die', id, x, z, by: -1 });
const shape = name => GRAVES.findIndex(g => g[1] === name);
const dress = (w, id, grave, words = 0) => (w.mages[id].look = { body: 0, grave, words });

/** A 2D layer that remembers what was written. Every letter is 6 pixels wide. */
const paper = () => {
  const seen = [],
    kept = [];
  return {
    seen,
    globalAlpha: 1,
    globalCompositeOperation: 'source-over',
    save() {
      kept.push([this.globalAlpha, this.globalCompositeOperation]);
    },
    restore() {
      [this.globalAlpha, this.globalCompositeOperation] = kept.pop();
    },
    measureText: text => ({ width: text.length * 6 }),
    strokeText() {},
    fillText(text, x, y) {
      seen.push({ text, x, y, alpha: this.globalAlpha, mode: this.globalCompositeOperation });
    },
  };
};
const flat = (x, y, z) => [x, z];
const written = (pt = flat) => {
  const fx = paper();
  drawWords(fx, pt);
  assert.deepEqual([fx.globalAlpha, fx.globalCompositeOperation], [1, 'source-over'], 'the layer is left as it was');
  return fx.seen;
};

test('your own mage leaves what you chose, the others what they chose, and bots what their number says', () => {
  const w = match();
  Object.assign(save, { grave: 0, words: 1, trophies: {} });
  dress(w, 1, shape('gnome'), 5);
  for (const id of [0, 1, 2]) die(w, id);
  assert.deepEqual(
    pass(0).map(o => [o.kind, o.words]),
    [[0, 1], [shape('gnome'), 5], [otherLook(w.mages[2]).grave, otherLook(w.mages[2]).words]],
  );
});

test('something not open yet is not left', () => {
  const w = match();
  Object.assign(save, { grave: shape('statue'), words: RARE.words[0], trophies: {} });
  die(w, 0);
  assert.deepEqual(pass(0).map(o => [o.kind, o.words]), [[0, 0]]);
});

test('bots never use the rarest grave and last words', () => {
  for (let id = 0; id < 120; id++) {
    const { grave, words } = otherLook({ id, bot: true });
    assert.ok(GRAVES[grave] && grave < GRAVES.length - 1 && WORDS[words] && !RARE.words.includes(words), `${id}`);
  }
});

test('at most thirty at once, the oldest goes first', () => {
  const w = match();
  for (let id = 1; id <= LIMIT + 3; id++) {
    dress(w, id % 12, shape('stone'));
    leave(w, { id: id % 12, x: id * 5, z: 0 });
  }
  assert.deepEqual(pass(0).map(o => o.x), Array.from({ length: LIMIT }, (_, i) => (i + 4) * 5));
});

test('graves stay twelve seconds, smoke and ghosts go away by themselves but not before their words', () => {
  const w = match();
  ['stone', 'smoke', 'ghost'].forEach((name, i) => (dress(w, i + 1, shape(name)), die(w, i + 1)));
  const shapes = () => pass(0).map(o => o.shape);
  pass(SPEAK - 0.05);
  assert.deepEqual(shapes(), ['stone', 'smoke', 'ghost']);
  pass(0.1);
  assert.deepEqual(shapes(), ['stone', 'ghost']);
  pass(2);
  assert.deepEqual(shapes(), ['stone']);
  pass(11.9 - SPEAK - 2.05);
  assert.deepEqual(shapes(), ['stone']);
  pass(0.2);
  assert.deepEqual(shapes(), []);
});

test('practice and the tutorial leave nothing', () => {
  for (const kind of ['practice', 'lesson']) {
    die(match({ [kind]: true }), 1);
    assert.equal(pass(0).length, 0, kind);
  }
});

test('a new match forgets the graves of the one before', () => {
  die(match(), 1);
  assert.equal(pass(0).length, 1);
  const next = match();
  assert.equal(pass(0).length, 0);
  assert.equal(written().length, 0);
  die(next, 2);
  assert.equal(pass(0).length, 1);
});

test('in a duel every fall leaves a grave, and the mage comes back', () => {
  const w = createDuel({ seed: 2, hands: ['FFFF', 'WWWW'], humans: 2 });
  setWorld(w);
  setMode('match');
  Object.assign(w.mages[1], { hp: 1, burn: 1, tick: 0.5, by: 0 });
  step(w, {}, 1 / 60);
  for (const e of w.ev.splice(0)) if (e.t === 'die') leave(w, e);
  assert.equal(pass(0).length, 1);
  for (let i = 0; i < 60 * 6 && !w.mages[1].alive; i++) step(w, {}, 1 / 60);
  assert.ok(w.mages[1].alive);
  assert.equal(pass(1).length, 1, 'the grave is still there');
});

test('a grave stands beside the heart that fell with the mage, and not in a rock or in another grave', () => {
  const w = match(),
    x = () => pass(0).at(-1).x;
  die(w, 1, 20);
  assert.equal(x(), 20, 'free ground');
  w.hearts = [{ x: 40, z: 0 }];
  die(w, 2, 40);
  assert.equal(x(), 41.7);
  w.hearts = [{ x: 60, z: 0 }];
  w.rocks = [{ x: 62, z: 0, r: 1 }];
  die(w, 3, 60);
  assert.equal(x(), 58.3);
  die(w, 4, 20);
  assert.equal(x(), 21.7);
});

test('the words last four seconds and fade', () => {
  const w = match();
  dress(w, 1, shape('stone'), 3);
  die(w, 1, 200, 400);
  assert.deepEqual(written(), [{ text: WORDS[3], x: 200, y: 400, alpha: 1, mode: 'destination-over' }]);
  pass(SPEAK - 0.2);
  assert.ok(written()[0].alpha < 0.6);
  pass(0.3);
  assert.deepEqual(written(), []);
  assert.equal(pass(0).length, 1, 'the grave stays');
});

test('words stay inside the screen, and out when their grave is out', () => {
  const w = match(),
    long = WORDS.findIndex(text => text.length > 20);
  for (const [id, x, z] of [[1, 5, 300], [2, 385, 500], [3, 200, 3], [4, -20, 400], [5, 200, 900]]) {
    dress(w, id, shape('stone'), long);
    die(w, id, x, z);
  }
  const seen = written(),
    half = WORDS[long].length * 3;
  assert.equal(seen.length, 3);
  for (const { x, y } of seen) assert.ok(x - half >= 0 && x + half <= innerWidth && y >= 13 && y <= innerHeight, `${x} ${y}`);
});

test('words close together make room for each other', () => {
  const w = match();
  for (const id of [1, 2, 3]) {
    dress(w, id, shape('stone'), id);
    die(w, id, 200 + id, 400);
  }
  const rows = written().map(q => q.y);
  assert.deepEqual(rows, [400, 385, 370], 'the newest is the lowest');
  for (const id of [4, 5, 6, 7, 8, 9]) die(w, id, 200, 400);
  assert.equal(written().length, VOICES);
});

test('the grave of a mage that waits for a friend stays, and goes away when it is back', () => {
  const w = create({ seed: 3, map: 3, humans: ['F'], teams: [0], size: 2 });
  setWorld(w);
  setMode('match');
  const m = w.mages[1];
  dress(w, 1, shape('stone'));
  die(w, 1);
  Object.assign(m, { alive: false, down: true });
  pass(30);
  assert.equal(pass(30).length, 1);
  Object.assign(m, { alive: true, down: false });
  assert.equal(pass(0).length, 0);
});
