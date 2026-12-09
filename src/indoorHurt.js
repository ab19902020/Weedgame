// (v1.4.6) The people inside the places you can walk into (the shops, takeaways, pubs and restaurants, the banks,
// TechZone, HMP Shinfield's gatehouse and wings) are flesh and blood, like the people in the street. Before, a round
// went straight through them: they were drawn with the crowd but nothing but the walls stopped a bullet indoors.
//
// Shot (combat.js trace: the nearest of them along the line), they take it as anyone in the street does (peds.js
// hurt: the hit reactions, the fall, the blood, a cry), and lie where they fall. Everyone else in the place panics:
// the ones with a clear run to the door run out of it; the rest get down and cower, turned away from you; somebody gets
// on the phone. A shot fired in there at all does the same. Someone killed (v1.5.3: only a killing), whoever's left
// alive rings it in (the police come to the door a few seconds later); with nobody left, the next customer through the
// door finds them, a minute or two on. In the prison the officers are police: a killing in front of them is seen.
//
// The places' own code (robbery.js, bank.js, restaurants.js, techShop.js, prison.js) goes on moving its people; this
// runs after it each frame and has the last word on anyone hurt or frightened (where they are, how they stand).
const RUN = 3.4;
const FORGET = ['dead', 'deadT', 'react', 'impact', 'hp', 'fall', 'brace', 'fallT', 'wound', 'scared', 'scareT', 'run', 'runBest', 'runT', 'onPhone', 'indoor', 'floorY', '_x', '_z', 'reactT', 'reactPose', 'reactHeading', 'thenFlee', 'fled', '_goreT', 'headLost'];

export class IndoorHurt {
  constructor(G, interiors) { this.G = G; this.I = interiors; this.list = new Set(); this.hot = new Set(); }
  // the building a person belongs to (the one you're in, or one showing through its windows)
  buildingOf(a) {
    if (a.indoor) return a.indoor;
    for (const b of this.I.built.values()) { const ps = this.I.peopleOf?.(b); if (ps?.includes(a)) return b; }
    return null;
  }
  // combat.js trace: the nearest of the people in here along o + t*d, before maxT. seg(o, d, A, B, r) -> t | null
  ray(o, d, maxT, seg, A, B) {
    let best = null, bt = maxT;
    for (const a of this.I.people) {
      if (a.gone || a.visible === false) continue;
      const dx = a.x - o.x, dz = a.z - o.z; if (dx * dx + dz * dz > (bt + 1) ** 2) continue;
      const fy = a.floorY ?? a.y;
      let t;
      if (a.dead && a.react?.t > 1.2) { const h = a.react.dir + (a.react.back >= 0 ? 0 : Math.PI) + (a.react.fallTurn || 0); t = seg(o, d, A.set(a.x, fy + 0.15, a.z), B.set(a.x + Math.cos(h) * 1.6, fy + 0.15, a.z + Math.sin(h) * 1.6), 0.2); }
      else t = seg(o, d, A.set(a.x, a.y + 0.2, a.z), B.set(a.x, a.y + 1.62 * (a.look?.h || 1), a.z), 0.28);
      if (t != null && t < bt) { bt = t; best = a; }
    }
    return best ? { t: bt, a: best } : null;
  }
  // made ready to be hurt (peds.js hurt works on them as on anyone in the street); followed from now on
  take(a, b = this.buildingOf(a)) {
    if (!a.indoor) {
      a.indoor = b; a.hp ??= 100;
      // seated: on to their feet (the fall starts from the floor)
      a.floorY = a.pose === 'seated' || a.seated ? a.y - 0.45 + 0.87 * (a.look?.h || 1) : a.y;
      a.y = a.floorY; a.seated = false;
      if (a.kind === 'officer') a.officer = true;   // (the prison officers: shooting one is shooting a police officer)
      a._x = a.x; a._z = a.z;
    }
    this.list.add(a);
    return a;
  }
  // combat.js: one of them hit by a round (before peds.hurt). Everyone else in there panics
  shot(a) {
    const b = this.buildingOf(a); this.take(a, b);
    if (b) this.panic(b, a);
    return a;
  }
  // a blast in here: everyone near enough is caught in it
  blast(pos, radius, dmg) {
    const G = this.G;
    for (const a of [...this.I.people]) {
      if (a.gone) continue;
      const dx = a.x - pos.x, dz = a.z - pos.z, d = Math.hypot(dx, dz);
      if (d > radius || Math.abs((a.floorY ?? a.y) - pos.y) > 3) continue;
      this.shot(a);
      const fall = 1 - d / radius, dir = Math.atan2(dz, dx);
      G.peds.hurt?.(a, dir, 'shot', dmg * (0.4 + 0.8 * fall), { s: 1.6, push: 2.8 * (0.5 + fall), zone: 'torso', big: true, by: 'player', how: 'explosion' });
    }
  }
  // a shot fired in here (combat.js 'gunfire'), hitting someone or not
  gunfire(x, z) {
    const me = this.G.brothers.me, b = this.I.at(me);
    if (b && Math.hypot(x - me.x, z - me.z) < 3) this.panic(b, null);
  }
  // the whole place: the living run for the door or get down; it's rung in (or seen, in the prison)
  panic(b, victim) {
    const G = this.G, me = G.brothers.me, people = this.I.peopleOf?.(b) || [];
    const first = !b.panic; b.panic = G.time; this.hot.add(b);
    if (b.site.kind === 'bank') G.heist?.crime?.(b, victim ? 3 : 2, victim ? 'a shooting' : 'shots fired', true);   // (v1.7.8: a shot in a bank: heist.js)
    let caller = null;
    for (const a of people) {
      if (a === victim || a.gone || a.dead) continue;
      this.take(a, b);
      if (a.officer || a.foe) continue;   // (the prison's officers don't hide; nor does a grow house's crew, breakIns.js)
      if (!a.scared) {
        a.scared = true; a.scareT = Math.random() * 0.5;
        // a clear run to the door from the ground floor: out; otherwise down on the floor, turned away from you
        a.run = !a.lv && !a.cell && this.clearRun(b, a) && Math.random() < 0.75;
        if (!a.run && !caller && (a.staff || Math.random() < 0.4)) { caller = a; a.onPhone = true; }
        G.barks?.say?.(a, 'shot', { force: false });
      }
    }
    // (v1.5.3) the police only come for a killing: a shot fired or someone wounded in here is no call to them. The
    // round lands before peds.js marks them dead, so whether this one is a killing is looked at in a moment (update)
    if (victim) (this.pending ||= []).push({ b, victim, t: 0 });
  }
  // (v1.5.3) a shooting in here that killed: who saw it, and it's rung in (or seen, in the prison)
  report(b, victim) {
    const G = this.G, me = G.brothers.me, people = this.I.peopleOf?.(b) || this.I.people;
    const W = G.wanted; if (!W) return;
    if (victim.foe || b.site.grow) return;   // (v1.7.8: one of a grow house's crew: nobody there rings the police)
    if (b.site.kind === 'bank' && G.heist) { G.heist.killing(b, victim); return; }   // (v1.7.8: a bank's alarm, sixty seconds: heist.js)
    const seenByPolice = people.some(a => a.officer && !a.dead && !a.gone && a !== victim);
    const [dx, dz] = this.I.toWorld(b.site, b.plan.exit?.x ?? b.site.W / 2, b.plan.exit?.y ?? 0);
    const name = b.site.name || ({ shop: 'a shop', bank: 'a bank', food: 'a takeaway', pub: 'a pub', restaurant: 'a restaurant', gadget: 'TechZone' }[b.site.kind] || 'a building');
    if (seenByPolice) { W.setLevel?.(Math.max(2, W.level || 0), `Police: a killing in ${name} — they’re on to you`); W.spotted?.(me); return; }
    const alive = people.some(a => a !== victim && !a.dead && !a.gone);
    // with nobody left to ring it in, whoever comes through the door next finds them
    W.reportIn?.(dx, dz, 2, `a shooting in ${name}`, alive ? 4 : 60 + Math.random() * 60);
  }
  // nothing between them and the front door (on the ground floor)
  clearRun(b, a) {
    const P = b.plan, E = P.exit; if (!E || !P.ray) return false;
    const [lx, ly] = this.I.toLocal(b.site, a.x, a.z);
    return P.ray(lx, ly, E.x, E.y, 1.0) > 0.98;
  }
  // out of the door, or the body taken away: gone, and nothing of it left on them (the bank sends the same figure back
  // in later as a new customer, bank.js)
  forget(a) {
    for (const k of FORGET) a[k] = undefined;   // (v1.4.8: cleared, not deleted: delete turns the object into a slow dictionary)
    if (!a.kind) a.officer = undefined;
    a.gone = true; a.visible = false; a.pose = 'idle'; a.speedNow = 0;
    this.list.delete(a);
  }
  // per frame, after the places' own code
  update(dt) {
    if (this.pending?.length) for (let i = this.pending.length - 1; i >= 0; i--) {
      const q = this.pending[i]; q.t += dt;
      if (q.victim.dead) { this.pending.splice(i, 1); this.report(q.b, q.victim); }
      else if (q.t > 1.5) this.pending.splice(i, 1);
    }
    const G = this.G, me = G.brothers.me;
    // a place still in uproar: anyone new coming in (a customer at the door) turns round and goes straight back out
    for (const b of this.hot) {
      if (this.I.built.get(b.site.id) !== b || G.time - b.panic > 90) { this.hot.delete(b); continue; }
      for (const a of this.I.peopleOf(b)) if (!a.indoor && !a.gone && !a.dead) { this.take(a, b); if (!a.officer) { a.scared = true; a.scareT = 0; a.run = !a.lv && !a.cell; } }
    }
    for (const a of this.list) {
      const b = a.indoor;
      if (!b || a.gone || !this.I.built.has(b.site.id) || this.I.built.get(b.site.id) !== b) { if (a.gone) this.forget(a); else this.list.delete(a); continue; }
      // (v1.7.8) a grow house's crew on their feet: still coming for you (breakIns.js moves them, brawl.js fights them)
      if (a.foe && !a.dead && !a.impact) { a._x = a.x; a._z = a.z; a.floorY = a.y; continue; }
      // (the places' own code may have moved them: back to where we had them)
      a.x = a._x ?? a.x; a.z = a._z ?? a.z; a.y = a.floorY ?? a.y;
      if (a.impact) {
        G.peds.updateImpact(a, dt);
        a.y = a.floorY ?? a.y;
        if (a.gone) { this.forget(a); continue; }
        if (!a.impact && !a.dead && !a.foe) { a.scared = true; a.reactT = 0; a.run = !a.lv && this.clearRun(b, a); }   // up again: away from you
      } else if (a.dead) { a.pose = 'brace'; a.speedNow = 0; }
      else if (a.scared) {
        if ((a.scareT -= dt) > 0) { a.pose = 'brace'; a.speedNow = 0; }
        else if (a.run) {
          // to the door, round the shelves, tables and counters (the plan's own collision); blocked: down where they are
          const P = b.plan, E = P.exit, [lx, ly] = this.I.toLocal(b.site, a.x, a.z), dx = E.x - lx, dy = E.y - ly, d = Math.hypot(dx, dy);
          const sp = a.wound?.zone === 'leg' ? 1.5 : a.wound ? 2.6 : RUN;
          if (d < 0.7) { this.forget(a); continue; }   // out of the door
          const k = Math.min(d, sp * dt);
          let [nx, ny] = [lx + dx / d * k, ly + dy / d * k];
          if (P.collide) [nx, ny] = P.collide(nx, ny, 0.25, (a.floorY ?? b.floor0) - b.floor0);
          [a.x, a.z] = this.I.toWorld(b.site, nx, ny);
          if (d < (a.runBest ?? 1e9) - 0.3) { a.runBest = d; a.runT = 0; } else if ((a.runT = (a.runT || 0) + dt) > 1.5) a.run = false;
          const [wx, wz] = this.I.toWorld(b.site, lx + dx, ly + dy);
          a.heading = Math.atan2(wz - a.z, wx - a.x) + Math.PI; a.pose = 'flee'; a.speedNow = sp; a.phase = ((a.phase || 0) + dt * sp * 2.85) % 6.283;
        } else {
          // down behind whatever's there, turned away from you (one of them on the phone)
          a.heading = Math.atan2(a.z - me.z, a.x - me.x); a.speedNow = 0;
          a.pose = a.onPhone && G.time - (b.panic || 0) < 25 ? 'phone' : 'shelter';
        }
      } else if (a.officer && !a.dead) {
        // a prison officer: squared up to you, pointing you out
        a.heading = Math.atan2(me.z - a.z, me.x - a.x); a.pose = 'point'; a.speedNow = 0;
      }
      a._x = a.x; a._z = a.z;
    }
  }
}
