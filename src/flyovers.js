// (v0.90) Airliners over the county: every few minutes one crosses the sky high up, on a straight line across the map
// (the A320 from the Drive assets, tools/vehicles/airliner_blender.py), its navigation lights and strobes blinking,
// a contrail-free cruise at 750 to 1,150 m; you hear it as a low roar that swells and fades as it passes over.
// (v1.5.3) and now and then something else, from the owner's Meshy aircraft (tools/vehicles/aircraft_blender.py): a
// fighter jet tearing across low and fast (rolling through a bank as it goes), or a light aircraft droning over slowly,
// its propeller turning. Each model loads the first time it's wanted.
import * as THREE from 'three/webgpu';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';

// file, speed (m/s), half the run (m), height (m: over the sea's level, or over the ground below you), the sound,
// how often it's picked, the gap after it (s)
export const KINDS = {
  airliner: { file: 'props/airliner.glb', speed: 125, half: 9000, y: [750, 1150], agl: false, sound: 'jet', w: 0.5, gap: [150, 350] },
  jet: { file: 'props/aircraft/jet.glb', speed: 235, half: 7000, y: [170, 260], agl: true, sound: 'fighter', w: 0.2, gap: [120, 260] },
  lightplane: { file: 'props/aircraft/lightplane.glb', speed: 55, half: 4500, y: [280, 420], agl: true, sound: 'prop', w: 0.3, gap: [120, 260] },
};
// (a soft round glow for the light sprites: an untextured sprite is a square, plain to see close up)
let glow = null;
export function glowTex() {
  if (glow) return glow;
  const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d'), g = x.createRadialGradient(32, 32, 0, 32, 32, 32);
  g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.25, 'rgba(255,255,255,.8)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, 64, 64);
  glow = new THREE.CanvasTexture(c); glow.colorSpace = THREE.SRGBColorSpace; return glow;
}
const SOUND = { jet: [2600, 1900], fighter: [2400, 2100], prop: [1300, 1100] };   // (heard from, and fully at that much nearer)

export class Flyovers {
  constructor(G) { this.G = G; this.t = 40 + Math.random() * 60; this.plane = null; this.models = {}; this.loading = {}; this.next = 'airliner'; }
  get model() { return this.models.airliner || null; }
  pick() { let r = Math.random(); for (const [k, d] of Object.entries(KINDS)) { if ((r -= d.w) <= 0) return k; } return 'airliner'; }
  load(kind) {
    if (this.loading[kind]) return; this.loading[kind] = true;
    const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
    loader.load(KINDS[kind].file, g => {
      const m = g.scene; m.visible = false;
      m.traverse(n => { if (n.isMesh) { n.frustumCulled = false; n.castShadow = false; n.receiveShadow = false; } });
      const dot = (c, x, y, z, s) => { const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex(), color: c, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false })); sp.position.set(x, y, z); sp.scale.setScalar(s); m.add(sp); return sp; };
      const hullMeshes = [];
      m.traverse(node => { if (node.isMesh) hullMeshes.push(node); });
      const rec = { m, hullMeshes, spin: m.getObjectByName('spin'), lights: null };
      if (kind === 'airliner') {
        // nav lights: red port wingtip, green starboard, white strobes and a red beacon (sprites, bright at night)
        rec.lights = { port: dot(0xff2020, -1, 0.6, -17, 3), star: dot(0x20ff40, -1, 0.6, 17, 3), strobeA: dot(0xffffff, -1.5, 0.6, -17.2, 5), strobeB: dot(0xffffff, -1.5, 0.6, 17.2, 5), beacon: dot(0xff3010, 2, 3.4, 0, 4) };
      } else {
        // the same lights on the wingtips (found from the model's box), smaller
        const b = new THREE.Box3().setFromObject(m), x = (b.min.x + b.max.x) / 2 - 0.5, y = b.min.y + (b.max.y - b.min.y) * 0.38, s = kind === 'jet' ? 1.6 : 1.2;
        rec.lights = { port: dot(0xff2020, x, y, b.min.z, s), star: dot(0x20ff40, x, y, b.max.z, s), strobeA: dot(0xffffff, x - 0.2, y, b.min.z - 0.1, s * 1.5), strobeB: dot(0xffffff, x - 0.2, y, b.max.z + 0.1, s * 1.5), beacon: dot(0xff3010, b.min.x + 1, b.max.y, 0, s) };
      }
      this.models[kind] = rec; this.G.scene.add(m);
    }, undefined, e => console.warn('Aircraft load failed: ' + kind, e));
  }
  launch(kind) {
    const G = this.G, K = KINDS[kind], f = G.focus || G.camera.position, a = Math.random() * Math.PI * 2, off = (Math.random() - 0.5) * (kind === 'airliner' ? 3000 : 1200);
    const dx = Math.cos(a), dz = Math.sin(a), nx = -dz, nz = dx;
    const y = K.y[0] + Math.random() * (K.y[1] - K.y[0]) + (K.agl ? (G.tiles?.ground?.(f.x, f.z) ?? 0) : 0);
    this.plane = { kind, x: f.x - dx * K.half + nx * off, z: f.z - dz * K.half + nz * off, y, dx, dz, s: 0, h: a, roll: Math.random() < 0.5 ? (Math.random() < 0.5 ? -1 : 1) : 0 };
  }
  takeDown(model) {
    const flight = this.plane;
    if (!flight || this.models[flight.kind].m !== model || !model.visible) return null;
    const type = KINDS[flight.kind];
    this.sound(type.sound, 0);
    this.plane = null; model.visible = false;
    this.t = type.gap[0] + Math.random() * (type.gap[1] - type.gap[0]);
    return new THREE.Vector3(flight.dx * type.speed, 0, flight.dz * type.speed);
  }
  sound(name, k) { const A = this.G.audio; if (name === 'jet') A?.jet?.(k); else if (name === 'fighter') A?.fighter?.(k); else A?.prop?.(k); }
  update(dt) {
    const G = this.G; if (!dt) return;
    const P = this.plane;
    if (!P) {
      for (const r of Object.values(this.models)) r.m.visible = false;
      for (const s of ['jet', 'fighter', 'prop']) this.sound(s, 0);
      this.t -= dt;
      if (this.t < 20) this.load(this.next);
      if (this.t <= 0 && !G.racing?.race && this.models[this.next]) { this.launch(this.next); this.next = this.pick(); }
      return;
    }
    const K = KINDS[P.kind], R = this.models[P.kind], m = R.m;
    P.s += K.speed * dt; const x = P.x + P.dx * P.s, z = P.z + P.dz * P.s;
    m.visible = true; m.position.set(x, P.y, z);
    // the jet: a barrel of a bank as it passes the middle of its run
    const u = P.s / (K.half * 2), roll = P.kind === 'jet' && P.roll ? P.roll * Math.max(0, Math.sin((u - 0.35) / 0.3 * Math.PI)) * (u > 0.35 && u < 0.65 ? 1 : 0) * 1.2 : 0;
    m.rotation.set(0, 0, 0); m.rotateY(-P.h); m.rotateX(roll);
    if (R.spin) R.spin.rotation.x += dt * 70;
    const n = G.U?.night?.value ?? 0, t = G.time || 0, L = R.lights;
    if (L) { const k = 0.5 + n * 1.5, s0 = L.port.userData.s ??= L.port.scale.x; L.port.material.opacity = L.star.material.opacity = Math.min(1, 0.4 + n); L.port.scale.setScalar(s0 * k); L.star.scale.setScalar(s0 * k);
      const st = (t % 1.2) < 0.06 ? 1 : 0; L.strobeA.material.opacity = L.strobeB.material.opacity = st; L.beacon.material.opacity = (t % 1.0) < 0.5 ? 0.3 + n * 0.7 : 0; }
    const c = G.camera.position, d = Math.hypot(x - c.x, P.y - c.y, z - c.z), [far, span] = SOUND[K.sound];
    this.sound(K.sound, Math.max(0, Math.min(1, (far - d) / span)));
    if (P.s > K.half * 2) { this.plane = null; m.visible = false; this.sound(K.sound, 0); this.t = K.gap[0] + Math.random() * (K.gap[1] - K.gap[0]); }
  }
}
