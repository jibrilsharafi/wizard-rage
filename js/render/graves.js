// What a mage leaves behind when it falls, and its last words over it. Only a look: nothing bumps into it.
import { GRAVES, WORDS } from '../core/content.js';
import { me, w } from '../core/state.js';
import { hitWall } from '../sim/arena.js';
import { float1 } from './effects.js';
import { ball, both, box, cone, cyl, mold, myLook, otherLook, part } from './gear.js';
import { R3 } from './scene.js';
import { calm, notch } from './viewport.js';

export const LIMIT = 30, // graves at once
  SPEAK = 4, // seconds the last words stay
  VOICES = 6; // words at once, so that a massacre does not hide the fight
const STAY = 12, // seconds
  AWAY = { smoke: 4, ghost: 5.5 }, // these leave by themselves, and not before the words
  POP = 0.32,
  SINK = 0.9;

/* ---- shapes ----
   One geometry for each, so a grave is one draw. The camera looks down from the front: what reads there leans back
   and has few, big colors. */
const PALE = 0xf4efe2,
  DARK = 0x231d1f,
  SOIL = 0x4b3325,
  POT = 0xc9653a,
  GREEN = 0x5cb53c,
  LEATHER = 0x8d4a2b,
  YELLOW = 0xffd21f,
  EDGE = 0xc99a00,
  BLUE = 0x3b6fd0,
  SHEET = 0xeaf6ff,
  GOLD = 0xf0a91e,
  SHINE = 0xffd666;

/** Turns and moves parts as one thing. */
const whole = (parts, at, turn) => parts.map(p => part(p.geometry, at, { turn, color: p.color }));

const SHAPE = {
  smoke: () =>
    [
      [0, 0.55, 0, 0.62],
      [-0.6, 0.42, 0.2, 0.46],
      [0.58, 0.45, 0.15, 0.5],
      [0.12, 0.38, 0.6, 0.42],
      [-0.25, 1.05, -0.1, 0.46],
      [0.35, 1.2, -0.05, 0.36],
    ].map(([x, y, z, size], i) => part(ball(1), [x, y, z], { size, color: i % 2 ? 0xa9adbd : 0xc3c7d6 })),
  stone() {
    const slab = new R3.T.Shape(),
      line = (width, y) => part(box(width, 0.11, 0.06), [0, y, 0.31], { color: 0x5d6664 });
    slab.moveTo(-0.62, 0);
    slab.lineTo(-0.62, 1);
    slab.absarc(0, 1, 0.62, Math.PI, 0, true);
    slab.lineTo(0.62, 0);
    return [
      ...whole(
        [
          part(new R3.T.ExtrudeGeometry(slab, { depth: 0.3, bevelEnabled: false, curveSegments: 5 }), [0, 0, 0], { color: 0xb4bcba }),
          line(0.66, 1.14),
          line(0.82, 0.88),
          line(0.5, 0.62),
        ],
        [0, 0, -0.12],
        [-0.42, 0, 0.08],
      ),
      part(ball(0.72), [0, 0, 0.55], { size: [1.05, 0.34, 0.8], color: SOIL }),
    ];
  },
  plant: () => [
    part(cyl(0.56, 0.4, 0.66, 10), [0, 0.33, 0], { color: POT }),
    part(cyl(0.65, 0.63, 0.2, 10), [0, 0.7, 0], { color: 0xe07d4c }),
    part(cyl(0.53, 0.53, 0.04, 10), [0, 0.79, 0], { color: SOIL }),
    ...[0.9, 2.5, 3.9, 5.5].map(a => part(ball(0.42, 0), [Math.sin(a) * 0.45, 0.95, Math.cos(a) * 0.45], { turn: [0.35, a, 0, 'YXZ'], size: [0.45, 0.16, 1.05], color: GREEN })),
    part(cyl(0.05, 0.06, 0.75, 5), [0, 1.1, 0], { color: GREEN }),
    // A daisy that looks up at the camera
    ...whole(
      [
        ...[0, 1, 2, 3, 4, 5, 6].map(i => part(ball(0.2, 0), [Math.sin(i * 0.8976) * 0.3, Math.cos(i * 0.8976) * 0.3, 0], { turn: [0, 0, -i * 0.8976], size: [0.62, 1, 0.3], color: 0xffffff })),
        part(ball(0.19), [0, 0, 0.05], { size: [1, 1, 0.6], color: 0xffc21f }),
      ],
      [0.05, 1.5, 0.1],
      [-0.8, 0, 0],
    ),
  ],
  boots: () =>
    both(s =>
      whole(
        [
          part(cyl(0.29, 0.26, 0.72, 8), [0, 0.47, -0.22], { color: LEATHER }),
          part(ball(0.34), [0, 0.22, 0.16], { size: [0.95, 0.66, 1.4], color: LEATHER }),
          part(box(0.54, 0.1, 1.06), [0, 0.05, 0.1], { color: DARK }),
          part(cyl(0.38, 0.34, 0.22, 8), [0, 0.8, -0.22], { color: 0xd9a05e }),
          part(cyl(0.27, 0.27, 0.02, 8), [0, 0.915, -0.22], { color: DARK }),
        ],
        [s * 0.45, 0, 0],
        [0, s * 0.28, 0],
      ),
    ),
  sign() {
    const line = (x, y, long, turn) => part(box(0.12, long, 0.05), [x, y, 0.06], { turn: [0, 0, turn], color: DARK });
    return [
      ...whole([part(box(1.15, 1.7, 0.08), [0, 0.85, 0], { color: EDGE })], [0, 0, -0.72], [0.4, 0, 0]),
      ...whole(
        [
          part(box(1.15, 1.7, 0.08), [0, 0.85, 0], { color: YELLOW }),
          part(box(0.4, 0.1, 0.12), [0, 1.7, 0], { color: EDGE }),
          // Somebody who slips: head, back, two legs, an arm and the floor
          part(cyl(0.13, 0.13, 0.05, 8), [-0.25, 1.36, 0.06], { turn: [Math.PI / 2, 0, 0], color: DARK }),
          line(-0.08, 1.02, 0.55, 0.5),
          line(0.22, 0.84, 0.45, 1.75),
          line(0.18, 0.62, 0.5, 1),
          line(0.12, 1.2, 0.42, -1.1),
          line(0, 0.28, 0.85, Math.PI / 2),
        ],
        [0, 0, 0.72],
        [-0.45, 0, 0],
      ),
    ];
  },
  gnome: () => [
    part(ball(0.5), [0, 0.45, -0.05], { size: [1.1, 0.95, 0.95], color: BLUE }),
    ...both(s => [part(ball(0.2), [s * 0.26, 0.12, 0.34], { size: [0.9, 0.6, 1.3], color: DARK }), part(ball(0.17), [s * 0.52, 0.52, 0.14], { color: BLUE })]),
    part(ball(0.36), [0, 0.92, -0.06], { color: 0xf3b58d }),
    part(ball(0.42), [0, 0.76, 0.21], { turn: [0.23, 0, 0], size: [0.95, 1.05, 0.6], color: PALE }),
    part(cone(0.24, 0.45, 6), [0, 0.41, 0.45], { turn: [Math.PI - 0.37, 0, 0], color: PALE }),
    part(ball(0.13), [0, 1.05, 0.33], { color: 0xf08a6c }),
    part(cone(0.46, 1.05, 8), [0, 1.45, -0.5], { turn: [-0.67, 0, 0], color: 0xe0322f }),
  ],
  // A bed sheet with holes: half a ball, and a skirt with waves
  ghost() {
    const skirt = cyl(0.62, 0.74, 0.85, 12, 1, true),
      p = skirt.attributes.position;
    for (let i = 13; i < 26; i++) p.setY(i, p.getY(i) + (i % 2 ? 0.2 : 0));
    return whole(
      [
        part(new R3.T.SphereGeometry(0.62, 12, 7, 0, Math.PI * 2, 0, Math.PI / 2), [0, 0.85, 0], { size: [1, 1.1, 1], color: SHEET }),
        part(skirt, [0, 0.425, 0], { color: SHEET }),
        ...both(s => [
          part(ball(0.2), [s * 0.68, 0.72, 0.2], { turn: [0, 0, s * 0.6], size: [1.3, 0.7, 0.8], color: SHEET }),
          part(ball(0.12), [s * 0.22, 1.12, 0.55], { size: [0.85, 1.4, 0.5], color: DARK }),
        ]),
        part(ball(0.12), [0, 0.8, 0.62], { size: [0.9, 1.1, 0.5], color: DARK }),
      ],
      [0, 0, 0.2],
      [-0.4, 0, 0],
    );
  },
  statue: () => [
    part(box(1.4, 0.24, 1.3), [0, 0.12, 0], { color: 0x6e7678 }),
    part(box(1.08, 0.24, 1), [0, 0.36, 0], { color: 0x8e9799 }),
    part(box(0.6, 0.12, 0.05), [0, 0.36, 0.51], { color: GOLD }),
    ...whole(
      [
        part(cyl(0.2, 0.46, 0.8, 8), [0, 0.4, 0], { color: GOLD }),
        part(ball(0.26), [0, 0.95, 0.04], { color: SHINE }),
        part(cone(0.2, 0.42, 6), [0, 0.68, 0.24], { turn: [Math.PI - 0.3, 0, 0], color: GOLD }),
        part(cyl(0.44, 0.46, 0.07, 9), [0, 1.08, -0.04], { turn: [-0.3, 0, 0], color: GOLD }),
        part(cone(0.27, 0.62, 8), [0, 1.36, -0.13], { turn: [-0.3, 0, 0], color: SHINE }),
        // One hand on the hip, the other up with the staff
        part(cyl(0.08, 0.1, 0.45, 6), [-0.34, 0.6, 0.02], { turn: [0, 0, -0.9], color: GOLD }),
        part(cyl(0.08, 0.1, 0.5, 6), [0.38, 0.85, 0.05], { turn: [0, 0, -0.9], color: GOLD }),
        part(cyl(0.05, 0.05, 1.3, 5), [0.58, 0.85, 0.08], { color: GOLD }),
        part(ball(0.17, 0), [0.58, 1.55, 0.08], { color: SHINE }),
      ],
      [0, 0.48, 0],
      [-0.1, 0, 0],
    ),
  ],
};

/* What fades is see-through, and every model has a material of its own. */
const VEIL = { smoke: { opacity: 0.95, emissive: 0x2e2e36 }, ghost: { opacity: 0.9, emissive: 0x3c5560 } };

const shapeOf = kind => GRAVES[kind][1];
const made = {}; // shared by all the graves of all matches

/** The model of a grave, by its position in GRAVES. It stands on the ground and looks toward +z. */
export function graveModel(kind) {
  const { T, P } = R3,
    shape = shapeOf(kind),
    veil = VEIL[shape];
  made[shape] ??= mold(SHAPE[shape]()).own;
  made.solid ??= P(0xffffff, { vertexColors: true, side: T.DoubleSide });
  return new T.Group().add(new T.Mesh(made[shape], veil ? P(0xffffff, { vertexColors: true, transparent: true, ...veil }) : made.solid));
}

/* ---- what is on the ground now ---- */
let left = [], // the oldest first
  world = null; // the match they are in. Another one has already thrown their models away

/** Half of the fallen drop a heart where they stood, which would hide what they leave: it goes beside. */
function free(w, { x, z }) {
  const near = (o, x, far) => Math.hypot(o.x - x, o.z - z) < far,
    clear = x => ![...w.hearts, ...left].some(o => near(o, x, 1.4)) && !w.rocks.some(o => near(o, x, o.r + 0.4)) && !hitWall(w, x, z, 0.4);
  return [x, x + 1.7, x - 1.7].find(clear) ?? x;
}

/** Something died at (e.x, e.z): e is the event of the match. */
export function leave(w, e) {
  const m = w.mages[e.id];
  if (w.practice || w.lesson || !m) return;
  if (w !== world) left = [];
  world = w;
  const { grave, words } = m === me() ? myLook() : otherLook(m);
  left.push({ id: e.id, shape: shapeOf(grave), kind: grave, words, x: free(w, e), z: e.z, turn: ((e.id * 0.618) % 1) - 0.5, age: 0 });
  if (left.length > LIMIT) drop(left.shift());
}
const drop = o => o.g && R3.world.remove(o.g);
const life = o => AWAY[o.shape] ?? STAY;

/** What is still there after dt more seconds. Of a mage that came back nothing is left, and a friend who waits for you stays. */
export function pass(dt) {
  if (w !== world) left = [];
  left = left.filter(o => {
    const m = w.mages[o.id];
    if (m.alive && o.age > 1 && w.teams) return void drop(o);
    o.age += dt;
    if (m.down && m.team === me()?.team && !AWAY[o.shape]) o.age = Math.min(o.age, STAY - SINK);
    if (o.age < life(o)) return true;
    drop(o);
  });
  return left;
}

function place(o) {
  const { T, G, M } = R3;
  o.g = graveModel(o.kind);
  o.g.position.set(o.x, 0, o.z);
  o.g.rotation.y = o.turn;
  if (!AWAY[o.shape]) {
    const shadow = new T.Mesh(G.disc, M.sh);
    shadow.position.set(0.12, 0.05, 0.15);
    shadow.scale.setScalar(1.25);
    o.g.add(shadow);
  }
  R3.world.add(o.g);
}

/** How far x is from one number to the other, from 0 to 1. */
const ramp = (from, to, x) => Math.max(0, Math.min(1, (x - from) / (to - from)));

/* How the ones that leave by themselves move. The others pop up, and sink at the end. */
const MOVE = {
  smoke({ g, age }) {
    const k = age / AWAY.smoke;
    g.children[0].material.opacity = VEIL.smoke.opacity * (1 - k ** 1.5);
    if (calm) return;
    g.position.y = 2.2 * k;
    g.scale.setScalar(0.4 + 0.6 * ramp(0, POP, age) + 0.45 * k);
  },
  ghost({ g, age, x, turn }) {
    g.children[0].material.opacity = VEIL.ghost.opacity * (1 - ramp(SPEAK - 0.6, AWAY.ghost, age));
    if (calm) return;
    const out = 1 - (1 - ramp(0, 0.8, age)) ** 3;
    g.position.y = (out - 1) * 1.8 + 0.15 + (age / AWAY.ghost) ** 2 * 1.6;
    g.position.x = x + Math.sin(age * 2.2) * 0.35;
    g.rotation.set(0, turn, Math.sin(age * 2.2 + 1) * -0.14);
  },
};

/** Moves what was left, and takes it away when its time is over. */
export function drawGraves(dt) {
  for (const o of pass(dt)) {
    if (!o.g) place(o);
    const { g, shape, age } = o;
    o.far = Math.abs(o.x - R3.cx) > R3.wide || Math.abs(o.z - R3.cz) > R3.deep;
    g.visible = !o.far;
    if (o.far) continue;
    if (MOVE[shape]) MOVE[shape](o);
    else if (!calm) {
      const k = ramp(0, POP, age) - 1;
      g.scale.setScalar(1 + 2.7 * k ** 3 + 1.7 * k ** 2); // a little too big, then right
      g.position.y = -2 * ramp(STAY - SINK, STAY, age) ** 2;
      if (shape === 'boots' && age > POP && age < STAY / 2 && Math.random() < dt * 5) {
        const at = R3.v.set(Math.random() < 0.5 ? -0.5 : 0.5, 1, -0.2).applyMatrix4(g.matrixWorld);
        float1(at.x, at.y, at.z, 1.2, 0xcfcac0, 0.17, 1);
      }
    }
  }
}

/** The last words, on the 2D layer. pt turns a point of the world into pixels. */
export function drawWords(fx, pt) {
  const taken = [],
    TOP = 16;
  fx.save();
  fx.globalCompositeOperation = 'destination-over'; // behind the names and the bars of who still stands
  fx.font = 'italic 700 13px "Alegreya Sans",sans-serif';
  fx.lineWidth = 3;
  fx.strokeStyle = '#07191d';
  fx.fillStyle = '#e6dcc4';
  for (const o of left.filter(o => !o.far && o.age <= SPEAK).slice(-VOICES).reverse()) {
    let [x, y] = pt(o.x, 2.8 + (o.g?.position.y ?? 0), o.z);
    if (x < 0 || x > innerWidth || y < 0 || y > innerHeight) continue;
    const text = WORDS[o.words],
      half = fx.measureText(text).width / 2 + 4;
    x = Math.max(half + notch.left, Math.min(innerWidth - half - notch.right, x));
    if (w.mages[o.id].down && w.mages[o.id].team === me()?.team) y -= 56; // over the sign that a friend can come back, see drawFallen()
    y = Math.max(TOP, y);
    while (taken.some(q => Math.abs(q.x - x) < q.half + half && Math.abs(q.y - y) < 15)) y -= 15; // the newest speaks at the bottom
    if (y < TOP) continue;
    taken.push({ x, y, half });
    fx.globalAlpha = Math.min(1, (SPEAK - o.age) * 2.5);
    fx.fillText(text, x, y); // behind means backward: first the letters, then their edge
    fx.strokeText(text, x, y);
  }
  fx.restore();
}
