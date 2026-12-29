// Records a piece of a match, frame by frame, with the real game in a real browser. A bot plays for the player.
// Every frame is drawn when it is ready, so a slow computer makes the same smooth film as a fast one.
import { spawn } from 'node:child_process';
import { createRequire } from 'node:module';

const { chromium } = createRequire(import.meta.url)('playwright');
export const FPS = 60;
const THREE = new URL('../../node_modules/three/build/three.min.js', import.meta.url).pathname; // no network needed

/** What the page gets before the game starts: a clock and a chance that we control. */
const stage = () => {
  let next = null,
    s = 7;
  window.film = { ms: 1000, beeps: [], frame: () => next && next(window.film.ms) };
  window.requestAnimationFrame = f => ((next = f), 1);
  performance.now = () => window.film.ms;
  Math.random = () => ((s = (s * 16807) % 2147483647) - 1) / 2147483646;
  localStorage.setItem('wizard-rage.v1', JSON.stringify({ tutorial: 9, version: '99.0.0', seen: [], wins: 5, runs: [], mute: false, lang: 'en', nick: 'You' }));
};

/** One clip: { seed, map, skill, picks, ult, from, to } in seconds of the match. Writes an mp4 without sound and gives back its sounds. */
export async function record(url, clip, size, file) {
  const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  try {
    const page = await browser.newPage({ viewport: { width: size.width, height: size.height }, deviceScaleFactor: size.scale });
    page.on('pageerror', e => console.error('page:', e.message));
    await page.addInitScript(stage);
    const patch = async (path, change) =>
      page.route(`**${path}`, async route => {
        const answer = await route.fetch(),
          before = await answer.text(),
          after = change(before);
        if (after === before) throw Error(`${path} changed, the film needs a new patch`);
        await route.fulfill({ response: answer, body: after });
      });
    await patch('/js/main.js', s => s.replace('SIM.step(w, i, dt / n);', 'window.film.step(w);').replace('n = dt > 0.02 ? 2 : 1', 'n = 1'));
    await patch('/js/core/audio.js', s => s.replace('if (save.mute || !ac) return;', 'window.film.beeps.push([window.film.ms, f, to, d, type, v]); return;'));
    await page.route(/three(\.min)?\.js$/, route => route.fulfill({ path: THREE, contentType: 'text/javascript', headers: { 'access-control-allow-origin': '*' } }));
    await page.goto(url);
    await page.addStyleTag({ content: '#toast,#pick,#tip,#cast,#ult,#stick,#pad,#gear,#talk,#lv{display:none!important}*{transition:none!important}' });
    await page.evaluate(async c => {
      const [SIM, state, world, dom, hud] = await Promise.all(['sim/index', 'core/state', 'render/world', 'core/dom', 'ui/hud'].map(f => import(`/js/${f}.js`)));
      window.film.step = w => {
        const m = w.mages[0];
        m.bot = true;
        SIM.step(w, {}, 1 / 60);
        m.bot = false; // so that it has no robot in its name
      };
      const w = SIM.create({ seed: c.seed, player: c.picks[0], map: c.map, skill: c.skill });
      Object.assign(w.mages[0].ai, { k: 1, build: { picks: c.picks + c.ult, up: 'rate' } });
      w.mages[0].name = 'You';
      while (w.t < c.from - 0.5) {
        window.film.step(w);
        w.ev.length = 0;
      }
      state.fresh();
      state.setMode('match');
      state.setWorld(w);
      state.setWait(-1e9); // no result screen in the film
      world.buildWorld();
      dom.show('hud');
      hud.hud(true);
      await document.fonts.ready;
    }, clip);
    const total = Math.round((clip.to - clip.from) * FPS),
      cdp = await page.context().newCDPSession(page),
      out = spawn('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'image2pipe', '-framerate', FPS, '-c:v', 'mjpeg', '-i', '-', '-c:v', 'libx264', '-preset', 'fast', '-crf', '14', '-pix_fmt', 'yuv420p', file]);
    out.stderr.pipe(process.stderr);
    const done = new Promise((yes, no) => out.on('close', code => (code ? no(Error(`ffmpeg ${code}`)) : yes())));
    const tick = () =>
      page.evaluate(() => {
        window.film.ms += 1000 / 60;
        window.film.frame();
      });
    for (let i = 0; i < 30; i++) await tick(); // the camera settles
    const start = await page.evaluate(() => window.film.ms);
    for (let i = 0; i < total; i++) {
      await tick();
      const { data } = await cdp.send('Page.captureScreenshot', { format: 'jpeg', quality: 94 });
      if (!out.stdin.write(Buffer.from(data, 'base64'))) await new Promise(r => out.stdin.once('drain', r));
    }
    out.stdin.end();
    await done;
    const beeps = await page.evaluate(() => window.film.beeps);
    return beeps.map(([ms, ...b]) => [(ms - start) / 1000, ...b]).filter(b => b[0] >= 0);
  } finally {
    await browser.close();
  }
}
