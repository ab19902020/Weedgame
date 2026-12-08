// Sonning House's lane (v1.7.3): a proper tarmac road from the estate's gate apron out to Charvil Lane, the nearest
// main road. The estate sits in fields, and the map has only a farm track and a service road past it, so the house
// had no road worth the name. It follows the line of that track, the service road and Broadmoor Lane: it is laid
// over them on the ground, 6 m wide with white edge lines, and it is paved for grip and clear of grass and trees.
// Heights follow the map's own ground, sampled once each tile under it has loaded (until then it waits hidden).
import * as THREE from 'three/webgpu';
import { positionWorld, vec3, int, mix, float } from 'three/tsl';
import { L as LAYER, sAlbedo, groundUV } from './surfaces.js';

// the centreline, estate-local metres (x east, z south from the house's hall), smoothed and every 4 m: from the end
// of the apron (162, -3) east to the track, along it and the service road, then down Broadmoor Lane to Charvil Lane
const ROUTE = [[162,-3],[166,-3],[170,-3],[174,-2.9],[178,-2.8],[182,-2.6],[186,-2.3],[190,-2],[194,-1.7],[197.9,-1.3],[201.9,-0.9],[205.9,-0.5],[209.8,0.1],[213.3,2.1],[216.4,4.7],[219.3,7.3],[222.3,10],[225.3,12.7],[228.3,15.3],[231.3,18],[234.3,20.6],[237.3,23.3],[240.3,25.9],[243.3,28.6],[246.3,31.2],[249.3,33.9],[252.3,36.5],[255.2,39.2],[258.2,41.8],[261.2,44.5],[264.2,47.1],[267.2,49.8],[270.2,52.4],[273.2,55.1],[276.2,57.8],[279.2,60.4],[282.2,63.1],[285.2,65.7],[288.2,68.4],[291.2,71],[294.2,73.7],[297.2,76.3],[300.2,79],[303.2,81.6],[306.2,84.3],[309.2,86.9],[312.2,89.6],[315.2,92.2],[318.2,94.9],[321.2,97.5],[324.1,100.2],[327.1,102.8],[330.1,105.5],[333.1,108.1],[336.1,110.8],[339.1,113.4],[342.1,116.1],[345.1,118.7],[348.1,121.4],[351.1,124],[354.1,126.7],[357.1,129.3],[360.1,132],[363.1,134.6],[366.1,137.3],[369.1,139.9],[372.1,142.6],[375.1,145.2],[378.1,147.9],[381.1,150.5],[384.1,153.2],[387.1,155.8],[390.1,158.5],[393,161.1],[395.8,164],[396.4,167.8],[394.6,171.4],[392.6,174.8],[390.5,178.2],[388.4,181.6],[386.4,185.1],[384.3,188.5],[382.3,191.9],[380.2,195.4],[378.2,198.8],[376.1,202.2],[374.1,205.7],[372,209.1],[370,212.5],[368,216],[366.2,219.6],[364.7,223.3],[363.1,227],[361.6,230.7],[360,234.4],[358.5,238.1],[357,241.7],[355.4,245.4],[353.9,249.1],[352.3,252.8],[350.8,256.5],[349.2,260.2],[347.6,263.9],[345.9,267.5],[344,271],[342.2,274.5],[340.3,278.1],[338.4,281.6],[336.5,285.1],[334.6,288.7],[332.8,292.2],[330.9,295.7],[329,299.2],[327.1,302.8],[325.2,306.3],[323.3,309.8],[321.5,313.4],[319.6,316.9],[317.7,320.4],[315.8,324],[313.9,327.5],[312,331],[310.2,334.5],[308.3,338.1],[306.5,341.7],[305.5,345.5],[305.4,349.5],[305.4,353.5],[305.8,357.5],[306.8,361.4],[308.1,365.2],[309.4,368.9],[310.7,372.7],[312,376.5],[313.3,380.3],[314.6,384.1],[315.9,387.9],[317.2,391.6],[318.5,395.4],[319.8,399.2],[321,403],[322.3,406.8],[323.6,410.6],[324.9,414.3],[326.2,418.1],[327.5,421.9],[328.8,425.7],[329.9,429.6],[330.3,433.5],[330.2,437.5],[330.1,441.5],[330,445.5],[329.9,449.5],[329.8,453.5],[329.8,457.5],[329.9,461.5],[330,465.5],[330,466.4]];
const HALF = 3.0;                                     // half the carriageway
const LIFT = 0.1;                                     // over the map's ground
// across the road: the tarmac's columns, and each edge line's pair (white, inside the edge)
const TAR = [-HALF, -1.5, 0, 1.5, HALF], LINES = [[-2.85, -2.7], [2.7, 2.85]];
const CELL = 16, CHUNK = 16;

export class SonningLane {
  constructor(G, OX, OZ) {
    this.G = G;
    // (every 2 m: the route's 4 m points and the midpoints between them, so the tarmac follows the ground closely)
    const P = ROUTE.flatMap(([x, z], i) => { const p = [x + OX, z + OZ], q = ROUTE[i + 1]; return q ? [p, [(x + q[0]) / 2 + OX, (z + q[1]) / 2 + OZ]] : [p]; }), n = P.length;
    // tangents and normals at each centreline point
    this.P = P; this.N = P.map((p, i) => { const a = P[Math.max(0, i - 1)], b = P[Math.min(n - 1, i + 1)], dx = b[0] - a[0], dz = b[1] - a[1], l = Math.hypot(dx, dz) || 1; return [-dz / l, dx / l]; });
    let x0 = 1e9, z0 = 1e9, x1 = -1e9, z1 = -1e9;
    for (const [x, z] of P) { x0 = Math.min(x0, x); z0 = Math.min(z0, z); x1 = Math.max(x1, x); z1 = Math.max(z1, z); }
    this.box = [x0 - 8, z0 - 8, x1 + 8, z1 + 8];
    // a grid of the segments, for the "is this on the lane?" asks (grass, landcover, the trees in the way)
    this.grid = new Map();
    for (let i = 0; i < n - 1; i++) {
      const [ax, az] = P[i], [bx, bz] = P[i + 1];
      for (let cx = Math.floor((Math.min(ax, bx) - 6) / CELL); cx <= Math.floor((Math.max(ax, bx) + 6) / CELL); cx++)
        for (let cz = Math.floor((Math.min(az, bz) - 6) / CELL); cz <= Math.floor((Math.max(az, bz) + 6) / CELL); cz++) {
          const k = cx * 100003 + cz; if (!this.grid.has(k)) this.grid.set(k, []); this.grid.get(k).push(i);
        }
    }
    this.done = new Uint8Array(n);                    // each cross-section's heights taken from a loaded tile
    this.H = new Map();                               // per strip (its offsets): each cross-section's heights
    this.built = new Uint8Array(Math.ceil((n - 1) / CHUNK));
    this.mats = [this._material(false), this._material(true)];
    this.group = new THREE.Group(); this.group.name = 'sonning-lane';
    G.scene.add(this.group);
    this._t = 0;
  }
  _material(paint) {
    const m = new THREE.MeshStandardNodeMaterial({ roughness: paint ? 0.75 : 0.92, metalness: 0, polygonOffset: true, polygonOffsetFactor: paint ? -2 : -1, polygonOffsetUnits: paint ? -4 : -2 });
    const tex = sAlbedo(int(LAYER.asphalt), groundUV(positionWorld));
    // a dark, even private-road tarmac with the map's grain in it; the lines thermoplastic white over the grain
    m.colorNode = paint ? mix(vec3(0.78, 0.78, 0.74), tex, float(0.18)) : tex.mul(vec3(0.82, 0.82, 0.84));
    return m;
  }
  // a stretch of ribbon (cross-sections i0..i1), its columns at these offsets from the centreline, as its own mesh
  _strip(offs, mat, i0, i1, ys) {
    const n = i1 - i0 + 1, c = offs.length, pos = new Float32Array(n * c * 3), nor = new Float32Array(n * c * 3), idx = [];
    for (let i = 0; i < n; i++) for (let j = 0; j < c; j++) {
      const k = i0 + i, [x, z] = this.P[k], [nx, nz] = this.N[k];
      pos.set([x + nx * offs[j], ys[k][j], z + nz * offs[j]], (i * c + j) * 3); nor[(i * c + j) * 3 + 1] = 1;
    }
    // (wound to face up: the columns run to the left of the way along)
    for (let i = 0; i < n - 1; i++) for (let j = 0; j < c - 1; j++) { const a = i * c + j, b = a + 1, d = a + c, e = d + 1; idx.push(a, b, d, b, e, d); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.BufferAttribute(nor, 3)); g.setIndex(idx);
    g.computeBoundingSphere();
    const m = new THREE.Mesh(g, mat); m.receiveShadow = true; m.matrixAutoUpdate = false;
    this.group.add(m); return m;
  }
  // nearest distance from (x, z) to the centreline (Infinity off the lane's grid)
  dist(x, z) {
    const b = this.box; if (x < b[0] || x > b[2] || z < b[1] || z > b[3]) return Infinity;
    const L = this.grid.get(Math.floor(x / CELL) * 100003 + Math.floor(z / CELL)); if (!L) return Infinity;
    let best = Infinity;
    for (const i of L) {
      const [ax, az] = this.P[i], [bx, bz] = this.P[i + 1], dx = bx - ax, dz = bz - az, l2 = dx * dx + dz * dz || 1;
      const t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / l2)), d = Math.hypot(ax + dx * t - x, az + dz * t - z);
      if (d < best) best = d;
    }
    return best;
  }
  on(x, z, pad = 0) { return this.dist(x, z) < HALF + pad; }
  // the road's surface height there (the map's ground and the lift), or null off it
  ground(x, z, g) { return g != null && this.on(x, z, 0.3) ? g + LIFT : null; }
  update(dt) {
    if ((this._t -= dt) > 0) return; this._t = 0.5;
    const T = this.G.tiles; if (!T?.terrain) return;
    const n = this.P.length, strips = [[TAR, 0, 0], ...LINES.map(o => [o, 1, 0.012])];
    for (const [offs] of strips) if (!this.H.has(offs)) this.H.set(offs, []);
    let all = true;
    for (let i = 0; i < n; i++) {
      if (this.done[i]) continue;
      const [x, z] = this.P[i], [nx, nz] = this.N[i];
      // a cross-section's heights once its tile is in (and just past its edges: on a bank it sits on the higher side)
      const hs = [];
      for (const o of [-HALF - 0.3, HALF + 0.3]) { const h = T.terrain(x + nx * o, z + nz * o); if (h == null) break; hs.push(h); }
      if (hs.length < 2) { all = false; continue; }
      let ok = true;
      for (const [offs, , up] of strips) {
        // the highest ground within a metre along and 0.75 m across of each vertex: on the map's 4 m ground triangles
        // a bump between two samples otherwise came up through the tarmac
        const row = offs.map(o => { let m = -Infinity; for (const a of [-1, 0, 1]) for (const b of [-0.75, 0, 0.75]) { const h = T.terrain(x + nx * (o + b) - nz * a, z + nz * (o + b) + nx * a); if (h == null) return null; if (h > m) m = h; } return m; });
        if (row.some(h => h == null)) { ok = false; break; }
        this.H.get(offs)[i] = row.map(h => Math.max(h, Math.min(hs[0], hs[1]) - 0.05) + LIFT + up);
      }
      if (ok) this.done[i] = 1; else all = false;
    }
    // each stretch of CHUNK sections drawn once all of it is measured
    for (let c = 0; c < this.built.length; c++) {
      if (this.built[c]) continue;
      const i0 = c * CHUNK, i1 = Math.min(n - 1, i0 + CHUNK);
      let ready = true; for (let i = i0; i <= i1; i++) if (!this.done[i]) { ready = false; break; }
      if (!ready) continue;
      this.built[c] = 1;
      for (const [offs, mi] of strips) this._strip(offs, this.mats[mi], i0, i1, this.H.get(offs));
    }
    if (all && this.built.every(v => v)) this._t = 1e9;
  }
}
