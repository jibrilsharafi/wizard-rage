import assert from 'node:assert/strict';
import test from 'node:test';
import * as Three from 'three';
import { create, RUSH } from '../js/sim/index.js';
import { setWorld, w } from '../js/core/state.js';
import { initScene, R3 } from '../js/render/scene.js';
import { buildWorld, showDistricts } from '../js/render/world.js';

test('Rush Hour builds only nearby mage models and attaches only local scenery', async () => {
  // Exercise the real Three.js scene graph in Node without a GPU.
  let renders = 0;
  globalThis.THREE = { ...Three, WebGLRenderer: class {
    render(scene, camera) {
      scene.updateMatrixWorld();
      camera.updateMatrixWorld();
      renders++;
    }
  } };
  const ctx = { createRadialGradient: () => ({ addColorStop() {} }), fillRect() {} };
  ctx.clearRect = () => {};
  const element = { classList: { toggle() {} }, style: {}, firstElementChild: { style: {} }, getContext: () => ctx };
  globalThis.document = { body: {}, addEventListener() {}, getElementById: () => element, createElement: () => element };
  globalThis.matchMedia = () => ({ matches: false });
  globalThis.window = globalThis.self = globalThis.top = globalThis;
  globalThis.addEventListener = () => {};
  initScene();
  setWorld(create({ map: RUSH, seed: 35 }));
  buildWorld();
  assert.equal(R3.mages.length, 0);
  showDistricts();
  const attached = () => [...R3.districts.values()].filter(d => d.group.parent);
  const first = attached();
  assert.ok(first.length > 0 && first.length < R3.districts.size / 4);
  R3.cx = 260;
  showDistricts();
  assert.ok(first.every(d => !d.group.parent));
  assert.ok(attached().length);
  for (const m of w.mages.slice(0, 4)) assert.ok(R3.makeMage(m).pet);
  const { render } = await import('../js/render/render.js');
  buildWorld();
  for (const [width, height] of [[390, 844], [750, 331], [1280, 720]]) {
    globalThis.innerWidth = width;
    globalThis.innerHeight = height;
    R3.cam.aspect = width / height;
    R3.cam.updateProjectionMatrix();
    render(1 / 60, 1);
    assert.ok(R3.mages.filter(Boolean).length < 30);
  }
  const { measure } = await import('../js/render/probe.js');
  const previous = w;
  let time = 0;
  globalThis.requestAnimationFrame = fn => fn(time += 17);
  const count = await measure(null);
  assert.ok(count >= 50 && count <= 500);
  assert.ok(renders > 40);
  assert.equal(w, previous);
  assert.equal(document.body.inert, false);
  assert.equal(element.hidden, true, 'the test screen goes away');
  assert.match(element.textContent, new RegExp(`\\b${count} mages`));
  const frames = renders;
  assert.equal(await measure(null), count);
  assert.equal(renders, frames);
  setWorld(create({ map: 3 }));
  buildWorld();
  assert.equal(R3.mages.length, 12);
  assert.equal(R3.districts.size, 0);
});
