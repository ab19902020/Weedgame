// What a race looks like (racing.js), after the big open-world racers:
//  * the driving line: chevrons on the road along the racing line ahead of you, green where you can keep your foot
//    down, amber where you'll need to lift, red where you have to brake for what's coming (worked out from your
//    speed and the corner speeds along the line, for your car's grip), fading out ahead;
//  * checkpoints: virtual flags (raceProps.js), a holographic feather flag each side of the road with a light strip
//    between, cyan for the next, fainter for the one after, chequered flags and a FINISH banner for the finish;
//  * nitro: blue flames out of the exhausts of every car using it, a blue flash of light on the road behind it, and on
//    your screen speed lines streaming past from the edges, a blue edge to the view and the field of view kicked
//    wide (player.js); at very high speed the speed lines come anyway, thinner;
//  * v0.56: the speed lines are streaks of air rushing out past you in depth (born far off near the vanishing point,
//    thin and faint, thickening and stretching as they come by, gone at the screen's edge), more and longer with speed;
//    nitro lights with a punch (the view kicks wide, a red-blue chromatic push round the edge, a pop of flame from the
//    pipes, the nitro button flashes); in another car's slipstream the air streams back off its tail at you, the view
//    takes a cool tint and the race bar shows SLIPSTREAM with how deep in the tow you are;
//  * the start lights: three reds, then green; a green flag waved across the screen at the off, the chequered flag
//    at the finish.
import * as THREE from 'three/webgpu';
import { vec3, uv, texture, attribute, float, sin, pow, mix, smoothstep } from 'three/tsl';
import { U } from './env.js';
import { K_NITRO } from './fireFx.js';
import { RaceGate, ScreenFlag, GateBurst, prewarmRaceNums } from './raceProps.js';

const N_CHEV = 70, STEP = 3.2, REACH = 200;   // (v0.67: 200 m of arrows ahead, was 150)
const idx = (R, i) => R.loop ? ((i % R.n) + R.n) % R.n : Math.max(0, Math.min(R.n - 1, i));
const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
// a full-screen layer's opacity, written only when it changes, and the layer out of the page while it's clear
function fade(el, a) {
  const v = a > 0.005 ? a.toFixed(2) : '0'; if (el._fade === v) return;   // (the style reads back normalised: keep our own)
  el._fade = v; el.style.opacity = v; el.style.display = v === '0' ? 'none' : '';
}
// A speed line drawn once (RaceFx.lines stretches it into place): its body a strip SB px long whose alpha runs 0 to
// mid at 70% of the way and 1 at its tail, and the round cap off the tail end, full; so a streak is two draws of the
// same picture instead of a stroke with a gradient made new for it every frame (the head's cap is transparent).
const SB = 240, SH = 16;
function streakSprite(rgb, mid) {
  const c = document.createElement('canvas'); c.width = SB + SH; c.height = SH; const g = c.getContext('2d');
  const gr = g.createLinearGradient(0, 0, SB, 0);
  gr.addColorStop(0, `rgba(${rgb},0)`); if (mid != null) gr.addColorStop(0.7, `rgba(${rgb},${mid})`); gr.addColorStop(1, `rgba(${rgb},1)`);
  g.fillStyle = gr; g.fillRect(0, 0, SB, SH);
  g.fillStyle = `rgb(${rgb})`; g.beginPath(); g.arc(SB, SH / 2, SH / 2, -Math.PI / 2, Math.PI / 2); g.fill();
  return c;
}
// one streak from its head (x0, y0) to its tail (x1, y1), lw px wide, at alpha a
function streak(g, spr, x0, y0, x1, y1, lw, a) {
  const dx = x1 - x0, dy = y1 - y0, L = Math.hypot(dx, dy); if (L < 0.01) return;
  const ux = dx / L, uy = dy / L;
  g.globalAlpha = a; g.setTransform(ux, uy, -uy, ux, x0, y0);
  g.drawImage(spr, 0, 0, SB, SH, 0, -lw / 2, L, lw);
  g.drawImage(spr, SB, 0, SH / 2, SH, L, -lw / 2, lw / 2, lw);
}

function chevronTexture() {
  const c = document.createElement('canvas'); c.width = 64; c.height = 64; const g = c.getContext('2d');
  g.fillStyle = '#fff'; g.beginPath();
  // an arrowhead pointing along +x (the way you drive)
  g.moveTo(10, 6); g.lineTo(40, 32); g.lineTo(10, 58); g.lineTo(24, 58); g.lineTo(54, 32); g.lineTo(24, 6); g.closePath(); g.fill();
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}

export class RaceFx {
  constructor(G) {
    this.G = G; this.built = false; this.t = 0; this.flag = new ScreenFlag(); this._flashT = 0;
    this._c = new THREE.Color(); this._m = new THREE.Matrix4(); this._q = new THREE.Quaternion(); this._p = new THREE.Vector3(); this._s = new THREE.Vector3(); this._y = new THREE.Vector3(0, 1, 0);
  }
  // Pre-allocate all gates, chevrons, number textures, streak sprites, screen flag canvas, and nitro fireFx
  // during race setup/countdown so zero meshes, textures, or shaders are created mid-race.
  prepare(V) {
    this.build();
    this._spr ||= { air: streakSprite('255,255,255', 0.6), nitro: streakSprite('170,215,255', 0.6), wake: streakSprite('190,240,255', null) };
    prewarmRaceNums(Math.max(24, (V?.checkpoints?.length || 12) * (V?.laps || 1) + 2));
    this.flag.prepare();
    this.G.fireFx?.build?.();
    this._flashT = 0;
    if (this.cpFlash) fade(this.cpFlash, 0); if (this.nflash) fade(this.nflash, 0);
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
    m.opacityNode = tx.a.mul(attribute('iFade', 'float')).mul(0.95);
    this.line = new THREE.InstancedMesh(g, m, N_CHEV); this.line.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    this.line.frustumCulled = false; this.line.count = 0; this.line.renderOrder = 3; this.lineFade = fade;
    this.line.setColorAt(0, this._c.set(1, 1, 1)); this.line.instanceColor.setUsage(THREE.DynamicDrawUsage);
    G.scene.add(this.line);
    // ---- (v0.90) nitro jets: a cone of blue fire out of each exhaust, white-hot at the pipe, shock bands down it,
    // flickering; drawn additive so it glows against the road (the flame particles round it are fireFx.js)
    { const jg = new THREE.ConeGeometry(0.15, 1, 14, 6, true); jg.rotateZ(Math.PI / 2); jg.translate(-0.5, 0, 0);
      const jm = new THREE.MeshBasicNodeMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, fog: false });
      const t = uv().y, fl = sin(U.t.mul(71)).mul(0.12).add(sin(U.t.mul(43).add(t.mul(9))).mul(0.1)).add(0.85);
      const bands = smoothstep(0.55, 1, sin(t.mul(26).sub(U.t.mul(30))).mul(0.5).add(0.5)).mul(float(1).sub(t)).mul(0.6);
      jm.colorNode = mix(vec3(1.2, 1.5, 2.2), mix(vec3(0.1, 0.4, 2.4), vec3(0.55, 0.15, 1.6), smoothstep(0.45, 1, t)), smoothstep(0.0, 0.12, t)).mul(fl.add(bands));
      jm.opacityNode = pow(float(1).sub(t), float(1.3)).mul(fl);
      this.jets = new THREE.InstancedMesh(jg, jm, 16); this.jets.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
      this.jets.frustumCulled = false; this.jets.count = 0; this.jets.renderOrder = 6; G.scene.add(this.jets); this._jn = 0; }
    // ---- the checkpoints: the next and the one after
    this.gates = [new RaceGate(G.scene), new RaceGate(G.scene)];
    this.burst = new GateBurst(G.scene);
    const fl = this.cpFlash = document.createElement('div'); fl.id = 'cpFlash';
    Object.assign(fl.style, { position: 'fixed', inset: '0', pointerEvents: 'none', zIndex: 8, opacity: 0, display: 'none', background: 'radial-gradient(ellipse at center, rgba(0,0,0,0) 50%, rgba(73,227,255,0.55) 100%)' });
    document.body.append(fl);
    // ---- the screen: speed lines and a blue edge while the nitro burns
    const cv = this.speed = document.createElement('canvas'); cv.id = 'speedLines';
    // (each of these full-screen layers is taken out of the page while it has nothing to show: a transparent layer
    // over the game is still composited every frame, which a phone pays for in fill)
    Object.assign(cv.style, { position: 'fixed', inset: '0', width: '100%', height: '100%', pointerEvents: 'none', zIndex: 8, display: 'none' });
    document.body.append(cv);
    const edge = this.edge = document.createElement('div'); edge.id = 'nitroEdge';
    // (the nitro's edge: a blue glow with a chromatic push, red fringing out, cyan in, that scales outward as it lights)
    Object.assign(edge.style, { position: 'fixed', inset: '0', pointerEvents: 'none', zIndex: 8, opacity: 0, display: 'none',
      background: 'radial-gradient(ellipse at center, rgba(0,0,0,0) 40%, rgba(40,140,255,0.38) 74%, rgba(70,80,255,0.72) 100%), radial-gradient(ellipse 104% 106% at center, rgba(0,0,0,0) 60%, rgba(255,40,90,0.28) 78%, rgba(0,0,0,0) 90%), radial-gradient(ellipse 96% 94% at center, rgba(0,0,0,0) 58%, rgba(40,230,255,0.26) 74%, rgba(0,0,0,0) 86%)' });
    document.body.append(edge);
    // (v0.90) the moment it lights: a white-blue shock out of the centre of the view, and a blur of heat round the edge
    const nf = this.nflash = document.createElement('div'); nf.id = 'nitroFlash';
    Object.assign(nf.style, { position: 'fixed', inset: '0', pointerEvents: 'none', zIndex: 8, opacity: 0, display: 'none',
      background: 'radial-gradient(ellipse at 50% 46%, rgba(255,255,255,0.0) 8%, rgba(190,235,255,0.55) 26%, rgba(80,160,255,0.35) 48%, rgba(0,0,0,0) 70%)' });
    document.body.append(nf);
    // (in a slipstream: a cool tint creeping in from the top and sides)
    const tow = this.tow = document.createElement('div'); tow.id = 'towTint';
    Object.assign(tow.style, { position: 'fixed', inset: '0', pointerEvents: 'none', zIndex: 8, opacity: 0, display: 'none',
      background: 'linear-gradient(180deg, rgba(150,225,255,0.22), rgba(0,0,0,0) 38%), radial-gradient(ellipse at center, rgba(0,0,0,0) 58%, rgba(120,220,255,0.22) 100%)' });
    document.body.append(tow);
    // streaks of air in depth: each a point off to the side of the road at distance z, coming at you
    this.streaks = Array.from({ length: 90 }, () => this.newStreak({}, true));
    this.wake = Array.from({ length: 26 }, () => ({ t: Math.random(), a: Math.random() * Math.PI * 2, s: 0.6 + Math.random() * 0.8, w: 0.6 + Math.random() }));
  }
  newStreak(s, any = false) {
    const a = Math.random() * Math.PI * 2;
    // (mostly from the sides and the ground and sky round the road, few straight across the middle)
    s.x = Math.cos(a) * (0.9 + Math.random() * 1.6); s.y = Math.sin(a) * (0.6 + Math.random() * 1.1);
    s.z = any ? 0.15 + Math.random() * 1.0 : 0.9 + Math.random() * 0.3; s.len = 0.05 + Math.random() * 0.09; s.w = 0.6 + Math.random() * 1.1; s.v = 0.8 + Math.random() * 0.5;
    return s;
  }
  // a checkpoint's flags at line index i ('next', 'after' or 'finish'); not where the start arch already stands
  placeGate(g, R, i, kind) {
    if (i === R.start && this.G.racing?.markers?.has(R.id)) { g.hide(); return; }
    const cam = this.G.camera.position, d = Math.hypot(R.X[i] - cam.x, R.Z[i] - cam.z);
    const k = kind === 'next' || kind === 'finish' ? Math.max(1, Math.min(1.8, 1 + (d - 45) / 200)) : 1;   // (grows with distance: readable from far off)
    let gy = R._gy?.[i];
    if (gy == null || isNaN(gy)) {
      const q = R.mx ? this.G.motocross?.heightAt(R.X[i],R.Z[i]) ?? R.Y[i] : this.G.tiles?.ground?.(R.X[i], R.Z[i], R.Y[i] + 1);
      if (q != null) { (R._gy ||= new Float32Array(R.n).fill(NaN))[i] = q; gy = q; }
      else gy = R.Y[i];
    }
    g.set(R, i, kind, kind === 'finish' ? 'FINISH' : null, gy, k);
  }
  hide() { if (!this.built) return; this.line.count = 0; this.line.visible = false; for (const g of this.gates) g.hide(); this.burst.mesh.visible = false; if (this.jets) { this.jets.count = 0; this.jets.visible = false; } this._cpKey = null; this._flashT = 0; if (this.cpFlash) fade(this.cpFlash, 0); this.lines(0, 0, 0, 0, null); if (this.tow) fade(this.tow, 0); }
  // ------------------------------------------------------------------ per frame (racing.js, while racing)
  update(dt, race) {
    this.build(); this.t += dt;
    const G = this.G, R = race.V, me = race.me, car = me.v;
    // ---- the driving line: from just ahead of you, about 150 m on
    const sp = Math.max(0, car.sp || 0), grip = Math.sqrt(race.gripMe || 1);
    const brake = 0.9 * 9.81;
    let n = 0;
    // (v0.67) Menu → Settings → Racing line: 'full' all the way round, 'corners' only where you'll need to brake or
    // turn (and the run-in to them), 'off'; bigger, brighter arrows reaching 200 m ahead
    const mode = G.raceLine || 'full';
    if (mode !== 'off' && R.type !== 'p2p' && G.settings?.drivingLine !== false && race.state === 'racing' && me.done == null) {
      const gyArr = R._gy || (R._gy = new Float32Array(R.n).fill(NaN));
      const start = me.i + 2, end = R.loop ? start + Math.round(REACH / 4) : Math.min(R.n - 2, start + Math.round(REACH / 4));
      let acc = 0, prevX = R.X[idx(R, start)], prevZ = R.Z[idx(R, start)], dist = 0;
      for (let j = start; j < end && n < N_CHEV; j++) {
        const k = idx(R, j), k2 = idx(R, j + 1), seg = Math.hypot(R.X[k] - prevX, R.Z[k] - prevZ); prevX = R.X[k]; prevZ = R.Z[k];
        dist += seg; acc += seg; if (acc < STEP) continue; acc = 0;
        // the speed you could be doing by the time you get here braking hard, against what the corner allows
        const allow = R.VMAX[k] * grip * 1.02, need = Math.sqrt(Math.max(0, sp * sp - 2 * brake * Math.max(0, dist - 8)));
        const over = need - allow;   // > 0: you'll be too fast here unless you brake
        // (in 'corners': a straight you can stay flat on through draws nothing; a bend, or a braking zone and the
        // 40 m running into one, does)
        if (mode === 'corners' && over < -6 && R.VMAX[k] > 42 && R.VMAX[idx(R, j + 10)] > 42) continue;
        if (over > 4) this._c.setRGB(1, 0.12, 0.08); else if (over > -2) this._c.setRGB(1, 0.72, 0.1); else this._c.setRGB(0.15, 0.95, 0.4);
        const hd = Math.atan2(R.Z[k2] - R.Z[k], R.X[k2] - R.X[k]);
        let y = gyArr[k];
        if (isNaN(y)) { const q = R.mx ? G.motocross?.heightAt(R.X[k],R.Z[k]) ?? R.Y[k] : G.tiles.ground(R.X[k], R.Z[k], R.Y[k] + 1); if (q != null) gyArr[k] = y = q; else y = R.Y[k]; }
        this._q.setFromAxisAngle(this._y, -hd);
        this._m.compose(this._p.set(R.X[k], y + 0.07, R.Z[k]), this._q, this._s.set(R.mx?1.35:2.3, 1, R.mx?1.05:1.8));
        this.line.setMatrixAt(n, this._m); this.line.setColorAt(n, this._c);
        this.lineFade.array[n] = clamp(1.25 - dist / REACH, 0, 1) * clamp((dist - 4) / 6, 0, 1);
        n++;
      }
    }
    this.line.count = n; this.line.visible = n > 0;
    if (n) { this.line.instanceMatrix.needsUpdate = true; this.line.instanceColor.needsUpdate = true; this.lineFade.needsUpdate = true; }
    // ---- the gates: the next bright, the one after dim; a ring of light and a flash as you go through one
    const V = R, cps = V.checkpoints, key = me.lap * 1000 + me.cp;
    if (this._cpKey != null && key > this._cpKey && race.state === 'racing') {
      const passed = cps[(me.cp - 1 + cps.length) % cps.length], w = Math.max(8, (V.HW[passed] || 4) * 2 + 4);
      // (a kart track is 7 m wide between barriers: its ring stays inside them)
      this.burst.fire(V.X[passed], G.tiles?.ground?.(V.X[passed], V.Z[passed], V.Y[passed] + 1) ?? V.Y[passed], V.Z[passed], V.kart ? (V.HW[passed] || 3.5) * 2 : w * 2.2, false);
      this._flashT = 0.45;
    }
    if (this._flashT > 0) {
      this._flashT = Math.max(0, this._flashT - dt);
      const u = this._flashT / 0.45;
      fade(this.cpFlash, u * u * 0.9);
    }
    this._cpKey = race.state === 'racing' ? key : null;
    this.burst.update(dt);
    // (karting.js: no floating gates in a kart hall, where they'd go through the decks; the venue's own start gantry)
    if (race.state === 'racing' && me.done == null && !V.kart) {
      const last = me.cp === cps.length - 1 && me.lap === V.laps - 1;
      this.placeGate(this.gates[0], V, cps[me.cp], last ? 'finish' : 'next'); this.gates[0].setNumber(me.lap * cps.length + me.cp + 1);
      this.gates[1].setNumber(me.lap * cps.length + me.cp + 2);
      const n2 = cps[me.cp + 1] ?? (V.loop && me.lap + 1 < V.laps ? cps[0] : null);
      if (n2 != null) this.placeGate(this.gates[1], V, n2, me.cp + 1 === cps.length - 1 && me.lap === V.laps - 1 ? 'finish' : 'after'); else this.gates[1].hide();
    } else for (const g of this.gates) g.hide();
    // ---- nitro flames out of the exhausts of everyone using it (near you)
    const cam = G.camera.position; this._jn = 0;
    for (const r of race.racers) {
      const v = r.v; if (!(v.boost > 0.05) || v.hidden) { v._nLit = false; continue; }
      if ((v.x - cam.x) ** 2 + (v.z - cam.z) ** 2 > 160 * 160) continue;
      this.exhaust(v, dt);
    }
    this.jets.count = this._jn; this.jets.visible = this._jn > 0; if (this._jn) this.jets.instanceMatrix.needsUpdate = true;
    // ---- your screen
    const boost = car.boost || 0, fast = clamp((sp - 44) / 36, 0, 1), draft = race.state === 'racing' ? (car.draft || 0) : 0;
    this.lines(dt, Math.max(boost, fast * 0.14), boost, draft, car.draftFrom);
    if (this.tow) fade(this.tow, clamp((draft - 0.15) * 1.4, 0, 1));
  }
  // blue flames from the twin exhausts, blown back past the car
  exhaust(v, dt) {
    const F = this.G.fireFx; if (!F) return; F.build();
    const c = Math.cos(v.heading), s = Math.sin(v.heading), L = v.def.L / 2, vx = v.ph?.vx || c * (v.sp || 0), vz = v.ph?.vz || s * (v.sp || 0), k = v.boost;
    // (lighting up: a pop of bigger, longer flame out of both pipes before the steady plume)
    if (!v._nLit) { v._nLit = true; for (const side of [-0.38, 0.38]) for (let q = 0; q < 6; q++) {
      const x = v.x - c * (L - 0.05) - s * side, z = v.z - s * (L - 0.05) + c * side, sz = 0.5 + Math.random() * 0.3;
      F.flame(K_NITRO, x, (v.y || 0) + 0.38, z, vx - c * (10 + q * 2), Math.random() * 0.5, vz - s * (10 + q * 2), 0.14 + Math.random() * 0.1, sz, sz * 3, 1, 3, 1.4, 0.5, 0); } }
    const lf = Math.max(1, dt * 30);   // (on a slow frame the flames live a little longer, so they're still at the pipes when drawn)
    v._nx = (v._nx || 0) + dt * 55 * k;
    while (v._nx >= 1) {
      v._nx -= 1;
      for (const side of [-0.38, 0.38]) {
        const x = v.x - c * (L - 0.05) - s * side, z = v.z - s * (L - 0.05) + c * side, y = (v.y || 0) + 0.38;
        const back = 9 + Math.random() * 7, sz = (0.22 + Math.random() * 0.16) * (0.6 + 0.4 * k);
        F.flame(K_NITRO, x, y, z, vx - c * back + (Math.random() - 0.5), (Math.random() - 0.3) * 0.6, vz - s * back + (Math.random() - 0.5), (0.1 + Math.random() * 0.1) * lf, sz, sz * 2.4, 1, 3, 1.4, 0.5, 0);
      }
    }
    if (this.jets && this._jn < 15) {   // (the two jets, longer the faster you go and the fuller the burn)
      const len = (1.3 + Math.random() * 0.45 + Math.min(1, Math.abs(v.sp || 0) / 40) * 0.9) * k, wd = 0.9 + Math.random() * 0.25;
      this._q.setFromAxisAngle(this._y, -v.heading);
      for (const side of [-0.38, 0.38]) {
        this._m.compose(this._p.set(v.x - c * (L - 0.02) - s * side, (v.y || 0) + 0.38, v.z - s * (L - 0.02) + c * side), this._q, this._s.set(len, wd, wd));
        this.jets.setMatrixAt(this._jn++, this._m);
      }
    }
    F.light(v.x - c * (L + 1), (v.y || 0) + 0.5, v.z - s * (L + 1), 0.35, 0.55, 1, (3.2 + Math.sin(this.t * 40) * 0.6) * k, 10);
  }
  // the screen's speed lines (a 2D canvas over the game at reduced resolution): streaks of air in depth, projected
  // through a pinhole at the view's vanishing point, so they start small and faint far off and stretch and thicken as
  // they rush past; a gradient down each one (bright tail, faded head), faded out at the centre and the edges.
  // In a slipstream, air streaming back off the tail of the car ahead (projected from where it really is).
  lines(dt, k, boost, draft = 0, from = null) {
    const cv = this.speed; if (!cv) return;
    const E = this.edge, kick = this._nk = boost > 0.05 && !(this._bw > 0.05) ? 1 : Math.max(0, (this._nk || 0) - dt * 2.5); this._bw = boost;
    fade(E, Math.min(1, boost * 0.9 + kick * 0.5 + (boost > 0.05 ? Math.sin(this.t * 22) * 0.06 : 0)));
    if (this.nflash) { fade(this.nflash, kick * kick * 0.95); const z = `scale(${(0.6 + (1 - kick) * 1.4).toFixed(3)})`; if (this.nflash._sc !== z) { this.nflash._sc = z; this.nflash.style.transform = z; } }
    if (boost > 0.05) k = Math.max(k, 0.7 + boost * 0.3);   // (v0.90: on nitro the air tears past whatever the speed: the burn is the show)
    const sc = kick > 0.01 ? `scale(${(1 + kick * 0.06).toFixed(3)})` : ''; if (E._sc !== sc) { E._sc = sc; E.style.transform = sc; }
    if (k < 0.02 && draft < 0.05) { if (this._drawn) { cv.getContext('2d').clearRect(0, 0, cv.width, cv.height); this._drawn = false; cv.style.display = 'none'; } return; }
    if (!this._drawn) cv.style.display = '';
    const q = this.G.quality, div = q === 'high' ? 2 : 3;
    const W = Math.round(innerWidth / div), H = Math.round(innerHeight / div);
    if (cv.width !== W || cv.height !== H) { cv.width = W; cv.height = H; }
    const g = cv.getContext('2d'); g.clearRect(0, 0, W, H); this._drawn = true;
    const cx = W / 2, cy = H * 0.45, f = Math.min(W, H) * 0.42, Rm = Math.hypot(W, H) * 0.5;
    const spr = this._spr ||= { air: streakSprite('255,255,255', 0.6), nitro: streakSprite('170,215,255', 0.6), wake: streakSprite('190,240,255', null) };
    const maxStreaks = q === 'low' ? 40 : q === 'medium' ? 56 : this.streaks.length;
    const nitro = boost > 0.05, active = Math.round(maxStreaks * (nitro ? 1 : clamp(0.25 + k * 0.75, 0, 1))), speed = 0.55 + k * 1.9 + kick * 2;
    for (let q = 0; q < maxStreaks; q++) {
      const s = this.streaks[q];
      s.z -= dt * s.v * speed;
      if (s.z < 0.06) this.newStreak(s);
      if (q >= active) continue;
      const z0 = s.z + s.len * (0.6 + k * 1.6), z1 = s.z;           // (the head further off, the tail nearer you)
      const x0 = cx + s.x / z0 * f, y0 = cy + s.y / z0 * f, x1 = cx + s.x / z1 * f, y1 = cy + s.y / z1 * f;
      const r1 = Math.hypot(x1 - cx, (y1 - cy) * 1.2) / Rm;
      if (r1 > 1.25) continue;
      const fade = clamp((r1 - 0.18) / 0.25, 0, 1) * clamp((1.2 - r1) / 0.3, 0, 1) * clamp((1.2 - s.z) / 0.3, 0, 1);
      const a = fade * Math.min(1, k * 1.5) * (nitro ? 0.9 : 0.8); if (a < 0.01) continue;
      streak(g, nitro ? spr.nitro : spr.air, x0, y0, x1, y1, s.w * clamp(0.6 / z1, 0.5, 3.6) * (0.9 + k * 0.7) * (nitro ? 1.6 : 1) * (2 / div), Math.min(1, a * (nitro ? 1.25 : 1)));
    }
    // ---- the tow: air peeling back off the car ahead, round its outline and past you
    if (draft > 0.05 && from && !from.hidden) {
      const p = this._p.set(from.x, (from.y || 0) + 0.8, from.z).project(this.G.camera);
      if (p.z < 1 && Math.abs(p.x) < 1.3 && Math.abs(p.y) < 1.3) {
        const px = (p.x * 0.5 + 0.5) * W, py = (0.5 - p.y * 0.5) * H, rw = W * 0.06 + W * 0.05 * draft;
        for (const w of this.wake) {
          w.t += dt * w.s * (1.4 + k); if (w.t > 1) { w.t -= 1; w.a = Math.random() * Math.PI * 2; }
          const ca = Math.cos(w.a), sa = Math.sin(w.a) * 0.55, r0 = rw * (0.6 + w.t * 3.2), r1 = rw * (0.6 + (w.t + 0.12) * 4.2);
          const a = draft * Math.sin(Math.PI * w.t) * 0.55;
          if (a > 0.001) streak(g, spr.wake, px + ca * r0, py + sa * r0, px + ca * r1, py + sa * r1, w.w * (1 + w.t * 2), a);
        }
      }
    }
    g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1;
  }
}
