// Car lights at night (and brake lights by day), on top of the lamps the car bodies draw (carModel.js, vehicles.js):
//   glows    every lamp a soft bright point with a halo: headlights (a white core and a warm halo, bright straight on
//            and falling away off-axis, with a thin horizontal streak when a car's coming at you), tail lights
//            (dim red, bright when braking), reversing lamps, indicators and hazards (amber, blinking in step with
//            the lamps on the body), sirens; sized so a car a long way off still reads as a pair of lights
//   pools    a soft red glow on the road behind a braking car (and faintly behind its tail lights)
//   beams    the headlights' own light, real light in the world: the nearest cars with their lights on (yours first)
//            go to the light function every surface uses (materials.js lightPool: env.js hlP/hlF/hlC), as dipped
//            beams with a cut-off, or full beam
// One instanced draw of camera-facing quads for the glows, one of ground quads for the pools.
import * as THREE from 'three/webgpu';
import { attribute, uv, vec3, vec4, float, length, smoothstep, cameraPosition, positionLocal, modelViewMatrix, cameraProjectionMatrix, max, min, exp, abs, pow, positionGeometry } from 'three/tsl';
import { U, NH } from './env.js';
import { CAR_SPECS, carLayout } from './carModel.js';

const MAX = 1400, MAXP = 160;
const LAMPS = new Map();
// where a model's lamps are: front and rear centres and heights, half the gap between each pair, one lamp or two
export function lampsOf(model, def) {
  // (v0.66) an imported car's own lamps, measured from its mesh when it loaded (lampMeasure.js, vehicles.js loadSet)
  if (def?.lamps) return def.lamps;
  if (LAMPS.has(model)) return LAMPS.get(model);
  let r;
  if (def.wheels === 2) r = { fx: def.L / 2 - 0.12, fy: model === 'bicycle' || model === 'ebike' ? 0.95 : 0.98, fz: 0, rx: -def.L / 2 + 0.08, ry: 0.85, rz: 0, single: true };
  else if (def.prof === 'decker' || def.prof === 'single') r = { fx: def.L / 2 + 0.02, fy: 0.85, fz: def.W / 2 - 0.3, rx: -def.L / 2 - 0.02, ry: 1.15, rz: def.W / 2 - 0.22 };
  else {
    const key = CAR_SPECS[model] ? model : CAR_SPECS[def.like] ? def.like : CAR_SPECS[def.far] ? def.far : def.prof === 'suv' ? 'suv' : def.prof === 'van' ? 'van' : def.prof === 'estate' ? 'estate' : 'saloon';
    const Lo = carLayout(def, key);
    const scale = def.pack || def.glb ? 1 : 1;
    r = { fx: def.L / 2 - 0.04 + (def.wx || 0), fy: Lo.hy * scale, fz: (Lo.hlZ0 + Lo.hw) / 2, rx: -def.L / 2 + 0.03 + (def.wx || 0), ry: Lo.ty - Lo.tlH * 0.4, rz: Lo.tlZ0 > 0 ? (Lo.tlZ0 + Lo.hw) / 2 : Lo.hw - 0.2 };
  }
  LAMPS.set(model, r); return r;
}

export class CarLights {
  constructor(G) {
    this.G = G;
    // ---- the glows: camera-facing quads; gp xyz + size (m), gc rgb + kind (0 round, 1 streak)
    const geo = new THREE.InstancedBufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3));
    geo.setAttribute('uv', new THREE.Float32BufferAttribute([0, 0, 1, 0, 1, 1, 0, 1], 2));
    geo.setIndex([0, 1, 2, 0, 2, 3]);
    this.gp = new Float32Array(MAX * 4); this.gc = new Float32Array(MAX * 4);
    this.gpA = new THREE.InstancedBufferAttribute(this.gp, 4); this.gpA.setUsage(THREE.DynamicDrawUsage);
    this.gcA = new THREE.InstancedBufferAttribute(this.gc, 4); this.gcA.setUsage(THREE.DynamicDrawUsage);
    geo.setAttribute('gp', this.gpA); geo.setAttribute('gc', this.gcA); geo.instanceCount = 0;
    const m = new THREE.MeshBasicNodeMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false });
    const P = attribute('gp', 'vec4'), C = attribute('gc', 'vec4'), streak = C.w;
    // in view space, nudged towards the camera so the lamp's own housing doesn't cut the glow; a few pixels at least
    const centre = modelViewMatrix.mul(vec4(P.xyz, 1)), dist = length(P.xyz.sub(cameraPosition));
    const size = max(P.w, dist.mul(0.0042).mul(P.w.div(0.35).min(2.2)));
    const sx = size.mul(float(1).add(streak.mul(7))), sy = size.mul(float(1).sub(streak.mul(0.78)));
    m.vertexNode = cameraProjectionMatrix.mul(centre.add(vec4(positionLocal.x.mul(sx), positionLocal.y.mul(sy), min(float(0.7), dist.mul(0.05)), 0)));
    const r = length(uv().sub(0.5)).mul(2);
    const core = float(1).sub(smoothstep(0.0, 0.2, r)), halo = pow(float(1).sub(smoothstep(0.04, 1.0, r)), float(2.4));
    const sline = exp(abs(uv().y.sub(0.5)).mul(-14)).mul(pow(float(1).sub(abs(uv().x.sub(0.5)).mul(2)), float(1.6)));
    const haze = exp(dist.mul(U.fogDensity).mul(dist.mul(U.fogDensity)).mul(-0.5));
    const shape = core.mul(2.6).add(halo.mul(0.65)).mul(float(1).sub(streak)).add(sline.mul(streak).mul(0.9));
    m.colorNode = C.xyz.mul(shape).mul(haze);
    m.opacityNode = float(1);
    this.glow = new THREE.Mesh(geo, m); this.glow.frustumCulled = false; this.glow.renderOrder = 6;
    G.scene.add(this.glow);
    // ---- the red pools behind braking cars: ground quads, x along the car (0 at the bumper, 1 behind), z across
    const pg = new THREE.PlaneGeometry(1, 1); pg.translate(-0.5, 0, 0); pg.rotateX(-Math.PI / 2);
    const pm = new THREE.MeshBasicNodeMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false });
    pm.polygonOffset = true; pm.polygonOffsetFactor = -4; pm.polygonOffsetUnits = -4;
    const q = positionGeometry, k = attribute('pk', 'float');
    const e = length(vec3(q.x.add(0.18).mul(2.1), 0, q.z.mul(1.7)));
    pm.colorNode = vec3(1, 0.07, 0.03).mul(pow(float(1).sub(smoothstep(0.0, 1.0, e)), float(1.8))).mul(k);
    pm.opacityNode = float(1);
    this.pk = new THREE.InstancedBufferAttribute(new Float32Array(MAXP), 1); this.pk.setUsage(THREE.DynamicDrawUsage); pg.setAttribute('pk', this.pk);
    this.pools = new THREE.InstancedMesh(pg, pm, MAXP); this.pools.instanceMatrix.setUsage(THREE.DynamicDrawUsage); this.pools.frustumCulled = false; this.pools.count = 0; this.pools.renderOrder = 2;
    G.scene.add(this.pools);
    this._m = new THREE.Matrix4(); this._q = new THREE.Quaternion(); this._e = new THREE.Euler(); this._v = new THREE.Vector3(); this._s = new THREE.Vector3();
    this.beams = [];
  }
  update(list, cam) {
    const G = this.G, night = U.night.value, t = U.t.value, blink = (t * 1.5) % 1 >= 0.5;
    const gp = this.gp, gc = this.gc; let n = 0, pn = 0;
    const add = (x, y, z, size, r, g, b, streak = 0) => { if (n >= MAX) return; const i = n * 4; gp[i] = x; gp[i + 1] = y; gp[i + 2] = z; gp[i + 3] = size; gc[i] = r; gc[i + 1] = g; gc[i + 2] = b; gc[i + 3] = streak; n++; };
    const cands = [];
    const reach2 = (night > 0.05 ? 260 : 120) ** 2;
    for (const v of list) {
      if (v.hidden || v.dead || !v.def) continue;
      const inside = !!v.camInside;   // (from the driver's seat: no glows of your own lamps, but your headlights still light the road)
      const lit = v.lights && !(v.dmg && v.dmg[0] > 0.6), braking = v.brake, rev = v.reversing, ind = v.ind, haz = v.hazard || v.alarmT > 0;
      if (!lit && !braking && !rev && !ind && !haz && !v.siren) continue;
      const dx = v.x - cam.x, dz = v.z - cam.z, d2 = dx * dx + dz * dz; if (d2 > reach2) continue;
      const def = v.def, L = lampsOf(v.model, def), c = Math.cos(v.heading), s = Math.sin(v.heading), y0 = v.y || 0;
      // (a lamp's local x forward, z to the left of the car: the body's own frame)
      const at = (lx, ly, lz) => [v.x + c * lx + s * lz, y0 + ly, v.z + s * lx - c * lz];
      const toCam = (p) => { const ex = cam.x - p[0], ey = cam.y - p[1], ez = cam.z - p[2], l = Math.hypot(ex, ey, ez) || 1; return (c * ex + s * ez) / l; };
      const sides = L.single ? [0] : [-1, 1];
      // headlights
      if (lit && night > 0.02) {
        if (!inside) {
        const full = v.fullBeam ? 1.35 : 1;
        for (const sd of sides) {
          const p = at(L.fx + 0.05, L.fy, sd * L.fz), f = toCam(p);
          const on = 0.1 + 0.9 * Math.pow(Math.max(0, Math.min(1, (f + 0.15) / 1.05)), 2);
          const k = on * full * Math.min(1, night * 1.4);
          add(p[0], p[1], p[2], 0.48, 1.9 * k, 1.75 * k, 1.45 * k);
          if (f > 0.5 && d2 < 160 * 160) add(p[0], p[1], p[2], 0.6, 0.7 * k * (f - 0.5) * 2, 0.8 * k * (f - 0.5) * 2, 1.0 * k * (f - 0.5) * 2, 1);
        }
        }
        // the light on the road and the walls: a candidate for a beam
        if (!(v.dmg && v.dmg[0] > 0.6)) cands.push([v, d2, c, s, L]);
      }
      if (inside) continue;
      // tail and brake lights, reversing lamps
      if (lit || braking) {
        for (const sd of sides) {
          const p = at(L.rx - 0.04, L.ry, sd * L.rz), f = -toCam(p);
          const on = 0.18 + 0.82 * Math.max(0, Math.min(1, (f + 0.2) / 1.0));
          const k = on * (braking ? 1.0 : 0.32 * Math.min(1, night * 1.5)) * (braking ? Math.max(0.55, night) : 1);
          if (k > 0.01) add(p[0], p[1], p[2], braking ? 0.4 : 0.26, 2.1 * k, 0.12 * k, 0.06 * k);
        }
        if (pn < MAXP && d2 < 70 * 70 && night > 0.25) {
          this._e.set(0, -v.heading, 0); this._q.setFromEuler(this._e);
          const back = at(L.rx, 0.06, 0);
          this._m.compose(this._v.set(back[0], y0 + 0.05, back[2]), this._q, this._s.set(L.single ? 2.2 : 3.4, 1, L.single ? 1.6 : def.W * 1.25));
          this.pools.setMatrixAt(pn, this._m); this.pk.array[pn] = (braking ? 0.55 : 0.12) * Math.max(0.35, night); pn++;
        }
      }
      if (rev) for (const sd of sides) { const p = at(L.rx - 0.04, L.ry - 0.05, sd * L.rz * 0.6); add(p[0], p[1], p[2], 0.3, 1.6, 1.55, 1.45); }
      // indicators and hazards, in step with the body's lamps (ind 1 left, 2 right)
      if ((ind || haz) && blink) for (const sd of sides) {
        if (!haz && !((ind === 1 && sd > 0) || (ind === 2 && sd < 0))) continue;
        for (const [lx, ly, lz] of [[L.fx + 0.03, L.fy - 0.02, sd * (L.fz + 0.18)], [L.rx - 0.03, L.ry + 0.03, sd * (L.rz + 0.1)]]) { const p = at(lx, ly, lz); add(p[0], p[1], p[2], 0.26, 2.0, 0.9, 0.1); }
      }
      // a siren's light bar
      if (v.siren) { const ph = Math.floor(t * 2.6) % 2, p = at(0, def.H + 0.1, 0); add(p[0], p[1], p[2], 0.45, ph ? 0.2 : 1.6, ph ? 0.45 : 0.1, ph ? 2.0 : 0.1); }
    }
    this.gpA.clearUpdateRanges(); this.gpA.addUpdateRange(0, n * 4); this.gpA.needsUpdate = true;
    this.gcA.clearUpdateRanges(); this.gcA.addUpdateRange(0, n * 4); this.gcA.needsUpdate = true;
    this.glow.geometry.instanceCount = n; this.glow.visible = n > 0;
    this.pools.count = pn; this.pools.visible = pn > 0; if (pn) { this.pools.instanceMatrix.needsUpdate = true; this.pk.needsUpdate = true; }
    // ---- the beams: yours first, then the nearest others, preferring cars whose light falls where you can see it
    const fwdCam = G.camera.getWorldDirection(this._v);
    cands.sort((a, b) => (b[0].player ? 1e12 : 0) - (a[0].player ? 1e12 : 0) || a[1] - b[1]);
    let h = 0;
    const most = G.quality === 'low' ? 1 : NH;   // (Low: only your own headlights light the world)
    if (night > 0.08) for (const [v, d2, c, s, L] of cands) {
      if (h >= most) break;
      if (!v.player && d2 > 90 * 90) continue;
      if (!v.player) { const ax = v.x + c * 15 - G.camera.position.x, az = v.z + s * 15 - G.camera.position.z; if (ax * fwdCam.x + az * fwdCam.z < -10) continue; }   // (its light's behind you)
      const P = U['hlP' + h].value, F = U['hlF' + h].value, C = U['hlC' + h].value, full = !!v.fullBeam;
      P.set(v.x + c * L.fx, (v.y || 0) + L.fy, v.z + s * L.fx, L.single ? 0 : L.fz);
      F.set(c, 0, s, full ? 1 : 0);
      const k = (v.player ? 1.0 : 0.65) * Math.min(1, night * 1.25) * (L.single ? 0.55 : 1) * (full ? 1.35 : 1);
      C.set(1.5 * k, 1.38 * k, 1.12 * k, full ? 115 : 48);
      h++;
    }
    U.hlN.value = h;
    for (let i = h; i < NH; i++) U['hlC' + i].value.set(0, 0, 0, 1);
  }
}
