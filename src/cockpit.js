// Driver's cockpit for every drivable model. One interior is built when you sit in
// that model and rides with the car. UK layout: driver on the right (+Z).
import * as THREE from 'three/webgpu';
import { MODELS } from './vehicles.js';

const SPECS = {
  hatch:  { seatX: -0.22, dashX: 0.58, eyeY: 1.14, floor: 0.36, roof: 1.38, wheelR: 0.16, rear: true },
  saloon: { seatX: -0.35, dashX: 0.70, eyeY: 1.12, floor: 0.36, roof: 1.36, wheelR: 0.165, rear: true },
  estate: { seatX: -0.28, dashX: 0.66, eyeY: 1.13, floor: 0.36, roof: 1.40, wheelR: 0.165, rear: true },
  suv:    { seatX: -0.12, dashX: 0.70, eyeY: 1.32, floor: 0.44, roof: 1.56, wheelR: 0.17, rear: true },
  van:    { seatX: 0.55, dashX: 1.48, eyeY: 1.58, floor: 0.48, roof: 2.05, wheelR: 0.19, rear: false, bulk: true },
  fire:   { seatX: 0.62, dashX: 1.62, eyeY: 1.78, floor: 0.58, roof: 2.35, wheelR: 0.21, rear: false, bulk: true },
  police: { seatX: -0.28, dashX: 0.66, eyeY: 1.14, floor: 0.36, roof: 1.40, wheelR: 0.165, rear: true, radio: true },
  decker: { seatX: 3.15, dashX: 4.32, eyeY: 2.05, floor: 0.72, roof: 2.58, wheelR: 0.24, rear: false, bus: true },
  single: { seatX: 3.50, dashX: 4.62, eyeY: 1.78, floor: 0.55, roof: 2.28, wheelR: 0.22, rear: false, bus: true },
};

export function cabinSpec(model) {
  const def = MODELS[model] || MODELS.hatch;
  const base = { ...(SPECS[model] || SPECS[def.prof] || SPECS.hatch) };
  base.model = model;
  base.W = def.W;
  base.H = def.H;
  base.L = def.L;
  base.driverZ = def.W * 0.28;
  base.eyeX = base.seatX + 0.06;
  return base;
}

const MAT = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.72, metalness: 0.08 });
const GLASS = new THREE.MeshStandardMaterial({
  color: 0xc5e4ee, transparent: true, opacity: 0.07, depthWrite: false, roughness: 0.05, metalness: 0.15, side: THREE.DoubleSide,
});

function paintGeometry(geom, colour) {
  const c = new THREE.Color(colour);
  const rgb = new Float32Array(geom.attributes.position.count * 3);
  for (let i = 0; i < geom.attributes.position.count; i++) { rgb[i * 3] = c.r; rgb[i * 3 + 1] = c.g; rgb[i * 3 + 2] = c.b; }
  geom.setAttribute('color', new THREE.BufferAttribute(rgb, 3));
  return geom;
}

function box(x, y, z, lx, ly, lz, colour, bag) {
  const g = paintGeometry(new THREE.BoxGeometry(lx, ly, lz).translate(x, y, z), colour);
  bag.push(g);
  return g;
}

export class Cockpit {
  constructor(scene) {
    this.scene = scene;
    this.root = new THREE.Group();
    this.root.visible = false;
    this.root.frustumCulled = false;
    scene.add(this.root);
    this.model = null;
    this._e = new THREE.Euler();
    this.dome = new THREE.PointLight(0xffe2b8, 0, 3.4, 2);
    this.root.add(this.dome);
    this.canvas = document.createElement('canvas');
    this.canvas.width = 384;
    this.canvas.height = 192;
    this.ctx = this.canvas.getContext('2d');
    this.tex = new THREE.CanvasTexture(this.canvas);
    this.tex.colorSpace = THREE.SRGBColorSpace;
    this.tex.anisotropy = 4;
    this.screenMat = new THREE.MeshBasicMaterial({ map: this.tex, toneMapped: false });
  }
  update(v, fp, night) {
    if (!v || !fp) {
      this.root.visible = false;
      this.dome.intensity = 0;
      return null;
    }
    if (this.model !== v.model) this._build(v.model, v.paint);
    this.root.visible = true;
    this._e.set(v.roll || 0, -v.heading, v.pitch || 0, 'YXZ');
    this.root.position.set(v.x, v.y, v.z);
    this.root.quaternion.setFromEuler(this._e);
    const steer = v.steer || 0;
    this.wheel.rotation.x = -steer * 8.5;
    const thr = Math.max(0, v.throttle || 0);
    if (this.pedals) {
      this.pedals.throttle.rotation.x = thr * 0.35;
      this.pedals.brake.rotation.x = v.brake ? 0.28 : 0;
    }
    this.dome.intensity = night > 0.35 ? 0.55 : 0.08;
    this._dial(v);
    return this.spec;
  }
  _build(model, paint) {
    this.root.children.slice().forEach(ch => { if (ch !== this.dome) this.root.remove(ch); });
    const s = this.spec = cabinSpec(model);
    this.model = model;
    const parts = [];
    const W = s.W, dz = s.driverZ, zin = W / 2 - 0.11;
    const floorY = s.floor, roofY = Math.min(s.roof, s.H - 0.05);
    const x0 = s.rear ? s.seatX - 1.15 : s.seatX - 0.55;
    const x1 = s.dashX + 0.08;
    const accent = paint ?? 0x1c1c1c;
    // shell: floor, headliner, firewall, rear bulkhead
    box((x0 + s.dashX) / 2, floorY, 0, s.dashX - x0, 0.04, W - 0.22, 0x16181a, parts);
    box((x0 + s.seatX) / 2, roofY, 0, Math.max(0.4, s.seatX - x0), 0.04, W - 0.22, 0x2a2c31, parts);
    box(s.dashX - 0.06, (floorY + s.eyeY - 0.5) / 2, 0, 0.1, Math.max(0.25, s.eyeY - 0.5 - floorY), W - 0.28, 0x1a1c20, parts);
    if (s.bulk || s.bus) box(s.seatX - 0.62, (floorY + roofY) / 2, 0, 0.05, roofY - floorY - 0.1, W - 0.28, 0x2c3034, parts);
    if (s.rear) box(s.seatX - 1.05, (floorY + roofY * 0.72) / 2, 0, 0.05, roofY * 0.55, W - 0.36, 0x222428, parts);
    // dash pad and top roll
    box(s.dashX - 0.12, s.eyeY - 0.5, 0, 0.42, 0.07, W - 0.32, 0x2a2d32, parts);
    box(s.dashX - 0.06, s.eyeY - 0.62, 0, 0.32, 0.18, W - 0.38, 0x14161a, parts);
    box(s.dashX - 0.16, s.eyeY - 0.48, 0, 0.1, 0.025, W - 0.55, accent, parts);
    // centre stack
    box(s.dashX - 0.2, s.eyeY - 0.58, 0, 0.12, 0.16, 0.2, 0x101114, parts);
    box((s.dashX + s.seatX) / 2, floorY + 0.22, 0, (s.dashX - s.seatX) * 0.7, 0.16, 0.18, 0x1c1e22, parts);
    // vents
    for (const vz of [-0.22, 0.22]) box(s.dashX - 0.02, s.eyeY - 0.46, vz, 0.03, 0.035, 0.12, 0x0c0d10, parts);
    // A pillars and header
    for (const side of [-1, 1]) {
      box(s.dashX + 0.04, (s.eyeY - 0.15 + roofY) / 2, side * (zin - 0.02), 0.06, roofY - s.eyeY + 0.2, 0.05, 0x121316, parts);
      box(s.seatX, (floorY + roofY) / 2, side * (zin - 0.02), 0.08, roofY - floorY, 0.06, 0x16181b, parts);
    }
    box(s.dashX + 0.02, roofY - 0.02, 0, 0.06, 0.04, W - 0.28, 0x1a1c20, parts);
    // sun visors
    for (const side of [-1, 1]) box(s.dashX - 0.16, roofY - 0.08, side * dz * 0.85, 0.16, 0.02, dz * 1.15, 0x2e3136, parts);
    // rear-view mirror
    box(s.dashX - 0.18, roofY - 0.16, 0, 0.06, 0.1, 0.28, 0x0a0a0c, parts);
    box(s.dashX - 0.2, roofY - 0.16, 0, 0.02, 0.07, 0.22, 0x8ec8d8, parts);
    // seats
    this._seat(parts, s.seatX, floorY, dz, 0x2a241e);
    this._seat(parts, s.seatX, floorY, -dz, 0x2a241e);
    if (s.rear) {
      box(s.seatX - 0.78, floorY + 0.24, 0, 0.48, 0.12, W - 0.55, 0x2a241e, parts);
      box(s.seatX - 0.98, floorY + 0.58, 0, 0.1, 0.55, W - 0.6, 0x241e1a, parts);
      for (const side of [-1, 1]) box(s.seatX - 0.98, floorY + 0.92, side * dz, 0.1, 0.12, 0.22, 0x241e1a, parts);
    }
    // doors — driver (+Z, right) and passenger (−Z, left), each with card, bin, handle, switches
    for (const side of [1, -1]) this._door(parts, s, side, zin);
    // grab handles
    for (const side of [-1, 1]) box(s.seatX + 0.05, roofY - 0.08, side * (dz + 0.08), 0.16, 0.025, 0.03, 0x3a3e44, parts);
    // gear lever and handbrake
    box((s.seatX + s.dashX) / 2 - 0.05, floorY + 0.36, 0.02, 0.03, 0.16, 0.03, 0x222428, parts);
    box((s.seatX + s.dashX) / 2 - 0.05, floorY + 0.46, 0.02, 0.06, 0.05, 0.06, 0x111111, parts);
    box(s.seatX + 0.15, floorY + 0.38, sideHand(dz), 0.03, 0.14, 0.03, 0x2a2c30, parts);
    if (s.radio) {
      box(s.dashX - 0.2, s.eyeY - 0.36, -0.02, 0.08, 0.1, 0.16, 0x0a1014, parts);
      box(s.dashX - 0.16, s.eyeY - 0.34, -0.02, 0.02, 0.04, 0.1, 0x143028, parts);
    }
    if (s.bus) {
      box(s.dashX - 0.3, s.eyeY - 0.15, -dz * 0.2, 0.2, 0.08, 0.5, 0xffe7a0, parts);
    }
    const shell = merge(parts);
    const mesh = new THREE.Mesh(shell, MAT);
    mesh.frustumCulled = false;
    this.root.add(mesh);
    // windscreen and side glass, just inside the shell so the view is framed not blocked
    const glass = [];
    const gw = W - 0.42;
    box(s.dashX + 0.02, (s.eyeY - 0.05 + roofY - 0.08) / 2, 0, 0.02, roofY - s.eyeY - 0.02, gw, 0xffffff, glass);
    for (const side of [-1, 1]) {
      box((s.seatX + s.dashX) / 2, s.eyeY + 0.08, side * (zin - 0.03), s.dashX - s.seatX - 0.15, 0.32, 0.015, 0xffffff, glass);
    }
    const gmesh = new THREE.Mesh(merge(glass), GLASS);
    gmesh.frustumCulled = false;
    this.root.add(gmesh);
    // steering wheel — plane of the wheel is YZ, spin around X. Negative steer (left) rotates +X.
    const wheel = new THREE.Group();
    const r = s.wheelR;
    const torus = new THREE.TorusGeometry(r, r * 0.11, 8, 20);
    torus.rotateY(Math.PI / 2);
    wheel.add(new THREE.Mesh(torus, new THREE.MeshStandardMaterial({ color: 0x1a1a1a, roughness: 0.55 })));
    const spokeMat = new THREE.MeshStandardMaterial({ color: 0x2c2c2c, roughness: 0.4, metalness: 0.4 });
    for (const a of [-0.4, 2.2, 4.0]) {
      const sp = new THREE.Mesh(new THREE.BoxGeometry(0.02, r * 0.85, 0.025), spokeMat);
      sp.position.set(0, Math.cos(a) * r * 0.42, Math.sin(a) * r * 0.42);
      sp.rotation.x = a;
      wheel.add(sp);
    }
    const hub = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.28, r * 0.28, 0.04, 12), new THREE.MeshStandardMaterial({ color: 0x111111, roughness: 0.45 }));
    hub.rotation.z = Math.PI / 2;
    wheel.add(hub);
    wheel.position.set(s.dashX - 0.28, s.eyeY - 0.36, dz);
    this.wheel = wheel;
    this.root.add(wheel);
    // pedals in the driver's footwell
    const pedalGeo = new THREE.BoxGeometry(0.08, 0.12, 0.05);
    pedalGeo.translate(0, 0.04, 0);
    const pedMat = new THREE.MeshStandardMaterial({ color: 0x2a2a2a, roughness: 0.8 });
    const mk = (z, col) => {
      const p = new THREE.Mesh(pedalGeo, col ? new THREE.MeshStandardMaterial({ color: col, roughness: 0.7 }) : pedMat);
      p.position.set(s.dashX - 0.16, floorY + 0.06, dz + z);
      this.root.add(p);
      return p;
    };
    this.pedals = { clutch: mk(0.09), brake: mk(0, 0x4a1c1c), throttle: mk(-0.09, 0x1c2a1c) };
    // instrument screen, facing the driver (normal -X)
    const screen = new THREE.Mesh(new THREE.PlaneGeometry(0.28, 0.14), this.screenMat);
    screen.rotation.y = Math.PI / 2;
    screen.position.set(s.dashX - 0.22, s.eyeY - 0.5, dz);
    this.root.add(screen);
    this.dome.position.set(s.seatX, roofY - 0.12, 0);
  }
  _seat(parts, x, floor, z, colour) {
    box(x, floor + 0.22, z, 0.46, 0.1, 0.46, colour, parts);
    box(x - 0.2, floor + 0.55, z, 0.1, 0.55, 0.46, colour, parts);
    box(x - 0.22, floor + 0.88, z, 0.1, 0.14, 0.28, 0x1a1614, parts);
    box(x + 0.12, floor + 0.16, z, 0.12, 0.16, 0.46, 0x1a1816, parts);
  }
  _door(parts, s, side, zin) {
    const z = side * zin;
    const inward = -side;
    const x = (s.seatX + s.dashX) / 2 - 0.05;
    const h = s.eyeY - s.floor - 0.05;
    const len = Math.max(0.7, s.dashX - s.seatX + 0.15);
    const card = 0x23262b;
    box(x, s.floor + h / 2 + 0.04, z, len, h, 0.045, card, parts);
    // armrest
    box(s.seatX + 0.05, s.eyeY - 0.32, z + inward * 0.05, 0.38, 0.05, 0.08, 0x3a322c, parts);
    // pull handle
    box(s.seatX + 0.12, s.eyeY - 0.08, z + inward * 0.04, 0.18, 0.03, 0.03, 0xc5c8cc, parts);
    // lock pin
    box(s.dashX - 0.22, s.eyeY - 0.02, z + inward * 0.03, 0.02, 0.05, 0.02, 0xd0d4d8, parts);
    // speaker
    box(s.seatX - 0.05, s.floor + 0.28, z + inward * 0.02, 0.16, 0.16, 0.02, 0x101113, parts);
    // window switches
    for (let i = 0; i < 3; i++) box(s.seatX + 0.02 + i * 0.045, s.eyeY - 0.28, z + inward * 0.07, 0.028, 0.012, 0.02, i === 1 ? 0xe8e8e8 : 0x111111, parts);
    // door bin
    box(s.seatX + 0.02, s.floor + 0.16, z + inward * 0.045, 0.32, 0.08, 0.05, 0x1a1c20, parts);
    // sill / kick plate
    box(x, s.floor + 0.05, z + inward * 0.02, len, 0.04, 0.06, 0x2a2e32, parts);
  }
  _dial(v) {
    const ctx = this.ctx, w = this.canvas.width, h = this.canvas.height;
    ctx.clearRect(0, 0, w, h);
    ctx.fillStyle = '#07080b';
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = '#2a3340';
    ctx.lineWidth = 6;
    ctx.beginPath(); ctx.arc(100, 118, 72, Math.PI * 0.85, Math.PI * 2.15); ctx.stroke();
    const mph = Math.abs(v.sp || 0) * 2.237;
    const t = Math.min(1, mph / 140);
    const a0 = Math.PI * 0.85, a1 = Math.PI * 2.15;
    const ang = a0 + (a1 - a0) * t;
    ctx.strokeStyle = '#ff3b30';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(100, 118);
    ctx.lineTo(100 + Math.cos(ang) * 60, 118 + Math.sin(ang) * 60);
    ctx.stroke();
    ctx.fillStyle = '#f4f1ea';
    ctx.font = '700 42px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(String(Math.round(mph)), 100, 108);
    ctx.font = '600 16px sans-serif';
    ctx.fillStyle = '#9aa4b2';
    ctx.fillText('MPH', 100, 148);
    const gear = gearOf(v);
    ctx.fillStyle = '#0e1218';
    ctx.fillRect(210, 28, 150, 140);
    ctx.fillStyle = gear === 'R' ? '#ffb020' : '#f4f1ea';
    ctx.font = '700 72px sans-serif';
    ctx.fillText(gear, 285, 120);
    ctx.font = '600 16px sans-serif';
    ctx.fillStyle = '#8e98a6';
    ctx.fillText(v.beam ? 'HIGH BEAM' : (v.lights ? 'LIGHTS' : 'LIGHTS OFF'), 285, 150);
    // indicator tell-tales
    ctx.font = '700 28px sans-serif';
    ctx.fillStyle = (v.indicator === -1 || v.indicator === 2) && Math.floor(performance.now() / 340) % 2 === 0 ? '#3dff6a' : '#1c2420';
    ctx.fillText('◀', 250, 58);
    ctx.fillStyle = (v.indicator === 1 || v.indicator === 2) && Math.floor(performance.now() / 340) % 2 === 0 ? '#3dff6a' : '#1c2420';
    ctx.fillText('▶', 320, 58);
    this.tex.needsUpdate = true;
  }
}

function sideHand(dz) { return Math.sign(dz) * 0.12; }

function gearOf(v) {
  const sp = v.sp || 0;
  if (sp < -0.3) return 'R';
  if (Math.abs(sp) < 0.35 && Math.abs(v.throttle || 0) < 0.05) return 'N';
  const mph = sp * 2.237;
  if (mph < 14) return '1';
  if (mph < 30) return '2';
  if (mph < 50) return '3';
  if (mph < 72) return '4';
  if (mph < 96) return '5';
  return '6';
}

function merge(list) {
  let n = 0;
  for (const g of list) n += g.attributes.position.count;
  const pos = new Float32Array(n * 3), col = new Float32Array(n * 3);
  const idx = [];
  let o = 0, io = 0;
  for (const g of list) {
    const p = g.attributes.position.array, c = g.attributes.color.array;
    pos.set(p, o * 3); col.set(c, o * 3);
    if (g.index) {
      const src = g.index.array;
      for (let i = 0; i < src.length; i++) idx.push(src[i] + o);
    } else {
      for (let i = 0; i < p.length / 3; i++) idx.push(io + i);
    }
    io += p.length / 3;
    o += p.length / 3;
    g.dispose();
  }
  const out = new THREE.BufferGeometry();
  out.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  out.setAttribute('color', new THREE.BufferAttribute(col, 3));
  out.setIndex(idx);
  out.computeVertexNormals();
  return out;
}
