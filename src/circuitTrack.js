// (v1.7.19) Silverstone's trackside: the lap had tarmac, kerbs and a grass verge into the open field, nothing else.
// Now, all the way round:
//  * run-off: on the outside of every corner a green painted strip behind the kerb, then a gravel trap; elsewhere a
//    band of tarmac run-off beyond the white lines (the grass verge stays behind both)
//  * barriers: a double armco rail on posts both sides (pulled in on the inside of the tight corners, so it never
//    folds over itself); in front of it on the outside of the corners a red and white tyre wall with a catch fence above,
//    and along the straights advertising boards (the county's own, made-up sponsors). Cars hit them (carPhysics gather,
//    through Circuit.gather: walls in a 32 m grid)
//  * a marshal post every 320 m or so, behind the barrier, and grandstands at Copse, Becketts, Stowe, Club, Abbey and
//    Luffield on the outside of the corner
// Each stretch is built once its tarmac is (LaidRoad.built: its heights are known then), as its own few meshes.
import * as THREE from 'three/webgpu';
import { positionWorld, vec3, int, mix, float, uv, fract, step, smoothstep, abs, sin } from 'three/tsl';
import { L as LAYER, sAlbedo, groundUV } from './surfaces.js';

const LIFT = 0.1, CELL = 32;
const SPONSORS = ['GREEN COUNTY FM', 'KILN CROWN CASINO', 'RUN THE COUNTY', 'THAMES VALLEY TYRES', 'BERKSHIRE POWER', 'CAVERSHAM MOTORS', 'READING ROASTERS', 'SONNING ESTATES'];
const SPONSOR_COLS = [['#0d6b3a', '#ffffff'], ['#1b1236', '#f2c94c'], ['#c81e1e', '#ffffff'], ['#111111', '#ffd400'], ['#0b3d91', '#ffffff'], ['#f4f4f2', '#c81e1e'], ['#4a2c1a', '#f6e7c8'], ['#0b1d3a', '#9fd3ff']];
// the corners with a grandstand on the outside, how long it is and its tiers
const STANDS = { Copse: [70, 7], Becketts: [80, 8], Stowe: [70, 7], Club: [90, 8], Abbey: [60, 6], Luffield: [70, 7] };

// a mesh's worth of triangles, added a quad or a box at a time (non-indexed: flat normals, as boxes want)
class Acc {
  constructor() { this.p = []; this.n = []; this.u = []; }
  tri(a, b, c, ua, ub, uc) {
    const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], vx = c[0] - a[0], vy = c[1] - a[1], vz = c[2] - a[2];
    let nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx; const l = Math.hypot(nx, ny, nz) || 1; nx /= l; ny /= l; nz /= l;
    this.p.push(...a, ...b, ...c); this.n.push(nx, ny, nz, nx, ny, nz, nx, ny, nz); this.u.push(...ua, ...ub, ...uc);
  }
  quad(a, b, c, d, ua = [0, 0], ub = [1, 0], uc = [1, 1], ud = [0, 1]) { this.tri(a, b, c, ua, ub, uc); this.tri(a, c, d, ua, uc, ud); }
  // an upright box: centre x, z, its foot at y, w along rot, d across, h tall
  box(x, y, z, w, h, d, rot) {
    const c = Math.cos(rot), s = Math.sin(rot), hx = w / 2, hz = d / 2;
    const P = [[-hx, -hz], [hx, -hz], [hx, hz], [-hx, hz]].map(([a, b]) => [x + a * c - b * s, z + a * s + b * c]);
    const lo = P.map(([px, pz]) => [px, y, pz]), hi = P.map(([px, pz]) => [px, y + h, pz]);
    for (let k = 0; k < 4; k++) { const k2 = (k + 1) % 4; this.quad(lo[k], hi[k], hi[k2], lo[k2]); }   // (wound outwards)
    this.quad(hi[0], hi[3], hi[2], hi[1]);
  }
  mesh(mat, shadow = true) {
    if (!this.p.length) return null;
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(this.n, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(this.u, 2));
    g.computeBoundingSphere();
    const m = new THREE.Mesh(g, mat); m.castShadow = shadow; m.receiveShadow = true; m.matrixAutoUpdate = false; return m;
  }
}

const canvasTex = (w, h, draw, repeat = true) => {
  const cv = document.createElement('canvas'); cv.width = w; cv.height = h; draw(cv.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  if (repeat) t.wrapS = t.wrapT = THREE.RepeatWrapping;
  return t;
};

export class Trackside {
  constructor(C) {
    this.C = C; this.G = C.G;
    const R = this.R = C.road, n = this.n = R.P.length, at = R.at, HALF = this.HALF = R.HALF;
    // curvature (radians a metre, + a right-hander) over 16 m either side
    const hd = i => { const a = R.P[at(i)], b = R.P[at(i + 1)]; return Math.atan2(b[1] - a[1], b[0] - a[0]); };
    const step0 = R.S[n] / n, w = Math.max(1, Math.round(16 / step0));
    this.k = new Float32Array(n);
    for (let i = 0; i < n; i++) { let d = hd(i + w) - hd(i - w); d = Math.atan2(Math.sin(d), Math.cos(d)); this.k[i] = d / (2 * w * step0); }
    // the outside of each corner (-1 left, 1 right, 0 a straight), spread 32 m before and after it: gravel, tyres, fence
    const raw = new Int8Array(n); for (let i = 0; i < n; i++) raw[i] = Math.abs(this.k[i]) > 0.006 ? (this.k[i] > 0 ? -1 : 1) : 0;
    const spread = Math.round(32 / step0);
    this.out = new Int8Array(n);
    for (let i = 0; i < n; i++) { let best = 0, bk = 0; for (let j = -spread; j <= spread; j++) { const q = at(i + j), kk = Math.abs(this.k[q]); if (raw[q] && kk > bk) { bk = kk; best = raw[q]; } } this.out[i] = best; }
    // the barriers' offsets (left negative, right positive): 12.5 m beyond the tarmac's edge, closer on the inside of a
    // tight corner (5 m inside its radius), smoothed along the lap so the rail runs without kinks
    const B = HALF + 12.5, bo = [new Float32Array(n), new Float32Array(n)];
    for (let i = 0; i < n; i++) {
      const rad = 1 / Math.max(1e-4, Math.abs(this.k[i])), inside = this.k[i] > 0 ? 1 : -1;
      for (const sd of [0, 1]) { const sg = sd ? 1 : -1; bo[sd][i] = sg === inside ? Math.max(HALF + 3.2, Math.min(B, rad - 5)) : B; }
    }
    this.bo = bo.map(a => { const o = new Float32Array(n); for (let i = 0; i < n; i++) { let m = Infinity; for (let j = -6; j <= 6; j++) m = Math.min(m, a[at(i + j)]); o[i] = m; } return o; });
    // gaps: the pit lane on the inside of the start straight (its wall is there), and where the access road leaves
    this.gap = [new Uint8Array(n), new Uint8Array(n)];
    const start = C.START;
    for (let k = -18; k <= 20; k++) this.gap[1][at(start + k)] = 1;
    { const j = C.junction, [jx, jz] = R.P[j], g = C.gate, [nx, nz] = R.N[j], sd = (g.x - jx) * nx + (g.z - jz) * nz > 0 ? 1 : 0; for (let k = -4; k <= 4; k++) this.gap[sd][at(j + k)] = 1; }
    // a stretch of barrier that runs over another part of the lap (where two bits of track pass close): left out
    for (let i = 0; i < n; i++) for (const sd of [0, 1]) {
      const o = this.bo[sd][i] * (sd ? 1 : -1), [x, z] = R.P[i], [nx, nz] = R.N[i];
      if (R.dist(x + nx * o, z + nz * o) < Math.abs(o) - 1.5) this.gap[sd][i] = 1;
    }
    this.mats = this._materials();
    this.group = new THREE.Group(); this.group.name = 'circuit-trackside'; this.G.scene.add(this.group);
    this.done = new Uint8Array(R.built.length);
    this.cells = new Map();
    this.stands = [];
    const seen = new Set();
    for (const [i0, name] of C.names) { const key = Object.keys(STANDS).find(s => name.includes(s)); if (key && !seen.has(key)) { seen.add(key); this.stands.push({ i: (i0 + 4) % n, name: key, built: false }); } }
  }
  _materials() {
    const std = (o) => new THREE.MeshStandardNodeMaterial({ roughness: 0.8, metalness: 0, ...o });
    const flat = (fac) => ({ polygonOffset: true, polygonOffsetFactor: fac, polygonOffsetUnits: fac * 2 });
    const gravel = std({ roughness: 0.97, ...flat(-2) }); gravel.colorNode = sAlbedo(int(LAYER.gravel), groundUV(positionWorld)).mul(vec3(1.18, 1.08, 0.9));
    const runoff = std({ roughness: 0.9, ...flat(-2) }); runoff.colorNode = sAlbedo(int(LAYER.asphalt), groundUV(positionWorld)).mul(vec3(0.62, 0.63, 0.66));
    const astro = std({ roughness: 0.85, ...flat(-2) }); astro.colorNode = mix(vec3(0.05, 0.32, 0.12), vec3(0.07, 0.38, 0.15), step(0.5, fract(uv().x.div(2))));
    const rail = std({ color: 0xb9bec4, roughness: 0.32, metalness: 0.85, side: THREE.DoubleSide });
    const post = std({ color: 0x8a9096, roughness: 0.45, metalness: 0.7 });
    // the tyre wall's belt: red and white panels 1.6 m long, bolt heads along the top and bottom
    const tyreTex = canvasTex(256, 128, (g, w, h) => {
      g.fillStyle = '#d21f1f'; g.fillRect(0, 0, w / 2, h); g.fillStyle = '#f2f2ee'; g.fillRect(w / 2, 0, w / 2, h);
      g.fillStyle = 'rgba(0,0,0,0.18)'; for (let y = 18; y < h; y += 30) g.fillRect(0, y, w, 3);
      g.fillStyle = '#333'; for (let x = 8; x < w; x += 32) { g.beginPath(); g.arc(x, 8, 3, 0, 7); g.fill(); g.beginPath(); g.arc(x, h - 8, 3, 0, 7); g.fill(); }
      g.fillStyle = '#111'; g.fillRect(0, h - 4, w, 4);
    });
    const tyre = std({ map: tyreTex, roughness: 0.75, side: THREE.DoubleSide });
    // the catch fence: a diamond mesh (alpha-tested), 0.5 m to a repeat
    const fenceTex = canvasTex(64, 64, (g, w, h) => { g.clearRect(0, 0, w, h); g.strokeStyle = '#c9ccd0'; g.lineWidth = 3; g.beginPath(); g.moveTo(0, 0); g.lineTo(w, h); g.moveTo(w, 0); g.lineTo(0, h); g.stroke(); });
    const fence = std({ map: fenceTex, alphaTest: 0.4, roughness: 0.5, metalness: 0.6, side: THREE.DoubleSide, transparent: false });
    // the advertising boards: eight sponsors, 6 m each, one texture 48 m long
    const adTex = canvasTex(2048, 128, (g, w, h) => {
      const pw = w / SPONSORS.length;
      SPONSORS.forEach((s, k) => { const [bg, fg] = SPONSOR_COLS[k]; g.fillStyle = bg; g.fillRect(k * pw, 0, pw, h); g.fillStyle = fg; g.font = 'bold 54px Inter, Arial, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(s, k * pw + pw / 2, h / 2 + 3, pw - 16); });
    });
    const ads = std({ map: adTex, roughness: 0.55, side: THREE.DoubleSide });
    const hut = std({ color: 0xff7a1a, roughness: 0.6 }), roof = std({ color: 0xf2f2ee, roughness: 0.6 }), flag = std({ color: 0xffd400, roughness: 0.7, side: THREE.DoubleSide });
    const concrete = std({ color: 0xbfbcb4 }), seat = std({ color: 0x1f4fa8, roughness: 0.7 }), seat2 = std({ color: 0xc81e1e, roughness: 0.7 }), white = std({ color: 0xf2f2ee, roughness: 0.6 });
    return { gravel, runoff, astro, rail, post, tyre, fence, ads, hut, roof, flag, concrete, seat, seat2, white };
  }
  // the surface at lap point i, off metres across (the tarmac's profile; across the verge, down to the field's edge)
  sy(i, off) {
    const R = this.R, q = R.at(i), h = R.prof[q] + LIFT, a = Math.abs(off);
    if (a <= this.HALF + 0.3) return h;
    const e = R.edge[off < 0 ? 0 : 1][q] - 0.04, k = Math.min(1, (a - this.HALF - 0.3) / (R.VERGE - 0.3));
    return h + (e - h) * k;
  }
  pt(i, off) { const R = this.R, q = R.at(i), [x, z] = R.P[q], [nx, nz] = R.N[q]; return [x + nx * off, z + nz * off]; }
  update() {
    const R = this.R;
    for (let c = 0; c < R.built.length; c++) if (R.built[c] && !this.done[c]) { this.done[c] = 1; this.build(c); }
    for (const s of this.stands) if (!s.built && R.built[Math.floor(s.i / 16)]) { s.built = true; this.stand(s); }
  }
  // ---------------------------------------------------------------- one stretch (16 lap points) of trackside
  build(c) {
    const R = this.R, i0 = c * 16, i1 = Math.min(this.n, i0 + 16), HALF = this.HALF, at = R.at;
    const A = {}; const acc = k => (A[k] ||= new Acc());
    // flat strips across, following the surface (a touch over it): offs from the centreline, in order
    const strip = (k, i, offs, up) => {
      const a = acc(k), j = i + 1;
      for (let q = 0; q < offs.length - 1; q++) {
        const o0 = offs[q], o1 = offs[q + 1], [ax, az] = this.pt(i, o0), [bx, bz] = this.pt(i, o1), [cx, cz] = this.pt(j, o1), [dx, dz] = this.pt(j, o0);
        const s0 = R.S[i], s1 = R.S[j] ?? R.S[i] + 4;
        const P0 = [ax, this.sy(i, o0) + up, az], P1 = [bx, this.sy(i, o1) + up, bz], P2 = [cx, this.sy(j, o1) + up, cz], P3 = [dx, this.sy(j, o0) + up, dz];
        // (wound to face up: the offsets run left to right, the lap point on)
        a.quad(P0, P1, P2, P3, [s0, o0], [s0, o1], [s1, o1], [s1, o0]);
      }
    };
    // an upright ribbon at offset o (a function of i), from y0 to y1 over the ground there; u along in metres / uLen
    const ribbon = (k, i, sd, o, y0, y1, uLen) => {
      const a = acc(k), j = i + 1, oi = o(i) * sd, oj = o(j) * sd, [ax, az] = this.pt(i, oi), [bx, bz] = this.pt(j, oj);
      const gi = this.sy(i, oi), gj = this.sy(j, oj), u0 = R.S[i] / uLen, u1 = (R.S[j] ?? R.S[i] + 4) / uLen;
      a.quad([ax, gi + y0, az], [bx, gj + y0, bz], [bx, gj + y1, bz], [ax, gi + y1, az], [u0, 0], [u1, 0], [u1, 1], [u0, 1]);
    };
    for (let i = i0; i < i1; i++) {
      const q = at(i), outS = this.out[q];
      for (const sd of [-1, 1]) {
        const si = sd > 0 ? 1 : 0;
        // run-off: the outside of a corner green paint then gravel, otherwise tarmac
        if (outS === sd) { strip('astro', i, [sd * (HALF + 1.12), sd * (HALF + 2.4)].sort((a, b) => a - b), 0.025); strip('gravel', i, [sd * (HALF + 2.4), sd * (HALF + 7), sd * Math.min(HALF + 11.5, this.bo[si][q] - 0.6)].sort((a, b) => a - b), 0.03); }
        else strip('runoff', i, [sd * (HALF + 0.02), sd * Math.min(HALF + 4.5, this.bo[si][q] - 0.6)].sort((a, b) => a - b), 0.02);
        if (this.gap[si][q] || this.gap[si][at(i + 1)]) continue;
        const bo = j => this.bo[si][at(j)];
        // the armco: two rails, a post every 4 m behind them
        ribbon('rail', i, sd, bo, 0.42, 0.72, 4); ribbon('rail', i, sd, bo, 0.78, 1.08, 4);
        { const [px, pz] = this.pt(i, (bo(i) + 0.12) * sd), [tx, tz] = R.N[q]; acc('post').box(px, this.sy(i, bo(i) * sd) - 0.1, pz, 0.12, 1.2, 0.1, Math.atan2(tx, -tz)); }
        if (outS === sd) {
          // the tyre wall in front, the catch fence above and its posts every 8 m
          ribbon('tyre', i, sd, j => bo(j) - 0.55, 0, 1.0, 3.2);
          ribbon('fence', i, sd, j => bo(j) + 0.1, 1.1, 4.2, 0.5);
          if (i % 2 === 0) { const [fx, fz] = this.pt(i, (bo(i) + 0.14) * sd); acc('post').box(fx, this.sy(i, bo(i) * sd), fz, 0.09, 4.3, 0.09, 0); }
        } else if (this.out[q] === 0) ribbon('ads', i, sd, j => bo(j) - 0.04, 0.2, 1.1, 48);   // (the boards along the straights)
        // the car's wall: this segment of the barrier, in the grid
        const [ax, az] = this.pt(i, (bo(i) - (outS === sd ? 0.55 : 0)) * sd), [bx, bz] = this.pt(i + 1, (bo(i + 1) - (outS === sd ? 0.55 : 0)) * sd);
        const key = Math.floor((ax + bx) / 2 / CELL) * 100003 + Math.floor((az + bz) / 2 / CELL);
        if (!this.cells.has(key)) this.cells.set(key, []); this.cells.get(key).push([ax, az, bx, bz]);
      }
      // a marshal post every 80 points, alternately each side, behind the barrier
      if (i % 80 === 40) {
        const sd = (i / 80 | 0) % 2 ? 1 : -1, si = sd > 0 ? 1 : 0;
        if (!this.gap[si][q]) {
          const o = (this.bo[si][q] + 3) * sd, [hx, hz] = this.pt(i, o), [dx, dz] = [R.N[q][1], -R.N[q][0]];
          if (R.dist(hx, hz) > this.HALF + 4) {
            const gy = this.C.y(hx, hz) - 0.1, rot = Math.atan2(dz, dx);
            acc('hut').box(hx, gy, hz, 2.2, 2.3, 2.0, rot); acc('roof').box(hx, gy + 2.3, hz, 2.6, 0.18, 2.4, rot);
            const [fx, fz] = [hx - R.N[q][0] * sd * 1.4, hz - R.N[q][1] * sd * 1.4]; acc('post').box(fx, gy, fz, 0.06, 4.2, 0.06, 0);
            acc('flag').quad([fx, gy + 3.4, fz], [fx + dx * 1.1, gy + 3.4, fz + dz * 1.1], [fx + dx * 1.1, gy + 4.1, fz + dz * 1.1], [fx, gy + 4.1, fz]);
          }
        }
      }
    }
    for (const k in A) { const m = A[k].mesh(this.mats[k], !/gravel|runoff|astro/.test(k)); if (m) this.group.add(m); }
  }
  // ---------------------------------------------------------------- a grandstand on the outside of a corner, behind the fence
  stand(s) {
    const R = this.R, i = s.i, q = R.at(i), [len, tiers] = STANDS[s.name], sd = this.out[q] || -1, si = sd > 0 ? 1 : 0;
    const off = (this.bo[si][q] + 6) * sd, [px, pz] = this.pt(i, off), [nx, nz] = R.N[q], tx = nz, tz = -nx, rot = Math.atan2(tz, tx);
    // not on another bit of the lap
    for (const f of [-len / 2, 0, len / 2]) for (const g of [0, tiers * 1.1 + 1]) { const x = px + tx * f + nx * sd * g, z = pz + tz * f + nz * sd * g; if (R.dist(x, z) < this.HALF + 14) return; }
    const A = { concrete: new Acc(), seat: new Acc(), white: new Acc(), ads: new Acc() }, gy = this.C.y(px, pz) - 0.3;
    for (let k = 0; k < tiers; k++) {
      const o = k * 1.1 + 0.55, x = px + nx * sd * o, z = pz + nz * sd * o;
      A.concrete.box(x, gy, z, len, 0.5 + k * 0.75, 1.1, rot);
      A.seat.box(x, gy + 0.5 + k * 0.75, z, len - 0.6, 0.35, 0.5, rot);
    }
    const bo = tiers * 1.1 + 0.3, bx = px + nx * sd * bo, bz = pz + nz * sd * bo, top = tiers * 0.75 + 4.2;
    A.concrete.box(bx, gy, bz, len, top, 0.6, rot);
    const ro = tiers * 1.1 / 2; A.white.box(px + nx * sd * ro, gy + top, pz + nz * sd * ro, len + 2, 0.35, tiers * 1.1 + 2, rot);
    for (let f = -len / 2 + 4; f <= len / 2 - 4; f += 15) A.white.box(bx + tx * f, gy, bz + tz * f, 0.35, top, 0.35, 0);
    // the fascia: the corner's name and the sponsors
    const fx = px - nx * sd * 0.9, fz = pz - nz * sd * 0.9, h0 = gy + top - 0.6, h1 = gy + top + 0.5;
    A.ads.quad([fx - tx * len / 2, h0, fz - tz * len / 2], [fx + tx * len / 2, h0, fz + tz * len / 2], [fx + tx * len / 2, h1, fz + tz * len / 2], [fx - tx * len / 2, h1, fz - tz * len / 2], [0, 0], [len / 48, 0], [len / 48, 1], [0, 1]);
    for (const k in A) { const m = A[k].mesh(k === 'seat' && s.name.length % 2 ? this.mats.seat2 : this.mats[k]); if (m) this.group.add(m); }
    // its back wall for cars
    const key = Math.floor(bx / CELL) * 100003 + Math.floor(bz / CELL);
    if (!this.cells.has(key)) this.cells.set(key, []);
    this.cells.get(key).push([px - tx * len / 2, pz - tz * len / 2, px + tx * len / 2, pz + tz * len / 2]);
  }
  // the barrier segments near (x, z) (carPhysics gather, via Circuit.gather)
  near(x, z, out) {
    const cx = Math.floor(x / CELL), cz = Math.floor(z / CELL);
    for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) { const L = this.cells.get((cx + a) * 100003 + cz + b); if (L) for (const w of L) out.push(w); }
    return out;
  }
}
