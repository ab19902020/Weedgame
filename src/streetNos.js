// (v1.7.9) Nitrous off the street. A car fitted with it at a mod shop (Performance › Nitrous, carCustom.js) fires a
// shot with B on a keyboard, Circle on a pad, or the NOS button on screen, on any road, any time: not only in a race.
// The bottle fills itself again between shots, faster for the better kits. The burn is the race's (racing.js nitro):
// the same push in carPhysics.js (v.boost), the blue flame out of the pipes, the whoosh, the speed lines; in a race
// the race's own meter takes over.
const SHOT = [0, 2.5, 3.5, 4.5];      // seconds of burn from a full bottle
const FILL = [0, 30, 24, 18];         // seconds from empty to full
const PUSH = [0, 0.85, 1, 1.25];      // how hard it pushes (carPhysics.js: power × (1 + 0.5 × boost))

export class StreetNos {
  constructor(G) {
    this.G = G; this.car = null;
    const b = this.el = document.createElement('button');
    b.id = 'nosBtn'; b.hidden = true; b.setAttribute('aria-label', 'Nitrous');
    b.innerHTML = '<span>NOS</span>';
    b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); this.G.input.pressed.add('nitro'); });
    (document.getElementById('hud') || document.body).appendChild(b);
  }
  level(v) { return v?.tune && typeof v.tune === 'object' ? Math.max(0, Math.min(3, v.tune.nitrous | 0)) : 0; }
  update(dt) {
    const G = this.G, me = G.brothers.me, v = G.brothers.vehicleOf(me), I = G.input;
    // (not in a race, which has its own; not in the mod shop, where Circle is Back; not on a bike, where it's a trick)
    if (G.garage?.open) { I.pressed.delete('nitro'); this.el.hidden = true; return; }
    const racing = !!G.racing?.race, lv = racing || (v?.def || {}).wheels === 2 ? 0 : this.level(v);
    // out of the car (or into a race): whatever was burning goes out
    if (this.car && this.car !== v) { this.car.boost = 0; this.car.nosT = 0; this.car = null; this.endFx(); }
    if (!lv || !v || v.burnt) {
      if (!racing && v && I.consume('nitro') && (v.def || {}).wheels !== 2 && !this._told) { this._told = true; G.hud.toast?.('No nitrous in this car · fit it at a mod shop (Performance › Nitrous)', 3); }
      this.el.hidden = true; return;
    }
    this.car = v;
    v.nos ??= 1;
    if (I.consume('nitro') && !(v.nosT > 0) && v.nos >= 0.2) {
      v.nosT = v.nosT0 = SHOT[lv] * v.nos; v.nos = 0;
      G.audio?.nitro?.(v, v.nosT, true); G.haptics?.rumble?.(0.6, 0.8, 260);
    }
    if (v.nosT > 0) { v.nosT -= dt; v.boost = Math.min(PUSH[lv], (v.boost || 0) + dt * 4); }
    else { v.boost = Math.max(0, (v.boost || 0) - dt * 3); v.nos = Math.min(1, v.nos + dt / FILL[lv]); }
    this.fx(v, dt);
    // the button: a ring that fills as the bottle does, bright while it burns
    const n = v.nosT > 0 ? v.nosT / (v.nosT0 || 1) : v.nos, st = v.nosT > 0 ? 'burn' : v.nos >= 0.2 ? 'ready' : '';
    this.el.hidden = false;
    const pct = (n * 100).toFixed(0) + '%'; if (this._pct !== pct) { this._pct = pct; this.el.style.setProperty('--n', pct); }
    if (this._st !== st) { this._st = st; this.el.className = st; }
  }
  // the race's flame, light trail and speed lines (raceFx.js), borrowed while it isn't racing
  fx(v, dt) {
    const F = this.G.racing?.fx; if (!F) return;
    const on = (v.boost || 0) > 0.05;
    if (!on && !this._fx) return;
    F.build(); F.t += dt; F._jn = 0; F.air.begin();
    if (on && !v.hidden) F.exhaust(v, dt, true, 0); else v._nLit = false;
    if (on || v._ntr?.n) F.air.trail(v, on ? v.boost : 0, dt, false);
    const J = F.jetCore; J.count = F._jn; J.visible = F._jn > 0; if (F._jn) J.instanceMatrix.needsUpdate = true;
    F.lines(dt, on ? 0.6 : 0, v.boost || 0);
    F.air.end();
    this._fx = on || !!v._ntr?.n || (F._nk || 0) > 0.01;
    if (!this._fx) this.endFx();
  }
  endFx() { const F = this.G.racing?.fx; if (F?.built && !this.G.racing?.race) F.hide(); this._fx = false; }
}
