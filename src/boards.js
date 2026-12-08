// (v1.1.4) Skateboards and surfboards. Three of each, from Meshy's text-to-3D (tools/props/meshy_game.py): a black
// popsicle deck with a flame graphic, a natural maple deck, a mint cruiser; a white shortboard, a cream longboard and a
// turquoise fish. The skateboards wait on the rack at Sonning Bay Skatepark (skatepark.js), the surfboards stuck in the
// sand on the surf beaches (surfWaves.js). Take one (G / D-pad down, the use button).
//
// Skateboarding: push off with the stick, steer it, pull back to brake; Jump to ollie (Crouch in the air for a kickflip,
// Hit for a shove-it), land on a bar, a ledge or the coping to grind it. The board follows the ground under it, the
// plaza and its pieces included: down a slope it gathers speed, up a transition it slows and rolls back down fakie, off
// the lip of a steep one it goes up in the air and comes back round to land in it again. Land a trick crooked, come
// off a big drop or hit a wall fast and you bail (falls.js); walk back to the board and take it again. Use steps off
// (you carry it); Use again to ride.
//
// Surfing: walk into the sea with the board and you're lying on it, paddling (the stick; Run paddles harder). Paddle
// towards the beach as a wave comes up behind you and it picks you up: Jump to pop up (or it goes without you). Then
// ride: the face's slope pulls you down it, the stick carves; go along the face ahead of the break, cut back up to stay
// in the steep part by the curl. Get caught by the lip as it breaks, carve too hard or bury the nose straight down
// the face, and you wipe out: under, the board on its leash, then you swim back to it and climb on. A wave that runs
// away from you leaves you lying on the board behind it; ride one in to the shallows and you step off on the sand.
//
// Cal's clips (tools/characters/board_meshy.py on his rig): board_ride (side on, knees bent, a slow sway),
// board_tuck (crouched), board_push (the back foot pushing along the ground), board_ollie, board_bail and
// board_paddle (lying on the board, arms paddling in turn).
import * as THREE from 'three/webgpu';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
import { lerpAngle } from './traffic.js';

export const BOARDS = {
  skate_flame: { file: 'props/boards/skate_flame.glb', kind: 'skate', name: 'flame skateboard', deck: 0.10, len: 0.8, top: 6.8 },
  skate_maple: { file: 'props/boards/skate_maple.glb', kind: 'skate', name: 'maple skateboard', deck: 0.072, len: 0.81, top: 6.4 },
  skate_cruiser: { file: 'props/boards/skate_cruiser.glb', kind: 'skate', name: 'cruiser', deck: 0.112, len: 0.72, top: 7.4 },
  // (v1.5.4) the Midnight Glide (a black popsicle deck) and the Radical Ride (a glossy black cruiser on big soft wheels)
  skate_midnight: { file: 'props/boards/skate_midnight.glb', kind: 'skate', name: 'Midnight Glide', deck: 0.09, len: 0.81, top: 6.6 },
  skate_radical: { file: 'props/boards/skate_radical.glb', kind: 'skate', name: 'Radical Ride', deck: 0.112, len: 0.92, top: 7.7 },
  surf_short: { file: 'props/boards/surf_short.glb', kind: 'surf', name: 'shortboard', deck: 0.28, hull: 0.156, len: 1.85, paddle: 1.0, carve: 1.25 },
  surf_long: { file: 'props/boards/surf_long.glb', kind: 'surf', name: 'longboard', deck: 0.33, hull: 0.128, len: 2.75, paddle: 1.3, carve: 0.75 },
  surf_fish: { file: 'props/boards/surf_fish.glb', kind: 'surf', name: 'fish', deck: 0.14, hull: 0.052, len: 1.65, paddle: 1.1, carve: 1.05 },
};
export const SKATES = Object.keys(BOARDS).filter(t => BOARDS[t].kind === 'skate');   // (laid out along the skatepark's edge)
const GRAV = 9.8;
// the ollie clip's tuck (0.8 s: knees up from 0.3 to 0.75 s): the board comes up under the feet by this
const TUCK = t => (t > 0.24 && t < 0.6 ? Math.sin(Math.PI * (t - 0.24) / 0.36) * 0.26 : 0);
const angDiff = (a, b) => { let d = a - b; while (d > Math.PI) d -= 2 * Math.PI; while (d < -Math.PI) d += 2 * Math.PI; return d; };

export class Boards {
  constructor(G) {
    this.G = G; this.items = []; this.src = new Map(); this.mode = null; this.cur = null; this.placed = new Set();
    this._q = new THREE.Quaternion(); this._e = new THREE.Euler(0, 0, 0, 'YXZ'); this._v = new THREE.Vector3(); this._hp = new THREE.Vector3();
    this.score = 0; this.combo = null;
  }
  // ---------------------------------------------------------------- where the boards are
  // the skateboards on the skatepark's rack; the surfboards on the beach by each surf spot
  placeItems() {
    const G = this.G, P = G.skatepark;
    if (P?.built && !this.placed.has('park')) {
      this.placed.add('park');
      SKATES.forEach((t, i) => {
        const [x, z] = P.world(-3.2 + i * 1.6, P.P.D / 2 - 1.6);
        this.items.push({ id: 'b-' + t, type: t, x, z, y: P.y, h: Math.PI / 2, home: { x, z, y: P.y, h: Math.PI / 2 }, upright: false });
      });
    }
    const W = G.surf;
    for (const S of W?.spots || []) {
      if (this.placed.has(S.id)) continue;
      this.placed.add(S.id);
      ['surf_short', 'surf_long', 'surf_fish'].forEach((t, i) => {
        // stuck in the sand 14 m up the beach from the water, a couple of metres apart
        const x = S.ox - S.nx * 14 + S.tx * (i - 1) * 2.2, z = S.oz - S.nz * 14 + S.tz * (i - 1) * 2.2, y = G.tiles.terrain(x, z) ?? S.sea;
        const h = Math.atan2(S.tz, S.tx);
        this.items.push({ id: `s-${S.id}-${t}`, type: t, x, z, y, h, home: { x, z, y, h }, upright: true });
      });
    }
  }
  load(type) {
    if (!this.src.has(type)) {
      this.src.set(type, null);
      new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).load(BOARDS[type].file, g => { g.scene.traverse(n => { if (n.isMesh) { n.castShadow = true; n.receiveShadow = true; } }); this.src.set(type, g.scene); }, undefined, e => console.warn('board', type, e));
    }
    return this.src.get(type);
  }
  // the item's model in the world (made the first time it's near)
  objOf(it) {
    if (it.obj) return it.obj;
    const src = this.load(it.type); if (!src) return null;
    it.obj = src.clone(true); it.obj.rotation.order = 'YXZ'; this.G.scene.add(it.obj); return it.obj;
  }
  nearItem(me, r = 1.8) {
    let best = null, bd = r;
    for (const it of this.items) { if (it === this.cur) continue; const d = Math.hypot(it.x - me.x, it.z - me.z); if (d < bd && Math.abs((it.y ?? me.y) - me.y) < 2) { bd = d; best = it; } }
    return best;
  }
  // ---------------------------------------------------------------- the use button
  prompt() {
    const G = this.G, me = G.brothers.me; if (me.vehicle) return null;
    const m = this.mode, B = m && BOARDS[this.cur.type];
    if (m === 'skate') return { text: 'Step off' };
    if (m === 'carry') return B.kind === 'skate' ? { text: 'Ride' } : this.inSea(me.x, me.z, me.y) ? null : { text: 'Put down' };
    if (m) return null;
    const it = this.nearItem(me); if (!it) return null;
    return { text: BOARDS[it.type].kind === 'skate' ? 'Take skateboard' : 'Take surfboard' };
  }
  use() {
    const G = this.G, me = G.brothers.me; if (me.vehicle) return false;
    const m = this.mode;
    if (m === 'skate') { this.stepOff(); return true; }
    if (m === 'carry') {
      if (BOARDS[this.cur.type].kind === 'skate') { this.startSkate(); return true; }
      if (!this.inSea(me.x, me.z, me.y)) { this.putDown(); return true; }
      return false;
    }
    if (m) return true;   // (in the sea: nothing else to do with it)
    const it = this.nearItem(me); if (!it) return false;
    this.cur = it; it.upright = false;
    if (BOARDS[it.type].kind === 'skate') this.startSkate(); else { this.mode = 'carry'; G.hud?.toast?.(`The ${BOARDS[it.type].name}: walk into the sea to paddle out`, 3); }
    return true;
  }
  // in charge of Cal (player.js hands over walking): riding, paddling, surfing, a wipeout
  get riding() { return this.mode && this.mode !== 'carry'; }
  inSea(x, z, y) { const lvl = this.G.tiles.waterLevel?.(x, z), g = this.G.tiles.terrain(x, z); return lvl != null && g != null && lvl - g > 0.75; }
  putDown() {
    const me = this.G.brothers.me, it = this.cur; if (!it) return;
    it.x = me.x + Math.cos(me.heading) * 0.6; it.z = me.z + Math.sin(me.heading) * 0.6; it.y = this.G.tiles.ground(it.x, it.z, me.y + 0.5) ?? me.y; it.h = me.heading + Math.PI / 2;
    it.upright = BOARDS[it.type].kind === 'surf'; it.pitch = 0; it.roll = 0;
    this.cur = null; this.mode = null; this.release();
  }
  // a board you've walked away from goes back where it lives (once you're well away from it)
  tidy() {
    const me = this.G.brothers.me;
    for (const it of this.items) {
      if (it === this.cur || !it.home) continue;
      const away = Math.hypot(it.x - it.home.x, it.z - it.home.z);
      if (away > 2 && Math.hypot(me.x - it.x, me.z - it.z) > 160 && Math.hypot(me.x - it.home.x, me.z - it.home.z) > 160) { Object.assign(it, { x: it.home.x, z: it.home.z, y: it.home.y, h: it.home.h, upright: BOARDS[it.type].kind === 'surf', pitch: 0, roll: 0, vx: 0, vz: 0, drift: false }); }
    }
  }
  // Cal's clip while on a board (riggedPeople.js plays a.act; 'board' owns it)
  clip(name, o = {}) {
    const a = this.G.brothers.actor[0];
    if (a.act?.owner === 'board' && a.act.clip === name && !o.restart) { if (o.scale != null) a.act.scale = o.scale; return; }
    a.act = { clip: name, owner: 'board', id: 'board' + (this._aid = (this._aid || 0) + 1), scale: o.scale ?? 1, fade: o.fade ?? 0.22, start: o.start || 0 };
  }
  release() {
    const a = this.G.brothers.actor[0];
    if (a.act?.owner === 'board') a.act = null;
    a.bank = 0; a.tiltX = 0; a.boardY = 0;
  }
  // ---------------------------------------------------------------- skateboarding
  startSkate() {
    const me = this.G.brothers.me, it = this.cur;
    this.mode = 'skate';
    const h = this.G.brothers.vel && Math.hypot(this.G.brothers.vel.x, this.G.brothers.vel.z) > 0.5 ? Math.atan2(this.G.brothers.vel.z, this.G.brothers.vel.x) : me.heading;
    this.k = { x: me.x, z: me.z, y: me.y, h, v: Math.min(3, Math.hypot(this.G.brothers.vel?.x || 0, this.G.brothers.vel?.z || 0)), vy: 0, air: false, airT: 0, grind: null, trick: null, flip: 0, shove: 0, spin: 0, fakie: false, pitch: 0, roll: 0, pushT: 0, lastLand: 0 };
    it.upright = false;
    if (!this._toldSkate) { this._toldSkate = true; this.G.hud?.toast?.('Skate: stick to push and steer, Jump to ollie, Crouch in the air for a kickflip, Hit for a shove-it', 5); }
  }
  stepOff() {
    const me = this.G.brothers.me, k = this.k;
    me.x = k.x; me.z = k.z; me.y = k.y; this.G.brothers.vel.x = Math.cos(k.h) * k.v * 0.5; this.G.brothers.vel.z = Math.sin(k.h) * k.v * 0.5;
    me.heading = k.h; this.mode = 'carry'; this.release();
  }
  groundAt(x, z, y) { const g = this.G.tiles.ground(x, z, y + 0.4); return g; }
  skate(dt, input) {
    const G = this.G, B = G.brothers, me = B.me, a = B.actor[0], k = this.k, P = G.skatepark, it = this.cur, D = BOARDS[it.type];
    const ax = input.axis(), stick = Math.min(1, Math.hypot(ax.x, ax.y));
    // the stick, as a direction in the world (camera-relative, as walking)
    const fx0 = -Math.cos(B.cam.yaw), fz0 = -Math.sin(B.cam.yaw), wx = (-ax.y) * fx0 + ax.x * -fz0, wz = (-ax.y) * fz0 + ax.x * fx0;
    const want = stick > 0.25 ? Math.atan2(wz, wx) : null, off = want != null ? angDiff(want, k.h) : 0;
    const run = input.held.has('run') || input.padRun;
    let turn = 0;
    if (k.grind) return this.grindStep(dt, input, D);
    if (!k.air) {
      // steer: the board turns towards the stick (slower the faster it's going); push when the stick's ahead, brake when
      // it's pulled back
      if (want != null && Math.abs(off) < 2.2) { const rate = 2.4 / (1 + k.v * 0.12); turn = Math.max(-rate * dt, Math.min(rate * dt, off)); k.h += turn; }
      const pushing = want != null && Math.abs(off) < 1.1 && stick > 0.45 && k.v < (run ? D.top + 1.6 : D.top) && this.slopeAt(k) > -0.12;
      const braking = want != null && Math.abs(off) > 2.3 && stick > 0.4;
      if (pushing) { k.pushT += dt; k.v += (run ? 2.9 : 2.1) * dt * (0.55 + 0.45 * Math.max(0, Math.sin(k.pushT * Math.PI / 0.583 * 0.5) ** 2)); }
      else k.pushT = 0;
      if (braking) k.v = Math.max(0, k.v - 3.6 * dt);
      // the slope under the board: downhill gathers speed, up a transition it slows (then rolls back down, fakie)
      const sl = this.slopeAt(k); k.lastSl = sl;
      k.v += -GRAV * sl / Math.sqrt(1 + sl * sl) * dt;
      k.v -= (0.18 + 0.006 * k.v * k.v) * dt * Math.sign(k.v);
      if (k.v < 0) { k.h += Math.PI; k.v = -k.v; k.fakie = !k.fakie; }
      // Jump: an ollie (off the slope's angle on a ramp)
      if ((input.consume('jump') | input.consume('brake'))) this.ollie(k, sl);
      k.pushing = pushing; k.braking = braking;
    } else {
      // in the air: a little steering; Crouch a kickflip, Hit a shove-it
      if (want != null) k.h += Math.max(-1.1 * dt, Math.min(1.1 * dt, off * 0.5));
      if (k.airT > 0.12 && !k.trick && input.consume('crouch')) { k.trick = { kind: 'Kickflip', t: 0, dur: 0.36, pts: 150 }; }
      else if (k.airT > 0.12 && !k.trick && input.consume('hit')) { k.trick = { kind: 'Shove-it', t: 0, dur: 0.36, pts: 120 }; }
      (input.consume('jump') | input.consume('brake'));
    }
    // move
    const ch = k.air ? 1 : 1 / Math.sqrt(1 + (k.lastSl || 0) ** 2), vx = Math.cos(k.h) * k.v * ch, vz = Math.sin(k.h) * k.v * ch;   // (up a steep transition, most of the speed is upward)
    let nx = k.x + vx * dt, nz = k.z + vz * dt;
    if (!k.air) {
      const gy = this.groundAt(nx, nz, k.y);
      const rise = gy != null ? gy - k.y : 0, step = Math.max(1e-3, k.v * ch * dt);
      const cb = Math.cos(k.h), sb = Math.sin(k.h), back = gy != null && rise / step > 2.2 ? this.groundAt(k.x - cb * 0.4, k.z - sb * 0.4, k.y) : null;
      if (gy != null && rise / step > 2.2 && back != null && k.y - back > 0.25) {   // (already climbing: a transition, not a wall)
        // (v1.1.4) up a transition into its vertical: fast enough to clear the coping, straight up off it into a vert
        // air, turning round to come back in; too slow, a stall at the top and back down it fakie
        let top = gy; const c = Math.cos(k.h), s = Math.sin(k.h);
        for (let d = 0.1; d <= 0.61; d += 0.1) { const g2 = this.groundAt(k.x + c * d, k.z + s * d, top + 1.2); if (g2 != null && g2 > top && g2 - top < 1.5) top = g2; }
        const need = 2 * GRAV * Math.max(0, top - k.y);
        if (k.v * k.v > need + 4) {
          k.air = true; k.airT = 0; k.y = top - 0.05; k.vy = Math.sqrt(k.v * k.v - need); k.v = 0.25; k.vert = true; k.spinLeft = Math.PI; k.trick = null;
          this.clip('board_tuck', { fade: 0.2 });
        } else { k.h += Math.PI; k.fakie = !k.fakie; k.v = Math.max(0.4, k.v * 0.3); }
        nx = k.x; nz = k.z;
      } else if (gy != null && rise > Math.max(0.25, step * 3.2)) {
        // a wall: the ground ahead rises more than the board can roll up in a step
        if (k.v > 4.2) return this.bail('wall');
        k.v = 0; nx = k.x; nz = k.z;
      } else if (gy == null || gy < k.y - 0.3) {
        // off an edge: the ground falls away under it (a ledge, the stairs, the top of a bank)
        // (off the top of a kicker or a bank: launched at its angle)
        const sl = Math.max(0, k.lastSl || 0), c = 1 / Math.sqrt(1 + sl * sl);
        k.air = true; k.airT = 0; k.vy = k.v * sl * c; k.v *= c; k.vert = false; k.spinLeft = 0;
      } else {
        // over the lip of something steep: up in the air (straight up off a transition, turning to come back in)
        const sl0 = this.slopeAt(k), ny = gy;
        const ahead = this.groundAt(nx + Math.cos(k.h) * 0.45, nz + Math.sin(k.h) * 0.45, ny);
        if (sl0 > 1.0 && k.v > 2.2 && ahead != null && ahead - ny < (sl0 * 0.45) * 0.35) {
          const ang = Math.atan(sl0); k.air = true; k.airT = 0; k.vy = k.v * Math.sin(ang); k.v = k.v * Math.cos(ang) * 0.15; k.vert = true; k.spinLeft = Math.PI;
          this.clip('board_tuck', { fade: 0.2 });
        }
        k.y = ny;
      }
    }
    k.x = nx; k.z = nz;
    if (k.air) {
      k.airT += dt; k.vy -= GRAV * dt; k.y += k.vy * dt;
      // a vert air turns round to come back down into the ramp
      if (k.vert && k.spinLeft > 0) { const step = Math.min(k.spinLeft, dt * Math.PI / Math.max(0.35, (2 * Math.max(0.1, k.vy + GRAV * k.airT)) / GRAV)); k.h += step; k.spinLeft -= step; }
      if (k.trick) { k.trick.t += dt; }
      // a grind: coming down on a bar, the ledge or the coping, lined up with it
      if (k.vy < 0.5 && P?.built) {
        const gn = P.grindNear(k.x, k.z, k.y, 0.42, 0.45);
        if (gn && Math.abs(Math.cos(angDiff(Math.atan2(gn.l.uz, gn.l.ux), k.h))) > 0.55) return this.startGrind(gn);
      }
      const gy = this.groundAt(k.x, k.z, k.y);
      if (gy != null && k.y <= gy) this.land(gy);
      if (k.y < (gy ?? k.y) - 3 || k.airT > 6) this.land(gy ?? k.y);
      if (this.mode !== 'skate') return;
    }
    this.k.turn = turn / Math.max(dt, 1e-3);
    this.pose(dt, D);
  }
  slopeAt(k) {
    const c = Math.cos(k.h), s = Math.sin(k.h), y = k.y;
    const f = this.groundAt(k.x + c * 0.35, k.z + s * 0.35, y), b = this.groundAt(k.x - c * 0.35, k.z - s * 0.35, y);
    if (f == null || b == null || Math.abs(f - y) > 0.8 || Math.abs(b - y) > 0.8) return 0;
    return (f - b) / 0.7;
  }
  ollie(k, sl) {
    k.air = true; k.airT = 0; k.vy = 4.1 + Math.max(0, sl) * k.v * 0.3; k.vert = false; k.trick = null; k.spinLeft = 0;
    this.clip('board_ollie', { restart: true, fade: 0.08 });
  }
  land(gy) {
    const k = this.k, G = this.G;
    // came down on its side, a trick not round, or from too high: a bail
    const tr = k.trick, unfinished = tr && tr.t < tr.dur * 0.72;
    if (unfinished || k.vy < -10.5) return this.bail(unfinished ? 'trick' : 'drop');
    // on a ramp, the drop turns into speed down it
    const sl = (() => { k.y = gy; return this.slopeAt(k); })();
    if (Math.abs(sl) > 0.5) k.v = Math.max(k.v, Math.abs(k.vy) * Math.min(1, Math.abs(sl) / Math.sqrt(1 + sl * sl)) * 0.92);
    k.air = false; k.vy = 0; k.y = gy; k.vert = false; k.lastLand = G.time;
    let pts = 0, name = '';
    if (tr) { pts += tr.pts; name = tr.kind; }
    if (k.airT > 0.9) { pts += Math.round(k.airT * 60); name = name ? name + ' + air' : (k.spinLeft === 0 && k.airT > 0.6 ? 'Air' : ''); }
    if (pts && name) this.award(name, pts);
    k.trick = null; k.flip = 0; k.shove = 0;
    this.clip('board_ride', { fade: 0.3 });
  }
  award(name, pts) { this.score += pts; this.G.hud?.toast?.(`${name}  +${pts}   (${this.score})`, 1.6); }
  startGrind(gn) {
    const k = this.k, l = gn.l, dir = Math.cos(angDiff(Math.atan2(l.uz, l.ux), k.h)) >= 0 ? 1 : -1;
    k.grind = { l, t: gn.t, dir, time: 0 }; k.air = false; k.vy = 0; k.trick = null; k.h = Math.atan2(l.uz * dir, l.ux * dir);
    k.v = Math.max(2.2, k.v);
    this.clip('board_tuck', { fade: 0.12 });
  }
  grindStep(dt, input, D) {
    const k = this.k, g = k.grind, l = g.l, G = this.G, P = G.skatepark;
    g.time += dt; k.v = Math.max(1.4, k.v - 0.9 * dt);
    g.t += g.dir * k.v * dt / l.len;
    k.x = l.x0 + l.dx * g.t; k.z = l.z0 + l.dz * g.t; k.y = P.y + l.y0 + (l.y1 - l.y0) * g.t;
    if (Math.random() < dt * 30) G.breakables?.debris.spark(2, k.x, k.y + 0.02, k.z, -Math.cos(k.h) * 1.2, 0.8, -Math.sin(k.h) * 1.2, 1.2);
    const jump = (input.consume('jump') | input.consume('brake'));
    if (g.t <= 0 || g.t >= 1 || jump) {
      k.grind = null; k.air = true; k.airT = 0.2; k.vy = jump ? 3.6 : 0.5; k.trick = null;
      this.award(l.kind === 'rail' ? '50-50 grind' : l.kind === 'funbox' ? 'Ledge grind' : 'Coping grind', Math.round(60 + g.time * 80));
      if (jump) this.clip('board_ollie', { restart: true, fade: 0.08 });
    }
    this.pose(dt, D);
  }
  bail(why) {
    const G = this.G, B = G.brothers, me = B.me, k = this.k, it = this.cur;
    me.x = k.x; me.z = k.z; me.y = Math.max(k.y, this.groundAt(k.x, k.z, k.y) ?? k.y); me.heading = k.h;
    // the board carries on without him
    Object.assign(it, { x: k.x, z: k.z, y: me.y, h: k.h + Math.PI / 2, vx: Math.cos(k.h) * k.v * 0.8, vz: Math.sin(k.h) * k.v * 0.8, rolling: true, upright: false, pitch: 0, roll: Math.random() < 0.4 ? Math.PI : 0 });
    this.cur = null; this.mode = null; this.release();
    const fx = Math.cos(k.h), fz = Math.sin(k.h);
    if (G.wanted?.knock) G.wanted.knock(0.6 + Math.random() * 0.5, me.x - fx, me.z - fz, why === 'wall' || k.v > 6 ? 'heavy' : 'trip', Math.min(1.2, 0.5 + k.v * 0.08));
    else G.falls?.start(why === 'wall' || k.v > 6 ? 'heavy' : 'trip', me.x - fx, me.z - fz, { power: Math.min(1.2, 0.5 + k.v * 0.08) });
    G.audio?.play?.('punch', me.x, me.y, me.z, 0.5);
    this.combo = null;
  }
  // Cal and the board, this frame
  pose(dt, D) {
    const G = this.G, B = G.brothers, me = B.me, a = B.actor[0], k = this.k;
    const lift = k.air && !k.vert ? TUCK(k.airT) : 0;
    // his clip
    if (!k.air && !k.grind && G.time - k.lastLand > 0.25) {
      if (k.pushing) this.clip('board_push', { scale: Math.max(0.8, Math.min(1.5, 0.7 + k.v * 0.12)) });
      else if (k.v > D.top * 0.92 || k.braking) this.clip('board_tuck');
      else this.clip('board_ride');
    } else if (k.air && !k.vert && k.airT > 0.75 && a.act?.clip === 'board_ollie') this.clip('board_tuck', { fade: 0.3 });
    // the board's angle: pitched with the ground (or the line), rolled into the turn
    const sl = k.air ? (k.vy / Math.max(2, k.v + 2)) * 0.25 : k.grind ? 0 : this.slopeAt(k);
    const pitch = Math.atan(sl), rollT = k.air || k.grind ? 0 : Math.max(-0.28, Math.min(0.28, (k.turn || 0) * k.v * 0.05));
    k.pitch += (pitch - k.pitch) * Math.min(1, dt * 14); k.roll += (rollT - k.roll) * Math.min(1, dt * 8);
    if (k.trick) { const f = Math.min(1, k.trick.t / k.trick.dur); if (k.trick.kind === 'Kickflip') k.flip = f * Math.PI * 2; else k.shove = f * Math.PI; }
    const it = this.cur; it.x = k.x; it.z = k.z; it.y = k.y + lift; it.h = k.h + k.shove; it.pitch = k.pitch; it.roll = k.roll + k.flip; it.upright = false;
    // Cal: side on to the way he's going, on the deck, tilted with it
    me.x = k.x; me.z = k.z; me.y = k.y; me.heading = k.h;
    a.x = k.x; a.z = k.z; a.y = k.y + (k.grind ? 0.02 : 0) + D.deck * Math.cos(k.pitch); a.heading = k.h + (k.fakie ? -Math.PI / 2 : Math.PI / 2);
    a.bank = (k.fakie ? -1 : 1) * k.pitch * 0.9; a.tiltX = (k.fakie ? -1 : 1) * k.roll * 0.7;
    a.speed = 0; a.speedNow = 0; a.gaitSpeed = 0; a.running = false; a.t += dt;
    B.speedNow = k.v;
    // the camera: behind the board, a little further back the faster it goes
    B.followCam(dt, k.x, k.y + 1.45, k.z, 4.6 + Math.min(1.6, k.v * 0.15), k.v > 0.6 ? k.h : null, 1.8, 0.3);
  }
  // ---------------------------------------------------------------- surfing
  startPaddle() {
    const me = this.G.brothers.me;
    this.mode = 'paddle';
    this.p = { x: me.x, z: me.z, h: me.heading, v: 0, vx: 0, vz: 0, t: 0, ride: null, wipe: null, pitch: 0, roll: 0, y: me.y, caught: 0 };
    if (!this._toldSurf) { this._toldSurf = true; this.G.hud?.toast?.('Paddle out with the stick (Run paddles harder). Paddle towards the beach as a wave comes, then Jump to pop up', 6); }
  }
  surf(dt, input) {
    const G = this.G, B = G.brothers, me = B.me, a = B.actor[0], p = this.p, it = this.cur, D = BOARDS[it.type], W = G.surf;
    const ax = input.axis(), stick = Math.min(1, Math.hypot(ax.x, ax.y));
    const fx0 = -Math.cos(B.cam.yaw), fz0 = -Math.sin(B.cam.yaw), wx = (-ax.y) * fx0 + ax.x * -fz0, wz = (-ax.y) * fz0 + ax.x * fx0;
    const want = stick > 0.25 ? Math.atan2(wz, wx) : null, off = want != null ? angDiff(want, p.h) : 0;
    const run = input.held.has('run') || input.padRun;
    const sea = W?.heightAt(p.x, p.z) ?? G.tiles.waterLevel?.(p.x, p.z) ?? (G.island?.seaY ?? 12);
    const S = W?.cur, wv = W?.waveAt(p.x, p.z);
    // the surface's slope where you are (towards the shore is downhill on a face)
    const e = 0.6, hx = (W?.heightAt(p.x + e, p.z) ?? sea) - (W?.heightAt(p.x - e, p.z) ?? sea), hz = (W?.heightAt(p.x, p.z + e) ?? sea) - (W?.heightAt(p.x, p.z - e) ?? sea);
    const gx = hx / (2 * e), gz = hz / (2 * e);
    p.t += dt;
    const ground = G.tiles.terrain(p.x, p.z), depth = sea - (ground ?? -99);
    if (this.mode === 'paddle') {
      // paddling: the board turns to the stick; strokes push it along
      if (want != null) p.h += Math.max(-1.7 * dt, Math.min(1.7 * dt, off));
      const thrust = want != null && Math.abs(off) < 1.3 ? stick * (run ? 1.45 : 1.0) * 1.05 * D.paddle : 0;
      p.v += (thrust * 1.9 - p.v) * Math.min(1, dt * (thrust ? 0.9 : 0.6));
      let vx = Math.cos(p.h) * p.v, vz = Math.sin(p.h) * p.v;
      // a wave lifting you: it carries you towards the shore; facing the shore and moving, it picks you up
      if (wv && S) {
        const shoreward = -(Math.cos(p.h) * S.nx + Math.sin(p.h) * S.nz);
        const onFace = wv.x < 0.5 && wv.x > -4 && wv.h > 0.35;
        if (onFace) { vx -= S.nx * wv.w.c * 0.35; vz -= S.nz * wv.w.c * 0.35; }
        if (onFace && shoreward > 0.55 && p.v > 1.1 && !wv.broken) {
          p.caught += dt;
          if (p.caught > 0.05 && !this._told) { this._told = true; G.hud?.toast?.('Jump to pop up!', 1.4); }
          if ((input.consume('jump') | input.consume('brake')) || p.caught > 1.6) return this.popUp(wv, S);
        } else { p.caught = 0; this._told = false; }
        // whitewater rolling over you: it shoves you in, and can turn you round
        if (wv.broken && wv.x < 1.2 && wv.x > -2) { vx -= S.nx * wv.w.c * 0.8; vz -= S.nz * wv.w.c * 0.8; p.v *= 1 - dt * 0.8; }
      }
      (input.consume('jump') | input.consume('brake'));
      p.x += vx * dt; p.z += vz * dt;
      this.clip('board_paddle', { scale: thrust ? 0.7 + thrust * 0.45 : 0.25 });
      // to the shallows: stand up and walk out with it under your arm
      if (depth < 0.6) return this.walkOut();
      p.y = sea; p.pitch = Math.atan(-(gx * Math.cos(p.h) + gz * Math.sin(p.h)) * 0.8 * -1); p.roll = 0;
      this.surfPose(dt, D, 'prone', sea);
      return;
    }
    if (this.mode === 'popup') {
      p.pop -= dt;
      this.rideStep(dt, D, null, 0, gx, gz, sea, S, wv, false);
      if (p.pop <= 0) { this.mode = 'surf'; this.clip('board_ride', { fade: 0.3 }); }
      if (this.mode === 'popup') this.surfPose(dt, D, 'stand', sea);
      return;
    }
    if (this.mode === 'surf') {
      (input.consume('jump') | input.consume('brake'));
      this.rideStep(dt, D, want, off, gx, gz, sea, S, wv, true);
      if (this.mode === 'surf') this.surfPose(dt, D, 'stand', sea);
      return;
    }
    if (this.mode === 'wipe') return this.wipeStep(dt, input, D, sea);
    if (this.mode === 'swim') return this.swimStep(dt, input, D, sea);
  }
  popUp(wv, S) {
    const p = this.p;
    this.mode = 'popup'; p.pop = 0.55; p.offFace = 0; p.rideT = 0;
    p.vx = Math.cos(p.h) * p.v - S.nx * wv.w.c * 0.6; p.vz = Math.sin(p.h) * p.v - S.nz * wv.w.c * 0.6;
    this.clip('board_ride', { fade: 0.45 });
    this.G.audio?.play?.('water', p.x, p.y, p.z, 0.6);
  }
  // riding: the surface's slope pulls you down the face, the water drags; you carve with the stick
  rideStep(dt, D, want, off, gx, gz, sea, S, wv, control) {
    const G = this.G, p = this.p;
    const sp = Math.hypot(p.vx, p.vz);
    let carve = 0;
    if (control && want != null && sp > 0.5) {
      // carve: the board turns toward the stick, the speed turns with it (a hard carve at speed scrubs some off)
      const rate = (2.0 * D.carve) / (1 + sp * 0.06);
      carve = Math.max(-rate * dt, Math.min(rate * dt, off));
      p.h += carve;
      const c = Math.cos(carve), s = Math.sin(carve), vx = p.vx * c - p.vz * s, vz = p.vx * s + p.vz * c;
      p.vx = vx; p.vz = vz;
      const hard = Math.abs(carve) / dt;
      p.vx *= 1 - hard * 0.03 * dt * sp * 0.2; p.vz *= 1 - hard * 0.03 * dt * sp * 0.2;
      if (hard > 1.8 * D.carve && sp > 7.5 && Math.random() < dt * 2.5) return this.wipeout('carve');
    } else if (sp > 0.4) {
      // the board points along its way through the water
      p.h = lerpAngle(p.h, Math.atan2(p.vz, p.vx), Math.min(1, dt * 3));
    }
    // gravity down the face (the slope: the gradient of the surface)
    p.vx -= GRAV * gx * 0.85 * dt; p.vz -= GRAV * gz * 0.85 * dt;
    // the wave carries you with it while you're on it; the water drags
    // (on the face, the wave holds you there: your speed towards the shore settles on the wave's own, a little more
    // pointing down the face, a little less up it; along the crest you keep what you carve and trim for)
    if (wv && S && wv.x < 1.2 && wv.x > -6.5 && !(wv.broken && this.mode === 'paddle')) {
      const k = 0.6 + 0.4 * Math.min(1, wv.h / Math.max(0.5, wv.w.H)), hx = Math.cos(p.h), hz = Math.sin(p.h);
      const shore = -(hx * S.nx + hz * S.nz), cross = hx * S.tx + hz * S.tz;
      const vs = -(p.vx * S.nx + p.vz * S.nz), vu = p.vx * S.tx + p.vz * S.tz;
      // where you want to be on it: high on the face (just in front of the crest), lower when you point at the beach
      const want = wv.w.c * (1 + shore * 0.22) - Math.max(0, Math.min(3, (-wv.x - 1.6) * 1.2)) + (wv.x > -0.3 ? 0.9 : 0);
      const vs2 = vs + (want - vs) * Math.min(1, dt * 2.4 * k);
      // trim: riding across the face, the drop keeps feeding you speed along the crest
      const vu2 = vu + Math.sign(cross || 1) * Math.abs(cross) * GRAV * 0.32 * k * dt * (Math.abs(vu) < 9 ? 1 : 0);
      p.vx = -S.nx * vs2 + S.tx * vu2; p.vz = -S.nz * vs2 + S.tz * vu2;
      p.onFace = (p.onFace || 0) + dt; p.offFace = 0;
    } else p.offFace = (p.offFace || 0) + dt;
    const drag = 0.12 + 0.012 * sp;
    p.vx -= p.vx * drag * dt; p.vz -= p.vz * drag * dt;
    // the fin keeps it going the way it points: sideways slip is damped
    const fx = Math.cos(p.h), fz = Math.sin(p.h), along = p.vx * fx + p.vz * fz, side = -p.vx * fz + p.vz * fx;
    const side2 = side * (1 - Math.min(1, dt * 4));
    p.vx = fx * along - fz * side2; p.vz = fz * along + fx * side2;
    if (along < -0.5 && this.mode === 'surf') { p.h += Math.PI; }
    p.x += p.vx * dt; p.z += p.vz * dt; p.y = sea;
    p.carve = carve / Math.max(dt, 1e-3);
    if (this.mode !== 'surf' && this.mode !== 'popup') return;
    // the lip coming down on you, the nose buried straight down a steep face, the wave gone past
    if (wv && wv.broken && wv.x > -1.6 && wv.x < 1.8) return this.wipeout('lip');
    const steep = Math.hypot(gx, gz), down = S ? -(fx * S.nx + fz * S.nz) : 0;
    if (steep > 0.85 && down > 0.93 && Math.hypot(p.vx, p.vz) > 6.5 && Math.random() < dt * 3) return this.wipeout('pearl');
    const depth = sea - (G.tiles.terrain(p.x, p.z) ?? -99);
    if (depth < 0.55) return this.walkOut();
    if (((!wv || wv.x > 4 || wv.h < 0.12) && Math.hypot(p.vx, p.vz) < 2.2) || p.offFace > 1.6) { this.mode = 'paddle'; p.v = Math.hypot(p.vx, p.vz) * 0.5; this.clip('board_paddle', { fade: 0.5 }); this.award('Ride', Math.round(p.rideT * 25)); p.rideT = 0; p.offFace = 0; }
    p.rideT = (p.rideT || 0) + dt;
  }
  wipeout(why) {
    const G = this.G, p = this.p, it = this.cur;
    this.mode = 'wipe'; p.wipe = { t: 0, why };
    // the board's thrown clear on its leash; Cal goes under
    it.vx = p.vx * 0.6 + (Math.random() - 0.5) * 3; it.vz = p.vz * 0.6 + (Math.random() - 0.5) * 3; it.spinV = (Math.random() - 0.5) * 8; it.drift = true;
    p.bx = p.x; p.bz = p.z;
    this.clip(why === 'lip' ? 'knock_down' : 'falling_down', { restart: true, fade: 0.1 });
    G.breakables?.debris.burst('drop', 30, p.x, p.y + 0.4, p.z, p.vx * 0.3, 3, p.vz * 0.3, 1.6);
    G.audio?.play?.('water', p.x, p.y, p.z, 0.9);
    G.hud?.toast?.({ lip: 'Caught by the lip!', pearl: 'Nose-dived!', carve: 'Caught an edge!' }[why] || 'Wiped out!', 1.6);
    p.rideT = 0;
  }
  wipeStep(dt, input, D, sea) {
    const G = this.G, B = G.brothers, a = B.actor[0], p = this.p, it = this.cur, W = G.surf, S = W?.cur;
    p.wipe.t += dt; (input.consume('jump') | input.consume('brake'));
    // tumbled in the whitewater: dragged towards the shore, under
    const wv = W?.waveAt(p.x, p.z), push = wv && wv.x < 2 && wv.x > -3 ? wv.w.c * 0.7 : 0;
    p.vx += ((S ? -S.nx * push : 0) - p.vx) * dt * 1.5; p.vz += ((S ? -S.nz * push : 0) - p.vz) * dt * 1.5;
    p.x += p.vx * dt; p.z += p.vz * dt;
    this.drift(dt, sea);
    const under = Math.min(1, p.wipe.t / 0.4) * (p.wipe.t < 1.4 ? 1 : Math.max(0, 1 - (p.wipe.t - 1.4) / 0.4));
    a.x = p.x; a.z = p.z; a.y = sea - 0.45 - under * 0.9; a.bank = 0; a.tiltX = 0;
    if (p.wipe.t > 1.8) { this.mode = 'swim'; this.clip('swim', { fade: 0.35 }); B.me.swimming = true; }
    B.me.x = p.x; B.me.z = p.z; B.me.y = a.y;
    B.followCam(dt, p.x, sea + 1.2, p.z, 5.5, null, 1, 0.35);
  }
  // back to the board: swim to it (it drifts on the leash, never more than three metres off) and climb on
  swimStep(dt, input, D, sea) {
    const G = this.G, B = G.brothers, a = B.actor[0], me = B.me, p = this.p, it = this.cur;
    (input.consume('jump') | input.consume('brake'));
    const dx = it.x - p.x, dz = it.z - p.z, d = Math.hypot(dx, dz);
    if (d > 0.7) { const v = Math.min(1.6, d * 1.5); p.x += dx / d * v * dt; p.z += dz / d * v * dt; a.heading = Math.atan2(dz, dx); }
    this.drift(dt, sea);
    a.x = p.x; a.z = p.z; a.y = sea - 0.45; a.speed = 1.2; a.speedNow = 1.2; a.bank = 0; a.tiltX = 0; a.pose = 'swim';
    me.x = p.x; me.z = p.z; me.y = a.y; me.swimming = true;
    if (d <= 0.7) {
      p.climb = (p.climb || 0) + dt;
      if (p.climb > 0.35) {
        p.climb = 0; this.mode = 'paddle'; p.x = it.x; p.z = it.z; p.h = it.h - Math.PI / 2; p.v = 0; it.drift = false;
        this.clip('board_paddle', { fade: 0.45 }); me.swimming = false;
      }
    }
    B.followCam(dt, p.x, sea + 1.2, p.z, 5.2, null, 1, 0.35);
  }
  // the board loose on the water (after a wipeout): it rides the surface, drifts, kept close by the leash
  drift(dt, sea) {
    const it = this.cur, p = this.p, W = this.G.surf;
    it.vx = (it.vx || 0) * (1 - dt * 0.9); it.vz = (it.vz || 0) * (1 - dt * 0.9);
    it.x += it.vx * dt; it.z += it.vz * dt;
    const dx = it.x - p.x, dz = it.z - p.z, d = Math.hypot(dx, dz);
    if (d > 3) { it.x = p.x + dx / d * 3; it.z = p.z + dz / d * 3; }
    it.h += (it.spinV || 0) * dt; it.spinV = (it.spinV || 0) * (1 - dt * 1.5);
    const D = BOARDS[it.type];
    it.y = (W?.heightAt(it.x, it.z) ?? sea) - D.hull + 0.04; it.pitch = 0; it.roll = 0; it.upright = false;
  }
  walkOut() {
    const B = this.G.brothers, me = B.me, p = this.p;
    me.x = p.x; me.z = p.z; me.y = this.G.tiles.ground(p.x, p.z, p.y) ?? p.y; me.heading = p.h; me.swimming = false;
    this.mode = 'carry'; this.release();
    if (p.rideT > 2) this.award('Ride', Math.round(p.rideT * 25));
  }
  // Cal and the surfboard: lying on it paddling, or stood on it riding
  surfPose(dt, D, how, sea) {
    const G = this.G, B = G.brothers, me = B.me, a = B.actor[0], p = this.p, it = this.cur;
    const W = G.surf, e = D.len * 0.4, c = Math.cos(p.h), s = Math.sin(p.h);
    const hf = W?.heightAt(p.x + c * e, p.z + s * e) ?? sea, hb = W?.heightAt(p.x - c * e, p.z - s * e) ?? sea;
    const hl = W?.heightAt(p.x - s * 0.3, p.z + c * 0.3) ?? sea, hr = W?.heightAt(p.x + s * 0.3, p.z - c * 0.3) ?? sea;
    const pitch = Math.atan2(hf - hb, 2 * e), rollW = Math.atan2(hl - hr, 0.6);
    const carveRoll = how === 'stand' ? Math.max(-0.45, Math.min(0.45, (p.carve || 0) * 0.12)) : 0;
    p.pitch += (pitch - p.pitch) * Math.min(1, dt * 8); p.roll += (rollW * 0.6 + carveRoll - p.roll) * Math.min(1, dt * 6);
    const bob = Math.sin(p.t * 1.7) * 0.02;
    it.x = p.x; it.z = p.z; it.y = sea - D.hull - 0.02 + bob; it.h = p.h; it.pitch = p.pitch; it.roll = p.roll; it.upright = false; it.drift = false;
    me.x = p.x; me.z = p.z; me.heading = p.h; me.swimming = false;
    a.x = p.x; a.z = p.z;
    if (how === 'prone') {
      // lying along the board (his head to the nose), chest on the deck
      a.y = it.y + D.deck - D.hull * 0.2 + 0.06; a.heading = p.h; a.bank = 0; a.tiltX = -p.pitch;
      // (the clip lies along -Y, his facing: along the board)
    } else {
      a.y = it.y + D.deck; a.heading = p.h + Math.PI / 2; a.bank = p.pitch * 0.9; a.tiltX = p.roll * 0.8;
      const spd = Math.hypot(p.vx || 0, p.vz || 0);
      if (this.mode === 'surf') this.clip(spd > 7 || Math.abs(p.carve || 0) > 1.2 ? 'board_tuck' : 'board_ride', { fade: 0.35 });
    }
    a.speed = 0; a.speedNow = 0; a.gaitSpeed = 0; a.running = false; a.t += dt; me.y = a.y;
    B.speedNow = Math.hypot(p.vx || 0, p.vz || 0) || p.v || 0;
    // splashes off the rails while riding, a wake on the water
    if (how === 'stand' && B.speedNow > 3 && Math.random() < dt * 8) G.breakables?.debris.burst('drop', 4, p.x - c * 0.6, sea + 0.1, p.z - s * 0.6, -c * 1.2, 1.6, -s * 1.2, 0.6);
    G.U.wake.value.set(p.x, p.z, Math.min(1, 0.3 + B.speedNow * 0.15));
    const mh = how === 'stand' ? Math.atan2(p.vz || 0, p.vx || 0) : p.h;
    // (the camera stays above the water behind you: riding a face, the swell behind can stand higher than you)
    const cd = how === 'stand' ? 6.2 : 5.0, behind = W?.heightAt(p.x - Math.cos(mh) * cd, p.z - Math.sin(mh) * cd) ?? sea, ty = Math.max(sea, behind + 0.35);
    B.followCam(dt, p.x, ty + (how === 'stand' ? 1.5 : 1.1), p.z, how === 'stand' ? 6.2 : 5.0, (B.speedNow > 0.4) ? mh : null, how === 'stand' ? 2.2 : 1.2, 0.32);
  }
  // ---------------------------------------------------------------- per frame
  // (player.js) Cal on a board: this moves him; false when he's on foot
  control(dt, input) {
    if (!this.riding) return false;
    if (this.mode === 'skate') this.skate(dt, input);
    else this.surf(dt, input);
    return true;
  }
  update(dt) {
    const G = this.G, B = G.brothers; if (!B) return;
    this.placeItems(); this.tidy();
    const me = B.me, a = B.actor[0];
    // carrying: into the sea with a surfboard, you're paddling; a car, the board's left behind
    if (this.mode === 'carry') {
      if (me.vehicle) { this.putDown(); }
      else if (BOARDS[this.cur.type].kind === 'surf' && this.inSea(me.x, me.z, me.y)) this.startPaddle();
    }
    if (this.riding && (me.vehicle || G.wanted?.holding?.())) { this.putDown(); }
    // the boards in the world
    for (const it of this.items) {
      const d = Math.hypot(it.x - G.camera.position.x, it.z - G.camera.position.z);
      if (d > 220 && !(it === this.cur)) { if (it.obj) it.obj.visible = false; continue; }
      const o = this.objOf(it); if (!o) continue;
      o.visible = true;
      const D = BOARDS[it.type];
      if (it === this.cur && this.mode === 'carry') {
        // under his arm: at his right hip, along the way he's facing (a surfboard upright-ish beside him)
        const h = me.heading, side = -1, c = Math.cos(h), s = Math.sin(h), rx = -s * side, rz = c * side;
        if (D.kind === 'skate') { o.position.set(me.x + rx * 0.3, me.y + 0.95, me.z + rz * 0.3); o.rotation.set(-0.1, Math.PI / 2 - h, Math.PI / 2, 'YXZ'); }
        else { o.position.set(me.x + rx * 0.34 - c * 0.1, me.y + 0.78, me.z + rz * 0.34 - s * 0.1); o.rotation.set(-0.2, Math.PI / 2 - h, Math.PI / 2, 'YXZ'); }
        continue;
      }
      // a skateboard bailed off rolls on and stops
      if (it.rolling) {
        it.x += (it.vx || 0) * dt; it.z += (it.vz || 0) * dt; it.vx *= 1 - dt * 0.7; it.vz *= 1 - dt * 0.7;
        const gy = G.tiles.ground(it.x, it.z, (it.y ?? 0) + 0.4); if (gy != null) it.y = gy;
        if (Math.hypot(it.vx, it.vz) < 0.1) it.rolling = false;
      }
      // (the model's length is along its z: turned to the board's heading, then pitched about its width, rolled about its
      // length; stood on its tail in the sand, a third of a metre in)
      if (it.upright) { o.position.set(it.x, it.y + D.len / 2 - 0.35, it.z); o.rotation.set(-Math.PI / 2, Math.PI / 2 - it.h, 0, 'YXZ'); }
      else { o.position.set(it.x, it.y, it.z); o.rotation.set(-(it.pitch || 0), Math.PI / 2 - it.h, it.roll || 0, 'YXZ'); }
    }
    if (!this.riding && a.act?.owner === 'board') this.release();
  }
}
