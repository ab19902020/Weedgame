// Street art where you'd find it (v0.96, replacing the v0.85 text tags): the pieces are streetArt.js's — stencils,
// tags, chrome throw-ups and full murals — and they go
//   under the bridges: on the abutment walls facing into the span (tileWorker.js out.abuts), big murals where
//     there's the wall for one, throw-ups and tags where there isn't; stencils on the piers. Under the A329(M) and
//     the roads by the Showcase cinema at Winnersh every abutment has a mural (the best wall in Berkshire for it);
//     elsewhere only in and around the towns, about half of them.
//   on blank side walls in the town centres: now and then a stencil, more rarely a throw-up or a run of tags.
// The escape stencil on Reading Gaol is part of the gaol (readingLandmarks.js).
// Only what's within reach of the focus is in the scene; the pieces share one material each.
import * as THREE from 'three/webgpu';
import { PIECES, STENCILS, MURALS, artMaterial } from './streetArt.js';
import { TOWN_CORES } from './streetDressing.js';

// the underpasses by the Showcase cinema, Winnersh (its building in the map: -2308, -549)
export const SHOWCASE = { x: -2308, z: -549, r: 520 };
const RANGE = 220, MAX = 60;
// nothing painted on the listed buildings: the abbey ruins and the gaol (whose wall has its one piece), the gateway
export const NO_ART = [{ x: -6960, z: -2555, r: 85 }, { x: -7117, z: -2556, r: 16 }, { x: -7120, z: -2436, r: 12 }];
const heritage = (x, z) => NO_ART.some(c => Math.hypot(x - c.x, z - c.z) < c.r);

export function hash2(x, z) {
  let h = (Math.imul(Math.round(x * 2), 374761393) ^ Math.imul(Math.round(z * 2), 668265263)) >>> 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177) >>> 0;
  return (h ^ (h >>> 16)) >>> 0;
}
// how much art a spot gets: 2 by the Showcase, 1 in or near a town, 0 out in the country
export function artZone(x, z) {
  if (Math.hypot(x - SHOWCASE.x, z - SHOWCASE.z) < SHOWCASE.r) return 2;
  for (const c of TOWN_CORES) if (Math.hypot(x - c.x, z - c.z) < c.r + 250) return 1;
  return 0;
}
// what goes on an abutment wall of this width (m) and clear height, or null
export function abutPiece(h, zone, width, clear) {
  if (!zone || clear < 1.4 || width < 2.5) return null;
  if (zone === 1 && h % 100 >= 55) return null;
  if (width >= 6 && clear >= 2.6 && (zone === 2 || h % 3 === 0)) return MURALS[(h >>> 4) % MURALS.length];
  return ['chrome', 'tags', 'chrome', 'tags', STENCILS[(h >>> 7) % 3]][(h >>> 9) % 5];
}

export class Graffiti {
  constructor(G) {
    this.G = G;
    this.group = new THREE.Group(); this.group.name = 'street art'; G.scene?.add?.(this.group);
    this.spots = new Map();     // tile key -> [spot]: { key, piece, x, y, z, nx, nz, w, h }
    this.active = new Map();    // spot key -> mesh
    this.geo = new THREE.PlaneGeometry(1, 1);
    this.scanT = 0; this.lastX = 1e9; this.lastZ = 1e9;
    G.tiles?.listeners?.push((ev, t) => { if (ev === 'load' && t.lod === 0) this.onTile(t); else if (ev === 'unload') this.offTile(t); });
  }
  onTile(t) {
    const D = t.data, ox = D.ox, oz = D.oz, out = [], terr = (x, z) => this.G.tiles.terrain?.(x, z);
    // the bridges' end walls: (x, z, ux, uz, half width, ground at the face, deck underside), tile-local
    const A = D.abuts || [];
    for (let i = 0; i + 6 < A.length; i += 7) {
      const x = A[i] + ox, z = A[i + 1] + oz, ux = A[i + 2], uz = A[i + 3], e = A[i + 4], g = A[i + 5], top = A[i + 6];
      const h = hash2(x, z), zone = artZone(x, z), width = Math.min(16, 2 * e * 0.86), clear = top - g - 0.7;
      const piece = abutPiece(h, zone, width, clear); if (!piece) continue;
      const P = PIECES[piece]; let w = Math.min(width, (clear) * P.aspect), hh = w / P.aspect;
      if (!P.mural) { w = Math.min(w, piece === 'tags' ? 9 : 6); hh = w / P.aspect; }
      out.push({ key: 'a' + Math.round(x * 10) + ',' + Math.round(z * 10), piece, x, z, y: g + 0.35 + hh / 2, nx: ux, nz: uz, w, h: hh });
    }
    // the piers: a stencil on one face of some of them, near the towns
    const Pi = D.piers || [];
    for (let i = 0; i + 7 < Pi.length; i += 8) {
      const x = Pi[i] + ox, z = Pi[i + 1] + oz, h = hash2(x, z); if (!artZone(x, z) || h % 100 >= 30) continue;
      const ux = Pi[i + 2], uz = Pi[i + 3], along = Pi[i + 4], across = Pi[i + 5], gr = terr(x, z); if (gr == null) continue;
      const side = h & 1 ? 1 : -1, nx = -uz * side, nz = ux * side, w = Math.min(1.5, along * 2 * 0.9), hh = w / PIECES.fox.aspect;
      out.push({ key: 'p' + Math.round(x * 10) + ',' + Math.round(z * 10), piece: STENCILS[(h >>> 5) % 3], x: x + nx * across, z: z + nz * across, y: gr + 0.5 + hh / 2, nx, nz, w, h: hh });
    }
    this.spots.set(t.key, out);
  }
  offTile(t) { this.spots.delete(t.key); }
  // blank side walls in the town centres near (fx, fz)
  walls(fx, fz, add) {
    const G = this.G; if (!G.tiles?.buildingsNear) return;
    G.tiles.buildingsNear(fx, fz, 120, (P, s, n, top, base) => {
      if (top - base < 4.5 || n < 3) return;
      let a2 = 0; for (let i = 0, j = n - 1; i < n; j = i++) a2 += P[(s + j) * 2] * P[(s + i) * 2 + 1] - P[(s + i) * 2] * P[(s + j) * 2 + 1];
      const ccw = a2 > 0 ? 1 : -1;
      for (let i = 0, j = n - 1; i < n; j = i++) {
        const ax = P[(s + j) * 2], az = P[(s + j) * 2 + 1], bx = P[(s + i) * 2], bz = P[(s + i) * 2 + 1], ex = bx - ax, ez = bz - az, len = Math.hypot(ex, ez);
        if (len < 6 || len > 22) continue;
        const mx = (ax + bx) / 2, mz = (az + bz) / 2, h = hash2(mx, mz), zone = artZone(mx, mz);
        if (zone !== 1 || h % 1000 >= 45 || heritage(mx, mz)) continue;   // one wall in twenty-odd of the qualifying ones
        const nx = (ccw * ez) / len, nz = (-ccw * ex) / len, g = G.tiles.terrain?.(mx + nx, mz + nz); if (g == null) continue;
        // (a wall onto a road or another building isn't a side wall: its middle needs open ground a few metres out)
        if (G.tiles.insideBuilding?.(mx + nx * 3, mz + nz * 3)) continue;
        const k = (h >>> 6) % 10, piece = k < 6 ? STENCILS[k % 3] : k < 8 ? 'tags' : 'chrome', art = PIECES[piece];
        const w = Math.min(len * 0.6, piece === 'tags' ? 6 : piece === 'chrome' ? 5 : 1.8), hh = w / art.aspect;
        add({ key: 'w' + Math.round(mx * 10) + ',' + Math.round(mz * 10), piece, x: mx, z: mz, y: g + (piece === 'tags' ? 0.9 : 0.6) + hh / 2, nx, nz, w, h: hh });
      }
    });
  }
  show(sp) {
    if (this.active.has(sp.key) || this.active.size >= MAX) return;
    const m = new THREE.Mesh(this.geo, artMaterial(sp.piece));
    m.scale.set(sp.w, sp.h, 1); m.position.set(sp.x + sp.nx * 0.06, sp.y, sp.z + sp.nz * 0.06); m.rotation.y = Math.atan2(sp.nx, sp.nz);
    m.renderOrder = 2; m.receiveShadow = true; m.userData.spot = sp;
    this.group.add(m); this.active.set(sp.key, m);
  }
  update(dt) {
    const G = this.G, f = G.focus || G.brothers?.me; if (!f) return;
    if ((this.scanT -= dt) > 0) return;
    this.scanT = 1.0;
    const fx = f.x, fz = f.z;
    for (const [k, m] of this.active) { const sp = m.userData.spot; if (Math.hypot(sp.x - fx, sp.z - fz) > RANGE + 20) { this.group.remove(m); this.active.delete(k); } }
    if (Math.hypot(fx - this.lastX, fz - this.lastZ) < 15) return;
    this.lastX = fx; this.lastZ = fz;
    const near = [];
    for (const list of this.spots.values()) for (const sp of list) { const d = Math.hypot(sp.x - fx, sp.z - fz); if (d < RANGE) near.push([d, sp]); }
    if (artZone(fx, fz)) this.walls(fx, fz, sp => near.push([Math.hypot(sp.x - fx, sp.z - fz), sp]));
    near.sort((a, b) => a[0] - b[0]);
    for (const [, sp] of near) this.show(sp);
  }
}
