import test from 'node:test';
import assert from 'node:assert/strict';
import { PETS } from '../js/core/content.js';
import { TROPHY_TEXT } from '../js/core/trophy-content.js';
import { opener } from '../js/core/unlocks.js';
import { PET_KINDS } from '../js/sim/pets.js';

test('every pet has a name, a line on what it does and a trophy that opens it', () => {
  assert.deepEqual(Object.keys(PETS).sort(), [...PET_KINDS].filter(Boolean).sort());
  for (const [pet, [name, line]] of Object.entries(PETS)) assert.ok(name && line.length < 60 && TROPHY_TEXT[opener('pet', pet)][1], pet);
});
