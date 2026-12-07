// (v1.3.7) The police on foot go where Cal goes. An officer running after him (wanted.js officer / chase / move) vaults
// the garden walls, hedges and railings in the way, catches the top of a fence or a wall and goes over it, climbs a
// wall to a low roof, takes the ladder (ladders.js) to a higher one, drops off a roof after him (rolling out of a
// high one) or goes back down the ladder, and slides in to take his legs when he's close. Their clips are Cal's own,
// put on the street people's rig (chase_rig.glb: tools/characters/fight_retarget.py ... chase), and each move follows
// the same path Cal's does (parkour.js PATHS), shortened for the shorter rig.
//
// They're a little slower at it than he is (the vault, the climb, the ladder), and they tire after half a minute flat
// out, so a run over the rooftops can lose them; and a roof with no ladder that's too high to climb, they can only
// stand under and call it in.
import { PATHS, obstacleAhead, LADDER_UP, LADDER_CLIP, WALL_DOWN_CLIP, WALL_OFF, LADDER_OFF, pathHeight, startFor, at as atP } from './parkour.js';
import { pointInRing } from './tiles.js';

const GRAV = 19, K = 0.82;          // (the street rig's clips cover 0.82 of Cal's ground: shorter legs, scaled down)
const at = (arr, u) => { if (!arr) return 0; const x = Math.max(0, Math.min(1, u)) * 16, i = Math.min(15, Math.floor(x)); return arr[i] + (arr[i + 1] - arr[i]) * (x - i); };
let ids = 1e6;

export class FootChase {
  constructor(G) { this.G = G; }
  st(o) { return o.pk ||= { s: null, air: false, vy: 0, peak: 0, probeT: 0, run: 0 }; }
  play(o, clip, scale = 1, start = 0) { o.act = { clip, scale, start, id: ++ids }; }
  stop(o) { const k = this.st(o); k.s = null; o.act = null; }
  busy(o) { const k = o.pk; return !!(k && (k.s || k.air)); }
  // what's under (x, z) at or below y (a roof, or the ground)
  floor(x, z, y) {
    const G = this.G, g = G.tiles.ground(x, z, y + 0.3); let r = null;
    G.tiles.buildingsNear(x, z, 0.5, (P, s, n, top) => { if (n > 2 && top <= y + 0.45 && (r == null || top > r) && pointInRing(P, s, n, x, z)) r = top; });
    return r != null && (g == null || r > g) ? r : g;
  }
  // the roof (x, z) is on, if it's up on one: { top, P, s, n } or null
  roofOf(x, z, y) {
    let hit = null;
    this.G.tiles.buildingsNear(x, z, 0.5, (P, s, n, top) => { if (n > 2 && Math.abs(top - y) < 0.6 && pointInRing(P, s, n, x, z)) { hit = { top, P, s, n }; return false; } });
    return hit;
  }
  // ---------------------------------------------------------------- where to run
  // where an officer at o heads for to get to (tx, ty, tz): straight there, or round by the ladder, or (a roof they
  // can't get up to) nowhere: { x, z, how } with how 'go' | 'ladder' | 'wall' | 'below'
  route(o, tx, ty, tz) {
    const G = this.G, k = this.st(o), up = ty - o.y;
    k.routeT = (k.routeT || 0) - 1;
    if (up > 2) {
      // he's up on a roof: their ladder, or the wall if it's low enough, or wait under it
      const L = G.ladders?.onBuilding(tx, tz, ty, o.x, o.z);
      if (L) return { x: L.x + L.nx * 0.9, z: L.z + L.nz * 0.9, how: 'ladder', L };
      if (up < 5.5) return { x: tx, z: tz, how: 'wall' };
      return { x: tx, z: tz, how: 'below' };
    }
    if (up < -2) {
      // they're up on a roof and he's down: off the edge after him if it's not too far, otherwise the ladder down
      const roof = this.roofOf(o.x, o.z, o.y);
      if (roof && o.y - (G.tiles.ground(tx, tz, ty + 1) ?? ty) > 7) {
        const L = G.ladders?.onBuilding(o.x, o.z, o.y, o.x, o.z);
        if (L) return { x: L.wx - L.nx * 0.7, z: L.wz - L.nz * 0.7, how: 'ladderDown', L };
      }
    }
    return { x: tx, z: tz, how: 'go' };
  }
  // ---------------------------------------------------------------- moving
  // one step of an officer running at (dx, dz) at speed sp (wanted.js move): the moves, the air, the ground or the roof
  step(o, dx, dz, sp, dt, goal) {
    const G = this.G, k = this.st(o);
    // tired after half a minute flat out
    k.run = sp > 4.5 ? k.run + dt : Math.max(0, k.run - dt * 0.5);
    if (k.run > 30) sp *= 0.88;
    if (k.s) { this.move(o, k, dt); return; }
    // in the air (off a roof, or off the top of a fence): on the way they were going
    if (k.air) {
      [o.x, o.z] = G.brothers.collideCircle(o.x + (o.vx || 0) * dt, o.z + (o.vz || 0) * dt, 0.32, o.y);
      this.vertical(o, k, dt); return;
    }
    const d = Math.hypot(dx, dz) || 1, h = Math.atan2(dz, dx);
    // something in the way (looked for a few times a second)
    if (!k.air && sp > 2 && (k.probeT -= dt) <= 0) {
      k.probeT = 0.12;
      const ob = obstacleAhead(G, o.x, o.z, o.y, h, 1.0, 0.45);
      if (ob && this.over(o, k, ob, goal)) return;
      // a parked car (or one stopped) across the way: over the bonnet
      const v = this.carAhead(o, h);
      if (v) { this.path(o, k, 'vault', 1.2, h); k.s.cars = false; k.s.cut = 0.7; return; }
    }
    // at the ladder's foot: up it
    if (!k.air && goal?.how === 'ladder' && Math.hypot(goal.L.x - o.x, goal.L.z - o.z) < 1.2) { this.ladder(o, k, goal.L, 1); return; }
    if (goal?.how === 'ladderDown' && Math.hypot(goal.x - o.x, goal.z - o.z) < 0.9) { this.ladder(o, k, goal.L, -1); return; }
    if (goal?.how === 'below' && Math.hypot(goal.x - o.x, goal.z - o.z) < 6) {
      o.pose = 'idle'; o.speedNow = 0; o.heading = h; o.running = false; return;
    }
    // stuck against something (a corner, a car) for a moment: off to one side for a few steps
    let ux = dx / d, uz = dz / d;
    if (k.side) { k.sideT -= dt; const c = Math.cos(k.side), s = Math.sin(k.side); [ux, uz] = [ux * c - uz * s, ux * s + uz * c]; if (k.sideT <= 0) k.side = 0; }
    let nx = o.x + ux * sp * dt, nz = o.z + uz * sp * dt;
    [nx, nz] = G.brothers.collideCircle(nx, nz, 0.32, o.y);
    // round a car in the way
    for (const v of G.traffic.list) { const ddx = nx - v.x, ddz = nz - v.z; if (ddx * ddx + ddz * ddz < 16 && Math.abs((v.y || 0) - o.y) < 1.5) { const L2 = v.def.L / 2 + 0.35, W2 = v.def.W / 2 + 0.35, c = Math.cos(v.heading), s = Math.sin(v.heading), lx = ddx * c + ddz * s, lz = -ddx * s + ddz * c; if (Math.abs(lx) < L2 && Math.abs(lz) < W2) { const px = L2 - Math.abs(lx), pz = W2 - Math.abs(lz); if (px < pz) { nx += c * Math.sign(lx) * px; nz += s * Math.sign(lx) * px; } else { nx += -s * Math.sign(lz) * pz; nz += c * Math.sign(lz) * pz; } } } }
    // on a roof: not off an edge that's too high to drop (unless it's where he went and it's not so far)
    if (!k.air) {
      const g = this.floor(nx, nz, o.y);
      if (g == null || o.y - g > 7.5) {
        // (v1.3.8) he's down there and there's no ladder: over the edge and down the wall after him
        if (g != null && o.y - g <= 14 && G.brothers.me.y < o.y - 2 && goal?.how !== 'ladderDown') { this.wallDown(o, k, ux, uz, g); return; }
        nx = o.x; nz = o.z;
      }
    }
    o.vx = (nx - o.x) / Math.max(dt, 1e-3); o.vz = (nz - o.z) / Math.max(dt, 1e-3);
    // (round the wall the same way each time it stops them, for a while: not back and forth)
    if (sp > 1.5) {
      const got = Math.hypot(o.vx, o.vz) / sp; k.slow = got < 0.35 ? (k.slow || 0) + dt : 0;
      if (G.time - (k.signAt || -99) > 8) k.sign = 0;
      if (k.slow > 0.4 && !k.side) { k.sign ||= Math.random() < 0.5 ? -1 : 1; k.signAt = G.time; k.side = k.sign * 1.45; k.sideT = 1.3; k.slow = 0; }
    }
    o.x = nx; o.z = nz; o.heading = k.side ? Math.atan2(uz, ux) : h; o.speedNow = sp; o.running = sp > 3; o.pose = 'walk';
    o.phase = (o.phase + sp * dt * (sp > 3 ? 2.6 : 3.6)) % 6.283;
    this.vertical(o, k, dt);
  }
  // up and down: falling off an edge, landing (a roll from high up), or stepping on the ground or a roof
  vertical(o, k, dt) {
    const g = this.floor(o.x, o.z, o.y);
    if (!k.air && g != null && g < o.y - 0.45) {
      // (v1.3.8) off a ledge 0.8 to 3.5 m up, not in the middle of a move: a hop down, landing crouched (jump_down)
      const sp = Math.hypot(o.vx || 0, o.vz || 0), h = Math.atan2(o.vz || 0, o.vx || 0), P = PATHS.jump_down;
      const ahead = (atP(P.f, 0.7) - atP(P.f, 0.36)) * K, gy = sp > 0.4 && !k.s ? this.floor(o.x + Math.cos(h) * ahead, o.z + Math.sin(h) * ahead, o.y - 0.5) : null;
      if (gy != null && o.y - gy >= 0.8 && o.y - gy <= 3.5) { this.path(o, k, 'jump_down', 1.3, h, 0.36 * P.dur, gy); k.s.cut = 0.84; return; }
      k.air = true; k.vy = 0; k.peak = o.y;
    }
    if (k.air) {
      k.vy -= GRAV * dt; o.y += k.vy * dt;
      if (g != null && o.y <= g && k.vy <= 0) {
        o.y = g; k.air = false; const drop = k.peak - g;
        if (drop > 3) this.path(o, k, 'land_roll', 1.3, o.heading, 2.1);
        else if (o.act?.clip === 'hop') o.act = null;
        if (drop > 9) { o.hp = (o.hp ?? 100) - (drop - 9) * 10; }
      }
      return;
    }
    if (g != null) o.y = g > o.y ? o.y + (g - o.y) * Math.min(1, dt * 14) : g;
  }
  carAhead(o, h) {
    const fx = Math.cos(h), fz = Math.sin(h);
    for (const v of this.G.traffic.list) {
      if (!v.def || v.def.wheels === 2 || v.def.L > 6 || v.hidden || Math.abs((v.y || 0) - o.y) > 1.2 || Math.abs(v.v ?? v.sp ?? 0) > 2) continue;
      const dx = v.x - o.x, dz = v.z - o.z, d = Math.hypot(dx, dz);
      if (d < 0.5 || d > v.def.W / 2 + 1.4 || (dx * fx + dz * fz) / d < 0.75) continue;
      return v;
    }
    return null;
  }
  // a wall, a fence or a hedge in the way: over it, or up it (true when they've started)
  over(o, k, ob, goal) {
    const head = Math.atan2(-ob.nz, -ob.nx);
    // (v1.3.8) low, and running: over it in a stride (Meshy's quick hurdle); otherwise a hand on it and over
    if (ob.rise <= 1.0 && Math.hypot(o.vx || 0, o.vz || 0) > 3) { this.path(o, k, 'hurdle_quick', 1.3, head, 0.04); k.s.clear = ob.top + 0.05; k.s.cut = 0.92; return true; }
    if (ob.rise <= 1.3) { this.path(o, k, 'vault', 1.2, head); k.s.clear = ob.top + 0.05; k.s.cut = 0.7; return true; }
    if (ob.kind !== 'building' && ob.rise <= 2.9) { this.grab(o, k, ob); return true; }
    // a building: only when he's up on it and it's low enough to climb
    if (ob.kind === 'building' && goal?.how === 'wall' && ob.rise < 5.8) {
      // (v1.3.8) a low one: up the face and on to it in one, as he does (climb_up)
      if (ob.rise >= 1.4 && ob.rise <= 2.6) {
        if (ob.d > 1.6) return false;   // (on in closer first)
        const P = PATHS.climb_up, u0 = startFor(P, Math.max(0.67, Math.min(1.78, 2.45 - (ob.d - 0.42) / K)), 0, 0.32);
        this.path(o, k, 'climb_up', 1.25, head, u0 * P.dur, ob.top); k.s.clear = ob.top + 0.05; k.s.clearTo = 1; k.s.cut = 0.95;
        return true;
      }
      this.grab(o, k, ob); return true;
    }
    return false;
  }
  path(o, k, clip, scale, h, from = 0, yTo = null) {
    const P = PATHS[clip], u0 = from / P.dur;
    k.s = { kind: 'path', P, t: 0, u0, dur: P.dur * (1 - u0) / scale, x0: o.x, z0: o.z, hx: Math.cos(h), hz: Math.sin(h), h, f0: at(P.f, u0) };
    if (yTo != null) { k.s.y0 = o.y; k.s.yTo = yTo; }   // (v1.3.8: up or down as it goes)
    this.play(o, clip, scale, from);
  }
  grab(o, k, w) {
    const h = Math.atan2(-w.nz, -w.nx);
    k.s = { kind: 'grab', t: 0, w, h, x0: w.px + w.nx * (WALL_OFF + 0.164), z0: w.pz + w.nz * (WALL_OFF + 0.164), y0: o.y, dur: PATHS.jump_grab.dur / 1.1, hx: Math.cos(h), hz: Math.sin(h) };
    o.heading = h; this.play(o, 'jump_grab', 1.1);
  }
  ladder(o, k, L, dir) {
    const h = Math.atan2(-L.nz, -L.nx);
    k.air = false; k.vy = 0;
    k.s = { kind: 'ladder', L, h, x: L.x + L.nx * LADDER_OFF, z: L.z + L.nz * LADDER_OFF, dir };
    if (dir < 0) o.y = Math.min(o.y, L.top - 1.4);
    o.heading = h;
    // (v1.3.8) from the bottom: a step on to it first (Meshy's ladder mount)
    if (dir > 0 && o.y < L.base + 0.3) { Object.assign(k.s, { mount: 0, mx: o.x, mz: o.z, my: o.y }); this.play(o, 'ladder_on', 1.7, 0.35); return; }
    this.play(o, 'ladder', dir * LADDER_UP * (dir > 0 ? 0.85 : 1.2) / (LADDER_CLIP * K));
  }
  // (v1.3.8) over the edge of a roof and down its wall hand under hand (Meshy's climbing down wall), facing it; near the
  // bottom a push off and a drop
  wallDown(o, k, ux, uz, below) {
    const x = o.x + ux * 0.55, z = o.z + uz * 0.55;
    k.s = { kind: 'wallDown', t: 0, h: Math.atan2(-uz, -ux), x, z, x0: o.x, z0: o.z, y0: o.y, below, nx: ux, nz: uz };
    o.heading = k.s.h; this.play(o, 'climb_down', 0.6);
  }
  // tackle: a slide in at his legs from close behind (wanted.js says when)
  tackle(o, h) { const k = this.st(o); this.path(o, k, 'slide', 1.25, h); k.s.tackle = true; }
  move(o, k, dt) {
    const s = k.s; s.t += dt; const u = s.t / s.dur;
    o.speedNow = 0; o.pose = 'walk'; o.running = false;
    if (s.kind === 'path') {
      const kk = s.u0 + (1 - s.u0) * Math.min(1, u), f = (at(s.P.f, kk) - s.f0) * K;
      let nx = s.x0 + s.hx * f, nz = s.z0 + s.hz * f;
      [nx, nz] = this.G.brothers.collideCircle(nx, nz, 0.32, s.clear != null && u < (s.clearTo || 0.85) ? Math.max(o.y, s.clear) : o.y);
      o.speedNow = Math.hypot(nx - o.x, nz - o.z) / Math.max(dt, 1e-3); o.x = nx; o.z = nz; o.heading = s.h;
      if (s.yTo != null) o.y = pathHeight(s.P, s.u0, kk, s.y0, s.yTo, K);
      else this.vertical(o, k, dt);
      if (u >= (s.cut || 1)) { if (s.yTo != null) o.y = s.yTo; k.s = null; o.act = null; }
      return;
    }
    if (s.kind === 'grab') {
      const kk = Math.min(1, u), f = at(PATHS.jump_grab.f, kk) * K;
      o.y = s.y0 + at(PATHS.jump_grab.y, kk) * K; o.heading = s.h;
      o.x = s.x0 + s.hx * f; o.z = s.z0 + s.hz * f;
      if (u >= 1) { k.s = { kind: 'climb', w: s.w, h: s.h, x: o.x, z: o.z, t: 0 }; this.play(o, 'climb_wall', 1.15); }
      return;
    }
    if (s.kind === 'climb') {
      o.y += 1.166 / 2 * 1.15 * dt; o.heading = s.h;
      if (o.y + 1.6 >= s.w.top) {
        const thin = s.w.kind !== 'building', over = thin ? s.w.depth / 2 + 0.5 : 0.55;
        k.s = { kind: 'mantle', t: 0, dur: thin ? 0.65 : 0.85, y0: o.y, y1: s.w.top, x0: s.x, z0: s.z, x1: s.w.px - s.w.nx * over, z1: s.w.pz - s.w.nz * over, h: s.h };
        this.play(o, 'hop', 1.5, 0.25);
      }
      o.x = s.x; o.z = s.z; return;
    }
    if (s.kind === 'wallDown') {
      o.heading = s.h;
      if (s.t < 0.5) { const e = s.t / 0.5; o.y = s.y0 - 1.1 * e * e; o.x = s.x0 + (s.x - s.x0) * e; o.z = s.z0 + (s.z - s.z0) * e; return; }
      const v = WALL_DOWN_CLIP * K * 1.5; o.y -= v * dt; o.x = s.x; o.z = s.z;
      if (o.act) o.act.scale = 1.5;
      if (o.y - s.below < 1.4) { k.s = null; k.air = true; k.vy = 2; k.peak = o.y; o.vx = s.nx * 2.2; o.vz = s.nz * 2.2; this.play(o, 'drop_wall', 1.3, 0.1); }
      return;
    }
    if (s.kind === 'ladder') {
      const L = s.L;
      if (s.mount != null) {
        const P = PATHS.ladder_on, u0 = 0.35 / P.dur; s.mount += dt / (P.dur * (1 - u0) / 1.7);
        const kk = u0 + (1 - u0) * Math.min(1, s.mount), e = Math.min(1, s.mount * 1.6);
        o.y = s.my + (atP(P.y, kk) - atP(P.y, u0)) * K; o.heading = s.h;
        o.x = s.mx + (s.x - s.mx) * e; o.z = s.mz + (s.z - s.mz) * e;
        if (s.mount >= 1) { s.mount = null; this.play(o, 'ladder', LADDER_UP * 0.85 / (LADDER_CLIP * K)); }
        return;
      }
      o.y += s.dir * LADDER_UP * (s.dir > 0 ? 0.85 : 1.2) * dt; o.heading = s.h; o.x = s.x; o.z = s.z;
      if (s.dir < 0 && o.y <= L.base) { o.y = L.base; k.s = null; o.act = null; o.x += L.nx * 0.2; o.z += L.nz * 0.2; return; }
      if (s.dir > 0 && o.y + 1.3 >= L.top) {
        k.s = { kind: 'mantle', t: 0, dur: 0.8, y0: o.y, y1: L.top, x0: s.x, z0: s.z, x1: L.wx - L.nx * 0.7, z1: L.wz - L.nz * 0.7, h: s.h };
        this.play(o, 'hop', 1.5, 0.25);
      }
      return;
    }
    if (s.kind === 'mantle') {
      const kk = Math.min(1, u), e = kk * kk * (3 - 2 * kk), kx = Math.max(0, (kk - 0.62) / 0.38);
      o.y = s.y0 + (s.y1 - s.y0) * Math.min(1, e * 1.6); o.heading = s.h;
      o.x = s.x0 + (s.x1 - s.x0) * kx; o.z = s.z0 + (s.z1 - s.z0) * kx;
      if (u >= 1) { o.y = s.y1; k.s = null; o.act = null; o.vx = Math.cos(s.h) * 1.5; o.vz = Math.sin(s.h) * 1.5; }
      return;
    }
    k.s = null;
  }
  // gone, or back in the car: nothing left playing
  reset(o) { if (o.pk) { o.pk.s = null; o.pk.air = false; } o.act = null; }
}
