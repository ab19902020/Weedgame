// Car lights at night (and brake lights / DRLs by day), on top of the lamps the car bodies draw (carModel.js, vehicles.js):
//   glows     every lamp a soft bright point with a halo: headlights (a white core and a warm halo, bright straight on
//             and falling away off-axis, with a thin horizontal streak when a car's coming at you), DRLs, tail lights
//             (dim red, bright when braking), reversing lamps, indicators and hazards (amber, blinking in step with
//             the lamps on the body), sirens; sized so a car a long way off still reads as a pair of lights
//   pools     a soft red glow on the road behind a braking car (and faintly behind its tail lights)
//   headPools lightweight instanced ground headlight light-cone pools for the player and nearby vehicles (< 65 m)
//             at dusk/night and in rain (zero dynamic scene lights), scaling intensity and stretch with road wetness
//   beams     the headlights' own light, real light in the world: the nearest cars with their lights on (yours first)
//             go to the light function every surface uses (materials.js lightPool: env.js hlP/hlF/hlC), as dipped
//             beams with a cut-off, or full beam
// One instanced draw of camera-facing quads for the glows, one of ground quads for brake pools, one for headlight pools.
import * as THREE from 'three/webgpu';
import { attribute, uv, vec3, vec4, float, length, smoothstep, cameraPosition, positionLocal, modelViewMatrix, cameraProjectionMatrix, max, min, exp, abs, pow, positionGeometry, mix, sin, positionWorld } from 'three/tsl';
import { U, NH } from './env.js';
import { CAR_SPECS, carLayout } from './carModel.js';
import { calibratedLamps } from './lampMeasure.js';
import { LAMP_TABLE } from './lampTable.js';
import { HEADLIGHT_TINTS } from './carCustom.js';

// (v0.99.4) the bulbs fitted in the garage (carCustom HEADLIGHT_TINTS): the lamps' glow, the light on the road and
// the beam's real light all take their colour; stock bulbs stay the warm white they were
const TINT = new Map();
export function bulbOf(v) {
  const id = v?.custom?.headlight | 0; if (!id) return null;
  let c = TINT.get(id); if (c) return c;
  const hex = HEADLIGHT_TINTS[id]?.hex; if (hex == null) return null;
  const r = (hex >> 16 & 255) / 255, g = (hex >> 8 & 255) / 255, b = (hex & 255) / 255, m = Math.max(r, g, b) || 1;
  c = [r / m, g / m, b / m]; TINT.set(id, c); return c;
}

const MAX = 1400, MAXP = 160, MAXH = 48;
const HEAD_POOL_DIST = 65;
const LAMPS = new Map();
// where a model's lamps are: front and rear centres and heights, half the gap between each pair, plus optional
// calibrated DRL, brake and front/rear indicator sockets
// (v0.90) every car's lamps put onto its own measured body (bodyKits.measureKit: the mesh's real ends, its width and
// the height of the bodywork along it), whatever they came from: the procedural layout assumed the body ran the full
// listed length, and on shorter meshes the headlight glows hung in front of the nose and off its corners
const FITTED = new Map();
function fitLamps(L, def, model) {
  const k = def?.kitFit; if (!L || !k || L.tab) return L;   // (v1.3.3: the lamp table's lenses are on the body already)
  const key = model + '|' + (L === def.lamps ? 'm' : 'c');
  if (FITTED.has(key)) return FITTED.get(key);
  const topAt = x => k.top[Math.max(0, Math.min(k.top.length - 1, Math.floor((x - k.xMin) / k.bin)))];
  const fx = x => Math.min(x, k.xMax - 0.03), rx = x => Math.max(x, k.xMin + 0.03), zz = z => Math.min(z, k.half - 0.08);
  const yy = (x, y) => Math.min(y, topAt(x) - 0.05);
  const P = o => o && { ...o, x: o.x > 0 ? fx(o.x) : rx(o.x), z: zz(o.z), y: yy(o.x > 0 ? fx(o.x) : rx(o.x), o.y) };
  const F = { ...L, fx: fx(L.fx), rx: rx(L.rx), fz: zz(L.fz), rz: zz(L.rz) };
  F.fy = yy(F.fx, L.fy); F.ry = yy(F.rx, L.ry);
  for (const n of ['drl', 'brake', 'indF', 'indR', 'rev']) if (L[n]) F[n] = P(L[n]);
  FITTED.set(key, F);
  return F;
}
export function lampsOf(model, def) {
  return fitLamps(lampsRaw(model, def), def, model);
}
// (v1.3.3) a baked car's lamps from the lamp table (tools/vehicles/lamp-table.py: every lens found on the body), as
// sockets in the glows' frame (x forward, y up, lz to the LEFT: the table's +z is the car's right): every lens gets its
// glows on it, a light bar a row of small ones along its length, so the brake lights are where the car's lenses are
// and a car with a light strip shows the strip lit, not two blobs at its corners
const TABLED = new Map();
function lampsFromTable(model) {
  if (TABLED.has(model)) return TABLED.get(model);
  const T = LAMP_TABLE[model]; if (!T || !T.h || !(T.t || T.s)) { TABLED.set(model, null); return null; }
  const centred = r => r[7] < 0;
  // a lens's glow points: along it (a bar or a long cluster), or its centre; mirrored to the other side unless it
  // runs across the middle. Each: [x, y, lz, size factor]
  const pointsOf = (r, out, k = 1) => {
    const P = r[9] && r[9].length > 1 ? r[9] : [[r[0], r[1], r[2]]], f = P.length > 1 ? 0.62 : 1;
    for (const p of P) { out.push([p[0], p[1], -p[2], f * k]); if (!centred(r)) out.push([p[0], p[1], p[2], f * k]); }
    return out;
  };
  const head = T.h[0], tails = T.t || [], main = tails.find(r => !centred(r)) || tails[0] || T.s[0];
  const tail = []; for (const r of tails) pointsOf(r, tail);
  const stop = []; for (const r of T.s || []) pointsOf(r, stop, 0.8);
  // reversing lamps: the car's own; without, the inner end of its tail lamps (in the middle of a bar, either side)
  const rev = [];
  if (T.r) for (const r of T.r) pointsOf(r, rev, 0.8);
  else if (centred(main)) { const z = Math.min(0.3, main[8] * 0.4); rev.push([main[0], main[1], -z, 0.7], [main[0], main[1], z, 0.7]); }
  else { const z = main[7] + 0.05; rev.push([main[0], main[1], -z, 0.7], [main[0], main[1], z, 0.7]); }
  // indicators by side (lz > 0 the left): the car's amber lenses (front, back and the repeaters); without, the outer
  // end of its headlamps / tail lamps
  const xf = head[4], xr = Math.min(...tails.map(r => r[3]).concat(T.s ? T.s.map(r => r[3]) : []));
  const ind = [];
  for (const r of T.i || []) pointsOf([r[0], r[1], r[2], r[3], r[4], r[5], r[6], r[7], r[8]], ind, r[0] > xf - 0.75 || r[0] < xr + 0.75 ? 1 : 0.6);
  if (!(T.i || []).some(r => r[0] > xf - 0.75)) { const z = head[8] - 0.03; ind.push([head[0], head[1], -z, 1], [head[0], head[1], z, 1]); }
  if (!(T.i || []).some(r => r[0] < xr + 0.75)) {
    const z = centred(main) ? main[8] - 0.05 : main[8] - 0.03, P = main[9] && main[9].length > 1 ? main[9] : null;
    const at = P ? P[P.length - 1] : main;   // (a bar's end)
    ind.push([at[0], at[1], -z, 1], [at[0], at[1], z, 1]);
  }
  const L = {
    tab: true, calibrated: !!T.painted,
    fx: head[0], fy: head[1], fz: head[2],
    rx: main[0], ry: main[1], rz: centred(main) ? Math.min(0.62, main[8] * 0.8) : main[2],
    drl: { x: head[0], y: head[1] - 0.02, z: Math.max(0.2, head[7] + 0.03) },
    brake: { x: main[0], y: main[1], z: centred(main) ? Math.min(0.62, main[8] * 0.8) : main[2] },
    indF: null, indR: null,
    tail, stop, rev, ind,
  };
  TABLED.set(model, L); return L;
}
function lampsRaw(model, def) {
  const tab = lampsFromTable(model); if (tab) return tab;
  // (v0.66/v0.69) an imported car's measured mesh lamps, or exact calibrated sockets for textured models
  if (def?.lamps) return def.lamps;
  const cal = calibratedLamps(model);
  if (cal) return cal;
  if (LAMPS.has(model)) return LAMPS.get(model);
  let r;
  if (def.wheels === 2) r = { fx: def.L / 2 - 0.12, fy: model === 'bmx' ? 0.86 : model === 'bicycle' || model === 'ebike' ? 0.95 : 0.98, fz: 0, rx: -def.L / 2 + 0.08, ry: 0.85, rz: 0, single: true };
  else if (def.prof === 'decker' || def.prof === 'single') r = { fx: def.L / 2 + 0.01, fy: 0.85, fz: def.W / 2 - 0.3, rx: -def.L / 2 - 0.01, ry: 1.15, rz: def.W / 2 - 0.22 };
  else {
    const key = CAR_SPECS[model] ? model : CAR_SPECS[def.like] ? def.like : CAR_SPECS[def.far] ? def.far : def.prof === 'suv' ? 'suv' : def.prof === 'van' ? 'van' : def.prof === 'estate' ? 'estate' : 'saloon';
    const Lo = carLayout(def, key);
    // (the procedural bodies run from -L/2 to L/2 about the car's origin; only their wheels sit forward by def.wx,
    // which v0.66 also added to the lamps: the head glows hung in front of the nose and the tail glows sat in the boot)
    const fx = def.L / 2 - 0.04, rx = -def.L / 2 + 0.03;
    const fz = Math.min(def.W * 0.45, (Lo.hlZ0 + Lo.hw) / 2);
    const rz = Math.min(def.W * 0.45, Lo.tlZ0 > 0 ? (Lo.tlZ0 + Lo.hw) / 2 : Lo.hw - 0.2);
    const ry = Lo.ty - Lo.tlH * 0.4;
    r = {
      fx, fy: Lo.hy, fz, rx, ry, rz,
      drl: { x: fx, y: Lo.hy - Lo.hlH * 0.55, z: Math.max(0.24, fz - 0.06) },
      brake: { x: rx, y: ry, z: rz },
      indF: { x: fx - 0.01, y: Lo.hy - 0.01, z: Math.min(def.W * 0.47, fz + 0.14) },
      indR: { x: rx + 0.01, y: ry + 0.02, z: Math.min(def.W * 0.47, rz + 0.08) },
    };
  }
  LAMPS.set(model, r); return r;
}

// (v0.69.2) a lamp at (lx forward, ly up, lz to the left) in a car's own frame, in the world: on its sprung body's
// matrix M (column-major elements, vehicles.js: the body's local +z is the car's right) when there is one, otherwise on
// its ground pose (heading cos c, sin s, ground height y0)
export function lampWorld(M, v, c, s, y0, lx, ly, lz, o = [0, 0, 0]) {
  if (M) { const z = -lz; o[0] = M[0] * lx + M[4] * ly + M[8] * z + M[12]; o[1] = M[1] * lx + M[5] * ly + M[9] * z + M[13]; o[2] = M[2] * lx + M[6] * ly + M[10] * z + M[14]; }
  else { o[0] = v.x + c * lx + s * lz; o[1] = y0 + ly; o[2] = v.z + s * lx - c * lz; }
  return o;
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
    // in view space, nudged towards the camera just clear of the lamp's own lens and housing (v0.69.2: up to 55 cm, which
    // pushed the far-side lamps' glows out through the body's corners, so seen at an angle they hung beside the car);
    // a few pixels at least
    const centre = modelViewMatrix.mul(vec4(P.xyz, 1)), dist = length(P.xyz.sub(cameraPosition));
    const size = max(P.w, dist.mul(0.0042).mul(P.w.div(0.35).min(2.2)));
    const sx = size.mul(float(1).add(streak.mul(3.2))), sy = size.mul(float(1).sub(streak.mul(0.86)));
    m.vertexNode = cameraProjectionMatrix.mul(centre.add(vec4(positionLocal.x.mul(sx), positionLocal.y.mul(sy), min(float(0.24), dist.mul(0.012).add(0.06)), 0)));
    const r = length(uv().sub(0.5)).mul(2);
    const core = float(1).sub(smoothstep(0.0, 0.2, r)), halo = pow(float(1).sub(smoothstep(0.04, 1.0, r)), float(2.4));
    const sline = exp(abs(uv().y.sub(0.5)).mul(-16)).mul(pow(float(1).sub(abs(uv().x.sub(0.5)).mul(2)), float(2.0)));
    const haze = exp(dist.mul(U.fogDensity).mul(dist.mul(U.fogDensity)).mul(-0.5));
    const shape = core.mul(2.6).add(halo.mul(0.65)).mul(float(1).sub(streak)).add(sline.mul(streak).mul(0.65));
    m.colorNode = C.xyz.mul(shape).mul(haze);
    m.opacityNode = float(1);
    this.glow = new THREE.Mesh(geo, m); this.glow.frustumCulled = false; this.glow.renderOrder = 6;
    G.scene.add(this.glow);
    // ---- the red pools behind braking cars: ground quads, x along the car (0 at the bumper, -1 behind), z across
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
    // ---- lightweight instanced ground headlight light-cone pools (v0.69): x 0..1 ahead, z -0.5..0.5 across;
    // hp = (intensity, fullBeam, wetStretch, halfSepFrac) — zero dynamic scene lights, scales cleanly with road wetness
    const hg = new THREE.PlaneGeometry(1, 1, 6, 3); hg.translate(0.5, 0, 0); hg.rotateX(-Math.PI / 2);
    const hm = new THREE.MeshBasicNodeMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false });
    hm.polygonOffset = true; hm.polygonOffsetFactor = -5; hm.polygonOffsetUnits = -5;
    const hq = positionGeometry, hp = attribute('hp', 'vec4');
    const ax = hq.x.max(0.001), az = hq.z, sep = hp.w, full = hp.y, wet = U.wet;
    // two overlapping dipped/full beam lobes spreading from each headlight lens
    const spread = mix(float(0.36), float(0.28), full).mul(float(1).sub(wet.mul(0.12)));
    const lobe = (c) => pow(float(1).sub(smoothstep(float(0.08), float(1.0), abs(az.sub(c)).div(ax.mul(spread).add(0.045)))), float(1.55));
    const lobes = lobe(sep).add(lobe(sep.negate())).min(1.28);
    // crisp hot-spot 15-45% along the throw, soft near-bumper fade-in, smooth feather out before quad edges
    const nearFade = smoothstep(0.0, 0.085, ax);
    const farFade = pow(float(1).sub(smoothstep(0.18, 1.0, ax)), mix(float(1.65), float(1.25), wet.mul(0.7).add(full.mul(0.3)).min(1)));
    const edgeFade = float(1).sub(smoothstep(0.38, 0.5, abs(az)));
    // wet tarmac specular streak along the forward axis: restrained road-grain sheen on rain-slicked asphalt
    const wetCore = exp(abs(az).div(ax.mul(0.12).add(0.03)).mul(-2.2)).mul(smoothstep(0.04, 0.25, ax)).mul(float(1).sub(smoothstep(0.45, 1.0, ax)));
    const shimmer = sin(positionWorld.x.mul(1.7).add(positionWorld.z.mul(2.1))).mul(0.06).add(0.94);
    const wetSheen = wetCore.mul(wet).mul(0.32).mul(shimmer);
    const hInt = lobes.mul(nearFade).mul(farFade).mul(edgeFade).add(wetSheen.mul(edgeFade)).mul(hp.x);
    const hCol = mix(vec3(1.0, 0.91, 0.74), vec3(0.92, 0.95, 1.0), full.mul(0.35).add(wet.mul(0.22))).mul(attribute('hc', 'vec3'));
    hm.colorNode = hCol.mul(hInt);
    hm.opacityNode = float(1);
    this.hp = new Float32Array(MAXH * 4);
    this.hpA = new THREE.InstancedBufferAttribute(this.hp, 4); this.hpA.setUsage(THREE.DynamicDrawUsage);
    hg.setAttribute('hp', this.hpA);
    this.hc = new Float32Array(MAXH * 3).fill(1);
    this.hcA = new THREE.InstancedBufferAttribute(this.hc, 3); this.hcA.setUsage(THREE.DynamicDrawUsage);
    hg.setAttribute('hc', this.hcA);
    this.headPools = new THREE.InstancedMesh(hg, hm, MAXH);
    this.headPools.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    this.headPools.frustumCulled = false; this.headPools.count = 0; this.headPools.renderOrder = 2;
    G.scene.add(this.headPools);
    // ---- (v0.98) the beams in the air: a faint shaft of light from each headlamp of the cars with real beams, the
    // way a lamp's light shows in the damp night air; much stronger in rain and fog. ks = strength per shaft
    const sg = new THREE.ConeGeometry(1, 1, 20, 1, true); sg.translate(0, -0.5, 0); sg.rotateZ(Math.PI / 2);
    const sm = new THREE.MeshBasicNodeMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false, side: THREE.DoubleSide });
    const sq = positionGeometry, sk = attribute('sk', 'float');
    const sAlong = sq.x.clamp(0, 1), sRad = length(vec3(0, sq.y, sq.z)).div(sAlong.max(0.02));
    const sFade = pow(float(1).sub(sAlong), float(1.6)).mul(smoothstep(0.0, 0.06, sAlong)).mul(float(1).sub(smoothstep(0.6, 1.0, sRad)).mul(0.6).add(0.4));
    sm.colorNode = vec3(1.0, 0.93, 0.8).mul(sFade).mul(sk);
    sm.opacityNode = float(1);
    this.sk = new THREE.InstancedBufferAttribute(new Float32Array(NH * 2), 1); this.sk.setUsage(THREE.DynamicDrawUsage); sg.setAttribute('sk', this.sk);
    this.shafts = new THREE.InstancedMesh(sg, sm, NH * 2); this.shafts.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    this.shafts.frustumCulled = false; this.shafts.count = 0; this.shafts.renderOrder = 5;
    G.scene.add(this.shafts);
    this._m = new THREE.Matrix4(); this._q = new THREE.Quaternion(); this._e = new THREE.Euler(); this._v = new THREE.Vector3(); this._s = new THREE.Vector3();
    this._cands = []; this._pcands = []; this._p = [0, 0, 0]; this._pidx = [];
    // (v1.2.8) the real-light beam slots, each held by one car and faded in and out: see update()
    this.slots = Array.from({ length: NH }, () => ({ v: null, k: 0, L: null }));
    this.beams = [];
  }
  update(list, cam) {
    this._fr = (this._fr || 0) + 1;
    const G = this.G, night = U.night.value, wet = U.wet.value, t = U.t.value, blink = (t * 1.5) % 1 >= 0.5;
    const rain = G.world?.cur ? Math.max(G.world.cur.rain || 0, G.world.cur.snow || 0) : 0;
    const wetOrDusk = Math.max(night, wet * 0.45, rain * 0.5);
    const gp = this.gp, gc = this.gc, hpArr = this.hp; let n = 0, pn = 0, hn = 0, gf = 1;
    const dt = Math.min(0.1, G.dt || 1 / 60), fr = this._fr;
    // (gf: this car's fade at the edge of the glows' reach, so a car's lamps come up out of the distance instead of
    // switching on at the 240 m line)
    const add = (x, y, z, size, r, g, b, streak = 0) => { if (n >= MAX) return; const i = n * 4; gp[i] = x; gp[i + 1] = y; gp[i + 2] = z; gp[i + 3] = size; gc[i] = r * gf; gc[i + 1] = g * gf; gc[i + 2] = b * gf; gc[i + 3] = streak; n++; };
    const cands = this._cands; cands.length = 0;
    const pcands = this._pcands; pcands.length = 0;
    const vr = G.vehicleRenderer;
    // (v1.2.8: the glows' reach grows with the dusk instead of jumping from 110 m to 240 m all at once)
    const reach = 110 + 130 * Math.min(1, Math.max(0, (night - 0.02) / 0.06)), reach2 = reach * reach;
    const headPoolReach2 = HEAD_POOL_DIST * HEAD_POOL_DIST;
    const maxHeadPools = G.quality === 'low' ? 8 : G.quality === 'medium' ? 14 : G.quality === 'balanced' ? 24 : MAXH;
    const maxBrakePools = G.quality === 'low' ? 16 : G.quality === 'medium' ? 32 : G.quality === 'balanced' ? 64 : MAXP;
    const showHeadPools = night > 0.08 || (rain > 0.35 && wet > 0.35);
    const showBrakePools = night > 0.22 || (wet > 0.45 && night > 0.08);
    const visFn = G.camInfo?.visible;
    for (let vi = 0; vi < list.length; vi++) {
      const v = list[vi];
      if (v.hidden || v.dead || !v.def || v.def.open) continue;   // (a kart has no lamps)
      const inside = !!v.camInside;   // (from the driver's seat: no glows of your own lamps, but your headlights still light the road)
      const frontBroken = !!(v.dmg && v.dmg[0] > 0.6);
      const lit = v.lights && !frontBroken, braking = v.brake, rev = v.reversing, ind = v.ind, haz = v.hazard || v.alarmT > 0;
      const activeEngine = !v.parked || v.player || v.racer;
      const dx = v.x - cam.x, dz = v.z - cam.z, d2 = dx * dx + dz * dz; if (d2 > reach2) continue;
      const dist = Math.sqrt(d2);
      // (v1.2.8) a lamp switched on comes up over a sixth of a second (lk), as a bulb does; and fades out over the
      // last fifth of the reach
      if (!lit) v._lk = 0; else if (!(v._lk >= 1)) v._lk = Math.min(1, (v._lk || 0) + dt * 6);
      gf = Math.min(1, (reach - dist) / (reach * 0.2));
      const def = v.def;
      if (!def.kitFit && def.glb) def.kitFit = G.heroCars?.kitFit?.(v.model) || undefined;   // (a hand-made model's measured body)
      const L = lampsOf(v.model, def);
      // (DRLs fade out between 70 and 90 m, and as the headlights take over at nightfall, instead of switching off)
      const drlK = L.drl ? Math.min(1, (90 - dist) / 20) * (lit ? Math.min(1, Math.max(0, (0.35 - night) / 0.08)) : 1) : 0;
      const hasDrl = !!(L.drl && !frontBroken && (activeEngine || lit) && !inside && drlK > 0.01 && (lit || L.calibrated));
      if (!lit && !braking && !rev && !ind && !haz && !v.siren && !hasDrl) continue;
      // Frustum-cull off-screen vehicles behind the camera to cut additive quad overdraw and CPU cost
      if (visFn && !v.player && !inside && d2 > 36 * 36 && !visFn(v.x, (v.y || 0) + 1.2, v.z, (def.L || 4.5) + 6)) continue;
      const c = Math.cos(v.heading), s = Math.sin(v.heading), y0 = v.y || 0;
      const toCam = (px, py, pz) => { const ex = cam.x - px, ey = cam.y - py, ez = cam.z - pz, l = Math.hypot(ex, ey, ez) || 1; return (c * ex + s * ez) / l; };
      // (v0.69.2) a lamp at (x forward, y up, z to the left) in the car's own frame, on the sprung body as drawn this
      // frame (vehicles.js: pitch, roll, the dip under braking, a flat tyre), or on the ground pose if it wasn't drawn
      const M = v._bm && v._bmF === vr?.frameNo ? v._bm.elements : null;
      const at = (lx, ly, lz) => lampWorld(M, v, c, s, y0, lx, ly, lz, this._p);
      const single = !!L.single;
      // headlights & ground light-cone pools
      const bulb = lit ? bulbOf(v) : null, br = bulb ? bulb[0] : 1, bg = bulb ? bulb[1] : 1, bb = bulb ? bulb[2] : 1;
      // (v0.99.4) switched on by hand (the Beam button: On or Full) they show by day too, as a lit lamp does
      const manual = v.player && v.lightMode > 0;
      if (lit && (night > 0.04 || (wet > 0.25 && rain > 0.2) || manual || bulb)) {
        if (!inside) {
          const full = v.fullBeam ? 1.35 : 1;
          const kNight = Math.max(0.55, Math.min(1, night * 1.4));
          const fx = L.fx + 0.01, fy = L.fy;
          const cnt = single ? 1 : 2;
          for (let si = 0; si < cnt; si++) {
            const lz = single ? 0 : (si === 0 ? -L.fz : L.fz);
            const [px, py, pz] = at(fx, fy, lz);
            const f = toCam(px, py, pz);
            // (v0.69.2) a lamp-sized hot core and a modest halo, near-neutral white (an 88 cm warm blob before, with a
            // 3 m streak from 60 degrees off the beam), the streak only looking down the beam
            const on = 0.08 + 0.92 * Math.pow(Math.max(0, Math.min(1, (f + 0.1) / 1.0)), 2.2);
            const k = on * full * kNight * v._lk;
            // (v0.99.4: brighter and a touch bigger; they read as headlights on a phone screen now)
            add(px, py, pz, 0.27, 2.6 * k * br, 2.5 * k * bg, 2.25 * k * bb);   // (v0.90: a tighter halo, so the far lamp no longer hangs past the car's corner)
            if (f > 0.72 && d2 < 160 * 160) { const e = (f - 0.72) / 0.28; add(px, py, pz, 0.42, 0.7 * k * e * br, 0.78 * k * e * bg, 0.95 * k * e * bb, 1); }
          }
        }
        // instanced ground headlight light-cone pool for player + nearby active/lit vehicles (< 65 m)
        if (showHeadPools && (v.player || d2 < headPoolReach2)) pcands.push(v, d2, c, s, L, y0);
        // the light on the road and the walls: a candidate for a real-surface lightPool beam (flat, 6 a car: no
        // array a car a frame)
        v._ci = cands.length; v._cF = fr; cands.push(v, d2, c, s, L, 0);
      }
      if (inside) continue;
      // DRLs: crisp cool-white daytime/dusk signature on calibrated and measured vehicles (at night with the
      // headlights on they're part of the headlamp's glow, not a second cold blob beside it)
      if (hasDrl) {
        const d = L.drl, dk = (lit ? Math.min(1, 0.42 + night * 0.35) : 0.36) * drlK;
        const dxL = d.x + 0.015;
        for (let si = 0; si < 2; si++) {
          const lz = si === 0 ? -d.z : d.z;
          const [px, py, pz] = at(dxL, d.y, lz);
          const f = toCam(px, py, pz);
          if (f > -0.1) {
            const on = (0.2 + 0.8 * Math.max(0, Math.min(1, (f + 0.1) / 0.9))) * dk;
            add(px, py, pz, 0.16, 1.35 * on, 1.42 * on, 1.55 * on);
          }
        }
      }
      // tail and brake lights, reversing lamps
      if ((lit || braking) && L.tab) {
        // (v1.3.3) on every tail lens (along a bar), the high-level stop lamp on the brakes only
        const kT = braking ? Math.max(0.58, night) : 0.34 * Math.min(1, night * 1.5);
        for (const S of (braking && L.stop.length ? [L.tail, L.stop] : [L.tail])) for (const p of S) {
          if (S === L.stop && !braking) continue;
          const [px, py, pz] = at(p[0] - 0.02, p[1], p[2]);
          const f = -toCam(px, py, pz), on = 0.08 + 0.92 * Math.max(0, Math.min(1, (f + 0.05) / 0.85)), k = on * kT * p[3];
          // (a bar's glows drawn a little drawn out sideways, so side by side they run together into one strip of light)
          if (k > 0.01) add(px, py, pz, (braking ? 0.27 : 0.2) * (p[3] < 1 ? 0.5 : 1), 2.1 * k, 0.12 * k, 0.06 * k, p[3] < 1 ? 0.4 : 0);
        }
      }
      if ((lit || braking) && (L.tab ? showBrakePools && pn < maxBrakePools && d2 < 55 * 55 : true)) {
        const brkS = L.brake;
        const rx = (braking && brkS ? brkS.x : L.rx) - 0.02;
        const ry = braking && brkS ? brkS.y : L.ry;
        const rz = braking && brkS ? brkS.z : L.rz;
        const cnt = single ? 1 : 2;
        for (let si = 0; si < cnt; si++) {
          const lz = single ? 0 : (si === 0 ? -rz : rz);
          const [px, py, pz] = at(rx, ry, lz);
          if (L.tab) break;
          const f = -toCam(px, py, pz);
          // (v0.69.2) the size of a rear lamp cluster rather than a 76 cm red blob reaching past the car's corners, and
          // fading out as the lamp turns away from you (from the side it's the lens on the body you see, not a glow)
          const on = 0.08 + 0.92 * Math.max(0, Math.min(1, (f + 0.05) / 0.85));
          const k = on * (braking ? 1.0 : 0.34 * Math.min(1, night * 1.5)) * (braking ? Math.max(0.58, night) : 1);
          if (k > 0.01) add(px, py, pz, braking ? 0.27 : 0.2, 2.1 * k, 0.12 * k, 0.06 * k);
        }
        if (showBrakePools && pn < maxBrakePools && d2 < 55 * 55) {
          this._e.set(0, -v.heading, 0); this._q.setFromEuler(this._e);
          const bx = v.x + c * L.rx, bz = v.z + s * L.rx;
          this._m.compose(this._v.set(bx, y0 + 0.05, bz), this._q, this._s.set((single ? 2.0 : 3.0) * (1 + wet * 0.25), 1, single ? 1.4 : def.W * 1.15));
          this.pools.setMatrixAt(pn, this._m); this.pk.array[pn] = (braking ? 0.30 : 0.08) * Math.max(0.25, night) * (1 + wet * 0.25) * Math.min(1, (55 - dist) / 8); pn++;
        }
      }
      if (rev && L.tab) for (const p of L.rev) { const [px, py, pz] = at(p[0] - 0.02, p[1], p[2]); add(px, py, pz, 0.22 * Math.min(1, p[3] + 0.2), 1.6, 1.55, 1.45); }
      else if (rev) {
        const rx = L.rx - 0.02, ry = L.ry - 0.05, rz = L.rz * 0.6;
        const cnt = single ? 1 : 2;
        for (let si = 0; si < cnt; si++) {
          const lz = single ? 0 : (si === 0 ? -rz : rz);
          const [px, py, pz] = at(rx, ry, lz); add(px, py, pz, 0.22, 1.6, 1.55, 1.45);
        }
      }
      // indicators and hazards, in step with the body's lamps (ind 1 left, 2 right)
      if ((ind || haz) && blink && L.tab) {
        for (const p of L.ind) {
          if (!haz && !((ind === 1 && p[2] > 0) || (ind === 2 && p[2] < 0))) continue;
          const [px, py, pz] = at(p[0] + (p[0] > 0 ? 0.015 : -0.015), p[1], p[2]); add(px, py, pz, 0.2 * Math.min(1, p[3] + 0.2), 2.0, 0.9, 0.1);
        }
      } else if ((ind || haz) && blink) {
        const hwMax = def.W * 0.47;
        const iFx = L.indF ? L.indF.x + 0.015 : L.fx + 0.015;
        const iFy = L.indF ? L.indF.y : L.fy - 0.02;
        const iFz = L.indF ? L.indF.z : Math.min(hwMax, L.fz + 0.14);
        const iRx = L.indR ? L.indR.x - 0.015 : L.rx - 0.015;
        const iRy = L.indR ? L.indR.y : L.ry + 0.02;
        const iRz = L.indR ? L.indR.z : Math.min(hwMax, L.rz + 0.08);
        const cnt = single ? 1 : 2;
        for (let si = 0; si < cnt; si++) {
          const sd = single ? 0 : (si === 0 ? -1 : 1);
          if (!haz && !((ind === 1 && sd > 0) || (ind === 2 && sd < 0))) continue;
          const fz = sd * iFz, rz = sd * iRz;
          let q = at(iFx, iFy, fz); add(q[0], q[1], q[2], 0.2, 2.0, 0.9, 0.1);
          q = at(iRx, iRy, rz); add(q[0], q[1], q[2], 0.2, 2.0, 0.9, 0.1);
        }
      }
      // a siren's light bar
      if (v.siren) { const ph = Math.floor(t * 2.6) % 2, q = at(0, def.H + 0.1, 0); add(q[0], q[1], q[2], 0.45, ph ? 0.2 : 1.6, ph ? 0.45 : 0.1, ph ? 2.0 : 0.1); }
    }
    this.gpA.clearUpdateRanges(); this.gpA.addUpdateRange(0, n * 4); this.gpA.needsUpdate = true;
    this.gcA.clearUpdateRanges(); this.gcA.addUpdateRange(0, n * 4); this.gcA.needsUpdate = true;
    this.glow.geometry.instanceCount = n; this.glow.visible = n > 0;
    this.pools.count = pn; this.pools.visible = pn > 0;
    if (pn) {
      this.pools.instanceMatrix.clearUpdateRanges(); this.pools.instanceMatrix.addUpdateRange(0, pn * 16); this.pools.instanceMatrix.needsUpdate = true;
      this.pk.clearUpdateRanges(); this.pk.addUpdateRange(0, pn); this.pk.needsUpdate = true;
    }
    // ---- the beams (v1.2.8). NH slots, each held by one car and faded in and out, instead of re-picked from scratch
    // every frame: before, as cars passed each other, crossed 90 m or went behind the camera's line, the light on the
    // road jumped from car to car, other cars' beams blinking on and off as you drove. Now a car that holds a slot keeps
    // it a little further out and a little further behind (a margin), and a new car takes a slot only once the beam in
    // it has faded out; yours first, always, then the nearest whose light falls where you can see it
    const fwdCam = G.camera.getWorldDirection(this._v), camP = G.camera.position, slots = this.slots;
    const most = G.quality === 'low' ? 1 : NH;   // (Low: only your own headlights light the world)
    const beamsOn = night > 0.05 || wet > 0.35;
    for (let i = 0; i < cands.length; i += 6) {
      const v = cands[i], d2 = cands[i + 1], held = slots[v._beamSlot]?.v === v;
      let score = v.player ? -1 : d2 * (held ? 0.55 : 1);
      if (!v.player) {
        const lim = held ? 100 : 90;
        if (d2 > lim * lim) score = Infinity;
        else { const ax = v.x + cands[i + 2] * 15 - camP.x, az = v.z + cands[i + 3] * 15 - camP.z; if (ax * fwdCam.x + az * fwdCam.z < (held ? -18 : -10)) score = Infinity; }   // (its light's behind you)
      }
      cands[i + 5] = score;
    }
    // the cars that want a beam this frame (the best `most` of them: a pick, not a sort)
    if (beamsOn) for (let r = 0; r < most; r++) {
      let bi = -1, bs = Infinity;
      for (let i = 0; i < cands.length; i += 6) if (cands[i + 5] < bs && cands[i]._wantF !== fr) { bs = cands[i + 5]; bi = i; }
      if (bi < 0) break;
      cands[bi]._wantF = fr;
    }
    // a wanted car with no slot takes a free one (empty, or faded right out); yours takes the dimmest if none is free
    if (beamsOn) for (let i = 0; i < cands.length; i += 6) {
      const v = cands[i];
      if (v._wantF !== fr || slots[v._beamSlot]?.v === v) continue;
      let si = -1;
      for (let j = 0; j < most; j++) { const S = slots[j]; if (!S.v || (S.k <= 0 && S.v._wantF !== fr)) { si = j; break; } }
      if (si < 0 && v.player) { let lo = 2; for (let j = 0; j < most; j++) if (slots[j].k < lo && !slots[j].v.player) { lo = slots[j].k; si = j; } }
      if (si < 0) continue;
      const S = slots[si];
      if (S.v && S.v._beamSlot === si) S.v._beamSlot = undefined;
      S.v = v; S.k = 0; S.L = cands[i + 4]; v._beamSlot = si;
    }
    let active = 0, sn = 0;
    for (let si = 0; si < NH; si++) {
      const S = slots[si], v = S.v, C = U['hlC' + si].value;
      if (v) {
        const on = si < most && v._wantF === fr && !v.dead && !v.hidden;
        S.k = on ? Math.min(1, S.k + dt / (v.player ? 0.12 : 0.35)) : Math.max(0, S.k - dt / (v.player ? 0.12 : 0.45));
        if (v.dead || v.hidden || si >= most) S.k = 0;
        if (S.k <= 0 && !on) { if (v._beamSlot === si) v._beamSlot = undefined; S.v = null; }
      }
      if (!S.v || S.k <= 0) { C.set(0, 0, 0, 1); continue; }
      active++;
      let c, s, L;
      if (v._cF === fr) { const j = v._ci; c = cands[j + 2]; s = cands[j + 3]; L = S.L = cands[j + 4]; }
      else { c = Math.cos(v.heading); s = Math.sin(v.heading); L = S.L || (S.L = lampsOf(v.model, v.def)); }
      const ek = S.k * S.k * (3 - 2 * S.k);   // (eased)
      const P = U['hlP' + si].value, F = U['hlF' + si].value, full = !!v.fullBeam;
      P.set(v.x + c * L.fx, (v.y || 0) + L.fy, v.z + s * L.fx, L.single ? 0 : L.fz);
      F.set(c, 0, s, full ? 1 : 0);
      const k = ek * (v.player ? 1.0 : 0.65) * Math.min(1, Math.max(night * 1.25, wet * 0.55)) * (L.single ? 0.55 : 1) * (full ? 1.35 : 1) * (1 + wet * 0.22);
      // (v0.98: three and a half times what it was: against the night's ambient the beam barely showed on the road;
      // now the road, kerbs and walls ahead are properly lit, and full beam throws light far down the road)
      const bu = bulbOf(v);
      C.set(5.4 * k * (bu ? bu[0] : 1), 5.0 * k * (bu ? bu[1] : 1), 4.1 * k * (bu ? bu[2] * 1.25 : 1), (full ? 150 : 62) * (1 + wet * 0.15));
      v._beamK = ek; v._beamKF = fr;
      // the shafts in the air (not from inside your own car, where the windscreen's in the way of seeing them)
      if (!v.camInside && sn < NH * 2 - 1) {
        const air = ek * Math.min(1, night * 1.2) * (0.05 + Math.min(0.3, rain * 0.32) + Math.min(0.12, (U.fogDensity?.value || 0) * 40)) * (v.player ? 1 : 0.7) * (full ? 1.3 : 1);
        const len = full ? 42 : 24, rad = full ? 5.5 : 4.2;
        this._e.set(0, -v.heading, full ? -0.015 : -0.07, 'YXZ'); this._q.setFromEuler(this._e);
        for (let side = L.single ? 0 : -1; side <= (L.single ? 0 : 1); side += 2) {
          const lz = side * L.fz, px = v.x + c * L.fx + s * lz, pz = v.z + s * L.fx - c * lz;
          this._m.compose(this._v.set(px, (v.y || 0) + L.fy, pz), this._q, this._s.set(len, rad, rad));
          this.shafts.setMatrixAt(sn, this._m); this.sk.array[sn] = air; sn++;
          if (L.single) break;
        }
      }
    }
    U.hlN.value = active;
    this.shafts.count = sn; this.shafts.visible = sn > 0;
    if (sn) { this.shafts.instanceMatrix.needsUpdate = true; this.sk.needsUpdate = true; }
    // ---- ground light-cone pools (v0.69/v0.71). For a car that also got a real beam above, the full-strength pool lit
    // the same road twice; it adds a soft 40% fill under the beam (v0.69.2), capped by quality preset (v0.71.0)
    // (v1.2.8: over the cap, the nearest (yours first), not the first in the traffic list: before, which cars had a
    // pool changed as cars were added and removed, a pool vanishing under a car near you)
    const pidx = this._pidx; pidx.length = 0;
    for (let i = 0; i < pcands.length; i += 6) pidx.push(i);
    if (pidx.length > maxHeadPools) pidx.sort((a, b) => (pcands[a].player ? -1 : pcands[a + 1]) - (pcands[b].player ? -1 : pcands[b + 1]));
    for (let pi = 0; pi < pidx.length && hn < maxHeadPools; pi++) {
      const i = pidx[pi];
      const v = pcands[i], d2 = pcands[i + 1], c = pcands[i + 2], s = pcands[i + 3], L = pcands[i + 4], y0 = pcands[i + 5];
      const beamed = v._beamKF === fr ? 1 - 0.6 * v._beamK : 1;   // (a soft fill under a real beam, faded with it)
      const def = v.def, single = !!L.single, full = v.fullBeam ? 1 : 0;
      const wetBoost = 1 + wet * 0.28;
      const baseLen = (single ? (full ? 24 : 15) : (full ? 36 : 22)) * wetBoost;
      const baseWid = (single ? 4.4 : Math.max(6.2, def.W * 3.8)) * (full ? 1.15 : 1) * (1 + wet * 0.1);
      const ox = v.x + c * (L.fx + 0.08), oz = v.z + s * (L.fx + 0.08);
      this._e.set(0, -v.heading, 0); this._q.setFromEuler(this._e);
      this._m.compose(this._v.set(ox, y0 + 0.06, oz), this._q, this._s.set(baseLen, 1, baseWid));
      this.headPools.setMatrixAt(hn, this._m);
      const dd = Math.sqrt(d2), distFade = v.player ? 1 : Math.max(0, 1 - dd / HEAD_POOL_DIST);
      const inten = (v.player ? 0.62 : 0.36) * Math.min(1, wetOrDusk * 1.15) * (single ? 0.65 : 1) * (full ? 1.25 : 1) * (0.78 + 0.32 * wet) * (0.3 + 0.7 * distFade) * beamed
        * (v.player ? 1 : Math.min(1, (HEAD_POOL_DIST - dd) / 10)) * (v._lk ?? 1);   // (v1.2.8: faded at the edge of its reach, not cut at 30%)
      const hi = hn * 4;
      hpArr[hi] = inten; hpArr[hi + 1] = full; hpArr[hi + 2] = wetBoost; hpArr[hi + 3] = single ? 0 : Math.min(0.24, L.fz / baseWid);
      const bu = bulbOf(v), ci = hn * 3; this.hc[ci] = bu ? bu[0] : 1; this.hc[ci + 1] = bu ? bu[1] : 1; this.hc[ci + 2] = bu ? bu[2] * 1.2 : 1;
      hn++;
    }
    this.headPools.count = hn; this.headPools.visible = hn > 0;
    if (hn) {
      this.headPools.instanceMatrix.clearUpdateRanges(); this.headPools.instanceMatrix.addUpdateRange(0, hn * 16); this.headPools.instanceMatrix.needsUpdate = true;
      this.hpA.clearUpdateRanges(); this.hpA.addUpdateRange(0, hn * 4); this.hpA.needsUpdate = true;
      this.hcA.clearUpdateRanges(); this.hcA.addUpdateRange(0, hn * 3); this.hcA.needsUpdate = true;
    }
  }
}

