// (v1.6.2) Under the sea: what you see once the camera's below the surface (swim.js takes Cal down there).
//   the water   the scene's haze turns a deep sea green and thick, thicker with depth (main.js fogNode, U.uw); a
//               veil round the camera, dark below and paler up towards the light, hides the sky and what's past seeing
//   the top     seen from beneath: a bright window of sky straight up (Snell's window, wobbling with the waves and the
//               sun in it), the dark water mirrored beyond it
//   the light   shafts of sun slanting down through the water; caustics rippling over the bed (materials.js terrain,
//               caustics.js) and over the rocks and weed here
//   life        shoals of mackerel turning together and scattering as you swim at them, sea bass and wrasse about the
//               rocks, moon jellyfish pulsing, kelp and sea grass swaying, starfish, drifting motes in the water
//   the swimmer bubbles from his mouth (swim.js), a vignette on the screen, the world's sound muffled (audio.js)
// Built the first time the camera goes under, and hidden (and not updated) the rest of the time. Everything placed on
// the bed is laid out in 8 m cells round the camera, each cell's contents fixed by where it is, so swimming away and
// back finds them where they were.
import * as THREE from 'three/webgpu';
import {
  Fn, float, vec2, vec3, vec4, uniform, positionLocal, positionWorld, modelPosition, cameraPosition, texture, uv,
  instanceIndex, hash, instancedDynamicBufferAttribute, attribute, normalLocal, transformNormalToView,
  mix, smoothstep, clamp, max, min, pow, exp, sin, cos, abs, dot, normalize, length, fract, step,
} from 'three/tsl';
import { U, noiseTex } from './env.js';
import { caustic } from './caustics.js';
import { seaHeight } from './seaSwell.js';
import { surfaceAt } from './swim.js';

const CELL = 8, REACH = 6;               // the bed's cells, and how many out from the camera's (13 x 13 of them)
const MAXK = 260, MAXR = 110, MAXS = 40, MAXG = 180;   // kelp, rocks, starfish, sea grass
const SCHOOLS = 3, PER = 26, BAIT = 44, BASS = 5, WRASSE = 6, JELLY = 8, BUB = 96, SNOW = 320, SHAFTS = 12;
const hash2 = (x, z, k) => { let h = Math.imul((x | 0) ^ 0x27d4eb2d, 0x165667b1) ^ Math.imul((z | 0) + k * 0x9e3779b9, 0x85ebca77); h ^= h >>> 15; h = Math.imul(h, 0x2c1b3c6d); h ^= h >>> 12; return (h >>> 0) / 4294967296; };
const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _q2 = new THREE.Quaternion(), _e = new THREE.Euler(), _s = new THREE.Vector3(), _p = new THREE.Vector3(), _v = new THREE.Vector3(), _up = new THREE.Vector3(0, 1, 0), _z = new THREE.Vector3(0, 0, 1);
const day = () => float(1).sub(U.night.mul(0.88));
const sunK = () => max(U.sunDir.y, 0).mul(float(1).sub(U.night)).mul(float(1).sub(U.cover.mul(0.6)));

// ---------------------------------------------------------------- shapes
// a fish one unit long, nose to tail along +z, with fins; coloured by its own vertex colours
function fishGeometry(kind) {
  const P = {
    mackerel: { prof: [[0, .02, .02], [.08, .075, .06], [.25, .11, .085], [.5, .1, .075], [.75, .06, .045], [.92, .03, .02], [1, .025, .012]], back: [.04, .2, .24], side: [.62, .7, .7], belly: [1, 1, .98], bars: true, tail: .2 },
    sprat: { prof: [[0, .02, .02], [.1, .07, .045], [.3, .1, .06], [.55, .09, .055], [.8, .05, .03], [.94, .025, .015], [1, .02, .01]], back: [.08, .26, .3], side: [.78, .84, .86], belly: [1, 1, 1], bars: false, tail: .18 },
    bass: { prof: [[0, .03, .025], [.1, .1, .07], [.3, .15, .09], [.55, .14, .08], [.78, .08, .05], [.93, .045, .025], [1, .04, .015]], back: [.14, .18, .2], side: [.7, .72, .7], belly: [.96, .95, .9], bars: false, tail: .22 },
    wrasse: { prof: [[0, .04, .03], [.1, .12, .08], [.3, .17, .1], [.55, .16, .09], [.78, .1, .06], [.93, .06, .03], [1, .055, .02]], back: [.2, .32, .08], side: [.62, .45, .16], belly: [.95, .62, .25], bars: false, spots: true, tail: .2 },
  }[kind];
  const N = 22, M = 10, pos = [], col = [], idx = [];
  const at = x => { const R = P.prof; for (let i = 0; i < R.length - 1; i++) if (x <= R[i + 1][0]) { const t = (x - R[i][0]) / (R[i + 1][0] - R[i][0]), s = t * t * (3 - 2 * t); return [R[i][1] + (R[i + 1][1] - R[i][1]) * s, R[i][2] + (R[i + 1][2] - R[i][2]) * s]; } return [R[R.length - 1][1], R[R.length - 1][2]]; };
  const colour = (x, a, sideY) => {
    const up = Math.cos(a);   // 1 along the back, -1 the belly
    let c = up > 0.15 ? P.back.map((b, i) => b + (P.side[i] - b) * (1 - (up - 0.15) / 0.85) * 0.7) : P.side.map((s, i) => s + (P.belly[i] - s) * Math.min(1, (0.15 - up) / 0.6));
    if (P.bars && up > 0.3 && Math.sin(x * 58 + Math.sin(sideY * 30) * 1.6) > 0.35) c = c.map(v => v * 0.35);   // a mackerel's wavy bars
    if (P.spots && Math.sin(x * 71 + a * 9) * Math.sin(x * 37 - a * 5) > 0.45) c = c.map(v => v * 0.62);
    if (x > 0.06 && x < 0.11 && Math.abs(up) < 0.45) c = c.map(v => v * (x > 0.075 && x < 0.095 ? 0.08 : 0.6));   // the eye
    return c;
  };
  for (let i = 0; i <= N; i++) {
    const x = i / N, [h, w] = at(x);
    for (let k = 0; k <= M; k++) { const a = k / M * Math.PI * 2, y = Math.cos(a) * h, sx = Math.sin(a) * w; pos.push(sx, y, 0.5 - x); col.push(...colour(x, a, y)); }
  }
  for (let i = 0; i < N; i++) for (let k = 0; k < M; k++) { const a = i * (M + 1) + k, b = a + M + 1; idx.push(a, a + 1, b, b, a + 1, b + 1); }
  // fins: the tail's fork, a dorsal and the pectorals (flat, both sides)
  const fin = (pts, c) => { const base = pos.length / 3; for (const p of pts) { pos.push(...p); col.push(...c); } for (let k = 1; k < pts.length - 1; k++) idx.push(base, base + k, base + k + 1, base, base + k + 1, base + k); };
  const T = P.tail, fc = P.back.map(v => v * 0.8);
  fin([[0, 0, -0.48], [0, T * .8, -0.5 - T * .7], [0, 0, -0.5 - T * .45], [0, -T * .8, -0.5 - T * .7]], fc);
  fin([[0, at(.3)[0] * .95, 0.2], [0, at(.38)[0] + .09, 0.1], [0, at(.5)[0] * .95, 0]], fc);
  for (const s of [1, -1]) fin([[s * at(.2)[1] * .9, -at(.2)[0] * .3, 0.3], [s * (at(.25)[1] + .07), -at(.2)[0] * .6, 0.2], [s * at(.3)[1] * .9, -at(.3)[0] * .4, 0.2]], P.side);
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setIndex(idx); g.computeVertexNormals();
  return g;
}
// a kelp plant, 1 tall: three ruffled golden-brown fronds fanning out from the holdfast and twisting as they go up;
// a clump of sea grass blades; a rock; a starfish
function kelpGeometry() {
  const S = 9, pos = [], col = [], idx = [];
  for (const [dir, lean, tall] of [[0, 0.1, 1], [2.1, 0.3, 0.84], [4.2, 0.26, 0.7]]) {
    const base = pos.length / 3, cx = Math.cos(dir), cz = Math.sin(dir);
    for (let i = 0; i <= S; i++) {
      const y = i / S, w = (0.035 + 0.15 * Math.sin(Math.min(1, y * 1.25) * Math.PI * 0.85)) * (0.85 + 0.15 * Math.sin(y * 21 + dir)), tw = y * 1.8 + dir;
      const ox = cx * lean * y * y, oz = cz * lean * y * y, c = Math.cos(tw) * w, s = Math.sin(tw) * w;
      const k = [0.2 + y * 0.3, 0.17 + y * 0.26, 0.05 + y * 0.06];
      pos.push(ox - c, y * tall, oz - s, ox + c, y * tall, oz + s); col.push(...k, ...k.map(v => v * 0.8));
    }
    for (let i = 0; i < S; i++) { const a = base + i * 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setIndex(idx); g.computeVertexNormals(); return g;
}
function grassGeometry() {
  const pos = [], col = [], idx = [];
  for (let b = 0; b < 7; b++) {
    const a = b / 7 * Math.PI * 2 + b, r = 0.06 + (b % 3) * 0.05, ox = Math.cos(a) * r, oz = Math.sin(a) * r, h = 0.6 + (b % 4) * 0.15, lean = 0.12 * ((b % 2) * 2 - 1), base = pos.length / 3;
    for (let i = 0; i <= 4; i++) { const y = i / 4, w = 0.018 * (1 - y * 0.7), k = [0.12 + y * 0.18, 0.3 + y * 0.22, 0.08 + y * 0.06]; pos.push(ox - w * Math.sin(a) + lean * y * y, y * h, oz + w * Math.cos(a), ox + w * Math.sin(a) + lean * y * y, y * h, oz - w * Math.cos(a)); col.push(...k, ...k); }
    for (let i = 0; i < 4; i++) { const q = base + i * 2; idx.push(q, q + 1, q + 2, q + 1, q + 3, q + 2); }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setIndex(idx); g.computeVertexNormals(); return g;
}
function rockGeometry() {
  const g = new THREE.IcosahedronGeometry(1, 2), P = g.attributes.position, col = [];
  for (let i = 0; i < P.count; i++) {
    _v.fromBufferAttribute(P, i); const n = _v.clone().normalize();
    const d = 1 + 0.22 * Math.sin(n.x * 5.1 + n.z * 3.3) * Math.cos(n.y * 4.7 - n.x * 2.1) + 0.1 * Math.sin(n.x * 13 + n.y * 11 + n.z * 7);
    _v.multiplyScalar(d); P.setXYZ(i, _v.x, _v.y, _v.z);
    const weed = Math.max(0, n.y - 0.35) / 0.65, grey = 0.3 + 0.12 * Math.sin(n.x * 9 + n.z * 7);
    col.push(grey * (1 - weed) + 0.13 * weed, grey * (1 - weed) * 0.96 + 0.26 * weed, grey * (1 - weed) * 0.9 + 0.08 * weed);
  }
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.computeVertexNormals(); return g;
}
function starGeometry() {
  const s = new THREE.Shape(); for (let i = 0; i <= 10; i++) { const a = i / 10 * Math.PI * 2 + Math.PI / 2, r = i % 2 ? 0.16 : 0.5; i ? s.lineTo(Math.cos(a) * r, Math.sin(a) * r) : s.moveTo(Math.cos(a) * r, Math.sin(a) * r); }
  const g = new THREE.ExtrudeGeometry(s, { depth: 0.06, bevelEnabled: true, bevelThickness: 0.04, bevelSize: 0.05, bevelSegments: 1 }); g.rotateX(-Math.PI / 2); return g;
}

// a moon jellyfish 1 across: the bell (its rim at y 0), four frilled oral arms from its middle and a fringe of fine
// tentacles round its rim, hanging below (y under -0.06: the shader sways those)
function jellyGeometry() {
  const b = new THREE.SphereGeometry(0.5, 20, 8, 0, Math.PI * 2, 0, Math.PI * 0.55); b.scale(1, 0.55, 1); b.translate(0, 0.045, 0);
  const pos = Array.from(b.attributes.position.array), idx = Array.from(b.index.array);
  const strip = (x0, z0, len, w, segs, frill, a) => {
    const base = pos.length / 3, cx = Math.cos(a + Math.PI / 2), cz = Math.sin(a + Math.PI / 2);
    for (let i = 0; i <= segs; i++) {
      const y = -0.07 - i / segs * len, ww = w * (1 - i / segs * 0.6) * (1 + frill * Math.sin(i * 2.3)), fx = frill * Math.sin(i * 1.7) * 0.03;
      pos.push(x0 - cx * ww + fx, y, z0 - cz * ww, x0 + cx * ww + fx, y, z0 + cz * ww);
    }
    for (let i = 0; i < segs; i++) { const q = base + i * 2; idx.push(q, q + 1, q + 2, q + 1, q + 3, q + 2); }
  };
  for (let k = 0; k < 4; k++) { const a = k / 4 * Math.PI * 2 + 0.4; strip(Math.cos(a) * 0.06, Math.sin(a) * 0.06, 0.62, 0.05, 8, 0.6, a); }
  for (let k = 0; k < 16; k++) { const a = k / 16 * Math.PI * 2; strip(Math.cos(a) * 0.47, Math.sin(a) * 0.47, 0.9 + (k % 3) * 0.2, 0.007, 6, 0, a); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeBoundingSphere(); return g;
}

// ---------------------------------------------------------------- materials
function vcMat(o = {}) { const m = new THREE.MeshStandardNodeMaterial({ vertexColors: true, roughness: 0.85, metalness: 0, ...o }); return m; }
// caustics on what's on the bed, as on the bed itself
function withCaustics(m, k = 1) {
  const p = positionWorld, depthK = exp(max(U.uwTop.sub(p.y), 0).mul(-0.085));
  m.colorNode = attribute('color', 'vec3').mul(float(1).add(caustic(p.xz, U.t).mul(depthK).mul(sunK()).mul(1.4 * k)));
  return m;
}

export class Underwater {
  constructor(G) {
    this.G = G; this.on = false; this.built = false; this.cells = null; this.cx = 1e9; this.cz = 1e9;
    this.bub = []; this.amp = uniform(1); this.sunW = uniform(new THREE.Vector3(0, 1, 0)); this.lake = uniform(0);
  }
  // ---------------------------------------------------------------- built once
  build() {
    if (this.built) return; this.built = true;
    const G = this.G, g = this.group = new THREE.Group(); g.name = 'underwater'; g.visible = false; G.scene.add(g);
    // the veil: a ball round the camera, the water's colour, dark below and paler up towards the light. Drawn first,
    // and into the depth, so that nothing past it is drawn at all (the land far off, things with no haze of their own)
    {
      const m = new THREE.MeshBasicNodeMaterial({ side: THREE.BackSide, fog: false, depthWrite: true });
      const dy = normalize(positionWorld.sub(cameraPosition)).y;
      m.colorNode = vec3(U.uwCol).mul(mix(float(1), float(0.3), smoothstep(0, -0.75, dy))).mul(mix(float(1), float(1.12), smoothstep(0, 0.4, dy)));
      this.veil = new THREE.Mesh(new THREE.SphereGeometry(150, 24, 12), m); this.veil.renderOrder = -5; this.veil.frustumCulled = false; g.add(this.veil);
    }
    // the top of the water, from beneath: rippling with the same swell the sea's shader draws
    {
      const geo = new THREE.PlaneGeometry(2, 2, 56, 56); geo.rotateX(-Math.PI / 2);
      const P = geo.attributes.position, warp = u => Math.sign(u) * Math.pow(Math.abs(u), 1.7) * 170;
      for (let i = 0; i < P.count; i++) P.setXYZ(i, warp(P.getX(i)), 0, warp(P.getZ(i)));
      geo.computeBoundingSphere();
      const m = new THREE.MeshBasicNodeMaterial({ side: THREE.BackSide });
      const t = U.t, wxz = positionLocal.xz.add(modelPosition.xz), amp = float(0.52).add(U.rain.mul(0.55)).mul(this.amp);
      const ph1 = dot(wxz, vec2(0.085, 0.052)).add(t.mul(1.05)), ph2 = dot(wxz, vec2(-0.048, 0.105)).add(t.mul(1.35)), ph3 = dot(wxz, vec2(0.16, -0.11)).add(t.mul(1.75));
      m.positionNode = vec3(positionLocal.x, sin(ph1).mul(0.55).add(sin(ph2).mul(0.3)).add(sin(ph3).mul(0.15)).add(sin(ph1.mul(2)).mul(0.1)).mul(amp), positionLocal.z);
      const p = positionWorld.xz;
      const q1 = dot(p, vec2(0.085, 0.052)).add(t.mul(1.05)), q2 = dot(p, vec2(-0.048, 0.105)).add(t.mul(1.35)), q3 = dot(p, vec2(0.16, -0.11)).add(t.mul(1.75));
      const sdx = cos(q1).mul(0.085 * 0.55).add(cos(q2).mul(-0.048 * 0.3)).add(cos(q3).mul(0.16 * 0.15)).add(cos(q1.mul(2)).mul(0.017)).mul(amp).mul(2.4);
      const sdz = cos(q1).mul(0.052 * 0.55).add(cos(q2).mul(0.105 * 0.3)).add(cos(q3).mul(-0.11 * 0.15)).add(cos(q1.mul(2)).mul(0.0104)).mul(amp).mul(2.4);
      const n1 = texture(noiseTex, p.mul(1 / 9).add(vec2(t.mul(0.031), t.mul(0.017)))).rg.sub(0.5), n2 = texture(noiseTex, p.mul(1 / 3.1).add(vec2(t.mul(-0.05), t.mul(0.043)))).rg.sub(0.5);
      const rip = n1.mul(0.55).add(n2.mul(0.4)).mul(mix(float(1), float(0.35), this.lake));
      const n = normalize(vec3(sdx.negate().add(rip.x), 1, sdz.negate().add(rip.y)));
      const v = normalize(positionWorld.sub(cameraPosition)), cosI = dot(v, n);
      const win = smoothstep(0.6, 0.71, cosI);   // (Snell's window: the critical angle, 48.6 degrees off straight up)
      const sd = max(dot(v, this.sunW), 0);
      const sun = pow(sd, 120).mul(5).add(pow(sd, 10).mul(0.55)).mul(sunK());
      const sky = mix(vec3(U.horizon), vec3(U.zenith), smoothstep(0.72, 1, cosI)).mul(1.15).add(vec3(U.sunCol).mul(sun)).mul(day());
      const rim = smoothstep(0.55, 0.62, cosI).mul(float(1).sub(smoothstep(0.62, 0.7, cosI))).mul(0.35).mul(day());
      const glint = smoothstep(0.62, 0.95, n1.x.add(n2.y).add(0.5)).mul(0.12).mul(day());
      const mirror = vec3(U.uwCol).mul(0.55).add(vec3(0.4, 0.6, 0.62).mul(glint));
      m.colorNode = mix(mirror, sky, win).add(vec3(0.5, 0.7, 0.7).mul(rim));
      this.lid = new THREE.Mesh(geo, m); this.lid.frustumCulled = false; g.add(this.lid);
    }
    // the bed out past the streamed coast (open sea, 30 m down): sand, the caustics, the haze over it
    {
      const m = new THREE.MeshStandardNodeMaterial({ roughness: 1, metalness: 0 });
      const p = positionWorld, nn = texture(noiseTex, p.xz.mul(1 / 7)).r, ripple = sin(p.x.mul(1.7).add(p.z.mul(0.6)).add(nn.mul(6))).mul(0.05);
      m.colorNode = mix(vec3(0.36, 0.33, 0.25), vec3(0.5, 0.46, 0.34), nn).mul(float(1).add(ripple)).mul(float(1).add(caustic(p.xz, U.t).mul(sunK()).mul(0.5)));
      this.floor = new THREE.Mesh(new THREE.PlaneGeometry(600, 600).rotateX(-Math.PI / 2), m); this.floor.frustumCulled = false; g.add(this.floor);
    }
    // shafts of sunlight slanting down from the top
    {
      const geo = new THREE.PlaneGeometry(1, 1, 1, 6); geo.translate(0, -0.5, 0);
      const m = new THREE.MeshBasicNodeMaterial({ transparent: true, depthWrite: false, fog: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide });
      const u0 = uv(), id = hash(instanceIndex), d = length(positionWorld.sub(cameraPosition));
      const streak = sin(u0.x.mul(9).add(id.mul(20)).add(U.t.mul(0.35))).mul(0.5).add(0.5).mul(sin(u0.x.mul(23).sub(U.t.mul(0.6)).add(id.mul(7))).mul(0.3).add(0.7));
      const flick = sin(U.t.mul(0.7).add(id.mul(31))).mul(0.35).add(0.65);
      const a = pow(u0.y, 1.4).mul(smoothstep(0, 0.35, u0.x)).mul(smoothstep(1, 0.65, u0.x)).mul(streak).mul(flick)
        .mul(smoothstep(1.5, 6, d)).mul(float(1).sub(smoothstep(26, 48, d))).mul(sunK()).mul(mix(float(1), float(0.4), this.lake));
      m.colorNode = vec4(vec3(U.sunCol).mul(vec3(0.75, 1, 0.95)).mul(a).mul(0.16), float(1));
      this.shafts = new THREE.InstancedMesh(geo, m, SHAFTS); this.shafts.frustumCulled = false; this.shafts.renderOrder = 8;
      this.shaftAt = Array.from({ length: SHAFTS }, (_, i) => ({ x: (hash2(i, 3, 1) - 0.5) * 50, z: (hash2(i, 5, 2) - 0.5) * 50, w: 1.2 + hash2(i, 7, 3) * 3, l: 16 + hash2(i, 9, 4) * 18 }));
      g.add(this.shafts);
    }
    // motes drifting in the water round the camera (placed in the shader: nothing to update)
    {
      const m = new THREE.SpriteNodeMaterial({ transparent: true, depthWrite: false, fog: true });
      const box = vec3(26, 14, 26), i = instanceIndex;
      const h = vec3(hash(i), hash(i.add(331)), hash(i.add(719))), drift = vec3(sin(U.t.mul(0.11).add(h.x.mul(40))).mul(0.8), U.t.mul(-0.035), cos(U.t.mul(0.09).add(h.z.mul(40))).mul(0.8));
      const rel = fract(h.mul(box).add(drift).sub(cameraPosition).div(box)).mul(box).sub(box.mul(0.5));
      m.positionNode = cameraPosition.add(rel);
      m.scaleNode = vec2(hash(i.add(97)).mul(0.035).add(0.018));
      const r = length(uv().sub(0.5)).mul(2);
      m.colorNode = vec3(0.75, 0.85, 0.8).mul(day()).add(0.05);
      m.opacityNode = float(1).sub(smoothstep(0.3, 1, r)).mul(0.5).mul(smoothstep(0.6, 2.5, length(rel)));
      this.snow = new THREE.Sprite(m); this.snow.count = SNOW; this.snow.frustumCulled = false; g.add(this.snow);
    }
    // bubbles (swim.js blows them; they wobble up and burst at the top)
    {
      this.bPos = new THREE.InstancedBufferAttribute(new Float32Array(BUB * 4), 4); this.bPos.setUsage(THREE.DynamicDrawUsage);
      const m = new THREE.SpriteNodeMaterial({ transparent: true, depthWrite: false, fog: true });
      const B = instancedDynamicBufferAttribute(this.bPos, 'vec4');
      m.positionNode = B.xyz; m.scaleNode = vec2(B.w);
      const r = length(uv().sub(0.5)).mul(2), ring = smoothstep(0.55, 0.85, r).mul(float(1).sub(smoothstep(0.85, 1, r))), hi = float(1).sub(smoothstep(0, 0.3, length(uv().sub(vec2(0.36, 0.64))).mul(2)));
      m.colorNode = vec3(0.85, 0.95, 1).mul(day().mul(0.8).add(0.2));
      m.opacityNode = ring.mul(0.7).add(hi.mul(0.8)).add(float(1).sub(r).max(0).mul(0.08));
      this.bubbles3d = new THREE.Sprite(m); this.bubbles3d.count = 0; this.bubbles3d.frustumCulled = false; this.bubbles3d.renderOrder = 7; g.add(this.bubbles3d);
    }
    // the bed: kelp, sea grass, rocks, starfish
    {
      // (three.js has already put the instance in place by the time positionNode runs: the sway is worked out from the
      // strap's own height up it, its raw position, and added in the world)
      const sway = (k, f) => { const ph = hash(instanceIndex).mul(6.283), y = attribute('position', 'vec3').y, w = pow(y.max(0), 1.5);
        const sx = sin(U.t.mul(0.8 * f).add(ph).add(y.mul(1.9))).mul(k).add(sin(U.t.mul(1.7 * f).add(ph.mul(2.1)).add(y.mul(3.3))).mul(k * 0.3));
        const sz = cos(U.t.mul(0.6 * f).add(ph.mul(1.3)).add(y.mul(1.4))).mul(k * 0.6);
        return positionLocal.add(vec3(sx.mul(w), 0, sz.mul(w))); };
      const km = withCaustics(vcMat({ side: THREE.DoubleSide, roughness: 0.7 })); km.positionNode = sway(0.32, 1);
      km.maskNode = length(positionWorld.sub(cameraPosition)).greaterThan(1.3);   // (not across the lens)
      km.emissiveNode = attribute('color', 'vec3').mul(sunK()).mul(exp(max(U.uwTop.sub(positionWorld.y), 0).mul(-0.06))).mul(0.3);   // (the light through the fronds)
      this.kelp = new THREE.InstancedMesh(kelpGeometry(), km, MAXK); this.kelp.count = 0; this.kelp.frustumCulled = false;
      const gm = withCaustics(vcMat({ side: THREE.DoubleSide, roughness: 0.75 })); gm.positionNode = sway(0.18, 1.6);
      gm.emissiveNode = attribute('color', 'vec3').mul(sunK()).mul(exp(max(U.uwTop.sub(positionWorld.y), 0).mul(-0.06))).mul(0.25);
      this.grass = new THREE.InstancedMesh(grassGeometry(), gm, MAXG); this.grass.count = 0; this.grass.frustumCulled = false;
      this.rocks = new THREE.InstancedMesh(rockGeometry(), withCaustics(vcMat({ roughness: 0.95, flatShading: true }), 0.8), MAXR); this.rocks.count = 0; this.rocks.frustumCulled = false;
      const sm = new THREE.MeshStandardNodeMaterial({ roughness: 0.8, metalness: 0 });
      const sc = vec3(0.86, 0.32, 0.12).mul(mix(float(0.75), float(1.15), hash(instanceIndex)));
      sm.colorNode = sc.mul(float(1).add(caustic(positionWorld.xz, U.t).mul(exp(max(U.uwTop.sub(positionWorld.y), 0).mul(-0.085))).mul(sunK()).mul(1.2)));
      this.stars = new THREE.InstancedMesh(starGeometry(), sm, MAXS); this.stars.count = 0; this.stars.frustumCulled = false;
      g.add(this.kelp, this.grass, this.rocks, this.stars);
    }
    // fish: the tail beating along the body (faster for the quick ones), each out of step with the next
    {
      // each kind one mesh drawn once per fish (Mesh.count) from its own data: where (x y z, length) and which way
      // (heading, pitch, the tail's phase), turned and its tail beaten along the body in the shader
      const swimmers = (geo, n, freq, amp) => {
        const pa = new THREE.InstancedBufferAttribute(new Float32Array(n * 4), 4), ra = new THREE.InstancedBufferAttribute(new Float32Array(n * 4), 4);
        pa.setUsage(THREE.DynamicDrawUsage); ra.setUsage(THREE.DynamicDrawUsage);
        const P = instancedDynamicBufferAttribute(pa, 'vec4'), R = instancedDynamicBufferAttribute(ra, 'vec4');
        const m = vcMat({ roughness: 0.28, metalness: 0.35 }), raw = positionLocal, along = float(0.5).sub(raw.z).clamp(0, 1.3);
        const wig = sin(R.z.sub(along.mul(3.4))).mul(along.mul(along)).mul(amp);   // (R.z: the tail's phase, run on by place())
        const rot = v => { const cp = cos(R.y), sp = sin(R.y), y1 = v.y.mul(cp).add(v.z.mul(sp)), z1 = v.z.mul(cp).sub(v.y.mul(sp)), cy = cos(R.x), sy = sin(R.x); return vec3(v.x.mul(cy).add(z1.mul(sy)), y1, z1.mul(cy).sub(v.x.mul(sy))); };
        m.positionNode = rot(vec3(raw.x.add(wig), raw.y, raw.z).mul(P.w)).add(P.xyz);
        m.normalNode = transformNormalToView(rot(normalLocal));
        const mesh = new THREE.Mesh(geo, m); mesh.count = 0; mesh.frustumCulled = false; mesh.userData.pa = pa; mesh.userData.ra = ra; mesh.userData.freq = freq; return mesh;
      };
      this.mackerel = swimmers(fishGeometry('mackerel'), SCHOOLS * PER, 13, 0.13);
      this.bait = swimmers(fishGeometry('sprat'), BAIT, 19, 0.14);
      this.bass = swimmers(fishGeometry('bass'), BASS, 6, 0.11);
      this.wrasse = swimmers(fishGeometry('wrasse'), WRASSE, 5, 0.1);
      g.add(this.mackerel, this.bait, this.bass, this.wrasse);
      // moon jellyfish: a clear bell that pulses, four pink rings showing through it, its frilled arms and the fine
      // fringe of tentacles round its rim trailing and swaying below it
      const bell = jellyGeometry();
      const jm = new THREE.MeshBasicNodeMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide });
      this.jPos = new THREE.InstancedBufferAttribute(new Float32Array(JELLY * 4), 4); this.jPos.setUsage(THREE.DynamicDrawUsage);
      const JP = instancedDynamicBufferAttribute(this.jPos, 'vec4');
      const pl = attribute('position', 'vec3'), isT = step(pl.y, -0.06), ph = hash(instanceIndex).mul(6.283), pulse = sin(U.t.mul(2.1).add(ph));
      const hang = pl.y.negate().max(0), lag = sin(U.t.mul(2.1).add(ph).sub(hang.mul(2.6)));   // (the tentacles following the bell's beat down their length)
      const sway = vec3(sin(U.t.mul(1.1).add(ph).add(hang.mul(3.1))).mul(0.07), lag.mul(0.05), cos(U.t.mul(0.9).add(ph.mul(1.7)).add(hang.mul(2.7))).mul(0.07)).mul(hang);
      jm.positionNode = vec3(pl.x.mul(float(1).add(pulse.mul(0.12).mul(float(1).sub(isT.mul(0.6))))), pl.y.mul(float(1).sub(pulse.mul(0.14).mul(float(1).sub(isT)))), pl.z.mul(float(1).add(pulse.mul(0.12).mul(float(1).sub(isT.mul(0.6)))))).add(sway.mul(isT)).mul(JP.w).add(JP.xyz);
      const rr = length(pl.xz).mul(2);
      const rings = smoothstep(0.14, 0.05, abs(length(vec2(abs(pl.x).sub(0.12), abs(pl.z).sub(0.12))).sub(0.07))).mul(float(1).sub(isT));
      const vn = abs(dot(normalize(positionWorld.sub(cameraPosition)), vec3(0, 1, 0)));
      const rim = smoothstep(0.75, 0.98, rr).mul(float(1).sub(isT));
      jm.colorNode = mix(mix(vec3(0.72, 0.84, 0.95), vec3(0.95, 0.55, 0.8), rings), vec3(0.85, 0.9, 1), isT).add(rim.mul(0.25)).mul(day().mul(0.75).add(0.25));
      jm.opacityNode = mix(float(0.12).add(rings.mul(0.45)).add(float(1).sub(vn).mul(0.2)).add(rim.mul(0.3)), float(0.3).mul(float(1).sub(smoothstep(0.6, 1.25, hang))), isT);
      this.jelly = new THREE.Mesh(bell, jm); this.jelly.frustumCulled = false; this.jelly.count = 0; this.jelly.renderOrder = 6; g.add(this.jelly);
    }
    for (const o of g.children) { o.castShadow = false; o.receiveShadow = false; }
    // the swimmers of the shoals and the rest: where each is and where it's going
    this.fish = [];
    for (let s = 0; s < SCHOOLS; s++) for (let i = 0; i < PER; i++) this.fish.push({ kind: 'mackerel', s, i, p: new THREE.Vector3(), v: new THREE.Vector3(), o: new THREE.Vector3((hash2(s, i, 1) - .5) * 3.2, (hash2(s, i, 2) - .5) * 1.4, (hash2(s, i, 3) - .5) * 4.2), size: 0.34 + hash2(s, i, 4) * 0.12, ok: false });
    // (the bait ball: packed tight in a ball a couple of metres across, turning as one)
    for (let i = 0; i < BAIT; i++) { const u = hash2(i, 41, 1) * 6.283, w = hash2(i, 43, 2) * 2 - 1, r = Math.cbrt(hash2(i, 47, 3)) * 1.1, q = Math.sqrt(1 - w * w); this.fish.push({ kind: 'bait', s: SCHOOLS, i, p: new THREE.Vector3(), v: new THREE.Vector3(), o: new THREE.Vector3(Math.cos(u) * q * r, w * r * 0.7, Math.sin(u) * q * r), size: 0.13 + hash2(i, 53, 4) * 0.05, ok: false }); }
    for (let i = 0; i < BASS; i++) this.fish.push({ kind: 'bass', i, p: new THREE.Vector3(), v: new THREE.Vector3(), tgt: new THREE.Vector3(), size: 0.5 + hash2(i, 9, 5) * 0.25, ok: false, t: 0 });
    for (let i = 0; i < WRASSE; i++) this.fish.push({ kind: 'wrasse', i, p: new THREE.Vector3(), v: new THREE.Vector3(), tgt: new THREE.Vector3(), size: 0.28 + hash2(i, 11, 6) * 0.12, ok: false, t: 0 });
    this.jellies = Array.from({ length: JELLY }, (_, i) => ({ p: new THREE.Vector3(), ok: false, s: 0.22 + hash2(i, 13, 7) * 0.25, ph: hash2(i, 17, 8) * 6.28 }));
    this.schools = Array.from({ length: SCHOOLS + 1 }, (_, s) => ({ c: new THREE.Vector3(), v: new THREE.Vector3(1, 0, 0), ok: false, ph: s * 2.1 + 0.4, bait: s === SCHOOLS }));
    // the screen: a vignette and tint
    const el = this.veilEl = document.createElement('div'); el.id = 'uwVeil'; el.hidden = true;
    el.style.cssText = 'position:fixed;inset:0;pointer-events:none;z-index:2;background:radial-gradient(ellipse at 50% 42%,rgba(20,90,100,0) 38%,rgba(6,40,52,.38) 78%,rgba(2,18,26,.72) 100%)';
    document.body.append(el);
  }
  // ---------------------------------------------------------------- swim.js: a few bubbles from (x, y, z)
  bubbles(x, y, z, n = 3, spread = 0.15) {
    if (!this.built) { if (!this.G.brothers?.me?.swimming) return; this.build(); }
    for (let k = 0; k < n && this.bub.length < BUB; k++) this.bub.push({ x: x + (Math.random() - .5) * spread, y: y + (Math.random() - .5) * spread, z: z + (Math.random() - .5) * spread, r: 0.02 + Math.random() * Math.random() * 0.07, ph: Math.random() * 6.28, vy: 0.5 + Math.random() * 0.5 });
  }
  // ---------------------------------------------------------------- per frame
  update(dt) {
    const G = this.G, cam = G.camera.position, me = G.brothers?.me;
    const lvl = G.interiors?.at?.(me) ? null : G.tiles.waterLevel?.(cam.x, cam.z) ?? null;
    let on = false, top = 0, depth = 20;
    if (lvl != null) { const gt = G.tiles.terrain(cam.x, cam.z); depth = gt != null ? lvl - gt : 20; top = surfaceAt(G, cam.x, cam.z, lvl, depth); on = cam.y < top - 0.04; }
    if (on && !this.built) this.build();
    if (on !== this.on) this.toggle(on);
    if (!this.built) return;
    if (this.bub.length) this.stepBubbles(dt, lvl);
    if (!on) return;
    const sea = G.island && Math.abs(lvl - G.island.seaY) < 0.02, k = Math.max(0, Math.min(1, (top - cam.y) / 30));
    U.uwTop.value = lvl; this.lake.value = sea ? 0 : 1;
    // the water's colour: a clear sea green in the shallows by day, darker and bluer deeper, near black at night
    const dl = (1 - (U.night.value || 0) * 0.9) * (0.45 + 0.55 * Math.max(0.2, Math.min(1, (U.sunDir.value.y + 0.1) * 2))) * (1 - (U.cover.value || 0) * 0.3);
    const c = sea ? [0.05 - 0.035 * k, 0.32 - 0.2 * k, 0.34 - 0.16 * k] : [0.1 - 0.05 * k, 0.2 - 0.1 * k, 0.1 - 0.05 * k];
    U.uwCol.value.setRGB(c[0] * dl, c[1] * dl, c[2] * dl);
    U.uwDen.value = sea ? 0.042 + (G.world?.cur?.rain || 0) * 0.02 : 0.085;
    // the swell's height over this depth (seaSwell.js), for the top seen from beneath
    this.amp.value = sea ? Math.abs(seaHeight(0, 0, Math.PI / 2 / 1.05, 0, depth) / seaHeight(0, 0, Math.PI / 2 / 1.05, 0, null)) || 1 : 0;
    // the sun as it's seen from under the water: bent towards straight up (Snell's law)
    const sd = U.sunDir.value, sh = Math.hypot(sd.x, sd.z), sinA = Math.min(1, sh) / 1.333, cosA = Math.sqrt(1 - sinA * sinA);
    this.sunW.value.set(sh > 1e-4 ? sd.x / sh * sinA : 0, cosA, sh > 1e-4 ? sd.z / sh * sinA : 0);
    // following the camera
    this.veil.position.copy(cam);
    this.lid.position.set(Math.round(cam.x / 4) * 4, lvl, Math.round(cam.z / 4) * 4);
    this.floor.visible = sea; this.floor.position.set(cam.x, lvl - 30, cam.z);
    this.placeShafts(cam, lvl);
    this.scatter(cam, lvl);
    this.swimFish(dt, cam, lvl);
  }
  toggle(on) {
    const G = this.G; this.on = on;
    U.uw.value = on ? 1 : 0;
    if (!this.built) return;
    this.group.visible = on; this.veilEl.hidden = !on;
    // the sky's clouds and the sea's top from above aren't seen from down here: not drawn
    if (G.sky) { if (on) { this._skyVis = G.sky.visible; G.sky.visible = false; } else if (this._skyVis != null) { G.sky.visible = this._skyVis; this._skyVis = null; } }
    const O = G.ocean?.mesh; if (O) { if (on) { this._oceanVis = O.visible; O.visible = false; } else if (this._oceanVis != null) { O.visible = this._oceanVis; this._oceanVis = null; } }
    if (!on) { this.cx = this.cz = 1e9; for (const f of this.fish) f.ok = false; for (const s of this.schools) s.ok = false; for (const j of this.jellies) j.ok = false; }
  }
  placeShafts(cam, lvl) {
    const sw = this.sunW.value, lean = Math.atan2(Math.hypot(sw.x, sw.z), sw.y), lx = sw.x, lz = sw.z;
    for (let i = 0; i < SHAFTS; i++) {
      const S = this.shaftAt[i], B = 50;
      const x = cam.x + ((((S.x - cam.x) % B) + B * 1.5) % B - B / 2), z = cam.z + ((((S.z - cam.z) % B) + B * 1.5) % B - B / 2);
      // facing the camera about the way it leans (towards the sun), hanging from the top
      _e.set(0, Math.atan2(cam.x - x, cam.z - z), 0, 'YXZ'); _q.setFromEuler(_e);
      if (Math.hypot(lx, lz) > 1e-4) { _q2.setFromAxisAngle(_v.set(lz, 0, -lx).normalize(), lean); _q.premultiply(_q2); }
      _m.compose(_p.set(x, lvl + 0.3, z), _q, _s.set(S.w, S.l, 1)); this.shafts.setMatrixAt(i, _m);
    }
    this.shafts.instanceMatrix.needsUpdate = true;
  }
  // the bed's contents in the cells round the camera (only when it's moved into another cell)
  scatter(cam, lvl) {
    const G = this.G, cx = Math.floor(cam.x / CELL), cz = Math.floor(cam.z / CELL);
    if (cx === this.cx && cz === this.cz) return;
    this.cx = cx; this.cz = cz;
    let nk = 0, nr = 0, ns = 0, ng = 0;
    const T = G.tiles, floorAt = (x, z) => { const g = T.terrain(x, z); return g ?? (Math.abs(lvl - (G.island?.seaY ?? 12)) < 0.02 ? lvl - 30 : null); };
    const lv = (x, z) => T.waterLevel(x, z);
    for (let dz = -REACH; dz <= REACH; dz++) for (let dx = -REACH; dx <= REACH; dx++) {
      const X = cx + dx, Z = cz + dz, ox = X * CELL, oz = Z * CELL;
      // a patchy spread: weed beds and rocky ground come and go over tens of metres
      const bedK = 0.5 + 0.5 * Math.sin(X * 0.37 + Z * 0.21) * Math.cos(X * 0.13 - Z * 0.29), rockK = 0.5 + 0.5 * Math.sin(X * 0.23 - Z * 0.31 + 1.7);
      const put = (n, fn) => { for (let k = 0; k < n; k++) { const x = ox + hash2(X, Z, 20 + k * 3) * CELL, z = oz + hash2(X, Z, 21 + k * 3) * CELL; const g = floorAt(x, z), w = lv(x, z); if (g == null || w == null) continue; const d = w - g; if (d < 1.4) continue; fn(x, g, z, d, hash2(X, Z, 22 + k * 3)); } };
      put(Math.round(rockK * rockK * 2.4), (x, g, z, d, r) => { if (nr >= MAXR) return; const s = 0.35 + r * r * 1.5; _e.set(r * 3, r * 9, r * 2); _q.setFromEuler(_e); _m.compose(_p.set(x, g - s * 0.35, z), _q, _s.set(s * (1 + r * .4), s * (0.55 + r * .3), s)); this.rocks.setMatrixAt(nr++, _m);
        if (ns < MAXS && r > 0.6) { _e.set(0, r * 20, 0); _q.setFromEuler(_e); const ss = 0.14 + r * 0.1; _m.compose(_p.set(x + s * 0.4, g + s * 0.25, z), _q, _s.set(ss, ss, ss)); this.stars.setMatrixAt(ns++, _m); } });
      put(Math.round(bedK * bedK * 4.2), (x, g, z, d, r) => { if (nk >= MAXK || d > 24) return; const h = Math.min(d - 0.6, 1.4 + r * 3.2) * (0.7 + 0.3 * bedK); _e.set(0, r * 40, 0); _q.setFromEuler(_e); const w = 1 + r * 0.6; _m.compose(_p.set(x, g - 0.05, z), _q, _s.set(w, h, w)); this.kelp.setMatrixAt(nk++, _m); });
      put(Math.round((1 - rockK) * (1 - bedK) * 3.5), (x, g, z, d, r) => { if (ng >= MAXG || d > 9) return; _e.set(0, r * 30, 0); _q.setFromEuler(_e); const s = 0.7 + r * 0.7; _m.compose(_p.set(x, g - 0.02, z), _q, _s.set(s, s * (0.8 + r * 0.6), s)); this.grass.setMatrixAt(ng++, _m); });
      if (hash2(X, Z, 90) > 0.985 && ns < MAXS) { const x = ox + 3, z = oz + 4, g = floorAt(x, z), w = lv(x, z); if (g != null && w != null && w - g > 1.4) { _q.identity(); _m.compose(_p.set(x, g + 0.02, z), _q, _s.set(0.18, 0.18, 0.18)); this.stars.setMatrixAt(ns++, _m); } }
    }
    for (const [mesh, n] of [[this.rocks, nr], [this.kelp, nk], [this.grass, ng], [this.stars, ns]]) { mesh.count = n; mesh.instanceMatrix.needsUpdate = true; }
  }
  // where a fish may swim at (x, z): between the bed and the top, or null out of the water
  band(x, z, lvl) {
    const T = this.G.tiles, w = T.waterLevel(x, z); if (w == null) return null;
    const g = T.terrain(x, z) ?? w - 30; if (w - g < 2.2) return null;
    return [g + 0.6, w - 0.9];
  }
  swimFish(dt, cam, lvl) {
    const G = this.G, me = G.brothers.me, t = G.time, dd = Math.min(dt, 0.1); this._dt = dd;
    const px = me.x, py = me.y + 0.6, pz = me.z;
    // the shoals: each a centre wandering through the water about him, its fish keeping station round it. They're
    // curious: they come round to have a look at him, keeping a few metres off, and move off from him coming at them
    this.schools.forEach((S, si) => {
      if (!S.ok || S.c.distanceTo(cam) > 42) {
        S.ok = false;
        for (let tries = 0; tries < 8; tries++) {
          const a = hash2(si, Math.floor(t), tries) * 6.283, r = 9 + hash2(si, tries, Math.floor(t)) * 14, x = cam.x + Math.cos(a) * r, z = cam.z + Math.sin(a) * r, b = this.band(x, z, lvl);
          if (b) { S.c.set(x, Math.max(b[0] + 0.8, Math.min(b[1] - 0.6, py)), z); S.ok = true; S.v.set(Math.cos(a + 1.6), 0, Math.sin(a + 1.6)); break; }
        }
        if (!S.ok) return;
        for (const f of this.fish) if (f.s === si) { f.p.copy(S.c).add(f.o); f.v.copy(S.v); f.ok = true; }
      }
      // wander: a slow turn this way and that, drawn back round him when they've strayed, kept away from the bed,
      // the top and land
      const turn = Math.sin(t * 0.21 + S.ph) * 0.5 + Math.sin(t * 0.07 + S.ph * 3) * 0.4;
      let h = Math.atan2(S.v.z, S.v.x) + turn * dd * (S.bait ? 1.8 : 1);
      const tx = px - S.c.x, tz = pz - S.c.z, td = Math.hypot(tx, tz), keep = S.bait ? 5 : 7.5;
      if (td > keep) { let d = Math.atan2(tz, tx) - h; d = Math.atan2(Math.sin(d), Math.cos(d)); h += d * Math.min(1, dd * 0.12 * (td - keep)); }
      const sp = (S.bait ? 1.15 : 1.5) + Math.sin(t * 0.3 + S.ph) * 0.4;
      S.v.set(Math.cos(h) * sp, Math.sin(t * 0.17 + S.ph) * 0.25 + Math.max(-0.35, Math.min(0.35, (py - S.c.y) * 0.08)), Math.sin(h) * sp);
      const ahead = this.band(S.c.x + S.v.x * 3, S.c.z + S.v.z * 3, lvl);
      if (!ahead) S.v.set(-S.v.x, S.v.y, -S.v.z);   // (turning back from the shallows)
      const b = this.band(S.c.x, S.c.z, lvl);
      if (b) { if (S.c.y < b[0] + 0.8) S.v.y = Math.abs(S.v.y) + 0.3; if (S.c.y > b[1] - 0.6) S.v.y = -Math.abs(S.v.y) - 0.3; }
      S.c.addScaledVector(S.v, dd);
      // a swimmer coming at the shoal: it moves off
      const pdx = S.c.x - px, pdz = S.c.z - pz, pd = Math.hypot(pdx, pdz);
      if (pd < 3.8) { S.c.x += pdx / (pd || 1) * (3.8 - pd) * dd * 1.5; S.c.z += pdz / (pd || 1) * (3.8 - pd) * dd * 1.5; }
    });
    let nm = 0, nb = 0, nw = 0, ns = 0;
    for (const f of this.fish) {
      if (f.kind === 'mackerel' || f.kind === 'bait') {
        const S = this.schools[f.s]; if (!S.ok) continue;
        // its place in the shoal, turned the way the shoal swims, breathing in and out
        const h = Math.atan2(S.v.z, S.v.x), c = Math.cos(h), s = Math.sin(h), br = 1 + Math.sin(t * 0.5 + f.i) * 0.15;
        _v.set(S.c.x + (f.o.z * c - f.o.x * s) * br, S.c.y + f.o.y * br, S.c.z + (f.o.z * s + f.o.x * c) * br);
        const want = _p.subVectors(_v, f.p).multiplyScalar(1.6).add(S.v);
        const ex = f.p.x - px, ey = f.p.y - py, ez = f.p.z - pz, ed = Math.hypot(ex, ey, ez);
        if (ed < 2.4) want.addScaledVector(_s.set(ex, ey, ez).normalize(), (2.4 - ed) * 5);   // (darting away from him)
        f.v.lerp(want, Math.min(1, dd * (S.bait ? 3.4 : 2.6))); if (f.v.length() > 5) f.v.setLength(5);
        f.p.addScaledVector(f.v, dd);
        if (S.bait) this.place(this.bait, ns++, f); else this.place(this.mackerel, nm++, f);
      } else {
        // the bass cruise slowly about; the wrasse hang about the bed, picking at the weed
        if (!f.ok || f.p.distanceTo(cam) > 50 || (f.t -= dd) <= 0) {
          const near = !f.ok || f.p.distanceTo(cam) > 50;
          for (let tries = 0; tries < 6; tries++) {
            const a = Math.random() * 6.283, r = near ? 8 + Math.random() * 22 : 3 + Math.random() * 8, base = near ? cam : f.p, x = base.x + Math.cos(a) * r, z = base.z + Math.sin(a) * r, b = this.band(x, z, lvl);
            if (!b) continue;
            const y = f.kind === 'wrasse' ? b[0] + 0.2 + Math.random() * 1.2 : b[0] + (b[1] - b[0]) * (0.25 + Math.random() * 0.5);
            if (near) { f.p.set(x, y, z); f.v.set(0, 0, 0); f.ok = true; }
            f.tgt.set(x, y, z); f.t = 3 + Math.random() * 5; break;
          }
          if (!f.ok) continue;
        }
        const sp = f.kind === 'bass' ? 0.9 : 0.5;
        const want = _p.subVectors(f.tgt, f.p); const dl = want.length(); want.multiplyScalar(dl > 0.01 ? Math.min(sp, dl) / dl : 0);
        const ex = f.p.x - px, ey = f.p.y - py, ez = f.p.z - pz, ed = Math.hypot(ex, ey, ez);
        if (ed < 2.6) want.addScaledVector(_s.set(ex, ey, ez).normalize(), (2.6 - ed) * 2.5);
        f.v.lerp(want, Math.min(1, dd * 1.4)); f.p.addScaledVector(f.v, dd);
        this.place(f.kind === 'bass' ? this.bass : this.wrasse, f.kind === 'bass' ? nb++ : nw++, f);
      }
    }
    this.mackerel.count = nm; this.bait.count = ns; this.bass.count = nb; this.wrasse.count = nw;
    for (const m of [this.mackerel, this.bait, this.bass, this.wrasse]) { m.userData.pa.needsUpdate = true; m.userData.ra.needsUpdate = true; }
    // jellyfish drifting, pulsing slowly upwards and sinking back
    let nj = 0;
    for (let i = 0; i < JELLY; i++) {
      const J = this.jellies[i];
      if (!J.ok || J.p.distanceTo(cam) > 45) {
        J.ok = false;
        for (let tries = 0; tries < 6; tries++) { const a = Math.random() * 6.283, r = 6 + Math.random() * 26, x = cam.x + Math.cos(a) * r, z = cam.z + Math.sin(a) * r, b = this.band(x, z, lvl); if (b) { J.p.set(x, b[0] + (b[1] - b[0]) * Math.random(), z); J.ok = true; break; } }
        if (!J.ok) continue;
      }
      J.p.y += Math.sin(t * 0.5 + J.ph) * 0.12 * dd; J.p.x += Math.sin(t * 0.07 + J.ph) * 0.1 * dd; J.p.z += Math.cos(t * 0.06 + J.ph) * 0.1 * dd;
      const o = nj++ * 4, A = this.jPos.array; A[o] = J.p.x; A[o + 1] = J.p.y; A[o + 2] = J.p.z; A[o + 3] = J.s;
    }
    this.jelly.count = nj; this.jPos.needsUpdate = true;
  }
  // a fish's data for its mesh: where, how long, which way (eased round, so it turns rather than snaps), its tail
  place(mesh, i, f) {
    const v = f.v, sp = v.length();
    if (sp > 0.05) {
      const yaw = Math.atan2(v.x, v.z), pitch = Math.asin(Math.max(-0.7, Math.min(0.7, v.y / sp)));
      let d = yaw - (f.yaw ?? yaw); d = Math.atan2(Math.sin(d), Math.cos(d)); f.yaw = (f.yaw ?? yaw) + d * 0.25; f.pitch = (f.pitch ?? 0) + (pitch - (f.pitch ?? 0)) * 0.2;
    }
    const P = mesh.userData.pa.array, R = mesh.userData.ra.array, o = i * 4;
    P[o] = f.p.x; P[o + 1] = f.p.y; P[o + 2] = f.p.z; P[o + 3] = f.size;
    f.tail = ((f.tail ?? Math.random() * 6.283) + this._dt * mesh.userData.freq * (0.6 + Math.min(1.3, sp / 2.2))) % 6283.185;   // (beating faster the faster it swims)
    R[o] = f.yaw || 0; R[o + 1] = f.pitch || 0; R[o + 2] = f.tail; R[o + 3] = 0;
  }
  stepBubbles(dt, lvl) {
    const t = this.G.time, A = this.bPos.array, top = lvl ?? -1e9;
    let n = 0;
    for (let i = this.bub.length - 1; i >= 0; i--) {
      const b = this.bub[i]; b.vy = Math.min(1.4, b.vy + dt * 0.6); b.y += b.vy * dt; b.x += Math.sin(t * 7 + b.ph) * 0.12 * dt; b.z += Math.cos(t * 6 + b.ph) * 0.12 * dt;
      if (b.y > top - 0.05 || n >= BUB) { this.bub.splice(i, 1); continue; }
      const o = n * 4; A[o] = b.x; A[o + 1] = b.y; A[o + 2] = b.z; A[o + 3] = b.r * (1 + Math.sin(t * 13 + b.ph) * 0.08); n++;
    }
    this.bubbles3d.count = n; this.bPos.needsUpdate = true; if (this.bPos.updateRanges) { this.bPos.clearUpdateRanges?.(); this.bPos.addUpdateRange?.(0, n * 4); }
  }
}
