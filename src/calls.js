// (v1.7.15) Phone calls from the people you do jobs for, and calls you make to them.
//
// Someone rings: a card slides down at the top of the screen with their name and a double ring (made here, as
// episodes.js does), ANSWER and DECLINE on it (F / Enter or Triangle to answer, Backspace or Circle to decline). Let it
// ring out and it's a missed call: whoever it was tries again later (the caller decides: opts.onMiss). Answer, and the
// call plays out as lines under the picture, theirs and Cal's, one after another, while you carry on (on foot or
// driving: it's on the speaker). A call that offers a job ends on a choice (opts.choice: [label, fn] pairs, or a
// function giving them once the lines have played: none, and the call just ends).
// You ring them from the phone's Contacts app (phone.js): a dialling tone, then they pick up and say their piece
// (the lines can be worked out when they answer: script may be a function).
// Only one call at a time; a call waits while you're in a race, a building, a mini-game, a cutscene or a chase.
// Who you know (and so who's in Contacts) is kept in the save: me.calls.known.

export const CONTACTS = {
  trevor: { name: 'Trevor', av: 'T', col: '#8fd0ff', grad: '#5fb2ff,#1d4f8f', sub: 'Shipments' },
  mick: { name: 'Mick', av: 'M', col: '#ffc46b', grad: '#ffcd6b,#9a5a10', sub: 'Cars wanted' },
};
const RING_FOR = 20;                      // seconds before it rings out
const esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);

export class Calls {
  constructor(G) {
    this.G = G; this.queue = []; this.cur = null; this.el = null; this.ringer = null;
  }
  get me() { return this.G.brothers.me; }
  get S() { const me = this.me; return (me.calls ||= { known: {} }); }
  knows(id) { return !!this.S.known[id]; }
  meet(id) { if (!this.S.known[id]) { this.S.known[id] = this.G.world.time || 1; this.G.save?.now?.(); } }
  contacts() { return Object.keys(CONTACTS).filter(k => this.knows(k)); }
  busy() { return !!this.cur || this.queue.length > 0; }
  waiting(who) { return this.cur?.who === who || this.queue.some(c => c.who === who); }
  // ---------------------------------------------------------------- making calls happen
  // someone rings you (when you're free): script is [[who, text], ...] ('them' or 'me'), or a function returning it
  ring(who, script, opts = {}) { if (this.waiting(who)) return false; this.queue.push({ who, script, opts, kind: 'in' }); return true; }
  // you ring them (from Contacts): straight away if you can, else a word why not
  dial(who, script, opts = {}) {
    if (this.cur) { this.G.hud?.toast?.('You’re already on a call', 2); return false; }
    if (!this.free(this.me, true)) { this.G.hud?.toast?.('Not now', 1.6); return false; }
    this.begin({ who, script, opts, kind: 'out' }); return true;
  }
  // free to take a call: not mid-scene, mid-race, inside, in a mini-game or with the police on you (dialling: the police
  // don't stop you)
  free(me, dialling = false) {
    const G = this.G, E = G.episodes;
    return !!me && !me.inside && !G.racing?.active && !G.flight?.active && !G.drone?.active && !G.fishing?.active && !G.garage?.open && !G.dealers?.open &&
      !G.shipment?.active && !G.ufo?.scene && !E?.scene && E?.st !== 'ring' && !E?.hold && !G.parachute?.state && !G.wanted?.hold &&
      (dialling || !(G.wanted?.level > 0)) && !G.loading?.active && !G._needGround && !G.trevor?.inYard?.();
  }
  begin(c) {
    this.cur = c; c.t = 0; c.i = -1; c.lineT = 0;
    const C = CONTACTS[c.who] || { name: c.who, av: '?', grad: '#888,#333' }, E = this.ui();
    E.call.querySelector('.av').textContent = C.av; E.call.querySelector('.av').style.background = `radial-gradient(circle at 35% 30%,${C.grad})`;
    E.call.querySelector('.nm').textContent = this.knows(c.who) ? C.name : (c.opts.unknown || 'Unknown number');
    E.call.classList.remove('live'); E.call.classList.add('on');
    if (c.kind === 'in') { c.st = 'ring'; E.call.querySelector('.st').textContent = 'Incoming call…'; this.ringTone(true); this.G.haptics?.rumble?.(0.35, 0.2, 380); }
    else { c.st = 'dial'; E.call.classList.add('live'); E.call.querySelector('.st').textContent = 'Calling…'; this.dialTone(true); }
  }
  answer() {
    const c = this.cur; if (!c || c.st !== 'ring') return;
    this.ringTone(false); this.talk(c);
  }
  decline(missed = false) {
    const c = this.cur; if (!c || c.st !== 'ring') return;
    this.ringTone(false); this.end();
    const C = CONTACTS[c.who], name = this.knows(c.who) ? C?.name : 'Unknown number';
    this.G.hud?.banner?.(`${missed ? 'Missed call' : 'Call declined'} · ${name}`, 'clear', 3);
    c.opts.onMiss?.(missed);
  }
  talk(c) {
    c.st = 'talk'; c.t = 0; c.i = -1; c.lineT = 0.5;
    if (typeof c.script === 'function') c.script = c.script() || [];
    const E = this.ui(); E.call.classList.add('live'); E.call.querySelector('.st').textContent = 'On the call · 00:00';
    c.opts.onAnswer?.();
  }
  end() {
    const c = this.cur; this.cur = null;
    this.ringTone(false); this.dialTone(false);
    const E = this.el; if (E) { E.call.classList.remove('on', 'live'); E.sub.style.opacity = 0; E.pick.classList.remove('on'); }
    return c;
  }
  // ---------------------------------------------------------------- per frame
  update(dt) {
    const me = this.me; if (!me) return;
    if (this._ringing) this.ringStep();
    let c = this.cur;
    if (!c) {
      if (this.queue.length && this.free(me) && (this._gap = (this._gap || 0) - dt) <= 0) { this._gap = 4; this.begin(this.queue.shift()); }
      return;
    }
    c.t += dt;
    if (c.st === 'ring') {
      if (c.t > 2.5 && !c.hinted) { c.hinted = true; this.G.hud?.banner?.(`${this.knows(c.who) ? CONTACTS[c.who]?.name : 'Unknown number'} calling · F / Triangle to answer, Backspace / Circle to decline`, 'clear', 6); }
      if (c.t > RING_FOR) this.decline(true);
      return;
    }
    if (c.st === 'dial') { if (c.t > 2.6) { this.dialTone(false); this.talk(c); } return; }
    if (c.st === 'pick') return;
    // talking: the lines in turn, each up long enough to read
    const s = Math.floor(c.t), E = this.el; E.call.querySelector('.st').textContent = 'On the call · ' + String(Math.floor(s / 60)).padStart(2, '0') + ':' + String(s % 60).padStart(2, '0');
    if ((c.lineT -= dt) > 0) return;
    c.i++;
    const L = c.script[c.i];
    if (!L) {
      const ch = typeof c.opts.choice === 'function' ? c.opts.choice() : c.opts.choice;
      if (ch?.length) { c.choices = ch; this.choose(c); return; }
      this.end(); c.opts.onEnd?.(); return;
    }
    this.line(c, L);
    c.lineT = Math.min(7, 1.3 + L[1].length * 0.052);
  }
  line(c, [who, text]) {
    const E = this.ui(), C = CONTACTS[c.who] || { name: c.who, col: '#fff' }, me = this.me;
    const name = who === 'me' ? (me.short || 'Cal') : this.knows(c.who) ? C.name : (c.opts.unknown || 'Caller');
    E.sub.innerHTML = `<b style="color:${who === 'me' ? '#d8e4ee' : C.col}">${esc(name.toUpperCase())}</b><i>(on the phone) </i>${esc(text)}`;
    E.sub.style.opacity = 1;
    this.blip(who === 'me' ? 0.8 : 1);
  }
  // the end of an offer: the buttons (and keys: F / Enter the first, Backspace the last)
  choose(c) {
    c.st = 'pick'; const E = this.ui(), P = E.pick; P.innerHTML = '';
    c.choices.forEach(([label, f], k) => {
      const b = document.createElement('button'); b.textContent = label;
      b.onclick = e => { e.stopPropagation(); this.picked(k); };
      P.appendChild(b);
    });
    P.classList.add('on');
  }
  picked(k) {
    const c = this.cur; if (!c || c.st !== 'pick') return;
    const opt = c.choices[k]; this.el.pick.classList.remove('on');
    const reply = opt?.[1]?.();   // (a choice can give the last word: [[who, text], ...])
    if (reply?.length) { c.script = reply; c.i = -1; c.lineT = 0.2; c.st = 'talk'; c.opts = { ...c.opts, choice: null }; c.choices = null; return; }
    this.end(); c.opts.onEnd?.();
  }
  // ---------------------------------------------------------------- the Use button (interiors.js asks) and keys
  promptFor(me) {
    const c = this.cur; if (!c) return null;
    if (c.st === 'ring') return { text: `Answer the phone · ${this.knows(c.who) ? CONTACTS[c.who]?.name : 'Unknown number'}`, act: 'callAnswer', d: 0 };
    if (c.st === 'pick') return { text: c.choices[0][0], act: 'callPick0', d: 0 };
    return null;
  }
  act(p) {
    if (p.act === 'callAnswer') { this.answer(); return true; }
    if (p.act === 'callPick0') { this.picked(0); return true; }
    return false;
  }
  keys() {
    if (this._keys) return; this._keys = true;
    addEventListener('keydown', e => {
      const c = this.cur; if (!c || e.repeat) return;
      const yes = e.code === 'KeyF' || e.code === 'Enter', no = e.code === 'Backspace';
      if (!yes && !no) return;
      if (c.st === 'ring') { if (yes) { this.G.input?.pressed?.delete?.('use'); this.G.input?.held?.delete?.('use'); this.answer(); } else { e.preventDefault(); this.decline(); } }
      else if (c.st === 'pick') { this.G.input?.pressed?.delete?.('use'); if (yes) this.picked(0); else { e.preventDefault(); this.picked(c.choices.length - 1); } }
    });
  }
  // (the controller: controller.js answers, declines and picks)
  // ---------------------------------------------------------------- the screen
  ui() {
    if (this.el) return this.el;
    const css = document.createElement('style');
    css.textContent = `
.cl-call{position:fixed;top:5vh;left:50%;transform:translate(-50%,-150%);z-index:63;width:min(360px,84vw);padding:13px 15px;border-radius:22px;
 background:linear-gradient(160deg,rgba(28,32,40,.95),rgba(12,14,18,.95));box-shadow:0 10px 40px rgba(0,0,0,.55);border:1px solid rgba(255,255,255,.08);
 display:flex;align-items:center;gap:12px;font:500 14px/1.25 'Segoe UI',Arial,sans-serif;color:#eef;transition:transform .5s cubic-bezier(.2,.8,.2,1)}
.cl-call.on{transform:translate(-50%,0)}
.cl-call .av{width:48px;height:48px;border-radius:50%;flex:none;display:grid;place-items:center;font:800 21px Arial;color:#10141a}
.cl-call .nm{font-weight:800;font-size:17px;letter-spacing:.02em}.cl-call .st{opacity:.7;font-size:13px;margin-top:2px}
.cl-call button{flex:none;width:50px;height:50px;border-radius:50%;border:0;color:#fff;font:800 10px Arial;cursor:pointer}
.cl-call .dec{margin-left:auto;background:#d8352a}.cl-call .ans{margin-left:8px;background:#1fb35a;animation:clPulse 1.2s infinite}
.cl-call.live button{display:none}
@keyframes clPulse{0%{box-shadow:0 0 0 0 rgba(31,179,90,.7)}70%{box-shadow:0 0 0 14px rgba(31,179,90,0)}100%{box-shadow:0 0 0 0 rgba(31,179,90,0)}}
.cl-sub{position:fixed;left:50%;bottom:16vh;transform:translateX(-50%);max-width:min(760px,86vw);z-index:62;pointer-events:none;text-align:center;
 font:600 clamp(15px,2.3vw,20px)/1.35 'Segoe UI',Arial,sans-serif;color:#f4f4f2;text-shadow:0 2px 3px #000,0 0 10px rgba(0,0,0,.8);opacity:0;transition:opacity .18s}
.cl-sub b{font-weight:800;letter-spacing:.04em;margin-right:.45em}.cl-sub i{opacity:.7;font-style:italic}
.cl-pick{position:fixed;left:50%;bottom:7vh;transform:translateX(-50%);z-index:63;display:none;gap:10px}
.cl-pick.on{display:flex}
.cl-pick button{font:700 14px 'Segoe UI',Arial,sans-serif;letter-spacing:.06em;padding:12px 20px;border-radius:24px;border:1px solid rgba(255,255,255,.35);background:rgba(10,14,20,.78);color:#fff;cursor:pointer}
.cl-pick button:first-child{background:#1fb35a;border-color:#1fb35a}`;
    document.head.appendChild(css);
    const mk = (cls, html = '') => { const e = document.createElement('div'); e.className = cls; e.innerHTML = html; document.body.appendChild(e); return e; };
    this.el = {
      call: mk('cl-call', '<div class="av"></div><div><div class="nm"></div><div class="st"></div></div><button class="dec">DECLINE</button><button class="ans">ANSWER</button>'),
      sub: mk('cl-sub'), pick: mk('cl-pick'),
    };
    this.el.call.querySelector('.ans').onclick = e => { e.stopPropagation(); this.answer(); };
    this.el.call.querySelector('.dec').onclick = e => { e.stopPropagation(); this.decline(); };
    this.keys();
    return this.el;
  }
  // ---------------------------------------------------------------- the sounds: a British double ring, a dialling tone
  tone(freqs) {
    const au = this.G.audio, A = au?.ctx; if (!A) return null;
    const g = A.createGain(), lp = A.createBiquadFilter(); g.gain.value = 0; lp.type = 'lowpass'; lp.frequency.value = 2600;
    const o = freqs.map(f => { const x = A.createOscillator(); x.type = 'sine'; x.frequency.value = f; x.connect(lp); x.start(); return x; });
    lp.connect(g); g.connect(au.bus?.dialogue || au.master);
    return { g, o, next: A.currentTime + 0.1, A };
  }
  stopTone(R) { if (!R) return; try { R.g.gain.cancelScheduledValues(0); R.g.gain.setTargetAtTime(0, R.A.currentTime, 0.02); for (const o of R.o) o.stop(R.A.currentTime + 0.2); } catch { } }
  ringTone(on) { if (!on) { this.stopTone(this.ringer); this.ringer = null; this._ringing = false; return; } if (!this.ringer) { this.ringer = this.tone([400, 450]); this._ringing = true; this._pat = 'ring'; } }
  dialTone(on) { if (!on) { this.stopTone(this.ringer); this.ringer = null; this._ringing = false; return; } if (!this.ringer) { this.ringer = this.tone([400, 450]); this._ringing = true; this._pat = 'dial'; } }
  ringStep() {
    const R = this.ringer; if (!R) return;
    if (R.A.currentTime + 0.5 < R.next) return;
    const t = R.next, g = R.g.gain, v = this._pat === 'dial' ? 0.05 : 0.1;
    for (const [a, b] of [[0, 0.4], [0.6, 1.0]]) { g.setValueAtTime(0, t + a); g.linearRampToValueAtTime(v, t + a + 0.015); g.setValueAtTime(v, t + b - 0.02); g.linearRampToValueAtTime(0, t + b); }
    R.next = t + 3;
    if (this._pat === 'ring') this.G.haptics?.rumble?.(0.3, 0.15, 300);
  }
  // a soft murmur as each line starts, so a call isn't silent
  blip(k) {
    const A = this.G.audio?.ctx, au = this.G.audio; if (!A) return;
    try {
      const o = A.createOscillator(), g = A.createGain(), t = A.currentTime;
      o.type = 'triangle'; o.frequency.setValueAtTime(220 * k, t); o.frequency.linearRampToValueAtTime(180 * k, t + 0.12);
      g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(0.025, t + 0.02); g.gain.linearRampToValueAtTime(0, t + 0.14);
      o.connect(g); g.connect(au.bus?.dialogue || au.master); o.start(t); o.stop(t + 0.16);
    } catch { }
  }
}
