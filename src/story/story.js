// The story (v0.60): the mission manager for the Chapter 1 opening, and the mission start markers it shares with
// the side quests. The game opens in free roam and stays there: nothing here starts on its own, nags, rings or
// texts. Chapter 1 begins only when you walk into the main story marker at the pub by Shepherd's Hill (Dez's work,
// The Shepherd's Crook) and say yes. Every step is data (www/data/story/chapter1_opening.json): the cutscenes, the
// calls and texts through the phone, the drive to Whitley, the six drops (each a real road, its twist, its lines, its
// weather stage), the scripted police chase (chase.js / chaseScript.js, its tuning there too) and the call after it,
// then a fade to black, a save, the chapter's title card and back to free roam. Weather and time follow the story
// (weatherTimeline.js), not the boot clock. Lines play by ID through vo.js (the recordings, lip-synced; subtitles only for a
// timer if not). A save after each part and each drop; a wrecked car or a failed chase retries from the checkpoint.
import { VoicePlayer } from './vo.js';
import { WeatherTimeline } from './weatherTimeline.js';
import { Markers } from './markers.js';
import { Chase } from './chase.js';
import { CowHead } from './cowHead.js';
import { snapRoad, kerbOf } from './util.js';
import { Director, lastOrders, smudge, handoverShot } from './cutscene.js';

export const CH1 = 'ch1_opening';
const CONTACTS = {
  kez: { id: 'kez', name: 'Kez', sub: 'Cousin · old school', colour: '#35b6ff', initials: 'K' },
  brian: { id: 'brian', name: 'Brian (work)', sub: "The Shepherd's Crook", colour: '#c9a227', initials: 'B', noAnswer: 'Brian declined the call. Fair.' },
  smudge: { id: 'smudge', name: 'Smudge', sub: 'Kez\'s mate', colour: '#7d8a99', initials: 'S', noAnswer: 'Smudge doesn\'t answer the phone.' },
};
// the state a fresh game has: Chapter 1 not started, nothing done, every marker as its definition says
export function freshState() { return { v: 1, ch1: 'none', step: null, cp: null, done: [], hidden: [], hideAll: false, texts: [], unread: 0, stats: { chaseAttempts: 0 } }; }
// the step after this one, and what the chapter looks like once it's at a step (pure: tests)
export function nextStep(D, id) { const s = D.steps.find(q => q.id === id); return s ? s.next || null : null; }
export function stepIndex(D, id) { return D.steps.findIndex(q => q.id === id); }
export function dropFor(D, id) { const s = D.steps.find(q => q.id === id); return s?.kind === 'drop' ? D.drops.find(d => d.n === s.drop) : null; }
// the weather stage a step starts in (a drop's own stage, or the first of its list)
export function stageFor(D, id) { const s = D.steps.find(q => q.id === id); if (!s) return null; if (s.weather) return s.weather; const d = dropFor(D, id); return d ? [].concat(d.weather)[0] : null; }
// a step-by-step position check: in the marked zone, stopped (or slow), in a car
export function arrived(pos, target, radius, speed, maxSpeed = 2.6) { return Math.hypot(pos.x - target.x, pos.z - target.z) < radius && Math.abs(speed) < maxSpeed; }

export class Story {
  constructor(G) {
    this.G = G; this.st = freshState(); this.D = null; this.ready = false;
    this.tok = 0; this.mission = null; this.scene = null; this.hold = null; this.actors = []; this.props = new Map(); this.carried = [];
    this.waits = []; this.tweens = []; this.walkers = []; this.skipping = false; this.skipHeld = 0; this.prompt = null; this.stepPrompt = null;
    this.dir = new Director(this);
    this.cow = new CowHead(G.scene);
    this.callState = null; this.wantCall = null;
    this.el = {};
    this.buildHud();
    this.vo = new VoicePlayer({ el: this.el.sub });
    this.noAudio = G.Q?.get?.('vo') === '0';
    this.vo.noAudio = this.noAudio;
    this.load();
  }
  async load() {
    try {
      const r = await fetch('data/story/chapter1_opening.json'); this.D = await r.json();
      await this.vo.fetch('data/vo/chapter1_opening.json');
    } catch (e) { console.warn('story', e); return; }
    this.weather = new WeatherTimeline(this.G.world, this.D.weather);
    this.markers = new Markers(this, this.D.markers);
    this.chase = new Chase(this, this.D.chase);
    const saved = this.G.save?.data?.story; if (saved) this.restore(saved);
    this.ready = true;
    // a save made in the middle of the opening: back to the last checkpoint
    if (this.st.ch1 === 'active' && this.st.step && !this.G.Q?.get?.('story')) this.waitFor(() => this.worldReady(), () => this.run(this.st.step, { checkpoint: true }));
    // ?story=<step> (dev, screenshots): straight to a step
    const q = this.G.Q?.get?.('story'); if (q) this.waitFor(() => this.worldReady(), () => this.devJump(q));
  }
  worldReady() { return !this.G._needGround && this.G.interiors?.ready && this.G.frame > 2; }
  // ---------------------------------------------------------------- state
  get activeMission() { return this.mission; }
  get done() { return this._done ||= new Set(this.st.done); }
  get busy() { return !!(this.scene || this.hold); }
  get inChapter() { return this.st.ch1 === 'active'; }
  saveState() { const m = this.markers; return { ...this.st, done: [...this.done], hidden: m ? [...m.hidden] : this.st.hidden, hideAll: m ? m.hideAll : this.st.hideAll }; }
  restore(s) {
    this.st = { ...freshState(), ...s }; this._done = new Set(this.st.done || []);
    if (this.markers) { this.markers.hidden = new Set(this.st.hidden || []); this.markers.hideAll = !!this.st.hideAll; }
  }
  save() { this.st.done = [...this.done]; this.G.save?.now?.(); }
  // ---------------------------------------------------------------- HUD bits (objective, subtitle, prompt, chase meter, title card, fade, skip)
  buildHud() {
    const hud = document.getElementById('hud') || document.body, mk = (id, cls, html = '') => { const e = document.createElement('div'); e.id = id; if (cls) e.className = cls; e.innerHTML = html; e.hidden = true; hud.appendChild(e); return e; };
    this.el.obj = mk('storyObj', 'story-obj', '<small></small><b></b><i></i>');
    this.el.sub = mk('storySub', 'story-sub');
    this.el.prompt = mk('storyPrompt', 'story-prompt', '<kbd>F</kbd><span></span>');
    this.el.chase = mk('storyChase', 'story-chase', '<b></b><div class="bar"><u></u></div><div class="esc"><u></u></div><small></small>');
    this.el.banner = mk('storyBanner', 'story-banner', '<small></small><b></b>');
    this.el.card = mk('storyCard', 'story-card', '<small></small><b></b><i></i>');
    this.el.fade = mk('storyFade', 'story-fade'); this.el.fade.style.opacity = '0';
    this.el.skip = mk('storySkip', 'story-skip', '<span>Hold F to skip</span><u></u>');
    this.el.bars = mk('storyBars', 'story-bars', '<i></i><i></i>');
    this.el.prompt.addEventListener('click', () => this.use());
    const sk = this.el.skip; sk.addEventListener('pointerdown', e => { e.stopPropagation(); this.skipTouch = true; }); for (const t of ['pointerup', 'pointercancel', 'pointerleave']) sk.addEventListener(t, () => { this.skipTouch = false; });
  }
  objective(text, small = '', extra = '') {
    const e = this.el.obj; if (!text) { e.hidden = true; this._obj = null; return; }
    this._obj = { text, small, extra }; e.hidden = false; e.children[0].textContent = small; e.children[1].textContent = text; e.children[2].textContent = extra;
  }
  banner(big, small = '', secs = 3) { const e = this.el.banner; e.children[0].textContent = small; e.children[1].textContent = big; e.hidden = false; e.classList.remove('show'); void e.offsetWidth; e.classList.add('show'); clearTimeout(this._bannerT); this._bannerT = setTimeout(() => { e.hidden = true; }, secs * 1000); }
  // ---------------------------------------------------------------- timing primitives for the scripts (game time; a skip resolves them)
  wait(secs) { return new Promise(res => { if (this.skipping || secs <= 0) return res(); this.waits.push({ t: secs, res }); }); }
  waitFor(pred, then) { this.waits.push({ pred, res: then }); }
  until(pred) { return new Promise(res => this.waitFor(pred, res)); }
  tween(secs, fn) { return new Promise(res => { if (this.skipping) { fn(1); return res(); } this.tweens.push({ t: 0, dur: secs, fn, res }); }); }
  say(ids) { if (this.skipping) return Promise.resolve(); return this.vo.play(ids); }
  fade(to, secs = 0.6) {
    const e = this.el.fade; e.hidden = false; const from = +e.style.opacity || 0;
    if (this.skipping && to > 0) secs = 0.15;
    const fn = k => { e.style.opacity = String(from + (to - from) * k); if (k >= 1 && to <= 0) e.hidden = true; }; fn.fade = true;
    return this.tween(secs, fn);
  }
  // the cutscene scripts see the story through this: once their step is cancelled (a dev jump, a reset) every timed
  // call they make just never finishes, so a stale script can't fade the screen or move anyone afterwards
  guard(live) {
    const S = this, hang = () => new Promise(() => { });
    const timed = new Set(['wait', 'say', 'fade', 'tween', 'walk', 'until', 'goInside', 'goOutside', 'carry', 'spill', 'place', 'cast']);
    return new Proxy(S, { get(t, k) {
      const v = t[k];
      if (typeof v !== 'function' || !timed.has(k)) return v;
      return (...a) => { if (!live()) return hang(); const r = v.apply(t, a); return r && typeof r.then === 'function' ? r.then(x => (live() ? x : hang())) : r; };
    } });
  }
  // ---------------------------------------------------------------- the cast
  get hero() { const B = this.G.brothers; return B.actor[B.active]; }
  place(a, x, z, y, heading) { a.x = x; a.z = z; if (y != null) a.y = y; if (heading != null) a.heading = heading; a.speed = 0; if (a === this.hero) this.syncMe(); }
  syncMe() { const me = this.G.brothers.me, a = this.hero; me.x = a.x; me.z = a.z; me.y = a.y; me.heading = a.heading; }
  cast(name, look, x, z, y, heading) {
    const P = this.G.people.constructor, l = look ? { ...P.randomLook(Math.random), ...look } : { ...P.randomLook(Math.random), umbrella: 0 };
    const a = { id: 'story-' + name, name, x, y: y ?? 0, z, heading: heading ?? 0, look: l, visible: true, speed: 0, speedNow: 0, t: Math.random() * 9, phase: 0, pose: 'idle' };
    // whose lines they speak, for lip sync (vo.js mouth): Brian, Smudge, the drop customers R1-R6
    a.speaker = { brian: 'BRIAN', smudge: 'SMUDGE', kez: 'KEZ' }[name] || (/^recipient(\d)$/.test(name) ? 'R' + name.slice(9) : null);
    this.actors.push(a); return a;
  }
  clearCast() { this.actors = []; for (const [, o] of this.props) this.G.scene.remove(o); this.props.clear(); this.carried = []; this.walkers = []; this.dir.clear(); }
  prop(name, obj) { this.G.scene.add(obj); this.props.set(name, obj); return obj; }
  carry(a, obj, fwd = 0.4, h = 1.1) { this.carried = this.carried.filter(c => c.obj !== obj); this.carried.push({ a, obj, fwd, h }); }
  walkTime(a, pts, speed) { let d = 0, x = a.x, z = a.z; for (const [px, pz] of pts) { d += Math.hypot(px - x, pz - z); x = px; z = pz; } return d / speed; }
  walk(a, pts, speed = 1.3) {
    return new Promise(res => {
      if (this.skipping) { const [x, z] = pts[pts.length - 1]; a.x = x; a.z = z; a.speed = 0; if (a === this.hero) this.syncMe(); return res(); }
      this.walkers = this.walkers.filter(w => w.a !== a); this.walkers.push({ a, pts: pts.slice(), speed, res });
    });
  }
  // the tray goes: three pints over Terry
  spill(tray, target) {
    this.carried = this.carried.filter(c => c.obj !== tray);
    const pints = tray.userData.pints || [], y0 = target.y + 0.5;
    const flying = pints.map((p, i) => { p.updateWorldMatrix(true, false); const w = p.getWorldPosition(p.position.clone()); tray.remove(p); this.G.scene.add(p); p.position.copy(w); this.props.set('pint' + i, p);
      const dx = target.x - w.x, dz = target.z - w.z, d = Math.hypot(dx, dz) || 1; return { p, vx: dx / d * (2.2 + i * 0.4) + (i - 1) * 0.5, vz: dz / d * (2.2 + i * 0.4) - (i - 1) * 0.4, vy: 2.0 + i * 0.3, spin: 6 + i * 3 }; });
    const tr = { p: tray, vx: 0, vz: 0, vy: 0.6, spin: 4 };
    this.tweens.push({ t: 0, dur: 1.6, res: () => { }, fn: (k, dt) => {
      for (const f of [...flying, tr]) { if (f.p.position.y <= y0 - 0.45 && f.vy < 0) continue; f.vy -= 9.8 * dt; f.p.position.x += f.vx * dt; f.p.position.z += f.vz * dt; f.p.position.y = Math.max(y0 - 0.45, f.p.position.y + f.vy * dt); f.p.rotation.x += f.spin * dt; f.p.rotation.z += f.spin * 0.6 * dt; }
    } });
    this.G.audio?.play?.('Glass_Break', target.x, target.y + 1, target.z, 0.5);
  }
  // inside an interior for a scene (and back out): the same switches as walking in through the door, without the prompt
  goInside(s) {
    const I = this.G.interiors, me = this.G.brothers.me, b = I.ensure(s);
    me.inside = s.id; I.hideVeg(s); this.hero.y = me.y = b.floor0; return b;
  }
  goOutside(s) {
    const G = this.G, I = G.interiors, B = G.brothers, me = B.me;
    me.inside = null; I.showVeg();
    me.x = s.dx; me.z = s.dz; me.y = G.tiles.ground(s.dx, s.dz) ?? me.y; me.heading = Math.atan2(-s.ay[1], -s.ay[0]);
    const a = this.hero; a.x = me.x; a.z = me.z; a.y = me.y; a.heading = me.heading; a.speed = 0;
    B.vel.x = B.vel.z = 0; B.cam.yaw = me.heading + Math.PI; B.cam.pitch = 0.28;
  }
  // ---------------------------------------------------------------- the car
  car() { return this.G.traffic.byId.get(this.D.car.id) || null; }
  ensureCar(at, heading) {
    const G = this.G, C = this.D.car; let v = this.car();
    if (v && (v.dead || v.burnt || v.burning || (v.eng || 0) >= 1)) { if (this.G.brothers.vehicleOf(this.G.brothers.me) === v) this.G.brothers.me.vehicle = null; G.traffic.remove(v); v = null; }
    const k = at ? kerbOf(G.net, snapRoad(G.net, at.x, at.z, at.road || ''), heading) : null;
    if (!v) {
      v = G.traffic.add({ id: C.id, kind: 'parked', model: C.model, paint: C.paint, tune: C.tune, x: k?.x ?? at.x, y: G.tiles.ground(k?.x ?? at.x, k?.z ?? at.z) ?? 0, z: k?.z ?? at.z, heading: k?.heading ?? heading ?? 0, parked: true, free: true, owner: 'Dez', name: C.name, plate: C.plate });
    } else if (k) { v.x = k.x; v.z = k.z; v.heading = k.heading; v.y = G.tiles.ground(k.x, k.z) ?? v.y; v.sp = 0; if (v.ph) { v.ph.vx = v.ph.vz = v.ph.w = 0; } }
    v.tune = C.tune; v.storyCar = true; v.dmg = [0, 0, 0, 0]; v.eng = 0; v.fuel = 1;
    return v;
  }
  seat(v) {
    const G = this.G, B = G.brothers, me = B.me, cur = B.vehicleOf(me);
    if (cur && cur !== v) { cur.player = false; cur.parked = true; }
    v.parked = false; v.player = true; v.free = true; v.hidden = false; me.vehicle = v.id; v.sp = 0; me.inside = null;
    me.x = v.x; me.z = v.z; me.y = v.y; me.heading = v.heading;
    G.carDyn.loose.delete(v); if (v.ph) { v.ph.vx = v.ph.vz = v.ph.w = 0; v.ph.gear = 1; v.ph.rpm = 900; }
    B.cam.yaw = v.heading + Math.PI; B.cam.lastUser = -10;
  }
  wrecked(v) { return !!(v && (v.dead || v.burning || v.burnt || (v.eng || 0) >= 1)); }
  // ---------------------------------------------------------------- phone
  text(id) {
    const line = this.vo.line(id); if (!line) return;
    const h = this.G.world.hours(), at = String(Math.floor(h)).padStart(2, '0') + ':' + String(Math.floor((h % 1) * 60)).padStart(2, '0');
    this.st.texts.push({ id, from: 'kez', body: line.text, at }); this.st.unread++;
    this.G.hud.toast?.(`Kez: ${line.text}`, 5); this.G.audio?.play?.('UI_Notification', this.G.brothers.me.x, this.G.brothers.me.y, this.G.brothers.me.z, 0.4);
    this.pulse(true); this.G.phone?.render?.(true);
  }
  pulse(on) { document.getElementById('bPhone')?.classList.toggle('pulse', !!on); this._pulse = !!on; }
  contacts() { const c = [CONTACTS.kez]; if (this.st.ch1 !== 'none') c.push(CONTACTS.brian); if (this.done.has('smudge') || stepIndex(this.D, this.st.step) > stepIndex(this.D, 'smudge')) c.push(CONTACTS.smudge); return c; }
  contact(id) { return CONTACTS[id] || null; }
  // the phone asked to call someone: a story call if one's waiting, otherwise their voicemail line
  call(id) {
    if (this.wantCall && this.wantCall.contact === id) { const w = this.wantCall; this.wantCall = null; w.res(); return 'story'; }
    return CONTACTS[id]?.noAnswer || `${CONTACTS[id]?.name || 'They'} didn't pick up.`;
  }
  // a call through the phone UI: the contact card, the timer, the lines as subtitles on the phone and the HUD
  async playCall(contact, lines, incoming = false) {
    const P = this.G.phone, a = this.hero, me = this.G.brothers.me;
    this.callState = { contact: CONTACTS[contact], t0: this.G.time, incoming, line: null };
    P.el.hidden = false; P.go('call', true);
    if (!me.vehicle) a.phoneT = 999;
    await this.say(lines);
    this.callState.ended = true; P.render(true);
    await this.wait(0.8);
    a.phoneT = 0; this.callState = null;
    if (P.screen === 'call') P.toggle(false);
  }
  // ---------------------------------------------------------------- the chapter
  canStart() { return this.ready && this.st.ch1 !== 'active' && !this.busy && !this.G.racing?.active && !this.G.fishing?.active; }
  startMission(id, from = 'marker') {
    if (id === CH1) return this.startChapter();
    const q = this.D.sideQuests[id]; if (!q) return false;
    if (this.mission) return false;
    this.mission = id; this.side = { id, q, t: 0, x: this.G.brothers.me.x, z: this.G.brothers.me.z, base: this.sideBase(q) };
    this.banner(q.title, 'Side quest'); this.objective(q.objective, q.title);
    return true;
  }
  sideBase(q) { const G = this.G; return { fish: G.fishing?.caught?.length ?? G.fishing?.stats?.landed ?? 0, races: G.racing?.finished ?? G.racing?.results?.length ?? 0 }; }
  sideUpdate(dt) {
    const S = this.side; if (!S) return; S.t += dt;
    const G = this.G, b = this.sideBase(S.q), me = G.brothers.me;
    const ok = S.q.complete === 'fishLanded' ? b.fish > S.base.fish : S.q.complete === 'raceFinished' ? b.races > S.base.races : false;
    if (ok) { this.done.add(S.id); this.banner('Side quest complete', S.q.title, 4); this.endSide(); this.save(); return; }
    // walked off (well away from where it started for a while): it ends, and its marker comes back
    if (Math.hypot(me.x - S.x, me.z - S.z) > 1500) { this.banner('Side quest abandoned', S.q.title, 3); this.endSide(); }
  }
  endSide() { this.side = null; this.mission = null; this.objective(null); }
  startChapter() {
    if (!this.canStart()) return false;
    if (this.mission) this.endSide();
    this.st.ch1 = 'active'; this.st.step = 'lastOrders'; this.mission = CH1;
    this.run('lastOrders');
    return true;
  }
  // a step from the top (or its checkpoint after a load or a retry): each kind has its runner
  run(id, opts = {}) {
    const step = this.D.steps.find(s => s.id === id); if (!step) return;
    const tok = ++this.tok; this.mission = CH1; this.st.ch1 = 'active'; this.st.step = id;
    this.vo.stop(); this.hold = null; this.scene = null; this.stepPrompt = null; this.objective(null); this.waits = this.waits.filter(w => w.keep);
    // a fade under way carries on into the next step, except after a jump or a checkpoint load (straight back to picture)
    this.tweens = this.tweens.filter(t => t.fn?.fade && !(opts.checkpoint || opts.jump));
    if (opts.checkpoint || opts.jump) { this.el.fade.style.opacity = '0'; this.el.fade.hidden = true; }
    this.cow.set(true);
    if (!this.weather.active) { this.weather.begin(stageFor(this.D, id) || 'sunny', true, this.st.scale0); this.st.scale0 = this.weather.saved.scale; }
    else if (opts.checkpoint || opts.jump) this.weather.go(stageFor(this.D, id) || 'sunny', true);
    const live = () => tok === this.tok;
    const r = this['step_' + step.kind](step, live, opts);
    Promise.resolve(r).catch(e => { console.warn('story step', id, e); });
  }
  advance(step, live) {
    if (!live()) return;
    const nx = step.next;
    if (step.save !== false) { this.done.add(step.id); this.save(); }
    if (nx) this.run(nx);
  }
  // free roam again, Chapter 1 back to not started (dev), or finished
  reset(toFree = true) {
    this.tok++; this.vo.stop(); this.chase?.stop(); this.clearCast(); this.hold = null; this.scene = null; this.stepPrompt = null; this.side = null; document.body.classList.remove('story-cine'); this.el.bars.hidden = true; this.el.skip.hidden = true;
    this.objective(null); this.el.chase.hidden = true; this.el.skip.hidden = true; this.el.bars.hidden = true; this.fade(0, 0.2); this.pulse(false);
    this.G.hud.nav?.set?.(null); this.dropZone(null); this.weather?.end(); this.cow.set(false); this.mission = null;
    if (this._traffic) { this.G.traffic.maxVehicles = this._traffic; this._traffic = null; }
    if (toFree) { this.st = { ...freshState(), hidden: [...(this.markers?.hidden || [])] }; this._done = new Set(); this.save(); }
  }
  // ---------------------------------------------------------------- step runners
  async step_cutscene(step, live) {
    const G = this.G;
    this.weather.go(step.weather, true);
    this.scene = step.scene; this.el.bars.hidden = false; this.el.skip.hidden = false; document.body.classList.add('story-cine');
    await this.fade(1, 0.35);
    if (!live()) return;
    try { const g = this.guard(live); await (step.scene === 'lastOrders' ? lastOrders(g) : smudge(g)); } catch (e) { console.warn('cutscene', e); }
    if (!live()) return;
    this.scene = null; this.skipping = false; this.el.bars.hidden = true; this.el.skip.hidden = true; this.dir.clear(); document.body.classList.remove('story-cine');
    if (step.scene === 'smudge') { const v = this.car(); if (v) { /* back out on the street by the car */ } }
    G.brothers.cam.lastUser = -10;
    this.fade(0, 0.6);
    this.advance(step, live);
  }
  async step_call(step, live, opts) {
    const G = this.G;
    if (opts.checkpoint || opts.jump) this.placeFor(step.id);
    this.objective(step.objective, this.D.title);
    if (step.prompt) { this.stepPrompt = null; G.hud.toast?.('📱 ' + step.objective, 4); }
    this.pulse(true);
    await new Promise(res => { this.wantCall = { contact: step.contact, res }; });
    if (!live()) return;
    this.pulse(false); this.objective('On the phone to Kez', this.D.title);
    await this.playCall(step.contact, step.lines);
    if (!live()) return;
    await this.say(step.after);
    if (!live()) return;
    if (step.text) { this.st.texts.push({ id: step.id, from: step.contact, body: step.text.body, at: this.clock() }); this.st.unread++; G.hud.toast?.('Kez: ' + step.text.body, 5); this.pulse(true); }
    if (step.next === 'end') return this.finish(step, live);
    this.advance(step, live);
  }
  clock() { const h = this.G.world.hours(); return String(Math.floor(h)).padStart(2, '0') + ':' + String(Math.floor((h % 1) * 60)).padStart(2, '0'); }
  async step_drive(step, live, opts) {
    const G = this.G, B = G.brothers, me = B.me, W = this.D.whitley, site = G.interiors.byId.get(W.site);
    if (opts.checkpoint || opts.jump) this.placeFor(step.id);
    this.banner(step.part.split(' · ')[1] || step.part, step.part.split(' · ')[0]);
    this.weather.go(step.weather);
    const pub = G.interiors.byId.get(this.D.pub.site);
    let v = this.car();
    if (!v) v = this.ensureCar({ x: pub.dx, z: pub.dz }, null);
    this.objective(step.objective, step.part); G.hud.nav.set({ x: v.x, z: v.z, name: this.D.car.name });
    await this.until(() => !live() || B.vehicleOf(me) === this.car());
    if (!live()) return;
    this.pulse(false);
    this.say(step.ambient[0][1]);
    this.objective(step.objective2, step.part); G.hud.nav.set({ x: site.dx, z: site.dz, name: W.name });
    let driveT = 0, said = 1;
    const target = { x: site.dx, z: site.dz };
    const ok = await this.until(() => {
      if (!live()) return true;
      const car = this.car(); if (this.wrecked(car)) return true;
      if (B.vehicleOf(me)) driveT += G.dt;
      if (said === 1 && driveT > 20) { said++; this.say(step.ambient[1][1]); }
      if (said === 2 && driveT > 70) { said++; this.say(step.ambient[2][1]); }
      return Math.hypot(me.x - target.x, me.z - target.z) < W.arriveRadius;
    });
    if (!live()) return;
    if (this.wrecked(this.car())) return this.retry(step, step.wreckLine);
    this.objective(step.objective3, step.part); G.hud.nav.set(null); this.dropZone({ x: site.dx, z: site.dz }, '#f5c518', 2.2);
    this.stepPrompt = { text: 'Go inside · Smudge', x: site.dx, z: site.dz, r: 2.6, onFoot: true };
    await new Promise(res => { this.stepPrompt.go = res; });
    if (!live()) return;
    this.stepPrompt = null; this.dropZone(null);
    this.advance(step, live);
  }
  async step_drop(step, live, opts) {
    const G = this.G, B = G.brothers, me = B.me, d = dropFor(this.D, step.id);
    if (opts.checkpoint || opts.jump) this.placeFor(step.id);
    const stages = [].concat(d.weather);
    this.weather.go(stages[0]);
    if (d.n === 1) this.banner('Six Drops', 'Part 2');
    await this.wait(opts.jump ? 0.5 : 2.2); if (!live()) return;
    this.text(d.text);
    if (d.traffic && !this._traffic) { this._traffic = G.traffic.maxVehicles; G.traffic.maxVehicles = Math.round(G.traffic.maxVehicles * d.traffic); }
    let target = { x: d.at[0], z: d.at[1], r: d.radius, name: d.name }, timer = d.timer || 0, late = false, warnedFront = false, redirected = false;
    const t0 = G.time, startDist = Math.hypot(me.x - target.x, me.z - target.z);
    const goTo = t => { const p = snapRoad(G.net, t.x, t.z, t.road || ''); target = { ...t, x: p.x, z: p.z }; G.hud.nav.set({ x: p.x, z: p.z, name: t.name }); this.dropZone({ x: p.x, z: p.z }, '#f5c518', Math.min(4, t.r * 0.3)); };
    goTo({ ...target, road: d.road });
    this.objective(d.objective, this.D.title);
    let stage = 0;
    for (;;) {
      const res = await this.until(() => {
        if (!live()) return 'x';
        const car = this.car(); if (this.wrecked(car)) return 'wreck';
        const left = timer ? timer - (G.time - t0) : 0;
        if (timer) { this.el.obj.children[2].textContent = left > 0 ? `${Math.floor(left / 60)}:${String(Math.floor(left % 60)).padStart(2, '0')} left` : 'late!'; if (left <= 0 && !late) { late = true; } }
        // drop 4: the rain gets heavier on the way, dusk by the time you're there
        if (stages.length > 1 && stage === 0 && Math.hypot(me.x - target.x, me.z - target.z) < startDist * 0.55) { stage = 1; this.weather.go(stages[1]); }
        // drop 3: pulling up out the front
        if (d.front && !warnedFront && B.vehicleOf(me) && arrived(me, { x: d.front.at[0], z: d.front.at[1] }, d.front.radius, car?.sp || 0, 3)) { warnedFront = true; this.text(d.front.line); }
        return B.vehicleOf(me) === car && arrived(me, target, target.r, car.sp || 0) ? 'here' : null;
      });
      if (!live()) return;
      if (res === 'wreck') return this.retry(step, 'DROP_WRECK');
      // drop 5: nobody there; Kez rings with the new place
      if (d.redirect && !redirected) {
        redirected = true; this.dropZone(null);
        await this.say(d.arriveLines); if (!live()) return;
        await this.wait(0.8);
        this.ring('kez'); await this.wait(1.2); if (!live()) return;
        await this.playCall('kez', d.redirect.call, true); if (!live()) return;
        goTo({ x: d.redirect.at[0], z: d.redirect.at[1], r: d.redirect.radius, name: d.redirect.name, road: d.redirect.road });
        this.objective(d.objectiveRedirect, this.D.title);
        continue;
      }
      break;
    }
    if (stages.length > 1) this.weather.go(stages[stages.length - 1]);
    this.dropZone(null); G.hud.nav.set(null); this.el.obj.children[2].textContent = '';
    // the hand-over
    const handed = await this.handover(d, late, live);
    if (!live()) return;
    if (this._traffic && d.traffic) { G.traffic.maxVehicles = this._traffic; this._traffic = null; }
    if (d.twist === 'busted') return this.run('chase', { fromDrop: handed });
    this.banner(`Drop ${d.n} of 6 done`, '', 2.2);
    this.st.cp = null;
    this.advance(step, live);
  }
  // the recipient walks up to the passenger window, the lines, off they go (drop 6: the police roll up)
  async handover(d, late, live) {
    const G = this.G, car = this.car(), h = car.heading, fx = Math.cos(h), fz = Math.sin(h), lx = Math.sin(h), lz = -Math.cos(h);
    const side = car.def.W / 2;
    const r = this.cast('recipient' + d.n, d.look || null, car.x + fx * 7 + lx * (side + 2.2), car.z + fz * 7 + lz * (side + 2.2), car.y || 0, h + Math.PI);
    r.outdoors = true;
    if (G.world.cur.rain > 0.2) r.look.umbrella = d.n === 5 ? 0 : 1;
    this.hold = { car, kind: 'handover' };
    this.dir.cut(handoverShot(car, r));
    this.el.bars.hidden = false;
    await this.walk(r, [[car.x + fx * 0.3 + lx * (side + 0.75), car.z + fz * 0.3 + lz * (side + 0.75)]], 1.4);
    if (!live()) return;
    r.heading = Math.atan2(car.z - r.z, car.x - r.x);
    let lines = d.lines.slice(); if (late && d.lateLine) lines = [d.lateLine, ...lines.slice(1)];
    if (d.twist === 'busted') {
      await this.say(lines[0]); if (!live()) return;
      // headlights sweep: the police car rolls up behind
      const ch = this.chase; this.chaseOrigin = { x: car.x, z: car.z, heading: car.heading };
      ch.prepare(this.chaseOrigin);
      await this.wait(1.2); if (!live()) return;
      r.pose = 'flee';
      const run = this.walk(r, [[r.x + fx * 30 + lx * 3, r.z + fz * 30 + lz * 3]], 5.5);
      await this.say(d.spotted[0]); if (!live()) return;
      this.say(d.spotted[1]);
      this.hold = null; this.dir.clear(); this.el.bars.hidden = true;
      run.then(() => { this.actors = this.actors.filter(a => a !== r); });
      return true;
    }
    if (d.n === 1 || d.n === 5 || d.n === 3) r.pose = 'hold';
    await this.say(lines[0]); if (!live()) return;
    r.pose = 'idle';
    // they turn and go; Dez's line as they leave
    const away = this.walk(r, [[r.x - fx * 12 + lx * 1.5, r.z - fz * 12 + lz * 1.5]], 1.4);
    this.hold = null; this.dir.clear(); this.el.bars.hidden = true;
    await this.say(lines.slice(1)); if (!live()) return;
    away.then(() => { this.actors = this.actors.filter(a => a !== r); });
    return true;
  }
  ring(contact) { const P = this.G.phone; this.G.hud.toast?.(`📱 ${CONTACTS[contact].name} calling…`, 2); this.G.audio?.play?.('UI_Notification', this.G.brothers.me.x, this.G.brothers.me.y, this.G.brothers.me.z, 0.5); }
  async step_chase(step, live, opts) {
    const G = this.G, ch = this.chase;
    if (opts.checkpoint || opts.jump || !this.car() || !G.brothers.vehicleOf(G.brothers.me)) this.placeFor('chase');
    this.weather.go(step.weather, !!(opts.checkpoint || opts.jump));
    this.banner('Leg It', 'Part 3', 2.5);
    ch.start(this.chaseOrigin || null);
    if (opts.beat) ch.jumpTo(opts.beat);
    this.objective('Lose the police', step.part);
    this.el.chase.hidden = false;
    this.chaseStep = step; this.chaseLive = live;
  }
  onChaseEscaped(ch) {
    const G = this.G, step = this.chaseStep, live = this.chaseLive; this.st.stats.chaseAttempts = ch.attempts;
    this.el.chase.hidden = true;
    this.vo.play(this.D.chase.lines.escaped);
    this.banner('You lost them', '', 4);
    G.hud.bigText?.('You lost them', 3);
    this.wait(4.5).then(() => { if (live?.()) this.advance(step, live); });
  }
  onChaseFailed(ch, why) {
    const live = this.chaseLive;
    this.vo.stop(); this.vo.play(this.D.chase.lines.fail);
    this.banner(why === 'wrecked' ? 'Wrecked' : 'Busted', 'Try again', 2.5);
    this.wait(2.8).then(async () => {
      if (!live?.()) return;
      await this.fade(1, 0.4); if (!live()) return;
      ch.clear(); this.placeFor('chase');
      await this.wait(0.3); await this.fade(0, 0.5); if (!live()) return;
      ch.start(this.chaseOrigin);
    });
  }
  // the end of the opening: fade to black, a save, the chapter's title card, back to free roam
  async finish(step, live) {
    const G = this.G, C = this.D.chapterCard;
    this.objective(null); G.hud.nav.set(null);
    await this.fade(1, 1.4); if (!live()) return;
    this.st.ch1 = 'done'; this.st.step = null; this.st.cp = null; this.done.add(CH1); this.done.add('callBack'); this.save();
    const c = this.el.card; c.children[0].textContent = C.kicker; c.children[1].textContent = C.title; c.children[2].textContent = C.line; c.hidden = false; c.classList.add('show');
    await this.wait(this.G.Q?.get?.('cardhold') ? +this.G.Q.get('cardhold') : 5.5); if (!live()) return;
    c.classList.remove('show'); await this.wait(0.6); c.hidden = true;
    this.mission = null; this.weather.end(); this.cow.set(false); this.chase.stop();
    await this.fade(0, 1.2);
    G.hud.toast?.('Free roam · Chapter 1 continues another day', 4);
  }
  retry(step, line) {
    const G = this.G;
    this.say(line);
    this.banner('Car wrecked', 'Back to the checkpoint', 2.5);
    this.wait(2.6).then(async () => { await this.fade(1, 0.4); this.run(step.id, { checkpoint: true, retry: true }); await this.wait(0.3); this.fade(0, 0.5); });
  }
  // ---------------------------------------------------------------- where each step starts (checkpoints, dev jumps)
  placeFor(id) {
    const G = this.G, D = this.D, B = G.brothers, me = B.me, I = G.interiors;
    const pub = I.byId.get(D.pub.site), wh = I.byId.get(D.whitley.site);
    const onFoot = (x, z, h) => { const v = B.vehicleOf(me); if (v) { v.player = false; v.parked = true; me.vehicle = null; } me.inside = null; I.showVeg(); me.x = x; me.z = z; me.y = G.tiles.ground(x, z) ?? me.y; if (h != null) me.heading = h; Object.assign(this.hero, { x, z, y: me.y, heading: me.heading, speed: 0 }); B.cam.yaw = me.heading + Math.PI; };
    const inCar = (x, z, h, road) => { const v = this.ensureCar({ x, z, road }, h); this.seat(v); G._needGround = true; return v; };
    const idx = stepIndex(D, id);
    if (id === 'lastOrders' || id === 'kezCall' || id === 'feetSorted') {
      onFoot(pub.dx, pub.dz, Math.atan2(-pub.ay[1], -pub.ay[0]));
      if (id !== 'lastOrders') { const k = kerbOf(G.net, snapRoad(G.net, pub.dx + pub.ay[0] * -12, pub.dz + pub.ay[1] * -12)); this.ensureCar({ x: k.x, z: k.z }, k.heading); }
      G._needGround = true; return;
    }
    if (id === 'smudge') { onFoot(wh.dx, wh.dz); this.ensureCar({ x: wh.dx - wh.ay[0] * 8, z: wh.dz - wh.ay[1] * 8, road: D.whitley.road }); G._needGround = true; return; }
    if (id === 'callBack' || id === 'end') { const z = D.chase.escapeZones[0]; inCar(z.at[0], z.at[1], null); return; }
    // a drop or the chase: in the car where the last one finished (Smudge's for the first)
    const prev = idx > 0 ? D.steps[idx - 1] : null, pd = prev ? dropFor(D, prev.id) : null;
    if (id === 'chase') { const d6 = D.drops[5]; const v = inCar(d6.at[0], d6.at[1], null, d6.road); this.chaseOrigin = { x: v.x, z: v.z, heading: v.heading }; return; }
    if (pd) { const at = pd.redirect ? pd.redirect.at : pd.at; inCar(at[0], at[1], null, pd.redirect ? pd.redirect.road : pd.road); return; }
    inCar(wh.dx - wh.ay[0] * 8, wh.dz - wh.ay[1] * 8, null, D.whitley.road);
  }
  // ---------------------------------------------------------------- a drop's zone on the ground
  dropZone(p, colour = '#f5c518', r = 3) {
    const M = this.markers; if (!M) return;
    M.drop('zone'); this.zone = null;
    if (!p) return;
    this.zone = { id: 'zone', type: 'main', icon: '▼', colour, radius: r / 0.45, pos: { x: p.x, z: p.z } };
    M.build(this.zone);
  }
  // ---------------------------------------------------------------- per frame
  // before the player moves: a cutscene or hand-over holds him (returns true: the player update is skipped)
  preUpdate(dt) {
    if (!this.ready) return false;
    const G = this.G, B = G.brothers, me = B.me, I = G.input;
    // hold to skip a cutscene
    if (this.scene) {
      const held = I.held.has('use') || this.skipTouch;
      this.skipHeld = held ? this.skipHeld + dt : Math.max(0, this.skipHeld - dt * 2);
      this.el.skip.querySelector('u').style.transform = `scaleX(${Math.min(1, this.skipHeld / 0.9).toFixed(3)})`;
      if (this.skipHeld > 0.9 && !this.skipping) { this.skipping = true; this.vo.stop(); this.flushWaits(); }
      I.consume('use');
    }
    if (!this.scene && !this.hold) return false;
    if (this.hold?.car) {
      const v = this.hold.car; G.carDyn.drive(v, dt, { throttle: 0, brake: 0.8, steer: 0, handbrake: false, assists: 1 });
      me.x = v.x; me.y = v.y; me.z = v.z; me.heading = v.heading;
    }
    B.speedNow = 0;
    return true;
  }
  flushWaits() { const w = this.waits; this.waits = []; for (const q of w) { if (q.pred) this.waits.push(q); else q.res(); } for (const t of this.tweens) { t.fn(1, 0); t.res(); } this.tweens = []; for (const w2 of this.walkers) { const [x, z] = w2.pts[w2.pts.length - 1]; w2.a.x = x; w2.a.z = z; w2.a.speed = 0; if (w2.a === this.hero) this.syncMe(); w2.res(); } this.walkers = []; }
  update(dt) {
    if (!this.ready) return;
    const G = this.G, B = G.brothers, me = B.me;
    this.vo.update(this.skipping ? 99 : dt);
    this.weather?.update(dt);
    // timers and conditions
    if (this.waits.length) { const w = this.waits; this.waits = []; for (const q of w) { if (q.pred ? q.pred() : (q.t -= dt) <= 0) q.res(q.pred ? true : undefined); else this.waits.push(q); } }
    if (this.tweens.length) { const t = this.tweens; this.tweens = []; for (const q of t) { q.t += dt; const k = Math.min(1, q.t / q.dur); q.fn(k, dt); if (k >= 1) q.res(); else this.tweens.push(q); } }
    // walkers (the cast, Dez in a scene)
    for (const w of this.walkers.slice()) {
      const a = w.a, [tx, tz] = w.pts[0], dx = tx - a.x, dz = tz - a.z, d = Math.hypot(dx, dz), step = w.speed * dt;
      if (d <= step) { a.x = tx; a.z = tz; w.pts.shift(); if (!w.pts.length) { a.speed = 0; a.speedNow = 0; if (a.pose === 'walk') a.pose = 'idle'; this.walkers.splice(this.walkers.indexOf(w), 1); w.res(); } }
      else { a.x += dx / d * step; a.z += dz / d * step; a.heading = Math.atan2(dz, dx); a.speed = w.speed; a.speedNow = w.speed; if (a !== this.hero && a.pose !== 'flee') a.pose = 'walk'; }
      a.phase = ((a.phase || 0) + w.speed * dt * 3.6) % 6.283;
      if (a === this.hero) this.syncMe();
    }
    for (const a of this.actors) { a.t += dt; a.mouth = a.speaker ? this.vo.mouth(a.speaker) : 0; }
    this.cow.mouth = this.vo.mouth('DEZ');
    for (const c of this.carried) { const a = c.a; c.obj.position.set(a.x + Math.cos(a.heading) * c.fwd, (a.y || 0) + c.h, a.z + Math.sin(a.heading) * c.fwd); c.obj.rotation.y = -a.heading; }
    // a scene's hero: the rig shows him walking/standing (B.update isn't running)
    // people out on the street stand on the ground as it streams in (a teleported car's height can be stale)
    for (const a of this.actors) if (a.outdoors) { const y = G.tiles.ground(a.x, a.z); if (y != null) a.y = y; }
    // cutscenes and handovers: just the film on screen
    document.body.classList.toggle('story-cine', !!(this.scene || this.hold));
    if (this.scene) { const a = this.hero; a.visible = true; if (!this.walkers.some(w => w.a === a)) a.speed = 0; }
    // the chase, the markers, the side quest, the prompt
    if (this.chase) { this.chase.update(dt); this.chaseHud(); }
    this.markers?.update(dt);
    this.sideUpdate(dt);
    this.updatePrompt();
    if (this.scene || this.hold) this.dir.apply(dt, G.camera);
  }
  // the camera (after the player's own camera has moved: a scene's shot wins)
  late(dt) { if (this.scene || this.hold) this.dir.apply(0, this.G.camera); }
  chaseHud() {
    const ch = this.chase, e = this.el.chase; if (!ch.active) return;
    const n = ch.cars.filter(c => c && !c.v.dead && c.mode !== 'standdown').length, sc = ch.script, T = this.D.chase.tuning;
    e.children[0].textContent = `${n} police car${n === 1 ? '' : 's'}`;
    e.children[1].firstChild.style.transform = `scaleX(${sc.pressure.toFixed(3)})`;
    e.children[2].firstChild.style.transform = `scaleX(${Math.min(1, sc.clearT / T.escape.secs).toFixed(3)})`;
    const g = ch.gaps(), min = g.length ? Math.min(...g) : 0;
    e.children[3].textContent = sc.canEscape ? (min > T.escape.distance ? 'Keep going… losing them' : `Get ${Math.max(0, Math.round(T.escape.distance - min))} m clear, or find a cut-through`) : 'They\'re on you';
  }
  updatePrompt() {
    const G = this.G, me = G.brothers.me, sp = this.stepPrompt;
    let p = null;
    if (sp && !me.vehicle && !this.busy && Math.hypot(me.x - sp.x, me.z - sp.z) < sp.r) p = { text: sp.text, go: sp.go };
    else if (this.markers?.prompt && this.canStart()) { const m = this.markers.prompt; p = { text: m.text, marker: m.marker, enter: m.enter }; }
    // walking right into a marker's centre starts it too (only having come in from outside its ring: not just for
    // stepping out of the pub's door, which is where the ring is)
    for (const m of this.markers?.defs || []) if (m.pos) { const d = Math.hypot(me.x - m.pos.x, me.z - m.pos.z); if (d > m.radius || me.vehicle) m._armed = true; }
    if (p?.marker && p.enter && p.marker._armed) { p.marker._armed = false; this.prompt = null; this.startMission(p.marker.mission); return; }
    this.prompt = p;
    const e = this.el.prompt; e.hidden = !p; if (p && e.lastChild.textContent !== p.text) e.lastChild.textContent = p.text;
  }
  // Use pressed with a story prompt up (interiors.js routes it here)
  use() {
    const p = this.prompt; if (!p) return false;
    if (p.go) { const go = p.go; this.stepPrompt = null; go(); return true; }
    if (p.marker) { this.startMission(p.marker.mission); return true; }
    return false;
  }
  // ---------------------------------------------------------------- dev menu
  devJump(id) {
    if (!this.ready) return;
    const G = this.G;
    if (id === 'free') { this.reset(true); G.hud.toast?.('Free roam · Chapter 1 not started'); return; }
    if (/^weather:/.test(id)) { const s = id.split(':')[1]; if (!this.weather.active) { this.weather.begin(s, true, this.st.scale0); this.st.scale0 = this.weather.saved.scale; } else this.weather.go(s, true); G.hud.toast?.('Weather stage: ' + s); return; }
    if (/^marker:/.test(id)) { const [, act, mid] = id.split(':'), m = this.markers.byId(mid); this.markers.resolve(); if (!m?.pos) return;
      if (act === 'go') G.teleport(m.pos.x, m.pos.z); else if (act === 'force') { this.reset(false); this.startMission(m.mission, 'dev'); } return; }
    if (id === 'markers:toggle') { this.markers.hideAll = !this.markers.hideAll; this.save(); G.hud.toast?.(this.markers.hideAll ? 'Markers hidden' : 'Markers shown'); return; }
    const beat = /^chase:(\d)$/.exec(id);
    this.reset(false); this.clearCast();
    this.st.ch1 = 'active';
    if (beat) { this.weather.begin('night', true, this.st.scale0); this.st.scale0 = this.weather.saved.scale; this.run('chase', { jump: true, beat: +beat[1] }); return; }
    const step = this.D.steps.find(s => s.id === id) ? id : null; if (!step) return;
    this.weather.begin(stageFor(this.D, step) || 'sunny', true, this.st.scale0); this.st.scale0 = this.weather.saved.scale;
    if (step === 'lastOrders') { this.placeFor('lastOrders'); }
    this.run(step, { jump: true });
  }
}
