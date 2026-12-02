// Cash machines in the street (v0.93): outside every bank (one either side of the doors) and every other shop and
// takeaway, on a plinth against the front (www/props/atm.glb, the supplied model). At one, on foot:
//  - your bank account (bankJobs.js's cash machine)
//  - with the Flapper One, a rare hacking gadget: hack it (stay at it ten seconds) and it pays out £1,500–4,000. Someone
//    may well see you at it and ring it in. A hacked machine's empty for half an hour. The Flapper's found now and
//    then in a bank vault's haul, and in the developer menu (Items).
//  - the ram raid: the only other way in. Take the backhoe from a farmer's field (farms.js), reverse it up to the
//    machine till the bucket arm's against it (it hooks on), and drive off: the machine's torn out of the wall and
//    dragged behind you. The alarm goes straight through to the police: three stars, and they know where. Get out
//    and it's dropped where it is. Lose the police, then break it open on foot (stay at it a few seconds): £8,000–16,000.
//    The plinth stands empty for an hour, then there's a new machine.
import * as THREE from 'three/webgpu';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { cash } from './food.js';
import { money } from './counter.js';

export const HACK = { secs: 10, take: [1500, 4000], cool: 30 * 60 };
export const BREAK = { secs: 6, take: [8000, 16000] };
export const HOOK_R = 1.9, TETHER = 2.4, RIP = 1.2, REFIT = 60 * 60;
const rnd = ([a, b]) => Math.round(a + Math.random() * (b - a));
export const FLAPPER = 'Flapper One';

// where a site's machines go: either side of the door against the front (local y 0, the street at -y), facing out
export function atmSpots(s) {
  const want = s.kind === 'bank' ? 2 : (s.kind === 'shop' || s.kind === 'food' || s.kind === 'gadget') && s.id % 2 === 0 ? 1 : 0;
  const out = [];
  for (const side of [1, -1]) {
    if (out.length >= want) break;
    const lx = s.doorX + side * 2.4; if (lx < 0.8 || lx > s.W - 0.8) continue;
    const x = s.o[0] + s.ax[0] * lx - s.ay[0] * 0.45, z = s.o[1] + s.ax[1] * lx - s.ay[1] * 0.45;
    out.push({ x, z, fx: -s.ay[0], fz: -s.ay[1] });
  }
  return out;
}

export class StreetAtms {
  constructor(G) {
    this.G = G; this.atms = []; this.group = new THREE.Group(); this.group.name = 'street atms'; G.scene.add(this.group);
    this.job = null; this.prompt = null; this.src = null; this._v = new THREE.Vector3();
    new GLTFLoader().load('props/atm.glb', g => { this.src = g.scene; }, undefined, e => console.warn('atm model', e));
    this.plinthGeo = new THREE.BoxGeometry(0.98, 0.72, 0.8).translate(0, 0.36, 0);
    this.plinthMat = new THREE.MeshStandardNodeMaterial({ color: 0x2c3036, roughness: 0.6, metalness: 0.2 });
    this.chainMat = new THREE.LineBasicNodeMaterial({ color: 0x3a3a3a });
  }
  // the sites arrive with interiors.js
  load(sites) {
    let n = 0;
    for (const s of sites) for (const p of atmSpots(s)) this.atms.push({ id: n++, site: s, ...p, bx: p.x, bz: p.z, state: 'ok', y: null, cool: -1e9, obj: null });
  }
  armed() { return !!this.G.brothers.me.items?.flapper; }
  // the machine: a plinth and the model, built when you come near
  make(a) {
    if (!this.src) return null;
    const g = new THREE.Group(), pl = new THREE.Mesh(this.plinthGeo, this.plinthMat), m = this.src.clone(true);
    m.position.y = 0.72; g.add(pl, m); pl.castShadow = true; m.traverse(n => { if (n.isMesh) n.castShadow = true; });
    g.rotation.y = Math.atan2(a.fx, a.fz); this.group.add(g); a.obj = g; a.atm = m; a.pl = pl; return g;
  }
  near(me, r = 1.3) {
    let b = null, bd = r;
    for (const a of this.atms) { if (a.state === 'gone') continue; const fx = a.x + a.fx * 0.75, fz = a.z + a.fz * 0.75, d = Math.hypot(fx - me.x, fz - me.z); if (d < bd) { bd = d; b = a; } }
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
    a.state = 'dragged'; a.ripAt = G.time; a.site._atmGone = G.time;
    G.audio?.packShot?.('collision', a.x, (a.y ?? me.y) + 0.8, a.z, 0.9); G.audio?.shot?.('brick', a.x, a.z, 1, (a.y ?? me.y) + 0.5);
    W?.setLevel?.(3, 'Cash machine ripped out — the alarm’s gone through to the police');
    if (W?.last) { W.last.x = a.x; W.last.z = a.z; }
    G.events?.emit('robbery', { atm: true, site: a.site });
    G.hud?.banner?.('You’ve torn the cash machine out — drag it somewhere quiet, lose the police, break it open', 'pursuit', 5);
  }
  update(dt) {
    const G = this.G, me = G.brothers.me; if (!me || !this.atms.length) return;
    // the machines near you: built, placed on the ground
    for (const a of this.atms) {
      const d = Math.hypot(a.x - me.x, a.z - me.z);
      if (a.state === 'gone') { if (a.obj) { a.atm.visible = false; } if (G.time - a.goneAt > REFIT && d > 120) { Object.assign(a, { state: 'ok', x: a.bx, z: a.bz, y: null, cool: -1e9 }); if (a.obj) { a.atm.visible = true; a.obj.rotation.y = Math.atan2(a.fx, a.fz); } } }
      if (d > 160) { if (a.obj) a.obj.visible = false; continue; }
      if (!a.obj && !this.make(a)) continue;
      if (a.y == null || a.state === 'dragged') { const gy = G.tiles.ground(a.x, a.z); if (gy == null) { a.obj.visible = false; continue; } a.y = gy; }
      a.obj.visible = true; a.obj.position.set(a.x, a.y, a.z);
      // (torn out: the machine on its own, no plinth, tipped; the plinth's left standing where it was)
      a.pl.visible = a.state === 'ok' || a.state === 'gone';
    }
    // hooking on: the backhoe's arm against an intact machine, going slowly
    const v = this.backhoe();
    if (v && !this.hooked) {
      const [rx, rz] = this.rear(v);
      for (const a of this.atms) if ((a.state === 'ok' || a.state === 'dropped') && Math.hypot(a.x - rx, a.z - rz) < HOOK_R && Math.abs(v.sp || 0) < 3) {
        this.hooked = a; a.state = a.state === 'dropped' ? 'dragged' : 'hooked'; G.audio?.shot?.('clang', a.x, a.z, 0.9, (a.y ?? me.y) + 1); G.haptics?.rumble?.(0.6, 0.4, 200);
        G.hud?.toast?.('Hooked on to the cash machine — drive off to rip it out', 3); break;
      }
    }
    const H = this.hooked;
    if (H) {
      if (!v) {   // out of the cab: it's left where it is
        if (H.state === 'dragged') { H.state = 'dropped'; G.hud?.toast?.('You’ve left the cash machine here', 2.5); } else H.state = 'ok';
        this.hooked = null; this.chain && (this.chain.visible = false);
      } else {
        const [rx, rz] = this.rear(v), d = Math.hypot(H.x - rx, H.z - rz);
        if (d > TETHER) { const k = (d - TETHER) / d; H.x += (rx - H.x) * k; H.z += (rz - H.z) * k; }
        if (H.state === 'hooked' && Math.hypot(H.x - H.bx, H.z - H.bz) > RIP) this.rip(H);
        if (H.state === 'dragged') {
          H.obj.rotation.y = Math.atan2(rx - H.x, rz - H.z); H.obj.rotation.z = 0.12 * Math.sin(G.time * 9);
          const sp = Math.abs(v.sp || 0);
          if (sp > 1.5 && (this._scrapeT = (this._scrapeT || 0) - dt) <= 0) { this._scrapeT = 0.5 - Math.min(0.35, sp / 40); G.audio?.shot?.(Math.random() < 0.5 ? 'iron' : 'clang', H.x, H.z, Math.min(0.9, 0.3 + sp / 20), (H.y ?? me.y) + 0.4); }
        }
        // the chain from the arm to the machine
        if (!this.chain) { const geo = new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(new Float32Array(6), 3)); this.chain = new THREE.Line(geo, this.chainMat); this.chain.frustumCulled = false; G.scene.add(this.chain); }
        const P = this.chain.geometry.attributes.position, ry = (G.tiles.ground(rx, rz) ?? me.y) + 1.1;
        P.setXYZ(0, rx, ry, rz); P.setXYZ(1, H.x, (H.y ?? ry) + 0.7, H.z); P.needsUpdate = true; this.chain.visible = true;
      }
    }
    // the on-foot jobs: stay at it
    const J = this.job;
    if (J) {
      const a = J.atm, there = !me.vehicle && Math.hypot(a.x + a.fx * (a.state === 'ok' ? 0.75 : 0) - me.x, a.z + a.fz * (a.state === 'ok' ? 0.75 : 0) - me.z) < 1.8;
      if (!there) { G.hud?.toast?.('You walked off — nothing taken', 2.5); this.job = null; }
      else if ((J.t += dt) >= J.dur) {
        const take = rnd(J.kind === 'hack' ? HACK.take : BREAK.take);
        me.cash = Math.round((cash(me) + take) * 100) / 100;
        if (J.kind === 'hack') a.cool = G.time;
        else { a.state = 'gone'; a.goneAt = G.time; Object.assign(a, { x: a.bx, z: a.bz, y: null }); if (a.obj) { a.obj.rotation.set(0, Math.atan2(a.fx, a.fz), 0); a.atm.visible = false; } }   // (the empty plinth back where it stood)
        G.hud?.banner?.(`+${money(take)} ${J.kind === 'hack' ? 'out of the hacked cash machine' : 'in notes out of the cash machine'} · ${me.short} has ${money(me.cash)}`, 'clear', 5);
        G.audio?.play?.('Car_Trunk_Open', me.x, me.y + 1, me.z, 0.3);
        G.events?.emit('robbery', { atm: true, take });
        this.job = null;
      }
    }
  }
}
