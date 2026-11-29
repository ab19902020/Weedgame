// The race benchmark: the same race, driven down the same line, at the same speeds, frame for frame, every time.
// Dev → Race benchmark (or ?bench=race, or GC.raceBench.run() from a test harness).
//
// Three passes round the Woodley Streets circuit, each a real race (the rivals, the gates, the driving line, the race
// HUD, the speed effects all running), your car carried down the racing line at a set speed:
//   parked   standing on the grid after the lights, the race going on round you
//   cruise   30 mph
//   race     70 mph (the speed lines come in from 58), with a burst of nitro in the middle (the nitro edge and flames)
// The car moves a fixed distance each frame (speed x 1/60 s), so every frame carries the work of one frame of the
// race at 60 fps however fast or slow this device draws it, and two runs on the same device can be compared.
//
// Each frame it records: the frame's wall time (from one animation frame to the next) and the main thread's time
// inside it; the time in every system (each `update`, `draw` and `render` on GC, wrapped while the bench runs); the
// renderer's draw calls and triangles, geometries and textures held; shader programs or GPU pipelines built that
// frame; bytes sent to the GPU (buffers and textures); tiles arriving from the worker and the time spent building
// them; the JS heap (a drop means a garbage collection). On WebGPU with ?gputime=1 it also reads the GPU's own time
// for each render pass from timestamp queries.
// The log (JSON) is saved like the flythrough's (GCNative.savePerf on the phone, a download in a browser) and kept
// on GC.raceBench.last. Numbers from a software renderer (SwiftShader, llvmpipe, lavapipe) say nothing about a
// phone's GPU; the log names the renderer it ran on.

const PASSES = [
  { name: 'parked', speed: 0, seconds: 10 },
  { name: 'cruise30', speed: 30 / 2.237, seconds: 30 },
  { name: 'race70', speed: 70 / 2.237, seconds: 30, nitroAt: 12 },
];
const METHODS = ['update', 'draw', 'render', 'tick', 'updateCover', 'updateLights', 'updateNearLights', 'poll'];
const SKIP = new Set(['THREE', 'U', 'Q', 'renderer', 'scene', 'camera', 'raceBench', 'budget', 'world0', 'net', 'manifest', 'device']);

function pct(sorted, p) { return sorted.length ? sorted[Math.min(sorted.length - 1, Math.floor(sorted.length * p))] : 0; }
function mean(a) { return a.length ? a.reduce((x, y) => x + y, 0) / a.length : 0; }
const r1 = x => Math.round(x * 10) / 10, r2 = x => Math.round(x * 100) / 100;

export class RaceBench {
  constructor(G) { this.G = G; this.driving = false; this.running = false; this.last = null; }
  // ------------------------------------------------------------------ instrumentation (only while the bench runs)
  instrument() {
    const G = this.G, undo = [], acc = this.acc = Object.create(null);
    const wrap = (obj, name, label) => {
      const f = obj[name]; if (typeof f !== 'function' || f.__bench) return;
      const w = function (...a) { const t0 = performance.now(); try { return f.apply(this, a); } finally { acc[label] = (acc[label] || 0) + performance.now() - t0; } };
      w.__bench = true; obj[name] = w; undo.push(() => { obj[name] = f; });
    };
    for (const k of Object.keys(G)) {
      const o = G[k]; if (SKIP.has(k) || !o || typeof o !== 'object' || Array.isArray(o)) continue;
      for (const m of METHODS) if (typeof o[m] === 'function') wrap(o, m, `${k}.${m}`);
    }
    if (G.post) wrap(G.post, 'render', 'post.render');
    wrap(G.renderer, 'render', 'renderer.render');
    if (G.brothers) { wrap(G.brothers, 'followCam', 'brothers.followCam'); wrap(G.brothers, 'cameraFx', 'brothers.cameraFx'); }
    if (G.racing?.fx) { wrap(G.racing.fx, 'update', 'racing.fx.update'); wrap(G.racing.fx, 'lines', 'racing.fx.lines'); }
    if (G.racing?.hud) wrap(G.racing.hud, 'update', 'racing.hud.update');
    // (inside the HUD: the minimap each frame, and its cached map redrawn when you've moved or zoomed far enough)
    if (G.hud) { wrap(G.hud, 'drawMini', 'hud.drawMini'); if (G.hud.atlas) { wrap(G.hud.atlas, 'minimap', 'hud.minimap'); wrap(G.hud.atlas, 'miniCache', 'hud.miniCache'); } }
    if (G.cockpit) wrap(G.cockpit, 'renderMirror', 'cockpit.renderMirror');
    // tiles arriving from the worker (outside the frame callback: the main thread is still blocked while they're built)
    const T = G.tiles, ev = this.ev = { tiles: 0, tileMs: 0, compiles: 0, compileMs: 0, upload: 0, uploadMs: 0 };
    if (T && typeof T.onResult === 'function') {
      const f = T.onResult; T.onResult = function (...a) { const t0 = performance.now(); try { return f.apply(this, a); } finally { ev.tiles++; ev.tileMs += performance.now() - t0; } };
      undo.push(() => { T.onResult = f; });
    }
    // shader programs / pipelines built, and bytes sent to the GPU
    const be = G.renderer.backend, gl = be?.gl, dev = be?.device;
    const hook = (o, name, fn) => { const f = o?.[name]; if (typeof f !== 'function') return; o[name] = function (...a) { const t0 = performance.now(); const r = f.apply(this, a); fn(a, performance.now() - t0); return r; }; undo.push(() => { o[name] = f; }); };
    const bytes = d => d == null ? 0 : typeof d === 'number' ? d : d.byteLength || 0;
    // what the uploads were, by kind and size: how many, how many MB, how long the call held the main thread
    const note = (k, b, ms) => { const e = this.ups[k] ||= { n: 0, mb: 0, ms: 0 }; e.n++; e.mb += b / 1048576; e.ms += ms; ev.uploadMs += ms; };
    this.ups = {};
    if (gl) {
      hook(gl, 'linkProgram', (a, ms) => { ev.compiles++; ev.compileMs += ms; });
      hook(gl, 'compileShader', (a, ms) => { ev.compileMs += ms; });
      hook(gl, 'bufferData', (a, ms) => { const b = bytes(a[1]); ev.upload += b; note(b >= 262144 ? 'buffer >=256 KB' : 'buffer', b, ms); });
      hook(gl, 'bufferSubData', (a, ms) => { const b = bytes(a[2]); ev.upload += b; note(b >= 262144 ? 'buffer >=256 KB' : 'buffer', b, ms); });
      for (const n of ['texImage2D', 'texSubImage2D', 'texImage3D', 'texSubImage3D', 'compressedTexImage2D', 'compressedTexSubImage2D']) hook(gl, n, (a, ms) => {
        const d = a[a.length - 1], b = d && d.byteLength ? d.byteLength : (d && d.width ? d.width * d.height * 4 : 0); ev.upload += b;
        // (keyed by size: the level-0 upload of each texture, its mip levels in with it)
        const w = d && d.width ? d.width : typeof a[3] === 'number' && typeof a[4] === 'number' && n === 'texImage2D' ? a[3] : typeof a[4] === 'number' ? a[4] : 0;
        const h = d && d.height ? d.height : typeof a[4] === 'number' && n === 'texImage2D' ? a[4] : typeof a[5] === 'number' ? a[5] : 0;
        note(a[1] ? 'texture mips' : `texture ${w}x${h}`, b, ms);
      });
      hook(gl, 'generateMipmap', (a, ms) => note('generateMipmap', 0, ms));
    }
    if (dev) {
      for (const n of ['createRenderPipeline', 'createComputePipeline', 'createRenderPipelineAsync', 'createComputePipelineAsync']) hook(dev, n, (a, ms) => { ev.compiles++; ev.compileMs += ms; });
      hook(dev, 'createShaderModule', (a, ms) => { ev.compileMs += ms; });
      hook(dev.queue, 'writeBuffer', a => { ev.upload += a[4] != null ? a[4] : bytes(a[2]); });
      hook(dev.queue, 'writeTexture', a => { ev.upload += bytes(a[1]); });
      hook(dev.queue, 'copyExternalImageToTexture', a => { const s = a[2]; ev.upload += s ? (s.width || s[0] || 0) * (s.height || s[1] || 0) * 4 : 0; });
    }
    // (each render pass's name, from what it draws into: the scene pass, bloom, the shadow map, the mirror...; the GPU
    // timings are keyed by the render context's id)
    const names = this.passNames = {};
    if (be && typeof be.beginRender === 'function') {
      const f = be.beginRender;
      be.beginRender = function (rc) {
        if (rc && names[rc.id] == null) { const t = rc.renderTarget; names[rc.id] = t ? (t.texture?.name || t.name || (t.isRenderTarget ? 'target ' + (t.width | 0) + 'x' + (t.height | 0) : 'target')) : 'screen'; }
        return f.apply(this, arguments);
      };
      undo.push(() => { be.beginRender = f; });
    }
    // the main thread's time in each animation frame
    const raf = window.requestAnimationFrame, me = this;
    window.requestAnimationFrame = cb => raf.call(window, t => { const t0 = performance.now(); try { cb(t); } finally { me.cbMs = performance.now() - t0; me.onFrame(t); } });
    undo.push(() => { window.requestAnimationFrame = raf; });
    this.undo = () => { for (const u of undo.reverse()) u(); };
  }
  // ------------------------------------------------------------------ driving: the car down the racing line
  // (called from app.js instead of Cal's own update while a pass is on)
  drive(dt) {
    const G = this.G, P = this.pass, R = G.racing.race; if (!P || !R) return;
    const V = R.V, car = R.me.v, B = G.brothers, me = B.me;
    // (dt: 1/60 s with ?fixeddt=0.016667, as the harness runs it; real time on a phone)
    const step = dt;
    if (R.state === 'racing') { this.s += P.speed * step; this.rt += step; }
    const L = this.line; let i = this.li;
    while (i + 1 < L.cum.length && L.cum[i + 1] < this.s) i++;
    if (this.s >= L.total) { this.s -= L.total; i = 0; }
    this.li = i;
    const j = Math.min(L.n - 1, i + 1), seg = (L.cum[j] - L.cum[i]) || 1, f = Math.min(1, Math.max(0, (this.s - L.cum[i]) / seg));
    const x = V.X[L.ix[i]] + (V.X[L.ix[j]] - V.X[L.ix[i]]) * f, z = V.Z[L.ix[i]] + (V.Z[L.ix[j]] - V.Z[L.ix[i]]) * f;
    let k = i; while (k + 1 < L.n && L.cum[k] < this.s + 8) k++;
    const hd = Math.atan2(V.Z[L.ix[k]] - z, V.X[L.ix[k]] - x);
    const gy = G.tiles.ground(x, z, (car.y || 0) + 1);
    car.x = x; car.z = z; if (gy != null) car.y = gy;
    if (P.speed > 0 || car.heading == null) car.heading = hd;
    car.sp = car.v = R.state === 'racing' ? P.speed : 0; car.spin = ((car.spin || 0) + car.sp * step / (car.def?.wr || 0.33)) % (Math.PI * 2);
    me.x = x; me.z = z; me.y = car.y; me.heading = car.heading; B.speedNow = car.sp;
    const vel = car.sp;
    B.followCam(dt, x, car.y + 1.5, z, 7.2 * (1 + Math.min(0.18, vel / 260)), car.heading, 1.6 + Math.min(1.2, vel / 30), 0.22);
    B.cameraFx?.(dt, vel, 0);
    if (P.nitroAt != null && !this.nitroDone && this.rt >= P.nitroAt) { this.nitroDone = true; G.input.pressed.add('nitro'); }
  }
  // the racing line from the start, as cumulative distances (once per race)
  lineOf(V) {
    const ix = [], cum = [0], n = V.n;
    for (let q = 0; q < n; q++) ix.push(((V.start || 0) + q) % n);
    for (let q = 1; q < n; q++) cum.push(cum[q - 1] + Math.hypot(V.X[ix[q]] - V.X[ix[q - 1]], V.Z[ix[q]] - V.Z[ix[q - 1]]));
    return { ix, cum, n, total: cum[n - 1] };
  }
  // ------------------------------------------------------------------ per frame (from the animation frame wrapper)
  onFrame(t) {
    const G = this.G;
    const dt = this.lastT ? t - this.lastT : 0; this.lastT = t;
    if (!this.pass || !G.racing.race) return;
    const R = G.racing.race;
    if (R.state !== 'racing') { this.reset(true); return; }   // (the countdown: not counted)
    // (GPU time from timestamp queries, a frame or two behind: the whole frame, and each render pass by its context)
    const be = G.renderer.backend;
    if (be?.trackTimestamp && !this._gpuBusy) {
      this._gpuBusy = true;
      G.renderer.resolveTimestampsAsync('render').then(v => {
        this.gpuMs = v; this._gpuBusy = false;
        const ts = be.timestampQueryPool?.render?.timestamps;
        if (ts && this.pass) { const pp = this.gpuPass ||= {}; for (const [uid, d] of ts) { const id = String(uid).replace(/:f\d+$/, ''); const e = pp[id] ||= { n: 0, ms: 0 }; e.n++; e.ms += d; } }
      }, () => { this._gpuBusy = false; });
    }
    const info = G.perf?.lastInfo || { calls: 0, tris: 0 }, mem = G.renderer.info.memory || {};
    const heap = performance.memory ? performance.memory.usedJSHeapSize / 1048576 : null;
    const sys = {}; for (const k in this.acc) { sys[k] = r2(this.acc[k]); }
    this.frames.push({ ms: r2(dt), cpu: r2(this.cbMs || 0), gpu: this.gpuMs != null ? r2(this.gpuMs) : null, calls: info.calls, tris: info.tris, geos: mem.geometries || 0, texs: mem.textures || 0,
      compiles: this.ev.compiles, compileMs: r2(this.ev.compileMs), upload: Math.round(this.ev.upload / 1024), uploadMs: r2(this.ev.uploadMs), tiles: this.ev.tiles, tileMs: r2(this.ev.tileMs),
      heap: heap == null ? null : r1(heap), sys, x: Math.round(R.me.v.x), z: Math.round(R.me.v.z), mph: Math.round((R.me.v.sp || 0) * 2.237), boost: r2(R.me.v.boost || 0) });
    this.reset();
  }
  // after a kept pass: the car stopped where it is (speed 0, the speed effects off) or the race ended
  slow() { if (this.pass) this.pass = { ...this.pass, speed: 0 }; const R = this.G.racing.race; if (R) R.me.v.sp = R.me.v.v = 0; }
  release() { this.driving = false; this.pass = null; this.kept = false; this.G.Q.delete('fixeddt'); if (this.G.racing.race) this.G.racing.end('bench'); }
  reset(pass = false) { for (const k in this.acc) delete this.acc[k]; Object.assign(this.ev, { tiles: 0, tileMs: 0, compiles: 0, compileMs: 0, upload: 0, uploadMs: 0 }); if (pass) this.ups = {}; }
  // ------------------------------------------------------------------ the run
  async run(opts = {}) {
    const G = this.G; if (this.running) return null;
    const wait = (cond, ms = 120000) => new Promise((res, rej) => { const t0 = performance.now(); const tick = () => { if (cond()) res(); else if (performance.now() - t0 > ms) rej(new Error('bench: timed out')); else setTimeout(tick, 50); }; tick(); });
    await wait(() => G.racing.ready && !G._needGround);
    const V = (opts.venue && G.racing.find(opts.venue)) || G.racing.find('woodley') || G.racing.venues[0];
    const B = G.brothers, me = B.me;
    let car = B.vehicleOf(me);
    if (!car) {   // (on foot: into Cal's own car)
      const v = G.traffic.byId.get(opts.car || 'cal-car'); if (!v) return null;
      me.vehicle = v.id; Object.assign(v, { parked: false, player: true, free: true, hidden: false, occupied: null, sp: 0 });
      car = B.vehicleOf(me);
    }
    if (!car) return null;
    this.running = true; this.kept = false; if (opts.save !== false) G.hud?.toast?.(`Race benchmark · ${V.name} · three passes`, 4);
    const saveNow = G.save.now; G.save.now = () => false;
    B.cam.car = 0;
    this.instrument();
    const passes = [];
    try {
      for (const P of opts.passes || PASSES) {
        if (G.racing.race) G.racing.end('bench');
        // to the start, the ground under it streamed in
        G.racing.placeCar(car, V.X[V.start], V.Z[V.start], Math.atan2(V.Z[(V.start + 1) % V.n] - V.Z[V.start], V.X[(V.start + 1) % V.n] - V.X[V.start]));
        G._needGround = true; await wait(() => !G._needGround && G.tiles.pending.size === 0, 180000);
        G.racing.start(V); if (!G.racing.race) throw new Error('bench: the race did not start');
        this.line = this.lineOf(V); this.s = 0; this.li = 0; this.rt = 0; this.nitroDone = false; this.frames = []; this.reset(true); this.gpuPass = null;
        this.pass = P; this.driving = true;
        await wait(() => this.rt >= P.seconds, 30 * 60000);
        // (opts.keep: the last pass's race left running where it got to; opts.freeze stops the clock there too, so a
        // harness can photograph the very same frame before and after a change: tools/perf/shots.js)
        if (opts.keep && P === (opts.passes || PASSES).at(-1)) { if (opts.freeze) G.Q.set('fixeddt', '0.000001'); passes.push(this.summarise(P, this.frames)); this.kept = true; break; }
        this.driving = false; this.pass = null;
        const sum = this.summarise(P, this.frames);
        if (this.gpuPass) sum.gpuPassesMs = Object.entries(this.gpuPass).map(([id, e]) => { const [, call, ctx] = id.split(':'); return [(this.passNames?.[ctx] || 'context ' + ctx) + ' #' + call, r2(e.ms / e.n)]; }).sort((a, b) => b[1] - a[1]).slice(0, 16);
        passes.push(sum);
      }
    } finally {
      if (!this.kept) { this.driving = false; this.pass = null; if (G.racing.race) G.racing.end('bench'); }
      this.undo?.(); G.save.now = saveNow; this.running = false;
    }
    const log = { kind: 'race-bench', version: G.version, savedAt: new Date().toISOString(), ...(G.perf?.device?.() || {}), venue: V.id, passes,
      note: 'Frame time is wall time between animation frames; cpu is the main thread inside the frame callback. Each frame moves the car 1/60 s of the race. Software renderers (SwiftShader, llvmpipe, lavapipe) say nothing about phone GPU cost.' };
    this.last = log;
    // (kept for Dev → Quick across a restart: the figures only, not the per-frame detail)
    try { localStorage.setItem('greenCounty.lastBench', JSON.stringify({ ...log, userAgent: undefined, budget: undefined, passes: passes.map(q => ({ ...q, spikes: undefined, systemsMs: q.systemsMs.slice(0, 8) })) })); } catch { }
    if (opts.save !== false && G.perf?.save) log.file = G.perf.save(log, 'race-bench');
    const p = passes.find(q => q.name === 'race70') || passes[passes.length - 1];
    G.hud?.toast?.(`Race benchmark done · 70 mph: ${p.frameMs.avg} ms avg · 1% low ${p.fps.low1} fps · worst ${p.frameMs.worst} ms`, 8);
    return log;
  }
  // ------------------------------------------------------------------ the numbers for one pass
  summarise(P, F) {
    const ms = F.map(f => f.ms).filter(x => x > 0), sorted = [...ms].sort((a, b) => a - b), cpu = F.map(f => f.cpu).sort((a, b) => a - b);
    const worst1 = sorted.slice(Math.floor(sorted.length * 0.99)), med = pct(sorted, 0.5);
    const sys = {}; for (const f of F) for (const k in f.sys) sys[k] = (sys[k] || 0) + f.sys[k];
    const sysAvg = Object.entries(sys).map(([k, v]) => [k, r2(v / Math.max(1, F.length))]).sort((a, b) => b[1] - a[1]);
    const n = Math.max(1, F.length), sum = k => F.reduce((a, f) => a + (f[k] || 0), 0);
    // the long frames (over twice the median), and what was going on in each
    const spikes = F.map((f, i) => ({ i, ...f })).filter(f => f.ms > med * 2 && f.ms > 20).sort((a, b) => b.ms - a.ms).slice(0, 12).map(f => ({
      frame: f.i, ms: f.ms, cpu: f.cpu, compiles: f.compiles, compileMs: f.compileMs, uploadKB: f.upload, uploadMs: f.uploadMs, tiles: f.tiles, tileMs: f.tileMs,
      heapDropMB: f.i > 0 && F[f.i - 1].heap != null && f.heap != null ? r1(Math.max(0, F[f.i - 1].heap - f.heap)) : null,
      top: Object.entries(f.sys).sort((a, b) => b[1] - a[1]).slice(0, 4) }));
    let gcs = 0; for (let i = 1; i < F.length; i++) if (F[i].heap != null && F[i - 1].heap != null && F[i - 1].heap - F[i].heap > 2) gcs++;
    return {
      name: P.name, mph: Math.round(P.speed * 2.237), frames: F.length,
      frameMs: { avg: r1(mean(ms)), p50: r1(med), p95: r1(pct(sorted, 0.95)), p99: r1(pct(sorted, 0.99)), worst: r1(sorted[sorted.length - 1] || 0) },
      fps: { avg: r1(1000 / Math.max(1e-3, mean(ms))), low1: r1(1000 / Math.max(1e-3, mean(worst1))) },
      cpuMs: { avg: r1(mean(cpu)), p95: r1(pct(cpu, 0.95)), worst: r1(cpu[cpu.length - 1] || 0) },
      gpuMs: F.some(f => f.gpu != null) ? { avg: r1(mean(F.filter(f => f.gpu != null).map(f => f.gpu))) } : null,
      drawCalls: { avg: Math.round(sum('calls') / n), max: Math.max(...F.map(f => f.calls)) }, triangles: { avg: Math.round(sum('tris') / n), max: Math.max(...F.map(f => f.tris)) },
      geometries: F.length ? F[F.length - 1].geos : 0, textures: F.length ? F[F.length - 1].texs : 0,
      compiles: sum('compiles'), compileMs: r1(sum('compileMs')), uploadMB: r1(sum('upload') / 1024), uploadMs: r1(sum('uploadMs')),
      uploadsBy: Object.entries(this.ups || {}).map(([k, e]) => [k, e.n, r1(e.mb), r1(e.ms)]).sort((a, b) => b[2] - a[2] || b[3] - a[3]).slice(0, 10), tilesBuilt: sum('tiles'), tileMs: r1(sum('tileMs')), gcDrops: gcs,
      systemsMs: sysAvg.slice(0, 24), spikes,
    };
  }
}
