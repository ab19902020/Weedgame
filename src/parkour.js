// (v0.99.5) Cal's parkour: real jumps (he leaves the ground and comes down on whatever's under him: the street, a car
// park deck, a roof), drops off edges, a roll when he lands from high, vaults over cars, a slide, a crouch, a
// backflip, and climbing: jump at a wall and he grabs it and climbs, hand over hand, up on to the roof. Driven from
// player.js walk() (the vertical, and a move while one's playing) and controller.js (the jump).
//
// The moves are the Meshy clips on his rig (tools/characters/prepare-meshy-hero.mjs). Those that carry the body
// somewhere had that root motion taken out when the rig was built and printed as a path; PATHS below are those paths
// (forward and up, in metres, at 17 even steps through the clip), and a move here walks him along the same path, so
// what the clip's feet and hands do matches where he goes.
//
// (v1.3.7) Walls, fences and hedges as well as buildings (obstacleAhead): a low one he vaults (on his own when he's
// sprinting at it), a fence or a garden wall up to head height he jumps at, catches and goes over; a wall he runs at
// on the slant he kicks off (a tic-tac: on his own at a sprint, or with the jump, in the air too), and in the air he
// catches a ledge in reach. Ladders (ladders.js) he climbs up and down. The police on foot do the same (footChase.js).
import { pointInRing, roofSurfaceY } from './tiles.js';

export const PATHS = {
  climb_wall: { dur: 2, f: [0, 0.012, -0.029, -0.08, -0.074, -0.031, 0.012, 0.043, -0.005, -0.101, -0.166, -0.193, -0.206, -0.16, -0.073, -0.007, 0], y: [0, 0.093, 0.283, 0.47, 0.598, 0.646, 0.606, 0.587, 0.635, 0.725, 0.833, 0.974, 1.106, 1.179, 1.202, 1.183, 1.166] },
  jump_grab: { dur: 1.267, f: [0, -0.004, -0.02, -0.026, -0.016, 0.018, 0.079, 0.13, 0.139, 0.114, 0.096, 0.123, 0.161, 0.178, 0.17, 0.165, 0.164], y: [0, -0.008, -0.042, -0.088, -0.129, -0.121, -0.008, 0.174, 0.345, 0.48, 0.542, 0.508, 0.467, 0.443, 0.435, 0.435, 0.435] },
  land_roll: { dur: 3.433, f: [0, 0.058, 0.203, 0.58, 0.931, 1.259, 1.63, 2.035, 2.135, 2.321, 2.869, 3.324, 3.446, 3.607, 3.848, 4.041, 4.115] },
  slide: { dur: 1.5, f: [0, 0.54, 1.038, 1.519, 1.997, 2.462, 2.904, 3.319, 3.698, 4.034, 4.325, 4.599, 4.848, 5.092, 5.356, 5.669, 6.039] },
  // (v1.5.5) the same Meshy slide (Slide Light) cut where he's come to rest down on one knee (tools/characters/
  // trim-clip.mjs): from a sprint he slides in feet first and stays down there, in the kneel, till he moves
  slide_low: { dur: 1.083, f: [0, 0.39, 0.761, 1.118, 1.465, 1.811, 2.151, 2.486, 2.805, 3.111, 3.402, 3.676, 3.921, 4.146, 4.355, 4.552, 4.736] },
  vault: { dur: 2.667, f: [0, 0.326, 0.767, 1.031, 1.25, 1.498, 1.811, 2.239, 2.408, 2.512, 2.703, 2.829, 2.831, 2.81, 2.806, 2.807, 2.807] },
  // (v1.3.8) the man in the tracksuit's clips (source-assets) on Cal's rig (tools/characters/tripo_to_cal.py): a run up a
  // wall on to the top (2 m), a hop down off a ledge landing crouched (0.83 m), a front handspring. air: the part of
  // the clip he's off the ground, where a ledge higher or lower than the clip's is made up (pathHeight)
  climb_up: { dur: 3.458, air: [0.3, 0.8], f: [0, 0.032, 0.26, 0.672, 1.248, 1.784, 2.077, 2.311, 2.415, 2.442, 2.496, 2.484, 2.467, 2.565, 2.73, 2.906, 3.017], y: [0, -0.049, -0.093, -0.097, -0.109, 0.046, 0.507, 0.791, 1.007, 1.278, 1.406, 1.545, 1.725, 1.839, 1.98, 2.031, 2.041] },
  jump_down: { dur: 3.708, air: [0.5, 0.63], f: [0, 0.005, 0.026, 0.048, 0.151, 0.37, 0.724, 0.958, 1.337, 1.723, 1.84, 1.888, 1.914, 2.012, 2.071, 2.07, 2.066], y: [0, 0.004, 0.005, -0.077, -0.182, -0.114, 0.188, 0.186, -0.117, -0.734, -1.332, -1.313, -0.99, -0.81, -0.827, -0.829, -0.826] },
  flip_front: { dur: 4.458, f: [0, 0.01, 0.038, 0.136, 0.322, 0.64, 1.138, 1.542, 1.938, 2.495, 2.873, 3.029, 3.119, 3.16, 3.179, 3.189, 3.199] },
  // (v1.3.8) from the owner's upload of Meshy's library clips on Cal (5 Dec 2026; tools/characters/tripo_to_cal.py): a
  // running hurdle over something low, a quicker one, and stepping on to a ladder
  hurdle: { dur: 1.958, f: [0, 0.527, 0.982, 1.368, 1.72, 2.102, 2.505, 2.816, 3.069, 3.389, 3.679, 4.013, 4.373, 4.586, 4.796, 5.086, 5.429] },
  hurdle_quick: { dur: 0.833, f: [0, 0.195, 0.386, 0.563, 0.726, 0.887, 1.053, 1.234, 1.427, 1.63, 1.841, 2.056, 2.273, 2.503, 2.74, 2.964, 3.177] },
  ladder_on: { dur: 1.958, air: [0, 1], f: [0, 0.01, 0.006, -0.031, -0.057, -0.023, 0.103, 0.206, 0.273, 0.401, 0.461, 0.498, 0.488, 0.446, 0.404, 0.406, 0.416], y: [0, -0.003, -0.004, -0.034, -0.105, -0.124, -0.086, -0.056, -0.03, 0.013, 0.156, 0.309, 0.381, 0.448, 0.568, 0.701, 0.739] },
  wall_flip: { dur: 2, f: [0, 0.387, 0.907, 1.187, 1.407, 1.499, 1.598, 1.664, 1.649, 1.634, 1.497, 1.384, 1.4, 1.35, 1.284, 1.25, 1.245] },
};
export const at = (arr, u) => { if (!arr) return 0; const x = Math.max(0, Math.min(1, u)) * 16, i = Math.min(15, Math.floor(x)); return arr[i] + (arr[i + 1] - arr[i]) * (x - i); };
const GRAV = 19;               // a touch over g: game jumps feel floaty at 9.8
const CLIMB_UP = 1.166 / 2;    // climb_wall's rise per second at time-scale 1
const ROLL_FROM = 2.1;         // land_roll: the roll itself, after the run and the jump
export const LADDER_UP = 1.0;   // m/s up a ladder (down is quicker)
// (v1.3.7) 'ladder': Meshy's ladder climb loop on his rig (tools/characters/add-meshy-clip.mjs), which rises this
// much a second at time-scale 1
export const LADDER_CLIP = 0.341;
// (v1.3.8) 'climb_down': down a wall hand under hand, this far a second at time-scale 1 (Meshy's climbing down wall)
export const WALL_DOWN_CLIP = 0.483;
// (v1.6.5) how far his feet (the root) are held off a wall's face while he's on it, from the skinned mesh through the
// clips (tools/characters: hands and chest reach 0.42 to 0.66 m in front of the root in climb_wall, 0.39 to 0.51 m in
// climb_down, 0.53 to 0.57 m on the ladder). At the old 0.42 m, less the 0.16 m jump_grab's path carries him in, his
// chest and knees were a quarter of a metre inside the wall (and the shipping containers) all the way up
export const WALL_OFF = 0.55, WALL_DOWN_OFF = 0.5, LADDER_OFF = 0.42;
const GRAB_IN = 0.164;   // (jump_grab's forward travel: where it ends is where the climb holds him)

// (v1.3.8) a path move that carries him up or down as well (climb_up on to a roof, jump_down off a ledge): his height
// at k through the clip, from y0 where it started (at u0) to yTo where it ends: the clip's own rise and fall (times sc,
// a shorter rig's), and what the ledge is higher or lower than the clip's made up while he's in the air
export function pathHeight(P, u0, k, y0, yTo, sc = 1) {
  const c0 = at(P.y, u0), extra = (yTo - y0) - (at(P.y, 1) - c0) * sc;
  const e = Math.max(0, Math.min(1, (k - P.air[0]) / (P.air[1] - P.air[0])));
  return y0 + (at(P.y, k) - c0) * sc + extra * e * e * (3 - 2 * e);
}
// where to start a clip so that, at its forward distance f, he's come to fwd (the first u from lo to hi it gets there)
export function startFor(P, fwd, lo = 0, hi = 1) {
  for (let u = lo; u <= hi; u += 0.01) if (at(P.f, u) >= fwd) return u;
  return hi;
}
// (v1.3.7) the nearest thing in the way ahead of (x, z, y) facing h, within reach: a building's wall, a wall or a tall
// fence (tiles' two-point rings), or a breakable hedge, fence panel or garden wall (breakables.js). { d (to its line),
// px pz (the nearest point), nx nz (out of it, towards the runner), top, base, rise (top above y), kind ('building',
// 'wall', 'fence', 'hedge', 'lowwall'), depth (how thick), dot (how square on: 1 head on) } or null
export function obstacleAhead(G, x, z, y, h, reach = 1.2, cone = 0.55) {
  const fx = Math.cos(h), fz = Math.sin(h); let best = null;
  const seg = (ax, az, bx, bz, top, base, kind, depth) => {
    const vx = bx - ax, vz = bz - az, L2 = vx * vx + vz * vz || 1; let t = ((x - ax) * vx + (z - az) * vz) / L2; t = t < 0 ? 0 : t > 1 ? 1 : t;
    const px = ax + vx * t, pz = az + vz * t, dx = px - x, dz = pz - z, d = Math.hypot(dx, dz), dot = d > 1e-3 ? (dx * fx + dz * fz) / d : 1;
    if (d > reach + depth / 2 || dot < cone) return;
    if (!best || d - depth / 2 < best.d - best.depth / 2) best = { d, px, pz, nx: -dx / (d || 1), nz: -dz / (d || 1), top, base, rise: top - y, kind, depth: Math.min(depth, 2), dot };
  };
  G.tiles.buildingsNear(x, z, reach + 1, (P, s, n, top, base, meta, bi, roof) => {
    if (top <= -9000 || top < y + 0.3 || base > y + 1.7) return;    // (under it, or over it: a bridge's parapet overhead)
    if (n === 2) { seg(P[s * 2], P[s * 2 + 1], P[s * 2 + 2], P[s * 2 + 3], top, base, 'wall', 0.3); return; }
    if (n < 3 || pointInRing(P, s, n, x, z)) return;
    for (let i = 0, j = n - 1; i < n; j = i++) {
      const ax = P[(s + j) * 2], az = P[(s + j) * 2 + 1], bx = P[(s + i) * 2], bz = P[(s + i) * 2 + 1];
      const vx = bx - ax, vz = bz - az, L2 = vx * vx + vz * vz || 1;
      let t = ((x - ax) * vx + (z - az) * vz) / L2; t = t < 0 ? 0 : t > 1 ? 1 : t;
      const px = ax + vx * t, pz = az + vz * t;
      // Follow the real building/roof shape at the grab point (eaves on an eave wall, triangle edge on a gable wall)
      const edgeTop = roofSurfaceY(base, top, meta, roof, bi, px, pz);
      if (edgeTop < y + 0.3) continue;
      seg(ax, az, bx, bz, edgeTop, base, 'building', 3);
    }
  });
  const c = G.breakables ? (obstacleAhead._c ||= []) : null;
  if (c) {
    c.length = 0; G.breakables.gather(x, z, y, reach + 1, c);
    for (const k of c) {
      if (k.k !== 'wall') continue;
      const e = k.b; if (e.kind === 4 || e.broken) continue;
      const top = e.y + e.h; if (top < y + 0.3) continue;
      seg(e.ax, e.az, e.bx, e.bz, top, e.y, e.kind === 7 ? 'hedge' : e.kind === 8 ? 'fence' : 'lowwall', e.T * 2);
    }
  }
  return best;
}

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
  stop() { this.s = null; const a = this.a; if (a && !a.act?.owner) a.act = null; }   // (a teleport resets this before his model's in, at the start)
  reset() { this.stop(); this.air = false; this.vy = 0; this.crouch = false; this.kicked = false; }
  // ------------------------------------------------------------------ what's around him
  // (v1.8.3) exact roof surface under (x, z) at or near his feet — follows pitched gable/hip slopes smoothly!
  roofAt(x, z, y) {
    let best = null;
    this.G.tiles.buildingsNear(x, z, 0.5, (P, s, n, top, base, meta, bi, roof) => {
      if (n <= 2 || top <= -9000 || !pointInRing(P, s, n, x, z)) return;
      const sy = roofSurfaceY(base, top, meta, roof, bi, x, z);
      if (sy <= y + 0.85 && (best == null || sy > best)) best = sy;
    });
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
    this.G.tiles.buildingsNear(x, z, reach + 1, (P, s, n, top, base, meta, bi, roof) => {
      if (n < 3 || top <= -9000 || top < y + 0.6) return;
      for (let i = 0, j = n - 1; i < n; j = i++) {
        const ax = P[(s + j) * 2], az = P[(s + j) * 2 + 1], cx = P[(s + i) * 2], cz = P[(s + i) * 2 + 1];
        const vx = cx - ax, vz = cz - az, L2 = vx * vx + vz * vz || 1; let t = ((x - ax) * vx + (z - az) * vz) / L2; t = t < 0 ? 0 : t > 1 ? 1 : t;
        const px = ax + vx * t, pz = az + vz * t, dx = px - x, dz = pz - z, d = Math.hypot(dx, dz);
        if (d > reach || (d > 0.05 && (dx * fx + dz * fz) / d < 0.55)) continue;
        const edgeTop = roofSurfaceY(base, top, meta, roof, bi, px, pz);
        if (edgeTop < y + 0.6) continue;
        if (!best || d < best.d) best = { d, px, pz, nx: -dx / (d || 1), nz: -dz / (d || 1), top: edgeTop };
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
    // on a wall or a ladder: let go, kicking off it
    if (this.s?.kind === 'climb' || this.s?.kind === 'grab' || this.s?.kind === 'ladder') { this.letGo(); return true; }
    const sp = Math.hypot(B.vel.x, B.vel.z), h = sp > 0.5 ? Math.atan2(B.vel.z, B.vel.x) : me.heading;
    // (v1.3.7) in the air: catch a ledge in reach, or kick off a wall beside him (once a jump)
    if (this.air && !this.s) {
      const o = obstacleAhead(G, me.x, me.z, me.y, h, 0.9, 0.2);
      if (o && o.rise < 2.3 && o.rise > 0.4 && this.airT > 0.12) { this.grab(o); return true; }
      if (o && !this.kicked) { this.kick(o, 4.6); return true; }
      return true;
    }
    if (this.s || this.air) return true;
    // a ladder in front of him: up it
    const L = G.ladders?.near(me.x, me.z, me.y, 0.95);
    if (L && me.y < L.top - 1 && Math.cos(me.heading) * -L.nx + Math.sin(me.heading) * -L.nz > 0.2) { this.ladder(L, 1); return true; }
    const w = obstacleAhead(G, me.x, me.z, me.y, me.heading, sp > 2.5 ? 1.4 : 1.0);
    if (w) {
      // low (a garden wall, a hedge, a railing): over it
      if (w.rise <= 1.3 && sp > 1.2) { this.vaultOver(w, sp); return true; }
      // running at it on the slant: kick off it
      if (w.dot < 0.8 && sp > 3 && w.rise > 1.3) { this.kick(w, 4.4); return true; }
      // a fence or a wall to head height or so: catch the top and go over
      if (w.kind !== 'building' && w.rise <= 2.9) { this.grab(w); return true; }
      // (v1.3.8) a low roof (a garage, a shed, a wall with a top to stand on) run at: up the face and on to it in one
      if (this.climbUp(w, sp)) return true;
      if (w.kind === 'building') {
        // too tall to climb (a tower block): run at it and he flips off it instead
        if (w.rise > 16) { if (sp > 2) { this.path('wall_flip', 1.15, me.heading); return true; } }
        else { this.grab(w); return true; }
      }
    }
    if (sp > 3 && this.carAhead(me.x, me.z, me.y, h)) { this.path('vault', 1.45, h, { cars: false }); return true; }
    // (v1.3.8) crouched and on the move: a front handspring (still, it's the backflip)
    if (this.crouch && sp >= 0.6) { this.crouch = false; this.path('flip_front', 1.35, me.heading, { from: 0.6 }); this.s.cut = 0.72; this.s.carry = true; return true; }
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
    // (v1.3.7) on a roof by the top of a ladder: down it
    const L = this.G.ladders?.near(me.x, me.z, me.y, 1.3);
    if (L && Math.abs(me.y - L.top) < 0.6) { this.ladder(L, -1); return; }
    // (v1.3.8) at the edge of a roof, a long way down and no ladder: over the edge and down the wall
    if (sp < 2 && this.wallDown(me)) return;
    if (sp > 3.4) { this.crouch = false; this.kneel = false; this.path('slide_low', 1, me.heading); this.s.endCrouch = true; return; }
    this.crouch = !this.crouch; this.kneel = false;
  }
  // (v1.3.7) running flat out: low things in the way he vaults without being asked, and a wall he runs at on the
  // slant he pushes off (player.js walk, every frame he's on his feet with nothing else going on)
  auto(dt, run) {
    const G = this.G, B = this.B, me = B.me;
    this.autoT = Math.max(0, (this.autoT || 0) - dt);
    if (this.s || this.air || this.crouch || this.autoT > 0 || !run || me.vehicle || me.swimming) return;
    const sp = Math.hypot(B.vel.x, B.vel.z); if (sp < 4) return;
    this.autoT = 0.08;
    const h = Math.atan2(B.vel.z, B.vel.x), o = obstacleAhead(G, me.x, me.z, me.y, h, 1.05, 0.3);
    if (!o) return;
    if (o.dot > 0.75 && o.rise > 0.3 && o.rise <= 1.25 && o.d - o.depth / 2 < 1.05) { this.vaultOver(o, sp); return; }
    if (o.dot > 0.88 && this.climbUp(o, sp, 1.0)) return;
    if (o.dot > 0.45 && o.dot < 0.82 && o.rise > 1.3 && o.d - Math.min(o.depth, 0.3) / 2 < 0.62) { this.kick(o, 3.2); this.autoT = 0.7; }
  }
  // ------------------------------------------------------------------ the moves
  // over something low (a garden wall, a hedge, a railing, a fence panel): square on to it, the vault, and while he's
  // going over it nothing that low stops him (player.js takes his height for the walls as clear)
  vaultOver(o, sp = 0) {
    const h = Math.atan2(-o.nz, -o.nx);
    // (v1.3.8) low enough and running: a hurdle over it at his pace (Meshy's jump over obstacle), not a hand on it
    if (o.rise <= 1.0 && sp > 3.5) {
      const big = sp < 4.8 && o.rise > 0.7;
      this.path(big ? 'hurdle' : 'hurdle_quick', big ? 1.2 : Math.max(1.2, sp / 3.8), h, { cars: false, from: big ? 0.35 : 0.05 });
      this.s.clear = o.top + 0.05; this.s.clearTo = 0.85; this.s.cut = big ? 0.85 : 0.92; this.s.carry = true;
      this.B.me.heading = h; return;
    }
    this.path('vault', 1.45, h, { cars: false });
    // (the clip stands a moment once it's over: cut there and he runs on)
    this.s.clear = o.top + 0.05; this.s.clearTo = 0.85; this.s.cut = 0.7; this.s.carry = true;
    this.B.me.heading = h;
  }
  // a push off a wall (a tic-tac): the speed into it turned away from it, along it and out, and a hop up
  kick(o, up) {
    const B = this.B, me = B.me, vn = B.vel.x * o.nx + B.vel.z * o.nz;
    let tx = B.vel.x - vn * o.nx, tz = B.vel.z - vn * o.nz; const tl = Math.hypot(tx, tz), sp = Math.max(4, Math.hypot(B.vel.x, B.vel.z));
    if (tl > 0.3) { tx = tx / tl * sp * 0.9; tz = tz / tl * sp * 0.9; } else { tx = 0; tz = 0; }
    const out = tl > 0.3 ? 2.6 : 3.6;
    B.vel.x = tx + o.nx * out; B.vel.z = tz + o.nz * out;
    this.stop(); this.air = true; this.airT = 0; this.vy = up; this.peak = me.y; this.kicked = true;
    me.heading = Math.atan2(B.vel.z, B.vel.x);
    this.play('wall_run', 2.1, 0.2);   // (v1.3.8: Meshy's diagonal wall run, up along it and off)
    this.G.haptics?.rumble?.(0.3, 0.2, 60);
    try { this.G.audio?.play?.('swing', me.x, me.y, me.z, 0.3); } catch (e) { }   // (a whoosh off the wall)
  }
  // on to a ladder: up it (dir 1) from the bottom, or down it (-1) from the roof
  ladder(L, dir) {
    const me = this.B.me, h = Math.atan2(-L.nz, -L.nx);
    this.air = false; this.vy = 0;
    this.s = { kind: 'ladder', L, h, x: L.x + L.nx * LADDER_OFF, z: L.z + L.nz * LADDER_OFF, dir };
    if (dir < 0) me.y = Math.min(me.y, L.top - 1.4);
    me.heading = h; this.B.vel.x = this.B.vel.z = 0;
    // (v1.3.8) from the bottom: a step on to it first (Meshy's ladder mount), then the climb
    if (dir > 0 && me.y < L.base + 0.3) { Object.assign(this.s, { mount: 0, mx: me.x, mz: me.z, my: me.y }); this.play('ladder_on', 1.8, 0.35); return; }
    this.play('ladder', dir * LADDER_UP / LADDER_CLIP);
  }
  path(clip, scale, h, o = {}) {
    const me = this.B.me, P = PATHS[clip], u0 = o.u0 ?? (o.from || 0) / P.dur;
    this.s = { kind: 'path', clip, P, t: 0, u0, dur: P.dur * (1 - u0) / scale, x0: me.x, z0: me.z, hx: Math.cos(h), hz: Math.sin(h), h, f0: at(P.f, u0), cars: o.cars !== false };
    // (v1.3.8) up or down as it goes: to yTo
    if (o.yTo != null) { this.s.y0 = me.y; this.s.yTo = o.yTo; }
    this.play(clip, scale, u0 * P.dur);
  }
  // (v1.3.8) a low roof or a wall with a top to stand on, 1.4 to 2.6 m up, square on and a run at it: up the face and on
  // to the top in the one move (the tracksuit man's climb), started where it puts him at the wall when he gets there
  climbUp(w, sp, most = 2.2) {
    const me = this.B.me;
    if (w.kind !== 'building' || w.rise < 1.4 || w.rise > 2.6 || sp < 1.5 || w.dot < 0.6) return false;
    const gap = w.d; if (gap > most) return false;
    const P = PATHS.climb_up, u0 = startFor(P, Math.max(0.67, Math.min(1.78, 2.45 - (gap - 0.45))), 0, 0.32), h = Math.atan2(-w.nz, -w.nx);
    this.path('climb_up', 1.35, h, { u0, yTo: w.top });
    this.s.clear = w.top + 0.05; this.s.clearTo = 1; this.s.cut = 0.95; this.s.carry = true;
    me.heading = h; this.air = false;
    return true;
  }
  // (v1.3.8) at the edge of a roof or a wall top he's facing (within 0.9 m), 2.5 to 14 m down: turn round, over the
  // edge and down the face hand under hand (Meshy's climbing down wall); near the bottom he pushes off and drops
  wallDown(me) {
    const h = me.heading, fx = Math.cos(h), fz = Math.sin(h);
    let edge = null;
    for (let d = 0.2; d <= 0.9; d += 0.1) {
      const g = this.floor(me.x + fx * d, me.z + fz * d, me.y);
      if (g != null && g >= me.y - 0.4) continue;
      edge = d; break;
    }
    if (edge == null) return false;
    const x = me.x + fx * (edge + WALL_DOWN_OFF), z = me.z + fz * (edge + WALL_DOWN_OFF), below = this.floor(x, z, me.y - 0.5);
    if (below == null || me.y - below < 2.5 || me.y - below > 14) return false;
    this.crouch = false; this.air = false; this.vy = 0;
    this.s = { kind: 'wallDown', h: h + Math.PI, x, z, x0: me.x, z0: me.z, y0: me.y, below, t: 0, nx: fx, nz: fz };
    this.play('climb_down', 0);
    return true;
  }
  // (v1.3.8) off a ledge 0.8 to 3.5 m high, not flat out: a hop down to land crouched where the clip puts him (from
  // where his feet leave the edge), not a fall; true when it's started
  jumpDown(me, h) {
    const P = PATHS.jump_down, u0 = 0.36, ahead = at(P.f, 0.7) - at(P.f, u0);
    const fx = me.x + Math.cos(h) * ahead, fz = me.z + Math.sin(h) * ahead, gy = this.floor(fx, fz, me.y - 0.5);
    if (gy == null || me.y - gy < 0.8 || me.y - gy > 3.5) return false;
    if (obstacleAhead(this.G, me.x, me.z, gy, h, ahead, 0.7)?.top > gy + 0.6) return false;   // (a wall below him in the way)
    this.path('jump_down', 1.3, h, { u0, yTo: gy });
    this.s.cut = 0.84; this.s.carry = true;
    return true;
  }
  grab(w) {
    const me = this.B.me, h = Math.atan2(-w.nz, -w.nx);
    // square on to the wall, a body's width off it
    this.s = { kind: 'grab', t: 0, w, h, x0: w.px + w.nx * (WALL_OFF + GRAB_IN), z0: w.pz + w.nz * (WALL_OFF + GRAB_IN), y0: me.y, dur: PATHS.jump_grab.dur / 1.3, hx: Math.cos(h), hz: Math.sin(h) };
    me.heading = h;
    this.play('jump_grab', 1.3);
  }
  letGo() {
    const s = this.s, B = this.B;
    const n = s.w || s.L;
    B.vel.x = (n?.nx ?? -Math.cos(B.me.heading)) * 2.4; B.vel.z = (n?.nz ?? -Math.sin(B.me.heading)) * 2.4;
    this.stop(); this.air = true; this.vy = 2.5; this.airT = 0; this.peak = B.me.y;
    this.play('drop_wall', 1.3, 0.1);   // (v1.3.8: Meshy's jump down from a wall, pushing off it)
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
      if (s.yTo != null) me.y = pathHeight(s.P, s.u0, k, s.y0, s.yTo);
      if (u >= (s.cut || 1)) { if (s.yTo != null) me.y = s.yTo; this.stop();
        if (s.endCrouch) { this.crouch = true; this.kneel = true; this.kneelAt = this.G.time; B.vel.x = B.vel.z = 0; return [nx, nz]; }   // (v1.5.5: down on one knee)
        const run = Math.hypot(input.axis().x, input.axis().y) > 0.3, v = s.carry ? 5 : 2; B.vel.x = run ? s.hx * v : 0; B.vel.z = run ? s.hz * v : 0; }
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
      // hands over the top: up and on to the real roof surface
      if (me.y + 1.75 >= s.w.top) {
        const isBldg = !s.w.kind || s.w.kind === 'building';
        const over = isBldg ? 0.65 : s.w.depth / 2 + 0.5;
        const x1 = s.w.px - s.w.nx * over, z1 = s.w.pz - s.w.nz * over;
        const landY = isBldg ? (this.roofAt(x1, z1, s.w.top + 1.5) ?? s.w.top) : s.w.top;
        this.s = { kind: 'mantle', t: 0, dur: isBldg ? 0.72 : 0.55, y0: me.y, y1: landY, x0: s.x, z0: s.z, x1, z1, h: s.h };
        this.play('run_upstairs', 1.6, 0.25);
      }
      return [s.x, s.z];
    }
    if (s.kind === 'ladder') {
      // stick forward climbs, back goes down, nothing holds on; down at the bottom, he steps off; up at the top, over on
      // to the roof; the jump lets go
      const L = s.L;
      if (s.mount != null) {
        // (stepping on: up on to the bottom rungs, in to the ladder)
        const P = PATHS.ladder_on, u0 = 0.35 / P.dur; s.mount += dt / (P.dur * (1 - u0) / 1.8);
        const kk = u0 + (1 - u0) * Math.min(1, s.mount), e = Math.min(1, s.mount * 1.6);
        me.y = s.my + at(P.y, kk) - at(P.y, u0); me.heading = s.h; B.vel.x = B.vel.z = 0;
        if (s.mount >= 1) { s.mount = null; this.play('ladder', 0); }
        return [s.mx + (s.x - s.mx) * e, s.mz + (s.z - s.mz) * e];
      }
      const ax = input.axis(), want = ax.y < -0.3 ? 1 : ax.y > 0.3 ? -1 : 0;
      const v = want > 0 ? LADDER_UP : want < 0 ? -LADDER_UP * 1.4 : 0;
      me.y += v * dt; me.heading = s.h; B.vel.x = B.vel.z = 0;
      if (this.a.act) this.a.act.scale = v / LADDER_CLIP;
      if (me.y <= L.base + 0.02 && want < 0) { me.y = L.base; this.stop(); return [s.x + L.nx * 0.15, s.z + L.nz * 0.15]; }
      if (me.y + 1.3 >= L.top) {
        this.s = { kind: 'mantle', t: 0, dur: 0.7, y0: me.y, y1: L.top, x0: s.x, z0: s.z, x1: L.wx - L.nx * 0.7, z1: L.wz - L.nz * 0.7, h: s.h };
        this.play('run_upstairs', 1.6, 0.25);
      }
      return [s.x, s.z];
    }
    if (s.kind === 'wallDown') {
      // over the edge first (half a second), then down: stick back (towards him, the way he faces the wall... the
      // stick pulled) or nothing goes down, pushed away holds; the jump lets go
      B.vel.x = B.vel.z = 0; me.heading = s.h;
      if (s.t < 0.5) { const e = s.t / 0.5; me.y = s.y0 - 1.2 * e * e; if (this.a.act) this.a.act.scale = 0.6; return [s.x0 + (s.x - s.x0) * e, s.z0 + (s.z - s.z0) * e]; }
      const hold = input.axis().y < -0.6, v = hold ? 0 : WALL_DOWN_CLIP * 1.6;
      me.y -= v * dt; if (this.a.act) this.a.act.scale = v / WALL_DOWN_CLIP;
      // (near the bottom: off the wall, a push and a drop)
      if (me.y - s.below < 1.4) { this.s = { kind: 'climb', w: { nx: s.nx, nz: s.nz }, h: s.h }; this.letGo(); }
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
  get ownsHeight() { return this.s && (this.s.kind !== 'path' || this.s.yTo != null) && this.s.kind !== 'hold'; }
  // ------------------------------------------------------------------ up and down
  // his height, off the ground: true when it's been dealt with (in the air, or just landed)
  vertical(me, gy, dt) {
    if (!Number.isFinite(gy)) return this.air;
    if (!this.air) {
      // off an edge (a roof, a wall, a bridge): he falls rather than snapping down to the ground
      if (gy == null || gy >= me.y - 0.45) return false;
      // (v1.3.8) not flat out, and not too far down: he hops down off it
      const sp = Math.hypot(this.B.vel.x, this.B.vel.z);
      if (!this.s && sp > 0.4 && sp < 4.3 && this.jumpDown(me, Math.atan2(this.B.vel.z, this.B.vel.x))) return true;
      this.air = true; this.vy = 0; this.airT = 0; this.peak = me.y;
    }
    this.airT += dt; this.vy -= GRAV * dt; me.y += this.vy * dt; this.peak = Math.max(this.peak, me.y);
    if (gy != null && me.y <= gy && this.vy <= 0) { me.y = gy; this.land(this.peak - gy); }
    return true;
  }
  land(drop) {
    const G = this.G, B = this.B, me = B.me;
    this.air = false; this.vy = 0; this.kicked = false;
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

