// (v1.3.5) The motocross show: what mxTricks.js judges, seen, heard and felt. The trick and landing call-outs, the
// trick score and its combo (a run of jumps landed one after another multiplies it), a landing gauge in the air (the
// bike's pitch against the ground it's coming down on, the perfect window in gold), the suspension's load on the
// ground before a lip, the pad's rumble for the pop, the landing and the bail, the thud of the landing, dust off the
// lips and landings and dirt roosted off the back wheel. carPhysics.js hands each takeoff and landing to event();
// update() runs every frame. The camera reads camAir (player.js: the chase view pulls back and up in the air).
import * as THREE from 'three/webgpu';
import { LAND, TRICKS, TRICK_LIST, wrapPi } from './mxTricks.js';

const GRADE = { perfect: ['PERFECT LANDING', 'pf'], good: ['CLEAN LANDING', 'gd'], sketchy: ['SKETCHY', 'sk'], crash: ['BAIL!', 'cr'] };
const WHY = { trick: 'still in the trick', nosed: 'nose first', looped: 'looped out', hard: 'flat from too high', cased: 'cased it hard', whip: 'still whipped' };
const DIRT = [0.36, 0.27, 0.19], CLOD = [0.13, 0.09, 0.06];
const fmt = n => Math.round(n).toLocaleString('en-GB');
const clamp = (x, a, b) => Math.max(a, Math.min(b, x));

export class MxFx {
  constructor(G) {
    this.G = G; this.score = 0; this.combo = 1; this.lastLand = -99; this.scoreT = 0; this.camAir = 0; this.roostT = 0;
    this._p = new THREE.Vector3(); this._v = new THREE.Vector3();
    const el = this.el = document.createElement('div'); el.id = 'mxHud'; el.hidden = true;
    el.innerHTML = `<div class="mxScore" hidden><em>TRICKS</em><b>0</b><i></i></div>
      <div class="mxLive"></div>
      <div class="mxGauge" hidden><div class="bar"></div><b></b><span>LANDING</span></div>
      <div class="mxPop"><b></b><small></small><em></em></div>
      <div class="mxLoad" hidden><i></i><span>LOAD · LET GO AT THE LIP</span></div>
      <div class="mxSpeed" hidden><div class="hd"><em></em><span></span></div><div class="bar"><i class="z1"></i><i class="z0"></i></div><b></b></div>`;
    document.body.appendChild(el);
    const q = s => el.querySelector(s);
    this.$ = { score: q('.mxScore'), scoreB: q('.mxScore b'), combo: q('.mxScore i'), live: q('.mxLive'), gauge: q('.mxGauge'), needle: q('.mxGauge b'),
      pop: q('.mxPop'), popB: q('.mxPop b'), popS: q('.mxPop small'), popE: q('.mxPop em'), load: q('.mxLoad'), loadI: q('.mxLoad i'),
      speed: q('.mxSpeed'), speedN: q('.mxSpeed b'), speedL: q('.mxSpeed em'), speedH: q('.mxSpeed span'), z1: q('.mxSpeed .z1'), z0: q('.mxSpeed .z0') };
    // the gauge's windows: nose low on the left, nose high on the right, out to where it's a crash on each side
    const bar = q('.mxGauge .bar'), hi = LAND.sketchy.pitch * LAND.noseHigh, lo = LAND.sketchy.pitch, span = hi + lo;
    this.gx = e => clamp((e + lo) / span, 0, 1) * 100;
    for (const [k, c] of [['good', 'z1'], ['perfect', 'z0']]) {
      const a = this.gx(-LAND[k].pitch), b = this.gx(LAND[k].pitch * LAND.noseHigh);
      const z = document.createElement('i'); z.className = c; z.style.left = a + '%'; z.style.width = (b - a) + '%'; bar.appendChild(z);
    }
    this.popT = 0; this.liveTxt = '';
  }
  mine(v) { return v && v.player && this.G.brothers?.vehicleOf?.(this.G.brothers.me) === v; }
  near(v, r = 70) { const c = this.G.camera.position; return (v.x - c.x) ** 2 + (v.z - c.z) ** 2 < r * r; }
  // ---------------------------------------------------------------- the moments
  event(v, ev) {
    const G = this.G, me = this.mine(v), H = G.haptics;
    if (ev.type === 'takeoff') {
      if (this.near(v)) this.dust(v, 3 + Math.round(ev.vy), 0.6);
      if (me) {
        if (ev.pop > 0.6) { this.call('POP!', '', '', 'pp', 0.9); H?.rumble(0.18, 0.4, 70); }
        else if (ev.scrub) { this.call('SCRUB', '', '', 'pp', 0.9); H?.rumble(0.1, 0.3, 60); }
      }
      return;
    }
    // a landing
    const k = clamp(ev.vn / 11, 0, 1);
    if (this.near(v) && ev.grade !== 'hop') { this.dust(v, 5 + Math.round(ev.vn * 1.6), 0.8 + k); G.audio?.mxLand?.(v.x, (v.y || 0) + 0.3, v.z, k); }
    else if (this.near(v)) G.audio?.mxLand?.(v.x, (v.y || 0) + 0.3, v.z, k * 0.5);
    if (!me) return;
    const cam = G.brothers?.cam;
    if (cam) cam.shake = Math.max(cam.shake || 0, ev.grade === 'crash' ? 0.9 : ev.grade === 'sketchy' ? 0.45 : 0.08 + k * 0.3);
    const now = G.time || 0;
    if (ev.grade === 'crash') {
      H?.rumble(1, 1, 480); this.combo = 1; this.lastLand = -99;
      this.call(GRADE.crash[0], WHY[ev.why] || '', '', 'cr', 2.2);
      return;
    }
    if (ev.grade === 'hop' && !ev.points) return;
    if (ev.grade === 'perfect') { H?.pattern([[0, 0.3, 0.6, 80], [120, 0.12, 0.45, 60]]); G.audio?.checkpoint?.(false); }
    else if (ev.grade === 'good') H?.rumble(0.35 + k * 0.4, 0.4, 110 + k * 80);
    else if (ev.grade === 'sketchy') H?.pattern([[0, 0.85, 0.6, 160], [190, 0.5, 0.4, 120], [350, 0.3, 0.3, 100]]);
    // the combo: jumps landed one after another (within four seconds), each a half more, up to five times
    if (ev.points > 0 && ev.grade !== 'sketchy') { this.combo = now - this.lastLand < 4 ? Math.min(5, this.combo + 0.5) : 1; }
    else if (ev.grade === 'sketchy') this.combo = 1;
    if (ev.points > 0 || ev.grade !== 'hop') this.lastLand = now;
    const pts = Math.round(ev.points * this.combo / 10) * 10;
    if (pts > 0) { this.score += pts; this.scoreT = 8; }
    const me2 = G.brothers.me;
    let best = '';
    if (pts > (me2.mxBest || 0) && pts >= 500) { me2.mxBest = pts; best = 'NEW BEST JUMP'; }
    const names = ev.labels.join(' + ').toUpperCase();
    const line = pts > 0 ? `+${fmt(pts)}${this.combo > 1 ? `  ×${this.combo}` : ''}` : '';
    if (ev.grade === 'hop') { if (pts) this.call(names, line, best, 'gd', 1.6); return; }
    const [title, cls] = GRADE[ev.grade];
    this.call(names || title, names ? line || title : line, names ? (best || title + (ev.boost ? ' · SPEED' : '')) : (best || (ev.boost ? 'SPEED' : '')), cls, names ? 2.2 : 1.5);
  }
  // a call-out in the middle of the screen: the big line, a smaller one under it, a label
  call(big, small, label, cls, secs) {
    const $ = this.$;
    $.popB.textContent = big; $.popS.textContent = small || ''; $.popE.textContent = label || '';
    $.pop.className = 'mxPop show ' + cls; void $.pop.offsetWidth; $.pop.style.animationDuration = secs + 's';
    this.popT = secs;
  }
  // dust off the ground under a bike: n soft brown puffs thrown out round it, and a few clods
  dust(v, n, k) {
    const fx = this.G.combat?.fx, D = this.G.breakables?.debris, y = (v.y || 0) + 0.15;
    for (let i = 0; i < n; i++) {
      const a = Math.random() * Math.PI * 2, s = (1.2 + Math.random() * 2.4) * k;
      this._p.set(v.x + Math.cos(a) * 0.5, y + Math.random() * 0.3, v.z + Math.sin(a) * 0.5);
      this._v.set(Math.cos(a) * s, 0.4 + Math.random() * 1.1, Math.sin(a) * s);
      fx?.puff(this._p, this._v, DIRT, 0.45, 0.5, 2.2 + 1.4 * k, 1.1 + Math.random() * 0.8);
    }
    if (D && k > 0.9) D.burst('grit', Math.round(4 + 6 * k), v.x, y, v.z, 0, 2.2 * k, 0, 2.4 * k, CLOD);
  }
  // ---------------------------------------------------------------- every frame
  update(dt) {
    const G = this.G, B = G.brothers, me = B?.me, v = me?.vehicle ? G.traffic.byId.get(me.vehicle) : null;
    const on = v?.model === 'dirtbike' && !v.camInside;
    if (this.el.hidden === on) { this.el.hidden = !on; document.body.classList.toggle('mxOn', on); }   // (v1.4.8: the toasts up out of the way: hud.css)
    { const r = !!this.G.racing?.race; if (this._race !== r) { this._race = r; this.el.classList.toggle('race', r); } }   // (the meters below the race's bar)
    this.roost(dt);
    const m = on ? v._mx : null, air = !!m?.air;
    this.camAir += ((air && (m.airT > 0.25 || (m.pred?.t ?? 0) > 0.6) ? 1 : 0) - this.camAir) * Math.min(1, dt * (air ? 2.5 : 4));
    if (!on) return;
    const $ = this.$;
    this.popT = Math.max(0, this.popT - dt);
    // the score, while there's one to show (in a race, under the race's bar)
    this.scoreT = Math.max(0, this.scoreT - dt);
    const showScore = this.score > 0 && (this.scoreT > 0 || air);
    if ($.score.hidden === showScore) $.score.hidden = !showScore;
    if (showScore) {
      const s = fmt(this.score); if ($.scoreB.textContent !== s) $.scoreB.textContent = s;
      const c = this.combo > 1 && G.time - this.lastLand < 4 ? `×${this.combo}` : ''; if ($.combo.textContent !== c) $.combo.textContent = c;
      $.score.classList.toggle('race', !!G.racing?.race);
    }
    // the load on the springs before a lip
    const load = !air && m ? (m.load || 0) : 0, showLoad = load > 0.05 && Math.abs(v.sp || 0) > 5;
    if ($.load.hidden === showLoad) $.load.hidden = !showLoad;
    if (showLoad) $.loadI.style.width = (load * 100).toFixed(0) + '%';
    // in the air: the gauge, and what's being pulled
    const showG = air && (m.airT > 0.2 || (m.pred?.t ?? 0) > 0.45) && Number.isFinite(m.pred?.t);
    if ($.gauge.hidden === showG) $.gauge.hidden = !showG;
    let live = '';
    if (air) {
      const e = wrapPi(m.pitch - (m.pred?.slope ?? 0) - LAND.ideal);
      $.needle.style.left = this.gx(e).toFixed(1) + '%';
      const ae = e > 0 ? e / LAND.noseHigh : -e, whip = Math.abs(m.whip || 0);
      $.gauge.className = 'mxGauge ' + (ae <= LAND.perfect.pitch && whip <= LAND.perfect.whip ? 'pf' : ae <= LAND.good.pitch && whip <= LAND.good.whip ? 'gd' : 'bad');
      const out = TRICK_LIST.filter(k => m.tr?.[k]).map(k => TRICKS[k].name.toUpperCase());
      if (Math.abs(m.whip || 0) > 0.5) out.push('WHIP');
      if (Math.abs(m.rot || 0) > 2.4) out.push((m.rot > 0 ? 'BACKFLIP' : 'FRONT FLIP') + (Math.abs(m.rot) > 7 ? ' ×' + Math.floor((Math.abs(m.rot) + 0.9) / (Math.PI * 2) + 0.0001) : ''));
      live = out.join(' + ');
      // (a trick still out with the ground coming: the warning)
      const late = TRICK_LIST.some(k => m.tr?.[k]?.p > 0.3) && (m.pred?.t ?? 9) < 0.55;
      if (late) live = live ? live + ' · PULL IT IN!' : 'PULL IT IN!';
      $.live.classList.toggle('warn', late);
      // (v1.4.0) the first few big jumps: how to flip (lean all the way: the stick, Shift / Ctrl, or the lean buttons)
      if (!live && Number.isFinite(m.pred?.t) && m.pred.t > 0.75 && m.airT < 0.7 && ((this.flipHints || 0) < 5 || m.hint)) {
        if (!m.hint) { m.hint = 1; this.flipHints = (this.flipHints || 0) + 1; }
        live = 'LEAN BACK: BACKFLIP · LEAN FORWARD: FRONT FLIP';
      }
    }
    if (live !== this.liveTxt) { this.liveTxt = live; $.live.textContent = live; }
    this.approach(v, m, air);
  }
  // coming up to one of a venue's jumps on the ground: its name and how far, the speeds it's landed at (green, with the
  // assists as they're set) and the one it's built for (gold), the needle at your speed, and what to do about it
  approach(v, m, air) {
    const G = this.G, $ = this.$;
    const J = !air && m && !(m.crash > 0) ? G.motocross?.jumpAhead?.(v.x, v.z, 60) : null;
    const show = !!J && J.d > 1.2 && G.racing?.race?.state !== 'countdown';
    if ($.speed.hidden === show) $.speed.hidden = !show;
    if (!show) return;
    const easy = (G.input?.assists ?? 1) > 0.5, [lo, hi] = easy ? J.win : J.win0, V = J.v, a = V * 0.55, b = V * 1.45;
    const x = s => clamp((s - a) / (b - a), 0, 1) * 100;
    if (this._jk !== J.key + easy) {
      this._jk = J.key + easy;
      $.z1.style.left = x(lo) + '%'; $.z1.style.width = Math.max(0, x(hi) - x(lo)) + '%';
      $.z0.style.left = x(V * 0.97) + '%'; $.z0.style.width = (x(V * 1.03) - x(V * 0.97)) + '%';
    }
    const sp = Math.hypot(v.ph?.vx || 0, v.ph?.vz || 0);
    $.speedN.style.left = x(sp).toFixed(1) + '%';
    const st = sp < lo ? 'slow' : sp > hi ? 'fast' : 'ok';
    const label = `${J.name} · ${Math.round(J.d)} M`, hint = st === 'slow' ? 'MORE SPEED · OR POP IT' : st === 'fast' ? 'TOO FAST · EASE OFF' : Math.abs(sp - V) <= V * 0.03 ? 'PERFECT SPEED' : 'GOOD SPEED';
    if ($.speedL.textContent !== label) $.speedL.textContent = label;
    if ($.speedH.textContent !== hint) $.speedH.textContent = hint;
    const cls = 'mxSpeed ' + st; if ($.speed.className !== cls) $.speed.className = cls;
  }
  // dirt off the back wheel of every dirt bike near the camera that's driving hard on dirt
  roost(dt) {
    const G = this.G, fx = G.combat?.fx; if (!fx) return;
    this.roostT -= dt; if (this.roostT > 0) return; this.roostT = 0.045;
    const B = G.brothers, list = [], mine = B?.me?.vehicle ? G.traffic.byId.get(B.me.vehicle) : null;
    if (mine?.model === 'dirtbike') list.push(mine);
    for (const r of G.racing?.race?.racers || []) if (r.v !== mine && r.v?.model === 'dirtbike') list.push(r.v);
    for (const v of list) {
      const ph = v.ph; if (!ph || v._mx?.air || v._mx?.crash > 0 || !ph.soft || !this.near(v, 55)) continue;
      const thr = ph.thr || 0, sp = Math.abs(v.sp || 0), slip = ph.slip || 0;
      const k = clamp(thr * (sp > 2 ? 1 : 0.6) * (0.5 + Math.min(1, sp / 14)) + slip * 0.8, 0, 1.4);
      if (k < 0.35) continue;
      const c = Math.cos(v.heading), s = Math.sin(v.heading), bx = v.x - c * 0.75, bz = v.z - s * 0.75, y = (v.y || 0) + 0.12;
      for (let i = 0; i < (k > 0.9 ? 2 : 1); i++) {
        const side = (Math.random() - 0.5) * 1.6;
        this._p.set(bx - s * side * 0.2, y, bz + c * side * 0.2);
        this._v.set(-c * (3 + 5 * k) - s * side, 1.2 + Math.random() * 1.8 * k, -s * (3 + 5 * k) + c * side);
        fx.puff(this._p, this._v, DIRT, 0.32 * k, 0.25, 1.4 + k, 0.7 + Math.random() * 0.5);
      }
      if (k > 0.8 && Math.random() < 0.35) G.breakables?.debris?.burst('grit', 2, bx, y + 0.1, bz, -c * (4 + 4 * k), 1.6 + 1.5 * k, -s * (4 + 4 * k), 1.2, CLOD);
    }
  }
}
