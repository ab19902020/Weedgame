// Loading (v0.91): a full loading screen again, between pressing Play and the first controllable frame, held until the
// whole start is in: the ground and the streets round you, Cal's own model and the street people's rigs, the cars,
// every shader built, and the frame rate settled (app.js decides; this draws it). The start menu covers it while
// it's open. Before v0.91 only a line of text showed and you watched the world, and Cal, pop in.
//   loading.set(frac, text)   progress 0..1 and what's being done
//   loading.done()            lift it (once): fades out, clears #boot (headless checks wait on that)
//   loading.hold(on)          hidden while the start menu is up
const el = () => document.getElementById('boot');
let finished = false, t0 = performance.now(), scr = null, shown = 0;
const TIPS = [
  'D-pad left switches your underglow on and off',
  'Open the weapon wheel and the world all but stops while you choose',
  'Customs garages: View car hides the menu, the triggers zoom',
  'Nitro fills faster tucked in behind another car',
  'Fly the drone high: the whole county is out there',
  'Shoot at the police and they come for you, seen or not',
  'R3 and L3 together: Dead Eye on foot, Focus behind the wheel',
];
function build() {
  if (scr || typeof document === 'undefined' || !document.body) return scr;
  if (!document.getElementById('gc-load-css')) {
    const st = document.createElement('style'); st.id = 'gc-load-css';
    // (v1.3.4) the project owner's loading artwork, whole (fitted inside the screen, the space round it its own blurred
    // copy); its "Loading..." is drawn in it, and the bar sits just under that (in the artwork's own pixels); what's
    // being done, how far, and a tip in the bottom corner
    st.textContent = `
#gcLoad{position:fixed;inset:0;z-index:100000;overflow:hidden;background:#05060a;color:#eef3f9;font-family:GCSans,system-ui,-apple-system,"Segoe UI",sans-serif;transition:opacity .6s ease;pointer-events:auto}
#gcLoad[hidden]{display:none}
#gcLoad .ld-blur{position:absolute;inset:-40px;background:url(menu/loading.webp) center/cover;filter:blur(22px) brightness(.55)}
#gcLoad .ld-box{position:absolute;left:0;top:0;width:100%;height:100%;background:url(menu/loading.webp) center/contain no-repeat}
#gcLoad .ld-bar{position:absolute;height:max(4px,.8%);border-radius:3px;background:rgba(255,255,255,.18);overflow:hidden;box-shadow:0 0 0 1px #0008}
#gcLoad .ld-bar i{display:block;height:100%;width:0;background:linear-gradient(90deg,#6fd61a,#a6ff4d);box-shadow:0 0 12px #8dff2c;transition:width .35s ease}
#gcLoad .ld-info{position:absolute;left:max(14px,env(safe-area-inset-left));bottom:max(12px,env(safe-area-inset-bottom));max-width:34vw;font-size:12px;text-shadow:0 1px 3px #000}
#gcLoad .ld-row{display:flex;gap:10px;align-items:baseline;font-weight:800;letter-spacing:.08em;text-transform:uppercase;opacity:.9}
#gcLoad .ld-row b{font-variant-numeric:tabular-nums;color:#a6ff4d}
#gcLoad .ld-tip{margin-top:4px;opacity:.75;min-height:1.3em}
#gcLoad .ld-tip::before{content:"TIP  ";font-weight:900;color:#a6ff4d;letter-spacing:.1em}
#gcLoad.out{opacity:0;pointer-events:none}`;
    document.head.appendChild(st);
  }
  scr = document.createElement('div'); scr.id = 'gcLoad'; scr.hidden = true;
  scr.innerHTML = '<div class="ld-blur"></div><div class="ld-box"></div><div class="ld-bar"><i></i></div><div class="ld-info"><div class="ld-row"><span class="ld-txt">Loading…</span><b class="ld-pc">0%</b></div><div class="ld-tip"></div></div>';
  document.body.appendChild(scr);
  // the bar under the artwork's "Loading..." (art 1672 x 941: x 723-983, y 898), wherever the fitted artwork lands
  const fit = () => {
    const W = innerWidth, H = innerHeight, k = Math.min(W / 1672, H / 941), x0 = (W - 1672 * k) / 2, y0 = (H - 941 * k) / 2;
    Object.assign(scr.querySelector('.ld-bar').style, { left: x0 + 723 * k + 'px', width: 260 * k + 'px', top: y0 + 898 * k + 'px' });
  };
  fit(); addEventListener('resize', fit); scr._fit = fit;
  scr._tipT = setInterval(() => { const t = scr.querySelector('.ld-tip'); if (t) t.textContent = TIPS[Math.floor(Math.random() * TIPS.length)]; }, 5000);
  scr.querySelector('.ld-tip').textContent = TIPS[Math.floor(Math.random() * TIPS.length)];
  return scr;
}

export const loading = {
  // (hidden until the game says the start menu has closed: it never covers the menu, so Play can always be pressed)
  _held: true,
  set(frac, text) {
    if (finished) return;
    const b = el(); if (b && text && b.textContent !== text) b.textContent = text;
    const s = build(); if (!s) return;
    // (the bar never goes backwards)
    shown = Math.max(shown, Math.min(1, frac || 0));
    if (text) { const t = s.querySelector('.ld-txt'); if (t.textContent !== text) t.textContent = text; }
    s.querySelector('.ld-bar i').style.width = (shown * 100).toFixed(1) + '%';
    s.querySelector('.ld-pc').textContent = Math.round(shown * 100) + '%';
    if (s.hidden && this._held === false) s.hidden = false;
  },
  done() {
    if (finished) return; finished = true;
    this.seconds = (performance.now() - t0) / 1000;
    const b = el(); if (b) b.textContent = '';
    if (scr) { scr.querySelector('.ld-bar i').style.width = '100%'; scr.querySelector('.ld-pc').textContent = '100%'; scr.classList.add('out'); clearInterval(scr._tipT); removeEventListener('resize', scr._fit); setTimeout(() => scr?.remove(), 700); }
  },
  // the start menu covers it while it's open
  hold(on) {
    if (finished || this._held === on) return; this._held = on;
    const b = el(); if (b) b.style.visibility = on ? 'hidden' : '';
    if (scr) scr.hidden = on;
    if (!on && scr && scr.hidden) scr.hidden = false;
  },
  get active() { return !finished; },
};
