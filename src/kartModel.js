// The karts (v1.0, rebuilt): a rental kart built here piece by piece, after the Sodikart RT8 and the Birel N35 the
// UK's indoor tracks run. It has a tubular chassis, a nose cone, side pods, a front panel and a full-width rear
// bumper in the livery, a fibreglass seat, a Honda-style single on the right with its tank, air box and silencer,
// a chrome rear axle with its brake disc, and four wheels on rims with holes in the face and tyres with lettering
// round the sidewall (so you can see them roll). A driver sits in it in a two-tone suit and a painted helmet, hands
// on the wheel.
//
// v0.98 had three faults: the front wheels and the steering wheel turned the wrong way (the physics' steer is
// positive to the right, +X here is the kart's left); the tyres were plain discs, so nothing showed them roll; and
// the driver's hands left the wheel when it turned. Now:
//   - the front wheels turn on their kingpins, with Ackermann geometry (the inside wheel turns more);
//   - all four roll with the ground speed, and the rears stop dead when the brake locks them;
//   - the steering wheel turns about its column, about three times the road wheels' angle;
//   - the driver's arms follow the wheel (two-bone IK from the shoulders to hands fixed on the rim), the head looks
//     into the corner and tilts against the g, the body sways with it, and the engine shakes it all a little.
//
// Draw calls a kart: the body (one mesh, vertex colours with per-vertex metal and roughness), the numbers, four
// wheels, the steering wheel, the driver's body, the helmet, and four arm segments.
import * as THREE from 'three/webgpu';
import { attribute } from 'three/tsl';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js';

// body: nose, pods, panel and bumper; accent: the stripes; frame: the chassis tubes; rim: the wheels; suit and suit2:
// the race suit and its panels; helmet, helmet2: the helmet and its stripe. The first is the house kart (yours).
export const KART_LIVERIES = [
  { name: 'Violet', body: 0x6a2bd8, accent: 0xffd21a, frame: 0x2a2d33, rim: 0xffd21a, suit: 0x2a1a55, suit2: 0xffd21a, helmet: 0xffd21a, helmet2: 0x6a2bd8 },
  { name: 'Scarlet', body: 0xe0161e, accent: 0xf4f4f4, frame: 0xd8dadc, rim: 0xf4f4f4, suit: 0x1d1d22, suit2: 0xe0161e, helmet: 0xf4f4f4, helmet2: 0xe0161e },
  { name: 'Ocean', body: 0x1560e0, accent: 0xff7a00, frame: 0x2a2d33, rim: 0xff7a00, suit: 0x0d2350, suit2: 0xff7a00, helmet: 0xff7a00, helmet2: 0x1560e0 },
  { name: 'Racing green', body: 0x0d7a3e, accent: 0xd4af37, frame: 0x16181c, rim: 0xd4af37, suit: 0x0b2a18, suit2: 0xd4af37, helmet: 0xd4af37, helmet2: 0x0d7a3e },
  { name: 'Tangerine', body: 0xff6a00, accent: 0x1f2f8a, frame: 0x1f2f8a, rim: 0x1f2f8a, suit: 0x1f2f8a, suit2: 0xff6a00, helmet: 0xf4f4f4, helmet2: 0xff6a00 },
  { name: 'Ice', body: 0xf2f4f6, accent: 0xd0151d, frame: 0xd0151d, rim: 0xd0151d, suit: 0xd0151d, suit2: 0xf2f4f6, helmet: 0x111318, helmet2: 0xd0151d },
  { name: 'Venom', body: 0x111215, accent: 0x7cff1a, frame: 0x7cff1a, rim: 0x7cff1a, suit: 0x111215, suit2: 0x7cff1a, helmet: 0x7cff1a, helmet2: 0x111215 },
  { name: 'Hornet', body: 0xffd400, accent: 0x111215, frame: 0x111215, rim: 0x111215, suit: 0x2b2b2b, suit2: 0xffd400, helmet: 0xffd400, helmet2: 0x111215 },
  { name: 'Neon', body: 0x00c8e0, accent: 0xff1fb4, frame: 0xff1fb4, rim: 0xff1fb4, suit: 0x0b3640, suit2: 0xff1fb4, helmet: 0xff1fb4, helmet2: 0x00c8e0 },
  { name: 'Candy', body: 0xff5aa8, accent: 0xf4f4f4, frame: 0xf4f4f4, rim: 0xf4f4f4, suit: 0x55163a, suit2: 0xff5aa8, helmet: 0xf4f4f4, helmet2: 0xff5aa8 },
  { name: 'Gunmetal', body: 0x6c747c, accent: 0xff3a1a, frame: 0x16181c, rim: 0xff3a1a, suit: 0x22262b, suit2: 0xff3a1a, helmet: 0xff3a1a, helmet2: 0x6c747c },
  { name: 'Royal', body: 0x16205c, accent: 0xd8b13a, frame: 0xd8b13a, rim: 0xd8b13a, suit: 0x16205c, suit2: 0xd8b13a, helmet: 0xf4f4f4, helmet2: 0x16205c },
];
// the kart's measurements (model space: +Z forward, +Y up, +X the kart's left, the ground at y 0): the wheel centres
// and radii, the track widths, the kingpins' offset in from the wheels, the steering wheel's hub
export const KART_DIM = {
  L: 1.86, W: 1.36, wb: 1.12, rF: 0.128, rR: 0.142, wF: 0.125, wR: 0.19, zF: 0.56, zR: -0.56, tF: 1.0, tR: 1.18, kp: 0.075,
  hub: [0, 0.47, 0.215], wheelR: 0.14, steerRatio: 3.0,
};
const D = KART_DIM;
// the column: from the floor at the front up to the hub; the wheel faces back along it to the driver
const COL_BASE = new THREE.Vector3(0, 0.08, 0.6), HUB = new THREE.Vector3(...D.hub);
const COL_N = HUB.clone().sub(COL_BASE).normalize();                       // (towards the driver)
const COL_T = new THREE.Vector3(0, COL_N.z, -COL_N.y).negate();             // (the wheel's "top": up and forward)
const COL_X = new THREE.Vector3().crossVectors(COL_T, COL_N);               // (the wheel's right: the kart's -X)
const COL_Q = new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(COL_X, COL_T, COL_N));

// ------------------------------------------------------------------ a kit of parts, merged into one geometry
// every part carries its colour and its metalness and roughness (one material draws the lot)
class Kit {
  constructor() { this.parts = []; }
  add(g, col, metal = 0, rough = 0.5, white = false) {
    g = g.index ? g.toNonIndexed() : g;
    if (!g.attributes.normal) g.computeVertexNormals();
    this.parts.push([g, new THREE.Color(col), metal, rough, white]); return g;
  }
  geometry() {
    let n = 0; for (const [g] of this.parts) n += g.attributes.position.count;
    const P = new Float32Array(n * 3), N = new Float32Array(n * 3), Cc = new Float32Array(n * 3), M = new Float32Array(n * 2), UV = new Float32Array(n * 2);
    let o = 0;
    for (const [g, c, m, r, white] of this.parts) {
      const k = g.attributes.position.count;
      P.set(g.attributes.position.array, o * 3); N.set(g.attributes.normal.array, o * 3);
      const uv = g.attributes.uv;
      for (let i = 0; i < k; i++) {
        Cc[(o + i) * 3] = c.r; Cc[(o + i) * 3 + 1] = c.g; Cc[(o + i) * 3 + 2] = c.b; M[(o + i) * 2] = m; M[(o + i) * 2 + 1] = r;
        // (a part with no texture of its own samples the texture's white corner)
        if (uv && !white) { UV[(o + i) * 2] = uv.getX(i); UV[(o + i) * 2 + 1] = uv.getY(i); } else { UV[(o + i) * 2] = 0.004; UV[(o + i) * 2 + 1] = 0.996; }
      }
      o += k;
    }
    const out = new THREE.BufferGeometry();
    out.setAttribute('position', new THREE.BufferAttribute(P, 3)); out.setAttribute('normal', new THREE.BufferAttribute(N, 3));
    out.setAttribute('color', new THREE.BufferAttribute(Cc, 3)); out.setAttribute('mr', new THREE.BufferAttribute(M, 2)); out.setAttribute('uv', new THREE.BufferAttribute(UV, 2));
    out.computeBoundingSphere();
    return out;
  }
}
const V3 = (x, y, z) => new THREE.Vector3(x, y, z);
// a round tube between two points
function tube(a, b, r, seg = 8) {
  const A = Array.isArray(a) ? V3(...a) : a, B = Array.isArray(b) ? V3(...b) : b, d = B.clone().sub(A), L = d.length();
  const g = new THREE.CylinderGeometry(r, r, L, seg, 1, false);
  g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(V3(0, 1, 0), d.normalize()));
  const m = A.clone().lerp(B, 0.5); return g.translate(m.x, m.y, m.z);
}
// a tube along a polyline, with a ball at each joint (the chassis' bends)
function rail(kit, pts, r, col, metal, rough) {
  for (let i = 0; i + 1 < pts.length; i++) kit.add(tube(pts[i], pts[i + 1], r), col, metal, rough);
  for (let i = 1; i + 1 < pts.length; i++) kit.add(new THREE.SphereGeometry(r, 8, 6).translate(...pts[i]), col, metal, rough);
}
const rbox = (cx, cy, cz, sx, sy, sz, rad = 0.02) => new RoundedBoxGeometry(sx, sy, sz, 2, Math.min(rad, sx / 2 - 1e-3, sy / 2 - 1e-3, sz / 2 - 1e-3)).translate(cx, cy, cz);
// a closed polyline's corners rounded off (Chaikin's cutting, n times)
function chaikin(pts, n) {
  for (let k = 0; k < n; k++) {
    const o = [];
    for (let i = 0; i < pts.length; i++) { const a = pts[i], b = pts[(i + 1) % pts.length]; o.push([a[0] * 0.75 + b[0] * 0.25, a[1] * 0.75 + b[1] * 0.25], [a[0] * 0.25 + b[0] * 0.75, a[1] * 0.25 + b[1] * 0.75]); }
    pts = o;
  }
  return pts;
}
// a side profile (z, y) pushed out across the kart from x0 to x1, its corners rounded (`smooth`) and its edges
// bevelled (`bev`); `taper(z, y)` narrows it in plan about `cx` (a nose narrower at the front, pods tucked in at
// their ends); smooth normals
function profile(pts, x0, x1, bev = 0.02, { smooth = 2, taper = null, cx = (x0 + x1) / 2 } = {}) {
  const s = new THREE.Shape(chaikin(pts, smooth).map(([z, y]) => new THREE.Vector2(z, y)));
  const depth = Math.max(0.002, x1 - x0 - 2 * bev);
  let g = new THREE.ExtrudeGeometry(s, { depth, bevelEnabled: bev > 0, bevelThickness: bev, bevelSize: bev * 0.8, bevelSegments: 3, curveSegments: 4 });
  // shape x -> z, shape y -> y, extrusion -> -x (a proper rotation, so the faces stay outward)
  g.applyMatrix4(new THREE.Matrix4().set(0, 0, -1, x1 - bev, 0, 1, 0, 0, 1, 0, 0, 0, 0, 0, 0, 1));
  if (taper) { const P = g.attributes.position; for (let i = 0; i < P.count; i++) P.setX(i, cx + (P.getX(i) - cx) * taper(P.getZ(i), P.getY(i))); }
  g.deleteAttribute('normal'); g.deleteAttribute('uv');
  g = mergeVertices(g, 1e-4); g.computeVertexNormals();
  return g;
}
const sstep = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

// ------------------------------------------------------------------ the textures
let _tyreTex = null, _numTex = null;
// the tyre: black rubber, a slick tread with a worn band, the maker's name and size round both sidewalls in white;
// the top-left corner white (for the untextured parts)
function tyreTexture() {
  if (_tyreTex) return _tyreTex;
  const c = document.createElement('canvas'); c.width = 1024; c.height = 128; const g = c.getContext('2d');
  g.fillStyle = '#1a1a1c'; g.fillRect(0, 0, c.width, c.height);
  // the tread (the middle of the profile): a slightly lighter scuffed band, fine grain
  const gr = g.createLinearGradient(0, 40, 0, 88); gr.addColorStop(0, '#202022'); gr.addColorStop(0.5, '#2a2a2c'); gr.addColorStop(1, '#202022');
  g.fillStyle = gr; g.fillRect(0, 40, c.width, 48);
  for (let i = 0; i < 3000; i++) { g.fillStyle = Math.random() < 0.5 ? 'rgba(255,255,255,0.05)' : 'rgba(0,0,0,0.12)'; g.fillRect(Math.random() * c.width, 40 + Math.random() * 48, 2, 1); }
  // the sidewalls' lettering (four times round each side) and a coloured ring
  g.textAlign = 'center'; g.textBaseline = 'middle';
  for (const [y, flip] of [[18, false], [110, true]]) {
    for (let k = 0; k < 4; k++) {
      const x = (k + 0.5) * c.width / 4;
      g.save(); g.translate(x, y); if (flip) g.scale(1, -1);
      g.fillStyle = '#e9e9e4'; g.font = 'bold 15px Arial Black, Arial, sans-serif'; g.fillText(k % 2 ? 'APEX  KART  SLICK' : 'APEX RACING', 0, 0);
      g.restore();
      g.fillStyle = '#e9e9e4'; g.fillRect(x + 100, y - 2, 20, 4);
    }
    g.fillStyle = '#d6a21c'; g.fillRect(0, flip ? 97 : 29, c.width, 2);
  }
  g.fillStyle = '#ffffff'; g.fillRect(0, 0, 10, 10);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; t.wrapS = THREE.RepeatWrapping;
  return (_tyreTex = t);
}
// the race numbers, one plate per livery: white with a black number and a border in the livery's accent
function numberTexture() {
  if (_numTex) return _numTex;
  const N = KART_LIVERIES.length, c = document.createElement('canvas'); c.width = 128 * 4; c.height = 128 * Math.ceil(N / 4); const g = c.getContext('2d');
  for (let i = 0; i < N; i++) {
    const x = (i % 4) * 128, y = Math.floor(i / 4) * 128, L = KART_LIVERIES[i];
    g.fillStyle = '#' + L.accent.toString(16).padStart(6, '0'); g.fillRect(x, y, 128, 128);
    g.fillStyle = '#f7f7f4'; g.beginPath(); g.roundRect(x + 8, y + 8, 112, 112, 18); g.fill();
    g.fillStyle = '#111'; g.font = 'bold 86px Arial Black, Arial, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(String(i + 1), x + 64, y + 70);
  }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  return (_numTex = t);
}
const numUV = i => { const N = KART_LIVERIES.length, rows = Math.ceil(N / 4), u0 = (i % 4) / 4, v1 = 1 - Math.floor(i / 4) / rows; return [u0, v1 - 1 / rows, u0 + 0.25, v1]; };

// ------------------------------------------------------------------ the parts
// the bodywork and chassis in one livery (everything that doesn't move on its own)
function bodyGeometry(L) {
  const k = new Kit(), body = L.body, acc = L.accent, frame = L.frame, black = 0x141518, dark = 0x2b2e33, chrome = 0xd8dade, alu = 0xa9adb3;
  const yR = 0.075, rT = 0.0155;
  // --- the chassis: two main rails bending in at the front, cross members, the front axle beam, the bumpers' tubes
  for (const s of [1, -1]) rail(k, [[s * 0.2, 0.13, 0.74], [s * 0.24, yR, 0.6], [s * 0.3, yR, 0.36], [s * 0.32, yR, -0.3], [s * 0.3, yR, -0.62]], rT, frame, 0.5, 0.35);
  for (const z of [0.6, 0.2, -0.3, -0.62]) { const w = z > 0.5 ? 0.24 : z < -0.5 ? 0.3 : 0.31; k.add(tube([-w, yR, z], [w, yR, z], rT), frame, 0.5, 0.35); }
  // the front axle beam out to the kingpin bosses (and the bosses themselves, upright)
  const kx = D.tF / 2 - D.kp;
  for (const s of [1, -1]) {
    k.add(tube([s * 0.24, yR + 0.01, D.zF], [s * (kx - 0.02), D.rF, D.zF], 0.017), frame, 0.5, 0.35);
    k.add(tube([s * kx, D.rF - 0.07, D.zF], [s * kx, D.rF + 0.07, D.zF], 0.022, 10), alu, 0.8, 0.3);
  }
  // the rear axle bearing carriers and the seat struts
  for (const s of [1, -1]) {
    k.add(rbox(s * 0.3, D.rR, D.zR, 0.05, 0.12, 0.09, 0.012), alu, 0.85, 0.3);
    k.add(tube([s * 0.3, yR, D.zR + 0.05], [s * 0.3, D.rR - 0.05, D.zR], 0.014), frame, 0.5, 0.35);
    k.add(tube([s * 0.16, 0.42, -0.41], [s * 0.3, yR, -0.62], 0.011), frame, 0.5, 0.35);
  }
  // the floor tray (aluminium chequer plate between the rails)
  k.add(rbox(0, yR - 0.004, 0.18, 0.46, 0.006, 0.62, 0.003), alu, 0.75, 0.45);
  // the fuel tank in front of the seat (translucent white plastic, the cap on top)
  k.add(rbox(0, 0.13, 0.13, 0.22, 0.11, 0.2, 0.035), 0xe8e4d8, 0, 0.35);
  k.add(new THREE.CylinderGeometry(0.022, 0.022, 0.02, 12).translate(0, 0.19, 0.12), black, 0, 0.5);
  // the pedals: throttle (right) and brake (left), on a crossbar near the front
  k.add(tube([-0.13, 0.1, 0.5], [0.13, 0.1, 0.5], 0.008), alu, 0.8, 0.35);
  for (const s of [1, -1]) k.add(rbox(s * 0.1, 0.15, 0.52, 0.06, 0.1, 0.012, 0.004).rotateX(-0.35), s > 0 ? alu : 0x2a2a2a, 0.7, 0.4);
  // --- the bodywork, in the livery
  // the nose cone: ahead of the front wheels, wide and low, narrowing to the front, the bumper tube in its lip
  k.add(profile([[0.7, 0.05], [0.93, 0.05], [0.965, 0.1], [0.945, 0.16], [0.86, 0.195], [0.73, 0.205], [0.69, 0.17]], -0.54, 0.54, 0.03,
    { smooth: 1, taper: z => 1 - 0.22 * sstep(0.72, 0.97, z) }), body, 0.05, 0.28);
  // its accent stripes over the top, either side of the middle
  for (const x of [0.1, -0.1]) k.add(profile([[0.94, 0.15], [0.86, 0.2], [0.73, 0.21], [0.72, 0.19], [0.85, 0.18], [0.93, 0.13]], x - 0.035, x + 0.035, 0.004, { smooth: 1 }), acc, 0.05, 0.3);
  // the bridge from the nose back to the front panel (a narrow spine between the front wheels)
  k.add(profile([[0.45, 0.06], [0.74, 0.06], [0.74, 0.16], [0.56, 0.2], [0.47, 0.2]], -0.2, 0.2, 0.02), body, 0.05, 0.28);
  for (const s of [1, -1]) k.add(tube([s * 0.4, 0.075, 0.82], [s * 0.2, 0.13, 0.74], 0.014), chrome, 1, 0.2);
  // the front panel: up from the spine to just under the steering wheel, curved, a lip turned back at the top
  k.add(profile([[0.47, 0.17], [0.52, 0.2], [0.38, 0.5], [0.335, 0.5], [0.355, 0.46], [0.445, 0.2]], -0.2, 0.2, 0.014,
    { smooth: 1, taper: (z, y) => 1 - 0.15 * sstep(0.3, 0.5, y) }), body, 0.05, 0.28);
  k.add(profile([[0.385, 0.505], [0.33, 0.505], [0.33, 0.475], [0.35, 0.465]], -0.17, 0.17, 0.006, { smooth: 1 }), acc, 0.05, 0.3);
  // the side pods: between the wheels, their outer sides tucked in at both ends, the top running down at the back;
  // the accent along the top
  for (const s of [1, -1]) {
    const xi = s > 0 ? 0.35 : -0.63, xo = s > 0 ? 0.63 : -0.35, cxi = s * 0.35;
    const tuck = z => 1 - 0.32 * sstep(0.12, 0.38, Math.abs(z + 0.01));
    k.add(profile([[0.37, 0.06], [0.36, 0.17], [0.25, 0.23], [-0.18, 0.23], [-0.33, 0.18], [-0.37, 0.08], [-0.33, 0.045], [0.33, 0.045]], xi, xo, 0.03,
      { taper: tuck, cx: cxi }), body, 0.05, 0.28);
    k.add(profile([[0.27, 0.235], [-0.18, 0.235], [-0.27, 0.205], [-0.18, 0.222], [0.25, 0.222]], s > 0 ? 0.42 : -0.56, s > 0 ? 0.56 : -0.42, 0.004,
      { smooth: 1, taper: tuck, cx: cxi }), acc, 0.05, 0.3);
    k.add(tube([s * 0.32, yR, 0.3], [s * 0.55, 0.09, 0.28], 0.013), frame, 0.5, 0.35);
    k.add(tube([s * 0.32, yR, -0.28], [s * 0.55, 0.09, -0.26], 0.013), frame, 0.5, 0.35);
  }
  // the rear bumper: a full-width plastic moulding behind the back wheels, the accent band across it
  k.add(profile([[-0.71, 0.06], [-0.71, 0.19], [-0.745, 0.225], [-0.86, 0.215], [-0.905, 0.15], [-0.885, 0.06]], -0.76, 0.76, 0.03,
    { taper: z => 1 - 0.08 * sstep(-0.75, -0.9, z) }), body, 0.05, 0.3);
  k.add(profile([[-0.885, 0.13], [-0.87, 0.19], [-0.895, 0.19], [-0.915, 0.13]], -0.68, 0.68, 0.004, { smooth: 0 }), acc, 0.05, 0.3);
  for (const s of [1, -1]) k.add(tube([s * 0.3, yR, -0.62], [s * 0.45, 0.12, -0.72], 0.014), frame, 0.5, 0.35);
  // the seat: a fibreglass bucket leaning back, its sides wrapping the driver's hips
  k.add(profile([[0.06, 0.1], [0.04, 0.155], [-0.16, 0.13], [-0.27, 0.17], [-0.42, 0.6], [-0.36, 0.63], [-0.22, 0.24], [-0.13, 0.19], [0.03, 0.2], [0.09, 0.14]], -0.17, 0.17, 0.03), black, 0.1, 0.22);
  for (const s of [1, -1]) k.add(profile([[0.0, 0.16], [-0.25, 0.18], [-0.38, 0.5], [-0.34, 0.52], [-0.2, 0.3], [-0.02, 0.24]], s > 0 ? 0.15 : -0.2, s > 0 ? 0.2 : -0.15, 0.015), black, 0.1, 0.22);
  // --- the engine on the right (the kart's -X), behind the seat: the block, the head and its fins, the recoil
  // starter facing out, the fuel tank on top, the air box beside it, the silencer running back to the bumper
  const ex = -0.34, ez = -0.36;
  k.add(rbox(ex, 0.21, ez, 0.2, 0.17, 0.2, 0.025), 0x3a3d42, 0.6, 0.45);
  k.add(rbox(ex + 0.05, 0.33, ez + 0.02, 0.13, 0.1, 0.14, 0.02), 0x8d9197, 0.7, 0.4);
  for (let f = 0; f < 5; f++) k.add(rbox(ex + 0.05, 0.3 + f * 0.018, ez + 0.02, 0.17, 0.005, 0.17, 0.002), 0x8d9197, 0.75, 0.4);
  k.add(new THREE.CylinderGeometry(0.075, 0.075, 0.04, 18).rotateZ(Math.PI / 2).translate(ex - 0.12, 0.24, ez), 0xc4161c, 0.2, 0.4);
  k.add(new THREE.CylinderGeometry(0.02, 0.02, 0.03, 10).rotateZ(Math.PI / 2).translate(ex - 0.15, 0.24, ez), black, 0, 0.5);
  k.add(rbox(ex - 0.01, 0.4, ez - 0.03, 0.2, 0.08, 0.16, 0.03), 0xc4161c, 0.25, 0.35);
  k.add(new THREE.CylinderGeometry(0.06, 0.06, 0.11, 16).rotateZ(Math.PI / 2).translate(ex - 0.1, 0.34, ez + 0.13), black, 0.05, 0.6);
  k.add(new THREE.CylinderGeometry(0.035, 0.035, 0.3, 14).rotateX(Math.PI / 2).translate(-0.16, 0.2, -0.54), chrome, 1, 0.22);
  k.add(tube([ex + 0.06, 0.24, ez - 0.05], [-0.16, 0.2, -0.4], 0.016), 0x6a5a48, 0.8, 0.35);
  // the chain from the engine's sprocket to the axle's, under a black guard
  k.add(rbox(-0.25, 0.17, -0.46, 0.03, 0.09, 0.26, 0.012), black, 0.1, 0.5);
  // --- the rear axle (chrome), the brake disc and its red caliper on the left
  k.add(new THREE.CylinderGeometry(0.02, 0.02, D.tR - 0.06, 14).rotateZ(Math.PI / 2).translate(0, D.rR, D.zR), chrome, 1, 0.18);
  k.add(new THREE.CylinderGeometry(0.095, 0.095, 0.008, 24).rotateZ(Math.PI / 2).translate(0.16, D.rR, D.zR), 0x9a9da2, 0.9, 0.35);
  k.add(rbox(0.16, D.rR + 0.08, D.zR + 0.02, 0.04, 0.05, 0.07, 0.01), 0xd0151d, 0.3, 0.35);
  k.add(new THREE.CylinderGeometry(0.06, 0.06, 0.01, 20).rotateZ(Math.PI / 2).translate(-0.25, D.rR, D.zR), dark, 0.8, 0.4);
  // --- the steering column up to the hub, and its bracket on the panel
  k.add(tube(COL_BASE, HUB.clone().addScaledVector(COL_N, -0.03), 0.012), alu, 0.85, 0.3);
  k.add(rbox(0, 0.33, 0.39, 0.06, 0.03, 0.04, 0.008), alu, 0.85, 0.3);
  return k.geometry();
}
// the number plates: on the front panel and on both pods, in the livery's slot of the atlas
function numberGeometry(i) {
  const [u0, v0, u1, v1] = numUV(i), P = [], UV = [];
  const quad = (c, ux, uy, sx, sy) => {   // centre, the plate's right and up directions, half sizes
    const A = c.clone().addScaledVector(ux, -sx).addScaledVector(uy, -sy), B = c.clone().addScaledVector(ux, sx).addScaledVector(uy, -sy);
    const Cq = c.clone().addScaledVector(ux, sx).addScaledVector(uy, sy), Dq = c.clone().addScaledVector(ux, -sx).addScaledVector(uy, sy);
    for (const [p, u, v] of [[A, u0, v0], [B, u1, v0], [Cq, u1, v1], [A, u0, v0], [Cq, u1, v1], [Dq, u0, v1]]) { P.push(p.x, p.y, p.z); UV.push(u, v); }
  };
  // front panel: its face leans back; the plate faces forward-up (seen from the front, +X is to the viewer's right)
  const up = V3(0, 0.3, -0.13).normalize(), n = V3(0, 0.13, 0.3).normalize();
  quad(V3(0, 0.335, 0.425).addScaledVector(n, 0.014), V3(-1, 0, 0), up, 0.085, 0.085);
  // the pods' outer faces (left pod faces +X: seen from there, forward is to the right... of a viewer facing -X)
  quad(V3(0.623, 0.15, -0.02), V3(0, 0, -1), V3(0, 1, 0), 0.07, 0.07);
  quad(V3(-0.623, 0.15, -0.02), V3(0, 0, 1), V3(0, 1, 0), 0.07, 0.07);
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(UV, 2)); g.computeVertexNormals();
  return g;
}
// a wheel: the tyre (lathed, its texture round it) and the rim (a barrel and a face with five holes and the hub),
// centred on its axle along X, the rim's face to +X (the right-hand wheels are turned round)
function wheelGeometry(R, w, rimCol) {
  const k = new Kit(), rimR = 0.066, hw = w / 2, sh = Math.min(0.03, hw * 0.45), rb = rimR + 0.004;
  const pts = [];
  pts.push(new THREE.Vector2(rb, -hw * 0.86));
  pts.push(new THREE.Vector2(rb + (R - sh - rb) * 0.5, -hw * 0.97));
  for (let i = 0; i <= 4; i++) { const a = -Math.PI / 2 + i / 4 * Math.PI / 2; pts.push(new THREE.Vector2(R - sh + Math.cos(a) * sh * 1.0 + sh * (i ? 0 : 0), -hw + sh + Math.sin(a) * sh)); }
  for (let i = 0; i <= 4; i++) { const a = i / 4 * Math.PI / 2; pts.push(new THREE.Vector2(R - sh + Math.cos(a) * sh, hw - sh + Math.sin(a) * sh)); }
  pts.push(new THREE.Vector2(rb + (R - sh - rb) * 0.5, hw * 0.97));
  pts.push(new THREE.Vector2(rb, hw * 0.86));
  // (the lathe goes round Y; turned so the axle is X)
  const tyre = new THREE.LatheGeometry(pts, 36).rotateZ(-Math.PI / 2);
  k.add(tyre, 0xffffff, 0, 0.88);
  // the rim's barrel, and its face with five holes and a centre bore, set in a little from the tyre's outer wall
  k.add(new THREE.CylinderGeometry(rimR, rimR, w * 0.82, 24, 1, true).rotateZ(Math.PI / 2), rimCol, 0.55, 0.32, true);
  const face = new THREE.Shape(); face.absarc(0, 0, rimR, 0, Math.PI * 2, false);
  for (let i = 0; i < 5; i++) { const a = i / 5 * Math.PI * 2, h = new THREE.Path(); h.absarc(Math.cos(a) * rimR * 0.58, Math.sin(a) * rimR * 0.58, rimR * 0.2, 0, Math.PI * 2, true); face.holes.push(h); }
  const hb = new THREE.Path(); hb.absarc(0, 0, rimR * 0.2, 0, Math.PI * 2, true); face.holes.push(hb);
  const fg = new THREE.ExtrudeGeometry(face, { depth: 0.008, bevelEnabled: true, bevelThickness: 0.003, bevelSize: 0.002, bevelSegments: 1, curveSegments: 16 }).rotateY(Math.PI / 2).translate(hw * 0.35, 0, 0);
  k.add(fg, rimCol, 0.55, 0.32, true);
  // the hub and its three bolts, and the valve
  k.add(new THREE.CylinderGeometry(rimR * 0.24, rimR * 0.3, 0.04, 14).rotateZ(-Math.PI / 2).translate(hw * 0.35 + 0.01, 0, 0), 0xb8bcc2, 0.9, 0.3, true);
  for (let i = 0; i < 3; i++) { const a = i / 3 * Math.PI * 2 + 0.5; k.add(new THREE.CylinderGeometry(0.006, 0.006, 0.014, 6).rotateZ(Math.PI / 2).translate(hw * 0.35 + 0.012, Math.cos(a) * rimR * 0.4, Math.sin(a) * rimR * 0.4), 0x2a2a2a, 0.8, 0.4, true); }
  k.add(new THREE.CylinderGeometry(0.004, 0.004, 0.02, 6).translate(hw * 0.3, rimR * 0.85, 0), 0x222222, 0.6, 0.4, true);
  return k.geometry();
}
// the steering wheel: a padded rim, three spokes, the hub with its little screen (made facing +Z, top +Y)
function steeringGeometry() {
  const k = new Kit(), r = D.wheelR;
  k.add(new THREE.TorusGeometry(r, 0.014, 8, 36), 0x18191c, 0, 0.75, true);
  k.add(new THREE.TorusGeometry(r, 0.0155, 8, 10, Math.PI * 0.42).rotateZ(Math.PI * 0.29 + Math.PI), 0x26282c, 0, 0.95, true);   // (the grips, either side)
  k.add(new THREE.TorusGeometry(r, 0.0155, 8, 10, Math.PI * 0.42).rotateZ(-Math.PI * 0.71 + Math.PI * 1.0), 0x26282c, 0, 0.95, true);
  for (const a of [Math.PI / 2 + 1.75, Math.PI / 2 - 1.75, -Math.PI / 2]) k.add(tube([0, 0, 0], [Math.cos(a) * r, Math.sin(a) * r, 0], 0.011, 6), 0x9a9ea4, 0.85, 0.3, true);
  k.add(new THREE.CylinderGeometry(0.04, 0.045, 0.03, 16).rotateX(Math.PI / 2), 0x2a2c30, 0.6, 0.4, true);
  k.add(rbox(0, 0.035, 0.01, 0.07, 0.035, 0.012, 0.004), 0x0d1a12, 0.2, 0.15, true);
  return k.geometry();
}
// ------------------------------------------------------------------ the driver
// seated: the pelvis in the seat, knees up, feet on the pedals, leaning back; the arms are separate (IK)
const SHOULDER = [V3(0.185, 0.555, -0.28), V3(-0.185, 0.555, -0.28)];
const ARM_UP = 0.27, ARM_FORE = 0.27;
const NECK = V3(0, 0.66, -0.31);
function driverGeometry(L) {
  const k = new Kit(), suit = L.suit, s2 = L.suit2, boot = 0x101113;
  const cap = (a, b, r) => { const A = V3(...a), B = V3(...b), d = B.clone().sub(A), g = new THREE.CapsuleGeometry(r, Math.max(0.01, d.length()), 5, 12); g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(V3(0, 1, 0), d.normalize())); const m = A.lerp(B, 0.5); return g.translate(m.x, m.y, m.z); };
  // the torso: a broad chest tapering to the waist (two capsules, the chest one flattened front to back)
  k.add(cap([0, 0.24, -0.2], [0, 0.42, -0.25], 0.13).scale(1.05, 1, 0.85), suit, 0, 0.75);
  k.add(cap([-0.09, 0.5, -0.28], [0.09, 0.5, -0.28], 0.115).scale(1, 1, 0.78), suit, 0, 0.75);
  // the suit's panels: a band round the chest and down the sides in the second colour
  k.add(cap([-0.1, 0.505, -0.28], [0.1, 0.505, -0.28], 0.118).scale(1, 0.32, 0.8).translate(0, 0.345, -0.057), s2, 0, 0.7);
  for (const s of [1, -1]) k.add(cap([s * 0.12, 0.28, -0.21], [s * 0.13, 0.48, -0.27], 0.03), s2, 0, 0.7);
  // the shoulders, the neck and its collar
  for (const p of SHOULDER) k.add(new THREE.SphereGeometry(0.07, 12, 10).translate(p.x, p.y, p.z), suit, 0, 0.75);
  k.add(cap([0, 0.6, -0.3], [0, 0.68, -0.315], 0.05), 0x1a1a1c, 0, 0.8);
  k.add(new THREE.TorusGeometry(0.06, 0.018, 6, 16).rotateX(Math.PI / 2 - 0.25).translate(0, 0.615, -0.3), s2, 0, 0.7);
  // the legs: thighs up over the tank to the knees, shins down to the pedals, boots on them
  for (const s of [1, -1]) {
    k.add(cap([s * 0.1, 0.2, -0.14], [s * 0.14, 0.34, 0.18], 0.072), suit, 0, 0.75);
    k.add(cap([s * 0.14, 0.34, 0.18], [s * 0.11, 0.17, 0.46], 0.055), suit, 0, 0.75);
    k.add(new THREE.SphereGeometry(0.06, 10, 8).translate(s * 0.14, 0.34, 0.18), suit, 0, 0.75);
    k.add(rbox(s * 0.105, 0.17, 0.52, 0.085, 0.09, 0.18, 0.03).rotateX(-0.35), boot, 0, 0.6);
    k.add(cap([s * 0.13, 0.26, 0.04], [s * 0.14, 0.3, 0.12], 0.07).scale(1, 0.3, 1).translate(0, 0.24, 0), s2, 0, 0.7);
  }
  return k.geometry();
}
// the helmet about the neck's top (its own pivot): a shell a little longer than it's wide, the visor across the
// front, a stripe over the top, the chin bar
function helmetGeometry(L) {
  const k = new Kit(), c = V3(0, 0.12, 0.01);
  const shell = new THREE.SphereGeometry(0.142, 24, 18).scale(1, 1.05, 1.13).translate(c.x, c.y, c.z);
  // (painted per vertex: the stripe over the crown in the second colour, a dark rim at the bottom)
  const p = shell.attributes.position, col = new Float32Array(p.count * 3), a = new THREE.Color(L.helmet), b = new THREE.Color(L.helmet2), d = new THREE.Color(0x15161a);
  for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i) - c.y; const q = y < -0.1 ? d : Math.abs(x) < 0.035 && y > -0.02 ? b : Math.abs(x) > 0.11 && y > -0.03 && y < 0.03 ? b : a; col[i * 3] = q.r; col[i * 3 + 1] = q.g; col[i * 3 + 2] = q.b; }
  const g = shell.toNonIndexed ? shell : shell;
  const kk = new Kit(); kk.add(g, 0xffffff, 0.1, 0.2);
  // (the vertex colours in, by hand: the kit gives one colour per part)
  const sg = kk.geometry(), ni = g.index ? g.index.array : null;
  if (ni) { const cc = sg.attributes.color.array; for (let t = 0; t < ni.length; t++) { const i = ni[t]; cc[t * 3] = col[i * 3]; cc[t * 3 + 1] = col[i * 3 + 1]; cc[t * 3 + 2] = col[i * 3 + 2]; } }
  // the visor: a band of the sphere across the front, dark and glossy, a touch proud of the shell
  const vis = new THREE.SphereGeometry(0.146, 24, 8, Math.PI * 0.22, Math.PI * 0.56, Math.PI * 0.36, Math.PI * 0.2).scale(1, 1.05, 1.13).translate(c.x, c.y, c.z);
  k.add(vis, 0x0c0f16, 0.7, 0.06);
  k.add(rbox(0, c.y - 0.1, c.z + 0.12, 0.12, 0.05, 0.05, 0.02), L.helmet, 0.1, 0.25);
  const vg = k.geometry();
  // the two together
  const out = new THREE.BufferGeometry();
  for (const name of ['position', 'normal', 'color', 'mr', 'uv']) {
    const A = sg.attributes[name].array, B = vg.attributes[name].array, C2 = new Float32Array(A.length + B.length); C2.set(A); C2.set(B, A.length);
    out.setAttribute(name, new THREE.BufferAttribute(C2, sg.attributes[name].itemSize));
  }
  out.computeBoundingSphere();
  return out;
}
// an arm segment: a capsule of the bone's length along +Y, centred (placed by its midpoint and direction); the
// forearm has the glove on its end
function armGeometry(L, fore) {
  const k = new Kit(), len = fore ? ARM_FORE : ARM_UP, r = fore ? 0.042 : 0.05;
  k.add(new THREE.CapsuleGeometry(r, len - r, 4, 10), L.suit, 0, 0.75);
  if (fore) {
    k.add(new THREE.CapsuleGeometry(0.046, 0.05, 4, 10).translate(0, len / 2 - 0.02, 0), 0x121214, 0, 0.8);   // (the glove)
    k.add(new THREE.CylinderGeometry(0.047, 0.047, 0.03, 10).translate(0, len / 2 - 0.08, 0), L.suit2, 0, 0.7);   // (the cuff)
  } else k.add(new THREE.CylinderGeometry(0.052, 0.052, 0.05, 10).translate(0, 0.02, 0), L.suit2, 0, 0.7);   // (the stripe)
  return k.geometry();
}

// ------------------------------------------------------------------ the renderer
const _v = new THREE.Vector3(), _u = new THREE.Vector3(), _p = new THREE.Vector3(), _e = new THREE.Vector3(), _q = new THREE.Quaternion(), _Y = V3(0, 1, 0);
const _m = new THREE.Matrix4(), _mt = new THREE.Matrix4(), _off = new THREE.Matrix4().makeTranslation(0, -0.2, 0.2), _el = new THREE.Vector3();
// two-bone IK: the elbow for a shoulder S, a hand T and a pole direction (where the elbow points)
export function solveArm(S, T, pole, a = ARM_UP, b = ARM_FORE, out = new THREE.Vector3()) {
  _v.copy(T).sub(S); let d = _v.length();
  d = Math.max(Math.abs(a - b) + 1e-3, Math.min(a + b - 1e-4, d)); _v.normalize();
  const cosA = Math.max(-1, Math.min(1, (a * a + d * d - b * b) / (2 * a * d))), sinA = Math.sqrt(1 - cosA * cosA);
  _p.copy(pole).addScaledVector(_v, -pole.dot(_v)); if (_p.lengthSq() < 1e-8) _p.set(0, -1, 0); _p.normalize();
  return out.copy(S).addScaledVector(_v, a * cosA).addScaledVector(_p, a * sinA);
}
// a front wheel's angle on each side for the physics' steer (positive: to the right), with Ackermann
export function frontAngles(steer, wb = D.wb, track = D.tF - 2 * D.kp) {
  if (Math.abs(steer) < 1e-4) return [0, 0];
  const R = wb / Math.tan(Math.abs(steer)), inner = Math.atan(wb / Math.max(0.3, R - track / 2)), outer = Math.atan(wb / (R + track / 2)), s = Math.sign(steer);
  // [left wheel, right wheel]: turning right, the right one is on the inside
  return s > 0 ? [outer * s, inner * s] : [inner * s, outer * s];
}

export class KartRenderer {
  constructor(scene) {
    this.scene = scene; this.active = new Map(); this.f = 0; this._t = performance.now();
    this._r = new THREE.Matrix4().makeRotationY(Math.PI / 2);
    // one material for everything but the tyres' and the numbers' textures: vertex colours, and metalness and
    // roughness per vertex
    const mk = map => {
      const m = new THREE.MeshStandardNodeMaterial({ vertexColors: true, map: map || null });
      const mr = attribute('mr', 'vec2'); m.metalnessNode = mr.x; m.roughnessNode = mr.y;
      return m;
    };
    this.mat = mk(null); this.wheelMat = mk(tyreTexture());
    this.numMat = new THREE.MeshStandardNodeMaterial({ map: numberTexture(), roughness: 0.35, metalness: 0, polygonOffset: true, polygonOffsetFactor: -2 });
    this.geo = new Map();   // per livery
    this.steerGeo = steeringGeometry();
  }
  load() { return true; }
  liveryGeo(i) {
    const n = KART_LIVERIES.length, li = ((i % n) + n) % n;
    let G = this.geo.get(li); if (G) return G;
    const L = KART_LIVERIES[li];
    G = { L, body: bodyGeometry(L), num: numberGeometry(li), wf: wheelGeometry(D.rF, D.wF, L.rim), wr: wheelGeometry(D.rR, D.wR, L.rim),
      driver: driverGeometry(L), helmet: helmetGeometry(L), up: armGeometry(L, false), fore: armGeometry(L, true) };
    this.geo.set(li, G); return G;
  }
  make(v) {
    const G = this.liveryGeo(v.livery ?? 0), root = new THREE.Group(); root.matrixAutoUpdate = false;
    const mesh = (g, m, parent = root) => { const x = new THREE.Mesh(g, m); x.castShadow = true; x.receiveShadow = true; x.frustumCulled = false; parent.add(x); return x; };
    mesh(G.body, this.mat); const num = mesh(G.num, this.numMat); num.castShadow = false;
    // the wheels: a pivot at the kingpin (fronts) or the hub (rears), a spinning group in it, the mesh turned to face
    // out on the right-hand side
    const wheels = [];
    for (const [k, front, side] of [['FL', true, 1], ['FR', true, -1], ['RL', false, 1], ['RR', false, -1]]) {
      const piv = new THREE.Group(), spin = new THREE.Group();
      const x = side * (front ? D.tF / 2 - D.kp : D.tR / 2), y = front ? D.rF : D.rR, z = front ? D.zF : D.zR;
      piv.position.set(x, y, z); root.add(piv); piv.add(spin); spin.position.x = front ? side * D.kp : 0;
      const w = mesh(front ? G.wf : G.wr, this.wheelMat, spin); if (side < 0) w.rotation.y = Math.PI;
      wheels.push({ k, front, side, piv, spin });
    }
    // the steering wheel: its frame at the hub, facing the driver along the column; it turns about the column
    const sw = new THREE.Group(); sw.position.copy(HUB); sw.quaternion.copy(COL_Q); root.add(sw);
    const swTurn = new THREE.Group(); sw.add(swTurn); mesh(this.steerGeo, this.mat, swTurn);
    // the driver: the body sways about the seat; the helmet on the neck; the arms placed each frame
    const torso = new THREE.Group(); torso.position.set(0, 0.2, -0.2); root.add(torso);
    const body = mesh(G.driver, this.mat, torso); body.position.set(0, -0.2, 0.2);
    const head = new THREE.Group(); head.position.set(NECK.x, NECK.y - 0.2, NECK.z + 0.2); torso.add(head);
    mesh(G.helmet, this.mat, head);
    const arms = [0, 1].map(() => ({ up: mesh(G.up, this.mat), fore: mesh(G.fore, this.mat) }));
    this.scene.add(root);
    return { obj: root, wheels, sw, swTurn, torso, head, arms, spinF: 0, spinR: 0, lean: 0, nod: 0, look: 0, shake: Math.random() * 10, f: -1 };
  }
  begin() {
    for (const [id, c] of this.active) { if (c.f !== this.f) c.obj.visible = false; if (this.f - c.f > 600) this.drop(id); }
    this.f++; const t = performance.now(); this.dt = Math.min(0.1, (t - this._t) / 1000); this._t = t;
  }
  place(v, bodyM) {
    const id = v.id;
    let c = this.active.get(id);
    if (c && c.livery !== (v.livery ?? 0)) { this.drop(id); c = null; }
    if (!c) { c = this.make(v); c.livery = v.livery ?? 0; this.active.set(id, c); }
    c.obj.matrix.multiplyMatrices(bodyM, this._r); c.obj.matrixWorldNeedsUpdate = true;
    c.obj.visible = true; c.f = this.f;
    this.animate(c, v, this.dt || 1 / 60);
  }
  animate(c, v, dt) {
    const ph = v.ph, sp = v.sp || 0;
    // the physics' wheel angle: positive is to the right (the racers without physics: their steering input)
    const steer = ph ? ph.steer || 0 : (v.steerVis || 0) * 0.35;
    const [aL, aR] = frontAngles(steer);
    // rolling: the fronts with the ground; the rears too, unless the brake has locked them
    const lock = ph?.lock || 0;
    c.spinF = (c.spinF + sp * dt / D.rF) % (Math.PI * 2);
    if (lock < 0.5) c.spinR = (c.spinR + sp * dt / D.rR) % (Math.PI * 2);
    for (const w of c.wheels) {
      // (+X is the kart's left: a turn to the right swings the wheel's front towards -X, a negative turn about Y)
      if (w.front) w.piv.rotation.y = -(w.side > 0 ? aL : aR);
      w.spin.rotation.x = w.front ? c.spinF : c.spinR;
    }
    // the steering wheel turns about its column, about three times the road wheels (a quick kart rack); turning
    // right, its top goes right, which in its frame (X to the kart's right) is a negative turn about Z
    const sAng = Math.max(-1.7, Math.min(1.7, steer * D.steerRatio));
    c.swTurn.rotation.z = -sAng;
    // the driver: sways with the lateral g (thrown to the outside), the head looks into the turn and holds itself
    // level, nods under braking; the engine's buzz shakes it all a touch
    const ay = ph?.ay || 0, ax = ph?.ax || 0, k = Math.min(1, dt * 7);
    c.lean += (Math.max(-0.22, Math.min(0.22, ay * 0.02)) - c.lean) * k;
    c.nod += (Math.max(-0.18, Math.min(0.22, -ax * 0.018)) - c.nod) * k;
    c.look += (Math.max(-0.5, Math.min(0.5, -steer * 1.6)) - c.look) * Math.min(1, dt * 5);
    c.shake += dt * (40 + Math.min(1, Math.abs(sp) / 15) * 30);
    const buzz = Math.sin(c.shake) * 0.002;
    c.torso.rotation.set(-c.nod * 0.25, 0, c.lean); c.torso.position.y = 0.2 + buzz;
    c.head.rotation.set(c.nod * 0.6, c.look, -c.lean * 1.4);
    c.head.visible = !v.camInside;   // (from the seat: your own helmet out of the way)
    // the arms: hands at ten to two on the rim (turning with it), elbows out and down
    c.torso.updateMatrix(); c.sw.updateMatrix(); c.swTurn.updateMatrix();
    _m.multiplyMatrices(c.sw.matrix, c.swTurn.matrix);              // (the wheel's frame in the kart's)
    _mt.multiplyMatrices(c.torso.matrix, _off);                      // (the body's frame in the kart's)
    for (let i = 0; i < 2; i++) {
      const s = i === 0 ? 1 : -1;   // (0: the left arm, +X)
      // the grip in the wheel's frame (X to the kart's right): the left hand at "ten to", the right at "ten past"
      const T = _u.set(-s * Math.sin(1.0) * D.wheelR, Math.cos(1.0) * D.wheelR, -0.012).applyMatrix4(_m);
      const S = _p.copy(SHOULDER[i]).applyMatrix4(_mt);
      const E = solveArm(S, T, _e.set(s * 0.8, -0.6, -0.1), ARM_UP, ARM_FORE, _el);
      place(c.arms[i].up, S, E); place(c.arms[i].fore, E, T);
    }
  }
  hide(v) { const c = this.active.get(v.id); if (c) c.obj.visible = false; }
  drop(id) { const c = this.active.get(id); if (c) { this.scene.remove(c.obj); this.active.delete(id); } }
}
// a bone mesh (a capsule along +Y, centred) from a to b
function place(mesh, a, b) {
  mesh.position.copy(a).lerp(b, 0.5);
  _q.setFromUnitVectors(_Y, _v.copy(b).sub(a).normalize()); mesh.quaternion.copy(_q);
}
