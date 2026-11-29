// A cockpit for every car you drive from the driver's seat (Driver camera). The hand-made Range Rover brings its own
// (heroCars.js); every other car gets one built here from its own dimensions (vehicles.js MODELS: length, height,
// wheelbase and axles; the procedural cars' windscreen and belt line from carModel.js CAR_SPECS): a dashboard with
// a binnacle over live instruments (speedometer, rev counter, gear, fuel, indicators, lights), a centre screen (the
// time, the radio, the sat nav's next turn), air vents; a three-spoke steering wheel that turns with the front wheels
// (about twelve to one) with your hands on it at a quarter to three and your forearms back to your shoulders; seats,
// door cards with armrests and handles, A, B and C pillars, the headlining, sun visors and a rear-view mirror; the
// centre console and gear lever; and a windscreen that beads with rain, which the wipers sweep. Right-hand drive.
// The shape follows the car: a long bonnet and a low, reclined seat in the sports cars, an upright seat high up in
// an SUV, a van's flat dash close to the glass.
// It is lit by hand (unlit node material, cheap on a phone): the sky's light everywhere, stronger by the windows
// than down in the footwells; the sun only where the glass lets it in (not straight down through the roof); the
// street lamps' light at night; the instruments glow.
import * as THREE from 'three/webgpu';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { vec3, vec4, float, mix, smoothstep, max, dot, normalWorld, positionLocal, positionWorld, texture, uv, frontFacing, select, uniform, fract, sin, step, length, vec2, floor } from 'three/tsl';
import { U } from './env.js';
import { lightPool } from './materials.js';
import { CAR_SPECS } from './carModel.js';

export const STEER_RATIO = 12;   // steering wheel turns per radian of front-wheel steer (about 1.2 turns to lock)
const DRIVER = 0.37;             // the driver sits this far right of the centre line (UK: right-hand drive; less in a narrow car)

// where a plane (axis 0 x, 1 y, 2 z, at c) cuts the body's triangles (glass: true the glass alone, part 1; false all
// of it; 'body' all but the glass): each point where a triangle's edge crosses it
function section(geo, glass, axis, c, fn) {
  const p = geo.attributes.position.array, part = geo.attributes.part?.array, idx = geo.index?.array;
  const T = idx ? idx.length / 3 : p.length / 9;
  for (let t = 0; t < T; t++) {
    const i0 = idx ? idx[t * 3] : t * 3, i1 = idx ? idx[t * 3 + 1] : t * 3 + 1, i2 = idx ? idx[t * 3 + 2] : t * 3 + 2;
    if (glass === true && (!part || Math.round(part[i0]) !== 1)) continue;
    if (glass === 'body' && part && Math.round(part[i0]) === 1) continue;
    let k = 0;
    for (const [a, b] of [[i0, i1], [i1, i2], [i2, i0]]) {
      const da = p[a * 3 + axis] - c, db = p[b * 3 + axis] - c;
      if ((da < 0) === (db < 0) || da === db) continue;
      const s = da / (da - db);
      fn(p[a * 3] + (p[b * 3] - p[a * 3]) * s, p[a * 3 + 1] + (p[b * 3 + 1] - p[a * 3 + 1]) * s, p[a * 3 + 2] + (p[b * 3 + 2] - p[a * 3 + 2]) * s, k++);
    }
  }
}
// the body's outline down the middle (its top, from every triangle the centre plane cuts), as a height at x
export function outline(geo) {
  const seg = []; let last = null;
  section(geo, false, 2, 0, (x, y, z, k) => { if (k === 1 && last) seg.push(last[0], last[1], x, y); last = [x, y]; });
  return x => { let h = -9; for (let i = 0; i < seg.length; i += 4) { const x0 = seg[i], x1 = seg[i + 2]; if ((x - x0) * (x - x1) > 0) continue; const t = x1 === x0 ? 0 : (x - x0) / (x1 - x0); h = Math.max(h, seg[i + 1] + (seg[i + 3] - seg[i + 1]) * t); } return h; };
}
// an imported car's own lines, measured from its body (vehicles.js loads them with the glass marked): the windscreen's
// foot and top down the middle of the car, the roof over the driver, the side window's sill and the glass beside him.
// The single-sided shell vanishes from inside, so the cabin has to meet these lines or you'd see out through the body.
export function bodyLines(geo, def) {
  const P = geo?.attributes?.position;
  if (!P || P.itemSize !== 3 || P.isInterleavedBufferAttribute) return null;
  const G = []; if (geo.attributes.part) section(geo, true, 2, 0, (x, y) => G.push(x, y));
  // no glass of its own (one textured mesh): from the outline down the middle, the roof, the front of it (the
  // windscreen's top), and down the screen to where it meets the bonnet (its foot: the slope eases off)
  if (G.length < 4) {
    const h = outline(geo); let roof = -9, ws1 = -9;
    for (let x = -def.L / 2; x < def.L / 2; x += 0.02) roof = Math.max(roof, h(x));
    for (let x = -def.L / 2; x < def.L / 2; x += 0.02) if (h(x) > roof - 0.06) ws1 = x;
    const fall = x => (h(x) - h(x + 0.04)) / 0.04;
    let ws0 = ws1;
    while (ws0 < ws1 + 0.3 && fall(ws0) <= 0.45) ws0 += 0.02;              // (over the roof's rounded front edge)
    while (ws0 < def.L / 2 - 0.1 && fall(ws0) > 0.45) ws0 += 0.02;
    if (ws0 - ws1 < 0.1 || roof < 0) return null;
    return { ws0, ws1, scut: h(ws0 + 0.02), top: roof, roof, belt: null, side: null };
  }
  let ws0 = -9, scut = 0, top = -9, ws1 = -9;
  for (let i = 0; i < G.length; i += 2) if (G[i] > ws0) { ws0 = G[i]; scut = G[i + 1]; }
  for (let i = 0; i < G.length; i += 2) if (G[i] > ws0 - 1.3) top = Math.max(top, G[i + 1]);
  for (let i = 0; i < G.length; i += 2) if (G[i] > ws0 - 1.3 && G[i + 1] > top - 0.04) ws1 = Math.max(ws1, G[i]);
  // (a sunroof behind a strip of roof: the windscreen stops where the roof begins)
  // (the roof's outer skin, level with the glass's top: not the sun visors or the mirror inside a real car's model)
  section(geo, 'body', 2, 0, (x, y) => { if (y > top - 0.05 && x < ws0 - 0.15 && x > ws0 - 1.3) ws1 = Math.max(ws1, x); });
  if (ws0 - ws1 < 0.15 || top - scut < 0.15) return null;
  let roof = top; section(geo, false, 2, DRIVER, (x, y) => { if (x < ws1 - 0.1 && x > ws1 - 0.7) roof = Math.max(roof, y); });
  // the front door's window beside the driver's head: the glass out at the car's side that comes well down from the
  // roof (not a sunroof)
  let belt = 9, side = 0;
  for (const xs of [ws1 - 0.35, ws1 - 0.5, ws1 - 0.2]) {
    const Z = []; section(geo, true, 0, xs, (x, y, z) => { if (z > 0.45 && y > scut - 0.25) Z.push(y, z); });
    let zm = 0; for (let i = 0; i < Z.length; i += 2) zm = Math.max(zm, Z[i + 1]);
    for (let i = 0; i < Z.length; i += 2) if (Z[i + 1] > zm - 0.15 && Z[i] < top - 0.15) { belt = Math.min(belt, Z[i]); side = Math.max(side, Z[i + 1]); }
    if (belt < 9) break;
  }
  return { ws0, ws1, scut, top, roof, belt: belt < 9 ? belt : null, side: side || null };
}
// the profile's height at x along a procedural car (carModel.js: CAR_SPECS top, in halves of its length)
function profileAt(S, l, x) {
  const T = S.top;
  for (let i = 1; i < T.length; i++) { const x0 = T[i - 1][0] * l, x1 = T[i][0] * l; if (x >= x0 && x <= x1) return T[i - 1][1] + (T[i][1] - T[i - 1][1]) * (x - x0) / Math.max(1e-6, x1 - x0); }
  return T[T.length - 1][1];
}

// the cabin's key points (car frame: +x forward, y up from the ground, +z to the right), from the car's own lines
// (CAR_SPECS for the procedural cars, measured from the body for the imported ones: `lines`), or its size
export function cabinLayout(model, def, lines = null) {
  const L = def.L, W = def.W, H = def.H || 1.45, wb = def.wb, wx = def.wx || 0, S = CAR_SPECS[model];
  const axF = wx + wb / 2, axR = wx - wb / 2;
  const kind = def.prof === 'van' ? 'van' : /suv/.test(def.prof || '') || /suv|rangerover|evsuv/.test(def.like || '') ? 'suv'
    : def.set === 'sportcars' || /sports|coupe/.test(def.like || '') || model === 'sports' || model === 'coupe' ? 'sport' : 'car';
  let roofY = H - 0.05, inner = Math.min(0.76, Math.max(0.6, (W - 0.24) / 2 - 0.08));
  let eye = H - Math.min(0.36, 0.2 + H * 0.08), ws0, ws1, belt, scut;
  if (S && S.ws0 != null && S.belt) {
    ws0 = S.ws0; ws1 = S.ws1; belt = Math.min(S.belt[0], S.belt[1]); scut = profileAt(S, L / 2, ws0);
    roofY = Math.min(roofY, profileAt(S, L / 2, ws1 - 0.3) - 0.04);
    eye = Math.max(eye - 0.06, Math.min(eye + 0.04, (S.belt[0] + S.belt[1]) / 2 + 0.3));
  } else if (lines) {
    ws0 = lines.ws0 - 0.03; ws1 = lines.ws1; scut = lines.scut; roofY = Math.min(roofY, lines.roof - 0.04);
    belt = lines.belt ?? eye - ({ sport: 0.3, suv: 0.4, van: 0.45, car: 0.34 })[kind];
    if (lines.side) inner = Math.min(inner, lines.side - 0.05);
    eye = Math.max(belt + 0.27, Math.min(eye, roofY - 0.2));
  } else {
    ws0 = axF - ({ sport: 0.82, suv: 0.42, van: -0.12, car: 0.55 })[kind];
    ws1 = ws0 - ({ sport: 1.0, suv: 0.64, van: 0.42, car: 0.86 })[kind];
    belt = eye - ({ sport: 0.3, suv: 0.4, van: 0.45, car: 0.34 })[kind];
  }
  eye = Math.min(eye, roofY - (lines ? 0.15 : 0.17));
  // (a measured sill stands, however low the roof: the door must come up to the glass)
  belt = lines?.belt != null ? Math.min(belt, eye - 0.06) : Math.min(belt, eye - 0.24);
  scut = Math.max(scut ?? belt + 0.03, belt);
  const dashTop = Math.min(eye - ({ sport: 0.3, suv: 0.36, van: 0.42, car: 0.33 })[kind], scut + 0.02);
  const gap = ({ sport: 0.7, suv: 0.6, van: 0.55, car: 0.64 })[kind];
  let dashBack = Math.max(ws1 + 0.05, ws0 - ({ sport: 0.62, suv: 0.5, van: 0.4, car: 0.56 })[kind]);
  // the eye about 40 cm behind the top of the windscreen, as in a real car; the dash comes back to meet the wheel
  let eyeX = Math.max(dashBack - gap, ws1 - ({ sport: 0.42, suv: 0.4, van: 0.35, car: 0.45 })[kind]);
  dashBack = Math.max(dashBack, Math.min(ws0 - 0.12, eyeX + gap));
  // the roof's end and the rear seats (none in a van; small ones in a sports car)
  const roofEnd = S && S.rr0 != null ? S.rr0 : kind === 'suv' || kind === 'van' ? axR - 0.25 : kind === 'sport' ? eyeX - 0.75 : axR + 0.15;
  // a short roof (a supercar's): the driver's head under it, the dash brought back to the wheel
  if (eyeX < roofEnd + 0.22) { eyeX = Math.min(roofEnd + 0.22, (roofEnd + ws1) / 2); dashBack = Math.min(ws0 - 0.12, eyeX + gap); }
  const floor = Math.max(0.22, Math.min(0.45, eye - ({ sport: 0.95, suv: 1.1, van: 1.2, car: 1.0 })[kind]));
  const rear = kind !== 'van' && eyeX - roofEnd > 0.8;
  const driver = Math.min(DRIVER, Math.max(0.3, inner * 0.62));
  return { kind, driver, L, W, H, roofY, eye, eyeX, ws0, ws1, belt, scut, dashTop, dashBack, inner, floor, roofEnd, rear, axF, axR, measured: !!lines && !S,
    wheel: { x: eyeX + ({ sport: 0.47, suv: 0.42, van: 0.4, car: 0.45 })[kind], y: eye - ({ sport: 0.36, suv: 0.42, van: 0.5, car: 0.4 })[kind], z: driver, tilt: ({ sport: 0.32, suv: 0.42, van: 0.62, car: 0.38 })[kind], r: kind === 'van' ? 0.2 : 0.18 } };
}

// ---------------------------------------------------------------------------------------- materials
// lit by hand: the sky's light (more by the windows), the sun through the glass, the street lamps
function cabinMat(hex, { rough = 0.8, sheen = 0, double = true, mapNode = null } = {}, Lc) {
  const m = new THREE.MeshBasicNodeMaterial({ side: double ? THREE.DoubleSide : THREE.FrontSide });
  const n = select(frontFacing, normalWorld, normalWorld.negate());
  // (a fine grain, as moulded plastic and cloth have, so a panel isn't one flat colour)
  const q = positionLocal.mul(46), grain = fract(sin(dot(floor(q), vec3(12.9898, 78.233, 37.719))).mul(43758.5453)).mul(0.1).add(0.95);
  const c = new THREE.Color(hex), albedo = (mapNode ? mapNode.mul(vec3(c.r, c.g, c.b)) : vec3(c.r, c.g, c.b)).mul(grain);
  const y = positionLocal.y, open = smoothstep(float(Lc.belt - 0.45), float(Lc.belt + 0.12), y);
  // the sky's light, mostly greyed (it has bounced round the cabin), stronger by the windows than in the footwells
  const sky = mix(U.horizon, U.zenith, n.y.mul(0.5).add(0.5)), grey = dot(sky, vec3(0.3, 0.5, 0.2));
  // (what faces down, the headlining and the visors, sees the cabin floor rather than the sky: in shade)
  const amb = mix(vec3(grey), sky, 0.3).mul(mix(float(0.55), float(1.3), open)).mul(mix(float(1), float(0.5), max(n.y.negate(), 0))).add(vec3(0.02, 0.02, 0.022));
  // the sun comes in through the side glass and the windscreen, not straight down through the roof
  const lam = max(dot(n, U.sunDir), 0), high = smoothstep(0.55, 0.95, U.sunDir.y);
  const sun = vec3(U.sunCol).mul(lam).mul(open).mul(mix(float(1), float(0.25), high)).mul(1.25);
  const spec = sheen ? vec3(U.sunCol).mul(max(dot(n, U.sunDir), 0).pow(24)).mul(sheen).mul(open) : vec3(0);
  m.colorNode = albedo.mul(amb.add(sun)).add(spec).add(lightPool(positionWorld).mul(albedo).mul(0.45));
  void rough;
  return m;
}
function mirrorMat() {
  const m = new THREE.MeshBasicNodeMaterial();
  const v = uv().y, road = vec3(0.075, 0.078, 0.085).mul(mix(float(1), float(0.25), U.night));
  const sky = mix(vec3(U.horizon), vec3(U.zenith), smoothstep(0.62, 1.0, v));
  m.colorNode = mix(road, sky, smoothstep(0.38, 0.55, v)).mul(0.72);
  return m;
}
function glowMat(tex) {
  const m = new THREE.MeshBasicNodeMaterial({ side: THREE.DoubleSide });
  m.colorNode = texture(tex, uv()).rgb.mul(mix(float(0.75), float(1.15), U.night));
  return m;
}
// ---------------------------------------------------------------------------------------- geometry helpers
const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _e = new THREE.Euler(), _p = new THREE.Vector3(), _s = new THREE.Vector3(1, 1, 1);
const _a = new THREE.Vector3(), _b = new THREE.Vector3(), _c = new THREE.Vector3(), _d = new THREE.Vector3(), _u = new THREE.Vector3(), _w = new THREE.Vector3();
function place(g, x, y, z, rx = 0, ry = 0, rz = 0) { _e.set(rx, ry, rz, 'YXZ'); _q.setFromEuler(_e); _m.compose(_p.set(x, y, z), _q, _s); return g.applyMatrix4(_m); }
const rbox = (w, h, d, r = 0.02) => new RoundedBoxGeometry(w, h, d, 2, Math.min(r, w / 2 - 1e-3, h / 2 - 1e-3, d / 2 - 1e-3));
const box = (w, h, d) => new THREE.BoxGeometry(w, h, d);
// a strip (pillar) from a to b, width w across, depth d
function strip(a, b, w, d) {
  const dir = new THREE.Vector3().subVectors(b, a), len = dir.length(), g = box(w, len, d);
  _q.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.normalize());
  _m.compose(new THREE.Vector3().addVectors(a, b).multiplyScalar(0.5), _q, _s);
  return g.applyMatrix4(_m);
}
// (all made unindexed first: the rounded boxes come without an index, the plain shapes with one, and they won't mix)
function merged(list) {
  const flat = list.map(x => x.index ? x.toNonIndexed() : x), g = mergeGeometries(flat, false);
  list.forEach(x => x.dispose()); flat.forEach(x => x.dispose());
  return g;
}

// palettes: [dash and trim, seats, accent (metal), carpet]
const PALETTES = [[0x3a3c40, 0x44464a, 0x9a9da2, 0x2a2b2e], [0x34363a, 0x7a4a2a, 0xa5a8ad, 0x2b2824], [0x4a4c50, 0x55575c, 0x8f9297, 0x313235], [0x2e2f32, 0x36373a, 0xc22a22, 0x262628]];

export class Cockpit {
  constructor(G) {
    this.G = G; this.scene = G.scene; this.cache = new Map(); this.layouts = new Map(); this.cur = null; this.seen = false; this.frame = 0;
    // the instruments and the centre screen, drawn on canvases
    this.clusterC = Object.assign(document.createElement('canvas'), { width: 512, height: 192 });
    this.screenC = Object.assign(document.createElement('canvas'), { width: 256, height: 144 });
    this.clusterT = new THREE.CanvasTexture(this.clusterC); this.clusterT.colorSpace = THREE.SRGBColorSpace;
    this.screenT = new THREE.CanvasTexture(this.screenC); this.screenT.colorSpace = THREE.SRGBColorSpace;
    this.wipe = uniform(1);
  }
  // the cabin's layout for a model: an imported car's measured from its body once it has loaded (cached)
  layout(model, def) {
    let L = this.layouts.get(model); if (L) return L;
    const geo = this.G.vehicleRenderer?.meshes?.[model]?.geometry, lines = CAR_SPECS[model] ? null : bodyLines(geo, def);
    L = cabinLayout(model, def, lines);
    if (CAR_SPECS[model] || geo) this.layouts.set(model, L);
    return L;
  }
  build(model, def) {
    const Lc = this.layout(model, def), pal = PALETTES[[...model].reduce((a, ch) => a + ch.charCodeAt(0), 0) % PALETTES.length];
    const grp = new THREE.Group(); grp.matrixAutoUpdate = false;
    const M = { trim: cabinMat(pal[0], { sheen: 0.15 }, Lc), seat: cabinMat(pal[1], { sheen: 0.25 }, Lc), metal: cabinMat(pal[2], { sheen: 1.2 }, Lc), carpet: cabinMat(pal[3], {}, Lc),
      roof: cabinMat(0x7d7a75, {}, Lc), dark: cabinMat(0x050506, { sheen: 0.6 }, Lc), top: cabinMat(new THREE.Color(pal[0]).multiplyScalar(0.55).getHex(), { sheen: 0.08 }, Lc) };
    const { eye, eyeX, ws0, ws1, belt, scut, dashTop, dashBack, inner, floor, roofY, roofEnd, rear, wheel, driver: DZ } = Lc;
    const T = { trim: [], seat: [], metal: [], carpet: [], roof: [], dark: [], top: [] };
    // dashboard: its top rising from the driver's end to the foot of the windscreen (it has to meet the glass: from
    // inside, the body shell isn't there), the face below it down to the footwells, the hood over the dials
    T.top.push(strip(new THREE.Vector3(dashBack, dashTop - 0.045, 0), new THREE.Vector3(ws0 + 0.06, scut - 0.03, 0), 0.09, inner * 2));
    T.trim.push(place(rbox(0.16, dashTop - floor - 0.12, inner * 2 - 0.02, 0.04), dashBack + 0.07, (dashTop + floor + 0.12) / 2 - 0.06, 0, 0, 0, 0.18));
    T.top.push(place(rbox(0.17, 0.05, 0.44, 0.025), dashBack - 0.03, dashTop + 0.075, DZ));                   // binnacle hood
    T.dark.push(place(box(0.03, 0.14, 0.36), dashBack - 0.015, dashTop, DZ));                           // behind the dials
    // centre stack and console down between the seats, the gear lever and the handbrake
    T.trim.push(place(rbox(0.16, dashTop - floor - 0.1, 0.26, 0.03), dashBack + 0.05, (dashTop + floor) / 2 - 0.05, 0, 0, 0, 0.12));
    // (heights from the seat: a low sports car's console and lever are low with it)
    const seatY = eye - (Lc.kind === 'sport' ? 0.78 : Lc.kind === 'suv' ? 0.8 : 0.79), seatX = eyeX + 0.06;
    T.trim.push(place(rbox(Math.max(0.4, dashBack - eyeX + 0.1), Math.max(0.12, seatY + 0.14 - floor), 0.24, 0.04), (dashBack + eyeX) / 2 - 0.1, (seatY + 0.14 + floor) / 2, 0));
    T.metal.push(place(new THREE.CylinderGeometry(0.008, 0.01, 0.14, 8), dashBack - 0.3, seatY + 0.23, 0, 0, 0, -0.25));
    T.dark.push(place(new THREE.SphereGeometry(0.03, 12, 8), dashBack - 0.33, seatY + 0.3, 0));
    // air vents (two at the centre, one at each end)
    for (const z of [-0.065, 0.065]) T.dark.push(place(box(0.02, 0.045, 0.11), dashBack - 0.04, dashTop - 0.155, z));
    for (const z of [inner - 0.12, -inner + 0.12]) T.dark.push(place(box(0.02, 0.06, 0.12), dashBack - 0.02, dashTop - 0.06, z));
    // the screens: instruments in the binnacle, the centre screen above the vents
    const cluster = new THREE.Mesh(new THREE.PlaneGeometry(0.34, 0.1275), glowMat(this.clusterT));
    // (facing back at the driver, tipped up towards the eyes)
    _e.set(-0.4, -Math.PI / 2, 0, 'YXZ'); cluster.quaternion.setFromEuler(_e); cluster.position.set(dashBack - 0.035, dashTop - 0.005, DZ);
    const screen = new THREE.Mesh(new THREE.PlaneGeometry(0.2, 0.1125), glowMat(this.screenT));
    _e.set(-0.25, -Math.PI / 2, 0, 'YXZ'); screen.quaternion.setFromEuler(_e); screen.position.set(dashBack - 0.04, dashTop - 0.06, 0);
    // floor and seats (front pair; a rear bench where there's a back seat)
    T.carpet.push(place(box(ws0 - (rear ? roofEnd : eyeX - 0.6), 0.04, inner * 2), (ws0 + (rear ? roofEnd : eyeX - 0.6)) / 2, floor, 0));
    for (const z of [DZ, -DZ]) {
      T.seat.push(place(rbox(0.5, 0.12, 0.48, 0.05), seatX + 0.1, seatY, z));
      T.seat.push(place(rbox(0.12, 0.62, 0.48, 0.05), seatX - 0.16, seatY + 0.33, z, 0, 0, Lc.kind === 'sport' ? 0.32 : 0.22));
      T.seat.push(place(rbox(0.1, 0.17, 0.26, 0.04), seatX - 0.3, seatY + 0.72, z, 0, 0, 0.18));
      if (Lc.kind === 'sport') for (const s of [-1, 1]) T.seat.push(place(rbox(0.42, 0.1, 0.06, 0.03), seatX + 0.04, seatY + 0.1, z + s * 0.24, 0, 0, 0.25));
    }
    if (rear) {
      const rx = Math.max(roofEnd + 0.35, eyeX - 0.9);
      T.seat.push(place(rbox(0.46, 0.12, inner * 2 - 0.1, 0.05), rx + 0.1, seatY - 0.02, 0));
      T.seat.push(place(rbox(0.12, 0.55, inner * 2 - 0.1, 0.05), rx - 0.16, seatY + 0.3, 0, 0, 0, 0.25));
    }
    // door cards (front doors from the dash to behind the seat, the rear doors behind), armrests, handles
    const doorEnd = eyeX - 0.55;
    for (const s of [1, -1]) {
      const z = s * (inner + 0.02);
      T.trim.push(place(rbox(dashBack - doorEnd + 0.2, belt - floor, 0.06, 0.03), (dashBack + 0.2 + doorEnd) / 2, (belt + floor) / 2, z));
      T.trim.push(place(rbox(0.42, 0.05, 0.1, 0.02), eyeX + 0.16, seatY + 0.2, z - s * 0.05));
      T.metal.push(place(box(0.1, 0.025, 0.012), eyeX + 0.42, belt - 0.12, z - s * 0.035));
      if (rear) T.trim.push(place(rbox(doorEnd - roofEnd, belt - floor, 0.06, 0.03), (doorEnd + roofEnd) / 2, (belt + floor) / 2, z));
      // A pillar (the windscreen's edge up to the roof), B pillar behind the front door, C pillar at the roof's end
      T.trim.push(strip(new THREE.Vector3(ws0 - 0.02, Math.max(belt, scut) - 0.02, s * (inner - 0.02)), new THREE.Vector3(ws1 + 0.02, roofY - 0.04, s * (inner - 0.05)), 0.07, 0.11));
      T.trim.push(strip(new THREE.Vector3(doorEnd, belt - 0.05, s * inner), new THREE.Vector3(doorEnd - 0.03, roofY - 0.04, s * (inner - 0.08)), 0.1, 0.09));
      T.trim.push(strip(new THREE.Vector3(roofEnd + 0.3, belt - 0.05, s * inner), new THREE.Vector3(roofEnd + 0.05, roofY - 0.04, s * (inner - 0.1)), 0.14, 0.12));
      // the strip above the side windows, and a sun visor
      T.roof.push(strip(new THREE.Vector3(ws1, roofY - 0.06, s * (inner - 0.1)), new THREE.Vector3(roofEnd + 0.05, roofY - 0.06, s * (inner - 0.08)), 0.06, 0.05));
      T.roof.push(place(rbox(0.2, 0.018, 0.36, 0.008), ws1 - 0.13, roofY - 0.035, s * 0.36, 0, 0, -0.08));
    }
    // headlining from the windscreen's top to the roof's end, the rear-view mirror on its stalk
    T.roof.push(place(box(ws1 - roofEnd + 0.04, 0.03, inner * 2 - 0.12), (ws1 + roofEnd) / 2, roofY - 0.02, 0));
    // (stuck to the glass just below its top, hanging in the middle of the screen)
    const tanA = (roofY - scut) / Math.max(0.05, ws0 - ws1), mx = ws1 + 0.06, my = roofY - 0.06 * tanA - 0.075;
    T.dark.push(place(rbox(0.04, 0.06, 0.22, 0.015), mx, my, 0.02));
    T.trim.push(place(box(0.02, 0.06, 0.02), mx + 0.01, my + 0.045, 0.02));
    // its glass, turned to the driver's eye: the sky and the road behind, dimmed (no second render on a phone)
    const mirror = new THREE.Mesh(new THREE.PlaneGeometry(0.2, 0.048), mirrorMat());
    mirror.position.set(mx - 0.023, my, 0.02);
    mirror.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), new THREE.Vector3(eyeX - mirror.position.x, eye - mirror.position.y, DZ - 0.02).normalize());
    mirror.frustumCulled = false; grp.add(mirror);
    for (const [k, list] of Object.entries(T)) if (list.length) { const ms = new THREE.Mesh(merged(list), M[k]); ms.frustumCulled = false; grp.add(ms); }
    grp.add(cluster, screen);
    // the steering wheel on its column: rim, three spokes, the boss; the hands on the rim
    const piv = new THREE.Group(); piv.position.set(wheel.x, wheel.y, wheel.z);
    _e.set(0, 0, -wheel.tilt, 'YXZ'); piv.quaternion.setFromEuler(_e);       // (the top of the rim leans towards the dash)
    const turn = new THREE.Group(); piv.add(turn);
    const wg = [new THREE.TorusGeometry(wheel.r, 0.017, 10, 40).rotateY(Math.PI / 2)];
    for (const a of [Math.PI / 2, -Math.PI / 2, Math.PI]) wg.push(place(box(0.012, wheel.r - 0.03, 0.035), 0, Math.cos(a) * (wheel.r / 2 + 0.01), Math.sin(a) * (wheel.r / 2 + 0.01), a, 0, 0));
    wg.push(place(new THREE.CylinderGeometry(0.055, 0.06, 0.06, 16), 0.02, 0, 0, 0, 0, Math.PI / 2));
    const wm = new THREE.Mesh(merged(wg), M.dark); wm.frustumCulled = false; turn.add(wm);
    const col = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.045, 0.32, 10).rotateZ(Math.PI / 2).translate(0.17, 0, 0), M.trim); col.frustumCulled = false; piv.add(col);
    // hands (skin and sleeve take your character's colours: player.js)
    const skin = cabinMat(0xb48265, {}, Lc), cloth = cabinMat(0x314958, {}, Lc);
    const hands = [];
    for (const s of [1, -1]) {
      const hg = [];
      hg.push(place(rbox(0.07, 0.09, 0.035, 0.015), -0.015, 0, 0));                                     // the palm round the rim
      for (let k = 0; k < 4; k++) hg.push(place(new THREE.CapsuleGeometry(0.0095, 0.05, 3, 6), 0.022, 0.03 - k * 0.019, 0.004, 0, 0, Math.PI / 2 - 0.4));
      hg.push(place(new THREE.CapsuleGeometry(0.011, 0.04, 3, 6), 0.01, 0.045, -s * 0.01, 0.6 * s, 0, 0.3));
      const h = new THREE.Mesh(merged(hg), skin); h.frustumCulled = false;
      h.position.set(0, 0, s * wheel.r); h.rotation.x = s * 0.25; turn.add(h); hands.push(h);
    }
    // forearms: from each hand back to its shoulder, set every frame (they don't turn with the wheel)
    const arms = [0, 1].map(() => { const a = new THREE.Mesh(new THREE.CylinderGeometry(0.038, 0.048, 1, 10), cloth); a.frustumCulled = false; grp.add(a); return a; });
    grp.add(piv);
    // the windscreen's glass and the two wiper blades (parked low on the glass; they sweep in the rain)
    const gw = inner * 2 - 0.1, gl = Math.hypot(ws0 - ws1, roofY - scut);
    const glass = new THREE.Mesh(new THREE.PlaneGeometry(gl, gw), glassMatReal(this.wipe));
    { // the plane's width up the glass, its height across the car, its face out through the windscreen
      const al = Math.atan2(roofY - scut, ws0 - ws1), up = new THREE.Vector3(-Math.cos(al), Math.sin(al), 0), out = new THREE.Vector3(Math.sin(al), Math.cos(al), 0);
      glass.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(up, new THREE.Vector3(0, 0, 1), out));
      glass.position.set((ws0 + ws1) / 2, (roofY - 0.04 + scut) / 2, 0).addScaledVector(out, -0.03);
    }
    glass.renderOrder = 5; glass.frustumCulled = false; grp.add(glass);
    const wipers = [-0.32, 0.12].map(z => {
      const p = new THREE.Group(); p.position.set(ws0 - 0.05, scut + 0.02, z);
      const ang = Math.atan2(roofY - scut, ws0 - ws1), b = new THREE.Mesh(new THREE.BoxGeometry(0.012, 0.012, 0.52).translate(0, 0, 0.26), M.dark);
      b.frustumCulled = false; p.add(b); p.userData.ang = ang; grp.add(p); return p;
    });
    this.scene.add(grp);
    return { grp, Lc, piv, turn, hands, arms, skin, cloth, wipers, mats: M };
  }
  // called by VehicleRenderer for your car while you're in the driver's seat, with its sprung body matrix
  place(v, bodyM, steer) {
    const def = v.def; if (!def || def.wheels === 2 || def.glb) return;
    let c = this.cache.get(v.model);
    // (an imported car measured once its body has loaded: a cabin built before that is built again to fit)
    if (c && !c.final && this.layouts.has(v.model)) { this.scene.remove(c.grp); c.grp.traverse(o => o.geometry?.dispose()); c = null; }
    if (!c) {
      c = this.build(v.model, def); c.final = this.layouts.has(v.model); this.cache.set(v.model, c); this.frame = 29;
      // the model's own insides cleared from the driver's seat (vehicles.js packMaterial), in this cabin's box
      const ud = this.G.vehicleRenderer?.meshes?.[v.model]?.material?.userData, L = c.Lc;
      if (ud?.cabA) { ud.cabA.value.set(Math.min(L.roofEnd, L.eyeX - 0.9) - 0.3, L.floor - 0.2, L.roofY + 0.01, L.inner + 0.03); ud.cabB.value.set(L.ws0, L.ws1, L.scut, Math.max(L.roofY, L.scut + 0.1)); }
    }
    if (this.cur && this.cur !== c) this.cur.grp.visible = false;
    this.cur = c; this.seen = true; c.grp.visible = true;
    c.grp.matrix.copy(bodyM); c.grp.matrixWorldNeedsUpdate = true;
    c.turn.rotation.x = (steer || 0) * STEER_RATIO;   // (+ steer turns right: the rim clockwise from the seat)
    if (v.handSkin != null && c.skinHex !== v.handSkin) { c.skinHex = v.handSkin; this.recolour(c.skin, v.handSkin, c.Lc); }
    if (v.handCloth != null && c.clothHex !== v.handCloth) { c.clothHex = v.handCloth; this.recolour(c.cloth, v.handCloth, c.Lc); }
    // forearms: shoulder (in front of the seat back, below the eye) to the hand on the rim
    const Lc = c.Lc; c.grp.updateMatrixWorld(true);
    const inv = _m.copy(c.grp.matrix).invert();
    for (let k = 0; k < 2; k++) {
      const s = k ? -1 : 1, hand = c.hands[k], hp = new THREE.Vector3(); hand.getWorldPosition(hp); hp.applyMatrix4(inv);
      const sh = new THREE.Vector3(Lc.eyeX - 0.06, Lc.eye - 0.3, Lc.driver + s * 0.2), dir = new THREE.Vector3().subVectors(hp, sh), len = dir.length();
      const a = c.arms[k]; a.position.copy(sh).addScaledVector(dir, 0.5); a.scale.set(1, Math.max(0.05, len - 0.03), 1);
      a.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.normalize());
    }
    // wipers: in the rain they sweep (about forty a minute, quicker in a downpour); dry, they rest
    const rain = U.rain.value, now = performance.now() / 1000, dt = Math.min(0.1, now - (this.t0 || now)); this.t0 = now;
    c.wPhase = (c.wPhase || 0) + (rain > 0.12 || (c.wPhase % 1) > 0.02 ? (0.6 + rain * 0.6) * dt : 0);
    const sweep = rain > 0.12 || (c.wPhase % 1) > 0.02 ? Math.sin(Math.min(1, (c.wPhase % 1) * 2) * Math.PI) : 0;
    // (each blade lies along the foot of the glass, swinging up it about its pivot)
    for (const w of c.wipers) w.rotation.set(-sweep * 1.45, 0, Math.PI / 2 - w.userData.ang, 'ZYX');
    this.wipe.value = (c.wPhase % 1);
    // the instruments (fifteen times a second) and the centre screen (twice)
    this.frame++;
    if (this.frame % 4 === 2) this.drawCluster(v);
    if (this.frame % 30 === 0) this.drawScreen(v);
  }
  // the camera fixed to the car's sprung body at the driver's eye (player.js driverCam sets v.seat): the view rolls and
  // pitches with the body, held part way back to the road's own lean (`lock`: the eyes keep the horizon steadier
  // than the car does), and any shake player.js added (a crash) carried over
  seatCamera(v, Gm, Bm) {
    const s = v.seat, cam = this.G.camera;
    const ox = cam.position.x - s.px, oy = cam.position.y - s.py, oz = cam.position.z - s.pz;
    const eye = _a.set(s.x, s.y, s.z).applyMatrix4(Bm).add(_b.set(ox, oy, oz));
    const cy = Math.cos(s.yaw), sy = Math.sin(s.yaw), dl = _b.set(cy * s.ahead, -s.dip, sy * s.ahead);
    const dB = _c.copy(dl).transformDirection(Bm).multiplyScalar(dl.length()), dG = _d.copy(dl).transformDirection(Gm).multiplyScalar(dl.length());
    const upB = _u.set(Bm.elements[4], Bm.elements[5], Bm.elements[6]), upG = _w.set(Gm.elements[4], Gm.elements[5], Gm.elements[6]);
    cam.position.copy(eye);
    cam.up.copy(upB.lerp(upG, s.lock).normalize());
    cam.lookAt(dB.lerp(dG, s.lock).add(eye));
    this.upSet = true; this.seatSeen = true;
  }
  recolour(mat, hex, Lc) { const n = cabinMat(hex, {}, Lc); mat.colorNode = n.colorNode; mat.needsUpdate = true; }
  finish() {
    if (!this.seen && this.cur) this.cur.grp.visible = false; this.seen = false;
    // out of the seat: the camera's up back to the world's for every other view
    if (!this.seatSeen && this.upSet) { this.G.camera.up.set(0, 1, 0); this.upSet = false; }
    this.seatSeen = false;
  }
  // speedometer and rev counter either side, the gear, speed and fuel between, warning lights
  drawCluster(v) {
    const C = this.clusterC, g = C.getContext('2d'), W = C.width, H = C.height, ph = v.ph || {};
    const mph = Math.abs(v.sp || 0) * 2.237, top = (v.def?.max && v.def.set === 'sportcars') || /sports|coupe/.test(v.def?.like || '') ? 200 : 160, red = 7000, rpm = ph.rpm || 800;
    g.fillStyle = '#05070a'; g.fillRect(0, 0, W, H);
    const dial = (cx, val, max, label, step, redFrom) => {
      const R = 78, a0 = Math.PI * 0.75, a1 = Math.PI * 2.25;
      g.lineWidth = 3; g.strokeStyle = '#2a3440'; g.beginPath(); g.arc(cx, 96, R, a0, a1); g.stroke();
      if (redFrom) { g.strokeStyle = '#c0281c'; g.lineWidth = 5; g.beginPath(); g.arc(cx, 96, R - 2, a0 + (a1 - a0) * redFrom / max, a1); g.stroke(); }
      g.fillStyle = '#dfe8f0'; g.font = '600 13px system-ui'; g.textAlign = 'center'; g.textBaseline = 'middle';
      for (let k = 0; k <= max; k += step) { const a = a0 + (a1 - a0) * k / max; g.strokeStyle = '#dfe8f0'; g.lineWidth = 2; g.beginPath(); g.moveTo(cx + Math.cos(a) * (R - 3), 96 + Math.sin(a) * (R - 3)); g.lineTo(cx + Math.cos(a) * (R - 12), 96 + Math.sin(a) * (R - 12)); g.stroke(); g.fillText(String(label(k)), cx + Math.cos(a) * (R - 24), 96 + Math.sin(a) * (R - 24)); }
      const a = a0 + (a1 - a0) * Math.min(1.02, val / max);
      g.strokeStyle = '#ff5a1e'; g.lineWidth = 4; g.beginPath(); g.moveTo(cx, 96); g.lineTo(cx + Math.cos(a) * (R - 8), 96 + Math.sin(a) * (R - 8)); g.stroke();
      g.fillStyle = '#1a222c'; g.beginPath(); g.arc(cx, 96, 9, 0, 7); g.fill();
    };
    dial(96, mph, top, k => k, top > 160 ? 20 : 20, 0);
    dial(W - 96, rpm / 1000, 8, k => k, 1, red / 1000);
    g.fillStyle = '#ffffff'; g.font = '800 40px system-ui'; g.textAlign = 'center';
    g.fillText(String(Math.round(mph)), W / 2, 80); g.font = '600 13px system-ui'; g.fillStyle = '#8fa3b5'; g.fillText('MPH', W / 2, 106);
    g.font = '800 22px system-ui'; g.fillStyle = '#35e0ff'; g.fillText(ph.gear < 0 ? 'R' : Math.abs(v.sp || 0) < 0.3 ? 'N' : String(ph.gear || 1), W / 2, 136);
    // fuel
    const fuel = v.fuel != null ? Math.max(0, Math.min(1, v.fuel)) : 0.7;
    g.strokeStyle = '#2a3440'; g.lineWidth = 6; g.beginPath(); g.moveTo(W / 2 - 40, 168); g.lineTo(W / 2 + 40, 168); g.stroke();
    g.strokeStyle = fuel < 0.15 ? '#ff9a1e' : '#dfe8f0'; g.beginPath(); g.moveTo(W / 2 - 40, 168); g.lineTo(W / 2 - 40 + 80 * fuel, 168); g.stroke();
    // indicators, lights, handbrake
    const blink = (performance.now() / 666) % 1 < 0.5;
    const arrow = (x, d, on) => { g.fillStyle = on ? '#2fe36a' : '#16301e'; g.beginPath(); g.moveTo(x, 22); g.lineTo(x - d * 14, 30); g.lineTo(x, 38); g.fill(); };
    arrow(W / 2 - 40, 1, blink && (v.ind === 1 || v.hazard)); arrow(W / 2 + 40, -1, blink && (v.ind === 2 || v.hazard));
    if (v.lights) { g.fillStyle = v.fullBeam ? '#3a7bff' : '#2fe36a'; g.font = '800 15px system-ui'; g.fillText(v.fullBeam ? '≡D' : '≡D', W / 2, 30); }
    if (ph.hb) { g.fillStyle = '#ff3b2f'; g.font = '800 15px system-ui'; g.fillText('(P)', W / 2 + 74, 30); }
    this.clusterT.needsUpdate = true;
  }
  // the centre screen: the time, the radio, the next turn on the sat nav
  drawScreen(v) {
    const C = this.screenC, g = C.getContext('2d'), W = C.width, H = C.height, G = this.G;
    g.fillStyle = '#0b1118'; g.fillRect(0, 0, W, H);
    const hrs = G?.world?.hours?.() ?? 12, t = String(Math.floor(hrs)).padStart(2, '0') + ':' + String(Math.floor((hrs % 1) * 60)).padStart(2, '0');
    g.fillStyle = '#ffffff'; g.font = '800 30px system-ui'; g.textAlign = 'left'; g.textBaseline = 'top'; g.fillText(t, 12, 10);
    const station = G?.radio?.current && G.radio.current !== 'off' ? G.radio.button?.textContent : '♫ Radio off';
    g.font = '600 14px system-ui'; g.fillStyle = '#8fd0ff'; g.fillText(station || '♫ Radio', 12, 50);
    const nav = G?.hud?.nav, ins = nav?.pin ? (nav.instruction?.() || nav.pin.name) : G?.roadName?.(v.x, v.z) || '';
    g.fillStyle = '#ffd23a'; g.font = '700 15px system-ui';
    const words = String(ins).split(' '); let line = '', y = 78;
    for (const w of words) { if (g.measureText(line + w).width > W - 24) { g.fillText(line, 12, y); y += 19; line = ''; if (y > H - 20) break; } line += w + ' '; }
    if (y <= H - 20) g.fillText(line, 12, y);
    this.screenT.needsUpdate = true;
  }
}

// the windscreen from inside: almost clear with a faint sky sheen, and rain: drops that bead up between the wipers'
// sweeps (each at its own moment) and are all cleared as the blade passes
function glassMatReal(wipe) {
  const m = new THREE.MeshBasicNodeMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide });
  const p = uv(), q = p.mul(vec2(34, 70)), cell = floor(q), f = fract(q).sub(0.5);
  const h = fract(sin(cell.x.mul(12.9898).add(cell.y.mul(78.233))).mul(43758.5453));
  const r = h.mul(0.3).add(0.1), drop = smoothstep(r, r.mul(0.5), length(f)).mul(step(0.6, h));
  // drops bead up after each sweep (each its own moment), and all go as the blade passes
  const rain = U.rain.mul(step(h.mul(0.9), wipe));
  const a = drop.mul(rain).mul(0.55).add(0.035);
  m.colorNode = vec4(mix(vec3(U.horizon).mul(0.85), vec3(0.85, 0.9, 0.95), drop.mul(rain)), a);
  return m;
}
