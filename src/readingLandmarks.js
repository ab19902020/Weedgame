// Reading's landmarks, modelled by hand on their footprints in the map (v0.96). The tile worker hands these over
// (tileWorker.js HAND_BUILT) and keeps their collision; landmarks.js calls build() for each as its tile comes in.
//   Reading Gaol: Scott and Moffatt's red-brick gaol of 1844, empty since 2013 — castellated wings, an octagonal hub
//     under a lantern, corner turrets, barred and boarded windows, a 7 m perimeter wall, and on that wall facing Forbury Road a
//     black-and-white escape stencil (streetArt.js: an original in that style, not a copy of anyone's).
//   The Abbey Ruins: the flint rubble walls of Henry I's abbey left standing between the gaol and Forbury Gardens —
//     the south transept, the chapter house with its three tall round-headed windows, the dormitory and refectory
//     walls running south — roofless, ragged-topped, with arches you can walk through.
//   The Abbey Gateway: the stone gatehouse by the gardens, its pointed carriage arch, crenellations and turrets.
//   The big glass buildings: Thames Tower with its white fins and open crown, The Blade with its spire, Verto,
//     Forbury Place, and the Station Hill towers by the station.
import * as THREE from 'three/webgpu';
import { uv, vec2, vec3, float, fract, floor, step, mix, max, sin, dot, smoothstep, positionWorld, cameraPosition } from 'three/tsl';
import { mergeGeos } from './tiles.js';
import { U } from './env.js';
import { lightPool } from './materials.js';
import { artMaterial, PIECES } from './streetArt.js';

const rnd = p => fract(sin(dot(p, vec2(12.9898, 78.233))).mul(43758.5453));
const wet = k => mix(float(1), float(k), U.wet);
// fine detail (mortar joints, single flints) fades out with distance before it can shimmer
const near = (d0, d1) => float(1).sub(smoothstep(d0, d1, positionWorld.distance(cameraPosition)));

// ------------------------------------------------------------------------------------------------ materials
// a curtain wall: uv.x runs along the façade (m), uv.y up it (m); mullions every `bay`, a floor slab every `storey`;
// at night some of the floors are lit
function glassMat({ tint = [0.22, 0.32, 0.4], frame = [0.82, 0.84, 0.86], bay = 1.5, storey = 3.8, fw = 0.08, sw = 0.16, lit = 0.45 } = {}) {
  const m = new THREE.MeshStandardNodeMaterial({ roughness: 0.16, metalness: 0.35 });
  const u = uv(), fx = fract(u.x.div(bay)), fy = fract(u.y.div(storey));
  const f = max(step(1 - fw / bay, fx), step(1 - sw / storey, fy));
  const cell = vec2(floor(u.x.div(bay)), floor(u.y.div(storey))), r = rnd(cell);
  const glass = vec3(...tint).mul(float(0.8).add(r.mul(0.35))).add(vec3(0.05, 0.07, 0.1).mul(fract(u.y.div(storey * 6))));
  m.colorNode = mix(glass, vec3(...frame), f).mul(wet(0.85));
  m.emissiveNode = vec3(1.0, 0.82, 0.55).mul(float(1).sub(f)).mul(step(1 - lit, r)).mul(U.night).mul(0.9).add(lightPool(positionWorld).mul(0.3));
  return m;
}
// Victorian red brick, Flemish-ish bond, every brick a touch different
function redBrickMat() {
  const m = new THREE.MeshStandardNodeMaterial({ roughness: 0.88 });
  const u = uv(), row = floor(u.y.div(0.075)), bx = fract(u.x.div(0.225).add(fract(row.mul(0.5)))), by = fract(u.y.div(0.075));
  const k = near(10, 28), mortar = max(step(0.93, bx), step(0.86, by)).mul(k);
  const r = mix(float(0.5), rnd(vec2(floor(u.x.div(0.225).add(fract(row.mul(0.5)))), row)), k);
  const brick = mix(vec3(0.47, 0.15, 0.1), vec3(0.62, 0.24, 0.15), r);
  m.colorNode = mix(mix(brick, vec3(0.53, 0.25, 0.18), float(1).sub(k).mul(0.25)), vec3(0.62, 0.58, 0.52), mortar).mul(wet(0.78));
  m.emissiveNode = lightPool(positionWorld).mul(vec3(0.45, 0.2, 0.15));
  return m;
}
// flint rubble in lime mortar: grey-black knapped flints, some white-skinned, set in a pale mortar
function flintMat() {
  const m = new THREE.MeshStandardNodeMaterial({ roughness: 0.92 });
  const p = positionWorld, c = floor(p.mul(vec3(9, 11, 9))), r = rnd(c.xz.add(c.y.mul(7.31))), r2 = rnd(c.zx.add(c.y.mul(3.17)).add(11.3));
  const big = rnd(floor(p.mul(vec3(1.3, 1.6, 1.3))).xz.add(floor(p.y.mul(1.6)).mul(5.1)));   // patches of repair and weathering
  const flint = mix(vec3(0.2, 0.19, 0.18), vec3(0.34, 0.32, 0.29), r).add(vec3(0.16, 0.15, 0.13).mul(step(0.9, r)));
  const kf = near(12, 35);
  m.colorNode = mix(vec3(0.33, 0.31, 0.28), mix(flint, vec3(0.55, 0.5, 0.42), step(0.72, r2).mul(0.7)), kf).mul(float(0.88).add(big.mul(0.2))).mul(wet(0.7));
  m.emissiveNode = lightPool(p).mul(vec3(0.4, 0.38, 0.34));
  return m;
}
// pale dressed stone in courses
function stoneMat(col = [0.76, 0.7, 0.58]) {
  const m = new THREE.MeshStandardNodeMaterial({ roughness: 0.85 });
  const u = uv(), course = step(0.93, fract(u.y.div(0.4))), joint = step(0.96, fract(u.x.div(0.7).add(fract(floor(u.y.div(0.4)).mul(0.5)))));
  m.colorNode = vec3(...col).mul(float(1).sub(max(course, joint).mul(0.12))).mul(wet(0.8));
  m.emissiveNode = lightPool(positionWorld).mul(vec3(0.6, 0.55, 0.45));
  return m;
}

// ------------------------------------------------------------------------------------------------ geometry
// every geometry here is non-indexed with position, normal, uv (so mergeGeos can join them)
function geo(pos, nor, uvs) {
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  return g;
}
const area2 = ring => { let a = 0; for (let i = 0; i < ring.length; i++) { const [x0, z0] = ring[i], [x1, z1] = ring[(i + 1) % ring.length]; a += x0 * z1 - x1 * z0; } return a; };
// the outward normal of edge i of a ring
function edgeOut(ring, i) {
  const s = area2(ring) > 0 ? 1 : -1, [x0, z0] = ring[i], [x1, z1] = ring[(i + 1) % ring.length], l = Math.hypot(x1 - x0, z1 - z0) || 1;
  return [s * (z1 - z0) / l, -s * (x1 - x0) / l];
}
// the walls of a ring from y0 to y1, facing out; uv: metres along the walls, metres up
function walls(ring, y0, y1, u0 = 0) {
  const pos = [], nor = [], uvs = []; let u = u0;
  for (let i = 0; i < ring.length; i++) {
    const [x0, z0] = ring[i], [x1, z1] = ring[(i + 1) % ring.length], l = Math.hypot(x1 - x0, z1 - z0); if (l < 0.02) continue;
    const [nx, nz] = edgeOut(ring, i);
    // a quad facing (nx, nz): seen from outside, x0 is on the right if (x1-x0, z1-z0) × up points outward...
    let A = [x0, y0, z0], B = [x1, y0, z1], C = [x1, y1, z1], D = [x0, y1, z0], ua = [u, 0], ub = [u + l, 0], uc = [u + l, y1 - y0], ud = [u, y1 - y0];
    // the face normal of A,B,C (right-handed): (B-A) × (C-A)
    const ex = B[0] - A[0], ez = B[2] - A[2], fy = C[1] - A[1], cx = -ez * fy, cz = ex * fy;   // (ex,0,ez) × (fx,fy,fz) with f ≈ (ex, fy, ez): y-up parts
    if (cx * nx + cz * nz < 0) { [A, B] = [B, A]; [C, D] = [D, C]; [ua, ub] = [ub, ua]; [uc, ud] = [ud, uc]; }
    pos.push(...A, ...B, ...C, ...A, ...C, ...D);
    for (let k = 0; k < 6; k++) nor.push(nx, 0, nz);
    uvs.push(...ua, ...ub, ...uc, ...ua, ...uc, ...ud);
    u += l;
  }
  return geo(pos, nor, uvs);
}
// a flat cap over a ring at y, facing up
function cap(ring, y) {
  const tri = THREE.ShapeUtils.triangulateShape(ring.map(([x, z]) => new THREE.Vector2(x, z)), []), pos = [], nor = [], uvs = [];
  for (const [a, b, c] of tri) {
    let P = [ring[a], ring[b], ring[c]];
    const cy = (P[1][1] - P[0][1]) * (P[2][0] - P[0][0]) - (P[1][0] - P[0][0]) * (P[2][1] - P[0][1]);
    if (cy < 0) P = [P[0], P[2], P[1]];
    for (const [x, z] of P) { pos.push(x, y, z); nor.push(0, 1, 0); uvs.push(x, z); }
  }
  return geo(pos, nor, uvs);
}
// a box, turned to `ry` about its centre, uv planar on its faces (metres)
function box(w, h, d, x, y, z, ry = 0) {
  const g = new THREE.BoxGeometry(w, h, d).toNonIndexed(), p = g.attributes.position, n = g.attributes.normal, uvA = g.attributes.uv;
  for (let i = 0; i < p.count; i++) { const ax = Math.abs(n.getX(i)), az = Math.abs(n.getZ(i)); uvA.setXY(i, ax > 0.5 ? p.getZ(i) + d / 2 : az > 0.5 ? p.getX(i) + w / 2 : p.getX(i), ax + az > 0.5 ? p.getY(i) + h / 2 : p.getZ(i)); }
  g.rotateY(ry); g.translate(x, y, z); return g;
}
function prism(r, h, x, y, z, sides = 8, ry = 0) {
  const g = new THREE.CylinderGeometry(r, r, h, sides, 1).toNonIndexed(); const p = g.attributes.position, uvA = g.attributes.uv;
  for (let i = 0; i < p.count; i++) uvA.setXY(i, Math.atan2(p.getZ(i), p.getX(i)) * r, p.getY(i) + h / 2);
  g.rotateY(ry); g.translate(x, y, z); return g;
}
function cone(r, h, x, y, z, sides = 8, ry = 0) { const g = new THREE.ConeGeometry(r, h, sides, 1).toNonIndexed(); g.rotateY(ry); g.translate(x, y, z); return g; }
// a box along a run from (x0, z0) to (x1, z1) (width across, height from y)
function along(x0, z0, x1, z1, across, h, y, off = 0) {
  const l = Math.hypot(x1 - x0, z1 - z0), ux = (x1 - x0) / l, uz = (z1 - z0) / l;
  return box(l, h, across, (x0 + x1) / 2 - uz * off, y + h / 2, (z0 + z1) / 2 + ux * off, -Math.atan2(uz, ux));
}
// merlons along every edge of a ring, set just inside its walls
function crenels(ring, y, { w = 0.9, gap = 0.8, h = 0.9, t = 0.45 } = {}) {
  const out = [];
  for (let i = 0; i < ring.length; i++) {
    const [x0, z0] = ring[i], [x1, z1] = ring[(i + 1) % ring.length], l = Math.hypot(x1 - x0, z1 - z0); if (l < 1.2) continue;
    const ux = (x1 - x0) / l, uz = (z1 - z0) / l, [nx, nz] = edgeOut(ring, i), n = Math.max(1, Math.floor((l - 0.2) / (w + gap)));
    out.push(box(l, 0.5, t, (x0 + x1) / 2 - nx * t / 2, y + 0.25, (z0 + z1) / 2 - nz * t / 2, -Math.atan2(uz, ux)));   // the parapet
    for (let k = 0; k < n; k++) { const s = (k + 0.5) * l / n; out.push(box(w, h, t, x0 + ux * s - nx * t / 2, y + 0.5 + h / 2, z0 + uz * s - nz * t / 2, -Math.atan2(uz, ux))); }
  }
  return out;
}
// a plane facing (nx, nz) centred at (x, y, z)
function facePlane(w, h, x, y, z, nx, nz) { const g = new THREE.PlaneGeometry(w, h).toNonIndexed(); g.rotateY(Math.atan2(nx, nz)); g.translate(x + nx * 0.07, y, z + nz * 0.07); return g; }
const ctr = ring => [ring.reduce((s, p) => s + p[0], 0) / ring.length, ring.reduce((s, p) => s + p[1], 0) / ring.length];
function obb(ring) {
  let best = null;
  for (let i = 0; i < ring.length; i++) {
    const [x0, z0] = ring[i], [x1, z1] = ring[(i + 1) % ring.length], a = Math.atan2(z1 - z0, x1 - x0), c = Math.cos(a), s = Math.sin(a);
    let u0 = 1e9, u1 = -1e9, v0 = 1e9, v1 = -1e9;
    for (const [x, z] of ring) { const u = x * c + z * s, v = -x * s + z * c; u0 = Math.min(u0, u); u1 = Math.max(u1, u); v0 = Math.min(v0, v); v1 = Math.max(v1, v); }
    const ar = (u1 - u0) * (v1 - v0);
    if (!best || ar < best.area) best = { area: ar, a, L: u1 - u0, W: v1 - v0, cx: ((u0 + u1) / 2) * c - ((v0 + v1) / 2) * s, cz: ((u0 + u1) / 2) * s + ((v0 + v1) / 2) * c };
  }
  if (best.L < best.W) { [best.L, best.W] = [best.W, best.L]; best.a += Math.PI / 2; }
  best.ux = Math.cos(best.a); best.uz = Math.sin(best.a); best.vx = -best.uz; best.vz = best.ux;
  return best;
}
const R0 = s => { let x = s >>> 0 || 1; return () => ((x = Math.imul(x ^ (x >>> 15), 2246822519) + 0x9e3779b9 >>> 0) / 4294967296); };

// Reading Gaol's perimeter wall (world x, z: from the north wing round the north and west to the south-west wing,
// clear of Forbury Road and of the abbey ruins) and where on it the escape is painted
// (two runs: the gateway between them is where the drive comes in off Forbury Road)
const PERIMETER = [[[-6913, -2601.5], [-6903, -2603], [-6903, -2621.5], [-6933, -2621.5]], [[-6953, -2621.5], [-6973, -2621.5], [-6973, -2531], [-6968.7, -2530.5]]];
const PWALL = { h: 7.2, t: 0.7 };
const MURAL_AT = [-6963, -2621.5];
// ------------------------------------------------------------------------------------------------ the builds
export class ReadingLandmarks {
  constructor(G) {
    this.G = G; this.m = null;
  }
  mats() {
    return this.m ||= {
      brick: redBrickMat(), flint: flintMat(), stone: stoneMat(), bath: stoneMat([0.8, 0.74, 0.6]), slate: new THREE.MeshStandardNodeMaterial({ color: 0x33363c, roughness: 0.6 }),
      dark: new THREE.MeshStandardNodeMaterial({ color: 0x121416, roughness: 0.5 }), board: new THREE.MeshStandardNodeMaterial({ color: 0x8a7552, roughness: 0.95 }),
      bars: new THREE.MeshStandardNodeMaterial({ color: 0x2a2c2e, roughness: 0.5, metalness: 0.6 }), white: new THREE.MeshStandardNodeMaterial({ color: 0xe9ebee, roughness: 0.4, metalness: 0.2 }),
      steel: new THREE.MeshStandardNodeMaterial({ color: 0xaab2bb, roughness: 0.3, metalness: 0.7 }), roof: new THREE.MeshStandardNodeMaterial({ color: 0x3c3f44, roughness: 0.9 }),
      thames: glassMat({ tint: [0.2, 0.3, 0.36], bay: 1.5, storey: 3.9 }), blade: glassMat({ tint: [0.16, 0.3, 0.46], bay: 1.35, storey: 3.75, frame: [0.7, 0.75, 0.8] }),
      verto: glassMat({ tint: [0.24, 0.33, 0.38], bay: 1.6, storey: 3.2, sw: 0.7, frame: [0.92, 0.93, 0.92], lit: 0.55 }), forbury: glassMat({ tint: [0.2, 0.27, 0.32], bay: 3, storey: 4, fw: 0.6, frame: [0.78, 0.74, 0.66] }),
      hill: glassMat({ tint: [0.26, 0.36, 0.42], bay: 1.2, storey: 3.1, sw: 0.4, frame: [0.9, 0.9, 0.88], lit: 0.6 }), hillOffice: glassMat({ tint: [0.18, 0.28, 0.34], bay: 1.5, storey: 4.0 }),
    };
  }
  // a group of meshes, one per material, casting and taking shadows as the buildings do
  group(parts, name) {
    const G = this.G, grp = new THREE.Group(); grp.name = name;
    const sh = !!G.renderer?.shadowMap?.enabled, cast = sh && G.budget?.shadow?.buildings !== false;
    for (const [mat, list] of parts) if (list.length) { const m = new THREE.Mesh(mergeGeos(list), mat); m.receiveShadow = sh; m.castShadow = cast; grp.add(m); }
    return grp;
  }
  build(lm) {
    const f = { 'Reading Gaol': this.gaol, 'Abbey Ruins': this.ruins, 'The Abbey Gateway': this.gateway, 'Thames Tower': this.thamesTower, 'The Blade': this.blade,
      'Verto': this.verto, 'Forbury Place': this.forburyPlace, 'Station Hill Tower': this.stationHill, 'Station Hill One': this.stationHill }[lm.name];
    return f ? f.call(this, lm) : null;
  }
  // ---------------------------------------------------------------- Reading Gaol
  gaol(lm) {
    // (its perimeter wall reaches into the next tile north: wait for that ground)
    for (const [x, z] of PERIMETER.flat()) if (this.G.tiles.terrain?.(x, z) == null) return null;
    const M = this.mats(), ring = lm.ring, base = lm.base - 0.4, H = 13.4, top = base + H, R = R0(1844);
    const brick = [walls(ring, base, top)], stone = [], slate = [cap(ring, top - 0.05)], dark = [], board = [], bars = [];
    // the crenellations
    brick.push(...crenels(ring, top, { w: 1.0, gap: 0.75, h: 1.0, t: 0.5 }));
    // the windows: small, round-headed, barred, three floors of them; on an empty gaol plenty are boarded up
    // the mural's wall: the longest that faces north, onto Forbury Road
    let mural = null, best = 0;
    for (let i = 0; i < ring.length; i++) {
      // (the northernmost such wall, the one the road sees)
      const [x0, z0] = ring[i], [x1, z1] = ring[(i + 1) % ring.length], l = Math.hypot(x1 - x0, z1 - z0), [nx, nz] = edgeOut(ring, i), north = -(z0 + z1) / 2;
      if (l > 9 && nz < -0.8 && (!mural || north > best)) { best = north; mural = { x0, z0, x1, z1, l, nx, nz }; }
    }
    for (let i = 0; i < ring.length; i++) {
      const [x0, z0] = ring[i], [x1, z1] = ring[(i + 1) % ring.length], l = Math.hypot(x1 - x0, z1 - z0), [nx, nz] = edgeOut(ring, i);
      if (l < 3.2) continue;
      const ux = (x1 - x0) / l, uz = (z1 - z0) / l, ry = -Math.atan2(uz, ux), n = Math.floor((l - 1.2) / 2.8);
      for (let k = 0; k < n; k++) for (const y of [2.6, 6.4, 10.0]) {
        const s = (l - (n - 1) * 2.8) / 2 + k * 2.8, x = x0 + ux * s + nx * 0.04, z = z0 + uz * s + nz * 0.04;
        if (mural && mural.x0 === x0 && mural.z0 === z0 && Math.abs(s - l / 2) < 4) continue;   // (not under the mural)
        if (R() < 0.35) board.push(box(0.9, 1.5, 0.06, x, base + y, z, ry));
        else { dark.push(box(0.8, 1.5, 0.05, x, base + y, z, ry)); for (const q of [-0.25, 0, 0.25]) bars.push(box(0.05, 1.5, 0.06, x + ux * q + nx * 0.04, base + y, z + uz * q + nz * 0.04, ry)); }
        stone.push(box(1.1, 0.16, 0.12, x, base + y - 0.82, z, ry));   // the sill
      }
    }
    // the octagonal hub where the wings meet, its lantern; turrets on the outer corners
    const [cx, cz] = this.hub(ring);
    brick.push(prism(6.5, H + 4, cx, base + (H + 4) / 2, cz, 8, Math.PI / 8));
    stone.push(prism(6.8, 0.35, cx, top + 4 - 0.6, cz, 8, Math.PI / 8));
    brick.push(prism(3.2, 3.5, cx, top + 4 + 1.75, cz, 8, Math.PI / 8)); slate.push(cone(4, 4.5, cx, top + 4 + 3.5 + 2.25, cz, 8, Math.PI / 8));
    for (let k = 0; k < 8; k++) { const a = k / 8 * Math.PI * 2; dark.push(box(0.9, 1.8, 0.05, cx + Math.cos(a) * 3.22, top + 4 + 1.8, cz + Math.sin(a) * 3.22, -a + Math.PI / 2)); }
    const xs = ring.map(p => p[0]), zs = ring.map(p => p[1]);
    for (const p of [ring[xs.indexOf(Math.min(...xs))], ring[xs.indexOf(Math.max(...xs))], ring[zs.indexOf(Math.min(...zs))], ring[zs.indexOf(Math.max(...zs))]]) {
      brick.push(prism(1.6, H + 3.2, p[0], base + (H + 3.2) / 2, p[1], 8)); stone.push(prism(1.8, 0.4, p[0], top + 3.2, p[1], 8));
      for (let k = 0; k < 8; k += 2) { const a = k / 8 * Math.PI * 2; brick.push(box(0.6, 0.8, 0.5, p[0] + Math.cos(a) * 1.45, top + 3.6, p[1] + Math.sin(a) * 1.45, -a)); }
    }
    // the perimeter wall: high red brick with a stone coping, round the north and west of the site (the gaol's own
    // wings close it to the south and east, onto the roads)
    const G = this.G, gnd = (x, z) => G.tiles.terrain?.(x, z) ?? lm.base, foot = [];
    // the gateway's piers, taller than the wall
    for (const [x, z] of [PERIMETER[0].at(-1), PERIMETER[1][0]]) { brick.push(box(1.6, PWALL.h + 2.2, 1.6, x, gnd(x, z) - 0.6 + (PWALL.h + 2.2) / 2, z)); stone.push(box(1.9, 0.4, 1.9, x, gnd(x, z) + PWALL.h + 1.8, z)); }
    for (const run of PERIMETER) for (let i = 0; i + 1 < run.length; i++) {
      const [x0, z0] = run[i], [x1, z1] = run[i + 1], l = Math.hypot(x1 - x0, z1 - z0), n = Math.max(1, Math.ceil(l / 8)), ux = (x1 - x0) / l, uz = (z1 - z0) / l;
      for (let k = 0; k < n; k++) {
        const a = [x0 + ux * l * k / n, z0 + uz * l * k / n], b = [x0 + ux * l * (k + 1) / n, z0 + uz * l * (k + 1) / n], g = Math.min(gnd(...a), gnd(...b)) - 0.6;
        brick.push(along(a[0], a[1], b[0], b[1], PWALL.t, PWALL.h + 0.6, g));
        stone.push(along(a[0], a[1], b[0], b[1], PWALL.t + 0.2, 0.3, g + PWALL.h + 0.6));
        const nx = -uz * PWALL.t / 2, nz = ux * PWALL.t / 2;
        foot.push({ pts: new Float32Array([a[0] + nx, a[1] + nz, b[0] + nx, b[1] + nz, b[0] - nx, b[1] - nz, a[0] - nx, a[1] - nz]), top: g + PWALL.h + 1, base: g - 1 });
      }
      // piers every so often down its length
      for (let s = 0; s <= l; s += 6) { const x = x0 + ux * s, z = z0 + uz * s; brick.push(box(PWALL.t + 0.3, PWALL.h + 0.6, 0.9, x, gnd(x, z) - 0.6 + (PWALL.h + 0.6) / 2, z, -Math.atan2(uz, ux) + Math.PI / 2)); }
    }
    (G.tiles.extraFootprints ||= []).push(...foot);
    void mural;
    const grp = this.group([[M.brick, brick], [M.stone, stone], [M.slate, slate], [M.dark, dark], [M.board, board], [M.bars, bars]], 'Reading Gaol');
    // the escape: on the outside of the perimeter wall facing Forbury Road, the sheets hanging from its top
    {
      const [mx, mz] = MURAL_AT, P = PIECES.escape, h = PWALL.h - 0.4, w = h * P.aspect, g = gnd(mx, mz) - 0.6;
      const m = new THREE.Mesh(facePlane(w, h, mx, g + 0.6 + PWALL.h - 0.2 - h / 2, mz - PWALL.t / 2, 0, -1), artMaterial('escape')); m.renderOrder = 2; m.name = 'escape stencil'; grp.add(m);
    }
    return grp;
  }
  // the gaol's hub: the point inside its footprint furthest from the walls (sampled)
  hub(ring) {
    const xs = ring.map(p => p[0]), zs = ring.map(p => p[1]); let best = null, bd = -1;
    const inside = (x, z) => { let c = false; for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) { const [xi, zi] = ring[i], [xj, zj] = ring[j]; if ((zi > z) !== (zj > z) && x < (xj - xi) * (z - zi) / (zj - zi) + xi) c = !c; } return c; };
    const dist = (x, z) => { let d = 1e9; for (let i = 0; i < ring.length; i++) { const [ax, az] = ring[i], [bx, bz] = ring[(i + 1) % ring.length], ex = bx - ax, ez = bz - az, t = Math.max(0, Math.min(1, ((x - ax) * ex + (z - az) * ez) / (ex * ex + ez * ez || 1))); d = Math.min(d, Math.hypot(x - ax - ex * t, z - az - ez * t)); } return d; };
    for (let x = Math.min(...xs); x < Math.max(...xs); x += 1.5) for (let z = Math.min(...zs); z < Math.max(...zs); z += 1.5) if (inside(x, z)) { const d = dist(x, z); if (d > bd) { bd = d; best = [x, z]; } }
    return best || ctr(ring);
  }
  // ---------------------------------------------------------------- the Abbey Ruins
  // (the map's footprint is one small fragment; the rest stand in the grounds between the gaol and the gardens)
  ruins(lm) {
    const G = this.G, M = this.mats(), flint = [], stone = [], foot = [];
    const ground = (x, z) => G.tiles.terrain?.(x, z) ?? lm.base;
    // (they reach into the next tile north: wait for its ground)
    for (const [x, z] of [[-7004, -2589], [-6977, -2557], [-7009, -2494]]) if (G.tiles.terrain?.(x, z) == null) return null;
    // [x0, z0, x1, z1, height, openings [centre (m along), width, sill (0: a doorway)]]
    const WALLS = [
      [-7004, -2582, -7004, -2557, 10, [[7, 3.4, 0], [17, 3.4, 2.5]]],                      // the south transept's west wall
      [-6994, -2557, -6994, -2527, 9, [[9, 2.6, 0], [15, 2.6, 0], [21, 2.6, 0]]],           // the chapter house's three arches in
      [-6994, -2557, -6977, -2557, 11, [[8.5, 3.2, 3.5]]],                                  // its north wall
      [-6977, -2557, -6977, -2527, 12.5, [[8, 2.6, 3], [15, 2.8, 3], [22, 2.6, 3]]],        // its east wall: three tall windows
      [-6994, -2527, -6977, -2527, 8, [[10, 3.2, 0]]],                                      // its south wall (the path goes through)
      [-6994, -2524, -6994, -2499, 6.5, [[6, 2.4, 0], [16, 3, 0]]],                         // the dormitory's west wall
      [-7009, -2494, -6987, -2494, 5.5, [[6, 2.6, 0], [15, 2.8, 1.5]]],                     // the refectory's north wall
      [-7008, -2589, -7001, -2589, 4, []],                                                  // a stub of the nave's south wall
    ];
    // the map's own fragment
    const r = lm.ring, [a, b] = r.length >= 4 ? [[(r[0][0] + r[1][0]) / 2, (r[0][1] + r[1][1]) / 2], [(r[2][0] + r[3][0]) / 2, (r[2][1] + r[3][1]) / 2]] : [r[0], r[1]];
    WALLS.push([a[0], a[1], b[0], b[1], 5.5, []]);
    let seed = 1;
    for (const [x0, z0, x1, z1, H, open] of WALLS) {
      const l = Math.hypot(x1 - x0, z1 - z0), ux = (x1 - x0) / l, uz = (z1 - z0) / l, ry = -Math.atan2(uz, ux), T = 1.8, R = R0(seed++ * 7919), step = 0.5;
      let solidFrom = null;
      const flush = (s0, s1) => {   // the collision of a solid stretch, in pieces no longer than 8 m
        for (let s = s0; s < s1 - 0.01; s += 8) { const e = Math.min(s1, s + 8), cx0 = x0 + ux * s, cz0 = z0 + uz * s, cx1 = x0 + ux * e, cz1 = z0 + uz * e, nx = -uz * T / 2, nz = ux * T / 2;
          foot.push({ pts: new Float32Array([cx0 + nx, cz0 + nz, cx1 + nx, cz1 + nz, cx1 - nx, cz1 - nz, cx0 - nx, cz0 - nz]), top: ground((cx0 + cx1) / 2, (cz0 + cz1) / 2) + H, base: ground((cx0 + cx1) / 2, (cz0 + cz1) / 2) - 1 }); }
      };
      let hPrev = H * 0.8;
      for (let s = 0; s < l - 1e-3; s += step) {
        const c = s + step / 2, x = x0 + ux * c, z = z0 + uz * c, g = ground(x, z) - 0.6;
        // a ragged top: lower toward the broken ends, random falls of masonry
        const end = Math.min(1, Math.min(c, l - c) / 3);
        let h = H * (0.55 + 0.45 * end) * (0.82 + 0.18 * Math.sin(c * 0.7 + seed) ) ; h = hPrev * 0.6 + h * 0.4 + (R() - 0.5) * 0.9; if (R() < 0.06) h -= 1.5 + R() * 2; h = Math.max(1.2, h); hPrev = h;
        let lo = 0, hi = 0;   // the opening in this column: from lo to hi above the ground
        for (const [oc, ow, sill] of open) { const d = Math.abs(c - oc); if (d < ow / 2) { const spring = sill + (sill ? 3.2 : 2.6); lo = sill; hi = spring + Math.sqrt((ow / 2) ** 2 - d * d); } }
        const gl = 0.6;   // (the column's foot is below the ground by this)
        if (hi > 0 && hi < h - 0.5) {
          if (lo > 0) flint.push(box(step + 0.02, lo + gl, T, x, g + (lo + gl) / 2, z, ry));
          flint.push(box(step + 0.02, h - hi, T, x, g + gl + hi + (h - hi) / 2, z, ry));
          stone.push(box(step + 0.04, 0.25, T + 0.06, x, g + gl + hi + 0.12, z, ry));   // the arch's dressed stone
        } else if (hi > 0) { if (lo > 0) flint.push(box(step + 0.02, lo + gl, T, x, g + (lo + gl) / 2, z, ry)); }
        else flint.push(box(step + 0.02, h + gl, T, x, g + (h + gl) / 2, z, ry));
        // collision: a doorway (no sill) is a gap you can walk through
        const solid = !(hi > 0 && lo === 0);
        if (solid && solidFrom === null) solidFrom = s; if (!solid && solidFrom !== null) { flush(solidFrom, s); solidFrom = null; }
      }
      if (solidFrom !== null) flush(solidFrom, l);
      // fallen blocks at the foot
      for (let k = 0; k < Math.floor(l / 4); k++) { const s = R() * l, o = (R() < 0.5 ? -1 : 1) * (1.4 + R() * 1.5), x = x0 + ux * s - uz * o, z = z0 + uz * s + ux * o, q = 0.4 + R() * 0.5; flint.push(box(q * 1.4, q, q, x, ground(x, z) + q / 2 - 0.1, z, R() * 3)); }
    }
    (this.G.tiles.extraFootprints ||= []).push(...foot);
    lm.hand = true;
    return this.group([[M.flint, flint], [M.stone, stone]], 'Abbey Ruins');
  }
  // ---------------------------------------------------------------- the Abbey Gateway
  gateway(lm) {
    const M = this.mats(), b = obb(lm.ring), base = lm.base - 0.4, H = 10.5, grp = new THREE.Group(); grp.name = 'The Abbey Gateway';
    grp.position.set(b.cx, base, b.cz); grp.rotation.y = -b.a;
    const L = b.L, W = b.W, aw = 4.2, ah = 6.2, stone = [], dark = [];
    // the body with a pointed carriage arch through it (along its width)
    const sh = new THREE.Shape(); sh.moveTo(-L / 2, 0); sh.lineTo(-aw / 2, 0); sh.lineTo(-aw / 2, ah - aw * 0.75);
    sh.quadraticCurveTo(-aw / 2, ah - 0.3, 0, ah); sh.quadraticCurveTo(aw / 2, ah - 0.3, aw / 2, ah - aw * 0.75); sh.lineTo(aw / 2, 0); sh.lineTo(L / 2, 0); sh.lineTo(L / 2, H); sh.lineTo(-L / 2, H); sh.closePath();
    const body = new THREE.ExtrudeGeometry(sh, { depth: W, bevelEnabled: false, curveSegments: 10 }).translate(0, 0, -W / 2).toNonIndexed();
    const p = body.attributes.position, uvA = new Float32Array(p.count * 2); for (let i = 0; i < p.count; i++) { uvA[i * 2] = p.getX(i) + p.getZ(i); uvA[i * 2 + 1] = p.getY(i); }
    body.setAttribute('uv', new THREE.BufferAttribute(uvA, 2)); body.computeVertexNormals(); stone.push(body);
    const ring = [[-L / 2, -W / 2], [L / 2, -W / 2], [L / 2, W / 2], [-L / 2, W / 2]];
    stone.push(...crenels(ring, H, { w: 0.8, gap: 0.6, h: 0.9, t: 0.5 }));
    stone.push(box(L + 0.3, 0.35, W + 0.3, 0, H - 1.6, 0));   // the string course
    // corner turrets with pinnacles; gothic windows on the upper floor, a niche over the arch
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) { stone.push(prism(0.9, H + 2.2, sx * L / 2, (H + 2.2) / 2, sz * W / 2, 8)); stone.push(cone(0.9, 2.2, sx * L / 2, H + 3.3, sz * W / 2, 8)); }
    for (const sz of [-1, 1]) {
      for (const sx of [-1, 1]) { dark.push(box(1.2, 2.6, 0.06, sx * (aw / 2 + 2.2), 7.6, sz * (W / 2 + 0.02))); dark.push(cone(0.6, 0.9, sx * (aw / 2 + 2.2), 9.3, sz * (W / 2 + 0.02), 4, Math.PI / 4)); }
      dark.push(box(1.1, 1.8, 0.06, 0, 8.0, sz * (W / 2 + 0.02)));
    }
    const g = this.group([[M.bath, stone], [M.dark, dark]], 'gateway'); [...g.children].forEach(c => grp.add(c));
    return grp;
  }
  // ---------------------------------------------------------------- the glass towers
  tower(lm, mat, H, extra) {
    const M = this.mats(), ring = lm.ring, base = lm.base - 0.4, top = base + H;
    const glass = [walls(ring, base, top)], white = [], roof = [cap(ring, top)], steel = [];
    // a plant room on the roof
    const b = obb(ring); roof.push(box(b.L * 0.4, 3.5, b.W * 0.4, b.cx, top + 1.75, b.cz, -b.a));
    extra?.({ ring, base, top, b, glass, white, steel, roof });
    return this.group([[mat, glass], [M.white, white], [M.steel, steel], [M.roof, roof]], lm.name);
  }
  thamesTower(lm) {
    // 1970s tower reclad in glass, its fins run up past the roof into an open crown
    return this.tower(lm, this.mats().thames, 66, ({ ring, base, top, white }) => {
      for (let i = 0; i < ring.length; i++) {
        const [x0, z0] = ring[i], [x1, z1] = ring[(i + 1) % ring.length], l = Math.hypot(x1 - x0, z1 - z0), [nx, nz] = edgeOut(ring, i), ux = (x1 - x0) / l, uz = (z1 - z0) / l, ry = -Math.atan2(uz, ux);
        for (let s = 1.5; s < l - 0.5; s += 3) white.push(box(0.22, top - base + 5, 0.7, x0 + ux * s + nx * 0.35, base + (top - base + 5) / 2, z0 + uz * s + nz * 0.35, ry));
        white.push(box(l, 0.5, 0.8, (x0 + x1) / 2 + nx * 0.4, top + 4.75, (z0 + z1) / 2 + nz * 0.4, ry));   // the crown's rim
        white.push(box(l, 4.2, 0.08, (x0 + x1) / 2 + nx * 0.02, base + 2.1, (z0 + z1) / 2 + nz * 0.02, ry)); // the lobby's frame
      }
    });
  }
  blade(lm) {
    // the tallest in town: blue glass, and the steel blade of its spire rising from one end of the roof
    return this.tower(lm, this.mats().blade, 57.5, ({ top, b, steel, white }) => {
      const sx = b.cx + b.ux * b.L * 0.28, sz = b.cz + b.uz * b.L * 0.28, h = 27, ry = -b.a;
      const sh = new THREE.Shape(); sh.moveTo(-b.L * 0.3, 0); sh.lineTo(b.L * 0.12, 0); sh.lineTo(b.L * 0.02, h); sh.closePath();
      const fin = new THREE.ExtrudeGeometry(sh, { depth: 0.8, bevelEnabled: false }).translate(0, 0, -0.4).toNonIndexed(); fin.computeVertexNormals();
      const p = fin.attributes.position, uvA = new Float32Array(p.count * 2); for (let i = 0; i < p.count; i++) { uvA[i * 2] = p.getX(i); uvA[i * 2 + 1] = p.getY(i); } fin.setAttribute('uv', new THREE.BufferAttribute(uvA, 2));
      fin.rotateY(ry); fin.translate(sx, top, sz); steel.push(fin);
      steel.push(prism(0.25, 8, sx + b.ux * b.L * 0.02, top + h + 4, sz + b.uz * b.L * 0.02, 6));
      white.push(box(b.L + 0.4, 0.8, b.W + 0.4, b.cx, top + 0.4, b.cz, ry));
    });
  }
  verto(lm) { return this.tower(lm, this.mats().verto, 56, ({ top, b, white }) => white.push(box(b.L + 0.6, 1.2, b.W + 0.6, b.cx, top + 0.6, b.cz, -b.a))); }
  forburyPlace(lm) { return this.tower(lm, this.mats().forbury, 45.5); }
  stationHill(lm) {
    const tall = lm.name === 'Station Hill Tower';
    return this.tower(lm, tall ? this.mats().hill : this.mats().hillOffice, tall ? 74 : 46, ({ ring, base, top, white }) => {
      if (!tall) return;
      // balconies: white slab edges every other floor
      for (let y = base + 6.2; y < top - 1; y += 6.2) white.push(walls(ring.map(([x, z]) => { const [cx, cz] = ctr(ring), d = Math.hypot(x - cx, z - cz) || 1; return [x + (x - cx) / d * 0.6, z + (z - cz) / d * 0.6]; }), y, y + 0.3));
    });
  }
}
