// Version-against-version probe (any build of the game, no in-game bench needed): loads the game from a port with
// Math.random seeded and the simulation stepped 1/60 s a frame, then measures (1) Cal on foot at the start and (2)
// the perf flythrough (a car at 14 m/s down the A3290): per frame, draw calls, triangles and the main thread's time,
// the time in each system; the scene's object counts (visible, unculled); a screenshot of each.
//   xvfb-run -a node tools/perf/compare.js --port 8081 --out perf/v059 [--size 960x432]
const fs = require('fs'), path = require('path');
const { chromium } = require('playwright');
const arg = (k, d) => { const i = process.argv.indexOf('--' + k); return i < 0 ? d : process.argv[i + 1]; };
const PORT = arg('port', 8080), OUT = arg('out', 'perf/probe'), [W, H] = String(arg('size', '960x432')).split('x').map(Number), N = Number(arg('frames', 180));
(async () => {
  fs.mkdirSync(OUT, { recursive: true });
  const b = await chromium.launch({ headless: false, args: ['--enable-precise-memory-info'], env: { ...process.env, CHROMIUM_WEBGL_RENDERER: 'lavapipe' } });
  const ctx = await b.newContext({ viewport: { width: W, height: H }, deviceScaleFactor: 1 });
  await ctx.addInitScript(() => { let a = 0x9e3779b9; Math.random = () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; });
  const p = await ctx.newPage();
  p.on('pageerror', e => console.log('pageerror', e.message.slice(0, 200)));
  await p.goto(`http://localhost:${PORT}/index.html?backend=webgl&fixedres=1&quality=medium&qa=1&fixeddt=0.016667&time=13&weather=clear`);
  await p.waitForFunction(() => window.GC && GC.hud && GC.hud.menu, null, { timeout: 0, polling: 500 });
  await p.evaluate(() => { localStorage.clear(); document.querySelector('[data-go="play"]')?.click(); });
  await p.waitForFunction(() => window.GC && GC.frame > 30 && !GC._needGround, null, { timeout: 0, polling: 500 });
  for (let i = 0; i < 150; i++) { if (await p.evaluate(() => GC.tiles.pending.size === 0)) break; await new Promise(r => setTimeout(r, 1000)); }
  // wrap every system, and the frame callback
  await p.evaluate(() => {
    const G = GC, acc = window.__acc = {}, frames = window.__frames = [];
    const wrap = (o, m, label) => { const f = o[m]; if (typeof f !== 'function' || f.__w) return; const w = function (...a) { const t0 = performance.now(); try { return f.apply(this, a); } finally { acc[label] = (acc[label] || 0) + performance.now() - t0; } }; w.__w = 1; o[m] = w; };
    for (const k of Object.keys(G)) { const o = G[k]; if (!o || typeof o !== 'object' || ['THREE', 'U', 'Q', 'renderer', 'scene', 'camera'].includes(k)) continue; for (const m of ['update', 'draw', 'tick', 'updateCover', 'updateLights', 'updateNearLights', 'renderMirror']) if (typeof o[m] === 'function') wrap(o, m, k + '.' + m); }
    if (G.post) wrap(G.post, 'render', 'post.render');
    const raf = window.requestAnimationFrame; let last = 0;
    window.requestAnimationFrame = cb => raf.call(window, t => { const t0 = performance.now(); try { cb(t); } finally { const info = G.perf?.lastInfo || {}; frames.push({ ms: last ? t - last : 0, cpu: performance.now() - t0, calls: info.calls, tris: info.tris, sys: { ...acc } }); for (const k in acc) delete acc[k]; last = t; } });
  });
  const measure = async (name) => {
    await p.evaluate(() => { window.__frames.length = 0; });
    const f0 = await p.evaluate(() => GC.frame); await p.waitForFunction(k => GC.frame >= k, f0 + N, { timeout: 0, polling: 100 });
    const r = await p.evaluate(() => {
      const F = window.__frames.slice(2), n = F.length, avg = k => F.reduce((a, f) => a + (f[k] || 0), 0) / n, sys = {};
      for (const f of F) for (const k in f.sys) sys[k] = (sys[k] || 0) + f.sys[k];
      let objs = 0, vis = 0, unculled = 0, meshes = 0; GC.scene.traverse(o => { objs++; if (o.isMesh || o.isPoints || o.isLine) { meshes++; let v = true; for (let q = o; q; q = q.parent) if (!q.visible) { v = false; break; } if (v) { vis++; if (o.frustumCulled === false) unculled++; } } });
      const cpu = F.map(f => f.cpu).sort((a, b) => a - b);
      return { frames: n, cpuAvg: +avg('cpu').toFixed(2), cpuP95: +cpu[Math.floor(n * 0.95)].toFixed(2), calls: Math.round(avg('calls')), tris: Math.round(avg('tris')), objs, meshes, visibleMeshes: vis, visibleUnculled: unculled,
        geos: GC.renderer.info.memory?.geometries, texs: GC.renderer.info.memory?.textures, far: GC.camera.far, fog: GC.U.fogDensity?.value,
        systems: Object.entries(sys).map(([k, v]) => [k, +(v / n).toFixed(2)]).sort((a, b) => b[1] - a[1]).slice(0, 14) };
    });
    await p.screenshot({ path: path.join(OUT, name + '.png'), timeout: 600000 });
    console.log(name, JSON.stringify(r));
    return r;
  };
  const res = { foot: await measure('foot') };
  await p.evaluate(() => GC.perf.fly.start({ save: false }));
  const f0 = await p.evaluate(() => GC.frame); await p.waitForFunction(k => GC.frame >= k, f0 + 60, { timeout: 0, polling: 100 });
  res.drive = await measure('drive');
  fs.writeFileSync(path.join(OUT, 'probe.json'), JSON.stringify(res, null, 1));
  await b.close();
})();
