// Flying bits: glass, plastic and paint chips, bricks, wood splinters and leaves (one lit instanced draw),
// plus sparks (one unlit, HDR-bright draw so the bloom picks them up). Pieces tumble under gravity, bounce
// and skid on the ground, then lie there for a while and shrink away. Ring buffers: the oldest piece is
// reused when the pool is full, so a big pile-up can never grow the cost.
import * as THREE from 'three/webgpu';
import { vec3, float, abs, max, min, smoothstep, positionLocal, fract, sin, dot, floor } from 'three/tsl';

const MAX = 1500, MAXS = 260;
// per kind: size range (x, y, z in metres), drag, bounce, lifetime on the ground (s), colour (linear)
const KINDS = {
  glass: { s: [0.045, 0.014, 0.05], v: 0.6, drag: 0.4, bounce: 0.35, life: 18, col: [0.62, 0.72, 0.78] },
  chip: { s: [0.11, 0.01, 0.08], v: 0.8, drag: 0.6, bounce: 0.3, life: 25, col: [0.02, 0.02, 0.022] },
  brick: { s: [0.2, 0.065, 0.1], v: 0.35, drag: 0.05, bounce: 0.18, life: 200, col: [0.36, 0.13, 0.08] },
  rubble: { s: [0.09, 0.06, 0.08], v: 0.7, drag: 0.08, bounce: 0.2, life: 160, col: [0.3, 0.28, 0.26] },
  grit: { s: [0.028, 0.02, 0.024], v: 0.6, drag: 0.15, bounce: 0.2, life: 14, col: [0.3, 0.28, 0.26] },        // a bullet's chips of brick and tarmac
  splinter: { s: [0.45, 0.025, 0.07], v: 0.6, drag: 0.2, bounce: 0.25, life: 40, col: [0.3, 0.2, 0.11] },
  leaf: { s: [0.06, 0.004, 0.045], v: 0.5, drag: 3.2, bounce: 0.05, life: 22, col: [0.09, 0.2, 0.05] },
  twig: { s: [0.3, 0.015, 0.015], v: 0.6, drag: 1.2, bounce: 0.1, life: 22, col: [0.18, 0.12, 0.07] },
  plastic: { s: [0.16, 0.015, 0.1], v: 0.8, drag: 0.5, bounce: 0.3, life: 30, col: [0.03, 0.03, 0.03] },
  drop: { s: [0.035, 0.035, 0.035], v: 0.2, drag: 0.4, bounce: 0, life: 0.9, col: [0.8, 0.86, 0.9] },          // splash droplets
  plate: { s: [0.52, 0.012, 0.11], v: 0.05, drag: 0.3, bounce: 0.3, life: 90, col: [0.85, 0.85, 0.82] },     // number plate
  trim: { s: [0.9, 0.05, 0.12], v: 0.3, drag: 0.15, bounce: 0.25, life: 90, col: [0.025, 0.025, 0.028] },   // bumper trim / grille
  panel: { s: [0.95, 0.025, 0.62], v: 0.35, drag: 0.35, bounce: 0.22, life: 150, col: [0.03, 0.028, 0.026] }, // a bonnet, a door skin (vehicleFire.js)
  chunk: { s: [0.24, 0.15, 0.2], v: 0.5, drag: 0.04, bounce: 0.18, life: 150, col: [0.045, 0.043, 0.04] },     // lumps of the engine and the running gear
  // (v1.2) what comes off a car in a crash
  lens: { s: [0.07, 0.012, 0.05], v: 0.3, drag: 0.4, bounce: 0.3, life: 30, col: [0.75, 0.78, 0.8] },          // headlamp / tail-lamp lens
  mirror: { s: [0.22, 0.13, 0.11], v: 0.2, drag: 0.15, bounce: 0.3, life: 120, col: [0.03, 0.03, 0.03] },      // a wing mirror
  bumper: { s: [1.55, 0.24, 0.16], v: 0.15, drag: 0.12, bounce: 0.2, life: 150, col: [0.03, 0.03, 0.03] },    // a bumper cover
  hubcap: { s: [0.36, 0.035, 0.36], v: 0.1, drag: 0.08, bounce: 0.45, life: 120, col: [0.62, 0.63, 0.65] },  // a wheel trim, rolling away
};

export class Debris {
  constructor(scene, groundAt) {
    this.groundAt = groundAt;
    const g = new THREE.BoxGeometry(1, 1, 1);
    const mat = new THREE.MeshStandardNodeMaterial({ roughness: 0.55, metalness: 0.05 });
    // (v1.2.3) every piece's edges darker and chipped, its faces speckled, so a brick reads as a broken brick (mortar
    // still on it, a chipped arris) and not a smooth coloured box. On the unit box: how close to an edge, from the two
    // largest of |x|, |y|, |z|
    { const a = abs(positionLocal), hi = max(a.x, max(a.y, a.z)), lo = min(a.x, min(a.y, a.z)), mid = a.x.add(a.y).add(a.z).sub(hi).sub(lo);
      const sp = fract(sin(dot(floor(positionLocal.mul(9)), vec3(12.9898, 78.233, 37.719))).mul(43758.5453));
      mat.colorNode = vec3(float(1).sub(smoothstep(0.36, 0.5, mid).mul(0.38)).mul(sp.mul(0.3).add(0.82))); }
    this.mesh = new THREE.InstancedMesh(g, mat, MAX);
    this.mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    this.mesh.frustumCulled = false; this.mesh.count = 0; this.mesh.receiveShadow = true;
    this.mesh.setColorAt(0, new THREE.Color(1, 1, 1)); this.mesh.instanceColor.setUsage(THREE.DynamicDrawUsage);
    scene.add(this.mesh);
    const sm = new THREE.MeshBasicNodeMaterial({ fog: false });
    sm.colorNode = vec3(6, 2.6, 0.7);            // far above 1: blooms as hot metal
    this.sparks = new THREE.InstancedMesh(g, sm, MAXS);
    this.sparks.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    this.sparks.frustumCulled = false; this.sparks.count = 0;
    scene.add(this.sparks);
    // piece state: position, velocity, rotation (euler), spin, size, age, life, rest flag, kind index
    this.P = new Float32Array(MAX * 3); this.V = new Float32Array(MAX * 3); this.R = new Float32Array(MAX * 3);
    this.W = new Float32Array(MAX * 3); this.S = new Float32Array(MAX * 3); this.A = new Float32Array(MAX).fill(-1);
    this.L = new Float32Array(MAX); this.rest = new Uint8Array(MAX); this.k = [];
    // (v1.7.4) the ground under each piece, and where it was looked up: a piece in the air asks again only once it's
    // gone half a metre sideways (a big explosion had a thousand and more ground lookups a frame)
    this.GY = new Float32Array(MAX); this.GX = new Float32Array(MAX).fill(1e9); this.GZ = new Float32Array(MAX);
    this.i = 0; this.n = 0;
    // (v1.7.21) the solid pieces Rapier moves (physics.js): rb[i] set, the rotation a quaternion in Q
    this.Q = new Float32Array(MAX * 4); this.rb = new Uint8Array(MAX); this.phys = null;
    this.sp = new Float32Array(MAXS * 3); this.sv = new Float32Array(MAXS * 3); this.sa = new Float32Array(MAXS).fill(9); this.sl = new Float32Array(MAXS);
    this.si = 0;
    this._m = new THREE.Matrix4(); this._q = new THREE.Quaternion(); this._e = new THREE.Euler(); this._p = new THREE.Vector3(); this._s = new THREE.Vector3(); this._c = new THREE.Color();
    this._z = new THREE.Matrix4().makeScale(0, 0, 0);
    for (let i = 0; i < MAX; i++) this.mesh.setMatrixAt(i, this._z);
    for (let i = 0; i < MAXS; i++) this.sparks.setMatrixAt(i, this._z);
  }
  // n pieces of a kind from (x, y, z), thrown with velocity (vx, vy, vz) plus a spread; col overrides the colour
  burst(kind, n, x, y, z, vx, vy, vz, spread = 2, col = null) {
    const K = KINDS[kind];
    for (let j = 0; j < n; j++) {
      const i = this.i; this.i = (this.i + 1) % MAX; this.n = Math.min(MAX, this.n + 1);
      if (this.rb[i]) { this.phys?.release(i); this.rb[i] = 0; }
      const sz = 0.6 + Math.random() * 0.8;
      // (v1.7.4: written in place: an array a value made thousands of throwaway arrays in a big explosion)
      const o = i * 3, P = this.P, V = this.V, R = this.R, W = this.W, S = this.S;
      P[o] = x + (Math.random() - 0.5) * 0.4; P[o + 1] = y + (Math.random() - 0.5) * 0.3; P[o + 2] = z + (Math.random() - 0.5) * 0.4;
      V[o] = vx + (Math.random() - 0.5) * spread * 2; V[o + 1] = vy + Math.random() * spread; V[o + 2] = vz + (Math.random() - 0.5) * spread * 2;
      R[o] = Math.random() * 6.28; R[o + 1] = Math.random() * 6.28; R[o + 2] = Math.random() * 6.28;
      W[o] = (Math.random() - 0.5) * 24; W[o + 1] = (Math.random() - 0.5) * 24; W[o + 2] = (Math.random() - 0.5) * 24;
      S[o] = K.s[0] * sz; S[o + 1] = K.s[1] * (0.8 + Math.random() * 0.4); S[o + 2] = K.s[2] * sz;
      this.A[i] = 0; this.L[i] = K.life * (0.7 + Math.random() * 0.6); this.rest[i] = 0; this.k[i] = K; this.GX[i] = 1e9;
      if (this.phys?.solid(kind) && this.phys.add(i, kind, P[o], P[o + 1], P[o + 2], V[o], V[o + 1], V[o + 2], R[o], R[o + 1], R[o + 2], W[o], W[o + 1], W[o + 2], S[o], S[o + 1], S[o + 2], K.bounce, K.drag)) this.rb[i] = 1;
      const c = col || K.col, t = 1 - K.v / 2 + Math.random() * K.v;
      this.mesh.setColorAt(i, this._c.setRGB(c[0] * t, c[1] * t, c[2] * t));
    }
    this.mesh.instanceColor.needsUpdate = true;
  }
  // (v1.7.21) a piece Rapier's let go of (physics.js, full up): lying still, it stays put; still moving, it's ours again
  unrig(i) {
    const v = this.phys?.freedV?.get(i); this.phys?.freedV?.delete(i);
    if (!v) { this.rest[i] = 1; return; }
    const q = i * 4, o = i * 3;
    this._e.setFromQuaternion(this._q.set(this.Q[q], this.Q[q + 1], this.Q[q + 2], this.Q[q + 3]));
    this.R[o] = this._e.x; this.R[o + 1] = this._e.y; this.R[o + 2] = this._e.z;
    this.V[o] = v[0]; this.V[o + 1] = v[1]; this.V[o + 2] = v[2]; this.W[o] = this.W[o + 1] = this.W[o + 2] = 0;
    this.rb[i] = 0; this.rest[i] = 0; this.GX[i] = 1e9;
  }
  spark(n, x, y, z, vx, vy, vz, spread = 3) {
    for (let j = 0; j < n; j++) {
      const i = this.si; this.si = (this.si + 1) % MAXS;
      const o = i * 3; this.sp[o] = x; this.sp[o + 1] = y; this.sp[o + 2] = z;
      this.sv[o] = vx + (Math.random() - 0.5) * spread * 2; this.sv[o + 1] = vy + Math.random() * spread; this.sv[o + 2] = vz + (Math.random() - 0.5) * spread * 2;
      this.sa[i] = 0; this.sl[i] = 0.25 + Math.random() * 0.45;
    }
  }
  update(dt) {
    if (dt <= 0) return;
    const P = this.P, V = this.V, R = this.R, W = this.W, S = this.S, m = this._m;
    this.phys?.step(dt, this);   // (v1.7.21: the solid pieces: Rapier)
    let moved = false;
    for (let i = 0; i < this.n; i++) {
      if (this.A[i] < 0) continue;
      const K = this.k[i];
      this.A[i] += dt;
      const fade = Math.min(1, (this.L[i] - this.A[i]) / 1.5);
      if (fade <= 0) { this.A[i] = -1; if (this.rb[i]) { this.phys?.release(i); this.rb[i] = 0; } this.mesh.setMatrixAt(i, this._z); moved = true; continue; }
      if (this.rb[i]) {
        // (Rapier's: where it is and how it lies, as physics.js left them)
        if (this.rest[i] && fade >= 1 && this._rbDone?.[i]) continue;
        const o = i * 3, q = i * 4;
        this._q.set(this.Q[q], this.Q[q + 1], this.Q[q + 2], this.Q[q + 3]);
        m.compose(this._p.set(P[o], P[o + 1], P[o + 2]), this._q, this._s.set(S[o] * fade, S[o + 1] * fade, S[o + 2] * fade));
        this.mesh.setMatrixAt(i, m); moved = true;
        (this._rbDone ||= new Uint8Array(MAX))[i] = this.rest[i];
        continue;
      }
      if (!this.rest[i]) {
        const o = i * 3, d = Math.exp(-K.drag * dt);
        V[o] *= d; V[o + 2] *= d; V[o + 1] = V[o + 1] * d - 9.81 * dt;
        if (K === KINDS.leaf || K === KINDS.twig) {
          // leaves flutter: lift against the fall and a sideways wobble
          V[o + 1] = Math.max(V[o + 1], -1.3); V[o] += Math.sin(this.A[i] * 7 + i) * dt * 2.2; V[o + 2] += Math.cos(this.A[i] * 6 + i * 1.7) * dt * 2.2;
        }
        P[o] += V[o] * dt; P[o + 1] += V[o + 1] * dt; P[o + 2] += V[o + 2] * dt;
        R[o] += W[o] * dt; R[o + 1] += W[o + 1] * dt; R[o + 2] += W[o + 2] * dt;
        if (Math.abs(P[o] - this.GX[i]) > 0.5 || Math.abs(P[o + 2] - this.GZ[i]) > 0.5) { this.GX[i] = P[o]; this.GZ[i] = P[o + 2]; this.GY[i] = this.groundAt(P[o], P[o + 2], P[o + 1] + 0.5); }
        const gy = this.GY[i] + S[o + 1] * 0.5;
        if (P[o + 1] < gy) {
          P[o + 1] = gy;
          if (V[o + 1] < -1.2) { V[o + 1] *= -K.bounce; V[o] *= 0.6; V[o + 2] *= 0.6; W[o] *= 0.6; W[o + 1] *= 0.6; W[o + 2] *= 0.6; }
          else {
            // lying down: skid to a stop and settle flat (pieces are thin in y)
            V[o + 1] = 0; const f = Math.exp(-6 * dt); V[o] *= f; V[o + 2] *= f;
            W[o] *= f; W[o + 1] *= f; W[o + 2] *= f;
            R[o] += (Math.round(R[o] / Math.PI) * Math.PI - R[o]) * Math.min(1, dt * 8);
            R[o + 2] += (Math.round(R[o + 2] / Math.PI) * Math.PI - R[o + 2]) * Math.min(1, dt * 8);
            if (V[o] * V[o] + V[o + 2] * V[o + 2] < 0.01) this.rest[i] = 1;
          }
        }
      } else if (fade >= 1) continue;
      const o = i * 3;
      this._q.setFromEuler(this._e.set(R[o], R[o + 1], R[o + 2]));
      m.compose(this._p.set(P[o], P[o + 1], P[o + 2]), this._q, this._s.set(S[o] * fade, S[o + 1] * fade, S[o + 2] * fade));
      this.mesh.setMatrixAt(i, m); moved = true;
    }
    // (v1.7.4: only the pieces in use go up to the GPU, not all 1500 every frame)
    if (moved) { const IM = this.mesh.instanceMatrix; this.mesh.count = this.n; IM.clearUpdateRanges?.(); IM.addUpdateRange?.(0, this.n * 16); IM.needsUpdate = true; }
    // sparks: short bright streaks along their velocity
    let live = 0;
    for (let i = 0; i < MAXS; i++) {
      if (this.sa[i] >= this.sl[i]) { if (this.sa[i] < 9) { this.sa[i] = 9; this.sparks.setMatrixAt(i, this._z); } continue; }
      live++;
      const o = i * 3; this.sa[i] += dt;
      this.sv[o + 1] -= 9.81 * dt;
      this.sp[o] += this.sv[o] * dt; this.sp[o + 1] += this.sv[o + 1] * dt; this.sp[o + 2] += this.sv[o + 2] * dt;
      const gy = this.groundAt(this.sp[o], this.sp[o + 2], this.sp[o + 1]);
      if (this.sp[o + 1] < gy) { this.sp[o + 1] = gy; this.sv[o + 1] *= -0.4; this.sv[o] *= 0.7; this.sv[o + 2] *= 0.7; }
      const vx = this.sv[o], vy = this.sv[o + 1], vz = this.sv[o + 2], sp = Math.hypot(vx, vy, vz) || 1;
      this._p.set(vx / sp, vy / sp, vz / sp);
      this._q.setFromUnitVectors(this._s.set(0, 0, 1), this._p);
      const k = 1 - this.sa[i] / this.sl[i];
      m.compose(this._p.set(this.sp[o], this.sp[o + 1], this.sp[o + 2]), this._q, this._s.set(0.012 * k, 0.012 * k, Math.min(0.5, sp * 0.03) * k + 0.02));
      this.sparks.setMatrixAt(i, m);
    }
    this.sparks.count = live ? MAXS : 0;
    if (live || this._sl) this.sparks.instanceMatrix.needsUpdate = true;
    this._sl = live;
  }
}
