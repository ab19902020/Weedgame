// The graphics lab (v1.0): A/B switches for the performance and image features, and a live frame breakdown you can
// read on the phone itself (Dev → Graphics → Lab).
//
// Switches (each also takes a query parameter, ?lab_<name>=0/1 or a value, for the automated runs):
//   iblSlice   sky reflections rebuilt a step a frame (on) or all in one frame (off), post.js createIBL
//   dynres     the resolution controller: 'fast' (about 1 s windows, small fixed steps) or 'classic' (v0.36's)
//   vao        contact AO: the foot of every wall, alleys and yards, under canopies (contactAO.js; applies at the
//              next shelter-raster rebuild)
//   upscaler   'gsr' (Snapdragon Game Super Resolution: one pass) or 'fsr1' (FSR 1: two passes) (reload)
//   cascades   the sun's shadow in two levels, sharp near you and a wider one behind it (reload)
//   thermal    the thermal governor: trims the render scale a little as the phone heats, before Android throttles it
// The breakdown: CPU time a frame by group (each system's update/draw timed only while the overlay is up), the GPU's
// own time where the device gives timestamp queries (?gputime=1), the render scale, the phone's thermal headroom
// (Android) and the sky-reflection step.

const KEY = 'greenCounty.lab';
export const LAB_DEFAULTS = { iblSlice: true, dynres: 'fast', vao: true, upscaler: 'gsr', cascades: true, thermal: true };
// which switches only take effect when the renderer is rebuilt (the game saves and restarts for them)
export const LAB_RELOAD = new Set(['upscaler', 'cascades']);

const parse = (v, def) => typeof def === 'boolean' ? !(v === '0' || v === 'false' || v === 'off') : String(v);
export function loadLab(Q = new URLSearchParams(globalThis.location?.search || ''), store = globalThis.localStorage) {
  let saved = {}; try { saved = JSON.parse(store?.getItem(KEY) || '{}') || {}; } catch { saved = {}; }
  const L = { ...LAB_DEFAULTS };
  for (const k in LAB_DEFAULTS) {
    if (k in saved && typeof saved[k] === typeof LAB_DEFAULTS[k]) L[k] = saved[k];
    const q = Q?.get?.('lab_' + k); if (q != null) L[k] = parse(q, LAB_DEFAULTS[k]);
  }
  return L;
}
export function saveLab(L, store = globalThis.localStorage) {
  const out = {}; for (const k in LAB_DEFAULTS) if (L[k] !== LAB_DEFAULTS[k]) out[k] = L[k];
  try { store?.setItem(KEY, JSON.stringify(out)); } catch { /* storage blocked */ }
}

// the systems' time, grouped for the bar (labels: the G property and its method)
export const GROUPS = [
  ['Traffic & people', /^(traffic|peds|people|humans|buses|trains|taxis|police|emergency|cashVans|carjack|transit|stations|wildlife|farms|neighbourhood|cones|gore|barks|breakables|vfire|fireFx|carDyn|tyreFx|vehicleRenderer|carLights|signals|signalRenderer|karting|racing|combat|story)\./, '#4ea1ff'],
  ['Player & camera', /^(brothers|controller|cockpit|haptics)\./, '#9b7bff'],
  ['World & sky', /^(world|tiles|nearTrees|skyBake|ibl|atmos|grass|droneSky|thermal|interiors|atms|landmarks|perf)\./, '#38c486'],
  ['HUD & sound', /^(hud|radio|calVoice|audio|save|phone)\./, '#f5b642'],
  ['Render (CPU)', /^post\.render$|^renderer\.render$/, '#ff6b6b'],
];
export function groupOf(label) { for (let i = 0; i < GROUPS.length; i++) if (GROUPS[i][1].test(label)) return i; return GROUPS.length; }

const METHODS = ['update', 'draw', 'updateCover', 'updateLights', 'updateNearLights', 'tick'];
const SKIP = new Set(['renderer', 'scene', 'camera', 'U', 'Q', 'budget', 'lab', 'raceBench']);

export class GfxLab {
  constructor(G) {
    this.G = G; this.L = G.lab || loadLab(G.Q);
    this.on = false; this.acc = new Float64Array(GROUPS.length + 1); this.frames = 0; this.cpu = 0; this.t0 = 0;
    this.shown = null; this.gpuMs = null; this.undo = [];
  }
  set(k, v) {
    const G = this.G; this.L[k] = v; saveLab(this.L);
    if (k === 'vao') G.atmos?.rebakeAO?.();
    if (LAB_RELOAD.has(k)) { G.hud?.toast?.('Restarting the renderer…', 2); try { G.save?.now?.(); } catch { } setTimeout(() => location.reload(), 300); }
  }
  // ---------------------------------------------------------------- the overlay
  toggle(on = !this.on) {
    this.on = on;
    if (on) this.instrument(); else { for (const u of this.undo.splice(0)) u(); }
    if (!this.el) {
      const d = this.el = document.createElement('div'); d.id = 'labOverlay';
      d.style.cssText = 'position:fixed;left:50%;top:44px;transform:translateX(-50%);z-index:60;pointer-events:none;font:600 11px/1.35 GCSans,system-ui,sans-serif;color:#eef3f7;background:rgba(10,14,20,.74);padding:6px 9px;border-radius:9px;min-width:280px;max-width:92vw;white-space:pre;letter-spacing:.01em';
      d.innerHTML = '<div class="l1"></div><div class="bar" style="display:flex;height:7px;border-radius:4px;overflow:hidden;margin:4px 0;background:#222a33"></div><div class="l2"></div><div class="l3" style="opacity:.8"></div>';
      document.body.append(d);
    }
    this.el.hidden = !on; this.frames = 0; this.acc.fill(0); this.cpu = 0; this.t0 = performance.now();
  }
  instrument() {
    const G = this.G, acc = this.acc, me = this;
    const wrap = (obj, name, label) => {
      const f = obj?.[name]; if (typeof f !== 'function' || f.__lab) return;
      const gi = groupOf(label);
      const w = function (...a) { const t = performance.now(); try { return f.apply(this, a); } finally { acc[gi] += performance.now() - t; } };
      w.__lab = true; obj[name] = w; this.undo.push(() => { if (obj[name] === w) obj[name] = f; });
    };
    for (const k of Object.keys(G)) {
      const o = G[k]; if (SKIP.has(k) || !o || typeof o !== 'object' || Array.isArray(o)) continue;
      for (const m of METHODS) if (typeof o[m] === 'function') wrap(o, m, k + '.' + m);
    }
    if (G.post) wrap(G.post, 'render', 'post.render'); else wrap(G.renderer, 'render', 'renderer.render');
    // the whole frame's CPU time: around the animation-frame callback
    const raf = window.requestAnimationFrame;
    const r = cb => raf.call(window, t => { const t0 = performance.now(); try { cb(t); } finally { me.cpu += performance.now() - t0; me.frames++; me.tick(); } });
    window.requestAnimationFrame = r; this.undo.push(() => { if (window.requestAnimationFrame === r) window.requestAnimationFrame = raf; });
  }
  // once a frame (from the rAF wrapper): GPU time where there are timestamps; the overlay's text twice a second
  tick() {
    const G = this.G, be = G.renderer?.backend;
    if (be?.trackTimestamp && !this._gpuBusy) {
      this._gpuBusy = true;
      G.renderer.resolveTimestampsAsync('render').then(v => { if (v > 0) this.gpuMs = this.gpuMs == null ? v : this.gpuMs * 0.8 + v * 0.2; this._gpuBusy = false; }, () => { this._gpuBusy = false; });
    }
    const now = performance.now(), span = now - this.t0;
    if (span < 500 || !this.frames) return;
    const n = this.frames, ms = span / n, groups = [...this.acc].map(v => v / n), cpu = this.cpu / n;
    const other = Math.max(0, cpu - groups.slice(0, GROUPS.length).reduce((a, b) => a + b, 0));
    this.shown = { fps: 1000 / ms, ms, cpu, gpu: this.gpuMs, groups: [...groups.slice(0, GROUPS.length), other] };
    this.frames = 0; this.acc.fill(0); this.cpu = 0; this.t0 = now;
    this.render();
  }
  render() {
    const s = this.shown, G = this.G, el = this.el; if (!s || !el) return;
    const names = [...GROUPS.map(g => g[0]), 'Other'], cols = [...GROUPS.map(g => g[2]), '#7d8790'];
    const total = Math.max(s.ms, s.cpu, 1);
    el.querySelector('.l1').textContent = `${s.fps.toFixed(0)} fps · ${s.ms.toFixed(1)} ms a frame · CPU ${s.cpu.toFixed(1)} ms · GPU ${s.gpu != null ? s.gpu.toFixed(1) + ' ms' : 'n/a (Lab → GPU timing)'}`;
    el.querySelector('.bar').innerHTML = s.groups.map((v, i) => `<i style="width:${(v / total * 100).toFixed(2)}%;background:${cols[i]}"></i>`).join('');
    el.querySelector('.l2').textContent = s.groups.map((v, i) => `${names[i]} ${v.toFixed(1)}`).join(' · ');
    const th = G.thermalGov, sc = G.post?.fsr ? G.post.scale : G.renderer.getPixelRatio();
    el.querySelector('.l3').textContent = `Scale ${sc.toFixed(2)} · ${G.post?.upscaler || 'no post'} · thermal ${th?.headroom != null ? (th.headroom * 100).toFixed(0) + '%' + (th.trim < 1 ? ' (trim ' + th.trim.toFixed(2) + ')' : '') : 'n/a'} · sky ${G.ibl?.stage || '–'}`;
  }
}

// ---------------------------------------------------------------- the thermal governor (Android)
// GCNative.thermalHeadroom() is Android's forecast (PowerManager.getThermalHeadroom, 10 s ahead): 0 is cool, 1.0 is
// where the phone starts throttling hard. Below 0.68 nothing changes; from there to 0.95 the top of the render scale
// eases down to 85%, and past it to 80%, so the GPU's clock never gets cut from under the game. It recovers slowly
// (a minute or so) as the phone cools. Read every 5 s (Android answers NaN to more than one call a second).
export function thermalTrim(h) {
  if (!(h >= 0)) return 1;
  // (v1.7.4: from 0.68, not 0.6: the heavy-scene governor, loadGov.js, sheds the crowd and the effects from 0.5 first)
  if (h < 0.68) return 1;
  if (h < 0.95) return 1 - (h - 0.68) / 0.27 * 0.15;
  return 0.8;
}
export class ThermalGov {
  // cool: null (no reading), true below 45% headroom, false from 60% (in between it keeps what it was); coolFor: s
  constructor(G, host = globalThis.GCNative) { this.G = G; this.host = host; this.headroom = null; this.trim = 1; this.t = 0; this.cool = null; this.coolFor = 0; }
  update(dt) {
    const h = this.host; if (!h?.thermalHeadroom) return;
    if (this.cool) this.coolFor += dt;
    if ((this.t -= dt) > 0) return; this.t = 5;
    let v = NaN; try { v = Number(h.thermalHeadroom()); } catch { }
    if (!(v >= 0)) return;
    this.headroom = v;
    if (v < 0.45) { if (this.cool !== true) this.coolFor = 0; this.cool = true; } else if (v >= 0.6) { this.cool = false; this.coolFor = 0; }
    const want = this.G.lab?.thermal === false ? 1 : thermalTrim(v);
    // down at once, back up a little each reading
    this.trim = want < this.trim ? want : Math.min(want, this.trim + 0.012);
  }
}
