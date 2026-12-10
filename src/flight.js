// (v1.5.4) The aircraft you can own and fly: the Skylark 172 light plane (£250,000), the Kingfisher H-5 helicopter
// (£650,000) and the Kestrel F-9 fighter jet (£1,000,000), bought at Loddon Vale Aviation's desk (airfield.js) and
// parked on the apron there. Walk up to one you own and Use: you're in, the engine starting. Each flies on its own
// physics (flightModel.js); flightHud.js has the controls and the instruments; the sounds are audio.js flight().
//
// While you fly, the view and the controls are the aircraft's (the way the drone's are: app.js hands this the frame in
// place of walking): the camera chases it, or takes one of the cars' other views (v1.6.2: Chase, Far chase, High, Cockpit
// and Cinematic, the touchpad or Camera cycling them; the right stick looks round), the world streams round it, the far
// land and the clouds come in high up (droneSky.js). Cal goes with it (hidden in the cabin). On the ground and stopped,
// Exit gets you out and the aircraft stays where you left it. A crash is a fireball: you're dead (wanted.js wasted),
// and the insurers have a new one on its stand.
//
// What moves on the models (tools/vehicles/aircraft_blender.py): the helicopter's main and tail rotors and the light
// plane's propeller spin with the engine (a soft disc where the blades blur at speed); the jet's three nozzles glow
// and, with the afterburner lit, throw out long orange and blue flames. A helicopter low over the ground kicks up
// dust; at night the nav lights and the strobes are on.
import * as THREE from 'three/webgpu';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
import { SPECS, ORDER, makeState, step, fwdOf, upOf, heading, pitchAngle, bankAngle } from './flightModel.js';
import { AIRFIELD as AF } from './airfieldSite.js';
import { glowTex } from './flyovers.js';
import { cash, spend } from './food.js';
import { withLivery } from './craftPaint.js';
import { makePlume } from './jetPlume.js';

// (v1.5.5) how big a fireball, and how much damage on the ground, each makes coming down (wreckage.js)
const WRECK = { lightplane: 1, heli: 1.4, jet: 1.8 };
// (v1.7.2) the jet's nozzles (the model's markers) and each one's exit radius (m); how far back of its marker the exit is
const JET_NOZZLES = [['exhaust_c', 0.62]];
const JET_EXIT = -0.1;

export const FILES = { lightplane: 'props/aircraft/lightplane.glb', jet: 'props/aircraft/jet.glb', heli: 'props/aircraft/heli.glb' };
const SHORT = { lightplane: 'Skylark', jet: 'Kestrel jet', heli: 'Kingfisher' };
const clamp = (x, a, b) => x < a ? a : x > b ? b : x;
const money = n => '£' + Math.round(n).toLocaleString('en-GB');
const esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const _v = new THREE.Vector3(), _v2 = new THREE.Vector3(), _v3 = new THREE.Vector3(), _q = new THREE.Quaternion(), _qc = new THREE.Quaternion(), _qo = new THREE.Quaternion();
const CAMQ = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), -Math.PI / 2);   // a camera looking along +x
const YAX = new THREE.Vector3(0, 1, 0), XAX = new THREE.Vector3(1, 0, 0), ZAX = new THREE.Vector3(0, 0, 1);

export class Flight {
  constructor(G) {
    this.G = G; this.active = false; this.st = null; this.type = null;
    this.look = { yaw: 0, pitch: 0, t: -9, back: false }; this.cine = null; this.gearAuto = true; this.gearWant = 1;
    this.src = {}; this.loading = {}; this.obj = {}; this.where = {};
    this.p = new THREE.Vector3(); this.v = new THREE.Vector3(); this.home = new THREE.Vector3(AF.cx, 0, AF.cz); this.groundY = 0;
    this.camQ = new THREE.Quaternion(); this.camP = new THREE.Vector3(); this.camOff = new THREE.Vector3(); this.panel = null; this.dustT = 0; this.events = [];
  }
  // ---------------------------------------------------------------- ownership (on the brother, saved with him)
  owned(type, b = this.G.brothers.me) { return !!b?.items?.aircraft?.[type]; }
  give(type, b = this.G.brothers.me, quiet) {
    b.items ??= {}; (b.items.aircraft ??= {})[type] = true;
    if (!quiet) this.G.hud?.toast?.(type === 'heli' && this.G.estate?.helipad?.() ? `${SPECS[type].name} is yours: she's waiting on your helipad at Sonning House` : `${SPECS[type].name} is yours: she's on the apron at Loddon Vale Airfield`, 4);
    this.G.save?.now?.();
  }
  // ---------------------------------------------------------------- the models
  load(type) {
    if (this.src[type] || this.loading[type]) return this.src[type] || null;
    this.loading[type] = true;
    new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).load(FILES[type], g => { withLivery(type, g.scene).then(sc => { this.src[type] = sc; }); }, undefined, e => { this.loading[type] = false; if (this.pendingDev === type) { this.pendingDev = null; this.G.hud?.toast?.('Aircraft could not load. Select it again to retry.'); } console.warn('aircraft ' + type, e); });
    return null;
  }
  objOf(type) {
    if (this.obj[type]) return this.obj[type];
    const src = this.load(type); if (!src) return null;
    const m = src.clone(true); m.rotation.order = 'YXZ';
    m.traverse(n => { if (n.isMesh) { n.castShadow = true; n.receiveShadow = true; } });
    this.G.craftPaint?.add(m, type);   // (v1.5.5) the colour you've had it sprayed (craftPaint.js)
    const R = { m, type, spin: m.getObjectByName('spin'), tail: m.getObjectByName('tail'), discs: [], flames: [], lights: null, spinA: 0 };
    m.updateMatrixWorld(true);
    const at = n => m.worldToLocal(n.getWorldPosition(new THREE.Vector3()));
    // the blur discs where the blades go round
    const discMat = () => new THREE.MeshBasicMaterial({ color: 0x1a1a1a, transparent: true, opacity: 0, depthWrite: false, side: THREE.DoubleSide });
    if (type === 'heli' && R.spin) { const d = new THREE.Mesh(new THREE.CircleGeometry(5.9, 40).rotateX(-Math.PI / 2), discMat()); d.position.copy(at(R.spin)).y += 0.12; m.add(d); R.discs.push([d, 0.16]); }
    if (type === 'heli' && R.tail) { const d = new THREE.Mesh(new THREE.CircleGeometry(0.95, 20), discMat()); d.position.copy(at(R.tail)); m.add(d); R.discs.push([d, 0.2]); }
    if (type === 'lightplane' && R.spin) { const d = new THREE.Mesh(new THREE.CircleGeometry(0.95, 24).rotateY(Math.PI / 2), discMat()); d.position.copy(at(R.spin)).x += 0.08; m.add(d); R.discs.push([d, 0.22]); }
    // the jet's exhaust (v1.7.2: jetPlume.js): the nozzle's hot metal glowing inside it, and with the reheat lit the plume
    // and its shock diamonds; plus a soft glow round the nozzle that lights the air behind her at night
    if (type === 'jet') {
      for (const [name, r] of JET_NOZZLES) {
        const e = m.getObjectByName(name); if (!e) continue;
        const p = at(e), pl = makePlume(r); pl.grp.position.copy(p).x += JET_EXIT; m.add(pl.grp);
        const glow = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex(), color: 0xff8a40, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending, fog: false }));
        glow.position.copy(pl.grp.position).x -= r * 0.6; glow.scale.setScalar(r * 4);
        m.add(glow); R.flames.push({ pl, glow, r });
      }
    }
    // (v1.6.1) the jet's undercarriage: a nose leg and two main legs under the wings, each a strut, a drag brace and
    // its wheels (the model has none: it sat on its belly). It folds up into the airframe once airborne and comes back
    // down low on the approach (draw below)
    if (type === 'jet') R.gear = this.makeGear(SPECS.jet.gear);
    if (R.gear) m.add(R.gear.grp);
    // nav lights: red on the left wingtip, green on the right, white strobes, a red beacon (from the model's box)
    const b = new THREE.Box3().setFromObject(m), dot = (c, x, y, z, s) => { const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex(), color: c, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false })); sp.position.set(x, y, z); sp.scale.setScalar(s); m.add(sp); return sp; };
    const wy = type === 'heli' ? b.max.y * 0.45 : b.min.y + (b.max.y - b.min.y) * 0.4, wx = type === 'heli' ? -1.5 : (b.min.x + b.max.x) / 2 - 0.4, zl = type === 'heli' ? -1.2 : b.min.z, zr = type === 'heli' ? 1.2 : b.max.z;
    R.lights = { port: dot(0xff2020, wx, wy, zl, 0.6), star: dot(0x20ff40, wx, wy, zr, 0.6), strobe: dot(0xffffff, wx - 0.2, wy, zl - 0.05, 1.4), strobe2: dot(0xffffff, wx - 0.2, wy, zr + 0.05, 1.4), beacon: dot(0xff3010, type === 'heli' ? -3.2 : b.min.x + 1, b.max.y * (type === 'heli' ? 0.7 : 1), 0, 1.1) };
    this.G.scene.add(m);
    return (this.obj[type] = R);
  }
  makeGear(H) {
    const grp = new THREE.Group(), legs = [];
    const metal = new THREE.MeshStandardMaterial({ color: 0xb8bcc2, metalness: 0.8, roughness: 0.35 }), dark = new THREE.MeshStandardMaterial({ color: 0x2b2d31, metalness: 0.5, roughness: 0.5 });
    const tyre = new THREE.MeshStandardMaterial({ color: 0x141414, roughness: 0.9 }), hubM = new THREE.MeshStandardMaterial({ color: 0x9aa0a6, metalness: 0.7, roughness: 0.4 });
    const leg = (x, z, r, w, twin) => {
      const g = new THREE.Group(); g.position.set(x, 0.32, z);
      const len = H + 0.32 - r;
      const strut = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.09, len, 10), metal); strut.position.y = -len / 2; g.add(strut);
      const oleo = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, len * 0.35, 10), dark); oleo.position.y = -len * 0.25; g.add(oleo);
      const brace = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, len * 0.8, 6), dark); brace.position.set(-0.28, -len * 0.42, 0); brace.rotation.z = -0.42; g.add(brace);
      const wheel = new THREE.Group(); wheel.position.y = -len;
      const tg = new THREE.CylinderGeometry(r, r, w, 18); tg.rotateX(Math.PI / 2);
      const hg = new THREE.CylinderGeometry(r * 0.55, r * 0.55, w + 0.02, 12); hg.rotateX(Math.PI / 2);
      for (const dz of twin ? [-w * 0.6, w * 0.6] : [0]) { const t = new THREE.Mesh(tg, tyre), hb = new THREE.Mesh(hg, hubM); t.position.z = hb.position.z = dz; t.castShadow = true; wheel.add(t, hb); }
      g.add(wheel); g.traverse(n => { if (n.isMesh) n.castShadow = true; });
      grp.add(g); legs.push(g);
    };
    leg(4.6, 0, 0.27, 0.2, true);       // nose leg, twin wheels
    leg(-1.6, -1.75, 0.38, 0.28, false); // mains under the wings
    leg(-1.6, 1.75, 0.38, 0.28, false);
    return { grp, legs, down: 1 };
  }
  // where each aircraft is when it isn't flying: on its stand, or where you left it
  spot(type) {
    if (this.where[type]) return this.where[type];
    // (v1.6.8) yours, and Sonning House yours: the helicopter waits on the helipad there (sonning.js)
    const home = type === 'heli' && this.owned('heli') && this.G.estate?.helipad?.(); if (home) return home;
    const s = AF.stands[type], y = this.G.tiles?.terrain?.(s.x, s.z);
    return y == null ? null : { x: s.x, z: s.z, h: s.h, y: y + 0.05, stand: true };
  }
  // the parked aircraft to show: what you own, and (on their stands) the ones the desk is selling
  parked() { return ORDER.filter(t => !(this.active && t === this.type) && this.derelict?.type !== t); }
  // ---------------------------------------------------------------- the use button
  near() {
    const me = this.G.brothers.me; if (me.vehicle || this.active) return null;
    let best = null;
    for (const t of this.parked()) {
      const s = this.spot(t); if (!s) continue;
      if (!s.stand && !this.owned(t)) continue;
      const r = t === 'jet' ? 8.5 : t === 'heli' ? 7 : 6, d = Math.hypot(me.x - s.x, me.z - s.z);
      if (d < r && Math.abs(me.y - s.y) < 3 && (!best || d < best.d)) best = { type: t, d };
    }
    return best;
  }
  atDesk() { const me = this.G.brothers.me; return !me.vehicle && !this.active && Math.hypot(me.x - AF.desk.x, me.z - AF.desk.z) < 3.2; }
  prompt() {
    if (this.panel) return null;
    if (this.atDesk()) return { text: 'Aircraft sales' };
    const n = this.near(); if (!n) return null;
    return this.owned(n.type) ? { text: 'Fly ' + SHORT[n.type] } : { text: `Buy ${SHORT[n.type]} ${money(SPECS[n.type].price)}` };
  }
  use() {
    if (this.active) return false;
    if (this.atDesk()) { this.openShop(); return true; }
    const n = this.near(); if (!n) return false;
    if (this.owned(n.type)) this.board(n.type); else this.openShop(n.type);
    return true;
  }
  // ---------------------------------------------------------------- the sales desk
  pay(price) {
    const me = this.G.brothers.me, have = cash(me) + (me.bank || 0);
    if (have + 1e-6 < price) return false;
    const fromBank = Math.min(me.bank || 0, price); me.bank = Math.round(((me.bank || 0) - fromBank) * 100) / 100;
    if (price - fromBank > 0) spend(me, price - fromBank);
    return true;
  }
  openShop(focus) {
    if (this.panel) return;
    const el = this.panel = document.createElement('div');
    el.id = 'airPanel'; el.dataset.pad = 'menu'; el.setAttribute('role', 'dialog'); el.setAttribute('aria-label', 'Loddon Vale Aviation');
    (document.getElementById('hud') || document.body).append(el);
    el.addEventListener('click', e => { const b = e.target.closest('button[data-buy],button[data-close],button[data-paint]'); if (!b) return; e.stopPropagation(); if (b.dataset.close != null) this.closeShop(); else if (b.dataset.paint) { this.closeShop(); this.G.craftPaint?.open(b.dataset.paint); } else this.buy(b.dataset.buy); });
    for (const t of ['pointerdown', 'pointermove', 'touchstart', 'touchmove']) el.addEventListener(t, e => e.stopPropagation(), { passive: true });
    this.focus = focus; this.renderShop(); this.G.haptics?.select?.();
  }
  closeShop() { this.panel?.remove(); this.panel = null; }
  renderShop() {
    const el = this.panel; if (!el) return;
    const me = this.G.brothers.me, c = cash(me), b = me.bank || 0;
    const blurb = {
      lightplane: 'Four seats, one flat-four and a fixed-pitch prop. Gentle, forgiving, happy on grass. Lifts off at about 60 knots, cruises at 110; stalls near 50, and lets you know.',
      heli: 'Single turbine, four blades. Hovers on a sixpence: let go of the cyclic and she holds herself still. 125 knots flat out. Hard landings and rotor strikes are not covered.',
      jet: 'A single-seat fighter with a fly-by-wire limiter, 9 g and an afterburner. Takes off in 450 m on reheat; tops out around 640 knots low down. Not for beginners.',
    };
    const rows = ORDER.map(t => {
      const S = SPECS[t], have = this.owned(t), poor = c + b + 1e-6 < S.price;
      return `<div class="apItem${this.focus === t ? ' hero' : ''}"><div><b>${esc(S.name)}</b><small>${esc(blurb[t])}</small><em>${money(S.price)}</em></div>
        ${have ? `<button data-paint="${t}">Paint</button>` : `<button data-buy="${t}" ${poor ? 'disabled' : ''}>${poor ? 'Not enough money' : 'Buy'}</button>`}</div>`;
    }).join('');
    el.innerHTML = `<div class="apHead"><b>Loddon Vale Aviation</b><span>${money(b)} in the bank · ${money(c)} on you</span><button data-close>Close</button></div>
      <div class="apBody">${rows}<p class="apNote">Bought aircraft wait on their stands on the apron: walk up to one and Use to fly. Insurance included: crash one and a new one is on its stand. Paint any you own (or from the phone: Respray).</p></div>`;
  }
  buy(t) {
    const S = SPECS[t]; if (!S || this.owned(t)) return;
    if (!this.pay(S.price)) { this.G.hud?.toast?.('Not enough money'); return; }
    this.give(t); this.G.haptics?.select?.(); this.renderShop();
    // (v1.6.8) and its colour: the paint picker, the first spray (and any change of mind before you close it) included
    if (this.G.craftPaint) { this.closeShop(); this.G.craftPaint.open(t, { new: true }); this.G.hud?.toast?.(`${S.name} is yours: pick its colour`, 3); }
  }
  // ---------------------------------------------------------------- in and out
  board(type, at) {
    const G = this.G, B = G.brothers, me = B.me;
    if (this.active) return false;
    if (me.vehicle) { G.hud?.toast?.('Get out first'); return false; }
    if (G.drone?.active) G.drone.pack('');
    const R = this.objOf(type); if (!R) { G.hud?.toast?.('Loading the aircraft…', 1.5); return false; }
    const s = at || this.spot(type); if (!s) return false;
    this.type = type; this.st = makeState(type, s.x, s.y, s.z, s.h); this.airT = s.air ? 10 : 0;
    if (s.air) { this.st.onGround = false; this.st.v.copy(s.air); this.st.engine = true; this.st.rpm = 1; this.st.throttle = 0.8; }
    this.st.engine = true;
    this.active = true; this.ctl = { pitch: 0, roll: 0, yaw: 0, throttle: s.air ? 0.8 : 0, brake: 0, ab: false };
    this.look.yaw = this.look.pitch = 0; this.look.back = false; this.cine = null; this.gearAuto = true; this.gearWant = s.air ? 0 : 1;
    this.camQ.copy(this.st.q); this.camP.set(NaN, 0, 0);
    this.camSaved = { fov: G.camera.fov, near: G.camera.near, far: G.camera.far };
    this.home.y = this.G.tiles?.terrain?.(AF.cx, AF.cz) ?? s.y;
    this.where[type] = null;
    me.swimming = false;
    this.events.push({ kind: 'start' });
    const S = SPECS[type];
    const pad = !!G.padActive && (G.padInputT || 0) >= (G.hud?.lastTouch || 0);
    G.hud?.toast?.(pad
      ? (type === 'heli' ? `${S.name}: R2 to climb, L2 to come down; let go of the left stick to hover` : type === 'jet' ? `${S.name}: hold R2 (all the way: afterburner), pull back on the left stick past 100 knots. L3 the gear` : `${S.name}: hold R2, pull back on the left stick past 47 knots`) + '. Touchpad: camera'
      : (type === 'heli' ? `${S.name}: the rotor's spooling up. Collective up to lift off; let go of the cyclic to hover` : type === 'jet' ? `${S.name}: throttle up (afterburner at the top), back on the stick past 100 knots` : `${S.name}: throttle up, back on the stick past 47 knots`) + '. Exit up high bails out', 5);
    return true;
  }
  // stopped on the ground: out you get, beside it
  // (v1.5.5) high enough up to jump: Exit's Bail out (flightHud.js shows it)
  // (v1.7.19) only when it's really flying up there: not a moment after the skids or the wheels were on something (a
  // helicopter sitting spooled up on a quay lifts a hair off and back each frame), nor with the ground close under it
  canBail() { return this.active && !!this.st && !this.st.onGround && this.agl > 30 && (this.airT || 0) > 2 && !this.settled(); }
  // sat (near enough) still on something: down, whatever the skids' contact says this frame
  settled() { const st = this.st; return !!st && (st.onGround || (this.agl < 3 && st.v.length() < 3) || ((this.airT || 0) < 1 && st.v.length() < 3)); }
  bail() {
    const G = this.G, st = this.st, type = this.type, R = this.obj[type];
    const h = heading(st), side = type === 'jet' ? 0 : type === 'heli' ? 2.2 : 2.6;
    const p = new THREE.Vector3(st.p.x - Math.sin(h) * side, st.p.y + (type === 'jet' ? 2.5 : -0.6), st.p.z + Math.cos(h) * side);
    const v = st.v.clone(); if (type === 'jet') v.y += 20;   // (the jet: the ejection seat fires him up and clear)
    // the aircraft flies on without him: a plane glides on and down (a gentle bank, the throttle closed), a helicopter
    // with the collective dropped comes down fast, turning
    this.derelict = { type, st, R, t: 0, ctl: { pitch: type === 'heli' ? 0.1 : -0.05, roll: type === 'heli' ? 0.25 : 0.12, yaw: type === 'heli' ? 0.3 : 0, throttle: type === 'heli' ? -0.75 : 0, brake: 0, ab: false } };   // (the heli's collective is a climb rate: -0.75 sinks it)
    if (type === 'jet') G.fireFx?.explosion?.(p.x, p.y - 1.5, p.z, 0.35, 'pop');   // (the canopy blowing off)
    this.where[type] = null;
    this.end();
    G.parachute?.start(p, v, h, type);
  }
  // the aircraft you bailed out of, flying on with nobody at the controls until it comes down
  updateDerelict(dt) {
    const D = this.derelict, G = this.G, st = D.st;
    D.t += dt;
    // (out past the world that's loaded, it comes down on the last ground it knew, or the sea)
    const gk = G.tiles.terrain(st.p.x, st.p.z); if (gk != null) D.lastG = gk; else if (G.island?.isSea?.(st.p.x, st.p.z)) D.lastG = G.island.seaY ?? 12;
    this._lastG = D.lastG ?? this.groundY;
    step(st, D.ctl, this.env(), dt);
    const cam = G.camera.position, far = Math.hypot(st.p.x - cam.x, st.p.z - cam.z) > 6000;
    // (with nobody flying it, any arrival is a crash)
    // (v1.7.19) down in one piece (it settled gently: no crash in the step): it stays there, parked, to be got back into
    if (!st.crashed && st.onGround && !far) {
      D.ctl.throttle = D.type === 'heli' ? -1 : 0; D.ctl.brake = 1; D.ctl.pitch = D.ctl.roll = D.ctl.yaw = 0;
      if (st.v.length() < 2 || D.t > 170) { this.park(D); return; }
    }
    else if (st.crashed || st.onGround || far || D.t > 180) { this.wreck(D, far || D.t > 180); return; }
    const m = D.R.m; m.visible = true; m.position.copy(st.p); m.quaternion.copy(st.q);
    if (D.type === 'heli') { if (D.R.spin) D.R.spin.rotation.y += dt * 40 * st.rpm; if (D.R.tail) D.R.tail.rotation.z += dt * 180 * st.rpm; }
    else if (D.R.spin) D.R.spin.rotation.x += dt * 90 * st.rpm;
    for (const [d, a] of D.R.discs) d.material.opacity = a * clamp((st.rpm - 0.35) / 0.4, 0, 1);
    // (a trail of smoke off it as it goes)
    if (Math.random() < dt * 12) G.fireFx?.puff?.(st.p.x, st.p.y, st.p.z, 0, 0.5, 0, 3, 0.8, 3, 0.25, 0, 0.6, 0, 0.5);
  }
  park(D) {
    const st = D.st; this.derelict = null; this.idle(D.R, 0);
    this.where[D.type] = { x: st.p.x, z: st.p.z, h: heading(st), y: st.p.y - (st.spec.gear || 0), stand: false };
  }
  // it's down: a fireball where it hit and what it hit wrecked (wreckage.js); the insurers have a new one on its stand.
  // quiet: it went out of range before it came down (out of sight, the world it'd hit not loaded)
  wreck(D, quiet) {
    const G = this.G, p = D.st.p;
    this.derelict = null; D.R.m.visible = false; this.idle(D.R, 0);
    if (quiet) return;
    const r = G.wreckage?.crash(p.x, p.y, p.z, D.st.v, WRECK[D.type]);
    const me = G.brothers.me, d = Math.hypot(p.x - me.x, p.z - me.z);
    if (d < 900) G.hud?.toast?.(r === 'flattened' ? `The ${SHORT[D.type]} came down on a building and flattened it` : r === 'hole' ? `The ${SHORT[D.type]} went into a building` : `The ${SHORT[D.type]} came down and blew up`, 3);
    if (d < 9) { me.hp = 0; G.wanted?.wasted?.(null); }   // (right under it)
  }
  exit(force) {
    const G = this.G, st = this.st; if (!this.active) return;
    if (!force && this.canBail()) { this.bail(); return; }
    const sp = st.v.length();
    // (v1.7.19) down anywhere (a quay, a field, a roof, a car park): stopped, out you get. Only flying is 'Land first'
    const down = this.settled();
    if (!force && (!down || sp > 2.5)) { G.hud?.toast?.(down ? 'Stop first' : 'Land first', 1.5); return; }
    if (!st.onGround) st.p.y = Math.max(st.p.y - 3, Math.min(st.p.y, this.groundY + (st.spec.gear || 0)));   // (settle it on its skids or wheels)
    const me = G.brothers.me, h = heading(st), side = this.type === 'jet' ? 3.8 : this.type === 'heli' ? 2.6 : 2.2;
    const x = st.p.x - Math.sin(h) * side, z = st.p.z + Math.cos(h) * side;
    me.x = x; me.z = z; me.y = G.tiles.ground(x, z, st.p.y + 1) ?? st.p.y; me.heading = h + Math.PI / 2;
    const a = G.brothers.actor[G.brothers.active]; if (a) { a.visible = true; a.pose = 'walk'; a.x = me.x; a.y = me.y; a.z = me.z; }
    if (!force) this.where[this.type] = { x: st.p.x, z: st.p.z, h, y: st.p.y - (st.spec.gear || 0), stand: false };
    this.end();
  }
  end() {
    const G = this.G; this.active = false;
    if (this.camSaved) { G.camera.fov = this.camSaved.fov; G.camera.near = this.camSaved.near; G.camera.far = this.camSaved.far; G.camera.updateProjectionMatrix(); }
    if (G.fogEdge) G.fogEdge.value = 1;
    G.audio?.flight?.({ kind: this.type, on: false, rpm: 0, load: 0, ab: 0, speed: 0 });
    const R = this.obj[this.type]; if (R) this.idle(R, 0);
    G.brothers.cam && (G.brothers.cam.yaw = (this.st ? heading(this.st) : 0) + Math.PI);
    this.st = null;
  }
  crash(reason) {
    const G = this.G, st = this.st, p = st.p, type = this.type, R = this.obj[type];
    // (v1.5.5) the fireball, and on a building the building wrecked (wreckage.js)
    if (G.wreckage) G.wreckage.crash(p.x, p.y, p.z, st.v, WRECK[type]);
    else { G.fireFx?.explosion?.(p.x, p.y + 1, p.z, type === 'jet' ? 2.2 : 1.6, 'fuel'); G.audio?.explosion?.(p.x, p.y, p.z, 1); }
    G.haptics?.crash?.(10);
    if (R) R.m.visible = false;
    const me = G.brothers.me, gy = G.tiles.ground(p.x, p.z, p.y + 2) ?? p.y;
    me.x = p.x; me.z = p.z; me.y = Math.max(gy, G.tiles.waterLevel?.(p.x, p.z) ?? -1e9);
    const a = G.brothers.actor[G.brothers.active]; if (a) { a.visible = true; a.x = me.x; a.y = me.y; a.z = me.z; }
    this.where[type] = null;   // (the insurers: a new one on its stand)
    this.end();
    G.hud?.toast?.({ hard: 'Too hard a landing', wingtip: 'A wingtip caught the ground', nose: 'Nosed in', rotor: 'Rotor strike', skid: 'Landed far too fast', building: 'Flew into a building', water: 'Ditched in the water', pilot: 'The pilot was hit' }[reason] || 'Crashed', 3);
    G.wanted?.wasted?.(null);
  }
  // ---------------------------------------------------------------- per frame (always): the parked aircraft
  update(dt) {
    const G = this.G, cam = G.camera.position;
    if (this.pendingDev && !G._needGround) {
      const type = this.pendingDev;
      const runway = AF.runway;
      const point = type === 'heli' ? AF.stands.heli : { x: runway.x0 + 25, z: (runway.z0 + runway.z1) / 2, h: 0 };
      const ground = G.tiles.terrain(point.x, point.z);
      const s = ground == null ? null : { ...point, y: ground + 0.06, stand: type === 'heli' };
      if (s && this.objOf(type)) { this.pendingDev = null; this.board(type, s); }
    }
    if (this.derelict) this.updateDerelict(dt);
    const nearAF = Math.hypot(cam.x - AF.cx, cam.z - AF.cz) < 2200;
    for (const t of ORDER) {
      if ((this.active && t === this.type) || this.derelict?.type === t) continue;
      const s = this.where[t] || (nearAF || (t === 'heli' && this.owned(t) && this.G.estate?.helipad?.()) ? this.spot(t) : null);
      const R = this.obj[t];
      if (!s || Math.hypot(cam.x - s.x, cam.z - s.z) > 1800) { if (R) R.m.visible = false; if (!s && nearAF) this.load(t); continue; }
      const o = this.objOf(t); if (!o) continue;
      o.m.visible = true; o.m.position.set(s.x, s.y + (SPECS[t].gear || 0), s.z); o.m.rotation.set(0, -s.h, 0); this.idle(o, dt);
      if (o.gear && o.gear.down < 1) this.gearTo(o, 1);
    }
    if (this.panel && (!this.atDesk() && !this.near())) this.closeShop();
  }
  // a parked aircraft: still, lights off
  // the legs folding forward into the wells: swung up about their tops, and hidden once they're in
  gearTo(R, d) {
    const g = R.gear; g.down = d;
    for (const L of g.legs) { L.rotation.z = (1 - d) * 1.5; L.visible = d > 0.02; }
  }
  idle(R, dt) {
    for (const [d] of R.discs) d.material.opacity = 0;
    for (const f of R.flames) { f.pl.off(); f.glow.material.opacity = 0; }
    const L = R.lights; if (L) for (const k in L) L[k].material.opacity = 0;
    void dt;
  }
  // ---------------------------------------------------------------- flying (app.js calls this in place of walking)
  env() {
    if (this._env) return this._env;
    const T = this.G.tiles, HG = AF.hangar;
    const set = () => this.G.hud?.menu?.settings?.flightModel || this.G.menu?.settings?.flightModel;
    return (this._env = {
      get arcade() { return set() !== 'Realistic'; },   // (v1.6.1: arcade handling unless Realistic is chosen in the settings)
      ground: (x, z, y) => { const g = T.ground(x, z, y + 1); return g ?? T.terrain(x, z) ?? this._lastG ?? 0; },
      water: (x, z) => { const w = T.waterLevel?.(x, z); if (w == null) return null; const g = T.terrain(x, z); return g != null && w > g + 0.3 ? w : null; },
      // a building; or the hangar's shell (its arched roof and walls: you can taxi in through the open north end)
      solid: (x, z, y) => {
        if (T.insideBuilding?.(x, z, y)) return true;
        const dx = Math.abs(x - HG.x), dz = z - HG.z; if (dx > HG.w / 2 || Math.abs(dz) > HG.d / 2) return false;
        const gy = T.terrain(x, z) ?? 0, roof = gy + HG.h * Math.sqrt(Math.max(0, 1 - (dx / (HG.w / 2)) ** 2));
        return y < roof + 0.4 && (y > roof - 1.2 || dx > HG.w / 2 - 1.2 || dz < -HG.d / 2 + 0.8);
      },
    });
  }
  fly(dt, input) {
    const G = this.G, st = this.st, S = st.spec, B = G.brothers, me = B.me;
    // the controls (flightHud.js), smoothed a touch so a thumb's jerk isn't a jerk in the airframe
    const c = this.ctl, k = Math.min(1, dt * 12);
    c.pitch += ((input.pitch || 0) - c.pitch) * k; c.roll += ((input.roll || 0) - c.roll) * k; c.yaw += ((input.yaw || 0) - c.yaw) * k;
    c.throttle = input.throttle; c.brake = input.brake || 0; c.ab = !!input.ab;
    if (input.engine) { st.engine = !st.engine; G.hud?.toast?.(st.engine ? 'Engine start' : 'Engine off', 1.2); }
    if (input.view) this.cycleCamera();
    if (input.gear) this.toggleGear();
    this.steerLook(dt, input.look);
    if (input.exit) { this.exit(); if (!this.active) return; }
    if (G.wanted?.holding?.()) { this.crash('pilot'); return; }   // (shot in the cockpit, or knocked out: down she goes)
    this._lastG = this.groundY;
    step(st, c, this.env(), dt);
    if (st.crashed) { this.crash(st.crashed); return; }
    this.airT = st.onGround ? 0 : (this.airT || 0) + dt;
    // keep it on the map
    const T = G.tiles; this.groundY = T.ground(st.p.x, st.p.z, st.p.y + 1) ?? T.terrain(st.p.x, st.p.z) ?? this.groundY;
    this.p.copy(st.p); this.v.copy(st.v);
    // Cal goes with it, out of sight in the cockpit
    me.x = st.p.x; me.z = st.p.z; me.y = st.p.y; me.heading = heading(st); me.swimming = false;
    const a = B.actor[B.active]; if (a) { a.visible = false; a.x = me.x; a.y = me.y; a.z = me.z; a.speed = 0; }
    B.speedNow = st.v.length();
    this.draw(dt);
    this.placeCamera(dt);
    // the sound: the engine as the rpm and the load have it
    const load = S.kind === 'heli' ? clamp(st.thrustN / (S.mass * 9.81 * S.twr), 0, 1) : st.throttle;
    G.audio?.flight?.({ kind: this.type, on: true, rpm: st.rpm, load, ab: st.ab, speed: st.v.length(), inside: this.view === 'cockpit' });
    // a light buzz in the hands with the engine, a jolt on a hard landing
    if (st.onGround && !this._wasGround && st.v.y < -1.5) G.haptics?.hit?.(false);
    this._wasGround = st.onGround;
  }
  draw(dt) {
    const G = this.G, st = this.st, R = this.obj[this.type]; if (!R) return;
    const m = R.m; m.visible = this.view !== 'cockpit';
    m.position.copy(st.p); m.quaternion.copy(st.q);
    if (R.gear) {
      // by itself: up once it's flying and climbing away, down when it's low and slow. (v1.6.2) Or by hand (L3, G, the
      // Gear button) as GTA's, until she's down again; left up by hand, it drops by itself just before the wheels touch
      const agl = st.p.y - this.groundY, sp = st.v.length();
      let want = this.gearWant ?? 1;
      if (st.onGround) { want = 1; this.gearAuto = true; }
      else if (this.gearAuto) want = agl < 45 && (sp < 95 || st.v.y < -1) ? 1 : agl > 12 ? 0 : want;
      else if (!want && agl < 7 && st.v.y < -0.3) { want = 1; G.hud?.toast?.('Gear down', 1); }
      this.gearWant = want;
      if (want !== R.gear.down) this.gearTo(R, clamp(R.gear.down + Math.sign(want - R.gear.down) * dt / (!this.gearAuto && want && agl < 7 ? 0.6 : 2.2), 0, 1));
    }
    const r = st.rpm;
    if (this.type === 'heli') { if (R.spin) R.spin.rotation.y += dt * 40 * r; if (R.tail) R.tail.rotation.z += dt * 180 * r; }
    else if (R.spin) R.spin.rotation.x += dt * 90 * r;
    for (const [d, a] of R.discs) d.material.opacity = a * clamp((r - 0.35) / 0.4, 0, 1);
    // (the reheat eased in and out over a fraction of a second, as it lights and goes out)
    R.abNow = (R.abNow || 0) + ((st.ab || 0) - (R.abNow || 0)) * Math.min(1, dt * 6);
    const night = G.U?.night?.value ?? 0;
    for (const f of R.flames) {
      const ab = R.abNow, th = st.throttle;
      f.pl.set(ab, th, r);
      f.glow.material.opacity = r > 0.2 ? clamp(th * 0.12 + ab * 0.45, 0, 1) * (0.35 + night * 0.65) : 0;
      f.glow.scale.setScalar(f.r * (3 + ab * 4));
    }
    // nav lights and strobes
    const n = G.U?.night?.value ?? 0, t = G.time || 0, L = R.lights;
    if (L) { const on = st.engine ? 1 : 0; L.port.material.opacity = L.star.material.opacity = on * Math.min(1, 0.12 + n);
      L.strobe.material.opacity = L.strobe2.material.opacity = on && (t % 1.3) < 0.06 ? 1 : 0; L.beacon.material.opacity = on && (t % 1.0) < 0.45 ? 0.35 + n * 0.65 : 0; }
    // the helicopter's downwash: dust off the ground under it
    if (this.type === 'heli' && r > 0.6) {
      const agl = st.p.y - this.groundY;
      if (agl < 14 && (this.dustT -= dt) <= 0) {
        this.dustT = 0.07;
        const k = (1 - agl / 14) * clamp(st.thrustN / (st.spec.mass * 9.81), 0.3, 1.3), a = Math.random() * Math.PI * 2, rr = 3 + Math.random() * 4;
        G.fireFx?.puff?.(st.p.x + Math.cos(a) * rr, this.groundY + 0.3, st.p.z + Math.sin(a) * rr, Math.cos(a) * 9 * k, 0.6, Math.sin(a) * 9 * k, 1.8, 1.4, 5, 0.25, 0, 0.35 * k, 0, 0.9);
      }
    }
  }
  // ---------------------------------------------------------------- the camera (v1.6.2: the cars' five views)
  static CAM_MODES = ['Chase', 'Far chase', 'High', 'Cockpit', 'Cinematic'];
  get camMode() { return (((this.G.brothers?.cam?.air | 0) % 5) + 5) % 5; }
  get view() { const m = this.camMode; return m === 3 ? 'cockpit' : m === 4 ? 'cinematic' : 'chase'; }
  // the touchpad (or Camera, C, V): the next view, remembered (with the cars' and on foot's: player.js)
  cycleCamera() {
    const c = this.G.brothers.cam; c.air = ((c.air | 0) + 1) % Flight.CAM_MODES.length;
    this.cine = null; this.camP.x = NaN; this.look.yaw = this.look.pitch = 0;
    try { localStorage.setItem('greenCounty.camModes', JSON.stringify({ foot: c.foot, car: c.car, air: c.air })); } catch (e) { /* storage blocked */ }
    this.G.hud?.toast?.('Camera · ' + Flight.CAM_MODES[c.air], 1.6);
  }
  // (v1.6.2) the jet's undercarriage by hand (L3, G or the Gear button)
  toggleGear() {
    const R = this.obj[this.type]; if (!R?.gear) return;
    if (this.st.onGround) { this.G.hud?.toast?.("Not while she's on the ground", 1.2); return; }
    this.gearAuto = false; this.gearWant = this.gearWant ? 0 : 1;
    this.G.hud?.toast?.(this.gearWant ? 'Gear down' : 'Gear up', 1); this.G.haptics?.select?.();
  }
  hasGear() { return !!this.obj[this.type]?.gear; }
  gearState() { const g = this.obj[this.type]?.gear; return !g ? null : g.down >= 1 ? 'down' : g.down <= 0 ? 'up' : 'moving'; }
  // looking round, as in the cars: the right stick (or a drag on the screen) swings the view round her; let go and it
  // settles back behind after a moment. R3 held looks behind
  steerLook(dt, L) {
    const K = this.look, G = this.G; if (!L) return;
    const sx = L.rx || 0, sy = L.ry || 0;
    if (Math.abs(sx) > 0.06 || Math.abs(sy) > 0.06 || L.dx || L.dy) {
      K.yaw += Math.sign(sx) * sx * sx * 2.6 * dt + (L.dx || 0) * 0.0062;
      K.pitch += Math.sign(sy) * sy * sy * 1.7 * dt - (L.dy || 0) * 0.0045;
      K.t = G.time;
    }
    if (L.held) K.t = G.time;
    K.yaw = Math.atan2(Math.sin(K.yaw), Math.cos(K.yaw));
    if (this.camMode === 3) { K.yaw = clamp(K.yaw, -2.5, 2.5); K.pitch = clamp(K.pitch, -0.9, 1.1); } else K.pitch = clamp(K.pitch, -0.95, 0.45);
    if (G.time - K.t > 1.4) { const e = Math.exp(-dt * 2.5); K.yaw *= e; K.pitch *= e; }
    if (!!L.back !== K.back) { K.back = !!L.back; this.camP.x = NaN; }
  }
  placeCamera(dt) {
    const G = this.G, cam = G.camera, st = this.st, S = st.spec, mode = this.camMode, K = this.look, sp = st.v.length();
    let fov = 70, snap = false;
    if (mode === 3) {
      // the cockpit: the pilot's eye, the head turned by the right stick (R3: over the shoulder)
      const s = S.seat; cam.position.copy(st.p).add(_v.set(s.x, s.y, s.z).applyQuaternion(st.q));
      cam.quaternion.copy(st.q).multiply(CAMQ);
      const yaw = K.back ? 2.6 : K.yaw, pit = K.back ? 0.05 : K.pitch;
      if (yaw || pit) { cam.quaternion.multiply(_q.setFromAxisAngle(YAX, -yaw)).multiply(_q.setFromAxisAngle(XAX, pit)); }
      fov = 74;
    } else if (mode === 4) { fov = this.cineCam(dt); snap = true; }
    else {
      // behind and above, swung round after it: the helicopter by its heading only; the aeroplanes by their whole
      // attitude (through a loop and a roll), the roll followed only part of the way. Far chase further back; High up
      // over her, looking down
      if (this.type === 'heli') _qc.setFromAxisAngle(YAX, -heading(st));
      else {
        const h = heading(st), p = pitchAngle(st), b = bankAngle(st), f = fwdOf(st, _v);
        if (Math.abs(f.y) < 0.85) { _qc.setFromAxisAngle(YAX, -h); _q.setFromAxisAngle(ZAX, p); _qc.multiply(_q); _q.setFromAxisAngle(XAX, b * 0.45); _qc.multiply(_q); }
        else _qc.copy(st.q);
      }
      if (Number.isNaN(this.camP.x)) this.camQ.copy(_qc);
      this.camQ.slerp(_qc, Math.min(1, dt * (this.type === 'jet' ? 5 : 3.5)));
      const far = [1, 1.7, 1.8][mode], up = [1, 1.45, 6.5][mode];
      const d = (S.cam.d + Math.min(S.cam.d * 0.4, sp * 0.04)) * far, hgt = S.cam.h * up;
      // the look round: the view swung about her up (round) and her right (over and under), as the cars' orbit
      _qo.setFromAxisAngle(YAX, K.back ? Math.PI : -K.yaw).multiply(_q.setFromAxisAngle(ZAX, K.back ? -0.04 : K.pitch)).premultiply(this.camQ);
      // (v1.7.2) eased towards where it wants to be relative to her, not in the world: eased in the world, at 600 mph it
      // fell 27 m further back than it meant to be, and the jet shrank to a dot ahead of you
      const want = _v.set(-d, hgt, 0).applyQuaternion(_qo);
      if (Number.isNaN(this.camP.x)) this.camOff.copy(want); else this.camOff.lerp(want, Math.min(1, dt * 10));
      this.camP.copy(st.p).add(this.camOff);
      // (never into the ground, or under the sea)
      const gy = G.tiles.ground(this.camP.x, this.camP.z, this.camP.y) ?? -1e9, wl = G.tiles.waterLevel?.(this.camP.x, this.camP.z) ?? -1e9;
      const floor = Math.max(gy + 1.2, wl > gy ? wl + 0.8 : -1e9);
      if (this.camP.y < floor) this.camP.y = floor;
      cam.position.copy(this.camP);
      const look = _v2.set(S.cam.d * [0.5, 0.5, 0.35][mode], hgt * [0.35, 0.3, 0][mode], 0).applyQuaternion(_qo).add(st.p);
      cam.up.set(0, 1, 0).applyQuaternion(this.camQ);
      cam.lookAt(look);
      cam.up.set(0, 1, 0);
      fov = (mode === 2 ? 60 : 68) + Math.min(mode === 2 ? 8 : this.type === 'jet' ? 9 : 14, sp * (this.type === 'jet' ? 0.035 : 0.12));   // (v1.7.2: the jet's widening held to 9°: at 600 mph she was a speck)
    }
    if (snap) cam.fov = fov; else if (Math.abs(cam.fov - fov) > 0.05) cam.fov += (fov - cam.fov) * Math.min(1, dt * 4);
    cam.updateProjectionMatrix(); cam.updateMatrixWorld();
  }
  // (v1.6.2) Cinematic, as the cars': cameras set out ahead along her path that she flies past (the far ones on a long
  // lens), cut with shots from cameras fixed to the airframe (back by the tail looking along her, or out in front
  // looking back at the cockpit). Returns the field of view
  cineCam(dt) {
    const G = this.G, cam = G.camera, st = this.st, S = st.spec, sp = st.v.length();
    let C = this.cine; if (C) C.t += dt;
    const dir = sp > 4 ? _v.copy(st.v).divideScalar(sp) : fwdOf(st, _v);
    let next = !C || C.t > C.tmax;
    if (C && !next && C.kind === 'fly') { const rel = _v2.copy(C.p).sub(st.p); if (rel.dot(dir) < -(30 + sp * 0.8) || rel.length() > 160 + sp * 3.5) next = true; }
    if (next) {
      const n = (C?.n || 0) + 1, kind = n % 3 === 0 ? 'mount' : 'fly';
      C = this.cine = { n, kind, t: 0, tmax: kind === 'mount' ? 4.5 : 14, p: C?.p || new THREE.Vector3(), side: Math.random() < 0.5 ? -1 : 1, v: Math.random() < 0.5 ? 0 : 1 };
      if (kind === 'fly') {
        const fl = Math.hypot(dir.x, dir.z), rx = fl > 0.2 ? -dir.z / fl : 1, rz = fl > 0.2 ? dir.x / fl : 0;
        const ahead = 45 + sp * 1.5, side = C.side * (15 + sp * 0.22), lift = st.onGround ? 1.5 + Math.random() * 3 : Math.random() * 16 - 4;
        C.p.set(st.p.x + dir.x * ahead + rx * side, st.p.y + dir.y * ahead + lift, st.p.z + dir.z * ahead + rz * side);
        const gy = G.tiles.ground(C.p.x, C.p.z, C.p.y + 50) ?? -1e9, wl = G.tiles.waterLevel?.(C.p.x, C.p.z) ?? -1e9;
        const floor = Math.max(gy + 2.5, wl > gy ? wl + 1.5 : -1e9); if (C.p.y < floor) C.p.y = floor;
      }
    }
    if (C.kind === 'fly') {
      cam.position.copy(C.p); cam.up.set(0, 1, 0); cam.lookAt(_v2.copy(st.p).setY(st.p.y + S.seat.y * 0.5));
      return clamp(2 * Math.atan(S.cam.d * 0.9 / Math.max(1, cam.position.distanceTo(st.p))) * 180 / Math.PI, 11, 62);
    }
    const d = S.cam.d, h = S.cam.h, cy = S.seat.y * 0.6, s = C.side;
    const off = C.v === 0 ? _v2.set(-d * 0.42, cy + h * 0.25, s * d * 0.28) : _v2.set(d * 0.55, cy + h * 0.15, s * d * 0.32);
    const at = C.v === 0 ? _v3.set(d * 0.8, cy, 0) : _v3.set(-d * 0.25, cy, 0);
    cam.position.copy(off.applyQuaternion(st.q).add(st.p));
    cam.up.set(0, 1, 0).applyQuaternion(st.q); cam.lookAt(at.applyQuaternion(st.q).add(st.p)); cam.up.set(0, 1, 0);
    return 58;
  }
  focus() { return this.active ? this.p : null; }
  get agl() { return this.p.y - this.groundY; }
  // the developer menu: in one now, ready to go (on the runway's west end facing east; the helicopter beside you)
  // (G.teleport wants a road within 250 m and there's none here) straight onto the apron by the office, or in the car
  // you're in, held until the ground has streamed in (app.js _needGround)
  goAirfield() {
    const G = this.G, B = G.brothers, me = B.me, v = B.vehicleOf(me);
    this.pendingDev = null;
    if (this.active) this.end();
    const x = AF.desk.x, z = AF.desk.z + 4.5, h = -Math.PI / 2;
    if (v) { v.x = x + 6; v.z = z + 8; v.heading = 0; v.y = 0; v.sp = 0; if (v.ph) { v.ph.vx = v.ph.vz = v.ph.w = 0; } me.x = v.x; me.z = v.z; B.cam.yaw = Math.PI; }
    else { me.x = x; me.z = z; me.heading = h; B.cam.yaw = h + Math.PI; }
    me.y = 0; G._needGround = true;
  }
  devFly(type) {
    const G = this.G, me = G.brothers.me;
    if (this.active) this.end();
    this.give(type, me, true);
    if (me.vehicle) G.brothers.toggleVehicle();
    if (me.vehicle) { G.hud?.toast?.('Stop and get out before boarding'); return false; }
    this.goAirfield();
    this.pendingDev = type; this.load(type);
    G.hud?.toast?.('Preparing your aircraft at Loddon Vale Airfield', 2);
    return true;
  }
}
