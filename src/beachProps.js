// (v1.4.9) Deckchairs on the sandy beaches: striped canvas on hardwood frames in threes and pairs, a parasol over
// most groups, a windbreak behind some, all facing the sea (www/props/beach/beach.glb, tools/boats/boats_blender.py).
// Laid out on the dry sand above the reach of the waves (from 18 to 44 m up from the water), where it's flat, once
// the coast round each beach has loaded. One instanced draw for each prop (propMerge.js), near the camera only.
import * as THREE from 'three/webgpu';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { COASTAL_BEACHES, COASTAL_SITES } from './island.js';
import { bakeNamed } from './propMerge.js';

const PROPS = ['chair_a', 'chair_b', 'chair_c', 'parasol_a', 'parasol_b', 'windbreak'], MAX = 160, SEE = 420;
const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _p = new THREE.Vector3(), _s = new THREE.Vector3(1, 1, 1), _Y = new THREE.Vector3(0, 1, 0);
const rng = seed => () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };

export class BeachProps {
  constructor(G) {
    this.G = G; this.items = []; this.done = new Set(); this.mesh = {}; this.ready = false; this.dirty = true;
    new GLTFLoader().load('props/beach/beach.glb', g => {
      const geo = bakeNamed(g.scene, PROPS);
      for (const k of PROPS) {
        if (!geo[k]) continue;
        const m = new THREE.MeshStandardNodeMaterial({ vertexColors: true, roughness: 0.8, metalness: 0, side: THREE.DoubleSide });
        const im = new THREE.InstancedMesh(geo[k], m, MAX);
        im.instanceMatrix.setUsage(THREE.DynamicDrawUsage); im.frustumCulled = false; im.castShadow = true; im.receiveShadow = true; im.count = 0;
        G.scene?.add(im); this.mesh[k] = im;
      }
      this.ready = true;
    }, undefined, e => console.warn('beach props', e));
  }
  // the beaches' furniture, laid out once the coast round each has loaded
  layout(b) {
    const G = this.G, T = G.tiles, sea = G.island?.seaY ?? 12;
    // the way to the sea: of 24 directions, the one that reaches the water soonest; the shoreline along it
    let best = null;
    for (let k = 0; k < 24; k++) {
      const a = k / 24 * Math.PI * 2, dx = Math.cos(a), dz = Math.sin(a);
      for (let s = 0; s < 300; s += 3) { const g = T.terrain(b.x + dx * s, b.z + dz * s); if (g == null) return false; if (g < sea - 0.2) { if (!best || s < best.s) best = { s, dx, dz }; break; } }
    }
    if (!best) return true;
    let s0 = null; for (let s = 0; s < 300; s += 0.5) { const g = T.terrain(b.x + best.dx * s, b.z + best.dz * s); if (g == null) return false; if (g < sea) { s0 = s; break; } }
    if (s0 == null) return true;
    const ox = b.x + best.dx * s0, oz = b.z + best.dz * s0, nx = best.dx, nz = best.dz, tx = -nz, tz = nx;
    const R = rng(Math.abs(Math.round(b.x * 7 + b.z * 13)) + 1);
    const flat = (x, z) => {
      const g = T.terrain(x, z); if (g == null) return null;
      const gx = T.terrain(x + 1.5, z), gz = T.terrain(x, z + 1.5);
      if (gx == null || gz == null || Math.abs(gx - g) > 0.22 || Math.abs(gz - g) > 0.22) return null;   // (no steeper than 1 in 7)
      if (g < sea + 0.65 || g > sea + 4) return null;      // (above the swash, below the dunes)
      const lc = T.landcover?.(x, z); if (lc != null && lc !== 19) return null;   // (the beach's sand: not the road, the grass or the shingle)
      return g;
    };
    // groups along the beach, 100 m each way of its centre, a gap of 9-16 m between them
    for (let u = -100; u <= 100; u += 9 + R() * 7) {
      const up = 18 + R() * 26, gx = ox - nx * up + tx * u, gz = oz - nz * up + tz * u;
      if (flat(gx, gz) == null || R() < 0.15) continue;
      const face = Math.atan2(nz, nx) + (R() - 0.5) * 0.5;         // (towards the sea, give or take)
      const scheme = ['chair_a', 'chair_b', 'chair_c'][Math.floor(R() * 3)], n = 1 + Math.floor(R() * 3);
      const cx = Math.cos(face), cz = Math.sin(face), px = -cz, pz = cx;
      for (let i = 0; i < n; i++) {
        const off = (i - (n - 1) / 2) * 0.95 + (R() - 0.5) * 0.15, x = gx + px * off, z = gz + pz * off, y = flat(x, z);
        if (y == null) continue;
        this.items.push({ type: R() < 0.8 ? scheme : PROPS[Math.floor(R() * 3)], x, y, z, h: face + (R() - 0.5) * 0.25 });
      }
      if (R() < 0.75) { const x = gx - cx * 0.55, z = gz - cz * 0.55, y = flat(x, z); if (y != null) this.items.push({ type: R() < 0.5 ? 'parasol_a' : 'parasol_b', x, y: y - 0.25, z, h: R() * 6.28, tilt: (R() - 0.5) * 0.12 }); }
      if (R() < 0.35) { const x = gx - cx * 2.3, z = gz - cz * 2.3, y = flat(x, z); if (y != null) this.items.push({ type: 'windbreak', x, y: y - 0.05, z, h: face + Math.PI / 2 }); }
    }
    return true;
  }
  update() {
    if (!this.ready) return;
    const G = this.G, cam = G.camera.position;
    for (const b of [...COASTAL_BEACHES, ...COASTAL_SITES.map(s => ({ id: 's' + s.id, x: s.cx, z: s.cz, biome: s.biome }))]) {
      if (b.biome !== 'sandy' || this.done.has(b.id) || Math.hypot(b.x - cam.x, b.z - cam.z) > 500) continue;
      if (this.layout(b)) { this.done.add(b.id); this.dirty = true; }
    }
    // the instances: rebuilt when the camera's moved a good way (or new ones were laid out)
    if (!this.dirty && this.at && Math.hypot(cam.x - this.at.x, cam.z - this.at.z) < 40) return;
    this.dirty = false; this.at = { x: cam.x, z: cam.z };
    for (const k of PROPS) if (this.mesh[k]) this.mesh[k].count = 0;
    for (const it of this.items) {
      const im = this.mesh[it.type]; if (!im || im.count >= MAX) continue;
      if (Math.hypot(it.x - cam.x, it.z - cam.z) > SEE) continue;
      _q.setFromAxisAngle(_Y, -it.h);
      if (it.tilt) _q.multiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), it.tilt));
      _p.set(it.x, it.y, it.z); _m.compose(_p, _q, _s); im.setMatrixAt(im.count++, _m);
    }
    for (const k of PROPS) if (this.mesh[k]) { this.mesh[k].instanceMatrix.needsUpdate = true; this.mesh[k].computeBoundingSphere?.(); }
  }
}
