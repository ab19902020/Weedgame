// Brawling (v0.91), on top of Cal's punch combo (combat.js), after the open-world fighting games:
//  - people fight back: hit someone with your fists and, if they're up for it (most men, some women), they square up,
//    fists by their chin (the street rigs' 'guard' clip), circle you and close in, and throw punches ('punch')
//  - every punch is telegraphed: a red ring and COUNTER over them as they wind up (and a buzz in the pad). Counter
//    in time (Triangle / F / the Counter button) and Cal turns it into a heavy blow that puts them down, in slow motion
//  - a staggered or countered opponent can be grabbed and thrown (R1 / E / Pick up)
//  - knocked down, a punch near them is a stamp (combat.js); hurt enough, a fighter gives up and runs
// Only one opponent winds up at a time, so a crowd takes turns. Their blows hurt Cal through wanted.hurt.
import * as THREE from 'three/webgpu';
import { contactPoint } from './fightFx.js';

const WIND = 0.5;       // s of telegraph before a punch lands
const REACH = 1.7;      // m a punch reaches
// (v1.2.9) what they throw: Cal's own moves on their rig (riggedPeople.js NPC_FIGHT). hit: when in the clip the blow
// lands (tools/characters/fight_retarget.py measured it: the fist or foot furthest out); the wind-up is stretched to
// it for the slower ones, so the telegraph still ends as it lands. w: how often, reach in m, dmg: the hurt to Cal
const MOVES = [
  { clip: 'bx_jab', r: 1.08, hit: 0.5, w: 30, reach: 1.7, dmg: [5, 8] },
  { clip: 'bx_cross', r: 1.05, hit: 0.625, w: 22, reach: 1.75, dmg: [8, 12] },
  { clip: 'bx_lhook', r: 0.9, hit: 0.29, w: 16, reach: 1.5, dmg: [8, 12] },
  { clip: 'bx_lupper', r: 0.84, hit: 0.375, w: 10, reach: 1.45, dmg: [9, 13] },
  { clip: 'kick_straight', r: 1.18, hit: 0.79, w: 9, reach: 2.0, dmg: [10, 14], kick: true },
  { clip: 'kick_round', r: 1.25, hit: 1.42, w: 7, reach: 2.0, dmg: [12, 16], kick: true },
  { clip: 'kick_high', r: 1.2, hit: 1.0, w: 6, reach: 1.9, dmg: [11, 15], kick: true },
];
const MOVE_W = MOVES.reduce((a, m) => a + m.w, 0);
function pickMove(womanish) {
  let r = Math.random() * MOVE_W;
  for (const m of MOVES) { if ((r -= m.w) <= 0) return womanish && m.kick && Math.random() < 0.5 ? MOVES[0] : m; }
  return MOVES[0];
}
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
  // (v1.7.8) someone who came looking for a fight (a grow house's crew, breakIns.js): squared up, no dice roll
  engage(p) {
    if (!p || p.dead || this.fighters.has(p)) return;
    p.fight = { cool: 0.5 + Math.random() * 0.6, state: 'idle', wt: 0, strafe: Math.random() < 0.5 ? 1 : -1, give: 0 };
    if (!p.rig) { p.rig = p.look?.female ? 'woman' : 'casual'; if (p.look) p.look.citizen = null; }
    this.fighters.add(p);
    this.G.barks?.say?.(p, 'angry');
  }
  // (v1.2.9) Cal's blow coming in on someone squared up to him: now and then they slip it (Cal's own slips on their
  // rig), a step to the side, and it misses. Not while winding up their own (that's what the counter is for), not
  // twice running, and only someone drawn in full (the crowd's figure has no slip to show)
  tryDodge(p, me) {
    const F = p.fight, G = this.G;
    if (!F || !this.fighters.has(p) || F.state === 'wind' || p.impact || p.dead || (F.dodgeCool || 0) > G.time) return false;
    if (!G.people?.rigs?.active?.has(p.id)) return false;
    if (Math.random() > ((p.hp ?? 100) > 60 ? 0.28 : 0.16)) return false;
    F.dodgeCool = G.time + 1.8 + Math.random();
    p.dodgeClip = ['dodge_a', 'dodge_b', 'dodge_c'][Math.floor(Math.random() * 3)]; p.dodgeId = (p.dodgeId || 0) + 1;
    const a = Math.atan2(p.z - me.z, p.x - me.x) + (Math.random() < 0.5 ? 1 : -1) * Math.PI / 2, nx = p.x + Math.cos(a) * 0.45, nz = p.z + Math.sin(a) * 0.45;
    // (v1.6.7: a quick step, not a jump: brawl.fighter carries them there over a fifth of a second)
    F.slip = { x: nx - p.x, z: nz - p.z, t: 0.2 };
    F.cool = Math.min(F.cool, 0.35);   // (and straight back at him)
    return true;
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
    p.punchT = 0; p.atk = null; p.dodgeClip = null;
    if (flee && !p.dead) { const me = this.G.brothers.me; p.reactT = 6 + Math.random() * 3; p.reactHeading = Math.atan2(me.z - p.z, me.x - p.x); p.reactPose = 'flee'; }
  }
  fighter(p, dt, me) {
    const G = this.G, F = p.fight;
    if (!F || p.dead || p.gone || p.carried || p.awaitingMedic) { this.stop(p, false); return; }
    const d = this.dist(p);
    // (v1.7.6: the kidnappers in Episode One don't give up or back off from a gun: episodes.js p.foe)
    if (!p.foe && (me.vehicle || me.inside || d > 28 || G.combat?.status?.()?.melee === false)) { F.give += dt; if (F.give > (d > 28 || me.vehicle ? 2 : 0.6)) { this.stop(p, true); return; } } else F.give = 0;
    // hurt enough: some give up and run
    if ((p.hp ?? 100) < 28 && !F.decided && !p.foe) { F.decided = true; if (Math.random() < 0.55) { this.stop(p, true); return; } }
    p.punchT = Math.max(0, (p.punchT || 0) - dt);
    if (p.impact) { if (F.state === 'wind') { F.state = 'idle'; F.cool = 1 + Math.random(); } return; }   // (hit: it breaks their wind-up)
    p.reactT = 0; p.fled = false; p.mode = 'fight';
    const ang = Math.atan2(me.z - p.z, me.x - p.x);
    p.heading = ang;
    // close in, then circle just outside his reach: a boxer's shuffle, a little round him and in and out (v1.6.7: the
    // guard's feet step with it, riggedPeople fightStep); winding up, a step in to where that blow lands (its clip plays
    // on the spot, riggedPeople inPlace), timed to get there as it lands
    let sp = 0, mx = 0, mz = 0;
    const RANGE = 1.42;
    if (F.state === 'wind' && F.move) {
      const err = d - (F.move.r || 1.05), v = err > 0 ? Math.min(err / Math.max(dt, F.wt), 5) : Math.max(err / Math.max(dt, F.wt), -2);
      if (Math.abs(err) > 0.03) { sp = Math.abs(v); mx = Math.cos(ang) * Math.sign(v); mz = Math.sin(ang) * Math.sign(v); }
    } else if (d > RANGE + 0.15) { sp = d > 4 ? 3.0 : 1.6; mx = Math.cos(ang); mz = Math.sin(ang); }
    else {
      // planted, then a quick step (a fifth of a second: round him, or in or out to hold the range), then planted again
      F.stepIn = (F.stepIn ?? 0.3) - dt;
      if (F.stepIn <= 0 && !F.step) {
        if (Math.random() < 0.3) F.strafe = -F.strafe;
        const inout = Math.max(-1, Math.min(1, (RANGE - d) * 3)), side = Math.random() < 0.7 ? F.strafe : 0;
        const vx = -Math.sin(ang) * side - Math.cos(ang) * inout, vz = Math.cos(ang) * side - Math.sin(ang) * inout, L = Math.hypot(vx, vz);
        if (L > 0.15) F.step = { x: vx / L, z: vz / L, t: 0, len: 0.22 + Math.random() * 0.12 };
        F.stepIn = 0.55 + Math.random() * 0.6;
      }
      if (F.step) {
        const S = F.step; S.t += dt; const u = Math.min(1, S.t / 0.2);
        sp = S.len / 0.2 * 1.5 * Math.sin(u * Math.PI) * 0.5 * Math.PI / 1.5; mx = S.x; mz = S.z;   // (a smooth burst covering len)
        if (u >= 1) F.step = null;
      }
    }
    if (d < 0.62) { sp = 1.4; mx = -Math.cos(ang); mz = -Math.sin(ang); }   // (never inside him)
    let ox = mx * sp * dt, oz = mz * sp * dt;
    if (F.slip) { const k = Math.min(1, dt / Math.max(dt, F.slip.t)); ox += F.slip.x * k; oz += F.slip.z * k; F.slip.x -= F.slip.x * k; F.slip.z -= F.slip.z * k; F.slip.t -= dt; if (F.slip.t <= 0) F.slip = null; }
    if (ox || oz) {
      const nx = p.x + ox, nz = p.z + oz;
      // (v1.7.8) indoors (breakIns.js p.room: the house they're in): round its walls, on its floors
      if (p.room?.collide) { const [cx, cz] = p.room.collide(nx, nz, 0.26, p.y); p.x = cx; p.z = cz; p.y = p.room.floorAt(cx, cz, p.y + 0.45); p.floorY = p.y; p._x = p.x; p._z = p.z; }
      else if (!G.tiles.insideBuilding(nx, nz)) { p.x = nx; p.z = nz; const g = G.tiles.ground(p.x, p.z, p.y + 0.6); if (g != null) p.y = g; }
    }
    // (which way they're stepping, against the way they face: for the feet, riggedPeople)
    p.fightVel = [ox / Math.max(dt, 1e-4), oz / Math.max(dt, 1e-4)];
    p.speedNow = F.step ? 0 : sp; p.pose = sp > 2 && !F.step ? 'walk' : 'idle';   // (a step is the guard's, not a walk)
    // the punch: wind up (telegraphed), then it lands if Cal's still in reach and didn't counter
    F.cool -= dt;
    if (F.state === 'idle' && F.cool <= 0 && d < 1.7 && !this.tele) {
      // (v1.2.9) one of Cal's own moves, its clip started so the blow lands as the wind-up ends (a kick winds up longer)
      const M = F.move = pickMove(!!p.look?.female);
      F.state = 'wind'; F.wt = Math.max(WIND, M.hit * 0.9); this.tele = p; G.haptics?.rumble?.(0.2, 0.05, 70); p.punchT = 0;
      p.atk = M.clip; p.atkId = (p.atkId || 0) + 1; p.atkStart = Math.max(0, M.hit - F.wt);
    }
    if (F.state === 'wind') {
      F.wt -= dt;
      if (F.wt <= 0.12 && !p.punchT) p.punchT = 0.42;   // (the crowd figure's jab out, timed to land as the wind-up ends)
      if (F.wt <= 0) {
        const M = F.move || MOVES[0];
        F.state = 'idle'; F.cool = 1.1 + Math.random() * 1.6 + (M.kick ? 0.6 : 0); if (this.tele === p) this.tele = null;
        if (d < (M.reach || REACH) && !G.wanted?.holding?.()) {
          // (v1.1.3) slipped it (combat.js dodge): it goes past him, and he's set for the counter
          if (G.combat?.evading?.()) { G.combat.slipped(p); G.audio?.play?.('swing', p.x, p.y + 1.2, p.z, 0.3); }
          else {
            const hp = me.hp ?? 100;
            G.wanted?.hurt?.((M.dmg[0] + Math.random() * (M.dmg[1] - M.dmg[0])) * (p.hitMul || 1), p.x, p.z);   // (v1.7.8: a blade in the hand: breakIns.js)
            if (me.hp < hp) G.gore?.melee(G.brothers.actor[G.brothers.active], Math.atan2(me.z-p.z,me.x-p.x), M);
            // (v1.6.7) seen to land on him: the flash and spray, his head snapped back (fightFx.js, riggedPeople whip)
            { const dir = Math.atan2(me.z - p.z, me.x - p.x), head = !M.kick || /high|round/.test(M.clip), act = G.brothers.actor[G.brothers.active];
              G.fightFx?.hit(contactPoint(me, dir, head, 0), this._v.set(Math.cos(dir), 0.05, Math.sin(dir)).normalize(), M.kick ? 0.8 : 0.55);
              if (act) act.whip = { t: 0, dir, head, k: M.kick ? 1 : 0.75, side: /hook|round/.test(M.clip) ? 1 : 0.3 }; }
            G.audio?.play?.(M.kick ? 'kick' : 'punch', me.x, me.y + 1.5, me.z, M.kick ? 0.7 : 0.55);
          }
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
#brawlTele b{font:italic 900 14px/1 GCSans,system-ui,sans-serif;letter-spacing:.1em;color:#fff;background:#ff3b30;padding:3px 8px;border-radius:4px;text-shadow:0 1px 2px #000}
@keyframes btPulse{to{transform:scale(1.25)}}
#bCounter{position:fixed;right:calc(120px + env(safe-area-inset-right));bottom:calc(150px + env(safe-area-inset-bottom));z-index:31;width:84px;height:84px;border-radius:50%;border:3px solid #fff;background:radial-gradient(circle at 40% 30%,#ff6a5a,#c4140c);color:#fff;font:italic 900 13px GCSans,system-ui;box-shadow:0 0 22px #ff3b30}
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
