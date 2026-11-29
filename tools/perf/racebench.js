// The race benchmark from the command line (the in-game one, src/raceBench.js, driven by Playwright): loads the game,
// runs the three passes (parked, 30 mph, 70 mph with nitro) round Woodley Streets with the simulation stepped 1/60 s a
// frame, saves the log and prints the summary. Optionally records a Chrome trace for garbage collection and the page's
// own painting (the overlays drawn over the game).
//   xvfb-run -a node tools/perf/racebench.js --out perf/before.json [--port 8080] [--size 640x288] [--dpr 1] [--trace] [--query a=b&c=d] [--quality medium] [--scale 0.5 | --quick]
// The GPU here is software (lavapipe): frame times are dominated by it and say nothing about a phone. The main-thread
// times (cpu, per system), draw calls, triangles, compiles, uploads and garbage collection are what to compare.
const fs = require('fs'), path = require('path');
const { chromium } = require('playwright');
const arg = (k, d) => { const i = process.argv.indexOf('--' + k); return i < 0 ? d : (process.argv[i + 1] && !process.argv[i + 1].startsWith('--') ? process.argv[i + 1] : true); };
const OUT = arg('out', 'perf/race-bench.json'), [W, H] = String(arg('size', '640x288')).split('x').map(Number), DPR = Number(arg('dpr', 1));
const Q = arg('query', ''), QUALITY = arg('quality', 'medium'), TRACE = arg('trace', false), PORT = arg('port', 8080);
(async () => {
  const b = await chromium.launch({ headless: false, args: ['--enable-precise-memory-info'], env: { ...process.env, CHROMIUM_WEBGL_RENDERER: 'lavapipe' } });
  const p = await (await b.newContext({ viewport: { width: W, height: H }, deviceScaleFactor: DPR })).newPage();
  const seen = new Set(); p.on('pageerror', e => { if (!seen.has(e.message)) { seen.add(e.message); console.log('pageerror', e.message.slice(0, 300)); } });
  await p.goto(`http://localhost:${PORT}/index.html?backend=webgl&fixedres=1&quality=${QUALITY}&qa=1&fixeddt=0.016667&time=13&weather=clear${Q ? '&' + Q : ''}`);
  await p.waitForFunction(() => window.GC && GC.hud && GC.hud.menu, null, { timeout: 0, polling: 500 });
  await p.evaluate(() => { localStorage.clear(); document.querySelector('[data-go="play"]')?.click(); });
  // (how long from Play until the loading screen lifts: the streets streamed in and the shaders built)
  const tPlay = Date.now();
  await p.waitForFunction(() => window.GC && GC.loading && !GC.loading.active, null, { timeout: 0, polling: 250 });
  const loadSec = Math.round((Date.now() - tPlay) / 100) / 10;
  console.log(`loading screen up ${loadSec} s after Play`);
  await p.waitForFunction(() => window.GC && GC.frame > 30 && !GC._needGround && GC.racing?.ready, null, { timeout: 0, polling: 500 });
  if (TRACE) await b.startTracing(p, { path: OUT.replace(/\.json$/, '') + '.trace.json', categories: ['devtools.timeline', 'v8', 'disabled-by-default-v8.gc', 'blink', 'cc', 'gpu'] });
  const t0 = Date.now();
  // (--quick: a short smoke run; --scale k: the three passes k times as long, nitro at the same share of the way)
  const k = Number(arg('scale', 1));
  const quick = arg('quick', false) ? [{ name: 'parked', speed: 0, seconds: 2 }, { name: 'race70', speed: 70 / 2.237, seconds: 5, nitroAt: 2 }]
    : k !== 1 ? [{ name: 'parked', speed: 0, seconds: 10 * k }, { name: 'cruise30', speed: 30 / 2.237, seconds: 30 * k }, { name: 'race70', speed: 70 / 2.237, seconds: 30 * k, nitroAt: 12 * k }] : undefined;
  const log = await p.evaluate(passes => GC.raceBench.run({ save: false, passes }), quick);
  if (TRACE) await b.stopTracing();
  log.harness = { loadSec, size: [W, H], dpr: DPR, quality: QUALITY, query: Q, seconds: Math.round((Date.now() - t0) / 1000), renderer: 'software (lavapipe via ANGLE, WebGL2 backend) in a container: GPU-side numbers are not a phone\'s' };
  fs.mkdirSync(path.dirname(OUT), { recursive: true }); fs.writeFileSync(OUT, JSON.stringify(log, null, 1));
  if (TRACE) log.trace = traceSummary(OUT.replace(/\.json$/, '') + '.trace.json');
  if (TRACE) fs.writeFileSync(OUT, JSON.stringify(log, null, 1));
  for (const P of log.passes) {
    console.log(`\n== ${P.name} (${P.mph} mph, ${P.frames} frames)  frame ms avg ${P.frameMs.avg} p95 ${P.frameMs.p95} worst ${P.frameMs.worst} · cpu ms avg ${P.cpuMs.avg} p95 ${P.cpuMs.p95} worst ${P.cpuMs.worst}`);
    console.log(`   draws ${P.drawCalls.avg} (max ${P.drawCalls.max}) · tris ${P.triangles.avg} (max ${P.triangles.max}) · geos ${P.geometries} · texs ${P.textures} · compiles ${P.compiles} (${P.compileMs} ms) · upload ${P.uploadMB} MB · tiles ${P.tilesBuilt} (${P.tileMs} ms) · GC drops ${P.gcDrops}`);
    console.log(`   uploads ${P.uploadMs} ms in all: ` + (P.uploadsBy || []).map(([k, n, mb, ms]) => `${k} ×${n} ${mb} MB ${ms} ms`).join(' · '));
    console.log('   systems (ms/frame): ' + P.systemsMs.slice(0, 14).map(([k, v]) => `${k} ${v}`).join(' · '));
    console.log('   spikes: ' + P.spikes.slice(0, 5).map(s => `${s.ms}ms[cpu ${s.cpu}, comp ${s.compiles}, up ${s.uploadKB}KB/${s.uploadMs}ms, tiles ${s.tiles}/${s.tileMs}ms, gc ${s.heapDropMB}, top ${s.top.slice(0, 2).map(t => t.join(' ')).join(', ')}]`).join(' | '));
  }
  if (log.trace) console.log('\ntrace (ms over the whole run):', JSON.stringify(log.trace));
  console.log('\nsaved', OUT);
  await b.close();
})();
// garbage collection and the renderer process's own work (style, layout, paint, compositing: the HTML overlays), from the trace
function traceSummary(file) {
  // (a long run's trace can pass what one string can hold: then it's left for a trace viewer)
  const size = fs.statSync(file).size;
  if (size > 400e6) return { skipped: `trace ${Math.round(size / 1e6)} MB: too big to summarise here` };
  const J = JSON.parse(fs.readFileSync(file, 'utf8')), ev = J.traceEvents || J, sum = {};
  const pick = /^(MinorGC|MajorGC|V8\.GC_SCAVENGER|V8\.GC_MARK_COMPACTOR|V8\.GCScavenger|V8\.GCFinalizeMC|Paint|PaintImage|CompositeLayers|UpdateLayerTree|Layout|RecalculateStyles|UpdateLayoutTree|PrePaint|Commit|RasterTask|GPUTask|FunctionCall|EvaluateScript|GCEvent)$/;
  for (const e of ev) if (e.ph === 'X' && pick.test(e.name)) sum[e.name] = (sum[e.name] || 0) + (e.dur || 0) / 1000;
  for (const k in sum) sum[k] = Math.round(sum[k]);
  return sum;
}
