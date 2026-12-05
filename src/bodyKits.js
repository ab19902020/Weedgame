// Body kits and spoilers fitted to each car's own body (v0.89).
//
// Until v0.88 a spoiler's place was a guess from the car's overall length and height (and its "profile"), so on half
// the cars it floated above the boot or sank into it, and there were no body kits at all. Now every model is
// measured from its own mesh (the same geometry the game draws: +x forward, y up, z across, metres, origin at the
// body's centre on the ground) when it loads: the bumpers' ends, the roofline and boot-deck profile along the rear,
// the deck's width, the sills' height and width between the wheel arches, the lower lip at each end and the body's
// width. Each kit part is built from those numbers, so a wing stands on the actual boot lid (or the tailgate's top on
// a hatch or SUV), skirts run along the actual sills between the actual arches, and so on, car by car.
import * as THREE from 'three/webgpu';

// spoilers (carCustom.SPOILER_STYLES ids) and body kits (KIT_STYLES)
export const KIT_STYLES = [
  { id: 0, name: 'Stock Body',     cost: 0,    desc: 'Factory bumpers and sills' },
  { id: 1, name: 'Street Lip Kit', cost: 650,  desc: 'Front lip and side skirts' },
  { id: 2, name: 'Sport Kit',      cost: 1400, desc: 'Front splitter, side skirts and a finned rear diffuser' },
  { id: 3, name: 'GT Widebody',    cost: 3200, desc: 'Bolt-on arch flares, canards, splitter, skirts and diffuser' },
  { id: 4, name: 'Rally Kit',      cost: 1100, desc: 'Mud flaps, sump guard and a roof light pod' },
  { id: 5, name: 'Signature Kit',  cost: 2600, desc: 'A kit designed for this car alone' },
];

// (v1.2.6) every car's own signature kit: a family of parts that suits the car (track aero for the supercars, a
// riveted time-attack widebody for the hot hatches, overland armour for the 4x4s...), and within it the car's own
// proportions, number of canards and fins, lip depth and flare width, from a seed of its name
const FAMILY = {
  lambo: 'super', f40: 'super', audir8: 'super', porsche911: 'super', jaguargt2: 'super', maseratigt: 'super', sport2: 'super', sports: 'super', bentley: 'super', hyperw16: 'super', lux_tourer: 'super', orange_super: 'super', lux_saloon: 'super',
  bmwm3: 'euro', volvos60: 'euro', sedan: 'euro', saloon: 'euro', coupe: 'euro', coupe2: 'euro', audittrs: 'euro', mercedeseqc: 'euro', police: 'euro',
  hothatch: 'jdm', hatch: 'jdm', hatch2: 'jdm', compact: 'jdm',
  suv: 'offroad', suv2: 'offroad', rangerover: 'offroad', gclass: 'offroad', renegade: 'offroad', bmwx3: 'offroad', offroad: 'offroad', pickup: 'offroad',
  van: 'van', minivan: 'van', vwt1: 'van', wagon: 'van', estate: 'van', ambulance: 'van', cashtruck: 'van',
};
const FAMILY_NAMES = {
  super: ['Track Attack Aero', 'Le Mans Aero', 'Corsa Aero', 'Hypercar Aero'],
  euro: ['DTM Evo Aero', 'Autobahn Aero', 'Competition Aero', 'Touring Car Aero'],
  jdm: ['Time Attack Widebody', 'Touge Riveted Widebody', 'Hill Climb Widebody'],
  offroad: ['Overland Armour', 'Expedition Pack', 'Trail Armour'],
  van: ['Street Van Aero', 'Slammed Van Aero', 'Show Van Aero'],
};
const seedOf = str => { let h = 2166136261; for (const ch of String(str)) h = Math.imul(h ^ ch.charCodeAt(0), 16777619); return h >>> 0; };
export function signatureKit(model) {
  const family = FAMILY[model] || 'euro', names = FAMILY_NAMES[family], h = seedOf(model);
  return { family, name: names[h % names.length], seed: h };
}
// a kit's name on a given car (the signature kit is named for the car's own design)
export const kitName = (id, model) => id === 5 ? `Signature: ${signatureKit(model).name}` : (KIT_STYLES[id]?.name || 'Stock Body');

const q = (arr, f) => { if (!arr.length) return null; const s = Float64Array.from(arr).sort(); return s[Math.min(s.length - 1, Math.max(0, Math.floor(f * s.length)))]; };

// Measure a car body mesh. `pos`: Float32Array of xyz; `def`: MODELS entry (L, W, H, wb, wr, wx).
export function measureKit(pos, def, index = null) {
  const n = pos.length / 3;
  let xMin = 1e9, xMax = -1e9;
  for (let i = 0; i < n; i++) { const x = pos[i * 3]; if (x < xMin) xMin = x; if (x > xMax) xMax = x; }
  const L = xMax - xMin || def.L, W = def.W || 1.8, wb = def.wb || L * 0.6, wx = def.wx || 0, wr = def.wr || 0.32;
  // the top of the body along its length, in 4 cm bins, over the middle of the car (no mirrors, no wheels)
  const BIN = 0.04, nb = Math.ceil(L / BIN) + 1, top = new Float32Array(nb).fill(-1), topW = new Float32Array(nb);
  const bodyZ = [], lowZ = [];
  for (let i = 0; i < n; i++) {
    const x = pos[i * 3], y = pos[i * 3 + 1], z = Math.abs(pos[i * 3 + 2]);
    const b = Math.min(nb - 1, Math.floor((x - xMin) / BIN));
    if (z < W * 0.3 && y > top[b]) top[b] = y;
    if (y > 0.3 && y < (def.H || 1.4) * 0.6) bodyZ.push(z);
  }
  for (let b = 1; b < nb; b++) if (top[b] < 0) top[b] = top[b - 1];
  for (let b = nb - 2; b >= 0; b--) if (top[b] < 0) top[b] = top[b + 1];
  const topAt = x => top[Math.max(0, Math.min(nb - 1, Math.floor((x - xMin) / BIN)))];
  const half = Math.min(W * 0.5, q(bodyZ, 0.97) ?? W * 0.48);
  // the deck: where a spoiler mounts, a little in from the tail, on the top surface there
  const deckX = xMin + Math.max(0.12, L * 0.055);
  const deckY = topAt(deckX);
  // is the tail a boot (a step down from the roof) or a hatch/tailgate (the roof runs to the back)?
  const roofY = q(Array.from(top), 0.97);
  const hatch = deckY > roofY * 0.8;   // (the tail is at least 80% of the roof height: a tailgate, not a boot)
  // the deck's width: the body's width at the deck's height near the tail
  const deckZ = [];
  for (let i = 0; i < n; i++) {
    const x = pos[i * 3], y = pos[i * 3 + 1];
    if (x < deckX + 0.25 && x > xMin && y > deckY - 0.12 && y < deckY + 0.02) deckZ.push(Math.abs(pos[i * 3 + 2]));
  }
  const deckHalf = Math.min(half * 0.96, q(deckZ, 0.95) ?? half * 0.85);
  // the sills: the body's bottom edge along its side, between the arches
  const fA = wb / 2 + wx, rA = -wb / 2 + wx, archR = wr * 1.18;
  const sillY = [], sillZ = [];
  for (let i = 0; i < n; i++) {
    const x = pos[i * 3], y = pos[i * 3 + 1], z = Math.abs(pos[i * 3 + 2]);
    if (x < fA - archR && x > rA + archR && z > half * 0.7) { sillY.push(y); if (y < 0.5) lowZ.push(z); }
  }
  const sill = Math.max(0.08, q(sillY, 0.03) ?? wr * 0.55), sillHalf = Math.min(half, q(lowZ, 0.9) ?? half * 0.96);
  // the lower lip at each end
  const lowAt = (sgn) => {
    const ys = [], zs = [];
    for (let i = 0; i < n; i++) {
      const x = pos[i * 3] * sgn, y = pos[i * 3 + 1];
      if (x > (sgn > 0 ? xMax : -xMin) - 0.25) { ys.push(y); if (y < 0.45) zs.push(Math.abs(pos[i * 3 + 2])); }
    }
    return { y: Math.max(0.07, q(ys, 0.02) ?? 0.2), half: Math.min(half, q(zs, 0.92) ?? half * 0.9) };
  };
  const front = lowAt(1), rear = lowAt(-1);
  const plates = { f: plateFace(pos, 1, sill, def, index), r: plateFace(pos, -1, sill, def, index) };
  return { xMin, xMax, L, half, deckX, deckY, deckHalf, hatch, roofY, sill, sillHalf, fA, rA, archR, wr, front, rear, plates, topAt: null, top: Array.from(top), bin: BIN };
}

// (v0.99) where a number plate goes on this body's front (sgn 1) or back (-1): the car's own face across the middle
// half-metre (a plate's width) measured in 2 cm bands of height, the outermost point of each; the plate goes at the
// height where that face is flattest and furthest out, near where a UK plate sits (the bumper at the front, the
// bumper or the tailgate behind), just proud of the face and leaning with it. { x, y, tilt } or null.
export function plateFace(pos, sgn, sill = 0.2, def = {}, index = null) {
  const B = 0.02, y0 = 0.1, NB = 60, ZS = [-0.26, -0.13, 0, 0.13, 0.26, -0.5, 0.5], ext = new Float32Array(NB).fill(NaN), wide = new Float32Array(NB).fill(NaN);
  // the body's surface, not just its vertices (a tailgate or a bumper's flat face is two triangles with their corners
  // out past the plate): each triangle sampled where it crosses the plate's width, band by band
  const nt = index ? index.length / 3 : pos.length / 9, I = t => index ? index[t] : t;
  for (let t = 0; t < nt; t++) {
    const a = I(t * 3) * 3, b = I(t * 3 + 1) * 3, c = I(t * 3 + 2) * 3;
    const ay = pos[a + 1], by = pos[b + 1], cy = pos[c + 1], az = pos[a + 2], bz = pos[b + 2], cz = pos[c + 2];
    const zl = Math.min(az, bz, cz), zh = Math.max(az, bz, cz); if (zh < -0.51 || zl > 0.51) continue;
    const yl = Math.min(ay, by, cy), yh = Math.max(ay, by, cy); if (yh < y0 || yl > y0 + NB * B) continue;
    const det = (by - ay) * (cz - az) - (cy - ay) * (bz - az); if (Math.abs(det) < 1e-9) continue;
    const ax = pos[a] * sgn, bx = pos[b] * sgn, cx = pos[c] * sgn;
    for (let k = Math.max(0, Math.floor((yl - y0) / B)); k <= Math.min(NB - 1, Math.floor((yh - y0) / B)); k++) {
      const y = y0 + (k + 0.5) * B;
      for (const z of ZS) {
        if (z < zl || z > zh) continue;
        const u = ((y - ay) * (cz - az) - (cy - ay) * (z - az)) / det, w = ((by - ay) * (z - az) - (y - ay) * (bz - az)) / det;
        if (u < -1e-4 || w < -1e-4 || u + w > 1 + 1e-4) continue;
        const x = ax + u * (bx - ax) + w * (cx - ax), E = Math.abs(z) > 0.3 ? wide : ext; if (!(x <= E[k])) E[k] = x;
      }
    }
  }
  // (any band with nothing across it at all, between measured ones: straight across)
  let last = -1;
  for (let b = 0; b < NB; b++) if (!Number.isNaN(ext[b])) { if (last >= 0 && b - last > 1) for (let k = last + 1; k < b; k++) ext[k] = ext[last] + (ext[b] - ext[last]) * (k - last) / (b - last); last = b; }
  let xEnd = -1e9; for (let b = 0; b < NB; b++) if (ext[b] > xEnd) xEnd = ext[b];
  if (xEnd < -1e8) return null;
  const H = def.H || 1.45, at = def.plateY?.[sgn > 0 ? 'f' : 'r'];   // (a model with its own plate painted on: there)
  const pref = at ?? (sgn > 0 ? 0.47 : Math.min(0.68, H * 0.42));
  const lo = at != null ? at - 0.05 : Math.max(0.22, Math.min(sill + 0.1, 0.4)), hi = at != null ? at + 0.05 : sgn > 0 ? Math.min(0.8, H * 0.55) : Math.min(1.05, H * 0.7);
  let best = null, bs = 1e9;
  for (let b = 3; b < NB - 3; b++) {
    const yc = y0 + (b + 0.5) * B; if (yc < lo || yc > hi) continue;
    let mx = -1e9, mn = 1e9, wx = -1e9, ok = true;
    for (let k = -2; k <= 2; k++) { const e = ext[b + k]; if (Number.isNaN(e)) { ok = false; break; } mx = Math.max(mx, e); mn = Math.min(mn, e); if (wide[b + k] > wx) wx = wide[b + k]; }
    if (!ok) continue;
    const slope = (ext[b + 2] - ext[b - 2]) / (4 * B), curve = (mx - mn) - Math.abs(ext[b + 2] - ext[b - 2]);
    // flat (no bulge or dip across the plate's height), not raked back too far, out at the car's end, near the usual height
    // ... and not on something standing out from the body in the middle only (a spare wheel on the tailgate, a towbar)
    const stand = wx > -1e8 ? Math.max(0, mx - wx - 0.14) * 12 : 0;
    const score = curve * 12 + Math.max(0, Math.abs(slope) - 0.35) * 2 + (xEnd - mx) * 2.2 + Math.abs(yc - pref) * 0.9 + stand;
    if (score < bs) { bs = score; best = { b, yc, mx, slope }; }
  }
  if (!best) return null;
  // (leaning with the face where it's a smooth slope; upright where the face steps, a bumper's lip or a recess)
  let step = 0; for (let k = -2; k < 2; k++) step = Math.max(step, Math.abs(ext[best.b + k + 1] - ext[best.b + k]));
  const tilt = step > 0.03 ? 0 : Math.max(-0.45, Math.min(0.45, Math.atan(-best.slope)));
  return { x: sgn * (best.mx + 0.012), y: best.yc, tilt };
}
// a measurement scaled to another car's size (a hand-made model measured through its stand-in)
export function scaleKit(k, sx, sy, sz) {
  return { ...k, xMin: k.xMin * sx, xMax: k.xMax * sx, L: k.L * sx, half: k.half * sz, deckX: k.deckX * sx, deckY: k.deckY * sy, deckHalf: k.deckHalf * sz,
    roofY: k.roofY * sy, sill: k.sill * sy, sillHalf: k.sillHalf * sz, fA: k.fA * sx, rA: k.rA * sx, archR: k.archR * sx, wr: k.wr * sy,
    front: { y: k.front.y * sy, half: k.front.half * sz }, rear: { y: k.rear.y * sy, half: k.rear.half * sz }, top: k.top.map(v => v * sy), bin: k.bin * sx };
}

// ---------------------------------------------------------------- geometry
function Builder() {
  const P = [], N = [];
  const tri = (a, b, c) => {
    const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], vx = c[0] - a[0], vy = c[1] - a[1], vz = c[2] - a[2];
    let nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx; const l = Math.hypot(nx, ny, nz) || 1; nx /= l; ny /= l; nz /= l;
    P.push(...a, ...b, ...c); N.push(nx, ny, nz, nx, ny, nz, nx, ny, nz);
  };
  // a solid from 8 corners (bottom 0..3, top 4..7, counter-clockwise from above)
  const hexa = c => {
    const f = (a, b, cc, d) => { tri(c[a], c[b], c[cc]); tri(c[a], c[cc], c[d]); };
    f(4, 5, 6, 7); f(3, 2, 1, 0); f(0, 1, 5, 4); f(1, 2, 6, 5); f(2, 3, 7, 6); f(3, 0, 4, 7);
  };
  // an axis-aligned box, optionally pitched about z (degrees of nose-down) around its centre
  const box = (cx, cy, cz, lx, ly, lz, pitch = 0) => {
    const c = Math.cos(pitch), s = Math.sin(pitch), hx = lx / 2, hy = ly / 2, hz = lz / 2;
    const pt = (x, y, z) => [cx + x * c - y * s, cy + x * s + y * c, cz + z];
    hexa([pt(-hx, -hy, -hz), pt(hx, -hy, -hz), pt(hx, -hy, hz), pt(-hx, -hy, hz), pt(-hx, hy, -hz), pt(hx, hy, -hz), pt(hx, hy, hz), pt(-hx, hy, hz)]);
  };
  // an aerofoil wing: chord along x, span along z, thick at the leading edge, pitched by `aoa`
  const wing = (cx, cy, span, chord, thick, aoa) => {
    const prof = [[0.5, 0], [0.32, thick * 0.55], [0, thick * 0.5], [-0.5, thick * 0.12], [-0.5, -thick * 0.05], [0, -thick * 0.3], [0.32, -thick * 0.35]];
    const c = Math.cos(aoa), s = Math.sin(aoa);
    const at = (p, z) => { const x = p[0] * chord, y = p[1]; return [cx + x * c - y * s, cy + x * s + y * c, z]; };
    const h = span / 2;
    for (let k = 0; k < prof.length; k++) {
      const a = prof[k], b = prof[(k + 1) % prof.length];
      tri(at(a, -h), at(b, -h), at(b, h)); tri(at(a, -h), at(b, h), at(a, h));
    }
    for (let k = 1; k < prof.length - 1; k++) { tri(at(prof[0], h), at(prof[k + 1], h), at(prof[k], h)); tri(at(prof[0], -h), at(prof[k], -h), at(prof[k + 1], -h)); }
  };
  const done = () => {
    if (!P.length) return null;
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3));
    g.computeBoundingSphere();
    return g;
  };
  return { tri, hexa, box, wing, done };
}

// Build a car's spoiler and body kit (v1.2.6): three geometries, by what each part is finished in. `aero` (lips,
// splitters, canards, diffusers, wings) and `body` (skirts, flares, ducktails) are sprayed the car's own colour by
// default (or carbon, black or the two-tone colour: carCustom.KIT_PAINTS); `trim` (vents, mesh, rivets, uprights,
// sliders, racks, flaps) stays satin black. `model` picks the signature kit's design (kit 5).
export function buildKit(k, spoiler, kit, model = '') {
  const Ar = Builder(), Bd = Builder(), Tr = Builder();
  const topAt = x => k.top[Math.max(0, Math.min(k.top.length - 1, Math.floor((x - k.xMin) / k.bin)))];
  const fX = k.xMax, rX = k.xMin, fy = k.front.y, ry = k.rear.y;
  const skL = (k.fA - k.archR) - (k.rA + k.archR), skX = (k.fA - k.archR + k.rA + k.archR) / 2;
  // ---------- shared parts
  const skirts = (B, h, out, drop = 0.03) => { for (const sz of [-1, 1]) B.box(skX, k.sill - drop, sz * (k.sillHalf + 0.025 + out), skL, h, 0.06); };
  // over-fenders round each wheel arch: a round arch (12 facets) or an angular off-roader's (4), riveted or not
  const flares = (B, wide, rivets, segs = 12) => {
    for (const ax of [k.fA, k.rA]) for (const sz of [-1, 1]) {
      const R = k.archR + (segs < 6 ? 0.07 : 0.04), z0 = sz * (k.half - 0.02), z1 = sz * (k.half + wide + 0.03), t = segs < 6 ? 0.11 : 0.09;
      const a0s = segs < 6 ? -0.12 : 0, span = Math.PI - 2 * a0s;   // (an angular flare reaches a little lower at each end)
      for (let s = 0; s < segs; s++) {
        const a0 = a0s + span * (s / segs), a1 = a0s + span * ((s + 1) / segs);
        const p = (a, r, z) => [ax + Math.cos(a) * r, k.wr + Math.sin(a) * r, z];
        B.hexa([p(a0, R - t, z0), p(a1, R - t, z0), p(a1, R - t, z1), p(a0, R - t, z1), p(a0, R, z0), p(a1, R, z0), p(a1, R, z1), p(a0, R, z1)]);
      }
      // (riveted over-fenders: a ring of bolt heads round the flare's outer face)
      if (rivets) for (let s = 1; s < 12; s++) { const a = Math.PI * s / 12; Tr.box(ax + Math.cos(a) * (R - 0.045), k.wr + Math.sin(a) * (R - 0.045), z1 + sz * 0.008, 0.016, 0.016, 0.014); }
    }
  };
  const roundFlares = (B, wide, rivets) => flares(B, wide, rivets, 12);
  const squareFlares = (B, wide) => flares(B, wide, false, 4);
  const diffuser = (B, fins, len, h) => {
    B.box(rX + len / 2, ry - 0.005, 0, len + 0.04, 0.025, k.rear.half * 1.8, 0.14);
    for (let f = 0; f < fins; f++) { const t = fins > 1 ? f / (fins - 1) - 0.5 : 0; B.box(rX + len / 2, ry + h / 2 - 0.01, t * k.rear.half * 1.5, len, h, 0.014, 0.14); }
  };
  const canards = (B, n, size) => {
    for (const sz of [-1, 1]) for (let j = 0; j < n; j++) B.box(fX - 0.2 - j * 0.1, fy + 0.13 + j * 0.09, sz * (k.front.half + 0.015), 0.2 * size, 0.014, 0.15 * size, 0.24 + j * 0.05);
  };
  const ducktail = (B, h) => {
    if (k.hatch) return;
    const x0 = k.xMin + 0.36, x1 = k.xMin + 0.05, y0 = topAt(x0) + 0.004, y1 = topAt(x1) + 0.004, hz = k.deckHalf * 0.94;
    B.hexa([[x1, y1, hz], [x0, y0, hz], [x0, y0, -hz], [x1, y1, -hz], [x1, y1 + h, hz], [x0, y0 + 0.012, hz], [x0, y0 + 0.012, -hz], [x1, y1 + h, -hz]]);
  };
  const roofWing = (B, chord, ext) => { const x = k.xMin + 0.12; B.wing(x - ext * 0.5, topAt(x + 0.1) + 0.03, k.deckHalf * 2 * 0.96, chord, 0.04, 0.16); };
  // ---------- spoilers, standing on the measured deck
  if (spoiler > 0) {
    const span = k.deckHalf * 2, x0 = k.deckX, y0 = k.deckY;
    if (spoiler === 1) {
      // a lip along the boot's trailing edge (or a roof spoiler over a hatch's tailgate)
      const lipX = k.hatch ? k.xMin + 0.1 : x0 - 0.03;
      Ar.wing(lipX, topAt(lipX) + 0.025, span * 0.94, k.hatch ? 0.3 : 0.16, 0.035, k.hatch ? 0.12 : -0.22);
    } else {
      const tall = spoiler === 2 ? 0.17 : spoiler === 3 ? 0.32 : 0.26, chord = spoiler === 2 ? 0.22 : 0.3;
      const wy = y0 + tall, wx = x0 - 0.04;
      Ar.wing(wx, wy, span * (spoiler === 2 ? 0.98 : 1.06), chord, spoiler === 2 ? 0.04 : 0.05, spoiler === 2 ? 0.06 : 0.12);
      if (spoiler === 4) Ar.wing(wx - 0.07, wy + 0.12, span * 1.02, 0.22, 0.035, 0.22);
      // uprights from the deck to the wing (swan-neck for the GT3 wing)
      for (const sz of [-1, 1]) {
        const uz = sz * span * (spoiler === 2 ? 0.32 : 0.3), base = topAt(wx);
        Tr.box(wx + 0.02, (base + wy) / 2, uz, 0.13, wy - base + 0.02, 0.03, spoiler === 3 ? -0.25 : 0);
      }
      // endplates
      if (spoiler >= 3) for (const sz of [-1, 1]) Ar.box(wx - 0.02, wy + 0.03, sz * span * (spoiler === 3 ? 0.53 : 0.52), chord * 1.3, spoiler === 4 ? 0.3 : 0.2, 0.02);
    }
  }
  // ---------- body kits
  if (kit > 0 && kit < 5) {
    const wide = kit === 3 ? 0.05 : 0;
    if (kit === 1 || kit === 2 || kit === 3) {
      // front lip / splitter under the bumper, side skirts along the sills between the arches
      if (kit === 1) Ar.box(fX - 0.06, fy - 0.015, 0, 0.16, 0.03, k.front.half * 1.9, -0.05);
      else { Ar.box(fX - 0.1, fy - 0.02, 0, 0.3, 0.025, k.front.half * 2.02); for (const sz of [-1, 1]) Ar.box(fX - 0.13, fy + 0.01, sz * k.front.half * 0.98, 0.24, 0.07, 0.02); }
      skirts(Bd, 0.1, wide);
    }
    if (kit === 2 || kit === 3) diffuser(Ar, 5, 0.28, 0.08);
    if (kit === 3) { roundFlares(Bd, wide, false); canards(Ar, 1, 1); }
    if (kit === 4) {
      // rally: mud flaps behind each wheel, a sump guard, a roof light pod
      for (const ax of [k.fA, k.rA]) for (const sz of [-1, 1]) Tr.box(ax - k.archR - 0.03, k.wr * 0.75, sz * (k.half - 0.12), 0.01, k.wr * 1.2, 0.3);
      Tr.box(k.fA, Math.max(0.08, k.front.y - 0.03), 0, 0.9, 0.015, k.front.half * 1.4);
      const rx = k.xMin + k.L * 0.62, ry2 = topAt(rx);
      Tr.box(rx, ry2 + 0.06, 0, 0.12, 0.1, k.half * 1.1);
      for (let l = -3; l <= 3; l += 2) Tr.box(rx + 0.07, ry2 + 0.06, l * k.half * 0.15, 0.04, 0.09, 0.13);
    }
  }
  // ---------- (v1.2.6) the car's own signature kit
  if (kit === 5) {
    const sig = signatureKit(model);
    let h = sig.seed;
    const rnd = () => ((h = Math.imul(h ^ (h >>> 15), 2246822507) ^ Math.imul(h ^ (h >>> 13), 3266489909)) >>> 0) / 4294967296;
    const r1 = rnd(), r2 = rnd(), r3 = rnd(), r4 = rnd();
    if (sig.family === 'super') {
      // a deep splitter with endplates and dive planes, side blades ahead of the rear wheels, a tall finned diffuser,
      // vents in the rear bumper's corners and a ducktail on the deck
      const sd = 0.3 + r1 * 0.12;
      Ar.box(fX - sd / 2 + 0.05, fy - 0.022, 0, sd, 0.022, k.front.half * 2.06);
      for (const sz of [-1, 1]) Ar.box(fX - 0.08, fy + 0.03, sz * k.front.half * 1.03, sd * 0.85, 0.1, 0.02);
      canards(Ar, 1 + (r2 > 0.45 ? 1 : 0), 1.1);
      skirts(Bd, 0.11, 0.02);
      for (const sz of [-1, 1]) Ar.box(k.rA + k.archR + 0.2, k.sill + 0.06, sz * (k.sillHalf + 0.075), 0.38, 0.16, 0.018, 0.32);
      diffuser(Ar, r3 > 0.5 ? 7 : 5, 0.42, 0.13);
      for (const sz of [-1, 1]) Tr.box(rX + 0.03, ry + 0.2, sz * k.rear.half * 0.76, 0.05, 0.11, 0.24);
      ducktail(Bd, 0.05 + r4 * 0.035);
      if (r4 > 0.5) roundFlares(Bd, 0.03, false);
    } else if (sig.family === 'euro') {
      // a three-piece front lip with a canard at each corner, skirts with a blade under them, a four-fin diffuser
      // between side valances, and a boot-lip ducktail (a roof wing on a hatch)
      const ld = 0.13 + r1 * 0.06;
      Ar.box(fX - ld / 2, fy - 0.018, 0, ld, 0.026, k.front.half * 1.2, -0.04);
      for (const sz of [-1, 1]) Ar.box(fX - ld / 2 - 0.06, fy - 0.01, sz * k.front.half * 0.8, ld, 0.026, k.front.half * 0.42, -0.04);
      canards(Ar, 1, 0.85);
      skirts(Bd, 0.09, 0.01);
      for (const sz of [-1, 1]) Ar.box(skX, k.sill - 0.085, sz * (k.sillHalf + 0.06), skL * 0.9, 0.014, 0.08);
      diffuser(Ar, 4, 0.3, 0.075);
      for (const sz of [-1, 1]) Ar.box(rX + 0.12, ry + 0.02, sz * k.rear.half * 0.94, 0.22, 0.05, 0.12);
      if (k.hatch) roofWing(Ar, 0.26, 0.04); else ducktail(Bd, 0.03 + r2 * 0.025);
      if (r3 > 0.6) roundFlares(Bd, 0.02, false);
    } else if (sig.family === 'jdm') {
      // riveted over-fenders, a splitter on struts with two canards a side, wide skirts to meet the fenders, a
      // three-fin diffuser and a big roof wing (or ducktail)
      const wide = 0.06 + r1 * 0.04;
      roundFlares(Bd, wide, true);
      Ar.box(fX - 0.14, fy - 0.025, 0, 0.34, 0.022, k.front.half * 2.08);
      for (const sz of [-1, 1]) Tr.box(fX - 0.06, fy + 0.04, sz * k.front.half * 0.5, 0.015, 0.11, 0.015, -0.4);
      canards(Ar, 2, 1.15);
      skirts(Bd, 0.11, wide - 0.01);
      diffuser(Ar, 3, 0.3, 0.1);
      if (k.hatch) roofWing(Ar, 0.34 + r2 * 0.1, 0.12); else ducktail(Bd, 0.06);
    } else if (sig.family === 'offroad') {
      // square fender flares, a bash plate under the nose, rock sliders on the sills, a bull bar, a roof rack with a
      // light bar, and mud flaps
      const wide = 0.05 + r1 * 0.04;
      squareFlares(Bd, wide);
      Tr.box(fX - 0.3, Math.max(0.12, fy - 0.03), 0, 0.62, 0.022, k.front.half * 1.4, -0.3);
      for (const sz of [-1, 1]) Tr.box(skX, k.sill - 0.06, sz * (k.sillHalf + 0.08), skL * 0.95, 0.07, 0.07);
      for (const sz of [-1, 1]) Tr.box(fX + 0.06, fy + 0.26, sz * k.front.half * 0.42, 0.05, 0.5, 0.05);
      Tr.box(fX + 0.06, fy + 0.5, 0, 0.05, 0.05, k.front.half * 0.95); Tr.box(fX + 0.06, fy + 0.26, 0, 0.05, 0.05, k.front.half * 0.95);
      const rx0 = k.xMin + k.L * 0.3, rx1 = k.xMin + k.L * (0.68 + r2 * 0.05), ry2 = Math.max(topAt((rx0 + rx1) / 2), k.roofY) + 0.07;
      for (const sz of [-1, 1]) Tr.box((rx0 + rx1) / 2, ry2, sz * k.half * 0.72, rx1 - rx0, 0.04, 0.04);
      for (let c = 0; c < 4; c++) Tr.box(rx0 + (rx1 - rx0) * c / 3, ry2 + 0.02, 0, 0.04, 0.03, k.half * 1.5);
      Tr.box(rx1 - 0.02, ry2 + 0.07, 0, 0.08, 0.09, k.half * 1.2);
      for (const ax of [k.fA, k.rA]) for (const sz of [-1, 1]) Tr.box(ax - k.archR - 0.04, k.wr * 0.7, sz * (k.half - 0.1), 0.012, k.wr * 1.1, 0.3);
      Ar.box(rX + 0.1, ry - 0.01, 0, 0.2, 0.03, k.rear.half * 1.6, 0.2);
    } else {
      // vans and estates: a front lip, low skirts, a rear valance and a roof spoiler over the back doors
      Ar.box(fX - 0.08, fy - 0.02, 0, 0.2, 0.03, k.front.half * 1.92, -0.05);
      skirts(Bd, 0.12, 0.01, 0.05);
      Ar.box(rX + 0.09, ry - 0.015, 0, 0.2, 0.05, k.rear.half * 1.9, 0.1);
      roofWing(Ar, 0.22 + r1 * 0.08, 0.04);
      if (r2 > 0.5) for (const sz of [-1, 1]) Tr.box(rX + 0.03, ry + 0.16, sz * k.rear.half * 0.8, 0.05, 0.08, 0.18);
    }
  }
  return { aero: Ar.done(), body: Bd.done(), trim: Tr.done() };
}
