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
  g.font = 'italic 900 84px system-ui, Arial Black, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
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

// shader warm-up (prewarm.js): a gate of each kind in each of its looks, so the first drone race doesn't stall
// building their materials mid-flight; returns a function that takes them away again
export function warmDroneGates(scene, at) {
  const looks = [['square', 'next', false], ['ring', 'next', false], ['square', 'after', false], ['ring', 'done', false], ['finish', 'next', true], ['ring', 'far', false]];
  const gs = looks.map(([kind, state, fin], i) => {
    const g = new Gate(scene, kind, at.clone().add(new THREE.Vector3(i * 12, 0, 0)), new THREE.Vector3(0, 0, 1), 4);
    g.look(state, i + 1, fin); return g;
  });
  return () => gs.forEach(g => g.dispose(scene));
}

// ------------------------------------------------------------------ the races
export class DroneRaces {
  constructor(G) {
    this.G = G; this.race = null; this.list = null;
    const el = this.el = document.createElement('div'); el.id = 'droneRace'; el.hidden = true;
    el.innerHTML = `<div class="drBar"><div class="seg drPos"><b>-</b><small>of 5</small></div><div class="seg"><em>GATE</em><b class="drGate"></b></div>
      <div class="seg drLapSeg"><em>LAP</em><b class="drLap"></b></div><div class="seg"><em>TIME</em><b class="drTime"></b></div>
      <button class="drReset" aria-label="Back to the last gate">↺</button><button class="drQuit" aria-label="Quit">✕</button></div>
      <canvas class="drMark"></canvas><div class="drIntro" hidden><small>DRONE RACE</small><h2></h2><p></p></div><div class="drCount" hidden><b></b></div>
      <div class="drPop" hidden></div><div class="drResults" hidden></div>`;
    document.body.append(el);
    el.querySelector('.drQuit').onclick = () => this.end('quit');
    el.querySelector('.drReset').onclick = () => this.resetToGate();
    this._l = new THREE.Vector3(); this._v = new THREE.Vector3(); this._p = new THREE.Vector3();
  }
  // the courses: a circuit round each town centre and a sprint from each to the next town (built when raced)
  courses() {
    if (this.list) return this.list;
    const D = (this.G.manifest?.districts || []).filter(d => !/hamlet|neighbourhood/.test(d.kind || '')).slice(0, 8);
    const out = [];
    D.forEach((d, i) => {
      out.push({ id: 'dr-' + slug(d.name) + '-circuit', name: `${d.name} Street Circuit`, kind: 'circuit', laps: 2, x: d.x, z: d.z,
        wp: [0, 1, 2, 3].map(k => [d.x + Math.cos(k * TAU / 4 + i) * 230, d.z + Math.sin(k * TAU / 4 + i) * 230]), prize: 400 });
      // the sprint: out of town towards the nearest other town, about 1.3 km
      let best = null, bd = 1e9; for (const e of D) { if (e === d) continue; const m = Math.hypot(e.x - d.x, e.z - d.z); if (m < bd) { bd = m; best = e; } }
      if (best) { const ux = (best.x - d.x) / bd, uz = (best.z - d.z) / bd, L = Math.min(1300, bd * 0.8);
        out.push({ id: 'dr-' + slug(d.name) + '-sprint', name: `${d.name} Rooftop Run`, kind: 'sprint', laps: 1, x: d.x, z: d.z, to: best.name,
          wp: [[d.x, d.z], [d.x + ux * L * 0.5 - uz * 120, d.z + uz * L * 0.5 + ux * 120], [d.x + ux * L, d.z + uz * L]], prize: 500 }); }
    });
    // only the ones that make a good course: a route the router finds, a lap of 0.8-3 km, a sprint of 0.7-3.2 km
    if (!this.G.net) return out;
    return (this.list = out.filter(c => { const r = buildRace(this.G.net, c.wp, { loop: c.kind === 'circuit', laps: c.laps }); if (r.error) return false; const L = r.venue.length; return c.kind === 'circuit' ? L >= 800 && L <= 3000 : L >= 700 && L <= 3200; }));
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
  build(C) {
    const G = this.G, r = buildRace(G.net, C.wp, { loop: C.kind === 'circuit', laps: C.laps, name: C.name, id: C.id });
    if (r.error) return { error: r.error };
    const P = r.venue.line, loop = r.venue.loop, gates = [];
    const ground = (x, z, y) => G.tiles.ground(x, z, y + 2) ?? y;
    const at = i => P[Math.max(0, Math.min(P.length - 1, i))], head = i => { const a = at(i - 2), b = at(i + 2); return Math.atan2(b[2] - a[2], b[0] - a[0]); };
    let since = 0, n = 0, lastHop = 0;
    const add = (i, kind, R, y) => { gates.push({ i, kind, R, x: P[i][0], z: P[i][2], y }); n++; since = 0; };
    // the start: the first line point, gate 0 is the start line
    const start = 3;
    for (let i = start + 6; i < P.length - (loop ? 4 : 1); i++) {
      since += Math.hypot(P[i][0] - P[i - 1][0], P[i][2] - P[i - 1][2]);
      let turn = Math.abs(Math.atan2(Math.sin(head(i + 4) - head(i - 4)), Math.cos(head(i + 4) - head(i - 4))));
      const corner = turn > 0.6 && since > 24, due = since > 62;
      if (!corner && !due) continue;
      const [x, , z] = P[i], gy = ground(x, z, P[i][1]);
      // a tunnel on a straight now and then: three rings 7 m apart
      if (!corner && n % 7 === 4 && i + 6 < P.length) {
        for (let k = 0; k < 3; k++) { const j = i + k * 2; const yy = ground(P[j][0], P[j][2], P[j][1]) + 6; add(j, 'ring', 2.6, yy); }
        i += 4; continue;
      }
      // a rooftop climb every so often (over the tallest roof nearby), else a street gate between the buildings
      const roof = this.roofNear(x, z, 30);
      if (n - lastHop >= 4 && roof > gy + 4) { add(i, 'big', 4.2, roof + 6.5); lastHop = n; continue; }
      const side = this.roofNear(x, z, 4.2);
      let y = gy + 5.8, kind = n % 3 === 2 ? 'square' : 'ring', R = kind === 'square' ? 3.4 : 3.2;
      if (side > gy + 1) { y = side + R + 2.5; kind = 'big'; R = 4.2; }   // (a building in the way: over it)
      if (n % 9 === 6 && roof < gy + 4) { y = gy + 16; kind = 'big'; R = 4.6; }   // (open ground: a high ring)
      add(i, kind, R, y);
    }
    // the finish: back to the start on a circuit (the start gate), or the end of the line
    const endI = loop ? start : P.length - 1;
    const sx = P[start][0], sz = P[start][2], sy = ground(sx, sz, P[start][1]);
    const list = [{ i: start, kind: 'start', R: 3.8, x: sx, z: sz, y: sy + 5 }, ...gates];
    if (!loop) list.push({ i: endI, kind: 'finish', R: 3.8, x: P[endI][0], z: P[endI][2], y: ground(P[endI][0], P[endI][2], P[endI][1]) + 5.5 });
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
  // ------------------------------------------------------------------ the bots' line
  spline(R) {
    // through the pads' take-off point, then every gate centre (round again for each lap on a circuit)
    const pts = [new THREE.Vector3(R.start.x, R.start.y + 2, R.start.z)];
    const G = R.gates, laps = R.laps;
    for (let lap = 0; lap < laps; lap++) for (let k = lap === 0 ? 0 : 0; k < G.length; k++) pts.push(G[k].c.clone());
    if (R.loop) pts.push(G[0].c.clone());
    const curve = new THREE.CatmullRomCurve3(pts, false, 'centripetal');
    const N = Math.max(200, Math.round(curve.getLength() / 1.5)), P = curve.getSpacedPoints(N), S = [0];
    for (let i = 1; i < P.length; i++) S.push(S[i - 1] + P[i].distanceTo(P[i - 1]));
    // the speed allowed by the turns, then limited by braking (backwards) and acceleration (forwards)
    const V = P.map((p, i) => { if (i === 0 || i === P.length - 1) return 21; const a = P[i - 1], b = P[i + 1]; const t1 = this._v.subVectors(p, a), t2 = this._l.subVectors(b, p); const l1 = t1.length(), l2 = t2.length(); const ang = t1.angleTo(t2), k = ang / Math.max(0.3, (l1 + l2) / 2); return Math.min(21, Math.sqrt(15 / Math.max(k, 1e-4))); });
    for (let i = P.length - 2; i >= 0; i--) { const ds = S[i + 1] - S[i]; V[i] = Math.min(V[i], Math.sqrt(V[i + 1] ** 2 + 2 * 15 * ds)); }
    V[0] = 0; for (let i = 1; i < P.length; i++) { const ds = S[i] - S[i - 1]; V[i] = Math.min(V[i], Math.sqrt(V[i - 1] ** 2 + 2 * 10 * ds)); }
    // where along it each gate (each lap) falls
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
    if (!D.deploy()) return;
    const R = this.race = { C, ...B, laps: C.kind === 'circuit' ? C.laps : 1, state: 'countdown', t: -4.6, next: 0, lap: 0, passed: [], bots: [], best: (me.droneRaces || {})[C.id]?.best ?? null };
    R.gates = B.gates.map(g => new Gate(G.scene, g.kind, new THREE.Vector3(g.x, g.y, g.z), g.n, g.R));
    R.total = R.gates.length * R.laps + (R.loop ? 1 : 0);   // (a circuit ends back through the start gate)
    R.line2 = this.spline(R);
    // the pads: you in the middle, two bots each side, 2.4 m apart, a little behind the start gate
    const pad = k => { const x = s.x - Math.cos(s.h) * 4 + side[0] * k * 2.4, z = s.z - Math.sin(s.h) * 4 + side[1] * k * 2.4; return new THREE.Vector3(x, (G.tiles.ground(x, z, s.y + 2) ?? s.y) + 0.09, z); };
    R.pad = pad(0);
    D.p.copy(R.pad); D.v.set(0, 0, 0); D.q.setFromAxisAngle(new THREE.Vector3(0, 1, 0), -s.h - Math.PI / 2); D.yawWant = D.yaw; D.state = 'landed'; D.armed = false;
    if (D.mode === 'CINE' || D.mode === 'NORMAL') D.mode = 'SPORT';
    BOTS.forEach(([name, body, acc], k) => {
      const m = buildDroneModel({ leds: true, shell: body, accent: acc }); m.scale.setScalar(1.24); G.scene.add(m);
      const p0 = pad([-2, -1, 1, 2][k]);
      R.bots.push({ name, model: m, p: p0.clone(), pad: p0, s: 0, v: 0, pace: 0.86 + k * 0.035 + Math.random() * 0.03, done: null, off: new THREE.Vector3((Math.random() - 0.5) * 1.2, (Math.random() - 0.5) * 0.8, 0), motors: [0, 0, 0, 0] });
    });
    this.look();
    this.el.hidden = false; this.q('.drIntro h2').textContent = C.name;
    this.q('.drIntro p').textContent = `${C.kind === 'circuit' ? R.laps + ' laps' : 'Sprint to ' + (C.to || 'the finish')} · ${R.gates.length} gates · ${(R.line2.total / 1000).toFixed(1)} km · 4 AI drones`;
    this.q('.drIntro').hidden = false;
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
      const cnt = this.q('.drCount'); cnt.hidden = n >= 4 || n < 1; if (n < 4 && this._n !== n) { this._n = n; cnt.querySelector('b').textContent = n; cnt.classList.remove('pop'); void cnt.offsetWidth; cnt.classList.add('pop'); G.haptics?.tick?.(); }
      if (R.t >= 0) { R.state = 'racing'; R.t = 0; D.takeoff(); cnt.hidden = false; cnt.querySelector('b').textContent = 'GO!'; cnt.classList.remove('pop'); void cnt.offsetWidth; cnt.classList.add('pop'); G.haptics?.rumble?.(0.5, 0.5, 200); setTimeout(() => { if (this.race === R) cnt.hidden = true; }, 1100); }
    } else if (R.state === 'racing') this.player(dt);
    this.bots(dt);
    this.hud();
  }
  // you: through the next gate (crossing its plane inside the frame, the right way), and bounced off frames
  player(dt) {
    const R = this.race, D = this.G.drone, N = R.gates.length, g = R.gates[R.next], l = g.local(D.p, this._l);
    if (R.prevZ != null && R.prevZ < 0 && l.z >= 0 && g.inside(l)) this.passed();
    R.prevZ = R.gates[R.next].local(D.p, this._l).z;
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
  }
  passed() {
    const R = this.race, N = R.gates.length, G = this.G;
    R.passed.push(R.t); R.lastGate = R.next;
    G.audio?.checkpoint?.(false); G.haptics?.tick?.();
    let lapMsg = null;
    if (R.loop) {
      if (R.next === 0 && R.passed.length > 1) { R.lap++; if (R.lap >= R.laps) return this.finish(); lapMsg = R.lap === R.laps - 1 ? 'FINAL LAP' : `LAP ${R.lap + 1}/${R.laps}`; }
      R.next = (R.next + 1) % N;
    } else {
      if (R.next === N - 1) return this.finish();
      R.next++;
    }
    this.pop(lapMsg ? `${lapMsg} · ${fmt(R.t)}` : `GATE ${R.passed.length}/${R.total} · ${fmt(R.t)}`);
    this.look();
  }
  // the bots along their line
  bots(dt) {
    const R = this.race, L = R.line2, G = this.G, night = U.night.value, cam = G.camera.position;
    for (const b of R.bots) {
      if (R.state === 'racing' && b.done == null) {
        // the speed the line allows here (and a little ahead), at this bot's pace
        const i = this.idx(L, b.s), n = L.V.length - 1, want = Math.max(6, Math.min(L.V[Math.min(n, i + 3)], L.V[Math.min(n, i + 9)])) * b.pace;   // (looking a little ahead; the line's own 0 at the pads isn't a limit)
        b.v += clamp(want - b.v, -15 * dt, 9 * dt); b.s += b.v * dt;
        if (b.s >= L.total - 0.5) { b.s = L.total; b.done = R.t; }
      }
      const i = this.idx(L, b.s), P = L.P, a = P[i], c = P[Math.min(P.length - 1, i + 1)], f = (b.s - L.S[i]) / Math.max(1e-3, (L.S[i + 1] ?? L.S[i]) - L.S[i]);
      const pos = this._p.lerpVectors(a, c, clamp(f, 0, 1));
      if (R.state === 'countdown' || b.s < 6) pos.lerp(b.pad, R.state === 'countdown' ? 1 : 1 - b.s / 6);
      // a little sway off the line, each its own way
      const sway = Math.sin(R.t * 0.7 + b.pace * 40) * 0.5;
      const dir = this._v.subVectors(c, a).normalize();
      pos.x += -dir.z * (b.off.x + sway) * (b.s > 6 ? 1 : 0); pos.z += dir.x * (b.off.x + sway) * (b.s > 6 ? 1 : 0); pos.y += b.off.y * (b.s > 6 ? 1 : 0);
      const acc = (b.v - (b.lastV ?? b.v)) / Math.max(dt, 1e-3); b.lastV = b.v;
      // facing along the line, pitched into the speed and the acceleration, banked into the turn
      const yaw = Math.atan2(-dir.x, -dir.z), pitch = -clamp(b.v * 0.018 + acc * 0.03, -0.35, 0.55);
      const j = Math.min(P.length - 1, i + 6), d2 = this._l.subVectors(P[j], c).normalize(), turn = Math.atan2(dir.x * d2.z - dir.z * d2.x, dir.x * d2.x + dir.z * d2.z);
      b.roll = (b.roll || 0) + (clamp(-turn * b.v * 0.12, -0.7, 0.7) - (b.roll || 0)) * Math.min(1, dt * 4);
      b.model.position.copy(pos); b.p.copy(pos);
      b.model.quaternion.setFromEuler(new THREE.Euler(pitch, yaw, b.roll, 'YXZ'));
      const flying = R.state === 'racing' || b.done != null, th = flying ? 0.55 + clamp(acc / 20, -0.3, 0.4) : 0;
      b.motors.fill(th);
      b.model.userData.spin(b.motors, dt, flying);
      b.model.userData.leds(R.t + b.pace * 10, flying ? 'flying' : 'landed', night, cam);
    }
  }
  idx(L, s) { let lo = 0, hi = L.S.length - 1; while (hi - lo > 1) { const m = (lo + hi) >> 1; if (L.S[m] <= s) lo = m; else hi = m; } return lo; }
  // where you are along the course, comparable with the bots' distance along their line
  progress() {
    const R = this.race, D = this.G.drone, N = R.gates.length, k = R.lap * N + R.next + (R.loop ? 0 : 0);
    const gs = R.line2.gateS[Math.min(R.line2.gateS.length - 1, k)] ?? R.line2.total;
    return gs - D.p.distanceTo(R.gates[R.next].c);
  }
  place() {
    const R = this.race, me = R.done != null ? -R.done : this.progress();
    let p = 1;
    for (const b of R.bots) { if (R.done != null) { if (b.done != null && b.done < R.done) p++; } else if (b.done != null || b.s > me) p++; }
    return p;
  }
  pop(text) { const p = this.q('.drPop'); p.textContent = text; p.hidden = false; p.classList.remove('show'); void p.offsetWidth; p.classList.add('show'); clearTimeout(this._pt); this._pt = setTimeout(() => { p.hidden = true; }, 1800); }
  resetToGate() {
    const R = this.race, D = this.G.drone; if (!R || R.state !== 'racing') return;
    const g = R.gates[R.lastGate ?? 0], next = R.gates[R.next];
    D.p.copy(g.c).addScaledVector(g.n, 1.5); D.v.set(0, 0, 0); D.w.set(0, 0, 0);
    const dir = this._v.subVectors(next.c, D.p); D.q.setFromAxisAngle(new THREE.Vector3(0, 1, 0), Math.atan2(-dir.x, -dir.z)); D.yawWant = D.yaw;
    if (D.state !== 'flying') { D.state = 'landed'; D.broken = false; D.takeoff(); }
    R.prevZ = null; this.G.hud.toast('Back at the last gate', 1.2);
  }
  // ------------------------------------------------------------------ the screen
  hud() {
    const R = this.race, G = this.G, q = s => this.q(s), N = R.gates.length;
    const pl = R.state === 'racing' ? this.place() : 0;
    q('.drPos b').textContent = pl ? pl + (['th', 'st', 'nd', 'rd'][pl] || 'th') : '-';
    q('.drGate').textContent = `${Math.min(R.total, R.passed.length + (R.state === 'racing' ? 1 : 0))}/${R.total}`;
    q('.drLapSeg').hidden = !R.loop; q('.drLap').textContent = `${Math.min(R.laps, R.lap + 1)}/${R.laps}`;
    q('.drTime').textContent = fmt(Math.max(0, R.t));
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
      c.shadowBlur = 0; c.font = '800 13px system-ui'; c.textAlign = 'center'; c.fillStyle = '#fff'; c.fillText(`${Math.round(d)} m`, x, y + k + 16);
    } else {
      if (behind) { x = W - x; y = H - y; }
      const cx = W / 2, cy = H / 2, a = Math.atan2(y - cy, x - cx), ex = cx + Math.cos(a) * (W / 2 - 46), ey = cy + Math.sin(a) * (H / 2 - 46);
      c.translate(ex, ey); c.rotate(a); c.beginPath(); c.moveTo(16, 0); c.lineTo(-10, -12); c.lineTo(-4, 0); c.lineTo(-10, 12); c.closePath(); c.fill(); c.stroke();
      c.rotate(-a); c.shadowBlur = 0; c.font = '800 12px system-ui'; c.textAlign = 'center'; c.fillStyle = '#fff'; c.fillText(`${Math.round(d)} m`, 0, 28);
    }
    c.restore();
  }
  // ------------------------------------------------------------------ the end
  finish() {
    const R = this.race, G = this.G, me = G.brothers.me; R.done = R.t; R.state = 'finished';
    // the bots still flying: finished at their pace from where they are
    for (const b of R.bots) if (b.done == null) b.done = R.t * R.line2.total / Math.max(1, b.s);
    const ranked = [{ name: 'You', done: R.done, me: true }, ...R.bots.map(b => ({ name: b.name, done: b.done }))].sort((a, b) => a.done - b.done);
    const place = ranked.findIndex(r => r.me) + 1, prize = place === 1 ? R.C.prize : place === 2 ? Math.round(R.C.prize * 0.4) : place === 3 ? Math.round(R.C.prize * 0.2) : 0;
    if (prize) me.cash = (me.cash ?? 1500) + prize;
    const rec = ((me.droneRaces ||= {})[R.C.id] ||= { best: null, wins: 0 }); if (place === 1) rec.wins++;
    const newBest = rec.best == null || R.done < rec.best; if (newBest) rec.best = +R.done.toFixed(2);
    G.save?.now?.(); G.audio?.raceFinish?.(place); G.racing?.fx?.flag?.wave?.('chequered');
    const box = this.q('.drResults'), medal = p => p === 1 ? 'gold' : p === 2 ? 'silver' : p === 3 ? 'bronze' : '';
    box.innerHTML = `<div class="rsHead ${medal(place)}"><b>${place}<sup>${['th', 'st', 'nd', 'rd'][place] || 'th'}</sup></b><div><small>${place === 1 ? 'YOU WON' : 'FINISHED'}</small><h3>${R.C.name}</h3></div></div>
      <ol>${ranked.map((r, k) => `<li class="${r.me ? 'me' : ''}"><em class="${medal(k + 1)}">${k + 1}</em><span>${r.name}</span><b>${fmt(r.done)}</b></li>`).join('')}</ol>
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
    this.race = null; this.el.hidden = true; this._n = null;
    this.q('.drResults').hidden = true; this.q('.drCount').hidden = true; this.q('.drIntro').hidden = true;
    const cv = this.q('.drMark'); cv.getContext('2d').clearRect(0, 0, cv.width, cv.height);
    if ((why === 'quit' || why === 'done') && G.drone.active) G.drone.pack();
  }
}
