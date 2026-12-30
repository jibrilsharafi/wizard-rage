import test from 'node:test';
import assert from 'node:assert/strict';
import { BEARD, BEARD_COLORS, BEARDS, BODIES, GRAVES, HAIRS, HATS, PETS, RARE, ROBES, WORDS } from '../js/core/content.js';
import { save } from '../js/core/save.js';
import { TROPHIES } from '../js/core/trophies.js';
import { OPENS, opener, prizes } from '../js/core/unlocks.js';
import { otherLook, myLook } from '../js/render/gear.js';
import { myPet } from '../js/ui/pets.js';

const SIZE = { robe: ROBES.length, hat: HATS.length, beard: BEARDS.length, beardColor: BEARD_COLORS.length, hair: HAIRS.length, grave: GRAVES.length, words: WORDS.length };
const FREE = { robe: [0], hat: [0], beard: [0, BEARD], beardColor: [0], hair: [0, 1], grave: [0], words: [0, 1] };
const ids = TROPHIES.map(t => t.id);

test('everything but the first look opens with a trophy', () => {
  for (const [kind, size] of Object.entries(SIZE)) {
    for (let v = 0; v < size; v++)
      if (FREE[kind].includes(v)) assert.equal(opener(kind, v), undefined, `${kind} ${v}`);
      else assert.ok(ids.includes(opener(kind, v)), `${kind} ${v}`);
    assert.equal(Object.keys(OPENS[kind]).length, size - FREE[kind].length, kind);
  }
  assert.deepEqual(Object.keys(OPENS.pet).sort(), Object.keys(PETS).sort());
});

test('a trophy opens two things at most, of different kinds', () => {
  for (const id of ids) {
    const kinds = prizes(id).map(([kind]) => kind);
    assert.ok(kinds.length <= 2 && new Set(kinds).size === kinds.length, id);
  }
  assert.deepEqual(prizes('win100'), [['hat', 11], ['beardColor', 7]]);
  assert.deepEqual(prizes('play1'), [['pet', 'owl']]);
  assert.deepEqual(prizes('none'), []);
});

test('saved positions keep their meaning', () => {
  const names = list => list.map(x => (Array.isArray(x) ? x[0] : x));
  assert.deepEqual(names(ROBES).slice(0, 8), ['Ivory', 'Plum', 'Forest', 'Ember', 'Glacier', 'Rose', 'Midnight', 'Coal']);
  assert.deepEqual(HATS.slice(0, 3), ['Classic', 'Tall', 'Wide']);
  assert.deepEqual(names(BEARDS).slice(0, 4), ['None', 'Short', 'Full', 'Long']);
  assert.deepEqual(names(BEARD_COLORS).slice(0, 5), ['White', 'Brown', 'Ginger', 'Gray', 'Black']);
  assert.deepEqual(BODIES, ['Man', 'Woman']);
  assert.deepEqual(HAIRS.slice(0, 2), ['Loose hair', 'Bob']);
  assert.deepEqual(names(GRAVES).slice(0, 2), ['Puff of smoke', 'Gravestone']);
  assert.deepEqual(WORDS.slice(0, 2), ['Ouch', 'I was here']);
  for (const list of [ROBES, HATS, BEARDS, BEARD_COLORS, HAIRS, GRAVES, WORDS]) assert.equal(new Set(names(list)).size, list.length);
});

test('what is not open is not worn', () => {
  Object.assign(save, { hat: 8, beard: 3, robe: 99, pet: 'golem', trophies: {} });
  assert.deepEqual(myLook(), { robe: 0, hat: 0, beard: BEARD, beardColor: 0, body: 0, hair: 0, grave: 0, words: 0 });
  assert.equal(myPet(), '');
  save.trophies.play1 = 1;
  assert.equal(myPet(), 'owl');
  Object.assign(save.trophies, { hard: 1, arena: 1 });
  assert.equal(myPet(), 'golem');
  assert.equal(myLook().hat, 8);
  save.kept = { beard: 3 };
  assert.equal(myLook().beard, 3);
});

test('man and woman are free, and each keeps its own choices', () => {
  for (const body of [0, 1]) {
    assert.equal(opener('body', body), undefined);
    Object.assign(save, { body, beard: 0, hair: 1 });
    const look = myLook();
    assert.deepEqual([look.body, look.beard, look.hair], [body, 0, 1]);
  }
});

test('every mage has a look that exists, and bots leave the rarest to the players', () => {
  const worn = { hat: new Set(), hair: new Set(), grave: new Set(), words: new Set() };
  for (let id = 0; id < 100; id++)
    for (const bot of [true, false]) {
      const look = otherLook({ id, bot });
      assert.ok(HATS[look.hat] && BEARDS[look.beard] && BEARD_COLORS[look.beardColor] && BODIES[look.body], `${id}`);
      assert.ok(HAIRS[look.hair] && GRAVES[look.grave] && WORDS[look.words], `${id}`);
      assert.notEqual(look.hair, HAIRS.length - 1);
      if (bot) for (const kind in worn) worn[kind].add(look[kind]);
    }
  for (const kind in worn) {
    assert.equal(worn[kind].size, SIZE[kind] - RARE[kind].length, kind);
    for (const v of RARE[kind]) assert.ok(!worn[kind].has(v), `${kind} ${v}`);
  }
});

test('half of the bots are women, from the first ones, and any hat goes on both', () => {
  const bots = Array.from({ length: 96 }, (_, id) => otherLook({ id, bot: true })),
    women = list => list.filter(look => look.body).length;
  assert.equal(women(bots), 48);
  assert.equal(women(bots.slice(1, 9)), 4);
  for (let hat = 0; hat < HATS.length; hat++) if (!RARE.hat.includes(hat)) assert.equal(new Set(bots.filter(look => look.hat === hat).map(look => look.body)).size, 2, HATS[hat]);
  assert.ok(new Set(bots.slice(1, 11).filter(look => look.body).map(look => look.hair)).size >= 5);
});

test('the bot of a duel looks like its own number, not like the second mage', () => {
  const seen = [0, 1, 2, 3, 4, 5].map(face => otherLook({ id: 1, bot: true, face }));
  assert.deepEqual(seen.map(look => look.body), [0, 1, 0, 1, 0, 1]);
  assert.equal(new Set(seen.map(look => look.words)).size, 6);
});

test('a person online looks as they chose, also after a bot takes their place', () => {
  const look = { body: 1, grave: 7, words: 13 };
  for (const bot of [false, true]) {
    const seen = otherLook({ id: 3, bot, look });
    assert.deepEqual({ body: seen.body, grave: seen.grave, words: seen.words }, look);
    assert.equal(seen.hat, 0);
  }
});

test('last words fit over a grave in every language', async () => {
  for (const lang of ['it', 'fr', 'de', 'es']) {
    const { default: texts } = await import(`../js/lang/${lang}.js`);
    for (const words of WORDS) for (const text of [words, texts[words]]) assert.ok(text.length <= 28, `${lang}: ${text}`);
  }
});
