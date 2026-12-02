// (v0.90) Airliners over the county: every few minutes one crosses the sky high up, on a straight line across the map
// (the A320 from the Drive assets, tools/vehicles/airliner_blender.py), its navigation lights and strobes blinking,
// a contrail-free cruise at 750 to 1,150 m; you hear it as a low roar that swells and fades as it passes over.
import * as THREE from 'three/webgpu';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';

const SPEED = 125, HALF = 9000;
export class Flyovers {
  constructor(G) { this.G = G; this.t = 40 + Math.random() * 60; this.plane = null; this.model = null; this.loading = false; }
  load() {
    if (this.loading) return; this.loading = true;
    new GLTFLoader().load('props/airliner.glb', g => {
      const m = this.model = g.scene; m.visible = false;
      m.traverse(n => { if (n.isMesh) { n.frustumCulled = false; n.castShadow = false; n.receiveShadow = false; } });
      // nav lights: red port wingtip, green starboard, white strobes and a red beacon (sprites, bright at night)
      const dot = (c, x, y, z, s) => { const sp = new THREE.Sprite(new THREE.SpriteMaterial({ color: c, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false })); sp.position.set(x, y, z); sp.scale.setScalar(s); m.add(sp); return sp; };
      this.lights = { port: dot(0xff2020, -1, 0.6, -17, 3), star: dot(0x20ff40, -1, 0.6, 17, 3), strobeA: dot(0xffffff, -1.5, 0.6, -17.2, 5), strobeB: dot(0xffffff, -1.5, 0.6, 17.2, 5), beacon: dot(0xff3010, 2, 3.4, 0, 4) };
      this.G.scene.add(m);
    }, undefined, e => console.warn('Airliner load failed', e));
  }
  launch() {
    const G = this.G, f = G.focus || G.camera.position, a = Math.random() * Math.PI * 2, off = (Math.random() - 0.5) * 3000;
    const dx = Math.cos(a), dz = Math.sin(a), nx = -dz, nz = dx;
    this.plane = { x: f.x - dx * HALF + nx * off, z: f.z - dz * HALF + nz * off, y: 750 + Math.random() * 400, dx, dz, s: 0, h: a };
  }
  update(dt) {
    const G = this.G; if (!dt) return;
    if (!this.model) { this.t -= dt; if (this.t < 20) this.load(); return; }
    const P = this.plane, m = this.model;
    if (!P) { this.t -= dt; m.visible = false; this.G.audio?.jet?.(0); if (this.t <= 0 && !G.racing?.race) this.launch(); return; }
    P.s += SPEED * dt; const x = P.x + P.dx * P.s, z = P.z + P.dz * P.s;
    m.visible = true; m.position.set(x, P.y, z); m.rotation.set(0, -P.h, 0);
    const n = G.U?.night?.value ?? 0, t = G.time || 0, L = this.lights;
    if (L) { const k = 0.5 + n * 1.5; L.port.material.opacity = L.star.material.opacity = Math.min(1, 0.4 + n); L.port.scale.setScalar(3 * k); L.star.scale.setScalar(3 * k);
      const st = (t % 1.2) < 0.06 ? 1 : 0; L.strobeA.material.opacity = L.strobeB.material.opacity = st; L.beacon.material.opacity = (t % 1.0) < 0.5 ? 0.3 + n * 0.7 : 0; }
    const c = G.camera.position, d = Math.hypot(x - c.x, P.y - c.y, z - c.z);
    G.audio?.jet?.(Math.max(0, Math.min(1, (2600 - d) / 1900)));
    if (P.s > HALF * 2) { this.plane = null; this.t = 150 + Math.random() * 200; }
  }
}
