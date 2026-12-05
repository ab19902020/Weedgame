// (v1.3.7) Ladders up the walls of flat-roofed buildings (shops, offices, works, flats with a parapet): a steel access
// ladder bolted to a side or back wall, its rails carried up over the parapet as hoops to hold on to at the top. Cal
// climbs them (parkour.js), and the police on foot use them to come up after him and to get down again (footChase.js).
//
// Each loaded tile picks its own, the same ones every time (from the building's seed): eligible low flat roofs and about one taller roof in three
// between 4 and 24 m up, on a wall at least 4 m long that isn't the shop front. Made into one mesh a tile.
import * as THREE from 'three/webgpu';

const RAIL = 0.42, RUNG = 0.3, OFF = 0.16;     // rail spacing, rung spacing, how far it stands off the wall (m)
const FLAT = new Set([3, 6, 7, 11]);           // building classes drawn with flat roofs and a parapet (tileWorker.js)

export class Ladders {
  constructor(G) {
    this.G = G;
    this.byTile = new Map();
    this.mat = new THREE.MeshStandardMaterial({ color: 0x3b3f44, roughness: 0.55, metalness: 0.7 });
    G.tiles.listeners.push((ev, t) => { if (ev === 'load') this.onLoad(t); else if (ev === 'unload') this.onUnload(t); });
    for (const t of G.tiles.tiles.values()) this.onLoad(t);
  }
  onLoad(t) {
    const previous = this.byTile.get(t.key);
    if (previous?.tile === t) return;
    if (previous) this.onUnload(previous.tile);
    if (!t.col || t.lod) return;
    const { P, col: C, meta: M } = t.col, list = [];
    for (let bi = 0; bi < C.length / 4; bi++) {
      const s = C[bi * 4], n = C[bi * 4 + 1], top = C[bi * 4 + 2], base = C[bi * 4 + 3];
      if (n < 3 || !M) continue;
      const cls = M[bi * 9] % 32, seed = M[bi * 9 + 6] | 0, front = M[bi * 9 + 7], wallH = M[bi * 9 + 8], rise = top - base;
      if (!FLAT.has(cls) || rise < 4 || rise > 24 || Math.abs(rise - wallH) > 0.4 || (rise > 12 && seed % 3 !== 1)) continue;
      // the longest wall that isn't the front (a side or the back) with open ground in front of it (not an alley
      // or a yard shut in by the next building: the police have to be able to get to its foot), a third of the way along
      const cand = [];
      for (let i = 0; i < n; i++) {
        if (i === front) continue;
        const j = (i + 1) % n, l = Math.hypot(P[(s + j) * 2] - P[(s + i) * 2], P[(s + j) * 2 + 1] - P[(s + i) * 2 + 1]);
        if (l >= 4) cand.push([l, i]);
      }
      cand.sort((a, b) => b[0] - a[0]);
      let pick = null;
      for (const [bl, i] of cand) {
        const j = (i + 1) % n, ax = P[(s + i) * 2], az = P[(s + i) * 2 + 1], bx = P[(s + j) * 2], bz = P[(s + j) * 2 + 1];
        const f = 0.3 + (seed % 7) / 7 * 0.4, ux = (bx - ax) / bl, uz = (bz - az) / bl;
        let nx = uz, nz = -ux;   // outward: away from the inside
        const mx = ax + (bx - ax) * f, mz = az + (bz - az) * f;
        if (pointIn(P, s, n, mx + nx * 0.5, mz + nz * 0.5)) { nx = -nx; nz = -nz; }
        let open = true;
        for (const [d, w] of [[1.2, 0], [3, 0], [6, 0], [3, -2], [3, 2]]) if (this.G.tiles.insideBuilding(mx + nx * d + ux * w, mz + nz * d + uz * w, base + 1)) { open = false; break; }
        if (open) { pick = { mx, mz, nx, nz, ux, uz }; break; }
      }
      if (!pick) continue;
      const { mx, mz, nx, nz, ux, uz } = pick;
      const gy = this.G.tiles.ground(mx + nx * 0.6, mz + nz * 0.6, base + 1) ?? base;
      list.push({ x: mx + nx * OFF, z: mz + nz * OFF, wx: mx, wz: mz, nx, nz, ux, uz, base: gy, top, P, s, n, bi, t });
    }
    if (!list.length) { this.byTile.set(t.key, { tile: t, list, mesh: null }); return; }
    const mesh = new THREE.Mesh(build(list), this.mat);
    mesh.castShadow = true; mesh.receiveShadow = true; mesh.name = 'ladders';
    this.G.scene.add(mesh);
    this.byTile.set(t.key, { tile: t, list, mesh });
  }
  onUnload(t) {
    const e = this.byTile.get(t.key); if (!e || e.tile !== t) return;
    if (e.mesh) { e.mesh.removeFromParent(); e.mesh.geometry.dispose(); }
    this.byTile.delete(t.key);
  }
  // the nearest ladder within r of (x, z) that reaches height y (from its foot to the roof); null if none
  near(x, z, y, r = 1) {
    let best = null, bd = r;
    for (const { list } of this.byTile.values()) for (const L of list) {
      if (y < L.base - 0.6 || y > L.top + 0.6) continue;
      const d = Math.hypot(L.x - x, L.z - z); if (d < bd) { bd = d; best = L; }
    }
    return best;
  }
  // a ladder up the building whose footprint holds (x, z) (the roof someone's on), nearest to (fx, fz)
  onBuilding(x, z, y, fx = x, fz = z) {
    let best = null, bd = Infinity;
    for (const { list } of this.byTile.values()) for (const L of list) {
      if (Math.abs(L.top - y) > 1.2 || !pointIn(L.P, L.s, L.n, x, z)) continue;
      const d = Math.hypot(L.x - fx, L.z - fz); if (d < bd) { bd = d; best = L; }
    }
    return best;
  }
  get count() { let k = 0; for (const { list } of this.byTile.values()) k += list.length; return k; }
}

export function pointIn(P, s, n, x, z) {
  let c = false;
  for (let i = 0, j = n - 1; i < n; j = i++) {
    const xi = P[(s + i) * 2], zi = P[(s + i) * 2 + 1], xj = P[(s + j) * 2], zj = P[(s + j) * 2 + 1];
    if ((zi > z) !== (zj > z) && x < (xj - xi) * (z - zi) / (zj - zi) + xi) c = !c;
  }
  return c;
}

// the ladders of a tile as one geometry: two rails from the ground to a metre over the roof edge, bent back over the
// parapet on to the roof (the hoops), rungs every 30 cm, and a bracket to the wall every 2 m
function build(list) {
  const pos = [], nrm = [], idx = [];
  const box = (cx, cy, cz, ax, ay, az, hw, hh, hd) => {
    // a box centred at c with half-sizes along the axes a (across), y (up) and the wall normal d
    const [ux, uz] = ax, [nx, nz] = az, b = pos.length / 3;
    const C = [[-1, -1, -1], [1, -1, -1], [1, 1, -1], [-1, 1, -1], [-1, -1, 1], [1, -1, 1], [1, 1, 1], [-1, 1, 1]];
    for (const f of [[0, 3, 2, 1, 0, 0, -1], [4, 5, 6, 7, 0, 0, 1], [0, 1, 5, 4, 0, -1, 0], [3, 7, 6, 2, 0, 1, 0], [0, 4, 7, 3, -1, 0, 0], [1, 2, 6, 5, 1, 0, 0]]) {
      const k = pos.length / 3;
      for (let q = 0; q < 4; q++) {
        const [a, yv, d] = C[f[q]];
        pos.push(cx + ux * a * hw + nx * d * hd, cy + yv * hh, cz + uz * a * hw + nz * d * hd);
        nrm.push(ux * f[4] + nx * f[6], f[5], uz * f[4] + nz * f[6]);
      }
      if (ux * nz - uz * nx < 0) idx.push(k, k+2, k+1, k, k+3, k+2);
      else idx.push(k, k+1, k+2, k, k+2, k+3);
    }
    void b;
  };
  for (const L of list) {
    const H = L.top - L.base, A = [L.ux, L.uz], N = [L.nx, L.nz], y0 = L.base;
    for (const sd of [-1, 1]) {
      const rx = L.x + L.ux * sd * RAIL / 2, rz = L.z + L.uz * sd * RAIL / 2;
      box(rx, y0 + (H + 1.05) / 2, rz, A, 0, N, 0.025, (H + 1.05) / 2, 0.035);                       // the rail, on up past the edge
      box(rx - L.nx * (OFF + 0.35), y0 + H + 1.05, rz - L.nz * (OFF + 0.35), A, 0, N, 0.025, 0.03, 0.38); // over the parapet
      box(rx - L.nx * (OFF + 0.72), y0 + H + 0.5, rz - L.nz * (OFF + 0.72), A, 0, N, 0.025, 0.55, 0.03);  // and down on to the roof
      for (let y = 1.2; y < H; y += 2) box(rx - L.nx * OFF / 2, y0 + y, rz - L.nz * OFF / 2, A, 0, N, 0.02, 0.02, OFF / 2);   // brackets
    }
    for (let y = 0.3; y < H + 0.9; y += RUNG) box(L.x, y0 + y, L.z, A, 0, N, RAIL / 2, 0.016, 0.018);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(nrm, 3));
  g.setIndex(pos.length / 3 > 65535 ? new THREE.Uint32BufferAttribute(idx, 1) : new THREE.Uint16BufferAttribute(idx, 1));
  g.computeBoundingSphere();
  return g;
}

