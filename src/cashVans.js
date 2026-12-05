// Cash trucks (v0.95): Sentinel's armoured cash-in-transit trucks doing their rounds between the banks. Every few minutes one
// sets out from somewhere near you (the minimap shows it, a yellow £), drives to a bank, stops outside while a guard
// takes a box in, and goes on to the next.
//  - attack it (ram it, shoot at it) and the crew put their foot down: the van runs, on the roads, flat out, and it
//    fights back. With you behind it, it moves across to block you; draw alongside and it swings into you; sit on its
//    bumper and it brake-checks you. It's twice the weight of a car, so a ram shoves you about, and the crew call it in
//    (two stars)
//  - it's armoured: bullets mostly spark off it (the tyres can go), a big hit at speed dents it, a rocket or a grenade
//    does real damage, and it doesn't catch fire. Its armour (the bar over it) has to go before it stops: it slows as
//    it's hurt, smokes, and limps to a halt. The crew bail out and run (cash guards in Britain are unarmed)
//  - then the back: at the doors on foot, prise them (or shoot the locks off with a gun, quicker). Three stars. The
//    doors swing open on the strongbox; grab the bags, one at a time. One time in four a dye pack goes off in a cloud
//    of pink and spoils some of the notes
//  - lose it (well behind, out of sight for a while) and it gets away
// (v0.99.3) Shoot its tyres out (aim low at the wheels): each one slows it and has it weaving on the rim in a shower of
// sparks, and three of them stop it. Get near one and you're told how; the bar over it shows its armour and its tyres.
// On the run it drives harder, and it'll go through anything in its way (fences, parked cars, the front of a house)
import * as THREE from 'three/webgpu';
import { buildParts, DOOR } from './cashVanModel.js';
import { cash } from './food.js';
import { money } from './counter.js';
import { People } from './characters.js';
import { PACK } from './vehicles.js';

export const VAN = {
  armour: 100,
  ram: { min: 6, k: 1.7 },          // a hit over 6 m/s takes (speed - 6) x 1.7
  bullet: 0.32,                     // per round, scaled by the weapon's damage (a full rifle magazine: a tenth)
  blast: 38,                        // a rocket or a grenade on it
  tyre: 0.16,                       // the chance a round into its side (not aimed at a wheel) bursts a tyre
  tyreHit: 12,                      // (v0.99.3) armour a burst tyre takes off; three flats and it's on its rims and stops
  prise: 9, shoot: 4,               // seconds at the doors: by hand, with a gun
  grab: 1.4, bags: 6, take: [24000, 46000], dye: 0.25,
  every: [170, 290], first: 75,     // seconds between vans
  stop: 16,                         // at each bank
  escape: { far: 260, blind: 22 },  // metres off, seconds out of sight
};
const rnd = ([a, b]) => a + Math.random() * (b - a);
const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
const wrap = a => Math.atan2(Math.sin(a), Math.cos(a));
const ROADS = /footway|path|cycle|pedestrian|steps|track|service/;

export class CashVans {
  constructor(G) {
    this.G = G; this.list = []; this.nextT = VAN.first; this.job = null; this.actors = []; this.parts = []; this.out = [0, 0, 0, 0, 0];
    this._e = new THREE.Euler(); this._q = new THREE.Quaternion(); this._m = new THREE.Matrix4(); this._v = new THREE.Vector3(); this._s = new THREE.Vector3(1, 1, 1);
    // a hit: you in your car into the van, the van into you (carPhysics.js reports both)
    G.events?.on('impact', e => {
      const me = G.brothers?.me, mine = e?.v?.player || (me?.vehicle && e?.v?.id === me.vehicle);
      for (const c of this.list) {
        const v = c.v; if (v.dead) continue;
        if (mine && Math.hypot(e.x - v.x, e.z - v.z) < v.def.L / 2 + 2.2) this.rammed(c, e.speed);
        else if (e.v === v && me?.vehicle && Math.hypot(e.x - (G.brothers.vehicleOf(me)?.x ?? 1e9), e.z - (G.brothers.vehicleOf(me)?.z ?? 1e9)) < 6) this.rammed(c, e.speed * 0.5, true);
      }
    });
  }
  of(v) { return this.list.find(c => c.v === v); }
  // ---------------------------------------------------------------- what hurts it
  rammed(c, speed, byVan = false) {
    if (speed < 2.5) return;
    if (!byVan) { this.alert(c, 'rammed'); if (Math.random() < 0.5) this.G.barks?.say?.(this.cab(c), 'guard_attack'); }
    else if (Math.random() < 0.6) this.G.calVoice?.say?.('cash_rammed');
    if (speed > VAN.ram.min) this.hurt(c, (speed - VAN.ram.min) * VAN.ram.k, 'ram');
    const v = c.v; this.G.haptics?.rumble?.(0.9, 0.7, 220);
    this.G.audio?.shot?.('clang', v.x, v.z, Math.min(1, 0.4 + speed / 25), (v.y || 0) + 1);
  }
  // vehicleFire.js sends a round into an armoured van here (zone: 0 front, 1 rear, 2/3 sides)
  shot(v, zone, w) {
    const c = this.of(v); if (!c) return;
    const k = (w?.damage ?? 30) / 30;
    this.alert(c, 'shot'); this.hurt(c, VAN.bullet * k, 'bullet');
    // sparks off the steel, and now and then a tyre
    const h = v.heading, f = zone === 0 ? 1 : zone === 1 ? -1 : 0, sd = zone === 2 ? -1 : zone === 3 ? 1 : 0;
    const x = v.x + Math.cos(h) * f * v.def.L * 0.45 - Math.sin(h) * sd * v.def.W * 0.5, z = v.z + Math.sin(h) * f * v.def.L * 0.45 + Math.cos(h) * sd * v.def.W * 0.5;
    this.G.breakables?.scrape?.(x, (v.y || 0) + 0.8 + Math.random() * 0.9, z, 0, 0, 7);
    if (Math.random() < 0.5) this.G.audio?.shot?.('iron', x, z, 0.45, (v.y || 0) + 1);
    if (sd && Math.random() < VAN.tyre * k) {
      const i = (sd > 0 ? 1 : 0) + (Math.random() < 0.5 ? 0 : 2); v.flat ||= [0, 0, 0, 0];
      if (!v.flat[i]) { v.flat[i] = 1; this.G.audio?.shot?.('glass', x, z, 0.5, (v.y || 0) + 0.4); this.G.hud?.toast?.('You’ve burst one of the cash truck’s tyres', 2.5); }
    }
  }
  blast(v) { const c = this.of(v); if (!c) return; this.alert(c, 'blast'); this.hurt(c, VAN.blast, 'blast'); this.G.breakables?.scrape?.(v.x, (v.y || 0) + 1, v.z, 0, 0, 12); }
  hurt(c, amount, how) {
    if (c.state === 'stopped' || c.state === 'open' || c.state === 'empty') return;
    c.armour = Math.max(0, c.armour - amount); c.hitT = this.G.time;
    if (c.armour < 45) c.v.smoking = true;
    if (c.armour <= 0) this.disable(c, how);
  }
  // under attack: the crew put their foot down and ring it in
  alert(c, why) {
    if (c.state !== 'rounds' && c.state !== 'stopping' && c.state !== 'atBank') return;
    const G = this.G, v = c.v, me = G.brothers.me;
    if (c.state === 'atBank') { c.guard && (c.guard.run = true); v.parked = false; }
    c.state = 'flee'; c.fleeT = 0; c.blindT = 0; c.L = { stuckT: 0, revT: 0, ramT: 0, ramCool: 0, brakeT: 0, brakeCool: 3, turns: new Map() };
    this.takeWheel(v);
    G.wanted?.setLevel?.(Math.max(2, G.wanted.level || 0), 'Cash truck under attack — the crew have called it in');
    if (G.wanted?.last) { G.wanted.last.x = me.x; G.wanted.last.z = me.z; }
    G.hud?.banner?.(why === 'shot' ? 'The cash truck’s armoured — keep at it, or ram it' : 'The cash truck’s making a run for it — it’s armoured and it fights back', 'pursuit', 4);
    G.calVoice?.say?.('cash_attack', { delay: 0.3, force: true });
    G.barks?.say?.(this.cab(c), 'guard_attack', { force: true });
  }
  // the crew in the cab, as someone to hear (barks.js): at the front of the truck
  cab(c) { const v = c.v, k = c._cab ||= { id: v.id + '-cab', look: { female: false } }; k.x = v.x + Math.cos(v.heading) * 2.3; k.z = v.z + Math.sin(v.heading) * 2.3; k.y = (v.y || 0) + 1.6; return k; }
  disable(c, how) {
    const G = this.G, v = c.v;
    G.calVoice?.say?.('cash_stop', { delay: 0.6, force: true });
    c.state = 'stopping'; c.stopT = 0; v.smoking = true; v.hazard = true;
    G.hud?.banner?.(how === 'blast' ? 'That’s done it — the cash truck’s crippled' : 'The cash truck’s had it — it’s limping to a stop', 'clear', 4);
    G.audio?.packShot?.('collision', v.x, (v.y || 0) + 1, v.z, 0.7);
  }
  takeWheel(v) {
    const G = this.G, ph = G.carDyn.ph(v), sp = v.v || 0;
    ph.vx = Math.cos(v.heading) * sp; ph.vz = Math.sin(v.heading) * sp; ph.w = 0; ph.gear = Math.max(1, ph.gear || 1);
    Object.assign(v, { driven: true, offroad: false, parked: false, crashed: false, hazard: false, dest: null });
    G.carDyn.loose.delete(v);
  }
  // ---------------------------------------------------------------- a van sets out
  banks() { return (this.G.interiors?.sites || []).filter(s => s.kind === 'bank'); }
  // the road node to route to for a bank, and the kerb point outside it to stop at (c.stop)
  roadNode(x, z, c) {
    const net = this.G.net, n = net.nearest(x, z, 120, e => (net.flags[e] & 16) && !ROADS.test(net.classes[net.cls[e]]));
    if (!n) return null;
    if (c) c.stop = [n.x, n.z];
    const a = net.ea[n.e], b = net.eb[n.e], N = net.nodes;
    return Math.hypot(N[a * 3] - x, N[a * 3 + 2] - z) < Math.hypot(N[b * 3] - x, N[b * 3 + 2] - z) ? a : b;
  }
  nextBank(c) {
    const me = this.G.brothers.me, B = this.banks().filter(s => s !== c.bank && !c.done.has(s.id));
    const pool = B.map(s => [s, Math.hypot(s.dx - c.v.x, s.dz - c.v.z), Math.hypot(s.dx - me.x, s.dz - me.z)]).filter(([, d, dm]) => d > 250 && d < 2200 && dm < 1600).sort((a, b) => a[1] - b[1]);
    return pool[0]?.[0] || null;
  }
  // (o.near: metres away, seen or not: the dev menu and the tests)
  spawn(o = {}) {
    const G = this.G, net = G.net, me = G.brothers.me, cam = G.camera.position;
    const B = this.banks(); if (!B.length || G.traffic.hold || !PACK.loaded.has('cashtruck')) return null;
    for (let tries = 0; tries < 16; tries++) {
      const a = Math.random() * Math.PI * 2, r = o.near ? o.near * (0.7 + Math.random() * 0.6) : 230 + Math.random() * 170;
      const n = net.nearest(me.x + Math.cos(a) * r, me.z + Math.sin(a) * r, 100, e => (net.flags[e] & 16) && /primary|secondary|tertiary|trunk|unclassified/.test(net.classes[net.cls[e]]));
      if (!n) continue;
      const gy = G.tiles.ground(n.x, n.z, 60); if (gy == null) continue;
      if (!o.near && Math.hypot(n.x - cam.x, n.z - cam.z) < 200 && G.camInfo?.visible?.(n.x, gy + 1, n.z, 3)) continue;
      const h = n.e * 2 + (net.flags[n.e] & 1 ? 0 : (Math.random() < 0.5 ? 0 : 1));
      const v = G.traffic.spawnAt(h, Math.max(0.5, Math.min((h & 1) ? net.len[n.e] - n.s : n.s, net.len[n.e] - 1)), { kind: 'cashvan', model: 'cashtruck', paint: 0xc9ced4, v: 8 });
      if (!v) continue;
      v.id = 'cashvan-' + (this.seq = (this.seq || 0) + 1); G.traffic.byId.set(v.id, v);
      Object.assign(v, { persistent: true, occupied: true, armoured: true, status: 'rounds', v0f: 0.95 });
      const c = { v, state: 'rounds', armour: VAN.armour, done: new Set(), bank: null, bagsLeft: VAN.bags, take: Math.round(rnd(VAN.take)), born: G.time, parts: null };
      c.bank = this.nextBank(c); if (!c.bank) { G.traffic.remove(v); return null; }
      v.dest = this.roadNode(c.bank.dx, c.bank.dz, c);
      this.list.push(c);
      G.hud?.banner?.(`A Sentinel cash truck is doing its rounds — next stop ${c.bank.name || 'a bank'} (the £ on the map)`, 'clear', 6);
      return c;
    }
    return null;
  }
  remove(c) {
    const G = this.G; G.traffic.remove(c.v); G.carDyn.loose.delete(c.v);
    if (c.parts) { c.parts.grp.removeFromParent(); this.parts.push(c.parts); c.parts = null; }
    if (c.guard) c.guard.gone = true; for (const a of c.crew || []) a.gone = true;
    this.list.splice(this.list.indexOf(c), 1);
  }
  // ---------------------------------------------------------------- the button at its back doors
  rearPoint(v, k = 0.75) { const f = v.def.L / 2 + k; return [v.x - Math.cos(v.heading) * f, v.z - Math.sin(v.heading) * f]; }
  near(me, r = 1.6) {
    let best = null, bd = r;
    for (const c of this.list) { const [x, z] = this.rearPoint(c.v), d = Math.hypot(x - me.x, z - me.z); if (d < bd && Math.abs((c.v.y || 0) - me.y) < 2) { bd = d; best = c; } }
    return best;
  }
  promptFor(me) {
    if (me.vehicle || me.inside) return null;
    const J = this.job;
    if (J) return { text: `${J.kind === 'grab' ? 'Grabbing a bag' : J.gun ? 'Shooting the locks off' : 'Prising the doors'}… ${Math.round(J.t / J.dur * 100)}%`, act: 'none', busy: true };
    const c = this.near(me, 2.4);
    if (!c) {
      // (v0.99.3) close to one on foot that isn't stopped yet: how to stop it
      const f = this.list.find(c => c.state !== 'leaving' && c.state !== 'stopped' && c.state !== 'open' && c.state !== 'empty' && Math.hypot(c.v.x - me.x, c.v.z - me.z) < 14);
      return f ? { text: 'Cash truck — shoot its tyres out or ram it to stop it', act: 'none' } : null;
    }
    if (c.state === 'open') return { text: `Grab the cash (${c.bagsLeft} bag${c.bagsLeft === 1 ? '' : 's'} left)`, act: 'cvGrab', cv: c };
    if (c.state === 'empty') return { text: 'The strongbox (cleaned out)', act: 'none' };
    if (c.state !== 'stopped') return { text: 'Armoured doors (stop the van first)', act: 'none' };
    const gun = this.gun();
    return { text: gun ? 'Shoot the locks off the back doors' : 'Prise open the back doors', act: 'cvBreak', cv: c };
  }
  gun() { const w = this.G.combat?.weapon?.(this.G.brothers.active); return !!w && !w.melee && !w.throwable; }
  act(p) {
    const G = this.G;
    if (p.act === 'cvBreak') { const gun = this.gun(); this.job = { kind: 'break', cv: p.cv, t: 0, dur: gun ? VAN.shoot : VAN.prise, gun, tick: 0 }; return true; }
    if (p.act === 'cvGrab') { this.job = { kind: 'grab', cv: p.cv, t: 0, dur: VAN.grab }; G.audio?.play?.('Car_Trunk_Open', G.brothers.me.x, G.brothers.me.y + 1, G.brothers.me.z, 0.25); return true; }
    return false;
  }
  // ---------------------------------------------------------------- the flight
  // the point `look` metres on along the road it's on, turning at each junction the way that keeps it moving and gets
  // it away from you (decided once per junction, so it doesn't dither)
  roadAhead(c, look, ax, az) {
    const G = this.G, net = G.net, v = c.v, out = this.out;
    const n = net.nearest(v.x, v.z, 30, e => (net.flags[e] & 16) && !/footway|path|cycle|pedestrian|steps/.test(net.classes[net.cls[e]]));
    if (!n) return null;
    const fx = Math.cos(v.heading), fz = Math.sin(v.heading);
    let h = n.e * 2 + (n.dx * fx + n.dz * fz >= 0 ? 0 : 1), s = (h & 1) ? net.len[n.e] - n.s : n.s, left = look;
    const e0 = n.e;
    for (let guard = 0; guard < 8; guard++) {
      const L = net.len[h >> 1];
      if (s + left <= L) { net.at(h, s + left, out); return { x: out[0], z: out[2], dx: out[3], dz: out[4], e: h >> 1, e0, w: net.width[h >> 1] || 7 }; }
      left -= Math.max(0, L - s); const node = net.endNode(h);
      net.at(h, L, out); const hx = out[3], hz = out[4], nx = net.nodes[node * 3], nz = net.nodes[node * 3 + 2];
      let next = c.L.turns.get(node);
      if (next == null || (next >> 1) === (h >> 1)) {
        let bs = -1e9; next = null;
        const legal = net.outD.get(node), cand = [...legal, ...net.inD.get(node).map(x => x ^ 1)];
        for (const h2 of cand) {
          if ((h2 >> 1) === (h >> 1)) continue;
          const c2 = net.classes[net.cls[h2 >> 1]]; if (/footway|path|cycle|pedestrian|steps/.test(c2)) continue;
          net.at(h2, Math.min(8, net.len[h2 >> 1]), out); let dx = out[0] - nx, dz = out[2] - nz; const l = Math.hypot(dx, dz) || 1; dx /= l; dz /= l;
          const sc = (dx * hx + dz * hz) * 1.1 + (dx * ax + dz * az) * 1.3 + (legal.includes(h2) ? 0.25 : 0) + (/service|track/.test(c2) ? -0.8 : 0) + Math.random() * 0.15;
          if (sc > bs) { bs = sc; next = h2; }
        }
        if (next == null) return null;
        c.L.turns.set(node, next);
      }
      h = next; s = 0;
    }
    net.at(h, 0, out); return { x: out[0], z: out[2], dx: out[3], dz: out[4], e: h >> 1, e0, w: net.width[h >> 1] || 7 };
  }
  // the controls for carPhysics.js: run, block, swing into you, brake-check you
  driver(c, dt) {
    const G = this.G, v = c.v, L = c.L, ph = v.ph, h = v.heading, fx = Math.cos(h), fz = Math.sin(h);
    const sp = ph.vx * fx + ph.vz * fz;
    const me = G.brothers.me, P = me.vehicle ? G.brothers.vehicleOf(me) : null, px = P?.x ?? me.x, pz = P?.z ?? me.z;
    const pvx = P?.ph?.vx ?? 0, pvz = P?.ph?.vz ?? 0, psp = Math.hypot(pvx, pvz);
    const dx = v.x - px, dz = v.z - pz, d = Math.hypot(dx, dz) || 1;
    const along = (px - v.x) * fx + (pz - v.z) * fz, side = -(px - v.x) * fz + (pz - v.z) * fx;   // you: ahead (+) of it, to its right (+)
    const health = c.armour / VAN.armour, flats = (v.flat || []).reduce((a, b) => a + b, 0);
    const look = clamp(10 + Math.abs(sp) * 0.75, 12, 34);
    const R = this.roadAhead(c, look, dx / d, dz / d);
    let ax, az, want;
    if (R) {
      // the lane: its own (the left) normally; with you behind and close, across to block you
      const rx = -R.dz, rz = R.dx, half = Math.max(1.6, R.w / 2 - 1.2);
      let lat = -Math.min(half, R.w * 0.22);
      if (along < -2 && along > -45 && P) lat = clamp((px - R.x) * rx + (pz - R.z) * rz + (pvx * rx + pvz * rz) * 0.5, -half, half);
      ax = R.x + rx * lat; az = R.z + rz * lat;
      // how hard the road bends further on: slow for it
      const R2 = this.roadAhead(c, look * 2, dx / d, dz / d), bend = R2 ? Math.abs(wrap(Math.atan2(R2.dz, R2.dx) - Math.atan2(R.dz, R.dx))) : 0;
      const limit = (G.net.speed[R.e] || 48) / 3.6;
      want = clamp(limit * 1.6, 20, 40) * (1 - Math.min(0.55, bend * 0.45));
    } else { ax = v.x + dx / d * 20; az = v.z + dz / d * 20; want = 16; }
    want *= (0.55 + 0.45 * health) * (1 - 0.24 * flats);
    let err = wrap(Math.atan2(az - v.z, ax - v.x) - h), steer = clamp(err * 2.3, -1, 1);
    // (v0.99.3) on a flat it pulls and weaves, the rim sparking on the road
    if (flats) {
      steer = clamp(steer + Math.sin(G.time * 7.3 + v.id.length) * 0.1 * flats + ((v.flat[1] + v.flat[3]) - (v.flat[0] + v.flat[2])) * 0.06, -1, 1);
      if (Math.abs(sp) > 4 && Math.random() < dt * 14) {
        const i = v.flat.findIndex(f => f), fwd = i < 2 ? 1 : -1, sd = i % 2 ? 1 : -1;
        G.breakables?.scrape?.(v.x + fx * fwd * v.def.L * 0.32 - fz * sd * v.def.W * 0.45, (v.y || 0) + 0.1, v.z + fz * fwd * v.def.L * 0.32 + fx * sd * v.def.W * 0.45, ph.vx, ph.vz, Math.abs(sp));
      }
    }
    // alongside you: swing into you (a second's shove), then away
    L.ramCool -= dt;
    if (P && L.ramT <= 0 && L.ramCool <= 0 && Math.abs(along) < v.def.L * 0.7 && Math.abs(side) < 4.2 && Math.abs(side) > 1.4 && psp > 6) { L.ramT = 0.75; L.ramSide = Math.sign(side); L.ramCool = 3.2; }
    if (L.ramT > 0) { L.ramT -= dt; steer = clamp(steer + L.ramSide * 0.75, -1, 1); want += 3; }
    // you right on its bumper: stamp on the brakes
    L.brakeCool -= dt;
    if (P && L.brakeT <= 0 && L.brakeCool <= 0 && along < -3 && along > -11 && Math.abs(side) < 1.6 && psp > 10 && Math.random() < dt * 0.6) { L.brakeT = 0.65; L.brakeCool = 6; v.brake = true; }
    const feel = G.wanted?.feel ? G.wanted.feel(v, sp, P) : { steer: 0, slow: 60 };
    steer = clamp(steer + feel.steer * 0.8, -1, 1);
    const turn = Math.abs(err);
    want = Math.min(want, turn > 1.4 ? 7 : turn > 0.8 ? 13 : turn > 0.4 ? 22 : 60, feel.slow);
    let thr = clamp((want - sp) * 0.45, -1, 1), brk = 0;
    if (thr < 0) { brk = Math.min(1, -thr); thr = 0; }
    if (L.brakeT > 0) { L.brakeT -= dt; thr = 0; brk = 1; }
    if (turn > 2.3 && sp < 6) { thr = 0.7; steer = Math.sign(err) || 1; }
    if (L.revT > 0) { L.revT -= dt; return { throttle: -0.85, brake: 0, steer: -L.revSteer, handbrake: false, assists: 1 }; }
    L.stuckT = thr > 0.4 && Math.abs(sp) < 1.2 ? L.stuckT + dt : Math.max(0, L.stuckT - dt);
    if (L.stuckT > 1.2) { L.stuckT = 0; L.revT = 1.3; L.revSteer = steer || 1; }
    return { throttle: thr, brake: brk, steer, handbrake: false, assists: 1 };
  }
  // back to the roads (a getaway, or the chase given up)
  toRoads(v) {
    const G = this.G, net = G.net, n = net.nearest(v.x, v.z, 30, e => (net.flags[e] & 16) && !/footway|path|cycle|pedestrian|steps/.test(net.classes[net.cls[e]]));
    if (!n) return false;
    v._offLane = true; G.police.rejoin(v, n); v.driven = false; v.v = Math.min(Math.abs(v.sp || 0), 18); v.parked = false;
    return true;
  }
  // ---------------------------------------------------------------- the rounds
  rounds(c, dt) {
    const G = this.G, v = c.v, b = c.bank;
    if (c.state === 'rounds') {
      if (v.crashed) { v.crashed = false; v.hazard = false; }   // (a shunt from traffic: it carries on)
      if (v.dest == null && b && (this._reT = (this._reT || 0) - dt) <= 0) { this._reT = 3; v.dest = this.roadNode(b.dx, b.dz, c); }
      // there: at the kerb outside, or as close as its road gets (closer than 35 m and starting to draw away)
      const ds = c.stop ? Math.hypot(c.stop[0] - v.x, c.stop[1] - v.z) : 1e9, away = ds < 35 && ds > (c.best ?? 1e9) + 2; c.best = Math.min(c.best ?? 1e9, ds);
      if (b && (Math.hypot(b.dx - v.x, b.dz - v.z) < 22 || ds < 9 || away)) {
        c.best = null;
        c.state = 'atBank'; c.stopT = 0; Object.assign(v, { parked: true, v: 0, hazard: true, dest: null });
        // a guard out of the back with a cash box, into the bank and back
        const [rx, rz] = this.rearPoint(v, 0.4);
        c.guard = { id: v.id + '-guard', x: rx, y: v.y, z: rz, heading: v.heading + Math.PI, look: this.guardLook(), speed: 0, speedNow: 0, t: 0, phase: 0, visible: true, alpha: 1, pose: 'walk', carrying: true, sx: rx, sz: rz, leg: 0 };
        this.actors.push(c.guard);
      }
    } else if (c.state === 'atBank') {
      c.stopT += dt; const g = c.guard;
      if (g && !g.gone) {
        const tx = g.leg === 0 ? b.dx : g.sx, tz = g.leg === 0 ? b.dz : g.sz, d = Math.hypot(tx - g.x, tz - g.z);
        if (g.run) { const a = Math.atan2(g.z - (G.brothers.me.z), g.x - G.brothers.me.x); g.x += Math.cos(a) * 5 * dt; g.z += Math.sin(a) * 5 * dt; g.heading = a; g.speedNow = 5; g.phase += dt * 9; if ((g.runT = (g.runT || 0) + dt) > 6) g.gone = true; }
        else if (d > 0.4) { const a = Math.atan2(tz - g.z, tx - g.x); g.x += Math.cos(a) * 1.5 * dt; g.z += Math.sin(a) * 1.5 * dt; g.heading = a; g.speedNow = 1.5; g.pose = 'walk'; g.phase = (g.phase + dt * 5) % 6.283; }
        else if (g.leg === 0) { g.leg = 0.01; g.visible = false; g.inT = 0; }
        if (!g.said && g.leg === 0 && d < 6) { g.said = true; G.barks?.say?.(g, 'guard_bank'); }
        else if (g.leg < 1) { if ((g.inT += dt) > 5) { g.leg = 1; g.visible = true; g.carrying = false; } }
        else { g.gone = true; }
        g.y = G.tiles.ground(g.x, g.z, (v.y || 0) + 1) ?? g.y;
      }
      if (c.stopT > VAN.stop && (!g || g.gone)) {
        c.done.add(b.id); c.bank = this.nextBank(c); c.guard = null;
        v.parked = false; v.hazard = false;
        if (!c.bank || c.done.size >= 3) { c.state = 'leaving'; } else { c.state = 'rounds'; v.dest = this.roadNode(c.bank.dx, c.bank.dz, c); }
      }
    }
  }
  // the crew's kit: dark grey uniform, a hi-vis-free security look (humans.js draws the cap)
  guardLook() {
    return { ...People.randomLook(Math.random, { work: true }), citizen: null, top: 0x2a2f3a, legs: 0x1c1f26, bag: false, backpack: false, headphones: false, carrier: false,
      coat: false, skirt: false, tights: false, shorts: false, denim: false, hood: false, cap: true, beanie: false, scarf: false, stoop: false, outfit: 0, idle: 0, shoe: 0 };
  }
  // ---------------------------------------------------------------- each frame
  update(dt) {
    const G = this.G, me = G.brothers?.me; if (!me || !G.net) return;
    const inRace = !!G.racing?.race;
    if (!this.list.length && !inRace && !me.inside && (this.nextT -= dt) <= 0) { this.nextT = rnd(VAN.every); this.spawn(); }
    for (const c of [...this.list]) {
      const v = c.v; if (!G.traffic.list.includes(v)) { this.remove(c); continue; }
      const dMe = Math.hypot(v.x - me.x, v.z - me.z);
      this.tyres(c, dMe);
      if (c.state === 'rounds' || c.state === 'atBank') this.rounds(c, dt);
      else if (c.state === 'leaving') { if (v.crashed) v.crashed = false; if (dMe > 500) { this.remove(c); continue; } }
      else if (c.state === 'flee') {
        c.fleeT += dt;
        if ((c.losT = (c.losT || 0) - dt) <= 0) { c.losT = 0.5; const seen = dMe < 60 || (G.wanted?.los?.(v.x, (v.y || 0) + 1.5, v.z, me.x, me.y + 1.4, me.z) ?? dMe < 120); c.blindT = seen ? 0 : c.blindT + 0.5; }
        if (dMe > VAN.escape.far || c.blindT > VAN.escape.blind) {
          G.hud?.banner?.('The cash truck got away', 'clear', 4);
          if (this.toRoads(v)) { c.state = 'leaving'; v.hazard = false; } else { this.remove(c); continue; }
        } else {
          const ctl = this.driver(c, dt);
          G.carDyn.drive(v, dt, ctl); G.carDyn.flush(v);
          v.steerVis = v.steer; v.brake = ctl.brake > 0.1; v.reversing = v.sp < -0.5;
          { const e = this._sweepE ||= { v: null, x: 0, z: 0, speed: 0 }; e.v = v; e.x = v.x; e.z = v.z; e.speed = Math.abs(v.sp); G.events.emit('vehicleSweep', e); }   // (v1.4.8: one payload, reused)
        }
      } else if (c.state === 'stopping') {
        c.stopT += dt;
        G.carDyn.drive(v, dt, { throttle: 0, brake: (c.flats || 0) >= 3 ? 0.75 : 0.45, steer: 0, handbrake: false, assists: 1 }); G.carDyn.flush(v);
        if (Math.abs(v.sp || 0) < 0.4 || c.stopT > 8) this.stopped(c);
      }
      if (c.state === 'open' || c.state === 'empty' || c.state === 'stopped') { if (dMe > 400 && !G.camInfo?.visible?.(v.x, (v.y || 0) + 1, v.z, 4)) { this.remove(c); continue; } }
      if (c.state === 'leaving' && c.done.size === 0 && G.time - c.born > 600 && dMe > 300) { this.remove(c); continue; }
    }
    this.crew(dt);
    this.jobs(dt);
    this.hudArmour();
    this.actors = this.actors.filter(a => !a.gone);
  }
  // (v0.99.3) its tyres: a fresh flat (shot out: combat.js, or here) slows it, costs it armour, and three stop it; and when
  // you first come up on one, how to take it
  tyres(c, dMe) {
    const G = this.G, v = c.v, n = (v.flat || []).reduce((a, b) => a + (b ? 1 : 0), 0);
    if (n > (c.flats || 0)) {
      c.flats = n;
      if (c.state === 'rounds' || c.state === 'atBank') this.alert(c, 'shot');
      const live = c.state === 'flee';
      if (live) this.hurt(c, VAN.tyreHit, 'tyre');
      G.audio?.shot?.('thud', v.x, v.z, 0.8, (v.y || 0) + 0.4);
      if (live && n >= 3 && c.state === 'flee') { this.disable(c, 'tyres'); G.hud?.banner?.('It’s on its rims — the cash truck’s going nowhere', 'clear', 4); }
      else if (live) G.hud?.banner?.(`Tyre gone — ${n} of 4. ${n === 1 ? 'Two more and it’s finished' : 'One more!'}`, 'pursuit', 2.5);
    }
    if (!c.hinted && dMe < 55 && (c.state === 'rounds' || c.state === 'atBank')) {
      c.hinted = true;
      G.hud?.banner?.('A cash truck. Shoot out its tyres (aim low at the wheels) or ram it till it stops — then break open its back doors', 'clear', 7);
    }
  }
  // the van at a stand: the crew out of the cab doors and away
  stopped(c) {
    const G = this.G, v = c.v, me = G.brothers.me;
    c.state = 'stopped'; Object.assign(v, { driven: false, parked: true, v: 0, sp: 0, hazard: true, crashed: true, occupied: true });
    G.carDyn.loose.delete(v); if (v.ph) { v.ph.vx = v.ph.vz = v.ph.w = 0; }
    c.crew = [-1, 1].map((s, k) => {
      const x = v.x + Math.cos(v.heading) * 2.3 - Math.sin(v.heading) * s * 1.6, z = v.z + Math.sin(v.heading) * 2.3 + Math.cos(v.heading) * s * 1.6;   // (out of the cab doors)
      const a = { id: v.id + '-crew' + k, x, y: v.y, z, heading: Math.atan2(z - me.z, x - me.x), look: this.guardLook(), speed: 0, speedNow: 5, t: 0, phase: k * 2, visible: true, alpha: 1, pose: 'walk', fleeT: 0, delay: 0.4 + k * 0.6 };
      this.actors.push(a); return a;
    });
    G.barks?.say?.(c.crew[0], 'guard_flee', { force: true });
    G.hud?.banner?.('The crew have bailed out — get round the back', 'clear', 4);
  }
  crew(dt) {
    const G = this.G, me = G.brothers.me;
    for (const c of this.list) for (const a of c.crew || []) {
      if (a.gone) continue;
      if ((a.delay -= dt) > 0) { a.speedNow = 0; a.pose = 'idle'; continue; }
      const h = Math.atan2(a.z - me.z, a.x - me.x); a.heading = h; a.x += Math.cos(h) * 5.2 * dt; a.z += Math.sin(h) * 5.2 * dt;
      a.speedNow = 5.2; a.pose = 'walk'; a.phase = (a.phase + dt * 10) % 6.283; a.y = G.tiles.ground(a.x, a.z, a.y + 1) ?? a.y;
      if ((a.fleeT += dt) > 7) { a.alpha = Math.max(0, a.alpha - dt); if (a.alpha <= 0) a.gone = true; }
      if (a.fleeT > 1.2 && !a.said && Math.random() < dt) { a.said = true; G.barks?.say?.(a, 'guard_flee'); }
    }
  }
  // the doors and the bags: stay at them
  jobs(dt) {
    const G = this.G, me = G.brothers.me, J = this.job; if (!J) return;
    const c = J.cv, [x, z] = this.rearPoint(c.v);
    if (me.vehicle || Math.hypot(x - me.x, z - me.z) > 3.2 || !this.list.includes(c)) { G.hud?.toast?.('You walked off', 2); this.job = null; return; }
    J.t += dt;
    if (J.kind === 'break') {
      // the locks: a bang and sparks every so often
      if ((J.tick -= dt) <= 0) {
        J.tick = J.gun ? 0.45 : 1.1;
        const [lx, lz] = this.rearPoint(c.v, 0.05);
        G.breakables?.scrape?.(lx, (c.v.y || 0) + 1.35, lz, 0, 0, J.gun ? 9 : 5);
        if (J.gun) { const w = G.combat?.weapon?.(G.brothers.active); if (w?.fire) G.combat.sample(w.fire.sample, me.x, me.y + 1.3, me.z, w.fire.gain, w.fire.rate, w.fire.muffle || 0); G.combat?.fx?.flash?.(new THREE.Vector3(lx, (c.v.y || 0) + 1.35, lz), new THREE.Vector3(Math.cos(c.v.heading), 0, Math.sin(c.v.heading)), 0.5); }
        G.audio?.shot?.(J.gun ? 'iron' : 'clang', lx, lz, 0.7, (c.v.y || 0) + 1.3);
      }
      if (J.t >= J.dur) {
        this.job = null; c.state = 'open'; c.openT = 0;
        G.wanted?.setLevel?.(Math.max(3, G.wanted.level || 0), 'Cash truck broken into — armed police are on their way');
        if (G.wanted?.last) { G.wanted.last.x = me.x; G.wanted.last.z = me.z; }
        G.audio?.shot?.('clang', x, z, 1, (c.v.y || 0) + 1.2); G.haptics?.rumble?.(0.7, 0.5, 300);
        if (Math.random() < VAN.dye) { c.dye = 0.01; c.take = Math.round(c.take * 0.62); G.hud?.banner?.('A dye pack’s gone off — some of the notes are ruined', 'pursuit', 4); G.calVoice?.say?.('cash_dye', { delay: 0.5, force: true }); }
        else G.hud?.banner?.('The doors are open — grab the bags', 'clear', 3);
        if (!c.dye) G.calVoice?.say?.('cash_open', { force: true, delay: 0.4 });
      }
    } else if (J.kind === 'grab' && J.t >= J.dur) {
      this.job = null;
      const share = c.bagsLeft > 1 ? Math.round(c.take / VAN.bags * (0.8 + Math.random() * 0.4)) : Math.round(c.take - c.taken || c.take / VAN.bags);
      const t = Math.max(500, share); c.taken = (c.taken || 0) + t; c.bagsLeft--;
      me.cash = Math.round((cash(me) + t) * 100) / 100;
      G.hud?.banner?.(`+${money(t)} · a cash bag · ${me.short} has ${money(me.cash)}`, 'clear', 2.5);
      if (c.bagsLeft <= 0) { c.state = 'empty'; G.events?.emit('robbery', { cashvan: true, take: c.taken }); G.hud?.banner?.(`Cleaned out: ${money(c.taken)} from the cash truck. Now lose the police`, 'clear', 5); }
    }
  }
  // ---------------------------------------------------------------- what you see
  // after the traffic's drawn (app.js): its parts on the van's sprung body, the doors, the lights
  sync(dt) {
    const G = this.G, cam = G.camera.position, now = G.time;
    this.syncStrays();
    for (const c of this.list) {
      const v = c.v, d = Math.hypot(v.x - cam.x, v.z - cam.z);
      if (d > 700 || v.hidden) { if (c.parts) c.parts.grp.visible = false; continue; }
      if (!c.parts) { c.parts = this.parts.pop() || buildParts(v.paint); G.scene.add(c.parts.grp); for (const b of c.parts.bags) b.visible = true; }
      const P = c.parts, grp = P.grp; grp.visible = true;
      if (v._bm && v._bmF === G.vehicleRenderer?.frameNo) grp.matrix.copy(v._bm);
      else { this._e.set(v.roll || 0, -v.heading, v.pitch || 0, 'YXZ'); this._q.setFromEuler(this._e); grp.matrix.compose(this._v.set(v.x, v.y, v.z), this._q, this._s); }
      grp.matrixWorldNeedsUpdate = true;
      // the doors: shut, or swinging open (with a bounce on the stops)
      const open = c.state === 'open' || c.state === 'empty';
      c.door = (c.door || 0) + ((open ? 1 : 0) - (c.door || 0)) * Math.min(1, dt * (open ? 3.2 : 6));
      const k = c.door, swing = k < 0.98 ? k : 1 + Math.sin((c.openT = (c.openT || 0) + dt) * 9) * Math.exp(-c.openT * 3) * 0.03;
      for (const h of P.doors) h.rotation.y = h.userData.s * swing * 1.78;
      P.hold.visible = k > 0.02; P.lamp.intensity = k * 3.5;
      P.bags.forEach((b, i) => { b.visible = i < c.bagsLeft; });
      for (const t of P.tails) t.material.emissiveIntensity = v.brake ? 2.2 : v.hazard && Math.floor(now * 1.5) % 2 ? 1.8 : 0.35;
      const alarmed = c.state === 'flee' || c.state === 'stopping' || c.state === 'stopped' || c.state === 'open';
      P.beacon.material.emissiveIntensity = alarmed ? (Math.sin(now * 12) > 0 ? 3.2 : 0.15) : 0.08;
      // a dye pack: a cloud of pink out of the back for a few seconds
      if (c.dye != null && c.dye < 4) { c.dye += dt; if ((c._puff = (c._puff || 0) - dt) <= 0) { c._puff = 0.12; const [x, z] = this.rearPoint(v, 0.2); G.combat?.fx?.puff?.(new THREE.Vector3(x, (v.y || 0) + 1.4, z), new THREE.Vector3(-Math.cos(v.heading) * 1.6, 0.7, -Math.sin(v.heading) * 1.6), [0.98, 0.22, 0.6], 0.85, 0.5, 2.6, 1.8); } }
    }
  }
  // (v1.3.6) a cash truck that isn't out on a job (one from the dev menu, say) has its strongbox too, shut and empty:
  // without it the Canter's a bare cab and chassis
  syncStrays() {
    const G = this.G, cam = G.camera.position, list = G.traffic?.list; if (!list) return;
    const S = (this._stray ||= new Map()), mine = this._mine || (this._mine = new Set()); mine.clear();
    for (const c of this.list) mine.add(c.v);
    for (const v of list) {
      if (v.model !== 'cashtruck' || mine.has(v)) continue;
      let P = S.get(v);
      if (Math.hypot(v.x - cam.x, v.z - cam.z) > 700 || v.hidden) { if (P) P.grp.visible = false; continue; }
      if (!P) {
        P = this.parts.pop() || buildParts(v.paint); G.scene.add(P.grp); S.set(v, P);
        for (const b of P.bags) b.visible = false;
        for (const h of P.doors) h.rotation.y = 0;
        P.hold.visible = false; P.lamp.intensity = 0; P.beacon.material.emissiveIntensity = 0.08;
      }
      const grp = P.grp; grp.visible = true;
      if (v._bm && v._bmF === G.vehicleRenderer?.frameNo) grp.matrix.copy(v._bm);
      else { this._e.set(v.roll || 0, -v.heading, v.pitch || 0, 'YXZ'); this._q.setFromEuler(this._e); grp.matrix.compose(this._v.set(v.x, v.y, v.z), this._q, this._s); }
      grp.matrixWorldNeedsUpdate = true;
      for (const t of P.tails) t.material.emissiveIntensity = v.brake ? 2.2 : 0.35;
    }
    for (const [v, P] of S) if (mine.has(v) || !list.includes(v)) { P.grp.removeFromParent(); this.parts.push(P); S.delete(v); }
  }
  // the minimap: a yellow £ for a van out on its rounds, red while it's on the run (pinned to the rim when off it)
  drawMini(c2, me, scale, reach, rot) {
    for (const c of this.list) {
      if (c.state === 'leaving') continue;
      let dx = c.v.x - me.x, dz = c.v.z - me.z; const d = Math.hypot(dx, dz), lim = reach * 0.88;
      if (d > lim) { dx *= lim / d; dz *= lim / d; }
      const x = me.x + dx, z = me.z + dz, r = 7.5 / scale, run = c.state === 'flee' || c.state === 'stopping';
      c2.save(); c2.translate(x, z); c2.rotate(rot);
      c2.beginPath(); c2.arc(0, 0, r, 0, 7); c2.fillStyle = run ? (Math.floor(performance.now() / 250) % 2 ? '#e0262b' : '#ff9a1a') : '#f2b705'; c2.fill();
      c2.lineWidth = 1.6 / scale; c2.strokeStyle = '#0a1230'; c2.stroke();
      c2.fillStyle = '#0a1230'; c2.font = `bold ${r * 1.4}px Arial`; c2.textAlign = 'center'; c2.textBaseline = 'middle'; c2.fillText('£', 0, r * 0.08);
      c2.restore();
    }
  }
  // the armour bar while it's on the run and near: top middle of the screen, red as it goes
  hudArmour() {
    const me = this.G.brothers?.me; if (!me) return;
    const c = this.list.find(c => (c.state === 'flee' || c.state === 'stopping') && Math.hypot(c.v.x - me.x, c.v.z - me.z) < 140);
    let el = this.barEl;
    if (!c) { if (el) el.style.display = 'none'; return; }
    if (!el) {
      el = this.barEl = document.createElement('div');
      el.style.cssText = 'position:fixed;top:54px;left:50%;transform:translateX(-50%);width:min(320px,60vw);pointer-events:none;z-index:30;font:700 11px/1 Arial,sans-serif;letter-spacing:.12em;color:#f2b705;text-shadow:0 1px 2px #000;text-align:center';
      el.innerHTML = '<div style="margin-bottom:4px">ARMOURED CASH TRUCK</div><div style="height:9px;border:1.5px solid rgba(242,183,5,.85);border-radius:5px;background:rgba(10,18,48,.6);overflow:hidden"><div style="height:100%;width:100%;background:linear-gradient(90deg,#f2b705,#ffd84a);transition:width .2s"></div></div><div style="margin-top:5px;font-size:10px">TYRES <span></span></div>';
      document.body.appendChild(el);
    }
    el.style.display = 'block';
    const k = c.armour / VAN.armour, fill = el.children[1].firstChild;
    const ty = (c.v.flat || [0, 0, 0, 0]).map(f => f ? '○' : '●').join(' ');
    if (el._ty !== ty) { el._ty = ty; el.lastChild.lastChild.textContent = ty; }
    fill.style.width = (k * 100).toFixed(1) + '%';
    fill.style.background = k < 0.3 ? 'linear-gradient(90deg,#c41e1e,#ff5a3a)' : k < 0.6 ? 'linear-gradient(90deg,#e07b10,#ffb04a)' : 'linear-gradient(90deg,#f2b705,#ffd84a)';
  }
}
export { DOOR };
