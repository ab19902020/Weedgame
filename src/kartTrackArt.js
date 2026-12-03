// The kart tracks' surfaces and edges (v1.1), shared by the indoor halls and the outdoor circuit (karting.js).
//
// Before, the track was one flat colour between two white lines, the kerbs flat stripes painted on it, and the barriers
// three flat quads each (indoors) or a red-and-white fence of quads (outdoors). Now:
//   - the surface is laid in seven strips across, textured (the grain of polished concrete indoors, of tarmac out),
//     with the racing line rubbered in: darker and (indoors) glossier where the karts run, swinging from the outside
//     to the apex of each bend, and darker still in the braking zones where the tyres lock;
//   - the kerbs are raised, with a sloped lip on each side, in red-and-white blocks, easing in and out at their ends;
//   - the indoor barriers are moulded plastic blocks (a rounded section with a groove along the side, alternating the
//     venue's colour and white, block by block), and on the outside of the tightest bends a belted tyre wall;
//   - outdoors, the barriers are tyre walls: stacks behind a conveyor belt, red and white bands, the tyres' tops seen.
// One draw each: surface, kerbs, barriers, tyre walls' belts and the tyres' tops.
import * as THREE from 'three/webgpu';
import { attribute } from 'three/tsl';
import { radiusAt } from './kartTracks.js';

const C = h => new THREE.Color(h);
// geometry with a colour, a roughness and a uv per vertex, built quad by quad
class Mesh2 {
  constructor() { this.p = []; this.c = []; this.r = []; this.u = []; }
  v(p, c, r, uv) { this.p.push(p[0], p[1], p[2]); this.c.push(c.r, c.g, c.b); this.r.push(r); this.u.push(uv[0], uv[1]); }
  quad(a, b, c, d, ca, cb, cc, cd, ra, rb, rc, rd, ua = [0, 0], ub = [1, 0], uc = [1, 1], ud = [0, 1]) {
    this.v(a, ca, ra, ua); this.v(b, cb, rb, ub); this.v(c, cc, rc, uc); this.v(a, ca, ra, ua); this.v(c, cc, rc, uc); this.v(d, cd, rd, ud);
  }
  flat(a, b, c, d, col, r, uv) { const U = uv || [[0, 0], [1, 0], [1, 1], [0, 1]]; this.quad(a, b, c, d, col, col, col, col, r, r, r, r, ...U); }
  geometry() {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(this.c, 3));
    g.setAttribute('rough', new THREE.Float32BufferAttribute(this.r, 1)); g.setAttribute('uv', new THREE.Float32BufferAttribute(this.u, 2));
    g.computeVertexNormals(); return g;
  }
  mesh(mat, shadow = false) { const m = new THREE.Mesh(this.geometry(), mat); m.castShadow = shadow; m.receiveShadow = true; return m; }
}
function material(map, metal = 0) {
  const m = new THREE.MeshStandardNodeMaterial({ vertexColors: true, map: map || null, metalness: metal, side: THREE.DoubleSide });
  m.roughnessNode = attribute('rough', 'float');
  return m;
}
function canvasTex(w, h, draw) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; t.wrapS = t.wrapT = THREE.RepeatWrapping;
  return t;
}
// a seeded random (the same marks every visit)
function rng(seed) { let s = seed >>> 0 || 1; return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296); }

// the surface's texture, 8 m of track along v and the width across u: grain, patches, seams, and the black arcs of
// tyres; indoors the concrete's saw cuts across it and its trowel swirls
function surfaceTexture(indoor) {
  return canvasTex(256, 1024, (g, w, h) => {
    const R = rng(indoor ? 7 : 11);
    g.fillStyle = indoor ? '#b4b6b9' : '#a9aaa9'; g.fillRect(0, 0, w, h);
    // grain: fine specks, light and dark (tarmac: coarser, the stones showing)
    for (let i = 0; i < (indoor ? 9000 : 16000); i++) {
      const l = R() < 0.5, a = (indoor ? 0.05 : 0.09) + R() * 0.08, s = indoor ? 1 + R() * 2 : 1 + R() * 3;
      g.fillStyle = `rgba(${l ? '255,255,255' : '0,0,0'},${a})`; g.fillRect(R() * w, R() * h, s, s);
    }
    // broad patches (repairs, wear): soft blotches a little lighter or darker
    for (let i = 0; i < 14; i++) {
      const x = R() * w, y = R() * h, r = 30 + R() * 90, gr = g.createRadialGradient(x, y, 0, x, y, r), a = 0.05 + R() * 0.06, d = R() < 0.6;
      gr.addColorStop(0, `rgba(${d ? '0,0,0' : '255,255,255'},${a})`); gr.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = gr; g.fillRect(x - r, y - r, 2 * r, 2 * r);
    }
    if (indoor) {
      // trowel swirls, and a saw cut straight across every 4 m
      g.strokeStyle = 'rgba(255,255,255,0.05)'; g.lineWidth = 3;
      for (let i = 0; i < 40; i++) { const x = R() * w, y = R() * h, r = 20 + R() * 40; g.beginPath(); g.arc(x, y, r, R() * 6, R() * 6 + 1.5); g.stroke(); }
      g.fillStyle = 'rgba(0,0,0,0.35)'; for (let y = 0; y < h; y += h / 2) g.fillRect(0, y, w, 2);
    } else {
      // the tarmac's cracks, sealed with bitumen
      g.strokeStyle = 'rgba(10,10,10,0.35)'; g.lineWidth = 2;
      for (let i = 0; i < 6; i++) { let x = R() * w, y = R() * h; g.beginPath(); g.moveTo(x, y); for (let k = 0; k < 6; k++) { x += (R() - 0.5) * 40; y += R() * 30; g.lineTo(x, y); } g.stroke(); }
    }
    // tyre marks: pairs of dark arcs (a kart's rear tyres) running along, some sweeping across
    for (let i = 0; i < 22; i++) {
      const x = 30 + R() * (w - 60), y = R() * h, len = 80 + R() * 260, bend = (R() - 0.5) * 120, a = 0.12 + R() * 0.22;
      g.strokeStyle = `rgba(12,12,14,${a})`; g.lineWidth = 3 + R() * 3;
      for (const dx of [0, 18 + R() * 4]) { g.beginPath(); g.moveTo(x + dx, y); g.quadraticCurveTo(x + dx + bend * 0.5, y + len * 0.5, x + dx + bend, y + len); g.stroke(); }
    }
    // (rubber dust at the edges: the marbles, as a faint grey speckle near both sides)
    for (let i = 0; i < 1500; i++) { const e = R() < 0.5 ? R() * 18 : w - R() * 18; g.fillStyle = 'rgba(40,40,42,0.25)'; g.fillRect(e, R() * h, 2, 2); }
  });
}
// the tyres' tops (seen above the belt): a row of black rings, their middles darker still, 0.62 m to the repeat
function tyreTopTexture() {
  return canvasTex(128, 64, (g, w, h) => {
    g.fillStyle = '#151517'; g.fillRect(0, 0, w, h);
    for (const cx of [32, 96]) {
      const gr = g.createRadialGradient(cx, 32, 6, cx, 32, 30); gr.addColorStop(0, '#060607'); gr.addColorStop(0.45, '#0b0b0c'); gr.addColorStop(0.5, '#2c2c2f'); gr.addColorStop(0.8, '#3a3a3e'); gr.addColorStop(1, '#19191b');
      g.fillStyle = gr; g.beginPath(); g.arc(cx, 32, 30, 0, 7); g.fill();
      g.strokeStyle = 'rgba(255,255,255,0.08)'; g.lineWidth = 1; for (let k = 0; k < 3; k++) { g.beginPath(); g.arc(cx, 32, 20 + k * 3, 0, 7); g.stroke(); }
    }
  });
}

// the racing line: how far across the track the karts run at each sample (toward the inside of the bends, out wide
// before and after them), and how hard they brake there
export function racingLine(L) {
  const n = L.n, curv = new Float32Array(n), sm = new Float32Array(n), off = new Float32Array(n), brake = new Float32Array(n);
  for (let j = 0; j < n; j++) { const a = (j - 3 + n) % n, b = (j + 3) % n; curv[j] = Math.atan2(Math.sin(L.H[b] - L.H[a]), Math.cos(L.H[b] - L.H[a])); }
  // smoothed over about 6 m either side (a gaussian round the loop)
  const R = Math.max(3, Math.round(6 / (L.ds || 0.5))), wts = []; let ws = 0;
  for (let k = -R; k <= R; k++) { const w = Math.exp(-(k * k) / (R * R / 2.5)); wts.push(w); ws += w; }
  for (let j = 0; j < n; j++) { let s = 0; for (let k = -R; k <= R; k++) s += curv[(j + k + n) % n] * wts[k + R]; sm[j] = s / ws; }
  let mx = 1e-4; for (let j = 0; j < n; j++) mx = Math.max(mx, Math.abs(sm[j]));
  for (let j = 0; j < n; j++) off[j] = Math.max(-1, Math.min(1, sm[j] / (mx * 0.45))) * 0.6 * L.HW[j];
  // braking: where the bend ahead is much sharper than here (about 8 m on)
  const A = Math.round(8 / (L.ds || 0.5));
  for (let j = 0; j < n; j++) brake[j] = Math.max(0, Math.min(1, (Math.abs(sm[(j + A) % n]) - Math.abs(sm[j])) / (mx * 0.5)));
  return { curv, sm, off, brake };
}

// the surface. at(j, o) is the point at sample j, o across (left negative), in the venue's frame; hw(j) the half
// width to cover; base the colour; indoor picks the concrete
export function trackSurface(L, at, { hw, indoor, base, lift = 0.006 }) {
  const n = L.n, { off, brake } = racingLine(L), M = new Mesh2();
  const cuts = [-1, -0.72, -0.44, -0.15, 0.15, 0.44, 0.72, 1];
  const b = C(base), rough0 = indoor ? 0.34 : 0.86, roughLine = indoor ? 0.2 : 0.7;
  const tmp = new THREE.Color();
  const col = (j, o) => {
    const d = (o - off[j]) / 0.95, rub = Math.exp(-d * d) * (0.75 + 0.25 * brake[j]), dk = 1 - 0.46 * rub - 0.14 * brake[j] * Math.exp(-d * d * 0.4);
    return [tmp.copy(b).multiplyScalar(dk).clone(), rough0 + (roughLine - rough0) * rub];
  };
  for (let j = 0; j < n; j++) {
    const k = (j + 1) % n, hj = hw(j), hk = hw(k), vj = L.S[j] / 8, vk = (k === 0 ? L.S[j] + (L.ds || 0.5) : L.S[k]) / 8;
    for (let c = 0; c + 1 < cuts.length; c++) {
      const oa = cuts[c] * hj, ob = cuts[c] * hk, oc = cuts[c + 1] * hk, od = cuts[c + 1] * hj;
      const [ca, ra] = col(j, oa), [cb, rb] = col(k, ob), [cc, rc] = col(k, oc), [cd, rd] = col(j, od);
      const P = (jj, o) => { const p = at(jj, o); p[1] += lift; return p; };
      M.quad(P(j, oa), P(k, ob), P(k, oc), P(j, od), ca, cb, cc, cd, ra, rb, rc, rd, [(cuts[c] + 1) / 2, vj], [(cuts[c] + 1) / 2, vk], [(cuts[c + 1] + 1) / 2, vk], [(cuts[c + 1] + 1) / 2, vj]);
    }
  }
  return M.mesh(material(surfaceTexture(indoor)), false);
}

// raised kerbs: on the inside of every bend tighter than rMax (and outdoors on the exit too), a sloped lip on each side,
// red-and-white blocks a metre long, easing in and out at each end of the run
export function kerbs(L, at, { rMax, exits = false, width = 0.7, into = 0.45, h = 0.045, colA = 0xd8201c, colB = 0xf2f2f2, flags = null }) {
  const n = L.n, { curv } = racingLine(L), M = new Mesh2(), A = C(colA), B = C(colB);
  const want = new Int8Array(n);   // +1 / -1: the side with a kerb (inside), 2 both
  for (let j = 0; j < n; j++) { const r = radiusAt(L, j, 3); if (r < rMax) { want[j] = curv[j] > 0 ? 1 : -1; if (exits && r < rMax * 0.62) want[j] *= 2; } }
  // how far from the ends of its run a sample is (to ease the height in and out)
  const ramp = new Float32Array(n);
  for (let j = 0; j < n; j++) if (want[j]) {
    let a = 0, b = 0; while (a < 40 && want[(j - a - 1 + n) % n]) a++; while (b < 40 && want[(j + b + 1) % n]) b++;
    ramp[j] = Math.min(1, Math.min(a, b) * (L.ds || 0.5) / 1.2);
  }
  for (let j = 0; j < n; j++) {
    if (!want[j]) continue;
    const k = (j + 1) % n; if (!want[k]) continue;
    if (flags) flags[j] = 1;
    const sides = Math.abs(want[j]) === 2 ? [Math.sign(want[j]), -Math.sign(want[j])] : [want[j]];
    const col = Math.floor(L.S[j] / 1.0) % 2 ? A : B, dark = col.clone().multiplyScalar(0.8);
    for (const s of sides) {
      const hwj = L.HW[j], hwk = L.HW[k], yj = h * ramp[j], yk = h * ramp[k];
      // the section across: on the track (into it), up the inner slope, the top, down the outer slope
      const prof = [[-into, 0.002], [-into + 0.14, 1], [width - into - 0.12, 1], [width - into, 0.1]];
      for (let c = 0; c + 1 < prof.length; c++) {
        const [o0, f0] = prof[c], [o1, f1] = prof[c + 1];
        const P = (jj, hwx, o, f, y) => { const p = at(jj, s * (hwx + o)); p[1] += 0.004 + f * y; return p; };
        const a = P(j, hwj, o0, f0, yj), b = P(k, hwk, o0, f0, yk), cc = P(k, hwk, o1, f1, yk), d = P(j, hwj, o1, f1, yj);
        const cl = c === 1 ? col : dark;
        if (s > 0) M.flat(a, b, cc, d, cl, 0.5); else M.flat(b, a, d, cc, cl, 0.5);
      }
    }
  }
  return M.p.length ? M.mesh(material(null), false) : null;
}

// the indoor barriers: moulded plastic blocks along each barrier line (sampled at the track's samples: [x, z, y, j]),
// at floor height F, alternating the venue's colour and white every 1.5 m; on the outside of the tightest bends
// (radius under tyreR) a belted tyre wall instead. Returns the meshes.
export function indoorBarriers(L, lines, F, accent, { tyreR = 10 } = {}) {
  const { curv } = racingLine(L), blocks = new Mesh2(), belt = new Mesh2(), tops = new Mesh2();
  const acc = C(accent), white = C(0xf0f0ee), groove = C(0x2a2b2e), beltC = C(0x17181a);
  // the blocks' section (across, up): a wide foot, the groove, a rounded top
  const SEC = [[0.3, 0], [0.3, 0.36], [0.26, 0.4], [0.26, 0.46], [0.3, 0.5], [0.28, 0.66], [0.2, 0.76], [0.08, 0.8]];
  const sec = [...SEC, ...SEC.slice().reverse().map(([x, y]) => [-x, y])];
  for (const l of lines) for (let k = 0; k + 1 < l.length; k++) {
    const [a1, b1, y1, i1] = l[k], [a2, b2, y2] = l[k + 1];
    const dx = a2 - a1, dz = b2 - b1, len = Math.hypot(dx, dz) || 1, px = -dz / len, pz = dx / len;
    // which side of the track this is, and whether it's the outside of a tight bend
    const h = L.H[i1], side = Math.sign((a1 - L.X[i1]) * -Math.sin(h) + (b1 - L.Z[i1]) * Math.cos(h)) || 1;
    const tight = radiusAt(L, i1, 3) < tyreR && side !== (curv[i1] > 0 ? 1 : -1);
    const yb1 = F + y1, yb2 = F + y2;
    const q = (o, y, a, b) => [a + px * o, y, b + pz * o];
    if (tight) {
      // the belt: both faces and the top edge; a band of the venue's colour along it; the tyres' tops behind
      const top = 0.85, s1 = L.S[i1] / 0.62, s2 = s1 + len / 0.62;
      for (const o of [0.32, -0.32]) {
        const f = o > 0 ? [q(o, yb1, a1, b1), q(o, yb2, a2, b2), q(o, yb2 + top, a2, b2), q(o, yb1 + top, a1, b1)] : [q(o, yb2, a2, b2), q(o, yb1, a1, b1), q(o, yb1 + top, a1, b1), q(o, yb2 + top, a2, b2)];
        belt.flat(f[0], f[1], f[2], f[3], beltC, 0.75);
        const g = (y0, y) => [q(o * 1.01, y0 + y, a1, b1), q(o * 1.01, y0 + y, a2, b2)];
        const [l0, l1] = g(yb1, 0.48), [, l2] = g(yb2, 0.48), [u0] = g(yb1, 0.62), [, u2] = g(yb2, 0.62);
        void l1; belt.flat(l0, l2, u2, u0, acc, 0.5);
      }
      tops.flat(q(0.32, yb1 + top, a1, b1), q(0.32, yb2 + top, a2, b2), q(-0.32, yb2 + top, a2, b2), q(-0.32, yb1 + top, a1, b1), C(0xffffff), 0.9, [[s1, 0], [s2, 0], [s2, 1], [s1, 1]]);
      continue;
    }
    const col = Math.floor(L.S[i1] / 1.5) % 2 ? acc : white;
    // (a block's end: the colour darkens over its last few centimetres, a seam between it and the next)
    const seam = Math.floor(L.S[i1] / 1.5) !== Math.floor((L.S[i1] + len) / 1.5);
    for (let c = 0; c + 1 < sec.length; c++) {
      const [o0, h0] = sec[c], [o1, h1] = sec[c + 1];
      const cl = (c === 2 || c === sec.length - 4) ? groove : seam ? col.clone().multiplyScalar(0.82) : col;
      blocks.flat(q(o0, yb1 + h0, a1, b1), q(o0, yb2 + h0, a2, b2), q(o1, yb2 + h1, a2, b2), q(o1, yb1 + h1, a1, b1), cl, 0.38);
    }
  }
  const out = [];
  if (blocks.p.length) out.push(blocks.mesh(material(null), true));
  if (belt.p.length) out.push(belt.mesh(material(null), true));
  if (tops.p.length) out.push(tops.mesh(material(tyreTopTexture()), false));
  return out;
}

// the outdoor tyre walls: along each barrier line, a conveyor belt over the stacked tyres in red and white bands, the
// tyres' tops behind it. groundY(x, z, j) the land's height under a line point
export function tyreWalls(L, lines, groundY, { colA = 0xd8201c, colB = 0xf2f2f2, top = 0.85 } = {}) {
  const belt = new Mesh2(), tops = new Mesh2(), A = C(colA), B = C(colB), dark = C(0x17181a);
  for (const l of lines) for (let k = 0; k + 1 < l.length; k++) {
    const [a1, b1, , i1] = l[k], [a2, b2, , i2] = l[k + 1];
    const dx = a2 - a1, dz = b2 - b1, len = Math.hypot(dx, dz) || 1, px = -dz / len * 0.34, pz = dx / len * 0.34;
    const y1 = groundY(a1, b1, i1), y2 = groundY(a2, b2, i2), band = Math.floor(L.S[i1] / 2) % 2 ? A : B;
    const q = (o, y, a, b) => [a + px * o, y, b + pz * o];
    for (const o of [1, -1]) {
      // the belt: dark rubber, a wide band of colour across its middle (the bands alternate every 2 m)
      const strip = (ya, yb, c) => {
        const f = o > 0 ? [q(o, y1 + ya, a1, b1), q(o, y2 + ya, a2, b2), q(o, y2 + yb, a2, b2), q(o, y1 + yb, a1, b1)] : [q(o, y2 + ya, a2, b2), q(o, y1 + ya, a1, b1), q(o, y1 + yb, a1, b1), q(o, y2 + yb, a2, b2)];
        belt.flat(f[0], f[1], f[2], f[3], c, 0.72);
      };
      strip(-0.12, 0.2, dark); strip(0.2, 0.62, band); strip(0.62, top, dark);
    }
    const s1 = L.S[i1] / 0.62, s2 = s1 + len / 0.62;
    tops.flat(q(1, y1 + top, a1, b1), q(1, y2 + top, a2, b2), q(-1, y2 + top, a2, b2), q(-1, y1 + top, a1, b1), C(0xffffff), 0.9, [[s1, 0], [s2, 0], [s2, 1], [s1, 1]]);
  }
  const out = [];
  if (belt.p.length) out.push(belt.mesh(material(null), true));
  if (tops.p.length) out.push(tops.mesh(material(tyreTopTexture()), false));
  return out;
}
