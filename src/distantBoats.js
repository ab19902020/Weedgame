// (v1.4.9) Boats out at sea, seen from the shore: yachts under sail, trawlers, a car ferry and container ships
// (www/props/boats/distant.glb, tools/boats/boats_blender.py). Each sails a lane along the coast, a long way out (0.6
// to 3 km off the beaches and resorts), back and forth, rising and falling on the swell. One instanced draw for each
// kind (propMerge.js), so the lot cost four draw calls; nothing within 300 m of the camera's drawn (you'd see it was
// a simple model), and the lanes keep to open sea (island.js isSea) so none sails over a headland.
import * as THREE from 'three/webgpu';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { COASTAL_BEACHES, COASTAL_SITES } from './island.js';
import { bakeNamed } from './propMerge.js';
import { seaHeight } from './boat.js';

// the kinds: how fast (m/s), how far out each keeps (m), how many to a lane set
const KINDS = {
  yacht: { v: 2.6, out: [600, 1500], n: 2, roll: 0.09, bob: 0.6 },
  trawler: { v: 4.2, out: [900, 2200], n: 1, roll: 0.06, bob: 0.5 },
  ferry: { v: 8.5, out: [1800, 3000], n: 0.35, roll: 0.015, bob: 0.25 },
  cargo: { v: 7.0, out: [2400, 3400], n: 0.3, roll: 0.008, bob: 0.15 },
  // (v1.6.8) a battleship on patrol, the user's Meshy HMS King George V (www/props/boats/battleship.glb, 227 m, its bow
  // along +X): a rare sight, well out, drawn down to its water line (sink, m)
  warship: { v: 5.5, out: [2600, 3500], n: 0.12, roll: 0.003, bob: 0.08, sink: 8.5, near: 700 },
};
const NAMES = Object.keys(KINDS), NEAR = 300;
const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _e = new THREE.Euler(0, 0, 0, 'YXZ'), _p = new THREE.Vector3(), _s = new THREE.Vector3(1, 1, 1);

// a small seeded random, so the boats are the same every run
const rng = seed => () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };

export class DistantBoats {
  constructor(G) {
    this.G = G; this.boats = null; this.mesh = {}; this.ready = false;
    new GLTFLoader().load('props/boats/distant.glb', g => {
      const geo = bakeNamed(g.scene, NAMES);
      for (const k of NAMES) {
        if (!geo[k]) continue;
        const m = new THREE.MeshStandardNodeMaterial({ vertexColors: true, roughness: 0.6, metalness: 0, side: THREE.DoubleSide });
        const im = new THREE.InstancedMesh(geo[k], m, 24);
        im.instanceMatrix.setUsage(THREE.DynamicDrawUsage); im.frustumCulled = false; im.castShadow = false; im.receiveShadow = false; im.count = 0;
        G.scene?.add(im); this.mesh[k] = im;
      }
      this.ready = true;
    }, undefined, e => console.warn('distant boats', e));
    new GLTFLoader().load('props/boats/battleship.glb', g => {
      let geo = null; g.scene.traverse(n => { if (n.isMesh && !geo) geo = n.geometry; }); if (!geo) return;
      const im = new THREE.InstancedMesh(geo, new THREE.MeshStandardNodeMaterial({ color: 0x6d747c, roughness: 0.7, metalness: 0.15 }), 6);
      im.instanceMatrix.setUsage(THREE.DynamicDrawUsage); im.frustumCulled = false; im.castShadow = false; im.receiveShadow = false; im.count = 0;
      G.scene?.add(im); this.mesh.warship = im;
    }, undefined, e => console.warn('battleship', e));
  }
  // the lanes: off each beach and resort, the way out to open sea, and a lane along the coast out there
  plan() {
    const I = this.G.island; if (!I?.isSea) return [];
    const R = rng(4242), out = [], anchors = [...COASTAL_BEACHES.map(b => [b.x, b.z]), ...COASTAL_SITES.map(s => [s.cx, s.cz])];
    for (const [ax, az] of anchors) {
      // the direction that's open sea furthest
      let best = null;
      for (let k = 0; k < 24; k++) {
        const a = k / 24 * Math.PI * 2, dx = Math.cos(a), dz = Math.sin(a);
        let ok = 0; for (const r of [300, 700, 1200, 2000, 3000, 3600]) { if (I.isSea(ax + dx * r, az + dz * r)) ok++; else break; }
        if (!best || ok > best.ok) best = { ok, dx, dz };
      }
      if (!best || best.ok < 4) continue;
      for (const kind of NAMES) {
        const K = KINDS[kind];
        let n = Math.floor(K.n) + (R() < K.n % 1 ? 1 : 0);
        while (n-- > 0) {
          const d = K.out[0] + R() * (K.out[1] - K.out[0]), tx = -best.dz, tz = best.dx;
          const cx = ax + best.dx * d, cz = az + best.dz * d;
          // the lane, shortened until it's all open sea
          let L = 1400 + R() * 1200;
          while (L > 300 && ![-1, -0.5, 0, 0.5, 1].every(f => I.isSea(cx + tx * L * f, cz + tz * L * f))) L *= 0.7;
          if (L <= 300) continue;
          out.push({ kind, cx, cz, tx, tz, L, ph: R() * 2 * L, v: K.v * (0.8 + R() * 0.4), seed: R() * 100 });
        }
      }
    }
    return out;
  }
  update(dt) {
    if (!this.ready) return;
    const G = this.G, cam = G.camera.position, sea = G.island?.seaY ?? 12, t = G.time || 0;
    if (!this.boats) { if (!G.island?.isSea) return; this.boats = this.plan(); }
    for (const k of NAMES) if (this.mesh[k]) this.mesh[k].count = 0;
    for (const b of this.boats) {
      const im = this.mesh[b.kind]; if (!im || im.count >= im.instanceMatrix.count) continue;
      // back and forth along its lane (a slow turn at each end)
      const s = (t * b.v + b.ph) % (4 * b.L), fwd = s < 2 * b.L, at = fwd ? s - b.L : 3 * b.L - s;
      const x = b.cx + b.tx * at, z = b.cz + b.tz * at, dx = x - cam.x, dz = z - cam.z, d2 = dx * dx + dz * dz;
      const K = KINDS[b.kind], nr = K.near || NEAR;
      if (d2 < nr * nr || d2 > 9000 * 9000) continue;
      // (it turns about at each end of its lane, kilometres out: too far off to see it come round)
      const h = Math.atan2(b.tz, b.tx) + (fwd ? 0 : Math.PI);
      const ph = t + b.seed;
      _p.set(x, sea + seaHeight(x, z, t) * K.bob - 0.05 - (K.sink || 0), z);
      _e.set(Math.sin(ph * 0.7) * K.roll, -h, Math.sin(ph * 0.53 + 1) * K.roll * 0.5, 'YXZ'); _q.setFromEuler(_e);
      _m.compose(_p, _q, _s);
      im.setMatrixAt(im.count++, _m);
    }
    for (const k of NAMES) if (this.mesh[k]) this.mesh[k].instanceMatrix.needsUpdate = true;
  }
}
