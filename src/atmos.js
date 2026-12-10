// Rain particles, shelter raster, night light-pool map and the nearest-lights list used for
// wet reflections. All driven from the single weather clock.
import { allRoofs } from './roofs.js';
import * as THREE from 'three/webgpu';
import { lampsOf } from './carLights.js';
import { Fn, float, vec2, vec3, vec4, attribute, positionLocal, texture, mix, fract, step, max, min, sin, cos, abs, cameraPosition, floor, normalize, cross, length, smoothstep, uv, uniform, varyingProperty } from 'three/tsl';
import { bakeContactAO } from './contactAO.js';
import { U, coverData, coverTex, aoData, aoTex, COVER_N, lightData, lightTex, LIGHT_N, LIGHT_RES, lightPos, lightCol, NL } from './env.js';

const DROPS = 9000, BOX = 36, HGT = 22, SPLASHES = 700, SPLASH_BOX = 22, FLAKES = 10000, SBOX = 26, SHGT = 14;
const splashAt = uniform(new THREE.Vector3(0, -1000, 0));   // the active brother's ground point

export class Atmos {
  constructor(G) {
    this.G = G;
    // rain: streaks that wrap inside a box around the camera. Each drop has its own fall speed, length and
    // width, falls along the wind, faces the camera about its own axis, has a soft profile, and catches
    // the sky light by day and the street lights at night. Hidden under roofs, canopies and shelters.
    const g = new THREE.PlaneGeometry(1, 1);
    const seeds = new Float32Array(DROPS * 4);
    for (let i = 0; i < DROPS; i++) { seeds[i * 4] = Math.random(); seeds[i * 4 + 1] = Math.random(); seeds[i * 4 + 2] = Math.random(); seeds[i * 4 + 3] = (i + Math.random()) / DROPS; }
    const ig = new THREE.InstancedBufferGeometry().copy(g);
    ig.setAttribute('seed', new THREE.InstancedBufferAttribute(seeds, 4));
    ig.instanceCount = DROPS;
    const m = new THREE.MeshBasicNodeMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, fog: false });
    this.camU = { pos: U.coverOrigin }; // placeholder
    const sd = attribute('seed', 'vec4');
    const t = U.t;
    const vLit = varyingProperty('vec3', 'vRainLit'), vVis = varyingProperty('float', 'vRainVis');
    m.positionNode = Fn(() => {
      const r1 = fract(sd.x.mul(7.131)), r2 = fract(sd.y.mul(5.317)), r3 = fract(sd.z.mul(3.713));
      const fall = r1.mul(2.2).add(7.8);                                   // terminal velocity, m/s
      const wind = U.wind.mul(0.55);
      const lx = fract(sd.x.sub(cameraPosition.x.div(BOX)).add(wind.x.mul(t).div(BOX))).sub(0.5).mul(BOX);
      const lz = fract(sd.y.sub(cameraPosition.z.div(BOX)).add(wind.y.mul(t).div(BOX))).sub(0.5).mul(BOX);
      const ly = fract(sd.z.sub(t.mul(fall).div(HGT))).sub(0.35).mul(HGT);
      const c = vec3(cameraPosition.x.add(lx), cameraPosition.y.add(ly), cameraPosition.z.add(lz));
      const cov = texture(coverTex, c.xz.sub(U.coverOrigin).div(COVER_N)).level(0).r;
      const vis = step(sd.w, U.rain).mul(step(cov, c.y));
      // streak: motion-blurred along the fall direction, longer and heavier in a downpour
      const axis = normalize(vec3(wind.x, fall.negate(), wind.y));
      const len = r2.mul(0.45).add(0.3).mul(U.rain.mul(0.6).add(0.55));
      const wid = r3.mul(0.007).add(0.011).mul(U.rain.mul(0.4).add(0.6));
      const side = normalize(cross(axis, normalize(cameraPosition.sub(c))));
      const lp = positionLocal;
      // light: the sky by day; at night street-lamp and shop-window pools light the drops orange
      const pool = texture(lightTex, c.xz.sub(U.lightOrigin).div(LIGHT_N * LIGHT_RES)).level(0).rgb;
      const sky = mix(vec3(U.horizon), vec3(U.zenith), 0.4).mul(1.25).add(0.08);
      vLit.assign(sky.add(pool.mul(U.night).mul(2.2)));
      const dist = length(c.sub(cameraPosition));
      vVis.assign(vis.mul(smoothstep(1.2, 3.0, dist)).mul(smoothstep(BOX * 0.5, BOX * 0.3, dist)));
      return c.add(side.mul(lp.x.mul(wid)).mul(vis)).add(axis.mul(lp.y.mul(len)).mul(vis));
    })();
    {
      const q = uv(), across = abs(q.x.sub(0.5)).mul(2), along = q.y;
      const prof = float(1).sub(across.mul(across)).mul(sin(along.mul(Math.PI)));
      m.colorNode = vec4(vLit, prof.mul(mix(float(0.2), float(0.46), U.rain)).mul(vVis));
    }
    this.rain = new THREE.Mesh(ig, m);
    this.rain.frustumCulled = false; this.rain.renderOrder = 5;
    G.scene.add(this.rain);
    // splashes: little crowns that ring out on the ground around the active brother, each one living a
    // fraction of a second at a fresh random spot; none under cover
    {
      const sg = new THREE.InstancedBufferGeometry().copy(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2));
      const ss = new Float32Array(SPLASHES * 4);
      for (let i = 0; i < SPLASHES; i++) for (let k = 0; k < 4; k++) ss[i * 4 + k] = Math.random();
      for (let i = 0; i < SPLASHES; i++) ss[i*4+1] = (i+Math.random())/SPLASHES;
      sg.setAttribute('seed', new THREE.InstancedBufferAttribute(ss, 4)); sg.instanceCount = SPLASHES;
      const sm = new THREE.MeshBasicNodeMaterial({ transparent: true, depthWrite: false, fog: false });
      const se = attribute('seed', 'vec4');
      const vAge = varyingProperty('float', 'vSplashAge'), vOn = varyingProperty('float', 'vSplashOn');
      sm.positionNode = Fn(() => {
        const life = se.z.mul(0.12).add(0.22), cyc = t.div(life).add(se.w.mul(7));
        const k = floor(cyc), age = fract(cyc);
        const h1 = fract(sin(k.mul(12.9898).add(se.x.mul(78.233))).mul(43758.5453)), h2 = fract(sin(k.mul(39.346).add(se.y.mul(11.135))).mul(24634.6345));
        const px = splashAt.x.add(h1.sub(0.5).mul(SPLASH_BOX)), pz = splashAt.z.add(h2.sub(0.5).mul(SPLASH_BOX));
        const cov = texture(coverTex, vec2(px, pz).sub(U.coverOrigin).div(COVER_N)).level(0).r;
        const on = step(se.y, U.rain).mul(step(cov, splashAt.y.add(0.3)));
        vAge.assign(age); vOn.assign(on);
        const r = age.mul(0.045).add(0.008).mul(se.x.mul(0.6).add(0.7));   // crowns of a few centimetres
        return vec3(px, splashAt.y.add(0.025), pz).add(positionLocal.mul(r.mul(2)).mul(on));
      })();
      const q = uv().sub(0.5).mul(2), d = length(q);
      const ring = smoothstep(0.55, 0.8, d).mul(smoothstep(1.0, 0.82, d));
      sm.colorNode = vec4(mix(vec3(U.horizon), vec3(U.zenith), 0.4).mul(0.6).add(vec3(0.05)), ring.mul(float(1).sub(vAge)).mul(0.22).mul(vOn).mul(U.rain.mul(0.6).add(0.4)));
      this.splash = new THREE.Mesh(sg, sm);
      this.splash.frustumCulled = false; this.splash.renderOrder = 4;
      G.scene.add(this.splash);
    }
    // snow: soft flakes drifting down at a metre or so a second, tumbling side to side on their own little
    // eddies and carried by the wind; lit like the rain (sky by day, the street lamps' orange pools at night)
    {
      const fg = new THREE.InstancedBufferGeometry().copy(new THREE.PlaneGeometry(1, 1));
      const fs = new Float32Array(FLAKES * 4);
      for (let i = 0; i < FLAKES; i++) { fs[i * 4] = Math.random(); fs[i * 4 + 1] = Math.random(); fs[i * 4 + 2] = Math.random(); fs[i * 4 + 3] = (i + Math.random()) / FLAKES; }
      fg.setAttribute('seed', new THREE.InstancedBufferAttribute(fs, 4)); fg.instanceCount = FLAKES;
      const fm = new THREE.MeshBasicNodeMaterial({ transparent: true, depthWrite: false, fog: false });
      const fe = attribute('seed', 'vec4');
      const vFL = varyingProperty('vec3', 'vFlakeLit'), vFV = varyingProperty('float', 'vFlakeVis');
      fm.positionNode = Fn(() => {
        const r1 = fract(fe.x.mul(7.131)), r2 = fract(fe.y.mul(5.317)), r3 = fract(fe.z.mul(3.713));
        const fall = r1.mul(0.6).add(0.75);
        const wind = U.wind.mul(0.8);
        const ph = fe.w.mul(43.0), f1 = r2.mul(0.9).add(0.6), f2 = r3.mul(0.8).add(0.5);
        const swirlX = sin(t.mul(f1).add(ph)).mul(0.45).add(sin(t.mul(f2.mul(2.3)).add(ph.mul(1.7))).mul(0.12));
        const swirlZ = cos(t.mul(f2).add(ph.mul(0.7))).mul(0.45);
        const lx = fract(fe.x.sub(cameraPosition.x.div(SBOX)).add(wind.x.mul(t).add(swirlX).div(SBOX))).sub(0.5).mul(SBOX);
        const lz = fract(fe.y.sub(cameraPosition.z.div(SBOX)).add(wind.y.mul(t).add(swirlZ).div(SBOX))).sub(0.5).mul(SBOX);
        const ly = fract(fe.z.sub(t.mul(fall).div(SHGT))).sub(0.35).mul(SHGT);
        const c = vec3(cameraPosition.x.add(lx), cameraPosition.y.add(ly), cameraPosition.z.add(lz));
        const cov = texture(coverTex, c.xz.sub(U.coverOrigin).div(COVER_N)).level(0).r;
        const vis = step(fe.w, U.snow).mul(step(cov, c.y));
        const pool = texture(lightTex, c.xz.sub(U.lightOrigin).div(LIGHT_N * LIGHT_RES)).level(0).rgb;
        const sky = mix(vec3(U.horizon), vec3(U.zenith), 0.5).mul(1.2).add(0.06);
        vFL.assign(sky.add(pool.mul(U.night).mul(2.6)).add(vec3(U.flash).mul(0.6)));
        const dist = length(c.sub(cameraPosition));
        vFV.assign(vis.mul(smoothstep(0.5, 1.4, dist)).mul(smoothstep(SBOX * 0.5, SBOX * 0.3, dist)));
        // a camera-facing disc, a couple of centimetres across (bigger flakes in heavier snow)
        const size = r3.mul(0.035).add(0.03).mul(U.snow.mul(0.5).add(0.7));
        const toCam = normalize(cameraPosition.sub(c)), right = normalize(cross(vec3(0, 1, 0), toCam)), up = cross(toCam, right);
        return c.add(right.mul(positionLocal.x.mul(size)).mul(vis)).add(up.mul(positionLocal.y.mul(size)).mul(vis));
      })();
      const q = uv().sub(0.5).mul(2), d = length(q);
      fm.colorNode = vec4(vFL, smoothstep(1.0, 0.3, d).mul(0.92).mul(vFV));
      this.snow = new THREE.Mesh(fg, fm);
      this.snow.frustumCulled = false; this.snow.renderOrder = 5; this.snow.visible = false;
      G.scene.add(this.snow);
    }
    this.coverAt = { x: 1e9, z: 1e9 };
    this.lightAt = { x: 1e9, z: 1e9 };
    this.lightsDirty = true;
    G.tiles.listeners.push((ev, t) => { this._coverDirty = true; this.lightsDirty = true; });
  }
  // (v1.0) the contact AO again from the shelter raster there is (the lab's switch)
  rebakeAO() { if (this.G.lab?.vao !== false) bakeContactAO(coverData, COVER_N, aoData); else aoData.fill(255); aoTex.needsUpdate = true; }
  // rebuild the shelter raster (1 m texels, 256 m window) when we move far enough
  // Rain-shelter raster (1 m cells around the player). Rebuilt when the player crosses into a new 32 m
  // cell, by scanline-filling building footprints into a back buffer a few milliseconds per frame; the
  // previous raster stays valid until the new one is complete, so driving no longer stalls.
  updateCover(x, z) {
    const me = this.G.brothers?.me, inCar = me?.vehicle;
    splashAt.value.set(x, inCar ? -1000 : (me?.y ?? 0), z);
    this.rain.visible = U.rain.value > 0.005; this.splash.visible = this.rain.visible && !inCar;
    // Visibility thresholds are ordered, so only submit instances the rain shader can show.
    const rain = Math.min(1,Math.max(0,U.rain.value));
    // (fewer drops and flakes on the lighter graphics settings: the same look, a fraction of the overdraw)
    const k = this.G.quality === 'low' ? 0.45 : this.G.quality === 'medium' ? 0.75 : this.G.quality === 'balanced' ? 0.85 : 1;
    this.rain.geometry.instanceCount = Math.ceil(rain*DROPS*k);
    this.splash.geometry.instanceCount = Math.ceil(rain*SPLASHES*k);
    const snow = Math.min(1, Math.max(0, U.snow.value));
    this.snow.visible = snow > 0.005; this.snow.geometry.instanceCount = Math.ceil(snow * FLAKES * k);
    // Skip expensive building-footprint scanline rasterization + GPU upload when completely dry
    // (v1.0: unless contact AO is on, which is baked from it: then it's kept up dry or wet, a few ms a frame while it's built)
    if (rain <= 0.005 && snow <= 0.005 && this.G.lab?.vao === false) { this._coverDirty = true; return; }
    const ox = Math.floor(x / 32) * 32 - COVER_N / 2, oz = Math.floor(z / 32) * 32 - COVER_N / 2;
    let moved = ox !== this.coverAt.x || oz !== this.coverAt.z;
    if ((this._rT = (this._rT || 0) + 1) % 60 === 0 && allRoofs(this.G).length !== (this._roofN ?? 0) && !this._cov) { moved = true; this.coverAt = { x: 1e9, z: 1e9 }; }
    if ((moved && (!this._cov || this._cov.ox !== ox || this._cov.oz !== oz)) || (this._coverDirty && !this._cov)) {
      this._coverDirty = false;
      const list = [];
      this.G.tiles.buildingsNear(ox + COVER_N / 2, oz + COVER_N / 2, COVER_N / 2 + 20, (P, s, n, top) => list.push([P, s, n, top]));
      // (v1.7.21) and the roofs the map's footprints don't have: Sonning House, the garages beside houses (roofs.js)
      for (const r of allRoofs(this.G)) if (r.x1 > ox && r.x0 < ox + COVER_N && r.z1 > oz && r.z0 < oz + COVER_N) list.push([r.P, 0, r.n, r.top]);
      this._roofN = allRoofs(this.G).length;
      this._cov = { ox, oz, list, i: 0, buf: this._covBuf || (this._covBuf = new Float32Array(coverData.length)) };
      this._cov.buf.fill(-1000);
      if (Math.abs(this.coverAt.x - ox) > COVER_N / 3 || Math.abs(this.coverAt.z - oz) > COVER_N / 3) this._cov.urgent = true;  // first build or teleport: finish now
    }
    const job = this._cov; if (!job) return;
    const t0 = performance.now(), buf = job.buf, xs = [];
    while (job.i < job.list.length && (job.urgent || performance.now() - t0 < 1.5)) {
      const [P, s, n, top] = job.list[job.i++];
      let z0 = 1e9, z1 = -1e9; for (let k = 0; k < n; k++) { const pz = P[(s + k) * 2 + 1]; if (pz < z0) z0 = pz; if (pz > z1) z1 = pz; }
      for (let zz = Math.max(job.oz, Math.floor(z0)); zz <= Math.min(job.oz + COVER_N - 1, Math.ceil(z1)); zz++) {
        const zc = zz + 0.5; xs.length = 0;
        for (let k = 0, j = n - 1; k < n; j = k++) {
          const ax = P[(s + j) * 2], az = P[(s + j) * 2 + 1], bx = P[(s + k) * 2], bz = P[(s + k) * 2 + 1];
          if ((az <= zc && bz > zc) || (bz <= zc && az > zc)) xs.push(ax + (zc - az) / (bz - az) * (bx - ax));
        }
        xs.sort((a, b) => a - b);
        const row = (zz - job.oz) * COVER_N;
        for (let q = 0; q + 1 < xs.length; q += 2) {
          const a = Math.max(job.ox, Math.ceil(xs[q] - 0.5)), b = Math.min(job.ox + COVER_N - 1, Math.floor(xs[q + 1] - 0.5));
          for (let xx = a; xx <= b; xx++) buf[row + xx - job.ox] = top;
        }
      }
    }
    if (job.i < job.list.length) return;
    // canopies: bus shelters and hand-authored canopies (landmarks)
    const { ox: cx0, oz: cz0 } = job;
    for (const c of this.G.canopies) {
      const cs = Math.cos(c.h), sn = Math.sin(c.h);
      for (let u = -c.l / 2; u <= c.l / 2; u += 0.5) for (let v = -c.w / 2; v <= c.w / 2; v += 0.5) {
        const xx = Math.floor(c.x + u * cs - v * sn - cx0), zz = Math.floor(c.z + u * sn + v * cs - cz0);
        if (xx >= 0 && zz >= 0 && xx < COVER_N && zz < COVER_N) buf[zz * COVER_N + xx] = Math.max(buf[zz * COVER_N + xx], c.y);
      }
    }
    coverData.set(buf);
    this.coverAt = { x: cx0, z: cz0 };
    coverTex.needsUpdate = true;
    // (v1.0) and the contact AO from it (a millisecond or two, once per rebuild); the lab's switch off: open sky everywhere
    if (this.G.lab?.vao !== false) bakeContactAO(buf, COVER_N, aoData); else aoData.fill(255);
    aoTex.needsUpdate = true;
    U.coverOrigin.value.set(cx0, cz0);
    this._cov = null;
  }
  sheltered(x, y, z) {
    const xx = Math.floor(x - this.coverAt.x), zz = Math.floor(z - this.coverAt.z);
    if (xx < 0 || zz < 0 || xx >= COVER_N || zz >= COVER_N) return false;
    return coverData[zz * COVER_N + xx] > y + 0.4;
  }
  // nearest canopy centre for pedestrians looking for shelter
  coverNear(x, z, r) {
    let best = null, bd = r;
    for (const c of this.G.canopies) { const d = Math.hypot(c.x - x, c.z - z); if (d < bd) { bd = d; best = [c.x, c.z]; } }
    return best;
  }
  // night light pools: lamps + shop windows painted into a 384 m window
  updateLights(x, z) {
    // No night light pools are visible in daylight — skip lamp/sign rasterization & GPU upload
    if (U.night.value < 0.02) { this.lightsDirty = true; return; }
    const ox = Math.floor(x / 48) * 48 - LIGHT_N * LIGHT_RES / 2, oz = Math.floor(z / 48) * 48 - LIGHT_N * LIGHT_RES / 2;
    const now = performance.now();
    if (ox === this.lightAt.x && oz === this.lightAt.z && (!this.lightsDirty || now - (this._lightT || 0) < 700)) return;   // tile arrivals: at most ~1.4x/s
    this.lightAt = { x: ox, z: oz }; this.lightsDirty = false; this._lightT = now;
    lightData.fill(0);
    const paint = (px, pz, rad, r, g, b) => {
      const cx = (px - ox) / LIGHT_RES, cz = (pz - oz) / LIGHT_RES, rr = rad / LIGHT_RES;
      for (let j = Math.max(0, Math.floor(cz - rr)); j <= Math.min(LIGHT_N - 1, Math.ceil(cz + rr)); j++)
        for (let i = Math.max(0, Math.floor(cx - rr)); i <= Math.min(LIGHT_N - 1, Math.ceil(cx + rr)); i++) {
          const d = Math.hypot(i - cx, j - cz) / rr; if (d >= 1) continue;
          const f = (1 - d) * (1 - d);
          const k = (j * LIGHT_N + i) * 4;
          lightData[k] = Math.min(255, lightData[k] + r * f); lightData[k + 1] = Math.min(255, lightData[k + 1] + g * f); lightData[k + 2] = Math.min(255, lightData[k + 2] + b * f);
        }
    };
    for (const t of this.G.tiles.tiles.values()) {
      if(t.data.ox+256<ox-16 || t.data.ox>ox+LIGHT_N*LIGHT_RES+16 || t.data.oz+256<oz-16 || t.data.oz>oz+LIGHT_N*LIGHT_RES+16) continue;
      if (t.lamps) for (const L of t.lamps) if (!L.dead) paint(L[0], L[2], 13, 150, 115, 70);   // (knocked-down lamps are dark)
      if (t.data && t.data.signs && t.data.signs.data) {
        const S = t.data.signs.data;
        for (let i = 0; i < S.length / 7; i++) paint(t.data.ox + (S[i * 7] + S[i * 7 + 2]) / 2, t.data.oz + (S[i * 7 + 1] + S[i * 7 + 3]) / 2, 7, 120, 100, 70);
      }
    }
    lightTex.needsUpdate = true;
    U.lightOrigin.value.set(ox, oz);
  }
  // nearest bright lights (lamp heads, vehicle lights, signal lamps) for wet reflections
  updateNearLights(cam) {
    const G = this.G;
    const hasFire = !!(G.fireFx && G.fireFx.near.length);
    const night = U.night.value, wet = U.wet.value;
    // Wet ground reflections only run on meaningfully wet roads after dusk, or near active fires — 0 GPU cost in dry/daytime!
    if ((wet < 0.14 || night < 0.15) && !hasFire) {
      U.wetLightN.value = 0;
      if (this._nearActive) {
        this._nearActive = false;
        for (let i = 0; i < NL; i++) lightPos.array[i].set(0, -1000, 0, 0);
      }
      return;
    }
    this._nearTick = (this._nearTick || 0) + 1;
    this._nearActive = true;
    const maxLights = Math.min(NL, G.quality === 'low' ? 3 : G.quality === 'medium' ? 5 : G.quality === 'balanced' ? 6 : 8);
    const list = this._nearList || (this._nearList = []); list.length = 0;
    const wetNight = Math.min(1, wet * 1.1) * night;
    if (wetNight > 0.08) {
      for (const t of G.tiles.tiles.values()) if (t.lamps && Math.abs(t.data.ox+128-cam.x)<190 && Math.abs(t.data.oz+128-cam.z)<190) for (const L of t.lamps) {
        if (L.dead) continue;
        const [x, y, z] = L;
        const d2 = (x - cam.x) ** 2 + (z - cam.z) ** 2; if (d2 < 85 * 85) list.push([x, y, z, 0.62 * wetNight, 1, 0.78, 0.48, d2]);
      }
      for (const v of G.traffic.list) {
        if (!v.lights && !v.brake && !v.siren) continue;
        const d2 = (v.x - cam.x) ** 2 + (v.z - cam.z) ** 2; if (d2 > 75 * 75) continue;
        const c = Math.cos(v.heading), s = Math.sin(v.heading), Lp = lampsOf(v.model, v.def), y0 = v.y || 0;
        // One merged front/rear reflection source per car (instead of 4 separate slots) keeps wet roads clean & fast
        if (v.lights) list.push([v.x + c * Lp.fx, y0 + Lp.fy, v.z + s * Lp.fx, 0.52 * wetNight, 1, 0.95, 0.85, d2 - 1]);
        if (v.lights || v.brake) list.push([v.x + c * Lp.rx, y0 + Lp.ry, v.z + s * Lp.rx, (v.brake ? 0.34 : 0.14) * wetNight, 1, 0.09, 0.05, d2]);
        if (v.siren) list.push([v.x, v.y + v.def.H + 0.1, v.z, (Math.floor(U.t.value * 2.6) % 2) * 1.1 * wetNight, 0.12, 0.35, 1, d2 - 2]);
      }
      G.signalRenderer.nearLights(cam, list, 24, wetNight);
    }
    // fires and explosion flashes (fireFx.js): always in the wet road, ahead of the lamps
    if (G.fireFx) for (const l of G.fireFx.near) list.push([l[0], l[1], l[2], Math.min(4.0, l[6] * 0.6), l[3], l[4], l[5], -1]);
    // (v0.98) the lights that had a slot last time keep it unless another is clearly nearer: picked afresh every frame,
    // a lamp's reflection blinked in and out as passing cars took and gave back its slot
    const was = this._nearKeys || (this._nearKeys = new Set()), key = l => Math.round(l[0] * 2) + ',' + Math.round(l[2] * 2);
    for (const l of list) if (l[7] >= 0 && was.has(key(l))) l[7] *= 0.55;
    list.sort((a, b) => a[7] - b[7]);
    const active = Math.min(list.length, maxLights);
    was.clear(); for (let i = 0; i < active; i++) if (list[i][4] !== 0.12) was.add(key(list[i]));
    U.wetLightN.value = active;
    for (let i = 0; i < active; i++) {
      const l = list[i];
      lightPos.array[i].set(l[0], l[1], l[2], l[3]);
      lightCol.array[i].set(l[4], l[5], l[6], 1);
    }
    for (let i = active; i < NL; i++) lightPos.array[i].set(0, -1000, 0, 0);
  }
}
