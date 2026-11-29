// The loading screen: a progress bar and what is happening, from the first fetch until the world around you has
// streamed in and every shader the game will need has been built (app.js warmup), then it fades away. Nothing of
// the half-built world, or of the warm-up frame that draws every hidden effect once, shows through it.
//   loading.set(frac, text)   the bar only ever moves forwards
//   loading.done()            fade out (once)
const el = () => document.getElementById('boot');
let shown = 0, finished = false, t0 = performance.now();

function card(b) {
  if (b.classList.contains('lb')) return;
  b.classList.add('lb');
  b.innerHTML = '<div class="lbCard"><small>BERKSHIRE · ENGLAND</small><b>Green County</b><div class="lbBar"><i></i></div><span></span></div>';
}

export const loading = {
  set(frac, text) {
    const b = el(); if (!b || finished) return;
    card(b);
    shown = Math.max(shown, Math.min(1, frac));
    const bar = b.querySelector('.lbBar i'), line = b.querySelector('span');
    if (bar) bar.style.width = (shown * 100).toFixed(1) + '%';
    if (text && line) line.textContent = text;
  },
  done() {
    if (finished) return; finished = true;
    const b = el(); if (!b) return;
    this.seconds = (performance.now() - t0) / 1000;
    const bar = b.querySelector('.lbBar i'); if (bar) bar.style.width = '100%';
    b.classList.add('lbOut');
    setTimeout(() => { b.textContent = ''; b.className = ''; }, 500);
  },
  // the start menu pauses the world (nothing streams while it is open), so the loading screen steps aside for it
  // and comes back, with the streets and shaders still to load, once you choose to play
  hold(on) {
    const b = el(); if (!b || finished || this._held === on) return;
    this._held = on; b.classList.toggle('lbHold', on);
  },
  get active() { return !finished; },
};
