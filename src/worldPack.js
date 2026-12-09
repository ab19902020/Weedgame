// (v1.7.14) The first launch of the Android app: the county's map isn't in the APK (that kept it 70 MB lighter); it
// comes down once from the game's website as a few zip parts (tools/packWorld.mjs) and lives in the app's own storage
// from then on (Main.java's Pack). This is the screen while it does: the size, a progress bar, and Try again if the
// connection fails (it picks up where it stopped). In a browser, or an APK built with the map inside, it's never shown.
const MB = b => (b / 1048576).toFixed(b > 104857600 ? 0 : 1);

export async function ensureWorldPack() {
  const N = typeof window !== 'undefined' ? window.GCNative : null;
  if (!N || typeof N.packInfo !== 'function') return;
  let info; try { info = JSON.parse(N.packInfo()); } catch { return; }
  if (!info.need) return;
  const el = document.createElement('div');
  el.id = 'gcPack';
  el.innerHTML = `<style>
    #gcPack{position:fixed;inset:0;z-index:100000;display:flex;align-items:center;justify-content:center;background:radial-gradient(circle at 50% 40%,#18222e,#07090c);color:#e9eef4;font:15px/1.45 system-ui,-apple-system,Segoe UI,Roboto,sans-serif}
    #gcPack .bx{width:min(520px,86vw);padding:28px 30px;border-radius:18px;background:rgba(20,26,34,.86);box-shadow:0 18px 60px rgba(0,0,0,.5);border:1px solid rgba(255,255,255,.08)}
    #gcPack h2{margin:0 0 6px;font-size:21px;letter-spacing:.2px} #gcPack p{margin:0 0 18px;color:#a9b5c3}
    #gcPack .bar{height:10px;border-radius:6px;background:rgba(255,255,255,.08);overflow:hidden} #gcPack .bar i{display:block;height:100%;width:0;background:linear-gradient(90deg,#3fb27f,#9be15d);transition:width .25s}
    #gcPack .row{display:flex;justify-content:space-between;margin-top:10px;color:#c8d2de;font-variant-numeric:tabular-nums}
    #gcPack button{margin-top:18px;padding:11px 22px;border:0;border-radius:11px;background:#3fb27f;color:#07130d;font-weight:700;font-size:15px} #gcPack button[hidden]{display:none}
    #gcPack .err{color:#ff9b8a;margin-top:12px;min-height:1.2em}</style>
    <div class="bx"><h2>Downloading the county</h2>
    <p>The first time you play, the map of Berkshire comes down once (about ${MB(info.total || 75e6)} MB). Wi-Fi is best. After this it's kept on your phone and you can play offline.</p>
    <div class="bar"><i></i></div><div class="row"><span class="st">Starting…</span><b class="pc">0%</b></div>
    <div class="err"></div><button class="go" hidden>Try again</button></div>`;
  document.body.appendChild(el);
  const q = s => el.querySelector(s);
  q('.go').onclick = () => { q('.go').hidden = true; q('.err').textContent = ''; N.packStart(); };
  N.packStart();
  await new Promise(done => {
    const tick = () => {
      let s; try { s = JSON.parse(N.packInfo()); } catch { s = { need: false }; }
      const f = s.total ? Math.min(1, s.got / s.total) : 0;
      q('.bar i').style.width = (f * 100).toFixed(1) + '%'; q('.pc').textContent = Math.round(f * 100) + '%';
      q('.st').textContent = s.state === 'unpack' ? 'Unpacking the map…' : s.state === 'error' ? 'Stopped' : `${MB(s.got || 0)} of ${MB(s.total || 0)} MB`;
      if (s.state === 'error') { q('.err').textContent = (s.error ? s.error + '. ' : '') + 'Check your connection and try again.'; q('.go').hidden = false; }
      if (!s.need || s.state === 'done') { el.remove(); done(); return; }
      setTimeout(tick, 250);
    };
    tick();
  });
}
