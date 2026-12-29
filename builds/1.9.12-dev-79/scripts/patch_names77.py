#!/usr/bin/env python3
"""
patch_names77.py IN_APP OUT_APP IN_CSS OUT_CSS IN_MK_JS OUT_MK_JS IN_MK_CSS OUT_MK_CSS

dev-77 Custom Voiced Names System (1,000+ UK/US/Nickname Fish Audio Sprite + Searchable Picker):
  N1. NameVO77 WebAudio Sprite Engine (audio/names77.opus + audio/names77.json):
      - Splices matching British carrier phrases + player's chosen voiced name with 28ms crossfade
      - Routes through bus.dialogue (auto-ducks radio!) with role-specific EQ (clean, FM DJ, police radio)
      - Fires across: Name Picker live preview, gameplay load-in greeting, character switch/phone,
        FM Radio DJ shout-outs, UK Police wanted dispatch, Racing wins, Zombies waves & respect moments
  N2. Seamless Calvin VO integration:
      - named92(b) returns player's chosen name (defaults to "Cal")
      - BH.ctx() exposes isCalName; iie skips ONLY the 18 lines where Cal literally says "Cal"/"Calvin"
        when a custom name is active, preserving all 890 other context-accurate voiceovers!
      - BH.busy() & updateMix() respect NameVO77.speaking so voices never clash & radio ducks cleanly
  N3. Searchable & Filterable 1,000+ Name Picker UI:
      - Title Screen, Start Pop-up, Phone Wardrobe, AND Character Maker Save Sheet
      - Live search, UK/US/Male/Female/Nicknames tabs, instant 🔊 Fish Audio voice preview,
        plus custom display-name support with voiced fallback selector (Cal/Boss/Bruv/Chief/Legend/etc.)
"""
import sys
from pathlib import Path


def rep(src: str, old: str, new: str, label: str) -> str:
    n = src.count(old)
    if n != 1:
        raise RuntimeError(f"[{label}] expected 1 occurrence, found {n}\nOLD={old[:200]!r}")
    return src.replace(old, new, 1)


NAME_ENGINE_JS = r'''
// ---- dev-77 Fish Audio 1,000+ Voiced Custom Name Engine & Searchable Picker ----
const NAME_FALLBACKS77 = ["Cal", "Calvin", "Boss", "Bruv", "Chief", "Legend", "Mate", "King", "Queen", "Guv", "Ace", "Ghost"];
const NameVO77 = (() => {
  let meta = null, metaP = null, byLow = new Map(), buf = null, bufP = null, standCtx = null;
  let speakingUntil = 0, lastRole = {}, welcomed = false;

  const clean = s => String(s || "").trim().slice(0, 24);
  const getDisplay = () => {
    try {
      const v = clean(localStorage.getItem("county.playerName77"));
      if (v) return v;
    } catch {}
    const h = typeof FC92 !== "undefined" && FC92.hero?.p?.name;
    if (h && !/^(me|somebody)$/i.test(h.trim())) return clean(h);
    return "Cal";
  };
  const getFallback = () => {
    try {
      const v = clean(localStorage.getItem("county.voiceName77"));
      if (v) return v;
    } catch {}
    return "Cal";
  };
  const setNames = (display, fallback, G) => {
    const d = clean(display) || "Cal";
    const f = clean(fallback) || "Cal";
    try {
      localStorage.setItem("county.playerName77", d);
      localStorage.setItem("county.voiceName77", f);
    } catch {}
    try { window._onName77?.(); } catch {}
    if (G?.phone?.open && G.phone.screen === "wardrobe40") G.phone.render(true);
    return d;
  };

  const loadMeta = () => meta ? Promise.resolve(meta) : (metaP ||= fetch("audio/names77.json")
    .then(r => r.ok ? r.json() : null)
    .then(d => {
      if (!d || !Array.isArray(d.n)) return null;
      meta = d;
      byLow = new Map();
      for (const row of d.n) byLow.set(row[0].toLowerCase(), row);
      return d;
    }).catch(() => null));

  const getCtx = G => {
    if (G?.audio?.ctx) return G.audio.ctx;
    if (!standCtx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (AC) standCtx = new AC();
    }
    if (standCtx && standCtx.state === "suspended") standCtx.resume().catch(() => {});
    return standCtx;
  };

  const loadBuf = async G => {
    if (buf) return buf;
    const ctx = getCtx(G);
    if (!ctx) return null;
    if (!bufP) {
      bufP = fetch("audio/names77.opus")
        .then(r => r.ok ? r.arrayBuffer() : null)
        .then(ab => ab ? ctx.decodeAudioData(ab) : null)
        .then(b => (buf = b))
        .catch(() => (bufP = null, null));
    }
    return bufP;
  };

  const findRow = name => {
    if (!meta) return null;
    const raw = clean(name).toLowerCase();
    if (!raw) return byLow.get("cal") || null;
    if (byLow.has(raw)) return byLow.get(raw);
    const first = raw.split(/\s+/)[0];
    if (first && byLow.has(first)) return byLow.get(first);
    return null;
  };

  const voiceFor = name => {
    const row = findRow(name ?? getDisplay());
    if (row) return row;
    const fb = findRow(getFallback());
    return fb || byLow.get("cal") || null;
  };

  const playSpans = async (spans, { G = null, role = "clean", gain = 0.96, delay = 0 } = {}) => {
    const [m, b] = await Promise.all([loadMeta(), loadBuf(G)]);
    if (!m || !b) return false;
    const ctx = getCtx(G);
    if (!ctx) return false;
    if (ctx.state === "suspended") try { await ctx.resume(); } catch {}
    const dst = G?.audio?.bus?.dialogue || G?.audio?.master || ctx.destination;

    let head = ctx.createGain();
    head.gain.value = gain;
    if (role === "police") {
      const hp = ctx.createBiquadFilter(); hp.type = "highpass"; hp.frequency.value = 420;
      const lp = ctx.createBiquadFilter(); lp.type = "lowpass"; lp.frequency.value = 2850;
      const pk = ctx.createBiquadFilter(); pk.type = "peaking"; pk.frequency.value = 1450; pk.gain.value = 3.5;
      head.connect(hp); hp.connect(lp); lp.connect(pk); pk.connect(dst);
    } else if (role === "dj") {
      const hp = ctx.createBiquadFilter(); hp.type = "highpass"; hp.frequency.value = 170;
      const lp = ctx.createBiquadFilter(); lp.type = "lowpass"; lp.frequency.value = 5400;
      head.connect(hp); hp.connect(lp); lp.connect(dst);
    } else {
      head.connect(dst);
    }

    let t = ctx.currentTime + Math.max(0.02, delay);
    const totalEnd = () => t;
    for (let i = 0; i < spans.length; i++) {
      const [st, dur] = spans[i];
      if (!Number.isFinite(st) || !Number.isFinite(dur) || dur <= 0.02) continue;
      const src = ctx.createBufferSource();
      const g = ctx.createGain();
      src.buffer = b;
      const fd = Math.min(0.014, dur * 0.2);
      g.gain.setValueAtTime(0.0001, t);
      g.gain.linearRampToValueAtTime(1, t + fd);
      g.gain.setValueAtTime(1, t + Math.max(fd, dur - fd));
      g.gain.linearRampToValueAtTime(0.0001, t + dur);
      src.connect(g); g.connect(head);
      src.start(t, st, dur);
      t += Math.max(0.05, dur - 0.022);
    }
    const msLeft = Math.max(0, (totalEnd() - ctx.currentTime) * 1000);
    speakingUntil = Math.max(speakingUntil, performance.now() + msLeft + 80);
    return true;
  };

  const pick = arr => arr[Math.floor(Math.random() * arr.length)];

  const preview = async (name, G = null) => {
    const m = await loadMeta();
    if (!m) return false;
    const row = findRow(name) || voiceFor(name);
    if (!row) return false;
    return playSpans([[row[3], row[4]]], { G, role: "clean", gain: 0.95 });
  };

  const speak = async (role, { G = null, force = false, delay = 0.08, cool = 16 } = {}) => {
    if (G?.audio && !G.audio.on) return false;
    const now = performance.now();
    if (!force && (now - (lastRole[role] || 0) < cool * 1000)) return false;
    if (!force && (G?.calVoice?.speaking || window.cinema38 || G?.calls?.active || G?.outbreak?.bus27?.now)) return false;
    const m = await loadMeta();
    if (!m) return false;
    const row = voiceFor();
    if (!row) return false;
    const C = m.c || {};
    const nm = [row[3], row[4]];
    let seq = null;
    if (role === "welcome") {
      const p = pick(["welcome1", "welcome2", "welcome3", "welcome4"]);
      seq = C[p] ? [C[p], nm] : [nm];
    } else if (role === "phone") {
      const p = pick(["phone1", "phone2", "phone3", "phone4", "phone5"]);
      const s = Math.random() < 0.45 ? pick(["suf_ok", "suf_at"]) : null;
      seq = [C[p], nm, s ? C[s] : null].filter(Boolean);
    } else if (role === "dj") {
      const p = pick(["dj1", "dj2", "dj3"]);
      const s = p === "dj2" ? null : pick(["dj_suf1", "dj_suf2"]);
      seq = [C[p], nm, s ? C[s] : null].filter(Boolean);
    } else if (role === "police") {
      const p = pick(["cop1", "cop2", "cop3"]);
      const s = Math.random() < 0.65 ? pick(["cop_suf1", "cop_suf2"]) : null;
      seq = [C[p], nm, s ? C[s] : null].filter(Boolean);
    } else if (role === "race_win") {
      const p = pick(["race1", "race2", "race3", "race4"]);
      seq = [C[p], nm].filter(Boolean);
    } else if (role === "zombie") {
      const p = pick(["zomb1", "zomb2", "zomb3", "zomb4"]);
      seq = [C[p], nm].filter(Boolean);
    } else if (role === "respect") {
      const p = pick(["win1", "win2"]);
      seq = [C[p], nm].filter(Boolean);
    } else {
      seq = [nm];
    }
    if (!seq || !seq.length) return false;
    lastRole[role] = now;
    return playSpans(seq, { G, role, gain: role === "police" ? 0.92 : role === "dj" ? 0.90 : 0.96, delay });
  };

  return {
    get speaking() { return performance.now() < speakingUntil; },
    get display() { return getDisplay(); },
    get fallback() { return getFallback(); },
    get isCalName() { return /^(cal|calvin)$/i.test(getDisplay()); },
    get count() { return meta?.n?.length || 0; },
    get welcomed() { return welcomed; },
    set welcomed(v) { welcomed = !!v; },
    loadMeta, findRow, voiceFor, setNames, preview, speak,
  };
})();
window.NameVO77 = NameVO77;

async function openNamePicker77(G, onDone) {
  let ov = document.getElementById("namePick77");
  if (!ov) {
    ov = document.createElement("div");
    ov.id = "namePick77";
    ov.className = "npOv77";
    document.body.append(ov);
  }
  const meta = await NameVO77.loadMeta();
  const rows = meta?.n || [];
  let curName = NameVO77.display;
  let curFb = NameVO77.fallback;
  let tab = "all";

  ov.innerHTML =
    '<div class="npCard77" role="dialog" aria-modal="true" aria-label="Choose your voiced name">' +
      '<div class="npTop77"><div><div class="cpBadge74">VOICED PLAYER NAME</div><h2>Choose your name</h2></div>' +
      '<button type="button" class="npClose77" data-np="close" aria-label="Close">✕</button></div>' +
      '<p class="npSub77">Type any name or search ' + rows.length + '+ spoken UK &amp; US names. Tap a name to hear it live!</p>' +
      '<div class="npInpRow77"><input type="text" class="npInput77" maxlength="24" placeholder="Type or search a name (e.g. Adam, Freddie)..." value="' + esc92(curName) + '">' +
      '<button type="button" class="npHear77" data-np="hear" title="Hear voice">🔊</button></div>' +
      '<div class="npMatch77"></div>' +
      '<div class="npTabs77">' +
        '<button type="button" class="on" data-tab="all">All (' + rows.length + ')</button>' +
        '<button type="button" data-tab="uk">UK</button>' +
        '<button type="button" data-tab="us">US</button>' +
        '<button type="button" data-tab="m">Male</button>' +
        '<button type="button" data-tab="f">Female</button>' +
        '<button type="button" data-tab="n">Nicknames</button>' +
      '</div>' +
      '<div class="npList77"></div>' +
      '<div class="npFoot77"><button type="button" class="tBtn go" data-np="save"><span>Use this name</span></button>' +
      '<button type="button" class="tBtn" data-np="cal"><span>Reset to Cal</span></button></div>' +
    '</div>';
  ov.hidden = false;

  const inp = ov.querySelector(".npInput77");
  const matchBox = ov.querySelector(".npMatch77");
  const listEl = ov.querySelector(".npList77");

  const updateMatch = () => {
    const val = inp.value.trim() || "Cal";
    const exact = NameVO77.findRow(val);
    if (exact) {
      matchBox.innerHTML = '<span class="npOk77">🔊 Voiced match: <b>' + esc92(exact[0]) + '</b></span>';
    } else {
      matchBox.innerHTML =
        '<span class="npFb77">Custom HUD name · Spoken fallback: ' +
        '<select class="npSel77">' +
        NAME_FALLBACKS77.map(f => '<option value="' + f + '"' + (f.toLowerCase() === curFb.toLowerCase() ? ' selected' : '') + '>' + f + '</option>').join("") +
        '</select></span>';
      matchBox.querySelector(".npSel77")?.addEventListener("change", e => {
        curFb = e.target.value;
        NameVO77.preview(curFb, G);
      });
    }
  };

  const renderList = () => {
    const q = inp.value.trim().toLowerCase();
    const out = [];
    for (let i = 0; i < rows.length; i++) {
      const r = rows[i];
      if (tab === "uk" && r[2] === "us") continue;
      if (tab === "us" && r[2] === "uk") continue;
      if (tab === "m" && r[1] !== "m" && r[1] !== "u") continue;
      if (tab === "f" && r[1] !== "f" && r[1] !== "u") continue;
      if (tab === "n" && r[1] !== "n") continue;
      const low = r[0].toLowerCase();
      if (q && !low.includes(q)) continue;
      out.push(r);
    }
    if (q) out.sort((a, b) => (b[0].toLowerCase().startsWith(q) ? 1 : 0) - (a[0].toLowerCase().startsWith(q) ? 1 : 0));
    const shown = out.slice(0, 90);
    const activeLow = inp.value.trim().toLowerCase();
    listEl.innerHTML = shown.length
      ? shown.map(r => '<button type="button" class="npChip77' + (r[0].toLowerCase() === activeLow ? ' on' : '') + '" data-nm="' + esc92(r[0]) + '">' + esc92(r[0]) + ' <i>🔊</i></button>').join("") +
        (out.length > shown.length ? '<div class="npMore77">Showing ' + shown.length + ' of ' + out.length + ' — type to narrow down</div>' : '')
      : '<div class="npMore77">No exact voice match — you can still use your typed name with a voiced fallback above!</div>';
  };

  updateMatch();
  renderList();
  inp.addEventListener("input", () => { updateMatch(); renderList(); });

  const close = () => { ov.hidden = true; onDone?.(); };
  ov.onclick = e => {
    e.stopPropagation();
    if (e.target === ov) return close();
    const tb = e.target.closest("[data-tab]");
    if (tb) {
      tab = tb.dataset.tab;
      ov.querySelectorAll("[data-tab]").forEach(b => b.classList.toggle("on", b === tb));
      renderList();
      return;
    }
    const ch = e.target.closest("[data-nm]");
    if (ch) {
      inp.value = ch.dataset.nm;
      updateMatch();
      renderList();
      NameVO77.preview(ch.dataset.nm, G);
      return;
    }
    const act = e.target.closest("[data-np]")?.dataset.np;
    if (act === "close") return close();
    if (act === "hear") { NameVO77.preview(inp.value.trim() || curFb, G); return; }
    if (act === "cal") {
      NameVO77.setNames("Cal", "Cal", G);
      NameVO77.preview("Cal", G);
      G?.hud?.toast?.("Player name set to Cal", 2);
      return close();
    }
    if (act === "save") {
      const val = inp.value.trim() || "Cal";
      const fb = NameVO77.findRow(val) ? NameVO77.findRow(val)[0] : curFb;
      NameVO77.setNames(val, fb, G);
      NameVO77.speak("welcome", { G, force: true, delay: 0.04, cool: 0 });
      G?.hud?.toast?.("Playing as " + val, 2.2);
      return close();
    }
  };
  setTimeout(() => inp.focus(), 40);
}
window.openNamePicker77 = openNamePicker77;
'''

HUD_CSS_ADD = r'''
/* dev-77 Voiced Name Picker Modal & Trigger Buttons */
.npBtn77{display:flex;align-items:center;justify-content:space-between;gap:10px;width:100%;margin-top:6px;padding:10px 14px;border-radius:12px;border:1px solid rgba(255,211,77,.35);background:linear-gradient(135deg,rgba(30,36,48,.92),rgba(20,24,34,.92));color:#f7f9fc;font:600 13px/1.2 system-ui,sans-serif;cursor:pointer;text-align:left}
.npBtn77 small{display:block;font-weight:400;font-size:11px;color:#b8c4d8;margin-top:2px}
.npBtn77 em{font-style:normal;font-size:12px;padding:4px 9px;border-radius:999px;background:rgba(255,211,77,.16);color:#ffd34d;white-space:nowrap}
.npOv77{position:fixed;inset:0;z-index:9999;display:flex;align-items:center;justify-content:center;padding:14px;background:rgba(8,10,16,.78);backdrop-filter:blur(8px)}
.npOv77[hidden]{display:none!important}
.npCard77{width:min(520px,96vw);max-height:88vh;display:flex;flex-direction:column;gap:10px;padding:18px;border-radius:18px;background:linear-gradient(180deg,#181e2a,#10141d);border:1px solid rgba(255,255,255,.14);box-shadow:0 24px 60px rgba(0,0,0,.65);color:#f3f6fb;font-family:system-ui,-apple-system,sans-serif}
.npTop77{display:flex;align-items:flex-start;justify-content:space-between;gap:10px}
.npTop77 h2{margin:4px 0 0;font-size:20px;line-height:1.15}
.npClose77{background:rgba(255,255,255,.1);border:0;color:#fff;width:32px;height:32px;border-radius:50%;font-size:15px;cursor:pointer}
.npSub77{margin:0;font-size:12.5px;color:#b5c0d4;line-height:1.35}
.npInpRow77{display:flex;gap:8px}
.npInput77{flex:1;padding:10px 12px;border-radius:10px;border:1px solid rgba(255,255,255,.2);background:#0c1018;color:#fff;font-size:15px;outline:none}
.npInput77:focus{border-color:#ffd34d}
.npHear77{width:44px;border-radius:10px;border:1px solid rgba(255,211,77,.4);background:rgba(255,211,77,.15);color:#ffd34d;font-size:18px;cursor:pointer}
.npMatch77{font-size:12.5px;min-height:22px;display:flex;align-items:center}
.npOk77{color:#6ee7b7}
.npFb77{color:#fcd34d;display:flex;align-items:center;gap:6px;flex-wrap:wrap}
.npSel77{background:#0c1018;color:#fff;border:1px solid rgba(255,255,255,.22);border-radius:7px;padding:3px 7px;font-size:12.5px}
.npTabs77{display:flex;gap:6px;flex-wrap:wrap}
.npTabs77 button{padding:5px 10px;border-radius:999px;border:1px solid rgba(255,255,255,.14);background:rgba(255,255,255,.06);color:#cdd6e5;font-size:12px;cursor:pointer}
.npTabs77 button.on{background:#ffd34d;color:#111;border-color:#ffd34d;font-weight:700}
.npList77{flex:1;min-height:140px;max-height:36vh;overflow-y:auto;display:flex;flex-wrap:wrap;align-content:flex-start;gap:6px;padding:8px;border-radius:12px;background:rgba(0,0,0,.28);border:1px solid rgba(255,255,255,.08)}
.npChip77{padding:6px 10px;border-radius:999px;border:1px solid rgba(255,255,255,.15);background:rgba(255,255,255,.07);color:#f0f4fa;font-size:12.5px;cursor:pointer;display:inline-flex;align-items:center;gap:4px}
.npChip77 i{font-style:normal;font-size:10px;opacity:.7}
.npChip77.on,.npChip77:hover{background:rgba(255,211,77,.22);border-color:#ffd34d;color:#fff}
.npMore77{width:100%;font-size:11.5px;color:#99a6bd;text-align:center;padding:6px 4px}
.npFoot77{display:flex;gap:8px}
.npFoot77 .tBtn{flex:1;min-height:42px}
'''

MAKER_NAME_HELPER_JS = r'''
// dev-77 inline voiced name picker helper inside Character Maker
let _nmMeta77 = null, _nmBuf77 = null, _nmCtx77 = null;
async function loadNames77() {
  if (_nmMeta77) return _nmMeta77;
  try { const r = await fetch('../audio/names77.json'); if (r.ok) _nmMeta77 = await r.json(); } catch {}
  return _nmMeta77;
}
async function previewName77(nm) {
  const m = await loadNames77(); if (!m) return;
  const low = String(nm || '').trim().toLowerCase();
  const row = m.n.find(r => r[0].toLowerCase() === low) || m.n.find(r => r[0].toLowerCase() === low.split(/\s+/)[0]) || m.n.find(r => r[0] === 'Cal');
  if (!row) return;
  if (!_nmCtx77) { const AC = window.AudioContext || window.webkitAudioContext; if (AC) _nmCtx77 = new AC(); }
  if (!_nmCtx77) return;
  if (_nmCtx77.state === 'suspended') try { await _nmCtx77.resume(); } catch {}
  if (!_nmBuf77) {
    try { const r = await fetch('../audio/names77.opus'); if (r.ok) _nmBuf77 = await _nmCtx77.decodeAudioData(await r.arrayBuffer()); } catch { return; }
  }
  if (!_nmBuf77) return;
  const src = _nmCtx77.createBufferSource(); src.buffer = _nmBuf77; src.connect(_nmCtx77.destination);
  src.start(_nmCtx77.currentTime + 0.01, row[3], row[4]);
}
function buildMakerNamePicker77(nameInput) {
  const box = h('div.nmPick77'), status = h('div.nmStat77', {}, 'Loading voiced names…'), tabs = h('div.nmTabs77'), list = h('div.nmList77');
  let tab = 'all', rows = [], fb = 'Cal';
  try { fb = localStorage.getItem('county.voiceName77') || 'Cal'; } catch {}
  const FBS = ['Cal', 'Calvin', 'Boss', 'Bruv', 'Chief', 'Legend', 'Mate', 'King', 'Queen'];
  const updateStat = () => {
    const v = nameInput.value.trim().toLowerCase();
    const hit = rows.find(r => r[0].toLowerCase() === v) || rows.find(r => r[0].toLowerCase() === v.split(/\s+/)[0]);
    if (hit) {
      status.replaceChildren(h('span.ok', {}, '🔊 Voiced: ' + hit[0]), h('button.hear', { type: 'button', onclick: () => previewName77(hit[0]) }, 'Hear'));
      box._fb77 = hit[0];
    } else {
      const sel = h('select', { onchange: e => { fb = e.target.value; box._fb77 = fb; previewName77(fb); } }, ...FBS.map(f => h('option', { value: f, selected: f === fb }, f)));
      box._fb77 = fb;
      status.replaceChildren(h('span.fb', {}, 'Voice fallback: '), sel, h('button.hear', { type: 'button', onclick: () => previewName77(fb) }, '🔊'));
    }
  };
  const draw = () => {
    const q = nameInput.value.trim().toLowerCase();
    const out = rows.filter(r => {
      if (tab === 'uk' && r[2] === 'us') return false;
      if (tab === 'us' && r[2] === 'uk') return false;
      if (tab === 'm' && r[1] !== 'm' && r[1] !== 'u') return false;
      if (tab === 'f' && r[1] !== 'f' && r[1] !== 'u') return false;
      if (tab === 'n' && r[1] !== 'n') return false;
      return !q || r[0].toLowerCase().includes(q);
    });
    if (q) out.sort((a, b) => (b[0].toLowerCase().startsWith(q) ? 1 : 0) - (a[0].toLowerCase().startsWith(q) ? 1 : 0));
    list.replaceChildren(...out.slice(0, 48).map(r => h('button.nmChip77' + (r[0].toLowerCase() === q ? '.on' : ''), {
      type: 'button',
      onclick: () => { nameInput.value = r[0]; updateStat(); draw(); previewName77(r[0]); }
    }, r[0] + ' 🔊')));
  };
  for (const [id, lbl] of [['all', 'All'], ['uk', 'UK'], ['us', 'US'], ['m', 'Male'], ['f', 'Female'], ['n', 'Nicknames']]) {
    const b = h('button' + (id === 'all' ? '.on' : ''), { type: 'button', onclick: () => { tab = id; [...tabs.children].forEach(x => x.classList.toggle('on', x === b)); draw(); } }, lbl);
    tabs.append(b);
  }
  box.append(status, tabs, list);
  nameInput.addEventListener('input', () => { updateStat(); draw(); });
  loadNames77().then(m => { rows = m?.n || []; updateStat(); draw(); });
  return box;
}
'''

MAKER_CSS_ADD = r'''
/* dev-77 inline voiced name picker inside Character Maker Save Sheet */
.nmPick77{margin:4px 0 10px;padding:8px;border-radius:10px;background:rgba(0,0,0,.28);border:1px solid rgba(255,255,255,.12);display:flex;flex-direction:column;gap:6px}
.nmStat77{display:flex;align-items:center;gap:6px;font-size:12px;color:#cdd6e5;flex-wrap:wrap}
.nmStat77 .ok{color:#6ee7b7;font-weight:600}
.nmStat77 .fb{color:#fcd34d}
.nmStat77 select{background:#121620;color:#fff;border:1px solid rgba(255,255,255,.22);border-radius:6px;padding:2px 6px;font-size:12px}
.nmStat77 .hear{margin-left:auto;padding:2px 8px;border-radius:999px;border:1px solid rgba(255,211,77,.45);background:rgba(255,211,77,.16);color:#ffd34d;font-size:11.5px;cursor:pointer}
.nmTabs77{display:flex;gap:4px;flex-wrap:wrap}
.nmTabs77 button{padding:3px 8px;border-radius:999px;border:1px solid rgba(255,255,255,.14);background:rgba(255,255,255,.06);color:#cdd6e5;font-size:11px;cursor:pointer}
.nmTabs77 button.on{background:#ffd34d;color:#111;border-color:#ffd34d;font-weight:700}
.nmList77{max-height:112px;overflow-y:auto;display:flex;flex-wrap:wrap;align-content:flex-start;gap:4px}
.nmChip77{padding:4px 8px;border-radius:999px;border:1px solid rgba(255,255,255,.14);background:rgba(255,255,255,.07);color:#f0f4fa;font-size:11.5px;cursor:pointer}
.nmChip77.on,.nmChip77:hover{background:rgba(255,211,77,.24);border-color:#ffd34d;color:#fff}
'''


def patch_app(src: str) -> str:
    # 1. Inject NameVO77 engine + openNamePicker77 + dynamic named92(b)
    src = rep(
        src,
        'function named92(b){return Object.defineProperty(b,"short",{configurable:true,enumerable:true,set(){},get(){return"Cal"}})}',
        NAME_ENGINE_JS + '\nfunction named92(b){return Object.defineProperty(b,"short",{configurable:true,enumerable:true,set(){},get(){return NameVO77.display}})}',
        "N1: inject NameVO77 engine + dynamic named92",
    )

    # 2. Sync chosen hero name into NameVO77 when switching custom characters
    src = rep(
        src,
        'G?.hud?.toast?.(h?"Playing as "+h.name:"Playing as Cal",2.2);',
        'NameVO77.setNames(h?h.name:"Cal",h?(NameVO77.findRow(h.name)?.[0]||NameVO77.fallback):"Cal",G);NameVO77.speak("phone",{G,force:true,delay:.08,cool:0});G?.hud?.toast?.("Playing as "+NameVO77.display,2.2);',
        "N2: sync switchHero92 with NameVO77 + voiced greeting",
    )

    # 3. Add Voiced Name Picker button to Start Pop-up (pop92)
    src = rep(
        src,
        '<div class="cpBtns74"><button type="button" class="tBtn go" data-cp="make"><span>Make my character<small>Photo or 19 presets</small></span></button><button type="button" class="tBtn" data-cp="skip"><span>\'+(opts.fresh?"Skip · Play as Cal":"Play as Cal")+\'</span></button></div>',
        '<button type="button" class="npBtn77" data-cp="name77"><span>🔊 Your Voiced Name: <b>\'+esc92(NameVO77.display)+\'</b><small>Search 1,000+ UK &amp; US spoken names</small></span><em>Change</em></button><div class="cpBtns74"><button type="button" class="tBtn go" data-cp="make"><span>Make my character<small>Photo or 19 presets</small></span></button><button type="button" class="tBtn" data-cp="skip"><span>\'+(opts.fresh?"Skip · Play as "+esc92(NameVO77.display):"Play as "+esc92(NameVO77.display))+\'</span></button></div>',
        "N3: add voiced name button to pop92",
    )
    src = rep(
        src,
        'if(act==="make"){try{localStorage.setItem("county.charPrompt74","1")}catch{}maker92(G,false,{fresh:!!opts.fresh})}else if(act==="skip"||e.target===ov)onSkip()',
        'if(act==="name77"){openNamePicker77(G,()=>pop92(menu,n,opts));return}if(act==="make"){try{localStorage.setItem("county.charPrompt74","1")}catch{}maker92(G,false,{fresh:!!opts.fresh})}else if(act==="skip"||e.target===ov)onSkip()',
        "N3b: wire name77 click in pop92",
    )

    # 4. Add Voiced Name Picker button to Title Screen (title92)
    src = rep(
        src,
        'wrap.append(b,strip);box.insertBefore(wrap,box.querySelector(".row63"));P._onFaces74=draw;',
        'const nb77=document.createElement("button");nb77.type="button";nb77.className="npBtn77";const drawNm77=()=>{nb77.innerHTML="<span>🔊 Voiced Name: <b>"+esc92(NameVO77.display)+"</b><small>1,000+ UK &amp; US spoken names</small></span><em>Pick name</em>"};drawNm77();nb77.addEventListener("click",e=>{e.stopPropagation();openNamePicker77(G,drawNm77)});window._onName77=drawNm77;wrap.append(b,strip,nb77);box.insertBefore(wrap,box.querySelector(".row63"));P._onFaces74=()=>{draw();drawNm77()};',
        "N4: add voiced name button to title92",
    )

    # 5. Add Voiced Name Picker button to Phone Wardrobe (ward92 + case "name77")
    src = rep(
        src,
        'return\'<button class="ward92" data-act="maker92"><i\'',
        'return\'<button class="npBtn77" data-act="name77" style="margin:0 0 8px"><span>🔊 Voiced Name: <b>\'+esc92(NameVO77.display)+\'</b><small>Search 1,000+ UK &amp; US spoken names</small></span><em>Change</em></button><button class="ward92" data-act="maker92"><i\'',
        "N5: add voiced name button to ward92",
    )
    src = rep(
        src,
        'case"hero74":return switchHero92(e||null,s);',
        'case"name77":return openNamePicker77(s);case"hero74":return switchHero92(e||null,s);',
        "N5b: handle name77 phone action",
    )

    # 6. Dialogue ducking in updateMix() & _Wt() when NameVO77 is speaking
    src = rep(
        src,
        'function _Wt(o14){return o14?.calVoice?.speaking?.6:1}',
        'function _Wt(o14){return (o14?.calVoice?.speaking||window.NameVO77?.speaking)?.6:1}',
        "N6a: _Wt radio duck for NameVO77",
    )
    src = rep(
        src,
        'updateMix(t,e){let s=!!(t.calVoice?.speaking||t.calls?.active||t.phone?.call||t.outbreak?.bus27?.now),',
        'updateMix(t,e){let s=!!(t.calVoice?.speaking||window.NameVO77?.speaking||t.calls?.active||t.phone?.call||t.outbreak?.bus27?.now),',
        "N6b: updateMix dialogue duck for NameVO77",
    )

    # 7. Cal VO: skip ONLY the 18 lines that say "Cal"/"Calvin" when custom name is active + BH.busy() respects NameVO77
    src = rep(
        src,
        'iie=[[/helicopter/i,c=>c.heli],',
        'iie=[[/\\b(Cal|Calvin)\\b/i,c=>c.isCalName],[/helicopter/i,c=>c.heli],',
        "N7a: filter Cal self-name lines when custom name active",
    )
    src = rep(
        src,
        'radioOn:!!(t.radio&&t.radio.current!=="off"&&!t.radio.audio?.paused),walkDur:this.s59?.walkDur77||0,',
        'radioOn:!!(t.radio&&t.radio.current!=="off"&&!t.radio.audio?.paused),walkDur:this.s59?.walkDur77||0,isCalName:NameVO77.isCalName,',
        "N7b: expose isCalName in BH.ctx()",
    )
    src = rep(
        src,
        'busy(){let t=this.G;return!!(t.calls?.active||t.phone?.call||t.radio?.djSpeaking||t.outbreak?.bus27?.now||window.cinema38)}',
        'busy(){let t=this.G;return!!(window.NameVO77?.speaking||t.calls?.active||t.phone?.call||t.radio?.djSpeaking||t.outbreak?.bus27?.now||window.cinema38)}',
        "N7c: BH.busy() yields to NameVO77",
    )

    # 8. Trigger voiced custom-name callouts cleanly across gameplay (welcome, police wanted, radio DJ, race win, zombie waves)
    src = rep(
        src,
        'if(i){let c=i.level??0;c>0&&(this.chaseHold=i.hold?.kind??this.chaseHold);let h=oie(this.chaseWas,c,i.phase,this.chaseHold);',
        'if(!NameVO77.welcomed&&(e.time??0)>2.8&&!e.menu?.open){NameVO77.welcomed=true;NameVO77.speak("welcome",{G:e,delay:.2,cool:999})}if(i){let c=i.level??0;if(c>0&&this.chaseWas===0)NameVO77.speak("police",{G:e,delay:.45,cool:45});c>0&&(this.chaseHold=i.hold?.kind??this.chaseHold);let h=oie(this.chaseWas,c,i.phase,this.chaseHold);',
        "N8a: welcome greeting + police dispatch callout on wanted start",
    )
    src = rep(
        src,
        'let d=n.vehicle?e.brothers.vehicleOf?.(n):null;if(d?.fire&&',
        'const rSt77=e.racing?.race?.state??null;if(rSt77==="finished"&&this._rFin77!=="finished"){const me77=e.racing.race.me??e.racing.race.racers?.find?.(x=>x.player);if((me77?.pos??9)<=3)NameVO77.speak("race_win",{G:e,force:true,delay:.5,cool:15})}this._rFin77=rSt77;let d=n.vehicle?e.brothers.vehicleOf?.(n):null;if(d&&e.radio&&e.radio.current!=="off"&&!e.radio.audio?.paused&&Math.random()<t/190)NameVO77.speak("dj",{G:e,delay:.2,cool:180});if(d?.fire&&',
        "N8b: race podium win + FM radio DJ shout-out",
    )
    src = rep(
        src,
        'if(kind==="wave"){hs.play("wave_start",null,null,null,.82,1,{dry:true});return}',
        'if(kind==="wave"){hs.play("wave_start",null,null,null,.82,1,{dry:true});window.NameVO77?.speak("zombie",{G:this.G,delay:2.2,cool:35});return}',
        "N8c: zombie wave voiced player callout",
    )

    return src


def patch_maker_js(src: str) -> str:
    src = rep(
        src,
        "$('save').onclick = () => {",
        MAKER_NAME_HELPER_JS + "\n$('save').onclick = () => {",
        "M1: inject maker inline voiced name helper",
    )
    src = rep(
        src,
        "const go = h('button.go', { onclick: () => { if (!o.body) { note.textContent = 'Choose a body first: man or woman.'; return; } write(o, name.value.trim() || 'Somebody', mine); } }, 'Save');\n  sheet(h('div.card.one', {}, h('div', {}, h('h2', {}, mine ? 'Save changes' : 'Save character'), name, h('p.note',",
        "const nmPick = buildMakerNamePicker77(name); const go = h('button.go', { onclick: () => { if (!o.body) { note.textContent = 'Choose a body first: man or woman.'; return; } const chosen = name.value.trim() || 'Cal'; try { if (o.hero) { localStorage.setItem('county.playerName77', chosen); localStorage.setItem('county.voiceName77', nmPick._fb77 || 'Cal'); } } catch {} write(o, chosen, mine); } }, 'Save');\n  sheet(h('div.card.one', {}, h('div', {}, h('h2', {}, mine ? 'Save changes' : 'Save character'), name, nmPick, h('p.note',",
        "M2: mount inline voiced name picker in maker save sheet",
    )
    return src


def main():
    app_in, app_out, css_in, css_out, mk_in, mk_out, mkc_in, mkc_out = sys.argv[1:9]
    a0 = Path(app_in).read_text()
    a1 = patch_app(a0)
    Path(app_out).write_text(a1)

    c0 = Path(css_in).read_text()
    c1 = c0 + "\n" + HUD_CSS_ADD
    Path(css_out).write_text(c1)

    m0 = Path(mk_in).read_text()
    m1 = patch_maker_js(m0)
    Path(mk_out).write_text(m1)

    mc0 = Path(mkc_in).read_text()
    mc1 = mc0 + "\n" + MAKER_CSS_ADD
    Path(mkc_out).write_text(mc1)

    print(
        f"dev-77 voiced custom names patches applied cleanly: "
        f"app.js {len(a0)}->{len(a1)} (+{len(a1)-len(a0)}), "
        f"hud.css +{len(c1)-len(c0)}, maker.js +{len(m1)-len(m0)}, maker.css +{len(mc1)-len(mc0)}"
    )


if __name__ == "__main__":
    main()
