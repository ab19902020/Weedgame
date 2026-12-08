// (v1.4.9) The sea against the cliffs: as each wave reaches the foot of a cliff (seaSwash.js, the same timing the sea's
// shader breaks it on) it bursts: a column of white water thrown up the rock face, drops raining back out of it, a mist
// drifting off on the wind. The cliffs' feet come from the coast depth grid (coastDepth.js rocks: water up to 2.5 m
// deep with rock face close by). Near the camera only (250 m), and the bigger the wave the bigger the burst.
// One pooled, instanced draw of soft billboards (as fx.js's puffs), so it never adds draw calls or garbage.
import * as THREE from 'three/webgpu';
import { attribute, uv, float, vec3, smoothstep, length, sin } from 'three/tsl';
import { U } from './env.js';
import { swashFrontJS, swashSizeJS } from './seaSwash.js';

const N = 200, NEAR = 250;
const Z0 = new THREE.Matrix4().makeScale(0, 0, 0), _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _p = new THREE.Vector3(), _s = new THREE.Vector3(), _r = new THREE.Quaternion(), FWD = new THREE.Vector3(0, 0, 1);

export class SeaSpray {
  constructor(G, grid) {
    this.G = G; this.grid = grid;
    const g = new THREE.PlaneGeometry(1, 1);
    this.al = new THREE.InstancedBufferAttribute(new Float32Array(N), 1); this.al.setUsage(THREE.DynamicDrawUsage);
    g.setAttribute('sal', this.al);
    const m = new THREE.MeshBasicNodeMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, fog: true });
    const r = length(uv().sub(0.5)).mul(2);
    // (a soft clump, torn at the edge)
    const soft = float(1).sub(smoothstep(0.25, 1.0, r)).mul(sin(uv().x.mul(11).add(uv().y.mul(8))).mul(0.18).add(0.82));
    m.colorNode = vec3(0.93, 0.96, 1.0).mul(float(1).sub(U.night.mul(0.8)));   // (unlit: dimmed with the day)
    m.opacityNode = soft.mul(attribute('sal', 'float'));
    this.mesh = new THREE.InstancedMesh(g, m, N);
    this.mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage); this.mesh.frustumCulled = false; this.mesh.renderOrder = 3;
    for (let i = 0; i < N; i++) this.mesh.setMatrixAt(i, Z0);
    G.scene?.add(this.mesh);
    this.P = new Float32Array(N * 3); this.V = new Float32Array(N * 3); this.A = new Float32Array(N).fill(9); this.L = new Float32Array(N);
    this.S0 = new Float32Array(N); this.S1 = new Float32Array(N); this.K = new Float32Array(N); this.R = new Float32Array(N); this.i = 0;
    this.bursts = 0;
  }
  emit(x, y, z, vx, vy, vz, s0, s1, life, a) {
    const i = this.i; this.i = (i + 1) % N;
    this.P[i * 3] = x; this.P[i * 3 + 1] = y; this.P[i * 3 + 2] = z; this.V[i * 3] = vx; this.V[i * 3 + 1] = vy; this.V[i * 3 + 2] = vz;
    this.A[i] = 0; this.L[i] = life; this.S0[i] = s0; this.S1[i] = s1; this.K[i] = a; this.R[i] = Math.random() * 6.28;
  }
  // a wave against the rock at c (its foot, nx/nz the way to the face), size 0.55..1
  burst(c, size, sea) {
    const up = 5 + 7 * size, n = Math.round(5 + 9 * size), tx = -c.nz, tz = c.nx;
    for (let k = 0; k < n; k++) {
      const a = (Math.random() - 0.5) * 7, x = c.x + c.nx * 2.5 + tx * a, z = c.z + c.nz * 2.5 + tz * a;
      const v = up * (0.55 + Math.random() * 0.6);
      this.emit(x, sea + 0.3, z, -c.nx * (0.6 + Math.random() * 1.6) + tx * (Math.random() - 0.5) * 2, v, -c.nz * (0.6 + Math.random() * 1.6) + tz * (Math.random() - 0.5) * 2,
        0.9 + Math.random() * 0.8, 3 + size * 3.5 + Math.random() * 2, 1.7 + Math.random() * 1.1, 0.5 + 0.3 * size);
    }
    // the white water churned at the foot, low and wide
    for (let k = 0; k < 4; k++) this.emit(c.x + c.nx * 1.5 + tx * (Math.random() - 0.5) * 8, sea + 0.2, c.z + c.nz * 1.5 + tz * (Math.random() - 0.5) * 8, -c.nx * 1.2, 0.8, -c.nz * 1.2, 2, 5 + size * 2, 2.2, 0.45);
    this.G.breakables?.debris?.burst?.('drop', Math.round(10 + 16 * size), c.x + c.nx * 2.5, sea + 1.2, c.z + c.nz * 2.5, -c.nx * 1.5, up * 0.8, -c.nz * 1.5, 2.5);
    this.bursts++;
  }
  update(dt, cam) {
    const G = this.G, t = G.time || 0, sea = G.island?.seaY ?? 12;
    if (cam && dt > 0) {
      for (const c of this.grid.cliffs || []) {
        const dx = c.x - cam.position.x, dz = c.z - cam.position.z;
        if (dx * dx + dz * dz > NEAR * NEAR) { c.g = 1; continue; }
        const g = swashFrontJS(t, c.x, c.z, c.d), was = c.g ?? g; c.g = g;
        if (was > 0.8 && g < 0.2) { const size = swashSizeJS(t, c.x); if (size > 0.6 || Math.random() < 0.5) this.burst(c, size, sea); }
      }
    }
    if (!cam) return;
    const cq = cam.quaternion, wx = G.U?.wind?.value?.x ?? 0.6, wz = G.U?.wind?.value?.y ?? 0.3; let any = false;
    for (let i = 0; i < N; i++) {
      if (this.A[i] >= this.L[i]) { if (this.A[i] < 9) { this.A[i] = 9; this.mesh.setMatrixAt(i, Z0); this.al.setX(i, 0); any = true; } continue; }
      this.A[i] += dt; const f = Math.min(1, this.A[i] / this.L[i]); any = true;
      // up under its own throw, slowed by the air, falling back; the mist drifting with the wind
      const k = Math.exp(-1.1 * dt), j = i * 3;
      this.V[j] = this.V[j] * k + wx * 0.8 * dt; this.V[j + 1] = this.V[j + 1] * k - 7.5 * dt; this.V[j + 2] = this.V[j + 2] * k + wz * 0.8 * dt;
      this.P[j] += this.V[j] * dt; this.P[j + 1] = Math.max(sea + 0.1, this.P[j + 1] + this.V[j + 1] * dt); this.P[j + 2] += this.V[j + 2] * dt;
      _p.fromArray(this.P, j); _q.copy(cq).multiply(_r.setFromAxisAngle(FWD, this.R[i] + f * 0.8));
      const s = this.S0[i] + (this.S1[i] - this.S0[i]) * (1 - (1 - f) * (1 - f)); _s.set(s, s, s);
      _m.compose(_p, _q, _s); this.mesh.setMatrixAt(i, _m);
      this.al.setX(i, this.K[i] * Math.min(1, f * 10) * (1 - f) * (1 - f * 0.4));
    }
    if (any) { this.mesh.instanceMatrix.needsUpdate = true; this.al.needsUpdate = true; }
  }
}
