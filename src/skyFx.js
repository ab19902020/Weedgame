// Weather in the sky that comes and goes in a moment: lightning bolts and their thunder, and shooting stars.
//
//   Lightning (weather.js lightning() decides when and where a strike is; this draws and sounds it). A strike that
//   comes to ground within sight is drawn as a bolt: a jagged main channel from the cloud base down to the ground,
//   made by midpoint displacement, with a few forked branches, as camera-facing ribbons (a white-hot core in a
//   blue-violet glow, additive, picked up by the bloom). It flickers with the strike's return strokes and is gone
//   in a fraction of a second. The flash itself (sky, clouds, fog, the whole scene's light) is weather.js and
//   sky.js. Thunder arrives at the speed of sound: a sharp crack and a rolling rumble from a near strike, a long
//   low grumble from a distant one, panned to where the strike was, muffled indoors. Synthesised (filtered brown
//   noise) on the game's own audio bus, so it needs no sample.
//
//   Shooting stars: on a clear, dark night a meteor streaks across the sky every half a minute or so.
import * as THREE from 'three/webgpu';
import { float, vec3, vec4, uv, abs, smoothstep, attribute, pow, uniform } from 'three/tsl';
import { U } from './env.js';

const SEGS = 200;          // ribbon quads: the main channel and its branches
const MAX_BOLT = 2300;     // (inside the camera's far plane; further strikes light the cloud but show no channel)

export class SkyFx {
  constructor(G) {
    this.G = G;
    this.lastStrike = 0; this.boltOn = false; this.meteor = null; this._meteorT = 12;
    // the bolt: SEGS quads (4 vertices each), rebuilt for every strike
    const g = new THREE.BufferGeometry();
    this.pos = new Float32Array(SEGS * 4 * 3); this.uvs = new Float32Array(SEGS * 4 * 2); this.lum = new Float32Array(SEGS * 4);
    const idx = new Uint16Array(SEGS * 6);
    for (let i = 0; i < SEGS; i++) {
      const v = i * 4; idx.set([v, v + 1, v + 2, v + 2, v + 1, v + 3], i * 6);
      this.uvs.set([0, 0, 1, 0, 0, 1, 1, 1], i * 8);
    }
    g.setAttribute('position', new THREE.BufferAttribute(this.pos, 3).setUsage(THREE.DynamicDrawUsage));
    g.setAttribute('uv', new THREE.BufferAttribute(this.uvs, 2));
    g.setAttribute('lum', new THREE.BufferAttribute(this.lum, 1).setUsage(THREE.DynamicDrawUsage));
    g.setIndex(new THREE.BufferAttribute(idx, 1));
    g.setDrawRange(0, 0);
    const m = new THREE.MeshBasicNodeMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, fog: false });
    {
      const across = abs(uv().x.sub(0.5)).mul(2);
      const core = smoothstep(0.24, 0.0, across), glow = pow(float(1).sub(across), 3);
      const lum = attribute('lum', 'float');
      // white-hot core in a violet-blue glow; the strength follows the flash (the return strokes' flicker)
      // (the raw strike strength, not the sky flash: a bolt is as blinding by day as by night)
      this.uK = uniform(0);
      m.colorNode = vec4(vec3(0.95, 0.97, 1.0).mul(core.mul(40)).add(vec3(0.6, 0.62, 1.0).mul(glow.mul(3.5))).mul(lum).mul(this.uK), 1);
    }
    this.bolt = new THREE.Mesh(g, m);
    this.bolt.frustumCulled = false; this.bolt.renderOrder = 6; this.bolt.visible = false;
    G.scene.add(this.bolt);
    // the shooting star: one quad, head bright, tail fading
    const mg = new THREE.BufferGeometry();
    this.mpos = new Float32Array(12);
    mg.setAttribute('position', new THREE.BufferAttribute(this.mpos, 3).setUsage(THREE.DynamicDrawUsage));
    mg.setAttribute('uv', new THREE.BufferAttribute(new Float32Array([0, 0, 1, 0, 0, 1, 1, 1]), 2));
    mg.setIndex([0, 1, 2, 2, 1, 3]);
    const mm = new THREE.MeshBasicNodeMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, fog: false });
    {
      const q = uv(), across = abs(q.x.sub(0.5)).mul(2);
      mm.colorNode = vec4(vec3(0.85, 0.92, 1.0).mul(smoothstep(1, 0, across).mul(pow(q.y, 2.2)).mul(6)).mul(smoothstep(0.04, 0.35, U.starVis)), 1);
    }
    this.meteorMesh = new THREE.Mesh(mg, mm);
    this.meteorMesh.frustumCulled = false; this.meteorMesh.visible = false; this.meteorMesh.renderOrder = 6;
    G.scene.add(this.meteorMesh);
  }

  update(dt) {
    const G = this.G, W = G.world, S = W.strike, cam = G.camera.position;
    // a new strike: draw its bolt if it came to ground within sight
    if (S && S.id !== this.lastStrike) {
      this.lastStrike = S.id;
      this.boltOn = S.ground && S.dist < Math.min(MAX_BOLT, G.camera.far * 0.92) && !G.brothers?.me?.inside;
      if (this.boltOn) this.buildBolt(S, cam);
    }
    if (!S) this.boltOn = false;
    this.bolt.visible = this.boltOn && W.flash > 0.02;
    this.uK.value = Math.min(1.5, W.flash * 1.6);
    // thunder on its way at the speed of sound
    for (let i = W.thunder.length - 1; i >= 0; i--) {
      const T = W.thunder[i]; T.at -= dt;
      if (T.at <= 0) { W.thunder.splice(i, 1); this.thunder(T); }
    }
    if (W.thunder.length > 6) W.thunder.splice(0, W.thunder.length - 6);
    this.updateMeteor(dt, cam);
  }

  // the channel: midpoint displacement from the cloud base to the ground, a few forks off it
  buildBolt(S, cam) {
    const G = this.G, rnd = mulberry(S.seed);
    const x = cam.x + Math.cos(S.ang) * S.dist, z = cam.z + Math.sin(S.ang) * S.dist;
    const gy = G.tiles.ground?.(x, z, cam.y) ?? 40, top = gy + Math.max(220, U.cloudBase.value * 0.9);
    const main = [[x + (rnd() - 0.5) * 300, top, z + (rnd() - 0.5) * 300], [x, gy, z]];
    const jag = (pts, depth, rough) => {
      for (let d = 0; d < depth; d++) {
        const out = [pts[0]];
        for (let i = 1; i < pts.length; i++) {
          const a = pts[i - 1], b = pts[i], L = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]) * rough;
          out.push([(a[0] + b[0]) / 2 + (rnd() - 0.5) * L, (a[1] + b[1]) / 2 + (rnd() - 0.5) * L * 0.35, (a[2] + b[2]) / 2 + (rnd() - 0.5) * L], b);
        }
        pts = out;
      }
      return pts;
    };
    const chan = jag(main, 6, 0.42);
    const lines = [[chan, 1]];
    for (let k = 0, n = 2 + Math.floor(rnd() * 4); k < n; k++) {
      const i0 = Math.floor(chan.length * (0.08 + rnd() * 0.55)), a = chan[i0], len = (top - gy) * (0.15 + rnd() * 0.3);
      const ang = rnd() * Math.PI * 2;
      const end = [a[0] + Math.cos(ang) * len * 0.8, a[1] - len * (0.6 + rnd() * 0.4), a[2] + Math.sin(ang) * len * 0.8];
      lines.push([jag([a, end], 4, 0.5), 0.3 + rnd() * 0.25]);
    }
    const w0 = Math.max(12, S.dist * 0.016), P = this.pos, Lm = this.lum;
    let q = 0;
    const side = new THREE.Vector3(), seg = new THREE.Vector3(), view = new THREE.Vector3();
    for (const [pts, bright] of lines) {
      for (let i = 1; i < pts.length && q < SEGS; i++, q++) {
        const a = pts[i - 1], b = pts[i];
        seg.set(b[0] - a[0], b[1] - a[1], b[2] - a[2]); view.set(cam.x - a[0], cam.y - a[1], cam.z - a[2]);
        side.crossVectors(seg, view).normalize().multiplyScalar(w0 * (bright < 1 ? 0.6 : 1) / 2);
        const v = q * 12;
        P[v] = a[0] - side.x; P[v + 1] = a[1] - side.y; P[v + 2] = a[2] - side.z;
        P[v + 3] = a[0] + side.x; P[v + 4] = a[1] + side.y; P[v + 5] = a[2] + side.z;
        P[v + 6] = b[0] - side.x; P[v + 7] = b[1] - side.y; P[v + 8] = b[2] - side.z;
        P[v + 9] = b[0] + side.x; P[v + 10] = b[1] + side.y; P[v + 11] = b[2] + side.z;
        // the branches fade towards their tips; distance and rain dim the whole bolt a little
        const fade = bright < 1 ? 1 - i / pts.length * 0.7 : 1, haze = Math.max(0.3, Math.exp(-U.fogDensity.value * S.dist * 0.3));
        Lm.fill(bright * fade * haze, q * 4, q * 4 + 4);
      }
    }
    const g = this.bolt.geometry;
    g.attributes.position.needsUpdate = true; g.attributes.lum.needsUpdate = true;
    g.setDrawRange(0, q * 6);
  }

  // thunder: a crack and a roll for a near strike, a long low grumble from far off
  thunder(T) {
    const A = this.G.audio;
    if (!A?.on || !A.ctx || !A.master) return;
    const ctx = A.ctx, t = ctx.currentTime + 0.02, r = Math.random;
    if (!this.noise) {
      const n = ctx.sampleRate * 5, buf = ctx.createBuffer(2, n, ctx.sampleRate);
      for (let c = 0; c < 2; c++) { const d = buf.getChannelData(c); let last = 0; for (let i = 0; i < n; i++) { last = (last + 0.02 * (r() * 2 - 1)) / 1.02; d[i] = last * 3.5; } }
      this.noise = buf;
    }
    const inside = !!this.G.brothers?.me?.inside, near = T.dist < 1300;
    const src = ctx.createBufferSource(); src.buffer = this.noise; src.loop = true; src.playbackRate.value = 0.75 + r() * 0.4;
    const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.Q.value = 0.4;
    const shelf = ctx.createBiquadFilter(); shelf.type = 'lowshelf'; shelf.frequency.value = 120; shelf.gain.value = 6;
    const g = ctx.createGain(); g.gain.value = 0;
    const vol = Math.min(1.1, 0.25 + 700 / T.dist) * (0.6 + T.power * 0.4) * (inside ? 0.45 : 1);
    const dur = Math.min(9, 2.5 + T.dist / 900 + r() * 1.5);
    const cut = (inside ? 0.45 : 1) * (near ? 2600 : Math.max(220, 900 - T.dist / 8));
    lp.frequency.setValueAtTime(cut, t);
    if (near) {
      // the crack: an instant bright tear, the filter closing down into the rumble
      g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + 0.015);
      lp.frequency.setTargetAtTime(cut * 0.18, t + 0.08, 0.35);
    } else {
      g.gain.setValueAtTime(0, t); g.gain.setTargetAtTime(vol * 0.6, t, 0.35);
    }
    // the roll: swells as the sound arrives from different parts of the channel
    let ti = near ? 0.35 : 0.6;
    while (ti < dur) {
      g.gain.setTargetAtTime(vol * (0.35 + r() * 0.65), t + ti, 0.12 + r() * 0.2);
      ti += 0.4 + r() * 1.1;
      g.gain.setTargetAtTime(vol * (0.12 + r() * 0.2), t + ti - 0.2, 0.35);
    }
    g.gain.setTargetAtTime(0, t + dur, 0.9);
    let out = g;
    if (ctx.createStereoPanner) {
      const pan = ctx.createStereoPanner(), cam = this.G.camera, f = new THREE.Vector3();
      cam.getWorldDirection(f);
      const yaw = Math.atan2(f.z, f.x), S = this.G.world.strike;
      const ang = T.ang ?? S?.ang ?? 0;
      pan.pan.value = Math.max(-0.8, Math.min(0.8, Math.sin(ang - yaw) * 0.8));
      g.connect(pan); out = pan;
    }
    src.connect(lp); lp.connect(shelf); shelf.connect(g); out.connect(A.bus?.dry || A.master);
    src.start(t, r() * 3); src.stop(t + dur + 5);
    src.onended = () => { try { src.disconnect(); out.disconnect(); g.disconnect(); } catch (e) { /* gone */ } };
    // a near one rattles the controller too
    if (near) this.G.haptics?.rumble?.(0.25 * vol, 0.5 * vol, 350);
  }

  // a shooting star now and then on a clear dark night
  updateMeteor(dt, cam) {
    const vis = U.starVis.value * (1 - U.cover.value);
    const M = this.meteor;
    if (M) {
      M.age += dt;
      const k = M.age / M.life;
      if (k >= 1) { this.meteor = null; this.meteorMesh.visible = false; return; }
      // the head moves along the arc; the tail trails behind it and shortens as it burns out
      const head = M.a.clone().lerp(M.b, Math.min(1, k * 1.1)), tailK = Math.max(0, k * 1.1 - 0.35 * (1 - k));
      const tail = M.a.clone().lerp(M.b, tailK);
      const R = Math.min(2000, this.G.camera.far * 0.85);
      head.multiplyScalar(R).add(cam); tail.multiplyScalar(R).add(cam);
      const along = head.clone().sub(tail), view = cam.clone().sub(head), side = along.clone().cross(view).normalize().multiplyScalar(2.6 * Math.sin(Math.PI * k) + 0.6);
      const P = this.mpos;
      P.set([tail.x - side.x, tail.y - side.y, tail.z - side.z, tail.x + side.x, tail.y + side.y, tail.z + side.z,
        head.x - side.x, head.y - side.y, head.z - side.z, head.x + side.x, head.y + side.y, head.z + side.z]);
      this.meteorMesh.geometry.attributes.position.needsUpdate = true;
      this.meteorMesh.visible = true;
      return;
    }
    if (vis < 0.12 || this.G.brothers?.me?.inside) { this._meteorT = Math.max(this._meteorT, 8); return; }
    if ((this._meteorT -= dt) > 0) return;
    this._meteorT = 15 + Math.random() * 40;
    const az = Math.random() * Math.PI * 2, el = (25 + Math.random() * 40) * Math.PI / 180;
    const a = new THREE.Vector3(Math.cos(el) * Math.cos(az), Math.sin(el), Math.cos(el) * Math.sin(az));
    const turn = az + (Math.random() < 0.5 ? 1 : -1) * (0.15 + Math.random() * 0.25), el2 = el - (0.08 + Math.random() * 0.2);
    const b = new THREE.Vector3(Math.cos(el2) * Math.cos(turn), Math.sin(el2), Math.cos(el2) * Math.sin(turn));
    this.meteor = { a, b, age: 0, life: 0.5 + Math.random() * 0.9 };
  }
}

function mulberry(a) { return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
