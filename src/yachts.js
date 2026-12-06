// (v1.5.4) The Azure Odyssey: an 18 m flybridge motor yacht (the owner's Meshy model, tools/vehicles/
// meshy_extras_blender.py: www/props/boats/azure_yacht.glb, its bow along +X, its keel at 0), lying at anchor a
// couple of hundred metres off the resort hotels and Coral Bay. Each swings slowly to the wind on its anchor and rides
// the swell (boat.js seaHeight, the same waves the sea's shader draws), pitching and rolling a little. The boats you
// drive bump off them (blocks below, boat.js). One model, cloned: drawn within 3 km of the camera.
import * as THREE from 'three/webgpu';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
import { COASTAL_BEACHES, COASTAL_SITES } from './island.js';
import { seaHeight } from './boat.js';
import { U } from './env.js';

export const YACHT = { file: 'props/boats/azure_yacht.glb', len: 18, beam: 4.9, keel: 1.05 };   // keel: its water line over the keel
// where they lie: off the four resort hotels and Coral Bay
export const ANCHORAGES = ['901', '903', '905', '906', 'beach-coral'];
const SHOW = 3000;
const angDiff = (a, b) => { let d = a - b; while (d > Math.PI) d -= 2 * Math.PI; while (d < -Math.PI) d += 2 * Math.PI; return d; };

export class Yachts {
  constructor(G) { this.G = G; this.list = null; this.src = null; this.loading = false; }
  load() {
    if (this.src || this.loading) return this.src;
    this.loading = true;
    new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).load(YACHT.file, g => {
      g.scene.traverse(n => { if (n.isMesh) { n.castShadow = true; n.receiveShadow = true; } });
      this.src = g.scene;
    }, undefined, e => console.warn('yacht', e));
    return null;
  }
  // each anchorage: the way out to open sea (island.js isSea, so no tiles are needed), and 230 m out along it
  plan() {
    const I = this.G.island, out = [];
    for (const id of ANCHORAGES) {
      const s = COASTAL_SITES.find(c => String(c.id) === id), b = COASTAL_BEACHES.find(c => c.id === id);
      const ax = s ? s.cx : b?.x, az = s ? s.cz : b?.z; if (ax == null) continue;
      // each way round: how far to the water's edge, and how much open sea beyond it (the hotels stand back from it)
      let best = null;
      for (let k = 0; k < 32; k++) {
        const a = k / 32 * Math.PI * 2, dx = Math.cos(a), dz = Math.sin(a);
        let shore = null; for (let r = 0; r <= 700; r += 20) if (I.isSea(ax + dx * r, az + dz * r)) { shore = r; break; }
        if (shore == null) continue;
        let ok = 0; for (const r of [100, 230, 350, 500, 750, 1000]) { if (I.isSea(ax + dx * (shore + r), az + dz * (shore + r))) ok++; else break; }
        if (!best || ok > best.ok || ok === best.ok && shore < best.shore) best = { ok, dx, dz, shore };
      }
      if (!best || best.ok < 4) continue;
      // 230 m out from the water's edge (along the shore a little, so it isn't dead in line with the beach)
      const off = best.shore + 230, x = ax + best.dx * off - best.dz * 40, z = az + best.dz * off + best.dx * 40;
      if (!I.isSea(x, z)) continue;
      out.push({ id, x, z, h: Math.atan2(best.dz, best.dx) + Math.PI * 0.6, ax: x, az: z, obj: null, seed: out.length * 1.7 });
    }
    return out;
  }
  // (boat.js) is (x, z) inside one of their hulls? a tapering box: full beam aft, coming to a point at the bow
  blocks(x, z) {
    for (const Y of this.list || []) {
      const dx = x - Y.x, dz = z - Y.z; if (dx * dx + dz * dz > 120) continue;
      const c = Math.cos(Y.h), s = Math.sin(Y.h), al = dx * c + dz * s, si = -dx * s + dz * c, L = YACHT.len / 2;
      if (Math.abs(al) > L) continue;
      const half = YACHT.beam / 2 * (al > 2 ? Math.max(0.15, 1 - (al - 2) / (L - 2)) : 1);
      if (Math.abs(si) < half) return true;
    }
    return false;
  }
  update(dt) {
    const G = this.G; if (!G.island?.isSea) return;
    if (!this.list) this.list = this.plan();
    const cam = G.camera.position, sea = G.island.seaY ?? 12, t = U.t?.value ?? G.time ?? 0, rain = U.rain?.value ?? 0;
    const w = U.wind?.value, wa = w ? Math.atan2(w.y, w.x) : 0;
    for (const Y of this.list) {
      const d = Math.hypot(Y.x - cam.x, Y.z - cam.z);
      if (d > SHOW) { if (Y.obj) Y.obj.visible = false; continue; }
      if (!Y.obj) {
        const src = this.load(); if (!src) continue;
        Y.obj = new THREE.Group(); const m = src.clone(true); m.position.y = -YACHT.keel; Y.obj.add(m);
        Y.obj.rotation.order = 'YXZ'; G.scene.add(Y.obj);
      }
      // it lies to its anchor, the bow into the wind, swinging slowly about the chain (the hull's 25 m downwind of it)
      const want = wa + Math.PI + Math.sin(t * 0.021 + Y.seed) * 0.35;
      Y.h += angDiff(want, Y.h) * Math.min(1, dt * 0.02);
      Y.x = Y.ax - Math.cos(Y.h) * 25; Y.z = Y.az - Math.sin(Y.h) * 25;
      const c = Math.cos(Y.h), s = Math.sin(Y.h);
      const hB = seaHeight(Y.x + c * 7, Y.z + s * 7, t, rain), hS = seaHeight(Y.x - c * 7, Y.z - s * 7, t, rain);
      const hR = seaHeight(Y.x - s * 2.2, Y.z + c * 2.2, t, rain), hL = seaHeight(Y.x + s * 2.2, Y.z - c * 2.2, t, rain);
      const o = Y.obj; o.visible = true;
      o.position.set(Y.x, sea + (hB + hS) * 0.5 * 0.8, Y.z);
      // (a big heavy hull: it barely follows the short swell; a slow roll of its own)
      o.rotation.set(Math.atan2(hL - hR, 4.4) * 0.35 + Math.sin(t * 0.6 + Y.seed) * 0.012, -Y.h, Math.atan2(hB - hS, 14) * 0.5, 'YXZ');
    }
  }
}
