// The whole of Rush Hour at a glance: for a few seconds at the start, and again from the menu of the match.
import { $, esc } from '../core/dom.js';
import { t } from '../core/lang.js';
import { me, w } from '../core/state.js';
import { colorOf, lands } from '../render/soil.js';
import { allies, groundOf, RUSH, STREET } from '../sim/index.js';

const LONG = 4, // seconds at the start
  SHORT = 1.5, // less when you are already walking
  YOU = '#ffe08a',
  FRIEND = '#4fb4ff',
  PRIZE = { 3: '#6fd3ff', 4: '#d78aff' };
let left = 0, // seconds before it goes away by itself, Infinity from the menu
  since = 0;

export function showWhole(stay = false) {
  $('seeMap').hidden = w.map !== RUSH;
  $('whole').hidden = w.map !== RUSH;
  if (w.map !== RUSH) return;
  left = stay ? Infinity : LONG;
  since = 0;
  $('whole').classList.toggle('stay', stay);
  const marks = [[YOU, t('You')], ...(w.teams ? [[FRIEND, t('Your team')]] : []), ...[3, 4].map(n => [PRIZE[n], t('{n} spells in a row', { n })])];
  $('whole').lastElementChild.innerHTML = marks.map(([color, name]) => `<li><i style="background:${color}"></i>${esc(name)}</li>`).join('');
  draw();
}

export function wholeStep(dt) {
  if ($('whole').hidden) return;
  const p = me();
  since += dt;
  if (since > left || (left < Infinity && since > SHORT && Math.hypot(p.vx, p.vz) > 1) || w.over || !p.alive) $('whole').hidden = true;
  else draw();
}

function draw() {
  const canvas = $('whole').firstElementChild,
    size = Math.round(canvas.clientWidth * (devicePixelRatio || 1)),
    c = canvas.getContext('2d'),
    ground = groundOf(w),
    p = me();
  if (!size) return;
  if (canvas.width !== size) canvas.width = canvas.height = size;
  const k = size / (2 * ground.hx + 12),
    dot = (o, r, color) => {
      c.beginPath();
      c.arc(o.x, o.z, r / k, 0, 7);
      c.fillStyle = color;
      c.fill();
      c.lineWidth = (size / 200) / k;
      c.strokeStyle = '#07191d';
      c.stroke();
    };
  c.setTransform(k, 0, 0, k, size / 2, size / 2);
  c.clearRect(-ground.hx * 2, -ground.hx * 2, ground.hx * 4, ground.hx * 4);
  c.save();
  c.beginPath();
  c.arc(0, 0, ground.hx, 0, 7);
  c.clip();
  for (const [biome, shape] of lands(w.map, ground)) {
    c.beginPath();
    shape.forEach(([x, z]) => c.lineTo(x, z));
    c.fillStyle = colorOf(biome);
    c.fill();
  }
  for (const o of w.walls) {
    c.fillStyle = o.h ? '#c9b48a' : '#d7b5f9';
    c.fillRect(o.x - 1.4, o.z - 1.4, 2.8, 2.8);
  }
  // Where the storm already is
  c.beginPath();
  c.arc(0, 0, ground.hx + 9, 0, 7);
  c.arc(0, 0, Math.max(0, w.ring), 0, 7, true);
  c.fillStyle = '#3a1a5ab0';
  c.fill();
  c.restore();
  const unit = size / 200;
  for (const s of w.shrines) dot(s, (s.row ? 4.2 : 2.4) * unit, PRIZE[s.row] || '#fff3d9');
  if (w.teams) for (const m of w.mages) if (m !== p && m.alive && allies(m, p)) dot(m, 4.5 * unit, FRIEND);
  dot(p, (5.5 + Math.sin(since * 6)) * unit, YOU);
}

export function initWhole() {
  $('whole').onclick = () => ($('whole').hidden = true);
}
