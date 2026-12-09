// The pub games (interiors.js opens them at the oche, the pool table and the fruit machine): darts and pool
// against one of the regulars, for fun or for a stake, and a fruit machine. Each plays full screen on a canvas,
// by touch or mouse. Winnings and stakes come out of the brother's cash (food.js).
import { cash, spend } from './food.js';

const REGULARS = ['Dave', 'Shaz', 'Big Mick', 'Tina', 'Raj', 'Kev', 'Lorraine', 'Gaz', 'Bev', 'Tommo', 'Jan', 'Wayne'];
const money = v => '£' + (Math.round(v * 100) / 100).toFixed(2).replace(/\.00$/, '');
const gauss = () => { let u = 0, v = 0; while (!u) u = Math.random(); while (!v) v = Math.random(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v); };

export class PubGames {
  constructor(G) { this.G = G; this.el = null; this.game = null; this.raf = 0; }
  get open() { return !!this.el; }
  // the frame round every game: title, cash, a canvas, a row of buttons, Leave
  frame(title) {
    this.close();
    const el = this.el = document.createElement('div'); el.id = 'gamePanel';
    el.innerHTML = `<div class="gp-top"><b>${title}</b><span class="gp-msg"></span><span class="gp-cash"></span><button class="gp-x">Leave</button></div><canvas></canvas><div class="gp-btns"></div>`;
    document.body.appendChild(el);
    el.querySelector('.gp-x').onclick = () => this.close();
    this.cv = el.querySelector('canvas'); this.ctx = this.cv.getContext('2d');
    this.btns = el.querySelector('.gp-btns'); this.msgEl = el.querySelector('.gp-msg'); this.cashEl = el.querySelector('.gp-cash');
    const loop = t => { if (!this.el) return; this.size(); this.game?.frame(t / 1000); this.cashEl.textContent = `${this.me.short}: ${money(cash(this.me))}`; this.raf = requestAnimationFrame(loop); };
    this.raf = requestAnimationFrame(loop);
  }
  size() {
    const cv = this.cv, r = cv.getBoundingClientRect(), dpr = Math.min(2, devicePixelRatio || 1);
    const w = Math.round(r.width * dpr), h = Math.round(r.height * dpr);
    if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; }
    this.W = r.width; this.H = r.height; this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }
  msg(t) { if (this.msgEl.textContent !== t) this.msgEl.textContent = t; }
  buttons(list) {
    this.btns.innerHTML = '';
    for (const [label, fn, cls] of list) { const b = document.createElement('button'); b.textContent = label; if (cls) b.className = cls; b.onclick = fn; this.btns.appendChild(b); }
  }
  close() { cancelAnimationFrame(this.raf); this.el?.remove(); this.el = null; this.game?.stop?.(); this.game = null; }
  get me() { return this.G.brothers.me; }
  // a stake, then the game
  start(kind, site) {
    this.site = site;
    const name = REGULARS[Math.floor(Math.random() * REGULARS.length)];
    if (kind === 'fruit') { this.frame(`Fruit machine · ${site.name}`); this.game = new Fruit(this); return; }
    this.frame(`${kind === 'darts' ? 'Darts' : 'Pool'} with ${name} · ${site.name}`);
    const go = stake => {
      if (stake && !spend(this.me, stake)) { this.G.hud?.toast?.('Not enough cash for that'); return; }
      this.game = kind === 'darts' ? new Darts(this, name, stake, this.dartsMode || '301') : new Pool(this, name, stake);
    };
    const sk = skillOf(name), mode = () => this.dartsMode || (this.dartsMode = '301');
    const what = () => kind === 'darts' ? (mode() === '301' ? '301, double out' : 'high score, three rounds') : 'eight-ball';
    this.game = { frame: () => { const c = this.ctx; c.fillStyle = '#16241f'; c.fillRect(0, 0, this.W, this.H); c.fillStyle = '#fcf5db'; c.font = '700 18px GCSans,system-ui'; c.textAlign = 'center'; c.fillText(`${name} fancies a game of ${kind} (${what()}).`, this.W / 2, this.H / 2 - 22); c.font = '14px GCSans,system-ui'; c.fillStyle = '#cfe3d4'; c.fillText(`${name} is ${sk.word} at it.`, this.W / 2, this.H / 2 + 4); c.fillText('Play for fun, or put some money on it (winner takes both stakes).', this.W / 2, this.H / 2 + 26); } };
    this.msg('');
    const btns = () => this.buttons([['Just for fun', () => go(0)], ['£5 on it', () => go(5)], ['£20 on it', () => go(20)],
      ...(kind === 'darts' ? [[mode() === '301' ? 'Game: 301' : 'Game: high score', () => { this.dartsMode = mode() === '301' ? 'high' : '301'; btns(); }, 'on']] : [])]);
    btns();
  }
  // the end of a game with a stake: the winner takes both
  settle(won, stake, name) {
    if (stake) { if (won) this.me.cash = cash(this.me) + stake * 2; }
    this.G.hud?.toast?.(won ? `You beat ${name}${stake ? ` and win ${money(stake * 2)}` : ''}!` : `${name} wins${stake ? `: ${money(stake)} gone` : ''}.`, 4);
  }
}

// ---------------------------------------------------------------- darts: nine darts each, highest score wins
const ORDER = [20, 1, 18, 4, 13, 6, 10, 15, 2, 17, 3, 19, 7, 16, 8, 11, 14, 9, 12, 5];
export function dartScore(x, y) {   // mm from the bull, y up
  const r = Math.hypot(x, y);
  if (r <= 6.35) return { s: 50, label: 'Bull' };
  if (r <= 15.9) return { s: 25, label: '25' };
  if (r > 170) return { s: 0, label: 'Miss' };
  const deg = (90 - Math.atan2(y, x) * 180 / Math.PI + 9 + 720) % 360, n = ORDER[Math.floor(deg / 18) % 20];
  const m = r >= 99 && r <= 107 ? 3 : r >= 162 ? 2 : 1;
  return { s: n * m, label: (m === 3 ? 'T' : m === 2 ? 'D' : '') + n };
}
// where to aim for a bed ('T20', 'D16', 'S5' the big single, 'Bull', '25'), in mm from the bull, y up
export function aimPoint(t) {
  if (t === 'Bull') return [0, 0]; if (t === '25') return [0, 11];
  const m = t[0], n = +t.slice(1), i = ORDER.indexOf(n), a = i * 18 * Math.PI / 180, r = m === 'T' ? 103 : m === 'D' ? 166 : 135;
  return [Math.sin(a) * r, Math.cos(a) * r];
}
// the checkout a darts player would go for from n (2 to 170): up to three darts, the last a double or the bull;
// fewest darts, then the favourite doubles (D20, D16, D8...), set up with the big trebles. null if there isn't one
const DBL_PREF = [20, 16, 8, 18, 12, 10, 4, 14, 6, 2, 19, 17, 15, 13, 11, 9, 7, 5, 3, 1];
let _co = null;
export function checkout(n) {
  if (!_co) {
    _co = new Map();
    const beds = [];
    for (let k = 1; k <= 20; k++) beds.push(['T' + k, 3 * k, k >= 17 ? (20 - k) * 2 : 30 + (20 - k)], ['S' + k, k, 8 + (20 - k)], ['D' + k, 2 * k, 60]);
    beds.push(['25', 25, 45], ['Bull', 50, 50]);
    const fin = [...DBL_PREF.map((k, i) => ['D' + k, 2 * k, i * 3]), ['Bull', 50, 40]];
    const put = (v, darts, cost) => { const o = _co.get(v); if (!o || cost < o.cost) _co.set(v, { darts, cost }); };
    for (const [f, fv, fc] of fin) {
      put(fv, [f], 1000 + fc);
      for (const [a, av, ac] of beds) { put(av + fv, [a, f], 2000 + ac + fc); for (const [b, bv, bc] of beds) put(av + bv + fv, [a, b, f], 3000 + ac + bc + fc); }
    }
  }
  const o = _co.get(n); return n >= 2 && n <= 170 && o ? o.darts : null;
}
// a regular's eye: the spread of their darts (mm) and a word for it, steady for each name
export function skillOf(name) {
  let h = 0; for (const ch of name) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
  const sd = 13 + (h % 13);
  return { sd, word: sd < 17 ? 'handy' : sd < 21 ? 'decent' : 'hopeless' };
}
class Darts {
  constructor(host, name, stake, mode = '301') {
    this.h = host; this.name = name; this.stake = stake; this.mode = mode; this.skill = skillOf(name);
    this.rem = [301, 301]; this.turnStart = 301; this.last = ['', ''];
    this.scores = [0, 0]; this.turn = 0; this.round = 1; this.thrown = []; this.aim = null; this.t0 = 0; this.cpuT = 0; this.over = false;
    const cv = host.cv, pt = e => { const r = cv.getBoundingClientRect(); return this.toMM(e.clientX - r.left, e.clientY - r.top); };
    cv.onpointerdown = e => { if (this.turn !== 0 || this.over || this.thrown.length >= 3 || this.busy) return; cv.setPointerCapture(e.pointerId); this.aim = pt(e); };
    cv.onpointermove = e => { if (this.aim) this.aim = pt(e); };
    cv.onpointerup = cv.onpointercancel = () => { if (!this.aim) return; const w = this.wob || this.aim; this.throwAt(w[0], w[1], 6 + (host.me.drunk || 0) * 1.5); this.aim = null; };
    host.buttons([]);
    host.msg(mode === '301' ? 'From 301 down to nothing, finishing on a double. Hold where you want to aim (it sways), let go to throw.' : 'Your darts: hold where you want to aim (it sways), let go to throw.');
  }
  get geom() { const R = Math.min(this.h.W * 0.62, this.h.H) / 2 - 10; return { cx: Math.min(this.h.W * 0.36, this.h.W - R - 190) + 4, cy: this.h.H / 2, k: R / 225 }; }
  toMM(px, py) { const g = this.geom; return [(px - g.cx) / g.k, -(py - g.cy) / g.k]; }
  throwAt(x, y, sd) {
    // the dart flies in from the thrower's hand and lands a moment later (the score counts when it sticks)
    const tx = x + gauss() * sd, ty = y + gauss() * sd, sc = dartScore(tx, ty);
    const d = { x: tx, y: ty, ...sc, who: this.turn, t0: performance.now() / 1000, lean: (Math.random() - 0.5) * 0.5, landed: false };
    this.thrown.push(d);
    setTimeout(() => {
      if (this.h.game !== this) return;   // (left the game while it flew)
      d.landed = true; d.tl = performance.now() / 1000; this.shake = 0.09;
      if (this.mode === '301') {
        if (this.done) return;
        const left = this.rem[d.who] - sc.s, dbl = sc.label[0] === 'D' || sc.label === 'Bull';
        if (left < 0 || left === 1 || (left === 0 && !dbl)) {
          // bust: the turn's darts don't count, and it's over
          this.rem[d.who] = this.turnStart; this.done = true; this.pop = { text: 'BUST', x: 0, y: 0, t: d.tl, big: true, centre: true };
          if (!this.busy) { this.busy = true; setTimeout(() => this.next(), 1400); }
          return;
        }
        this.rem[d.who] = left;
        if (left === 0) { this.done = true; this.winner = d.who; this.pop = { text: `GAME SHOT · ${sc.label}`, x: 0, y: 0, t: d.tl, big: true, centre: true }; if (!this.busy) { this.busy = true; setTimeout(() => this.next(), 1600); } return; }
      } else this.scores[d.who] += sc.s;
      const me = this.h.me; this.h.G.audio?.shot?.('wood', me.x, me.z, sc.s ? 0.35 : 0.2, me.y + 1.6);
      this.pop = { text: sc.s ? `${sc.label}${sc.label !== String(sc.s) && sc.s !== 25 && sc.s !== 50 ? ' · ' + sc.s : ''}` : 'Miss', x: tx, y: ty, t: d.tl, big: sc.s >= 50 };
      const turn = this.thrown.filter(q => q.who === d.who && q.landed).reduce((a, q) => a + q.s, 0);
      if (this.thrown.length >= 3 && turn === 180) this.pop = { text: 'ONE HUNDRED AND EIGHTY!', x: 0, y: 0, t: d.tl, big: true, centre: true };
    }, 230);
    if (this.thrown.length >= 3) { this.busy = true; setTimeout(() => this.next(), 1600); }
  }
  next() {
    if (this.h.game !== this) return;
    this.busy = false;
    const turnPts = this.thrown.filter(q => q.landed).reduce((a, q) => a + q.s, 0);
    if (this.mode === '301') this.last[this.turn] = this.rem[this.turn] === this.turnStart && turnPts ? 'bust' : String(turnPts);
    this.thrown = []; this.done = false;
    if (this.mode === '301' && this.winner != null) {
      this.over = true; const won = this.winner === 0; this.h.settle(won, this.stake, this.name);
      this.h.buttons([['Play again', () => this.h.start('darts', this.h.site)], ['Done', () => this.h.close()]]);
      this.h.msg(won ? 'Game shot, and the match!' : `${this.name} checks out.`); return;
    }
    if (this.turn === 1) this.round++;
    this.turn = 1 - this.turn; this.turnStart = this.rem[this.turn];
    if (this.mode === '301') {
      const co = checkout(this.rem[this.turn]);
      this.h.msg(this.turn === 0 ? `Your darts: ${this.rem[0]} left${co ? ' · ' + co.join(' ') : ''}.` : `${this.name} needs ${this.rem[1]}…`);
      if (this.turn === 1) this.cpuT = performance.now() / 1000 + 1;
      return;
    }
    if (this.round > 3) { this.over = true; const won = this.scores[0] > this.scores[1]; this.h.settle(won, this.stake, this.name); this.h.buttons([['Play again', () => this.h.start('darts', this.h.site)], ['Done', () => this.h.close()]]); this.h.msg(this.scores[0] === this.scores[1] ? 'A draw!' : won ? 'You win!' : `${this.name} wins.`); if (this.scores[0] === this.scores[1] && this.stake) this.h.me.cash = cash(this.h.me) + this.stake; return; }
    this.h.msg(this.turn === 0 ? `Round ${this.round}: your darts.` : `${this.name} steps up…`);
    if (this.turn === 1) this.cpuT = performance.now() / 1000 + 1;
  }
  // what the regular goes for: in 301 the checkout when there is one, a set-up single onto a double when low, the
  // treble 20 otherwise (the 19s when the 20 bed is blocked by their own darts); in high score, the treble 20
  cpuTarget() {
    if (this.mode !== '301') return Math.random() < 0.1 ? 'Bull' : 'T20';
    const r = this.rem[1], left = 3 - this.thrown.length, co = checkout(r);
    if (co && co.length <= left) return co[0];
    if (r <= 60) { for (const d of [32, 40, 16, 8, 24, 36]) { const s = r - d; if (s >= 1 && s <= 20) return 'S' + s; } return r > 40 ? 'S' + Math.min(20, r - 40) : 'S1'; }
    if (co && r <= 100) return co[0];
    return this.thrown.filter(q => q.label === 'T20' || q.label === '20').length >= 2 && Math.random() < 0.4 ? 'T19' : 'T20';
  }
  // the board, drawn once per size onto its own canvas: sisal fibres, the wire spider, the number ring
  boardCanvas(g) {
    const R = 228 * g.k, key = Math.round(R);
    if (this._bc && this._bk === key) return this._bc;
    const dpr = Math.min(2, devicePixelRatio || 1), S = Math.ceil(R * 2 + 8), cv = document.createElement('canvas');
    cv.width = S * dpr; cv.height = S * dpr; const c = cv.getContext('2d'); c.scale(dpr, dpr);
    const cx = S / 2, cy = S / 2, k = g.k;
    const seg = (r0, r1, i, col) => { const a0 = (90 - (i * 18 - 9)) * Math.PI / 180, a1 = (90 - (i * 18 + 9)) * Math.PI / 180; c.beginPath(); c.arc(cx, cy, r1 * k, -a0, -a1); c.arc(cx, cy, r0 * k, -a1, -a0, true); c.closePath(); c.fillStyle = col; c.fill(); };
    // the black surround and its bevel
    let gr = c.createRadialGradient(cx - R * 0.2, cy - R * 0.25, R * 0.2, cx, cy, R); gr.addColorStop(0, '#2a2a2a'); gr.addColorStop(1, '#0b0b0b');
    c.fillStyle = gr; c.beginPath(); c.arc(cx, cy, 226 * k, 0, 7); c.fill();
    for (let i = 0; i < 20; i++) { const dark = i % 2 === 0; seg(15.9, 99, i, dark ? '#1d1b19' : '#eadcb8'); seg(99, 107, i, dark ? '#b8261c' : '#1f7a40'); seg(107, 162, i, dark ? '#1d1b19' : '#eadcb8'); seg(162, 170, i, dark ? '#b8261c' : '#1f7a40'); }
    c.fillStyle = '#1f7a40'; c.beginPath(); c.arc(cx, cy, 15.9 * k, 0, 7); c.fill(); c.fillStyle = '#b8261c'; c.beginPath(); c.arc(cx, cy, 6.35 * k, 0, 7); c.fill();
    // sisal: thousands of tiny fibre flecks, lighter and darker, only on the playing area
    c.save(); c.beginPath(); c.arc(cx, cy, 170 * k, 0, 7); c.clip();
    for (let n = 0; n < 5200; n++) { const a = Math.random() * 6.283, r = Math.sqrt(Math.random()) * 170 * k; c.fillStyle = Math.random() < 0.5 ? 'rgba(255,255,255,0.09)' : 'rgba(0,0,0,0.12)'; c.fillRect(cx + Math.cos(a) * r, cy + Math.sin(a) * r, 1.2, 1.2); }
    gr = c.createRadialGradient(cx - R * 0.25, cy - R * 0.3, 0, cx, cy, 170 * k); gr.addColorStop(0, 'rgba(255,250,235,0.12)'); gr.addColorStop(1, 'rgba(0,0,0,0.18)'); c.fillStyle = gr; c.fillRect(0, 0, S, S);
    c.restore();
    // the spider: silver wire round the rings and between the segments
    c.strokeStyle = '#d8dadc'; c.lineWidth = Math.max(0.8, 1.1 * k * 2);
    for (const r of [6.35, 15.9, 99, 107, 162, 170]) { c.beginPath(); c.arc(cx, cy, r * k, 0, 7); c.stroke(); }
    for (let i = 0; i < 20; i++) { const a = (90 - (i * 18 + 9)) * Math.PI / 180; c.beginPath(); c.moveTo(cx + Math.cos(a) * 15.9 * k, cy - Math.sin(a) * 15.9 * k); c.lineTo(cx + Math.cos(a) * 170 * k, cy - Math.sin(a) * 170 * k); c.stroke(); }
    // the number ring: chrome numbers round the outside
    c.fillStyle = '#e9ecef'; c.font = `800 ${Math.max(10, 24 * k)}px GCSans,system-ui`; c.textAlign = 'center'; c.textBaseline = 'middle';
    ORDER.forEach((n, i) => { const a = (90 - i * 18) * Math.PI / 180, x = cx + Math.cos(a) * 196 * k, y = cy - Math.sin(a) * 196 * k; c.save(); c.translate(x, y); c.rotate(-a + Math.PI / 2); c.fillText(n, 0, 0); c.restore(); });
    this._bc = cv; this._bk = key; this._bs = S; return cv;
  }
  // a dart seen from the oche, a little below and to the right: steel tip in the board, barrel, shaft and flights
  // standing out towards you (bigger and further out while it's in the air)
  drawDart(c, x, y, scale, col, lean, wob = 0) {
    const L = 30 * scale, ang = -2.0 + lean + wob, ux = Math.cos(ang), uy = Math.sin(ang);
    const px = -uy, py = ux, P = (a, b) => [x + ux * a + px * b, y + uy * a + py * b];
    // its shadow on the board
    c.fillStyle = 'rgba(0,0,0,0.35)'; c.beginPath(); const s0 = [x + 3 * scale, y + 2 * scale]; c.moveTo(...s0); c.lineTo(s0[0] + ux * L * 0.55 + 10 * scale, s0[1] + uy * L * 0.2 + 14 * scale); c.lineTo(s0[0] + ux * L * 0.55 + 14 * scale, s0[1] + uy * L * 0.2 + 10 * scale); c.closePath(); c.fill();
    c.lineCap = 'round';
    // point, barrel (knurled tungsten), shaft
    c.strokeStyle = '#c9ccd0'; c.lineWidth = 1.6 * scale; c.beginPath(); c.moveTo(x, y); c.lineTo(...P(L * 0.12, 0)); c.stroke();
    const gb = c.createLinearGradient(...P(0, -3 * scale), ...P(0, 3 * scale)); gb.addColorStop(0, '#5d6266'); gb.addColorStop(0.45, '#e6e8ea'); gb.addColorStop(1, '#3a3e42');
    c.strokeStyle = gb; c.lineWidth = 5.5 * scale; c.beginPath(); c.moveTo(...P(L * 0.12, 0)); c.lineTo(...P(L * 0.46, 0)); c.stroke();
    c.strokeStyle = 'rgba(0,0,0,0.45)'; c.lineWidth = 0.8 * scale; for (let k = 0.17; k < 0.44; k += 0.045) { c.beginPath(); c.moveTo(...P(L * k, -2.6 * scale)); c.lineTo(...P(L * k, 2.6 * scale)); c.stroke(); }
    c.strokeStyle = '#1c1c1c'; c.lineWidth = 3 * scale; c.beginPath(); c.moveTo(...P(L * 0.46, 0)); c.lineTo(...P(L * 0.76, 0)); c.stroke();
    // flights: two wings seen edge-on-ish and one face-on, in the player's colour
    const f0 = 0.68, f1 = 1.0;
    for (const [w, shade] of [[9, 1], [-6, 0.75], [4, 0.55]]) {
      c.fillStyle = shade === 1 ? col : shade > 0.6 ? col + 'cc' : col + '99';
      c.beginPath(); c.moveTo(...P(L * f0, 0)); c.lineTo(...P(L * (f0 + 0.08), w * scale)); c.lineTo(...P(L * f1, w * scale * 1.05)); c.lineTo(...P(L * f1, 0)); c.closePath(); c.fill();
      c.strokeStyle = 'rgba(0,0,0,0.4)'; c.lineWidth = 0.7 * scale; c.stroke();
    }
    c.lineCap = 'butt';
  }
  frame(t) {
    const c = this.h.ctx, { W, H } = this.h, g = this.geom;
    // the opponent: aims for treble 20 (the bull now and then), a pub player's scatter
    if (this.turn === 1 && !this.over && !this.busy && !this.done && t > this.cpuT && this.thrown.length < 3) { this.cpuT = t + 1.1; const [ax, ay] = aimPoint(this.cpuTarget()); this.throwAt(ax, ay, this.skill.sd); }
    // the sway: a slow figure of eight round your finger
    const amp = 13 + (this.h.me.drunk || 0) * 4;
    this.wob = this.aim ? [this.aim[0] + Math.sin(t * 1.9) * amp, this.aim[1] + Math.sin(t * 3.1 + 1) * amp * 0.8] : null;
    const now = performance.now() / 1000;
    // the wall: dark wood panelling, the cabinet with its doors open, a spotlight on the board
    let gr = c.createLinearGradient(0, 0, W, 0); gr.addColorStop(0, '#24170f'); gr.addColorStop(0.5, '#3a2617'); gr.addColorStop(1, '#22160e');
    c.fillStyle = gr; c.fillRect(0, 0, W, H);
    c.strokeStyle = 'rgba(0,0,0,0.25)'; c.lineWidth = 2; for (let x = 0; x < W; x += 46) { c.beginPath(); c.moveTo(x, 0); c.lineTo(x, H); c.stroke(); }
    const sh = this.shake > 0 ? (this.shake -= 1 / 60, Math.sin(now * 90) * 2.2) : 0;
    const R = 228 * g.k, cab = R * 1.18;
    c.fillStyle = '#4a2d18'; c.fillRect(g.cx - cab, g.cy - cab, cab * 2, cab * 2);
    c.fillStyle = '#2b1a0e'; c.fillRect(g.cx - cab + 8, g.cy - cab + 8, cab * 2 - 16, cab * 2 - 16);
    for (const sgn of [-1, 1]) { c.fillStyle = '#5a3820'; c.fillRect(g.cx + sgn * cab - (sgn < 0 ? cab * 0.55 : 0), g.cy - cab, cab * 0.55, cab * 2); c.strokeStyle = '#2b1a0e'; c.lineWidth = 3; c.strokeRect(g.cx + sgn * cab - (sgn < 0 ? cab * 0.55 : 0) + 8, g.cy - cab + 8, cab * 0.55 - 16, cab * 2 - 16); }
    gr = c.createRadialGradient(g.cx, g.cy - R * 0.4, R * 0.2, g.cx, g.cy, cab * 1.4); gr.addColorStop(0, 'rgba(255,240,200,0.18)'); gr.addColorStop(1, 'rgba(0,0,0,0)'); c.fillStyle = gr; c.fillRect(0, 0, W, H);
    const bc = this.boardCanvas(g); c.drawImage(bc, g.cx - this._bs / 2 + sh, g.cy - this._bs / 2, this._bs, this._bs);
    // the darts: in the board once landed (wobbling as they settle), in the air before
    const col = who => who ? '#3a8ee8' : '#e8b820';
    for (const d of this.thrown) {
      const bx = g.cx + d.x * g.k + sh, by = g.cy - d.y * g.k;
      if (d.landed) { const age = now - d.tl, wob = Math.sin(age * 38) * 0.22 * Math.exp(-age * 7); this.drawDart(c, bx, by, Math.max(0.7, g.k * 3), col(d.who), d.lean, wob); }
      else {
        const f = Math.min(1, (now - d.t0) / 0.23), e = f * f, sx = W * 0.62, sy = H + 60;
        const x = sx + (bx - sx) * e, y = sy + (by - sy) * e - Math.sin(f * Math.PI) * H * 0.18;
        this.drawDart(c, x, y, Math.max(0.7, g.k * 3) * (1 + (1 - f) * 2.2), col(d.who), d.lean - (1 - f) * 0.6);
      }
    }
    // the aim
    if (this.wob) { const x = g.cx + this.wob[0] * g.k, y = g.cy - this.wob[1] * g.k; c.strokeStyle = 'rgba(255,255,255,0.9)'; c.lineWidth = 2; c.beginPath(); c.arc(x, y, 9, 0, 7); c.moveTo(x - 14, y); c.lineTo(x + 14, y); c.moveTo(x, y - 14); c.lineTo(x, y + 14); c.stroke(); c.fillStyle = 'rgba(255,60,40,0.9)'; c.beginPath(); c.arc(x, y, 2, 0, 7); c.fill(); }
    // what it scored: rises and fades
    if (this.pop) {
      const a = now - this.pop.t; if (a > 1.3) this.pop = null; else {
        const x = this.pop.centre ? g.cx : g.cx + this.pop.x * g.k, y = (this.pop.centre ? g.cy : g.cy - this.pop.y * g.k) - 24 - a * 30;
        c.globalAlpha = Math.min(1, 2.2 - a * 1.7); c.font = `900 ${this.pop.big ? 28 : 20}px GCSans,system-ui`; c.textAlign = 'center'; c.lineWidth = 5; c.strokeStyle = '#000'; c.strokeText(this.pop.text, x, y); c.fillStyle = this.pop.big ? '#ffd25a' : '#ffffff'; c.fillText(this.pop.text, x, y); c.globalAlpha = 1;
      }
    }
    // the chalkboard: round, each player's total, the last three darts
    const sx = Math.min(W - 196, g.cx + cab + 20), sw = Math.max(170, W - sx - 12), sy = 14;
    c.fillStyle = '#5a3a22'; c.fillRect(sx - 8, sy - 8, sw + 16, 236); c.fillStyle = '#1c2622'; c.fillRect(sx, sy, sw, 220);
    c.fillStyle = 'rgba(255,255,255,0.04)'; for (let n = 0; n < 60; n++) c.fillRect(sx + Math.random() * sw, sy + Math.random() * 220, 18, 1);
    const chalk = (txt, x, y, size, colr = '#f2f0e6') => { c.fillStyle = colr; c.font = `700 ${size}px "Segoe Print","Bradley Hand","Comic Neue",system-ui`; c.textAlign = 'left'; c.textBaseline = 'middle'; c.fillText(txt, x, y); };
    if (this.mode === '301') {
      chalk('301 · double out', sx + 12, sy + 22, 15, '#cfe3d4');
      for (const [i, nm] of [[0, this.h.me.short], [1, this.name]]) { chalk(`${nm}  ${this.rem[i]}`, sx + 12, sy + 56 + i * 34, 22, this.turn === i && !this.over ? '#ffe28a' : '#f2f0e6'); if (this.last[i]) chalk(this.last[i], sx + sw - 46, sy + 56 + i * 34, 14, '#9fd0b0'); }
      const co = !this.over && checkout(this.rem[this.turn]);
      if (co) chalk(`Out: ${co.join(' ')}`, sx + 12, sy + 124, 14, '#ffd25a');
    } else {
      chalk(`Round ${Math.min(3, this.round)} of 3`, sx + 12, sy + 22, 15, '#cfe3d4');
      for (const [i, nm] of [[0, this.h.me.short], [1, this.name]]) chalk(`${nm}  ${this.scores[i]}`, sx + 12, sy + 62 + i * 38, 22, this.turn === i && !this.over ? '#ffe28a' : '#f2f0e6');
    }
    const ds = this.thrown.filter(q => q.landed).map(q => q.label).join('   ');
    if (ds) chalk(ds, sx + 12, sy + 146, 16, '#9fd0b0');
    if (this.stake) chalk(`${money(this.stake)} each on it`, sx + 12, sy + 178, 13, '#9fd0b0');
    if (!this.aim && this.turn === 0 && !this.over && !this.busy) chalk(`Dart ${this.thrown.length + 1} of 3`, sx + 12, sy + 204, 13, '#cfe3d4');
  }
}

// ---------------------------------------------------------------- pool: UK eight-ball, reds against yellows
const TL = 1.9, TW = 0.95, BR = 0.0254, POCKETS = [[0, 0, 0.072], [TL / 2, -0.012, 0.062], [TL, 0, 0.072], [0, TW, 0.072], [TL / 2, TW + 0.012, 0.062], [TL, TW, 0.072]];
export class PoolSim {
  constructor() {
    this.balls = [{ id: 0, c: 'cue', x: TL * 0.22, y: TW / 2, vx: 0, vy: 0, in: false }];
    // the rack: apex on the foot spot, the black in the middle of the third row
    const fx = TL * 0.73, cols = ['red', 'yellow', 'red', 'yellow', 'black', 'red', 'red', 'yellow', 'red', 'yellow', 'yellow', 'red', 'yellow', 'red', 'yellow'];
    let k = 0; for (let row = 0; row < 5; row++) for (let q = 0; q <= row; q++) this.balls.push({ id: k + 1, c: cols[k++], x: fx + row * BR * 1.78, y: TW / 2 + (q - row / 2) * BR * 2.06, vx: 0, vy: 0, in: false });
  }
  get moving() { return this.balls.some(b => !b.in && (b.vx || b.vy)); }
  // spin (v1.1): y is top (follow, +) or bottom (draw, -), x side (right +), each -1..1 where the cue strikes the white
  shoot(vx, vy, spin = null) {
    const c = this.balls[0]; c.vx = vx; c.vy = vy; this.first = null; this.potted = [];
    const v = Math.hypot(vx, vy) || 1; this.spin = { x: spin?.x || 0, y: spin?.y || 0, dx: vx / v, dy: vy / v, rails: 0 };
  }
  // a copy to try a shot on (the regular's look-ahead), with fewer collision passes
  clone() { const S = new PoolSim(); S.balls = this.balls.map(b => ({ id: b.id, c: b.c, x: b.x, y: b.y, vx: b.vx, vy: b.vy, in: b.in })); S.passes = 3; return S; }
  step(dt) {
    const B = this.balls.filter(b => !b.in);
    for (const b of B) {
      const v = Math.hypot(b.vx, b.vy); if (!v) continue;
      const nv = Math.max(0, v - (0.3 + 0.1 * v) * dt); if (nv < 0.004) { b.vx = b.vy = 0; continue; }
      b.vx *= nv / v; b.vy *= nv / v; b.x += b.vx * dt; b.y += b.vy * dt;
      // into a pocket
      for (const [px, py, pr] of POCKETS) if (Math.hypot(b.x - px, b.y - py) < pr) { b.in = true; b.vx = b.vy = 0; this.potted?.push(b); break; }
      if (b.in) continue;
      // the cushions (not across the pockets' mouths)
      const nearP = POCKETS.some(([px, py, pr]) => Math.hypot(b.x - px, b.y - py) < pr + BR * 1.3);
      if (!nearP) {
        const v0 = Math.hypot(b.vx, b.vy);
        if (b.x < BR) { b.x = BR; b.vx = -b.vx * 0.78; } if (b.x > TL - BR) { b.x = TL - BR; b.vx = -b.vx * 0.78; }
        if (b.y < BR) { b.y = BR; b.vy = -b.vy * 0.78; } if (b.y > TW - BR) { b.y = TW - BR; b.vy = -b.vy * 0.78; }
        const hit = Math.hypot(b.vx, b.vy) < v0 * 0.99;
        if (hit && v0 > 0.3) this.cushions?.push(v0);
        // side on the white: off each of the first cushions it comes away at a wider or narrower angle
        if (hit && b.id === 0 && this.spin?.x && this.spin.rails < 3) { const a = this.spin.x * 0.28, ca = Math.cos(a), sa = Math.sin(a); const vx = b.vx * ca - b.vy * sa; b.vy = b.vx * sa + b.vy * ca; b.vx = vx; this.spin.x *= 0.55; this.spin.rails++; }
      } else { b.x = Math.max(-0.03, Math.min(TL + 0.03, b.x)); b.y = Math.max(-0.03, Math.min(TW + 0.03, b.y)); }
    }
    // (several passes, so a knock goes right through a pack of touching balls)
    for (let pass = 0; pass < (this.passes || 6); pass++) for (let i = 0; i < B.length; i++) for (let j = i + 1; j < B.length; j++) {
      const a = B[i], b = B[j];
      if (!a.vx && !a.vy && !b.vx && !b.vy) continue;   // (two balls at rest: nothing to do)
      const dx = b.x - a.x, dy = b.y - a.y; if (Math.abs(dx) >= BR * 2 || Math.abs(dy) >= BR * 2) continue;
      const d = Math.hypot(dx, dy);
      if (d >= BR * 2 || !d) continue;
      const nx = dx / d, ny = dy / d, ov = BR * 2 - d; a.x -= nx * ov / 2; a.y -= ny * ov / 2; b.x += nx * ov / 2; b.y += ny * ov / 2;
      const rel = (a.vx - b.vx) * nx + (a.vy - b.vy) * ny; if (rel <= 0) continue;
      const k = rel * 0.965; a.vx -= k * nx; a.vy -= k * ny; b.vx += k * nx; b.vy += k * ny;
      if (rel > 0.05) this.knocks?.push(rel);
      if (this.first == null && (a.id === 0 || b.id === 0)) {
        this.first = a.id === 0 ? b : a;
        // follow or draw: the white, stopped dead (or glancing off) by the hit, runs on or screws back along the shot
        const cb = a.id === 0 ? a : b, sp = this.spin;
        if (sp && sp.y) { const f = sp.y * rel * (sp.y > 0 ? 0.55 : 0.7); cb.vx += sp.dx * f; cb.vy += sp.dy * f; sp.y = 0; }
      }
    }
  }
  run(secs) { for (let t = 0; t < secs && this.moving; t += 1 / 240) this.step(1 / 240); }
  // the first ball a shot from (x, y) along (dx, dy) would meet: { b, t } (t: distance to contact)
  ray(x, y, dx, dy, skip = 0) {
    let best = null;
    for (const b of this.balls) {
      if (b.in || b.id === skip) continue;
      const ox = b.x - x, oy = b.y - y, t = ox * dx + oy * dy; if (t <= 0) continue;
      const p2 = ox * ox + oy * oy - t * t, r2 = 4 * BR * BR; if (p2 > r2) continue;
      const tt = t - Math.sqrt(r2 - p2); if (!best || tt < best.t) best = { b, t: tt };
    }
    return best;
  }
  clear(x0, y0, x1, y1, skip) { const L = Math.hypot(x1 - x0, y1 - y0), h = this.ray(x0, y0, (x1 - x0) / L, (y1 - y0) / L, skip); return !h || h.t > L - BR * 2.2; }
}
// the drawing of the table: felt, cushions, the wooden rails with their diamonds, leather pockets (rendered once
// per size); the balls are shaded spheres that roll (a spot on the white, the 8 on the black turn with them)
const CUSH = 0.034, RAIL = 0.085, BALL = { cue: '#f4f1e6', red: '#c4221a', yellow: '#efc317', black: '#141414' };
const rot = (v, a, th) => { const c = Math.cos(th), s = Math.sin(th), d = a[0] * v[0] + a[1] * v[1] + a[2] * v[2];
  return [v[0] * c + (a[1] * v[2] - a[2] * v[1]) * s + a[0] * d * (1 - c), v[1] * c + (a[2] * v[0] - a[0] * v[2]) * s + a[1] * d * (1 - c), v[2] * c + (a[0] * v[1] - a[1] * v[0]) * s + a[2] * d * (1 - c)]; };
const shade = (hex, f) => { const n = parseInt(hex.slice(1), 16), m = v => Math.max(0, Math.min(255, Math.round(f > 0 ? v + (255 - v) * f : v * (1 + f)))); return `rgb(${m(n >> 16)},${m(n >> 8 & 255)},${m(n & 255)})`; };
class Pool {
  constructor(host, name, stake) {
    this.h = host; this.name = name; this.stake = stake; this.sim = new PoolSim();
    this.sim.knocks = []; this.sim.cushions = [];
    this.turn = 0; this.group = [null, null]; this.over = false; this.drag = null; this.shooting = false; this.cpuT = 0; this.tray = [];
    this.spin = { x: 0, y: 0 }; this.skill = skillOf(name);
    for (const b of this.sim.balls) { b.e1 = rot([1, 0, 0], [0, 0, 1], Math.random() * 6); b.e3 = b.c === 'black' ? [0, 0, 1] : rot([0, 0, 1], [1, 0, 0], Math.random() * 3); b.lx = b.x; b.ly = b.y; }
    const cv = host.cv, pt = e => { const r = cv.getBoundingClientRect(); return this.toT(e.clientX - r.left, e.clientY - r.top); };
    // (the spin selector, a cue ball in the corner: touch it to set where the cue strikes the white)
    const onSpin = e => { const r = cv.getBoundingClientRect(), w = this.spinW, x = e.clientX - r.left - w.x, y = e.clientY - r.top - w.y; if (Math.hypot(x, y) > w.r * 1.25) return false; const l = Math.hypot(x, y), k = l > w.r * 0.8 ? w.r * 0.8 / l : 1; this.spin = { x: x * k / (w.r * 0.8), y: -y * k / (w.r * 0.8) }; return true; };
    cv.onpointerdown = e => { if (this.turn !== 0 || this.over || this.shooting || this.cueMove) return; cv.setPointerCapture(e.pointerId); if (this.spinW && onSpin(e)) { this.spinning = true; return; } this.drag = pt(e); };
    cv.onpointermove = e => { if (this.spinning) onSpin(e); else if (this.drag) this.drag = pt(e); };
    cv.onpointerup = cv.onpointercancel = () => { if (this.spinning) { this.spinning = false; return; } if (!this.drag) return; const a = this.aim(); this.drag = null; if (a && a.power > 0.04) this.strike(a.dx, a.dy, a.power * 5.2, 0.04 + a.power * 0.18, 0, { ...this.spin }); };
    host.buttons([]);
    host.msg('Your break: drag back from the white ball to aim and set the power, let go to shoot.');
  }
  get geom() {
    const m = (CUSH + RAIL) * 2, k = Math.min((this.h.W - 16) / (TL + m), (this.h.H - 62) / (TW + m));
    return { k, x0: (this.h.W - TL * k) / 2, y0: (this.h.H - 30 - TW * k) / 2 + 26 };
  }
  toT(px, py) { const g = this.geom; return [(px - g.x0) / g.k, (py - g.y0) / g.k]; }
  aim() { const c = this.sim.balls[0], [px, py] = this.drag; const dx = c.x - px, dy = c.y - py, L = Math.hypot(dx, dy); if (L < 0.01) return null; return { dx: dx / L, dy: dy / L, power: Math.min(1, L / 0.55) }; }
  // the cue comes forward from `back` (drawn back over `aimT` seconds first for the regular), then the white goes
  strike(dx, dy, sp, back, aimT, spin = null) { this.cueMove = { dx, dy, sp, back, aimT, spin, t0: performance.now() / 1000 }; }
  shoot(vx, vy, spin) { this.sim.shoot(vx, vy, spin); this.shooting = true; this.shooter = this.turn; }
  sfx(name, gain, rate) { this.h.G.audio?.tap?.(name, gain, rate); }
  mine(i) { const g = this.group[i]; return g ? this.sim.balls.filter(b => b.c === g && !b.in) : []; }
  onBlack(i) { return this.group[i] && !this.mine(i).length; }
  // after the balls stop: fouls, the colours, whose go
  settle() {
    const S = this.sim, i = this.shooter, o = 1 - i, pot = S.potted || [], first = S.first;
    const cue = pot.some(b => b.id === 0), black = pot.some(b => b.c === 'black');
    let foul = cue || !first || (this.group[i] ? (this.onBlack(i) ? first.c !== 'black' : first.c !== this.group[i]) : first.c === 'black');
    if (black) { const win = !foul && this.onBlackBefore, who = i === 0 ? 'you' : this.name; return this.end(win ? i : o, win ? `${who} potted the black` : `${who} potted the black ${foul ? 'on a foul' : 'too early'}`); }
    const cols = pot.filter(b => b.c === 'red' || b.c === 'yellow');
    if (!this.group[i] && !foul && cols.length) { this.group[i] = cols[0].c; this.group[o] = cols[0].c === 'red' ? 'yellow' : 'red'; }
    const own = cols.some(b => b.c === this.group[i]);
    if (cue) { const c = S.balls[0]; c.in = false; c.vx = c.vy = 0; c.x = TL * 0.22; c.y = TW / 2; while (S.balls.some(b => b !== c && !b.in && Math.hypot(b.x - c.x, b.y - c.y) < BR * 2.1)) c.y += BR * 2.2; c.lx = c.x; c.ly = c.y; c.potT = null; this.tray = this.tray.filter(b => b !== c); }
    if (foul || !own) this.turn = o;
    const who = this.turn === 0 ? 'Your shot' : `${this.name}'s shot`;
    this.h.msg(`${foul ? 'Foul! ' : own ? 'Good pot. ' : ''}${who}${this.group[0] ? ` · you're on ${this.onBlack(0) ? 'the black' : this.group[0] + 's'}` : ''}.`);
    if (foul || own) this.flash = { text: foul ? 'Foul — two shots' : pot.length > 1 ? `${pot.length} down!` : 'Good pot', good: !foul, t: performance.now() / 1000 };
    if (this.turn === 1) this.cpuT = performance.now() / 1000 + 1.0;
  }
  end(winner, how) {
    this.over = true; const won = winner === 0;
    this.h.msg(`${won ? 'You win' : this.name + ' wins'}: ${how}.`);
    this.flash = { text: won ? 'You win!' : `${this.name} wins`, good: won, t: performance.now() / 1000, big: true };
    this.h.settle(won, this.stake, this.name);
    this.h.buttons([['Rack them up again', () => { this.h.game = new Pool(this.h, this.name, 0); }], ['Done', () => this.h.close()]]);
  }
  // the regular (v1.1): finds the pots on (their colour, or the black when they're on it, past nothing in the way, a
  // cut they can make), then tries each on a copy of the table at a few weights and with follow, stun or screw, and
  // plays the one that pots the ball, keeps the white on the table and leaves the best next shot. Then misses by as
  // much as they're good (a handy player's error is a third of a hopeless one's)
  cpu() {
    const S = this.sim, c = S.balls[0], on8 = this.onBlack(1), grp = this.group[1];
    const targets = on8 ? S.balls.filter(b => b.c === 'black' && !b.in) : grp ? this.mine(1) : S.balls.filter(b => !b.in && (b.c === 'red' || b.c === 'yellow'));
    const pots = (sim, from, list) => { let n = 0; for (const b of list) for (const [px, py] of POCKETS) { const tx = px - b.x, ty = py - b.y, tl = Math.hypot(tx, ty), gx = b.x - tx / tl * BR * 2, gy = b.y - ty / tl * BR * 2, ax = gx - from.x, ay = gy - from.y, al = Math.hypot(ax, ay); if (al < 1e-3) continue; const cut = Math.acos(Math.max(-1, Math.min(1, (ax * tx + ay * ty) / (al * tl)))); if (cut < 1.05 && sim.clear(from.x, from.y, gx, gy, 0) && sim.clear(b.x, b.y, px, py, b.id)) { n++; break; } } return n; };
    const cands = [];
    for (const b of targets) for (const [px, py] of POCKETS) {
      const tx = px - b.x, ty = py - b.y, tl = Math.hypot(tx, ty), gx = b.x - tx / tl * BR * 2, gy = b.y - ty / tl * BR * 2;
      const ax = gx - c.x, ay = gy - c.y, al = Math.hypot(ax, ay), cut = Math.acos(Math.max(-1, Math.min(1, (ax * tx + ay * ty) / (al * tl))));
      if (cut > 1.2 || !S.clear(c.x, c.y, gx, gy, 0) || !S.clear(b.x, b.y, px, py, b.id)) continue;
      cands.push({ score: cut * 1.5 + (al + tl) * 0.4, dx: ax / al, dy: ay / al, d: al + tl, cut });
    }
    cands.sort((p, q) => p.score - q.score);
    // (the tries are spread over the frames, a few each, so the game never stalls while the regular thinks)
    const tries = [];
    for (const cd of cands.slice(0, 6)) for (const [kv, sy] of [[0.85, 0], [1.15, 0], [1, 0.5], [1, -0.6], [1.35, -0.3]]) tries.push([cd, kv, sy]);
    this.think = { tries, k: 0, best: null, pots, targets, on8, grp };
  }
  cpuStep() {
    const T = this.think, S = this.sim, { pots, on8, grp } = T;
    for (let n = 0; n < 4 && T.k < T.tries.length; n++, T.k++) {
      const [cd, kv, sy] = T.tries[T.k], base = Math.min(4.2, 1.1 + cd.d * 1.1 + cd.cut * 0.8);
      {
        const sim = S.clone(), sp = Math.min(4.6, base * kv); sim.shoot(cd.dx * sp, cd.dy * sp, { x: 0, y: sy }); sim.run(4);
        const pot = sim.potted || [], cue = pot.some(b => b.id === 0), black = pot.some(b => b.c === 'black'), first = sim.first;
        const legal = first && (on8 ? first.c === 'black' : grp ? first.c === grp : first.c !== 'black');
        const own = pot.filter(b => on8 ? b.c === 'black' : grp ? b.c === grp : (b.c === 'red' || b.c === 'yellow')).length;
        let sc = own * 10 - (cue ? 30 : 0) - (legal ? 0 : 20) - (black && !(on8 && legal && !cue) ? 100 : 0) - pot.filter(b => grp && b.c !== grp && b.c !== 'black' && b.id).length * 2;
        if (own && !cue) { const cb = sim.balls[0], next = on8 ? [] : sim.balls.filter(b => !b.in && (grp ? b.c === grp : b.c === pot.find(q => q.id)?.c)); sc += Math.min(3, pots(sim, cb, next.length ? next : sim.balls.filter(b => b.c === 'black' && !b.in))) * 2.5; }
        if (!T.best || sc > T.best.sc) T.best = { sc, dx: cd.dx, dy: cd.dy, sp, spin: { x: 0, y: sy } };
      }
    }
    if (T.k < T.tries.length) return;
    this.think = null;
    const c = S.balls[0], targets = T.targets;
    let best = T.best;
    if (!best) { const b = targets.slice().sort((p, q) => Math.hypot(p.x - c.x, p.y - c.y) - Math.hypot(q.x - c.x, q.y - c.y))[0]; const ax = b.x - c.x, ay = b.y - c.y, al = Math.hypot(ax, ay); best = { dx: ax / al, dy: ay / al, sp: 1.6, spin: null }; }
    const err = gauss() * (0.008 + (this.skill.sd - 13) / 12 * 0.024), cs = Math.cos(err), sn = Math.sin(err), dx = best.dx * cs - best.dy * sn, dy = best.dx * sn + best.dy * cs;
    this.onBlackBefore = this.onBlack(1); this.strike(dx, dy, best.sp, 0.05 + best.sp / 5.2 * 0.18, 0.8, best.spin);
  }
  // the table without the balls, cached per size
  tableCanvas(g, W, H) {
    const key = `${Math.round(g.k)}x${Math.round(W)}x${Math.round(H)}`;
    if (this._tc && this._tk === key) return this._tc;
    const dpr = Math.min(2, devicePixelRatio || 1), cv = document.createElement('canvas'); cv.width = Math.ceil(W * dpr); cv.height = Math.ceil(H * dpr);
    const c = cv.getContext('2d'); c.scale(dpr, dpr);
    const k = g.k, X = x => g.x0 + x * k, Y = y => g.y0 + y * k, cu = CUSH * k, ra = RAIL * k;
    // the pub round it: floorboards in the gloom
    let gr = c.createLinearGradient(0, 0, 0, H); gr.addColorStop(0, '#1b120c'); gr.addColorStop(1, '#2c1d12'); c.fillStyle = gr; c.fillRect(0, 0, W, H);
    c.strokeStyle = 'rgba(0,0,0,0.35)'; c.lineWidth = 1; for (let y = 0; y < H; y += 22) { c.beginPath(); c.moveTo(0, y); c.lineTo(W, y); c.stroke(); }
    // the table's shadow on the floor
    c.fillStyle = 'rgba(0,0,0,0.45)'; c.fillRect(X(0) - cu - ra + 6, Y(0) - cu - ra + 10, TL * k + 2 * (cu + ra), TW * k + 2 * (cu + ra));
    // the wooden rails: mahogany with grain and a bevelled edge
    const ox = X(0) - cu - ra, oy = Y(0) - cu - ra, ow = TL * k + 2 * (cu + ra), oh = TW * k + 2 * (cu + ra), rr = ra * 0.5;
    const rrect = (x, y, w, h, r) => { c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r); c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath(); };
    gr = c.createLinearGradient(0, oy, 0, oy + oh); gr.addColorStop(0, '#7a4524'); gr.addColorStop(0.5, '#5a3018'); gr.addColorStop(1, '#3e200f');
    rrect(ox, oy, ow, oh, rr); c.fillStyle = gr; c.fill();
    c.save(); rrect(ox, oy, ow, oh, rr); c.clip();
    for (let n = 0; n < 140; n++) { const y = oy + Math.random() * oh; c.strokeStyle = `rgba(${Math.random() < 0.5 ? '255,200,150' : '0,0,0'},${0.04 + Math.random() * 0.06})`; c.lineWidth = 0.6 + Math.random(); c.beginPath(); c.moveTo(ox, y); c.bezierCurveTo(ox + ow * 0.3, y + (Math.random() - 0.5) * 6, ox + ow * 0.7, y + (Math.random() - 0.5) * 6, ox + ow, y + (Math.random() - 0.5) * 4); c.stroke(); }
    c.restore();
    c.strokeStyle = 'rgba(255,220,180,0.25)'; c.lineWidth = 1.5; rrect(ox + 1.5, oy + 1.5, ow - 3, oh - 3, rr); c.stroke();
    c.strokeStyle = 'rgba(0,0,0,0.5)'; c.lineWidth = 2; c.strokeRect(X(0) - cu, Y(0) - cu, TL * k + 2 * cu, TW * k + 2 * cu);
    // the diamonds (sights) on the rails
    c.fillStyle = '#efe6cf';
    const dia = (x, y) => { const s = Math.max(2, ra * 0.12); c.beginPath(); c.moveTo(x, y - s); c.lineTo(x + s * 0.7, y); c.lineTo(x, y + s); c.lineTo(x - s * 0.7, y); c.closePath(); c.fill(); };
    for (let i = 1; i < 8; i++) if (i !== 4) { const x = X(TL * i / 8); dia(x, Y(0) - cu - ra / 2); dia(x, Y(TW) + cu + ra / 2); }
    for (let i = 1; i < 4; i++) { const y = Y(TW * i / 4); dia(X(0) - cu - ra / 2, y); dia(X(TL) + cu + ra / 2, y); }
    // the cloth: green baize, a fine nap, lit from the lamp above
    c.fillStyle = '#13693a'; c.fillRect(X(0) - cu, Y(0) - cu, TL * k + 2 * cu, TW * k + 2 * cu);
    c.save(); c.beginPath(); c.rect(X(0) - cu, Y(0) - cu, TL * k + 2 * cu, TW * k + 2 * cu); c.clip();
    for (let n = 0; n < TL * TW * k * k / 9; n++) { c.fillStyle = Math.random() < 0.5 ? 'rgba(255,255,255,0.035)' : 'rgba(0,0,0,0.05)'; c.fillRect(X(0) - cu + Math.random() * (TL * k + 2 * cu), Y(0) - cu + Math.random() * (TW * k + 2 * cu), 1.3, 1.3); }
    for (const fx of [0.3, 0.7]) { gr = c.createRadialGradient(X(TL * fx), Y(TW / 2), 0, X(TL * fx), Y(TW / 2), TL * k * 0.42); gr.addColorStop(0, 'rgba(190,255,170,0.16)'); gr.addColorStop(1, 'rgba(0,0,0,0)'); c.fillStyle = gr; c.fillRect(X(0) - cu, Y(0) - cu, TL * k + 2 * cu, TW * k + 2 * cu); }
    gr = c.createRadialGradient(X(TL / 2), Y(TW / 2), TW * k * 0.4, X(TL / 2), Y(TW / 2), TL * k * 0.62); gr.addColorStop(0, 'rgba(0,0,0,0)'); gr.addColorStop(1, 'rgba(0,0,0,0.32)'); c.fillStyle = gr; c.fillRect(X(0) - cu, Y(0) - cu, TL * k + 2 * cu, TW * k + 2 * cu);
    // the cushions: raised rubber under the cloth, a shade darker with a lit nose, broken at the pockets
    const cush = (x0, y0, x1, y1, nx, ny) => {
      const L = Math.hypot(x1 - x0, y1 - y0), ux = (x1 - x0) / L, uy = (y1 - y0) / L, w = cu, j = cu * 1.1;
      c.beginPath(); c.moveTo(x0 - nx * w, y0 - ny * w); c.lineTo(x1 - nx * w, y1 - ny * w); c.lineTo(x1 - ux * j, y1 - uy * j); c.lineTo(x0 + ux * j, y0 + uy * j); c.closePath();
      const gg = c.createLinearGradient(x0 - nx * w, y0 - ny * w, x0, y0); gg.addColorStop(0, '#0c4a28'); gg.addColorStop(0.75, '#15703e'); gg.addColorStop(1, '#2c8f55'); c.fillStyle = gg; c.fill();
    };
    const cp = 0.085, mp = 0.06;
    cush(X(cp), Y(0), X(TL / 2 - mp), Y(0), 0, 1); cush(X(TL / 2 + mp), Y(0), X(TL - cp), Y(0), 0, 1);
    cush(X(TL / 2 - mp), Y(TW), X(cp), Y(TW), 0, -1); cush(X(TL - cp), Y(TW), X(TL / 2 + mp), Y(TW), 0, -1);
    cush(X(0), Y(TW - cp), X(0), Y(cp), 1, 0); cush(X(TL), Y(cp), X(TL), Y(TW - cp), -1, 0);
    c.restore();
    // the baulk line and the D, the spot
    c.strokeStyle = 'rgba(255,255,255,0.28)'; c.lineWidth = 1; c.beginPath(); c.moveTo(X(TL * 0.22), Y(0)); c.lineTo(X(TL * 0.22), Y(TW)); c.stroke();
    c.beginPath(); c.arc(X(TL * 0.22), Y(TW / 2), TW * k * 0.17, Math.PI / 2, Math.PI * 1.5); c.stroke();
    c.fillStyle = 'rgba(255,255,255,0.4)'; c.beginPath(); c.arc(X(TL * 0.73), Y(TW / 2), 1.6, 0, 7); c.fill();
    // the pockets: leather-trimmed jaws round a deep black hole
    for (const [px, py, pr] of POCKETS) {
      const x = X(px), y = Y(py), r = pr * k * 0.95;
      c.fillStyle = '#2a170c'; c.beginPath(); c.arc(x, y, r * 1.22, 0, 7); c.fill();
      gr = c.createRadialGradient(x, y, r * 0.2, x, y, r); gr.addColorStop(0, '#000'); gr.addColorStop(0.8, '#070605'); gr.addColorStop(1, '#1d1712'); c.fillStyle = gr; c.beginPath(); c.arc(x, y, r, 0, 7); c.fill();
      c.strokeStyle = 'rgba(255,200,150,0.18)'; c.lineWidth = 1.5; c.beginPath(); c.arc(x, y, r * 1.18, 0, 7); c.stroke();
    }
    this._tc = cv; this._tk = key; return cv;
  }
  ball(c, b, x, y, r, alpha = 1) {
    const col = BALL[b.c];
    c.globalAlpha = alpha;
    // its shadow, cast away from the lamp
    const g = this.geom, sx = (b.x - TL / 2) / TL * r * 0.9, sy = (b.y - TW / 2) / TW * r * 0.9;
    let gr = c.createRadialGradient(x + sx + r * 0.15, y + sy + r * 0.3, 0, x + sx + r * 0.15, y + sy + r * 0.3, r * 1.3); gr.addColorStop(0, 'rgba(0,0,0,0.55)'); gr.addColorStop(1, 'rgba(0,0,0,0)');
    c.fillStyle = gr; c.beginPath(); c.arc(x + sx + r * 0.15, y + sy + r * 0.3, r * 1.3, 0, 7); c.fill();
    // the sphere: lit from above-left, the cloth's green in the bottom edge
    gr = c.createRadialGradient(x - r * 0.38, y - r * 0.42, r * 0.05, x, y, r * 1.05);
    gr.addColorStop(0, shade(col, b.c === 'black' ? 0.35 : 0.55)); gr.addColorStop(0.35, col); gr.addColorStop(0.85, shade(col, -0.45)); gr.addColorStop(1, shade(col, -0.7));
    c.fillStyle = gr; c.beginPath(); c.arc(x, y, r, 0, 7); c.fill();
    // the markings, turning as it rolls: the 8 on the black (both sides), red spots on the white
    c.save(); c.beginPath(); c.arc(x, y, r * 0.98, 0, 7); c.clip();
    const e2 = [b.e3[1] * b.e1[2] - b.e3[2] * b.e1[1], b.e3[2] * b.e1[0] - b.e3[0] * b.e1[2], b.e3[0] * b.e1[1] - b.e3[1] * b.e1[0]];
    const marks = b.c === 'black' ? [[b.e3, 0.42, '#f4f1e6', true], [b.e3.map(v => -v), 0.42, '#f4f1e6', true]] : b.c === 'cue' ? [b.e1, b.e1.map(v => -v), e2, e2.map(v => -v), b.e3, b.e3.map(v => -v)].map(v => [v, 0.17, '#c0281e']) : [];
    for (const [v, ang, mc, eight] of marks) {
      if (v[2] <= 0.02) continue;
      const px = x + v[0] * r, py = y + v[1] * r, rd = r * Math.sin(ang), a = Math.atan2(v[1], v[0]);
      c.fillStyle = mc; c.beginPath(); c.ellipse(px, py, Math.max(0.3, rd * v[2]), rd, a, 0, 7); c.fill();
      if (eight && v[2] > 0.3) { c.save(); c.translate(px, py); c.rotate(a); c.scale(v[2], 1); c.rotate(-a); c.fillStyle = '#141414'; c.font = `800 ${Math.max(6, r * 0.62)}px GCSans,system-ui`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('8', 0, r * 0.04); c.restore(); }
    }
    c.restore();
    // the shine: the lamp's reflection and a softer bounce
    c.fillStyle = 'rgba(255,255,255,0.85)'; c.beginPath(); c.ellipse(x - r * 0.36, y - r * 0.42, r * 0.22, r * 0.14, -0.6, 0, 7); c.fill();
    c.fillStyle = 'rgba(255,255,255,0.18)'; c.beginPath(); c.ellipse(x + r * 0.3, y + r * 0.42, r * 0.3, r * 0.12, -0.6, 0, 7); c.fill();
    c.globalAlpha = 1;
  }
  // the cue: tip, ferrule, maple shaft, ebony butt with its inlaid points and the wrap
  cue(c, x, y, dx, dy, back, k) {
    const at = d => [x - dx * d * k, y - dy * d * k], nx = -dy, ny = dx;
    const seg = (d0, d1, w0, w1, fill) => { const [ax, ay] = at(d0), [bx, by] = at(d1); c.beginPath(); c.moveTo(ax + nx * w0 * k, ay + ny * w0 * k); c.lineTo(bx + nx * w1 * k, by + ny * w1 * k); c.lineTo(bx - nx * w1 * k, by - ny * w1 * k); c.lineTo(ax - nx * w0 * k, ay - ny * w0 * k); c.closePath(); c.fillStyle = fill; c.fill(); };
    const d0 = BR + back, L = 1.45, wAt = d => 0.0052 + (d - d0) / L * 0.0095;
    // the shadow on the cloth
    c.save(); c.translate(6, 9); seg(d0, d0 + L, wAt(d0) * 1.2, wAt(d0 + L) * 1.2, 'rgba(0,0,0,0.3)'); c.restore();
    const lin = (a, b) => { const [ax, ay] = at(0), g = c.createLinearGradient(ax + nx * 0.016 * k, ay + ny * 0.016 * k, ax - nx * 0.016 * k, ay - ny * 0.016 * k); g.addColorStop(0, a); g.addColorStop(0.45, b); g.addColorStop(1, a); return g; };
    const parts = [[0, 0.006, lin('#2b5aa0', '#5d8fd8')], [0.006, 0.026, lin('#cfc8b4', '#fbf7ea')], [0.026, 0.86, lin('#b88a52', '#f0d6a4')], [0.86, 1.08, lin('#1a0f08', '#4a2c18')], [1.08, 1.38, lin('#111', '#3a3a3a')], [1.38, 1.45, lin('#0a0a0a', '#2a2a2a')]];
    for (const [a, b, f] of parts) seg(d0 + a, d0 + b, wAt(d0 + a), wAt(d0 + b), f);
    // the points: maple spikes into the butt
    for (const s of [-1, 1]) { const [ax, ay] = at(d0 + 0.86), [bx, by] = at(d0 + 0.98), w = wAt(d0 + 0.86) * k; c.fillStyle = '#e0bf86'; c.beginPath(); c.moveTo(ax + nx * w * 0.85 * s, ay + ny * w * 0.85 * s); c.lineTo(ax + nx * w * 0.15 * s, ay + ny * w * 0.15 * s); c.lineTo(bx + nx * w * 0.6 * s, by + ny * w * 0.6 * s); c.closePath(); c.fill(); }
    // the wrap's rings
    c.strokeStyle = 'rgba(255,255,255,0.08)'; c.lineWidth = 1; for (let d = 1.1; d < 1.37; d += 0.018) { const [ax, ay] = at(d0 + d), w = wAt(d0 + d) * k; c.beginPath(); c.moveTo(ax + nx * w, ay + ny * w); c.lineTo(ax - nx * w, ay - ny * w); c.stroke(); }
  }
  frame(t) {
    const S = this.sim, c = this.h.ctx, { W, H } = this.h, g = this.geom, now = performance.now() / 1000;
    // (the balls move in real time whatever the frame rate: 240 steps a second, up to a tenth of a second a frame)
    const dt = Math.min(0.1, Math.max(0, t - (this.lt ?? t))); this.lt = t;
    if (this.shooting) { for (let k = 0, n = Math.max(1, Math.round(dt * 240)); k < n; k++) S.step(1 / 240); if (!S.moving) { this.shooting = false; this.settle(); } }
    else if (this.think) this.cpuStep();
    else if (this.turn === 1 && !this.over && !this.cueMove && t > this.cpuT) { this.cpuT = t + 99; this.cpu(); }
    if (!this.shooting && this.turn === 0) this.onBlackBefore = this.onBlack(0);
    // the clicks: the hardest knock this frame (a heel on tile, pitched up), the cushions a duller thud
    if (S.knocks.length) { const v = Math.max(...S.knocks); if (now - (this.kt || 0) > 0.035) { this.sfx('tile', Math.min(0.5, 0.08 + v * 0.14), 1.75 + Math.random() * 0.2); this.kt = now; } S.knocks.length = 0; }
    if (S.cushions.length) { const v = Math.max(...S.cushions); this.sfx('wood', Math.min(0.25, v * 0.06), 1.5); S.cushions.length = 0; }
    // rolling: each ball's markings turn about the axis across its path
    for (const b of S.balls) {
      if (b.in) { if (b.potT == null) { b.potT = now; const p = POCKETS.reduce((q, P) => Math.hypot(b.x - P[0], b.y - P[1]) < Math.hypot(b.x - q[0], b.y - q[1]) ? P : q); b.potP = p; b.potFrom = [b.x, b.y]; this.sfx('wood', 0.3, 0.8); this.h.G.audio?.shot?.('thud', this.h.me.x, this.h.me.z, 0.12, this.h.me.y + 1); } continue; }
      b.potT = null;
      const mx = b.x - b.lx, my = b.y - b.ly, d = Math.hypot(mx, my);
      if (d > 1e-6) { const ax = [-my / d, mx / d, 0]; b.e1 = rot(b.e1, ax, d / BR); b.e3 = rot(b.e3, ax, d / BR); }
      b.lx = b.x; b.ly = b.y;
    }
    const X = x => g.x0 + x * g.k, Y = y => g.y0 + y * g.k, r = BR * g.k;
    c.drawImage(this.tableCanvas(g, W, H), 0, 0, W, H);
    // the shot being lined up (the player's drag, or the cue coming through)
    let A = null;
    if (this.drag && !this.shooting && !this.cueMove) { const a = this.aim(); if (a) A = { dx: a.dx, dy: a.dy, back: 0.04 + a.power * 0.18, power: a.power, guide: true }; }
    if (this.cueMove) {
      const m = this.cueMove, e = now - m.t0;
      if (e < m.aimT) A = { dx: m.dx, dy: m.dy, back: 0.04 + (m.back - 0.04) * Math.min(1, e / m.aimT * 1.6) + Math.sin(e * 9) * 0.006 * (e < m.aimT * 0.7 ? 1 : 0), power: m.sp / 5.2, guide: m.aimT === 0 };
      else {
        const s = (e - m.aimT) / Math.max(0.05, 0.07 + m.back * 0.15);
        if (s >= 1) { this.cueMove = null; this.shoot(m.dx * m.sp, m.dy * m.sp, m.spin); this.sfx('tile', Math.min(0.55, 0.15 + m.sp * 0.08), 1.3); this.after = { dx: m.dx, dy: m.dy, t: now }; }
        else A = { dx: m.dx, dy: m.dy, back: m.back * (1 - s * s), power: m.sp / 5.2 };
      }
    }
    const cb = S.balls[0];
    // the guide: a dotted line to the first ball, the ghost ball, where the object ball goes and where the white
    // goes off it
    if (A?.guide) {
      const hit = S.ray(cb.x, cb.y, A.dx, A.dy, 0), L = hit ? hit.t : 2.2;
      c.strokeStyle = 'rgba(255,255,255,0.75)'; c.setLineDash([5, 6]); c.lineWidth = 1.5; c.beginPath(); c.moveTo(X(cb.x), Y(cb.y)); c.lineTo(X(cb.x + A.dx * L), Y(cb.y + A.dy * L)); c.stroke(); c.setLineDash([]);
      if (hit) {
        const gx = cb.x + A.dx * L, gy = cb.y + A.dy * L, nx = hit.b.x - gx, ny = hit.b.y - gy, nl = Math.hypot(nx, ny), ux = nx / nl, uy = ny / nl;
        c.strokeStyle = 'rgba(255,255,255,0.6)'; c.beginPath(); c.arc(X(gx), Y(gy), r, 0, 7); c.stroke();
        const cut = A.dx * ux + A.dy * uy;
        c.strokeStyle = 'rgba(255,210,90,0.85)'; c.lineWidth = 2; c.beginPath(); c.moveTo(X(hit.b.x), Y(hit.b.y)); c.lineTo(X(hit.b.x + ux * (0.1 + 0.3 * cut)), Y(hit.b.y + uy * (0.1 + 0.3 * cut))); c.stroke();
        // the white's way off the ball: the tangent, plus follow or screw along the shot
        const sy = this.spin.y * (this.spin.y > 0 ? 0.55 : 0.7) * cut, tx = A.dx - ux * cut + A.dx * sy, ty = A.dy - uy * cut + A.dy * sy, tl = Math.hypot(tx, ty);
        if (tl > 0.05) { c.strokeStyle = 'rgba(255,255,255,0.35)'; c.lineWidth = 1.5; c.beginPath(); c.moveTo(X(gx), Y(gy)); c.lineTo(X(gx + tx / tl * 0.18 * tl), Y(gy + ty / tl * 0.18 * tl)); c.stroke(); }
      }
    }
    // the balls (a potted one drops into the pocket)
    for (const b of S.balls) {
      if (!b.in) { this.ball(c, b, X(b.x), Y(b.y), r); continue; }
      const a = (now - b.potT) / 0.28; if (a >= 1) { if (!this.tray.includes(b)) this.tray.push(b); continue; }
      const px = b.potFrom[0] + (b.potP[0] - b.potFrom[0]) * Math.min(1, a * 1.6), py = b.potFrom[1] + (b.potP[1] - b.potFrom[1]) * Math.min(1, a * 1.6);
      this.ball(c, b, X(px), Y(py), r * (1 - a * 0.55), 1 - a * 0.7);
    }
    if (A && !cb.in) this.cue(c, X(cb.x), Y(cb.y), A.dx, A.dy, A.back, g.k);
    // the power: a meter under the table, green to red
    const mw = Math.min(260, TL * g.k * 0.5), mx = W / 2 - mw / 2, my = Math.min(H - 14, Y(TW) + (CUSH + RAIL) * g.k + 8);
    if (A) {
      c.fillStyle = 'rgba(0,0,0,0.55)'; c.fillRect(mx - 2, my - 2, mw + 4, 10);
      const gr = c.createLinearGradient(mx, 0, mx + mw, 0); gr.addColorStop(0, '#5bd16a'); gr.addColorStop(0.6, '#f0d040'); gr.addColorStop(1, '#e8402c');
      c.fillStyle = gr; c.fillRect(mx, my, mw * Math.min(1, A.power), 6);
    }
    // the spin selector: a big cue ball, the red dot where the cue will strike it
    { const wr = Math.max(22, Math.min(34, g.k * 0.04)), wx = W - wr - 14, wy = H - wr - 12; this.spinW = { x: wx, y: wy, r: wr };
      const mineGo = this.turn === 0 && !this.over && !this.shooting;
      c.globalAlpha = mineGo ? 1 : 0.45;
      const gg = c.createRadialGradient(wx - wr * 0.35, wy - wr * 0.4, wr * 0.1, wx, wy, wr); gg.addColorStop(0, '#ffffff'); gg.addColorStop(0.6, '#ece6d4'); gg.addColorStop(1, '#9a9484');
      c.fillStyle = gg; c.beginPath(); c.arc(wx, wy, wr, 0, 7); c.fill(); c.strokeStyle = 'rgba(0,0,0,0.35)'; c.lineWidth = 1; c.beginPath(); c.moveTo(wx - wr, wy); c.lineTo(wx + wr, wy); c.moveTo(wx, wy - wr); c.lineTo(wx, wy + wr); c.stroke();
      c.fillStyle = '#d0201a'; c.beginPath(); c.arc(wx + this.spin.x * wr * 0.8, wy - this.spin.y * wr * 0.8, Math.max(4, wr * 0.16), 0, 7); c.fill();
      c.fillStyle = '#cfe3d4'; c.font = '700 11px GCSans,system-ui'; c.textAlign = 'center'; c.textBaseline = 'middle';
      const sl = Math.abs(this.spin.y) < 0.15 && Math.abs(this.spin.x) < 0.15 ? 'Centre' : `${this.spin.y > 0.15 ? 'Top' : this.spin.y < -0.15 ? 'Screw' : ''}${Math.abs(this.spin.x) > 0.15 ? (this.spin.y > 0.15 || this.spin.y < -0.15 ? ' + ' : '') + (this.spin.x > 0 ? 'right' : 'left') : ''}`;
      c.textAlign = 'right'; c.fillText(`Spin: ${sl}`, wx + wr, wy - wr - 10); c.globalAlpha = 1; }
    // the ball return: what's been potted, in order
    this.tray.forEach((b, i) => this.ball(c, b, 14 + i * r * 2.3 + r, H - r - 6, r * 0.8));
    // who's on what
    c.font = '700 14px GCSans,system-ui'; c.textBaseline = 'middle';
    const tag = (i, x, nm, al) => {
      const gr = this.group[i], on = this.turn === i && !this.over; c.textAlign = al;
      c.fillStyle = on ? '#ffd25a' : '#cfe3d4'; c.fillText(`${on ? '▶ ' : ''}${nm}${gr ? ` · ${this.onBlack(i) ? 'on the black' : gr + 's, ' + this.mine(i).length + ' left'}` : ''}`, x, 14);
      if (gr && !this.onBlack(i)) { const n = this.mine(i).length; for (let q = 0; q < n; q++) { const bx = al === 'left' ? x + 6 + q * 13 : x - 6 - q * 13; c.fillStyle = BALL[gr]; c.beginPath(); c.arc(bx, 30, 5, 0, 7); c.fill(); } }
    };
    tag(0, 12, this.h.me.short, 'left'); tag(1, W - 12, this.name, 'right');
    // a word on the shot
    if (this.flash) {
      const a = now - this.flash.t; if (a > (this.flash.big ? 3 : 1.4)) this.flash = null; else {
        c.globalAlpha = Math.min(1, (this.flash.big ? 3.5 : 1.9) - a * 1.3); c.font = `900 ${this.flash.big ? 34 : 22}px GCSans,system-ui`; c.textAlign = 'center'; c.lineWidth = 5; c.strokeStyle = '#000';
        const y = Y(TW / 2) - a * 14; c.strokeText(this.flash.text, W / 2, y); c.fillStyle = this.flash.good ? '#ffd25a' : '#ff7a6a'; c.fillText(this.flash.text, W / 2, y); c.globalAlpha = 1;
      }
    }
  }
}

// ---------------------------------------------------------------- the fruit machine (v1.1): "Cash Spinner Deluxe"
// £1 a spin on three reels, paid on the middle line. Each reel is a fixed strip of 22 symbols (as a real machine's), so
// you see what's above and below the line; the reels spin up, stop in turn and bounce as they settle. After a losing
// spin the machine may offer holds or nudges (nudge a reel down one: what's above drops onto the line). Every star on
// the line lights a step of the feature trail; light all eight and the cash pot pays out. A win can be gambled: a
// light flashes between nothing and double, and you stop it. The paytable lights the line that's won.
const SYM = [['🍒', 6, 8], ['🍋', 6, 8], ['🍊', 5, 10], ['🍇', 5, 12], ['🔔', 3, 20], ['BAR', 2, 40], ['7', 1, 100], ['★', 2, 15]];
const STRIP = SYM.flatMap(([s, w]) => Array(w).fill(s));
export function fruitPay(r) {   // three symbols -> £ won on a £1 stake
  if (r[0] === r[1] && r[1] === r[2]) return SYM.find(s => s[0] === r[0])[2];
  const ch = r.filter(s => s === '🍒').length;
  if (ch >= 2) return 2;
  if (r[0] === r[1] && r[0] !== '★') return 1;
  return 0;
}
// each reel's 22 stops
const REEL = [['🍒', 4], ['🍋', 4], ['🍊', 4], ['🍇', 3], ['🔔', 2], ['BAR', 2], ['7', 1], ['★', 2]];
// the reels' strips: the weighted symbols shuffled with a fixed seed per reel (the same machine every visit)
export function fruitStrips() {
  return [0, 1, 2].map(i => {
    let seed = 97 + i * 131; const R = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    const a = REEL.flatMap(([sym, w]) => Array(w).fill(sym));
    for (let k = a.length - 1; k > 0; k--) { const j = Math.floor(R() * (k + 1)); [a[k], a[j]] = [a[j], a[k]]; }
    // (no symbol twice running on a strip: it reads as a real reel)
    const N = a.length, same = k => a[k] === a[(k + 1) % N] || a[k] === a[(k + N - 1) % N];
    for (let pass = 0; pass < 200; pass++) { const k = (pass * 7) % N; if (!same(k)) continue; const j = Math.floor(R() * N); [a[k], a[j]] = [a[j], a[k]]; }
    return a;
  });
}
// the symbols, drawn (not emoji: a phone's emoji font draws them as it likes, or not at all)
function drawSym(c, sym, x, y, s) {
  c.save(); c.translate(x, y); c.scale(s / 100, s / 100); c.lineJoin = 'round';
  const blob = (col, hi, draw) => { const g = c.createRadialGradient(-12, -14, 4, 0, 0, 46); g.addColorStop(0, hi); g.addColorStop(0.5, col); g.addColorStop(1, '#000'); c.fillStyle = g; draw(); c.fill(); c.strokeStyle = 'rgba(0,0,0,0.55)'; c.lineWidth = 3; c.stroke(); };
  const leaf = (lx, ly, a) => { c.save(); c.translate(lx, ly); c.rotate(a); c.fillStyle = '#2f9a3a'; c.beginPath(); c.ellipse(0, 0, 14, 6, 0, 0, 7); c.fill(); c.strokeStyle = '#1b5a22'; c.lineWidth = 2; c.stroke(); c.restore(); };
  if (sym === '🍒') {
    c.strokeStyle = '#4a7a2a'; c.lineWidth = 4; c.beginPath(); c.moveTo(-16, 10); c.quadraticCurveTo(-8, -26, 10, -36); c.moveTo(18, 14); c.quadraticCurveTo(16, -14, 10, -36); c.stroke(); leaf(18, -34, -0.4);
    for (const [cx, cy] of [[-18, 20], [18, 22]]) { c.save(); c.translate(cx, cy); blob('#d8141c', '#ff8a8a', () => { c.beginPath(); c.arc(0, 0, 19, 0, 7); }); c.restore(); }
  } else if (sym === '🍋') {
    blob('#f2d21a', '#fff7a8', () => { c.beginPath(); c.ellipse(0, 0, 38, 27, -0.25, 0, 7); }); c.fillStyle = '#e8c010'; c.beginPath(); c.ellipse(36, -9, 7, 5, -0.25, 0, 7); c.ellipse(-36, 9, 6, 4, -0.25, 0, 7); c.fill();
  } else if (sym === '🍊') {
    blob('#ff8a10', '#ffd08a', () => { c.beginPath(); c.arc(0, 4, 33, 0, 7); }); c.fillStyle = 'rgba(0,0,0,0.18)'; for (let k = 0; k < 30; k++) { c.fillRect(Math.cos(k * 2.4) * 22 * ((k % 5) / 5 + 0.2), 4 + Math.sin(k * 2.4) * 22 * ((k % 5) / 5 + 0.2), 2, 2); } leaf(10, -30, -0.5); c.fillStyle = '#5a3a1a'; c.fillRect(-2, -33, 4, 6);
  } else if (sym === '🍇') {
    leaf(14, -34, -0.3); c.strokeStyle = '#5a3a1a'; c.lineWidth = 4; c.beginPath(); c.moveTo(0, -24); c.lineTo(2, -38); c.stroke();
    for (const [gx, gy] of [[-16, -14], [0, -16], [16, -14], [-8, 0], [8, 0], [-16, 13], [16, 13], [0, 14], [-7, 27], [7, 27], [0, 39]]) { c.save(); c.translate(gx, gy); blob('#6a2aa8', '#d0a0ff', () => { c.beginPath(); c.arc(0, 0, 10, 0, 7); }); c.restore(); }
  } else if (sym === '🔔') {
    blob('#e8b41a', '#fff1a0', () => { c.beginPath(); c.moveTo(0, -36); c.bezierCurveTo(24, -36, 26, -6, 30, 18); c.lineTo(36, 26); c.lineTo(-36, 26); c.lineTo(-30, 18); c.bezierCurveTo(-26, -6, -24, -36, 0, -36); c.closePath(); });
    c.fillStyle = '#b07a10'; c.beginPath(); c.arc(0, 32, 8, 0, 7); c.fill(); c.fillStyle = '#c89018'; c.fillRect(-5, -44, 10, 9);
  } else if (sym === 'BAR') {
    c.fillStyle = '#111'; c.strokeStyle = '#d8b040'; c.lineWidth = 4; c.beginPath(); c.roundRect(-44, -24, 88, 48, 8); c.fill(); c.stroke();
    c.fillStyle = '#fff'; c.font = '900 34px Arial Black, GCSans,system-ui'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('BAR', 0, 2);
  } else if (sym === '7') {
    c.font = '900 96px Arial Black, Impact, GCSans,system-ui'; c.textAlign = 'center'; c.textBaseline = 'middle';
    c.lineWidth = 10; c.strokeStyle = '#f2c230'; c.strokeText('7', 0, 4); const g = c.createLinearGradient(0, -40, 0, 40); g.addColorStop(0, '#ff5a4a'); g.addColorStop(1, '#a8100a'); c.fillStyle = g; c.fillText('7', 0, 4);
  } else if (sym === '★') {
    blob('#f6c21a', '#fff6c0', () => { c.beginPath(); for (let k = 0; k < 10; k++) { const r = k % 2 ? 17 : 40, a = -Math.PI / 2 + k * Math.PI / 5; c.lineTo(Math.cos(a) * r, Math.sin(a) * r + 3); } c.closePath(); });
  }
  c.restore();
}
const TRAIL = 8;
class Fruit {
  constructor(host) {
    this.h = host; this.strips = fruitStrips();
    this.reels = this.strips.map((st, i) => ({ pos: Math.floor(Math.random() * st.length), from: 0, to: 0, t0: 0, t1: 0, hold: false, spin: false, nudge: 0 }));
    this.mode = 'idle'; this.holds = false; this.nudges = 0; this.trail = 0; this.bank = 0; this.lit = null; this.flashT = 0; this.gamble = null; this.pot = 4 + Math.floor(Math.random() * 4) * 2;
    host.cv.onpointerdown = null;
    this.ui();
    host.msg('£1 a spin. Three on the line pays; two cherries pays £2. Stars light the trail.');
  }
  line(i) { const r = this.reels[i], st = this.strips[i]; return st[((Math.round(r.pos) % st.length) + st.length) % st.length]; }
  sfx(name, g, rate) { this.h.G.audio?.tap?.(name, g, rate); }
  ui() {
    const h = this.h, list = [];
    if (this.mode === 'win') { list.push(['Collect', () => this.collect(), 'big'], ['Gamble', () => this.startGamble()]); }
    else if (this.mode === 'gamble') list.push(['Stop!', () => this.stopGamble(), 'big']);
    else {
      list.push(['Spin · £1', () => this.spin(), 'big']);
      if (this.mode === 'idle' && this.holds) this.reels.forEach((r, i) => list.push([r.hold ? `Held ${i + 1}` : `Hold ${i + 1}`, () => { r.hold = !r.hold; this.sfx('tile', 0.12, 2.2); this.ui(); }, r.hold ? 'on' : '']));
      if (this.mode === 'idle' && this.nudges > 0) this.reels.forEach((r, i) => list.push([`Nudge ${i + 1}`, () => this.nudge(i), 'on']));
    }
    h.buttons(list);
  }
  spin() {
    if (this.mode !== 'idle') return;
    if (!spend(this.h.me, 1)) { this.h.G.hud?.toast?.('No cash left for the machine'); return; }
    const now = performance.now() / 1000, useHolds = this.holds; this.mode = 'spin'; this.nudges = 0; this.lit = null;
    this.reels.forEach((r, i) => {
      if (useHolds && r.hold) { r.spin = false; return; }
      const st = this.strips[i], n = st.length, stop = Math.floor(Math.random() * n);
      // (whole turns and then on to the stop: the later reels turn longer)
      r.from = r.pos; r.to = Math.ceil(r.pos / n) * n + n * (2 + i) + stop; r.t0 = now; r.t1 = now + 0.9 + i * 0.42; r.spin = true;
    });
    this.holds = false; this.reels.forEach(r => r.hold = false);
    this.sfx('wood', 0.25, 0.9); this.h.msg('Spinning…'); this.ui();
  }
  nudge(i) {
    if (this.mode !== 'idle' || this.nudges <= 0) return;
    const r = this.reels[i], now = performance.now() / 1000; r.from = r.pos; r.to = r.pos - 1; r.t0 = now; r.t1 = now + 0.22; r.spin = true; r.nudge = 1;
    this.nudges--; this.mode = 'spin'; this.sfx('tile', 0.2, 1.6); this.ui();
  }
  // the reels have stopped: the line, the trail, the prize or the offers
  result() {
    const res = [0, 1, 2].map(i => this.line(i)), pay = fruitPay(res), stars = res.filter(s => s === '★').length, nudged = this.reels.some(r => r.nudge);
    this.reels.forEach(r => r.nudge = 0);
    if (stars && pay !== 15) { this.trail = Math.min(TRAIL, this.trail + stars); this.sfx('tile', 0.3, 2.6); }
    let win = pay;
    if (this.trail >= TRAIL) { win += this.pot; this.feature = performance.now() / 1000; this.trail = 0; this.h.msg(`FEATURE! The cash pot pays ${money(this.pot)}.`); this.pot = 4 + Math.floor(Math.random() * 4) * 2; }
    if (win) {
      this.bank = win; this.mode = 'win'; this.lit = pay ? (res[0] === res[1] && res[1] === res[2] ? res[0] : res.filter(s => s === '🍒').length >= 2 ? 'cc' : 'pair') : null; this.flashT = performance.now() / 1000;
      if (!this.feature || performance.now() / 1000 - this.feature > 0.2) this.h.msg(`You win ${money(win)} · collect it, or gamble it for double.`);
      this.coins(win);
    } else {
      this.mode = 'idle';
      // (offers only after a plain losing spin: not after holds or a nudge)
      const r = Math.random();
      if (!nudged && r < 0.16) { this.nudges = 1 + Math.floor(Math.random() * 3); this.h.msg(`${this.nudges} nudge${this.nudges > 1 ? 's' : ''}: nudge a reel down one.`); }
      else if (!nudged && r < 0.42) { this.holds = true; this.h.msg('Holds: hold the reels you like, then spin.'); }
      else this.h.msg(this.nudges ? `${this.nudges} nudge${this.nudges > 1 ? 's' : ''} left.` : 'No luck. Spin again?');
    }
    this.ui();
  }
  coins(v) { for (let k = 0; k < Math.min(12, 2 + v); k++) setTimeout(() => this.sfx('tile', 0.16, 2.8 + Math.random() * 0.5), 60 + k * 70); }
  collect() { if (this.mode !== 'win') return; this.h.me.cash = cash(this.h.me) + this.bank; this.h.msg(`Collected ${money(this.bank)}.`); this.coins(this.bank); this.bank = 0; this.mode = 'idle'; this.lit = null; this.ui(); }
  startGamble() { if (this.mode !== 'win') return; this.mode = 'gamble'; this.gamble = { t0: performance.now() / 1000 }; this.h.msg(`Gamble ${money(this.bank)}: stop the light on DOUBLE.`); this.ui(); }
  stopGamble() {
    if (this.mode !== 'gamble') return;
    // (an even chance, whatever the timing: the light only shows where it landed)
    const won = Math.random() < 0.5; this.gamble.res = won; this.gamble.end = performance.now() / 1000;
    if (won) { this.bank *= 2; this.mode = 'win'; this.h.msg(`DOUBLE! ${money(this.bank)} in the bank · collect or gamble again.`); this.coins(4); }
    else { this.h.msg(`Nothing. ${money(this.bank)} gone.`); this.bank = 0; this.mode = 'idle'; this.sfx('wood', 0.3, 0.6); }
    this.ui();
  }
  frame(t) {
    const c = this.h.ctx, { W, H } = this.h, now = performance.now() / 1000;
    // the reels: ease out with a little overshoot as each stops; a click as it lands
    if (this.mode === 'spin') {
      let moving = false;
      this.reels.forEach((r, i) => {
        if (!r.spin) return;
        const f = Math.min(1, (now - r.t0) / (r.t1 - r.t0));
        const e = r.nudge ? 1 - (1 - f) * (1 - f) : f < 0.12 ? (f / 0.12) * (f / 0.12) * 0.06 : 0.06 + 0.94 * (1 - Math.pow(1 - (f - 0.12) / 0.88, 3));
        const back = r.nudge ? 0 : Math.sin(Math.min(1, Math.max(0, (now - r.t1) / 0.25)) * Math.PI) * 0.18 * (now > r.t1 ? 1 : 0);
        r.pos = r.from + (r.to - r.from) * e - back;
        if (f >= 1 && now - r.t1 > 0.25) { r.pos = r.to; r.spin = false; this.sfx('wood', 0.28, 1.25 + i * 0.08); }
        else moving = true;
      });
      if (!moving) { this.mode = 'idle'; this.result(); }
    }
    // --- the cabinet: a dark pub corner, the machine lit up in it
    c.fillStyle = '#120a18'; c.fillRect(0, 0, W, H);
    const bw = Math.min(W * 0.62, 520, (H - 40) * 1.35), bh = bw * 0.5, x0 = (W - bw) / 2 + Math.min(70, W * 0.08), y0 = Math.max(46, (H - bh) / 2 + 6);
    const cab = { x: x0 - 26, y: y0 - 56, w: bw + 52, h: bh + 112 };
    let gr = c.createLinearGradient(0, cab.y, 0, cab.y + cab.h); gr.addColorStop(0, '#7a1a6a'); gr.addColorStop(0.5, '#3a0e52'); gr.addColorStop(1, '#1a0828');
    c.fillStyle = gr; c.beginPath(); c.roundRect(cab.x, cab.y, cab.w, cab.h, 18); c.fill();
    // the chasing lamps round its edge (all flashing together on a win)
    const nL = 34, win = this.mode === 'win' || this.mode === 'gamble';
    for (let k = 0; k < nL; k++) {
      const u = k / nL, per = 2 * (cab.w + cab.h), d = u * per;
      const [lx, ly] = d < cab.w ? [cab.x + d, cab.y] : d < cab.w + cab.h ? [cab.x + cab.w, cab.y + d - cab.w] : d < 2 * cab.w + cab.h ? [cab.x + cab.w - (d - cab.w - cab.h), cab.y + cab.h] : [cab.x, cab.y + cab.h - (d - 2 * cab.w - cab.h)];
      const on = win ? Math.floor(now * 8) % 2 === 0 : (Math.floor(now * 10) + k) % 6 < 2;
      c.fillStyle = on ? (k % 2 ? '#ffe36a' : '#ff6ad0') : '#5a3a4a'; c.beginPath(); c.arc(lx, ly, 4.5, 0, 7); c.fill();
      if (on) { c.fillStyle = 'rgba(255,220,120,0.22)'; c.beginPath(); c.arc(lx, ly, 10, 0, 7); c.fill(); }
    }
    // the title in neon
    c.font = `900 ${Math.round(bw * 0.06)}px Arial Black, GCSans,system-ui`; c.textAlign = 'center'; c.textBaseline = 'middle';
    c.shadowColor = '#ff4ad0'; c.shadowBlur = 16; c.fillStyle = '#fff0fa'; c.fillText('CASH SPINNER', x0 + bw / 2, y0 - 30); c.shadowBlur = 0;
    // --- the reels' window: chrome frame, each reel a drum (darker to its top and bottom), three symbols on show
    c.fillStyle = '#c8ccd2'; c.beginPath(); c.roundRect(x0 - 8, y0 - 8, bw + 16, bh + 16, 10); c.fill();
    const rw = bw / 3, sh = bh / 3;
    this.reels.forEach((r, i) => {
      const x = x0 + i * rw + 3, st = this.strips[i], n = st.length;
      c.save(); c.beginPath(); c.rect(x, y0, rw - 6, bh); c.clip();
      c.fillStyle = '#fbf6ea'; c.fillRect(x, y0, rw - 6, bh);
      const base = Math.floor(r.pos), fr = r.pos - base, blur = r.spin && !r.nudge ? Math.min(1, Math.abs(r.to - r.from) / Math.max(0.1, r.t1 - r.t0) / 40) * (1 - Math.min(1, (now - r.t0) / (r.t1 - r.t0))) : 0;
      for (let q = -2; q <= 2; q++) {
        const sym = st[(((base + q) % n) + n) % n], cy = y0 + bh / 2 + (q - fr) * sh;
        const sq = 1 - Math.min(1, Math.abs(cy - (y0 + bh / 2)) / (bh * 0.75)) * 0.35;   // (squashed towards the drum's edges)
        c.save(); c.translate(x + (rw - 6) / 2, cy); c.scale(1, sq); c.globalAlpha = 1 - blur * 0.55;
        drawSym(c, sym, 0, 0, sh * 0.78);
        if (blur > 0.05) { c.globalAlpha = blur * 0.35; drawSym(c, sym, 0, -sh * 0.25, sh * 0.78); drawSym(c, sym, 0, sh * 0.25, sh * 0.78); }
        c.restore();
      }
      gr = c.createLinearGradient(0, y0, 0, y0 + bh); gr.addColorStop(0, 'rgba(0,0,0,0.55)'); gr.addColorStop(0.28, 'rgba(0,0,0,0)'); gr.addColorStop(0.72, 'rgba(0,0,0,0)'); gr.addColorStop(1, 'rgba(0,0,0,0.55)');
      c.fillStyle = gr; c.fillRect(x, y0, rw - 6, bh);
      c.fillStyle = 'rgba(255,255,255,0.10)'; c.fillRect(x + 6, y0, 10, bh);   // (the glass's reflection)
      c.restore();
      if (r.hold) { c.fillStyle = '#ffd25a'; c.font = '900 15px GCSans,system-ui'; c.fillText('HELD', x + rw / 2, y0 + bh + 16); }
      else if (this.nudges > 0 && this.mode === 'idle') { c.fillStyle = '#7ae0ff'; c.font = '900 14px GCSans,system-ui'; c.fillText('▼ NUDGE', x + rw / 2, y0 + bh + 16); }
    });
    // the win line, lit on a win
    const lineOn = win && Math.floor(now * 6) % 2 === 0;
    c.strokeStyle = lineOn ? '#ffe36a' : '#ff3a3a'; c.lineWidth = lineOn ? 5 : 3; c.beginPath(); c.moveTo(x0 - 14, y0 + bh / 2); c.lineTo(x0 + bw + 14, y0 + bh / 2); c.stroke();
    for (const sx of [x0 - 14, x0 + bw + 14]) { c.fillStyle = c.strokeStyle; c.beginPath(); c.moveTo(sx, y0 + bh / 2 - 8); c.lineTo(sx + (sx < x0 ? 10 : -10), y0 + bh / 2); c.lineTo(sx, y0 + bh / 2 + 8); c.fill(); }
    // --- the meters under the reels: the bank (a win waiting) and your cash, in red LEDs
    const led = (label, v, x, w) => { c.fillStyle = '#0a0606'; c.beginPath(); c.roundRect(x, y0 + bh + 26, w, 26, 5); c.fill(); c.fillStyle = '#ff3a2a'; c.shadowColor = '#ff3a2a'; c.shadowBlur = 8; c.font = '700 16px ui-monospace, Menlo, monospace'; c.textAlign = 'right'; c.fillText(money(v), x + w - 8, y0 + bh + 40); c.shadowBlur = 0; c.fillStyle = '#e8c8e0'; c.font = '700 10px GCSans,system-ui'; c.textAlign = 'left'; c.fillText(label, x + 6, y0 + bh + 40); };
    led('BANK', this.bank, x0, bw * 0.46); led('CASH', cash(this.h.me), x0 + bw * 0.54, bw * 0.46);
    // --- the paytable to the left, the line that's won lit up
    const pt = [['7', 100], ['BAR', 40], ['🔔', 20], ['★', 15], ['🍇', 12], ['🍊', 10], ['🍋', 8], ['🍒', 8], ['cc', 2], ['pair', 1]];
    const px = Math.max(6, cab.x - Math.min(150, cab.x - 6)), pw = cab.x - px - 8, rowH = Math.min(22, (cab.h - 10) / pt.length);
    if (pw > 70) pt.forEach(([s, v], k) => {
      const y = cab.y + 6 + k * rowH, hit = this.lit === s && Math.floor(now * 6) % 2 === 0;
      c.fillStyle = hit ? '#ffe36a' : k % 2 ? '#24102e' : '#2c1438'; c.fillRect(px, y, pw, rowH - 2);
      const ss = rowH * 0.8;
      if (s === 'cc') { drawSym(c, '🍒', px + ss * 0.6, y + rowH / 2 - 1, ss); drawSym(c, '🍒', px + ss * 1.5, y + rowH / 2 - 1, ss); }
      else if (s === 'pair') { c.fillStyle = hit ? '#2a0a20' : '#e8c8e0'; c.font = `700 ${Math.round(rowH * 0.5)}px GCSans,system-ui`; c.textAlign = 'left'; c.fillText('any pair L+M', px + 4, y + rowH / 2); }
      else for (let q = 0; q < 3; q++) drawSym(c, s, px + ss * (0.6 + q * 0.95), y + rowH / 2 - 1, ss);
      c.fillStyle = hit ? '#2a0a20' : '#ffe9a8'; c.font = `800 ${Math.round(rowH * 0.6)}px GCSans,system-ui`; c.textAlign = 'right'; c.fillText(money(v), px + pw - 4, y + rowH / 2);
    });
    // --- the feature trail to the right: six lamps up to the cash pot
    const tx = cab.x + cab.w + 14, tw = Math.min(110, W - tx - 8);
    if (tw > 50) {
      const th = Math.min(cab.h, 6 + (TRAIL + 1) * 34);
      for (let k = 0; k <= TRAIL; k++) {
        const y = cab.y + th - (k + 1) * (th / (TRAIL + 1)), top = k === TRAIL, on = top ? this.trail >= TRAIL - 1 && Math.floor(now * 4) % 2 === 0 : k < this.trail;
        c.fillStyle = on ? (top ? '#ffe36a' : '#ff6ad0') : '#3a1c40'; c.beginPath(); c.roundRect(tx, y + 2, tw, th / (TRAIL + 1) - 4, 6); c.fill();
        c.fillStyle = on ? '#2a0a20' : '#c8a8c0'; c.font = `800 ${top ? 13 : 12}px GCSans,system-ui`; c.textAlign = 'center'; c.fillText(top ? `POT ${money(this.pot)}` : `★ ${k + 1}`, tx + tw / 2, y + th / (TRAIL + 1) / 2);
      }
    }
    // --- the gamble: a light running between NOTHING and DOUBLE, stopping where the machine decided
    if (this.mode === 'gamble' || (this.gamble?.end && now - this.gamble.end < 1.2)) {
      const gx = x0 + bw / 2, gy = y0 + bh / 2, ga = this.gamble, run = ga.end ? (ga.res ? 1 : 0) : Math.floor(now * 9) % 2;
      c.fillStyle = 'rgba(10,4,14,0.82)'; c.beginPath(); c.roundRect(gx - 150, gy - 40, 300, 80, 12); c.fill();
      [['NOTHING', -75, 0], ['DOUBLE', 75, 1]].forEach(([txt, dx, k]) => { const on = run === k; c.fillStyle = on ? (k ? '#ffe36a' : '#ff5a4a') : '#3a2a3a'; c.beginPath(); c.roundRect(gx + dx - 66, gy - 26, 132, 52, 8); c.fill(); c.fillStyle = on ? '#1a0a14' : '#9a8a9a'; c.font = '900 20px GCSans,system-ui'; c.textAlign = 'center'; c.fillText(txt, gx + dx, gy + 1); });
    }
    // --- a feature win: the pot bursts over the reels
    if (this.feature && now - this.feature < 2.2) {
      const a = now - this.feature; c.globalAlpha = Math.min(1, 2.6 - a); c.font = `900 ${Math.round(bw * 0.09)}px Arial Black, GCSans,system-ui`; c.textAlign = 'center'; c.lineWidth = 8; c.strokeStyle = '#3a0a30';
      c.strokeText('CASH POT!', x0 + bw / 2, y0 + bh / 2 - a * 10); c.fillStyle = '#ffe36a'; c.fillText('CASH POT!', x0 + bw / 2, y0 + bh / 2 - a * 10); c.globalAlpha = 1;
    }
  }
}
