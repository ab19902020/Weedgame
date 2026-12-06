// (v1.5.3) The helicopter (the owner's Meshy yellow rescue helicopter, tools/vehicles/aircraft_blender.py, rotor split
// off so it turns). Two jobs:
//  · police air support: (v1.5.4: only at five stars) it comes in from a few kilometres off and circles over you at 80-odd metres,
//    nose tipped down, banked into the turn. It sees you from up there (a clear line, within ~90 m across the ground)
//    as well as any car crew does (wanted.js asks it), so it keeps the chase on you; out of sight, it sweeps round the
//    search circle. At night its searchlight (a beam and a pool of light, faked: no real light, so no cost on a phone)
//    is on you, or sweeping. When the stars go it peels away and leaves.
//  · air ambulance: otherwise, every several minutes it crosses the county at 250 m on a straight line.
// Its sound is a beating chop (the blades going past at ~17 a second) over the turbine's whine (audio.js heli()).
import * as THREE from 'three/webgpu';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
import { glowTex } from './flyovers.js';

const STARS = 5;                    // police air support from this many stars (v1.5.4: only at five)
const ORBIT_R = 70, ORBIT_H = 85;   // its circle over you (m), and its height above the ground
const SEE_R = 90;                   // how far across the ground it sees you from up there (m)
const FAST = 48, SLOW = 20;         // flying in, and circling (m/s)
const clamp = (x, a, b) => x < a ? a : x > b ? b : x;
const wrap = a => Math.atan2(Math.sin(a), Math.cos(a));

export class Heli {
  constructor(G) {
    this.G = G; this.model = null; this.loading = false;
    this.mode = 'off';              // off | police (in, circling) | leave | ambient
    this.p = new THREE.Vector3(); this.v = new THREE.Vector3(); this.h = 0; this.bank = 0; this.pitch = 0;
    this.orbitA = 0; this.ambT = 240 + Math.random() * 240; this.amb = null; this.sweep = { x: 0, z: 0, t: 0 };
    this.spot = new THREE.Vector3(); this.spotOn = false; this.seen = false;
  }
  get up() { return this.mode === 'police' && !!this.model; }
  load() {
    if (this.loading) return; this.loading = true;
    new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).load('props/aircraft/heli.glb', g => {
      const m = this.model = g.scene; m.visible = false;
      m.traverse(n => { if (n.isMesh) { n.castShadow = false; n.receiveShadow = false; } });
      this.rotor = m.getObjectByName('spin'); this.tailRotor = m.getObjectByName('tail');   // (v1.5.4: the tail rotor turns too)
      const dot = (c, x, y, z, s) => { const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex(), color: c, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false })); sp.position.set(x, y, z); sp.scale.setScalar(s); m.add(sp); return sp; };
      // a red beacon on the tail boom, a white strobe under the belly, the lamp under the nose
      this.lights = { beacon: dot(0xff2a10, -3.2, 2.9, 0, 1.6), strobe: dot(0xffffff, 0.6, 0.35, 0, 2.2), lamp: dot(0xfff2d0, 4.2, 0.9, 0, 1.4) };
      // the searchlight: a beam (an open cone, apex at the lamp, unit height, scaled to reach the ground) and its pool
      const beamMat = new THREE.MeshBasicMaterial({ color: 0xfff1cc, transparent: true, opacity: 0.07, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false });
      const cone = new THREE.ConeGeometry(1, 1, 20, 1, true); cone.translate(0, -0.5, 0); cone.rotateX(-Math.PI / 2);   // (apex at 0, opening along +z)
      this.beam = new THREE.Mesh(cone, beamMat); this.beam.frustumCulled = false; this.beam.visible = false; this.beam.renderOrder = 5;
      const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d'), gr = x.createRadialGradient(64, 64, 0, 64, 64, 64);
      gr.addColorStop(0, 'rgba(255,248,225,1)'); gr.addColorStop(0.55, 'rgba(255,240,205,.55)'); gr.addColorStop(1, 'rgba(255,235,200,0)'); x.fillStyle = gr; x.fillRect(0, 0, 128, 128);
      const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace;
      this.pool = new THREE.Mesh(new THREE.CircleGeometry(1, 24).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: tex, transparent: true, opacity: 0.5, blending: THREE.AdditiveBlending, depthWrite: false, fog: false, polygonOffset: true, polygonOffsetFactor: -4 }));
      this.pool.visible = false; this.pool.renderOrder = 4;
      this.G.scene.add(m, this.beam, this.pool);
    }, undefined, e => { console.warn('Helicopter load failed', e); });
  }
  ground(x, z) { return this.G.tiles?.ground?.(x, z) ?? 0; }
  // (wanted.js) can it see this point from up there?
  sees(x, y, z) {
    if (!this.up || this.G.brothers?.me?.inside) return false;
    const d = Math.hypot(this.p.x - x, this.p.z - z);
    if (d > SEE_R) return false;
    const W = this.G.wanted;
    return !W?.los || W.los(this.p.x, this.p.y - 1, this.p.z, x, y, z);
  }
  update(dt) {
    const G = this.G; if (!dt) return;
    if (this.returnDelay > 0) { this.returnDelay -= dt; return; }
    const W = G.wanted, want = W && W.level >= STARS && !G.racing?.race;
    if (want && this.mode !== 'police') {
      if (!this.model) { this.load(); return; }
      if (this.mode !== 'leave' && this.mode !== 'ambient' || this.dist() > 1200) this.spawnFar(1800);
      this.mode = 'police'; G.hud?.banner?.(`${'★'.repeat(W.level)} Police helicopter on its way`, 'pursuit', 4);
    } else if (!want && this.mode === 'police') { this.mode = 'leave'; this.leaveA = Math.random() * Math.PI * 2; }
    if (this.mode === 'off') {
      if ((this.ambT -= dt) < 15 && !this.model) this.load();
      if (this.ambT <= 0 && this.model && !G.racing?.race) this.launchAmbient();
      if (this.model) this.model.visible = false;
      G.audio?.heli?.(0); return;
    }
    if (!this.model) return;
    if (this.mode === 'police') this.flyPolice(dt, W);
    else if (this.mode === 'leave') this.flyTo(this.p.x + Math.cos(this.leaveA) * 500, this.p.z + Math.sin(this.leaveA) * 500, 160, FAST, dt);
    else if (this.mode === 'ambient') { const A = this.amb; this.flyTo(A.x + A.dx * 9000, A.z + A.dz * 9000, A.y, 62, dt); }
    if ((this.mode === 'leave' || this.mode === 'ambient') && this.dist() > (this.mode === 'leave' ? 2400 : 4200) && this.away()) { this.mode = 'off'; this.ambT = 300 + Math.random() * 300; }
    this.place(dt);
  }
  takeDown(model) {
    if (model !== this.model || !model.visible || this.mode === 'off') return null;
    this.mode = 'off'; this.seen = this.spotOn = false;
    model.visible = this.beam.visible = this.pool.visible = false;
    this.returnDelay = 60; this.ambT = 300;
    this.G.audio?.heli?.(0);
    return this.v.clone();
  }
  away() { const c = this.G.camera.position; return (this.p.x - c.x) * this.v.x + (this.p.z - c.z) * this.v.z > 0; }
  dist() { const c = this.G.camera.position; return Math.hypot(this.p.x - c.x, this.p.z - c.z); }
  spawnFar(r) {
    const G = this.G, f = G.brothers?.me || G.camera.position, a = Math.random() * Math.PI * 2;
    this.p.set(f.x + Math.cos(a) * r, 0, f.z + Math.sin(a) * r); this.p.y = this.ground(this.p.x, this.p.z) + 180;
    this.h = a + Math.PI; this.v.set(Math.cos(this.h) * FAST, 0, Math.sin(this.h) * FAST);
  }
  launchAmbient() {
    const G = this.G, f = G.brothers?.me || G.camera.position, a = Math.random() * Math.PI * 2, off = (Math.random() - 0.5) * 1600;
    const dx = Math.cos(a), dz = Math.sin(a);
    this.amb = { x: f.x - dx * 4000 - dz * off, z: f.z - dz * 4000 + dx * off, y: 250, dx, dz };
    this.p.set(this.amb.x, this.ground(this.amb.x, this.amb.z) + 250, this.amb.z); this.h = a; this.v.set(dx * 62, 0, dz * 62);
    this.mode = 'ambient';
  }
  // police: circle over where you are (seen), or sweep the search circle round where you were last seen
  flyPolice(dt, W) {
    const G = this.G, me = G.brothers.me, car = G.brothers.vehicleOf?.(me);
    const tx0 = car ? car.x : me.x, tz0 = car ? car.z : me.z;
    this.seen = W.phase === 'active';
    let cx, cz;
    if (this.seen) { cx = tx0; cz = tz0; this.spot.set(tx0, (car ? car.y : me.y) + 0.2, tz0); }
    else {
      const S = this.sweep; if ((S.t -= dt) <= 0) { const a = Math.random() * Math.PI * 2, r = Math.random() * W.searchR() * 0.8; S.x = W.last.x + Math.cos(a) * r; S.z = W.last.z + Math.sin(a) * r; S.t = 9; }
      cx = S.x; cz = S.z;
      // the beam roams ahead of it round the circle
      const ga = G.time * 0.6; this.spot.set(this.p.x + Math.cos(ga) * 35, 0, this.p.z + Math.sin(ga) * 35); this.spot.y = this.ground(this.spot.x, this.spot.z) + 0.2;
    }
    const d = Math.hypot(this.p.x - cx, this.p.z - cz);
    if (d > ORBIT_R * 2.2) this.flyTo(cx, cz, ORBIT_H, FAST, dt);
    else {
      // round the circle, the right way about; aim a little ahead on it
      this.orbitA = Math.atan2(this.p.z - cz, this.p.x - cx) + 0.5;
      const sp = this.seen && car ? clamp(Math.abs(car.sp || 0) + SLOW, SLOW, FAST + 10) : SLOW;
      this.flyTo(cx + Math.cos(this.orbitA) * ORBIT_R, cz + Math.sin(this.orbitA) * ORBIT_R, ORBIT_H, sp, dt);
    }
  }
  // steer for (x, z) at `hAbove` over the ground there, at up to `sp`
  flyTo(x, z, hAbove, sp, dt) {
    const dx = x - this.p.x, dz = z - this.p.z, d = Math.hypot(dx, dz) || 1;
    const want = Math.min(sp, d * 0.8 + 6), k = 1 - Math.exp(-dt * 1.1);
    this.v.x += (dx / d * want - this.v.x) * k; this.v.z += (dz / d * want - this.v.z) * k;
    const gy = Math.max(this.ground(this.p.x, this.p.z), this.ground(this.p.x + this.v.x * 3, this.p.z + this.v.z * 3)), ty = Math.max(gy + hAbove, 2);
    this.v.y = clamp((ty - this.p.y) * 0.6, -8, 10);
    this.p.addScaledVector(this.v, dt);
  }
  place(dt) {
    const G = this.G, m = this.model, v = this.v, s = Math.hypot(v.x, v.z);
    if (s > 1) { const h = Math.atan2(v.z, v.x), dh = wrap(h - this.h); this.h += dh * Math.min(1, dt * 1.6); this.bank += (clamp(dh * 1.4, -0.45, 0.45) - this.bank) * Math.min(1, dt * 2); }
    this.pitch += (-clamp(s / 60, 0, 0.22) - this.pitch) * Math.min(1, dt * 1.5);
    m.visible = true; m.position.copy(this.p);
    m.rotation.set(0, 0, 0); m.rotateY(-this.h); m.rotateZ(this.pitch); m.rotateX(this.bank);
    if (this.rotor) this.rotor.rotation.y += dt * 26;
    if (this.tailRotor) this.tailRotor.rotation.z += dt * 120;
    const n = G.U?.night?.value ?? 0, t = G.time || 0, L = this.lights;
    L.beacon.material.opacity = (t % 1.1) < 0.5 ? 0.35 + n * 0.65 : 0;
    L.strobe.material.opacity = (t % 1.4) < 0.06 ? 1 : 0;
    // the searchlight, at night, on police work
    const on = this.mode === 'police' && n > 0.35 && this.dist() < 1500;
    this.beam.visible = this.pool.visible = on; L.lamp.material.opacity = on ? 1 : 0;
    if (on) {
      const lamp = L.lamp.getWorldPosition(this._lp || (this._lp = new THREE.Vector3()));
      const S = this.spot, len = lamp.distanceTo(S), r = 6.5;
      this.beam.position.copy(lamp); this.beam.lookAt(S); this.beam.scale.set(r, r, len);
      this.beam.material.opacity = 0.03 + 0.03 * n;
      this.pool.position.copy(S); this.pool.scale.setScalar(r * 1.25); this.pool.material.opacity = 0.35 + 0.3 * n;
    }
    const c = G.camera.position, d = Math.hypot(this.p.x - c.x, this.p.y - c.y, this.p.z - c.z);
    G.audio?.heli?.(clamp((1600 - d) / 1450, 0, 1));
  }
}
