// Loading: as before v0.60, a line of text over the start (what's being loaded) until the ground under you is in, and
// then the world itself as it streams in; no full-screen loading screen (asked for in v0.61: it was in the way). The
// shaders still build in the background after that (app.js warmup), asynchronously, without holding a frame.
//   loading.set(frac, text)   the line's text (frac kept for callers; nothing draws a bar)
//   loading.done()            clear it (once)
const el = () => document.getElementById('boot');
let finished = false, t0 = performance.now();

export const loading = {
  set(frac, text) { const b = el(); if (!b || finished || !text) return; if (b.textContent !== text) b.textContent = text; },
  done() {
    if (finished) return; finished = true;
    this.seconds = (performance.now() - t0) / 1000;
    const b = el(); if (b) b.textContent = '';
  },
  // the start menu covers the text while it's open
  hold(on) { const b = el(); if (!b || finished || this._held === on) return; this._held = on; b.style.visibility = on ? 'hidden' : ''; },
  get active() { return !finished; },
};
