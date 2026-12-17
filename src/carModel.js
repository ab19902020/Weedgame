// Detailed procedural cars for vehicles.js.
// Each model has a spec: a smooth side profile (bonnet, windscreen, roof, rear screen, boot or tail),
// sill, belt and shoulder lines, plan-view taper, tumblehome, arch flares, door layout. The body is lofted
// through rounded cross-sections, then dressed with headlight and tail-light clusters, DRLs, indicators,
// grilles and intakes, UK number plates, wing mirrors, door handles, wipers, roof rails, spoilers,
// exhausts and a shark-fin aerial. Glass shows a parallax cabin (seats, headrests, wheel) behind
// sky reflections. Wheels have per-car alloy designs, brake discs and calipers that stay put.
//
// Per-vertex data (WebGPU allows 8 vertex buffers per pipeline, instancing takes three):
//   color (vec3 trim colour), vdat (vec4: paint 0/1, part code, livery, model index + 1)
// Part codes: 0 body, 1 headlight, 2 tail/brake, 3 light bar, 4 bus blind, 5 indicator, 6 DRL,
//   10 front plate, 11 rear plate, 12 grille, 13 chrome, 14 glass, 15 mirror glass, 16 black trim,
//   17 exhaust, 18 reversing lens
import * as THREE from 'three/webgpu';
import {
  float, vec2, vec3, vec4, int, mix, step, smoothstep, positionGeometry, positionWorld, positionLocal, cameraPosition, length, atan, fract, floor, abs, sin, cos,
  attribute, uniformArray, normalize, max, min, select, dot, pow, normalGeometry, normalWorld, Fn, texture, fwidth,
} from 'three/tsl';
import { worldToView } from './surfaces.js';
import { burntShell } from './burntShell.js';
import { U } from './env.js';
import { lightPool } from './materials.js';
import { customBodyNodes, WHEEL_PAINTS, custTex, CUSTOM_SLOTS, srgbToLinear } from './carCustom.js';

const clamp01 = v => Math.max(0, Math.min(1, v));
const lerp = (a, b, t) => a + (b - a) * t;

// ------------------------------------------------------------------ specs (metres; +x forward)
// top: side-profile control points [x as fraction of half-length, y]; ws0/ws1 windscreen base/top x, rr0 roof end x,
// gl0/gl1 side-glass x range, belt [front, rear], hs sill, flare arch bulge, tumble glasshouse lean,
// doors [xFrontEdge, xB, xRearEdge] (2-door: xB = null), extras
export const CAR_SPECS = {
  hatch: { hs: 0.27, belt: [0.95, 1.02], tumble: 1, flare: 0.012, endF: 0.48, endR: 0.36, ws0: 0.6, ws1: -0.18, rr0: -1.62, gl: [0.55, -1.78], doors: [0.62, -0.32, -1.08],
    top: [[-1, 0.42], [-0.985, 0.98], [-0.93, 1.2], [-0.8, 1.44], [-0.09, 1.47], [0.3, 0.99], [0.62, 0.9], [0.92, 0.8], [1, 0.62]], wheelX: 0.04, rim: 0.66, wheel: 0 },
  hothatch: { hs: 0.23, belt: [0.94, 1.0], tumble: 1, flare: 0.03, endF: 0.48, endR: 0.36, ws0: 0.62, ws1: -0.15, rr0: -1.6, gl: [0.56, -1.76], doors: [0.64, -0.32, -1.06],
    top: [[-1, 0.4], [-0.985, 0.96], [-0.93, 1.18], [-0.8, 1.42], [-0.08, 1.44], [0.3, 0.97], [0.62, 0.88], [0.92, 0.76], [1, 0.58]], wheelX: 0.04, rim: 0.74, wheel: 3,
    spoiler: 'roof', exhaust: 2, caliper: 1, intake: 1 },
  saloon: { hs: 0.28, belt: [0.95, 1.02], tumble: 1, flare: 0.012, endF: 0.5, endR: 0.42, ws0: 0.75, ws1: 0.02, rr0: -0.78, gl: [0.68, -1.0], doors: [0.78, -0.18, -0.98],
    top: [[-1, 0.45], [-0.985, 0.96], [-0.92, 1.04], [-0.66, 1.06], [-0.33, 1.44], [0.01, 1.45], [0.32, 0.99], [0.66, 0.88], [0.94, 0.78], [1, 0.6]], wheelX: 0.02, rim: 0.68, wheel: 1 },
  estate: { hs: 0.28, belt: [0.96, 1.03], tumble: 0.9, flare: 0.012, endF: 0.5, endR: 0.36, ws0: 0.78, ws1: 0.02, rr0: -2.1, gl: [0.7, -2.12], doors: [0.8, -0.16, -0.96],
    top: [[-1, 0.45], [-0.99, 1.0], [-0.95, 1.32], [-0.86, 1.47], [0.01, 1.5], [0.33, 1.0], [0.66, 0.9], [0.94, 0.78], [1, 0.6]], wheelX: 0.02, rim: 0.66, wheel: 1, rails: 1 },
  suv: { hs: 0.4, belt: [1.07, 1.13], tumble: 0.75, flare: 0.03, endF: 0.45, endR: 0.38, ws0: 0.68, ws1: -0.06, rr0: -1.8, gl: [0.62, -1.86], doors: [0.7, -0.24, -1.0],
    top: [[-1, 0.52], [-0.985, 1.12], [-0.94, 1.42], [-0.84, 1.62], [-0.04, 1.66], [0.31, 1.1], [0.64, 1.02], [0.93, 0.92], [1, 0.72]], wheelX: 0.03, rim: 0.62, wheel: 0, rails: 1, cladding: 1 },
  van: { hs: 0.33, belt: [1.2, 1.2], tumble: 0.3, flare: 0.0, endF: 0.4, endR: 0.12, ws0: 1.62, ws1: 1.02, rr0: -2.62, gl: [1.58, 0.48], doors: [1.64, 0.5, null],
    top: [[-1, 0.4], [-0.996, 2.2], [-0.98, 2.3], [0.38, 2.32], [0.6, 1.4], [0.82, 1.22], [0.96, 1.04], [1, 0.72]], wheelX: 0.08, rim: 0.6, wheel: 2, panelVan: 1 },
  coupe: { hs: 0.23, belt: [0.9, 0.96], tumble: 1.1, flare: 0.03, endF: 0.52, endR: 0.42, ws0: 0.66, ws1: -0.12, rr0: -0.9, gl: [0.6, -1.2], doors: [0.68, null, -0.66],
    top: [[-1, 0.44], [-0.985, 0.9], [-0.9, 0.98], [-0.62, 1.0], [-0.22, 1.33], [0.0, 1.36], [0.31, 0.95], [0.68, 0.84], [0.95, 0.72], [1, 0.55]], wheelX: 0.02, rim: 0.74, wheel: 3,
    exhaust: 2, caliper: 1, lightBar: 1 },
  sports: { hs: 0.13, belt: [0.84, 0.92], tumble: 1.3, flare: 0.07, endF: 0.55, endR: 0.4, ws0: 0.42, ws1: -0.28, rr0: -0.62, gl: [0.38, -0.66], doors: [0.4, null, -0.4],
    top: [[-1, 0.4], [-0.985, 0.82], [-0.88, 0.92], [-0.5, 0.98], [-0.3, 1.16], [-0.1, 1.19], [0.2, 0.85], [0.6, 0.7], [0.94, 0.6], [1, 0.44]], wheelX: 0.0, rim: 0.78, wheel: 3,
    wing: 1, exhaust: 4, caliper: 1, intake: 2, lightBar: 1, sideIntake: 1 },
  evsaloon: { inherit:'saloon', ws0:.98, ws1:.13, rr0:-1.22, gl:[.88,-1.37], doors:[.93,-.24,-1.33], lightBar:1, wheel:3, exhaust:0, top:[[-1,.49],[-.97,.91],[-.76,1.07],[-.48,1.4],[-.21,1.49],[.02,1.46],[.43,.92],[.75,.78],[1,.66]] },
  evsuv: { inherit:'suv', ws0:.91, ws1:.32, rr0:-1.76, gl:[.87,-1.85], doors:[.91,-.21,-1.52], lightBar:1, wheel:2, exhaust:0, top:[[-1,.54],[-.98,1.43],[-.81,1.74],[-.59,1.77],[.12,1.77],[.4,1.23],[.87,1.15],[1,.92]] },
  ambulance_std: { inherit: 'van' },
  police_std: { inherit: 'estate', rails: 0 },
};
for (const k in CAR_SPECS) if (CAR_SPECS[k].inherit) CAR_SPECS[k] = { ...CAR_SPECS[CAR_SPECS[k].inherit], ...CAR_SPECS[k] };

// monotone cubic (no overshoot) through sorted points
function monotone(pts) {
  const n = pts.length, xs = pts.map(p => p[0]), ys = pts.map(p => p[1]);
  const d = [], m = new Array(n);
  for (let i = 0; i < n - 1; i++) d.push((ys[i + 1] - ys[i]) / Math.max(1e-6, xs[i + 1] - xs[i]));
  m[0] = d[0]; m[n - 1] = d[n - 2];
  for (let i = 1; i < n - 1; i++) m[i] = d[i - 1] * d[i] <= 0 ? 0 : (d[i - 1] + d[i]) / 2;
  for (let i = 0; i < n - 1; i++) {
    if (d[i] === 0) { m[i] = m[i + 1] = 0; continue; }
    const a = m[i] / d[i], b = m[i + 1] / d[i], h = a * a + b * b;
    if (h > 9) { const t = 3 / Math.sqrt(h); m[i] = t * a * d[i]; m[i + 1] = t * b * d[i]; }
  }
  return x => {
    if (x <= xs[0]) return ys[0]; if (x >= xs[n - 1]) return ys[n - 1];
    let i = 0; while (x > xs[i + 1]) i++;
    const h = xs[i + 1] - xs[i], t = (x - xs[i]) / h, t2 = t * t, t3 = t2 * t;
    return (2 * t3 - 3 * t2 + 1) * ys[i] + (t3 - 2 * t2 + t) * h * m[i] + (-2 * t3 + 3 * t2) * ys[i + 1] + (t3 - t2) * h * m[i + 1];
  };
}

// ------------------------------------------------------------------ geometry
class Parts {
  constructor() { this.list = []; }
  // g: BufferGeometry; part code; paint 0/1; rgb trim colour
  add(g, code, paint = 0, rgb = [0.03, 0.03, 0.03]) {
    g = g.index ? g.toNonIndexed() : g;
    if (!g.attributes.normal) g.computeVertexNormals();
    const n = g.attributes.position.count;
    g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(n * 3).map((_, i) => rgb[i % 3]), 3));
    g.setAttribute('vdat', new THREE.BufferAttribute(new Float32Array(n * 4).map((_, i) => [paint, code, 0, 0][i % 4]), 4));
    for (const k of Object.keys(g.attributes)) if (!['position', 'normal', 'color', 'vdat'].includes(k)) g.deleteAttribute(k);
    this.list.push(g);
    return g;
  }
}

// lamp, glass and trim layout per model, shared by the geometry (plates, spoilers) and the shader
const layoutCache = new Map();
export function carLayout(def, key) {
  if (layoutCache.has(key)) return layoutCache.get(key);
  const S = CAR_SPECS[key] || CAR_SPECS.hatch, l = def.L / 2, hw = def.W / 2;
  const topF = monotone(S.top.map(([u, y]) => [u * l, y]));
  let Htop = 0; for (let x = -l; x <= l; x += 0.05) Htop = Math.max(Htop, topF(x));
  const thin = !!(S.lightBar || S.wing), tall = !!(S.rails || S.panelVan);
  const hy = Math.max(S.hs + 0.3, topF(l - S.endF * 0.6) - (thin ? 0.05 : 0.075));
  const hlH = thin ? 0.032 : key === 'van' ? 0.075 : key === 'suv' ? 0.055 : 0.048;
  const deck = topF(-l + 0.14);
  const ty = Math.min(S.belt[1] - 0.05, deck - (thin ? 0.06 : 0.09));
  const tlH = thin ? 0.03 : tall ? (key === 'van' ? 0.16 : 0.1) : 0.06;
  const boot = key === 'saloon' || key === 'coupe' ? S.top.find(([u, y]) => u > -0.8 && u < -0.5)?.[0] * l : -99;
  const grY1 = hy - 0.012, grY0 = Math.max(S.hs + 0.22, hy - (key === 'suv' || key === 'van' ? 0.2 : 0.13));
  const Lo = {
    l, hw, hy, hlH, hlZ0: hw - (thin ? 0.4 : 0.42), ty, tlH, tlZ0: S.lightBar ? 0 : hw - (tall ? 0.2 : 0.36), Htop, boot,
    grY0, grY1, grW: S.exhaust===0 ? 0 : hw - 0.47, gstyle: S.wing ? 2 : key === 'suv' || key === 'hothatch' || key === 'coupe' ? 1 : 0,
    pfy: S.wing ? S.hs + 0.24 : Math.max(S.hs + 0.17, grY0 - 0.08), pry: Math.max(S.hs + 0.22, Math.min(ty - tlH - 0.12, 0.66)),
    roofBlack: S.wing || key === 'hothatch' ? 1 : 0, livery: def.livery || 0,
  };
  layoutCache.set(key, Lo);
  return Lo;
}

// Exact front/rear bumper plate mount coordinates (model space: +x forward, +y up) so custom 3D plates sit flush
// a procedural wing mirror's housing is cut flat this far behind its centre, and its glass's half-height and half-width
// there (inside the housing's rim: the cut's own ellipse is 0.0455 by 0.076)
export const MIRROR_BACK = 0.049, MIRROR_GLASS = [0.039, 0.066];

export function plateAnchors(def, key) {
  const L = def?.L || 4.5, l = L * 0.5;
  // (v0.99) a car whose body has been measured (every imported car and the hand-made ones, bodyKits.js plateFace):
  // its plates go on its own front and back faces, at the flattest place at plate height, leaning as the face does
  const P = def?.kitFit?.plates;
  if (P?.f && P?.r && !CAR_SPECS[key]) return { fx: P.f.x, fy: P.f.y, ft: P.f.tilt, rx: P.r.x, ry: P.r.y, rt: P.r.tilt };
  if (CAR_SPECS[key]) {
    const Lo = carLayout(def, key);
    return { fx: l + 0.048, fy: Lo.pfy, rx: -l - 0.043, ry: Lo.pry };
  }
  const suv = def?.prof === 'suv' || def?.prof === 'van' || key === 'rangerover' || key === 'gclass' || key === 'bmwx3';
  const low = key === 'f40' || key === 'lambo' || key === 'jaguargt2' || key === 'porsche911' || key === 'maseratigt' || key === 'hyperw16';
  return {
    fx: l * (low ? 0.965 : 0.985),
    fy: suv ? 0.56 : low ? 0.34 : 0.42,
    rx: -l * (low ? 0.97 : 0.985),
    ry: suv ? 0.72 : low ? 0.44 : 0.54,
  };
}

// (v1.7.7) points added in each span of the half ring (0-1 the underbody edge ... 11-12 the crown to the centre line)
const SUB = [1, 1, 2, 2, 1, 1, 0, 1, 1, 1, 2, 2];
function refine(half) {
  // a centripetal Catmull-Rom through the ring's points (y, w): no overshoot where they bunch up at the creases
  const out = [], n = half.length, P = i => half[Math.max(0, Math.min(n - 1, i))];
  for (let k = 0; k < n; k++) {
    out.push(half[k]);
    if (k === n - 1) break;
    const p0 = k === 0 ? [2 * half[0][0] - half[1][0], 2 * half[0][1] - half[1][1]] : P(k - 1), p1 = P(k), p2 = P(k + 1), p3 = k + 2 < n ? P(k + 2) : [2 * half[n - 1][0] - half[n - 2][0], 2 * half[n - 1][1] - half[n - 2][1]];
    const d = (a, b) => Math.max(1e-5, Math.sqrt(Math.hypot(b[0] - a[0], b[1] - a[1])));
    const t0 = 0, t1 = d(p0, p1), t2 = t1 + d(p1, p2), t3 = t2 + d(p2, p3);
    for (let j = 1; j <= SUB[k]; j++) {
      const t = t1 + (t2 - t1) * j / (SUB[k] + 1), q = [];
      for (let c = 0; c < 2; c++) {
        const A1 = (t1 - t) / (t1 - t0) * p0[c] + (t - t0) / (t1 - t0) * p1[c], A2 = (t2 - t) / (t2 - t1) * p1[c] + (t - t1) / (t2 - t1) * p2[c], A3 = (t3 - t) / (t3 - t2) * p2[c] + (t - t2) / (t3 - t2) * p3[c];
        const B1 = (t2 - t) / (t2 - t0) * A1 + (t - t0) / (t2 - t0) * A2, B2 = (t3 - t) / (t3 - t1) * A2 + (t - t1) / (t3 - t1) * A3;
        q.push((t2 - t) / (t2 - t1) * B1 + (t - t1) / (t2 - t1) * B2);
      }
      out.push(q);
    }
  }
  return out;
}
export function buildCar(def, key, modelIndex, lod = 0) {
  const S = CAR_SPECS[key] || CAR_SPECS.hatch;
  const { L, W, H, wb, wr } = def, l = L / 2, hw0 = W / 2;
  const topF = monotone(S.top.map(([u, y]) => [u * l, y]));
  const wx = (S.wheelX || 0) * l;            // wheelbase centre offset (front-engined cars sit their wheels forward)
  const wheels = [wb / 2 + wx, -wb / 2 + wx];
  const beltAt = x => lerp(S.belt[1], S.belt[0], clamp01((x + l) / L));
  const bottomAt = x => { const e = clamp01((Math.abs(x) - (l - 0.22)) / 0.22); return S.hs + e * e * 0.16; };
  const flareAt = x => wheels.reduce((a, c) => a + S.flare * Math.exp(-(((x - c) / (wr * 1.25)) ** 2)), 0);
  const widthAt = x => {
    const r = x > 0 ? S.endF : S.endR, u = clamp01((Math.abs(x) - (l - r)) / r);
    return hw0 * Math.max(0.64, Math.pow(1 - Math.pow(u, 3.0), 1 / 3.0));
  };
  // stations: cosine spacing + profile breaks + dense around arches
  const xs = new Set();
  const NS = lod ? 10 : 40;   // ((v1.7.7) 40, was 26: the bonnet and roof curves read as flats)
  for (let i = 0; i <= NS; i++) xs.add(+(-l * Math.cos(Math.PI * i / NS)).toFixed(4));
  for (const [u] of S.top) xs.add(+(u * l).toFixed(4));
  for (const c of wheels) for (let k = -4; k <= 4; k += lod ? 2 : 1) xs.add(+(c + k / 4 * (wr + 0.14)).toFixed(4));
  for (const d of S.doors) if (d != null) for (const o of [-0.03, 0.03]) xs.add(+(d + o).toFixed(4));
  const X = [...xs].filter(x => x >= -l && x <= l).sort((a, b) => a - b);
  const K = 13;
  const ring = x => {
    const hw = widthAt(x), y0 = bottomAt(x), yt = Math.max(topF(x), y0 + 0.25), yb = Math.min(beltAt(x), yt - 0.02);
    const gh = clamp01((yt - yb - 0.02) / 0.22), f = flareAt(x);
    const end = clamp01((Math.abs(x) - (l - 0.1)) / 0.1);
    // glasshouse: the side glass leans in (tumblehome), the roof sits ~0.17 m inside the shoulder each side
    const tumble = (0.1 + 0.055 * S.tumble) * gh, roofW = hw - 0.035 - tumble;
    const sh = Math.min(yb - 0.05, lerp(y0, yb, 0.82));
    const half = [
      [y0, hw - 0.13],                                   // 0 underbody edge
      [y0 + 0.05, hw - 0.03],                            // 1 sill turn-under
      [y0 + 0.15, hw - 0.006 + f * 0.5],                 // 2 rocker
      [lerp(y0, yb, 0.42), hw + f],                      // 3 lower door, fullest point
      [lerp(y0 + 0.15, sh, 0.72), hw + f * 0.55 - 0.004],  // 4 door
      [sh, hw + f * 0.2],                                // 5 shoulder crease
      [yb - 0.014, hw - 0.014],                          // 6 shoulder roll-over
      [yb, hw - 0.045],                                  // 7 belt (window seal) / wing top
      [lerp(yb, yt - 0.045, 0.5), lerp(hw - 0.07, hw - 0.045 - tumble * 0.55, gh)],   // 8 side glass
      [yt - lerp(0.035, 0.045, gh), lerp(hw - 0.1, roofW + 0.012, gh)],             // 9 drip rail / bonnet edge
      [yt - lerp(0.016, 0.014, gh), lerp(hw * 0.78, roofW - 0.06, gh)],            // 10 roof / bonnet turn
      [yt - 0.004, lerp(hw * 0.42, roofW * 0.5, gh)],                              // 11 crown
      [yt + 0.002 * (1 - end), 0],                                                 // 12 centre
    ];
    // wheel-arch recesses: lower side points inside the arch circle are pulled in to the inner liner
    const cw = wheels.reduce((a, c) => (Math.abs(x - c) < Math.abs(x - a) ? c : a), wheels[0]);
    for (let k = 0; k <= 4; k++) {
      const d = Math.hypot(x - cw, half[k][0] - wr), m = clamp01((wr + 0.065 - d) / 0.03);
      if (m > 0) half[k] = [half[k][0], lerp(half[k][1], hw - 0.3, m)];
    }
    // ((v1.7.7) the 13 points smoothed into a curve: points between them on a centripetal Catmull-Rom spline (SUB per
    // span; a span's section index runs fractionally, which the shader's per-pixel layout reads as it always did,
    // interpolated). With 13 points round each half the panels showed as facets: the cars looked blocky)
    const fine = lod ? half : refine(half);
    const r = [];
    for (const [y, w] of fine) r.push([x, y, w * (1 - end * 0.035)]);
    for (let k = fine.length - 2; k >= 0; k--) r.push([x, fine[k][0], -fine[k][1] * (1 - end * 0.035)]);
    return r;
  };
  const SEC = [];   // the section index (0..12) of each point of the half ring
  if (lod) for (let k = 0; k < K; k++) SEC.push(k);
  else for (let k = 0; k < K; k++) { SEC.push(k); if (k < K - 1) for (let j = 1; j <= SUB[k]; j++) SEC.push(k + j / (SUB[k] + 1)); }
  const KH = SEC.length, R = 2 * KH - 1;
  const secOf = k => SEC[k >= KH ? 2 * (KH - 1) - k : k];
  const P = [], I = [], tri = [];
  for (const x of X) for (const v of ring(x)) P.push(...v);
  const triK = [], triCapK = [];
  for (let s = 0; s < X.length - 1; s++) for (let k = 0; k < R; k++) {
    const k1 = (k + 1) % R, a = s * R + k, b = (s + 1) * R + k, c = (s + 1) * R + k1, d = s * R + k1;
    I.push(a, b, c, a, c, d); tri.push([k, s], [k, s]);
    triK.push([secOf(k), secOf(k), secOf(k1)], [secOf(k), secOf(k1), secOf(k1)]); triCapK.push(null, null);
  }
  for (const [s, flip] of [[0, true], [X.length - 1, false]]) {
    let cy = 0; for (let k = 0; k < R; k++) cy += P[(s * R + k) * 3 + 1] / R;
    const c = P.length / 3; P.push(X[s] + (flip ? -0.01 : 0.01), cy, 0);
    for (let k = 0; k < R; k++) { const k1 = (k + 1) % R; if (flip) I.push(c, s * R + k, s * R + k1); else I.push(c, s * R + k1, s * R + k); tri.push([k, -1 - s]); triK.push(null); triCapK.push(flip ? [12, secOf(k), secOf(k1)] : [12, secOf(k1), secOf(k)]); }
  }
  let body = new THREE.BufferGeometry();
  body.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); body.setIndex(I);
  body.computeVertexNormals();
  body = body.toNonIndexed();
  // the whole loft is one part (20); the shader draws glass, pillars, lights, grilles, trim and shut lines
  // per pixel from the model's layout. color carries (section index 0..12 round the ring, end cap, 0)
  const pos = body.attributes.position, nT = pos.count / 3;
  const col = new Float32Array(pos.count * 3), vd = new Float32Array(pos.count * 4);
  const mirror = k => (k >= K ? 2 * (K - 1) - k : k);
  for (let t = 0; t < nT; t++) {
    const [k, s] = tri[t];
    for (let j = 0; j < 3; j++) {
      const v = t * 3 + j;
      col.set([s >= 0 ? triK[t][j] : triCapK[t][j], s >= 0 ? 0 : 1, 0], v * 3);
      vd.set([1, 20, 0, modelIndex], v * 4);
    }
  }
  body.setAttribute('color', new THREE.BufferAttribute(col, 3));
  body.setAttribute('vdat', new THREE.BufferAttribute(vd, 4));
  const parts = new Parts(); parts.list.push(body);
  // ---------------- details
  const noseY = topF(l - 0.02), tailY = topF(-l + 0.02);
  const zH = hw0 - 0.26 - (S.endF > 0.5 ? 0.03 : 0);
  const xNose = x => l - (1 - Math.pow(Math.max(0, 1 - Math.pow(clamp01(Math.abs(x) / (hw0 * 1.0)), 3.0)), 1 / 3.0)) * S.endF;   // x of the nose surface at lateral offset
  const xTail = z => -l + (1 - Math.pow(Math.max(0, 1 - Math.pow(clamp01(Math.abs(z) / hw0), 3.0)), 1 / 3.0)) * S.endR;
  const LO = carLayout(def, key), hy = LO.hy;
  if (lod) {
    // distant cars: the body (lights, glass and trim are drawn by the shader) and plates
    const pf = new THREE.BoxGeometry(0.015, 0.111, 0.52); pf.translate(xNose(0) + 0.004, LO.pfy, 0); parts.add(pf, 10, 0, [LO.pfy, 0, 0]);
    const pr = new THREE.BoxGeometry(0.015, 0.111, 0.52); pr.translate(xTail(0) - 0.004, LO.pry, 0); parts.add(pr, 11, 0, [LO.pry, 0, 0]);
    if (def.livery) { const g = new THREE.BoxGeometry(0.35, 0.1, 1.2); g.translate(-0.25, H + 0.05, 0); parts.add(g, 3, 0, [0.1, 0.1, 0.12]); }
    return { parts: parts.list, spec: S, wheels };
  }
  for (const sd of [-1, 1]) {
    // wing mirror: stalk, body-colour housing, glass facing back
    const mx = S.ws0 - 0.08, my = beltAt(mx) + 0.07, mz = sd * (widthAt(mx) + 0.06);
    const stalk = new THREE.BoxGeometry(0.05, 0.025, 0.09); stalk.translate(mx, my - 0.02, sd * (widthAt(mx) + 0.02)); parts.add(stalk, 16, 0);
    // (v0.99) the housing's back cut flat where the glass goes, and the glass set into it, inside its rim
    const hous = new THREE.SphereGeometry(1, 16, 10); hous.scale(0.075, 0.06, 0.1);
    { const hp = hous.attributes.position, hn = hous.attributes.normal; for (let i = 0; i < hp.count; i++) if (hp.getX(i) < -MIRROR_BACK) { hp.setX(i, -MIRROR_BACK); hn.setXYZ(i, -1, 0, 0); } }
    hous.translate(mx, my, mz); parts.add(hous, 0, 1);
    const mg = new THREE.CircleGeometry(1, 24); mg.rotateY(-Math.PI / 2); mg.scale(1, MIRROR_GLASS[0], MIRROR_GLASS[1]); mg.translate(mx - MIRROR_BACK - 0.002, my, mz); parts.add(mg, 15, 0, [0.4, 0.42, 0.45]);
    // door handles (near the rear edge of each door)
    const handles = S.doors[1] != null ? [S.doors[1] + 0.13, S.doors[2] + 0.13] : [S.doors[2] + 0.16];
    for (const x of handles) { const g = new THREE.BoxGeometry(S.exhaust===0?.17:.14, S.exhaust===0?.014:.022, S.exhaust===0?.012:.02); g.translate(x, beltAt(x) - 0.075, sd * (widthAt(x) + 0.002)); parts.add(g, S.wheel === 3 ? 13 : 0, S.wheel === 3 ? 0 : 1, [0.6, 0.6, 0.62]); }
    const sillLength = Math.min(L*.48,S.doors[0]-S.gl[1]);
    const sillX = S.doors[0]-sillLength*.5;
    const moulding = new THREE.BoxGeometry(sillLength,.036,.027);
    moulding.translate(sillX,S.hs+.15,sd*(widthAt(sillX)-.012));
    parts.add(moulding,16,0,[.078,.082,.084]);
    // Recess around the door mirror, with a separate indicator visible from the side.
    const signal = new THREE.BoxGeometry(.074,.012,.012);
    signal.translate(mx+.014,my-.012,mz+sd*.093); parts.add(signal,5,0,[.72,.53,.21]);
    if (S.exhaust===0) {
      const lip = new THREE.BoxGeometry(.45,.026,.055);
      lip.translate(l-.38,S.hs+.035,sd*hw0*.68); parts.add(lip,16,0,[.06,.065,.07]);
    }
    // Recessed rear bumper reflectors follow the curvature of each model.
    const rz=sd*hw0*.73, rx=xTail(rz), ry=S.hs+.20;
    const bezel=new THREE.BoxGeometry(.034,.064,.20).translate(rx-.004,ry,rz);
    parts.add(bezel,16,0,[.035,.037,.041]);
    const reflector=new THREE.BoxGeometry(.012,.032,.15).translate(rx-.024,ry,rz);
    parts.add(reflector,0,0,[.42,.018,.014]);
    if(S.panelVan){
      for(const height of [.58,1.32]){
        const hinge=new THREE.BoxGeometry(.07,.083,.13).translate(rx-.02,height,rz);
        parts.add(hinge,0,0,[.22,.23,.24]);
      }
    }
    // roof rails
    if (S.rails) { const len = S.ws1 - S.rr0 - 0.2, g = new THREE.BoxGeometry(len, 0.03, 0.03); g.translate((S.ws1 + S.rr0) / 2, topF((S.ws1 + S.rr0) / 2) + 0.03, sd * hw0 * 0.62); parts.add(g, 16, 0, [0.05, 0.05, 0.05]); }
  }
  // number plates: front white, rear yellow (520 x 111 mm)
  const pfy = LO.pfy, pry = LO.pry;
  const pf = new THREE.BoxGeometry(0.015, 0.111, 0.52); pf.translate(xNose(0) + 0.004, pfy, 0); parts.add(pf, 10, 0, [pfy, 0, 0]);
  const pr = new THREE.BoxGeometry(0.015, 0.111, 0.52); pr.translate(xTail(0) - 0.004, pry, 0); parts.add(pr, 11, 0, [pry, 0, 0]);
  // wipers at the windscreen base, shark-fin aerial
  for (const z of [-0.05, 0.42]) { const g = new THREE.BoxGeometry(0.02, 0.012, 0.55); g.rotateY(0.18); g.translate(S.ws0 - 0.06, topF(S.ws0 - 0.06) + 0.012, z); parts.add(g, 16, 0, [0.02, 0.02, 0.02]); }
  { const g = new THREE.ConeGeometry(0.03, 0.06, 6); g.scale(2.2, 1, 0.6); g.translate(S.rr0 + 0.25, topF(S.rr0 + 0.25) + 0.03, 0); parts.add(g, 16, 0, [0.02, 0.02, 0.02]); }
  // spoilers and wings
  if (S.spoiler === 'roof') { const g = new THREE.BoxGeometry(0.22, 0.03, W * 0.8); g.rotateZ(-0.18); g.translate(S.rr0 - 0.02, topF(S.rr0) - 0.005, 0); parts.add(g, 0, 1); }
  if (S.wing) {
    const deck = topF(-l + 0.3);
    const g = new THREE.BoxGeometry(0.26, 0.02, W * 0.84); g.rotateZ(-0.06); g.translate(-l + 0.22, deck + 0.17, 0); parts.add(g, 16, 0, [0.02, 0.02, 0.02]);
    for (const sd of [-1, 1]) { const p = new THREE.BoxGeometry(0.1, 0.18, 0.02); p.translate(-l + 0.28, deck + 0.075, sd * W * 0.28); parts.add(p, 16, 0, [0.02, 0.02, 0.02]); }
  }
  if(key==='ambulance'){
    const cabinet=new THREE.BoxGeometry(.84,.14,.74).translate(-.73,H+.066,0);
    parts.add(cabinet,0,0,[.63,.66,.64]);
    for(const side of [-1,1]){
      const beacon=new THREE.BoxGeometry(.21,.095,.12).translate(-l+.17,H+.04,side*.73);
      parts.add(beacon,3,0,[.025,.10,.45]);
      const rearGlass=new THREE.BoxGeometry(.028,.44,.48).translate(xTail(side*.44)-.005,1.69,side*.44);
      parts.add(rearGlass,14,0,[.06,.09,.11]);
    }
  }
  // exhausts
  const nEx = S.exhaust ?? 1;
  for (let e = 0; e < nEx; e++) {
    const z = nEx === 1 ? -hw0 * 0.55 : (e - (nEx - 1) / 2) * (nEx > 2 ? 0.13 : hw0 * 1.1);
    const g = new THREE.CylinderGeometry(nEx > 1 ? 0.04 : 0.028, nEx > 1 ? 0.04 : 0.028, 0.12, 10); g.rotateZ(Math.PI / 2); g.translate(xTail(z) + 0.02, S.hs + 0.05, z); parts.add(g, 17, 0, [0.5, 0.5, 0.52]);
  }
  if (def.livery) { const g = new THREE.BoxGeometry(0.35, 0.1, 1.2); g.translate(-0.25, H + 0.05, 0); parts.add(g, 3, 0, [0.1, 0.1, 0.12]); }
  // (the cockpit you see from the driver's seat is built on its own: carInterior.js)
  return { parts: parts.list, spec: S, wheels };
}

// ------------------------------------------------------------------ materials
const sel = (c, a, b) => select(c, a, b).uniformFlow().toVar();
const eqf = (a, k) => step(k - 0.5, a).mul(step(a, k + 0.5));
const rotY = (v, a) => { const c = cos(a), s = sin(a); return vec3(v.x.mul(c).add(v.z.mul(s)), v.y, v.z.mul(c).sub(v.x.mul(s))); };

const clamp01n = v => v.clamp(0, 1);
const bitf = (v, k) => step(0.5, fract(floor(v.div(2 ** k)).mul(0.5)));
const band = (v, a, b) => step(a, v).mul(step(v, b));
// cheap value noise from a hash of the model-space position (dents, dirt, scratches)
const hash3 = p => fract(sin(dot(p, vec3(12.9898, 78.233, 37.719))).mul(43758.5453));
const vnoise = p => { const i = floor(p), f = fract(p), u = f.mul(f).mul(float(3).sub(f.mul(2)));
  const n = (o) => hash3(i.add(o));
  const x0 = mix(mix(n(vec3(0, 0, 0)), n(vec3(1, 0, 0)), u.x), mix(n(vec3(0, 1, 0)), n(vec3(1, 1, 0)), u.x), u.y);
  const x1 = mix(mix(n(vec3(0, 0, 1)), n(vec3(1, 0, 1)), u.x), mix(n(vec3(0, 1, 1)), n(vec3(1, 1, 1)), u.x), u.y);
  return mix(x0, x1, u.z); };

// models: ordered list of [key, def] matching vdat.w (index + 1)
// Per-instance: iPaint (rgb), iState (x flags: 1 brake, 2 reversing, 4 left indicator, 8 right, 16 hazards;
// y lights, z siren, w heading), iDmg (front, rear, left -z, right +z damage 0..1).
export function vehicleMaterial(models) {
  const mat = new THREE.MeshPhysicalNodeMaterial({ roughness: 0.35, metalness: 0.25, clearcoat: 1, clearcoatRoughness: 0.05 });
  const vd = attribute('vdat', 'vec4'), vc = attribute('color', 'vec3'), paint = vd.x, part = vd.y, liv = vd.z;
  const ic = attribute('iPaint', 'vec3');
  const st = attribute('iState', 'vec4');
  const dm4 = attribute('iDmg', 'vec4');
  const lp = positionGeometry, nm = normalGeometry;   // model space (positionLocal is instance-transformed)
  const spec = k => CAR_SPECS[k] || null;
  const lay = models.map(([k, def]) => spec(k) ? carLayout(def, k) : null);
  const V = (a, b, c, d) => new THREE.Vector4(a, b, c, d);
  const arr = (f, d) => uniformArray([d, ...models.map(([k, def], i) => (lay[i] ? f(lay[i], spec(k), def, k) : d))], 'vec4').element(int(vd.w.add(0.5)));
  const A = arr((Lo, S, d) => V(d.wb / 2, d.wr, d.W / 2, (S.wheelX || 0) * d.L / 2), V(0, 0, 0, 0));
  const D = arr((Lo, S) => V(S.doors[0], S.doors[1] ?? -99, S.doors[2] ?? -99, (S.belt[0] + S.belt[1]) / 2), V(-99, -99, -99, 1));
  const E = arr((Lo, S) => V(Lo.l, Lo.hw, S.hs, S.endF), V(9, 9, 0, 0.4));
  const F = arr((Lo, S) => V(S.ws0, S.ws1, S.rr0, Lo.Htop), V(0, 0, 0, 9));
  const Gd = arr((Lo, S) => V(S.gl[0], S.gl[1], Lo.boot, S.endR), V(0, 0, -99, 0.4));
  const BL = arr((Lo, S) => V(S.belt[0], S.belt[1], S.panelVan ? 1 : 0, S.cladding ? 1 : 0), V(1, 1, 0, 0));
  const HL = arr(Lo => V(Lo.hy, Lo.hlH, Lo.hlZ0, Lo.roofBlack), V(-9, 0, 9, 0));
  const TL = arr(Lo => V(Lo.ty, Lo.tlH, Lo.tlZ0, Lo.livery), V(-9, 0, 9, 0));
  const GR = arr(Lo => V(Lo.grY0, Lo.grY1, Lo.grW, Lo.gstyle), V(-9, -9, 0, 0));
  const isCar = step(0.01, A.x);
  const loft = eqf(part, 20).mul(isCar);
  const x = lp.x, y = lp.y, z = lp.z, az = abs(z), kq = vc.x, cap = vc.y.mul(loft);
  const l = E.x, hw = E.y, hs = E.z;
  const front = step(0, x), rear = float(1).sub(front);
  const belt = mix(BL.y, BL.x, clamp01n(x.add(l).div(l.mul(2))));
  // ---------------- damage zones (front, rear, left, right)
  const wF = smoothstep(l.sub(1.1), l, x), wR = smoothstep(l.negate().add(1.1), l.negate(), x);
  const wL = smoothstep(hw.negate().add(0.42), hw.negate(), z), wRt = smoothstep(hw.sub(0.42), hw, z);
  const dmg = clamp01n(dm4.x.mul(wF).add(dm4.y.mul(wR)).add(dm4.z.mul(wL)).add(dm4.w.mul(wRt))).mul(isCar);
  const dn = vnoise(lp.mul(7.3)), dn2 = vnoise(lp.mul(23.1).add(5.2));
  // crumple: ends shorten, sides push in, panels buckle (world-space offset from the yaw: instancing runs first)
  mat.positionNode = Fn(() => {
    const p = positionGeometry, n0 = vnoise(p.mul(7.3)), n1 = vnoise(p.mul(3.1).add(9.1));
    const zf = smoothstep(l.sub(1.1), l, p.x), zr = smoothstep(l.negate().add(1.1), l.negate(), p.x);
    const zl = smoothstep(hw.negate().add(0.42), hw.negate(), p.z), zrt = smoothstep(hw.sub(0.42), hw, p.z);
    const k = isCar.mul(float(0.55).add(n1.mul(0.9)));
    const dx = dm4.y.mul(zr.mul(zr)).mul(0.3).sub(dm4.x.mul(zf.mul(zf)).mul(0.34)).mul(k);
    const dz = dm4.z.mul(zl).mul(0.13).sub(dm4.w.mul(zrt).mul(0.13)).mul(k);
    const dy = dm4.x.mul(zf).add(dm4.y.mul(zr)).mul(n0.sub(0.35)).mul(0.07).mul(isCar);
    const h = st.w, c = cos(h), s = sin(h);
    return positionLocal.add(vec3(dx.mul(c).sub(dz.mul(s)), dy, dx.mul(s).add(dz.mul(c))));
  })();
  // ---------------- side glass with pillars and a black surround
  const tG = clamp01n(kq.sub(7).div(2));
  const xF = mix(Gd.x, F.y.add(0.1), tG), xR = mix(Gd.y, F.z.add(0.16), tG);
  const inK = band(kq, 7.14, 8.8).mul(float(1).sub(cap));
  const bp = step(abs(x.sub(D.y)), 0.048).mul(step(-50, D.y));
  const vanBack = BL.z.mul(step(x, D.y.add(0.04)));
  const sideGlass = loft.mul(inK).mul(step(xR.add(0.03), x)).mul(step(x, xF.sub(0.03))).mul(float(1).sub(bp)).mul(float(1).sub(vanBack));
  const dloTrim = loft.mul(band(kq, 6.92, 9.0)).mul(float(1).sub(cap)).mul(step(xR.sub(0.005), x)).mul(step(x, xF.add(0.012))).mul(float(1).sub(sideGlass)).mul(float(1).sub(vanBack));
  // windscreen and rear screen (black frit at the edges)
  const wsc = loft.mul(float(1).sub(cap)).mul(step(F.y.add(0.03), x)).mul(step(x, F.x.sub(0.02))).mul(step(8.75, kq)).mul(step(0.12, nm.x));
  const frit = wsc.mul(float(1).sub(step(F.y.add(0.075), x).mul(step(x, F.x.sub(0.06))).mul(step(9.1, kq))));
  const rearGl = loft.mul(step(belt.add(0.045), y)).mul(step(y, F.w.sub(0.065))).mul(step(nm.x, -0.22)).mul(step(x, F.z.add(0.04)))
    .mul(step(az, hw.sub(0.13))).mul(step(Gd.z.add(0.04), x)).mul(float(1).sub(BL.z.mul(0.0)));
  const rearFrit = rearGl.mul(float(1).sub(step(az, hw.sub(0.19)).mul(step(belt.add(0.09), y)).mul(step(y, F.w.sub(0.11)))));
  const glassL = clamp01n(sideGlass.add(wsc).add(rearGl));
  // ---------------- lamps
  const hlTop = HL.x.add(HL.y).sub(hw.sub(az).mul(0.07));
  const inHL = loft.mul(front).mul(step(HL.z, az)).mul(step(az, hw.mul(0.992))).mul(step(HL.x.sub(HL.y), y)).mul(step(y, hlTop)).mul(step(0.1, nm.x)).mul(step(l.sub(E.w).sub(0.12), x));
  const uz = clamp01n(az.sub(HL.z).div(hw.sub(HL.z)));
  const bowl = (c) => step(length(vec2(uz.sub(c).mul(hw.sub(HL.z)), y.sub(HL.x).add(0.004))), HL.y.mul(0.62));
  const bowls = max(bowl(0.33), bowl(0.68));
  const drl = step(y, HL.x.sub(HL.y).add(0.013)).mul(step(0.08, uz));
  const indF = step(0.88, uz);
  const inTL = loft.mul(rear).mul(step(TL.z, az)).mul(step(az, hw.mul(0.992))).mul(step(TL.x.sub(TL.y), y)).mul(step(y, TL.x.add(TL.y))).mul(step(nm.x, -0.1)).mul(step(x, l.negate().add(Gd.w).add(0.16)));
  const tu = clamp01n(az.sub(TL.z).div(hw.sub(TL.z).max(0.05)));
  const revL = step(tu, 0.2).mul(step(0.05, TL.z)).add(step(TL.z, 0.05).mul(step(az, 0.12)));
  const indR = step(0.82, tu).mul(step(TL.x.add(TL.y.mul(0.2)), y));
  const ledBars = step(0.5, fract(y.sub(TL.x).div(0.014)));
  // ---------------- front and rear faces: grille, intakes, splitter, diffuser, badges, fog lamps
  const frontFace = loft.mul(front).mul(step(0.5, nm.x));
  const rearFace = loft.mul(rear).mul(step(nm.x, -0.5));
  const grille = frontFace.mul(step(az, GR.z)).mul(band(y, GR.x, GR.y)).mul(step(GR.w, 1.5));
  const intakeTop = hs.add(mix(float(0.16), float(0.26), step(1.5, GR.w)));
  const intake = frontFace.mul(step(az, hw.mul(0.74))).mul(band(y, hs.add(0.065), intakeTop));
  const fog = frontFace.mul(step(length(vec2(az.sub(hw.mul(0.8)), y.sub(hs.add(0.12)))), 0.038)).mul(step(GR.w, 1.5));
  const splitter = loft.mul(front).mul(step(y, hs.add(0.045))).mul(step(l.sub(0.4), x));
  const diffuser = loft.mul(rear).mul(step(y, hs.add(0.12))).mul(step(x, l.negate().add(0.32)));
  const gy = GR.x.add(GR.y).mul(0.5);
  const badgeF = frontFace.mul(step(length(vec2(z, y.sub(gy).mul(1.5))), 0.038));
  const badgeR = rearFace.mul(step(length(vec2(z, y.sub(TL.x.add(0.05)).mul(1.5))), 0.034));
  const slats = step(0.55, fract(y.div(0.018)));
  const meshP = step(0.5, fract(y.mul(38).add(step(0.5, fract(z.mul(19))).mul(0.5)))).mul(step(0.25, fract(z.mul(38))));
  const gpat = mix(slats, meshP, step(0.5, GR.w));
  // ---------------- trims and shut lines
  const sill = loft.mul(step(kq, 1.6)).mul(float(1).sub(cap));
  const clad = loft.mul(BL.w).mul(step(kq, 3.4)).mul(step(y, hs.add(0.25))).mul(float(1).sub(cap));
  const seal = loft.mul(band(kq, 6.7, 7.14)).mul(float(1).sub(cap)).mul(step(xR.sub(0.01), x)).mul(step(x, xF.add(0.02)));
  const roofBlk = loft.mul(HL.w).mul(step(9.0, kq)).mul(float(1).sub(cap)).mul(step(F.z, x)).mul(step(x, F.y.add(0.02)));
  const ln = (v, c) => step(abs(v.sub(c)), 0.0042);
  const sideFace = step(0.5, abs(nm.z)), topFace = step(0.55, nm.y);
  const inDoorY = band(y, hs.add(0.1), belt.add(0.01));
  const doors = ln(x, D.x).add(ln(x, D.y)).add(ln(x, D.z)).min(1).mul(inDoorY).mul(sideFace);
  const bonnet = topFace.mul(front).mul(step(F.x.add(0.04), x)).mul(step(x, l.sub(0.04))).mul(ln(az, hw.sub(0.115)));
  const bumpF = sideFace.mul(ln(x, l.sub(E.w).sub(0.14))).mul(step(y, HL.x.sub(HL.y).sub(0.01)));
  const bumpR = sideFace.mul(ln(x, l.negate().add(Gd.w).add(0.18))).mul(step(y, TL.x.sub(TL.y).sub(0.01)));
  const tailgate = rearFace.mul(step(Gd.z, -50)).mul(ln(az, hw.mul(0.64))).mul(step(TL.x.sub(TL.y).sub(0.04), y));
  const bumperTop = rearFace.mul(ln(y, TL.x.sub(TL.y).sub(0.045)));
  const bootLid = topFace.mul(rear).mul(step(-50, Gd.z)).mul(step(x, Gd.z)).mul(ln(az, hw.sub(0.12)));
  const fuel = sideFace.mul(step(0, z)).mul(ln(length(vec2(x.sub(l.negate().add(Gd.w).add(0.5)), y.sub(belt.sub(0.13)))), 0.085));
  const shut = loft.mul(clamp01n(doors.add(bonnet).add(bumpF).add(bumpR).add(tailgate).add(bumperTop).add(bootLid).add(fuel))).mul(float(1).sub(glassL));
  const repeater = loft.mul(sideFace).mul(step(abs(x.sub(l.sub(E.w).sub(0.32))), 0.028)).mul(step(abs(y.sub(HL.x)), 0.011));
  // wheel-arch liners, cut per pixel
  const ax = abs(x.sub(A.w));
  const archD = length(vec2(abs(ax.sub(A.x)), y.sub(A.y)));
  const archM = isCar.mul(step(A.z.sub(0.3), az)).mul(smoothstep(A.y.add(0.078), A.y.add(0.064), archD));
  const archLip = loft.mul(BL.w).mul(step(A.z.sub(0.3), az)).mul(smoothstep(A.y.add(0.14), A.y.add(0.12), archD)).mul(float(1).sub(archM));
  // Battenburg livery
  // ((v1.7.7) its edges antialiased, a pixel or so soft: hard steps stair-stepped along every square)
  const bu = x.div(0.62), bw = fwidth(bu).mul(0.75).add(0.002), byw = fwidth(y).mul(0.75).add(0.002);
  const sq = u => smoothstep(bw.negate().add(0.25), bw.add(0.25), abs(fract(u.sub(0.75)).sub(0.5)));
  const checker = mix(sq(bu), sq(bu.add(0.5)), smoothstep(byw.negate().add(0.72), byw.add(0.72), y));
  const batten = mix(vec3(0.85, 0.82, 0.05), mix(vec3(0.04, 0.1, 0.55), vec3(0.025, 0.32, 0.12), eqf(TL.w,3)), checker);
  // number plates: 3x5 pixel glyphs from a per-car hash (UK layout AB12 CDE); vc.x carries the plate centre height
  const plate = eqf(part, 10).add(eqf(part, 11));
  const pu = z.add(0.26).div(0.52), pvv = y.sub(vc.x.sub(0.0555)).div(0.111);
  const cell = floor(pu.mul(8.5)), cu = fract(pu.mul(8.5)), gap = eqf(cell, 4);
  const seed = fract(sin(dot(ic.xy.add(vec2(vd.w, ic.z)), vec2(12.9898, 78.233))).mul(43758.5453));
  const glyphBits = floor(fract(sin(cell.mul(17.13).add(seed.mul(91.7))).mul(43758.5453)).mul(32768));
  const px = floor(cu.mul(4)), py = floor(pvv.mul(7));
  const bitI = px.add(py.sub(1).mul(3)).max(0);
  const on = step(0.5, fract(floor(glyphBits.div(pow(float(2), bitI))).mul(0.5))).mul(step(px, 2.5)).mul(step(0.5, py)).mul(step(py, 5.5)).mul(float(1).sub(gap)).mul(step(0.04, pu)).mul(step(pu, 0.96)).mul(plate);
  const plateCol = mix(vec3(0.85, 0.85, 0.83), vec3(0.88, 0.7, 0.04), eqf(part, 11));
  // glass: dark tinted, a faint cabin behind (seat backs, headrests) from a parallax ray
  const glassPart = eqf(part, 14).add(glassL).min(1);
  const vw = normalize(positionWorld.sub(cameraPosition));
  const vl = rotY(vw, st.w);
  const seatPlane = (xs) => {
    const t = xs.sub(x).div(vl.x.add(step(abs(vl.x), 0.02).mul(0.02)));
    const hh = lp.add(vl.mul(t.max(0)));
    const back = step(abs(abs(hh.z).sub(0.33)), 0.2).mul(step(D.w.sub(0.25), hh.y)).mul(step(hh.y, D.w.add(0.28)));
    const rest = step(abs(abs(hh.z).sub(0.33)), 0.12).mul(step(D.w.add(0.28), hh.y)).mul(step(hh.y, D.w.add(0.42)));
    return back.add(rest).min(1).mul(step(0.0, t));
  };
  const seats = max(seatPlane(D.y.add(0.05).max(D.z.add(0.3))), seatPlane(D.z.add(-0.25))).mul(isCar);
  const cabin = mix(vec3(0.007, 0.008, 0.01), vec3(0.016, 0.016, 0.018), seats).mul(float(0.8).add(y.sub(D.w).mul(0.8)).clamp(0.6, 1.4));
  const daylight = float(1).sub(U.night.mul(0.85));
  // ---------------- state
  const flags = floor(st.x.add(0.5));
  const brake = bitf(flags, 0), reversing = bitf(flags, 1), hazard = bitf(flags, 4);
  const blink = step(0.5, fract(U.t.mul(1.5)));
  const indOn = mix(bitf(flags, 3), bitf(flags, 2), step(z, 0)).add(hazard).min(1).mul(blink);
  // fireFx.js: 32 burnt out, 64 on fire
  const burnt = bitf(flags, 5), burning = bitf(flags, 6);
  const hlBroken = smoothstep(0.38, 0.6, dm4.x.add(mix(dm4.w, dm4.z, step(z, 0)).mul(0.5)));
  const tlBroken = smoothstep(0.38, 0.6, dm4.y.add(mix(dm4.w, dm4.z, step(z, 0)).mul(0.5)));
  // ---------------- customisation slot (v0.75: encoded in iState.z alongside siren bit, 0 extra vertex buffers)
  const siren = fract(floor(st.z.add(0.5)).mul(0.5)).mul(2);
  const custSlot = floor(st.z.add(0.5).mul(0.5));
  const cust = customBodyNodes(custSlot, lp, normalWorld, belt, F.w, hw, l, hs);
  const paintBase = cust.mixPaint(ic);
  const paintFinal = mix(paintBase, cust.pearlCol, cust.pearlFactor);
  // ---------------- colour
  let base = mix(vc, paintFinal, paint);
  // police: Battenburg checks along the sides below the windows
  const livL = loft.mul(TL.w).mul(step(0.5, abs(nm.z))).mul(band(y, hs.add(0.17), belt.sub(0.035)));
  base = mix(base, batten, clamp01n(liv.add(livL)));
  const blackPl = vec3(0.028, 0.028, 0.03), glossBlk = vec3(0.012), chrome = vec3(0.78, 0.8, 0.82);
  base = mix(base, blackPl, clamp01n(sill.add(clad).add(archLip).add(splitter).add(diffuser).add(intake).add(seal)));
  base = mix(base, glossBlk, clamp01n(dloTrim.add(roofBlk.mul(float(1).sub(cust.twoToneMix))).add(frit).add(rearFrit)));
  base = mix(base, vec3(0.015), archM);
  base = base.mul(float(1).sub(shut.mul(0.82)));
  base = mix(base, mix(vec3(0.01), vec3(0.06), gpat), grille);
  base = mix(base, vec3(0.006), intake.mul(step(0.5, fract(y.mul(40)))));
  base = mix(base, chrome, clamp01n(badgeF.add(badgeR).add(fog)));
  // headlight: dark chrome housing, two reflector bowls, LED strip, amber indicator
  const hlCol = mix(mix(vec3(0.06, 0.065, 0.07), chrome, bowls), vec3(0.85), drl);
  base = mix(base, mix(mix(hlCol, vec3(0.5, 0.28, 0.04), indF), vec3(0.05), hlBroken.mul(step(0.5, dn2))), inHL);
  base = mix(base, vec3(0.6, 0.35, 0.04), repeater);
  // tail light: red lens over LED bars, clear reversing section, amber indicator
  const tlCol = mix(mix(vec3(0.22, 0.012, 0.01), vec3(0.32, 0.02, 0.015), ledBars), vec3(0.55), revL);
  base = mix(base, mix(mix(tlCol, vec3(0.45, 0.22, 0.03), indR.mul(float(1).sub(revL))), vec3(0.05), tlBroken.mul(step(0.5, dn2))), inTL);
  base = mix(base, plateCol, plate);
  base = mix(base, vec3(0.02, 0.02, 0.02), on);
  // glass, cracked where the zone is smashed (refined tinted automotive glass balance + custom window tint)
  const crack = step(0.985, abs(sin(atan(y.sub(D.w), z.add(x.mul(0.3))).mul(13).add(dn.mul(3))))).add(step(0.99, abs(sin(length(vec2(x, y.sub(D.w))).mul(70).add(dn.mul(6)))))).min(1).mul(smoothstep(0.45, 0.7, dmg));
  const glassCol = mix(cabin.mul(daylight).add(vec3(0.006, 0.01, 0.014)), vec3(0.002, 0.003, 0.004), cust.tint);
  base = mix(base, mix(glassCol, vec3(0.2, 0.21, 0.22), crack), glassPart.mul(isCar));
  // buses: window pillars every ~1.2 m and a rubber frame along the glass bands
  const busGl = eqf(part, 14).mul(float(1).sub(isCar)).mul(step(0.5, abs(nm.z)));
  const pillar = step(fract(x.div(1.22).add(0.5)), 0.07);
  base = mix(base, vec3(0.012), busGl.mul(pillar));
  // road grime low on the body, heavier in the wet
  const paintArea = paint.mul(float(1).sub(glassPart)).mul(isCar);
  const grime = smoothstep(hs.add(0.42), hs, y).mul(float(0.18).add(U.wet.mul(0.3))).mul(dn.mul(0.6).add(0.4)).mul(paintArea);
  base = mix(base, vec3(0.16, 0.14, 0.12), grime);
  // damage: dents shade the paint, scratches show primer and bare metal
  const dent = vnoise(lp.mul(3.2).add(1.7));
  const scratch = step(0.8, vnoise(vec3(x.mul(2.5), y.mul(70), z.mul(2.5)))).mul(step(0.45, dent)).mul(smoothstep(0.1, 0.4, dmg)).mul(paintArea);
  base = base.mul(float(1).sub(dmg.mul(smoothstep(0.45, 0.9, dent)).mul(0.35).mul(paintArea)));
  base = mix(base, mix(vec3(0.42, 0.42, 0.4), vec3(0.62), step(0.5, dn2)), scratch);
  // Reflected sky on upward-facing clearcoat and a soft rocker-panel shadow anchor the body.
  const rocker=smoothstep(.26,.88,y).mul(.12).add(.88);
  base=base.mul(mix(float(1),rocker,paintArea));
  // burnt out: the paint burnt off to soot black, blistered rust-brown on the panels, the glass gone (a dark empty
  // cabin), the lamps, plates and trim all black
  const rustN = vnoise(lp.mul(9.5).add(2.3)), ashN = vnoise(lp.mul(23.7).add(8.1));
  // (v1.2.3 burntShell.js: ash-white on the top panels, soot low down, rust blooms and streaks; rustN, ashN kept for the trim)
  const charCol = mix(vec3(0.022, 0.02, 0.019).mul(float(0.65).add(ashN.mul(0.7))), burntShell(lp, normalWorld.y, ic, float(1), y.div(1.45).clamp(0, 1)), paint.add(rustN.mul(0)).min(1));
  base = mix(base, mix(charCol, vec3(0.006), glassPart), burnt);
  const mirrorFace = eqf(part, 15);
  base = mix(base, vec3(0.045, 0.052, 0.062), mirrorFace);
  const portFlag=mix(float(512),float(256),step(0,z));
  const rolled=step(.5,fract(floor(flags.div(portFlag)).mul(.5)));
  mat.maskNode=rolled.mul(sideGlass).mul(step(-.36,x)).mul(step(x,1.05)).lessThan(.5);
  mat.colorNode = base;
  // ---------------- surface response
  const lens = clamp01n(inHL.add(inTL).add(glassPart));
  const chromeM = clamp01n(eqf(part, 13).add(eqf(part, 17)).add(badgeF).add(badgeR).add(fog).add(inHL.mul(bowls)));
  const plastic = clamp01n(sill.add(clad).add(archLip).add(splitter).add(diffuser).add(intake).add(grille).add(seal));
  const paintE = paint.mul(float(1).sub(archM)).mul(float(1).sub(plastic)).mul(float(1).sub(lens)).mul(float(1).sub(mirrorFace));
  const custPaint = paintE.mul(cust.isCust);
  let rough = mix(float(0.55), mix(float(0.38), cust.rough, cust.isCust), paint);
  rough = mix(rough, float(0.62), plastic);
  rough = mix(rough, float(0.16), clamp01n(dloTrim.add(roofBlk.mul(float(1).sub(cust.twoToneMix)))));
  rough = mix(rough, float(0.85), archM);
  rough = mix(rough, float(0.10), chromeM);
  rough = mix(rough, float(0.32), mirrorFace);
  rough = mix(rough, float(0.10), lens);
  rough = mix(rough, float(0.7), scratch.add(grime.mul(1.5)).min(1));
  rough = mix(rough, float(0.18), U.wet.mul(paintE).mul(0.5));
  rough = mix(rough, float(0.93), burnt);
  mat.roughnessNode = rough;
  const paintMetal = mix(float(0.26), cust.metal, cust.isCust);
  mat.metalnessNode = paintE.mul(paintMetal).mul(float(1).sub(dmg.mul(0.5))).add(chromeM.mul(0.88)).add(mirrorFace.mul(0.12)).add(scratch.mul(step(0.5, dn2)).mul(0.5)).min(1).mul(float(1).sub(burnt.mul(0.8)));
  const paintCoat = mix(float(0.50), cust.coat, cust.isCust);
  mat.clearcoatNode = paintE.mul(paintCoat).mul(float(1).sub(dmg.mul(0.8))).add(lens.mul(0.65)).add(dloTrim.mul(0.5)).min(1).mul(float(1).sub(burnt));
  mat.clearcoatRoughnessNode = mix(mix(float(0.17), cust.coatRough, custPaint), float(0.48), dmg.add(grime).min(1));
  // dents and crumples bend the reflections
  const dg = vec3(vnoise(lp.mul(3.6)).sub(0.5), vnoise(lp.mul(3.3).add(3.3)).sub(0.5), vnoise(lp.mul(3.9).add(7.7)).sub(0.5));
  mat.normalNode = worldToView(normalize(normalWorld.add(dg.mul(dmg.mul(0.75)))));
  // ---------------- lights
  const head = eqf(part, 1), tail = eqf(part, 2), bar = eqf(part, 3), blind = eqf(part, 4);
  const flash = step(0.5, fract(U.t.mul(2.6).add(step(0, z).mul(0.5))));
  const hlOK = float(1).sub(hlBroken), tlOK = float(1).sub(tlBroken);
  const beam = inHL.mul(bowls.mul(0.8).add(0.2)).mul(st.y).mul(5).mul(hlOK).mul(float(1).sub(indF));
  const drlE = inHL.mul(drl).mul(float(1).sub(indF)).mul(1.6).mul(hlOK);
  const tailE = inTL.mul(float(1).sub(revL)).mul(float(1).sub(indR)).mul(st.y.mul(0.9).add(brake.mul(5.0)).add(0.06)).mul(ledBars.mul(0.5).add(0.5)).mul(tlOK);
  const revE = inTL.mul(revL).mul(reversing).mul(2.5).mul(tlOK);
  const indE = clamp01n(inHL.mul(indF).add(inTL.mul(indR)).add(repeater)).mul(indOn).mul(4);
  // on fire: the flames inside light the windows (and the grille and arches) from within, flickering
  const flick = float(0.72).add(sin(U.t.mul(23).add(x.mul(3.1))).mul(0.16)).add(sin(U.t.mul(41).add(z.mul(5.3)).add(y.mul(7))).mul(0.12));
  const inner = clamp01n(glassPart.add(grille).add(intake).add(archM)).mul(smoothstep(-0.2, 0.6, x.add(l.mul(0.3))).mul(0.6).add(0.4));
  const fireE = vec3(1, 0.42, 0.09).mul(inner).mul(burning).mul(flick).mul(2.2);
  const dead = float(1).sub(burnt);
  // clearcoat Fresnel reflection glint from streetlamps and headlights along car body lines
  const fresCoat = pow(float(1).sub(max(dot(normalWorld, vw.negate()), 0)), 3.2).mul(paintE.add(chromeM).add(lens.mul(0.7)).min(1)).mul(dead);
  const lpCar = lightPool(positionWorld).mul(base.add(vec3(0.26).mul(fresCoat)));
  mat.emissiveNode = vec3(1, 0.95, 0.85).mul(head).mul(st.y).mul(4)
    .add(vec3(1, 0.05, 0.02).mul(tail).mul(st.y.mul(0.8).add(brake.mul(4.8)).add(0.12)))
    .add(vec3(1, 0.96, 0.9).mul(beam)).add(vec3(0.85, 0.9, 1).mul(drlE))
    .add(vec3(1, 0.04, 0.02).mul(tailE)).add(vec3(1, 0.98, 0.95).mul(revE)).add(vec3(1, 0.5, 0.05).mul(indE))
    .add(vec3(0.05, 0.2, 1).mul(bar).mul(siren).mul(flash).mul(8))
    .add(vec3(1, 0.65, 0.05).mul(blind).mul(1.5)).mul(dead)
    .add(fireE)
    .add(lpCar);
  return mat;
}

// ------------------------------------------------------------------ wheels
// unit wheel: radius 1, axle along z, width 1. Per instance iWheel = (rim radius fraction, design, spin, flags + wheelPaint*4)
// (v0.91) the rim designs (carCustom.js RIM_STYLES design index): spokes, width at the hub, twist, width at the rim
// relative to the hub (taper), split (negative: near the hub only), cross mesh 0/1, hole radius (of the rim; 0 none),
// steel 0/1. 0-4 are the originals as they were.
export const RIM_DESIGNS = [
  [5, 0.36, 0, 1, 0, 0, 0, 0], [10, 0.5, 0, 1, 0, 0, 0, 0], [8, 0.75, 0, 1, 0, 0, 0, 1], [5, 0.55, 0, 1, -0.12, 0, 0, 0], [28, 0.18, 0, 1, 0, 0, 0, 0],
  [18, 0.42, 1.6, 1, 0, 0, 0, 0],     // 5 turbine fan
  [5, 0.5, 0, 1, 0.2, 0, 0, 0],       // 6 split 5-spoke
  [8, 0, 0, 1, 0, 0, 0.13, 0],        // 7 aero disc
  [10, 0.22, 0.9, 1, 0, 1, 0, 0],     // 8 cross mesh
  [6, 0.62, 0, 0.35, 0, 0, 0, 0],     // 9 star 6 (tapering to the rim)
  [7, 0.38, 0.55, 1, 0, 0, 0, 0],     // 10 directional 7
  [4, 0.3, 0, 1.6, 0, 0, 0, 0],       // 11 deep dish 4 (widening to the rim)
  [20, 0.34, 0, 0.7, 0, 0, 0, 0],     // 12 concave 20
  [6, 0, 0, 1, 0, 0, 0.11, 1],        // 13 steelie with holes
  [6, 0.55, 0, 1, 0.22, 0, 0, 0],     // 14 twin 6-spoke
  [6, 0.7, 0, 0.8, 0, 0, 0, 0],       // 15 rally 6
  // (v1.2.6) four more each: the lip's width (of the rim), bolts round a multi-piece lip, how long the holes run
  // out from the hub (slots), and how concave the face is (shaded darker into the hub, the spokes' sides deeper)
  [10, 0.3, 0.55, 1, 0, 1, 0, 0, 0.14, 24, 1, 0.3],      // 16 lattice mesh on a bolted two-piece lip
  [16, 0.55, 0.7, 1, 0, 0, 0, 0, 0.06, 0, 1, 0.15],      // 17 race turbofan: a disc cut by curved slots
  [16, 0.2, 1.0, 1, 0, 1, 0, 0, 0.1, 0, 1, 0],          // 18 wire wheel: thin laced spokes, crossing
  [5, 0, 0, 1, 0, 0, 0.1, 0, 0.1, 0, 2.6, 0.2],         // 19 slotted muscle-car dish
  [5, 0.62, 0, 0.3, 0, 0, 0, 0, 0.1, 0, 1, 0.1],        // 20 drag five-spoke, tapering hard to the rim
  [8, 0.3, 0, 2.2, 0, 0, 0, 0, 0.06, 0, 1, 0],          // 21 classic eight-spoke rally wheel, flaring at the rim
  [6, 0.36, 0, 0.9, 0.12, 0, 0, 0, 0.22, 20, 1, 0.55],  // 22 stepped-lip three-piece: split spokes, deep lip, bolts
  [6, 0.4, 0, 1.35, 0, 0, 0, 0, 0.08, 0, 1, 0.35],      // 23 forged race six-spoke
  [10, 0.5, 0, 0.75, 0.14, 0, 0, 0, 0.08, 0, 1, 0.7],   // 24 concave split ten
  [5, 0.2, 0, 1.25, 0, 0, 0, 0, 0.07, 0, 1, 0.8],       // 25 floating five-spoke, deep concave
  [10, 0.3, 0.75, 0.7, 0, 0, 0, 0, 0.08, 0, 1, 0.6],    // 26 directional forged blades
  [4, 0.62, 0.35, 1.3, 0, 0, 0, 0, 0.26, 0, 1, 0.2],    // 27 deep-dish 'banana' four-spoke
  [10, 0.22, 0, 1, 0, 0, 0, 0, 0.08, 0, 1, 0],          // 28 F1: drawn by its own branch in wheelMaterial
];
// (v1.7.19) an F1 car's wheel (vehicles.js wheelsOf, MODELS[..].f1Wheels): a black ten-spoke 18-inch rim with a coloured
// stripe and a centre nut, a slick with a broken coloured band on its sidewall; both blur into rings with speed
export const F1_DESIGN = 28;
export function wheelGeometry() {
  const V = (r, y) => new THREE.Vector2(r, y);
  const prof = [V(0.0, -0.4), V(0.25, -0.41), V(0.55, -0.36), V(0.6, -0.5), V(0.84, -0.5), V(0.95, -0.46), V(0.995, -0.33), V(1.0, 0), V(0.995, 0.33),
    V(0.95, 0.46), V(0.84, 0.5), V(0.6, 0.5), V(0.55, 0.36), V(0.25, 0.41), V(0.0, 0.4)];
  const g = new THREE.LatheGeometry(prof, 20);
  g.rotateX(Math.PI / 2);
  g.deleteAttribute('uv');
  g.computeVertexNormals();
  return g;
}
export function wheelMaterial() {
  const m = new THREE.MeshStandardNodeMaterial({ roughness: 0.85 });
  const iw = attribute('iWheel', 'vec4');
  const p = positionGeometry;
  const r = length(p.xy), rim = iw.x, design = floor(iw.y.add(0.5));
  const a = atan(p.y, p.x).div(Math.PI * 2).add(0.5);
  const aw = fract(a.add(iw.z.div(Math.PI * 2)));                 // angle in the non-rotating hub frame
  const face = step(0.3, abs(p.z));
  // (v0.91) each design from a table (RIM_DESIGNS): spokes, their width, a twist with radius (turbine and directional),
  // a taper (narrower or wider towards the rim), a split down each spoke (negative: only near the hub, a Y), a cross
  // mesh (both twists at once), round holes in a solid face (disc and steelie), and plain steel; (v1.2.6) the lip's
  // width, bolts round it, slots, and a concave face
  const RA = uniformArray(RIM_DESIGNS.map(d => new THREE.Vector4(d[0], d[1], d[2], d[3])), 'vec4');
  const RB = uniformArray(RIM_DESIGNS.map(d => new THREE.Vector4(d[4], d[5], d[6], d[7])), 'vec4');
  const RC = uniformArray(RIM_DESIGNS.map(d => new THREE.Vector4(d[8] ?? 0.07, d[9] ?? 0, d[10] ?? 1, d[11] ?? 0)), 'vec4');
  const di = int(design.clamp(0, RIM_DESIGNS.length - 1)), PA = RA.element(di), PB = RB.element(di), PC = RC.element(di);
  const nSp = PA.x, rr = r.div(rim.max(0.05));
  const sw = PA.y.mul(mix(float(1), PA.w, rr.clamp(0, 1)));
  const spokeAt = tw => step(abs(fract(a.add(tw.mul(rr.sub(0.5))).mul(nSp)).sub(0.5)).mul(2), sw);
  const sp = abs(fract(a.add(PA.z.mul(rr.sub(0.5))).mul(nSp)).sub(0.5)).mul(2);   // 0 at spoke centre
  const splitW = abs(PB.x), ySplit = step(0.001, splitW).mul(step(sp, splitW)).mul(mix(float(1), step(r, rim.mul(0.7)), step(PB.x, 0)));
  const meshed = spokeAt(PA.z).max(spokeAt(PA.z.negate()));
  // holes: round (or run out into slots), nSp of them on a circle at 62% of the rim, in an otherwise solid face
  const arc = fract(a.mul(nSp)).sub(0.5).mul(6.2832).mul(r).div(nSp), hole = step(length(vec2(arc, r.sub(rim.mul(0.6)).div(PC.z))), PB.z.mul(rim));
  const solid = step(0.001, PB.z);
  const spoke = mix(mix(step(sp, sw), meshed, PB.y).mul(float(1).sub(ySplit)), float(1).sub(hole), solid);
  const inRim = step(r, rim.mul(0.96));
  const lipIn = rim.mul(float(0.96).sub(PC.x));
  const gap = inRim.mul(face).mul(step(rim.mul(0.2), r)).mul(float(1).sub(spoke));
  // behind the spokes: brake disc, and a caliper fixed at the rear-top of the hub
  const disc = gap.mul(step(r, rim.mul(0.82)));
  const cal = disc.mul(step(abs(aw.sub(0.62)), 0.06)).mul(step(rim.mul(0.52), r));
  const steel = PB.w;
  // (v1.2.6) iWheel.w: base flags (0..3: 1 red caliper, 2 burnt) + rim paint x 4 + the car's customisation slot x 1024
  // (v1.7.19: its fraction, up to 0.9, is the motion blur of an F1 wheel at speed)
  const wCode = floor(iw.w.add(0.05)), wBlur = iw.w.sub(wCode).div(0.9).clamp(0, 1);
  const wSlot = floor(wCode.div(1024));
  const wRest = wCode.sub(wSlot.mul(1024));
  const wPaint = floor(wRest.div(4));
  const wFlag = wRest.sub(wPaint.mul(4));
  const wColArr = uniformArray(WHEEL_PAINTS.map(w => new THREE.Vector4(w.rgb[0], w.rgb[1], w.rgb[2], w.metal)), 'vec4');
  const wRghArr = uniformArray(WHEEL_PAINTS.map(w => new THREE.Vector4(w.rough, w.mode || 0, 0, 0)), 'vec4');
  const wp = wColArr.element(int(wPaint.clamp(0, WHEEL_PAINTS.length - 1)));
  const wr4 = wRghArr.element(int(wPaint.clamp(0, WHEEL_PAINTS.length - 1))), wr = wr4.x, wMode = wr4.y;
  const isMode = k => step(k - 0.5, wMode).mul(step(wMode, k + 0.5));
  // the car's own colours, from its customisation slot (carCustom.js): its paint, its two-tone colour and the lip
  const su = wSlot.clamp(0, CUSTOM_SLOTS - 1).add(0.5).div(CUSTOM_SLOTS);
  const bodyCol = srgbToLinear(texture(custTex, vec2(su, float(7 / 8))).xyz);
  const secCol = srgbToLinear(texture(custTex, vec2(su, float(1 / 8))).xyz);
  const lipMode = texture(custTex, vec2(su, float(5 / 8))).w.mul(255).mul(step(0.5, wSlot));
  const isLip = k => step(k - 0.5, lipMode).mul(step(lipMode, k + 0.5));
  // machined face: the spokes' faces cut back to bright alloy (fine circular tool marks), their sides and the pockets
  // between them left in the paint
  const tool = fract(r.mul(160)).mul(0.12).add(0.88);
  const machFace = mix(float(1).sub(smoothstep(sw.mul(0.45), sw.mul(0.75), sp)), float(1), solid).mul(step(rim.mul(0.12), r));
  // neo-chrome: an oil-slick sweep from violet through blue and teal to gold, running with the viewing angle
  const vD = normalize(cameraPosition.sub(positionWorld)), ndv = abs(dot(normalWorld, vD));
  const hue = fract(ndv.mul(0.9).add(rr.mul(0.35)).add(aw.mul(0.5)));
  const slick = vec3(cos(hue.mul(6.2832)), cos(hue.add(0.33).mul(6.2832)), cos(hue.add(0.67).mul(6.2832))).mul(0.32).add(0.42);
  let paintCol = wp.xyz;
  paintCol = mix(paintCol, bodyCol, isMode(3));
  paintCol = mix(paintCol, secCol, isMode(4));
  paintCol = mix(paintCol, slick, isMode(2));
  paintCol = mix(paintCol, wp.xyz.mul(float(0.55).add(pow(float(1).sub(ndv), 2).mul(1.4))), isMode(5));   // (candy: deep face-on, bright at the edges)
  paintCol = mix(paintCol, vec3(0.66, 0.67, 0.7).mul(tool), isMode(1).mul(machFace));
  const stockAlloy = mix(vec3(0.6, 0.61, 0.63), vec3(0.42), steel);
  // concave: the face dishes into the hub (darker there), and the spokes' sides fall away into shadow
  const dish = mix(float(1), smoothstep(0.1, 0.95, rr).mul(0.45).add(0.55), PC.w).mul(float(1).sub(smoothstep(sw.mul(0.7), sw, sp).mul(PC.w).mul(0.35).mul(float(1).sub(solid))));
  // the hub: five lug nuts and a centre cap
  const lugArc = fract(a.mul(5)).sub(0.5).mul(6.2832).mul(r).div(5);
  const lug = step(length(vec2(lugArc, r.sub(rim.mul(0.19)))), rim.mul(0.032)).mul(float(1).sub(steel)).mul(float(1).sub(eqf(design, 4)));
  const cap = step(r, rim.mul(0.1)).mul(float(1).sub(eqf(design, 4)));
  const alloy0 = mix(stockAlloy, paintCol, step(0.5, wPaint)).mul(float(1).sub(step(r, rim.mul(0.12)).mul(0.5))).mul(dish);
  const alloy = mix(mix(alloy0, vec3(0.5, 0.52, 0.55), lug), mix(vec3(0.02), vec3(0.55), step(rim.mul(0.075), r)), cap.mul(step(0.5, wPaint).add(step(0.001, PC.w)).min(1)));
  const burntW = step(1.5, wFlag);   // (a burnt-out car: vehicles.js)
  // (v1.2.6: a steel-grey disc, darker than it was, so the spokes stand out against what's behind them)
  const gapCol = mix(mix(vec3(0.012), vec3(0.075).mul(float(0.85).add(step(0.5, fract(r.mul(30))).mul(0.15))), disc), mix(vec3(0.03), vec3(0.45, 0.02, 0.02), step(0.5, wFlag).mul(float(1).sub(burntW))), cal);
  const lip = step(lipIn, r).mul(inRim);
  // bolts round a multi-piece lip
  const bArc = fract(a.mul(PC.y.max(1))).sub(0.5).mul(6.2832).mul(r).div(PC.y.max(1));
  const bolt = step(length(vec2(bArc, r.sub(lipIn.add(rim.mul(0.03))))), rim.mul(0.014)).mul(step(0.5, PC.y)).mul(lip);
  let lipCol = mix(vec3(0.7), paintCol.mul(1.15).min(vec3(0.95)), step(0.5, wPaint));
  lipCol = mix(lipCol, vec3(0.8, 0.82, 0.85).mul(tool), isLip(1).max(isMode(1).mul(isLip(0))));
  lipCol = mix(lipCol, vec3(0.02), isLip(2));
  lipCol = mix(lipCol, vec3(0.78, 0.52, 0.14), isLip(3));
  lipCol = mix(lipCol, bodyCol, isLip(4));
  lipCol = mix(lipCol, vec3(0.92, 0.93, 0.95), isLip(5));
  lipCol = mix(lipCol, vec3(0.75, 0.76, 0.78), bolt);
  const tyre = vec3(0.022).mul(float(1).add(eqf(design,4).mul(step(.85,r)).mul(step(.52,fract(a.mul(42)))).mul(.40))).mul(float(1).add(step(0.86, r).mul(step(r, 0.9)).mul(step(0.5, fract(a.mul(36)))).mul(0.6)));
  let wheelCol = mix(tyre, mix(mix(alloy, gapCol, gap), lipCol, lip), inRim);
  // (v1.7.19) the F1 wheel: spokes, stripe and marks spin with the wheel (a, not aw) and smear into rings as it speeds up
  const isF1 = eqf(design, F1_DESIGN);
  {
    const sp1 = mix(step(abs(fract(a.mul(10)).sub(0.5)).mul(2), float(0.24)), float(0.24), wBlur);
    const rimF = mix(vec3(0.012), vec3(0.075, 0.077, 0.085), sp1).mul(step(rim.mul(0.16), r).mul(0.6).add(0.4));
    const lipF = step(rim.mul(0.88), r);
    const stripe = step(rim.mul(0.8), r).mul(step(r, rim.mul(0.86)));
    const marks = mix(step(abs(fract(a.mul(3)).sub(0.5)).mul(2), float(0.1)), float(0.1), wBlur).mul(step(rim.mul(0.5), r)).mul(step(r, rim.mul(0.74)));
    const nut = step(r, rim.mul(0.13));
    let f1Rim = mix(rimF, vec3(0.16, 0.165, 0.18), lipF);
    f1Rim = mix(f1Rim, vec3(0.86, 0.72, 0.05), stripe);
    f1Rim = mix(f1Rim, vec3(0.82), marks);
    f1Rim = mix(f1Rim, vec3(0.75, 0.05, 0.04), nut);
    const band = step(rim.mul(1.08), r).mul(step(r, rim.mul(1.2))).mul(face);
    const letters = mix(step(0.14, fract(a.mul(2))).mul(step(abs(fract(a.mul(14)).sub(0.5)), 0.42)), float(0.8), wBlur);
    const slick = mix(vec3(0.026), vec3(0.92, 0.76, 0.06), band.mul(letters));
    wheelCol = mix(wheelCol, mix(slick, f1Rim, inRim), isF1);
  }
  // burnt: the rubber gone to grey ash and wire, the rim blackened and rusting
  const ash = mix(vec3(0.03, 0.028, 0.026), vec3(0.085, 0.08, 0.075), step(0.72, fract(a.mul(53).add(r.mul(7)))));
  m.colorNode = mix(wheelCol, mix(ash, mix(vec3(0.035, 0.032, 0.03), vec3(0.13, 0.07, 0.035), step(0.6, fract(a.mul(9)))), inRim), burntW);
  // Open spoke gaps on cycles and dirt bikes, retaining the brake rotor near the axle.
  m.opacityNode = float(1).sub(eqf(design, 4).mul(gap).mul(step(.31,r)));   // (design 4: a cycle's open spokes)
  m.alphaTest=.45;
  // the lip and a machined face are bare polished alloy; chrome and gold lips mirror-bright, a black lip glossy
  const shinyLip = lip.mul(isLip(1).add(isLip(3)).add(isLip(5)).add(isMode(1).mul(isLip(0))).min(1));
  const machined = isMode(1).mul(machFace).mul(float(1).sub(lip));
  const rimMetal = mix(mix(mix(float(0.85), wp.w, step(0.5, wPaint)), float(0.92), machined.max(shinyLip)), float(0.3), lip.mul(isLip(2).add(isLip(4)).min(1)));
  const rimRough = mix(mix(mix(float(0.28), wr, step(0.5, wPaint)), float(0.16), machined), float(0.08), shinyLip);
  m.metalnessNode = mix(inRim.mul(float(1).sub(gap.mul(0.6))).mul(rimMetal), inRim.mul(0.45), isF1).mul(float(1).sub(burntW.mul(0.8)));
  m.roughnessNode = mix(mix(mix(float(0.92), mix(rimRough, float(0.5), gap), inRim), mix(float(0.62), float(0.38), inRim), isF1), float(0.95), burntW);
  return m;
}
