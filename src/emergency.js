// The ambulance service and the fire brigade, wherever you are on the map.
//
// Ambulances come to anyone left lying hurt (shot and down, knocked out, knocked down by a car, hurt in a crash) and
// to anyone killed: one to a scene, its crew seeing to everyone down there in turn (a second only for three or more
// waiting, never more than two at a scene). Blue lights; it pulls up near them; the two paramedics (green, yellow-and-green hi-vis) get out
// and go round to the back, open the doors, take out the wheeled stretcher and raise it, wheel it over and park it
// alongside, kneel and treat the patient, lift them on to it, wheel them back, load them in head first, shut the
// doors, get back in and drive off (on blue lights if they're alive).
//
// The fire brigade comes to a car on fire (smashed up badly by crashes or gunfire, or one that just goes up) and to a
// crash with someone trapped. The engine stops short of it; the crew get out and go to the lockers by the pump; one
// runs the hose out to the fire with another backing him up on the line and the third on the pump; they put it out
// with a jet of water (spray where it lands, steam off the fire, the hiss of it); then they make the hose up, get back
// in and drive off. A car that's burnt out is left a blackened shell. Someone trapped: they work at the car with the
// cutting gear while the paramedics see to the driver.
//
// police.js raises the incidents with a patient (crashes, killings); peds.js the 'casualty' events (shot and down,
// knocked out); this sends the crews and plays the scene. The crews are drawn as crowd members (humans.js), the
// stretcher, hose, water, flames and steam here.
import * as THREE from 'three/webgpu';
import { People } from './characters.js';

const clamp = (x, a, b) => x < a ? a : x > b ? b : x;
const lerp = (a, b, t) => a + (b - a) * t;
const wrap = a => Math.atan2(Math.sin(a), Math.cos(a));
const lerpA = (a, b, t) => a + wrap(b - a) * t;
const smooth = k => { k = clamp(k, 0, 1); return k * k * (3 - 2 * k); };
// (v1.7.5) a fire engine or an ambulance that's been blown up, burnt out or is on fire: nobody's driving that anywhere
const wreckedUnit = v => !!(v && (v.burnt || v.burning || v.fire?.exploded));
// a crew member: the crowd's own body (never a citizen's mesh) in the service's kit (humans.js draws the hi-vis for
// `uniform`: 1 fire, 2 ambulance)
const uniformLook = (top, legs) => ({ ...People.randomLook(Math.random, { work: true }), citizen: null, top, legs, bag: false, backpack: false, headphones: false, carrier: false,
  coat: false, skirt: false, tights: false, shorts: false, denim: false, hood: false, cap: false, beanie: false, scarf: false, stoop: false, outfit: 0, idle: 0, shoe: 0 });

// (flames, smoke and their light: fireFx.js; vehicles alight and blowing up: vehicleFire.js)

// (v1.2.9) the fire board: every fire the brigade knows of, and what each needs. Before, the brigade went to one fire
// at a time: anything that caught while they were out got nobody, and the crew that put the first one out went home
// past the rest. Now every fire is reported and stays on the board until it's out; each gets the appliances it needs
// (one for a car, two for a house, a shop, a forecourt or a building that's alight); fresh appliances go to the fires
// nobody's on, the nearest to you first, four out at once at most; a crew that's put its fire out takes the nearest
// fire still wanting one (walking the hose over to it if it's close by, driving on to it if not) before it goes home;
// and two at one fire set up apart and each take their own part of it. A house or a building alight brings an
// ambulance to stand by and the police to close the road.
const NEED = { car: 1, site: 2, forecourt: 2, bfire: 2 };
// (cars burning together in one area, however many (a pile-up, a car park gone up), get three appliances between
// them at most, and those crews go round them one after another: CAR_AREA metres is one area)
const MAX_ENGINES = 5, RETASK = 320, WALK_ON = 26, CAR_CREWS = 3, CAR_AREA = 140, CAR_WALK = 40;
const HOMES = new Set(['terrace', 'semi', 'detached', 'bungalow', 'cottage', 'nice']);   // (never the trap house or Cal's own)
const BURNABLE = new Set([...HOMES, 'shop', 'pub', 'food', 'gadget', 'office', 'warehouse']);

export class Emergency {
  constructor(G) {
    this.G = G; this.calls = []; this.actors = []; this.wrecks = []; this.elapsed = 0; this.scorch = []; this.fires = []; this._fireT = 0;
    this.ambientUnits = [];
    this.nextAmbient = 45 + Math.random() * 45;
    this.nextFire = 480 + Math.random() * 480;
    this.nextBuilding = 540 + Math.random() * 540;   // (a house or a shop alight now and then: building fires below)
    G.events?.on?.('casualty', e => this.casualty(e.p, e.label));
    const M = (color, o = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.6, ...o });
    this.mats = {
      frame: M(0x9aa1a8, { metalness: 0.6, roughness: 0.35 }), mattress: M(0x2b3d57), pillow: M(0xe9ecef), wheel: M(0x1c1c1e),
      flameA: M(0xffb02e, { emissive: 0xff8a00, emissiveIntensity: 1.6 }), flameB: M(0xf35e2e, { emissive: 0xff3b00, emissiveIntensity: 1.3 }), smoke: M(0x3f3d3b, { transparent: true, opacity: 0.72, depthWrite: false }),
      hose: M(0x7c1812, { side: THREE.DoubleSide, roughness: 0.75 }), branch: M(0x2a2a2c, { metalness: 0.7, roughness: 0.3 }),
      water: new THREE.MeshBasicMaterial({ color: 0xe6f2ff, transparent: true, opacity: 0.72, depthWrite: false }),
      stream: new THREE.MeshBasicMaterial({ color: 0xd8ebff, transparent: true, opacity: 0.5, depthWrite: false, side: THREE.DoubleSide }),
      steam: new THREE.MeshBasicMaterial({ color: 0xe4e7ea, transparent: true, opacity: 0.22, depthWrite: false }),
      soot: null,   // (made on the first fire out: sootMaterial())
      glow: new THREE.MeshBasicMaterial({ color: 0xff6a18, transparent: true, opacity: 0.9, blending: THREE.AdditiveBlending, depthWrite: false }),
    };
    this.geos = { box: new THREE.BoxGeometry(1, 1, 1), wheel: new THREE.CylinderGeometry(0.065, 0.065, 0.045, 10).rotateX(Math.PI / 2), drop: new THREE.IcosahedronGeometry(1, 0), puff: new THREE.IcosahedronGeometry(1, 1), cone: new THREE.ConeGeometry(1, 1, 7) };
    this._m = new THREE.Matrix4(); this._q = new THREE.Quaternion(); this._s = new THREE.Vector3(); this._p = new THREE.Vector3(); this._v = new THREE.Vector3();
    this._up = new THREE.Vector3(0, 1, 0); this._d = new THREE.Vector3();
  }
  // ---------------------------------------------------------------- calls coming in
  // the incidents with someone hurt. One ambulance to a scene, however many are down there: its crew deals with them
  // one after another. A second only when three or more are still waiting for it, and never more than two at a
  // scene (four out across the map at once). The fire brigade too for someone trapped (one crew at a time).
  dispatchInjuries(dt) {
    for (const inc of this.G.police.incidents) {
      if (!inc.injury || inc.status === 'new' || inc.medicalClosed) continue;
      inc.responseAge = (inc.responseAge || 0) + dt;
      if (inc.responseAge >= 300 && !inc.medicalBusy || inc.status === 'cleared' && !inc.medicalSent) {
        for (const p of this.patientsOf(inc)) if (!p.carried) p.awaitingMedic = false;
        inc.medicalClosed = true; continue;
      }
      if (inc.retryAfter > inc.responseAge) continue;
      inc.retryAfter = inc.responseAge + (inc.trapped || !inc.medicalSent ? 3 : 6);
      const here = inc.ambulances || 0, out = this.calls.filter(c => c.service === 'ambulance').length;
      const waiting = this.waiting(inc).length;
      if (out < 4 && waiting && (here === 0 || here === 1 && waiting >= 2 && inc.responseAge > 9)) { if (this.sendCrew('ambulance', inc.x, inc.z, inc.label || 'reported injury', inc)) { inc.medicalSent = true; inc.ambulances = here + 1; } }
      if (inc.trapped && !inc.rescueSent && this.engines() < MAX_ENGINES) inc.rescueSent = this.sendCrew('fire', inc.x, inc.z, 'trapped occupant', inc);
    }
  }
  // everyone hurt at an incident, and those still waiting for a crew (not taken, not being seen to)
  patientsOf(inc) { const L = inc.patients ? [...inc.patients] : []; if (inc.patient && !L.includes(inc.patient)) L.push(inc.patient); return L; }
  waiting(inc) { return this.patientsOf(inc).filter(p => !p.gone && !p.carried && !(p.claimedBy && this.calls.includes(p.claimedBy))); }
  // the next one for this crew: the nearest still waiting
  nextPatient(c) {
    if (!c.incident) return null;
    const v = c.unit; let best = null, bd = 1e9;
    for (const p of this.waiting(c.incident)) { const d = Math.hypot(p.x - v.x, p.z - v.z); const priority=d+(p.dead?100:p.hp!=null && p.hp<35?-28:p.wound?-10:0);
      if (priority < bd && d < 90) { bd = priority; best = p; } }
    if (best) best.claimedBy = c;
    return best;
  }
  // someone who has gone down hurt and stays down (peds.js: shot, knocked out): a 999 call, an ambulance for them
  casualty(p, label = 'Casualty') {
    if (!p || p.awaitingMedic || p.dead || p.carried || p.indoor || !this.G.police) return;   // (v1.4.6: not indoors)
    p.awaitingMedic = true;
    this.G.police.createIncident('casualty', p.x, p.z, [], { injury: true, patient: p, label, medical: true });
  }
  // a crew on its way: the vehicle starts round the corner, a couple of hundred metres back along the roads
  sendCrew(service, x, z, reason, incident) {
    const G = this.G, net = G.net;
    if (G.traffic.hold) return false;   // (a race on: racing.js)
    // the nearest drivable road; if there's no way in along it (a forecourt's or a car park's dead-end service road),
    // the nearest proper road
    const snaps = [net.nearest(x, z, 90, e => net.flags[e] & 16), net.nearest(x, z, 160, e => (net.flags[e] & 16) && !/service|track/.test(net.classes[net.cls[e]]))].filter(Boolean);
    for (const snap of snaps) if (this.sendFrom(snap, service, x, z, reason, incident)) return true;
    return false;
  }
  sendFrom(snap, service, x, z, reason, incident) {
    const G = this.G, net = G.net, info = G.camInfo, focus = G.focus || { x, z };
    const tmp = [0, 0, 0, 0, 0];
    const okSpawn = (h) => {
      net.at(h, 0, tmp);
      if (G.traffic.spawnSafe && info) {
        if (!G.traffic.spawnSafe(tmp[0], tmp[1], tmp[2], focus, info, 10, 110, h, 0)) return false;
      } else {
        if (Math.hypot(tmp[0] - focus.x, tmp[2] - focus.z) < 95) return false;
        if (info?.visible?.(tmp[0], tmp[1] + 2, tmp[2], 10)) return false;
      }
      return !G.traffic.list.some(o => !o.parked && Math.hypot(o.x - tmp[0], o.z - tmp[2]) < 18);
    };
    for (const last of [snap.e * 2, snap.e * 2 + 1]) {
      if (!net.outD.get(net.startNode(last)).includes(last)) continue;
      const route = [last], seen = new Set([snap.e]); let length = 0;
      while (length < 380) {
        const incoming=net.inD.get(net.startNode(route[0]))||[];
        const offset=Math.floor(this.elapsed/3)%Math.max(1,incoming.length);
        let h;
        for(let j=0;j<incoming.length;j++){
          const edge=incoming[(offset+j)%incoming.length];
          if(!seen.has(edge>>1)){h=edge;break;}
        }
        if (h == null) break;
        seen.add(h >> 1); route.unshift(h); length += net.len[h >> 1];
        if (length >= 165 && okSpawn(route[0])) break;
      }
      if (length < 90 || !okSpawn(route[0])) continue;
      const medic = service === 'ambulance';
      const unit = G.traffic.spawnAt(route[0], 0, { kind: service, model: service, paint: medic ? 0xe9ee77 : 0xac221e, route, v: 6 });
      if (!unit) continue;
      Object.assign(unit, { siren: true, loud: false, status: 'responding', target: { x, z }, persistent: true });
      this.calls.push({ unit, service, reason, incident, x, z, time: 0, stage: 'drive', t: 0, bestD: 1e9, lastH: last });
      if (medic && incident) incident.medicalBusy = true;
      return true;
    }
    return false;
  }
  // Occasional cross-town blue-light transit runs (fire engine or ambulance) spawned strictly out of view,
  // driving through town with sirens so traffic parts cleanly and emergency services feel genuinely alive.
  updateAmbient(dt) {
    const G = this.G, net = G.net, info = G.camInfo, f = G.focus;
    if (!net || !f || !info) return;
    for (let i = this.ambientUnits.length - 1; i >= 0; i--) {
      const a = this.ambientUnits[i], u = a.unit;
      a.t += dt;
      const d = Math.hypot(u.x - f.x, u.z - f.z);
      // (v1.2.9) run into, it stops and then carries on (unshunt). Before, a crashed one was taken away on the spot,
      // in plain sight: hit a fire engine and it vanished
      this.unshunt(u, dt);
      if (u.dead || u.player || ((a.t > 140 || d > 440 || (u.ri >= u.route.length - 1 && u.v < 0.5) || u.crashed && u._shuntT > 30) && !info.visible(u.x, u.y + 2, u.z, 10))) {
        if (!u.dead && !u.player) G.traffic.remove(u);
        this.ambientUnits.splice(i, 1);
      }
    }
    if (G.traffic.hold || this.ambientUnits.length >= 1 || this.calls.length >= 2) return;
    if (this.elapsed < this.nextAmbient) return;
    this.nextAmbient = this.elapsed + 120 + Math.random() * 90;
    const service = Math.random() < 0.5 ? 'fire' : 'ambulance';
    const sp = info.speed || 0, minD = Math.max(250, sp * 6);
    const tmp = [0, 0, 0, 0, 0];
    for (let tries = 0; tries < 10; tries++) {
      const ang = Math.random() * Math.PI * 2;
      const dist = minD + Math.random() * 140;
      const sx = f.x + Math.cos(ang) * dist, sz = f.z + Math.sin(ang) * dist;
      const startSnap = net.nearest(sx, sz, 150, e => (net.flags[e] & 16) && /primary|secondary|tertiary|trunk/.test(net.classes[net.cls[e]]));
      if (!startSnap) continue;
      const oppAng = ang + Math.PI + (Math.random() - 0.5) * 0.65;
      const tx = f.x + Math.cos(oppAng) * (240 + Math.random() * 180), tz = f.z + Math.sin(oppAng) * (240 + Math.random() * 180);
      const endSnap = net.nearest(tx, tz, 180, e => (net.flags[e] & 16) && /primary|secondary|tertiary|trunk/.test(net.classes[net.cls[e]]));
      if (!endSnap || endSnap.e === startSnap.e) continue;
      const route = net.route(net.eb[startSnap.e], net.eb[endSnap.e], { limit: 60000 });
      if (!route || route.length < 4) continue;
      const h0 = route[0];
      net.at(h0, 1, tmp);
      if (!G.traffic.spawnSafe(tmp[0], tmp[1], tmp[2], f, info, 10, minD, h0, 1)) continue;
      if (G.traffic.list.some(o => !o.parked && Math.hypot(o.x - tmp[0], o.z - tmp[2]) < 24)) continue;
      const medic = service === 'ambulance';
      const unit = G.traffic.spawnAt(h0, 1, { kind: service, model: service, paint: medic ? 0xe9ee77 : 0xac221e, route, v: 9 });
      if (!unit) continue;
      Object.assign(unit, { siren: true, loud: false, status: 'transit', persistent: true, retiredCrew: true });
      this.ambientUnits.push({ unit, service, t: 0 });
      return;
    }
  }
  // ---------------------------------------------------------------- fires
  startFire() {
    if (this.engines() >= MAX_ENGINES) return false;
    const G = this.G;
    for (const car of G.traffic.list) {
      if (car.kind !== 'parked' || car.owner || car.free || car.player || car.burnt || car.burning || Math.hypot(car.x - G.focus.x, car.z - G.focus.z) > 160) continue;
      // (an electrical fire, not one that will go up; v1.4.5: alight first, then rung in. Rung in first, the board
      // found nothing burning and took it off again: the world's own car fires never got an appliance)
      if (!G.vfire?.ignite) return false;
      G.vfire.ignite(car, { fuse: Infinity, quiet: true });
      this._ambient = true; this.vehicleFire(car); this._ambient = false;
      return true;
    }
    return false;
  }
  // a vehicle alight (vehicleFire.js): a 999 call, on the board (the brigade comes when it has an appliance free)
  vehicleFire(car) {
    if (!car) return false;
    return !!this.report('car', car, car.x, car.z, { label: 'vehicle fire' });
  }
  // ---------------------------------------------------------------- the fire board
  // a fire reported: on the board (once), and an appliance sent at once if there's one to send
  report(kind, ref, x, z, o = {}) {
    let f = this.fires.find(e => e.ref === ref);
    if (f) return f;
    // (ambient: one of the world's own fires, startFire / startBuildingFire, not one you started: its crews go on blue lights alone)
    f = { kind, ref, x, z, need: o.need ?? NEED[kind] ?? 1, units: [], heat: 1, t: 0, label: o.label || 'fire', fy: o.fy, gy: o.gy, tries: 0, retryT: 0, ambient: !!this._ambient, ...o.extra };
    this.fires.push(f);
    this.dispatchFires();
    return f;
  }
  engines() { return this.calls.filter(c => c.service === 'fire').length; }
  // is it still burning?
  alive(f) {
    const r = f.ref;
    switch (f.kind) {
      case 'car': return !!(r.burning && !r.fire?.out && this.G.traffic.list.includes(r));
      case 'bfire': return !r.done && !r.put && (r.t < 20 || r.spots.some(p => p.heat > 0.03) || (r.roof?.heat || 0) > 0.03);
      default: return f.heat > 0;
    }
  }
  live(f) { return f.units.filter(c => this.calls.includes(c)); }
  // the appliances working (or on their way to) car fires in the area round (x, z), but for `but`
  carCrews(x, z, but = null) {
    let n = 0;
    for (const c of this.calls) if (c !== but && c.service === 'fire' && c.f?.kind === 'car' && Math.hypot(c.f.x - x, c.f.z - z) < CAR_AREA) n++;
    return n;
  }
  // may c take on the car fire f? (it's one of the area's crews already, or the area has fewer than three)
  carRoom(f, c = null) {
    if (f.kind !== 'car') return true;
    if (c?.f?.kind === 'car' && Math.hypot(c.f.x - f.x, c.f.z - f.z) < CAR_AREA) return true;
    return this.carCrews(f.x, f.z, c) < CAR_CREWS;
  }
  // the nearest fire still wanting an appliance, for a crew that's done with theirs (one nobody's on before one that
  // has someone; none further than RETASK)
  nearestFire(c, within = RETASK) {
    const v = c.unit; let best = null, bd = 1e9;
    for (const f of this.fires) {
      if (f === c.f || !this.alive(f)) continue;
      const have = this.live(f).filter(u => u !== c).length; if (have >= f.need || !this.carRoom(f, c)) continue;
      const d = Math.hypot(f.x - v.x, f.z - v.z); if (d > within) continue;
      const score = d + have * 80;
      if (score < bd) { bd = score; best = f; }
    }
    return best;
  }
  assignFire(c, f) {
    if (c.f && c.f !== f) { const i = c.f.units.indexOf(c); if (i >= 0) c.f.units.splice(i, 1); }
    c.f = f; if (!f.units.includes(c)) f.units.push(c);
    c.slot = this.live(f).indexOf(c); if (c.slot < 0) c.slot = 0;
    c.x = f.x; c.z = f.z; c.fy = f.fy; c.gy = f.gy; c.reason = f.label; c.aimAt = null;
    c.car = f.kind === 'car' ? f.ref : null; c.building = f.kind === 'site' ? f.ref : null; c.forecourt = f.kind === 'forecourt' ? f.ref : null;
    if (c.unit) { c.unit.target = { x: f.x, z: f.z }; c.unit.loud = !f.ambient; }   // (v1.3.3: a siren only for a fire you started)
  }
  // every second and a half: the board kept (fires out and nobody on them come off it), and appliances sent to the
  // fires short of them, the nearest to you first
  dispatchFires() {
    const G = this.G;
    this._fireT = 1.5;
    const focus = G.focus || { x: 0, z: 0 };
    for (let i = this.fires.length - 1; i >= 0; i--) {
      const f = this.fires[i]; f.units = this.live(f);
      const on = this.alive(f);
      // (the police holding the road while it burns: police.js lets them go once it's out)
      if (f.police) f.police.medicalBusy = on || f.units.length > 0;
      if (f.standby && !on && f.standby.stage === 'check') f.standby.look = 99;
      if (!on && !f.units.length && (f.kind === 'car' || f.kind === 'bfire' || (f.outT || 0) > 45 || !f.fire)) {
        if (f.fire) { G.scene.remove(f.fire); if (f.kind === 'site' && f.ref && !f.ref.burntAt) this.buildingOut(f); }
        if (f.kind === 'forecourt') f.ref.isl.burning = false;
        if (f.ref && f.ref.ef === f) f.ref.ef = null;
        if (f.police && (f.police.status === 'new' || f.police.status === 'reported')) { f.police.status = 'cleared'; f.police.t = 0; }
        this.fires.splice(i, 1);
      }
    }
    if (G.traffic.hold) return;
    const want = this.fires.filter(f => this.alive(f) && f.units.length < f.need && f.retryT <= this.elapsed && Math.hypot(f.x - focus.x, f.z - focus.z) < 650)
      .sort((a, b) => (a.units.length - b.units.length) * 400 + Math.hypot(a.x - focus.x, a.z - focus.z) - Math.hypot(b.x - focus.x, b.z - focus.z));
    for (const f of want) {
      // a crew finishing up near it takes it first (firefight: the board below); otherwise a fresh appliance
      while (f.units.length < f.need && this.engines() < MAX_ENGINES && this.carRoom(f)) {
        if (!this.sendCrew('fire', f.x, f.z, f.label, null)) { f.tries++; f.retryT = this.elapsed + Math.min(22,2+f.tries*2); break; }
        const c = this.calls[this.calls.length - 1]; this.assignFire(c, f); f.units = this.live(f);
      }
      // none to send and nobody on it: an appliance still on its way somewhere is turned to it, if it's a good deal
      // nearer, and the fire it was going to still has another coming (or this one's much nearer, and nearer you)
      if (!f.units.length && this.engines() >= MAX_ENGINES) {
        let best = null, gain = 40;
        const df0 = Math.hypot(f.x - focus.x, f.z - focus.z);
        for (const c of this.calls) {
          if (c.service !== 'fire' || c.stage !== 'drive' || !c.f || c.f === f || !this.carRoom(f, c)) continue;
          const g = c.f, v = c.unit, dg = Math.hypot(g.x - v.x, g.z - v.z), df = Math.hypot(f.x - v.x, f.z - v.z);
          if (!(this.live(g).length > 1 || (df < dg * 0.5 && df0 < Math.hypot(g.x - focus.x, g.z - focus.z)))) continue;
          if (dg - df > gain) { gain = dg - df; best = c; }
        }
        if (best && this.redeploy(best, f.x, f.z)) { const g = best.f; this.assignFire(best, f); f.units = this.live(f); g.units = this.live(g); }
      }
      // a house or a building alight: an ambulance to stand by, and the police to close the road
      if ((f.kind === 'site' || f.kind === 'bfire') && f.units.length) {
        if (!f.standbySent && this.calls.filter(c => c.service === 'ambulance').length < 4) {
          f.standbySent = true;
          if (this.sendCrew('ambulance', f.x, f.z, 'standby at ' + f.label, null)) { f.standby = this.calls[this.calls.length - 1]; f.standby.standby = f; }
        }
        if (!f.police && G.police?.createIncident) {
          const net = G.net, sn = net.nearest(f.x, f.z, 60, e => net.flags[e] & 16), tmp = [0, 0, 0, 0, 0];
          let px = f.x, pz = f.z; if (sn) { net.at(sn.e * 2, sn.t * net.len[sn.e] || 0, tmp); if (Number.isFinite(tmp[0])) { px = tmp[0]; pz = tmp[2]; } }
          f.police = G.police.createIncident('fire', px, pz, [], { label: f.label === 'house fire' ? 'House fire · road closed' : 'Building fire · road closed' });
          if (f.police) f.police.medicalBusy = true;
        }
      }
    }
  }
  // an appliance (or an ambulance) that's finished where it is, sent on to (x, z) along the roads: back to driving,
  // blue lights on. False if there's no way there
  redeploy(c, x, z) {
    const G = this.G, net = G.net, v = c.unit;
    if (!net || !v || v.dead || v.player) return false;
    const sn = net.nearest(x, z, 90, e => net.flags[e] & 16) || net.nearest(x, z, 160, e => (net.flags[e] & 16) && !/service|track/.test(net.classes[net.cls[e]]));
    if (!sn) return false;
    const from = net.endNode(v.h);
    let best = null;
    for (const dest of [net.ea[sn.e], net.eb[sn.e]]) {
      const r = from === dest ? [] : net.route(from, dest, { limit: 40000 });
      if (!r) continue;
      // and on along the scene's own road from there, if it runs that way
      const on = [sn.e * 2, sn.e * 2 + 1].find(h => net.startNode(h) === dest && net.outD.get(dest).includes(h));
      const route = on != null ? [...r, on] : r, len = route.reduce((a, h) => a + net.len[h >> 1], 0);
      if (!best || len < best.len) best = { route, len };
    }
    if (!best) return false;
    v.route = [v.h, ...best.route]; v.ri = 0; v.dest = null;
    Object.assign(v, { parked: false, occupied: true, siren: true, loud: !!c.f && !c.f.ambient, lightsOnly: false, status: 'responding', target: { x, z }, hazard: false });
    if (c.hose) { G.scene.remove(c.hose.mesh, c.hose.branch); c.hose.mesh.geometry.dispose(); c.hose = null; }
    if (c.water) { G.scene.remove(c.water.jet, c.water.steam); c.water.jet.dispose?.(); c.water.steam.dispose?.(); c.water.stream?.geometry.dispose(); c.water = null; }
    if (c.crew) for (const p of c.crew) p.gone = true;
    Object.assign(c, { crew: null, stage: 'drive', t: 0, time: 0, bestD: 1e9, onLast: false, lastH: v.route[v.route.length - 1], pumpSide: null, aim: null, next: null, x, z, cut: 0, look: 0 });
    return true;
  }
  // ---------------------------------------------------------------- per frame
  update(dt) {
    const G = this.G; this.elapsed += dt;
    this.updateAmbient(dt);
    if (this.elapsed >= this.nextFire && !G.traffic.hold) {
      this.nextFire = this.elapsed + 520 + Math.random() * 520;
      if (!G.police.incidents.some(i => i.status !== 'cleared')) this.startFire();
    }
    if (this.elapsed >= this.nextBuilding && !G.traffic.hold) {
      this.nextBuilding = this.elapsed + 620 + Math.random() * 640;
      if (!G.police.incidents.some(i => i.status !== 'cleared')) this.startBuildingFire();
    }
    // the soot over a burnt-out house's windows stays while you're about, and goes once you're well away
    for (let i = this.scorch.length - 1; i >= 0; i--) { const o = this.scorch[i]; if (Math.hypot(o.position.x - G.focus.x, o.position.z - G.focus.z) > 450) { G.scene.remove(o); this.scorch.splice(i, 1); } }
    this.medicalClock=(this.medicalClock||0)+dt;
    if(this.medicalClock>=.25){this.dispatchInjuries(this.medicalClock);this.medicalClock=0;}
    // the fires on the board burn whether anyone's there yet or not (a house or a forecourt left alone a long while
    // burns itself out)
    for (const f of this.fires) {
      f.t += dt;
      if (f.kind === 'site' || f.kind === 'forecourt') {
        if (f.heat > 0 && !f.units.length && f.t > 420) f.heat = Math.max(0, f.heat - dt / 90);
        if (f.heat <= 0) { f.outT = (f.outT || 0) + dt; if (!f.outDone) { f.outDone = true; if (f.kind === 'site') this.buildingOut(f); else this.forecourtOut(f); } }
        if (f.kind === 'site' && f.fire) this.burnBuilding(f, dt); else if (f.kind === 'forecourt') this.burn(f, dt);
      }
    }
    if ((this._fireT -= dt) <= 0) this.dispatchFires();
    for (let i = this.calls.length - 1; i >= 0; i--) {
      const c = this.calls[i]; c.time += dt; c.t += dt;
      const v = c.unit;
      // the vehicle's been taken (by you) or wrecked, the patient's gone, or it's all taken far too long: stand down
      if (c.patient && c.patient.gone && !c.patient.carried && ['toRear', 'doors', 'wheel', 'treat'].includes(c.stage)) {
        const N = this.nextPatient(c);
        if (N) { c.patient = N; c.side = null; if (c.stage === 'treat') c.stage = 'wheel'; } else if (c.bed?.visible) { c.stage = 'stowEmpty'; c.t = 0; } else { c.stage = 'board'; c.t = 0; }
      }
      if (v.player || v.dead || c.time > 900) { this.end(c, true); this.calls.splice(i, 1); continue; }
      // ((v1.7.5) blown up, or alight: the appliance or the ambulance is finished, and so's the job; the crew run)
      if (wreckedUnit(v)) { this.unitLost(c); this.calls.splice(i, 1); continue; }
      this.unshunt(v, dt);
      // on the way to a fire that's gone out (someone else got there first): on to the nearest that still wants
      // someone, or home
      if (c.f && c.stage === 'drive' && (c.chk = (c.chk ?? 2) - dt) <= 0) {
        c.chk = 2;
        if (!this.alive(c.f)) {
          const n = this.nearestFire(c, 450);
          if (n && this.redeploy(c, n.x, n.z)) this.assignFire(c, n);
          else { this.end(c, false); this.calls.splice(i, 1); continue; }
        }
      }
      if (c.stage === 'drive') this.arrive(c, dt);
      else if (c.service === 'ambulance') this.ambulance(c, dt);
      else this.firefight(c, dt);
      if (c.respawn) {
        if (c.f) c.f.retryT = 0;
        this.end(c, true); if (!v.player && !v.dead) G.traffic.remove(v); this.calls.splice(i, 1); continue;
      }
      // (v0.94) the crew talk as they work: the fire brigade shouting over the fire, the paramedics to the patient
      if (c.crew && c.stage !== 'drive' && (c.talkT = (c.talkT ?? 1.2) - dt) <= 0) {
        c.talkT = 4.5 + Math.random() * 5;
        const who = c.crew[Math.floor(Math.random() * c.crew.length)];
        if (who && !who.gone) G.barks?.say?.(who, c.service === 'ambulance' ? 'medic' : 'fire_crew', { gain: 1.25 });
      }
      if (c.stage === 'done') { this.end(c, false); this.calls.splice(i, 1); }
    }
    // burnt-out shells go once they're well behind you
    if ((this._wreckT = (this._wreckT || 0) - dt) <= 0) {
      this._wreckT = 3;
      const cam = G.camera.position;
      for (let i = this.wrecks.length - 1; i >= 0; i--) {
        const w = this.wrecks[i];
        if (w.player || w.owner || !G.traffic.list.includes(w)) { this.wrecks.splice(i, 1); continue; }
        if (Math.hypot(w.x - cam.x, w.z - cam.z) > 350) { G.traffic.remove(w); this.wrecks.splice(i, 1); }
      }
    }
    this.actors.length = 0;
    for (const c of this.calls) if (c.crew) for (const p of c.crew) if (!p.gone) this.actors.push(p);
  }
  // where the nearest hose that's on is landing (audio.js: the hiss of the jet)
  hoseAt(cam) {
    let best = null, bd = 60;
    for (const c of this.calls) {
      if (!c.water?.jet.visible || !c.aim) continue;
      const d = Math.hypot(c.aim[0] - cam.x, c.aim[2] - cam.z);
      if (d < bd) { bd = d; best = c.aim; }
    }
    return best;
  }
  // pulled up (close, held up in traffic close by, or past the nearest it gets): park, hazards and blue lights, and
  // the crew get out at the cab doors
  arrive(c, dt) {
    const v = c.unit, P0 = c.service === 'ambulance' && c.incident ? this.waiting(c.incident)[0] : null;
    const tx = P0?.x ?? c.car?.x ?? c.x, tz = P0?.z ?? c.car?.z ?? c.z, d = Math.hypot(v.x - tx, v.z - tz);
    const near = c.service === 'fire' ? 18 : 20;
    // on the scene's own road (the last of the route), as close as it gets: past it, or off the end of it
    if (v.h === c.lastH) { c.onLast = true; c.bestD = Math.min(c.bestD, d); }
    const passed = c.onLast && (v.h !== c.lastH || d > c.bestD + 3) && c.bestD < 120;
    // (v1.2.9) or stopped close by for a while (a car across the road, the end of the way in): get out and walk it
    c.still = v.v < 0.3 && d < 60 ? (c.still || 0) + dt : 0;
    // held up close by (queued behind the first appliance there, the road blocked): park and go the rest on foot
    const queued = v.wait > 12 && d < 130;
    if (!(d < near || (d < 90 && v.wait > 6) || passed || c.still > 5 || queued)) {
      // stuck further off where nobody can see it: it's stood down and another sent (dispatchFires / dispatchInjuries)
      if (v.wait > 25 && (c.respawns || 0) < 3 && !this.G.camInfo?.visible?.(v.x, v.y + 2, v.z, 12)) c.respawn = true;
      return;
    }
    Object.assign(v, { occupied: true, parked: true, v: 0, siren: false, lightsOnly: true, target: null, status: 'onscene' });
    const fire = c.service === 'fire', n = fire ? 3 : 2, F = this.frame(v);
    c.crew = Array.from({ length: n }, (_, k) => {
      const side = k % 2 ? 1 : -1, front = k < 2 ? 0.22 : -0.05, [x, z] = this.door(v, F, side, front);
      return { id: v.id + '-crew-' + k, x, y: v.y, z, heading: v.heading + side * Math.PI / 2,
        look: fire ? { ...uniformLook(0x1d2333, 0x1d2333), band: 0xd6e33a, band2: 0xc9ccd0, h: 1 } : uniformLook(0x1f5e46, 0x1d3d30), hiVis: true, uniform: fire ? 1 : 2, hat: false,
        rig: fire ? 'firefighter' : undefined,   // (v1.2.9: up close, the firefighter in kit and helmet, on the hose: riggedPeople.js)
        speed: 0, speedNow: 0, t: 0, phase: k * 1.7, visible: true, alpha: 1, pose: 'idle', side, front };
    });
    const P = fire ? null : this.nextPatient(c);
    c.patient = P; c.stage = fire || P ? 'toRear' : 'check'; c.t = 0;
    this.G.audio?.play?.('Car_Door_Open', v.x, v.y + 1, v.z, 0.35);
  }
  // the vehicle's frame: forward and right; a point behind it (back metres past the rear, side to the right) and
  // one `along` forward of the centre
  frame(v) {
    const h = v.heading, fx = Math.cos(h), fz = Math.sin(h), rx = -fz, rz = fx, L2 = v.def.L / 2;
    return { fx, fz, rx, rz, rear: (back, side = 0) => [v.x - fx * (L2 + back) + rx * side, v.z - fz * (L2 + back) + rz * side],
      at: (along, side) => [v.x + fx * along + rx * side, v.z + fz * along + rz * side] };
  }
  // outside a door: `along` a fraction of the length forward of centre, on `side` (+1 right)
  door(v, F, side, along) { return F.at(v.def.L * along, side * (v.def.W / 2 + 0.45)); }
  // round the vehicle rather than through it: the corner to make for next (the shortest way round its four corners),
  // or null when the way is clear
  around(v, x0, z0, x1, z1) {
    const c = Math.cos(v.heading), s = Math.sin(v.heading), L2 = v.def.L / 2 + 0.45, W2 = v.def.W / 2 + 0.45, limX = L2 - 0.3, limZ = W2 - 0.3;
    const local = (x, z) => [(x - v.x) * c + (z - v.z) * s, -(x - v.x) * s + (z - v.z) * c];
    // does a straight line cross the vehicle (shrunk a little, so walking along its side is fine)?
    const blocked = (ax, az, bx, bz) => {
      let t0 = 0, t1 = 1;
      for (const [p, d, lim] of [[ax, bx - ax, limX], [az, bz - az, limZ]]) {
        if (Math.abs(d) < 1e-9) { if (p <= -lim || p >= lim) return false; continue; }
        let lo = (-lim - p) / d, hi = (lim - p) / d; if (lo > hi) [lo, hi] = [hi, lo];
        t0 = Math.max(t0, lo); t1 = Math.min(t1, hi); if (t0 >= t1) return false;
      }
      return true;
    };
    const pts = [local(x0, z0), [L2, W2], [L2, -W2], [-L2, -W2], [-L2, W2], local(x1, z1)];
    if (!blocked(...pts[0], ...pts[5])) return null;
    // shortest way from where they are (0) to where they're going (5), corner to corner
    const dist = [0, 1e9, 1e9, 1e9, 1e9, 1e9], prev = [-1, -1, -1, -1, -1, -1], done = [];
    for (let k = 0; k < 6; k++) {
      let u = -1; for (let i = 0; i < 6; i++) if (!done[i] && (u < 0 || dist[i] < dist[u])) u = i;
      if (u < 0 || dist[u] >= 1e9) break; done[u] = true;
      for (let w = 0; w < 6; w++) if (!done[w] && !blocked(...pts[u], ...pts[w])) { const d = dist[u] + Math.hypot(pts[w][0] - pts[u][0], pts[w][1] - pts[u][1]); if (d < dist[w]) { dist[w] = d; prev[w] = u; } }
    }
    if (prev[5] < 0) return null;
    let n = 5; while (prev[n] > 0) n = prev[n];
    if (n === 5) return null;
    const [cx, cz] = pts[n];
    return [v.x + c * cx - s * cz, v.z + s * cx + c * cz];
  }
  // walk a crew member towards (x, z); true once there. With a vehicle, round it rather than through it
  walk(p, x, z, dt, sp = 1.5, v = null) {
    const G = this.G;
    let tx = x, tz = z;
    const via = v && this.around(v, p.x, p.z, x, z);
    if (via) { tx = via[0]; tz = via[1]; }
    const dx = tx - p.x, dz = tz - p.z, d = Math.hypot(dx, dz);
    if (d < 0.25 && !via) { p.speedNow = 0; p.speed = 0; return true; }
    const step = Math.min(d, sp * dt);
    p.x += dx / (d || 1) * step; p.z += dz / (d || 1) * step;
    p.heading = lerpA(p.heading, Math.atan2(dz, dx), Math.min(1, dt * 10)); p.speedNow = sp; p.speed = sp; p.pose = p.carrying ? 'hold' : 'walk'; p.brace = 0; p.kneel = 0;
    p.phase = (p.phase + dt * sp * 2.85) % 6.283; p.t += dt;
    p.y = G.tiles.ground(p.x, p.z, p.y + 1) ?? p.y;
    return false;
  }
  // stand facing (x, z) (or, with kneel ±1, go down on that knee)
  face(p, x, z, pose, dt, brace = 0, kneel = 0) { p.heading = lerpA(p.heading, Math.atan2(z - p.z, x - p.x), Math.min(1, dt * 8)); p.speedNow = 0; p.speed = 0; p.pose = pose; p.brace = brace; p.kneel = lerp(p.kneel || 0, kneel, Math.min(1, dt * 5)); p.t += dt; }
  // a crew member kept at a spot that moves (with the stretcher), facing hd; walking to it if it's moved off
  place(p, x, z, hd, moving, dt, pose = 'hold') {
    const d = Math.hypot(x - p.x, z - p.z);
    if (d > 0.6) { this.walk(p, x, z, dt, 1.9); return; }
    p.x = x; p.z = z; p.y = this.G.tiles.ground(x, z, p.y + 1) ?? p.y; p.heading = lerpA(p.heading, hd, Math.min(1, dt * 8));
    p.speedNow = moving ? 1.25 : 0; p.speed = p.speedNow; p.pose = pose; p.brace = 0; p.kneel = 0;
    p.phase = (p.phase + dt * p.speedNow * 2.85) % 6.283; p.t += dt;
  }
  // back to the cab doors and in: true once everyone's in
  board(c, dt, F) {
    const v = c.unit; let all = true;
    for (const p of c.crew) {
      if (p.gone) continue;
      p.carrying = false;
      const [x, z] = this.door(v, F, p.side, p.front);
      if (this.walk(p, x, z, dt, 1.7, v)) { p.gone = true; this.G.audio?.play?.('Car_Door_Close', v.x, v.y + 1, v.z, 0.35); } else all = false;
    }
    return all;
  }
  // ---------------------------------------------------------------- the ambulance
  // the way a patient's body lies from their feet (as humans.js lays it): with the blow, or backwards for a car's
  bodyDir(P) { const R = P.react; return R ? (R.back >= 0 ? R.dir : R.dir + Math.PI) + (R.fallTurn || 0) : P.heading + Math.PI; }
  ambulance(c, dt) {
    const G = this.G, v = c.unit, F = this.frame(v), [A, B] = c.crew, P = c.patient;
    const ground = (x, z) => G.tiles.ground(x, z, v.y + 1) ?? v.y;
    switch (c.stage) {
      case 'check': {
        if (c.standby) {
          // (v1.2.9) standing by at a fire: by the back of the ambulance, watching it, until it's out
          const [ax, az] = F.rear(0.9, -0.7), [bx, bz] = F.rear(0.9, 0.7);
          if (this.walk(A, ax, az, dt, 1.4, v)) this.face(A, c.x, c.z, 'idle', dt);
          if (this.walk(B, bx, bz, dt, 1.4, v)) this.face(B, c.x, c.z, 'hold', dt);
          if ((c.look || 0) > 90 || c.t > 360) { c.stage = 'board'; c.t = 0; c.standby.standby = null; c.standby = null; }
          break;
        }
        // nobody to take: a look round the scene, then off
        const a = this.walk(A, c.x + 0.8, c.z, dt, 1.5, v), b = this.walk(B, c.x - 0.8, c.z, dt, 1.5, v);
        if (a) this.face(A, c.x, c.z, 'hold', dt, 0, 1);
        if (b) this.face(B, c.x, c.z, 'idle', dt);
        if (a && b && (c.look = (c.look || 0) + dt) > 8) { c.stage = 'board'; c.t = 0; }
        break;
      }
      case 'toRear': {
        // round to the back doors
        const [ax, az] = F.rear(0.55, -0.55), [bx, bz] = F.rear(0.55, 0.55);
        const a = this.walk(A, ax, az, dt, 1.7, v), b = this.walk(B, bx, bz, dt, 1.7, v);
        if (a && b) { c.stage = 'doors'; c.t = 0; G.audio?.play?.('Car_Trunk_Open', v.x, v.y + 1, v.z, 0.4); }
        break;
      }
      case 'doors': {
        // the doors open; the stretcher's drawn out at the deck's height, foot end first, lowered on to its wheels and
        // pumped up to working height
        const [rx, rz] = F.rear(0);
        if (c.t < 1.4) { this.face(A, rx, rz, 'hold', dt); this.face(B, rx, rz, 'hold', dt); }
        if (c.t > 0.9 && !c.bed?.visible) { if (!c.bed) { c.bed = this.stretcher(); G.scene.add(c.bed); } c.bed.visible = true; c.bedHd = v.heading + Math.PI; c.bedH = 0.6; c.side = null; }
        if (c.bed) {
          const out = smooth((c.t - 0.9) / 1.4), inX = v.x - F.fx * (v.def.L / 2 - 0.9), inZ = v.z - F.fz * (v.def.L / 2 - 0.9), [ox, oz] = F.rear(1.25);
          c.bedX = lerp(inX, ox, out); c.bedZ = lerp(inZ, oz, out);
          c.bedH = c.t < 2.3 ? 0.6 : lerp(0.6, 0.34, smooth((c.t - 2.3) / 0.4)) + (0.86 - 0.34) * smooth((c.t - 2.8) / 1.0);
          this.setBed(c, ground(c.bedX, c.bedZ));
          // one at the foot end drawing it out, the other at its side
          const ex = Math.cos(c.bedHd), ez = Math.sin(c.bedHd);
          if (c.t > 1.4) { this.place(A, c.bedX + ex * 1.25, c.bedZ + ez * 1.25, c.bedHd + Math.PI, c.t < 2.3, dt); this.place(B, c.bedX - ez * 0.62, c.bedZ + ex * 0.62, c.bedHd - Math.PI / 2, false, dt); }
        }
        if (c.t > 3.9) { c.stage = P && !P.gone ? 'wheel' : 'stowEmpty'; c.t = 0; }
        break;
      }
      case 'wheel': case 'back': {
        // wheeled over to park alongside the patient, or back to the doors with them on it
        const toPatient = c.stage === 'wheel';
        let gx, gz, gh;
        if (toPatient) {
          const bd = this.bodyDir(P), tx = P.x + Math.cos(bd) * 0.85, tz = P.z + Math.sin(bd) * 0.85, mx = -Math.sin(bd), mz = Math.cos(bd);
          if (c.side == null) c.side = (c.bedX - tx) * mx + (c.bedZ - tz) * mz >= 0 ? 1 : -1;
          gx = tx + mx * c.side * 0.95; gz = tz + mz * c.side * 0.95; gh = bd + Math.PI;
        } else { [gx, gz] = F.rear(1.25); gh = v.heading + Math.PI; }
        const dx = gx - c.bedX, dz = gz - c.bedZ, d = Math.hypot(dx, dz);
        let moving = false;
        if (d > 0.12) {
          // pushed along: it turns as it goes (slowly into a tight turn); the last bit squared up by hand
          const hd = Math.atan2(dz, dx), e = wrap(hd - c.bedHd), sp = Math.min(d, 1.25 * dt * (Math.abs(e) > 1.2 ? 0.25 : 1));
          if (d > 0.7) { c.bedHd += clamp(e, -dt * 1.8, dt * 1.8); c.bedX += Math.cos(c.bedHd) * sp; c.bedZ += Math.sin(c.bedHd) * sp; }
          else { c.bedX += dx / d * Math.min(d, 0.6 * dt); c.bedZ += dz / d * Math.min(d, 0.6 * dt); }
          moving = true;
        } else {
          // there: swung round to lie alongside them (or square to the doors)
          const e = wrap(gh - c.bedHd);
          if (Math.abs(e) > 0.04) { c.bedHd += clamp(e, -dt * 1.1, dt * 1.1); moving = true; }
          else { c.t = 0; c.stage = toPatient ? 'treat' : 'load'; }
        }
        const gy = ground(c.bedX, c.bedZ); this.setBed(c, gy);
        // one pushing at the head end, the other walking at the foot end guiding it
        const ex = Math.cos(c.bedHd), ez = Math.sin(c.bedHd);
        this.place(B, c.bedX - ex * 1.42, c.bedZ - ez * 1.42, c.bedHd, moving, dt, 'hold');
        this.place(A, c.bedX + ex * 0.75 + ez * 0.62, c.bedZ + ez * 0.75 - ex * 0.62, moving ? c.bedHd : c.bedHd + Math.PI / 2, moving, dt, moving ? 'walk' : 'hold');
        if (!toPatient) this.carry(c, gy);
        break;
      }
      case 'treat': {
        // kneeling either side of them, working on them
        const bd = this.bodyDir(P), tx = P.x + Math.cos(bd) * 0.85, tz = P.z + Math.sin(bd) * 0.85, mx = -Math.sin(bd), mz = Math.cos(bd), s = c.side || 1;
        if (this.walk(A, tx - mx * s * 0.62, tz - mz * s * 0.62, dt, 1.3)) this.face(A, tx, tz, 'hold', dt, 0, 1);
        if (this.walk(B, P.x + Math.cos(bd) * 2.05, P.z + Math.sin(bd) * 2.05, dt, 1.3)) this.face(B, tx, tz, 'hold', dt, 0, -1);
        this.setBed(c, ground(c.bedX, c.bedZ));
        if (c.t > (P.dead ? 7 : 11)) { c.stage = 'lift'; c.t = 0; this.pickUp(c); }
        break;
      }
      case 'lift': {
        // up and on to the stretcher
        const gy = ground(c.bedX, c.bedZ), e = smooth((c.t - 0.3) / 1.6), [fx, fz, fy] = this.bedSpot(c, gy), L0 = c.liftFrom;
        P.x = lerp(L0[0], fx, e); P.z = lerp(L0[1], fz, e); P.y = lerp(L0[2], fy, e) + Math.sin(Math.PI * e) * 0.2; P.heading = lerpA(L0[3], c.bedHd, e);
        const mx = P.x - Math.cos(P.heading) * 0.8, mz = P.z - Math.sin(P.heading) * 0.8;
        this.face(A, mx, mz, 'hold', dt); this.face(B, mx, mz, 'hold', dt);
        if (c.t > 2.1) { c.stage = 'back'; c.t = 0; if (c.incident && !this.waiting(c.incident).length) c.incident.medicalDone = true; }
        break;
      }
      case 'load': {
        // in, head first: lifted to the deck and slid in (its legs folding up), the doors shut
        const k = smooth(c.t / 1.8), [rx0, rz0] = F.rear(1.25), inX = v.x - F.fx * (v.def.L / 2 - 1.1), inZ = v.z - F.fz * (v.def.L / 2 - 1.1);
        c.bedX = lerp(rx0, inX, k); c.bedZ = lerp(rz0, inZ, k); c.bedH = lerp(0.86, 0.66, smooth(c.t / 0.6));
        const gy = ground(c.bedX, c.bedZ); this.setBed(c, gy); this.carry(c, gy);
        const ex = Math.cos(c.bedHd), ez = Math.sin(c.bedHd);
        if (c.t < 1.5) { this.place(B, c.bedX + ex * 1.35, c.bedZ + ez * 1.35, c.bedHd + Math.PI, k < 1, dt); this.place(A, c.bedX - ez * 0.62, c.bedZ + ex * 0.62, c.bedHd - Math.PI / 2, k < 1, dt); }
        else { this.face(A, ...F.rear(0), 'hold', dt); this.face(B, ...F.rear(0), 'hold', dt); }
        if (c.t > 1.9 && c.bed.visible) { P.gone = true; c.bed.visible = false; G.audio?.play?.('Car_Door_Close', v.x, v.y + 1, v.z, 0.45); }
        if (c.t > 2.4) {
          c.alive ||= !P.dead;
          // more hurt here: the stretcher comes out again for the next one
          const N = this.nextPatient(c);
          if (N) { c.patient = N; c.stage = 'doors'; c.t = 0; }
          else { c.stage = 'board'; c.t = 0; }
        }
        break;
      }
      case 'stowEmpty': {
        // nobody to take after all: the stretcher goes back in
        const k = smooth(c.t / 1.5), [rx0, rz0] = F.rear(1.25), inX = v.x - F.fx * (v.def.L / 2 - 1.1), inZ = v.z - F.fz * (v.def.L / 2 - 1.1);
        c.bedX = lerp(rx0, inX, k); c.bedZ = lerp(rz0, inZ, k); c.bedH = lerp(c.bedH, 0.66, Math.min(1, dt * 4)); this.setBed(c, ground(c.bedX, c.bedZ));
        if (c.t > 1.6) { c.bed.visible = false; c.stage = 'board'; c.t = 0; }
        break;
      }
      case 'board': if (this.board(c, dt, F)) {
        // (v1.2.9) nobody aboard who needs a hospital: on to the nearest scene with someone still waiting and no
        // ambulance on the way, if there's one about, rather than back to the station
        const inc = c.alive ? null : this.nextScene(c);
        if (inc && this.redeploy(c, inc.x, inc.z)) {
          const old = c.incident;
          if (old) { old.ambulances = Math.max(0, (old.ambulances || 1) - 1); old.medicalBusy = this.calls.some(o => o !== c && o.service === 'ambulance' && o.incident === old); for (const p of this.patientsOf(old)) if (p.claimedBy === c) p.claimedBy = null; }
          Object.assign(c, { incident: inc, patient: null, side: null, standby: null });
          inc.ambulances = (inc.ambulances || 0) + 1; inc.medicalSent = true; inc.medicalBusy = true;
        } else c.stage = 'done';
      } break;
    }
  }
  // a scene within reach of an ambulance that's free with someone still waiting there and no ambulance on its way
  nextScene(c) {
    const v = c.unit; let best = null, bd = 400;
    for (const inc of this.G.police?.incidents || []) {
      if (inc === c.incident || !inc.injury || inc.status === 'new' || inc.medicalClosed || (inc.ambulances || 0) > 0 || !this.waiting(inc).length) continue;
      const d = Math.hypot(inc.x - v.x, inc.z - v.z); if (d < bd) { bd = d; best = inc; }
    }
    return best;
  }
  // the wheeled stretcher: frame, mattress, pillow, backrest and rails on four legs with castors (local +x the foot end)
  stretcher() {
    const g = new THREE.Group(), M = this.mats, B = this.geos.box;
    const part = (mat, sx, sy, sz, x, y, z) => { const m = new THREE.Mesh(B, mat); m.scale.set(sx, sy, sz); m.position.set(x, y, z); g.add(m); return m; };
    part(M.frame, 1.95, 0.045, 0.58, 0, 0, 0); part(M.mattress, 1.85, 0.09, 0.54, 0, 0.065, 0); part(M.pillow, 0.34, 0.07, 0.44, -0.72, 0.14, 0);
    part(M.frame, 0.04, 0.3, 0.56, -0.98, 0.15, 0); part(M.frame, 0.03, 0.03, 0.6, 0.99, 0.08, 0);
    for (const sz of [-0.3, 0.3]) part(M.frame, 1.2, 0.025, 0.025, 0.1, 0.16, sz);
    g.userData.legs = [];
    for (const sx of [-0.78, 0.78]) for (const sz of [-0.24, 0.24]) {
      const leg = part(M.frame, 0.035, 1, 0.035, sx, -0.5, sz), w = new THREE.Mesh(this.geos.wheel, M.wheel); w.position.set(sx, -1, sz); g.add(w);
      g.userData.legs.push([leg, w]);
    }
    for (const o of g.children) { o.castShadow = true; o.receiveShadow = true; }
    return g;
  }
  setBed(c, gy) {
    const g = c.bed, h = c.bedH; if (!g) return;
    g.position.set(c.bedX, gy + h, c.bedZ); g.rotation.set(0, -c.bedHd, 0);
    for (const [leg, w] of g.userData.legs) { const L = Math.max(0.05, h - 0.07); leg.scale.y = L; leg.position.y = -L / 2; w.position.y = -(h - 0.065); }
  }
  // where the patient lies on the stretcher: feet at the foot end, head on the pillow (humans.js lays them back from
  // their feet)
  bedSpot(c, gy) { return [c.bedX + Math.cos(c.bedHd) * 0.84, c.bedZ + Math.sin(c.bedHd) * 0.84, gy + c.bedH + 0.1]; }
  // the patient is the stretcher's now: lying on their back (the way they were lying), moved with it (peds.js leaves
  // them be, and they're nobody's witness or target)
  pickUp(c) {
    const P = c.patient, bd = this.bodyDir(P);
    c.liftFrom = [P.x, P.z, P.y, bd + Math.PI];
    Object.assign(P, { carried: true, mode: 'chase', react: null, impact: null, wound: null, fall: 0.999, brace: 0, fallT: 1e9, pose: 'idle', speedNow: 0, reactT: 0, phoneT: 0, awaitingMedic: false, medicFall: false, heading: bd + Math.PI });
  }
  carry(c, gy) { const P = c.patient; if (!P || !P.carried) return; const [x, z, y] = this.bedSpot(c, gy); P.x = x; P.z = z; P.y = y; P.heading = c.bedHd; }
  // ---------------------------------------------------------------- the fire brigade
  firefight(c, dt) {
    const G = this.G, v = c.unit, F = this.frame(v), [A, B, C] = c.crew, f = c.f;
    const car = c.car || (c.incident && G.traffic.byId.get(c.incident.parties?.[0]));
    const fx = car?.x ?? c.x, fz = car?.z ?? c.z, fy = car?.y ?? c.fy ?? v.y;
    // (a building: the jet goes on whichever window's burning worst, the second crew on the next worst; the crew stay
    // where they set up)
    const aims = f?.aims, aim = aims?.length ? aims[(c.slot || 0) % aims.length] : c.aimAt;
    const ax = aim?.[0] ?? fx, ay = aim?.[1] ?? fy, az = aim?.[2] ?? fz;
    // the pump and its deliveries: by the back, on the fire's side
    if (c.pumpSide == null) c.pumpSide = ((fx - v.x) * F.rx + (fz - v.z) * F.rz) >= 0 ? 1 : -1;
    const s = c.pumpSide, back = -v.def.L / 2 + 1.1, [kx, kz] = F.at(back, s * (v.def.W / 2 + 0.12)), [ox, oz] = F.at(back, s * (v.def.W / 2 + 0.7));
    // (a second crew at the same fire comes at it from a little further round)
    const dir = Math.atan2(oz - fz, ox - fx) + (c.slot ? (c.slot % 2 ? 0.55 : -0.55) : 0), nx = fx + Math.cos(dir) * 6.5, nz = fz + Math.sin(dir) * 6.5;
    const stand = k => F.at(back + k, s * (v.def.W / 2 + 0.6));
    switch (c.stage) {
      case 'toRear': {
        // to the lockers by the pump
        const a = this.walk(A, ...stand(-0.6), dt, 2, v), b = this.walk(B, ...stand(0.6), dt, 2, v), d = this.walk(C, ox, oz, dt, 2, v);
        if (a && b && d) { c.stage = 'lockers'; c.t = 0; G.audio?.play?.('Car_Hood_Open', v.x, v.y + 1, v.z, 0.4); }
        break;
      }
      case 'lockers': {
        // the lockers open, the hose and the branch (or the cutting gear) come out
        this.face(A, kx, kz, 'hold', dt); this.face(B, kx, kz, 'hold', dt); this.face(C, kx, kz, 'hold', dt);
        if (c.t > 2.2) {
          c.t = 0; A.carrying = B.carrying = true;
          if (!f) c.stage = 'toCar';
          // (out before they got the hose off: another fire, or home)
          else if (!this.alive(f)) { c.next = this.nearestFire(c); c.stage = 'stow'; A.carrying = B.carrying = false; }
          else { c.stage = 'runOut'; c.hose = this.hoseMesh(); G.scene.add(c.hose.mesh, c.hose.branch); }
        }
        break;
      }
      case 'runOut': {
        // the hose run out: the branch to the fire, the second on the line behind him, the third on the pump
        const mx = lerp(ox, nx, 0.6), mz = lerp(oz, nz, 0.6);
        const a = this.walk(A, nx, nz, dt, 2.6, v), b = this.walk(B, mx - Math.sin(dir) * 0.6, mz + Math.cos(dir) * 0.6, dt, 2.4, v);
        this.face(C, kx, kz, 'point', dt);
        this.layHose(c, kx, kz);
        if (a && b) { c.stage = 'spray'; c.t = 0; if (!c.water) { c.water = this.waterMesh(); G.scene.add(c.water.jet, c.water.steam); } }
        break;
      }
      case 'spray': case 'damp': {
        // the jet on the fire until it's out, then a little longer on the hot shell
        this.face(A, ax, az, 'hold', dt); this.face(B, ax, az, 'hold', dt); this.face(C, kx, kz, 'point', dt);
        this.layHose(c, kx, kz);
        const on = c.stage === 'spray' || c.t < 3;
        this.spray(c, dt, ax, ay, az, on);
        // (a car in a quarter of a minute; a house or a shop, or a forecourt, takes a good deal longer: two crews on it,
        // half as long)
        const takes = f?.kind === 'site' || f?.kind === 'bfire' ? 45 : f?.kind === 'forecourt' ? 32 : 14;
        if (c.stage === 'spray') {
          if (c.car) f.heat = Math.min(f.heat, G.vfire?.douse?.(c.car, dt, takes) ?? 0); else f.heat = Math.max(0, f.heat - dt / takes);
          if (f.heat <= 0 || !this.alive(f)) { c.stage = 'damp'; c.t = 0; if (c.car) this.burnOut(c); }
        }
        else if (c.t > 6) {
          // out: the nearest fire still wanting a crew, the hose walked over to it if it's close by (a car alight in
          // front of the house), or made up and driven on to it
          const next = this.nearestFire(c);
          if (next && Math.hypot(next.x - v.x, next.z - v.z) < (next.kind === 'car' && f?.kind === 'car' ? CAR_WALK : WALK_ON)) { this.assignFire(c, next); c.stage = 'runOut'; c.t = 0; c.water.jet.visible = false; }
          else { c.next = next; c.stage = 'makeUp'; c.t = 0; c.water.jet.visible = false; }
        }
        break;
      }
      case 'makeUp': {
        // the hose made up: walked back in to the pump
        this.spray(c, dt, ax, ay, az, false);
        const a = this.walk(A, ox, oz, dt, 1.5, v), b = this.walk(B, ...stand(0.6), dt, 1.5, v);
        this.face(C, kx, kz, 'hold', dt);
        this.layHose(c, kx, kz);
        if (a && b) { c.stage = 'stow'; c.t = 0; c.hose.mesh.visible = c.hose.branch.visible = false; A.carrying = B.carrying = false; }
        break;
      }
      case 'toCar': {
        // someone trapped: the cutting gear to the car's doors, on the engine's side of it
        const cx = car?.x ?? fx, cz = car?.z ?? fz, ch = car?.heading ?? 0, w = (car?.def?.W ?? 1.8) / 2 + 0.55;
        const sx = -Math.sin(ch), sz = Math.cos(ch), side = ((v.x - cx) * sx + (v.z - cz) * sz) >= 0 ? 1 : -1;
        const a = this.walk(A, cx + sx * side * w + Math.cos(ch) * 0.4, cz + sz * side * w + Math.sin(ch) * 0.4, dt, 2, v);
        const b = this.walk(B, cx + sx * side * w - Math.cos(ch) * 0.8, cz + sz * side * w - Math.sin(ch) * 0.8, dt, 2, v);
        this.face(C, kx, kz, 'point', dt);
        if (a && b) {
          this.face(A, cx, cz, 'hold', dt, 0, 1); this.face(B, cx, cz, 'hold', dt);
          if ((c.cut = (c.cut || 0) + dt) > 20) { c.stage = 'cutDone'; c.t = 0; }
        }
        break;
      }
      case 'cutDone': {
        const a = this.walk(A, ox, oz, dt, 1.6, v), b = this.walk(B, ...stand(0.6), dt, 1.6, v);
        this.face(C, kx, kz, 'hold', dt);
        if (a && b) { c.stage = 'stow'; c.t = 0; A.carrying = B.carrying = false; }
        break;
      }
      case 'stow': {
        this.face(A, kx, kz, 'hold', dt); this.face(B, kx, kz, 'hold', dt); this.face(C, kx, kz, 'hold', dt);
        if (c.t > 1.8) { c.stage = 'board'; c.t = 0; G.audio?.play?.('Car_Hood_Close', v.x, v.y + 1, v.z, 0.4); }
        break;
      }
      case 'board': if (this.board(c, dt, F)) {
        // in: on to the next fire if there is one wanting them, or home
        const next = c.next && this.alive(c.next) && this.live(c.next).filter(u => u !== c).length < c.next.need ? c.next : this.nearestFire(c);
        if (next && this.redeploy(c, next.x, next.z)) this.assignFire(c, next); else c.stage = 'done';
      } break;
    }
  }
  // the forecourt: a pool of burning petrol round the pumps, black smoke rolling out under the canopy
  burn(f, dt) {
    const S = f.src; if (!S) return;
    const damp = f.heat <= 0;
    S.heat = f.heat ?? 1; S.smoke = Math.max(S.heat * 1.4, damp ? Math.max(0, 0.7 - (f.outT || 0) / 20) : 0); S.dark = damp ? 0.55 : 0.03;
    this.G.fireFx?.burn(S, dt);
  }
  burnOut(c) {
    const car = c.car; if (!car) return;
    if (car.burning) this.G.vfire?.out?.(car);
  }
  // ---------------------------------------------------------------- building fires
  // A house, a shop, a takeaway or a pub alight (one of the buildings you can go into: interiors.json gives its front
  // wall and its floors), or a petrol station's forecourt (a pump shot up): flames out of the windows and up the
  // front, a column of black smoke off the roof, a 999 call, and the fire brigade, who run the hose out to the front
  // and knock it down window by window. What's left is soot over the windows.
  startBuildingFire() {
    const G = this.G, I = G.interiors, f = G.focus, me = G.brothers.me;
    if (!I?.ready || this.engines() >= MAX_ENGINES - 1) return false;
    const list = [];
    for (const s of I.sites) {
      if (!BURNABLE.has(s.kind) || s.brothersHome || s.id === me.inside || s.burning || (s.burntAt && G.time - s.burntAt < 1800)) continue;
      const d = Math.hypot(s.dx - f.x, s.dz - f.z);
      if (d > 70 && d < 320) list.push(s);
    }
    return list.length ? this.igniteBuilding(list[Math.floor(Math.random() * list.length)]) : false;
  }
  igniteBuilding(s) {
    const G = this.G, I = G.interiors;
    if (!s || s.burning) return false;
    const out = (s.door?.wall || 0.2) + 0.4, [fx, fz] = I.toWorld(s, s.W / 2, -out);
    const home = HOMES.has(s.kind);
    const gy = Math.max(s.base, G.tiles.ground(s.dx, s.dz) ?? s.base);
    this._ambient = true; const f = this.report('site', s, fx, fz, { label: home ? 'house fire' : 'building fire', fy: gy + 1.4, gy, extra: { building: s } }); this._ambient = false;
    f.fire = this.buildingFireMesh(s, gy); G.scene.add(f.fire);
    s.burning = true;
    return true;
  }
  // the windows it shows at (the ground floor's along the front, and upstairs on a house of two floors), each a fire
  // behind the glass and flames licking out and up the wall; the smoke off the roof
  buildingFireMesh(s, gy) {
    const I = this.G.interiors, M = this.mats, g = new THREE.Group();
    const fh = s.floorH || 2.7, lv = Math.max(1, s.lv || 1), wall = s.wall || fh * lv, face = -(s.door?.wall || 0.2) - 0.04;
    const xs = s.W > 8 ? [0.2, 0.5, 0.8] : s.W > 5 ? [0.27, 0.73] : [0.5];
    const spots = xs.map(fr => [s.W * fr, gy + 0.95]);
    if (lv >= 2) for (const fr of xs.slice(0, 2)) spots.push([s.W * Math.min(0.85, fr + 0.06), gy + fh + 0.95]);
    const yaw = Math.atan2(-s.ay[0], -s.ay[1]);   // facing out to the street
    const ox = Math.sin(yaw), oz = Math.cos(yaw);
    g.userData.windows = spots.map(([lx, y], w) => {
      const [x, z] = I.toWorld(s, lx, face);
      const win = new THREE.Group(); win.position.set(x, y, z); win.rotation.y = yaw;
      const glow = new THREE.Mesh(this.geos.box, M.glow); glow.scale.set(0.95, 1.15, 0.01); glow.position.set(0, 0.45, 0.01); win.add(glow);
      // (the flames: just outside the opening, along the wall)
      win.userData.src = { x: x + ox * 0.22, y: y + 0.2, z: z + oz * 0.22, heading: -yaw, hx: 0.42, hz: 0.1, h: 1.5, embers: 1.2, rate: 1.1, size: 0.9, smokeRate: 0.8, density: 0.85 };
      win.userData.w = w; win.userData.glow = glow;
      g.add(win); return win;
    });
    const [rx, rz] = I.toWorld(s, s.W / 2, s.D * 0.45);
    g.userData.roof = { x: rx, y: gy + wall + 0.3, z: rz, heading: -yaw, hx: Math.min(4, s.W * 0.3), hz: Math.min(3, s.D * 0.25), h: 1.2, heat: 0, embers: 0.6, smokeRate: 2.4, density: 0.9 };
    const [fx, fz] = I.toWorld(s, s.W / 2, face - 2.5);
    g.userData.front = [fx, gy + 2.2, fz];
    return g;
  }
  burnBuilding(c, dt) {
    const G = this.G, g = c.fire, t = c.t, k = c.heat ?? 1, W = g.userData.windows, n = W.length;
    const damp = k <= 0;
    let worst = null, wk = 0;
    for (const win of W) {
      // they go out one after another as the jet works along them (the last to catch, first out)
      const th = win.userData.w / (n + 1), kw = clamp((k - th) / (1 - th), 0, 1);
      const fl = 0.85 + 0.15 * Math.sin(t * 9 + win.userData.w * 2.1);
      win.userData.glow.visible = kw > 0.04; win.userData.glow.scale.y = 1.15 * (0.5 + 0.5 * kw) * fl;
      const S = win.userData.src;
      S.heat = kw; S.smoke = kw * 0.9 + (damp && kw < 0.05 ? Math.max(0, 0.35 - (c.outT || 0) / 40) : 0); S.dark = damp || kw < 0.3 ? 0.5 : 0.04;
      if (S.heat > 0.01 || S.smoke > 0.01) G.fireFx?.burn(S, dt);
      win.userData.kw = kw;
    }
    // (the worst two windows: one for each crew)
    const hot = W.filter(w => w.userData.kw > 0.04).sort((a, b) => b.userData.kw - a.userData.kw).slice(0, 2);
    if (hot.length) c.aims = hot.map(w => [w.position.x, w.position.y + 0.6, w.position.z]);
    // black smoke pouring off the roof while it's burning, thinning to a grey haze once it's out
    const R = g.userData.roof, sm = Math.max(k, damp ? Math.max(0, 0.6 - (c.outT || 0) / 30) : 0);
    R.smoke = sm * 1.3; R.dark = damp ? 0.5 : 0.03; R.heat = k > 0.75 ? (k - 0.75) * 2.4 : 0;
    if (sm > 0.02) G.fireFx?.burn(R, dt);
    if (k > 0.02) { const [lx, ly, lz] = g.userData.front, f = 0.82 + 0.12 * Math.sin(t * 11) + 0.06 * Math.sin(t * 27); G.fireFx?.light(lx, ly, lz, 1, 0.48, 0.14, 2.6 * k * f, 16); }
  }
  sootMaterial() {
    if (this.mats.soot) return this.mats.soot;
    const cv = document.createElement('canvas'); cv.width = 64; cv.height = 128; const g = cv.getContext('2d');
    g.filter = 'blur(4px)';
    for (let i = 0; i < 9; i++) {   // smoke-stained plumes rising from the window's head, ragged at the top
      const x = 14 + i * 4.5 + Math.sin(i * 2.3) * 3, w = 10 + (i % 3) * 5, top = 18 + ((i * 37) % 30);
      const gr = g.createLinearGradient(0, 118, 0, top); gr.addColorStop(0, 'rgba(10,8,7,0.95)'); gr.addColorStop(0.55, 'rgba(18,15,13,0.55)'); gr.addColorStop(1, 'rgba(25,22,20,0)');
      g.fillStyle = gr; g.beginPath(); g.ellipse(x, (118 + top) / 2, w, (118 - top) / 2, 0, 0, Math.PI * 2); g.fill();
    }
    const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace;
    return (this.mats.soot = new THREE.MeshBasicMaterial({ map: t, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }));
  }
  buildingOut(c) {
    const G = this.G, s = c.building || (c.kind === 'site' ? c.ref : null); if (!s || s.burntAt) return;
    s.burning = false; s.burntAt = G.time;
    // soot over each window that burned, up the wall from its head
    for (const win of c.fire?.userData.windows || []) {
      const m = new THREE.Mesh(this.geos.plane ??= new THREE.PlaneGeometry(1, 1), this.sootMaterial()); m.scale.set(1.5, 2.0, 1);
      m.position.copy(win.position); m.position.y += 1.25; m.rotation.y = win.rotation.y;
      m.position.x += Math.sin(win.rotation.y) * 0.02; m.position.z += Math.cos(win.rotation.y) * 0.02;
      G.scene.add(m); this.scorch.push(m);
    }
  }
  // ---------------------------------------------------------------- the forecourt
  // rounds through a pump: three and it goes up, a fire on the island that rolls black smoke out under the canopy
  shotLine(o, d, len) {
    const G = this.G, F = G.fuel; if (!F?.stations?.length) return;
    for (const st of F.stations) {
      if (Math.hypot(st.x - o.x, st.z - o.z) > 80 || !st.islands) continue;
      for (const isl of st.islands) {
        if (isl.burning) continue;
        // the nearest the round's line comes to the island's pumps, at pump height
        const gy = G.tiles.ground(isl.x, isl.z) ?? st.base ?? o.y, tx = isl.x - o.x, ty = gy + 1.0 - o.y, tz = isl.z - o.z;
        const tt = clamp(tx * d.x + ty * d.y + tz * d.z, 0, len), px = o.x + d.x * tt - isl.x, py = o.y + d.y * tt - (gy + 1.0), pz = o.z + d.z * tt - isl.z;
        if (Math.hypot(px, pz) > 0.8 || Math.abs(py) > 0.95) continue;
        isl.hits = (isl.hits || 0) + 1;
        G.breakables?.debris?.spark?.(6, isl.x, gy + 1, isl.z, -d.x * 3, 2, -d.z * 3, 3);
        if (isl.hits >= 3) this.igniteForecourt(st, isl);
        return;
      }
    }
  }
  igniteForecourt(st, isl) {
    const G = this.G;
    if (isl.burning) return false;
    isl.burning = true;
    G.peds?.disturb?.(isl.x, isl.z, 60, 'gun');   // (everyone runs)
    const gy = G.tiles.ground(isl.x, isl.z) ?? st.base ?? 0;
    const f = this.report('forecourt', { st, isl }, isl.x, isl.z, { label: 'petrol station fire', fy: gy + 0.8, gy });
    f.fire = new THREE.Group(); G.scene.add(f.fire);
    f.src = { x: isl.x, y: gy + 0.05, z: isl.z, heading: isl.heading ?? 0, hx: 2.6, hz: 1.4, h: 2.4, embers: 1.5, rate: 1.3, size: 1.2, smokeRate: 1.6, density: 0.9, light: 3, reach: 20 };
    // the pump goes up: a fireball rolling out under the canopy
    G.vfire?.boom?.(isl.x, gy + 0.9, isl.z, 1.2, 'player');
    return true;
  }
  forecourtOut(f) {
    const { isl } = f.ref; isl.burning = false; isl.hits = 0; isl.burnt = this.G.time;
  }
  // the hose: a ribbon turned to face the camera (so it reads as a round hose from any angle), from the pump
  // coupling down to the ground, along it to the second firefighter, up through his hands and on to the branch
  hoseMesh() {
    const N = 44, pos = new Float32Array(N * 2 * 3), idx = [];
    for (let i = 0; i < N - 1; i++) { const a = i * 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setIndex(idx);
    const mesh = new THREE.Mesh(g, this.mats.hose); mesh.frustumCulled = false;
    const branch = new THREE.Mesh(this.geos.cone, this.mats.branch); branch.scale.set(0.045, 0.42, 0.045);
    return { mesh, branch, N, curve: new THREE.CatmullRomCurve3(Array.from({ length: 6 }, () => new THREE.Vector3())) };
  }
  layHose(c, kx, kz) {
    const G = this.G, H = c.hose; if (!H) return;
    const [A, B] = c.crew;
    const ground = (x, z) => (G.tiles.ground(x, z, c.unit.y + 1) ?? c.unit.y) + 0.05;
    const hand = (p, f, up) => [p.x + Math.cos(p.heading) * f, (p.y || 0) + up, p.z + Math.sin(p.heading) * f];
    let [ax, ay, az] = hand(A, 0.5, 1.12), [bx, by, bz] = hand(B, 0.42, 1.02);
    // (v1.2.9) drawn in full (riggedPeople.js), the branch is where his hands are: the hose into the back hand, the
    // branch from it through the front one; the second man holds the line in his
    const rig = G.people?.rigs, fresh = p => p.gripL && rig && p.gripAt >= (rig.frameNo || 0) - 2;
    const gA = fresh(A), gB = fresh(B);
    if (gA) [ax, ay, az] = A.gripR;
    if (gB) [bx, by, bz] = B.gripR;
    // a lazy bend in the line on the ground either side of the second man
    const m1x = lerp(kx, bx, 0.55), m1z = lerp(kz, bz, 0.55), m2x = lerp(bx, ax, 0.5), m2z = lerp(bz, az, 0.5);
    const ctrl = [[kx, ground(kx, kz) + 0.75, kz], [kx + (bx - kx) * 0.08, ground(kx, kz), kz + (bz - kz) * 0.08], [m1x + 0.35, ground(m1x, m1z), m1z - 0.35], [bx, by, bz], [m2x, ground(m2x, m2z) + 0.25, m2z], [ax, ay, az]];
    ctrl.forEach(([x, y, z], i) => H.curve.points[i].set(x, y, z));
    H.curve.needsUpdate = true; H.curve.updateArcLengths?.();
    const pts = H.curve.getSpacedPoints(H.N - 1), cam = G.camera.position, P = H.mesh.geometry.attributes.position.array;
    const t = this._p, sd = this._s, vv = this._v;
    for (let i = 0; i < H.N; i++) {
      const a = pts[Math.max(0, i - 1)], b = pts[Math.min(H.N - 1, i + 1)];
      t.subVectors(b, a).normalize(); vv.subVectors(pts[i], cam); sd.crossVectors(t, vv).normalize().multiplyScalar(0.04);
      P[i * 6] = pts[i].x + sd.x; P[i * 6 + 1] = pts[i].y + sd.y; P[i * 6 + 2] = pts[i].z + sd.z;
      P[i * 6 + 3] = pts[i].x - sd.x; P[i * 6 + 4] = pts[i].y - sd.y; P[i * 6 + 5] = pts[i].z - sd.z;
    }
    H.mesh.geometry.attributes.position.needsUpdate = true;
    // the branch in his hands: pointing the way he faces, a little up
    if (gA) {
      const [lx, ly, lz] = A.gripL, d = this._d.set(lx - ax, ly - ay, lz - az).normalize();
      H.branch.position.set(lx + d.x * 0.08, ly + d.y * 0.08, lz + d.z * 0.08);
      H.branch.quaternion.setFromUnitVectors(this._up, d);
      H.tip = [lx + d.x * 0.3, ly + d.y * 0.3, lz + d.z * 0.3];
      return;
    }
    const dirX = Math.cos(A.heading), dirZ = Math.sin(A.heading);
    H.branch.position.set(ax + dirX * 0.16, ay + 0.03, az + dirZ * 0.16);
    H.branch.quaternion.setFromUnitVectors(this._up, this._d.set(dirX, 0.18, dirZ).normalize());
    H.tip = [ax + dirX * 0.36, ay + 0.07, az + dirZ * 0.36];
  }
  // the jet: droplets along an arc from the branch to the base of the flames, spray where it lands, steam rising
  waterMesh() {
    const jet = new THREE.InstancedMesh(this.geos.drop, this.mats.water, 120), steam = new THREE.InstancedMesh(this.geos.puff, this.mats.steam, 14);
    jet.frustumCulled = steam.frustumCulled = false;
    // (v1.2.9) the solid of the jet: a ribbon along the arc turned to face the camera, narrow at the branch and
    // opening out, under the droplets breaking off it. The droplets alone were too fine to see from the street
    const SN = 26, sg = new THREE.BufferGeometry(), sidx = [];
    for (let i = 0; i < SN - 1; i++) { const a = i * 2; sidx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
    sg.setAttribute('position', new THREE.BufferAttribute(new Float32Array(SN * 6), 3)); sg.setIndex(sidx);
    const stream = new THREE.Mesh(sg, this.mats.stream); stream.frustumCulled = false; jet.add(stream);
    return { jet, steam, stream, SN, seed: Array.from({ length: 120 }, () => [Math.random(), Math.random() - 0.5, Math.random() - 0.5, Math.random()]) };
  }
  spray(c, dt, fx, fy, fz, on) {
    const W = c.water, H = c.hose; if (!W || !H?.tip) return;
    const [bx, by, bz] = H.tip, tx = fx, ty = fy + 0.45, tz = fz, m = this._m, q = this._q, sc = this._s, p = this._p;
    const L = Math.hypot(tx - bx, tz - bz), arc = 0.3 + L * 0.07, t = c.time;
    c.aim = [tx, ty, tz];
    W.jet.visible = on;
    if (on) {
      for (let i = 0; i < 120; i++) {
        const [ph, jx, jz, r] = W.seed[i];
        if (i < 86) {
          // the stream, breaking up and spreading as it goes
          const u = (ph + t * 1.7) % 1, spread = 0.03 + u * u * 0.45;
          p.set(lerp(bx, tx, u) + jx * spread, lerp(by, ty, u) + arc * 4 * u * (1 - u) + jz * spread * 0.6, lerp(bz, tz, u) + jz * spread);
          sc.setScalar(0.045 + u * 0.12 + r * 0.04);
        } else {
          // the splash off the car: thrown up and out, falling back
          const u = (ph + t * 2.2) % 1, a = r * Math.PI * 2, rad = 0.3 + u * 1.5;
          p.set(tx + Math.cos(a) * rad, ty + 0.15 + Math.sin(Math.PI * u) * 1.0 - u * 0.3, tz + Math.sin(a) * rad);
          sc.setScalar(0.06 + (1 - u) * 0.13);
        }
        m.compose(p, q, sc); W.jet.setMatrixAt(i, m);
      }
      W.jet.instanceMatrix.needsUpdate = true;
      // the stream ribbon (its points on the same arc, a little flutter where it's opening out)
      const S = W.stream.geometry.attributes.position.array, cam = this.G.camera.position, a = this._p, sd = this._s, vv = this._v, N = W.SN;
      const pt = (u, o) => o.set(lerp(bx, tx, u), lerp(by, ty, u) + arc * 4 * u * (1 - u) + Math.sin(t * 23 + u * 9) * 0.03 * u, lerp(bz, tz, u));
      for (let i = 0; i < N; i++) {
        const u = i / (N - 1) * 0.92, w = 0.035 + 0.3 * u * u;
        const c0 = pt(Math.max(0, u - 0.02), this._d), c1x = c0.x, c1y = c0.y, c1z = c0.z, c2 = pt(Math.min(1, u + 0.02), a);
        vv.set(c2.x - c1x, c2.y - c1y, c2.z - c1z).normalize();
        pt(u, a); sd.set(a.x - cam.x, a.y - cam.y, a.z - cam.z); sd.crossVectors(vv, sd).normalize().multiplyScalar(w);
        S[i * 6] = a.x + sd.x; S[i * 6 + 1] = a.y + sd.y; S[i * 6 + 2] = a.z + sd.z; S[i * 6 + 3] = a.x - sd.x; S[i * 6 + 4] = a.y - sd.y; S[i * 6 + 5] = a.z - sd.z;
      }
      W.stream.geometry.attributes.position.needsUpdate = true;
      if ((c.splashT = (c.splashT || 0) - dt) <= 0) { c.splashT = 0.55 + Math.random() * 0.3; this.G.audio?.play?.('water', tx, ty, tz, 0.55); }
    }
    // steam off the hot car while the water's on it, dying away after
    const hot = on ? 1 : Math.max(0, 1 - (c.t || 0) / 6);
    W.steam.visible = hot > 0.02;
    for (let i = 0; i < 14; i++) {
      const u = (i / 14 + t * 0.3) % 1, a = i * 2.4;
      p.set(tx + Math.cos(a) * 0.6 + u * 0.9, ty + 0.3 + u * 3.8, tz + Math.sin(a) * 0.6);
      sc.setScalar((0.35 + u * 1.25) * hot); m.compose(p, q, sc); W.steam.setMatrixAt(i, m);
    }
    W.steam.instanceMatrix.needsUpdate = true;
  }
  // ---------------------------------------------------------------- done
  // a fire engine or an ambulance someone's run into: it stops while it's shoved about (carPhysics.js has it loose),
  // waits a moment, and goes on its way, as a cash van does (cashVans.js). A wreck (burnt out) stays a wreck
  unshunt(u, dt) {
    if (!u || !u.crashed || u.dead || u.burnt || u.player) { if (u) u._shuntT = 0; return; }
    u._shuntT = (u._shuntT || 0) + dt;
    if (u._shuntT > 2.5 && !this.G.carDyn?.loose?.has(u) && !(u.fire && !u.fire.out)) { u.crashed = false; u.hazard = false; u._offLane = true; u._shuntT = 0; }
  }
  // (v1.4.5) a crew member shot, or caught in a blast (combat.js): from then on one of the crowd (peds.js), to be hurt,
  // killed and seen to like anyone else. Their call is dropped where it stands: the rest of the crew run for it, the
  // appliance is left with its blue lights going, and the attack is radioed in (wanted.js 'crewShot'). Before, the
  // crews were drawn figures nothing could touch: rounds went through firefighters and paramedics.
  toPed(a, by = 'player') {
    if (a._ped) return a._ped;
    const G = this.G, c = this.calls.find(o => o.crew?.includes(a));
    const mk = o => { const q = G.peds.adopt(o); Object.assign(q, { y: o.y, hiVis: o.hiVis, uniform: o.uniform, hat: o.hat, crew: c?.service || 'crew', hp: 100 }); o.gone = true; o._ped = q; return q; };
    const p = mk(a);
    if (c && !c.attacked) {
      c.attacked = true;
      for (const o of c.crew) if (!o.gone) mk(o);
      const v = c.unit, i = this.calls.indexOf(c);
      this.end(c, true); if (i >= 0) this.calls.splice(i, 1);
      if (v && !v.player && !v.dead) Object.assign(v, { parked: true, v: 0, target: null, siren: false, lightsOnly: true, occupied: false, status: 'abandoned', retiredCrew: true, persistent: false });
      G.peds.disturb?.(a.x, a.z, 45, 'gun');
      G.events?.emit?.('crewShot', { p, x: a.x, z: a.z, service: c.service, by });
    }
    this.actors = this.actors.filter(o => !o.gone);
    return p;
  }
  // (v1.7.5) the unit's been blown up or set alight at a job: the crew drop everything and get away from it (real
  // people now, who can be hurt), the job's dropped (it goes back on the board for another crew), and the vehicle
  // stays where it is, a wreck, until you're well away (the wrecks list); before, end() sent it home, and a burnt-out
  // fire engine drove off to the next fire and its crew put that out
  unitLost(c) {
    const G = this.G, v = c.unit;
    if (c.crew) for (const a of c.crew) if (!a.gone) {
      const q = a._ped || G.peds?.adopt?.(a); if (!q) { a.gone = true; continue; }
      Object.assign(q, { y: a.y, hiVis: a.hiVis, uniform: a.uniform, hat: a.hat, crew: c.service, hp: q.hp ?? 100, reactT: 9 + Math.random() * 5, reactHeading: Math.atan2(v.z - a.z, v.x - a.x), reactPose: 'flee' });
      a.gone = true; a._ped = q;
    }
    c.crew = null; this.actors = this.actors.filter(o => !o.gone);
    if (c.f) c.f.retryT = 0;
    this.end(c, true);
    if (!v.player && !v.dead) {
      Object.assign(v, { parked: true, v: 0, target: null, siren: false, lightsOnly: false, occupied: false, status: 'wrecked', retiredCrew: true, persistent: false, crashed: true });
      if (!this.wrecks.includes(v)) this.wrecks.push(v);
    }
    G.peds?.disturb?.(v.x, v.z, 60, 'blaze');
  }
  // (v1.7.5, forget.js) a fire you've left well behind for a minute: out, crews and engines gone, a building left burnt
  // out (without its soot: nobody's there to see it), off the board
  forgetFire(f) {
    const G = this.G;
    for (const c of [...f.units]) if (this.calls.includes(c)) this.forgetCall(c);
    f.units = []; f.heat = 0; f.outT = 999;
    if (f.kind === 'site' && f.ref && !f.ref.burntAt) { f.ref.burning = false; f.ref.burntAt = G.time; }
    else if (f.kind === 'forecourt') this.forecourtOut(f);
    else if (f.kind === 'bfire' && f.ref) { f.ref.put = true; f.ref.done = true; }
    else if (f.kind === 'car' && f.ref) G.vfire?.out?.(f.ref);
    if (f.fire) { G.scene.remove(f.fire); f.fire = null; }
    if (f.ref && f.ref.ef === f) f.ref.ef = null;
    if (f.police && f.police.status !== 'cleared') { f.police.status = 'cleared'; f.police.t = 0; f.police.medicalBusy = false; }
    const i = this.fires.indexOf(f); if (i >= 0) this.fires.splice(i, 1);
  }
  // a call out of your way for a minute: ended, and its vehicle gone (unless it's yours now)
  forgetCall(c) {
    const i = this.calls.indexOf(c); if (i < 0) return;
    const v = c.unit, crew = c.crew;
    this.end(c, true); this.calls.splice(i, 1);
    if (crew) this.actors = this.actors.filter(o => !crew.includes(o));
    if (v && !v.player && !v.dead) this.G.traffic.remove(v);
  }
  end(c, abandoned) {
    const G = this.G, v = c.unit;
    if (c.crew) for (const p of c.crew) p.gone = true;
    if (c.bed) G.scene.remove(c.bed);
    if (c.hose) { G.scene.remove(c.hose.mesh, c.hose.branch); c.hose.mesh.geometry.dispose(); }
    if (c.water) { G.scene.remove(c.water.jet, c.water.steam); c.water.jet.dispose?.(); c.water.steam.dispose?.(); c.water.stream?.geometry.dispose(); }
    if (c.f) { const i = c.f.units.indexOf(c); if (i >= 0) c.f.units.splice(i, 1); }
    if (c.standby) c.standby.standby = null;
    if (c.incident && c.service === 'ambulance') { c.incident.ambulances = Math.max(0, (c.incident.ambulances || 1) - 1); c.incident.medicalBusy = this.calls.some(o => o !== c && o.service === 'ambulance' && o.incident === c.incident); for (const p of this.patientsOf(c.incident)) if (p.claimedBy === c) p.claimedBy = null; }
    const P = c.patient;
    if (P && abandoned && !P.gone) {
      // left where they were: back on the ground
      P.awaitingMedic = false;
      if (P.carried) { P.carried = false; P.mode = 'walk'; P.fallT = 0; P.y = G.tiles.ground(P.x, P.z, P.y + 1) ?? P.y; if (P.dead) P.gone = true; else P.medicFall = true; }
    }
    if (!v.player && !v.dead && !wreckedUnit(v)) Object.assign(v, { parked: false, target: null, siren: !!c.alive && c.service === 'ambulance', lightsOnly: false, occupied: false, status: 'returning', retiredCrew: true, persistent: false });
  }
}
