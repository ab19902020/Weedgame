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
    st.textContent = `
#gcLoad{position:fixed;inset:0;z-index:100000;display:flex;flex-direction:column;justify-content:flex-end;padding:0 max(22px,env(safe-area-inset-right)) max(26px,env(safe-area-inset-bottom)) max(22px,env(safe-area-inset-left));
  background:#06090d url(county-menu.webp) center/cover no-repeat;color:#eef3f9;font-family:system-ui,-apple-system,"Segoe UI",sans-serif;transition:opacity .6s ease;pointer-events:auto}
#gcLoad[hidden]{display:none}
#gcLoad::before{content:"";position:absolute;inset:0;background:linear-gradient(180deg,rgba(4,7,11,.25) 0%,rgba(4,7,11,.15) 45%,rgba(4,7,11,.92) 100%)}
#gcLoad>*{position:relative}
#gcLoad h1{margin:0 0 2px;font:italic 900 clamp(30px,7vw,64px)/.95 system-ui,sans-serif;letter-spacing:-1px;text-transform:uppercase;text-shadow:0 4px 18px rgba(0,0,0,.6)}
#gcLoad h1 span{color:#3ee08a}
#gcLoad .ld-row{display:flex;justify-content:space-between;align-items:baseline;gap:12px;margin:14px 0 8px;font-size:13px;font-weight:800;letter-spacing:.08em;text-transform:uppercase}
#gcLoad .ld-row b{font-variant-numeric:tabular-nums;color:#3ee08a}
#gcLoad .ld-bar{height:6px;border-radius:3px;background:rgba(255,255,255,.14);overflow:hidden}
#gcLoad .ld-bar i{display:block;height:100%;width:0;background:linear-gradient(90deg,#1fa85f,#3ee08a);box-shadow:0 0 12px #3ee08a;transition:width .35s ease}
#gcLoad .ld-tip{margin-top:12px;font-size:13px;opacity:.78;min-height:1.3em}
#gcLoad .ld-tip::before{content:"TIP  ";font-weight:900;color:#3ee08a;letter-spacing:.1em}
#gcLoad.out{opacity:0;pointer-events:none}`;
    document.head.appendChild(st);
  }
  scr = document.createElement('div'); scr.id = 'gcLoad'; scr.hidden = true;
  scr.innerHTML = '<h1>Run the <span>County</span></h1><div class="ld-row"><span class="ld-txt">Loading…</span><b class="ld-pc">0%</b></div><div class="ld-bar"><i></i></div><div class="ld-tip"></div>';
  document.body.appendChild(scr);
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
    if (scr) { scr.querySelector('.ld-bar i').style.width = '100%'; scr.querySelector('.ld-pc').textContent = '100%'; scr.classList.add('out'); clearInterval(scr._tipT); setTimeout(() => scr?.remove(), 700); }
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
