// (v0.99.5) Cal's parkour: real jumps (he leaves the ground and comes down on whatever's under him: the street, a car
// park deck, a roof), drops off edges, a roll when he lands from high, vaults over cars, a slide, a crouch, a
// backflip, and climbing: jump at a wall and he grabs it and climbs, hand over hand, up on to the roof. Driven from
// player.js walk() (the vertical, and a move while one's playing) and controller.js (the jump).
//
// The moves are the Meshy clips on his rig (tools/characters/prepare-meshy-hero.mjs). Those that carry the body
// somewhere had that root motion taken out when the rig was built and printed as a path; PATHS below are those paths
// (forward and up, in metres, at 17 even steps through the clip), and a move here walks him along the same path, so
// what the clip's feet and hands do matches where he goes.
import { pointInRing } from './tiles.js';

export const PATHS = {
  climb_wall: { dur: 2, f: [0, 0.012, -0.029, -0.08, -0.074, -0.031, 0.012, 0.043, -0.005, -0.101, -0.166, -0.193, -0.206, -0.16, -0.073, -0.007, 0], y: [0, 0.093, 0.283, 0.47, 0.598, 0.646, 0.606, 0.587, 0.635, 0.725, 0.833, 0.974, 1.106, 1.179, 1.202, 1.183, 1.166] },
  jump_grab: { dur: 1.267, f: [0, -0.004, -0.02, -0.026, -0.016, 0.018, 0.079, 0.13, 0.139, 0.114, 0.096, 0.123, 0.161, 0.178, 0.17, 0.165, 0.164], y: [0, -0.008, -0.042, -0.088, -0.129, -0.121, -0.008, 0.174, 0.345, 0.48, 0.542, 0.508, 0.467, 0.443, 0.435, 0.435, 0.435] },
  land_roll: { dur: 3.433, f: [0, 0.058, 0.203, 0.58, 0.931, 1.259, 1.63, 2.035, 2.135, 2.321, 2.869, 3.324, 3.446, 3.607, 3.848, 4.041, 4.115] },
  slide: { dur: 1.5, f: [0, 0.54, 1.038, 1.519, 1.997, 2.462, 2.904, 3.319, 3.698, 4.034, 4.325, 4.599, 4.848, 5.092, 5.356, 5.669, 6.039] },
  vault: { dur: 2.667, f: [0, 0.326, 0.767, 1.031, 1.25, 1.498, 1.811, 2.239, 2.408, 2.512, 2.703, 2.829, 2.831, 2.81, 2.806, 2.807, 2.807] },
  wall_flip: { dur: 2, f: [0, 0.387, 0.907, 1.187, 1.407, 1.499, 1.598, 1.664, 1.649, 1.634, 1.497, 1.384, 1.4, 1.35, 1.284, 1.25, 1.245] },
};
const at = (arr, u) => { if (!arr) return 0; const x = Math.max(0, Math.min(1, u)) * 16, i = Math.min(15, Math.floor(x)); return arr[i] + (arr[i + 1] - arr[i]) * (x - i); };
const GRAV = 19;               // a touch over g: game jumps feel floaty at 9.8
const CLIMB_UP = 1.166 / 2;    // climb_wall's rise per second at time-scale 1
const ROLL_FROM = 2.1;         // land_roll: the roll itself, after the run and the jump

export class Parkour {
  constructor(G) {
    this.G = G;
    this.s = null;        // the move playing (it has the controls), or null
    this.air = false; this.vy = 0; this.peak = 0; this.airT = 0;
    this.crouch = false;
    this.id = 0;
  }
  get B() { return this.G.brothers; }
  get a() { return this.B.actor[this.B.active]; }
  play(clip, scale = 1, start = 0) { this.a.act = { clip, scale, start, id: ++this.id }; }
  stop() { this.s = null; if (!this.a.act?.owner) this.a.act = null; }
  reset() { this.stop(); this.air = false; this.vy = 0; this.crouch = false; }
  // ------------------------------------------------------------------ what's around him
  // the highest roof under (x, z) at or below his feet (a step up allowed); null over open ground
  roofAt(x, z, y) {
    let best = null;
    this.G.tiles.buildingsNear(x, z, 0.5, (P, s, n, top) => { if (n > 2 && top <= y + 0.45 && (best == null || top > best) && pointInRing(P, s, n, x, z)) best = top; });
    return best;
  }
  // what he stands on: the ground (roads, decks...) or a roof, whichever's higher under him
  floor(x, z, y) {
    const g = this.G.tiles.ground(x, z, y + 0.3), r = this.roofAt(x, z, y);
    return r != null && (g == null || r > g) ? r : g;
  }
  // a wall ahead: the nearest building edge in reach, more or less the way he's facing, that rises above him
  wallAhead(x, z, y, h, reach = 0.95) {
    const fx = Math.cos(h), fz = Math.sin(h); let best = null;
    this.G.tiles.buildingsNear(x, z, reach + 1, (P, s, n, top) => {
      if (n < 3 || top < y + 0.6) return;
      for (let i = 0, j = n - 1; i < n; j = i++) {
        const ax = P[(s + j) * 2], az = P[(s + j) * 2 + 1], cx = P[(s + i) * 2], cz = P[(s + i) * 2 + 1];
        const vx = cx - ax, vz = cz - az, L2 = vx * vx + vz * vz || 1; let t = ((x - ax) * vx + (z - az) * vz) / L2; t = t < 0 ? 0 : t > 1 ? 1 : t;
        const px = ax + vx * t, pz = az + vz * t, dx = px - x, dz = pz - z, d = Math.hypot(dx, dz);
        if (d > reach || (d > 0.05 && (dx * fx + dz * fz) / d < 0.55)) continue;
        if (!best || d < best.d) best = { d, px, pz, nx: -dx / (d || 1), nz: -dz / (d || 1), top };
      }
    });
    return best;
  }
  // a car in his way, close, low enough and still enough to vault (not a bus, not one doing 30)
  carAhead(x, z, y, h) {
    const fx = Math.cos(h), fz = Math.sin(h);
    for (const v of this.G.traffic.list) {
      if (!v.def || v.def.wheels === 2 || v.def.L > 6 || v.hidden || Math.abs((v.y || 0) - y) > 1.2 || Math.abs(v.v ?? v.sp ?? 0) > 3) continue;
      const dx = v.x - x, dz = v.z - z, d = Math.hypot(dx, dz);
      if (d < 0.4 || d > 2.4 || (dx * fx + dz * fz) / d < 0.7) continue;
      return v;
    }
    return null;
  }
  // ------------------------------------------------------------------ input
  // the jump button (controller.js): true when it's been dealt with here
  jump() {
    const G = this.G, B = this.B, me = B.me;
    if (me.vehicle || me.swimming || G.interiors?.at?.(me)) return false;
    // on a wall: let go, kicking off it
    if (this.s?.kind === 'climb' || this.s?.kind === 'grab') { this.letGo(); return true; }
    if (this.s || this.air) return true;
    const sp = Math.hypot(B.vel.x, B.vel.z), h = me.heading;
    const w = this.wallAhead(me.x, me.z, me.y, h, sp > 2.5 ? 1.4 : 1.0);
    if (w) {
      // too tall to climb (a tower block): run at it and he flips off it instead
      if (w.top - me.y > 16) { if (sp > 2) { this.path('wall_flip', 1.15, h); return true; } }
      else { this.grab(w); return true; }
    }
    if (sp > 3 && this.carAhead(me.x, me.z, me.y, h)) { this.path('vault', 1.45, h, { cars: false }); return true; }
    if (this.crouch && sp < 0.6) { this.crouch = false; this.s = { kind: 'hold', t: 0, dur: 2.2 / 1.15 }; this.play('backflip', 1.15); return true; }
    // a jump: up, and over a gap if he's running
    this.crouch = false;
    this.air = true; this.airT = 0; this.vy = sp > 3 ? 5.6 : 4.9; this.peak = me.y;
    this.play(sp > 3 ? 'jump_run' : 'run_upstairs', sp > 3 ? 1.25 : 1.35);
    return true;
  }
  // crouch: a toggle; running, it's a slide
  crouchKey() {
    const B = this.B, me = B.me;
    if (me.vehicle || me.swimming || this.s || this.air) return;
    const sp = Math.hypot(B.vel.x, B.vel.z);
    if (sp > 3.4) { this.crouch = false; this.path('slide', 1, me.heading); return; }
    this.crouch = !this.crouch;
  }
  // ------------------------------------------------------------------ the moves
  path(clip, scale, h, o = {}) {
    const me = this.B.me, P = PATHS[clip], u0 = (o.from || 0) / P.dur;
    this.s = { kind: 'path', clip, P, t: 0, u0, dur: P.dur * (1 - u0) / scale, x0: me.x, z0: me.z, hx: Math.cos(h), hz: Math.sin(h), h, f0: at(P.f, u0), cars: o.cars !== false };
    this.play(clip, scale, o.from || 0);
  }
  grab(w) {
    const me = this.B.me, h = Math.atan2(-w.nz, -w.nx);
    // square on to the wall, a body's width off it
    this.s = { kind: 'grab', t: 0, w, h, x0: w.px + w.nx * 0.42, z0: w.pz + w.nz * 0.42, y0: me.y, dur: PATHS.jump_grab.dur / 1.3, hx: Math.cos(h), hz: Math.sin(h) };
    me.heading = h;
    this.play('jump_grab', 1.3);
  }
  letGo() {
    const s = this.s, B = this.B;
    B.vel.x = (s.w?.nx ?? -Math.cos(B.me.heading)) * 2.4; B.vel.z = (s.w?.nz ?? -Math.sin(B.me.heading)) * 2.4;
    this.stop(); this.air = true; this.vy = 2.5; this.airT = 0; this.peak = B.me.y;
    this.play('run_upstairs', 1.2);
  }
  // a move playing: where it puts him this frame ([x, z]; it sets his height and heading itself)
  move(dt, input, me, a) {
    const s = this.s, B = this.B; s.t += dt;
    const u = s.t / s.dur;
    if (s.kind === 'hold') { if (u >= 1) this.stop(); B.vel.x = B.vel.z = 0; return [me.x, me.z]; }
    if (s.kind === 'path') {
      const k = s.u0 + (1 - s.u0) * Math.min(1, u), f = at(s.P.f, k) - s.f0;
      const nx = s.x0 + s.hx * f, nz = s.z0 + s.hz * f;
      B.vel.x = (nx - me.x) / Math.max(dt, 1e-3); B.vel.z = (nz - me.z) / Math.max(dt, 1e-3);
      me.heading = s.h;
      if (u >= 1) { this.stop(); const run = Math.hypot(input.axis().x, input.axis().y) > 0.3; B.vel.x = run ? s.hx * 2 : 0; B.vel.z = run ? s.hz * 2 : 0; }
      return [nx, nz];
    }
    if (s.kind === 'grab') {
      const k = Math.min(1, u), f = at(PATHS.jump_grab.f, k);
      me.y = s.y0 + at(PATHS.jump_grab.y, k); me.heading = s.h; B.vel.x = B.vel.z = 0;
      if (u >= 1) { this.s = { kind: 'climb', w: s.w, h: s.h, x: s.x0 + s.hx * f, z: s.z0 + s.hz * f, t: 0 }; this.play('climb_wall', 1.4); }
      return [s.x0 + s.hx * f, s.z0 + s.hz * f];
    }
    if (s.kind === 'climb') {
      // stick forward (or nothing: he keeps going) climbs; pulled back, he lets go
      const ax = input.axis(), back = ax.y > 0.6;
      if (back) { this.letGo(); return [me.x, me.z]; }
      const up = CLIMB_UP * 1.4;
      me.y += up * dt; me.heading = s.h; B.vel.x = B.vel.z = 0;
      // hands over the top: up and on to it
      if (me.y + 1.75 >= s.w.top) {
        this.s = { kind: 'mantle', t: 0, dur: 0.75, y0: me.y, y1: s.w.top, x0: s.x, z0: s.z, x1: s.w.px - s.w.nx * 0.55, z1: s.w.pz - s.w.nz * 0.55, h: s.h };
        this.play('run_upstairs', 1.6, 0.25);
      }
      return [s.x, s.z];
    }
    if (s.kind === 'mantle') {
      // (up first, then in over the edge: in before he's clear of it, the wall would push him back)
      const k = Math.min(1, u), e = k * k * (3 - 2 * k), kx = Math.max(0, (k - 0.62) / 0.38);
      me.y = s.y0 + (s.y1 - s.y0) * Math.min(1, e * 1.6); me.heading = s.h; B.vel.x = B.vel.z = 0;
      if (u >= 1) { me.y = s.y1; this.stop(); }
      return [s.x0 + (s.x1 - s.x0) * kx, s.z0 + (s.z1 - s.z0) * kx];
    }
    this.stop(); return [me.x, me.z];
  }
  // does the move have his height? (a climb does; a vault or a slide runs along the ground)
  get ownsHeight() { return this.s && this.s.kind !== 'path' && this.s.kind !== 'hold'; }
  // ------------------------------------------------------------------ up and down
  // his height, off the ground: true when it's been dealt with (in the air, or just landed)
  vertical(me, gy, dt) {
    if (!this.air) {
      // off an edge (a roof, a wall, a bridge): he falls rather than snapping down to the ground
      if (gy == null || gy >= me.y - 0.45) return false;
      this.air = true; this.vy = 0; this.airT = 0; this.peak = me.y;
    }
    this.airT += dt; this.vy -= GRAV * dt; me.y += this.vy * dt; this.peak = Math.max(this.peak, me.y);
    if (gy != null && me.y <= gy && this.vy <= 0) { me.y = gy; this.land(this.peak - gy); }
    return true;
  }
  land(drop) {
    const G = this.G, B = this.B, me = B.me;
    this.air = false; this.vy = 0;
    if (this.s?.kind === 'path') return;
    const sp = Math.hypot(B.vel.x, B.vel.z);
    // from high up: he rolls out of it (and it hurts from very high)
    if (drop > 3) {
      const h = sp > 0.5 ? Math.atan2(B.vel.z, B.vel.x) : me.heading;
      this.path('land_roll', 1.25, h, { from: ROLL_FROM });
      G.haptics?.rumble?.(0.6, 0.4, 140);
      if (drop > 8) G.wanted?.hurt?.(Math.min(100, (drop - 8) * 11), 0, 0, null);
    } else if (!this.a.act?.owner) this.a.act = null;
  }
}
