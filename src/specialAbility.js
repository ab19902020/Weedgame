// Special Abilities (v0.83):
//   - Dead Eye (RDR2-style slow-motion shooting on foot with a firearm): 0.28x time scale, auto-reloads magazine,
//     75% tighter spread/bloom, 60% less recoil, warm amber vignette, ~5.5s max burst.
//   - Focus Drive (GTA V Franklin-style slow-motion driving in a vehicle): 0.38x time scale, +45% cornering grip &
//     razor-sharp handling through traffic/corners, cool cyan vignette, ~5.0s max burst.
// Both share a short, rechargeable Special Meter (bonus refill on headshots, takedowns, and high-speed driving).

export const DEADEYE_SCALE = 0.28;
export const FOCUS_SCALE = 0.38;
export const DEADEYE_DRAIN = 1 / 5.5;   // ~5.5 real seconds when full
export const FOCUS_DRAIN = 1 / 5.0;     // ~5.0 real seconds when full
export const RECHARGE_BASE = 1 / 22.0;  // passive recharge (~22 s full)
export const MIN_ACTIVATE = 0.22;       // minimum 22% meter to activate

export class SpecialAbility {
  constructor() {
    this.meter = 1.0;
    this.mode = null;      // null | 'deadeye' | 'focus'
    this.scale = 1.0;      // smoothed world time scale
    this.cooldown = 0;
  }

  get active() { return this.mode !== null; }
  get deadeye() { return this.mode === 'deadeye'; }
  get focusDrive() { return this.mode === 'focus'; }

  eligible(G) {
    const me = G?.brothers?.me;
    if (!me || me.dead || G.garage?.open || G.drone?.active || G.fishing?.active) return null;
    if (me.vehicle) {
      if (G.transit?.ride || G.taxis?.riding) return null;
      return 'focus';
    }
    const st = G.combat?.status?.();
    if (st && !st.melee) return 'deadeye';
    return null;
  }

  activate(G, mode) {
    if (!mode || this.meter < MIN_ACTIVATE || this.cooldown > 0) return false;
    this.mode = mode;
    if (mode === 'deadeye' && G?.combat) {
      // Signature RDR2 Dead Eye instant magazine top-up + weapon raise
      const i = G.brothers?.active ?? 0;
      const w = G.combat.weapon?.(i), s = G.combat.s?.[i];
      if (w && !w.melee && s) {
        s.mag[w.key] = w.mag;
        s.reloadT = 0;
        s.bloom = 0;
        s.aimT = Math.max(s.aimT || 0, 2.2);
      }
    }
    G?.haptics?.rumble?.(0.32, 0.24, 130);
    return true;
  }

  deactivate(G) {
    if (!this.mode) return;
    const prev = this.mode;
    this.mode = null;
    this.cooldown = 0.45;
    void prev;
  }

  toggle(G) {
    if (this.mode) { this.deactivate(G); return false; }
    const kind = this.eligible(G);
    if (!kind) return false;
    return this.activate(G, kind);
  }

  reward(amount) {
    if (!(amount > 0)) return;
    this.meter = Math.min(1, this.meter + amount);
  }

  update(G, rawDt) {
    const dt = Math.min(0.05, Math.max(0, rawDt || 0));
    if (this.cooldown > 0) this.cooldown = Math.max(0, this.cooldown - dt);
    if (G?.input?.consume?.('special')) this.toggle(G);

    const elig = this.eligible(G);
    if (this.mode && elig !== this.mode) {
      this.deactivate(G);
    }

    if (this.mode) {
      const drain = this.mode === 'deadeye' ? DEADEYE_DRAIN : FOCUS_DRAIN;
      this.meter = Math.max(0, this.meter - drain * dt);
      if (this.meter <= 0) this.deactivate(G);
    } else {
      let rate = RECHARGE_BASE;
      // Driving fast (> 55 mph / 24.5 m/s) recharges Focus Drive faster
      const me = G?.brothers?.me;
      if (me?.vehicle) {
        const v = G.traffic?.byId?.get?.(me.vehicle);
        if (v && Math.abs(v.sp || 0) > 24.5) rate += 0.032;
      }
      this.meter = Math.min(1, this.meter + rate * dt);
    }

    const target = this.mode === 'deadeye' ? DEADEYE_SCALE : this.mode === 'focus' ? FOCUS_SCALE : 1.0;
    this.scale += (target - this.scale) * Math.min(1, dt * 11);
    // (v0.90) how far into each look the screen is (post.js grades with these; the kick is the moment it starts)
    const U = G?.U; if (U?.deK) {
      const de = this.mode === 'deadeye' ? 1 : 0, fo = this.mode === 'focus' ? 1 : 0;
      U.deK.value += (de - U.deK.value) * Math.min(1, dt * (de ? 7 : 5));
      U.foK.value += (fo - U.foK.value) * Math.min(1, dt * (fo ? 7 : 5));
      if (this.mode !== this._was) { if (this.mode) U.spKick.value = 1; this._was = this.mode; }
      U.spKick.value = Math.max(0, U.spKick.value - dt * 2.2);
    }
    if (Math.abs(this.scale - target) < 0.002) this.scale = target;
    return this.scale;
  }
}
