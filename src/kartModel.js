// The karts (v0.98): the supplied rental kart (www/vehicles/kart.glb, baked by tools/vehicles/kart_blender.py from
// the project owner's CartoonKartG model) with a driver in a race suit and helmet, every kart in its own livery.
//
// vehicles.js hands over each kart's sprung pose (propVehicles.js passes it on here): this keeps a clone per kart, its
// bodywork in the livery's main colour, its chassis and roll hoop in the second, rims in the third; turns the front
// wheels with the steering and the steering wheel with them; spins all four with the distance travelled; and sits a
// driver in the seat whose arms follow the wheel and whose head leans into the corners and nods under braking.
import * as THREE from 'three/webgpu';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { attribute, mix, vec3, float } from 'three/tsl';

// liveries: bodywork, chassis, rims, suit, helmet, visor stripe. The first is the house kart from the renderings the
// project owner supplied (purple nose, yellow pods); the rest each look nothing like another on the grid.
export const KART_LIVERIES = [
  { name: 'Violet', body: 0x6a2bd8, frame: 0xffd21a, rim: 0xffd21a, suit: 0x2a1a55, helmet: 0xffd21a, stripe: 0x6a2bd8 },
  { name: 'Scarlet', body: 0xe0161e, frame: 0xf4f4f4, rim: 0xf4f4f4, suit: 0x1d1d22, helmet: 0xf4f4f4, stripe: 0xe0161e },
  { name: 'Ocean', body: 0x1560e0, frame: 0xff7a00, rim: 0xff7a00, suit: 0x0d2350, helmet: 0xff7a00, stripe: 0x1560e0 },
  { name: 'Racing green', body: 0x0d7a3e, frame: 0x16181c, rim: 0xd4af37, suit: 0x0b2a18, helmet: 0xd4af37, stripe: 0xf2f2f2 },
  { name: 'Tangerine', body: 0xff6a00, frame: 0x1f2f8a, rim: 0x1f2f8a, suit: 0x1f2f8a, helmet: 0xf4f4f4, stripe: 0xff6a00 },
  { name: 'Ice', body: 0xf2f4f6, frame: 0xd0151d, rim: 0xd0151d, suit: 0xd0151d, helmet: 0x111318, stripe: 0xd0151d },
  { name: 'Venom', body: 0x111215, frame: 0x7cff1a, rim: 0x7cff1a, suit: 0x111215, helmet: 0x7cff1a, stripe: 0x111215 },
  { name: 'Hornet', body: 0xffd400, frame: 0x111215, rim: 0x111215, suit: 0x2b2b2b, helmet: 0xffd400, stripe: 0x111215 },
  { name: 'Neon', body: 0x00c8e0, frame: 0xff1fb4, rim: 0xff1fb4, suit: 0x0b3640, helmet: 0xff1fb4, stripe: 0x00c8e0 },
  { name: 'Candy', body: 0xff5aa8, frame: 0xf4f4f4, rim: 0xf4f4f4, suit: 0x55163a, helmet: 0xf4f4f4, stripe: 0xff5aa8 },
  { name: 'Gunmetal', body: 0x6c747c, frame: 0xff3a1a, rim: 0x16181c, suit: 0x22262b, helmet: 0xff3a1a, stripe: 0x6c747c },
  { name: 'Royal', body: 0x16205c, frame: 0xd8b13a, rim: 0xd8b13a, suit: 0x16205c, helmet: 0xd8b13a, stripe: 0xf4f4f4 },
];
// the kart's measurements as the model has them (kart_blender.py prints them): wheel centres and radii, the steering
// wheel's hub; model space is +Z forward, +Y up, +X the kart's left
export const KART_DIM = { L: 1.88, W: 1.28, wb: 1.134, rF: 0.202, rR: 0.227, steer: [0.004, 0.556, 0.142] };

const std = (o) => new THREE.MeshStandardNodeMaterial(o);
// the driver: a seated figure in the kart's seat, from rounded primitives (one mesh per material, merged)
function driverParts() {
  const cap = (r, len, a, b) => {
    const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), d = B.clone().sub(A), g = new THREE.CapsuleGeometry(r, Math.max(0.01, d.length()), 4, 10);
    g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize()));
    const m = A.lerp(B, 0.5); return g.translate(m.x, m.y, m.z);
  };
  // (model space: the seat cushion at y 0.27 from z -0.28 to 0.05, its back's face at z -0.25; the pedals at z +0.36,
  // y 0.2; the steering wheel's hub at y 0.556, z 0.142)
  const suit = [
    cap(0.15, 0.3, [0, 0.4, -0.12], [0, 0.72, -0.19]),              // torso, leant back into the seat
    cap(0.08, 0.3, [0.1, 0.35, -0.08], [0.15, 0.47, 0.22]),         // thighs up to the knees
    cap(0.08, 0.3, [-0.1, 0.35, -0.08], [-0.15, 0.47, 0.22]),
    cap(0.06, 0.28, [0.15, 0.46, 0.22], [0.12, 0.25, 0.44]),        // shins down to the pedals
    cap(0.06, 0.28, [-0.15, 0.46, 0.22], [-0.12, 0.25, 0.44]),
  ];
  const arms = [
    cap(0.052, 0.22, [0.19, 0.7, -0.17], [0.24, 0.54, -0.01]),      // upper arms
    cap(0.052, 0.22, [-0.19, 0.7, -0.17], [-0.24, 0.54, -0.01]),
    cap(0.046, 0.2, [0.24, 0.54, -0.01], [0.1, 0.575, 0.13]),       // forearms to the rim
    cap(0.046, 0.2, [-0.24, 0.54, -0.01], [-0.1, 0.575, 0.13]),
  ];
  const gloves = [new THREE.SphereGeometry(0.046, 8, 6).translate(0.09, 0.58, 0.14), new THREE.SphereGeometry(0.046, 8, 6).translate(-0.09, 0.58, 0.14)];
  const boots = [new THREE.BoxGeometry(0.1, 0.1, 0.2).translate(0.12, 0.24, 0.5), new THREE.BoxGeometry(0.1, 0.1, 0.2).translate(-0.12, 0.24, 0.5)];
  const neck = cap(0.055, 0.06, [0, 0.8, -0.2], [0, 0.87, -0.2]);
  return { suit, arms, gloves, boots, neck };
}
function merge(list) {
  const gs = list.map(g => g.index ? g.toNonIndexed() : g);
  let n = 0; for (const g of gs) n += g.attributes.position.count;
  const P = new Float32Array(n * 3), N = new Float32Array(n * 3); let o = 0;
  for (const g of gs) { P.set(g.attributes.position.array, o * 3); N.set(g.attributes.normal.array, o * 3); o += g.attributes.position.count; }
  const out = new THREE.BufferGeometry(); out.setAttribute('position', new THREE.BufferAttribute(P, 3)); out.setAttribute('normal', new THREE.BufferAttribute(N, 3));
  return out;
}

export class KartRenderer {
  constructor(scene) {
    this.scene = scene; this.src = null; this.loading = false; this.active = new Map(); this.f = 0;
    this._r = new THREE.Matrix4().makeRotationY(Math.PI / 2); this._t = performance.now();
    const D = driverParts();
    this.geo = { suit: merge(D.suit), arms: merge(D.arms), gloves: merge(D.gloves), boots: merge(D.boots), neck: merge([D.neck]) };
    // the helmet: a shell with a chin bar, and the visor across the front
    this.geo.helmet = new THREE.SphereGeometry(0.155, 18, 14).scale(1, 1.02, 1.12).translate(0, 0.97, -0.2);
    this.geo.visor = new THREE.SphereGeometry(0.158, 18, 8, Math.PI * 0.18, Math.PI * 0.64, Math.PI * 0.36, Math.PI * 0.2).scale(1, 1.02, 1.12).translate(0, 0.97, -0.2);
    this.geo.stripe = new THREE.TorusGeometry(0.15, 0.022, 6, 24, Math.PI).rotateY(Math.PI / 2).translate(0, 0.98, -0.21);
    this.mat = { seat: std({ color: 0x141518, roughness: 0.75 }), dark: std({ color: 0x2b2e33, roughness: 0.55, metalness: 0.5 }), chrome: std({ color: 0xe8e8e8, roughness: 0.16, metalness: 1 }),
      wheel: std({ color: 0x18191c, roughness: 0.6 }), visor: std({ color: 0x0b0d12, roughness: 0.05, metalness: 0.6 }), glove: std({ color: 0x111214, roughness: 0.8 }), boot: std({ color: 0x0f1012, roughness: 0.7 }) };
    this.liv = new Map();   // per-livery materials, shared by karts in the same livery
  }
  load() {
    if (this.src || this.loading) return this.src;
    this.loading = true;
    new GLTFLoader().load('vehicles/kart.glb', g => {
      const parts = {};
      g.scene.traverse(n => { if (n.isMesh) { n.castShadow = true; n.receiveShadow = false; n.frustumCulled = false; parts[n.name] = n; } });
      // the wheels: tyre and hub in one mesh; the hub is whatever sits well inside the tyre's radius (rim colour)
      for (const k of ['FL', 'FR', 'RL', 'RR']) {
        const m = parts['wheel_' + k]; if (!m) continue;
        const p = m.geometry.attributes.position, n = p.count, R = k[0] === 'F' ? KART_DIM.rF : KART_DIM.rR, hub = new Float32Array(n);
        for (let i = 0; i < n; i++) hub[i] = Math.hypot(p.getY(i), p.getZ(i)) < R * 0.6 ? 1 : 0;
        m.geometry.setAttribute('hub', new THREE.BufferAttribute(hub, 1));
      }
      this.src = g.scene; this.parts = parts;
    }, undefined, e => { console.warn('kart model', e); this.loading = false; });
    return null;
  }
  livery(i) {
    const L = KART_LIVERIES[((i % KART_LIVERIES.length) + KART_LIVERIES.length) % KART_LIVERIES.length];
    let M = this.liv.get(L); if (M) return M;
    M = {
      L,
      body: new THREE.MeshPhysicalNodeMaterial({ color: L.body, roughness: 0.3, metalness: 0.05, clearcoat: 0.8, clearcoatRoughness: 0.15 }),
      frame: std({ color: L.frame, roughness: 0.32, metalness: 0.55 }),
      suit: std({ color: L.suit, roughness: 0.7 }), helmet: new THREE.MeshPhysicalNodeMaterial({ color: L.helmet, roughness: 0.25, clearcoat: 1, clearcoatRoughness: 0.08 }),
      stripe: std({ color: L.stripe, roughness: 0.3 }),
    };
    this.liv.set(L, M); return M;
  }
  // a kart's own clone: the bodywork and wheels from the model, the driver from primitives
  make(v) {
    const P = this.parts, M = this.livery(v.livery ?? 0), root = new THREE.Group(); root.matrixAutoUpdate = false;
    const add = (name, mat) => { const s = P[name]; if (!s) return null; const m = new THREE.Mesh(s.geometry, mat); m.position.copy(s.position); m.quaternion.copy(s.quaternion); m.castShadow = true; m.frustumCulled = false; root.add(m); return m; };
    add('paint', M.body); add('frame', M.frame); add('seat', this.mat.seat); add('dark', this.mat.dark); add('chrome', this.mat.chrome);
    const steer = add('wheel', this.mat.wheel);
    const wheelMat = this.wheelMat(M);
    const wheels = {}; for (const k of ['FL', 'FR', 'RL', 'RR']) { const w = add('wheel_' + k, wheelMat); if (w) { w.rotation.order = 'YXZ'; wheels[k] = w; } }
    // the driver (in his own group, so the head and shoulders can lean together)
    // (each group turns about its own pivot: the body about the seat, the arms about the steering column, the head
    // about the neck)
    const group = (parent, px, py, pz, list) => {
      const gr = new THREE.Group(); gr.position.set(px, py, pz); parent.add(gr);
      for (const [g, m] of list) { const x = new THREE.Mesh(g, m); x.position.set(-px, -py, -pz); x.castShadow = true; x.frustumCulled = false; gr.add(x); }
      return gr;
    };
    const drv = group(root, 0, 0.3, -0.12, [[this.geo.suit, M.suit], [this.geo.boots, this.mat.boot], [this.geo.neck, M.suit]]);
    const S = KART_DIM.steer, arms = new THREE.Group(); arms.position.set(S[0], S[1] - 0.3, S[2] + 0.12); drv.add(arms);
    for (const [g, m] of [[this.geo.arms, M.suit], [this.geo.gloves, this.mat.glove]]) { const x = new THREE.Mesh(g, m); x.position.set(-S[0], -S[1], -S[2]); x.castShadow = true; x.frustumCulled = false; arms.add(x); }
    const head = new THREE.Group(); head.position.set(0, 0.84 - 0.3, -0.2 + 0.12); drv.add(head);
    for (const [g, m] of [[this.geo.helmet, M.helmet], [this.geo.visor, this.mat.visor], [this.geo.stripe, M.stripe]]) { const x = new THREE.Mesh(g, m); x.position.set(0, -0.84, 0.2); x.castShadow = true; x.frustumCulled = false; head.add(x); }
    this.scene.add(root);
    return { obj: root, wheels, steer, drv, head, arms, spin: 0, lean: 0, nod: 0, f: -1 };
  }
  // a wheel material per livery: the tyre and the rim from the 'hub' attribute
  wheelMat(M) {
    if (M.wheel) return M.wheel;
    const m = std({ roughness: 0.8, metalness: 0.1 }), h = attribute('hub', 'float'), t = new THREE.Color(0x141416), r = new THREE.Color(M.L.rim);
    m.colorNode = mix(vec3(t.r, t.g, t.b), vec3(r.r, r.g, r.b), h);
    m.roughnessNode = mix(float(0.86), float(0.3), h); m.metalnessNode = mix(float(0.02), float(0.75), h);
    return (M.wheel = m);
  }
  begin() { for (const [id, c] of this.active) { if (c.f !== this.f) c.obj.visible = false; if (this.f - c.f > 600) this.drop(id); } this.f++; const t = performance.now(); this.dt = Math.min(0.1, (t - this._t) / 1000); this._t = t; }
  place(v, bodyM) {
    if (!this.load()) return;
    const id = v.id;
    let c = this.active.get(id);
    if (c && c.livery !== (v.livery ?? 0)) { this.drop(id); c = null; }
    if (!c) { c = this.make(v); c.livery = v.livery ?? 0; this.active.set(id, c); }
    c.obj.matrix.multiplyMatrices(bodyM, this._r); c.obj.matrixWorldNeedsUpdate = true;
    c.obj.visible = true; c.f = this.f;
    const dt = this.dt || 1 / 60, ph = v.ph, sp = v.sp || 0;
    // wheels: the fronts turn with the steering (the physics' wheel angle), all four roll with the ground speed; a kart
    // has no differential, so both rears turn together
    const steer = ph ? ph.steer || 0 : (v.steerVis || 0) * 0.4;
    c.spin = (c.spin + sp * dt / KART_DIM.rR) % (Math.PI * 2);
    const spinF = c.spin * KART_DIM.rR / KART_DIM.rF;
    for (const [k, w] of Object.entries(c.wheels)) { w.rotation.x = k[0] === 'F' ? spinF : c.spin; w.rotation.y = k[0] === 'F' ? steer : 0; }
    // the steering wheel: a quick ratio, about 1:1.4 to the front wheels
    if (c.steer) c.steer.rotation.z = -steer * 1.4;
    // the driver: hands on the wheel (arms swing with it), head and shoulders into the corner (lateral g), a nod
    // under braking and a push back under power (longitudinal g)
    const ay = ph?.ay || 0, ax = ph?.ax || 0;
    c.lean += (Math.max(-0.35, Math.min(0.35, -ay * 0.028)) - c.lean) * Math.min(1, dt * 6);
    c.nod += (Math.max(-0.2, Math.min(0.25, -ax * 0.02)) - c.nod) * Math.min(1, dt * 6);
    c.drv.rotation.z = c.lean * 0.35; c.head.rotation.z = c.lean * 0.6; c.head.rotation.x = c.nod;
    c.arms.rotation.z = -steer * 0.5;
    c.head.visible = !v.camInside;   // (from the seat: your own helmet out of the way)
  }
  hide(v) { const c = this.active.get(v.id); if (c) c.obj.visible = false; }
  drop(id) { const c = this.active.get(id); if (c) { this.scene.remove(c.obj); this.active.delete(id); } }
}
