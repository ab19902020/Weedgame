// (v1.6.8) A UFO: the user's Meshy saucer (www/props/ufo.glb, 14 m across, made game ready by
// tools/props/meshy_prop_blender.py). Only ever over one place, Barkham Wood (the woodland between Arborfield and
// Barkham, WOOD below), and only at night: be within sight of the wood after dark and before long it drops out of the
// sky over the trees, hangs there turning slowly with a pale beam down into the wood, then is gone straight up in a
// few seconds. It comes back every few minutes while you're there.
// (v1.7.14) Stand in its beam and it takes you: a cutscene (the screen letterboxed, Cal lifted up the light into its
// belly, turning slowly, the camera wheeling round below), a white-out, and you come round hours later on a road miles
// away with no idea how you got there. The first time is one of the game's secrets (secrets.js), and it starts the
// stranger's texts.
import * as THREE from 'three/webgpu';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';

const HOVER = 26, ARRIVE = 6, LEAVE = 4.5, ALT = 70;
// the wood: its middle and how far it reaches (world metres); it shows to anyone within SEE of the middle
export const WOOD = { name: 'Barkham Wood', x: -1540, z: 3420, r: 380, see: 1300 };
const FIRST = [20, 60], AGAIN = [150, 330];   // seconds of night near the wood before it comes, and between visits
const rnd = ([a, b]) => a + Math.random() * (b - a);
const smooth = t => t * t * (3 - 2 * t);

export class Ufo {
  constructor(G) {
    this.G = G; this.obj = null; this.loading = false; this.cur = null;
    this.wait = rnd(FIRST);   // night seconds near the wood before the first
  }
  load() {
    if (this.loading) return; this.loading = true;
    new GLTFLoader().load('props/ufo.glb', g => {
      const o = new THREE.Group(), m = g.scene;
      m.traverse(n => { if (n.isMesh) { n.frustumCulled = false; n.castShadow = false; if (n.material?.emissiveMap) n.material.emissiveIntensity = 2.2; } });
      o.add(m);
      // the beam: an open cone from its belly to the ground, brightest at the top
      const cone = new THREE.CylinderGeometry(2.6, 15, 1, 28, 1, true); cone.translate(0, -0.5, 0);
      const bm = new THREE.MeshBasicNodeMaterial({ color: 0x9fe8ff, transparent: true, opacity: 0.16, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, fog: false });
      this.beam = new THREE.Mesh(cone, bm); this.beam.frustumCulled = false; o.add(this.beam);
      // a glow under it that the beam comes from
      this.under = new THREE.Mesh(new THREE.CircleGeometry(3.4, 24).rotateX(Math.PI / 2), new THREE.MeshBasicNodeMaterial({ color: 0xc8f6ff, transparent: true, opacity: 0.9, side: THREE.DoubleSide, fog: false }));
      this.under.position.y = 0.4; o.add(this.under);
      o.visible = false; this.G.scene.add(o); this.obj = o;
    }, undefined, e => { this.loading = false; console.warn('ufo', e); });
  }
  // how far you are from the wood's middle
  near() { const me = this.G.brothers?.me; return me ? Math.hypot(me.x - WOOD.x, me.z - WOOD.z) : 1e9; }
  // over the trees somewhere in the wood (not right on top of you: 60 m off at least, so you see it come)
  spawn() {
    const G = this.G, me = G.brothers?.me; if (!me) return false;
    let fall = null;
    for (let k = 0; k < 24; k++) {
      const a = Math.random() * Math.PI * 2, r = Math.sqrt(Math.random()) * WOOD.r, x = WOOD.x + Math.cos(a) * r, z = WOOD.z + Math.sin(a) * r;
      if (Math.hypot(x - me.x, z - me.z) < 60) continue;
      const g = G.tiles?.ground?.(x, z) ?? G.tiles?.terrain?.(x, z); if (g == null) continue;
      if (G.tiles?.landcover?.(x, z) !== 5) { fall ||= { x, z, g }; continue; }   // (the trees themselves, if their tile's in)
      this.cur = { x, z, g, t: 0, spin: Math.random() * 6 }; return true;
    }
    if (fall) { this.cur = { ...fall, t: 0, spin: Math.random() * 6 }; return true; }
    return false;
  }
  // (v1.7.14) in the beam: on foot, or in something that's stopped (he's taken out of it)
  inBeam(C) {
    const G = this.G, B = G.brothers, me = B?.me; if (!me || this.scene || G.racing?.race || me.inside || G.flight?.active || G.drone?.active) return false;
    const car = B.vehicleOf(me), x = car ? car.x : me.x, z = car ? car.z : me.z;
    if (Math.hypot(x - C.x, z - C.z) > 15) return false;
    if (car && Math.abs(car.sp || 0) > 4) return false;
    return true;
  }
  take() {
    const G = this.G, B = G.brothers, me = B.me, C = this.cur;
    if (B.vehicleOf(me)) { B.toggleVehicle(); if (B.vehicleOf(me)) return; }
    G.parkour?.reset?.(); G.combat?.select?.(null);
    G.episodes?.ui?.(); document.body.classList.add('ep-cine');
    let wh = document.getElementById('ufoWhite');
    if (!wh) { wh = document.createElement('div'); wh.id = 'ufoWhite'; wh.style.cssText = 'position:fixed;inset:0;background:#f4fbff;opacity:0;z-index:70;pointer-events:none;display:flex;align-items:center;justify-content:center;font:600 clamp(16px,2.4vw,24px) "Segoe UI",Arial,sans-serif;color:#5d6b75;letter-spacing:.12em'; document.body.appendChild(wh); }
    this.white = wh; wh.textContent = '';
    this.scene = { t: 0, x0: me.x, z0: me.z, y0: me.y, h0: me.heading, top: (this.obj?.position.y ?? C.g + ALT) - 3.2, moved: false, orbit: Math.atan2(me.z - C.z, me.x - C.x) };
    G.audio?.play?.('Car_Engine_Turning_Off', me.x, me.y, me.z);
    G.haptics?.rumble?.(0.4, 0.6, 600);
  }
  // the scene, each frame in place of Cal's own update (app.js): nothing he does counts till it's over
  sceneStep(dt) {
    const G = this.G, B = G.brothers, me = B.me, a = B.actor[0], S = this.scene, C = this.cur; if (!S) return;
    S.t += dt;
    const T = S.t, cx = C ? C.x : S.x0, cz = C ? C.z : S.z0;
    // up the beam: drawn in to its middle, turning slowly
    const k = smooth(Math.max(0, Math.min(1, (T - 1.2) / 6.3)));
    if (!S.moved) {
      me.x = S.x0 + (cx - S.x0) * Math.min(1, k * 3); me.z = S.z0 + (cz - S.z0) * Math.min(1, k * 3);
      me.y = S.y0 + k * (S.top - S.y0) + Math.sin(T * 2.1) * 0.08 * k;
      me.heading = S.h0 + (T > 1.2 ? (T - 1.2) * 0.9 * (0.4 + k) : 0);
      if (a) { a.x = me.x; a.y = me.y; a.z = me.z; a.heading = me.heading; a.speed = 0; a.visible = k < 0.985; }
      // the camera: low on the woodland floor, looking up at him and the light, wheeling round slowly
      S.orbit += dt * 0.16;
      // (pulled back as he rises, so he, the light and the thing above are all in the frame)
      const r = 11 + k * 30, px = cx + Math.cos(S.orbit) * r, pz = cz + Math.sin(S.orbit) * r, gy = (G.tiles.ground?.(px, pz, S.y0 + 2) ?? S.y0);
      G.camera.position.set(px, Math.max(gy + 1.2, S.y0 + 1.3 + k * 22), pz);
      G.camera.lookAt(me.x, me.y + 1.1 + k * 6, me.z); G.camera.updateMatrixWorld();
      if (C) { C.t = Math.min(C.t, ARRIVE + HOVER - 2); if (T > 7.8) C.t = ARRIVE + HOVER; }   // held over him; then away
    }
    // the white-out, and hours later, miles away
    const w = T < 6.6 ? 0 : T < 8.4 ? (T - 6.6) / 1.8 : T < 11.2 ? 1 : Math.max(0, 1 - (T - 11.2) / 2.2);
    if (this.white) { this.white.style.opacity = w.toFixed(3); this.white.textContent = T > 9 && T < 11.2 ? 'Some time later…' : ''; }
    if (T > 9.6 && !S.moved) {
      S.moved = true;
      const W = G.world, lost = (3 + Math.random() * 2) * 3600; W.s.t += lost;
      let tx = me.x, tz = me.z;
      for (let i = 0; i < 12; i++) { const ang = Math.random() * Math.PI * 2, d = 2500 + Math.random() * 3500, x = WOOD.x + Math.cos(ang) * d, z = WOOD.z + Math.sin(ang) * d; if (G.net?.nearest?.(x, z, 200)) { tx = x; tz = z; break; } }
      if (a) a.visible = true;
      G.wanted?.clear?.('');
      G.teleport(tx, tz);
      S.lost = lost;
    }
    if (T > 13.4) this.endScene();
  }
  endScene() {
    const G = this.G, me = G.brothers.me, S = this.scene; this.scene = null;
    document.body.classList.remove('ep-cine'); if (this.white) { this.white.style.opacity = '0'; this.white.textContent = ''; }
    const a = G.brothers.actor[0]; if (a) a.visible = true;
    G.brothers.cam.lastUser = -10; G._needGround = true;
    const h = G.world.hours(), hh = String(Math.floor(h)).padStart(2, '0'), mm = String(Math.floor((h % 1) * 60)).padStart(2, '0');
    const road = G.roadName?.(me.x, me.z) || G.districtName?.(me.x, me.z) || 'a road you don’t know';
    G.hud.banner(`You come round on ${road}. It’s ${hh}:${mm}. About ${Math.round((S?.lost || 14400) / 3600)} hours, gone`, 'mission', 6);
    G.events?.emit?.('abducted', { x: me.x, z: me.z });
  }
  // (v1.7.14) over a given spot now, for the stranger's last meeting (secrets.js): straight down, no waiting
  overhead(x, z) {
    this.load(); const go = () => { if (!this.obj) return setTimeout(go, 300); const g = this.G.tiles?.ground?.(x, z) ?? this.G.tiles?.terrain?.(x, z) ?? 0; this.cur = { x: x + 25, z: z + 18, g, t: 0, spin: 0, noTake: true }; }; go();
  }
  update(dt) {
    const G = this.G; if (!dt) return;
    const night = G.U?.night?.value ?? 0;
    if (!this.cur) {
      if (night < 0.6 || G.racing?.race || G.brothers?.me?.inside || this.near() > WOOD.see) return;
      this.wait -= dt;
      if (this.wait < 15) this.load();
      if (this.wait <= 0 && this.obj) { if (this.spawn()) this.wait = rnd(AGAIN); else this.wait = 10; }
      return;
    }
    const C = this.cur, o = this.obj; if (!o) return;
    C.t += dt; C.spin += dt * 0.6;
    const T = C.t, end = ARRIVE + HOVER + LEAVE;
    let y, beam = 0, dx = 0;
    if (T < ARRIVE) { const u = smooth(T / ARRIVE); y = C.g + ALT + (1 - u) * 600; }
    else if (T < ARRIVE + HOVER) { const h = T - ARRIVE; y = C.g + ALT + Math.sin(h * 0.9) * 1.2; beam = Math.min(1, h / 2, (HOVER - h) / 1.5) * (0.75 + 0.25 * Math.sin(h * 13)); }
    else { const u = (T - ARRIVE - HOVER) / LEAVE; y = C.g + ALT + u * u * 1400; dx = u * u * 300; }
    if (beam > 0.5 && !C.noTake && this.inBeam(C)) this.take();
    o.visible = true; o.position.set(C.x + dx, y, C.z); o.rotation.set(Math.sin(T * 0.7) * 0.05, C.spin, Math.cos(T * 0.6) * 0.05);
    const h = Math.max(1, y - C.g);
    this.beam.visible = beam > 0.02; this.beam.scale.set(1, h, 1); this.beam.material.opacity = 0.16 * beam;
    this.under.material.opacity = 0.35 + 0.6 * Math.max(beam, night * 0.5);
    if (T > end) { this.cur = null; o.visible = false; }
  }
  // (devMenu) one now
  now() { this.load(); const go = () => { if (!this.obj) return setTimeout(go, 300); this.spawn(); }; go(); }
  // (devMenu) one right over you, to be taken
  abductMe() {
    this.load(); const go = () => { if (!this.obj) return setTimeout(go, 300); const me = this.G.brothers.me; const g = this.G.tiles?.ground?.(me.x, me.z) ?? me.y; this.cur = { x: me.x, z: me.z, g, t: 0, spin: 0 }; }; go();
  }
}
