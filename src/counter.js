// A counter's menu (v0.93): the bank's cash machines and windows, a shop's till. A card over the game, in the same
// style as the takeaways' order menu (hud.css #orderPanel): a title, what you've got, a list of things to tap and a
// Close button. It closes itself when you walk away from the counter (the caller's `near()`), on Escape, or when an
// action says so.
const esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
export const money = v => '£' + (Math.round(v * 100) / 100).toLocaleString('en-GB', { minimumFractionDigits: v % 1 ? 2 : 0, maximumFractionDigits: 2 });

export class Counter {
  constructor(G) {
    this.G = G; this.el = null; this.spec = null;
    const st = document.createElement('style'); st.textContent = `
      #counterPanel{position:fixed;inset:0;z-index:9;display:flex;align-items:center;justify-content:center;background:#0008;pointer-events:auto;font:14px GCSans,system-ui,sans-serif}
      #counterPanel .cp-card{width:min(520px,94vw);max-height:92vh;display:flex;flex-direction:column;background:#17332cf7;color:#fcf5db;border:1px solid #9bb9a0;border-radius:12px;box-shadow:0 10px 40px #000a}
      #counterPanel .cp-head{display:flex;justify-content:space-between;align-items:center;gap:10px;padding:10px 14px;border-bottom:1px solid #3d5a50}
      #counterPanel .cp-head b{display:block;font-size:17px}#counterPanel .cp-head small{color:#cfe3d4}
      #counterPanel .cp-stat{display:flex;flex-direction:column;gap:3px;align-items:flex-end}
      #counterPanel .cp-stat span{background:#29493e;border:1px solid #638275;border-radius:16px;padding:3px 10px;white-space:nowrap;font-weight:700;font-size:13px}
      #counterPanel .cp-list{overflow:auto;padding:8px 10px;display:grid;grid-template-columns:1fr 1fr;gap:6px}
      #counterPanel .cp-row{display:flex;justify-content:space-between;align-items:center;gap:8px;text-align:left;background:#1f3f36;color:#fff5db;border:1px solid #35574b;border-radius:8px;padding:8px 10px;min-height:46px;font:600 14px GCSans,system-ui;cursor:pointer}
      #counterPanel .cp-row small{display:block;font-weight:400;color:#cfe3d4;font-size:11.5px;margin-top:2px}
      #counterPanel .cp-row em{font-style:normal;color:#f0c86a;font-weight:700;white-space:nowrap}
      #counterPanel .cp-row:disabled{opacity:.45;cursor:default}
      #counterPanel .cp-row.danger{background:#4a1f1f;border-color:#8a3a3a}#counterPanel .cp-row.danger em{color:#ff9a8a}
      #counterPanel .cp-row.wide{grid-column:1/-1}
      #counterPanel .cp-msg{padding:0 14px;min-height:20px;color:#f0c86a;font-weight:600}
      #counterPanel .cp-foot{display:flex;justify-content:flex-end;padding:10px 14px;border-top:1px solid #3d5a50}
      #counterPanel .cp-foot button{background:#29493e;color:#fff5db;border:1px solid #638275;border-radius:6px;min-height:40px;padding:4px 18px;font:700 15px GCSans,system-ui}
      @media (max-width:520px){#counterPanel .cp-list{grid-template-columns:1fr}}`;
    document.head.append(st);
    addEventListener('keydown', e => { if (this.el && e.code === 'Escape') { e.preventDefault(); this.close(); } });
  }
  get open() { return !!this.el; }
  // spec: { title, sub, stats: () => [text...], rows: () => [{ label, sub, price, act, disabled, danger, wide }], near: () => bool }
  show(spec) {
    this.close(); this.spec = spec;
    const el = this.el = document.createElement('div'); el.id = 'counterPanel'; el.setAttribute('role', 'dialog'); el.setAttribute('aria-label', spec.title);
    el.innerHTML = `<div class="cp-card"><div class="cp-head"><div><b>${esc(spec.title)}</b><small>${esc(spec.sub || '')}</small></div><div class="cp-stat"></div></div>
      <div class="cp-list"></div><div class="cp-msg" aria-live="polite"></div><div class="cp-foot"><button class="cp-close">Close</button></div></div>`;
    el.querySelector('.cp-close').onclick = () => this.close();
    el.addEventListener('pointerdown', e => { if (e.target === el) this.close(); });
    document.body.append(el);
    const I = this.G.input; I?.release?.(); I?.keys?.clear?.(); I?.held?.clear?.();
    this.refresh();
  }
  say(msg) { const m = this.el?.querySelector('.cp-msg'); if (m) m.textContent = msg || ''; }
  refresh() {
    const el = this.el, S = this.spec; if (!el) return;
    el.querySelector('.cp-stat').innerHTML = (S.stats?.() || []).map(t => `<span>${esc(t)}</span>`).join('');
    const list = el.querySelector('.cp-list'); list.innerHTML = '';
    for (const r of S.rows()) {
      const b = document.createElement('button'); b.className = 'cp-row' + (r.danger ? ' danger' : '') + (r.wide ? ' wide' : ''); b.disabled = !!r.disabled;
      b.innerHTML = `<span>${esc(r.label)}${r.sub ? `<small>${esc(r.sub)}</small>` : ''}</span>${r.price != null ? `<em>${esc(typeof r.price === 'number' ? money(r.price) : r.price)}</em>` : ''}`;
      b.onclick = () => { const out = r.act?.(); if (out === 'close') this.close(); else { if (typeof out === 'string') this.say(out); this.refresh(); } };
      list.append(b);
    }
  }
  close() { this.el?.remove(); this.el = null; const S = this.spec; this.spec = null; S?.onClose?.(); }
  update() { if (this.el && this.spec?.near && !this.spec.near()) this.close(); }
}
