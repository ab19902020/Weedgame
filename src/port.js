// (v1.5.2) North Bay Container Port: a working harbour on the north coast, east of Shurlock Bay Sands. A level concrete
// quay (the ground is levelled by island.js COASTAL_YARDS) with a container ship moored alongside under two
// ship-to-shore gantry cranes, a tight close-quarters maze of shipping containers stacked one to three high, the
// container stacks of the storage blocks behind, the harbour office by the gate, floodlight masts and a perimeter fence.
// The containers, the ship and the office are the owner's Meshy AI models, made fit for a phone by
// tools/coast/port_blender.py (about 600 triangles a container, drawn as three instanced meshes). Every container
// stack, the office and the fence are solid (tiles.extraFootprints).
// (v1.7.15) Five of them round the island now (island.js COASTAL_YARDS), each a Port of its own: the same yard, a
// different take on its layout (LAYOUTS: the maze turned end for end, stacks moved, taken away, put up a level or
// down, more of them dropped in where there's room), the models loaded once and shared.
import * as THREE from 'three/webgpu';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { COASTAL_YARDS, SEA_Y } from './island.js';

export const PORT = COASTAL_YARDS[0];
const CL = 6.06, CW = 2.44, CH = 2.59;          // a 20 ft ISO container (m)
const SHOW = 1500, SHOW_BOXES = 900;            // drawn within (m)

// ---------------------------------------------------------------- the layout, in the port's own frame
// u: along the quay (m, port.ax), v: inland from the port's centre (m); the quay edge is at v = -D/2.
// One container: [u, v, along v?, levels, colour seed]. The upper levels of a 'cross' stack turn 90 degrees.
export const MAZE = [
  // the open yard behind the cranes: a close-quarters maze, one to three high
  [-18, 0, 0, 1, 1], [-18, 0, 1, 2, 2, 'cross'],
  [-34, -12, 0, 2, 3], [-38.3, -7.9, 1, 1, 4],
  [-2, -12.3, 0, 1, 5], [-2, -9.8, 0, 2, 6],
  [-34, 10, 1, 2, 7], [-28.5, 15, 0, 1, 8],
  [-4, 8, 0, 1, 9], [2.6, 12.2, 1, 2, 10],
  [-18, -15.5, 0, 1, 11], [-9.5, -15.5, 0, 1, 12],
  [-21, 16, 0, 2, 13],
  [-46, -3.5, 1, 2, 14], [-46, 5.5, 1, 1, 15],
  [9.5, -2.5, 1, 1, 16], [9.5, 5, 1, 2, 17],
  [-27, -3.5, 1, 1, 18], [-9.5, 4, 1, 1, 19], [-28.5, 5, 0, 1, 20],
  [-11, -5.5, 0, 3, 21], [-41, 17.5, 0, 1, 22], [-48, -15, 0, 1, 23],
  [6, -16, 0, 1, 24],
];
// the storage blocks east of the maze: rows of stacks, two containers end to end, two or three high
function blocks() {
  const out = [];
  for (const u0 of [18.6, 37.6]) for (const v0 of [-17.5, 4.5]) for (let r = 0; r < 4; r++) for (let e = 0; e < 2; e++) {
    const u = u0 + e * (CL + 0.25), v = v0 + r * (CW + 0.12), h = 2 + ((Math.imul(r * 7 + e * 3 + (u0 | 0), 2654435761) >>> 0) % 2);
    out.push([u, v, 0, h, r * 3 + e + (v0 > 0 ? 11 : 0)]);
  }
  return out;
}
export const BLOCKS = blocks();
const OFFICE = { u: -40, v: 28.5, turn: 0 };
const GATE = 7;   // the gate's half width (m), on the inland fence at u = 0
const CRANES = [-22, 26];
// the Search & Destroy bomb sites (shipment.js): A in the maze, B in the storage blocks
export const SITES = { A: [-23, 8], B: [30, -2.6] };

// a hash for the colour of each container
const hash = n => ((Math.imul(n | 0, 2654435761) ^ 0x9e3779b9) >>> 0) / 4294967296;

// ---------------------------------------------------------------- (v1.7.15) the layouts
// 0 is North Bay's as it was. The others: mirrored (u to -u: the maze at the east end), and/or re-stacked from a seed:
// some stacks a level higher or lower, three taken out, four more dropped in where they leave a lane a man fits down
// (or sit end to end with a neighbour), clear of the bomb sites, the office, the gate's road and the cranes
const CL2 = 6.06, CW2 = 2.44;
const rectOf = ([u, v, a]) => [u - (a ? CW2 : CL2) / 2, u + (a ? CW2 : CL2) / 2, v - (a ? CL2 : CW2) / 2, v + (a ? CL2 : CW2) / 2];
export function stackFits(c, maze) {
  const r = rectOf(c);
  if (r[0] < -55 || r[1] > 12 || r[2] < -17.5 || r[3] > 23) return false;                 // the maze's part of the yard
  if (r[1] > -6.5 && r[0] < 6.5 && r[3] > 18) return false;                                 // the gate's road in
  if (r[0] < -33 && r[3] > 20) return false;                                                // the office
  for (const [su, sv] of Object.values(SITES)) if (Math.hypot(Math.max(r[0] - su, su - r[1], 0), Math.max(r[2] - sv, sv - r[3], 0)) < 3.5) return false;
  for (const [mu, mv] of [[-52, -20], [-52, 20], [12, -20], [12, 20], [-20, 33]]) if (Math.hypot(Math.max(r[0] - mu, mu - r[1], 0), Math.max(r[2] - mv, mv - r[3], 0)) < 1.5) return false;   // (the floodlight masts)
  for (const m of maze) {
    const b = rectOf(m), gu = Math.max(r[0] - b[1], b[0] - r[1]), gv = Math.max(r[2] - b[3], b[2] - r[3]);
    if (Math.max(gu, gv) < 1.25) return false;                                              // a lane between them, or nothing
  }
  return true;
}
function rng(seed) { let n = seed >>> 0 || 1; return () => (n = Math.imul(n ^ (n >>> 15), 2246822519) + 0x6d2b79f5 >>> 0, ((n ^ (n >>> 13)) >>> 0) / 4294967296); }
function restack(seed) {
  const r = rng(seed), maze = MAZE.map(m => [...m]);
  for (const m of maze) if (r() < 0.45) m[3] = m[5] === 'cross' ? 1 + Math.floor(r() * 2) : 1 + Math.floor(r() * 3);
  for (let k = 0; k < 3; k++) { const i = Math.floor(r() * maze.length); if (maze[i][5] !== 'cross') maze.splice(i, 1); }
  for (let added = 0, tries = 0; added < 4 && tries < 600; tries++) {
    const c = [Math.round((-50 + r() * 58) * 2) / 2, Math.round((-15.5 + r() * 36) * 2) / 2, r() < 0.5 ? 1 : 0, 1 + Math.floor(r() * 2), 200 + seed % 50 + added];
    if (stackFits(c, maze)) { maze.push(c); added++; }
  }
  return maze;
}
function blocksOf(seed) { return seed ? BLOCKS.map(([u, v, a, , k], i) => [u, v, a, 2 + (hash(seed * 31 + i) < 0.5 ? 1 : 0), k]) : BLOCKS; }
const LAYOUT_DEFS = [{ flip: 1, seed: 0 }, { flip: -1, seed: 0 }, { flip: 1, seed: 7 }, { flip: -1, seed: 19 }, { flip: 1, seed: 33 }];
export const LAYOUTS = LAYOUT_DEFS.map(({ flip, seed }) => {
  const f = flip, maze = seed ? restack(seed) : MAZE, blocks = blocksOf(seed);
  const mir = list => list.map(([u, ...rest]) => [u * f, ...rest]);
  return { flip: f, maze: mir(maze), blocks: mir(blocks), office: { ...OFFICE, u: OFFICE.u * f }, cranes: CRANES.map(u => u * f), sites: { A: [SITES.A[0] * f, SITES.A[1]], B: [SITES.B[0] * f, SITES.B[1]] } };
});
export const layoutOf = site => LAYOUTS[site?.layout || 0];
// the models, fetched once for every port
let MODELS = null;
function models() {
  if (MODELS) return MODELS;
  const L = new GLTFLoader(); L.setMeshoptDecoder(MeshoptDecoder);
  const get = f => new Promise((ok, no) => L.load('assets/port/' + f, ok, undefined, no));
  return (MODELS = Promise.all([get('containers.glb'), get('ship.glb'), get('office.glb')]));
}

export class Port {
  constructor(G, site = PORT) {
    this.G = G; this.site = site; this.L = layoutOf(site);
    const s = site;
    this.y = s.padY;
    this.rot = Math.atan2(-s.ax[1], s.ax[0]);
    this.group = new THREE.Group(); this.group.name = s.name;
    this.group.position.set(s.cx, this.y, s.cz); this.group.rotation.y = this.rot; this.group.visible = false;
    G.scene.add(this.group);
    this.loaded = false; this.loading = false; this.boxes = [];
    this.footprints = this.makeFootprints();
    if (G.tiles) (G.tiles.extraFootprints ||= []).push(...this.footprints);
  }
  // port frame (u, v) to the world (x, z)
  toWorld(u, v) { const s = this.site; return [s.cx + s.ax[0] * u - s.ay[0] * v, s.cz + s.ax[1] * u - s.ay[1] * v]; }
  quad(u0, u1, v0, v1, top, id, base = -1) {
    const c = [this.toWorld(u0, v0), this.toWorld(u1, v0), this.toWorld(u1, v1), this.toWorld(u0, v1)];
    return { id, pts: new Float32Array(c.flat()), base: this.y + base, top: this.y + top };
  }
  makeFootprints() {
    const out = [];
    // a footprint for each maze stack (a cross stack's turned upper boxes get their own)
    // (v1.6.3) a cross stack's turned boxes sit on the one under them: their footprint starts there (base), so the
    // overhang either side is open underneath; it was a wall down to the ground
    for (const [u, v, alongV, lv, , kind] of this.L.maze) {
      const hu = (alongV ? CW : CL) / 2 + 0.05, hv = (alongV ? CL : CW) / 2 + 0.05;   // (v1.6.5: + the stacking's untidiness)
      if (kind === 'cross') out.push(this.quad(u - hu, u + hu, v - hv, v + hv, (lv + 1) * CH, 'port', CH - 0.05));
      else out.push(this.quad(u - hu, u + hu, v - hv, v + hv, lv * CH, 'port'));
    }
    // (v1.6.3) the storage blocks stack by stack, each its own height (two or three high), widened to meet its
    // neighbours across the hand's-breadth gaps so their tops are one floor. It was one box over each whole block,
    // three high: an invisible wall a container tall on top of every two-high stack
    for (const [u, v, , lv] of this.L.blocks) out.push(this.quad(u - CL / 2 - 0.13, u + CL / 2 + 0.13, v - CW / 2 - 0.07, v + CW / 2 + 0.07, lv * CH, 'port'));
    const o = this.L.office; out.push(this.quad(o.u - 4.7, o.u + 4.7, o.v - 4.1, o.v + 4.1, 3.2, 'port'));
    // the fence: the inland side either side of the gate, and the two ends
    const W2 = this.site.W / 2, D2 = this.site.D / 2;
    out.push(this.quad(-W2, -GATE, D2 - 0.4, D2, 2.6, 'port'), this.quad(GATE, W2, D2 - 0.4, D2, 2.6, 'port'));
    out.push(this.quad(-W2, -W2 + 0.4, -D2 + 12, D2, 2.6, 'port'), this.quad(W2 - 0.4, W2, -D2 + 12, D2, 2.6, 'port'));
    // the cranes' legs
    for (const cu of this.L.cranes) for (const su of [-7, 7]) for (const v of [-33, -24]) out.push(this.quad(cu + su - 0.8, cu + su + 0.8, v - 1.4, v + 1.4, 28, 'port'));
    return out;
  }

  // ---------------------------------------------------------------- building
  load() {
    if (this.loading) return; this.loading = true;
    this.buildStatic();
    models().then(([c, ship, office]) => {
      this.buildContainers(c.scene);
      // (each port its own copy of the ship and the office; the geometry and materials shared)
      this.place(ship.scene.clone(), 0, -this.site.D / 2 - 1.6 - 13.9, SEA_Y - 3.2 - this.y, this.L.flip < 0 ? Math.PI : 0, true);
      this.place(office.scene.clone(), this.L.office.u, this.L.office.v, 0.05, this.L.office.turn, true);
      this.loaded = true;
    }).catch(e => console.warn('Port models', e));
  }
  place(obj, u, v, y, turn, shadow) {
    obj.position.set(u, y, v); obj.rotation.y = turn;
    obj.traverse(o => { if (o.isMesh) { o.castShadow = shadow; o.receiveShadow = true; } });
    this.group.add(obj);
  }
  // three instanced meshes, one a colour, every container in the maze and the blocks
  buildContainers(scene) {
    const kinds = [];
    scene.updateMatrixWorld(true);
    scene.traverse(o => { if (o.isMesh) kinds.push(o); });
    kinds.sort((a, b) => a.name.localeCompare(b.name));   // blue, red, yellow
    const all = [];
    for (const [u, v, alongV, lv, seed0, kind] of [...this.L.maze, ...this.L.blocks]) for (let l = 0; l < lv; l++) {
      const turn = (kind === 'cross' ? (alongV + l) % 2 : alongV) ? Math.PI / 2 : 0;
      const seed = seed0 + (this.site.layout ? this.site.id : 0);   // (each port's boxes their own colours; North Bay's as they were)
      const k = Math.floor(hash(seed * 13 + l * 7) * kinds.length);
      // a little untidiness: stacked boxes sit a few cm off true, and some are turned end for end
      const j = hash(seed * 31 + l) - 0.5;
      // (v1.6.5: half what it was, and the footprints below take in what's left: a box up to 10 cm proud of its
      // footprint was a box he walked and climbed into)
      all.push({ k, u: u + j * 0.06, v: v + j * 0.04, y: (kind === 'cross' ? l + 1 : l) * CH + 0.02, turn: turn + j * 0.012 + (hash(seed + l * 5) > 0.5 ? Math.PI : 0) });
    }
    const m = new THREE.Matrix4(), q = new THREE.Quaternion(), p = new THREE.Vector3(), one = new THREE.Vector3(1, 1, 1), up = new THREE.Vector3(0, 1, 0);
    kinds.forEach((src, k) => {
      const list = all.filter(c => c.k === k);
      let geo = src.geometry;
      if (!src.matrixWorld.equals(new THREE.Matrix4())) geo = geo.clone().applyMatrix4(src.matrixWorld);
      const im = new THREE.InstancedMesh(geo, src.material, list.length);
      list.forEach((c, i) => { q.setFromAxisAngle(up, c.turn); p.set(c.u, c.y, c.v); m.compose(p, q, one); im.setMatrixAt(i, m); });
      im.instanceMatrix.needsUpdate = true; im.computeBoundingSphere();
      im.castShadow = true; im.receiveShadow = true; im.name = 'port_' + src.name;
      this.group.add(im); this.boxes.push(im);
    });
    this.count = all.length;
  }
  buildStatic() {
    const P = this.site, g = this.group, W2 = P.W / 2, D2 = P.D / 2;
    // the yard's concrete: slabs, joints, worn lane markings, numbered bays
    const slab = new THREE.Mesh(new THREE.PlaneGeometry(P.W, P.D), new THREE.MeshStandardNodeMaterial({ map: yardTexture(P, this.L.flip), roughness: 0.93, metalness: 0, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }));
    slab.rotation.x = -Math.PI / 2; slab.position.y = 0.05; slab.receiveShadow = true; g.add(slab);
    const V = new Builder();
    // the quay wall: a concrete face down into the berth, the painted coping, fenders and bollards
    const drop = this.y - (SEA_Y - 10);
    V.box(0, -drop / 2 + 0.1, -D2 - 0.6, P.W, drop + 0.2, 1.2, 0x8e8c86);
    V.box(0, 0.18, -D2 - 0.55, P.W, 0.26, 0.6, 0xe0b62c);
    for (let u = -W2 + 5; u <= W2 - 5; u += 7.5) {
      V.box(u, -2.4, -D2 - 1.45, 1.1, 2.8, 0.55, 0x1b1b1d);
      V.cyl(u + 2.8, 0.45, -D2 + 0.6, 0.28, 0.75, 0x2c2f33);
      V.cyl(u + 2.8, 0.85, -D2 + 0.6, 0.38, 0.12, 0x2c2f33);
    }
    // crane rails
    for (const v of [-33, -24]) V.box(0, 0.09, v, P.W, 0.1, 0.35, 0x4a4b4e);
    for (const cu of this.L.cranes) crane(V, cu);
    // floodlight masts
    this.lamps = [];
    for (const [u0, v] of [[-52, -20], [-52, 20], [12, -20], [12, 20], [54, -2], [-20, 33]]) {
      const u = u0 * this.L.flip;
      V.cyl(u, 9, v, 0.22, 18, 0x9aa0a6); V.cyl(u, 0.3, v, 0.5, 0.6, 0x8e8c86);
      V.box(u, 18.2, v, 3.4, 0.25, 1.2, 0x3a3d42);
      this.lamps.push([u, 17.9, v]);
    }
    // the gate's sign gantry
    for (const su of [-1, 1]) V.box(su * (GATE + 0.3), 2.6, D2 + 0.2, 0.35, 5.2, 0.35, 0x3d5a6b);
    V.box(0, 5.4, D2 + 0.2, GATE * 2 + 1, 0.6, 0.4, 0x3d5a6b);
    // fence posts and barbed-wire arms
    const posts = (u0, v0, u1, v1) => {
      const n = Math.max(1, Math.round(Math.hypot(u1 - u0, v1 - v0) / 3));
      for (let i = 0; i <= n; i++) { const t = i / n, u = u0 + (u1 - u0) * t, v = v0 + (v1 - v0) * t; V.cyl(u, 1.3, v, 0.05, 2.6, 0x8b9196); }
      V.beam(u0, 2.55, v0, u1, 2.55, v1, 0.05, 0x8b9196);
      for (const h of [2.75, 2.9, 3.05]) V.beam(u0, h, v0, u1, h, v1, 0.012, 0x55585c);
    };
    const fence = [[-W2, D2, -GATE, D2], [GATE, D2, W2, D2], [-W2, -D2 + 12, -W2, D2], [W2, -D2 + 12, W2, D2]];
    for (const f of fence) posts(...f);
    const steel = V.mesh(new THREE.MeshStandardNodeMaterial({ vertexColors: true, roughness: 0.62, metalness: 0.35 }));
    steel.castShadow = true; steel.receiveShadow = true; g.add(steel);
    // the chain-link itself
    const TL = new THREE.TextureLoader(), chain = TL.load('props/dealers/chainlink.png'); chain.wrapS = chain.wrapT = THREE.RepeatWrapping; chain.colorSpace = THREE.SRGBColorSpace;
    const parts = [];
    for (const [u0, v0, u1, v1] of fence) {
      const L = Math.hypot(u1 - u0, v1 - v0), pg = new THREE.PlaneGeometry(L, 2.4);
      const uv = pg.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * L / 2.4, uv.getY(i));
      pg.rotateY(-Math.atan2(v1 - v0, u1 - u0)); pg.translate((u0 + u1) / 2, 1.3, (v0 + v1) / 2); parts.push(pg);
    }
    const fm = new THREE.Mesh(mergeGeometries(parts), new THREE.MeshStandardNodeMaterial({ map: chain, color: 0xc8cccc, roughness: 0.45, metalness: 0.7, alphaTest: 0.45, side: THREE.DoubleSide }));
    parts.forEach(p => p.dispose()); g.add(fm);
    // the gate sign
    const sign = new THREE.Mesh(new THREE.PlaneGeometry(GATE * 2 - 1, 1.5), new THREE.MeshBasicNodeMaterial({ map: signTexture(P.name), side: THREE.DoubleSide }));
    sign.position.set(0, 4.35, D2 + 0.45); g.add(sign);
    // the floodlights' faces: lit at night
    this.lampMat = new THREE.MeshStandardNodeMaterial({ color: 0x2b2d30, emissive: 0xfff1d0, emissiveIntensity: 0, roughness: 0.4 });
    const lg = mergeGeometries(this.lamps.map(([u, y, v]) => { const b = new THREE.BoxGeometry(3.1, 0.12, 0.9); b.translate(u, y, v); return b; }));
    g.add(new THREE.Mesh(lg, this.lampMat));
  }

  // ---------------------------------------------------------------- per frame
  update(cam) {
    const d = Math.hypot(cam.x - this.site.cx, cam.z - this.site.cz);
    if (d < SHOW + 200 && !this.loading) this.load();
    this.group.visible = d < SHOW;
    if (!this.group.visible) return;
    for (const b of this.boxes) b.visible = d < SHOW_BOXES;
    const night = this.G.U?.night?.value ?? 0;
    if (this.lampMat) this.lampMat.emissiveIntensity = night > 0.3 ? 2.2 : 0;
  }
}

// ---------------------------------------------------------------- geometry helpers: coloured boxes merged into one mesh
class Builder {
  constructor() { this.parts = []; }
  add(geo, color) {
    const c = new THREE.Color(color), n = geo.attributes.position.count, col = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) { col[i * 3] = c.r; col[i * 3 + 1] = c.g; col[i * 3 + 2] = c.b; }
    geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
    if (geo.index) geo = geo.toNonIndexed();
    this.parts.push(geo); return geo;
  }
  box(x, y, z, w, h, d, color) { const b = new THREE.BoxGeometry(w, h, d); b.translate(x, y, z); return this.add(b, color); }
  cyl(x, y, z, r, h, color) { const c = new THREE.CylinderGeometry(r, r, h, 10); c.translate(x, y, z); return this.add(c, color); }
  // a square beam from one point to another
  beam(x0, y0, z0, x1, y1, z1, r, color) {
    const a = new THREE.Vector3(x0, y0, z0), b = new THREE.Vector3(x1, y1, z1), L = a.distanceTo(b);
    const g = new THREE.BoxGeometry(r * 2, L, r * 2);
    const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), b.clone().sub(a).normalize());
    g.applyQuaternion(q); g.translate((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2);
    return this.add(g, color);
  }
  mesh(mat) { const geo = mergeGeometries(this.parts); this.parts.forEach(p => p.dispose()); geo.computeBoundingSphere(); return new THREE.Mesh(geo, mat); }
}

// A ship-to-shore gantry crane straddling the rails, its boom out over the berth: portal legs on bogies, the boom and
// its back-reach, the A-frame and forestays, the machinery house, the trolley and the spreader on its ropes.
function crane(V, cu) {
  const RED = 0xc4502a, DARK = 0x38393c, WHITE = 0xe9e7e1, YEL = 0xe3b225;
  const vs = -33, vl = -24, top = 28;
  for (const su of [-7, 7]) {
    for (const v of [vs, vl]) { V.box(cu + su, top / 2, v, 1.3, top, 1.3, RED); V.box(cu + su, 0.8, v, 1.5, 1.4, 3.4, DARK); }
    V.box(cu + su, top - 1, (vs + vl) / 2, 1.4, 2, vl - vs + 1.3, RED);     // portal beam
    V.beam(cu + su, 2, vs, cu + su, top - 2, vl, 0.3, RED);                 // diagonal brace
  }
  for (const v of [vs, vl]) V.box(cu, 19, v, 15.4, 1.5, 1.2, RED);
  // boom (over the water) and back-reach (over the yard)
  const tip = -88, back = -6, by = 31;
  for (const su of [-3.2, 3.2]) V.box(cu + su, by, (tip + back) / 2, 1.0, 1.9, back - tip, RED);
  for (let v = tip + 3; v < back; v += 6) V.box(cu, by - 0.7, v, 7.4, 0.35, 0.35, RED);
  for (let v = tip + 3; v < back - 6; v += 6) V.beam(cu - 3.2, by + 0.9, v, cu + 3.2, by + 0.9, v + 6, 0.12, RED);
  V.box(cu, by - 2, (vs + vl) / 2, 15.4, 2, 2, RED);                      // boom girder over the portal
  for (const su of [-7, 7]) V.box(cu + su, (top + by) / 2, (vs + vl) / 2, 1.2, by - top + 1, 1.2, RED);
  // A-frame and forestays
  const ay = 48, av = -27;
  for (const su of [-3.2, 3.2]) {
    V.beam(cu + su, by, vs - 2, cu + su * 0.6, ay, av, 0.45, RED);
    V.beam(cu + su, by, vl + 6, cu + su * 0.6, ay, av, 0.45, RED);
    V.beam(cu + su * 0.6, ay, av, cu + su, by + 0.8, tip + 6, 0.12, WHITE);
    V.beam(cu + su * 0.6, ay, av, cu + su, by + 0.8, -60, 0.12, WHITE);
    V.beam(cu + su * 0.6, ay, av, cu + su, by + 0.8, back + 1, 0.12, WHITE);
  }
  V.box(cu, ay, av, 4.6, 1.2, 1.2, RED);
  V.box(cu, by + 3.6, -11, 8.5, 5, 9, WHITE);                                 // machinery house
  V.box(cu, by + 6.3, -11, 8.7, 0.4, 9.2, DARK);
  // trolley, cab, ropes and spreader, out over the ship's hatches
  const tv = -54, sy = 22;
  V.box(cu, by - 1.6, tv, 5, 1.4, 5.2, DARK);
  V.box(cu + 2.2, by - 3.6, tv + 1.4, 2.4, 2.4, 2.6, 0x8fa4b0);
  for (const a of [-1, 1]) for (const b of [-1, 1]) V.beam(cu + a * 1.1, by - 2.4, tv + b * 1.8, cu + a * 1.1, sy + 0.5, tv + b * 2.6, 0.035, 0x202022);
  V.box(cu, sy, tv, 2.5, 0.6, 6.3, YEL);
  V.box(cu, sy + 0.6, tv, 1.2, 0.6, 1.6, YEL);
}

function canvas(w, h) { const c = document.createElement('canvas'); c.width = w; c.height = h; return [c, c.getContext('2d')]; }
function tex(c) { const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; }
// the yard: 10 cm a pixel; u along the canvas, v down it (inland at the bottom, the quay edge at the top)
function yardTexture(P, flip = 1) {
  const S = 9, W = Math.round(P.W * S), H = Math.round(P.D * S), [c, x] = canvas(W, H);
  x.fillStyle = '#9b9890'; x.fillRect(0, 0, W, H);
  let n = 1; const rnd = () => (n = (n * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < 9000; i++) { const g = 120 + rnd() * 50 | 0; x.fillStyle = `rgba(${g},${g - 2},${g - 6},${0.05 + rnd() * 0.08})`; const r = 1 + rnd() * 9; x.fillRect(rnd() * W, rnd() * H, r, r * (0.4 + rnd())); }
  for (let i = 0; i < 90; i++) { x.fillStyle = `rgba(40,36,32,${0.04 + rnd() * 0.08})`; x.beginPath(); x.ellipse(rnd() * W, rnd() * H, 8 + rnd() * 60, 5 + rnd() * 30, rnd() * 3, 0, 7); x.fill(); }   // oil and tyre stains
  x.strokeStyle = 'rgba(60,58,54,.55)'; x.lineWidth = 1.5;
  for (let u = 0; u < W; u += 6 * S) { x.beginPath(); x.moveTo(u, 0); x.lineTo(u, H); x.stroke(); }
  for (let v = 0; v < H; v += 6 * S) { x.beginPath(); x.moveTo(0, v); x.lineTo(W, v); x.stroke(); }
  const U = u => (u * flip + P.W / 2) * S, Vv = v => (v + P.D / 2) * S;
  // the quay edge's yellow safety line, the crane lane, the haul road in from the gate
  x.globalAlpha = 0.85; x.fillStyle = '#e2b52a'; x.fillRect(0, Vv(-35.2), W, 0.25 * S);
  x.fillStyle = '#f2efe6';
  for (const v of [-35.8 + 14, -20.5]) for (let u = 0; u < W; u += 4 * S) x.fillRect(u, Vv(v), 2.2 * S, 0.18 * S);
  for (let v = 20.5; v < P.D / 2; v += 3.5) { x.fillRect(U(-0.1), Vv(v), 0.2 * S, 1.8 * S); }
  // bay numbers in the blocks' aisles
  x.font = `bold ${2.2 * S}px GCSans,system-ui, sans-serif`; x.textAlign = 'center'; x.fillStyle = 'rgba(242,239,230,.75)';
  ['A1', 'A2', 'B1', 'B2'].forEach((t, i) => x.fillText(t, U(i < 2 ? 28 : 47), Vv(i % 2 ? 2.6 : -1.2)));
  x.fillText('NO STACKING', U(-16), Vv(-19.4));
  x.globalAlpha = 1;
  return tex(c);
}
function signTexture(name) {
  const [c, x] = canvas(1024, 120);
  x.fillStyle = '#17324a'; x.fillRect(0, 0, 1024, 120);
  x.fillStyle = '#f0c040'; x.fillRect(0, 104, 1024, 16);
  x.fillStyle = '#ffffff'; x.font = 'bold 54px GCSans,system-ui, sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle';
  x.fillText(String(name || 'Container Port').toUpperCase(), 512, 54, 980);
  return tex(c);
}
