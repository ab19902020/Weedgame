// (v1.7.21) Rapier (www/rapier.js, loaded once the game's running) for the solid things thrown about: the bricks and
// rubble a rocket blows out of a house, the lumps of a car that's gone up, a bonnet, a bumper, a wheel trim, a
// wing mirror. Before, a piece knew only the ground under it: it went through walls and cars and lay on the road
// where cars drove through it. With Rapier each one's a real box:
//   - it tumbles, lands on an edge, rolls over, rests on the others in a heap;
//   - it bounces off the walls of the buildings (their footprints, as walls, around where it's flying);
//   - the cars going by knock it along the road (each car near it a moving box), and so do you, walking through it.
// Only the solid kinds (SOLID, up to CAP of them at once); glass, leaves, splashes and the like stay the light
// pieces debris.js throws about itself. If Rapier can't load, debris.js goes on as before.
//
// The ground is a heightfield of the terrain (tiles.js ground) in CELL squares, made where a piece is and dropped
// once nothing's left in them; the walls go in with the square they stand in.
const SOLID = { brick: 1.9, rubble: 2.2, chunk: 3, panel: 1.1, trim: 0.9, mirror: 0.8, bumper: 0.7, hubcap: 1.4, splinter: 0.6, plate: 1.5 };   // (density)
const CAP = 170, CELL = 32, NH = 16, KEEP = 30, FAR = 140, IDLE_DROP = 15;

export class Physics {
  constructor(G) {
    this.G = G; this.R = null; this.world = null; this.ready = false; this.failed = false;
    this.patches = new Map();       // cell key -> { colliders, t }
    this.pieces = new Map();        // debris index -> { body, t, kind }
    this.kin = new Map();           // car -> kinematic body
    this.me = null; this.idle = 0; this._made = 0;
  }
  // fetch and start Rapier (www/rapier.js, its own file: not in app.js)
  load() {
    if (this._p) return this._p;
    let url; try { url = new URL('./rapier.js', import.meta.url).href; } catch { url = './rapier.js'; }
    this._p = import(/* @vite-ignore */ url).then(async m => {
      const R = m.default || m; await R.init(); this.use(R);
    }).catch(e => { this.failed = true; console.warn('[physics] Rapier not loaded, debris as before:', e?.message || e); });
    return this._p;
  }
  use(R) { this.R = R; this.world = new R.World({ x: 0, y: -9.81, z: 0 }); this.world.timestep = 1 / 60; this.ready = true; }
  solid(kind) { return this.ready && SOLID[kind] != null; }

  // ---------------------------------------------------------------- the ground and the walls
  key(cx, cz) { return cx * 65536 + cz; }
  patch(cx, cz, hintY) {
    const k = this.key(cx, cz), have = this.patches.get(k); if (have) { have.t = 0; return have; }
    const R = this.R, W = this.world, T = this.G.tiles, x0 = cx * CELL, z0 = cz * CELL, st = CELL / NH;
    const h = new Float32Array((NH + 1) * (NH + 1));
    // (columns along x, rows along z: Rapier's heightfield, centred on its collider)
    for (let j = 0; j <= NH; j++) for (let i = 0; i <= NH; i++) { const g = T.ground?.(x0 + j * st, z0 + i * st, hintY + 3); h[i + j * (NH + 1)] = g ?? hintY - 10; }
    const colliders = [W.createCollider(R.ColliderDesc.heightfield(NH, NH, h, { x: CELL, y: 1, z: CELL }).setTranslation(x0 + CELL / 2, 0, z0 + CELL / 2).setFriction(0.9))];
    // the walls whose middles are in this square (each wall once, whichever square it's in)
    T.buildingsNear?.(x0 + CELL / 2, z0 + CELL / 2, CELL * 0.75, (P, s, n, top, base) => {
      if (n < 3) return;
      for (let a = 0; a < n; a++) {
        const b = (a + 1) % n, xa = P[(s + a) * 2], za = P[(s + a) * 2 + 1], xb = P[(s + b) * 2], zb = P[(s + b) * 2 + 1];
        const mx = (xa + xb) / 2, mz = (za + zb) / 2; if (mx < x0 || mx >= x0 + CELL || mz < z0 || mz >= z0 + CELL) continue;
        const dx = xb - xa, dz = zb - za, L = Math.hypot(dx, dz); if (L < 0.3) continue;
        const th = Math.atan2(-dz, dx) / 2, hy = (top - base) / 2 + 0.5;
        colliders.push(W.createCollider(R.ColliderDesc.cuboid(L / 2 + 0.1, hy, 0.15).setTranslation(mx, base - 0.5 + hy, mz).setRotation({ x: 0, y: Math.sin(th), z: 0, w: Math.cos(th) }).setFriction(0.7).setRestitution(0.2)));
      }
    });
    const p = { colliders, t: 0 }; this.patches.set(k, p); this._made++;
    return p;
  }
  dropPatch(k, p) { for (const c of p.colliders) this.world.removeCollider(c, false); this.patches.delete(k); }

  // ---------------------------------------------------------------- the pieces
  // debris.js burst: piece i made a rigid body, if it's a solid kind and there's room. Returns true if it is
  add(i, kind, x, y, z, vx, vy, vz, rx, ry, rz, wx, wy, wz, sx, sy, sz, bounce, drag) {
    if (!this.ready || SOLID[kind] == null) return false;
    if (this.pieces.size >= CAP) {
      // (full: the longest at rest gives up its body, lying where it is; failing that, the oldest)
      let drop = null; for (const [j, p] of this.pieces) { if (p.body.isSleeping()) { drop = j; break; } drop ??= j; }
      const was = this.pieces.get(drop), sl = was.body.isSleeping(), lv = was.body.linvel();
      this.release(drop); (this.freed ||= []).push(drop); (this.freedV ||= new Map()).set(drop, sl ? null : [lv.x, lv.y, lv.z]);
    }
    if (this.G.interiors?.at?.(this.G.brothers.me)) return false;   // (indoors: the rooms' floors and walls aren't in here)
    const R = this.R, W = this.world;
    const cx = Math.floor(x / CELL), cz = Math.floor(z / CELL);
    if (this._made < 3) this.patch(cx, cz, y); else if (!this.patches.has(this.key(cx, cz))) return false;   // (a few new squares a frame at most)
    // (the rotation: debris.js's euler XYZ, as a quaternion)
    const c1 = Math.cos(rx / 2), s1 = Math.sin(rx / 2), c2 = Math.cos(ry / 2), s2 = Math.sin(ry / 2), c3 = Math.cos(rz / 2), s3 = Math.sin(rz / 2);
    const q = { x: s1 * c2 * c3 + c1 * s2 * s3, y: c1 * s2 * c3 - s1 * c2 * s3, z: c1 * c2 * s3 + s1 * s2 * c3, w: c1 * c2 * c3 - s1 * s2 * s3 };
    const body = W.createRigidBody(R.RigidBodyDesc.dynamic().setTranslation(x, y, z).setRotation(q)
      .setLinvel(vx, vy, vz).setAngvel({ x: wx * 0.5, y: wy * 0.5, z: wz * 0.5 })
      .setLinearDamping(Math.min(0.5, drag * 0.6)).setAngularDamping(0.4).setCcdEnabled(Math.hypot(vx, vy, vz) > 8));
    W.createCollider(R.ColliderDesc.cuboid(Math.max(0.01, sx / 2), Math.max(0.006, sy / 2), Math.max(0.01, sz / 2))
      .setDensity(SOLID[kind]).setFriction(0.75).setRestitution(Math.min(0.5, bounce)), body);
    this.pieces.set(i, { body, t: 0, kind });
    this.idle = 0;
    return true;
  }
  // a piece's gone (faded out, or its slot's wanted for a new one): its body goes; where it lies it stays
  release(i) {
    const p = this.pieces.get(i); if (!p) return;
    this.world.removeRigidBody(p.body); this.pieces.delete(i);
  }

  // ---------------------------------------------------------------- the cars and you, pushing them about
  movers(D) {
    const R = this.R, W = this.world, G = this.G;
    // (the box round the pieces in play)
    let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9;
    for (const [i] of this.pieces) { const o = i * 3; x0 = Math.min(x0, D.P[o]); x1 = Math.max(x1, D.P[o]); z0 = Math.min(z0, D.P[o + 2]); z1 = Math.max(z1, D.P[o + 2]); }
    const near = (x, z, m) => x > x0 - m && x < x1 + m && z > z0 - m && z < z1 + m;
    const seen = this._seen ||= new Set(); seen.clear();
    for (const v of G.traffic?.list || []) {
      if (v.hidden || !v.def || v.gone || !near(v.x, v.z, 6 + v.def.L)) continue;
      seen.add(v);
      const H = v.def.H || 1.45, cy = (v.y || 0) - 0.15 + (H + 0.15) / 2,   // (into the road a little: the wheels sweep what's lying there, nothing slips under)
       th = -(v.heading || 0) / 2, q = { x: 0, y: Math.sin(th), z: 0, w: Math.cos(th) };
      let b = this.kin.get(v);
      if (!b) {
        b = W.createRigidBody(R.RigidBodyDesc.kinematicPositionBased().setTranslation(v.x, cy, v.z).setRotation(q));
        W.createCollider(R.ColliderDesc.cuboid(v.def.L / 2, (H + 0.15) / 2, v.def.W / 2).setFriction(0.6), b);
        this.kin.set(v, b);
      } else { b.setNextKinematicTranslation({ x: v.x, y: cy, z: v.z }); b.setNextKinematicRotation(q); }
    }
    for (const [v, b] of this.kin) if (!seen.has(v)) { W.removeRigidBody(b); this.kin.delete(v); }
    // (a piece asleep on the road is woken as a car or you come up to it: a moving box alone doesn't wake it)
    const wake = (x, z, r) => { for (const [i, p] of this.pieces) { const dx = D.P[i * 3] - x, dz = D.P[i * 3 + 2] - z; if (dx * dx + dz * dz < r * r && p.body.isSleeping()) p.body.wakeUp(); } };
    for (const v of seen) if (Math.abs(v.speed ?? 1) > 0.2) wake(v.x, v.z, v.def.L / 2 + 1.5);
    // you, on foot
    const me = G.brothers?.me, walk = me && !G.brothers.vehicleOf?.(me) && near(me.x, me.z, 4);
    if (walk) {
      const p = { x: me.x, y: me.y + 0.9, z: me.z };
      if (!this.me) { this.me = W.createRigidBody(R.RigidBodyDesc.kinematicPositionBased().setTranslation(p.x, p.y, p.z)); W.createCollider(R.ColliderDesc.capsule(0.55, 0.3).setFriction(0.5), this.me); }
      else this.me.setNextKinematicTranslation(p);
      wake(me.x, me.z, 1.2);
    } else if (this.me) { W.removeRigidBody(this.me); this.me = null; }
  }
  clearMovers() {
    for (const [, b] of this.kin) this.world.removeRigidBody(b); this.kin.clear();
    if (this.me) { this.world.removeRigidBody(this.me); this.me = null; }
  }

  // ---------------------------------------------------------------- each frame (debris.js update, before its own)
  // steps the world and writes each body's place into the debris (P, and the rotation into Q as a quaternion)
  step(dt, D) {
    if (!this.ready) return;
    this._made = 0;
    if (this.freed?.length) { for (const j of this.freed) D.unrig ? D.unrig(j) : (D.rest[j] = 1); this.freed.length = 0; }
    if (!this.pieces.size) {
      // (nothing in play: no step at all; the squares and the cars dropped after a while)
      if (this.patches.size || this.kin.size || this.me) { this.idle += dt; if (this.idle > IDLE_DROP) { this.clearMovers(); for (const [k, p] of this.patches) this.dropPatch(k, p); } }
      return;
    }
    this.idle = 0;
    this.movers(D);
    this.world.timestep = Math.min(1 / 30, Math.max(1 / 240, dt));
    this.world.step();
    const cam = this.G.camera.position, T = this.G.tiles;
    for (const [i, p] of this.pieces) {
      const b = p.body, t = b.translation(), r = b.rotation(), o = i * 3, q = i * 4;
      p.t += dt;
      if (!Number.isFinite(t.x + t.y + t.z)) { this.release(i); D.rest[i] = 1; continue; }
      D.P[o] = t.x; D.P[o + 1] = t.y; D.P[o + 2] = t.z;
      D.Q[q] = r.x; D.Q[q + 1] = r.y; D.Q[q + 2] = r.z; D.Q[q + 3] = r.w;
      // (into a square not made yet: make it, a few a frame; one fallen through the ground: lift it out and let it lie)
      const cx = Math.floor(t.x / CELL), cz = Math.floor(t.z / CELL);
      if (!this.patches.has(this.key(cx, cz)) && this._made < 2) this.patch(cx, cz, t.y);
      const gy = T.ground?.(t.x, t.z, t.y + 2);
      if (gy != null && t.y < gy - 1.5) { this.release(i); D.P[o + 1] = gy + D.S[o + 1] / 2; D.rest[i] = 1; continue; }
      // (settled long enough, or a long way off: let go of it where it lies)
      const sleep = b.isSleeping();
      if (sleep) D.rest[i] = 1; else D.rest[i] = 0;
      if ((sleep && p.t > KEEP) || p.t > KEEP * 3 || Math.abs(t.x - cam.x) + Math.abs(t.z - cam.z) > FAR) { this.release(i); D.rest[i] = 1; }
    }
    // (the squares nothing's in any more)
    if ((this._pt = (this._pt || 0) + dt) > 2) {
      this._pt = 0;
      const used = this._used ||= new Set(); used.clear();
      for (const [i] of this.pieces) used.add(this.key(Math.floor(D.P[i * 3] / CELL), Math.floor(D.P[i * 3 + 2] / CELL)));
      for (const [k, p] of this.patches) { if (used.has(k)) p.t = 0; else if ((p.t += 2) > 10) this.dropPatch(k, p); }
    }
  }
}
