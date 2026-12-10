// (v1.7.16) Silverstone Circuit: a Grand Prix track in open farmland east of the county (the island's own fields,
// no houses, no streets: tools/world/place_circuit.mjs found the site), its lap the turtle-drawn Silverstone-style line
// of circuitLayout.js (Abbey, Farm, Village, The Loop, Aintree, the Wellington Straight, Brooklands, Luffield, Woodcote,
// the National Pit Straight, Copse, Maggotts and Becketts, Chapel, the Hangar Straight, Stowe, Vale, Club and the
// Hamilton Straight to the line). The tarmac's a LaidRoad (sonningLane.js): 12 m wide on its own smooth profile, white
// edge lines, red and white kerbs on every bend, a grass run-off each side down to the fields. An access road runs
// from the straight after Copse out to Forest Road, so you can drive there; both are drawn on the map.
//
// By the line: a gantry over the track, a grandstand along the outside of the Hamilton Straight, the pit building on
// the inside, and a board at each named corner. The Grand Prix (racing.js, V.gp): five laps in F1 cars (vehicles.js
// f1), eight on the grid, you sixth. Started from the phone's Races app or the map's blip: you're put in your F1 car on
// the grid (your own car parked by the pits), and set back down by it when it's over.
import * as THREE from 'three/webgpu';
import { closed as layout } from './circuitLayout.js';
import { LaidRoad } from './sonningLane.js';
import { prepare, F1_PAINTS } from './racing.js';
import { Trackside, Acc } from './circuitTrack.js';

// where it is: the lap's middle, its turn (degrees), and the road the access road joins
export const CIRCUIT = { name: 'Silverstone Circuit', cx: 10812, cz: 230, a: 330, road: [10422, -48], laps: 5, prize: 25000 };
const HALF = 6, VERGE = 32, START = 10;   // (v1.7.19: the verge 32 m of mown grass, room for the run-off and the barriers: circuitTrack.js)   // (the line 40 m down the Hamilton Straight: the grid's behind it, on the straight)
const ACCESS_HALF = 3.5;

export class Circuit {
  constructor(G) {
    this.G = G;
    const L = layout(), n = L.pts.length;
    let mx = 0, mz = 0; for (const [x, z] of L.pts) { mx += x; mz += z; } mx /= n; mz /= n;
    const a = CIRCUIT.a * Math.PI / 180, c = Math.cos(a), s = Math.sin(a);
    const W = ([x, z]) => [CIRCUIT.cx + (x - mx) * c - (z - mz) * s, CIRCUIT.cz + (x - mx) * s + (z - mz) * c];
    this.P = L.pts.map(W); this.names = L.names; this.n = n; this.len = L.len;
    this.road = new LaidRoad(G, this.P, { half: HALF, lines: [[-HALF + 0.3, -HALF + 0.45], [HALF - 0.45, HALF - 0.3]], verge: VERGE, closed: true, kerbs: true, dark: true, kind: 'A', name: CIRCUIT.name, id: 'circuit' });
    // the access road: from the nearest straight of the lap to Forest Road, every 3 m, stopping short of its middle
    const P = this.P, w = i => ((i % n) + n) % n, hd = i => { const p = P[w(i)], q = P[w(i + 1)]; return Math.atan2(q[1] - p[1], q[0] - p[0]); };
    const [rx, rz] = CIRCUIT.road; let bi = 0, bd = Infinity;
    for (let i = 0; i < n; i++) { let d = hd(i + 6) - hd(i - 6); d = Math.abs(Math.atan2(Math.sin(d), Math.cos(d))); if (d > 0.05) continue; const dd = Math.hypot(P[i][0] - rx, P[i][1] - rz); if (dd < bd) { bd = dd; bi = i; } }
    this.junction = bi;
    const [jx, jz] = P[bi], ux = (rx - jx) / bd, uz = (rz - jz) / bd, from = HALF - 1, to = bd - 4, AP = [];
    const k = Math.max(2, Math.round((to - from) / 3)); for (let i = 0; i <= k; i++) AP.push([jx + ux * (from + (to - from) * i / k), jz + uz * (from + (to - from) * i / k)]);
    this.access = new LaidRoad(G, AP, { half: ACCESS_HALF, lines: [[-ACCESS_HALF + 0.15, -ACCESS_HALF + 0.3], [ACCESS_HALF - 0.3, ACCESS_HALF - 0.15]], verge: 1.6, kind: 'C', name: 'Circuit Road', id: 'circuit-access' });
    // the gate on Forest Road: where the map's pin and the phone's route take you
    this.gate = { x: AP.at(-1)[0], z: AP.at(-1)[1] };
    this.box = this.road.box;
    this.START = START;
    this.track = new Trackside(this);   // (v1.7.19) run-off, barriers, tyre walls, fences, boards, marshals, grandstands
    this.props = null; this._veg = new Set(); this._vegT = 0;
    this.session = null;
    this.hook();
  }
  // the line's tangent (unit) and right-hand normal at lap point i
  dir(i) { const n = this.n, p = this.P[((i - 1) % n + n) % n], q = this.P[((i + 1) % n + n) % n], dx = q[0] - p[0], dz = q[1] - p[1], l = Math.hypot(dx, dz) || 1; return [dx / l, dz / l, -dz / l, dx / l]; }
  // is (x, z) on the circuit's ground (the tarmac, the run-off, the access road and their verges)?
  covers(x, z, pad = 0) { return this.road.dist(x, z) < HALF + VERGE + pad || this.access.dist(x, z) < ACCESS_HALF + 1.6 + pad; }
  // ---------------------------------------------------------------- the ground: tiles.ground / vehicleGround / landcover, wrapped
  hook() {
    const T = this.G.tiles; if (!T || T._circuit) return; T._circuit = this;
    const g0 = T.ground.bind(T), v0 = T.vehicleGround?.bind(T), lc0 = T.landcover.bind(T), R = this.road, A = this.access;
    // (v1.7.19: the circuit's tarmac first, then the access road's, then the verges: the circuit's verge is 20 m wide now)
    const sf = (x, z, g) => (R.on(x, z, 0.3) ? R.surface(x, z, g) : A.on(x, z, 0.3) ? A.surface(x, z, g) : null) ?? R.surface(x, z, g) ?? A.surface(x, z, g) ?? g;
    T.ground = function (x, z, curY = null) { return sf(x, z, g0(x, z, curY)); };
    if (v0) T.vehicleGround = function (x, z, ref) { return sf(x, z, v0(x, z, ref)); };
    T.landcover = function (x, z) { if (R.on(x, z, 1.2) || A.on(x, z, 0.6)) return 1; return lc0(x, z); };   // (tarmac: no grass, a car's grip)
  }
  // ---------------------------------------------------------------- walls for cars (carPhysics gather): the stand, the pits, the gantry's legs
  gather(v, r, c) {
    const b = this.box; if (v.x < b[0] - 60 || v.x > b[2] + 60 || v.z < b[1] - 60 || v.z > b[3] + 60) return;
    // the map's trees (and anything else standing) where the track is: gone
    for (let i = c.length - 1; i >= 0; i--) {
      const o = c[i];
      if (o.k === 'post' && o.x != null && this.covers(o.x, o.z, 1)) c.splice(i, 1);
      else if (o.b && o.b.ax != null && this.covers((o.b.ax + o.b.bx) / 2, (o.b.az + o.b.bz) / 2, 1)) c.splice(i, 1);
    }
    // (v1.7.19) the barriers and the grandstands round the lap, from the trackside's grid
    if (this.track) for (const w of this.track.near(v.x, v.z, this._near || (this._near = []))) {
      const [ax, az, bx, bz] = w, ex = bx - ax, ez = bz - az, t = Math.max(0, Math.min(1, ((v.x - ax) * ex + (v.z - az) * ez) / (ex * ex + ez * ez || 1)));
      if (Math.hypot(ax + ex * t - v.x, az + ez * t - v.z) < r + 1) c.push({ k: 'wall', P: new Float64Array(w), s: 0, n: 2, T: 0.3 });
    }
    if (this._near) this._near.length = 0;
    if (!this.props) return;
    for (const w of this.props.walls) {
      const [ax, az, bx, bz] = w, ex = bx - ax, ez = bz - az, t = Math.max(0, Math.min(1, ((v.x - ax) * ex + (v.z - az) * ez) / (ex * ex + ez * ez || 1)));
      if (Math.hypot(ax + ex * t - v.x, az + ez * t - v.z) < r + 1) c.push({ k: 'wall', P: new Float64Array(w), s: 0, n: 2, T: 0.3 });
    }
    for (const [x, z, pr] of this.props.posts) if (Math.abs(x - v.x) < r + pr && Math.abs(z - v.z) < r + pr) c.push({ k: 'post', x, z, r: pr });
  }
  // ---------------------------------------------------------------- each frame (app.js): the roads laid as their tiles load, the trees cleared, the props
  update(dt) {
    const me = this.G.brothers?.me; if (!me) return;
    const b = this.box, far = me.x < b[0] - 1500 || me.x > b[2] + 1500 || me.z < b[1] - 1500 || me.z > b[3] + 1500;
    if (far) return;
    this.road.update(dt); this.access.update(dt); this.track?.update();
    if (this.props?.lamps) this.lights();
    if ((this._vegT -= dt) <= 0) { this._vegT = 1; this.hideVeg(); }
    if (!this.props && !isNaN(this.road.prof[START]) && !isNaN(this.road.prof[(START + 30) % this.n])) this.buildProps();
    if (this._race && !this._race._yOk && this.road.built.every(v => v)) this.raceHeights(this._race);
  }
  // the map's trees and bushes where the track and its run-off are (tiles already drawn: their instances squashed)
  hideVeg() {
    const T = this.G.tiles; if (!T?.tiles) return;
    const m = new THREE.Matrix4().makeScale(0, 0, 0), b = this.box;
    for (const t of T.tiles.values()) {
      if (this._veg.has(t) || !t.data) continue;
      const ox = t.data.ox, oz = t.data.oz;
      if (ox > b[2] + 10 || ox + 256 < b[0] - 10 || oz > b[3] + 10 || oz + 256 < b[1] - 10) { this._veg.add(t); continue; }
      if (!t.treeMesh && !t.bushMesh) continue;
      this._veg.add(t);
      if (t.treeMesh && t.trees) t.trees.forEach(([x, z], i) => { if (!this.covers(x, z, 2)) return; for (const im of [t.treeMesh.crowns, t.treeMesh.trunks]) { if (!im) continue; im.setMatrixAt(i, m); im.instanceMatrix.needsUpdate = true; } });
      if (t.bushMesh && t.bushPos) for (let q = 0; q < t.bushPos.length; q += 4) { if (!this.covers(t.bushPos[q], t.bushPos[q + 1], 1)) continue; t.bushMesh.setMatrixAt(t.bushPos[q + 3], m); t.bushMesh.instanceMatrix.needsUpdate = true; }
    }
  }
  // the ground height at (x, z): the laid profile where it's known, else the map's (or the island's) ground
  y(x, z) { const T = this.G.tiles; return T.ground?.(x, z) ?? T.island?.sampleCoast?.(x, z)?.y ?? 0; }
  // ---------------------------------------------------------------- the props by the line
  buildProps() {
    const G = this.G, grp = new THREE.Group(); grp.name = 'circuit-props';
    const walls = [], posts = [];
    const mat = (color, o = {}) => new THREE.MeshStandardNodeMaterial({ color, roughness: o.r ?? 0.8, metalness: o.m ?? 0, ...(o.map ? { map: o.map } : {}) });
    const concrete = mat(0xbfbcb4), white = mat(0xf2f2ee, { r: 0.6 }), dark = mat(0x23262b, { r: 0.5, m: 0.3 }), red = mat(0xc81e1e, { r: 0.6 }), seat = mat(0x1f4fa8, { r: 0.7 }), glass = mat(0x29343d, { r: 0.15, m: 0.6 });
    const box = (w, h, d, m, x, y, z, rot, solid = true) => {
      const o = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); o.position.set(x, y + h / 2, z); o.rotation.y = rot; o.castShadow = o.receiveShadow = true; grp.add(o);
      if (solid) { const c = Math.cos(rot), s = Math.sin(rot), hx = w / 2, hz = d / 2, P = [[-hx, -hz], [hx, -hz], [hx, hz], [-hx, hz]].map(([a, b]) => [x + a * c + b * s, z - a * s + b * c]); for (let k = 0; k < 4; k++) walls.push([...P[k], ...P[(k + 1) % 4]]); }
      return o;
    };
    const textTex = (text, w, h, bg, fg, font) => {
      const cv = document.createElement('canvas'); cv.width = w; cv.height = h; const g = cv.getContext('2d');
      g.fillStyle = bg; g.fillRect(0, 0, w, h); g.fillStyle = fg; g.font = font; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(text, w / 2, h / 2 + 2);
      const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t;
    };
    // the start/finish line: a chequered band across the tarmac at START
    const [tx, tz, nx, nz] = this.dir(START), [sx, sz] = this.P[START], sy = this.road.prof[START] + 0.125, rot = Math.atan2(-tz, tx);   // (rot: the box's x along the track)
    const chq = G.racing?.chequer?.(); if (chq) chq.wrapS = chq.wrapT = THREE.RepeatWrapping;
    const band = new THREE.Mesh(new THREE.PlaneGeometry(HALF * 2, 1.6).rotateX(-Math.PI / 2), new THREE.MeshStandardNodeMaterial({ map: chq || null, color: chq ? 0xffffff : 0xeeeeee, roughness: 0.8, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -8 }));
    band.position.set(sx, sy, sz); band.rotation.y = rot + Math.PI / 2; grp.add(band);
    // the gantry over it: legs outside the run-off's kerb line, a beam with the circuit's name on both faces
    const legOff = HALF + 2.2, beamTex = textTex('SILVERSTONE', 1024, 128, '#0b1d3a', '#ffffff', 'bold 92px Inter, Arial, sans-serif');
    for (const sd of [-1, 1]) { const lx = sx + nx * legOff * sd, lz = sz + nz * legOff * sd; box(0.6, 8, 0.6, dark, lx, this.y(lx, lz) - 0.2, lz, rot); posts.push([lx, lz, 0.45]); }
    box(legOff * 2 + 0.6, 1.4, 0.8, mat(0xffffff, { map: beamTex, r: 0.5 }), sx, sy + 6.6, sz, rot + Math.PI / 2, false);
    // the grandstand on the outside (left) of the Hamilton Straight: eight tiers under a roof, 90 m long
    const stand = (i, side, len, tiers) => {
      const [dx, dz, nx2, nz2] = this.dir(i), [px, pz] = this.P[i], r2 = Math.atan2(-dz, dx), off = (HALF + VERGE + 5) * side;
      const cx = px + nx2 * off, cz = pz + nz2 * off, gy = this.y(cx, cz) - 0.3;
      for (let k = 0; k < tiers; k++) {
        const o = off + side * (k * 1.1 + 0.55), x = px + nx2 * o, z = pz + nz2 * o;
        box(len, 0.5 + k * 0.75, 1.1, concrete, x, gy, z, r2, k === 0);
        box(len - 0.6, 0.35, 0.5, seat, x, gy + 0.5 + k * 0.75, z, r2, false);
        this.track.crowdRow(crowd, x, gy + 0.5 + k * 0.75, z, dx, dz, len - 1, k);
      }
      const bo = off + side * (tiers * 1.1 + 0.3), bx = px + nx2 * bo, bz = pz + nz2 * bo;
      box(len, tiers * 0.75 + 4.2, 0.6, concrete, bx, gy, bz, r2);
      // the roof, cantilevered over the tiers
      const ro = off + side * (tiers * 1.1 / 2), rxp = px + nx2 * ro, rzp = pz + nz2 * ro;
      box(len + 2, 0.35, tiers * 1.1 + 2, white, rxp, gy + tiers * 0.75 + 4.2, rzp, r2, false);
      for (let q = -len / 2 + 4; q <= len / 2 - 4; q += 15) { const fx = bx + dx * q, fz = bz + dz * q; box(0.35, tiers * 0.75 + 4.2, 0.35, white, fx, gy, fz, r2, false); }
      // its name along the roof's fascia
      box(len, 1.1, 0.12, mat(0xffffff, { map: textTex('HAMILTON STRAIGHT · GRANDSTAND', 1536, 96, '#c81e1e', '#ffffff', 'bold 64px Inter, Arial, sans-serif') }), px + nx2 * (off - side * 0.9), gy + tiers * 0.75 + 3.5, pz + nz2 * (off - side * 0.9), r2, false);
    };
    const crowd = new Acc();
    stand(START + 4, -1, 90, 8);
    { const m = crowd.mesh(this.track.mats.crowd, false); if (m) grp.add(m); }
    // the pit building on the inside (right): a long two-storey block with a glass upper floor and garage doors
    {
      const i = START + 2, [dx, dz, nx2, nz2] = this.dir(i), [px, pz] = this.P[i], r2 = Math.atan2(-dz, dx), off = HALF + 21;
      const cx = px + nx2 * off, cz = pz + nz2 * off, gy = this.y(cx, cz) - 0.3;
      box(110, 4, 14, white, cx, gy, cz, r2);
      box(110, 3, 12, glass, cx - nx2 * 0.5, gy + 4, cz - nz2 * 0.5, r2, false);
      box(112, 0.5, 15, white, cx, gy + 7, cz, r2, false);
      // (v1.7.19) a garage for each of the eight teams, in its colours: the door open on a lit bay, the team's name over it
      const TEAMS = ['ROSSO CORSA', 'PAPAYA GP', 'SILVER ARROW', 'BLUE BULL', 'EMERALD', 'PINK PANTHER', 'GOLDEN EAGLE', 'ARCTIC'];
      const bay = mat(0xe9e9e6, { r: 0.4 }); bay.emissive = new THREE.Color(0xffffff); bay.emissiveIntensity = 0.35;
      for (let t = 0; t < 8; t++) {
        const q = -49 + t * 14, gx = cx - nx2 * 7.02 + dx * q, gz = cz - nz2 * 7.02 + dz * q, col = F1_PAINTS[t];
        const hex = '#' + col.toString(16).padStart(6, '0'), fg = [2, 6, 7].includes(t) ? '#111111' : '#ffffff';
        box(10.4, 3.4, 0.12, bay, gx - nx2 * 0.02, gy, gz - nz2 * 0.02, r2, false);              // (the bay, lit)
        for (const e of [-5.3, 5.3]) box(0.5, 3.6, 0.3, mat(col, { r: 0.5 }), gx + dx * e, gy, gz + dz * e, r2, false);   // (its posts)
        box(11, 0.9, 0.2, mat(0xffffff, { map: textTex(TEAMS[t], 768, 64, hex, fg, 'bold 46px Inter, Arial, sans-serif'), r: 0.5 }), gx - nx2 * 0.1, gy + 3.45, gz - nz2 * 0.1, r2, false);
      }
      // the pit wall: a low white wall on the inside of the straight with a red top
      const wo = HALF + 2.6;
      for (let k = -14; k <= 16; k++) {
        const j = (i + k + this.n) % this.n, [ax, az] = this.P[j], [, , mx2, mz2] = this.dir(j), [bx2, bz2] = this.P[(j + 1) % this.n];
        const x0 = ax + mx2 * wo, z0 = az + mz2 * wo, x1 = bx2 + mx2 * wo, z1 = bz2 + mz2 * wo, L2 = Math.hypot(x1 - x0, z1 - z0);
        const wy = this.road.prof[j]; if (isNaN(wy)) continue;
        box(L2 + 0.05, 1.0, 0.4, concrete, (x0 + x1) / 2, wy, (z0 + z1) / 2, Math.atan2(-(z1 - z0), x1 - x0), true);
      }
    }
    // a board at each named corner, on the outside of the bend, facing the cars coming
    const seen = new Set();
    for (const [i0, name] of this.names) {
      if (/Straight/.test(name) || seen.has(name)) continue; seen.add(name);
      const i = (i0 + 2) % this.n, [dx, dz, nx2, nz2] = this.dir(i), side = this.road.bend?.[(i + 6) % this.n] > 0 ? -1 : 1;   // (a right-hander: on the left)
      const off = (HALF + 15) * side, [px, pz] = this.P[(i - 8 + this.n) % this.n], x = px + nx2 * off, z = pz + nz2 * off, gy = this.y(x, z);
      const tex = textTex(name.toUpperCase(), 512, 128, '#0b1d3a', '#ffffff', 'bold 64px Inter, Arial, sans-serif');
      const brd = new THREE.Mesh(new THREE.PlaneGeometry(4.2, 1.05), new THREE.MeshStandardNodeMaterial({ map: tex, roughness: 0.6, side: THREE.DoubleSide }));
      brd.position.set(x, gy + 2.4, z); brd.rotation.y = Math.atan2(-dx, -dz); grp.add(brd);
      for (const q of [-1.7, 1.7]) box(0.12, 2.4, 0.12, dark, x + q * nx2, gy - 0.1, z + q * nz2, 0, false);
      posts.push([x, z, 0.3]);
    }
    // (v1.7.19) the grid: a white bracket in front of each slot and its number
    {
      const slots = this.slots(), pos = [], uvs = [], npos = [], nuv = [];
      const rect = (arr, cx, cz, y, tx, tz, along, across) => { const nx = -tz, nz = tx, P = [[-along, -across], [-along, across], [along, across], [along, -across]].map(([a, b]) => [cx + tx * a + nx * b, y, cz + tz * a + nz * b]); arr.push(...P[0], ...P[1], ...P[2], ...P[0], ...P[2], ...P[3]); };
      slots.forEach(([x, z, h, i], k) => {
        const tx = Math.cos(h), tz = Math.sin(h), nx = -tz, nz = tx, y = (this.road.prof[i] || this.y(x, z)) + 0.115, fx = x + tx * 3.0, fz = z + tz * 3.0;
        rect(pos, fx, fz, y, tx, tz, 0.1, 1.25);                                         // the bar across in front
        for (const sd of [-1, 1]) rect(pos, fx - tx * 0.6 + nx * sd * 1.17, fz - tz * 0.6 + nz * sd * 1.17, y, tx, tz, 0.6, 0.08);   // its two legs back
        // the slot's number, ahead of the bar, reading the right way up from the car
        const cx = fx + tx * 1.0, cz = fz + tz * 1.0, q = [[-0.65, -0.65], [-0.65, 0.65], [0.65, 0.65], [0.65, -0.65]].map(([a, b]) => [cx + tx * a + nx * b, y, cz + tz * a + nz * b]);
        npos.push(...q[0], ...q[1], ...q[2], ...q[0], ...q[2], ...q[3]);
        const u0 = k / 8, u1 = (k + 1) / 8; nuv.push(u0, 0, u1, 0, u1, 1, u0, 0, u1, 1, u0, 1);
      });
      const flat = (fac) => ({ polygonOffset: true, polygonOffsetFactor: fac, polygonOffsetUnits: fac * 2 });
      const gm = (p, u, m) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); if (u) g.setAttribute('uv', new THREE.Float32BufferAttribute(u, 2)); g.computeVertexNormals(); const o = new THREE.Mesh(g, m); o.receiveShadow = true; grp.add(o); };
      gm(pos, null, new THREE.MeshStandardNodeMaterial({ color: 0xf4f4f0, roughness: 0.7, side: THREE.DoubleSide, ...flat(-4) }));
      const cv = document.createElement('canvas'); cv.width = 1024; cv.height = 128; const g2 = cv.getContext('2d');
      g2.fillStyle = '#ffffff'; g2.font = 'bold 104px Inter, Arial, sans-serif'; g2.textAlign = 'center'; g2.textBaseline = 'middle';
      for (let k = 0; k < 8; k++) { g2.save(); g2.translate(k * 128 + 64, 66); g2.fillText(String(k + 1), 0, 0); g2.restore(); }
      const nt = new THREE.CanvasTexture(cv); nt.colorSpace = THREE.SRGBColorSpace; nt.anisotropy = 8;
      gm(npos, nuv, new THREE.MeshStandardNodeMaterial({ map: nt, transparent: true, alphaTest: 0.3, roughness: 0.7, side: THREE.DoubleSide, ...flat(-4) }));
    }
    // (v1.7.19) the start lights: five pairs of red lamps on a black panel under the gantry, facing the grid
    const lampOff = new THREE.MeshStandardNodeMaterial({ color: 0x2a0606, roughness: 0.25, metalness: 0.1 });
    const lampOn = new THREE.MeshStandardNodeMaterial({ color: 0xff2414, emissive: 0xff2414, emissiveIntensity: 5, roughness: 0.3 });
    const lamps = [];
    {
      const py = sy + 5.35, cx = sx - tx * 0.25, cz = sz - tz * 0.25;
      box(3.8, 1.25, 0.32, dark, cx, py, cz, rot + Math.PI / 2, false);
      box(0.15, 0.9, 0.15, dark, cx, py + 1.2, cz, 0, false);
      const sg = new THREE.SphereGeometry(0.15, 14, 10);
      for (let k = 0; k < 5; k++) {
        const o = (k - 2) * 0.72, pair = [];
        for (const h of [0.35, 0.9]) { const m = new THREE.Mesh(sg, lampOff); m.position.set(cx + nx * o - tx * 0.2, py + h, cz + nz * o - tz * 0.2); grp.add(m); pair.push(m); }
        lamps.push(pair);
      }
    }
    G.scene.add(grp);
    this.props = { grp, walls, posts, lamps, lampOn, lampOff };
  }
  // ---------------------------------------------------------------- the Grand Prix (racing.js)
  // the line from the start round the lap every 4 m, eight checkpoints, a grid of eight two by two behind the line
  race() {
    if (this._race) return this._race;
    const n = this.n, line = [];
    for (let k = 0; k < n; k++) { const [x, z] = this.P[(START + k) % n]; line.push([x, this.y(x, z), z, HALF - 0.5]); }
    const grid = this.slots().map(([x, z, h, , k]) => [x, z, h, k]);
    const checkpoints = []; for (let k = 1; k <= 8; k++) checkpoints.push(Math.round(k * n / 8) % n);
    const RX = new Float32Array(n).fill(HALF - 0.5);
    this._race = prepare({ id: 'silverstone', name: 'Silverstone Grand Prix', kind: 'circuit', loop: true, type: 'circuit', laps: CIRCUIT.laps, line, checkpoints, grid, start: 0, prize: CIRCUIT.prize, gp: this, RX, gLat: 1.4, gBrake: 1.05, district: 'Silverstone' });
    return this._race;
  }
  // the grid's eight slots, two by two behind the line: [x, z, heading, lap point, the race line's index]
  slots() {
    const n = this.n, out = [];
    for (let k = 0; k < 8; k++) {
      const back = 7 + k * 6, steps = Math.round(back / 4), i = (START - steps + n * 4) % n, [dx, dz, nx, nz] = this.dir(i), side = (k % 2 ? 1 : -1) * 2.6, [x, z] = this.P[i];
      out.push([x + nx * side, z + nz * side, Math.atan2(dz, dx), i, (n - steps) % n]);
    }
    return out;
  }
  // (v1.7.19) the start lights over the line: during the count they come on a pair at a time, and all go out for GO
  lights() {
    const R = this.G.racing?.race, L = this.props.lamps;
    let lit = 0;
    if (R && R.V.gp === this && R.state === 'countdown' && R.t >= -3) lit = Math.min(5, Math.floor((R.t + 3) / 0.55) + 1);
    if (lit === this._lit) return; this._lit = lit;
    L.forEach((pair, k) => { for (const m of pair) m.material = k < lit ? this.props.lampOn : this.props.lampOff; });
  }
  // once the whole lap's laid: the line's heights from the profile
  raceHeights(V) {
    for (let k = 0; k < V.n; k++) { const j = (START + k) % this.n, p = this.road.prof[j]; if (!isNaN(p)) V.Y[k] = p + 0.1; }
    V._yOk = true; V._gy = null;
  }
  list() { return [{ id: 'silverstone', name: CIRCUIT.name, x: this.gate.x, z: this.gate.z, length: this.len, laps: CIRCUIT.laps, prize: CIRCUIT.prize }]; }
  // ---------------------------------------------------------------- in at the gate: your car parked by the pits, you in an F1 car on the grid
  async enter() {
    const G = this.G, B = G.brothers, me = B.me; if (this.session) return;
    if (G.racing?.race) G.racing.end('abandoned');
    if (G.wanted?.level) { G.hud.toast('Lose the police first'); return; }
    if (me.inside != null) { G.hud.toast('Go outside first'); return; }
    const R = this.race(), slot = R.grid[5];
    // your car (if you came in one) parked behind the pit building
    let mine = B.vehicleOf(me);
    if (mine) {
      const i = START + 2, [dx, dz, nx, nz] = this.dir(i), [px, pz] = this.P[i], off = HALF + 33, x = px + nx * off, z = pz + nz * off;
      mine.x = x; mine.z = z; mine.heading = Math.atan2(dz, dx); mine.sp = mine.v = 0; if (mine.ph) { mine.ph.vx = mine.ph.vz = mine.ph.w = 0; }
      mine.player = false; mine.parked = true; mine.owner = mine.owner || me.short; mine.lights = false; mine.brake = false;
      me.vehicle = null; G.save?.markVehicle?.(mine);
    }
    const car = G.traffic.add({ id: 'f1-me-' + Date.now(), kind: 'parked', model: 'f1', paint: 0x28bbc4, x: slot[0], y: this.y(slot[0], slot[1]), z: slot[1], heading: slot[2], parked: true, free: true, persistent: true });
    car.parked = false; car.player = true; car.free = true; car.hidden = false; car.fuel = 1; car.noSave = true;
    me.vehicle = car.id; G.carDyn.ph(car);
    this.session = { car, mine };
    me.x = slot[0]; me.z = slot[1]; me.y = this.y(slot[0], slot[1]); me.heading = slot[2]; B.cam.yaw = slot[2] + Math.PI; G._needGround = true;
    G.racing.placeCar(car, slot[0], slot[1], slot[2]);
    G.hud.fade?.('Silverstone Circuit · Grand Prix');
    G.audio?.engineStart?.(car);
    // the lap's ground streamed in and its tarmac laid (the grid's stretch at least) before the lights
    const t0 = performance.now();
    await new Promise(res => { const c = () => (!G._needGround && G.tiles.pending.size === 0 && !isNaN(this.road.prof[START])) || performance.now() - t0 > 15000 ? res() : setTimeout(c, 150); c(); });
    if (!this.session || B.vehicleOf(me) !== car) return;
    G.racing.placeCar(car, slot[0], slot[1], slot[2]);
    G.racing.start(R);
  }
  // racing.js: it's over (or abandoned): out of the F1 car and back by your own
  leave() {
    const G = this.G, S = this.session; if (!S) return;
    this.session = null;
    const B = G.brothers, me = B.me;
    if (G.traffic.byId.has(S.car.id)) G.traffic.remove(S.car);
    me.vehicle = null;
    const i = START + 2, [dx, dz, nx, nz] = this.dir(i), [px, pz] = this.P[i], off = HALF + 29;
    me.x = px + nx * off + dx * 3; me.z = pz + nz * off + dz * 3; me.y = this.y(me.x, me.z); me.heading = Math.atan2(dz, dx); B.cam.yaw = me.heading + Math.PI;
    G.hud.fade?.('Silverstone Circuit');
  }
  async quick() { return this.enter(); }
}

// (v1.7.16) a driver in every F1 car: the cockpit's open, so a helmet (a livery shell and a dark visor) sits in it on the
// car's sprung body (vehicles.js v._bm), where the driver's eye is (MODELS.f1.driver). Yours is hidden from the seat.
export class F1Drivers {
  constructor(G) {
    this.G = G; const N = 12;
    const shell = new THREE.SphereGeometry(0.15, 18, 12).scale(1.12, 1, 0.95), visor = new THREE.SphereGeometry(0.152, 18, 8, -0.9, 1.8, 1.1, 0.75).scale(1.12, 1, 0.95);
    this.shell = new THREE.InstancedMesh(shell, new THREE.MeshStandardNodeMaterial({ color: 0xf2f2f2, roughness: 0.25, metalness: 0.1 }), N);
    this.visor = new THREE.InstancedMesh(visor, new THREE.MeshStandardNodeMaterial({ color: 0x0d0f12, roughness: 0.08, metalness: 0.6 }), N);
    for (const m of [this.shell, this.visor]) { m.count = 0; m.frustumCulled = false; m.castShadow = true; G.scene.add(m); }
    this.shell.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(N * 3), 3);
    this.N = N; this._m = new THREE.Matrix4(); this._o = new THREE.Matrix4(); this._c = new THREE.Color();
    this.cols = [0xf2f2f2, 0xffd400, 0xe8202a, 0x1e6bff, 0x18c26b, 0xff7a00, 0x9a3cff, 0x111111];
  }
  update() {
    const G = this.G;
    let n = 0;
    const list = G.traffic?.list; if (!list) return;
    for (const v of list) {
      if (n >= this.N) break;
      const hm = v.def?.helmet;   // (v1.7.18: each F1 model's own cockpit, MODELS[..].helmet)
      if (!hm || v.hidden || !v._bm || (v.player && v.camInside)) continue;
      // (the helmet where the head is: the camera's eye sits a little higher, over the halo's top bar)
      this._o.makeTranslation(hm[0], hm[1], 0);
      this._m.multiplyMatrices(v._bm, this._o);
      this.shell.setMatrixAt(n, this._m); this.visor.setMatrixAt(n, this._m);
      this._c.setHex(this.cols[(v.player ? 0 : (v.livery ?? hashId(v.id))) % this.cols.length]); this.shell.setColorAt(n, this._c);
      n++;
    }
    this.shell.count = this.visor.count = n;
    if (n) { this.shell.instanceMatrix.needsUpdate = this.visor.instanceMatrix.needsUpdate = true; this.shell.instanceColor.needsUpdate = true; }
  }
}
const hashId = id => { let h = 0; for (const ch of String(id)) h = (h * 31 + ch.charCodeAt(0)) | 0; return Math.abs(h); };
