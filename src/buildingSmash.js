// Smashing into buildings (v0.98). A car hitting a house, a shop, any building or a brick wall hard enough knocks the
// brickwork in: bricks and lumps of mortar burst out of the wall and rain down round the car, a cloud of brick dust
// rolls out, the wall's left with a ragged hole through to the dark inside (wider the harder the hit, and wider again
// if it's hit in the same place twice), and you hear it come down. In any mode, every building: the walls are the
// collision footprints the car already hits (carPhysics.js reports each hard building contact here).
// The holes stay while you're about (the last MAX of them), as one instanced draw of a shared painted texture.
// (v0.99) The hole is where the car went in: at the point it hit and down at its own height, from the ground up past
// its bonnet. What the wall is there matters (read from the wall itself, the attributes materials.js paints its
// doors, windows and shopfronts from): a house's front door goes in as wood (the door smashed through its frame,
// splinters of it in its own colour, the white frame in bits), a shopfront or a window as glass, the rest as brick.
// (v0.99.3) Real destruction: a hit hard enough doesn't just leave a hole painted on the wall, it opens one the car goes
// into. Hit a wall at 25 mph or so and the car punches its nose in and sticks there, half in the house: back it out.
// Hit it at about 40 mph or more and the wall gives way and the car goes through, into the rooms beyond (a dim, gutted
// room appears inside, open where you came in), slowed by it; still fast enough at the far wall and it bursts out
// through that one too, and into the next house of the terrace. carPhysics.js lets the car through the opening.
import * as THREE from 'three/webgpu';
import { texture, uv } from 'three/tsl';
import { pointInRing } from './tiles.js';

const MAX = 48;
// how hard a hit (closing speed into the wall, m/s) breaks brick, and what counts as a big one
export const SMASH_MIN = 8.5, SMASH_BIG = 22;
// how much a hit does, 0..1, from its closing speed
export const smashK = sp => Math.max(0, Math.min(1, (sp - SMASH_MIN) / (SMASH_BIG - SMASH_MIN)));
// (v0.99.3) what the wall does: below LODGE it only breaks the face; LODGE up, the car's nose goes in about a metre and
// sticks (reverse it out); THROUGH up, the wall gives way and the car carries on, with what's left of its speed
export const LODGE = 11, THROUGH = 17.5;
// (from inside, a car already through the front of the house needs a bit less to burst out of the back)
export function breachMode(sp, within = false) { const k = within ? 0.82 : 1; return sp >= THROUGH * k ? 'through' : sp >= LODGE * k ? 'lodge' : null; }
// the speed a car keeps going through a wall (a fast one keeps more, a lorry more again)
export const throughKeep = (sp, mass = 1500) => Math.max(0.55, Math.min(0.85, 0.62 + (sp - THROUGH) * 0.012 + Math.min(0.12, (mass - 1500) / 20000)));
// the hole's size (m) for a hit of strength k into a wall `tall` metres high
export function holeSize(k, tall = 6, carH = 1.45) {
  // (as wide as the car's nose and wider the harder it hits; from the ground up past its bonnet, higher for a big hit)
  const w = 1.3 + 2.4 * k, h = Math.min(Math.max(0.8, tall - 0.1), Math.max(0.85 * carH, 0.6) + 1.1 * k);
  return [w, h];
}

// the hole: a jagged cavity, black-brown inside with the broken ends of bricks round it and cracks running out
function holeTexture(open = false) {   // (open: a hole right through, seen from the inside: the world beyond shows through it)
  const S = 256, c = typeof document !== 'undefined' ? document.createElement('canvas') : null; if (!c) return null;
  c.width = c.height = S; const g = c.getContext('2d');
  let seed = 7; const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  const ring = (rx, ry, jag) => { const pts = []; for (let i = 0; i < 28; i++) { const a = i / 28 * Math.PI * 2, r = 1 - jag * rnd(); pts.push([S / 2 + Math.cos(a) * rx * r, S / 2 + Math.sin(a) * ry * r]); } return pts; };
  const path = pts => { g.beginPath(); pts.forEach(([x, y], i) => i ? g.lineTo(x, y) : g.moveTo(x, y)); g.closePath(); };
  // cracks out into the wall
  g.strokeStyle = 'rgba(30,20,15,0.75)'; g.lineWidth = 2;
  for (let i = 0; i < 12; i++) { let a = rnd() * Math.PI * 2, x = S / 2 + Math.cos(a) * 70, y = S / 2 + Math.sin(a) * 55; g.beginPath(); g.moveTo(x, y); for (let k = 0; k < 5; k++) { a += (rnd() - 0.5) * 0.9; x += Math.cos(a) * 11; y += Math.sin(a) * 9; g.lineTo(x, y); } g.stroke(); }
  // the broken edge: chipped brick, stepped as bricks break along their joints
  const edge = ring(112, 100, 0.28);
  path(edge); g.fillStyle = '#7a3a26'; g.fill();
  for (let i = 0; i < 160; i++) { const a = rnd() * Math.PI * 2, r = 80 + rnd() * 28, x = S / 2 + Math.cos(a) * r, y = S / 2 + Math.sin(a) * r * 0.9; g.fillStyle = ['#8e4a32', '#6b301f', '#a35b3e', '#9b9184', '#5a2a1b'][(rnd() * 5) | 0]; g.fillRect(x - 7, y - 3, 12 + rnd() * 6, 6); }
  // the dark inside, with a dusty lighter rim and the far side's faint shapes
  const inner = ring(88, 78, 0.32);
  path(inner); const gr = g.createRadialGradient(S / 2, S / 2, 10, S / 2, S / 2, 90); gr.addColorStop(0, '#060504'); gr.addColorStop(0.7, '#120d0a'); gr.addColorStop(1, '#2b211b'); g.fillStyle = gr; g.fill();
  if (open) { g.globalCompositeOperation = 'destination-out'; path(ring(80, 70, 0.3)); g.fill(); g.globalCompositeOperation = 'source-over'; }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  return t;
}

// a smashed-in doorway: the door's gone through, the frame's splintered round the opening, the dark hall behind
function doorTexture() {
  const W = 128, H = 256, c = typeof document !== 'undefined' ? document.createElement('canvas') : null; if (!c) return null;
  c.width = W; c.height = H; const g = c.getContext('2d');
  let seed = 11; const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  // the frame: white uPVC / painted timber, cracked and pushed in
  g.fillStyle = '#d9d6cf'; g.fillRect(0, 0, W, H);
  g.fillStyle = '#b9b5ac'; g.fillRect(10, 10, W - 20, H - 10);
  // the opening, ragged where the door's leaf tore out of its hinges and lock
  g.beginPath(); g.moveTo(14, H);
  for (let y = H; y > 16; y -= 9) g.lineTo(14 + rnd() * 9, y);
  for (let x = 14; x < W - 14; x += 8) g.lineTo(x, 16 + rnd() * 10);
  for (let y = 16; y < H; y += 9) g.lineTo(W - 14 - rnd() * 9, y);
  g.closePath();
  const gr = g.createLinearGradient(0, 0, 0, H); gr.addColorStop(0, '#0d0a08'); gr.addColorStop(1, '#1d1712'); g.fillStyle = gr; g.fill();
  // splinters of the leaf left in the frame (pale wood where they broke, the paint on their faces drawn per door)
  for (let i = 0; i < 26; i++) {
    const left = rnd() < 0.5, y = 20 + rnd() * (H - 30), l = 6 + rnd() * 18;
    g.fillStyle = rnd() < 0.5 ? '#c9a26b' : '#9c7746'; g.save(); g.translate(left ? 18 : W - 18, y); g.rotate((left ? 1 : -1) * (0.2 + rnd() * 0.5));
    g.fillRect(left ? 0 : -l, -1.5, l, 3); g.restore();
  }
  // the threshold, and cracks out across the frame
  g.fillStyle = '#6d6a64'; g.fillRect(0, H - 6, W, 6);
  g.strokeStyle = 'rgba(40,30,20,0.6)'; g.lineWidth = 1.5;
  for (let i = 0; i < 8; i++) { let x = rnd() < 0.5 ? 12 : W - 12, y = 20 + rnd() * (H - 40); g.beginPath(); g.moveTo(x, y); for (let k = 0; k < 3; k++) { x += (x < W / 2 ? -1 : 1) * 3; y += (rnd() - 0.5) * 14; g.lineTo(x, y); } g.stroke(); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  return t;
}
// a smashed shopfront or window: the frame bent in, a fringe of glass left in it, dark inside
function glassTexture() {
  const S = 256, c = typeof document !== 'undefined' ? document.createElement('canvas') : null; if (!c) return null;
  c.width = c.height = S; const g = c.getContext('2d');
  let seed = 5; const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  g.fillStyle = '#26282b'; g.fillRect(8, 8, S - 16, S - 16);                       // the frame, bent
  const gr = g.createRadialGradient(S / 2, S / 2, 20, S / 2, S / 2, 140); gr.addColorStop(0, '#07070a'); gr.addColorStop(1, '#16171b');
  g.fillStyle = gr; g.fillRect(18, 18, S - 36, S - 36);
  // shards of glass still in the frame: pale, catching the light, pointing in
  for (let i = 0; i < 40; i++) {
    const side = (rnd() * 4) | 0, t = 18 + rnd() * (S - 36), l = 10 + rnd() * 40, w = 6 + rnd() * 14;
    const [x, y, dx, dy] = side === 0 ? [t, 18, 0, 1] : side === 1 ? [S - 18, t, -1, 0] : side === 2 ? [t, S - 18, 0, -1] : [18, t, 1, 0];
    g.beginPath(); g.moveTo(x - dy * w / 2, y - dx * w / 2); g.lineTo(x + dx * l + (rnd() - 0.5) * 8, y + dy * l + (rnd() - 0.5) * 8); g.lineTo(x + dy * w / 2, y + dx * w / 2); g.closePath();
    g.fillStyle = `rgba(${170 + rnd() * 50},${190 + rnd() * 40},${200 + rnd() * 40},${0.55 + rnd() * 0.3})`; g.fill();
  }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  return t;
}

// the shader's pick of a front door's paint (materials.js doorCol), at its float precision
const f32 = Math.fround, doorPick = seed => { const v = f32(f32(f32(seed) * f32(0.6180339)) + f32(0.137)); return Math.min(4, Math.floor((v - Math.floor(v)) * 5)); };
// a front door's paint (materials.js doorRGB: navy, red, black, green, white)
const DOOR_RGB = [[0.04, 0.06, 0.16], [0.32, 0.04, 0.05], [0.02, 0.02, 0.02], [0.06, 0.16, 0.08], [0.82, 0.82, 0.8]];
// What a building's wall is at (u along it, v up it from its foot), from the attributes the tile worker gives each wall
// (bA: storey height, seed + 1000 x the front door's u x 4, class code, part + finish x 32): door, shop (a shopfront's
// glass), window (glazed storeys) or wall (brick, render, a party wall), with the door's position and paint.
export function facadeAt(A, u, v) {
  if (!A) return { kind: 'wall' };
  const floorH = A[0], seedRaw = Math.floor(A[1] + 0.5), doorU = Math.floor(seedRaw / 1000) * 0.25, seed = seedRaw - Math.floor(seedRaw / 1000) * 1000;
  const code = Math.floor(A[2] + 0.5), packed = Math.floor(A[3] + 0.5), style = Math.floor(packed / 32), part = packed - style * 32, party = Math.floor(style / 256);
  const cls = code % 32, shop = code % 64 >= 32, front = part === 1, house = cls >= 1 && cls <= 2, fh = Math.max(floorH, 2.4);
  const out = { kind: 'wall', doorU, house, shop, front, fh, seed, cls };
  if (party || part > 1) return out;
  if (house && front && !shop && doorU > 0.1) { out.door = true; out.doorRGB = DOOR_RGB[doorPick(seed)]; if (Math.abs(u - doorU) < 0.46 && v < 2.05) out.kind = 'door'; }
  if (shop && front && v < fh) out.kind = 'shop';
  else if (out.kind === 'wall' && cls !== 8) out.kind = 'window';   // (every storey of a house, flats or offices has its windows: a hole that size takes one in)
  return out;
}

export class BuildingSmash {
  constructor(G) {
    this.G = G; this.holes = []; this.cool = new WeakMap(); this.count = 0; this.meshes = {};
    this.open = new WeakMap();   // building footprint (its points array) -> start index -> the openings cars can get through
    this.rooms = [];
    const mk = (kind, tex, order) => {
      if (!tex || !G.scene) return;
      const m = new THREE.MeshStandardNodeMaterial({ transparent: true, roughness: 0.95, metalness: 0, depthWrite: false });
      m.polygonOffset = true; m.polygonOffsetFactor = -6 - order; m.polygonOffsetUnits = -6 - order;
      const sm = texture(tex, uv());
      m.colorNode = sm.rgb; m.opacityNode = sm.a; m.alphaTest = 0.04;
      const mesh = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1), m, MAX * 2);
      mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage); mesh.count = 0; mesh.frustumCulled = false; mesh.renderOrder = 2 + order; mesh.receiveShadow = true;
      G.scene.add(mesh); this.meshes[kind] = mesh;
    };
    mk('brick', holeTexture(), 0); mk('glass', glassTexture(), 1); mk('door', doorTexture(), 2); mk('thru', holeTexture(true), 0);
    this.mesh = this.meshes.brick;
    this._m = new THREE.Matrix4(); this._q = new THREE.Quaternion(); this._e = new THREE.Euler(); this._p = new THREE.Vector3(); this._s = new THREE.Vector3(); this._d = new THREE.Vector3();
  }
  // the building's wall at the hit (a ray back into it from the street): where along it and up it, and its attributes
  // (null where there's no building mesh there, a garden wall or a fence)
  probe(x, z, nx, nz, y) {
    const T = this.G.tiles; if (!T?.tiles) return null;
    const R = this._ray ||= new THREE.Raycaster(); R.near = 0; R.far = 3;
    R.set(this._p.set(x + nx * 1.4, y, z + nz * 1.4), this._d.set(-nx, 0, -nz));
    this._sph ||= new THREE.Sphere();
    let best = null;
    for (const t of T.tiles.values()) {
      const m = t.group?.children?.find(c => c.name === 'buildings'); if (!m?.geometry?.boundingSphere) continue;
      const sp = this._sph.copy(m.geometry.boundingSphere).applyMatrix4(m.matrixWorld);
      if (Math.hypot(sp.center.x - x, sp.center.z - z) > sp.radius + 4) continue;
      for (const h of R.intersectObject(m, false)) { if (!best || h.distance < best.distance) best = h; break; }
    }
    if (!best?.face || !best.uv) return null;
    const g = best.object.geometry, f = best.face, A = g.attributes.bA, U = g.attributes.uv, P = g.attributes.position;
    // which way u runs along the wall: from the face's corners with the most u between them
    const vs = [f.a, f.b, f.c]; let ia = 0, ib = 1, du = 0;
    for (let i = 0; i < 3; i++) for (let j = i + 1; j < 3; j++) { const d = U.getX(vs[j]) - U.getX(vs[i]); if (Math.abs(d) > Math.abs(du)) { du = d; ia = i; ib = j; } }
    const e = this._d.set(P.getX(vs[ib]) - P.getX(vs[ia]), 0, P.getZ(vs[ib]) - P.getZ(vs[ia])).applyMatrix3(new THREE.Matrix3().setFromMatrix4(best.object.matrixWorld));
    const el = Math.hypot(e.x, e.z) || 1, sgn = du >= 0 ? 1 : -1;
    return { x: best.point.x, y: best.point.y, z: best.point.z, u: best.uv.x, v: best.uv.y, tx: sgn * e.x / el, tz: sgn * e.z / el,
      A: A ? [A.getX(f.a), A.getY(f.a), A.getZ(f.a), A.getW(f.a)] : null };
  }
  // a car's hard contact with a building's wall at (x, z): `sp` the closing speed, (nx, nz) the wall's normal out
  // towards the car, top and base of the building (or wall)
  // cc: the building (or wall) it hit, as carPhysics.js has it ({ P, s, n, k }): with it, a hard enough hit opens a way in
  // (returns the opening, or true for a hole in the face only, or false)
  hit(v, x, z, sp, nx, nz, top, base, cc = null) {
    const G = this.G, k = smashK(sp); if (k <= 0 || !v) return false;
    // (one smash per car per few tenths of a second: a hit is several contact points over a couple of substeps)
    // (v0.99.3: in game time, and per wall: going through a house, its back wall is a hit of its own straight after the front)
    const now = typeof G.time === 'number' ? G.time : performance.now() / 1000, last = this.cool.get(v), wall = cc ? cc.P : null, seg = cc ? cc.s : -1;
    if (last && now - last.t < 0.35 && now >= last.t && last.wall === wall && last.seg === seg) return false;
    this.cool.set(v, { t: now, wall, seg });
    // inside the building (going out through its far wall): the hit's from within
    const within = cc?.k === 'poly' && pointInRing(cc.P, cc.s, cc.n, x + nx * 0.8, z + nz * 0.8);
    const mode = cc && !(v.racer && !v.player && G.racing?.race) ? breachMode(sp, within) : null;   // (the AI drivers in a race don't go through houses)
    const ground = G.tiles?.ground?.(x + nx * 0.6, z + nz * 0.6, v.y) ?? G.tiles?.terrain?.(x, z) ?? v.y ?? 0;
    const foot = Math.max(base ?? ground, ground) - 0.05;
    const tall = Math.max(0.6, (top ?? ground + 6) - foot);
    const low = tall < 2.6;   // a garden wall: the hit takes a section of it out to the ground
    // (the car's own height: a car goes in at its bumper and bonnet, from the ground up; a van or a lorry higher)
    const carH = v.def?.H ?? v.h ?? 1.45;
    const [w0, h0] = holeSize(k, tall, carH);
    // what's there: read off the wall itself, at the height the car hits it
    const F = this.probe(x, z, nx, nz, ground + Math.min(0.8, carH * 0.5)), info = F ? facadeAt(F.A, F.u, F.v) : { kind: 'wall' };
    const hx = F ? F.x : x - nx * 0.02, hz = F ? F.z : z - nz * 0.02;
    // a front door within reach of the car's nose: it goes in, frame and all, where it is
    let door = null;
    if (F && info.door && Math.abs(F.u - info.doorU) < 0.46 + Math.min(0.9, w0 * 0.4)) {
      const d = info.doorU - F.u; door = { x: hx + F.tx * d, z: hz + F.tz * d };
    }
    const hole = this.addHole(hx, hz, nx, nz, foot, tall, low, w0, h0, door ? 'brick' : info.kind === 'shop' ? 'glass' : 'brick', k);
    if (door && (k > 0.35 || Math.hypot(door.x - hx, door.z - hz) > 0.8)) this.addHole(door.x, door.z, nx, nz, foot, tall, false, 1.04, Math.min(tall, 2.14), 'door', 0, true);
    else if (door) { hole.kind = 'door'; hole.x = door.x; hole.z = door.z; hole.w = 1.04; hole.h = Math.min(tall, 2.14); hole.y = foot + hole.h / 2; hole.rot = 0; }
    // a way in (or out): as wide as the car and a bit, as high as it
    if (mode && cc) {
      const W = (v.def?.W ?? 1.9) + (mode === 'through' ? 0.7 : 0.35);
      hole.gapW = Math.max(hole.gapW || 0, W, hole.w); hole.w = Math.max(hole.w, hole.gapW * 0.95);
      hole.h = Math.max(hole.h, Math.min(tall - 0.05, carH + (mode === 'through' ? 0.45 : 0.2))); hole.y = foot + hole.h / 2;
      if (hole.kind === 'door' && hole.w > 1.2) hole.kind = 'brick';
      hole.mode = hole.mode === 'through' ? 'through' : mode; hole.reach = hole.mode === 'through' ? null : Math.min(1.6, (v.def?.L ?? 4.3) * 0.3);
      hole.both = within || hole.mode === 'through'; if (hole.inSide == null) hole.inSide = within ? 1 : -1;
      hole.P = cc.P; hole.s = cc.s; hole.n = cc.n; hole.foot = foot; hole.top = top ?? foot + tall;
      let m = this.open.get(cc.P); if (!m) this.open.set(cc.P, m = new Map());
      let l = m.get(cc.s); if (!l) m.set(cc.s, l = []);
      if (!l.includes(hole)) l.push(hole);
      if (cc.k === 'poly' && hole.mode === 'through') this.room(cc.P, cc.s, cc.n, foot, hole.top);
    }
    this.layout();
    // the bits: bricks blown out into the street (along the wall's normal, with the car's own way) and falling down the
    // face, lumps of bonded brick, mortar; a door in splinters of its own colour and its frame; glass from the windows
    const D = G.breakables?.debris, vx = (v.ph?.vx ?? 0), vz = (v.ph?.vz ?? 0), FXp = () => !!G.tyreFx?.puff;
    if (D) {
      const n = Math.round(18 + 52 * k), px = x + nx * 0.25, pz = z + nz * 0.25, py = hole.y;
      if (hole.kind !== 'door') {
        const tint = () => { const t = 0.75 + Math.random() * 0.5; return [0.36 * t, 0.13 * t, 0.08 * t]; };
        const b = hole.kind === 'glass' ? 0.35 : 1;
        D.burst('brick', Math.round(n * 0.55 * b), px, py, pz, nx * (2 + 5 * k) + vx * 0.12, 1.5 + 2.5 * k, nz * (2 + 5 * k) + vz * 0.12, 2.2 + 2 * k, tint());
        D.burst('brick', Math.round(n * 0.25 * b), px, py + 0.3, pz, nx * 1.2, 0.5, nz * 1.2, 1.2, tint());
        D.burst('rubble', Math.round(n * 0.45 * b), px, py, pz, nx * (1.5 + 3 * k), 1.5 + 2 * k, nz * (1.5 + 3 * k), 2.5 + 1.5 * k);
        D.burst('grit', Math.round(n * 0.6), px, py, pz, nx * 3, 2.5, nz * 3, 3);
        if (k > 0.45) D.burst('chunk', Math.round(2 + 4 * k), px, py, pz, nx * (1 + 3 * k), 1.2, nz * (1 + 3 * k), 1.5, [0.32, 0.12, 0.075]);
      }
      if (door) {
        // the door: long splinters and planks in its paint, the pale wood inside them, the white frame, its glass
        const dx = door.x + nx * 0.2, dz = door.z + nz * 0.2, dy = foot + 1.0, c = info.doorRGB || [0.3, 0.2, 0.11];
        D.burst('splinter', Math.round(16 + 20 * k), dx, dy, dz, nx * 1.5 - vx * 0.25, 1.2 + k, nz * 1.5 - vz * 0.25, 2.2, c);
        D.burst('splinter', Math.round(8 + 10 * k), dx, dy - 0.3, dz, -nx * 2 + vx * 0.2, 1.0, -nz * 2 + vz * 0.2, 1.8, [0.55, 0.4, 0.24]);
        D.burst('panel', 1, dx - nx * 0.4, dy, dz - nz * 0.4, -nx * 3 + vx * 0.35, 0.6, -nz * 3 + vz * 0.35, 0.5, c);   // the leaf itself, knocked in
        D.burst('splinter', Math.round(6 + 6 * k), dx, dy + 0.8, dz, nx, 1.5, nz, 1.6, [0.85, 0.84, 0.8]);
        D.burst('glass', 8, dx, dy + 0.5, dz, nx * 2, 1.2, nz * 2, 1.6);
      }
      // through it: the wall blown in ahead of the car, bricks and rubble thrown on through the room (or out into the
      // street on the far side) the way the car's going
      if (mode === 'through' && hole.kind !== 'door') {
        const qx = x - nx * 0.4, qz = z - nz * 0.4, s0 = Math.hypot(vx, vz) || 1;
        D.burst('brick', Math.round(30 + 40 * k), qx, hole.y, qz, vx * 0.55 - nx * 2, 1.8 + 2 * k, vz * 0.55 - nz * 2, 2.8 + 2 * k, [0.34, 0.12, 0.07]);
        D.burst('rubble', Math.round(24 + 30 * k), qx, hole.y - 0.3, qz, vx * 0.45, 1.2, vz * 0.45, 2.4);
        D.burst('chunk', Math.round(3 + 4 * k), qx, hole.y, qz, vx * 0.5, 1.5, vz * 0.5, 2, [0.3, 0.11, 0.07]);
        D.burst('splinter', Math.round(10 + 12 * k), qx, hole.y + 0.6, qz, vx * 0.4, 2, vz * 0.4, 2.5, [0.5, 0.37, 0.22]);   // (floorboards, joists, a skirting board)
        if (s0 > 4 && FXp()) for (let i = 0; i < 10; i++) G.tyreFx.puff(qx - nx * Math.random() * 3, foot + 0.3 + Math.random() * hole.h, qz - nz * Math.random() * 3, vx * 0.15, vz * 0.15, 0);
      }
      // glass: a shopfront's plate glass, or the windows the hole takes in (from about a metre up)
      const glassN = hole.kind === 'glass' ? Math.round(50 + 60 * k) : info.kind === 'window' && hole.y + hole.h / 2 > foot + 0.38 * (info.fh || 2.6) ? Math.round(14 + 26 * k) : 0;
      if (glassN) D.burst('glass', glassN, px, Math.max(py, foot + 1.1), pz, nx * (2.5 + 2 * k) + vx * 0.15, 1.5 + k, nz * (2.5 + 2 * k) + vz * 0.15, 2.5 + k);
    }
    // dust rolling out of the hole and along the ground (brick dust; less from a door or a shopfront)
    const FX = G.tyreFx;
    if (FX?.puff) for (let i = 0, m = Math.round((hole.kind === 'brick' ? 6 + 12 * k : 3 + 4 * k)); i < m; i++) FX.puff(x + nx * (0.3 + Math.random()) + (Math.random() - 0.5) * hole.w, foot + 0.2 + Math.random() * hole.h, z + nz * (0.3 + Math.random()) + (Math.random() - 0.5) * hole.w, nx * (1 + 2 * Math.random()) + (Math.random() - 0.5), nz * (1 + 2 * Math.random()) + (Math.random() - 0.5), 0);
    // the sound of it: the impact, the bricks (or the door's wood, the glass) coming down after it, a big one's collapse
    const A = G.audio, cy = hole.y;
    if (A?.on) {
      const later = (ms, f) => setTimeout(() => { try { f(); } catch (e) { } }, ms);
      A.shot?.('thud', x, z, 0.7 + 0.3 * k, cy);
      if (hole.kind === 'brick') A.shot?.('brick', x, z, 0.9 + 0.3 * k, cy);
      if (door) { A.shot?.('wood', door.x, door.z, 1, foot + 1); later(70, () => A.shot?.('wood', door.x, door.z, 0.6, foot + 0.5)); }
      if (hole.kind === 'glass' || info.kind === 'window') A.shot?.('glass', x, z, hole.kind === 'glass' ? 1 : 0.7, foot + 1.2);
      if (hole.kind === 'brick') for (let i = 0; i < 2 + Math.round(3 * k); i++) later(90 + i * (70 + Math.random() * 90), () => A.shot?.('brick', x + nx, z + nz, 0.45 + 0.3 * Math.random(), ground + 0.3));
      if (k > 0.5) { later(160, () => A.shot?.('treefall', x, z, 0.4 * k, cy)); A.packShot?.('collision', x, cy, z, 0.8); }
    }
    // a big one shakes the camera hard
    if (v.player && G.brothers?.cam) G.brothers.cam.shake = Math.max(G.brothers.cam.shake || 0, 0.45 + 0.55 * k);
    this.count++;
    if (mode === 'through' && A?.on) { const later = (ms, f) => setTimeout(() => { try { f(); } catch (e) { } }, ms); A.shot?.('treefall', x, z, 0.75, cy); later(240, () => A.shot?.('brick', x - nx * 3, z - nz * 3, 1, foot + 0.4)); later(420, () => A.shot?.('wood', x - nx * 4, z - nz * 4, 0.8, foot + 0.6)); }
    if (mode && v.player && G.brothers?.cam) { G.brothers.cam.shake = Math.max(G.brothers.cam.shake || 0, mode === 'through' ? 1 : 0.8); G.haptics?.rumble?.(1, 1, mode === 'through' ? 500 : 350); }
    if (mode === 'lodge' && v.player && !this._toldLodge) { this._toldLodge = true; G.hud?.toast?.('Stuck in the wall — back it out', 2.5); }
    G.events?.emit?.('buildingSmash', { v, x, z, k, kind: door ? 'door' : hole.kind, mode });
    return mode && cc ? hole : true;
  }
  // a hole in the wall at (x, z) from its foot up, or the one already there widened
  addHole(x, z, nx, nz, foot, tall, low, w0, h0, kind, k, exact = false) {
    let hole = exact ? null : this.holes.find(o => o.kind !== 'door' && Math.hypot(o.x - x, o.z - z) < Math.max(1.2, o.w * 0.5) && Math.abs(o.nx * nx + o.nz * nz) > 0.8);
    if (hole) {
      hole.w = Math.min(5.2, Math.max(hole.w, w0) * 1.25); hole.h = Math.min(Math.max(0.8, tall - 0.05), Math.max(hole.h, h0) * 1.2); hole.y = foot + hole.h / 2;
      if (kind === 'glass') hole.kind = 'glass';
    } else {
      const h = low ? Math.min(tall, h0 * 1.4) : Math.min(h0, tall - 0.05);
      hole = { x, z, y: foot + h / 2, nx, nz, w: w0 * (low ? 1.15 : 1), h, rot: exact ? 0 : (Math.random() - 0.5) * 0.12, kind };
      this.holes.push(hole); if (this.holes.length > MAX) this.forget(this.holes.shift());
    }
    return hole;
  }
  forget(o) {
    const l = o?.P && this.open.get(o.P)?.get(o.s); if (l) { const i = l.indexOf(o); if (i >= 0) l.splice(i, 1); }
    if (o?.P && !this.holes.some(h => h.P === o.P && h.s === o.s && h.mode === 'through')) this.dropRoom(o.P, o.s);
  }
  // the openings in a building (null if it has none): carPhysics.js lets the car through them
  openings(P, s) { const l = this.open.get(P)?.get(s); return l && l.length ? l : null; }
  // the opening (of the list) a point on the wall at (x, z) falls in, for a car up to `y` (or null)
  gapAt(list, x, z, y = null) {
    for (const o of list) {
      if (Math.hypot(o.x - x, o.z - z) > (o.gapW || o.w) * 0.5) continue;
      if (y != null && (y < o.foot - 1 || y > o.foot + o.h)) continue;
      return o;
    }
    return null;
  }
  // inside a building a car's gone into: a dim, gutted room (bare plaster walls open where the holes are, a ceiling,
  // a dusty floor), so it isn't the street showing through the walls
  room(P, s, n, foot, top) {
    if (typeof document === 'undefined' || !this.G.scene) return;
    let R = this.rooms.find(r => r.P === P && r.s === s);
    if (R) { this.G.scene.remove(R.mesh); R.mesh.geometry.dispose(); }
    else { R = { P, s, foot, top }; this.rooms.push(R); if (this.rooms.length > 8) { const o = this.rooms.shift(); this.G.scene.remove(o.mesh); o.mesh.geometry.dispose(); } }
    R.mesh = this.roomMesh(P, s, n, R.foot, R.top); this.G.scene.add(R.mesh);
  }
  dropRoom(P, s) { const i = this.rooms.findIndex(r => r.P === P && r.s === s); if (i < 0) return; const R = this.rooms[i]; this.G.scene?.remove(R.mesh); R.mesh.geometry.dispose(); this.rooms.splice(i, 1); }
  roomMesh(P, s, n, foot, top) {
    const ceil = foot + Math.max(2.2, Math.min(top - foot - 0.15, 3.1)), inset = 0.14;
    // the walls' inward normals (whichever way round the footprint's wound)
    const nrm = [];
    for (let i = 0; i < n; i++) {
      const j = (i + 1) % n, ax = P[(s + i) * 2], az = P[(s + i) * 2 + 1], ex = P[(s + j) * 2] - ax, ez = P[(s + j) * 2 + 1] - az, L = Math.hypot(ex, ez) || 1;
      let mx = -ez / L, mz = ex / L; if (!pointInRing(P, s, n, ax + ex * 0.5 + mx * 0.05, az + ez * 0.5 + mz * 0.05)) { mx = -mx; mz = -mz; }
      nrm.push([mx, mz, L]);
    }
    const V = [], C = [], idx = [], pt = [];
    for (let i = 0; i < n; i++) { const a = nrm[(i + n - 1) % n], b = nrm[i]; let mx = a[0] + b[0], mz = a[1] + b[1]; const l = Math.hypot(mx, mz) || 1; pt.push([P[(s + i) * 2] + mx / l * inset, P[(s + i) * 2 + 1] + mz / l * inset]); }
    // (grimy at the foot, a little darker under the ceiling, each stretch of wall its own shade of old plaster)
    const quad = (x0, z0, x1, z1, y0, y1, col) => {
      const b = V.length / 3; V.push(x0, y0, z0, x1, y0, z1, x1, y1, z1, x0, y1, z0);
      const lo = (y0 - foot) < 0.3 ? 0.55 : 0.9, hi = (ceil - y1) < 0.3 ? 0.8 : 0.9;
      for (const k of [lo, lo, hi, hi]) C.push(col[0] * k, col[1] * k, col[2] * k);
      idx.push(b, b + 1, b + 2, b, b + 2, b + 3);
    };
    const holes = (this.open.get(P)?.get(s) || []);
    for (let i = 0; i < n; i++) {
      const j = (i + 1) % n, [ax, az] = pt[i], [bx, bz] = pt[j], ex = bx - ax, ez = bz - az, L = Math.hypot(ex, ez) || 1;
      // the openings along this wall, as spans of it
      const spans = [];
      for (const o of holes) {
        const t = ((o.x - ax) * ex + (o.z - az) * ez) / (L * L), px = ax + ex * t, pz = az + ez * t;
        if (t < -0.1 || t > 1.1 || Math.hypot(px - o.x, pz - o.z) > 0.6) continue;
        const hw = (o.gapW || o.w) * 0.5 / L; spans.push([Math.max(0, t - hw), Math.min(1, t + hw), o.foot + o.h]);
      }
      spans.sort((p, q) => p[0] - q[0]);
      const shade = 0.8 + 0.2 * ((i * 7) % 3) / 2, wall = [0.15 * shade, 0.135 * shade, 0.12 * shade];
      let t0 = 0;
      for (const [a, b, h] of spans) {
        if (a > t0) quad(ax + ex * t0, az + ez * t0, ax + ex * a, az + ez * a, foot, ceil, wall);
        if (h < ceil) quad(ax + ex * a, az + ez * a, ax + ex * b, az + ez * b, h, ceil, wall);
        t0 = Math.max(t0, b);
      }
      if (t0 < 1) quad(ax + ex * t0, az + ez * t0, bx, bz, foot, ceil, wall);
    }
    // ceiling (seen from below only) and floor
    const contour = pt.map(([x, z]) => new THREE.Vector2(x, z)), tri = THREE.ShapeUtils.triangulateShape(contour, []);
    for (const [ceilY, col, up] of [[ceil, [0.06, 0.055, 0.05], false], [foot + 0.04, [0.1, 0.09, 0.075], true]]) {
      const b = V.length / 3; for (const [x, z] of pt) { V.push(x, ceilY, z); C.push(...col); }
      // (x, z as a 2D shape: counter-clockwise in it faces down in the world (y up, z towards you))
      for (const [p, q, r] of tri) {
        // (the face's normal from its winding: y of (q - p) x (r - p); up for the floor, down for the ceiling)
        const [ax, az] = pt[p], [bx, bz] = pt[q], [cx, cz] = pt[r], ny = (bz - az) * (cx - ax) - (bx - ax) * (cz - az);
        (ny > 0) === up ? idx.push(b + p, b + q, b + r) : idx.push(b + p, b + r, b + q);
      }
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(V, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); g.setIndex(idx); g.computeVertexNormals(); g.computeBoundingSphere();
    const nCap = tri.length * 6, nWall = idx.length - nCap;
    g.addGroup(0, nWall, 0); g.addGroup(nWall, nCap, 1);
    // (walls both ways: bare plaster whichever side you look from; the ceiling seen from below and the floor from above)
    const m = this._roomMat ||= new THREE.MeshStandardNodeMaterial({ vertexColors: true, roughness: 0.97, metalness: 0, side: THREE.FrontSide });
    const w = this._roomWallMat ||= new THREE.MeshStandardNodeMaterial({ vertexColors: true, roughness: 0.97, metalness: 0, side: THREE.DoubleSide });
    const mesh = new THREE.Mesh(g, [w, m]); mesh.receiveShadow = true; mesh.name = 'smashRoom';
    return mesh;
  }
  layout() {
    const n = { brick: 0, glass: 0, door: 0, thru: 0 };
    for (const o of this.holes) {
      // (the inside face of a hole the car's gone right through: open, so you see out of it)
      const kin = o.mode === 'through' && o.kind === 'brick' && this.meshes.thru ? 'thru' : o.kind;
      const k1 = o.inSide === 1 ? kin : o.kind, k2 = o.inSide === 1 ? o.kind : kin;
      let mesh = this.meshes[k1]; if (!mesh) continue;
      this._e.set(0, Math.atan2(o.nx, o.nz), o.rot, 'YXZ'); this._q.setFromEuler(this._e);
      const lift = o.kind === 'door' ? 0.045 : o.kind === 'glass' ? 0.038 : 0.03;
      this._m.compose(this._p.set(o.x + o.nx * lift, o.y, o.z + o.nz * lift), this._q, this._s.set(o.w, o.h, 1));
      if (n[k1] < MAX * 2) mesh.setMatrixAt(n[k1]++, this._m);
      // (a wall the car's gone through: its other face is broken through too)
      mesh = this.meshes[k2];
      if (o.both && mesh && n[k2] < MAX * 2) {
        this._e.set(0, Math.atan2(-o.nx, -o.nz), -o.rot, 'YXZ'); this._q.setFromEuler(this._e);
        this._m.compose(this._p.set(o.x - o.nx * (lift + 0.02), o.y, o.z - o.nz * (lift + 0.02)), this._q, this._s.set(o.w, o.h, 1));
        mesh.setMatrixAt(n[k2]++, this._m);
      }
    }
    for (const kd in this.meshes) { const mesh = this.meshes[kd]; mesh.count = n[kd]; mesh.instanceMatrix.needsUpdate = true; }
  }
}
