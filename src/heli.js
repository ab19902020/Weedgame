// (v1.5.3) The helicopters (the owner's Meshy yellow rescue helicopter, tools/vehicles/aircraft_blender.py, rotor split
// off so it turns). (v1.6.8) Two of them now, each with its own job, both up at once if it comes to it:
//  · police air support: (v1.5.4: only at five stars) it comes in from a few kilometres off and circles over you at 80-odd metres,
//    nose tipped down, banked into the turn. It sees you from up there (a clear line, within ~90 m across the ground)
//    as well as any car crew does (wanted.js asks it), so it keeps the chase on you; out of sight, it sweeps round the
//    search circle. At night its searchlight (a beam and a pool of light, faked: no real light, so no cost on a phone)
//    is on you, or sweeping. When the stars go it peels away and leaves.
//    (v1.6.8) It's in police colours: near-black navy, Battenburg checks, POLICE on the boom and the belly (heliLivery.js).
//  · the air ambulance (the yellow one, as it came): only called out to a scene with more than one dead (police.js puts
//    everyone hurt at a scene on one incident). It comes in high, finds open ground near them (no building, no trees,
//    no water, not the road if there's grass, nothing parked, near level), comes down on it with its landing light on at
//    night, sits there with the rotor turning while the crew work, then lifts and goes.
// Its sound is a beating chop (the blades going past at ~17 a second) over the turbine's whine (audio.js heli()).
import * as THREE from 'three/webgpu';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
import { glowTex } from './flyovers.js';
import { liveryHeli } from './heliLivery.js';
import { float, vec3, abs, dot, normalize, length, smoothstep, positionGeometry, positionWorld, normalWorld, cameraPosition, uniform } from 'three/tsl';
import { U } from './env.js';
// (v1.7.11) which of the two helicopters has the searchlight uniforms (env.js hs*): only one lights at a time
let spotOwner = null;
const SPOT_R = 5.5;                 // the searchlight's pool on the ground (m, radius)

const STARS = 5;                    // police air support from this many stars (v1.5.4: only at five)
const ORBIT_R = 70, ORBIT_H = 85;   // its circle over you (m), and its height above the ground
const SEE_R = 90;                   // how far across the ground it sees you from up there (m)
const FAST = 48, SLOW = 20;         // flying in, and circling (m/s)
const AMB_DEAD = 2;                 // the air ambulance: a scene with this many dead
const AMB_STAY = 55;                // on the ground this long (s)
// (v1.7.5) shot at: what it takes to bring one down (about twenty rounds of a rifle, thirty of a pistol), smoke off
// the engine from half that; after it's down, how long before another comes (s), and how long the air ambulance
// keeps away from where one went down (s, m)
const HP = 800, DOWN_BACK = { police: 120, ambulance: 420 }, AMB_SHUN = 900, AMB_SHUN_R = 320;
const clamp = (x, a, b) => x < a ? a : x > b ? b : x;
// the airframe, loaded once and cloned for each
let frame = null;
const airframe = () => frame ||= new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).loadAsync('props/aircraft/heli.glb').then(g => g.scene);
const wrap = a => Math.atan2(Math.sin(a), Math.cos(a));

export class Heli {
  // role: 'police' (G.heli) or 'ambulance' (G.airAmb)
  constructor(G, role = 'police') {
    this.G = G; this.role = role; this.model = null; this.loading = false;
    this.mode = 'off';              // police: off | police (in, circling) | leave · ambulance: off | inbound | approach | descend | landed | lift | leave
    this.p = new THREE.Vector3(); this.v = new THREE.Vector3(); this.h = 0; this.bank = 0; this.pitch = 0; this.vol = 0; this.spin = 26;
    this.orbitA = 0; this.sweep = { x: 0, z: 0, t: 0 };
    this.spot = new THREE.Vector3(); this.spotOn = false; this.seen = false;
    this.pad = null; this.job = null; this.scanT = 2; this.served = new WeakSet();
    this.hp = HP; this.smokeT = 0; this.downAt = null;
  }
  get up() { return this.role === 'police' && this.mode === 'police' && !!this.model; }
  load() {
    if (this.loading) return; this.loading = true;
    airframe().then(src => {
      const m = this.model = src.clone(true); m.visible = false;
      m.traverse(n => { if (n.isMesh) { n.castShadow = false; n.receiveShadow = false; } });
      if (this.role === 'police') liveryHeli(m);
      this.rotor = m.getObjectByName('spin'); this.tailRotor = m.getObjectByName('tail');   // (v1.5.4: the tail rotor turns too)
      // (v1.7.14: was `dot`, which hid TSL's dot() from the searchlight beam below: it got a sprite, not a dot product)
      const glow = (c, x, y, z, s) => { const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex(), color: c, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false })); sp.position.set(x, y, z); sp.scale.setScalar(s); m.add(sp); return sp; };
      // a red beacon on the tail boom, a white strobe under the belly, the lamp under the nose
      this.lights = { beacon: glow(0xff2a10, -3.2, 2.9, 0, 1.6), strobe: glow(0xffffff, 0.6, 0.35, 0, 2.2), lamp: glow(0xfff2d0, 4.2, 0.9, 0, 1.4) };
      // the searchlight (police) or landing light (the air ambulance coming down): a beam (an open cone, apex at the
      // lamp, unit height, scaled to reach the ground) and its pool
      // (v1.7.11) a shaft of light rather than a solid cone: brightest along its middle and fading to nothing at its
      // edges (as a lit haze looks), strongest by the lamp and thinning as it spreads towards the ground, and gone
      // within twenty-odd metres of the camera, so standing in it you see it going up to the helicopter instead of the
      // whole screen washed over
      const beamMat = new THREE.MeshBasicNodeMaterial({ transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false });
      this.beamK = uniform(0);
      {
        const z = positionGeometry.z, V = cameraPosition.sub(positionWorld), dist = length(V);
        const face = abs(dot(normalize(normalWorld), V.div(dist)));
        const along = float(1).sub(z.mul(0.75)).mul(smoothstep(1.0, 0.82, z)).mul(smoothstep(0.0, 0.05, z));
        beamMat.colorNode = vec3(1.0, 0.95, 0.84);
        beamMat.opacityNode = face.mul(face).mul(along).mul(smoothstep(8.0, 28.0, dist)).mul(this.beamK);
      }
      const cone = new THREE.ConeGeometry(1, 1, 20, 1, true); cone.translate(0, -0.5, 0); cone.rotateX(-Math.PI / 2);   // (apex at 0, opening along +z)
      this.beam = new THREE.Mesh(cone, beamMat); this.beam.frustumCulled = false; this.beam.visible = false; this.beam.renderOrder = 5;
      const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d'), gr = x.createRadialGradient(64, 64, 0, 64, 64, 64);
      gr.addColorStop(0, 'rgba(255,248,225,1)'); gr.addColorStop(0.55, 'rgba(255,240,205,.55)'); gr.addColorStop(1, 'rgba(255,235,200,0)'); x.fillStyle = gr; x.fillRect(0, 0, 128, 128);
      const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace;
      this.pool = new THREE.Mesh(new THREE.CircleGeometry(1, 24).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: tex, transparent: true, opacity: 0.5, blending: THREE.AdditiveBlending, depthWrite: false, fog: false, polygonOffset: true, polygonOffsetFactor: -4 }));
      this.pool.visible = false; this.pool.renderOrder = 4;
      this.G.scene.add(m, this.beam, this.pool);
    }).catch(e => { console.warn('Helicopter load failed', e); });
  }
  ground(x, z) { return this.G.tiles?.ground?.(x, z) ?? 0; }
  // (v1.7.11) its searchlight's light off the world (if it's the one lighting it)
  lightOff() { this.spotK = 0; if (this.beam) this.beam.visible = false; if (spotOwner === this) { spotOwner = null; U.hsP.value.w = 0; } }
  // (wanted.js) can it see this point from up there?
  sees(x, y, z) {
    if (!this.up || this.G.brothers?.me?.inside) return false;
    const d = Math.hypot(this.p.x - x, this.p.z - z);
    if (d > SEE_R) return false;
    const W = this.G.wanted;
    return !W?.los || W.los(this.p.x, this.p.y - 1, this.p.z, x, y, z);
  }
  update(dt) {
    if (!dt) return;
    if (this.returnDelay > 0) { this.returnDelay -= dt; this.vol = 0; return; }
    if (this.role === 'ambulance') return this.updateAmbulance(dt);
    const G = this.G, W = G.wanted, want = W && W.level >= STARS && !G.racing?.race;
    if (want && this.mode !== 'police') {
      if (!this.model) { this.load(); return; }
      if (this.mode !== 'leave' || this.dist() > 1200) this.spawnFar(1800);
      this.mode = 'police'; G.hud?.banner?.(`${'★'.repeat(W.level)} Police helicopter on its way`, 'pursuit', 4);
    } else if (!want && this.mode === 'police') { this.mode = 'leave'; this.leaveA = Math.random() * Math.PI * 2; }
    if (this.mode === 'off') { if (this.model) this.model.visible = false; this.vol = 0; this.lightOff(); return; }
    if (!this.model) return;
    if (this.mode === 'police') this.flyPolice(dt, W);
    else if (this.mode === 'leave') this.flyTo(this.p.x + Math.cos(this.leaveA) * 500, this.p.z + Math.sin(this.leaveA) * 500, 160, FAST, dt);
    if (this.mode === 'leave' && this.dist() > 2400 && this.away()) this.mode = 'off';
    this.place(dt);
  }
  // ---------------------------------------------------------------- the air ambulance
  // a scene with more than one dead that it hasn't been to: police.js's incidents, everyone hurt there on one
  scene() {
    const L = this.G.police?.incidents; if (!L) return null;
    let best = null, bd = 1e9; const f = this.G.focus || this.G.camera.position;
    for (const inc of L) {
      if (this.served.has(inc) || inc.status === 'cleared' || !inc.injury || (inc.t || 0) > 400) continue;
      // (v1.7.5) not where one of them was shot down: its own wreck, and the scene it was going to
      const D = this.downAt; if (D && this.G.time - D.t < AMB_SHUN && Math.hypot(inc.x - D.x, inc.z - D.z) < AMB_SHUN_R) continue;
      const dead = (inc.patients || []).filter(p => p.dead).length;
      if (dead < AMB_DEAD) continue;
      const d = Math.hypot(inc.x - f.x, inc.z - f.z); if (d < bd) { bd = d; best = inc; }
    }
    return best;
  }
  // open ground to put down on near (x, z): clear of buildings, trees, water and anything parked, near level, grass
  // before tarmac; the nearest good one. null if there's nowhere
  landing(x, z) {
    const G = this.G, T = G.tiles; if (!T?.ground) return null;
    const clear = (px, pz) => {
      const lc = T.landcover?.(px, pz) ?? 0;
      if (lc === 4 || lc === 5 || lc >= 18) return -1;   // water, woods, the shore
      for (let a = 0; a < 8; a++) { const ax = px + Math.cos(a * 0.785) * 9, az = pz + Math.sin(a * 0.785) * 9; if (T.buildingAt?.(ax, az)) return -1; const l2 = T.landcover?.(ax, az) ?? 0; if (l2 === 4) return -1; }
      if (T.buildingAt?.(px, pz)) return -1;
      const y = T.ground(px, pz), ys = [T.ground(px + 6, pz), T.ground(px - 6, pz), T.ground(px, pz + 6), T.ground(px, pz - 6)];
      if (ys.some(v => v == null || Math.abs(v - y) > 1.1)) return -1;
      const t = T.tileAt?.(px, pz);
      if (t?.trees) for (const tr of t.trees) if (Math.abs(tr[0] - px) < 11 && Math.abs(tr[1] - pz) < 11) return -1;
      for (const o of G.traffic?.list || []) if (Math.abs(o.x - px) < 10 && Math.abs(o.z - pz) < 10) return -1;
      if (G.estate?.covers?.(px, pz)) return -1;
      return lc === 1 || lc === 2 || lc === 12 ? 40 : 0;   // (a road or a car park will do, but grass is better)
    };
    let best = null, bs = 1e9;
    for (let r = 16; r <= 130; r += 9) {
      for (let k = 0, n = Math.max(8, Math.round(r / 5)); k < n; k++) {
        const a = k / n * Math.PI * 2 + r * 0.37, px = x + Math.cos(a) * r, pz = z + Math.sin(a) * r;
        const pen = clear(px, pz); if (pen < 0) continue;
        const sc = r + pen; if (sc < bs) { bs = sc; best = { x: px, z: pz }; }
      }
      if (best && bs < r + 9) break;
    }
    if (best) best.y = T.ground(best.x, best.z);
    return best;
  }
  // call it to (x, z) (a scene, or the dev menu's): false if there's nowhere near to land or it's busy
  callOut(x, z, inc = null, label = '') {
    if (this.mode !== 'off' && this.mode !== 'leave') return false;
    const pad = this.landing(x, z); if (!pad) return false;
    if (inc) this.served.add(inc);
    this.job = { inc, x, z, label }; this.pad = pad; this.t = 0;
    if (!this.model) { this.load(); this.mode = 'wait'; return true; }
    this.launch();
    return true;
  }
  launch() {
    if (this.mode !== 'leave' || this.dist() > 1500) {
      const a = Math.random() * Math.PI * 2, P = this.pad;
      this.p.set(P.x + Math.cos(a) * 2200, 0, P.z + Math.sin(a) * 2200); this.p.y = this.ground(this.p.x, this.p.z) + 200;
      this.h = a + Math.PI; this.v.set(Math.cos(this.h) * FAST, 0, Math.sin(this.h) * FAST);
      this.hp = HP;
    }
    this.mode = 'inbound';
    const G = this.G, f = G.brothers?.me, J = this.job;
    if (f && Math.hypot(J.x - f.x, J.z - f.z) < 2500) G.hud?.toast?.(`Air ambulance on its way${J.label ? ' · ' + J.label : ''}`, 3);
  }
  updateAmbulance(dt) {
    const G = this.G;
    if ((this.scanT -= dt) <= 0) {
      this.scanT = 2;
      if ((this.mode === 'off' || this.mode === 'leave') && !G.racing?.race) { const inc = this.scene(); if (inc && !this.callOut(inc.x, inc.z, inc, inc.label)) this.served.add(inc); }
    }
    if (this.mode === 'wait') { if (this.model) this.launch(); else return; }
    if (this.mode === 'off') { if (this.model) this.model.visible = false; this.vol = 0; return; }
    if (!this.model) return;
    const P = this.pad, d = P ? Math.hypot(P.x - this.p.x, P.z - this.p.z) : 0;
    this.spin += ((this.mode === 'landed' ? 17 : 26) - this.spin) * Math.min(1, dt * 0.5);
    switch (this.mode) {
      case 'inbound': this.flyTo(P.x, P.z, 140, 58, dt); if (d < 260) this.mode = 'approach'; break;
      case 'approach': {
        // in and down along the glide: lower the nearer it gets, slowing to a hover over the spot
        this.flyTo(P.x, P.z, Math.max(9, d * 0.42), clamp(d * 0.22 + 2, 3, 40), dt);
        if (d < 3.5 && Math.hypot(this.v.x, this.v.z) < 3.5) this.mode = 'descend';
        break;
      }
      case 'descend': {
        const k = 1 - Math.exp(-dt * 1.5);
        this.v.x += ((P.x - this.p.x) * 0.8 - this.v.x) * k; this.v.z += ((P.z - this.p.z) * 0.8 - this.v.z) * k;
        const above = this.p.y - P.y; this.v.y = -clamp(above * 0.45, 0.6, 5);
        this.p.addScaledVector(this.v, dt);
        if (this.p.y <= P.y + 0.02) { this.p.set(P.x, P.y, P.z); this.v.set(0, 0, 0); this.mode = 'landed'; this.t = 0; }
        break;
      }
      case 'landed': this.p.y = P.y; this.v.set(0, 0, 0); if ((this.t += dt) > AMB_STAY) this.mode = 'lift'; break;
      case 'lift': {
        this.v.x *= 0.95; this.v.z *= 0.95; this.v.y = Math.min(this.v.y + dt * 3, 6); this.p.addScaledVector(this.v, dt);
        if (this.p.y - P.y > 45) { this.mode = 'leave'; this.leaveA = Math.random() * Math.PI * 2; }
        break;
      }
      case 'leave': this.flyTo(this.p.x + Math.cos(this.leaveA) * 500, this.p.z + Math.sin(this.leaveA) * 500, 220, 62, dt); if (this.dist() > 2600 && this.away()) { this.mode = 'off'; this.pad = null; } break;
    }
    this.place(dt);
  }
  // (v1.7.5) a round into it from the ground (combat.js impact): true once it's had enough and is going down
  hurt(model, dmg) {
    if (model !== this.model || !model.visible || this.mode === 'off' || this.mode === 'wait') return false;
    this.hp -= dmg;
    return this.hp <= 0;
  }
  // shot down (a rocket, or enough rounds): combat.js drops a wreck in its place (aircraftCrash.js), on fire all the
  // way down and burning where it lands. (v1.7.5) The crew go down with it: nobody gets out and nobody's helped; its
  // job's over (the air ambulance never lands at the scene it was flying to, or comes to its own wreck), and the next
  // one's a good while coming
  takeDown(model) {
    if (model !== this.model || !model.visible || this.mode === 'off') return null;
    const G = this.G, police = this.role === 'police';
    this.downAt = { x: this.p.x, z: this.p.z, t: G.time || 0 };
    if (this.job?.inc) this.served.add(this.job.inc);
    this.job = null;
    this.mode = 'off'; this.seen = this.spotOn = false; this.pad = null;
    model.visible = this.beam.visible = this.pool.visible = false; this.lightOff();
    this.returnDelay = DOWN_BACK[this.role] ?? 60; this.vol = 0; this.hp = HP;
    G.hud?.banner?.(police ? 'Police helicopter down' : 'Air ambulance down', 'pursuit', 3);
    // (its crew killed: rung in like any killing anyone saw)
    G.wanted?.crime?.(this.p.x, this.p.z, police ? 5 : 4, police ? 'police helicopter shot down' : 'air ambulance shot down', 260, 3, 'kill');
    return this.v.clone();
  }
  away() { const c = this.G.camera.position; return (this.p.x - c.x) * this.v.x + (this.p.z - c.z) * this.v.z > 0; }
  dist() { const c = this.G.camera.position; return Math.hypot(this.p.x - c.x, this.p.z - c.z); }
  spawnFar(r) {
    const G = this.G, f = G.brothers?.me || G.camera.position, a = Math.random() * Math.PI * 2;
    this.p.set(f.x + Math.cos(a) * r, 0, f.z + Math.sin(a) * r); this.p.y = this.ground(this.p.x, this.p.z) + 180;
    this.h = a + Math.PI; this.v.set(Math.cos(this.h) * FAST, 0, Math.sin(this.h) * FAST);
    this.hp = HP;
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
    if (s > 1 && this.mode !== 'descend' && this.mode !== 'lift') { const h = Math.atan2(v.z, v.x), dh = wrap(h - this.h); this.h += dh * Math.min(1, dt * 1.6); this.bank += (clamp(dh * 1.4, -0.45, 0.45) - this.bank) * Math.min(1, dt * 2); }
    else this.bank += (0 - this.bank) * Math.min(1, dt * 2);
    this.pitch += (-clamp(s / 60, 0, 0.22) - this.pitch) * Math.min(1, dt * 1.5);
    m.visible = true; m.position.copy(this.p);
    // (v1.7.11) full size: the loading screen draws it once at a twentieth of its size to build its shaders (app.js), and
    // when loading finished first it was left like that, a toy-sized helicopter with a searchlight hanging off nothing
    if (m.scale.x !== 1) m.scale.setScalar(1);
    m.rotation.set(0, 0, 0); m.rotateY(-this.h); m.rotateZ(this.pitch); m.rotateX(this.bank);
    if (this.rotor) this.rotor.rotation.y += dt * this.spin;
    if (this.tailRotor) this.tailRotor.rotation.z += dt * this.spin * 4.6;
    const n = G.U?.night?.value ?? 0, t = G.time || 0, L = this.lights;
    L.beacon.material.opacity = (t % 1.1) < 0.5 ? 0.35 + n * 0.65 : 0;
    L.strobe.material.opacity = (t % 1.4) < 0.06 ? 1 : 0;
    // the searchlight, at night, on police work; the air ambulance's landing light on the way down
    const landing = this.mode === 'approach' && Math.hypot(this.pad.x - this.p.x, this.pad.z - this.p.z) < 140 || this.mode === 'descend';
    if (landing) this.spot.set(this.pad.x, this.pad.y + 0.2, this.pad.z);
    const on = (this.mode === 'police' || landing) && n > 0.35 && this.dist() < 1500;
    // (v1.7.11) it comes on and goes off over a moment, as a lamp warms; the pool is real light on whatever it falls on
    // (env.js hs*, materials.js lightPool), not a disc laid flat that floated over roofs and walls
    this.spotK = Math.max(0, Math.min(1, (this.spotK || 0) + (on ? dt * 2.5 : -dt * 4)));
    const k = this.spotK * Math.min(1, (n - 0.35) / 0.25);
    this.beam.visible = k > 0.01; this.pool.visible = false; L.lamp.material.opacity = k;
    if (k > 0.01) {
      const lamp = L.lamp.getWorldPosition(this._lp || (this._lp = new THREE.Vector3()));
      const S = this.spot, len = Math.max(1, lamp.distanceTo(S)), r = SPOT_R;
      this.beam.position.copy(lamp); this.beam.lookAt(S); this.beam.scale.set(r, r, len);
      this.beamK.value = 0.16 * k;
      const ix = (S.x - lamp.x) / len, iy = (S.y - lamp.y) / len, iz = (S.z - lamp.z) / len;
      spotOwner = this;
      U.hsP.value.set(lamp.x, lamp.y, lamp.z, k); U.hsD.value.set(ix, iy, iz, len / Math.hypot(len, r)); U.hsC.value.set(2.5, 2.4, 2.1, 0);
    } else this.lightOff();
    // (v1.7.5) hit hard enough: smoke off the engine (on top, behind the rotor), thicker and darker the worse it is
    if (this.hp < HP * 0.55 && (this.smokeT -= dt) <= 0) {
      const k = 1 - Math.max(0, this.hp) / (HP * 0.55); this.smokeT = 0.16 - k * 0.1;
      const hx = Math.cos(this.h), hz = Math.sin(this.h);
      G.fireFx?.puff?.(this.p.x - hx * 1.2, this.p.y + 2.3, this.p.z - hz * 1.2, -v.x * 0.15, 1.2, -v.z * 0.15, 2.6 + k * 2, 0.8, 3.2 + k * 2.5, 0.25 - k * 0.2, k * 0.3);
    }
    const c = G.camera.position, d = Math.hypot(this.p.x - c.x, this.p.y - c.y, this.p.z - c.z);
    this.vol = clamp((1600 - d) / 1450, 0, 1) * (this.mode === 'landed' ? 0.8 : 1);   // (app.js plays the louder of the two)
  }
}
