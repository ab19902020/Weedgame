// Smashing into buildings (v0.98). A car hitting a house, a shop, any building or a brick wall hard enough knocks the
// brickwork in: bricks and lumps of mortar burst out of the wall and rain down round the car, a cloud of brick dust
// rolls out, the wall's left with a ragged hole through to the dark inside (wider the harder the hit, and wider again
// if it's hit in the same place twice), and you hear it come down. In any mode, every building: the walls are the
// collision footprints the car already hits (carPhysics.js reports each hard building contact here).
// The holes stay while you're about (the last MAX of them), as one instanced draw of a shared painted texture.
import * as THREE from 'three/webgpu';
import { texture, uv } from 'three/tsl';

const MAX = 48;
// how hard a hit (closing speed into the wall, m/s) breaks brick, and what counts as a big one
export const SMASH_MIN = 8.5, SMASH_BIG = 22;
// how much a hit does, 0..1, from its closing speed
export const smashK = sp => Math.max(0, Math.min(1, (sp - SMASH_MIN) / (SMASH_BIG - SMASH_MIN)));
// the hole's size (m) for a hit of strength k into a wall `tall` metres high
export function holeSize(k, tall = 6) {
  const w = 1.3 + 2.4 * k, h = Math.min(Math.max(0.8, tall - 0.1), 0.9 + 1.6 * k);
  return [w, h];
}

// the hole: a jagged cavity, black-brown inside with the broken ends of bricks round it and cracks running out
function holeTexture() {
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
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  return t;
}

export class BuildingSmash {
  constructor(G) {
    this.G = G; this.holes = []; this.cool = new WeakMap(); this.count = 0;
    const tex = holeTexture();
    if (tex && G.scene) {
      const m = new THREE.MeshStandardNodeMaterial({ transparent: true, roughness: 0.95, metalness: 0, depthWrite: false });
      m.polygonOffset = true; m.polygonOffsetFactor = -6; m.polygonOffsetUnits = -6;
      const s = texture(tex, uv());
      m.colorNode = s.rgb; m.opacityNode = s.a; m.alphaTest = 0.04;
      this.mesh = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1), m, MAX);
      this.mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage); this.mesh.count = 0; this.mesh.frustumCulled = false; this.mesh.renderOrder = 2; this.mesh.receiveShadow = true;
      G.scene.add(this.mesh);
    }
    this._m = new THREE.Matrix4(); this._q = new THREE.Quaternion(); this._e = new THREE.Euler(); this._p = new THREE.Vector3(); this._s = new THREE.Vector3();
  }
  // a car's hard contact with a building's wall at (x, z): `sp` the closing speed, (nx, nz) the wall's normal out
  // towards the car, top and base of the building (or wall)
  hit(v, x, z, sp, nx, nz, top, base) {
    const G = this.G, k = smashK(sp); if (k <= 0 || !v) return false;
    // (one smash per car per few tenths of a second: a hit is several contact points over a couple of substeps)
    const now = performance.now(); if (now - (this.cool.get(v) ?? -1e9) < 350) return false; this.cool.set(v, now);
    const ground = G.tiles?.ground?.(x + nx * 0.6, z + nz * 0.6, v.y) ?? G.tiles?.terrain?.(x, z) ?? v.y ?? 0;
    const tall = Math.max(0.6, (top ?? ground + 6) - Math.max(base ?? ground, ground));
    const low = tall < 2.6;   // a garden wall: the hit takes a section of it out to the ground
    const [w0, h0] = holeSize(k, tall);
    const cy = low ? ground + Math.min(tall, h0) / 2 : ground + Math.min(h0 / 2 + 0.15, tall / 2);
    // the hole: on the wall's face (just proud of it), widened if there's one there already
    const wx = x - nx * 0.02, wz = z - nz * 0.02;
    let hole = this.holes.find(o => Math.hypot(o.x - wx, o.z - wz) < Math.max(1.2, o.w * 0.5) && Math.abs(o.nx * nx + o.nz * nz) > 0.8);
    if (hole) { hole.w = Math.min(5.2, Math.max(hole.w, w0) * 1.25); hole.h = Math.min(Math.max(0.8, tall - 0.05), Math.max(hole.h, h0) * 1.2); hole.y = low ? ground + hole.h / 2 : ground + Math.min(hole.h / 2 + 0.15, tall / 2); }
    else {
      hole = { x: wx, z: wz, y: cy, nx, nz, w: w0 * (low ? 1.15 : 1), h: low ? Math.min(tall, h0 * 1.4) : h0, rot: (Math.random() - 0.5) * 0.25 };
      this.holes.push(hole); if (this.holes.length > MAX) this.holes.shift();
    }
    this.layout();
    // the bricks: some blown out into the street (along the wall's normal, with the car's own way), most falling
    // straight down the face, a few big lumps of bonded brick; mortar and plaster crumbs; on a house's front, glass
    const D = G.breakables?.debris, vx = (v.ph?.vx ?? 0), vz = (v.ph?.vz ?? 0);
    if (D) {
      const n = Math.round(18 + 52 * k), px = x + nx * 0.25, pz = z + nz * 0.25, py = hole.y;
      const tint = () => { const t = 0.75 + Math.random() * 0.5; return [0.36 * t, 0.13 * t, 0.08 * t]; };
      D.burst('brick', Math.round(n * 0.55), px, py, pz, nx * (2 + 5 * k) + vx * 0.12, 1.5 + 2.5 * k, nz * (2 + 5 * k) + vz * 0.12, 2.2 + 2 * k, tint());
      D.burst('brick', Math.round(n * 0.25), px, py + 0.3, pz, nx * 1.2, 0.5, nz * 1.2, 1.2, tint());
      D.burst('rubble', Math.round(n * 0.45), px, py, pz, nx * (1.5 + 3 * k), 1.5 + 2 * k, nz * (1.5 + 3 * k), 2.5 + 1.5 * k);
      D.burst('grit', Math.round(n * 0.6), px, py, pz, nx * 3, 2.5, nz * 3, 3);
      if (k > 0.45) D.burst('chunk', Math.round(2 + 4 * k), px, py, pz, nx * (1 + 3 * k), 1.2, nz * (1 + 3 * k), 1.5, [0.32, 0.12, 0.075]);
      if (!low && Math.random() < 0.35 + 0.4 * k) D.burst('glass', Math.round(10 + 20 * k), px, py + 0.6, pz, nx * 2.5, 1.5, nz * 2.5, 2.5);
    }
    // brick dust rolling out of the hole and along the ground
    const F = G.tyreFx;
    if (F?.puff) for (let i = 0, m = Math.round(6 + 12 * k); i < m; i++) F.puff(x + nx * (0.3 + Math.random()) + (Math.random() - 0.5) * hole.w, ground + 0.2 + Math.random() * hole.h, z + nz * (0.3 + Math.random()) + (Math.random() - 0.5) * hole.w, nx * (1 + 2 * Math.random()) + (Math.random() - 0.5), nz * (1 + 2 * Math.random()) + (Math.random() - 0.5), 0);
    // the sound of it: the impact, the bricks coming down after it, and a big one's collapse
    const A = G.audio;
    if (A?.on) {
      A.shot?.('brick', x, z, 0.9 + 0.3 * k, cy);
      A.shot?.('thud', x, z, 0.7 + 0.3 * k, cy);
      const later = (ms, f) => setTimeout(() => { try { f(); } catch (e) { } }, ms);
      for (let i = 0; i < 2 + Math.round(3 * k); i++) later(90 + i * (70 + Math.random() * 90), () => A.shot?.('brick', x + nx, z + nz, 0.45 + 0.3 * Math.random(), ground + 0.3));
      if (k > 0.5) { later(160, () => A.shot?.('treefall', x, z, 0.4 * k, cy)); A.packShot?.('collision', x, cy, z, 0.8); }
    }
    // a big one shakes the camera hard
    if (v.player && G.brothers?.cam) G.brothers.cam.shake = Math.max(G.brothers.cam.shake || 0, 0.45 + 0.55 * k);
    this.count++;
    G.events?.emit?.('buildingSmash', { v, x, z, k });
    return true;
  }
  layout() {
    if (!this.mesh) return;
    let n = 0;
    for (const o of this.holes) {
      this._e.set(0, Math.atan2(o.nx, o.nz), o.rot, 'YXZ'); this._q.setFromEuler(this._e);
      this._m.compose(this._p.set(o.x + o.nx * 0.03, o.y, o.z + o.nz * 0.03), this._q, this._s.set(o.w, o.h, 1));
      this.mesh.setMatrixAt(n++, this._m);
    }
    this.mesh.count = n; this.mesh.instanceMatrix.needsUpdate = true;
  }
}
