// (v1.4.9) A boat you can take out (v1.5.4: two hulls, HULLS below): the 7.6 m centre-console sports boat (tools/boats/boats_blender.py, modelled in
// Blender: www/props/boats/speedboat.glb), moored off the sandy beaches. Wade out to it and Use: you're at the
// helm, stood at the leaning post behind the console. The pedals are the twin outboards' throttles (the brake
// pedal, held at a standstill, goes astern), the wheel steers them.
//
// How it handles: a planing hull. From rest it ploughs, bow up and slow, the stern squatting, until it climbs over
// its bow wave (about 6-9 m/s) and gets up on the plane, levels off and runs on to some 46 knots flat out. The
// outboards steer by turning their thrust, so it turns sharpest with the power on; it banks into a turn and slides
// out of a hard one at speed. It rides the same swell the sea's shader draws (seaHeight below is island.js's waveY
// on the CPU), pitching and rolling over it, and off a crest at speed it leaves the water and slams back down.
// The shallows stop it: run it up the beach and it grounds (reverse off). It leaves a wake (white water churned
// up behind the props, the two arms of the V spreading out behind it), throws spray off the bow, and the engines
// note rises and falls with the throttle (audio.js boatEngine).
import * as THREE from 'three/webgpu';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
import { U } from './env.js';
import { COASTAL_BEACHES } from './island.js';
import { WAKE, WAKE_CELL, WAKE_SIZE, wakeSplat } from './wakeMap.js';
import { seaHeight } from './seaSwell.js';

const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
const lerpA = (a, b, k) => { let d = b - a; while (d > Math.PI) d -= 2 * Math.PI; while (d < -Math.PI) d += 2 * Math.PI; return a + d * k; };
// the hull (speedboat.glb, in its own metres: the bow along +X, the water line at 0)
export const BOAT = {
  file: 'props/boats/speedboat.glb', stern: -3.6, bow: 4.0, beam: 2.5, draft: 0.42,
  helm: { x: -0.98, y: 0.62 - 0.34 },   // where Cal stands, leant on the post: on the sole (0.62 over the keel; the water line's 0.34)
  thrust: 9.6,          // m/s² flat out (two 300 hp outboards on 2.4 t)
  drag: 0.0162,         // the planing hull's drag (s²/m): 9.6 m/s² of thrust against it settles at ~24 m/s
  hump: 2.4,            // the extra drag of climbing over the bow wave, peaking at HUMP_U
  astern: 0.35,         // astern is gentler
  name: 'boat', keel: 0, kind: 'speedboat',
};
// (v1.5.4) the Leonida Nexus: an 8.4 m black bowrider with twin outboards (the owner's Meshy model, tools/vehicles/
// meshy_extras_blender.py: www/props/boats/leonida.glb, its keel at 0). Heavier and a touch quicker flat out; you stand
// at the helm on the port side, between the two rows of bucket seats
export const LEONIDA = {
  file: 'props/boats/leonida.glb', stern: -4.1, bow: 4.2, beam: 2.9, draft: 0.4,
  keel: 0.16,           // the water line over its keel (the model's drawn this much lower; its sole's 0.24 over the keel)
  helm: { x: -1.0, y: 0.26 - 0.16, z: -0.5 },
  thrust: 10.4, drag: 0.0166, hump: 2.7, astern: 0.32,
  name: 'Leonida', kind: 'leonida',
};
// (v1.5.5) and the Azure Odyssey you can take out: the same 18 m flybridge yacht that lies at anchor off the resorts
// (yachts.js), moored off three of the resort beaches. You're up on the flybridge at its helm under the hardtop; twin
// diesels push 40 t to some 35 knots, it turns wide and slow, and it rides through the swell the small boats pitch in
export const YACHT_HULL = {
  file: 'props/boats/azure_yacht.glb', stern: -9, bow: 9, beam: 4.9, draft: 1.1,
  keel: 1.05,           // (yachts.js YACHT.keel: the water line over its keel)
  helm: { x: -1.7, y: 4.1 - 1.05, z: -0.6 },   // on the flybridge under the hardtop (its sole 4.1 over the keel), the wheel to port
  thrust: 3.4, drag: 0.0105, hump: 0.9, astern: 0.3,
  turn: 0.45, span: 7, cam: 1.9,   // (a slower turn; the swell sampled along its length; the camera further back)
  name: 'Azure Odyssey', kind: 'yacht',
};
// (v1.6.8) a jet ski: the user's Meshy model (tools/props/meshy_orient_blender.py: www/props/boats/jetski.glb, 3.3 m,
// its bow along +X, keel at 0), moored off every sandy beach in the shallows. You sit astride it, hands on the bars:
// quick off the mark, light, and it turns on the spot
export const JETSKI = {
  file: 'props/boats/jetski.glb', stern: -1.65, bow: 1.65, beam: 1.24, draft: 0.25,
  keel: 0.25,           // the water line over its keel
  helm: { x: -0.45, y: 0.1 },   // astride the seat (its top 0.84 over the keel), feet in the footwells
  thrust: 11.5, drag: 0.0128, hump: 1.1, astern: 0.25,
  turn: 1.7, span: 1.4, cam: 0.72,
  name: 'jet ski', kind: 'jetski',
};
export const HULLS = { speedboat: BOAT, leonida: LEONIDA, yacht: YACHT_HULL, jetski: JETSKI };
const HUMP_U = 6.5;
const _qw = new THREE.Quaternion(), _X = new THREE.Vector3(1, 0, 0);
// the beaches with a boat moored off them (the sandy ones)
export const MOORINGS = ['beach-palmpoint', 'beach-sonning', 'beach-coral', 'beach-sunset', 'beach-twyford', 'beach-shurlock', 'beach-arborfield'];
// (v1.7.4) and on the Thames, moored a few metres off the bank, bow along the river: a jet ski and a sports boat at
// each of these (from tools/test/riverAudit.mjs: the river's deep enough under them all the way from Tilehurst past
// Reading to the Sonning reach, so you can run the whole of it)
export const RIVER_MOORINGS = [
  { id: 'thames-tilehurst', x: -9672, z: -3980, h: 2.396 },
  { id: 'thames-caversham', x: -7776, z: -3560, h: 0.887 },
  { id: 'thames-reading-bridge', x: -7388, z: -3292, h: 1.138 },
  { id: 'thames-valley-park', x: -5592, z: -2976, h: 2.745 },
  { id: 'thames-sonning-reach', x: -3548, z: -4836, h: -2.461 },
];
// (v1.5.4) and a Leonida moored beside it off these (the resort beaches)
export const LEONIDA_AT = ['beach-palmpoint', 'beach-sonning', 'beach-coral', 'beach-sunset'];
// (v1.5.5) and an Azure Odyssey further out off these (it wants deeper water)
export const YACHT_AT = ['beach-palmpoint', 'beach-coral', 'beach-sunset'];

// the open sea's swell at (x, z) (island.js IslandOcean waveY, the same three trains), damped in the shallows as the
// shader damps it; depth null: deep water
export { seaHeight };   // (v1.6.2: seaSwell.js, shared with the swimmer)

// ---------------------------------------------------------------- the wake: the boat's track, painted into the sea
const WN = 96;   // points along it (one every 0.12 s: some 11 s of it)
class Wake {
  constructor(G) { this.G = G; this.pts = []; this.acc = 0; this.clean = true; }
  // a point dropped behind the transom: where, the way the boat was going, how fast
  add(x, z, dx, dz, u) { this.pts.unshift({ x, z, dx, dz, u, t: 0 }); if (this.pts.length > WN) this.pts.pop(); }
  update(dt, b) {
    const P = this.pts;
    for (const q of P) q.t += dt;
    while (P.length && P[P.length - 1].t > 11.5) P.pop();
    if (b) {
      this.acc += dt;
      const u = Math.hypot(b.vx, b.vz);
      if (this.acc > 0.12 && u > 1.2) {
        this.acc = 0; const c = Math.cos(b.h), s = Math.sin(b.h);
        this.add(b.x + c * ((b.def || BOAT).stern - 0.3), b.z + s * ((b.def || BOAT).stern - 0.3), c, s, u);
      }
    }
    const bu = b ? Math.hypot(b.vx, b.vz) : 0;
    if (!P.length && !(bu > 0.4)) { if (!this.clean) { WAKE.data.fill(0); WAKE.tex.needsUpdate = true; this.clean = true; } return; }
    // the square follows the boat (in whole cells, so the foam doesn't swim)
    const fx = b ? b.x : P[0].x, fz = b ? b.z : P[0].z, o = WAKE.origin.value;
    o.set(Math.round(fx / WAKE_CELL) * WAKE_CELL - WAKE_SIZE / 2, Math.round(fz / WAKE_CELL) * WAKE_CELL - WAKE_SIZE / 2);
    WAKE.data.fill(0);
    // each point: the props' wash down the middle (widening, fading in a few seconds), and the V's arms either side,
    // spreading at about a third of the boat's speed (the Kelvin angle, 19.5°) and fading slower; filled in between
    // the points so the lines run on
    for (let i = 0; i < P.length; i++) {
      const q = P[i], nq = P[i + 1] || q, steps = Math.max(1, Math.ceil(Math.hypot(nq.x - q.x, nq.z - q.z) / 1.5));
      for (let k = 0; k < steps; k++) {
        const f = k / steps, x = q.x + (nq.x - q.x) * f, z = q.z + (nq.z - q.z) * f, age = q.t + (nq.t - q.t) * f;
        const wash = (1 - Math.min(1, Math.max(0, (age - 0.4) / 4.2))) * Math.min(1, q.u / 4);
        if (wash > 0.02) wakeSplat(x, z, 1.15 + age * 0.3, wash);
        const arm = (1 - Math.min(1, Math.max(0, (age - 2.5) / 7.5))) * Math.min(1, (q.u - 2) / 7);
        if (arm > 0.02) {
          const w = 1.3 + Math.min(32, age * q.u * 0.36), px = -q.dz, pz = q.dx;
          wakeSplat(x + px * w, z + pz * w, 1.3, arm * 0.8); wakeSplat(x - px * w, z - pz * w, 1.3, arm * 0.8);
        }
      }
    }
    // (v1.6.1) the hull pushing the water aside: white water along its sides from the bow, more the faster it goes
    if (b && bu > 0.4) {
      const D = b.def || BOAT, c = Math.cos(b.h), s = Math.sin(b.h), k = Math.min(1, bu / 9), half = D.beam / 2 + 0.25;
      for (let a = D.bow - 0.6; a > D.stern; a -= 1.1) {
        const f = (a - D.stern) / (D.bow - D.stern), w = 0.55 * k * (0.35 + 0.65 * f), r = 0.9 + k * 0.9;
        for (const side of [-1, 1]) wakeSplat(b.x + c * a - s * side * half, b.z + s * a + c * side * half, r, w);
      }
      wakeSplat(b.x + c * D.bow, b.z + s * D.bow, 1 + k, 0.6 * k);
    }
    WAKE.tex.needsUpdate = true; this.clean = false;
  }
}

// ---------------------------------------------------------------- the boats
export class Boat {
  constructor(G) {
    this.G = G; this.boats = []; this.placed = new Set(); this.tries = {}; this.src = {}; this.loading = {}; this.cur = null; this.t = 0;
    this.wake = new Wake(G); this.wakeMap = WAKE;
    this._ctl = { gas: 0, brake: 0, steer: 0 };
  }
  get driving() { return !!this.cur; }
  load(def = BOAT) {
    const f = def.file;
    if (this.src[f] || this.loading[f]) return this.src[f] || null;
    this.loading[f] = true;
    new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).load(f, g => {
      g.scene.traverse(n => {
        if (n.isMesh) { n.castShadow = true; n.receiveShadow = true; if (n.material?.transparent) { n.castShadow = false; n.material.side = THREE.DoubleSide; } }
      });
      this.src[f] = g.scene;
    }, undefined, e => { console.warn('boat', f, e); });
    return null;
  }
  // a boat moored off each sandy beach (once the coast round it has loaded): the way out to sea, then out until the
  // water's 2.8 m deep (out past where the waves stand up and break: you swim the last of the way out to it)
  placeBoats() {
    const G = this.G, T = G.tiles, sea = G.island?.seaY ?? 12, cam = G.camera.position;
    for (const id of MOORINGS) {
      if (this.placed.has(id)) continue;
      const b = COASTAL_BEACHES.find(c => c.id === id); if (!b || Math.hypot(b.x - cam.x, b.z - cam.z) > 700) continue;
      let best = null;
      for (let k = 0; k < 16; k++) {
        const a = k / 16 * Math.PI * 2, dx = Math.cos(a), dz = Math.sin(a);
        for (let s = 0; s < 400; s += 4) { const g = T.terrain(b.x + dx * s, b.z + dz * s); if (g == null) break; if (g < sea - 0.3) { if (!best || s < best.s) best = { s, dx, dz }; break; } }
      }
      if (!best) continue;
      // out past the break (2.8 m of water), or, if the coast that far out hasn't loaded after some seconds of
      // trying, where it's 1.1 m deep
      let at = null, shallow = null, unknown = false;
      for (let s = 0; s < 500; s += 1) {
        const x = b.x + best.dx * s, z = b.z + best.dz * s, g = T.terrain(x, z); if (g == null) { unknown = true; break; }
        if (!shallow && sea - g > 1.1) shallow = { x, z };
        if (sea - g > 2.8) { at = { x, z }; break; }
      }
      const tries = this.tries[id] = (this.tries[id] || 0) + 1;
      if (!at && unknown && tries < 600) continue;
      at = at || shallow;
      this.placed.add(id);
      if (!at) continue;
      // bow out to sea (open the throttle and you're away from the beach), a little way along from the beach's centre
      // (out of the surf spot's way)
      const h = Math.atan2(best.dz, best.dx);
      const x = at.x - best.dz * 14, z = at.z + best.dx * 14;
      this.boats.push({ id: 'boat-' + id, def: BOAT, x, z, h, vx: 0, vz: 0, r: 0, y: sea, vy: 0, pitch: 0, roll: 0, trim: 0, home: { x, z, h }, obj: null, wheel: null, props: [], spin: 0 });
      // (v1.5.4) the Leonida the other side of the beach's centre
      // (the other side of the beach's centre, or further along this side, or further out: wherever it's deep enough)
      const spot = !LEONIDA_AT.includes(id) ? null : [[16, 0], [-44, 0], [16, 25], [-44, 25], [-14, 30]]
        .map(([a, o]) => ({ x: at.x + best.dz * a + best.dx * o, z: at.z - best.dx * a + best.dz * o })).find(q => this.depth(q.x, q.z) > 1.4);
      const lx = spot?.x, lz = spot?.z;
      if (spot) {
        this.boats.push({ id: 'leonida-' + id, def: LEONIDA, x: lx, z: lz, h, vx: 0, vz: 0, r: 0, y: sea, vy: 0, pitch: 0, roll: 0, trim: 0, home: { x: lx, z: lz, h }, obj: null, wheel: null, props: [], spin: 0 });
      }
      // (v1.5.5) the yacht: further out, the far side, where there's water enough under all of it
      const ys = !YACHT_AT.includes(id) ? null : [[-30, 35], [40, 40], [-30, 60], [40, 70], [5, 90]]
        .map(([a, o]) => ({ x: at.x + best.dz * a + best.dx * o, z: at.z - best.dx * a + best.dz * o }))
        .find(q => [-9, 0, 9].every(k => this.depth(q.x + best.dx * k, q.z + best.dz * k) > 2.4));
      // (v1.6.8) a jet ski nearer the beach, along from the sports boat, where it's still a metre deep
      const js = [[-26, -6], [-26, -12], [30, -8], [-26, 0], [-34, -4]]
        .map(([a, o]) => ({ x: at.x + best.dz * a + best.dx * o, z: at.z - best.dx * a + best.dz * o })).find(q => this.depth(q.x, q.z) > 0.9);
      if (js) this.boats.push({ id: 'jetski-' + id, def: JETSKI, x: js.x, z: js.z, h, vx: 0, vz: 0, r: 0, y: sea, vy: 0, pitch: 0, roll: 0, trim: 0, home: { x: js.x, z: js.z, h }, obj: null, wheel: null, props: [], spin: 0 });
      if (ys) this.boats.push({ id: 'yacht-' + id, def: YACHT_HULL, x: ys.x, z: ys.z, h, vx: 0, vz: 0, r: 0, y: sea, vy: 0, pitch: 0, roll: 0, trim: 0, home: { x: ys.x, z: ys.z, h }, obj: null, wheel: null, props: [], spin: 0 });
    }
  }
  // (v1.7.4) the river moorings, once the river there has loaded: the jet ski at the spot, the sports boat a boat's
  // length along the bank, both floating at the river's level
  placeRiverBoats() {
    const T = this.G.tiles, cam = this.G.camera.position;
    for (const m of RIVER_MOORINGS) {
      if (this.placed.has(m.id) || Math.hypot(m.x - cam.x, m.z - cam.z) > 600) continue;
      const lv = T.waterLevel?.(m.x, m.z); if (lv == null || T.terrain(m.x, m.z) == null) continue;
      this.placed.add(m.id);
      const c = Math.cos(m.h), s = Math.sin(m.h), mk = (id, def, x, z) => this.boats.push({ id, def, x, z, h: m.h, vx: 0, vz: 0, r: 0, y: lv, vy: 0, pitch: 0, roll: 0, trim: 0, lv, lvS: lv, home: { x, z, h: m.h }, obj: null, wheel: null, props: [], spin: 0 });
      if (this.depth(m.x, m.z) > JETSKI.draft + 0.2) mk('jetski-' + m.id, JETSKI, m.x, m.z);
      const bx = m.x + c * 9, bz = m.z + s * 9;
      if ([BOAT.stern, 0, BOAT.bow].every(k => this.depth(bx + c * k, bz + s * k) > BOAT.draft + 0.2)) mk('boat-' + m.id, BOAT, bx, bz);
    }
  }
  objOf(b) {
    if (b.obj) return b.obj;
    const D = b.def || BOAT, src = this.load(D); if (!src) return null;
    if (D.keel) { b.obj = new THREE.Group(); const m = src.clone(true); m.position.y = -D.keel; b.obj.add(m); }   // (drawn from its keel: the water line at the group's 0)
    else b.obj = src.clone(true);
    b.obj.rotation.order = 'YXZ';
    this.G.craftPaint?.add(b.obj, D.kind);   // (v1.5.5) the colour you've had it sprayed (craftPaint.js)
    b.wheel = b.obj.getObjectByName('wheel'); b.props = ['prop_L', 'prop_R'].map(n => b.obj.getObjectByName(n)).filter(Boolean);
    if (b.wheel) b.wheel.userData.q0 = b.wheel.quaternion.clone();
    b.obj.add(this.hullMask(D));
    this.G.scene.add(b.obj); return b.obj;
  }
  // (v1.6.1) the sea isn't drawn inside the hull: a lid over the cockpit at the gunwale that writes only depth, drawn
  // before the sea (both are in the transparent pass, the lid first), so the water stops at the hull's sides instead of
  // filling the boat to its waterline. Inset from the hull's sides so no open water outside is hidden.
  hullMask(D) {
    const st = D.stern + 0.35, bw = D.bow - 0.7, hb = D.beam * 0.41, mid = st + (bw - st) * 0.45, sh = new THREE.Shape();
    sh.moveTo(st, -hb * 0.92); sh.lineTo(mid, -hb); sh.quadraticCurveTo(bw - (bw - mid) * 0.25, -hb * 0.82, bw, 0);
    sh.quadraticCurveTo(bw - (bw - mid) * 0.25, hb * 0.82, mid, hb); sh.lineTo(st, hb * 0.92); sh.closePath();
    const g = new THREE.ShapeGeometry(sh, 6); g.rotateX(Math.PI / 2);   // (shape's y onto the hull's z)
    const m = new THREE.MeshBasicNodeMaterial({ colorWrite: false, depthWrite: true, transparent: true, side: THREE.DoubleSide });
    const lid = new THREE.Mesh(g, m); lid.renderOrder = -1; lid.frustumCulled = false; lid.name = 'seaMask';
    lid.position.y = Math.min(D.helm.y, 1.4) + 0.42;
    return lid;
  }
  // (v1.7.4) the water's depth over the bed: under the sea, or under a river or lake on the land at its own level
  // (tiles.js waterLevel: the Thames stands some 25 m over the sea, so measured from the sea a boat on it was aground)
  depth(x, z) { const T = this.G.tiles, g = T.terrain(x, z), sea = this.G.island?.seaY ?? 12; if (g == null) return 30; const lv = T.waterLevel?.(x, z); return (lv ?? sea) - g; }
  // how far you are from the boat's hull (a line from its stern to its bow)
  reach(b, x, z) {
    const c = Math.cos(b.h), s = Math.sin(b.h), dx = x - b.x, dz = z - b.z;
    const D = b.def || BOAT, along = clamp(dx * c + dz * s, D.stern, D.bow);
    return Math.hypot(dx - c * along, dz - s * along);
  }
  near(me) {
    let best = null, bd = 1e9;
    for (const b of this.boats) { const d = this.reach(b, me.x, me.z) - (b.def || BOAT).beam / 2; if (d < 1.6 && d < bd && Math.abs(me.y - b.y) < 2.5) { bd = d; best = b; } }
    return best;
  }
  // ---------------------------------------------------------------- the use button
  prompt() {
    const me = this.G.brothers.me; if (me.vehicle) return null;
    if (this.cur) return { text: 'Leave boat' };
    if (this.G.boards?.mode) return null;
    const b = this.near(me);
    return b ? { text: b.def === LEONIDA ? 'Drive the Leonida' : b.def === YACHT_HULL ? 'Take the helm: Azure Odyssey' : b.def === JETSKI ? 'Ride the jet ski' : 'Drive boat' } : null;
  }
  use() {
    const G = this.G, me = G.brothers.me; if (me.vehicle) return false;
    if (this.cur) { this.leave(); return true; }
    if (G.boards?.mode) return false;
    const b = this.near(me); if (!b) return false;
    this.cur = b; me.swimming = false; this.camY = null; G.brothers.cam.yaw = b.h + Math.PI; G.brothers.cam.lastUser = -9;
    G.hud?.toast?.('At the helm: throttle to go, the brake held at a stop goes astern', 3);
    G.audio?.boatEngine?.(0.05, 0, true);
    return true;
  }
  leave() {
    const G = this.G, B = G.brothers, me = B.me, b = this.cur; if (!b) return;
    // over the side (the side nearer the shore if it's shallow): you're in the water beside it
    const c = Math.cos(b.h), s = Math.sin(b.h), BM = (b.def || BOAT).beam;
    let best = null;
    for (const side of [1, -1]) {
      const x = b.x - s * side * (BM / 2 + 0.9) + c * -1, z = b.z + c * side * (BM / 2 + 0.9) + s * -1, d = this.depth(x, z);
      if (!best || d < best.d) best = { x, z, d };
    }
    me.x = best.x; me.z = best.z; me.y = G.tiles.ground(best.x, best.z, b.y + 1) ?? b.y; me.heading = b.h;
    const a = B.actor[0]; a.pose = 'walk'; a.bank = 0; a.tiltX = 0; a.boardY = 0;
    this.cur = null;
    G.audio?.boatEngine?.(0, 0, false);
  }
  // ---------------------------------------------------------------- per frame
  // (player.js) at the helm: this moves Cal; false when he isn't
  control(dt, input) {
    if (!this.cur) return false;
    const c = input.driveControls(dt);
    const ctl = this._ctl; ctl.gas = c.gas; ctl.brake = c.brake; ctl.steer = c.steer;
    this.drive(this.cur, dt, ctl);
    this.seat(dt);
    return true;
  }
  drive(b, dt, ctl) {
    const G = this.G, seaY = G.island?.seaY ?? 12, t = U.t?.value ?? G.time, rain = U.rain?.value ?? 0;
    // (v1.7.4) the level of the water it's on: the sea, or a river's (a reach between two weirs lies flat, no swell).
    // Down a weir it drops off the edge; up one it climbs onto the higher reach at a boat's pace, not in a jump.
    { const lv = G.tiles.waterLevel?.(b.x, b.z); if (lv != null) b.lv = lv; }
    const lvT = b.lv ?? seaY;
    b.lvS = b.lvS == null || lvT < b.lvS ? lvT : Math.min(lvT, b.lvS + dt * 2.5);
    const sea = b.lvS, river = Math.abs(lvT - seaY) > 0.05;
    const c = Math.cos(b.h), s = Math.sin(b.h), mine = b === this.cur, D = b.def || BOAT;
    let u = b.vx * c + b.vz * s, v = -b.vx * s + b.vz * c;
    // the throttle: ahead with the accelerator; the brake slows, and held at a standstill goes astern
    if (ctl.brake < 0.05 || Math.abs(u) > 1.2) b.asternHold = ctl.brake > 0.05 && b.astern ? b.asternHold : 0;
    if (ctl.brake > 0.05 && Math.abs(u) < 1.2) b.asternHold = (b.asternHold || 0) + dt;
    b.astern = ctl.brake > 0.05 && (b.asternHold > 0.35 || u < -0.3);
    const thr = ctl.gas > 0.05 ? ctl.gas : b.astern ? -ctl.brake * D.astern : 0;
    b.thr = (b.thr || 0) + (thr - (b.thr || 0)) * Math.min(1, dt * 2.6);   // (the outboards' revs come up, not instant)
    const air = b.air > 0;
    // drag: the hull's (quadratic), the hump climbing over the bow wave, and the displacement hull's wash at low speed
    // (gone once it's planing: off the throttle it settles and stops quickly); reversing ploughs the transom
    const hump = D.hump * Math.exp(-(((u - HUMP_U) / 3.2) ** 2));
    // (the props slip at low speed: they bite properly once it's moving)
    let a = air ? 0 : b.thr * D.thrust * (0.6 + 0.4 * clamp(Math.abs(u) / 16, 0, 1));
    const lin = 0.05 + 0.3 * (1 - clamp((Math.abs(u) - 4) / 6, 0, 1));
    a -= Math.sign(u) * (D.drag * u * u * (u < 0 ? 3 : 1) + (u > 0 ? hump : 0) + lin * Math.abs(u));
    if (!air && ctl.brake > 0.05 && !b.astern && u > 0) a -= ctl.brake * 1.6;   // (pulled back to neutral: the hull settles hard)
    u += a * dt;
    // steering: the outboards turn their thrust, so it bites hardest with the power on; at speed the grip of the hull
    // caps the turn (about 0.6 g)
    const sp = Math.abs(u), steer = clamp(ctl.steer, -1, 1);
    const bite = Math.min(1, 0.25 + sp / 5) * (0.55 + 0.45 * Math.abs(b.thr)) * Math.sign(u || 1);
    const rMax = Math.min(0.75, 6.2 / Math.max(1, sp)) * (D.turn || 1);
    const rT = air ? b.r : steer * rMax * bite;
    b.r += (rT - b.r) * Math.min(1, dt * (sp > 4 ? 3.2 : 1.8));
    b.h += b.r * dt;
    // sideways: the hull's grip holds it (less when it's light on the plane, none in the air); hard over, it slides
    const grip = air ? 0.2 : sp > 9 ? 2.4 : 1.4;
    v *= Math.exp(-grip * dt);
    const c2 = Math.cos(b.h), s2 = Math.sin(b.h);
    b.vx = u * c2 - v * s2; b.vz = u * s2 + v * c2;
    // the shallows: the bow (or the stern, astern) can't go where the bottom's above the hull's draft
    let nx = b.x + b.vx * dt, nz = b.z + b.vz * dt;
    const ahead = u >= 0 ? D.bow - 0.4 : D.stern, tipX = nx + c2 * ahead, tipZ = nz + s2 * ahead;
    const dTip = this.depth(tipX, tipZ);
    if (dTip < D.draft || G.yachts?.blocks(tipX, tipZ)) {
      const k = Math.abs(u);
      b.vx *= -0.15; b.vz *= -0.15; nx = b.x; nz = b.z; b.r *= 0.3;
      if (mine && k > 2.5 && !b.bumpT) { G.haptics?.crash?.(k); G.audio?.crash?.(b.x, b.z, Math.min(1, k / 12)); G.hud?.toast?.('Aground: reverse off', 1.5); }
      b.bumpT = 0.6;
    }
    b.bumpT = Math.max(0, (b.bumpT || 0) - dt);
    b.x = nx; b.z = nz;
    // on the water: it heaves to the swell under its middle and pitches and rolls to it, sampled at its ends and its
    // sides; the hull lifts and trims bow up climbing the hump, then settles flatter on the plane
    const dep = this.depth(b.x, b.z);
    const hw = k => river ? 0 : seaHeight(b.x + c2 * k, b.z + s2 * k, t, rain, dep);
    const L2 = D.span || 3.0, hBow = hw(L2), hStern = hw(-L2), hMid = (hBow + hStern) / 2;
    // (its right, starboard, is (-sin h, cos h): the game's +z is to the right looking along +x)
    const hR = river ? 0 : seaHeight(b.x - s2 * 1.1, b.z + c2 * 1.1, t, rain, dep), hL = river ? 0 : seaHeight(b.x + s2 * 1.1, b.z - c2 * 1.1, t, rain, dep);
    const plane = clamp((sp - 5) / 7, 0, 1);
    const trimT = 0.13 * Math.exp(-(((u - HUMP_U) / 3.0) ** 2)) * Math.min(1, Math.abs(b.thr) * 1.6) + 0.035 * plane + (u < -0.5 ? -0.03 : 0);
    b.trim += (trimT - b.trim) * Math.min(1, dt * 1.6);
    const lift = plane * 0.16 - (1 - plane) * Math.min(0.12, Math.max(0, b.thr) * 0.14);   // (squats at the stern ploughing, rises planing)
    const target = sea + hMid + lift;
    // a spring to the water under it, gravity once it's off it (at speed it can leave a crest and come down hard)
    if (b.y <= target + 0.02) {
      if (mine && b.air > 0.25) { const k = Math.min(1, -b.vy / 6); G.haptics?.rumble?.(0.4 + 0.5 * k, 0.5 + 0.4 * k, 90 + 160 * k); this.splash(b, 0.6 + k, sea); }
      b.air = 0;
      b.vy += ((target - b.y) * 38 - b.vy * 7.5) * dt;
    } else {
      b.air = (b.air || 0) + dt;
      b.vy -= 9.8 * dt;
    }
    b.y += b.vy * dt;
    // its ends follow the water (planing, it bridges the shorter swell: the pitch eased), bow up as it trims
    // (roll + is starboard down: the high side lifts it the other way)
    const pitchW = Math.atan2(hBow - hStern, L2 * 2) * (1 - plane * 0.45), rollW = Math.atan2(hL - hR, 2.2) * 0.7;
    const bank = clamp(b.r * sp * 0.022, -0.22, 0.22);   // (banked into the turn: + h turns to starboard)
    const kp = Math.min(1, dt * (b.air ? 0.8 : 4));
    b.pitch += (pitchW + b.trim - b.pitch) * kp;
    b.roll += (rollW + bank - b.roll) * Math.min(1, dt * 3);
    b.spin += b.thr * dt * 60;
    b.steerVis = (b.steerVis || 0) + (steer - (b.steerVis || 0)) * Math.min(1, dt * 8);
    // the spray off the bow and the props' wash, faster the more
    const p = Math.random();
    if (!b.air && sp > 4 && p < dt * (4 + sp * 0.6)) {
      const side = Math.random() < 0.5 ? -1 : 1, bx = b.x + c2 * 1.6, bz = b.z + s2 * 1.6, ox = -s2 * side * 1.1, oz = c2 * side * 1.1;
      G.breakables?.debris?.burst?.('drop', Math.round(3 + sp * 0.3), bx + ox, sea + hMid + 0.25, bz + oz, ox * (1.5 + sp * 0.12) + b.vx * 0.5, 1.4 + sp * 0.08, oz * (1.5 + sp * 0.12) + b.vz * 0.5, 0.8);
      if (sp > 10 && Math.random() < 0.4) G.ocean?.spray?.emit(bx + ox * 1.5, sea + hMid + 0.4, bz + oz * 1.5, ox * 2 + b.vx * 0.4, 1.2, oz * 2 + b.vz * 0.4, 0.6, 2.4 + sp * 0.06, 0.9, 0.35);
    }
    if (!b.air && Math.abs(b.thr) > 0.15 && Math.random() < dt * 10) {
      const sx = b.x + c2 * (D.stern - 0.5), sz = b.z + s2 * (D.stern - 0.5);
      G.ocean?.spray?.emit(sx + (Math.random() - 0.5) * 1.2, sea + hMid + 0.15, sz + (Math.random() - 0.5) * 1.2, -c2 * 1.5 + b.vx * 0.3, 0.6, -s2 * 1.5 + b.vz * 0.3, 0.7, 2.2, 0.9, 0.25 * Math.abs(b.thr));
    }
    if (b !== this.cur) return;
    G.U?.wake?.value.set(b.x, b.z, Math.min(1, 0.3 + sp * 0.1));
    // the engines: revs with the throttle (and running free in the air), load with the speed
    b.rev = clamp(0.12 + Math.abs(b.thr) * (b.air ? 1.05 : 0.8) + sp / 120, 0, 1.1);
    G.audio?.boatEngine?.(b.rev, sp, true);
    const H = G.haptics; if (H && Math.random() < dt * 4) H.rumble?.(0.04 + Math.abs(b.thr) * 0.12 + (b.bumpT ? 0.2 : 0), 0.06 + sp * 0.006, 120);
  }
  splash(b, k, sea) {
    const G = this.G, c = Math.cos(b.h), s = Math.sin(b.h);
    for (let i = 0; i < 3; i++) {
      const along = 1 - i * 1.6, x = b.x + c * along, z = b.z + s * along;
      for (const side of [-1, 1]) G.breakables?.debris?.burst?.('drop', Math.round(6 + 10 * k), x - s * side * 1.2, sea + 0.2, z + c * side * 1.2, -s * side * 2.5 * k, 2 + 2.5 * k, c * side * 2.5 * k, 1.4);
      G.ocean?.spray?.emit(x, sea + 0.3, z, b.vx * 0.3, 1.5 * k, b.vz * 0.3, 1.2, 4 + 3 * k, 1.4, 0.45);
    }
  }
  // Cal at the helm: stood at the leaning post, hands on the wheel ('ride' pose), swaying with the boat
  seat(dt) {
    const G = this.G, B = G.brothers, me = B.me, a = B.actor[0], b = this.cur;
    const H = (b.def || BOAT).helm, c = Math.cos(b.h), s = Math.sin(b.h), hx = H.x, hz = H.z || 0;
    // (the helm's point on the pitched deck: its height, and how far along it now is)
    const hy = H.y, cp = Math.cos(b.pitch), sp0 = Math.sin(b.pitch), along = hx * cp - hy * sp0;
    const wx = b.x + c * along - s * hz, wz = b.z + s * along + c * hz, wy = b.y + hx * sp0 + hy * cp;
    me.x = wx; me.z = wz; me.heading = b.h; me.swimming = false; me.y = wy;
    a.x = wx; a.z = wz; a.y = wy; a.heading = b.h;
    a.pose = 'ride'; a.act = null; a.bank = b.roll * 0.7; a.tiltX = -b.pitch * 0.6;
    a.speed = 0; a.speedNow = 0; a.gaitSpeed = 0; a.running = false; a.t += dt;
    const sp = Math.hypot(b.vx, b.vz); B.speedNow = sp;
    // the camera: low behind it, further back and looking along its track the faster it goes
    // (v1.6.1) behind the way the hull points (not its drift, so a slide or going astern doesn't swing it round), its
    // height eased so the swell rocks the boat, not the camera, and a little further back as it gets going
    const k = (b.def || BOAT).cam || 1, mh = sp > 0.8 && !b.astern ? b.h : null;
    this.camY = this.camY == null || Math.abs(this.camY - b.y) > 4 ? b.y : this.camY + (b.y - this.camY) * Math.min(1, dt * 2.2);
    const ax = Math.cos(b.h) * 1.2 * k, az = Math.sin(b.h) * 1.2 * k;
    B.followCam(dt, b.x + ax, this.camY + 1.9 * k, b.z + az, (9.4 + Math.min(4.5, sp * 0.18)) * k, mh, 2.4 + Math.min(1.6, sp / 12), 0.17 - Math.min(0.05, sp * 0.002));
  }
  update(dt) {
    const G = this.G, B = G.brothers; if (!B) return;
    this.t += dt;
    this.placeBoats();
    this.placeRiverBoats();
    const sea = G.island?.seaY ?? 12, t = U.t?.value ?? G.time, rain = U.rain?.value ?? 0, cam = G.camera.position, me = B.me;
    // at the helm: a car, a hold by the police or being knocked down ends it
    if (this.cur && (me.vehicle || G.wanted?.holding?.())) this.leave();
    for (const b of this.boats) {
      const d = Math.hypot(b.x - cam.x, b.z - cam.z);
      if (b !== this.cur) {
        // moored: it drifts back to its mooring and rides the swell; a boat left out at sea goes home once you're away
        if (Math.hypot(b.x - b.home.x, b.z - b.home.z) > 40 && d > 400) Object.assign(b, { x: b.home.x, z: b.home.z, h: b.home.h, vx: 0, vz: 0, r: 0 });
        if (d < 450) this.drive(b, dt, { gas: 0, brake: 0, steer: 0 });
      }
      if (d > 600) { if (b.obj) b.obj.visible = false; continue; }
      const o = this.objOf(b); if (!o) continue;
      o.visible = true;
      o.position.set(b.x, b.y, b.z);
      o.rotation.set(b.roll, -b.h, b.pitch, 'YXZ');
      if (b.wheel) b.wheel.quaternion.copy(b.wheel.userData.q0).multiply(_qw.setFromAxisAngle(_X, -(b.steerVis || 0) * 2.2));   // (about its column)
      for (const p of b.props) p.rotation.x = b.spin;
    }
    // (the engine sound is only the boat you're driving; drive() above on a moored one doesn't play it)
    if (!this.cur) G.audio?.boatEngine?.(0, 0, false);
    this.wake.update(dt, this.cur);
  }
}
