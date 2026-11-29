// Same-camera, same-frame screenshots for before/after comparisons (with the race benchmark's driver, src/raceBench.js):
//   <out>/race-speed.png   70 mph round Woodley Streets, 8 s after the lights, nitro lit at 6 s; the clock then stopped
//   <out>/race-slowed.png  the same spot and frame with the car at a standstill (the speed effects gone)
//   <out>/static.png       Cal on foot at the start, the world settled
// Math.random is seeded and the simulation steps 1/60 s a frame, so two runs of the same build give the same frames.
//   xvfb-run -a node tools/perf/shots.js <outdir> [--size 1280x576] [--query a=b] [--port 8080]
const fs = require('fs'), path = require('path');
const { chromium } = require('playwright');
const OUT = process.argv[2] || 'perf/shots', arg = (k, d) => { const i = process.argv.indexOf('--' + k); return i < 0 ? d : process.argv[i + 1]; };
const [W, H] = String(arg('size', '1280x576')).split('x').map(Number), Q = arg('query', ''), PORT = arg('port', 8080);
(async () => {
  fs.mkdirSync(OUT, { recursive: true });
  const b = await chromium.launch({ headless: false, env: { ...process.env, CHROMIUM_WEBGL_RENDERER: 'lavapipe' } });
  const ctx = await b.newContext({ viewport: { width: W, height: H }, deviceScaleFactor: 1 });
  await ctx.addInitScript(() => { let a = 0x9e3779b9; Math.random = () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; });
  const p = await ctx.newPage();
  p.on('pageerror', e => console.log('pageerror', e.message.slice(0, 300)));
  await p.goto(`http://localhost:${PORT}/index.html?backend=webgl&fixedres=1&quality=medium&qa=1&fixeddt=0.016667&time=13&weather=clear${Q ? '&' + Q : ''}`);
  await p.waitForFunction(() => window.GC && GC.hud && GC.hud.menu, null, { timeout: 0, polling: 500 });
  await p.evaluate(() => { localStorage.clear(); document.querySelector('[data-go="play"]')?.click(); });
  await p.waitForFunction(() => window.GC && GC.frame > 30 && !GC._needGround && GC.racing?.ready, null, { timeout: 0, polling: 500 });
  const frames = async n => { const f0 = await p.evaluate(() => GC.frame); await p.waitForFunction(k => GC.frame >= k, f0 + n, { timeout: 0, polling: 50 }); };
  const settle = async () => { for (let i = 0; i < 120; i++) { if (await p.evaluate(() => GC.tiles.pending.size === 0)) break; await new Promise(r => setTimeout(r, 1000)); } };
  await settle(); await frames(10);
  await p.screenshot({ path: path.join(OUT, 'static.png'), timeout: 600000 });
  await p.evaluate(() => GC.raceBench.run({ save: false, keep: true, freeze: true, passes: [{ name: 'shot', speed: 70 / 2.237, seconds: 8, nitroAt: 6 }] }));
  await settle(); await frames(6);
  await p.screenshot({ path: path.join(OUT, 'race-speed.png'), timeout: 600000 });
  await p.evaluate(() => GC.raceBench.slow()); await frames(6);
  await p.screenshot({ path: path.join(OUT, 'race-slowed.png'), timeout: 600000 });
  await p.evaluate(() => GC.raceBench.release());
  console.log('saved', OUT); await b.close();
})();
