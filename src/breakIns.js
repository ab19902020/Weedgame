// (v1.7.8) Breaking into houses (the rules and numbers: breakInData.js).
//
// Every house you can walk into (the cannabis grows among them, not the brothers' own home) is locked. Walk up to the
// front door, or round to the back door, and kick it in: Cal squares up and puts his boot through it, once, twice,
// sometimes three times, until it bursts open against the wall in a shower of splinters (or comes clean off its
// hinges and slams down flat in the hall), and in he goes. The door stays broken (on both sides: the leaf you see
// from inside is the same one) until it's boarded up and mended a couple of days later.
//
// A grow house: one time in four there's nobody in; otherwise the gardener and, often, the muscle minding the crop.
// They heard the door: they come for you, room to room and up and down the stairs, and fight. Fists and blades up
// close (the street's brawling, brawl.js: their punches are telegraphed and can be countered), and now and then one
// with a pistol who stands off and shoots. Shoot them, or put them down with your fists and boots. They don't ring
// the police. Then cut the plants, bag them and get out (growHouses.js), front door or back.
//
// An ordinary house: about a third of the time the family's in (more at night). They hide, or try to get out, and one
// of them gets on the phone to the police: put them down before the call goes through, or be quick. Then search the
// place: drawers, wardrobes, bedside tables, the dressing table, the desk, the kitchen cupboards. Cash goes in your
// pocket; jewellery, watches, laptops, consoles, phones and handbags go in the rucksack and are sold to the same
// buyers who take the weed (growHouses.js). A neighbour who sees you kick a door in rings it in too.
//
// Die with any of it on you and it's gone, with half your cash (wanted.js respawn: deathLoss): bank it on the way.
import * as THREE from 'three/webgpu';
import { People } from './characters.js';
import { breakable, lived, kicksFor, KICK_AT, DOOR_FIX_DAYS, growCrew, residentsHome, PISTOL, WEAPON_HIT, searchFind, SEARCH_SPOT, SPOT_NAME, SEARCH_SECS, CARRY_GOODS, FENCE_RATE, mulberry } from './breakInData.js';
import { doorMeshes } from './doorModel.js';
import { doorOf } from './interiorPlan.js';
import { cash } from './food.js';

const DAY = 86400, OPEN = 1.62, KICK_GAP = 0.95;
const money = n => '£' + Math.round(n).toLocaleString('en-GB');
const pick = a => a[Math.floor(Math.random() * a.length)];
const LINES = {
  crew: ['Wrong house, mate!', 'Get him!', 'You\'re dead, you are!', 'Who sent you?', 'You\'ve picked the wrong gaff!', 'Oi! Get out!'],
  shoot: ['Back off or I\'ll drop you!', 'I\'ll do it! I swear!', 'Come on then!'],
  resident: ['Please! Take what you want!', 'Don\'t hurt us!', 'Get out of my house!', 'Please, we\'ve got kids!', 'There\'s money in the drawer, just go!'],
  calling: ['Police, please. Someone\'s broken into my house!', 'There\'s a man in the house! Hurry!', 'Police! He kicked the door in!'],
};

// ---------------------------------------------------------------- the door itself (interiors.js outsideBits)
// a door's leaf on its hinge: pivot at the hinge (x -w/2), yaw swings it in (toward -z, into the house); tilt lays it
// down flat on its face from its bottom edge (off its hinges)
export function hingedLeaf(parts, w) {
  const pivot = new THREE.Group(), tilt = new THREE.Group(), body = new THREE.Group();
  pivot.position.set(-w / 2, 0, 0.0225); body.position.set(w / 2, 0, -0.0225);
  for (const m of doorMeshes(parts)) body.add(m);
  pivot.add(tilt); tilt.add(body);
  return { pivot, tilt, ang: 0, vel: 0, want: 0, fall: 0, fallV: 0, off: false };
}
// how the leaf rests for a door's saved state (null: shut)
export function restLeaf(L, d) {
  L.vel = 0; L.fallV = 0;
  if (!d) { L.ang = L.want = 0; L.fall = 0; L.off = false; }
  else if (d.off) { L.off = true; L.ang = L.want = d.yaw ?? 0.12; L.fall = Math.PI / 2; }
  else { L.off = false; L.ang = L.want = d.open ? 1.1 : OPEN; L.fall = 0; }
  poseLeaf(L);
}
function poseLeaf(L) {
  L.pivot.rotation.y = L.ang; L.tilt.rotation.x = -L.fall;
  // flat on the floor: lifted by half its thickness, and slid in off the threshold
  const k = L.fall / (Math.PI / 2);
  L.tilt.position.set(0, 0.03 * k, -0.06 * k);
}
function stepLeaf(L, dt) {
  if (L.off) {
    if (L.fall < Math.PI / 2) { L.fallV += 11 * dt; L.fall += L.fallV * dt; if (L.fall >= Math.PI / 2) { L.fall = Math.PI / 2; L.fallV = -L.fallV * 0.18; if (Math.abs(L.fallV) < 0.4) L.fallV = 0; } }
    else if (L.fallV < 0) { L.fall += L.fallV * dt; L.fallV += 11 * dt; if (L.fall >= Math.PI / 2) { L.fall = Math.PI / 2; L.fallV = 0; } }
    L.ang += (L.want - L.ang) * Math.min(1, dt * 6);
  } else {
    // a spring to where it's going, a bounce off the wall (or off the frame when it's shut)
    L.vel += ((L.want - L.ang) * 40 - L.vel * 5) * dt; L.ang += L.vel * dt;
    if (L.ang > OPEN + 0.02) { L.ang = OPEN + 0.02; L.vel = -Math.abs(L.vel) * 0.35; }
    if (L.ang < 0) { L.ang = 0; L.vel = Math.abs(L.vel) * 0.25; }
  }
  poseLeaf(L);
  return Math.abs(L.vel) > 0.01 || Math.abs(L.want - L.ang) > 0.002 || (L.off && L.fall < Math.PI / 2 - 1e-3) || L.fallV !== 0;
}

export class BreakIns {
  constructor(G) { this.G = G; this.job = null; this.calls = []; this._v = new THREE.Vector3(); this._d = new THREE.Vector3(); }
  get I() { return this.G.interiors; }
  get st() {
    const me = this.G.brothers.me, s = me.breakin ||= {};
    s.doors ||= {}; s.visit ||= {}; s.goods ||= []; s.searched ||= {};
    return s;
  }
  now() { return this.G.world?.s?.t ?? 0; }
  hour() { return this.G.world?.hours?.() ?? 12; }
  // a site's door: { t, off, yaw, open } once kicked in (or opened from inside), null while it's locked. Mended (and
  // the house as it was: searched spots, who's in) DOOR_FIX_DAYS on
  door(s, back = false) {
    const D = this.st.doors[s.id]; if (!D) return null;
    const t = Math.max(D.f?.t ?? -1e12, D.b?.t ?? -1e12);
    if (this.now() - t > DOOR_FIX_DAYS * DAY) { delete this.st.doors[s.id]; delete this.st.searched[s.id]; return null; }
    return back ? D.b || null : D.f || null;
  }
  isOpen(s) { return !!(this.door(s, false) || this.door(s, true)); }

  // ---------------------------------------------------------------- outside: the prompts at the doors
  // interiors.js asks, in place of Enter, for a house you can break into (back: at its back door)
  promptAt(s, back) {
    if (back && !s.backX) return null;
    if (this.job?.kind === 'kick' && this.job.s === s) return { text: this.job.done >= 0 ? 'You’re in' : 'Kicking it in…', act: 'none', site: s, busy: true };
    const d = this.door(s, back);
    if (d) return { text: back ? 'Go in the back door' : (d.open ? 'Go in' : 'Go in (the door’s kicked in)'), act: back ? 'enterBack' : 'enter', site: s };
    return { text: back ? 'Kick the back door in' : 'Kick the door in', act: back ? 'kickBack' : 'kick', site: s };
  }
  // the back door you're standing at, if any (outside)
  backNear(me) {
    let best = null, bd = 1.7;
    for (const s of this.I.sites) {
      if (s.bx == null || s.razed) continue;
      const d = Math.hypot(s.bx - me.x, s.bz - me.z); if (d < bd && Math.abs((s.bgy ?? me.y) - me.y) < 2) { bd = d; best = s; }
    }
    return best ? { s: best, d: bd } : null;
  }
  act(p) {
    if (p.act === 'kick' || p.act === 'kickBack') { this.kick(p.site, p.act === 'kickBack'); return true; }
    if (p.act === 'enterBack') { this.I.enter(p.site, 'back'); return true; }
    if (p.act === 'leaveBack') { this.I.leave(p.site, 'back'); return true; }
    if (p.act === 'search') { this.startSearch(p); return true; }
    return false;
  }

  // ---------------------------------------------------------------- kicking it in
  kick(s, back) {
    const G = this.G, B = G.brothers, me = B.me; if (this.job) return;
    // squared up to the door, a stride back from it
    const n = this.I.near.get(s.id), face = back ? (s.bface ?? s.D + (s.door?.wall || 0)) : -(s.door?.wall || 0);
    const lx = back ? s.backX : s.plan.site.doorX, out = back ? 0.95 : -0.95;
    const [wx, wz] = this.I.toWorld(s, lx, face), [px, pz] = this.I.toWorld(s, lx, face + out);
    me.x = px; me.z = pz; const g = G.tiles.ground(px, pz, me.y + 1); if (g != null) me.y = g;
    me.heading = Math.atan2(wz - pz, wx - px); B.vel.x = B.vel.z = 0;
    B.cam.yaw = me.heading + Math.PI + (back ? 0.5 : -0.5); B.cam.pitch = 0.18;
    this.job = { kind: 'kick', s, back, t: 0, n: kicksFor(s, back), k: 0, at: KICK_AT, next: 0, leaf: back ? n?.backLeaf : n?.leaf, wx, wz, done: -1 };
    if (!s.grow) G.wanted?.crime?.(wx, wz, 1, 'a break-in', 30, 9, 'burglary');   // (a neighbour who sees it rings it in; nobody minding a grow does)
  }
  // while kicking: Cal stays put (player.js asks first thing, as it does wanted.holding)
  holdStep(dt) {
    const J = this.job; if (J?.kind !== 'kick') return false;
    const G = this.G, B = G.brothers, me = B.me, a = B.actor[B.active];
    B.speedNow = 0; a.speed = 0; a.running = false; a.t += dt;
    a.x = me.x; a.y = me.y; a.z = me.z; a.heading = me.heading; a.pose = 'idle'; a.visible = true;
    B.followCam(dt, me.x, me.y + 1.5, me.z, 3.3, null, 1, 0.4);
    return true;
  }
  kickStep(dt) {
    const J = this.job, G = this.G, B = G.brothers, me = B.me, a = B.actor[B.active], s = J.s;
    J.t += dt;
    if (J.k < J.n && J.t >= J.next && !J.swung) { J.swung = true; a.kickT = 0.8; a.kickClip = 'front_kick_02'; G.audio?.play?.('swing', me.x, me.y + 1, me.z, 0.25); }
    if (J.k < J.n && J.t >= J.at) {
      J.k++; J.swung = false;
      const last = J.k >= J.n, L = J.leaf, x = J.wx, z = J.wz, y = me.y + 0.9;
      G.audio?.play?.('kick', x, y, z, 0.9); G.audio?.shot?.('wood', x, z, last ? 1.4 : 0.9, y); G.audio?.shot?.('thud', x, z, last ? 1.1 : 0.7, y);
      G.haptics?.rumble?.(last ? 1 : 0.6, last ? 0.8 : 0.4, last ? 260 : 140);
      if (G.combat?.s) G.combat.s[B.active].shake += last ? 0.7 : 0.35;
      const D = G.breakables?.debris, fx = Math.cos(me.heading), fz = Math.sin(me.heading);
      if (last) {
        // it goes: open against the wall, or (two times in five) clean off its hinges and down flat in the hall
        const off = Math.random() < 0.4, rec = { t: this.now(), off, yaw: off ? (Math.random() - 0.5) * 0.5 : undefined };
        (this.st.doors[s.id] ||= {})[J.back ? 'b' : 'f'] = rec;
        this.st.visit[s.id] = (this.st.visit[s.id] || 0) + (this.isOpenOther(s, J.back) ? 0 : 1);
        if (L) { if (off) { L.off = true; L.want = rec.yaw; L.fallV = 1.5; } else { L.want = OPEN; L.vel = 16; } }
        D?.burst('splinter', 14, x, y, z, fx * 4.5, 1.2, fz * 4.5, 2.2);
        D?.burst('chip', 10, x, y + 0.3, z, fx * 3, 1.5, fz * 3, 2.5);
        G.fightFx?.dustAt?.(x + fx * 0.6, me.y + 0.2, z + fz * 0.6, 1.2);
        G.slowmo = Math.max(G.slowmo || 0, 0.18);
        J.done = J.t;
        this.alarm(s);
      } else {
        if (L) L.vel = 3.2;   // it shudders in its frame and holds
        D?.burst('splinter', 3, x, y, z, fx * 2, 0.8, fz * 2, 1.2);
        G.hud?.toast?.(J.k === 1 ? 'It holds. Again!' : 'Nearly…', 1.2);
        J.next = J.at + KICK_GAP - KICK_AT; J.at += KICK_GAP;
        if (J.k === 1 && s.grow) this.alarm(s);   // (they've heard it)
      }
    }
    if (J.done >= 0 && J.t > J.done + 0.75) {
      this.job = null;
      this.I.enter(s, J.back ? 'back' : 'front', true);
    }
  }
  isOpenOther(s, back) { return !!this.door(s, !back); }
  // the house knows you're coming: a grow's crew comes for you; a family panics and rings the police
  alarm(s) { (this.alarmed ||= new Map()).set(s.id, this.G.time); }

  // ---------------------------------------------------------------- the people inside
  // interiors.js peopleOf, for a house you can break into
  people(b) {
    if (this.G.royale?.active) return [];   // (v1.7.22: Drop Zone: the houses are empty)
    const s = b.site, v0 = this.st.visit[s.id] || 0;
    if (b.crew && b.crewV === v0) return b.crew;
    b.crewV = v0; b.nav = null; b.searchSpots = null;
    const out = b.crew = [];
    if (s.gutted) return out;   // (v1.7.21: a rocket through it: nobody left alive in there: houseBlast.js)
    // (v1.7.21) who's in before anyone's been in (seen through the windows; or walked in on, in a house opened on the way)
    // is who you find when you first break in: the same family as that first visit
    const v = Math.max(1, v0);
    const G = this.G, I = this.I, P = b.plan, R = mulberry((s.seed || s.id) * 31 + v * 7919);
    const lvlOf = name => P.levels.find(lv => lv.rooms.some(r => r.name === name));
    const spotIn = (r, k = 0) => {
      const cx = (r.x0 + r.x1) / 2 + (R() - 0.5) * Math.max(0, r.x1 - r.x0 - 1.4), cy = (r.y0 + r.y1) / 2 + (R() - 0.5) * Math.max(0, r.y1 - r.y0 - 1.4);
      const lv = P.levels[r.lv]; const [x, y] = P.collide(cx + k * 0.6, cy, 0.3, lv.h + 0.1); return [x, y, lv];
    };
    const person = (id, r, extra) => {
      const [lx, ly, lv] = spotIn(r, out.length % 2 ? 1 : -1), [x, z] = I.toWorld(s, lx, ly), y = b.floor0 + lv.h;
      const a = { id: `${id}-${s.id}-${v}`, x, y, z, heading: R() * 6.283, look: { ...People.randomLook(R), umbrella: 0, bag: false }, visible: true, speed: 0, speedNow: 0, t: R() * 9, phase: 0, pose: 'idle', lv: lv.i, floorY: y, room: b, ...extra };
      out.push(a); return a;
    };
    if (s.grow) {
      if (!G.grow?.growing(s)) return out;   // (stripped: nobody minding an empty house)
      const crew = growCrew(s.id, v);
      // the gardener up with the plants (in the biggest grow room, as growHouses.js had them); the muscle downstairs
      let groom = null; for (const lv of P.levels) for (const r of lv.rooms) if (r.grow && (!groom || (r.plants || 0) > (groom.plants || 0))) groom = r;
      const down = P.levels[0].rooms.filter(r => /living|dining|kitchen|hall/.test(r.name));
      crew.forEach((c, k) => {
        const r = c.role === 'grower' && groom ? groom : down[k % Math.max(1, down.length)] || P.levels[0].rooms[0];
        const a = person(c.role + k, r, { foe: true, hostile: true, crew: true, role: c.role, weapon: c.weapon, hitMul: WEAPON_HIT[c.weapon] ?? 1, hp: c.role === 'muscle' ? 120 : 100 });
        a.look.hood = R() < 0.6; a.look.cap = !a.look.hood && R() < 0.5;
        if (c.role === 'muscle') { a.look.top = pick([0x1d1f22, 0x2a2d31, 0x3a3326, 0x23262b]); a.look.legs = 0x1d1f22; }
      });
    } else {
      const n = residentsHome(s.id, v, this.hour()), night = this.hour() < 6.5 || this.hour() > 22;
      const beds = P.levels.flatMap(lv => lv.rooms.filter(r => /^bed/.test(r.name))), downR = P.levels[0].rooms.filter(r => /living|kitchen|dining/.test(r.name));
      for (let k = 0; k < n; k++) {
        const r = (night ? beds[k % Math.max(1, beds.length)] : downR[k % Math.max(1, downR.length)]) || P.levels[0].rooms[0];
        person('resident' + k, r, { resident: true, hp: 100 });
      }
    }
    return out;
  }
  // where a person is in the plan: local x, y, the level, the room
  where(b, a) {
    const [lx, ly] = this.I.toLocal(b.site, a.x, a.z), li = b.plan.levelAt(a.y - b.floor0 + 0.2);
    const lv = b.plan.levels[li], r = lv.rooms.find(q => lx >= q.x0 - 0.05 && lx <= q.x1 + 0.05 && ly >= q.y0 - 0.05 && ly <= q.y1 + 0.05) || null;
    return { lx, ly, li, r };
  }
  // ---------------------------------------------------------------- finding the way round a house
  // the rooms as a graph: doorways and archways between rooms on a floor, open-plan rooms that run into each other,
  // and the stairs between floors. Each link: the room it goes to and the points to walk through (in the plan's
  // frame, with the level of each)
  nav(b) {
    if (b.nav) return b.nav;
    const P = b.plan, links = new Map(), key = r => r.lv + ':' + r.name;
    const add = (r1, r2, pts) => { (links.get(key(r1)) || links.set(key(r1), []).get(key(r1))).push({ to: r2, pts }); };
    const roomAt = (lv, x, y) => lv.rooms.find(q => x >= q.x0 - 0.02 && x <= q.x1 + 0.02 && y >= q.y0 - 0.02 && y <= q.y1 + 0.02);
    for (const lv of P.levels) {
      for (const w of lv.walls) {
        if (w.outer || w.rooms.length < 2) continue;
        for (const o of w.open) {
          if (o.bot > 0.3 || (o.kind !== 'door' && o.kind !== 'arch')) continue;
          const u = (o.a + o.b) / 2, [r1, r2] = w.rooms, p1 = w.o === 'h' ? [u, w.c + w.sides[0] * 0.45] : [w.c + w.sides[0] * 0.45, u], p2 = w.o === 'h' ? [u, w.c + w.sides[1] * 0.45] : [w.c + w.sides[1] * 0.45, u];
          add(r1, r2, [[...p1, lv.i], [...p2, lv.i]]); add(r2, r1, [[...p2, lv.i], [...p1, lv.i]]);
        }
      }
      // open plan: rooms of a group with no wall between them
      for (const r1 of lv.rooms) for (const r2 of lv.rooms) {
        if (r1 === r2 || r1.group !== r2.group) continue;
        const ox0 = Math.max(r1.x0, r2.x0), ox1 = Math.min(r1.x1, r2.x1), oy0 = Math.max(r1.y0, r2.y0), oy1 = Math.min(r1.y1, r2.y1);
        if (ox1 - ox0 > 0.6 && Math.abs(oy1 - oy0) < 0.03) add(r1, r2, [[(ox0 + ox1) / 2, oy0, lv.i]]);
        else if (oy1 - oy0 > 0.6 && Math.abs(ox1 - ox0) < 0.03) add(r1, r2, [[ox0, (oy0 + oy1) / 2, lv.i]]);
      }
    }
    for (const st of P.stairs) {
      const lv0 = P.levels[st.lv], lv1 = P.levels[st.lv + 1]; if (!lv1) continue;
      const along = st.dir === 'y', up = st.up > 0, c = along ? (st.x0 + st.x1) / 2 : (st.y0 + st.y1) / 2;
      const lo = along ? (up ? [c, st.y0 - 0.35] : [c, st.y1 + 0.35]) : (up ? [st.x0 - 0.35, c] : [st.x1 + 0.35, c]);
      const hi = along ? (up ? [c, st.y1 + 0.35] : [c, st.y0 - 0.35]) : (up ? [st.x1 + 0.35, c] : [st.x0 - 0.35, c]);
      const r0 = roomAt(lv0, lo[0], lo[1]), r1 = roomAt(lv1, hi[0], hi[1]);
      if (r0 && r1) { add(r0, r1, [[...lo, lv0.i], [...hi, lv1.i]]); add(r1, r0, [[...hi, lv1.i], [...lo, lv0.i]]); }
    }
    return (b.nav = { links, key });
  }
  // the points to walk through from room a to room b (breadth first), or null
  route(b, from, to) {
    if (!from || !to) return null;
    const N = this.nav(b), seen = new Map([[N.key(from), null]]), q = [from];
    while (q.length) {
      const r = q.shift(); if (r === to) break;
      for (const L of N.links.get(N.key(r)) || []) { const k = N.key(L.to); if (seen.has(k)) continue; seen.set(k, { r, L }); q.push(L.to); }
    }
    if (!seen.has(N.key(to))) return null;
    const pts = []; let k = N.key(to);
    while (seen.get(k)) { const { r, L } = seen.get(k); pts.unshift(...L.pts); k = N.key(r); }
    return pts;
  }
  // a step toward (tx, ty) on level li at speed sp: round the walls, up and down the stairs
  stepTo(b, a, tx, ty, sp, dt) {
    const I = this.I, s = b.site, [lx, ly] = I.toLocal(s, a.x, a.z), dx = tx - lx, dy = ty - ly, d = Math.hypot(dx, dy);
    if (d < 0.05) return true;
    const k = Math.min(d, sp * dt), hRel = a.y - b.floor0;
    let [nx, ny] = b.plan.collide(lx + dx / d * k, ly + dy / d * k, 0.26, hRel);
    const [x, z] = I.toWorld(s, nx, ny);
    a.heading = Math.atan2(z - a.z, x - a.x); a.x = x; a.z = z;
    a.y = b.floorAt(x, z, a.y + 0.45); a.floorY = a.y; a._x = a.x; a._z = a.z;
    a.speedNow = sp; a.pose = 'walk'; a.running = sp > 3; a.phase = ((a.phase || 0) + dt * sp * (sp > 3 ? 2.6 : 3.4)) % 6.283;
    return d < 0.3;
  }
  // a clear line between two people in here (the same floor, no wall between)
  sees(b, a, me) {
    const wa = this.where(b, a), wm = this.where(b, me);
    if (wa.li !== wm.li) return false;
    return b.plan.ray(wa.lx, wa.ly, wm.lx, wm.ly, a.y - b.floor0 + 1.3) > 0.98;
  }
  // per frame, in a house you've broken into: the crew come for you, the family hide and ring the police
  tend(b, dt) {
    const G = this.G, me = G.brothers.me, s = b.site, crew = this.people(b);
    if (!crew.length) return;
    const alarmAt = this.alarmed?.get(s.id) ?? -1e9;
    for (const a of crew) {
      a.t += dt;
      // (a family member who got out of the door: they ring the police from the street)
      if (a.resident && a.gone && !a.escaped) { a.escaped = true; const [x, z] = this.I.toWorld(s, s.plan.site.doorX, -1); G.wanted?.reportIn?.(x, z, 1, `a break-in at ${s.street || 'a house'}`, 6); G.hud?.toast?.('One of them got out: they’ll be ringing the police', 3); }
      if (a.dead || a.gone) { if (G.brawl?.fighters.has(a)) G.brawl.stop(a, false); continue; }
      if (a.impact) continue;   // (knocked about: indoorHurt.js and peds.js have them till they're up)
      const d = Math.hypot(a.x - me.x, a.z - me.z), sameFloor = Math.abs(a.y - me.y) < 1.3, sees = sameFloor && d < 18 && this.sees(b, a, me);
      if (a.resident) { this.resident(b, a, dt, d, sees, alarmAt); continue; }
      // the crew: on to you once they've heard the door (a moment to react), or seen you
      if (!a.alert) {
        if (G.time - alarmAt > 0.6 + (a.lv ? 1.2 : 0.4) * (a.role === 'grower' ? 2 : 1) && G.time - alarmAt < 600 || sees && d < 9) { a.alert = true; this.say(a, a.weapon === 'pistol' ? 'shoot' : 'crew'); }
        else { a.pose = 'idle'; a.speedNow = 0; continue; }
      }
      const B = G.brawl;
      // the pistol: stand off and shoot while there's a clear line, otherwise close in
      if (a.weapon === 'pistol' && sees && d < PISTOL.range && d > 1.6 && !G.wanted?.holding?.()) {
        if (B?.fighters.has(a)) B.stop(a, false);
        a.pose = 'aim'; a.speedNow = 0; a.heading = Math.atan2(me.z - a.z, me.x - a.x);
        if ((a.nextShot ??= G.time + 0.6) <= G.time) {
          a.nextShot = G.time + PISTOL.gap[0] + Math.random() * (PISTOL.gap[1] - PISTOL.gap[0]);
          const mv = G.brothers.speedNow || 0, p = Math.max(0.12, PISTOL.hit - d * 0.012 - mv * 0.04);
          G.wanted?.shoot?.(a.x + Math.cos(a.heading) * 0.5, a.y + 1.4, a.z + Math.sin(a.heading) * 0.5, me, null, Math.random() < p, PISTOL.dmg[0] + Math.random() * (PISTOL.dmg[1] - PISTOL.dmg[0]));
          G.events?.emit?.('gunfire', { x: a.x, z: a.z, npc: true });
        }
        continue;
      }
      // close enough with a clear line: fists (and their blade) up, the street's brawling (brawl.js)
      if (sees && d < 2.6) { if (!B?.fighters.has(a)) B?.engage?.(a); continue; }
      if (B?.fighters.has(a)) { if (d > 3.4 || !sees) B.stop(a, false); else continue; }
      this.chase(b, a, me, dt);
    }
    this.calling(dt);
  }
  // after you: through the rooms to wherever you are
  chase(b, a, me, dt) {
    const wa = this.where(b, a), wm = this.where(b, me);
    if (wa.li === wm.li && (wa.r === wm.r || this.sees(b, a, me))) { this.stepTo(b, a, wm.lx, wm.ly, 3.6, dt); a.path = null; return; }
    if (!a.path || (a.pathT -= dt) <= 0 || a.pathTo !== wm.r) { a.path = this.route(b, wa.r, wm.r); a.pathTo = wm.r; a.pathT = 1.2; a.pi = 0; }
    const P = a.path;
    if (!P || a.pi >= P.length) { this.stepTo(b, a, wm.lx, wm.ly, 3.2, dt); return; }
    const [tx, ty] = P[a.pi];
    if (this.stepTo(b, a, tx, ty, 3.4, dt)) a.pi++;
  }
  // a family: hide from you, one of them on the phone to the police; up close, begging
  resident(b, a, dt, d, sees, alarmAt) {
    const G = this.G, me = G.brothers.me;
    if (a.indoor && a.scared) return;   // (shot at: indoorHurt.js has them running or cowering)
    if (G.time - alarmAt < 900 || sees) {
      if (!a.alert) {
        a.alert = true; a.reactT = 0;
        // the first of them to know rings the police (unless someone already is)
        if (!this.calls.some(c => c.b === b)) { a.onPhone = true; this.calls.push({ b, a, t: 0, at: 16 + Math.random() * 10 }); }
      }
      a.heading = Math.atan2(a.z - me.z, a.x - me.x);   // turned away
      a.speedNow = 0;
      a.pose = a.onPhone ? 'phone' : 'shelter';
      if (sees && d < 4 && G.time - (a.said || 0) > 7) { a.said = G.time; this.say(a, 'resident'); a.heading = Math.atan2(me.z - a.z, me.x - a.x); a.pose = 'hands'; }
    } else { a.pose = 'idle'; a.speedNow = 0; }
  }
  // the 999 calls: through, unless the caller's been put down (or the call's done) first
  calling(dt) {
    const G = this.G;
    for (let i = this.calls.length - 1; i >= 0; i--) {
      const c = this.calls[i]; c.t += dt;
      if (c.a.dead || c.a.impact || c.a.gone || c.a.down) { this.calls.splice(i, 1); if (!c.a.gone) G.hud?.toast?.('The phone goes dead.', 2); continue; }
      if (c.t === dt) G.hud?.toast?.(`Resident: “${pick(LINES.calling)}”`, 3.5);
      if (c.t >= c.at) {
        this.calls.splice(i, 1); c.a.onPhone = false;
        const s = c.b.site, [x, z] = this.I.toWorld(s, s.plan.site.doorX, -1);
        G.wanted?.reportIn?.(x, z, 1, `a break-in at ${s.street || 'a house'}`, 2);
        G.hud?.banner?.('They’ve rung the police: get out', 'pursuit', 3.5);
      }
    }
  }
  say(a, k) { this.G.hud?.toast?.(`${a.resident ? 'Resident' : a.role === 'grower' ? 'Grower' : 'Heavy'}: “${pick(LINES[k])}”`, 2.8); }

  // ---------------------------------------------------------------- searching an ordinary house
  spots(b) {
    if (b.searchSpots) return b.searchSpots;
    const P = b.plan, out = [];
    P.items.forEach((it, k) => { const w = SEARCH_SPOT[it.type]; if (w) out.push({ k, it, where: w, h: P.levels[it.lv].h, name: SPOT_NAME[it.type] || 'it' }); });
    return (b.searchSpots = out);
  }
  searched(s) { const S = this.st.searched; return (S[s.id] ||= []); }
  nearSpot(b, me) {
    const [lx, ly] = this.I.toLocal(b.site, me.x, me.z), hy = me.y - b.floor0, done = this.searched(b.site);
    let best = null, bd = 1e9;
    for (const sp of this.spots(b)) {
      if (Math.abs(hy - sp.h) > 0.9 || done.includes(sp.k)) continue;
      const it = sp.it, r = Math.max(it.w || 0.5, it.d || 0.5) / 2 + 0.75, d = Math.hypot(lx - it.x, ly - it.y);
      if (d < r && d < bd) { bd = d; best = sp; }
    }
    return best;
  }
  // inside a house you can break into (interiors.js asks before the house's own prompts)
  prompt(b, me) {
    const s = b.site, P = b.plan, [lx, ly] = this.I.toLocal(s, me.x, me.z);
    if (P.back && Math.hypot(lx - P.back.x, ly - P.back.y) < 1.2 && me.y - b.floor0 < 0.8) return { text: 'Leave by the back door', act: 'leaveBack', site: s };
    if (s.grow) return null;
    const J = this.job;
    if (J?.kind === 'search' && J.b === b) return { text: `Searching ${J.sp.name}… ${Math.round(J.t / SEARCH_SECS * 100)}%`, act: 'none', site: s, busy: true };
    const sp = this.nearSpot(b, me);
    if (sp) return { text: `Search ${sp.name}`, act: 'search', site: s, spot: sp };
    return null;
  }
  startSearch(p) {
    const b = this.I.at(this.G.brothers.me); if (!b || this.job) return;
    this.job = { kind: 'search', b, sp: p.spot, t: 0 };
    this.G.audio?.shot?.('wood', this.G.brothers.me.x, this.G.brothers.me.z, 0.35);
  }
  searchStep(dt) {
    const J = this.job, G = this.G, me = G.brothers.me, b = this.I.at(me);
    const [lx, ly] = b === J.b ? this.I.toLocal(b.site, me.x, me.z) : [0, 0], it = J.sp.it;
    if (b !== J.b || Math.hypot(lx - it.x, ly - it.y) > Math.max(it.w || 0.5, it.d || 0.5) / 2 + 1.2) { this.job = null; this.G.hud?.toast?.('You walked off.', 1.4); return; }
    J.t += dt;
    const A = G.brothers.actor[G.brothers.active]; A.pose = 'idle';
    if (J.t < SEARCH_SECS) return;
    this.job = null;
    this.searched(b.site).push(J.sp.k);
    const P = b.plan, nice = P.style?.nice ? 1 : b.site.kind === 'detached' || b.site.kind === 'cottage' ? 0.5 : 0;
    const found = searchFind(J.sp.where, Math.random, nice), st = this.st;
    // The existing search ledger records each drawer once. Keep arena kits independent.
    if(!G.royale?.active && !G.shipment?.active){
      const first=this.searched(b.site).length===1;
      const roll=Math.random();
      if(first || roll<.19){
        const pick=Math.random();
        if(pick<.28 && !(me.houseVest>0)){
          me.houseVest=45;
          G.hud?.toast?.('Body armour equipped',2);
          found.push({equipped:'a protective vest'});
        }else if(pick<.52 && G.combat){
          const key=Math.random()<.68?'pistol':'uzi';
          G.combat.select(key);
          const state=G.combat.s[G.brothers.active],weapon=G.combat.weapon(G.brothers.active);
          if(weapon?.key===key){
            state.mag[key]=weapon.mag;
            found.push({equipped:weapon.name+' with a fresh magazine'});
          }
        }else{
          const pieces=[['signet','Signet ring',110],['chain','Silver chain',155],['bracelet','Gold bracelet',215]];
          const [key,name,value]=pieces[Math.floor(Math.random()*pieces.length)];
          found.push({key,name,value});
        }
      }
    }
    if (!found.length) { G.hud?.toast?.(`Nothing in ${J.sp.name}.`, 1.8); return; }
    const got = [];
    for (const f of found) {
      if(f.equipped){got.push(f.equipped);continue}
      if (f.cash) { me.cash = Math.round((cash(me) + f.value) * 100) / 100; got.push(`${money(f.value)} cash`); continue; }
      if (st.goods.length >= CARRY_GOODS) { got.push(`a ${f.name.toLowerCase()} (no room in the bag)`); continue; }
      st.goods.push({ key: f.key, name: f.name, value: f.value }); got.push(`${/^[aeiou]/i.test(f.name) ? 'an' : 'a'} ${f.name.toLowerCase()} (worth about ${money(f.value)})`);
    }
    G.audio?.play?.('Car_Trunk_Open', me.x, me.y + 1, me.z, 0.18);
    G.hud?.banner?.(`Found ${got.join(' and ')}`, 'clear', 3.5);
    G.save?.now?.();
  }
  // what the goods you're carrying fetch from a buyer (pay: the buyer's rate)
  goodsValue(pay = 1) { return this.st.goods.reduce((k, g) => k + Math.round(g.value * FENCE_RATE * pay), 0); }
  sellGoods(pay = 1) { const v = this.goodsValue(pay), n = this.st.goods.length; this.st.goods.length = 0; return { v, n }; }

  // ---------------------------------------------------------------- dying (wanted.js respawn)
  // everything carried goes: the goods, the weed (cut and bagged); returns what went, for the banner
  dropAll() {
    const st = this.st, g = this.G.brothers.me.grow || {}, n = st.goods.length, bags = (g.bags || 0), loose = (g.loose || 0);
    st.goods.length = 0; g.bags = 0; g.loose = 0;
    if (this.job) this.job = null;
    return { goods: n, bags, loose };
  }

  // ---------------------------------------------------------------- per frame
  update(dt) {
    const G = this.G, I = this.I; if (!I?.ready) return;
    const me = G.brothers.me;
    if (this.job?.kind === 'kick') this.kickStep(dt);
    else if (this.job?.kind === 'search') this.searchStep(dt);
    const b = I.at(me);
    // (out of the house mid-fight: a crew's fists stay inside it, they don't brawl you down the street)
    const BR = G.brawl; if (BR?.fighters.size) for (const a of BR.fighters) if (a.crew && a.room !== b) BR.stop(a, false);
    if (b && lived(b.site)) this.tend(b, dt);
    else if (this.calls.length) this.calling(dt);
    // the doors near you: swinging, falling
    const inB = I.at(me)?.site?.id;
    I.near.forEach((n, id) => {
      for (const L of [n.leaf, n.backLeaf]) if (L && L.moving) L.moving = stepLeaf(L, dt);
      // (the hall behind an open door, from outside: interiors.js doorHole; inside, the real one's there)
      for (const L of [n.leaf, n.backLeaf]) if (L?.hole) L.hole.visible = inB !== id && (L.ang > 0.02 || L.off);
      if (n.leaf && this.job?.leaf === n.leaf) n.leaf.moving = true;
      if (n.backLeaf && this.job?.leaf === n.backLeaf) n.backLeaf.moving = true;
      void id;
    });
  }
}
