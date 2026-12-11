// HMP Shinfield (v0.95): a working Category B prison on open farmland south of Reading, off the road to Shinfield
// (the site found in the map's own land cover and heights: tools/prison/find_site.mjs).
//  - outside: the 5.2 m perimeter wall in concrete panels with its anti-climb pipe and coils of razor wire, the sterile
//    zone, then the inner weldmesh fence (4.5 m, razor wire on top); CCTV on poles and on the wall, every camera
//    panning, its red light blinking; floodlights for the night; the vehicle lock's steel gates; the visitors' car park
//  - buildings: the gatehouse (the visitors' entrance: reception, the visits hall, the holding room, the officers'
//    office: interiorPlan.js prisongate), the cell wing (two landings, 56 cells: prisonwing), healthcare, the workshops
//    and the kitchen; the exercise yard in its own fence
//  - people: prison officers (white shirts, black trousers), dog handlers walking German Shepherds round the outside
//    of the wall and through the sterile zone, prisoners in grey walking the yard, in the cells, at the visits tables
//  - you can book a visit at reception (09:00 to 20:00) and sit with one of the men inside till the officer calls time
//  - nicked with three stars or more, you're remanded here (wanted.js): three, processed in the holding room and bailed
//    at the gate; four or five, a night in a cell and out in the morning. The doors stay locked till then.
// Local frame: u along the front (ax), v into the site (ay), from the compound's centre; the front wall's at v = -D/2.
import * as THREE from 'three/webgpu';
import { People } from './characters.js';
import { Counter } from './counter.js';

export const PRISON = { name: 'HMP Shinfield', x: -5097, z: 3273, heading: 0, L: 170, D: 130, base: 40.4, road: [-5127, 3170] };
const HL = PRISON.L / 2, HD = PRISON.D / 2, WALL_H = 6.5, FENCE_H = 4.5, ZONE = 8;
// the buildings: [kind, name, u0, v0 (front-left corner), W along u, D along v, height, enterable]
export const BUILDINGS = [
  ['prisongate', 'HMP Shinfield, gatehouse', -15, -HD, 30, 18, 7.5, true],
  ['prisonwing', 'HMP Shinfield, A wing', -30, 5, 48, 16, 7.2, true],
  ['block', 'Healthcare', 35, -40, 24, 14, 6.5, false],
  ['block', 'Workshops', -72, 22, 28, 18, 6.0, false],
  ['block', 'Kitchen and servery', 30, 34, 24, 14, 6.0, false],
];
export const YARD = { u0: 30, v0: -12, u1: 72, v1: 22 };
export const VISIT_HOURS = [9, 20];
export const INMATES = [
  ['Tyrone Banks', 'eighteen months for burglary'], ['Marcus "Mouse" Reid', 'six months for handling stolen goods'],
  ['Dean Fowler', 'two years for GBH'], ['Kyle Spencer', 'on remand, waiting for his trial'],
];
const rnd = (a, b) => a + Math.random() * (b - a);
const mulberry = a => () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
// (the uniforms: drawn as the street's procedural people, not the textured citizens, so their colours show; a man's
// look is drawn again until it's a man's, as the look's face and hair go with it)
const lookOf = (R, o, male) => { let L; for (let k = 0; k < 12; k++) { L = People.randomLook(R, o); if (!male || !L.female) break; } return L; };
const LOOKS = {
  officer: R => ({ ...lookOf(R, { work: true }), citizen: null, top: 0xf1f1ee, legs: 0x15171b, cap: false, hood: false, bag: false, umbrella: 0, carrier: false, hiVis: false }),
  handler: R => ({ ...lookOf(R, { work: true }, true), citizen: null, top: 0x1f2530, legs: 0x15171b, cap: true, hood: false, bag: false, umbrella: 0, carrier: false, hiVis: false }),
  inmate: R => ({ ...lookOf(R, {}, true), citizen: null, top: 0x7d8590, legs: 0x6f7680, cap: false, hood: false, bag: false, umbrella: 0, carrier: false, hiVis: false }),
  visitor: R => ({ ...People.randomLook(R), umbrella: 0, carrier: false }),
};

// local (u, v) <-> world (x, z)
export function toWorld(u, v, P = PRISON) { const c = Math.cos(P.heading), s = Math.sin(P.heading); return [P.x + c * u - s * v, P.z + s * u + c * v]; }
export function toLocal(x, z, P = PRISON) { const c = Math.cos(P.heading), s = Math.sin(P.heading), dx = x - P.x, dz = z - P.z; return [dx * c + dz * s, -dx * s + dz * c]; }
// the walls' and fences' runs: [u0, v0, u1, v1, kind]; the front wall stops at the gatehouse, the vehicle gates are in it
export function perimeter() {
  const W = [], F = [];
  W.push([-HL, -HD, -15, -HD, 'wall'], [15, -HD, 20, -HD, 'wall'], [20, -HD, 28, -HD, 'gate'], [28, -HD, HL, -HD, 'wall'], [HL, -HD, HL, HD, 'wall'], [HL, HD, -HL, HD, 'wall'], [-HL, HD, -HL, -HD, 'wall']);
  const fu = HL - ZONE, fv = HD - ZONE;
  F.push([-fu, -fv, -15, -fv, 'fence'], [15, -fv, 20, -fv, 'fence'], [20, -fv, 28, -fv, 'fgate'], [28, -fv, fu, -fv, 'fence'], [fu, -fv, fu, fv, 'fence'], [fu, fv, -fu, fv, 'fence'], [-fu, fv, -fu, -fv, 'fence']);
  return { W, F };
}
// collision: each run cut into pieces of at most 10 m (tiles.js checks a footprint's corners against the search box)
export function footprints(base = PRISON.base) {
  const out = [], { W, F } = perimeter();
  const quad = (u0, v0, u1, v1, t, top) => {
    const du = u1 - u0, dv = v1 - v0, L = Math.hypot(du, dv), n = Math.max(1, Math.ceil(L / 10));
    for (let k = 0; k < n; k++) {
      const a = k / n, b = (k + 1) / n, nu = -dv / L * t / 2, nv = du / L * t / 2;
      const p = [[u0 + du * a + nu, v0 + dv * a + nv], [u0 + du * b + nu, v0 + dv * b + nv], [u0 + du * b - nu, v0 + dv * b - nv], [u0 + du * a - nu, v0 + dv * a - nv]].map(([u, v]) => toWorld(u, v));
      out.push({ pts: new Float32Array(p.flat()), top: base + top, base: base - 2, prison: true });
    }
  };
  for (const [u0, v0, u1, v1] of W) quad(u0, v0, u1, v1, 0.6, WALL_H);
  for (const [u0, v0, u1, v1] of F) quad(u0, v0, u1, v1, 0.3, FENCE_H);
  for (const [, , u0, v0, w, d, h] of BUILDINGS) for (let k = 0; k < Math.ceil(w / 10); k++) {   // (buildings as strips, for the same reason)
    const a = u0 + k * w / Math.ceil(w / 10), b = u0 + (k + 1) * w / Math.ceil(w / 10);
    out.push({ pts: new Float32Array([[a, v0], [b, v0], [b, v0 + d], [a, v0 + d]].flatMap(([u, v]) => toWorld(u, v))), top: base + h, base: base - 2, prison: true });
  }
  const Y = YARD;
  for (const [u0, v0, u1, v1] of [[Y.u0, Y.v0, Y.u1, Y.v0], [Y.u1, Y.v0, Y.u1, Y.v1], [Y.u1, Y.v1, Y.u0, Y.v1], [Y.u0, Y.v1, Y.u0, Y.v0 + 3]]) quad(u0, v0, u1, v1, 0.25, 4);
  return out;
}
// the interiors' site records (interiors.js), at the prison's own level
export function sites(base = PRISON.base) {
  const ax = [Math.cos(PRISON.heading), Math.sin(PRISON.heading)], ay = [-Math.sin(PRISON.heading), Math.cos(PRISON.heading)];
  return BUILDINGS.filter(b => b[7]).map(([kind, name, u0, v0, W, D, h], i) => {
    const [ox, oz] = toWorld(u0, v0), doorX = kind === 'prisongate' ? 6 : 3, [dx, dz] = toWorld(u0 + doorX, v0);
    return { id: 9100 + i, kind, name, street: 'Shinfield Road', district: 'Shinfield', prison: true, base, wall: h, lv: kind === 'prisonwing' ? 2 : 1, lvT: kind === 'prisonwing' ? 2 : 1,
      floorH: kind === 'prisonwing' ? 3.2 : 3.4, o: [ox, oz], ax, ay, W, D, doorX, door: { x: dx, z: dz, wall: 0.35, heading: Math.atan2(-ay[1], -ay[0]) }, seed: 7731 + i };
  });
}
// a concertina coil of razor wire along a run, as line segments: a helix of radius r about the line at height y
export function coil(u0, v0, u1, v1, y, r, out) {
  const L = Math.hypot(u1 - u0, v1 - v0), ux = (u1 - u0) / L, uv = (v1 - v0) / L, nx = -uv, nv = ux, turns = L / 0.22, seg = 10;
  let prev = null;
  for (let i = 0; i <= turns * seg; i++) {
    const t = i / seg, a = t * Math.PI * 2, s = Math.min(L, t * 0.22), px = u0 + ux * s + nx * Math.cos(a) * r, pv = v0 + uv * s + nv * Math.cos(a) * r, py = y + Math.sin(a) * r;
    const p = [px, py, pv]; if (prev) out.push(...prev, ...p); prev = p;
  }
}

export class Prison {
  constructor(G) {
    this.G = G; this.built = false; this.registered = false; this.group = new THREE.Group(); this.group.name = 'HMP Shinfield'; G.scene.add(this.group);
    this.people = []; this.dogs = []; this.cams = []; this.lights = []; this.custody = null; this.visit = null; this.counter = new Counter(G); this.R = mulberry(7731);
    this.peopleIn = this.peopleIn.bind(this);
  }
  // ---------------------------------------------------------------- the sites and the collision, from the start
  register() {
    const G = this.G; if (this.registered || !G.interiors?.ready || !G.tiles) return;
    this.registered = true;
    G.interiors.addSites(sites());
    (G.tiles.extraFootprints ||= []).push(...footprints());
  }
  site(kind) { return this.G.interiors?.sites.find(s => s.prison && s.kind === kind); }
  // ---------------------------------------------------------------- the build, once you're near and the ground's in
  ground(u, v) { const [x, z] = toWorld(u, v); return this.G.tiles.terrain?.(x, z); }
  build() {
    const G = this.G;
    for (const [u, v] of [[-HL, -HD], [HL, -HD], [HL, HD], [-HL, HD], [0, 0]]) if (this.ground(u, v) == null) return false;
    this.built = true;
    const B = PRISON.base, M = (c, o = {}) => new THREE.MeshStandardNodeMaterial({ color: c, roughness: 0.8, ...o });
    const mat = { wall: M(0xbab5a8, { roughness: 0.92 }), pipe: M(0x4a4e54, { roughness: 0.5, metalness: 0.3 }), post: M(0x56606a, { roughness: 0.5, metalness: 0.4 }),
      brick: M(0x8b5440, { roughness: 0.95 }), roof: M(0x3a3e44), trim: M(0xd9d6cc), steel: M(0x4f5964, { roughness: 0.45, metalness: 0.5 }), dark: M(0x1a2028, { roughness: 0.3 }),
      tarmac: M(0x2f3134, { roughness: 0.95 }), line: M(0xe8e6dc), lens: new THREE.MeshBasicNodeMaterial({ color: 0x0a0a0a }), led: new THREE.MeshBasicNodeMaterial({ color: 0xff2020 }),
      lamp: new THREE.MeshBasicNodeMaterial({ color: 0xfff1c8 }), sign: M(0x1f2d4a) };
    mat.mesh = new THREE.MeshStandardNodeMaterial({ map: this.meshTexture(), color: 0xb8c0c6, roughness: 0.5, metalness: 0.5, transparent: true, alphaTest: 0.4, side: THREE.DoubleSide });
    this.mat = mat;
    const g = this.group, box = (m, w, h, d, x, y, z, ry = 0, parent = g) => { const o = new THREE.Mesh(this.unit ||= new THREE.BoxGeometry(1, 1, 1), m); o.scale.set(w, h, d); o.position.set(x, y, z); o.rotation.y = ry; o.castShadow = o.receiveShadow = true; parent.add(o); return o; };
    const at = (u, v, y = 0) => { const [x, z] = toWorld(u, v); return [x, (this.ground(u, v) ?? B) + y, z]; };
    const runYaw = (u0, v0, u1, v1) => { const [x0, z0] = toWorld(u0, v0), [x1, z1] = toWorld(u1, v1); return -Math.atan2(z1 - z0, x1 - x0); };
    const wire = [];
    // the wall, its pipe and wire; the vehicle lock's gates
    const { W, F } = perimeter();
    for (const [u0, v0, u1, v1, kind] of W) {
      const L = Math.hypot(u1 - u0, v1 - v0), n = Math.max(1, Math.round(L / 6)), yaw = runYaw(u0, v0, u1, v1);
      for (let k = 0; k < n; k++) {
        const u = u0 + (u1 - u0) * (k + 0.5) / n, v = v0 + (v1 - v0) * (k + 0.5) / n, [x, y, z] = at(u, v), l = L / n + 0.02;
        if (kind === 'gate') { box(mat.steel, l, WALL_H, 0.25, x, y + WALL_H / 2, z, yaw); for (let q = 0; q < 6; q++) box(mat.post, 0.08, WALL_H - 0.4, 0.32, x + Math.cos(-yaw) * (-l / 2 + 0.4 + q * (l - 0.8) / 5), y + WALL_H / 2, z + Math.sin(-yaw) * (-l / 2 + 0.4 + q * (l - 0.8) / 5), yaw); continue; }
        box(mat.wall, l, WALL_H, 0.45, x, y + WALL_H / 2, z, yaw);
        const pipe = new THREE.Mesh(this.pipeGeo ||= new THREE.CylinderGeometry(0.33, 0.33, 1, 12).rotateZ(Math.PI / 2), mat.pipe); pipe.scale.set(l, 1, 1); pipe.position.set(x, y + WALL_H + 0.25, z); pipe.rotation.y = yaw; g.add(pipe);
      }
      wire.push({ u0, v0, u1, v1, y: WALL_H + 0.95, r: 0.32 });
    }
    // the inner fence: weldmesh panels between posts, razor wire on top; its own vehicle gate
    for (const [u0, v0, u1, v1, kind] of F) {
      const L = Math.hypot(u1 - u0, v1 - v0), n = Math.max(1, Math.round(L / 3)), yaw = runYaw(u0, v0, u1, v1);
      for (let k = 0; k < n; k++) {
        const u = u0 + (u1 - u0) * (k + 0.5) / n, v = v0 + (v1 - v0) * (k + 0.5) / n, [x, y, z] = at(u, v), l = L / n;
        const p = new THREE.Mesh(this.panelGeo ||= new THREE.PlaneGeometry(1, 1), kind === 'fgate' ? mat.steel : mat.mesh); p.scale.set(l, FENCE_H, 1); p.position.set(x, y + FENCE_H / 2, z); p.rotation.y = yaw; g.add(p);
        const [px, py, pz] = at(u0 + (u1 - u0) * k / n, v0 + (v1 - v0) * k / n); box(mat.post, 0.1, FENCE_H + 0.3, 0.1, px, py + (FENCE_H + 0.3) / 2, pz);
      }
      wire.push({ u0, v0, u1, v1, y: FENCE_H + 0.35, r: 0.3 });
    }
    // the exercise yard's fence (no wire)
    const Y = YARD;
    for (const [u0, v0, u1, v1] of [[Y.u0, Y.v0, Y.u1, Y.v0], [Y.u1, Y.v0, Y.u1, Y.v1], [Y.u1, Y.v1, Y.u0, Y.v1], [Y.u0, Y.v1, Y.u0, Y.v0]]) {
      const L = Math.hypot(u1 - u0, v1 - v0), n = Math.max(1, Math.round(L / 3)), yaw = runYaw(u0, v0, u1, v1);
      for (let k = 0; k < n; k++) { const [x, y, z] = at(u0 + (u1 - u0) * (k + 0.5) / n, v0 + (v1 - v0) * (k + 0.5) / n); const p = new THREE.Mesh(this.panelGeo, mat.mesh); p.scale.set(L / n, 4, 1); p.position.set(x, y + 2, z); p.rotation.y = yaw; g.add(p); }
    }
    // the razor wire, every coil as one set of line segments following the ground
    const pts = [];
    for (const w of wire) {
      const seg = []; coil(w.u0, w.v0, w.u1, w.v1, 0, w.r, seg);
      for (let i = 0; i < seg.length; i += 3) { const [x, z] = toWorld(seg[i], seg[i + 2]); pts.push(x, (this.ground(seg[i], seg[i + 2]) ?? B) + w.y + seg[i + 1], z); }
    }
    const wg = new THREE.BufferGeometry(); wg.setAttribute('position', new THREE.Float32BufferAttribute(pts, 3));
    g.add(Object.assign(new THREE.LineSegments(wg, new THREE.LineBasicNodeMaterial({ color: 0xc8ccd0 })), { frustumCulled: false, name: 'razor wire' }));
    // the buildings
    for (const [kind, name, u0, v0, w, d, h] of BUILDINGS) this.building(kind, name, u0, v0, w, d, h, box, at, mat);
    // the car park and the drive in, off the road
    const [rx, rz] = PRISON.road, [ru, rv] = toLocal(rx, rz), cu = Math.max(-60, Math.min(-20, ru));
    { const v0 = Math.min(rv, -HD - 2), v1 = -HD - 1, [x, y, z] = at(cu, (v0 + v1) / 2); box(mat.tarmac, 40, 0.06, Math.abs(v1 - v0) + 2, x, y + 0.03, z, runYaw(0, 0, 1, 0));
      for (let k = 0; k < 8; k++) { const [lx, ly, lz] = at(cu - 18 + k * 5, v1 - 3); box(mat.line, 0.1, 0.07, 5, lx, ly + 0.04, lz, runYaw(0, 0, 1, 0)); } }
    // CCTV: on poles in the sterile zone and on the wall's corners and runs, every camera panning
    const camAt = [];
    for (const [u, v] of [[-HL + 3, -HD + 3], [HL - 3, -HD + 3], [HL - 3, HD - 3], [-HL + 3, HD - 3], [0, HD - 4], [-HL + 4, 0], [HL - 4, 0], [-45, -HD + 4], [45, -HD + 4], [0, -HD - 6], [30, -HD - 6]]) camAt.push([u, v, 6.5]);
    for (const [u, v] of [[(YARD.u0 + YARD.u1) / 2, YARD.v0 - 1], [YARD.u1 + 1, YARD.v1], [-30, 3], [18, 3]]) camAt.push([u, v, 5]);
    for (const [u, v, hgt] of camAt) {
      const [x, y, z] = at(u, v); box(mat.post, 0.14, hgt, 0.14, x, y + hgt / 2, z);
      const head = new THREE.Group(); head.position.set(x, y + hgt, z); g.add(head);
      box(mat.trim, 0.22, 0.2, 0.5, 0, 0, 0.18, 0, head); box(mat.lens, 0.12, 0.1, 0.04, 0, 0, 0.44, 0, head);
      const led = new THREE.Mesh(this.ledGeo ||= new THREE.SphereGeometry(0.03, 6, 4), mat.led); led.position.set(0.08, 0.07, 0.42); head.add(led);
      const [cx, cz] = toWorld(0, 0), face = Math.atan2(cx - x, cz - z);
      this.cams.push({ head, led, face, ph: this.R() * 6.28, sweep: 0.6 + this.R() * 0.5 });
    }
    // floodlights at the corners and down the sides
    for (const [u, v] of [[-HL + 2, -HD + 2], [HL - 2, -HD + 2], [HL - 2, HD - 2], [-HL + 2, HD - 2], [0, -HD + 12], [0, HD - 2], [-HL + 2, 0], [HL - 2, 0]]) {
      const [x, y, z] = at(u, v); box(mat.post, 0.22, 12, 0.22, x, y + 6, z);
      for (const s of [-1, 1]) { const l = new THREE.Mesh(this.lampGeo ||= new THREE.BoxGeometry(0.7, 0.35, 0.25), mat.lamp); l.position.set(x + s * 0.4, y + 12, z); g.add(l); this.lights.push(l); }
    }
    // the signs at the entrance
    const [sx, sy, sz] = at(-8, -HD - 4), sign = new THREE.Mesh(new THREE.PlaneGeometry(4.2, 1.4), new THREE.MeshBasicNodeMaterial({ map: this.signTexture('HMP SHINFIELD', 'Visitors · Main entrance') }));
    sign.position.set(sx, sy + 2.2, sz); sign.rotation.y = runYaw(0, 0, 1, 0) + Math.PI; g.add(sign);   // (facing the car park) box(mat.post, 0.12, 2.2, 0.12, sx - 1.8, sy + 1.1, sz); box(mat.post, 0.12, 2.2, 0.12, sx + 1.8, sy + 1.1, sz);
    for (const [u, v, t1, t2] of [[-HL - 1, -30, 'WARNING', 'Guard dogs patrol this area'], [HL + 1, 20, 'WARNING', 'Guard dogs patrol this area'], [40, -HD - 1, 'NO ENTRY', 'Authorised vehicles only']]) {
      const [x, y, z] = at(u, v), s2 = new THREE.Mesh(new THREE.PlaneGeometry(1.6, 1.0), new THREE.MeshBasicNodeMaterial({ map: this.signTexture(t1, t2, '#b3261e') })); s2.position.set(x, y + 1.6, z);
      const [cx, cz] = toWorld(u * 2, v * 2); s2.lookAt(cx, y + 1.6, cz); g.add(s2);
    }
    this.spawnPeople();
    return true;
  }
  building(kind, name, u0, v0, w, d, h, box, at, mat) {
    const g = this.group, [cx, cy, cz] = at(u0 + w / 2, v0 + d / 2), yaw = -Math.atan2(Math.sin(PRISON.heading), Math.cos(PRISON.heading)), base = PRISON.base;
    // the shell (the interiors draw the rooms inside it when you're in), a flat roof with a parapet
    box(mat.brick, w, h, d, cx, base + h / 2 - 0.3, cz, yaw);
    box(mat.roof, w + 0.4, 0.3, d + 0.4, cx, base + h, cz, yaw);
    { const [fx, fz] = toWorld(u0 + w / 2, v0 - 0.1); box(mat.trim, w + 0.5, 0.5, 0.25, fx, base + h + 0.2, fz, yaw); }
    // windows: barred slits in rows, both long sides (the gatehouse: proper windows at the front)
    const rows = Math.max(1, Math.floor((h - 1) / 3.2)), step = kind === 'prisonwing' ? 3 : 3.4, gateFront = kind === 'prisongate';
    for (const side of [0, 1]) for (let r = 0; r < rows; r++) for (let u = u0 + 1.5; u < u0 + w - 1; u += step) {
      if (gateFront && side === 0 && Math.abs(u - (u0 + 6)) < 2) continue;   // (the doors)
      const v = side ? v0 + d + 0.02 : v0 - 0.02, [x, z] = toWorld(u, v), y = base + 1.6 + r * 3.2;
      box(mat.dark, gateFront && side === 0 ? 1.6 : 0.55, gateFront && side === 0 ? 1.3 : 1.1, 0.06, x, y, z, yaw);
      if (!(gateFront && side === 0)) for (const o of [-0.15, 0, 0.15]) { const [bx, bz] = toWorld(u + o, side ? v + 0.04 : v - 0.04); box(mat.post, 0.03, 1.1, 0.03, bx, y, bz, yaw); }
    }
    if (kind === 'prisongate') {   // the entrance: glazed doors under a canopy, the crest panel
      const [dx, dz] = toWorld(u0 + 6, v0 - 0.05); box(mat.dark, 1.8, 2.4, 0.08, dx, base + 1.2, dz, yaw);
      const [kx, kz] = toWorld(u0 + 6, v0 - 1.3); box(mat.trim, 4, 0.25, 2.6, kx, base + 3.0, kz, yaw);
      const s = new THREE.Mesh(new THREE.PlaneGeometry(6, 1.1), new THREE.MeshBasicNodeMaterial({ map: this.signTexture('HMP SHINFIELD', 'Visits entrance') })); const [ex, ez] = toWorld(u0 + 16, v0 - 0.08); s.position.set(ex, base + 4.6, ez); s.rotation.y = yaw + Math.PI; g.add(s);
    }
  }
  meshTexture() {
    const cv = document.createElement('canvas'); cv.width = cv.height = 64; const c = cv.getContext('2d');
    c.clearRect(0, 0, 64, 64); c.strokeStyle = '#ffffff'; c.lineWidth = 3;
    for (let k = 0; k <= 64; k += 16) { c.beginPath(); c.moveTo(k, 0); c.lineTo(k, 64); c.stroke(); }
    for (let k = 0; k <= 64; k += 8) { c.beginPath(); c.moveTo(0, k); c.lineTo(64, k); c.stroke(); }
    const t = new THREE.CanvasTexture(cv); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(16, 24); t.anisotropy = 4; return t;
  }
  signTexture(title, sub, bg = '#1f2d4a') {
    const cv = document.createElement('canvas'); cv.width = 512; cv.height = 160; const c = cv.getContext('2d');
    c.fillStyle = bg; c.fillRect(0, 0, 512, 160); c.strokeStyle = '#e9e6dc'; c.lineWidth = 6; c.strokeRect(8, 8, 496, 144);
    c.fillStyle = '#ffffff'; c.textAlign = 'center'; c.font = 'bold 54px GCSans,system-ui, sans-serif'; c.fillText(title, 256, 76, 470);
    c.font = '600 26px GCSans,system-ui, sans-serif'; c.fillText(sub, 256, 126, 470);
    const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; return t;
  }
  // ---------------------------------------------------------------- the people outside
  person(kind, u, v, extra = {}) {
    const R = this.R, [x, z] = toWorld(u, v), look = LOOKS[kind](R);
    const a = { id: 'prison-' + kind + '-' + this.people.length, kind, x, y: this.ground(u, v) ?? PRISON.base, z, heading: 0, base: 0, look, visible: true, speed: 0, speedNow: 0, t: R() * 9, phase: R() * 6, pose: 'idle', ...extra };
    this.people.push(a); return a;
  }
  spawnPeople() {
    const R = this.R;
    // the gate officer by the visitors' door
    this.person('officer', -9 + 3, -HD - 1.6, { heading: -Math.PI / 2, gate: true });
    // dog handlers: two round the outside of the wall, one through the sterile zone
    const loop = (off, dir, ph) => ({ route: [[-HL - off, -HD - off], [HL + off, -HD - off], [HL + off, HD + off], [-HL - off, HD + off]], dir, s: ph, speed: 1.25 });
    const H = [loop(5, 1, 0), loop(5, -1, 0.5), loop(-ZONE / 2, 1, 0.25)];
    for (const h of H) {
      const p = this.person('handler', 0, 0, { patrol: h });
      const dog = { key: 'dog', breed: 8.5 / 14, seed: R(), scale: 1.05, x: p.x, y: p.y, z: p.z, heading: 0, phase: 0, amp: 0, mode: 0, S: { draw: 140 }, handler: p, wag: 0.3 };
      p.dog = dog; this.dogs.push(dog);
    }
    // the yard: men walking laps, an officer watching
    const Y = YARD, laps = [[Y.u0 + 3, Y.v0 + 3], [Y.u1 - 3, Y.v0 + 3], [Y.u1 - 3, Y.v1 - 3], [Y.u0 + 3, Y.v1 - 3]];
    for (let k = 0; k < 10; k++) this.person('inmate', 0, 0, { patrol: { route: laps, dir: R() < 0.7 ? 1 : -1, s: k / 10 + R() * 0.05, speed: 0.9 + R() * 0.4 } });
    this.person('officer', Y.u0 + 1.5, Y.v0 + 1.5, { heading: 0.8 });
  }
  // a point a fraction s of the way round a closed route
  along(route, s) {
    const segs = route.map((p, i) => [p, route[(i + 1) % route.length]]), lens = segs.map(([a, b]) => Math.hypot(b[0] - a[0], b[1] - a[1])), L = lens.reduce((a, b) => a + b, 0);
    let d = ((s % 1) + 1) % 1 * L;
    for (let i = 0; i < segs.length; i++) { if (d <= lens[i]) { const [a, b] = segs[i], k = d / lens[i]; return [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, Math.atan2(b[1] - a[1], b[0] - a[0]), L]; } d -= lens[i]; }
    return [route[0][0], route[0][1], 0, L];
  }
  updatePeople(dt) {
    for (const a of this.people) {
      a.t += dt;
      const P = a.patrol;
      if (P) {
        const [, , , L] = this.along(P.route, 0); P.s += P.dir * P.speed * dt / L;
        const [u, v, hd] = this.along(P.route, P.s), [x, z] = toWorld(u, v);
        a.x = x; a.z = z; a.y = this.ground(u, v) ?? a.y; a.heading = hd + PRISON.heading + (P.dir < 0 ? Math.PI : 0);
        a.pose = 'walk'; a.speedNow = P.speed; a.phase = (a.phase + dt * 3.4 * P.speed) % 6.283;
        if (a.dog) {   // the dog at heel, on the wall side, half a pace ahead
          const D = a.dog, s = P.dir, ox = Math.cos(a.heading) * 0.5 - Math.sin(a.heading) * 0.8 * s, oz = Math.sin(a.heading) * 0.5 + Math.cos(a.heading) * 0.8 * s;
          D.x = a.x + ox; D.z = a.z + oz; D.y = this.G.tiles.terrain?.(D.x, D.z) ?? a.y; D.heading = a.heading; D.phase = (D.phase + dt * P.speed * 4.2) % 6.283; D.amp = 0.6; D.mode = 0; D.wag = 0.3 + 0.2 * Math.sin(a.t * 3);
        }
      } else { a.pose = 'idle'; a.speedNow = 0; }
    }
  }
  // ---------------------------------------------------------------- the people inside (interiors.js draws them)
  peopleIn(b) {
    if (b.prisonPeople) return b.prisonPeople;
    const s = b.site, P = b.plan.prison, R = mulberry(s.seed), I = this.G.interiors, out = [];
    const head = (dx, dy) => Math.atan2(s.ax[1] * dx + s.ay[1] * dy, s.ax[0] * dx + s.ay[0] * dy);
    const put = (kind, sp, extra = {}, lv = 0) => { const look = LOOKS[kind](R), [x, z] = I.toWorld(s, sp.x, sp.y), h = head(sp.dx ?? 0, sp.dy ?? 1), fl = b.floor0 + (b.plan.levels[lv]?.h || 0);
      const a = { id: `prison-in-${s.id}-${out.length}`, kind, x, y: extra.seated ? fl + 0.45 - 0.87 * (look.h || 1) : fl, z, heading: h, base: h, look, visible: true, speed: 0, speedNow: 0, t: R() * 9, phase: R() * 6, pose: extra.seated ? 'seated' : 'idle', lx: sp.x, ly: sp.y, lv, ...extra };
      out.push(a); return a; };
    if (!P) return (b.prisonPeople = out);
    if (s.kind === 'prisongate') {
      put('officer', P.desk, { staff: true, desk: true }); put('officer', P.officeOfficer, { staff: true }); put('officer', P.visitsOfficer, { staff: true, visits: true }); put('officer', P.holdingOfficer, { staff: true });
      P.tables.forEach((t, k) => { if (k % 2 === 0) { put('inmate', t.inmate, { seated: true, tableInmate: k }); put('visitor', t.visitor, { seated: true }); } });
      put('inmate', P.holdingBench, { seated: true, detainee: true });
    } else {
      put('officer', P.station, { staff: true });
      for (let lv = 0; lv < 2; lv++) { const o = put('officer', { x: 10, y: (P.yc0 + P.yc1) / 2, dx: 1, dy: 0 }, { staff: true, landing: { x0: P.core + 1, x1: P.len - 1, y: (P.yc0 + P.yc1) / 2 } }, lv); o.pose = 'walk'; }
      for (const c of P.cells) if (R() < 0.45) put('inmate', { ...c.sit, dx: 1, dy: 0 }, { seated: R() < 0.7, cell: c.name }, c.lv);
    }
    return (b.prisonPeople = out);
  }
  updateInside(dt, b) {
    const I = this.G.interiors, s = b.site;
    for (const a of this.peopleIn(b)) {
      a.t += dt;
      if (a.landing) {   // officers walking the landing and back
        const L = a.landing, sp = 1.0, d = L.x1 - L.x0, k = (a.t * sp / d) % 2, u = k < 1 ? L.x0 + k * d : L.x1 - (k - 1) * d;
        [a.x, a.z] = I.toWorld(s, u, L.y); a.heading = Math.atan2(s.ax[1], s.ax[0]) + (k < 1 ? 0 : Math.PI); a.pose = 'walk'; a.speedNow = sp; a.phase = (a.phase + dt * 3.4) % 6.283;
      }
    }
  }
  // ---------------------------------------------------------------- the buttons inside
  near(IN, me, sp, r = 1.2) { const [lx, ly] = this.G.interiors.toLocal(IN.site, me.x, me.z); return Math.hypot(lx - sp.x, ly - sp.y) < r; }
  prompt(IN, me) {
    const P = IN.plan.prison; if (!P) return null;
    const G = this.G, C = this.custody, V = this.visit;
    if (V) return { text: 'Visiting…', act: 'none', busy: true };
    if (C) {
      if (C.stage === 'holding' && C.t > 18) return { text: 'You’re processed: go', act: 'prisonRelease' };
      if (C.stage === 'holding') return { text: `Being processed… ${Math.round(C.t / 18 * 100)}%`, act: 'none', busy: true };
      if (C.stage === 'cell' && C.cell && this.near(IN, me, C.cell.bed, 1.5)) return { text: 'Sleep till morning', act: 'prisonSleep' };
      return null;
    }
    if (IN.site.kind === 'prisongate' && this.near(IN, me, P.deskVisitor, 1.3)) {
      const h = G.world.hours(); if (h < VISIT_HOURS[0] || h >= VISIT_HOURS[1]) return { text: 'Visiting’s over for today', act: 'none' };
      return { text: 'Book a visit', act: 'prisonVisit' };
    }
    return null;
  }
  // the door out: locked while you're in custody, and the wing's (onto the yard) always
  exitLocked(IN) { return !!IN?.site.prison && (!!this.custody || IN.site.kind === 'prisonwing'); }
  act(p) {
    const G = this.G, I = G.interiors, IN = I.at(G.brothers.me);
    if (p.act === 'prisonVisit') { this.chooseVisit(IN); return true; }
    if (p.act === 'prisonRelease') { this.release('Processed and bailed'); return true; }
    if (p.act === 'prisonSleep') {
      I.fadeOut(() => { const h = G.world.hours(); G.world.s.t += (((7 - h) % 24 + 24) % 24 || 24) * 3600; G.brothers.me.hp = 100; this.release('Let out on bail in the morning, after a night in the cells'); });
      return true;
    }
    return false;
  }
  // ---------------------------------------------------------------- a visit
  chooseVisit(IN) {
    const G = this.G, me = G.brothers.me;
    this.counter.show({
      title: 'HMP Shinfield · visits', sub: 'Who are you here to see?',
      stats: () => ['Visiting 09:00–20:00'],
      rows: () => INMATES.map(([name, why], k) => ({ label: name, sub: why, price: '', wide: true, act: () => { this.startVisit(IN, k); return 'close'; } })),
      near: () => G.interiors.at(me) === IN,
    });
    const desk = this.peopleIn(IN).find(a => a.desk); if (desk) G.barks?.say?.(desk, 'prison_desk', { force: true });
  }
  startVisit(IN, k) {
    const G = this.G, I = G.interiors, me = G.brothers.me, P = IN.plan.prison, people = this.peopleIn(IN);
    const free = P.tables.findIndex((t, i) => !people.some(a => a.tableInmate === i)); const ti = free < 0 ? 1 : free, t = P.tables[ti];
    I.fadeOut(() => {
      const [x, z] = I.toWorld(IN.site, t.visitor.x, t.visitor.y - 0.25); me.x = x; me.z = z; me.heading = Math.atan2(IN.site.ay[1], IN.site.ay[0]);
      const look = LOOKS.inmate(mulberry(101 + k)), [ix, iz] = I.toWorld(IN.site, t.inmate.x, t.inmate.y), h = me.heading + Math.PI;
      const a = { id: 'prison-visit-inmate', kind: 'inmate', x: ix, y: IN.floor0 + 0.45 - 0.87 * (look.h || 1), z: iz, heading: h, base: h, look, visible: true, speed: 0, speedNow: 0, t: 0, phase: 0, pose: 'seated', visitInmate: true };
      people.push(a);
      this.visit = { IN, a, t: 0, next: 1.5, step: 0, name: INMATES[k][0] };
      G.hud?.toast?.(`Visiting ${INMATES[k][0]}`, 3);
    });
  }
  updateVisit(dt) {
    const V = this.visit; if (!V) return;
    const G = this.G; V.t += dt;
    if (V.t < V.next) return;
    // the conversation: him, you, him, you, him, then the officer calls time
    const order = ['visit_inmate', 'cal', 'visit_inmate', 'cal', 'visit_inmate', 'end'], what = order[V.step++];
    if (what === 'visit_inmate') { const t = G.barks?.line?.(V.a, 'visit_inmate'); if (t) G.hud?.toast?.(`${V.name}: “${t}”`, 4.5); }
    else if (what === 'cal') G.calVoice?.say?.('visit', { force: true });
    else if (what === 'end') {
      const o = this.peopleIn(V.IN).find(a => a.visits); const t = o && G.barks?.line?.(o, 'visit_end'); if (t) G.hud?.toast?.(`Officer: “${t}”`, 4);
      setTimeout(() => { const L = this.peopleIn(V.IN), i = L.indexOf(V.a); if (i >= 0) L.splice(i, 1); }, 2500);
      this.visit = null; G.world.s.t += 1800; return;
    }
    V.next = V.t + 4.6;
  }
  // ---------------------------------------------------------------- remand (wanted.js, nicked with three stars or more)
  remand(level) {
    const G = this.G;
    if (G.royale?.active || G.racing?.race || G.droneRace?.race) return false;
    const gate = this.site('prisongate'), wing = this.site('prisonwing'); if (!gate || !wing) return false;
    const B = G.brothers, me = B.me, v = B.vehicleOf(me);
    if (v) { v.player = false; v.parked = true; v.sp = 0; v.v = 0; v.camInside = false; if (v.ph) { v.ph.vx = v.ph.vz = v.ph.w = 0; } me.vehicle = null; }
    if (me.inside != null) { me.inside = null; G.interiors?.showVeg?.(); }
    const fee = 150 * level, paid = Math.min(me.cash ?? 0, fee); me.cash = Math.round(((me.cash ?? 0) - paid) * 100) / 100;
    this.custody = { stage: level >= 4 ? 'cell' : 'holding', level, t: 0, paid, site: level >= 4 ? wing : gate, placed: false };
    G.wanted?.clear?.(null);
    G.teleport(gate.dx, gate.dz);
    G.hud?.fade?.(`Nicked · remanded to ${PRISON.name}`);
    G.hud?.banner?.(`${level >= 4 ? 'Remanded in custody overnight' : 'Taken to the holding room to be processed'} · ${paid ? '£' + paid + ' fine' : 'no cash to fine you'}`, 'pursuit', 6);
    return true;
  }
  placeInCustody() {
    const G = this.G, C = this.custody, I = G.interiors, me = G.brothers.me, s = C.site, b = I.ensure(s), P = s.plan.prison;
    let lx, ly, lv = 0;
    if (C.stage === 'holding') { lx = P.holding.x; ly = P.holding.y; }
    else { const cells = P.cells.filter(c => !this.peopleIn(b).some(a => a.cell === c.name)); const c = cells[Math.floor(this.R() * cells.length)] || P.cells[0]; C.cell = c; lx = c.bed.x + 0.8; ly = c.bed.y; lv = c.lv; }
    me.inside = s.id; I.hideVeg(s);
    const [x, z] = I.toWorld(s, lx, ly); me.x = x; me.z = z; me.y = b.floor0 + (s.plan.levels[lv]?.h || 0);
    const o = this.peopleIn(b).find(a => a.staff); if (o) setTimeout(() => { const t = this.G.barks?.line?.(o, 'custody'); if (t) this.G.hud?.toast?.(`Officer: “${t}”`, 4); }, 1200);
    C.placed = true;
  }
  release(msg) {
    const G = this.G, me = G.brothers.me, gate = this.site('prisongate');
    this.custody = null;
    G.interiors.fadeOut(() => {
      me.inside = null; G.interiors?.showVeg?.();
      me.x = gate.dx; me.z = gate.dz; me.y = G.tiles.ground(me.x, me.z) ?? me.y;
      G.hud?.banner?.(`${msg} · ${PRISON.name}`, 'clear', 5);
    });
  }
  // ---------------------------------------------------------------- per frame
  update(dt) {
    const G = this.G, me = G.brothers?.me; if (!me) return;
    this.register();
    const [u, v] = toLocal(me.x, me.z), d = Math.hypot(u, v);
    if (!this.built && d < 700) this.build();
    if (this.custody && this.custody.placed && me.inside !== this.custody.site?.id) this.custody = null;
    const C = this.custody;
    if (C) { C.t += dt; if (!C.placed && !G._needGround) this.placeInCustody(); }
    this.updateVisit(dt);
    this.counter.update();
    if (!this.built) return;
    // (out of sight from inside its own buildings: the rooms are the interiors', and the shell's windows showed through)
    const inPrison = me.inside != null && G.interiors.byId.get(me.inside)?.prison;
    this.group.visible = d < 900 && !inPrison;
    if (d > 900) return;
    this.updatePeople(dt);
    const t = G.time || 0, night = G.U?.night?.value ?? 0;
    for (const c of this.cams) { c.head.rotation.y = c.face + Math.sin(t * 0.25 + c.ph) * c.sweep; c.led.visible = (t + c.ph) % 1.6 < 0.8; }
    for (const l of this.lights) l.visible = night > 0.35;
    // a warning from the handlers if you hang about at the foot of the wall
    if (!me.vehicle && !me.inside && Math.abs(Math.abs(u) - HL) < 2.5 && Math.abs(v) < HD + 2 || !me.vehicle && !me.inside && Math.abs(Math.abs(v) - HD) < 2.5 && Math.abs(u) < HL + 2 && !(v < 0 && Math.abs(u) < 16)) {
      if ((this._warnT = (this._warnT || 0) - dt) <= 0) { this._warnT = 8; const h = this.people.filter(a => a.dog).sort((a, b) => Math.hypot(a.x - me.x, a.z - me.z) - Math.hypot(b.x - me.x, b.z - me.z))[0]; if (h && Math.hypot(h.x - me.x, h.z - me.z) < 60) { const t2 = G.barks?.line?.(h, 'prison_warn'); if (t2) G.hud?.toast?.(`“${t2}”`, 3); } }
    }
  }
}
