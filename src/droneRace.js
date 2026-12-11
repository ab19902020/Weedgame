// Drone races (the phone's Kestrel Fly app, or the developer menu): your Kestrel against four AI drones round a
// course of gates in the sky, through the streets of a real town.
//   courses   built on the road network (raceTrack.js buildRace: the game's router between waypoints), so the gates
//             run down real streets between the buildings: street gates 5-6 m up between the houses, every few a
//             rooftop climb (over the tallest roof nearby), big high rings, tunnels of three rings in a row, and
//             gates at the corners so the line stays over the road. Circuits round a town centre (laps) and sprints
//             from a town out to the next (point to point).
//   gates     neon frames: rings and square gates with chasing LED strips and a holographic film; the next is bright
//             cyan with its number over it, the one after magenta, the rest faint; the finish chequered. Clip the
//             frame and you bounce off it and lose your speed.
//   AI        each bot flies a smooth line through the gate centres (a Catmull-Rom spline), as fast as the turns
//             allow (a speed profile from the curvature, braking and accelerating limits), pitched into the
//             acceleration and banked into the turns, each a little different in pace; its own colour and lights.
//   race      a countdown with the drones on their pads in the road, take-off at GO, place by gates and distance,
//             a marker on the next gate (an arrow at the edge when it's off screen), splits, results and a prize.
// v0.96, the big upgrade:
//   courses   laid out in sections like a real drone-racing track (street gates, slaloms side to side across the
//             road, tunnels, roof climbs, dives, high rings) and a Skyline course over the roofs in every town; every
//             gap between gates checked against the buildings and lifted clear, so the way is always flyable
//   you       a RACE tune for the Kestrel while racing (drone.js: quicker, steeper, sharper than SPORT), a trail of
//             chevrons along the racing line through the next two gates, a flash through each gate, your split
//             against your best, MISSED GATE when you've gone past one, speed in mph
//   AI        four pilots on tiers (Ace, Pro, Pilot, Rookie, shuffled on the pads) that really fly: steering for the
//             line ahead in their own lanes, kept apart from each other and you, braking and accelerating within
//             their limits, a little catch-up or lift against you, now and then a clip that costs them
//   screen    the standings down the left with the gaps, the overtakes as they happen, a course radar
import * as THREE from 'three/webgpu';
import { float, vec3, uv, fract, smoothstep, abs, mix, length, step } from 'three/tsl';
import { U } from './env.js';
import { buildRace } from './raceTrack.js';
import { buildDroneModel } from './droneModel.js';

const TAU = Math.PI * 2;
const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
const fmt = s => { if (!isFinite(s)) return '--:--.-'; const m = Math.floor(s / 60), r = s - m * 60; return `${m}:${r < 10 ? '0' : ''}${r.toFixed(1)}`; };
const slug = s => String(s).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
const BOTS = [['Hex', 0xd9262e, 0xffffff], ['Vortex', 0x1f6fe0, 0xffd23a], ['Kite', 0xf2c22a, 0x15161a], ['Nova', 0x22b05a, 0xffffff]];

// ------------------------------------------------------------------ gate materials (shared)
let MATS = null;
function mats() {
  if (MATS) return MATS;
  const led = (col, strength, chase) => {
    const m = new THREE.MeshBasicNodeMaterial({ fog: false });
    const u = uv().x, t = U.t, run = chase ? fract(u.mul(24).sub(t.mul(1.6))) : float(0.5);
    const pulse = chase ? smoothstep(0.0, 0.25, run).mul(float(1).sub(smoothstep(0.45, 0.7, run))).mul(0.7).add(0.45) : float(1);
    m.colorNode = vec3(...col).mul(pulse).mul(strength);
    return m;
  };
  const film = (col, strength) => {
    const m = new THREE.MeshBasicNodeMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, fog: false });
    const p = uv().sub(0.5), r = length(p).mul(2), t = U.t;
    const rings = smoothstep(0.75, 1.0, fract(r.mul(3).add(t.mul(0.9)))).mul(0.6);   // (rings rushing outward: through here)
    const edge = smoothstep(0.7, 1.0, r);
    m.colorNode = vec3(...col).mul(strength);
    m.opacityNode = rings.mul(float(1).sub(r).max(0).mul(0.6).add(0.4)).add(edge.mul(0.35)).mul(0.32).mul(step(r, 1.0));
    return m;
  };
  const chq = () => {
    const m = new THREE.MeshBasicNodeMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, fog: false });
    const q = uv(), sq = abs(step(0.5, fract(q.x.mul(6))).sub(step(0.5, fract(q.y.mul(5)))));
    m.colorNode = mix(vec3(0.03), vec3(1.2), sq); m.opacityNode = float(0.5);
    return m;
  };
  return (MATS = {
    frame: new THREE.MeshStandardMaterial({ color: 0x1a1d22, roughness: 0.45, metalness: 0.6 }),
    next: led([0.25, 1.0, 1.25], 4.6, true), after: led([1.0, 0.25, 0.9], 2.4, true), far: led([0.55, 0.75, 1.0], 1.0, false), done: led([0.3, 0.32, 0.36], 0.4, false),
    finish: led([1.3, 1.1, 0.5], 4.2, true),
    halo: (() => { const m = new THREE.MeshBasicNodeMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false }); m.colorNode = vec3(0.2, 0.75, 1.0).mul(fract(U.t.mul(0.8)).mul(-0.5).add(1)); m.opacityNode = float(0.22); return m; })(),
    filmNext: film([0.4, 1.2, 1.5], 1.4), filmAfter: film([1.0, 0.4, 1.0], 0.8), chq: chq(),
  });
}
// the gate's number, a sprite over it
const NUMS = new Map();
function numTex(n) {
  if (NUMS.has(n)) return NUMS.get(n);
  const c = document.createElement('canvas'); c.width = 128; c.height = 128; const g = c.getContext('2d');
  g.font = 'italic 900 84px GCSans,system-ui, Arial Black, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
  g.lineWidth = 10; g.strokeStyle = 'rgba(0,20,30,0.9)'; g.strokeText(String(n), 64, 68); g.fillStyle = '#ffffff'; g.fillText(String(n), 64, 68);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; NUMS.set(n, t); return t;
}

// ------------------------------------------------------------------ one gate
class Gate {
  constructor(scene, kind, c, n, R) {
    const M = mats(); this.kind = kind; this.c = c.clone(); this.n = n.clone().normalize(); this.R = R;
    const g = this.group = new THREE.Group(); g.position.copy(c);
    g.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), this.n);
    this.leds = [];
    if (kind === 'square' || kind === 'finish' || kind === 'start') {
      const w = R * 2, h = R * 1.6, t = 0.28; this.w = w; this.h = h;
      for (const [x, y, sw, sh] of [[0, h / 2, w + t, t], [0, -h / 2, w + t, t], [-w / 2, 0, t, h], [w / 2, 0, t, h]]) {
        const bar = new THREE.Mesh(new THREE.BoxGeometry(sw, sh, 0.3), M.frame); bar.position.set(x, y, 0); g.add(bar);
        for (const z of [-0.18, 0.18]) { const l = new THREE.Mesh(new THREE.BoxGeometry(sw < sh ? 0.16 : sw * 0.96, sh < sw ? 0.16 : sh * 0.96, 0.06), M.far); l.position.set(x, y, z); g.add(l); this.leds.push(l); }
      }
      this.film = new THREE.Mesh(new THREE.PlaneGeometry(w - t, h - t), kind === 'square' ? M.filmNext : M.chq); g.add(this.film);
    } else {
      g.add(new THREE.Mesh(new THREE.TorusGeometry(R, 0.26, 12, 56), M.frame));
      for (const z of [-0.24, 0.24]) { const l = new THREE.Mesh(new THREE.TorusGeometry(R, 0.1, 8, 64), M.far); l.position.z = z; g.add(l); this.leds.push(l); }
      this.halo = new THREE.Mesh(new THREE.TorusGeometry(R, 0.75, 8, 48), M.halo); this.halo.renderOrder = 4; g.add(this.halo);
      this.film = new THREE.Mesh(new THREE.CircleGeometry(R - 0.18, 40), M.filmNext); g.add(this.film);
    }
    this.num = new THREE.Sprite(new THREE.SpriteMaterial({ map: numTex(1), transparent: true, depthWrite: false, fog: false }));
    this.num.position.set(0, (this.h ? this.h / 2 : R) + 1.3, 0); this.num.scale.setScalar(1.8); g.add(this.num);
    scene.add(g);
  }
  // how it's drawn: 'next' | 'after' | 'far' | 'done'; its number in the race
  look(state, num, finish) {
    const M = mats(), m = finish && state !== 'done' ? M.finish : M[state];
    for (const l of this.leds) l.material = m;
    this.film.visible = state === 'next' || state === 'after' || (finish && state !== 'done');
    if (this.halo) this.halo.visible = state === 'next';
    if (this.film.visible && this.kind !== 'finish' && this.kind !== 'start') this.film.material = finish ? M.chq : state === 'next' ? M.filmNext : M.filmAfter;
    this.num.visible = state === 'next' || state === 'after';
    if (this.num.visible && this._n !== num) { this.num.material.map = numTex(num); this.num.material.needsUpdate = true; this._n = num; }
    this.num.material.opacity = state === 'next' ? 1 : 0.6;
  }
  // p in the gate's frame: [right, up, through]
  local(p, out) {
    const q = this.group.quaternion, d = out.copy(p).sub(this.c).applyQuaternion(this._qi ||= q.clone().invert());
    return d;
  }
  inside(l) { return this.w ? Math.abs(l.x) < this.w / 2 - 0.15 && Math.abs(l.y) < this.h / 2 - 0.15 : Math.hypot(l.x, l.y) < this.R - 0.2; }
  onFrame(l, r) { if (Math.abs(l.z) > 0.25 + r) return false; if (this.w) { const ox = Math.abs(l.x) - this.w / 2, oy = Math.abs(l.y) - this.h / 2; return (Math.abs(ox) < 0.2 + r && Math.abs(l.y) < this.h / 2 + 0.2) || (Math.abs(oy) < 0.2 + r && Math.abs(l.x) < this.w / 2 + 0.2); } return Math.abs(Math.hypot(l.x, l.y) - this.R) < 0.2 + r; }
  dispose(scene) { scene.remove(this.group); this.group.traverse(o => o.geometry?.dispose()); this.num.material.dispose(); }
}

// ------------------------------------------------------------------ (v0.96) the guide trail, the pass flash
// a chevron lying along the way, pointing +x (the trail of them from you through the next two gates)
function chevronGeo() {
  const s = new THREE.Shape(); s.moveTo(0.55, 0); s.lineTo(-0.15, 0.5); s.lineTo(-0.45, 0.5); s.lineTo(0.22, 0); s.lineTo(-0.45, -0.5); s.lineTo(-0.15, -0.5); s.closePath();
  const g = new THREE.ShapeGeometry(s); g.rotateX(-Math.PI / 2); return g;
}
// a seeded random for laying a course out the same way every time it's raced
function seeded(str) { let h = 2166136261; for (const ch of String(str)) h = Math.imul(h ^ ch.charCodeAt(0), 16777619); return () => ((h = Math.imul(h ^ (h >>> 15), 2246822507) ^ Math.imul(h ^ (h >>> 13), 3266489909)) >>> 0) / 4294967296; }
// the AI pilots: pace on the line's speed, how hard they accelerate, how often they clip something
const PILOTS = [
  { tier: 'Ace', pace: 1.0, amax: 27, slip: 0.006 },
  { tier: 'Pro', pace: 0.965, amax: 25, slip: 0.01 },
  { tier: 'Pilot', pace: 0.94, amax: 23, slip: 0.016 },
  { tier: 'Rookie', pace: 0.9, amax: 20, slip: 0.024 },
];
const hex = n => '#' + (n >>> 0).toString(16).padStart(6, '0');

// ------------------------------------------------------------------ the races
export class DroneRaces {
  constructor(G) {
    this.G = G; this.race = null; this.list = null;
    const el = this.el = document.createElement('div'); el.id = 'droneRace'; el.hidden = true;
    el.innerHTML = `<div class="drBar"><div class="seg drPos"><b>-</b><small>of 5</small></div><div class="seg"><em>GATE</em><b class="drGate"></b></div>
      <div class="seg drLapSeg"><em>LAP</em><b class="drLap"></b></div><div class="seg"><em>TIME</em><b class="drTime"></b></div><div class="seg drSpd"><em>MPH</em><b class="drMph"></b></div>
      <button class="drReset" aria-label="Back to the last gate">↺</button><button class="drQuit" aria-label="Quit">✕</button></div>
      <canvas class="drMark"></canvas><canvas class="drRadar" width="150" height="150"></canvas><ol class="drTower"></ol><div class="drFeed"></div>
      <div class="drMiss" hidden>MISSED GATE · TURN BACK</div>
      <div class="drIntro" hidden><small>DRONE RACE</small><h2></h2><p></p></div><div class="drCount" hidden><b></b></div>
      <div class="drPop" hidden></div><div class="drResults" hidden></div>`;
    document.body.append(el);
    el.querySelector('.drQuit').onclick = () => {
      import('./missionBail.js').then(({ confirmMissionBail }) => {
        confirmMissionBail(this.G, { title: 'Leave drone race?', body: 'Your current run will be cancelled.' }, () => this.end('quit'));
      }).catch(() => this.end('quit'));
    };
    el.querySelector('.drReset').onclick = () => this.resetToGate();
    this._l = new THREE.Vector3(); this._v = new THREE.Vector3(); this._p = new THREE.Vector3(); this._t = new THREE.Vector3(); this._a = new THREE.Vector3();
    this._m = new THREE.Matrix4(); this._q = new THREE.Quaternion(); this._e = new THREE.Euler(0, 0, 0, 'YXZ'); this._s = new THREE.Vector3(1, 1, 1); this._c = new THREE.Color();
  }
  // the courses: round each town centre (a street circuit at rooftop height and below it, laps), a skyline circuit
  // over the roofs, and a sprint out to the next town (point to point)
  courses() {
    if (this.list) return this.list;
    const D = (this.G.manifest?.districts || []).filter(d => !/hamlet|neighbourhood/.test(d.kind || '')).slice(0, 8);
    const out = [];
    D.forEach((d, i) => {
      out.push({ id: 'dr-' + slug(d.name) + '-circuit', name: `${d.name} Street Circuit`, kind: 'circuit', laps: 2, x: d.x, z: d.z,
        wp: [0, 1, 2, 3, 4].map(k => [d.x + Math.cos(k * TAU / 5 + i) * 280, d.z + Math.sin(k * TAU / 5 + i) * 280]), prize: 450 });
      out.push({ id: 'dr-' + slug(d.name) + '-skyline', name: `${d.name} Skyline`, kind: 'circuit', laps: 2, style: 'skyline', x: d.x, z: d.z,
        wp: [0, 1, 2, 3].map(k => [d.x + Math.cos(k * TAU / 4 + i + 0.6) * 360, d.z + Math.sin(k * TAU / 4 + i + 0.6) * 360]), prize: 550 });
      // the sprint: out of town towards the nearest other town, about 1.4 km
      let best = null, bd = 1e9; for (const e of D) { if (e === d) continue; const m = Math.hypot(e.x - d.x, e.z - d.z); if (m < bd) { bd = m; best = e; } }
      if (best) { const ux = (best.x - d.x) / bd, uz = (best.z - d.z) / bd, L = Math.min(1400, bd * 0.8);
        out.push({ id: 'dr-' + slug(d.name) + '-sprint', name: `${d.name} Rooftop Run`, kind: 'sprint', laps: 1, x: d.x, z: d.z, to: best.name,
          wp: [[d.x, d.z], [d.x + ux * L * 0.5 - uz * 120, d.z + uz * L * 0.5 + ux * 120], [d.x + ux * L, d.z + uz * L]], prize: 550 }); }
    });
    // only the ones that make a good course: a route the router finds, a lap of 0.8-3.2 km, a sprint of 0.7-3.2 km
    if (!this.G.net) return out;
    return (this.list = out.filter(c => { const r = buildRace(this.G.net, c.wp, { loop: c.kind === 'circuit', laps: c.laps }); if (r.error) return false; const L = r.venue.length; return c.kind === 'circuit' ? L >= 800 && L <= 3200 : L >= 700 && L <= 3200; }));
  }
  find(id) { return this.courses().find(c => c.id === id); }
  // ------------------------------------------------------------------ building a course
  // the highest roof within r of (x, z), or -inf
  roofNear(x, z, r) {
    let top = -1e9;
    this.G.tiles.buildingsNear(x, z, r, (P, s, n, t) => {
      let inside = false, best = 1e9;
      for (let i = 0, j = n - 1; i < n; j = i++) {
        const xi = P[(s + i) * 2], zi = P[(s + i) * 2 + 1], xj = P[(s + j) * 2], zj = P[(s + j) * 2 + 1];
        if ((zi > z) !== (zj > z) && x < (xj - xi) * (z - zi) / (zj - zi) + xi) inside = !inside;
        const ex = xi - xj, ez = zi - zj, L2 = ex * ex + ez * ez || 1, k = clamp(((x - xj) * ex + (z - zj) * ez) / L2, 0, 1);
        best = Math.min(best, (xj + ex * k - x) ** 2 + (zj + ez * k - z) ** 2);
      }
      if (inside || best < r * r) top = Math.max(top, t);
    });
    return top;
  }
  // (v0.96) a course is laid out in sections, the way a real drone-racing track is: street gates low between the
  // houses, slaloms (gates stepping side to side across the road), tunnels of three rings, a climb over the tallest
  // roof near, a dive (a high gate then a low one straight after), big rings up in the open, and gates at the corners
  // so the line stays over the road; the skyline courses all up over the roofs. Then every gap between one gate and
  // the next is checked against the buildings and the gates lifted until the straight line between them clears every
  // roof by a couple of metres, so the way through is always flyable (and the AI never goes through a house).
  build(C) {
    const G = this.G, r = buildRace(G.net, C.wp, { loop: C.kind === 'circuit', laps: C.laps, name: C.name, id: C.id });
    if (r.error) return { error: r.error };
    const P = r.venue.line, loop = r.venue.loop, gates = [], rnd = seeded(C.id), sky = C.style === 'skyline';
    const ground = (x, z, y) => G.tiles.ground(x, z, y + 2) ?? y;
    const at = i => P[Math.max(0, Math.min(P.length - 1, i))], head = i => { const a = at(i - 2), b = at(i + 2); return Math.atan2(b[2] - a[2], b[0] - a[0]); };
    let since = 0, n = 0, seq = Math.floor(rnd() * 10);
    const add = (i, kind, R, y, lat = 0) => { const h = head(i), lx = Math.sin(h), lz = -Math.cos(h); gates.push({ i, kind, R, x: P[i][0] + lx * lat, z: P[i][2] + lz * lat, y }); n++; since = 0; };
    const PATTERN = sky ? ['sky', 'sky', 'tunnel', 'sky', 'dive', 'sky', 'high'] : ['street', 'slalom', 'street', 'climb', 'tunnel', 'street', 'dive', 'slalom', 'high', 'street'];
    const start = 3;
    for (let i = start + 6; i < P.length - (loop ? 6 : 2); i++) {
      since += Math.hypot(P[i][0] - P[i - 1][0], P[i][2] - P[i - 1][2]);
      const turn = Math.abs(Math.atan2(Math.sin(head(i + 4) - head(i - 4)), Math.cos(head(i + 4) - head(i - 4))));
      const corner = turn > 0.6 && since > 26, due = since > (sky ? 72 : 58);
      if (!corner && !due) continue;
      const [x, , z] = P[i], gy = ground(x, z, P[i][1]), roof = this.roofNear(x, z, 30), side = this.roofNear(x, z, 4.5);
      const pat = corner ? (sky ? 'sky' : 'street') : PATTERN[seq++ % PATTERN.length];
      if (pat === 'tunnel' && i + 6 < P.length - 2) {
        const base = sky ? Math.max(roof + 7, gy + 22) : gy + 6;
        for (let k = 0; k < 3; k++) { const j = i + k * 2; add(j, 'ring', 2.7, Math.max(base, this.roofNear(P[j][0], P[j][2], 4) + 4)); }
        i += 4; continue;
      }
      if (pat === 'dive' && i + 8 < P.length - 2) {
        add(i, 'big', 4.4, Math.max(roof + 8, gy + (sky ? 30 : 16)));
        const j = i + 6, gj = ground(P[j][0], P[j][2], P[j][1]), sj = this.roofNear(P[j][0], P[j][2], 4.5);
        add(j, 'ring', 3.2, sj > gj + 1 ? sj + 5.5 : gj + (sky ? 10 : 3.8)); i = j; continue;
      }
      if (pat === 'climb' && roof > gy + 4) { add(i, 'big', 4.2, roof + 6.5); continue; }
      if (pat === 'high' || pat === 'climb') { add(i, 'big', 4.6, Math.max(gy + 18, roof + 7)); continue; }
      if (pat === 'sky') { add(i, n % 3 === 1 ? 'square' : 'big', n % 3 === 1 ? 3.6 : 4.2, Math.max(roof + 7, gy + 22)); continue; }
      let y = gy + 5.6, kind = n % 3 === 2 ? 'square' : 'ring', R = kind === 'square' ? 3.4 : 3.2, lat = 0;
      if (pat === 'slalom') { y = gy + 4.6; kind = 'ring'; R = 3; lat = (n % 2 ? 1 : -1) * Math.min(2.6, (P[i][3] || 2) * 0.9); }
      if (side > gy + 1) { y = side + R + 2.5; kind = 'big'; R = 4.2; lat = 0; }   // (a building in the way: over it)
      add(i, kind, R, y, lat);
    }
    // the finish: back to the start on a circuit (the start gate), or the end of the line
    const endI = loop ? start : P.length - 1;
    const sx = P[start][0], sz = P[start][2], sy = ground(sx, sz, P[start][1]);
    const list = [{ i: start, kind: 'start', R: 3.8, x: sx, z: sz, y: sy + 5 }, ...gates];
    if (!loop) list.push({ i: endI, kind: 'finish', R: 3.8, x: P[endI][0], z: P[endI][2], y: ground(P[endI][0], P[endI][2], P[endI][1]) + 5.5 });
    // clearance: the straight line between each gate and the next over every roof (both lifted together until it is)
    for (let pass = 0; pass < 5; pass++) {
      let moved = false;
      for (let k = 0; k < list.length - (loop ? 0 : 1); k++) {
        const a = list[k], b = list[(k + 1) % list.length], d = Math.hypot(b.x - a.x, b.z - a.z), steps = Math.ceil(d / 4);
        let lift = 0;
        for (let s2 = 1; s2 < steps; s2++) {
          const f = s2 / steps, x = a.x + (b.x - a.x) * f, z = a.z + (b.z - a.z) * f, y = a.y + (b.y - a.y) * f;
          const top = this.roofNear(x, z, 2.5); if (top > y - 2.4) lift = Math.max(lift, top + 2.8 - y);
        }
        if (lift > 0.05) { a.y += lift; b.y += lift; moved = true; }
      }
      if (!moved) break;
    }
    // each gate faces along the way through it
    for (let k = 0; k < list.length; k++) {
      const a = list[(k - 1 + list.length) % list.length], b = list[(k + 1) % list.length], g = list[k];
      const prev = k === 0 && !loop ? { x: g.x - Math.cos(head(g.i)) * 10, y: g.y, z: g.z - Math.sin(head(g.i)) * 10 } : a;
      const next = k === list.length - 1 && !loop ? { x: g.x + Math.cos(head(g.i)) * 10, y: g.y, z: g.z + Math.sin(head(g.i)) * 10 } : b;
      const dx = next.x - prev.x, dz = next.z - prev.z, dy = (next.y - prev.y) * 0.5, l = Math.hypot(dx, dz) || 1;
      g.n = new THREE.Vector3(dx / l, clamp(dy / l, -0.5, 0.5), dz / l).normalize();
    }
    return { line: P, loop, gates: list, start: { x: sx, z: sz, y: sy, h: head(start) }, roads: r.venue.roads };
  }
  // ------------------------------------------------------------------ the racing line
  // a smooth line through the pads' take-off point and every gate centre (round again each lap), and the speed each
  // point of it allows: the turns (a racing drone pulls about 2.4 g round a bend), then braking and acceleration
  spline(R) {
    const pts = [new THREE.Vector3(R.start.x, R.start.y + 2, R.start.z)];
    const G = R.gates, laps = R.laps;
    for (let lap = 0; lap < laps; lap++) for (let k = 0; k < G.length; k++) pts.push(G[k].c.clone());
    if (R.loop) pts.push(G[0].c.clone());
    const curve = new THREE.CatmullRomCurve3(pts, false, 'centripetal');
    const N = Math.max(200, Math.round(curve.getLength() / 1.5)), P = curve.getSpacedPoints(N), S = [0];
    for (let i = 1; i < P.length; i++) S.push(S[i - 1] + P[i].distanceTo(P[i - 1]));
    const VMAX = 31, ALAT = 24, BRAKE = 18, ACC = 13;
    const V = P.map((p, i) => { if (i === 0 || i === P.length - 1) return VMAX; const a = P[i - 1], b = P[i + 1]; const t1 = this._v.subVectors(p, a), t2 = this._l.subVectors(b, p); const l1 = t1.length(), l2 = t2.length(); const ang = t1.angleTo(t2), k = ang / Math.max(0.3, (l1 + l2) / 2); return Math.min(VMAX, Math.sqrt(ALAT / Math.max(k, 1e-4))); });
    for (let i = P.length - 2; i >= 0; i--) { const ds = S[i + 1] - S[i]; V[i] = Math.min(V[i], Math.sqrt(V[i + 1] ** 2 + 2 * BRAKE * ds)); }
    V[0] = 0; for (let i = 1; i < P.length; i++) { const ds = S[i] - S[i - 1]; V[i] = Math.min(V[i], Math.sqrt(V[i - 1] ** 2 + 2 * ACC * ds)); }
    const gateS = []; let j = 0;
    for (let k = 1; k < pts.length; k++) { let bd = 1e9, bi = j; for (let i = j; i < Math.min(P.length, j + 400); i++) { const d = P[i].distanceToSquared(pts[k]); if (d < bd) { bd = d; bi = i; } } gateS.push(S[bi]); j = bi; }
    return { P, S, V, total: S.at(-1), gateS };
  }
  // ------------------------------------------------------------------ starting
  async start(id) {
    const G = this.G, D = G.drone, me = G.brothers.me, C = this.find(id); if (!C) return;
    if (this.race) this.end('quit');
    if (G.racing?.race) { G.hud.toast('Finish the car race first'); return; }
    if (!D?.kit()) { G.hud.toast('You need a drone: TechZone sells the Kestrel T3', 3); return; }
    if (G.wanted?.level) { G.hud.toast('Lose the police first'); return; }
    if (D.active) D.pack();
    const car = G.brothers.vehicleOf(me); if (car) G.brothers.toggleVehicle?.();
    G.hud.toast(`${C.name}: getting the course ready`, 2.5);
    // to the start, and the streets streamed in round it before the gates go up
    G.teleport(C.wp[0][0], C.wp[0][1]);
    const t0 = performance.now();
    await new Promise(res => { const c = () => (!G._needGround && G.tiles.pending.size === 0 && performance.now() - t0 > 600) || performance.now() - t0 > 15000 ? res() : setTimeout(c, 150); c(); });
    const B = this.build(C); if (B.error) { G.hud.toast(`Couldn't lay out ${C.name}: ${B.error}`, 3); return; }
    // stand beside the start, the drone on its pad in the road
    const s = B.start, side = [-Math.sin(s.h), Math.cos(s.h)];
    G.teleport(s.x - Math.cos(s.h) * 6, s.z - Math.sin(s.h) * 6, s.h);
    await new Promise(r => setTimeout(r, 400));
    if (!D.deploy({ sticky: false })) return;
    const R = this.race = { C, ...B, laps: C.kind === 'circuit' ? C.laps : 1, state: 'countdown', t: -4.6, next: 0, lap: 0, passed: [], bots: [], pk: 0, feed: [], best: (me.droneRaces || {})[C.id]?.best ?? null, saveMode: D.mode };
    R.gates = B.gates.map(g => new Gate(G.scene, g.kind, new THREE.Vector3(g.x, g.y, g.z), g.n, g.R));
    R.total = R.gates.length * R.laps + (R.loop ? 1 : 0);   // (a circuit ends back through the start gate)
    R.line2 = this.spline(R);
    // the pads: you in the middle, two bots each side, 2.4 m apart, a little behind the start gate
    const pad = k => { const x = s.x - Math.cos(s.h) * 4 + side[0] * k * 2.4, z = s.z - Math.sin(s.h) * 4 + side[1] * k * 2.4; return new THREE.Vector3(x, (G.tiles.ground(x, z, s.y + 2) ?? s.y) + 0.09, z); };
    R.pad = pad(0);
    D.p.copy(R.pad); D.v.set(0, 0, 0); D.q.setFromAxisAngle(new THREE.Vector3(0, 1, 0), -s.h - Math.PI / 2); D.yawWant = D.yaw; D.state = 'landed'; D.armed = false;
    D.mode = 'RACE';   // (the race tune: drone.js MODE.RACE; put back after)
    const order = PILOTS.map((t, i) => ({ t, k: i + Math.random() * 1.6 })).sort((a, b) => a.k - b.k).map(x => x.t);
    BOTS.forEach(([name, body, acc], k) => {
      const m = buildDroneModel({ leds: true, shell: body, accent: acc }); m.scale.setScalar(1.24); G.scene.add(m);
      const p0 = pad([-2, -1, 1, 2][k]), T = order[k];
      R.bots.push({ name, colour: body, tier: T.tier, amax: T.amax, slip: T.slip, model: m, p: p0.clone(), vel: new THREE.Vector3(), pad: p0, k: 0, s: 0, v: 0, gk: 0,
        pace: T.pace * (0.985 + Math.random() * 0.03), done: null, slowT: 0, lane: new THREE.Vector2((Math.random() - 0.5) * 2.2, (Math.random() - 0.5) * 1.0), motors: [0, 0, 0, 0] });
    });
    this.fx(R);
    this.look();
    this.el.hidden = false; this.q('.drIntro h2').textContent = C.name;
    this.q('.drIntro p').textContent = `${C.kind === 'circuit' ? R.laps + ' laps' : 'Sprint to ' + (C.to || 'the finish')} · ${R.gates.length} gates · ${(R.line2.total / 1000).toFixed(1)} km · 4 AI pilots · RACE tune`;
    this.q('.drIntro').hidden = false;
  }
  // the trail of chevrons and the flash a gate gives as you go through
  fx(R) {
    const G = this.G;
    if (!this.trail) {
      const m = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.9, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, fog: false });
      this.trail = new THREE.InstancedMesh(chevronGeo(), m, 48); this.trail.frustumCulled = false; this.trail.count = 0;
      this.trail.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(48 * 3), 3);
      const fm = new THREE.MeshBasicMaterial({ color: 0x7ff3ff, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending, fog: false });
      this.flash = new THREE.Mesh(new THREE.TorusGeometry(1, 0.12, 8, 48), fm); this.flash.visible = false;
    }
    G.scene.add(this.trail); G.scene.add(this.flash); this.trail.count = 0; this.flash.visible = false; this._fl = 0;
  }
  q(sel) { return this.el.querySelector(sel); }
  // the gates' looks: the next, the one after, the rest; on the last lap the start gate is the finish
  look() {
    const R = this.race; if (!R) return;
    const N = R.gates.length, pn = R.passed.length;
    R.gates.forEach((g, k) => {
      const state = k === R.next ? 'next' : k === (R.next + 1) % N && (R.loop || R.next + 1 < N) ? 'after' : !R.loop && k < R.next ? 'done' : 'far';
      const finish = R.loop ? k === 0 && R.lap === R.laps - 1 && pn > 0 : k === N - 1;
      g.look(state, state === 'after' ? pn + 2 : pn + 1, finish);
    });
  }
  // ------------------------------------------------------------------ per frame
  update(dt) {
    const R = this.race; if (!R) return;
    const G = this.G, D = G.drone;
    if (!D.active) { this.end('quit'); return; }
    R.t += dt;
    // the countdown: everyone on the pads
    if (R.state === 'countdown') {
      D.p.copy(R.pad); D.v.set(0, 0, 0); if (D.state === 'flying') { D.state = 'landed'; D.armed = false; D.T = 0; }
      const n = Math.ceil(-R.t);
      this.q('.drIntro').hidden = n < 4;
      const cnt = this.q('.drCount'); cnt.hidden = n >= 4 || n < 1; if (n < 4 && this._n !== n) { this._n = n; cnt.querySelector('b').textContent = n; cnt.classList.remove('pop'); void cnt.offsetWidth; cnt.classList.add('pop'); G.haptics?.tick?.(); if (n >= 1) G.audio?.fishShot?.('beep', D.p.x, D.p.y, D.p.z, 0.6, 1); }
      if (R.t >= 0) { R.state = 'racing'; R.t = 0; D.takeoff(); cnt.hidden = false; cnt.querySelector('b').textContent = 'GO!'; cnt.classList.remove('pop'); void cnt.offsetWidth; cnt.classList.add('pop'); G.haptics?.rumble?.(0.5, 0.5, 200); G.audio?.fishShot?.('beep', D.p.x, D.p.y, D.p.z, 0.8, 1.6); setTimeout(() => { if (this.race === R) cnt.hidden = true; }, 1100); }
    } else if (R.state === 'racing') this.player(dt);
    this.bots(dt);
    this.trailFx(dt);
    this.hud();
  }
  // you: through the next gate (crossing its plane inside the frame, the right way), and bounced off frames
  player(dt) {
    const R = this.race, D = this.G.drone, g = R.gates[R.next], l = g.local(D.p, this._l);
    if (R.prevZ != null && R.prevZ < 0 && l.z >= 0 && g.inside(l)) this.passed();
    const l2 = R.gates[R.next].local(D.p, this._l); R.prevZ = l2.z;
    // gone past the next gate without going through it: turn back (shown until you do)
    R.missed = l2.z > 8 && l2.z < 70 && !R.gates[R.next].inside(l2);
    // the frames: any gate near enough to touch
    for (const gg of R.gates) {
      if (gg.c.distanceToSquared(D.p) > (gg.R + 3) ** 2) continue;
      const ll = gg.local(D.p, this._p);
      if (gg.onFrame(ll, 0.25) && D.state === 'flying') {
        const n = this._v.copy(gg.n).multiplyScalar(ll.z >= 0 ? 1 : -1);
        D.p.addScaledVector(n, 0.35); D.v.multiplyScalar(0.25); D.v.addScaledVector(n, 2);
        if ((this._bumpT || 0) < R.t - 0.6) { this._bumpT = R.t; D.emit('bump', { impact: 3, kind: 'gate' }); this.G.haptics?.rumble?.(0.7, 0.4, 150); }
      }
    }
    // where you are on the line (for the trail and the places)
    const L = R.line2; let bk = R.pk, bd = 1e18;
    for (let i = Math.max(0, R.pk - 10); i < Math.min(L.P.length, R.pk + 60); i++) { const d = L.P[i].distanceToSquared(D.p); if (d < bd) { bd = d; bk = i; } }
    // (lost track, after a reset or a long way off the line: looked for along the whole of it, up to the next gate)
    if (bd > 900) { const lim = this.idx(L, L.gateS[R.lap * R.gates.length + R.next] ?? L.total); for (let i = 0; i <= lim; i += 2) { const d = L.P[i].distanceToSquared(D.p); if (d < bd) { bd = d; bk = i; } } }
    R.pk = bk;
  }
  passed() {
    const R = this.race, N = R.gates.length, G = this.G, g = R.gates[R.next];
    R.passed.push(R.t); R.lastGate = R.next;
    G.audio?.checkpoint?.(false); G.haptics?.tick?.();
    // the flash: a ring of light thrown out from the gate
    this.flash.position.copy(g.c); this.flash.quaternion.copy(g.group.quaternion); this.flash.visible = true; this._fl = 0.5; this._flR = g.w ? g.w / 2 : g.R;
    let lapMsg = null;
    if (R.loop) {
      if (R.next === 0 && R.passed.length > 1) { R.lap++; if (R.lap >= R.laps) return this.finish(); lapMsg = R.lap === R.laps - 1 ? 'FINAL LAP' : `LAP ${R.lap + 1}/${R.laps}`; }
      R.next = (R.next + 1) % N;
    } else {
      if (R.next === N - 1) return this.finish();
      R.next++;
    }
    // the split against your best time through this gate
    const k = R.passed.length - 1, bestAt = R.bestSplits?.[k];
    (R.splits ||= [])[k] = R.t;
    const sp = bestAt != null ? ` · ${R.t <= bestAt ? '−' : '+'}${Math.abs(R.t - bestAt).toFixed(2)}` : '';
    this.pop(lapMsg ? `${lapMsg} · ${fmt(R.t)}` : `GATE ${R.passed.length}/${R.total} · ${fmt(R.t)}${sp}`);
    this.look();
  }
  // (v0.96) the AI pilots fly: each steers for a point on the racing line ahead of it (further ahead the faster it's
  // going), in its own lane round the line that narrows to the middle through each gate, kept apart from the others and
  // you, at the speed the line allows there times its pace (and a little catch-up or lift against you), accelerating
  // and braking no harder than its tier can; now and then one clips something and loses its speed for a moment
  bots(dt) {
    const R = this.race, L = R.line2, G = this.G, night = U.night.value, cam = G.camera.position, D = G.drone, P = L.P, n = P.length - 1;
    const meS = R.state === 'racing' ? this.progress() : 0;
    for (const b of R.bots) {
      if (R.state === 'racing' && b.done == null) {
        // where it is on the line
        let bk = b.k, bd = 1e18;
        for (let i = Math.max(0, b.k - 4); i < Math.min(P.length, b.k + 40); i++) { const d = P[i].distanceToSquared(b.p); if (d < bd) { bd = d; bk = i; } }
        b.k = bk; b.s = L.S[bk];
        while (b.gk < L.gateS.length && b.s >= L.gateS[b.gk] - 1.5) b.gk++;
        if (b.k >= n - 1 || b.s >= L.total - 2) { b.done = R.t; continue; }
        // the point to steer for
        const sp = b.vel.length(), look = 5 + sp * 0.45; let t = bk; while (t < n && L.S[t] - b.s < look) t++;
        const dir = this._v.subVectors(P[Math.min(n, t + 1)], P[t]).normalize(), toGate = b.gk < L.gateS.length ? L.gateS[b.gk] - L.S[t] : 99;
        const laneK = clamp((Math.abs(toGate) - 3) / 12, 0, 1), tgt = this._t.copy(P[t]);
        tgt.x += -dir.z * b.lane.x * laneK; tgt.z += dir.x * b.lane.x * laneK; tgt.y += b.lane.y * laneK;
        // kept apart from the others and you (a nudge sideways and up)
        for (const o of [...R.bots, { p: D.p }]) {
          if (o === b) continue; const dx = b.p.x - o.p.x, dy = b.p.y - o.p.y, dz = b.p.z - o.p.z, d2 = dx * dx + dy * dy + dz * dz;
          if (d2 < 9 && d2 > 1e-4) { const k = (3 - Math.sqrt(d2)) * 0.9; tgt.x += dx * k; tgt.y += dy * k + 0.4 * k; tgt.z += dz * k; }
        }
        // the speed: the line's for here and a little way on, the pilot's pace, the catch-up against you
        const rb = 1 - 0.07 * Math.tanh((b.s - meS) / 150);
        b.slowT = Math.max(0, b.slowT - dt);
        if (!b.slowT && Math.random() < b.slip * dt) { b.slowT = 0.6 + Math.random() * 0.5; b.wob = 1; }
        const want = Math.max(6, Math.min(L.V[Math.min(n, bk + 3)], L.V[Math.min(n, bk + 10)])) * b.pace * rb * (b.slowT ? 0.45 : 1);
        const dv = this._a.subVectors(tgt, b.p).normalize().multiplyScalar(want).sub(b.vel).multiplyScalar(3.4);
        const am = dv.length(); if (am > b.amax) dv.multiplyScalar(b.amax / am);
        b.vel.addScaledVector(dv, dt); b.p.addScaledVector(b.vel, dt);
        b.acc = am; b.v = b.vel.length();
      }
      const pos = this._p.copy(b.p);
      if (R.state === 'countdown') { b.p.copy(b.pad); pos.copy(b.pad); b.vel.set(0, 0, 0); }
      if (b.done != null && R.state === 'racing') { b.vel.multiplyScalar(Math.max(0, 1 - dt * 0.8)); b.p.addScaledVector(b.vel, dt); pos.copy(b.p); }
      // facing along its way, pitched into the speed, banked into the turn, a wobble when it clips something
      const hv = Math.hypot(b.vel.x, b.vel.z), yaw = hv > 0.5 ? Math.atan2(-b.vel.x, -b.vel.z) : (b.yaw ?? R.start.h * -1 - Math.PI / 2);
      const turn = Math.atan2(Math.sin(yaw - (b.yaw ?? yaw)), Math.cos(yaw - (b.yaw ?? yaw))) / Math.max(dt, 1e-3); b.yaw = yaw;
      b.roll = (b.roll || 0) + (clamp(-turn * 0.35, -0.75, 0.75) - (b.roll || 0)) * Math.min(1, dt * 5);
      b.wob = Math.max(0, (b.wob || 0) - dt * 1.6);
      const pitch = -clamp(hv * 0.02 + (b.slowT ? -0.2 : 0), -0.35, 0.6) + Math.sin(R.t * 30) * 0.15 * b.wob;
      b.model.position.copy(pos);
      b.model.quaternion.setFromEuler(this._e.set(pitch, yaw, b.roll + Math.sin(R.t * 23) * 0.2 * b.wob, 'YXZ'));
      const flying = R.state === 'racing' || b.done != null, th = flying ? 0.5 + clamp((b.acc || 0) / 40, 0, 0.45) : 0;
      b.motors.fill(th);
      b.model.userData.spin(b.motors, dt, flying);
      b.model.userData.leds(R.t + b.pace * 10, flying ? 'flying' : 'landed', night, cam);
    }
  }
  // the trail: chevrons along the racing line from you through the next gate and on to the one after, brightest near
  trailFx(dt) {
    const R = this.race, L = R.line2, T = this.trail; if (!T) return;
    if (this._fl > 0) { this._fl = Math.max(0, this._fl - dt); const u = 1 - this._fl / 0.5; this.flash.scale.setScalar(this._flR * (1 + u * 1.6)); this.flash.material.opacity = (1 - u) * 0.9; this.flash.visible = this._fl > 0; }
    if (R.state !== 'racing' || R.done != null || this.G.settings?.drivingLine === false) { T.count = 0; return; }
    const N = R.gates.length, k = R.lap * N + R.next, s0 = L.S[R.pk] + 6, s1 = Math.min(L.total, (L.gateS[k + 1] ?? L.total) + 2);
    let c = 0, i = R.pk;
    for (let s = s0; s < s1 && c < 48; s += 4.2) {
      while (i < L.P.length - 2 && L.S[i + 1] < s) i++;
      const a = L.P[i], b = L.P[i + 1], d = this._v.subVectors(b, a); const dl = d.length() || 1;
      this._e.set(0, Math.atan2(-d.z, d.x), Math.asin(clamp(d.y / dl, -1, 1)), 'YZX');
      this._q.setFromEuler(this._e);
      this._m.compose(this._p.copy(a), this._q, this._s.setScalar(1.6));
      T.setMatrixAt(c, this._m);
      const fade = clamp(1.15 - (s - s0) / 140, 0.15, 1), next = s < (L.gateS[k] ?? 0);
      this._c.setRGB(next ? 0.3 : 1.0, next ? 0.95 : 0.35, next ? 1.2 : 0.95).multiplyScalar(fade * 0.9);
      T.setColorAt(c, this._c); c++;
    }
    T.count = c; T.instanceMatrix.needsUpdate = true; if (T.instanceColor) T.instanceColor.needsUpdate = true;
  }
  idx(L, s) { let lo = 0, hi = L.S.length - 1; while (hi - lo > 1) { const m = (lo + hi) >> 1; if (L.S[m] <= s) lo = m; else hi = m; } return lo; }
  // where you are along the course, comparable with the bots' distance along their line
  progress() {
    const R = this.race, D = this.G.drone, N = R.gates.length, k = R.lap * N + R.next;
    const gs = R.line2.gateS[Math.min(R.line2.gateS.length - 1, k)] ?? R.line2.total;
    return Math.min(gs, gs - D.p.distanceTo(R.gates[R.next].c));
  }
  standings() {
    const R = this.race, me = R.done != null ? null : this.progress();
    const all = [{ name: 'You', me: true, colour: 0xffffff, s: me ?? 1e9, done: R.done }, ...R.bots.map(b => ({ name: b.name, tier: b.tier, colour: b.colour, s: b.s, done: b.done, b }))];
    return all.sort((a, b) => (a.done != null || b.done != null) ? (a.done ?? 1e9) - (b.done ?? 1e9) : b.s - a.s);
  }
  place() { return this.standings().findIndex(r => r.me) + 1; }
  pop(text) { const p = this.q('.drPop'); p.textContent = text; p.hidden = false; p.classList.remove('show'); void p.offsetWidth; p.classList.add('show'); clearTimeout(this._pt); this._pt = setTimeout(() => { p.hidden = true; }, 1800); }
  resetToGate() {
    const R = this.race, D = this.G.drone; if (!R || R.state !== 'racing') return;
    const g = R.gates[R.lastGate ?? 0], next = R.gates[R.next];
    D.p.copy(g.c).addScaledVector(g.n, 1.5); D.v.set(0, 0, 0); D.w.set(0, 0, 0);
    const dir = this._v.subVectors(next.c, D.p); D.q.setFromAxisAngle(new THREE.Vector3(0, 1, 0), Math.atan2(-dir.x, -dir.z)); D.yawWant = D.yaw;
    if (D.state !== 'flying') { D.state = 'landed'; D.broken = false; D.takeoff(); }
    R.prevZ = null; R.pk = Math.max(0, this.idx(R.line2, R.line2.gateS[Math.max(0, R.lap * R.gates.length + R.next - 1)] ?? 0)); this.G.hud.toast('Back at the last gate', 1.2);
  }
  // ------------------------------------------------------------------ the screen
  hud() {
    const R = this.race, G = this.G, q = s => this.q(s);
    const rk = R.state === 'countdown' ? null : this.standings(), pl = rk ? rk.findIndex(r => r.me) + 1 : 0;
    q('.drPos b').textContent = pl ? pl + (['th', 'st', 'nd', 'rd'][pl] || 'th') : '-';
    q('.drGate').textContent = `${Math.min(R.total, R.passed.length + (R.state === 'racing' ? 1 : 0))}/${R.total}`;
    q('.drLapSeg').hidden = !R.loop; q('.drLap').textContent = `${Math.min(R.laps, R.lap + 1)}/${R.laps}`;
    q('.drTime').textContent = fmt(Math.max(0, R.t));
    q('.drMph').textContent = String(Math.round(G.drone.v.length() * 2.237));
    q('.drMiss').hidden = !(R.state === 'racing' && R.missed && R.done == null);
    // (10 a second) the standings down the left, the overtakes, and the course radar
    const now = performance.now();
    if (now - (this._hT || 0) > 100) {
      this._hT = now;
      if (rk) {
        const lead = rk[0], html = rk.map((r, k) => `<li class="${r.me ? 'me' : ''}${k === 0 ? ' lead' : ''}"><em>${k + 1}</em><i style="background:${hex(r.colour)}"></i><span>${r.me ? 'YOU' : r.name.toUpperCase()}</span><b>${r === lead ? (r.done != null ? 'FIN' : '') : r.done != null ? 'FIN' : '−' + Math.round(Math.max(0, lead.s - r.s)) + ' m'}</b></li>`).join('');
        if (this._tw !== html) { this._tw = html; q('.drTower').innerHTML = html; }
        // overtakes, held most of a second before they're called
        const pos = new Map(rk.map((r, k) => [r.name, k]));
        if (this._ord && R.t > 3) for (const [a, ka] of pos) for (const [b, kb] of pos) { const pa = this._ord.get(a), pb = this._ord.get(b); if (a !== b && pa > pb && ka < kb && kb - ka <= 2) (R.pq ||= new Map()).set(a + '>' + b, { a, b, t: R.t }); }
        for (const [key, e] of R.pq || []) { if (pos.get(e.a) > pos.get(e.b)) { R.pq.delete(key); continue; } if (R.t - e.t > 0.8) { R.pq.delete(key); R.feed.push({ text: `${e.a === 'You' ? 'You pass' : e.a + ' passes'} ${e.b === 'You' ? 'you' : e.b}`, cls: e.a === 'You' ? 'up' : e.b === 'You' ? 'down' : '', t: now }); } }
        this._ord = pos;
      }
      R.feed = R.feed.filter(f => now - f.t < 3200).slice(-3);
      const fh = R.feed.map(f => `<p class="${f.cls}">${f.text}</p>`).join(''); if (this._fd !== fh) { this._fd = fh; q('.drFeed').innerHTML = fh; }
      this.radar();
    }
    // the marker on the next gate (an arrow at the edge when it's off screen), with the distance
    const cv = q('.drMark'), W = innerWidth, H = innerHeight, dpr = Math.min(2, devicePixelRatio || 1);
    if (cv.width !== Math.round(W * dpr)) { cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr); }
    const c = cv.getContext('2d'); c.setTransform(dpr, 0, 0, dpr, 0, 0); c.clearRect(0, 0, W, H);
    if (R.state !== 'racing' || R.done != null) return;
    const g = R.gates[R.next], v = this._p.copy(g.c).project(G.camera), d = G.drone.p.distanceTo(g.c);
    let x = (v.x + 1) / 2 * W, y = (1 - v.y) / 2 * H; const behind = v.z > 1, on = !behind && x > 20 && x < W - 20 && y > 60 && y < H - 40;
    c.save(); c.lineWidth = 2.5; c.strokeStyle = '#7ff3ff'; c.fillStyle = 'rgba(80,230,255,0.25)'; c.shadowColor = 'rgba(0,220,255,0.8)'; c.shadowBlur = 10;
    if (on) {
      const k = 10 + 4 * Math.sin(R.t * 6);
      c.beginPath(); c.moveTo(x, y - k); c.lineTo(x + k, y); c.lineTo(x, y + k); c.lineTo(x - k, y); c.closePath(); c.fill(); c.stroke();
      c.shadowBlur = 0; c.font = '800 13px GCSans,system-ui'; c.textAlign = 'center'; c.fillStyle = '#fff'; c.fillText(`${Math.round(d)} m`, x, y + k + 16);
    } else {
      if (behind) { x = W - x; y = H - y; }
      const cx = W / 2, cy = H / 2, a = Math.atan2(y - cy, x - cx), ex = cx + Math.cos(a) * (W / 2 - 46), ey = cy + Math.sin(a) * (H / 2 - 46);
      c.translate(ex, ey); c.rotate(a); c.beginPath(); c.moveTo(16, 0); c.lineTo(-10, -12); c.lineTo(-4, 0); c.lineTo(-10, 12); c.closePath(); c.fill(); c.stroke();
      c.rotate(-a); c.shadowBlur = 0; c.font = '800 12px GCSans,system-ui'; c.textAlign = 'center'; c.fillStyle = '#fff'; c.fillText(`${Math.round(d)} m`, 0, 28);
    }
    c.restore();
  }
  // the course from above, turned so the way you face is up: the line through the gates, the next gate ringed, the
  // pilots in their colours, you an arrow in the middle
  radar() {
    const R = this.race, cv = this.q('.drRadar'), c = cv.getContext('2d'), W = cv.width, D = this.G.drone, L = R.line2;
    c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, W, W);
    c.save(); c.beginPath(); c.arc(W / 2, W / 2, W / 2 - 2, 0, TAU); c.fillStyle = 'rgba(6,14,22,.72)'; c.fill(); c.lineWidth = 2; c.strokeStyle = 'rgba(73,227,255,.55)'; c.stroke(); c.clip();
    const scale = (W / 2 - 8) / 260, yaw = D.yaw ?? 0;
    c.translate(W / 2, W / 2); c.rotate(yaw); c.scale(scale, scale); c.translate(-D.p.x, -D.p.z);
    c.lineJoin = c.lineCap = 'round';
    c.beginPath(); for (let i = 0; i < L.P.length; i += 3) { const p = L.P[i]; i ? c.lineTo(p.x, p.z) : c.moveTo(p.x, p.z); } c.lineWidth = 5 / scale; c.strokeStyle = 'rgba(255,122,30,.85)'; c.stroke();
    R.gates.forEach((g, k) => { c.beginPath(); c.arc(g.c.x, g.c.z, (k === R.next ? 6 : 3) / scale, 0, TAU); c.fillStyle = k === R.next ? '#7ff3ff' : 'rgba(255,255,255,.6)'; c.fill(); });
    for (const b of R.bots) { c.beginPath(); c.arc(b.p.x, b.p.z, 4.5 / scale, 0, TAU); c.fillStyle = hex(b.colour); c.fill(); c.lineWidth = 1.4 / scale; c.strokeStyle = '#fff'; c.stroke(); }
    c.restore();
    c.save(); c.translate(W / 2, W / 2); c.beginPath(); c.moveTo(0, -8); c.lineTo(6, 6); c.lineTo(0, 3); c.lineTo(-6, 6); c.closePath(); c.fillStyle = '#fff'; c.fill(); c.restore();
  }
  // ------------------------------------------------------------------ the end
  finish() {
    const R = this.race, G = this.G, me = G.brothers.me; R.done = R.t; R.state = 'finished';
    // the bots still flying: finished at their pace from where they are
    for (const b of R.bots) if (b.done == null) b.done = R.t * R.line2.total / Math.max(1, b.s);
    const ranked = [{ name: 'You', done: R.done, me: true }, ...R.bots.map(b => ({ name: b.name, tier: b.tier, done: b.done }))].sort((a, b) => a.done - b.done);
    const place = ranked.findIndex(r => r.me) + 1, prize = place === 1 ? R.C.prize : place === 2 ? Math.round(R.C.prize * 0.4) : place === 3 ? Math.round(R.C.prize * 0.2) : 0;
    if (prize) me.cash = (me.cash ?? 1500) + prize;
    const rec = ((me.droneRaces ||= {})[R.C.id] ||= { best: null, wins: 0 }); if (place === 1) rec.wins++;
    const newBest = rec.best == null || R.done < rec.best; if (newBest) { rec.best = +R.done.toFixed(2); rec.splits = (R.splits || []).map(x => +x.toFixed(2)); }
    G.save?.now?.(); G.audio?.raceFinish?.(place); G.racing?.fx?.flag?.wave?.('chequered');
    this.trail.count = 0;
    const box = this.q('.drResults'), medal = p => p === 1 ? 'gold' : p === 2 ? 'silver' : p === 3 ? 'bronze' : '', win = ranked[0].done;
    box.innerHTML = `<div class="rsHead ${medal(place)}"><b>${place}<sup>${['th', 'st', 'nd', 'rd'][place] || 'th'}</sup></b><div><small>${place === 1 ? 'YOU WON' : 'FINISHED'}</small><h3>${R.C.name}</h3></div></div>
      <ol>${ranked.map((r, k) => `<li class="${r.me ? 'me' : ''}"><em class="${medal(k + 1)}">${k + 1}</em><span>${r.me ? 'You' : r.name + ' · ' + r.tier}</span><b>${fmt(r.done)}${k ? ` <small class="rsGap">+${(r.done - win).toFixed(1)}s</small>` : ''}</b></li>`).join('')}</ol>
      <div class="rsPrize"><span>${prize ? '£' + prize.toLocaleString() : 'No prize this time'}</span>${newBest ? '<em>NEW BEST TIME</em>' : rec.best ? `<small>Best ${fmt(rec.best)}</small>` : ''}</div>
      <div class="rcBtns"><button class="drAgain">Race again</button><button class="drDone">Done</button></div>`;
    box.hidden = false;
    box.querySelector('.drAgain').onclick = () => { const id = R.C.id; this.end('again'); this.start(id); };
    box.querySelector('.drDone').onclick = () => this.end('done');
  }
  end(why) {
    const R = this.race; if (!R) return;
    const G = this.G;
    for (const g of R.gates) g.dispose(G.scene);
    for (const b of R.bots) G.scene.remove(b.model);
    if (this.trail) { G.scene.remove(this.trail); G.scene.remove(this.flash); this.trail.count = 0; }
    if (G.drone.mode === 'RACE') G.drone.mode = R.saveMode && R.saveMode !== 'RACE' ? R.saveMode : 'SPORT';
    this.race = null; this.el.hidden = true; this._n = null; this._ord = null; this._tw = null;
    this.q('.drResults').hidden = true; this.q('.drCount').hidden = true; this.q('.drIntro').hidden = true; this.q('.drMiss').hidden = true;
    const cv = this.q('.drMark'); cv.getContext('2d').clearRect(0, 0, cv.width, cv.height);
    if ((why === 'quit' || why === 'done') && G.drone.active) G.drone.pack();
  }
}
