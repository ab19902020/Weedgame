// Sonning House's lane (v1.7.3): a proper tarmac road from the estate's gate apron out to Charvil Lane, the nearest
// main road. The estate sits in fields, and the map has only a farm track and a service road past it, so the house
// had no road worth the name. It follows the line of that track, the service road and Broadmoor Lane: it is laid
// over them on the ground, 6 m wide with white edge lines, and it is paved for grip and clear of grass and trees.
// Heights follow the map's own ground, sampled once each tile under it has loaded (until then it waits hidden).
// (v1.7.16) It was bumpy: the tarmac followed every 4 m triangle of the map's ground (the highest point under each
// vertex), and a car on it drove on the raw ground itself. Now the road has its own smooth long profile (the ground's
// highest points along it, rolled out over 6 m and averaged over 26 m), flat across, with a grass verge on each side
// running down (or up) to the fields; the ground wraps (sonning.js) give a car and a walker that profile, so what you
// drive on is what you see. It's drawn on the map and the minimap as a minor road (G.mapLines, mapView.js).
import * as THREE from 'three/webgpu';
import { positionWorld, vec3, int, mix, float, uv, fract, step } from 'three/tsl';
import { L as LAYER, sAlbedo, groundUV } from './surfaces.js';

// the centreline, estate-local metres (x east, z south from the house's hall), smoothed and every 4 m: from the end
// of the apron (162, -3) east to the track, along it and the service road, then down Broadmoor Lane to Charvil Lane
const ROUTE = [[162,-3],[166,-3],[170,-3],[174,-2.9],[178,-2.8],[182,-2.6],[186,-2.3],[190,-2],[194,-1.7],[197.9,-1.3],[201.9,-0.9],[205.9,-0.5],[209.8,0.1],[213.3,2.1],[216.4,4.7],[219.3,7.3],[222.3,10],[225.3,12.7],[228.3,15.3],[231.3,18],[234.3,20.6],[237.3,23.3],[240.3,25.9],[243.3,28.6],[246.3,31.2],[249.3,33.9],[252.3,36.5],[255.2,39.2],[258.2,41.8],[261.2,44.5],[264.2,47.1],[267.2,49.8],[270.2,52.4],[273.2,55.1],[276.2,57.8],[279.2,60.4],[282.2,63.1],[285.2,65.7],[288.2,68.4],[291.2,71],[294.2,73.7],[297.2,76.3],[300.2,79],[303.2,81.6],[306.2,84.3],[309.2,86.9],[312.2,89.6],[315.2,92.2],[318.2,94.9],[321.2,97.5],[324.1,100.2],[327.1,102.8],[330.1,105.5],[333.1,108.1],[336.1,110.8],[339.1,113.4],[342.1,116.1],[345.1,118.7],[348.1,121.4],[351.1,124],[354.1,126.7],[357.1,129.3],[360.1,132],[363.1,134.6],[366.1,137.3],[369.1,139.9],[372.1,142.6],[375.1,145.2],[378.1,147.9],[381.1,150.5],[384.1,153.2],[387.1,155.8],[390.1,158.5],[393,161.1],[395.8,164],[396.4,167.8],[394.6,171.4],[392.6,174.8],[390.5,178.2],[388.4,181.6],[386.4,185.1],[384.3,188.5],[382.3,191.9],[380.2,195.4],[378.2,198.8],[376.1,202.2],[374.1,205.7],[372,209.1],[370,212.5],[368,216],[366.2,219.6],[364.7,223.3],[363.1,227],[361.6,230.7],[360,234.4],[358.5,238.1],[357,241.7],[355.4,245.4],[353.9,249.1],[352.3,252.8],[350.8,256.5],[349.2,260.2],[347.6,263.9],[345.9,267.5],[344,271],[342.2,274.5],[340.3,278.1],[338.4,281.6],[336.5,285.1],[334.6,288.7],[332.8,292.2],[330.9,295.7],[329,299.2],[327.1,302.8],[325.2,306.3],[323.3,309.8],[321.5,313.4],[319.6,316.9],[317.7,320.4],[315.8,324],[313.9,327.5],[312,331],[310.2,334.5],[308.3,338.1],[306.5,341.7],[305.5,345.5],[305.4,349.5],[305.4,353.5],[305.8,357.5],[306.8,361.4],[308.1,365.2],[309.4,368.9],[310.7,372.7],[312,376.5],[313.3,380.3],[314.6,384.1],[315.9,387.9],[317.2,391.6],[318.5,395.4],[319.8,399.2],[321,403],[322.3,406.8],[323.6,410.6],[324.9,414.3],[326.2,418.1],[327.5,421.9],[328.8,425.7],[329.9,429.6],[330.3,433.5],[330.2,437.5],[330.1,441.5],[330,445.5],[329.9,449.5],[329.8,453.5],[329.8,457.5],[329.9,461.5],[330,465.5],[330,466.4]];
const LIFT = 0.1;                                     // over the map's ground
const CELL = 16, CHUNK = 16;
const DIL = 3, BOX1 = 6, BOX2 = 4, SM = DIL + BOX1 + BOX2;   // the profile's roll-out and averages (cross-sections)

// (v1.7.16) a road the game lays itself over the map's ground, Sonning House's lane its first: the circuit and its access
// road (circuit.js) are the same thing, wider, the circuit a closed loop with kerbs. Options: half (half the tarmac's
// width), lines (each painted line's pair of offsets), verge (the grass each side down to the field), closed (a loop),
// kerbs (red and white kerbs on the bends), name and kind (on the map: G.mapLines), id
export class LaidRoad {
  constructor(G, P, o = {}) {
    this.G = G; this.o = o;
    const HALF = this.HALF = o.half ?? 3, n = P.length, closed = this.closed = !!o.closed;
    this.VERGE = o.verge ?? 1.6; this.LINES = o.lines ?? [[-HALF + 0.15, -HALF + 0.3], [HALF - 0.3, HALF - 0.15]];
    // the tarmac's columns across, at most 1.5 m apart
    const nc = Math.max(2, Math.ceil(HALF * 2 / 1.5)); this.TAR = Array.from({ length: nc + 1 }, (_, j) => -HALF + j * 2 * HALF / nc);
    const at = this.at = i => closed ? ((i % n) + n) % n : Math.max(0, Math.min(n - 1, i));
    // tangents and normals at each centreline point
    this.P = P; this.N = P.map((p, i) => { const a = P[at(i - 1)], b = P[at(i + 1)], dx = b[0] - a[0], dz = b[1] - a[1], l = Math.hypot(dx, dz) || 1; return [-dz / l, dx / l]; });
    // the distance along, for the kerbs' stripes
    this.S = new Float32Array(n + 1); for (let i = 1; i <= n; i++) this.S[i] = this.S[i - 1] + Math.hypot(P[at(i)][0] - P[i - 1][0], P[at(i)][1] - P[i - 1][1]);
    const reach = HALF + this.VERGE + 2;
    let x0 = 1e9, z0 = 1e9, x1 = -1e9, z1 = -1e9;
    for (const [x, z] of P) { x0 = Math.min(x0, x); z0 = Math.min(z0, z); x1 = Math.max(x1, x); z1 = Math.max(z1, z); }
    this.box = [x0 - reach - 2, z0 - reach - 2, x1 + reach + 2, z1 + reach + 2];
    // a grid of the segments, for the "is this on the road?" asks (grass, landcover, the trees in the way)
    this.grid = new Map(); this.nSeg = closed ? n : n - 1;
    for (let i = 0; i < this.nSeg; i++) {
      const [ax, az] = P[i], [bx, bz] = P[at(i + 1)];
      for (let cx = Math.floor((Math.min(ax, bx) - reach) / CELL); cx <= Math.floor((Math.max(ax, bx) + reach) / CELL); cx++)
        for (let cz = Math.floor((Math.min(az, bz) - reach) / CELL); cz <= Math.floor((Math.max(az, bz) + reach) / CELL); cz++) {
          const k = cx * 100003 + cz; if (!this.grid.has(k)) this.grid.set(k, []); this.grid.get(k).push(i);
        }
    }
    this.done = new Uint8Array(n);                    // each cross-section's heights taken from a loaded tile
    this.built = new Uint8Array(Math.ceil(this.nSeg / CHUNK));
    this.mats = [this._material(false), this._material(true), this._verge(), o.kerbs ? this._kerb() : null];
    this.top = new Float32Array(n).fill(NaN);         // each cross-section's highest ground under the road
    this.edge = [new Float32Array(n).fill(NaN), new Float32Array(n).fill(NaN)];   // the ground at the verges' outer edges
    this.prof = new Float32Array(n).fill(NaN);        // the road's smooth long profile (without the lift)
    // the bends, for the kerbs: each section's turn over 12 m either side (radians per metre)
    if (o.kerbs) {
      const hd = i => { const a = P[at(i)], b = P[at(i + 1)]; return Math.atan2(b[1] - a[1], b[0] - a[0]); };
      const step = this.S[n] / n, w = Math.max(1, Math.round(12 / step));
      this.bend = new Int8Array(n);
      for (let i = 0; i < n; i++) { let d = hd(i + w) - hd(i - w); d = Math.atan2(Math.sin(d), Math.cos(d)); const k = d / (2 * w * step); this.bend[i] = Math.abs(k) > 0.008 ? Math.sign(k) : 0; }
    }
    // on the map and the minimap
    if (o.kind !== false) (G.mapLines ||= []).push({ pts: closed ? [...P, P[0]] : P, kind: o.kind || 'C', name: o.name || '' });
    this.group = new THREE.Group(); this.group.name = 'laid-road-' + (o.id || 'road');
    G.scene.add(this.group);
    this._t = 0;
  }
  _material(paint) {
    const m = new THREE.MeshStandardNodeMaterial({ roughness: paint ? 0.75 : 0.92, metalness: 0, polygonOffset: true, polygonOffsetFactor: paint ? -2 : -1, polygonOffsetUnits: paint ? -4 : -2 });
    const tex = sAlbedo(int(LAYER.asphalt), groundUV(positionWorld));
    // a dark, even private-road tarmac with the map's grain in it; the lines thermoplastic white over the grain
    // (v1.7.19: o.dark, the circuit's: a darker, smoother racing tarmac and brighter lines)
    m.colorNode = paint ? mix(vec3(0.78, 0.78, 0.74), tex, float(this.o.dark ? 0.08 : 0.18)) : tex.mul(this.o.dark ? vec3(0.5, 0.5, 0.53) : vec3(0.82, 0.82, 0.84));
    return m;
  }
  _verge() {
    const m = new THREE.MeshStandardNodeMaterial({ roughness: 0.95, metalness: 0, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -2 });
    m.colorNode = sAlbedo(int(LAYER.grass), groundUV(positionWorld)).mul(vec3(0.92, 0.95, 0.88));
    // (v1.7.19: o.dark, the circuit's: mown green grass in stripes 6 m long, not the fields' dry verge)
    if (this.o.dark) m.colorNode = sAlbedo(int(LAYER.grass), groundUV(positionWorld)).mul(vec3(0.5, 0.86, 0.4)).mul(mix(float(1), float(0.84), step(0.5, fract(uv().x.div(12)))));
    return m;
  }
  // red and white kerb blocks, 3 m each along (the strip's uv: metres along, across)
  _kerb() {
    const m = new THREE.MeshStandardNodeMaterial({ roughness: 0.7, metalness: 0, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -6 });
    const red = step(float(0.5), fract(uv().x.div(3)));
    m.colorNode = mix(vec3(0.92, 0.92, 0.9), vec3(0.78, 0.06, 0.05), red);
    return m;
  }
  // the smooth profile at i, once every cross-section it draws on is measured (NaN until then)
  _profile(i) {
    const n = this.P.length, T = this.top;
    i = this.at(i);
    if (!isNaN(this.prof[i])) return this.prof[i];
    for (let j = i - SM; j <= i + SM; j++) if (isNaN(T[this.at(j)])) return NaN;
    const cl = this.at;
    const dil = j => { let m = -Infinity; for (let k = j - DIL; k <= j + DIL; k++) m = Math.max(m, T[cl(k)]); return m; };
    const b1 = j => { let s = 0; for (let k = j - BOX1; k <= j + BOX1; k++) s += dil(cl(k)); return s / (2 * BOX1 + 1); };
    let s = 0; for (let k = i - BOX2; k <= i + BOX2; k++) s += b1(cl(k));
    return (this.prof[i] = s / (2 * BOX2 + 1));
  }
  // a stretch of ribbon (cross-sections i0..i1), its columns at these offsets from the centreline, as its own mesh
  _strip(offs, mat, i0, i1, ys) {
    const n = i1 - i0 + 1, c = offs.length, pos = new Float32Array(n * c * 3), nor = new Float32Array(n * c * 3), uvs = new Float32Array(n * c * 2), idx = [];
    for (let i = 0; i < n; i++) for (let j = 0; j < c; j++) {
      const k = i0 + i, q = this.at(k), [x, z] = this.P[q], [nx, nz] = this.N[q];
      pos.set([x + nx * offs[j], ys[k][j], z + nz * offs[j]], (i * c + j) * 3); nor[(i * c + j) * 3 + 1] = 1;
      uvs[(i * c + j) * 2] = this.S[k] ?? 0; uvs[(i * c + j) * 2 + 1] = offs[j];
    }
    // (wound to face up: the columns run to the left of the way along)
    for (let i = 0; i < n - 1; i++) for (let j = 0; j < c - 1; j++) { const a = i * c + j, b = a + 1, d = a + c, e = d + 1; idx.push(a, b, d, b, e, d); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.BufferAttribute(nor, 3)); g.setAttribute('uv', new THREE.BufferAttribute(uvs, 2)); g.setIndex(idx);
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
      const [ax, az] = this.P[i], [bx, bz] = this.P[this.at(i + 1)], dx = bx - ax, dz = bz - az, l2 = dx * dx + dz * dz || 1;
      const t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / l2)), d = Math.hypot(ax + dx * t - x, az + dz * t - z);
      if (d < best) best = d;
    }
    return best;
  }
  on(x, z, pad = 0) { return this.dist(x, z) < this.HALF + pad; }
  // the nearest segment's index, how far along it (0-1) and the distance to it, or null off the lane's grid
  near(x, z) {
    const b = this.box; if (x < b[0] || x > b[2] || z < b[1] || z > b[3]) return null;
    const L = this.grid.get(Math.floor(x / CELL) * 100003 + Math.floor(z / CELL)); if (!L) return null;
    let best = Infinity, bi = -1, bt = 0;
    for (const i of L) {
      const [ax, az] = this.P[i], [bx, bz] = this.P[this.at(i + 1)], dx = bx - ax, dz = bz - az, l2 = dx * dx + dz * dz || 1;
      const t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / l2)), d = Math.hypot(ax + dx * t - x, az + dz * t - z);
      if (d < best) { best = d; bi = i; bt = t; }
    }
    return bi < 0 ? null : (this._nr ||= {}, this._nr.i = bi, this._nr.t = bt, this._nr.d = best, this._nr);
  }
  // the surface there (the road's own profile and the lift; across the verge, down to the ground g), or null off it
  // (or not measured yet: then the ground and the lift on the road)
  surface(x, z, g) {
    if (g == null) return null;
    const HALF = this.HALF, VERGE = this.VERGE;
    const N = this.near(x, z); if (!N || N.d > HALF + VERGE) return null;
    const a = this.prof[N.i], b = this.prof[this.at(N.i + 1)];
    if (isNaN(a) || isNaN(b)) return N.d < HALF + 0.3 ? g + LIFT : null;
    const h = a + (b - a) * N.t + LIFT;
    if (N.d <= HALF + 0.3) return h;
    const k = (N.d - HALF - 0.3) / (VERGE - 0.3);
    return h + (g - h) * k;
  }
  ground(x, z, g) { return this.surface(x, z, g); }
  update(dt) {
    if ((this._t -= dt) > 0) return; this._t = 0.5;
    const T = this.G.tiles; if (!T?.terrain) return;
    const n = this.P.length, HALF = this.HALF, VERGE = this.VERGE, TAR = this.TAR;
    let all = true;
    for (let i = 0; i < n; i++) {
      if (this.done[i]) continue;
      const [x, z] = this.P[i], [nx, nz] = this.N[i];
      // the highest ground within a metre along and 0.75 m across of each column (a bump between two of the map's
      // samples doesn't come up through the tarmac), and the ground at the verges' outer edges
      let m = -Infinity, ok = true;
      for (const o of TAR) { for (const a of [-1, 0, 1]) for (const b of [-0.75, 0, 0.75]) { const h = T.terrain(x + nx * (o + b) - nz * a, z + nz * (o + b) + nx * a); if (h == null) { ok = false; break; } if (h > m) m = h; } if (!ok) break; }
      const e0 = ok ? T.terrain(x - nx * (HALF + VERGE), z - nz * (HALF + VERGE)) : null, e1 = ok ? T.terrain(x + nx * (HALF + VERGE), z + nz * (HALF + VERGE)) : null;
      if (!ok || e0 == null || e1 == null) { all = false; continue; }
      this.top[i] = m; this.edge[0][i] = e0; this.edge[1][i] = e1; this.done[i] = 1;
    }
    // each stretch of CHUNK sections drawn once its profile is known (the sections either side of it measured too)
    const strips = [[TAR, 0, 0], ...this.LINES.map(o => [o, 1, 0.012])], at = this.at;
    for (let c = 0; c < this.built.length; c++) {
      if (this.built[c]) continue;
      const i0 = c * CHUNK, i1 = Math.min(this.nSeg, i0 + CHUNK);
      let ready = true; for (let i = i0; i <= i1; i++) if (isNaN(this._profile(i))) { ready = false; break; }
      if (!ready) continue;
      this.built[c] = 1;
      const ys = [], pr = i => this.prof[at(i)];
      for (const [offs, mi, up] of strips) { for (let i = i0; i <= i1; i++) ys[i] = offs.map(() => pr(i) + LIFT + up); this._strip(offs, this.mats[mi], i0, i1, ys); }
      // the verges: from the tarmac's edge (a touch under it) out to the field
      for (let i = i0; i <= i1; i++) ys[i] = [this.edge[0][at(i)] - 0.04, pr(i) + LIFT - 0.02];
      this._strip([-HALF - VERGE, -HALF], this.mats[2], i0, i1, ys);
      for (let i = i0; i <= i1; i++) ys[i] = [pr(i) + LIFT - 0.02, this.edge[1][at(i)] - 0.04];
      this._strip([HALF, HALF + VERGE], this.mats[2], i0, i1, ys);
      // the kerbs on the bends: on the inside and the outside, each run of bend its own strip
      if (this.bend) for (let i = i0; i < i1;) {
        if (!this.bend[at(i)]) { i++; continue; }
        let j = i; while (j < i1 && this.bend[at(j)]) j++;
        if (j > i) for (const offs of [[-HALF - 1.1, -HALF + 0.05], [HALF - 0.05, HALF + 1.1]]) { for (let k = i; k <= j; k++) ys[k] = offs.map(() => pr(k) + LIFT + 0.02); this._strip(offs, this.mats[3], i, j, ys); }
        i = j;
      }
    }
    if (all && this.built.every(v => v)) this._t = 1e9;
  }
}

// Sonning House's lane: from the estate's apron out to Charvil Lane (every 2 m: the route's 4 m points and the
// midpoints between them, so the tarmac follows the ground closely)
export class SonningLane extends LaidRoad {
  constructor(G, OX, OZ) {
    const P = ROUTE.flatMap(([x, z], i) => { const p = [x + OX, z + OZ], q = ROUTE[i + 1]; return q ? [p, [(x + q[0]) / 2 + OX, (z + q[1]) / 2 + OZ]] : [p]; });
    super(G, P, { half: 3, lines: [[-2.85, -2.7], [2.7, 2.85]], verge: 1.6, kind: 'C', name: 'Sonning House', id: 'sonning' });
  }
}
