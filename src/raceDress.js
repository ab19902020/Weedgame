// (v0.96) A race laid out like a street circuit (racing.js): the side roads off the route closed with rows of
// red-and-white water-filled barriers a few metres in from the junction, and black-and-yellow chevron boards on the
// outside of the tight corners, pointing the way round. Built once when a race starts (two merged meshes) and taken
// down when it ends. Free-route races (A to B, any way you like) get no barriers.
import * as THREE from 'three/webgpu';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { lineIndex, onLine } from './raceFeel.js';

const idx = (V, i) => V.loop ? ((i % V.n) + V.n) % V.n : Math.max(0, Math.min(V.n - 1, i));
const wrap = a => Math.atan2(Math.sin(a), Math.cos(a));
const UNIT = 1.62;   // one barrier section across the road

// (v0.96) how far the road goes to the right of the racing line at each point (the line runs down the middle of the
// nearside half of a two-way road, the streets are cleared for a race, so the whole road is there to pass on and to
// take the apex from): Float32Array, at least the half-width, the narrowest over a few points either side
export function roadExtents(net, V) {
  const raw = new Float32Array(V.n), RX = new Float32Array(V.n), ok = e => (net.flags[e] & 16) && !net.dead?.[e];
  for (let i = 0; i < V.n; i++) {
    const hw = V.HW[i] || 3, q = net.nearest(V.X[i], V.Z[i], 10, ok);
    if (!q || (net.flags[q.e] & 1)) { raw[i] = hw; continue; }
    const w = net.width[q.e], off = (V.X[i] - q.x) * q.dz - (V.Z[i] - q.z) * q.dx;   // (left of the centre line > 0)
    raw[i] = Math.max(hw, Math.min(3.2 * hw + 0.5, w / 2 + Math.abs(off)));
  }
  for (let i = 0; i < V.n; i++) { let m = raw[i]; for (let k = -3; k <= 3; k++) m = Math.min(m, raw[idx(V, i + k)]); RX[i] = m; }
  return RX;
}
// the road edges the line runs along (the nearest drivable edge every 8 m)
export function routeEdges(net, V) {
  const set = new Set(), ok = e => (net.flags[e] & 16) && !net.dead?.[e];
  for (let i = 0; i < V.n; i += 2) { const q = net.nearest(V.X[i], V.Z[i], 12, ok); if (q) set.add(q.e); }
  return set;
}
// where to close the side roads: a barrier line across each road that leaves the route at a junction on it
// ({ x, y, z, dx, dz: the side road's way out, w: across }), never on the racing line itself
export function closures(net, V, max = 240) {
  const E = routeEdges(net, V), L = V._li ||= lineIndex(V), seen = new Set(), out = [], t = [0, 0, 0, 0, 0];
  const count = new Map();
  for (const e of E) for (const n of [net.ea[e], net.eb[e]]) count.set(n, (count.get(n) || 0) + 1);
  for (const [n, c] of count) {
    if (c < 2) continue;
    const touch = new Set();
    for (const h of net.outD.get(n) || []) touch.add(h >> 1);
    for (const h of net.inD?.get(n) || []) touch.add(h >> 1);
    for (const e of touch) {
      if (E.has(e) || seen.has(e) || net.dead?.[e]) continue;
      if (/footway|path|track|cycleway|steps|pedestrian/.test(net.clsName(e))) continue;
      seen.add(e);
      const h = e * 2 + (net.ea[e] === n ? 0 : 1), s = Math.min(9, net.len[e] * 0.55);
      if (s < 3) continue;
      net.at(h, s, t);
      if (onLine(V, L, t[0], t[2], 2.5)) continue;
      out.push({ x: t[0], y: t[1], z: t[2], dx: t[3], dz: t[4], w: Math.max(4, net.width[e] + 1.2) });
      if (out.length >= max) return out;
    }
  }
  return out;
}
// the tight corners: where the line turns more than ~35 degrees over 32 m, the sharpest point of each, 70 m apart;
// dir +1 a right-hander, -1 a left
export function corners(V, max = 60) {
  const out = [], turn = new Float32Array(V.n);
  const hd = (a, b) => Math.atan2(V.Z[b] - V.Z[a], V.X[b] - V.X[a]);
  for (let i = 0; i < V.n; i++) {
    const a = idx(V, i - 4), b = idx(V, i + 4);
    if (a === i || b === i) continue;
    turn[i] = wrap(hd(i, b) - hd(a, i));
  }
  let lastS = -1e9;
  for (let i = 4; i < V.n - 4; i++) {
    const d = Math.abs(turn[i]); if (d < 0.6) continue;
    let peak = true; for (let k = -6; k <= 6 && peak; k++) if (k && Math.abs(turn[idx(V, i + k)]) > d) peak = false;
    if (!peak || V.S[i] - lastS < 70) continue;
    lastS = V.S[i]; out.push({ i, dir: Math.sign(turn[i]) });
    if (out.length >= max) break;
  }
  return out;
}

let MAT = null;
function mats() {
  if (MAT) return MAT;
  const c = document.createElement('canvas'); c.width = 256; c.height = 96; const g = c.getContext('2d');
  g.fillStyle = '#121214'; g.fillRect(0, 0, 256, 96);
  g.fillStyle = '#ffd21a';
  for (let k = 0; k < 3; k++) { const x = 34 + k * 72; g.beginPath(); g.moveTo(x, 12); g.lineTo(x + 30, 12); g.lineTo(x + 62, 48); g.lineTo(x + 30, 84); g.lineTo(x, 84); g.lineTo(x + 32, 48); g.closePath(); g.fill(); }
  g.strokeStyle = '#ffd21a'; g.lineWidth = 5; g.strokeRect(3, 3, 250, 90);
  const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 4;
  MAT = {
    barrier: new THREE.MeshStandardNodeMaterial({ vertexColors: true, roughness: 0.55, metalness: 0 }),
    board: new THREE.MeshStandardNodeMaterial({ map: tex, emissiveMap: tex, emissive: new THREE.Color(0.55, 0.55, 0.55), roughness: 0.6, side: THREE.DoubleSide }),
    post: new THREE.MeshStandardNodeMaterial({ vertexColors: true, roughness: 0.7, metalness: 0.3 }),
  };
  return MAT;
}
function colourBox(w, h, d, col) {
  const g = new THREE.BoxGeometry(w, h, d), n = g.attributes.position.count, a = new Float32Array(n * 3), C = new THREE.Color(col);
  for (let i = 0; i < n; i++) { a[i * 3] = C.r; a[i * 3 + 1] = C.g; a[i * 3 + 2] = C.b; }
  g.setAttribute('color', new THREE.BufferAttribute(a, 3)); g.deleteAttribute('uv');
  return g;
}

export class RaceDress {
  constructor(G) { this.G = G; this.meshes = []; }
  build(V) {
    this.clear();
    const G = this.G, net = G.net; if (!net || typeof document === 'undefined') return;
    const M = mats(), m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), Y = new THREE.Vector3(0, 1, 0), p = new THREE.Vector3(), one = new THREE.Vector3(1, 1, 1);
    // ---- the closed side roads
    const bars = [], foot = [];
    const red = colourBox(0.55, 0.82, UNIT - 0.06, 0xd8261c), white = colourBox(0.55, 0.82, UNIT - 0.06, 0xf1f1ee), cap = colourBox(0.36, 0.08, UNIT * 0.7, 0x2a2b2e);
    this.closed = V.type === 'p2p' ? [] : closures(net, V);
    for (const c of this.closed) {
      const n = Math.max(2, Math.ceil(c.w / UNIT)), phi = -Math.atan2(c.dz, c.dx), ax = -c.dz, az = c.dx;
      q.setFromAxisAngle(Y, phi);
      const y = (G.tiles?.ground?.(c.x, c.z, c.y + 1) ?? c.y);
      for (let k = 0; k < n; k++) {
        const o = (k - (n - 1) / 2) * UNIT;
        p.set(c.x + ax * o, y + 0.41, c.z + az * o);
        const b = (k % 2 ? white : red).clone(); b.applyMatrix4(m4.compose(p, q, one)); bars.push(b);
        const t = cap.clone(); t.applyMatrix4(m4.compose(p.set(p.x, y + 0.86, p.z), q, one)); foot.push(t);
      }
    }
    if (bars.length) this.add(mergeGeometries([...bars, ...foot], false), M.barrier);
    [...bars, ...foot, red, white, cap].forEach(g => g.dispose());
    // ---- chevron boards round the outside of the tight corners
    const boards = { r: [], l: [] }, posts = [];
    const board = new THREE.PlaneGeometry(2.3, 0.8), backing = colourBox(2.36, 0.86, 0.05, 0x2c2e31), post = colourBox(0.09, 1.25, 0.09, 0x9aa0a6);
    const boardL = board.clone(); { const uv = boardL.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setX(i, 1 - uv.getX(i)); }
    const ok = e => (net.flags[e] & 16) && !net.dead?.[e];
    this.turns = corners(V);
    for (const c of this.turns) {
      for (const k of [-4, 0, 4]) {
        const i = idx(V, c.i + k), a = idx(V, c.i - 8), b = idx(V, c.i - 2);
        let tx = V.X[b] - V.X[a], tz = V.Z[b] - V.Z[a]; const tl = Math.hypot(tx, tz) || 1; tx /= tl; tz /= tl;
        // the road at this point: its centre and width, the board just off its outside edge
        const nr = net.nearest(V.X[i], V.Z[i], 14, ok), w = nr ? net.width[nr.e] : (V.HW[i] || 3) * 4;
        const cx = nr ? nr.x : V.X[i], cz = nr ? nr.z : V.Z[i];
        const i0 = idx(V, i - 1), i1 = idx(V, i + 1); let lx = V.Z[i1] - V.Z[i0], lz = -(V.X[i1] - V.X[i0]); const ll = Math.hypot(lx, lz) || 1; lx /= ll; lz /= ll;
        const out = c.dir > 0 ? 1 : -1, off = w / 2 + 1.7;    // (a right-hander's outside is on the left)
        const bx = cx + lx * off * out, bz = cz + lz * off * out, gy = G.tiles?.ground?.(bx, bz, V.Y[i] + 1) ?? V.Y[i];
        q.setFromAxisAngle(Y, Math.atan2(-tx, -tz));
        const g = (c.dir > 0 ? board : boardL).clone(); g.applyMatrix4(m4.compose(p.set(bx, gy + 1.25, bz), q, one)); (c.dir > 0 ? boards.r : boards.l).push(g);
        const bk = backing.clone(); bk.translate(0, 0, -0.045); bk.applyMatrix4(m4.compose(p.set(bx, gy + 1.25, bz), q, one)); posts.push(bk);
        for (const s of [-0.85, 0.85]) { const pg = post.clone(); pg.applyMatrix4(m4.compose(p.set(bx - tz * s, gy + 0.62, bz + tx * s), q, one)); posts.push(pg); }
      }
    }
    const faces = [...boards.r, ...boards.l];
    if (faces.length) this.add(mergeGeometries(faces, false), M.board);
    if (posts.length) this.add(mergeGeometries(posts, false), M.post);
    [...faces, ...posts, board, boardL, backing, post].forEach(g => g.dispose());
  }
  add(geo, mat) { const m = new THREE.Mesh(geo, mat); m.frustumCulled = false; m.receiveShadow = true; this.G.scene.add(m); this.meshes.push(m); }
  clear() { for (const m of this.meshes) { this.G.scene.remove(m); m.geometry.dispose(); } this.meshes = []; }
}
