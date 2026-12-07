// (v1.5.9) SHIPMENT: the soldiers' minds, as a console shooter's bots (shipment.js mixes these into Shipment).
//
//   Cover        every container side tall enough to hide a crouching man is a cover spot (worked out once from the
//                yard's boxes). In a fight a soldier looks for one near him that the enemy can't see into but that
//                lets him lean or step out round its corner to shoot, runs to it (firing as he goes if he can), then
//                works it: down behind the steel, out to fire a burst or two, back in; longer in when he's hurt,
//                reloading or suppressed. A spot the enemy has worked round to, he leaves for another.
//   Suppression  rounds cracking past him (the player's, or another soldier's) pin him: he stays down longer and
//                shoots worse when he does come up.
//   The squad    four roles: point goes straight at the last contact, the two flankers swing wide either side of it,
//                the anchor holds back on a sightline. They keep their spacing (nobody walks in another's shadow),
//                share what any of them sees or hears, and between fights hold a corner facing where the enemy
//                is likely to come from rather than standing about in the open.
//   Senses       sight down a clear line in front of him (in the dark of a stack's shadow, a crouched man is seen
//                later); hearing: shots out to 45 m, footsteps by how hard you're moving (a sprint 18 m, a run 13 m,
//                a walk 5 m, a crouch-walk not at all); hit from somewhere he can't see, he turns on it and gets into
//                cover from that side.
//   Ammunition   30 rounds, a 2.3 s reload (behind cover if he can get there).
//   Health       back after five seconds out of the fight, like yours.
// And for you: their footsteps, positioned, so you can hear them coming round a stack; and a marker round the
// crosshair pointing at gunfire you can't see (shipment.js hudSound).
const RUN = 4.3, WALK = 1.9, SPRINT = 5.6;
const clamp = (x, a, b) => x < a ? a : x > b ? b : x;
const wrap = a => Math.atan2(Math.sin(a), Math.cos(a));
const MAG = 30, RELOAD = 2.3;

// the cover spots: along each side of every box tall enough, just clear of it, with the side's direction (to lean
// out along) and the way out from it (the side the spot is on)
export function coverSpots(g) {
  const out = [], seen = new Set();
  for (const [a, b, c, d, h] of g.boxes) {
    if (h < 1.0) continue;
    const edges = [[a, c, b, c, 0, -1], [a, d, b, d, 0, 1], [a, c, a, d, -1, 0], [b, c, b, d, 1, 0]];
    for (const [u0, v0, u1, v1, nu, nv] of edges) {
      const L = Math.hypot(u1 - u0, v1 - v0); if (L < 0.8) continue;
      const tu = (u1 - u0) / L, tv = (v1 - v0) / L, n = Math.max(1, Math.round(L / 1.6));
      for (let k = 0; k <= n; k++) {
        const t = k / n, u = u0 + (u1 - u0) * t + nu * 0.78, v = v0 + (v1 - v0) * t + nv * 0.78;
        if (!g.free(u, v)) continue;
        const key = Math.round(u) + ',' + Math.round(v); if (seen.has(key)) continue; seen.add(key);
        out.push({ u, v, nu, nv, tu, tv, h, c: g.cell(u, v) });
      }
    }
  }
  return out;
}

export const ShipAI = {
  // ---------------------------------------------------------------- the squads
  roles() {
    for (const t of [0, 1]) { let i = 0; for (const b of this.bots) if (b.team === t) b.role = ['point', 'left', 'right', 'anchor'][i++ % 4]; }
  },
  // ---------------------------------------------------------------- senses
  canSee(s, e) {
    const du = e.u - s.u, dv = e.v - s.v, d = Math.hypot(du, dv);
    const see = (e.crouch ? 0.8 : 1) * 72;
    if (d > see) return false;
    if (d > 3) { const fx = Math.cos(s.facing ?? 0), fz = Math.sin(s.facing ?? 0); if ((du * fx + dv * fz) / d < Math.cos(s.target ? 1.35 : 1.1)) return false; }
    return this.grid.sight(s.u, s.v, s.crouch ? 1.1 : 1.6, e.u, e.v, e.crouch ? 1.0 : 1.4);
  },
  // how far away his footsteps carry (the player's by how he's moving, the soldiers' by their pace)
  stepRange(e) {
    if (e === this.me) { const sp = this.G.brothers.speedNow || 0; if (this.G.parkour?.crouch) return 0; return sp > 5 ? 18 : sp > 3 ? 13 : sp > 0.6 ? 5 : 0; }
    return e.crouch ? 0 : e.speed > 5 ? 16 : e.speed > 3 ? 11 : e.speed > 0.5 ? 4 : 0;
  },
  think(b) {
    const G = this.G, E = this.enemiesOf(b.team), M = this.me;
    let vis = null, vd = 1e9;
    for (const e of E) {
      const d = Math.hypot(e.u - b.u, e.v - b.v);
      const shot = (e === M && G.time - (G.combat.lastShotAt ?? -9) < 0.5) || e.firedT > 1.2;
      const heard = d < this.stepRange(e) || (shot && d < 45);
      if (heard) { this.know[b.team] = { u: e.u, v: e.v, t: G.time }; if (!b.target) { b.facingWant = Math.atan2(e.v - b.v, e.u - b.u); b.alertT = 3; } }
      if (d < vd && this.canSee(b, e)) { vis = e; vd = d; }
    }
    if (this.uav[b.team] > 0 && !vis) { const e = E[0]; if (e) this.know[b.team] = { u: e.u, v: e.v, t: G.time }; }
    if (vis) {
      this.know[b.team] = { u: vis.u, v: vis.v, t: G.time };
      if (b.target !== vis || b.lostT > 0.3) { b.target = vis; b.react = this.skill.react * (0.7 + Math.random() * 0.6) * (b.supp > 0.5 ? 1.4 : 1); }
      b.lostT = 0; b.seenAt = [vis.u, vis.v];
    } else if (b.target) {
      b.lostT = (b.lostT || 0) + 0.15;
      if (b.lostT > 3 || b.target.dead || b.target.alive === false) { b.target = null; b.cover = null; }
    }
    if (!b.target) this.objective(b);
  },
  // (combat.js, each of the player's rounds) a near miss pins him; hit or not, he knows where it came from
  nearMiss(o, d, maxT) {
    for (const b of this.bots) {
      if (b.dead || b.team === this.me.team) continue;
      const px = b.x - o.x, pz = b.z - o.z, t = px * d.x + pz * d.z; if (t < 0 || t > maxT + 2) continue;
      const cx = px - d.x * t, cz = pz - d.z * t, m = Math.hypot(cx, cz);
      if (m < 2.6) { b.supp = Math.min(1, (b.supp || 0) + 0.22); b.shotAtT = this.G.time; if (!b.target) { b.target = this.me; b.lostT = 1; b.react = this.skill.react; b.seenAt = [this.me.u, this.me.v]; } }
    }
  },
  // ---------------------------------------------------------------- cover
  // the best spot near him that hides him from (tu, tv) and lets him lean out to fire at it
  findCover(b, tu, tv, range = 13) {
    const g = this.grid, S = this.spots || (this.spots = coverSpots(g));
    let best = null, bs = 1e9;
    const dT = Math.hypot(tu - b.u, tv - b.v);
    for (const s of S) {
      const d = Math.hypot(s.u - b.u, s.v - b.v); if (d > range) continue;
      const st = Math.hypot(s.u - tu, s.v - tv); if (st < 5 || st > 55) continue;
      // facing the threat with the steel between (the spot's outward side away from it)
      if ((tu - s.u) * s.nu + (tv - s.v) * s.nv > 0) continue;
      if (g.sight(tu, tv, 1.4, s.u, s.v, 1.0)) continue;
      // a mate already there, or heading there
      let crowd = 0; for (const m of this.bots) if (m !== b && !m.dead && m.team === b.team) { const q = m.cover || m; if (Math.hypot(q.u - s.u, q.v - s.v) < 3.2) crowd++; }
      const sc = d * 1.0 + Math.abs(st - Math.min(dT, 18)) * 0.35 + crowd * 9 + (st > dT + 4 ? 3 : 0);
      if (sc >= bs) continue;
      // where to lean out: along the side, to the first place that sees it (round the corner)
      let peek = null;
      for (const k of [0.6, -0.6, 1.1, -1.1, 1.7, -1.7, 2.4, -2.4]) {
        const pu = s.u + s.tu * k, pv = s.v + s.tv * k;
        if (!g.free(pu, pv)) continue;
        if (g.sight(tu, tv, 1.4, pu, pv, 1.5)) { peek = [pu, pv]; break; }
      }
      if (!peek && s.h < 1.5 && g.sight(tu, tv, 1.4, s.u, s.v, 1.6)) peek = [s.u, s.v, 'up'];
      if (!peek) continue;
      bs = sc; best = { u: s.u, v: s.v, pu: peek[0], pv: peek[1], up: !!peek[2], from: [tu, tv], spot: s };
    }
    return best;
  },
  // still good against (tu, tv)?
  coverHolds(c, tu, tv) { return !this.grid.sight(tu, tv, 1.4, c.u, c.v, 1.0) && Math.hypot(tu - c.u, tv - c.v) > 4; },
  // ---------------------------------------------------------------- going places
  objective(b) {
    const g = this.grid, G = this.G, sd = this.mode.short === 'S&D';
    if ((b.repathT -= 0.15) > 0 && (!sd || b.routeBomb === this.bomb)) return;
    b.routeBomb = this.bomb;
    let goal = null, hold = false;
    if (sd) {
      const att = b.team === this.attack, B = this.bomb, SITES = this.SITES;
      if (att && !B) goal = SITES[b.siteGo || this.siteGo];
      else if (att && B) { goal = this.holdNear(b, B.u, B.v, 10); hold = true; }
      else if (!att && B && !B.defused) {
        const defenders = this.bots.filter(m => m.team === b.team && !m.dead);
        const nearest = defenders.reduce((best, m) => Math.hypot(m.u - B.u, m.v - B.v) < Math.hypot(best.u - B.u, best.v - B.v) ? m : best, b);
        goal = b === nearest ? [B.u, B.v] : this.holdNear(b, B.u, B.v, 8);
      } else { b.siteGo ||= b.role === 'left' || b.role === 'anchor' ? 'A' : 'B'; const s = SITES[b.siteGo]; goal = this.holdNear(b, s[0], s[1], 9); hold = true; }
    } else {
      if (this.mode.short === 'KC') { let bt = null, bd = 22; for (const t of this.tags) { const d = Math.hypot(t.u - b.u, t.v - b.v); if (d < bd) { bd = d; bt = t; } } if (bt) goal = [bt.u, bt.v]; }
      const K = this.know[b.team];
      if (!goal && K && G.time - K.t < 14) {
        // point straight at it, the flankers wide either side, the anchor back on a sightline
        const fu = K.u - b.u, fv = K.v - b.v, fl = Math.hypot(fu, fv) || 1, nu = -fv / fl, nv = fu / fl;
        const side = b.role === 'left' ? 1 : b.role === 'right' ? -1 : 0, back = b.role === 'anchor' ? 14 : b.role === 'point' ? 3 : 6;
        goal = [K.u - fu / fl * back + nu * side * (11 + Math.random() * 5), K.v - fv / fl * back + nv * side * (11 + Math.random() * 5)];
        if (b.role === 'anchor') { goal = this.holdNear(b, goal[0], goal[1], 8, K) || goal; hold = true; }
      }
      if (!goal) {
        // no contact: sweep their own lane of the yard towards the enemy's end
        const lane = { point: 0, left: -18, right: 18, anchor: 6 }[b.role] ?? 0, dir = b.team === 0 ? 1 : -1;
        const prog = clamp(b.u * dir + 15 + Math.random() * 12, -40, 45);
        goal = [prog * dir, lane + (Math.random() - 0.5) * 8];
        hold = Math.random() < 0.45;
      }
    }
    if (hold && !Array.isArray(goal)) goal = null;
    const [gu, gv] = g.nearestFree(goal[0], goal[1]);
    b.path = g.path(b.u, b.v, gu, gv, this.occupiedLanes(b)); b.pi = 0; b.goal = [gu, gv];
    b.holdAt = hold ? [gu, gv] : null;
    b.repathT = b.path ? 2.5 + Math.random() * 2.5 : 0.45;
  },
  // a corner near (u, v) to hold, facing where the enemy should come from
  holdNear(b, u, v, r, K) {
    const S = this.spots || (this.spots = coverSpots(this.grid));
    const from = K || this.know?.[b.team] || { u: b.team === 0 ? 45 : -45, v: 0 };
    let best = null, bs = 1e9;
    for (const s of S) {
      const d = Math.hypot(s.u - u, s.v - v); if (d > r) continue;
      if ((from.u - s.u) * s.nu + (from.v - s.v) * s.nv > 0) continue;
      let crowd = 0; for (const m of this.bots) if (m !== b && !m.dead && m.team === b.team && m.goal && Math.hypot(m.goal[0] - s.u, m.goal[1] - s.v) < 4) crowd++;
      const sc = d + crowd * 10 + Math.random() * 3; if (sc < bs) { bs = sc; best = s; }
    }
    if (best) return [best.u, best.v];
    // (no cover there: a place round it, each of the squad his own side)
    const mates = this.bots.filter(m => m.team === b.team), a = 2 * Math.PI * Math.max(0, mates.indexOf(b)) / Math.max(1, mates.length) + 0.4;
    return [u + Math.cos(a) * r * 0.8, v + Math.sin(a) * r * 0.8];
  },
  // (v1.6.3) a step towards (tu, tv), at most `maxd`, never into a container: straight if it's clear, else sliding
  // along whichever axis is. Every move a soldier makes goes through here (before, the moves in and out of cover went
  // straight, into the steel, and the snap back out to the nearest free cell was a teleport: the flicker)
  stepTo(b, tu, tv, maxd) {
    const g = this.grid, du = tu - b.u, dv = tv - b.v, d = Math.hypot(du, dv); if (d < 1e-4 || maxd <= 0) return 0;
    const k = Math.min(d, maxd) / d, nu = b.u + du * k, nv = b.v + dv * k;
    if (g.free(nu, nv)) { b.u = nu; b.v = nv; return d * k; }
    if (Math.abs(du * k) > 1e-4 && g.free(nu, b.v)) { b.u = nu; return Math.abs(du * k); }
    if (Math.abs(dv * k) > 1e-4 && g.free(b.u, nv)) { b.v = nv; return Math.abs(dv * k); }
    return 0;
  },
  follow(b, dt, sp) {
    const P = b.path; if (!P || b.pi >= P.length) return null;
    const [tu, tv] = P[b.pi], du = tu - b.u, dv = tv - b.v, d = Math.hypot(du, dv);
    if (d < 0.35) { b.pi++; return this.follow(b, dt, sp); }
    this.stepTo(b, tu, tv, sp * dt);
    return Math.atan2(dv, du);
  },
  goTo(b, u, v) { const g = this.grid; b.path = g.walkLine(b.u, b.v, u, v) ? [[u, v]] : g.path(b.u, b.v, u, v, this.occupiedLanes(b)); b.pi = 0; },
  // ---------------------------------------------------------------- a soldier, each frame
  botStep(b, dt) {
    const g = this.grid, G = this.G;
    b.spawnT = Math.max(0, b.spawnT - dt); b.hitT = Math.max(0, b.hitT - dt); b.firedT = Math.max(0, (b.firedT || 0) - dt);
    b.supp = Math.max(0, (b.supp || 0) - dt * 0.35); b.alertT = Math.max(0, (b.alertT || 0) - dt);
    if (b.dead) {
      b.deadT += dt; this.corpseStep(b, dt);
      if (b.deadT > 6) b.body.root.visible = false;
      if (this.mode.respawn && b.deadT > this.mode.respawn && this.state === 'live') this.spawn(b, false);
      return;
    }
    if (b.hp < 100 && G.time - (b.hurtAt ?? -9) > 5) b.hp = Math.min(100, b.hp + dt * 22);
    b.ammo ??= MAG;
    if (b.reloadT > 0) { b.reloadT -= dt; if (b.reloadT <= 0) b.ammo = MAG; }
    if ((b.thinkT -= dt) <= 0) { b.thinkT = 0.15; this.think(b); }
    let want = 0, face = b.facingWant ?? b.heading, crouch = false;
    const T = b.target, live = T && !(T.dead || T.alive === false);
    if (live) {
      // ---- the fight
      const seen = b.lostT <= 0, [su, sv] = seen ? [T.u, T.v] : (b.seenAt || [T.u, T.v]);
      const d = Math.hypot(su - b.u, sv - b.v);
      // cover: none, or the enemy's worked round it: find another (not every frame)
      if ((!b.cover || !this.coverHolds(b.cover, su, sv)) && G.time > (b.coverLook ?? 0)) {
        b.coverLook = G.time + 0.8 + Math.random() * 0.6;
        const c = this.findCover(b, su, sv, b.supp > 0.4 || b.hp < 60 ? 16 : 12);
        if (c) { b.cover = c; b.phase = 'go'; this.goTo(b, c.u, c.v); }
        else b.cover = null;
      }
      const C = b.cover;
      let shoot = false, accK = 1, spMove = 0;
      if (C && b.phase === 'go') {
        // running to it, shooting on the way if it's in front of him
        const dir = this.follow(b, dt, d < 10 ? RUN : SPRINT * 0.9);
        if (dir == null || Math.hypot(C.u - b.u, C.v - b.v) < 0.45) { b.phase = 'in'; b.phaseT = 0.5 + Math.random() * 0.5; b.path = null; }
        else { spMove = d < 10 ? RUN : SPRINT * 0.9; const toT = Math.atan2(sv - b.v, su - b.u); if (seen && Math.abs(wrap(toT - dir)) < 1.6) { face = toT; shoot = true; accK = 0.5; } else face = dir; }
      } else if (C) {
        // working the cover: in (down behind it), out (lean round and fire), in again
        b.phaseT -= dt;
        if (b.phase === 'in') {
          crouch = true; face = Math.atan2(sv - b.v, su - b.u);
          if (Math.hypot(C.u - b.u, C.v - b.v) > 0.12 && this.stepTo(b, C.u, C.v, WALK * dt) > 0) spMove = WALK;
          if (b.ammo <= 0 && !(b.reloadT > 0)) b.reloadT = RELOAD;
          if (b.phaseT <= 0 && !(b.reloadT > 0)) { b.phase = 'out'; b.phaseT = 1.1 + Math.random() * 1.3 * this.skill.burst; }
        } else {
          const dd = Math.hypot(C.pu - b.u, C.pv - b.v);
          if (dd > 0.12 && this.stepTo(b, C.pu, C.pv, WALK * 1.3 * dt) > 0) spMove = WALK;
          face = Math.atan2(sv - b.v, su - b.u); crouch = C.up ? false : (b.peekLow ??= Math.random() < 0.3);
          shoot = dd < 0.4; accK = 1.1;
          if (b.phaseT <= 0 || b.ammo <= 0 || (b.supp > 0.6 && Math.random() < dt * 2)) {
            b.phase = 'in'; b.peekLow = undefined;
            b.phaseT = (0.5 + Math.random() * 0.9) * (b.supp > 0.4 ? 2 : 1) * (b.hp < 50 ? 1.6 : 1);
            // now and then, push up to a nearer spot (the point man and the flankers more than the anchor)
            if (b.role !== 'anchor' && d > 14 && Math.random() < 0.3) b.coverLook = 0, b.cover = null;
          }
          // lost him from the corner a while: let him go
          if (!seen && b.lostT > 1.5) { b.target = null; b.cover = null; }
        }
      } else {
        // out in the open with nowhere to go: fight, side-stepping, crouching now and then
        face = Math.atan2(sv - b.v, su - b.u); shoot = true;
        crouch = b.crouchFight ??= Math.random() < 0.35;
        if (!crouch) { b.strafeT = (b.strafeT || 0) - dt; if (b.strafeT <= 0) { b.strafeT = 0.5 + Math.random() * 0.8; b.strafe = Math.random() < 0.5 ? -1 : 1; } }
        if (!crouch && b.strafe) { if (this.stepTo(b, b.u - Math.sin(face) * b.strafe, b.v + Math.cos(face) * b.strafe, WALK * dt) > 0) spMove = WALK; else b.strafe = -b.strafe; }
      }
      want = spMove;
      // the trigger: once he's reacted, square on, and he can see him
      b.react -= dt;
      if (shoot && seen && b.react <= 0 && !(b.reloadT > 0) && Math.abs(wrap(face - b.heading)) < 0.35) {
        b.fireT -= dt;
        if (b.fireT <= 0 && this.canSee(b, T)) {
          if (b.burst <= 0) b.burst = Math.round((3 + Math.random() * 4) * this.skill.burst);
          this.fire(b, T, accK * (1 - (b.supp || 0) * 0.5) * (b.hitT > 0 ? 0.5 : 1)); b.burst--; b.ammo--;
          b.fireT = b.burst > 0 ? 60 / 760 : 0.3 + Math.random() * 0.5;
          if (b.ammo <= 0) { b.reloadT = RELOAD; if (C) { b.phase = 'in'; b.phaseT = RELOAD; } }
        }
      }
    } else {
      b.crouchFight = undefined; b.cover = null; b.phase = null;
      if (b.ammo < MAG && !(b.reloadT > 0) && b.ammo < 20) b.reloadT = RELOAD;
      // S&D: at the site with nobody about, plant; at the bomb, defuse
      if (this.mode.short === 'S&D' && this.state === 'live') {
        const att = b.team === this.attack, B = this.bomb;
        let job = null;
        if (att && !B) { for (const [k, [su, sv]] of Object.entries(this.SITES)) if (Math.hypot(b.u - su, b.v - sv) < 2.6) job = k; }
        else if (!att && B && !B.defused && Math.hypot(b.u - B.u, b.v - B.v) < 1.8) job = 'defuse';
        if (job) {
          b.plantT += dt; crouch = true;
          if (job === 'defuse' ? b.plantT >= this.DEFUSE : b.plantT >= this.PLANT) { if (job === 'defuse') this.defuse(b); else this.plantBomb(b, job, b.u, b.v); b.plantT = 0; }
          b.crouch = true; b.speed = 0; this.anim(b, 0, true); b.heading += wrap(face - b.heading) * Math.min(1, dt * 6); this.pose(b); this.steps(b, dt); return;
        } else b.plantT = 0;
      }
      const K = this.know[b.team], near = K && G.time - K.t < 6 && Math.hypot(K.u - b.u, K.v - b.v) < 20;
      const sp = near || b.alertT > 0 ? WALK : (b.sprintOk ??= Math.random() < 0.3) ? SPRINT : RUN;
      const dir = this.follow(b, dt, sp);
      if (dir != null) { want = sp; face = near && K ? (Math.abs(wrap(Math.atan2(K.v - b.v, K.u - b.u) - dir)) < 1.2 ? Math.atan2(K.v - b.v, K.u - b.u) : dir) : dir; }
      else {
        if (b.path) { b.path = null; b.sprintOk = undefined; b.repathT = b.holdAt ? 2.5 + Math.random() * 4 : 0.4 + Math.random() * 0.8; b.holdT = 0; }
        // holding a corner: down on one knee, facing where they'll come from
        if (b.holdAt) { crouch = true; const F = K && G.time - K.t < 14 ? K : { u: b.team === 0 ? 45 : -45, v: 0 }; face = b.facingWant ?? Math.atan2(F.v - b.v, F.u - b.u); }
      }
    }
    if (b.facingWant != null && !live && b.alertT <= 0) b.facingWant = undefined;
    // keep apart: nobody walks in another's shadow
    for (const o of this.bots) if (o !== b && !o.dead) {
      const du = b.u - o.u, dv = b.v - o.v, d = Math.hypot(du, dv), r = o.team === b.team && want > 0 ? 1.8 : 0.75;
      if (d < r && d > 1e-3) { const k = (r - d) * (r > 1 ? dt * 2.5 : 0.5); const nu = b.u + du / d * k, nv = b.v + dv / d * k; if (g.free(nu, nv)) { b.u = nu; b.v = nv; } }
    }
    // (still a last resort: a spawn or a shove that ends up in the steel)
    if (!g.free(b.u, b.v)) { const [fu, fv] = g.nearestFree(b.u, b.v); b.u = fu; b.v = fv; }
    // (v1.6.3) going nowhere while meaning to move (a mate in the doorway, a corner the path cut): after a second, a
    // new route, and in a fight a new piece of cover
    const mv = b._mv ||= { u: b.u, v: b.v, t: 0 };
    if (want > 0.5) { mv.t += dt; if (mv.t > 1.1) { if (Math.hypot(b.u - mv.u, b.v - mv.v) < 0.35) { b.path = null; b.repathT = 0; if (b.phase === 'go') { b.cover = null; b.coverLook = 0; } b.stuckN = (b.stuckN || 0) + 1; } mv.u = b.u; mv.v = b.v; mv.t = 0; } }
    else { mv.u = b.u; mv.v = b.v; mv.t = 0; }
    b.crouch = crouch; b.speed = want;
    // (v1.6.3) turning at a man's pace (at most 9 rad/s), not snapped round
    const turn = wrap(face - b.heading) * Math.min(1, dt * (live ? 10 : 6)), tmax = 9 * dt;
    b.heading = wrap(b.heading + clamp(turn, -tmax, tmax));
    b.facing = b.heading;
    // (v1.6.3) what the body shows follows what he does smoothly: the speed eased, a crouch held a beat, so he
    // doesn't flick between walk, idle, crouch and run each frame as he inches into a spot or pops out of it
    b.animSp = (b.animSp ?? want) + (want - (b.animSp ?? want)) * Math.min(1, dt * 7);
    if (crouch !== b.crouchShown && G.time - (b.crouchAt ?? -9) > 0.3) { b.crouchShown = crouch; b.crouchAt = G.time; }
    this.anim(b, b.animSp < 0.15 && want === 0 ? 0 : b.animSp, !!b.crouchShown);
    this.pose(b);
    this.steps(b, dt);
  },
  // their footsteps, where they are (so you can hear one coming round a stack)
  steps(b, dt) {
    const A = this.G.audio; if (!A?.step || b.crouch || b.speed < 0.5) return;
    const me = this.G.brothers.me, d = Math.hypot(b.x - me.x, b.z - me.z); if (d > 32) return;
    b.stepT = (b.stepT ?? Math.random()) - dt * (b.speed > 3 ? 3.3 : 1.9);
    if (b.stepT > 0) return;
    b.stepT = 1;
    const run = b.speed > 3, enemy = b.team !== this.me.team;
    A.step({ x: b.x, y: this.gy, z: b.z }, run, (run ? 0.42 : 0.24) * (enemy ? 1.15 : 0.8));
  },
};
