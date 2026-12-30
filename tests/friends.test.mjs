import test from 'node:test';
import assert from 'node:assert/strict';
import { farFriends } from '../js/render/friends.js';

const mage = (x, z, more = {}) => ({ x, z, alive: true, human: true, team: 0, ...more });
const arrows = (mages, seen = () => false) => farFriends({ mages }, mages[0], seen).map(o => [o.x, o.z]);

test('an arrow for each of the nearest three people of the team, never for others', () => {
  const me = mage(0, 0);
  assert.deepEqual(arrows([me, mage(60, 0), mage(0, 40), mage(-50, 0), mage(0, -90)]), [[0, 40], [-50, 0], [60, 0]]);
  assert.deepEqual(arrows([me, mage(60, 0, { team: 1 }), mage(0, 40, { alive: false }), mage(-50, 0, { human: false })]), []);
  assert.deepEqual(arrows([mage(0, 0, { team: undefined }), mage(60, 0, { team: undefined })]), [], 'no teams, no friends');
});

test('no arrow for who is on the screen, and one for friends in the same direction', () => {
  const me = mage(0, 0),
    near = mage(10, 0);
  assert.deepEqual(arrows([me, near, mage(-50, 0)], m => m === near), [[-50, 0]]);
  assert.deepEqual(arrows([me, mage(80, 5), mage(50, 0), mage(0, 70)]), [[50, 0], [0, 70]]);
});

test('in a squad the arrows lead to everybody, also bots, and first to who has fallen', () => {
  const me = mage(0, 0),
    mages = [me, mage(20, 0, { human: false }), mage(0, 70, { alive: false, down: true, human: false }), mage(-30, 0, { alive: false })],
    squad = farFriends({ mages, size: 4 }, me, () => false).map(o => [o.x, o.z, o.down]);
  assert.deepEqual(squad, [[0, 70, true], [20, 0, false]], 'who is out has no arrow');
  assert.deepEqual(arrows(mages), [], 'of a big team only the people');
});
