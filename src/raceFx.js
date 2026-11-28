// What a race looks like (racing.js), after the big open-world racers:
//  * the driving line: chevrons on the road along the racing line ahead of you, green where you can keep your foot
//    down, amber where you'll need to lift, red where you have to brake for what's coming (worked out from your
//    speed and the corner speeds along the line, for your car's grip), fading out ahead;
//  * checkpoints: a gate of light across the road, two tall pillars and a beam with chevrons running through its
//    curtain, cyan for the next, a dimmer one for the one after, chequered for the finish;
//  * nitro: blue flames out of the exhausts of every car using it, a blue flash of light on the road behind it, and on
//    your screen speed lines streaming past from the edges, a blue edge to the view and the field of view kicked
//    wide (player.js); at very high speed the speed lines come anyway, thinner;
//  * the start lights: three reds, then green.
import * as THREE from 'three/webgpu';
import { float, vec3, uv, texture, smoothstep, fract, abs, attribute, mix } from 'three/tsl';
import { U } from './env.js';
import { K_NITRO } from './fireFx.js';

const N_CHEV = 48, STEP = 3.2;
const idx = (R, i) => R.loop ? ((i % R.n) + R.n) % R.n : Math.max(0, Math.min(R.n - 1, i));
const clamp = (x, a, b) => Math.max(a, Math.min(b, x));

function chevronTexture() {
  const c = document.createElement('canvas'); c.width = 64; c.height = 64; const g = c.getContext('2d');
  g.fillStyle = '#fff'; g.beginPath();
  // an arrowhead pointing along +x (the way you drive)
  g.moveTo(10, 6); g.lineTo(40, 32); g.lineTo(10, 58); g.lineTo(24, 58); g.lineTo(54, 32); g.lineTo(24, 6); g.closePath(); g.fill();
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}

export class RaceFx {
  constructor(G) {
    this.G = G; this.built = false; this.t = 0;
    this._c = new THREE.Color(); this._m = new THREE.Matrix4(); this._q = new THREE.Quaternion(); this._p = new THREE.Vector3(); this._s = new THREE.Vector3(); this._y = new THREE.Vector3(0, 1, 0);
  }
  build() {
    if (this.built) return; this.built = true;
    const G = this.G;
    // ---- the driving line
    const g = new THREE.PlaneGeometry(1, 1); g.rotateX(-Math.PI / 2);
    const fade = new THREE.InstancedBufferAttribute(new Float32Array(N_CHEV), 1); fade.setUsage(THREE.DynamicDrawUsage); g.setAttribute('iFade', fade);
    const m = new THREE.MeshBasicNodeMaterial({ transparent: true, depthWrite: false, fog: false });
    m.polygonOffset = true; m.polygonOffsetFactor = -4; m.polygonOffsetUnits = -4;
    const tx = texture(chevronTexture(), uv());
    m.colorNode = vec3(1.4, 1.4, 1.4);   // (times the per-chevron colour: instanceColor)
    m.opacityNode = tx.a.mul(attribute('iFade', 'float')).mul(0.85);
    this.line = new THREE.InstancedMesh(g, m, N_CHEV); this.line.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    this.line.frustumCulled = false; this.line.count = 0; this.line.renderOrder = 3; this.lineFade = fade;
    this.line.setColorAt(0, this._c.set(1, 1, 1)); this.line.instanceColor.setUsage(THREE.DynamicDrawUsage);
    G.scene.add(this.line);
    // ---- the gates
    this.gates = [this.makeGate(0x35e0ff, 1), this.makeGate(0x35e0ff, 0.35)];
    // ---- the screen: speed lines and a blue edge while the nitro burns
    const cv = this.speed = document.createElement('canvas'); cv.id = 'speedLines';
    Object.assign(cv.style, { position: 'fixed', inset: '0', width: '100%', height: '100%', pointerEvents: 'none', zIndex: 8 });
    document.body.append(cv);
    const edge = this.edge = document.createElement('div'); edge.id = 'nitroEdge';
    Object.assign(edge.style, { position: 'fixed', inset: '0', pointerEvents: 'none', zIndex: 8, opacity: 0, background: 'radial-gradient(ellipse at center, rgba(0,0,0,0) 55%, rgba(40,120,255,0.38) 100%)', transition: 'opacity .15s' });
    document.body.append(edge);
    this.streaks = Array.from({ length: 56 }, () => ({ a: Math.random() * Math.PI * 2, r: Math.random(), v: 0.8 + Math.random() * 1.4, w: 0.5 + Math.random() * 1.6, l: 0.08 + Math.random() * 0.16 }));
  }
  // a gate: two pillars of light, a beam over the road, and a curtain between them with chevrons running through it
  makeGate(color, strength) {
    const grp = new THREE.Group(), col = new THREE.Color(color);
    const glow = new THREE.MeshBasicNodeMaterial({ color: col.clone().multiplyScalar(2.2 * strength), transparent: true, opacity: 0.95, depthWrite: false, blending: THREE.AdditiveBlending, fog: false });
    for (const s of [-1, 1]) { const p = new THREE.Mesh(new THREE.BoxGeometry(0.28, 1, 0.28), glow); p.position.set(0, 0.5, s * 0.5); p.userData.post = s; grp.add(p); }
    const beam = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.3, 1), glow); beam.userData.beam = true; grp.add(beam);
    // the curtain: a gradient rising off the road, chevrons sliding through it the way you're going
    const cm = new THREE.MeshBasicNodeMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, fog: false });
    const u = uv(), chev = fract(u.y.mul(3.5).add(abs(u.x.sub(0.5)).mul(1.4)).sub(U.t.mul(1.2)));   // (chevrons rising up it)
    const band = smoothstep(0.0, 0.08, chev).mul(smoothstep(0.32, 0.22, chev));
    cm.colorNode = vec3(col.r, col.g, col.b).mul(strength).mul(1.6);
    cm.opacityNode = mix(float(0.1), float(0.55), band).mul(smoothstep(1, 0.15, u.y)).mul(smoothstep(0, 0.04, u.y));
    const curtain = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), cm); curtain.rotation.y = Math.PI / 2; curtain.userData.curtain = true; grp.add(curtain);
    grp.visible = false; this.G.scene.add(grp);
    grp.userData.parts = { glow, cm, curtain, beam };
    return grp;
  }
  placeGate(g, R, i, finish) {
    const a = idx(R, i - 1), b = idx(R, i + 1), hd = Math.atan2(R.Z[b] - R.Z[a], R.X[b] - R.X[a]), w = Math.max(7, (R.HW[i] || 4) * 2 + 4), h = 5.2;
    const y = this.G.tiles?.ground?.(R.X[i], R.Z[i], R.Y[i] + 1) ?? R.Y[i];
    g.position.set(R.X[i], y, R.Z[i]); g.rotation.set(0, -hd, 0); g.visible = true;
    for (const o of g.children) {
      if (o.userData.post) { o.scale.set(1, h, 1); o.position.set(0, h / 2, o.userData.post * w / 2); }
      else if (o.userData.beam) { o.scale.set(1, 1, w + 0.3); o.position.set(0, h, 0); }
      else if (o.userData.curtain) { o.scale.set(w, h, 1); o.position.set(0, h / 2, 0); }
    }
    const c = finish ? [1, 0.82, 0.2] : [0.21, 0.88, 1];
    g.userData.parts.glow.color.setRGB(c[0] * 2.2, c[1] * 2.2, c[2] * 2.2);
  }
  hide() { if (!this.built) return; this.line.count = 0; this.line.visible = false; for (const g of this.gates) g.visible = false; this.lines(0, 0, 0); }
  // ------------------------------------------------------------------ per frame (racing.js, while racing)
  update(dt, race) {
    this.build(); this.t += dt;
    const G = this.G, R = race.V, me = race.me, car = me.v;
    // ---- the driving line: from just ahead of you, about 150 m on
    const sp = Math.max(0, car.sp || 0), grip = Math.sqrt(race.gripMe || 1);
    const brake = 0.9 * 9.81;
    let n = 0;
    if (G.settings?.drivingLine !== false && race.state === 'racing' && me.done == null) {
      const start = me.i + 2, end = R.loop ? start + Math.round(150 / 4) : Math.min(R.n - 2, start + Math.round(150 / 4));
      let acc = 0, prevX = R.X[idx(R, start)], prevZ = R.Z[idx(R, start)], dist = 0;
      for (let j = start; j < end && n < N_CHEV; j++) {
        const k = idx(R, j), k2 = idx(R, j + 1), seg = Math.hypot(R.X[k] - prevX, R.Z[k] - prevZ); prevX = R.X[k]; prevZ = R.Z[k];
        dist += seg; acc += seg; if (acc < STEP) continue; acc = 0;
        // the speed you could be doing by the time you get here braking hard, against what the corner allows
        const allow = R.VMAX[k] * grip * 1.02, need = Math.sqrt(Math.max(0, sp * sp - 2 * brake * Math.max(0, dist - 8)));
        const over = need - allow;   // > 0: you'll be too fast here unless you brake
        if (over > 4) this._c.setRGB(1, 0.12, 0.08); else if (over > -2) this._c.setRGB(1, 0.72, 0.1); else this._c.setRGB(0.15, 0.95, 0.4);
        const hd = Math.atan2(R.Z[k2] - R.Z[k], R.X[k2] - R.X[k]), y = G.tiles.ground(R.X[k], R.Z[k], R.Y[k] + 1) ?? R.Y[k];
        this._q.setFromAxisAngle(this._y, -hd);
        this._m.compose(this._p.set(R.X[k], y + 0.07, R.Z[k]), this._q, this._s.set(1.5, 1, 1.2));
        this.line.setMatrixAt(n, this._m); this.line.setColorAt(n, this._c);
        this.lineFade.array[n] = clamp(1 - dist / 150, 0, 1) * clamp((dist - 4) / 6, 0, 1);
        n++;
      }
    }
    this.line.count = n; this.line.visible = n > 0;
    if (n) { this.line.instanceMatrix.needsUpdate = true; this.line.instanceColor.needsUpdate = true; this.lineFade.needsUpdate = true; }
    // ---- the gates: the next bright, the one after dim
    const V = R, cps = V.checkpoints;
    if (race.state === 'racing' && me.done == null) {
      const last = me.cp === cps.length - 1 && me.lap === V.laps - 1;
      this.placeGate(this.gates[0], V, cps[me.cp], last);
      const n2 = cps[me.cp + 1] ?? (V.loop && me.lap + 1 < V.laps ? cps[0] : null);
      if (n2 != null) this.placeGate(this.gates[1], V, n2, me.cp + 1 === cps.length - 1 && me.lap === V.laps - 1); else this.gates[1].visible = false;
    } else for (const g of this.gates) g.visible = false;
    // ---- nitro flames out of the exhausts of everyone using it (near you)
    const cam = G.camera.position;
    for (const r of race.racers) {
      const v = r.v; if (!(v.boost > 0.05) || v.hidden) continue;
      if ((v.x - cam.x) ** 2 + (v.z - cam.z) ** 2 > 160 * 160) continue;
      this.exhaust(v, dt);
    }
    // ---- your screen
    const boost = car.boost || 0, fast = clamp((sp - 42) / 25, 0, 1);
    this.lines(dt, Math.max(boost, fast * 0.45), boost);
  }
  // blue flames from the twin exhausts, blown back past the car
  exhaust(v, dt) {
    const F = this.G.fireFx; if (!F) return; F.build();
    const c = Math.cos(v.heading), s = Math.sin(v.heading), L = v.def.L / 2, vx = v.ph?.vx || c * (v.sp || 0), vz = v.ph?.vz || s * (v.sp || 0), k = v.boost;
    v._nx = (v._nx || 0) + dt * 70 * k;
    while (v._nx >= 1) {
      v._nx -= 1;
      for (const side of [-0.38, 0.38]) {
        const x = v.x - c * (L - 0.05) - s * side, z = v.z - s * (L - 0.05) + c * side, y = (v.y || 0) + 0.38;
        const back = 7 + Math.random() * 5, sz = (0.28 + Math.random() * 0.22) * (0.6 + 0.4 * k);
        F.flame(K_NITRO, x, y, z, vx - c * back + (Math.random() - 0.5), (Math.random() - 0.3) * 0.6, vz - s * back + (Math.random() - 0.5), 0.1 + Math.random() * 0.1, sz, sz * 2.4, 1, 3, 1.4, 0.5, 0);
      }
    }
    F.light(v.x - c * (L + 1), (v.y || 0) + 0.5, v.z - s * (L + 1), 0.35, 0.55, 1, 2.2 * k, 7);
  }
  // speed lines streaming in from the edges of the screen (2D canvas over the game, at half resolution)
  lines(dt, k, boost) {
    const cv = this.speed; if (!cv) return;
    this.edge.style.opacity = (boost * 0.9).toFixed(2);
    if (k < 0.02) { if (this._drawn) { cv.getContext('2d').clearRect(0, 0, cv.width, cv.height); this._drawn = false; } return; }
    const W = Math.round(innerWidth / 2), H = Math.round(innerHeight / 2);
    if (cv.width !== W || cv.height !== H) { cv.width = W; cv.height = H; }
    const g = cv.getContext('2d'); g.clearRect(0, 0, W, H); this._drawn = true;
    const cx = W / 2, cy = H * 0.46, R = Math.hypot(W, H) * 0.55;
    g.lineCap = 'round';
    for (const s of this.streaks) {
      s.r -= dt * s.v * (0.8 + k * 1.6);
      if (s.r < 0.35) { s.r = 1 + Math.random() * 0.15; s.a = Math.random() * Math.PI * 2; s.v = 0.8 + Math.random() * 1.4; }
      const r0 = s.r * R, r1 = (s.r + s.l * (0.6 + k)) * R, ca = Math.cos(s.a), sa = Math.sin(s.a);
      const a = Math.min(1, (s.r - 0.35) * 3) * k * (boost > 0.05 ? 0.55 : 0.32);
      g.strokeStyle = boost > 0.05 ? `rgba(200,230,255,${a.toFixed(3)})` : `rgba(255,255,255,${a.toFixed(3)})`;
      g.lineWidth = s.w * (0.6 + k * 0.8);
      g.beginPath(); g.moveTo(cx + ca * r0, cy + sa * r0 * 0.8); g.lineTo(cx + ca * r1, cy + sa * r1 * 0.8); g.stroke();
    }
  }
}
