// Cash machines in the street (v0.93): set into the walls of the town centres' banks (one either side of the doors),
// shops and takeaways, and at every petrol station, in a brick housing at the edge of the forecourt (www/props/atm.glb,
// the supplied model, its fascia flush with the wall in a steel surround). At one, on foot:
//  - your bank account (bankJobs.js's cash machine)
//  - with the Flapper One, a rare hacking gadget: hack it (stay at it ten seconds) and it pays out £1,500–4,000. Someone
//    may well see you at it and ring it in. A hacked machine's empty for half an hour. The Flapper's found now and
//    then in a bank vault's haul, and in the developer menu (Items).
//  - the ram raid: the only other way in. Take the backhoe from a farmer's field (farms.js), reverse it up to the
//    machine till the bucket arm's against it (it hooks on), and drive off: the machine's torn out of the wall and
//    dragged behind you. The alarm goes straight through to the police: three stars, and they know where. Get out
//    and it's dropped where it is. Lose the police, then break it open on foot (stay at it a few seconds): £8,000–16,000.
//    The hole in the wall's there for an hour, then there's a new machine.
import * as THREE from 'three/webgpu';
import { atmSignTex } from './atmScreen.js';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { cash } from './food.js';
import { money } from './counter.js';

export const HACK = { secs: 10, take: [1500, 4000], cool: 30 * 60 };
export const BREAK = { secs: 6, take: [8000, 16000] };
export const HOOK_R = 1.9, TETHER = 2.4, RIP = 1.2, REFIT = 60 * 60;
export const SILL = 0.55;          // the machine's bottom above the pavement (its screen at about chest height)
const DEPTH = 0.76, PROUD = 0.1;  // the model's depth; how far its fascia stands out of the wall
const rnd = ([a, b]) => Math.round(a + Math.random() * (b - a));
export const FLAPPER = 'Flapper One';
// the town and high-street centres: their shops and takeaways have a machine in the wall (a bank has two anywhere)
export const TOWN_CENTRES = new Set(['Reading town centre', 'Cemetery Junction', 'East Reading', 'Caversham', 'Earley', 'Lower Earley', 'Woodley', 'Winnersh',
  'Wokingham', 'Bracknell town centre', 'Emmer Green', 'Shinfield', 'Twyford', 'Crowthorne', 'Sandhurst', 'Theale', 'Tilehurst']);

// where a site's machines go: set into the front wall (local y 0, the street at -y) either side of the door, facing out.
// Each spot is the point on the wall's face (x, z) and the way out of it (fx, fz).
export function atmSpots(s) {
  const want = s.kind === 'bank' ? 2 : (s.kind === 'shop' || s.kind === 'food' || s.kind === 'gadget') && TOWN_CENTRES.has(s.district) ? 1 : 0;
  const out = [];
  for (const side of [1, -1]) {
    if (out.length >= want) break;
    const lx = s.doorX + side * 2.1; if (lx < 0.9 || lx > s.W - 0.9) continue;
    // (the street's face of the wall stands out from the plan's line by the shell's thickness, door.wall)
    const w = s.door?.wall ?? 0.4;
    out.push({ x: s.o[0] + s.ax[0] * lx - s.ay[0] * w, z: s.o[1] + s.ax[1] * lx - s.ay[1] * w, fx: -s.ay[0], fz: -s.ay[1], mount: 'wall' });
  }
  return out;
}
// a petrol station's machine: in a brick housing at the forecourt's edge, beside the canopy, facing the pumps
export function stationSpot(st) {
  const off = (st.D || 8) / 2 + 3.2, x = st.x + st.v[0] * off + st.u[0] * ((st.L || 12) / 2 - 1.5), z = st.z + st.v[1] * off + st.u[1] * ((st.L || 12) / 2 - 1.5);
  return { x, z, fx: -st.v[0], fz: -st.v[1], mount: 'pod' };
}

export class StreetAtms {
  constructor(G) {
    this.G = G; this.atms = []; this.group = new THREE.Group(); this.group.name = 'street atms'; G.scene.add(this.group);
    this.job = null; this.src = null; this.stationsIn = false;
    new GLTFLoader().load('props/atm.glb', g => { this.src = g.scene; }, undefined, e => console.warn('atm model', e));
    const M = (c, o = {}) => new THREE.MeshStandardNodeMaterial({ color: c, roughness: 0.6, ...o });
    this.mat = { steel: M(0x8d939a, { roughness: 0.35, metalness: 0.7 }), hole: M(0x07080a, { roughness: 1 }), brick: M(0x8a4a36, { roughness: 0.95 }), stone: M(0xd6cfc0, { roughness: 0.85 }), render: M(0x3a3d42, { roughness: 0.8 }), cap: M(0x4a4d52), sign: new THREE.MeshBasicNodeMaterial({ color: 0x2f9e5a }), led: new THREE.MeshBasicNodeMaterial({ color: 0xfff6e2 }) };
    this.geo = { box: new THREE.BoxGeometry(1, 1, 1) };
    this.chainMat = new THREE.LineBasicNodeMaterial({ color: 0x3a3a3a });
  }
  // the sites arrive with interiors.js, the petrol stations with fuel.js
  load(sites) { for (const s of sites) for (const p of atmSpots(s)) this.add(p, s); }
  loadStations(stations) { for (const st of stations) this.add(stationSpot(st), { kind: 'fuel', name: st.name, district: '' }); this.stationsIn = true; }
  add(p, site) { this.atms.push({ id: this.atms.length, site, ...p, bx: p.x, bz: p.z, state: 'ok', y: null, gy: null, cool: -1e9, obj: null }); }
  armed() { return !!this.G.brothers.me.items?.flapper; }
  box(parent, mat, w, h, d, x, y, z) { const m = new THREE.Mesh(this.geo.box, mat); m.scale.set(w, h, d); m.position.set(x, y, z); m.castShadow = m.receiveShadow = true; parent.add(m); return m; }
  // the mount (the steel surround in the wall, or the brick housing) stays where it is; the machine is its own object
  make(a) {
    if (!this.src) return null;
    const mount = new THREE.Group(), face = a.mount === 'pod' ? 0.55 : 0;   // (the housing's face is 0.55 m in front of its centre)
    mount.rotation.y = Math.atan2(a.fx, a.fz);
    if (a.mount === 'pod') {   // a brick pier 1.5 m wide, 2.4 m tall, a capping and a lit sign over the machine
      this.box(mount, this.mat.brick, 1.5, 2.4, 1.1, 0, 1.2, 0); this.box(mount, this.mat.cap, 1.62, 0.1, 1.2, 0, 2.45, 0);
      this.box(mount, this.mat.sign, 1.1, 0.26, 0.04, 0, 2.05, face + 0.02);
    }
    // a shop's or bank's front is mostly glass: the machine's set into a solid pier of wall from the pavement to the
    // fascia (stone at a bank, dark render at a shop), so it reads as built in
    else this.box(mount, a.site.kind === 'bank' ? this.mat.stone : this.mat.render, 1.6, 2.6, 0.3, 0, 1.3, face - 0.12);
    // (v0.95) a lit "cash machine" sign over it and a light strip washing down onto the screen
    const st = atmSignTex(); if (st && !this.mat.signLit) this.mat.signLit = new THREE.MeshBasicNodeMaterial({ map: st });
    if (this.mat.signLit) { const sg = new THREE.Mesh(new THREE.PlaneGeometry(1.0, 0.25), this.mat.signLit); sg.position.set(0, a.mount === 'pod' ? 2.05 : SILL + 1.42, face + (a.mount === 'pod' ? 0.045 : 0.04)); mount.add(sg); }
    this.box(mount, this.mat.steel, 1.2, 0.04, 0.22, 0, SILL + 1.24, face + 0.12); this.box(mount, this.mat.led, 1.0, 0.012, 0.03, 0, SILL + 1.218, face + 0.2);
    this.box(mount, this.mat.steel, 1.2, 1.25, 0.05, 0, SILL + 0.475, face + 0.04);   // the surround
    a.hole = this.box(mount, this.mat.hole, 0.97, 0.97, 0.06, 0, SILL + 0.475, face + 0.05); a.hole.visible = false;   // (torn out: the hole)
    a.face = face; this.group.add(mount); a.mountObj = mount;
    const m = this.src.clone(true); m.traverse(n => { if (n.isMesh) n.castShadow = true; }); this.group.add(m); a.obj = m;
    return m;
  }
  // where you stand to use it, where the backhoe's arm hooks on
  front(a, k) { const f = (a.face || (a.mount === 'pod' ? 0.55 : 0)) + k; return [a.bx + a.fx * f, a.bz + a.fz * f]; }
  near(me, r = 1.3) {
    let b = null, bd = r;
    for (const a of this.atms) {
      if (a.state === 'gone' || a.state === 'dragged' || a.state === 'hooked') continue;
      // (v0.99: worked out in place, not as a new [x, z] for every machine every frame)
      let px = a.x, pz = a.z; if (a.state !== 'dropped') { const f = (a.face || (a.mount === 'pod' ? 0.55 : 0)) + 0.75; px = a.bx + a.fx * f; pz = a.bz + a.fz * f; }
      if (Math.abs(px - me.x) > bd || Math.abs(pz - me.z) > bd) continue;
      const d = Math.hypot(px - me.x, pz - me.z);
      if (d < bd) { bd = d; b = a; }
    }
    return b;
  }
  // the button on foot at a machine (interiors.js asks, outside, before the doors)
  promptFor(me) {
    const J = this.job; if (J) return { text: `${J.kind === 'hack' ? 'Hacking the cash machine' : 'Breaking it open'}… ${Math.round(J.t / J.dur * 100)}%`, act: 'none', busy: true };
    const a = this.near(me); if (!a) return null;
    const G = this.G, t = G.time;
    if (a.state === 'dropped') return (G.wanted?.level ?? 0) > 0 ? { text: 'Lose the police first', act: 'none' } : { text: 'Break open the cash machine', act: 'atmBreak', atm: a };
    if (a.state !== 'ok') return null;
    if (this.armed()) return t - a.cool < HACK.cool ? { text: 'Cash machine (hacked: empty)', act: 'atmUse', atm: a } : { text: `Hack it (${FLAPPER})`, act: 'atmHack', atm: a };
    return { text: 'Cash machine', act: 'atmUse', atm: a };
  }
  act(p) {
    const G = this.G;
    if (p.act === 'atmUse') { const me = G.brothers.me, a = p.atm; G.interiors?.bankJobs?.account({ site: { name: 'Cash machine' } }, false, () => !me.vehicle && this.near(me, 1.8) === a); return true; }
    if (p.act === 'atmHack') { this.job = { kind: 'hack', atm: p.atm, t: 0, dur: HACK.secs }; G.hud?.toast?.(`The ${FLAPPER} goes to work on the machine…`, 2.5);
      const me = G.brothers.me; G.wanted?.crime?.(me.x, me.z, 1, 'someone tampering with a cash machine', 35, 10, 'atm'); return true; }
    if (p.act === 'atmBreak') { this.job = { kind: 'break', atm: p.atm, t: 0, dur: BREAK.secs }; G.audio?.shot?.('iron', p.atm.x, p.atm.z, 0.8); return true; }
    return false;
  }
  // ---------------------------------------------------------------- the ram raid
  backhoe() { const me = this.G.brothers.me, v = me.vehicle && this.G.brothers.vehicleOf(me); return v?.model === 'backhoe' ? v : null; }
  rear(v) { const c = Math.cos(v.heading), s = Math.sin(v.heading), L = v.def.L / 2 + 0.2; return [v.x - c * L, v.z - s * L]; }
  rip(a) {
    const G = this.G, me = G.brothers.me, W = G.wanted;
    a.state = 'dragged'; a.ripAt = G.time; a.hole.visible = true;
    const y = (a.gy ?? me.y) + SILL;
    G.audio?.packShot?.('collision', a.x, y, a.z, 0.9); G.audio?.shot?.('brick', a.x, a.z, 1, y); G.audio?.shot?.('glass', a.x, a.z, 0.7, y);
    W?.setLevel?.(3, 'Cash machine ripped out of the wall — the alarm’s gone through to the police');
    if (W?.last) { W.last.x = a.x; W.last.z = a.z; }
    G.events?.emit('robbery', { atm: true, site: a.site });
    G.hud?.banner?.('You’ve torn the cash machine out — drag it somewhere quiet, lose the police, break it open', 'pursuit', 5);
  }
  update(dt) {
    const G = this.G, me = G.brothers.me; if (!me || !this.atms.length) return;
    if (!this.stationsIn && G.fuel?.ready) this.loadStations(G.fuel.stations);
    // the machines near you: built, set in their walls or lying where they were dragged
    for (const a of this.atms) {
      const d = Math.hypot(a.bx - me.x, a.bz - me.z), far = d > 160 && Math.hypot(a.x - me.x, a.z - me.z) > 160;
      if (a.state === 'gone' && G.time - a.goneAt > REFIT && d > 120) Object.assign(a, { state: 'ok', x: a.bx, z: a.bz, y: null, cool: -1e9 });
      if (far) { if (a.obj) a.obj.visible = a.mountObj.visible = false; continue; }
      if (!a.obj && !this.make(a)) continue;
      if (a.gy == null) { const gy = G.tiles.ground(...this.front(a, 0.6)); if (gy == null) { a.obj.visible = a.mountObj.visible = false; continue; } a.gy = gy; }
      a.mountObj.visible = true; a.mountObj.position.set(a.bx, a.gy, a.bz);
      a.hole.visible = a.state !== 'ok' && a.state !== 'hooked';
      if (a.state === 'ok' || a.state === 'hooked') {   // in the wall: the fascia just proud of the face
        const k = a.face - DEPTH / 2 + PROUD; a.obj.visible = true; a.obj.position.set(a.bx + a.fx * k, a.gy + SILL, a.bz + a.fz * k); a.obj.rotation.set(0, Math.atan2(a.fx, a.fz), 0);
      } else if (a.state === 'gone') a.obj.visible = false;
      else {   // torn out: on the ground where it's been dragged to
        const gy = G.tiles.ground(a.x, a.z); if (gy != null) a.y = gy;
        a.obj.visible = true; a.obj.position.set(a.x, (a.y ?? a.gy), a.z);
      }
    }
    // hooking on: the backhoe's arm against a machine in the wall (or one already dragged off), going slowly
    const v = this.backhoe();
    if (v && !this.hooked) {
      const [rx, rz] = this.rear(v);
      for (const a of this.atms) {
        if (a.state !== 'ok' && a.state !== 'dropped') continue;
        const [hx, hz] = a.state === 'ok' ? this.front(a, 0.2) : [a.x, a.z];
        if (Math.hypot(hx - rx, hz - rz) < HOOK_R && Math.abs(v.sp || 0) < 3) {
          this.hooked = a; if (a.state === 'ok') { a.state = 'hooked'; [a.x, a.z] = this.front(a, 0.2); } else a.state = 'dragged';
          G.audio?.shot?.('clang', a.x, a.z, 0.9, (a.gy ?? me.y) + 1); G.haptics?.rumble?.(0.6, 0.4, 200);
          G.hud?.toast?.('Hooked on to the cash machine — drive off to rip it out', 3); break;
        }
      }
    }
    const H = this.hooked;
    if (H) {
      if (!v) {   // out of the cab: it's left where it is
        if (H.state === 'dragged') { H.state = 'dropped'; G.hud?.toast?.('You’ve left the cash machine here', 2.5); } else { H.state = 'ok'; H.x = H.bx; H.z = H.bz; }
        this.hooked = null; if (this.chain) this.chain.visible = false;
      } else {
        const [rx, rz] = this.rear(v), d = Math.hypot(H.x - rx, H.z - rz);
        if (d > TETHER) { const k = (d - TETHER) / d; H.x += (rx - H.x) * k; H.z += (rz - H.z) * k; }
        const [hx, hz] = this.front(H, 0.2);
        if (H.state === 'hooked' && Math.hypot(H.x - hx, H.z - hz) > RIP) this.rip(H);
        if (H.state === 'dragged') {
          H.obj.rotation.set(0, Math.atan2(rx - H.x, rz - H.z), 0.12 * Math.sin(G.time * 9));
          const sp = Math.abs(v.sp || 0);
          if (sp > 1.5 && (this._scrapeT = (this._scrapeT || 0) - dt) <= 0) { this._scrapeT = 0.5 - Math.min(0.35, sp / 40); G.audio?.shot?.(Math.random() < 0.5 ? 'iron' : 'clang', H.x, H.z, Math.min(0.9, 0.3 + sp / 20), (H.y ?? me.y) + 0.4); }
        }
        // the chain from the arm to the machine
        if (!this.chain) { const geo = new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(new Float32Array(6), 3)); this.chain = new THREE.Line(geo, this.chainMat); this.chain.frustumCulled = false; G.scene.add(this.chain); }
        const P = this.chain.geometry.attributes.position, ry = (G.tiles.ground(rx, rz) ?? me.y) + 1.1, my = H.state === 'hooked' ? (H.gy ?? ry) + SILL + 0.4 : (H.y ?? ry) + 0.7;
        P.setXYZ(0, rx, ry, rz); P.setXYZ(1, H.x, my, H.z); P.needsUpdate = true; this.chain.visible = true;
      }
    }
    // the on-foot jobs: stay at it
    const J = this.job;
    if (J) {
      const a = J.atm, [px, pz] = a.state === 'dropped' ? [a.x, a.z] : this.front(a, 0.75), there = !me.vehicle && Math.hypot(px - me.x, pz - me.z) < 1.8;
      if (!there) { G.hud?.toast?.('You walked off — nothing taken', 2.5); this.job = null; }
      else if ((J.t += dt) >= J.dur) {
        const take = rnd(J.kind === 'hack' ? HACK.take : BREAK.take);
        me.cash = Math.round((cash(me) + take) * 100) / 100;
        if (J.kind === 'hack') a.cool = G.time;
        else { a.state = 'gone'; a.goneAt = G.time; Object.assign(a, { x: a.bx, z: a.bz, y: null }); }   // (the hole in the wall, till it's refitted)
        G.hud?.banner?.(`+${money(take)} ${J.kind === 'hack' ? 'out of the hacked cash machine' : 'in notes out of the cash machine'} · ${me.short} has ${money(me.cash)}`, 'clear', 5);
        G.audio?.play?.('Car_Trunk_Open', me.x, me.y + 1, me.z, 0.3);
        G.events?.emit('robbery', { atm: true, take });
        this.job = null;
      }
    }
  }
}
