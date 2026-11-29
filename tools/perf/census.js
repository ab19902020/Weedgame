// What the frame is made of: every mesh drawn (visible, in the camera's frustum), grouped by what it is, with its draw
// calls and triangles; and the same for the sun's shadow casters. On foot at the start and at the Woodley race start.
//   xvfb-run -a node tools/perf/census.js --port 8080 [--out perf/census.json]
const fs = require('fs');
const { chromium } = require('playwright');
const arg = (k, d) => { const i = process.argv.indexOf('--' + k); return i < 0 ? d : process.argv[i + 1]; };
const PORT = arg('port', 8080), OUT = arg('out', 'perf/census.json');
(async () => {
  const b = await chromium.launch({ headless: false, env: { ...process.env, CHROMIUM_WEBGL_RENDERER: 'lavapipe' } });
  const ctx = await b.newContext({ viewport: { width: 640, height: 288 }, deviceScaleFactor: 1 });
  await ctx.addInitScript(() => { let a = 0x9e3779b9; Math.random = () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; });
  const p = await ctx.newPage();
  await p.goto(`http://localhost:${PORT}/index.html?backend=webgl&fixedres=1&quality=medium&qa=1&fixeddt=0.016667&time=13&weather=clear`);
  await p.waitForFunction(() => window.GC && GC.hud && GC.hud.menu, null, { timeout: 0, polling: 500 });
  await p.evaluate(() => { localStorage.clear(); document.querySelector('[data-go="play"]')?.click(); });
  await p.waitForFunction(() => window.GC && GC.frame > 30 && !GC._needGround, null, { timeout: 0, polling: 500 });
  for (let i = 0; i < 150; i++) { if (await p.evaluate(() => GC.tiles.pending.size === 0)) break; await new Promise(r => setTimeout(r, 1000)); }
  const census = () => p.evaluate(() => {
    const G = GC, T = G.THREE, cam = G.camera, fr = new T.Frustum(), pm = new T.Matrix4(), sph = new T.Sphere();
    cam.updateMatrixWorld(); pm.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse); fr.setFromProjectionMatrix(pm);
    const matName = m => { const M = G.tiles?.mats || {}; for (const k in M) if (M[k] === m) return 'tile.' + k; return null; };
    const label = o => { const mn = matName(o.material); if (mn) return mn; let n = o.userData?.k || o.name; for (let q = o.parent; !n && q && q !== G.scene; q = q.parent) n = q.userData?.k || q.name; return (n || '?') + ':' + (o.isInstancedMesh ? 'inst' : o.isSkinnedMesh ? 'skin' : o.isPoints ? 'pts' : 'mesh') + ':' + (o.material?.type || '').replace('NodeMaterial', ''); };
    const main = {}, shadow = {};
    let totD = 0, totT = 0, shD = 0, shT = 0;
    G.scene.traverse(o => {
      if (!(o.isMesh || o.isPoints || o.isLine)) return;
      for (let q = o; q; q = q.parent) if (!q.visible) return;
      const g = o.geometry; if (!g?.attributes?.position) return;
      const base = (g.index ? g.index.count : g.attributes.position.count) / 3, inst = o.isInstancedMesh ? o.count : g.isInstancedBufferGeometry ? (g.instanceCount ?? 1) : 1;
      const tris = Math.round(base * inst); if (!tris) return;
      let inView = true;
      if (o.frustumCulled !== false && !o.isInstancedMesh) { if (!g.boundingSphere) g.computeBoundingSphere(); sph.copy(g.boundingSphere).applyMatrix4(o.matrixWorld); inView = fr.intersectsSphere(sph); }
      const k = label(o);
      if (inView) { const e = main[k] ||= { d: 0, t: 0, n: 0 }; e.d++; e.t += tris; totD++; totT += tris; }
      if (o.castShadow) { const e = shadow[k] ||= { d: 0, t: 0 }; e.d++; e.t += tris; shD++; shT += tris; }
    });
    const top = o => Object.entries(o).sort((a, b) => b[1].t - a[1].t).slice(0, 25).map(([k, v]) => [k, v.d, v.t]);
    return { draws: totD, tris: totT, shadowDraws: shD, shadowTris: shT, info: G.perf?.lastInfo, main: top(main), shadow: top(shadow) };
  });
  const out = { foot: await census() };
  console.log('foot', JSON.stringify(out.foot));
  await p.evaluate(() => { const V = GC.racing.find('woodley'); GC.sitIn('cal-car'); GC.racing.placeCar(GC.brothers.vehicleOf(GC.brothers.me), V.X[V.start], V.Z[V.start], 0); GC._needGround = true; });
  for (let i = 0; i < 150; i++) { if (await p.evaluate(() => !GC._needGround && GC.tiles.pending.size === 0)) break; await new Promise(r => setTimeout(r, 1000)); }
  await p.evaluate(() => GC.racing.start(GC.racing.find('woodley')));
  const f0 = await p.evaluate(() => GC.frame); await p.waitForFunction(k => GC.frame >= k, f0 + 30, { timeout: 0, polling: 100 });
  out.race = await census(); console.log('race', JSON.stringify(out.race));
  fs.writeFileSync(OUT, JSON.stringify(out, null, 1)); await b.close();
})();
