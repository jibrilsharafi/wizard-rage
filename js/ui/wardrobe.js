// Mage and pet: the mage on the grass, and a tab for each part. What is locked can be tried on, but not saved.
import * as SIM from '../sim/index.js';
import { BEARD_COLORS, BEARDS, BODIES, GRAVES, HAIRS, HATS, PETS, ROBES, WORDS } from '../core/content.js';
import { $, ic, show } from '../core/dom.js';
import { t } from '../core/lang.js';
import { save, store } from '../core/save.js';
import { meId, seed, setMeId, setMode, setWorld, w } from '../core/state.js';
import { TROPHY_TEXT } from '../core/trophy-content.js';
import { isOpen, opener } from '../core/unlocks.js';
import { cleanName } from '../net/codec.js';
import { leaveNet } from '../net/lobby.js';
import { myLook } from '../render/gear.js';
import { graveModel } from '../render/graves.js';
import { R3 } from '../render/scene.js';
import { beardPicture, gravePicture, hairPicture, hatPicture, petPicture } from '../render/thumbs.js';
import { calm } from '../render/viewport.js';
import { buildWorld } from '../render/world.js';
import { demo } from './flow.js';
import { myPet } from './pets.js';

const HOLD = 2500; // milliseconds the mage stays as you turned it
const HEAD = 1.55; // how much closer the camera comes for hats, beards and hair, at most
const GRAVE = 2.7; // how tall a grave is shown, in meters: larger than in a match, with room for the last words
let part = 'mage',
  trying = null, // { kind, value } of something locked, only while it is on the mage
  angle = 0,
  zoom = 1,
  near = 1, // the zoom it goes to
  grave = null, // in the place of the mage, on the tab of the farewell
  over = 0, // the height of the last words
  turned = { by: 0, at: -Infinity, from: null };

const css = color => `#${color.toString(16).padStart(6, '0')}`;
const numbers = list => list.map((_, i) => i);
const wearing = () => {
  const look = { ...myLook(), pet: myPet() };
  if (trying) look[trying.kind] = trying.value;
  return look;
};

/* What each tab offers. A choice shows a color, a picture or its own name. */
const KINDS = {
  body: { values: numbers(BODIES), name: v => BODIES[v] },
  robe: { values: numbers(ROBES), name: v => t('{name} robe', { name: ROBES[v][0] }), color: v => ROBES[v][1] },
  hat: { values: numbers(HATS), name: v => t('{name} hat', { name: HATS[v] }), picture: v => hatPicture(v, wearing()) },
  beardColor: {
    values: numbers(BEARD_COLORS),
    name: v => t(wearing().body ? '{name} hair' : '{name} beard', { name: BEARD_COLORS[v][0] }),
    color: v => BEARD_COLORS[v][1],
  },
  beard: {
    values: numbers(BEARDS),
    name: v => (v ? t('{name} beard', { name: BEARDS[v][0] }) : t('No beard')),
    picture: v => beardPicture(v, wearing()),
  },
  hair: { values: numbers(HAIRS), name: v => HAIRS[v], picture: v => hairPicture(v, wearing()) },
  grave: { values: numbers(GRAVES), name: v => GRAVES[v][0], picture: gravePicture },
  words: { values: numbers(WORDS), name: v => t('“{words}”', { words: WORDS[v] }) },
  pet: { values: Object.keys(PETS), name: v => PETS[v]?.[0] ?? t('No pet yet'), picture: petPicture },
};
/* What a screen reader calls each group. The two of the farewell are also written below. */
const GROUP = {
  body: t('Man or woman'),
  robe: t('robe'),
  hat: t('hat'),
  beardColor: t('Hair and beard color'),
  beard: t('beard'),
  hair: t('Hair'),
  grave: t('What stays where you fall'),
  words: t('Your last words'),
  pet: t('pet'),
};
const PARTS = { mage: ['body', 'robe'], hat: ['hat'], beard: ['beardColor', 'beard'], hair: ['beardColor', 'hair'], farewell: ['grave', 'words'], pet: ['pet'] };
/** A man has a beard where a woman has hair. */
const kinds = () => PARTS[part === 'beard' && wearing().body ? 'hair' : part];

/** Shows your mage alone on the grass, with what it wears or tries on, or what it leaves behind. */
function pose() {
  const look = wearing(),
    close = part === 'hat' || part === 'beard',
    world = SIM.create({ seed, player: w.booth ? w.mages[meId].picks : 'F', practice: true, pets: [close || part === 'farewell' ? '' : look.pet] });
  world.mages.length = 1;
  for (const k of ['rocks', 'areas', 'walls', 'pads', 'shrines', 'gems', 'hearts']) world[k] = [];
  Object.assign(world.mages[0], { x: 0, z: 0, fx: Math.sin(angle), fz: Math.cos(angle) });
  world.booth = true;
  world.look = look;
  setWorld(world);
  buildWorld();
  const { b, g, crest, hair, mini } = R3.mages[0];
  b.rotation.y = angle;
  for (const orb of mini.splice(0)) g.remove(orb); // they would fly in front of the face
  g.updateMatrixWorld(true);
  // The camera looks at a height of 2: a tall hat needs room above, a long beard below
  const box = o => new R3.T.Box3().setFromObject(o),
    above = box(crest).max.y * 1.18 - 2,
    below = part === 'beard' && hair ? (2 - box(hair).min.y * 1.18) * 1.2 : 0; // it also hangs forward, closer to the camera
  near = close ? Math.min(HEAD, 2.2 / Math.max(above, below)) : 1;
  grave = part === 'farewell' ? graveModel(look.grave) : null;
  $('lastWords').textContent = grave ? WORDS[look.words] : '';
  if (!grave) return;
  b.visible = false;
  grave.scale.setScalar(Math.min(1.7, GRAVE / box(grave).max.y));
  grave.position.z = -1.2; // its front would be under the sheet, or under the edge of a low screen
  g.add(grave);
  over = box(grave).max.y + 0.45;
}

/** Turns the mage a little to each side, or where you drag it, and brings the camera to the head. Stops when the screen closes. */
function turn(now) {
  const { cam } = R3;
  if ($('account').hidden || !w.booth) {
    cam.zoom = zoom = 1;
    cam.updateProjectionMatrix();
    return;
  }
  requestAnimationFrame(turn);
  if (turned.from === null && now - turned.at > HOLD) turned.by += (0 - turned.by) * 0.06;
  angle = turned.by + (calm ? 0.25 : 0.12 + Math.sin(now / 1500) * 0.42);
  Object.assign(w.mages[0], { fx: Math.sin(angle), fz: Math.cos(angle) });
  if (grave) {
    grave.rotation.y = angle;
    const { x, y } = R3.v.set(0, over, grave.position.z).project(cam);
    $('lastWords').style.translate = `calc(${((x + 1) / 2) * innerWidth}px - 50%) calc(${((1 - y) / 2) * innerHeight}px - 50%)`;
  }
  zoom += (near - zoom) * (calm ? 1 : 0.15);
  cam.zoom = zoom;
}

function initTurning() {
  const stage = $('stage');
  stage.onpointerdown = e => {
    stage.setPointerCapture(e.pointerId);
    turned.from = e.clientX;
  };
  stage.onpointermove = e => {
    if (turned.from === null) return;
    turned.by += (e.clientX - turned.from) * 0.012;
    turned.from = e.clientX;
  };
  stage.onpointerup = stage.onpointercancel = () => {
    if (turned.from === null) return;
    turned = { by: Math.atan2(Math.sin(turned.by), Math.cos(turned.by)), at: performance.now(), from: null };
  };
}

/** One line for what you see: its name, and what opens it when it is locked. */
function drawNote(kind) {
  const value = wearing()[kind],
    name = `<b>${KINDS[kind].name(value)}</b>`,
    under = part === 'farewell' ? GROUP[kind] : kind === 'pet' && !value ? TROPHY_TEXT[opener('pet', 'owl')][1] : '';
  if (trying) {
    const [trophy, how] = TROPHY_TEXT[opener(kind, value)];
    $('lookNote').innerHTML = `${ic('lock')}<span>${name}. ${how}<br><small>${t('Trophy: {name}', { name: trophy })}</small></span>`;
  } else $('lookNote').innerHTML = `<span>${name}${under ? `<br><small>${under}</small>` : ''}</span>`;
  $('petNote').textContent = (part === 'pet' && PETS[value]?.[1]) || '';
}

function choice(kind, value) {
  const { name, color, picture } = KINDS[kind],
    open = isOpen(kind, value),
    worn = (kind === 'pet' ? myPet() : myLook()[kind]) === value,
    tried = trying?.kind === kind && trying.value === value;
  return `<button data-kind="${kind}" data-v="${value}" class="${open ? '' : 'locked'}${tried ? ' tried' : ''}" aria-pressed="${worn}" aria-label="${open ? name(value) : t('{name}, locked', { name: name(value) })}"${
    color ? ` style="--c:${css(color(value))}"` : ''
  }>${picture ? `<img src="${picture(value)}" alt="">` : color ? '' : name(value)}${open ? '' : ic('lock')}</button>`;
}

/** kind: what the note is about. */
function draw(kind = kinds().find(k => KINDS[k].picture) ?? 'robe') {
  for (const b of $('parts').children) {
    b.setAttribute('aria-pressed', b.dataset.part === part);
    if (b.dataset.part === 'beard') b.textContent = t(wearing().body ? 'Hair' : 'Beard');
  }
  $('looks').innerHTML = kinds()
    .map(
      k =>
        `<div class="${KINDS[k].color ? 'swatches' : KINDS[k].picture ? 'pictures' : k === 'body' ? 'segments' : 'lines'} ${k}" role="group" aria-label="${GROUP[k]}">${KINDS[k].values
          .map(v => choice(k, v))
          .join('')}</div>`,
    )
    .join('');
  drawNote(kind);
}

function choose({ dataset: { kind, v } }) {
  const value = kind === 'pet' ? v : Number(v);
  turned.at = -Infinity; // back to the front, to see it
  trying = isOpen(kind, value) ? null : { kind, value };
  if (!trying) {
    save[kind] = value;
    store();
  }
  draw(kind === 'body' ? 'robe' : kind);
  const chosen = $('looks').querySelector(`[data-kind="${kind}"][data-v="${value}"]`);
  chosen.focus({ preventScroll: true });
  chosen.scrollIntoView({ block: 'nearest' });
  pose();
}

function open() {
  leaveNet();
  setMeId(0);
  setMode('practice');
  part = 'mage';
  trying = null;
  turned.by = 0;
  $('profileName').value = save.nick || '';
  pose();
  draw();
  show('account');
  $('looks').scrollTop = 0;
  requestAnimationFrame(turn);
}

export function initWardrobe() {
  initTurning();
  $('toAccount').onclick = open;
  $('accountBack').onclick = demo;
  $('parts').onclick = e => {
    const b = e.target.closest('button');
    if (!b) return;
    part = b.dataset.part;
    trying = null;
    draw();
    $('looks').scrollTop = 0;
    pose();
  };
  $('looks').onclick = e => {
    const b = e.target.closest('button');
    if (b) choose(b);
  };
  $('profileName').onchange = () => {
    const typed = $('profileName').value.trim();
    save.nick = typed ? cleanName(typed) : '';
    $('profileName').value = save.nick;
    store();
  };
}
