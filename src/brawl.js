// Brawling (v0.91), on top of Cal's punch combo (combat.js), after the open-world fighting games:
//  - people fight back: hit someone with your fists and, if they're up for it (most men, some women), they square up,
//    fists by their chin (the street rigs' 'guard' clip), circle you and close in, and throw punches ('punch')
//  - every punch is telegraphed: a red ring and COUNTER over them as they wind up (and a buzz in the pad). Counter
//    in time (Triangle / F / the Counter button) and Cal turns it into a heavy blow that puts them down, in slow motion
//  - a staggered or countered opponent can be grabbed and thrown (R1 / E / Pick up)
//  - knocked down, a punch near them is a stamp (combat.js); hurt enough, a fighter gives up and runs
// Only one opponent winds up at a time, so a crowd takes turns. Their blows hurt Cal through wanted.hurt.
import * as THREE from 'three/webgpu';

const WIND = 0.5;       // s of telegraph before a punch lands
const REACH = 1.7;      // m a punch reaches
export class Brawl {
  constructor(G) { this.G = G; this.fighters = new Set(); this.tele = null; this.ui = null; this._v = new THREE.Vector3(); }
  // someone Cal's hit with his fists, still standing: do they fight back?
  provoke(p) {
    if (!p || p.dead || p.officer || p.carried || p.mode === 'inCar' || this.fighters.has(p)) return;
    const up = p.look?.female ? 0.3 : 0.68;
    if (Math.random() > up && !p.fightAnyway) return;
    p.fight = { cool: 0.9 + Math.random() * 0.8, state: 'idle', wt: 0, strafe: Math.random() < 0.5 ? 1 : -1, give: 0 };
    if (!p.rig) { p.rig = p.look?.female ? 'woman' : 'casual'; if (p.look) p.look.citizen = null; }
    p.mode = 'fight'; p.goal = null; p.corner = null; p.stopIdx = null;
    this.fighters.add(p);
    this.G.barks?.say?.(p, 'angry');
    this.G.calVoice?.say?.('fight_start', { delay: 0.9 });   // (v0.93: and Cal squares up too)
  }
  canCounter() { const t = this.tele; return !!t && t.fight?.state === 'wind' && !t.dead && this.dist(t) < 2.4; }
  dist(p) { const me = this.G.brothers.me; return Math.hypot(p.x - me.x, p.z - me.z); }
  // Cal turns their punch into his own: they're put down
  counter() {
    const G = this.G, p = this.tele; if (!this.canCounter()) return false;
    p.fight.state = 'idle'; p.fight.cool = 2.2 + Math.random(); this.tele = null;
    G.combat?.counterMove?.(0, p);
    G.calVoice?.say?.('fight_win', { delay: 0.7, chance: 0.6 });
    G.slowmo = Math.max(G.slowmo || 0, 0.3);
    G.haptics?.rumble?.(0.9, 0.7, 180);
    return true;
  }
  // a staggered (or just countered) fighter near Cal: thrown
  grabTarget() {
    const me = this.G.brothers.me; let best = null, bd = 1.7;
    for (const p of this.fighters) {
      if (p.dead || !p.impact || p.fall > 0.5) continue;
      const d = this.dist(p); if (d < bd) { bd = d; best = p; }
    }
    return best;
  }
  grab() {
    const G = this.G, me = G.brothers.me, p = this.grabTarget(); if (!p) return false;
    const dir = Math.atan2(p.z - me.z, p.x - me.x);
    me.heading = dir; G.brothers.actor[G.brothers.active].heading = dir;
    G.peds.hurt(p, dir, 'down', 22, { push: 4.6, s: 1.4, by: 'player' });
    G.audio?.play?.('kick', p.x, p.y + 1, p.z, 0.8);
    G.slowmo = Math.max(G.slowmo || 0, 0.22); G.haptics?.rumble?.(1, 0.8, 220);
    if (G.combat?.s) G.combat.s[G.brothers.active].shake += 0.5;
    return true;
  }
  update(dt) {
    const G = this.G, I = G.input, B = G.brothers, me = B.me;
    // (Counter and Grab take the Use / Pick up press while there's one to make)
    if (this.canCounter() && (I.pressed.has('counter') || I.pressed.has('use'))) { I.pressed.delete('use'); I.pressed.delete('counter'); this.counter(); }
    else I.pressed.delete('counter');
    if (this.fighters.size && I.pressed.has('pickup') && this.grabTarget()) { I.pressed.delete('pickup'); this.grab(); }
    for (const p of [...this.fighters]) this.fighter(p, dt, me);
    if (this.tele && (!this.fighters.has(this.tele) || this.tele.fight?.state !== 'wind')) this.tele = null;
    this.draw();
  }
  stop(p, flee) {
    this.fighters.delete(p); if (this.tele === p) this.tele = null;
    p.fight = null; if (p.mode === 'fight') p.mode = 'walk';
    p.punchT = 0;
    if (flee && !p.dead) { const me = this.G.brothers.me; p.reactT = 6 + Math.random() * 3; p.reactHeading = Math.atan2(me.z - p.z, me.x - p.x); p.reactPose = 'flee'; }
  }
  fighter(p, dt, me) {
    const G = this.G, F = p.fight;
    if (!F || p.dead || p.gone || p.carried || p.awaitingMedic) { this.stop(p, false); return; }
    const d = this.dist(p);
    if (me.vehicle || me.inside || d > 28 || G.combat?.status?.()?.melee === false) { F.give += dt; if (F.give > (d > 28 || me.vehicle ? 2 : 0.6)) { this.stop(p, true); return; } } else F.give = 0;
    // hurt enough: some give up and run
    if ((p.hp ?? 100) < 28 && !F.decided) { F.decided = true; if (Math.random() < 0.55) { this.stop(p, true); return; } }
    p.punchT = Math.max(0, (p.punchT || 0) - dt);
    if (p.impact) { if (F.state === 'wind') { F.state = 'idle'; F.cool = 1 + Math.random(); } return; }   // (hit: it breaks their wind-up)
    p.reactT = 0; p.fled = false; p.mode = 'fight';
    const ang = Math.atan2(me.z - p.z, me.x - p.x);
    p.heading = ang;
    // close in, then circle at arm's length
    let sp = 0, mx = 0, mz = 0;
    if (d > 1.35) { sp = d > 4 ? 3.0 : 1.6; mx = Math.cos(ang); mz = Math.sin(ang); }
    else if (F.state !== 'wind') { sp = 0.55; mx = -Math.sin(ang) * F.strafe; mz = Math.cos(ang) * F.strafe; if (Math.random() < dt * 0.4) F.strafe = -F.strafe; }
    if (d < 0.9) { sp = 0.8; mx = -Math.cos(ang); mz = -Math.sin(ang); }   // (too close: a step back)
    if (sp) {
      const nx = p.x + mx * sp * dt, nz = p.z + mz * sp * dt;
      if (!G.tiles.insideBuilding(nx, nz)) { p.x = nx; p.z = nz; const g = G.tiles.ground(p.x, p.z, p.y + 0.6); if (g != null) p.y = g; }
    }
    p.speedNow = sp; p.pose = sp > 2 ? 'walk' : 'idle';
    // the punch: wind up (telegraphed), then it lands if Cal's still in reach and didn't counter
    F.cool -= dt;
    if (F.state === 'idle' && F.cool <= 0 && d < 1.9 && !this.tele) { F.state = 'wind'; F.wt = WIND; this.tele = p; G.haptics?.rumble?.(0.2, 0.05, 70); p.punchT = 0; }
    if (F.state === 'wind') {
      F.wt -= dt;
      if (F.wt <= 0.12 && !p.punchT) p.punchT = 0.42;   // (the clip's jab out, timed to land as the wind-up ends)
      if (F.wt <= 0) {
        F.state = 'idle'; F.cool = 1.1 + Math.random() * 1.6; if (this.tele === p) this.tele = null;
        if (d < REACH && !G.wanted?.holding?.()) {
          // (v1.1.3) slipped it (combat.js dodge): it goes past him, and he's set for the counter
          if (G.combat?.evading?.()) { G.combat.slipped(p); G.audio?.play?.('swing', p.x, p.y + 1.2, p.z, 0.3); }
          else { G.wanted?.hurt?.(7 + Math.random() * 6, p.x, p.z); G.audio?.play?.('punch', me.x, me.y + 1.5, me.z, 0.55); }
          G.slowmo = Math.max(G.slowmo || 0, 0.05);
        } else G.audio?.play?.('swing', p.x, p.y + 1.2, p.z, 0.2);
      }
    }
  }
  // the telegraph: a ring and COUNTER over whoever's winding up; on touch, a Counter button
  draw() {
    if (typeof document === 'undefined') return;
    if (!this.ui) {
      const st = document.createElement('style');
      st.textContent = `#brawlTele{position:fixed;left:0;top:0;z-index:30;pointer-events:none;transform-origin:50% 100%;display:flex;flex-direction:column;align-items:center;gap:4px}
#brawlTele[hidden]{display:none}#brawlTele i{width:34px;height:34px;border-radius:50%;border:3px solid #ff3b30;box-shadow:0 0 14px #ff3b30,inset 0 0 10px rgba(255,59,48,.6);animation:btPulse .25s ease-in-out infinite alternate}
#brawlTele b{font:italic 900 14px/1 system-ui,sans-serif;letter-spacing:.1em;color:#fff;background:#ff3b30;padding:3px 8px;border-radius:4px;text-shadow:0 1px 2px #000}
@keyframes btPulse{to{transform:scale(1.25)}}
#bCounter{position:fixed;right:calc(120px + env(safe-area-inset-right));bottom:calc(150px + env(safe-area-inset-bottom));z-index:31;width:84px;height:84px;border-radius:50%;border:3px solid #fff;background:radial-gradient(circle at 40% 30%,#ff6a5a,#c4140c);color:#fff;font:italic 900 13px system-ui;box-shadow:0 0 22px #ff3b30}
#bCounter[hidden]{display:none}`;
      document.head.appendChild(st);
      const el = document.createElement('div'); el.id = 'brawlTele'; el.hidden = true; el.innerHTML = '<i></i><b>COUNTER</b>'; document.body.appendChild(el);
      const btn = document.createElement('button'); btn.id = 'bCounter'; btn.hidden = true; btn.textContent = 'COUNTER';
      btn.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); this.G.input.pressed.add('counter'); });
      document.body.appendChild(btn);
      this.ui = { el, btn, lbl: el.querySelector('b') };
    }
    const { el, btn } = this.ui, t = this.canCounter() ? this.tele : null;
    if (!t) { if (!el.hidden) el.hidden = true; if (!btn.hidden) btn.hidden = true; return; }
    const v = this._v.set(t.x, (t.y || 0) + 2.05, t.z).project(this.G.camera);
    if (v.z > 1) { el.hidden = true; return; }
    el.hidden = false; el.style.transform = `translate(${((v.x * 0.5 + 0.5) * innerWidth).toFixed(0)}px, ${((0.5 - v.y * 0.5) * innerHeight).toFixed(0)}px) translate(-50%, -100%)`;
    const pad = !!this.G.padActive, lbl = pad ? '△ COUNTER' : this.G.touch ? 'COUNTER' : 'F  COUNTER';
    if (this.ui.lbl.textContent !== lbl) this.ui.lbl.textContent = lbl;
    const showBtn = !!this.G.touch && !pad; if (btn.hidden === showBtn) btn.hidden = !showBtn;
  }
}
