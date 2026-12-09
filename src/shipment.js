// (v1.5.3) SHIPMENT: a 4v4 mini-game in the container maze at North Bay Container Port (port.js). Walk up to the
// terminal by the gate (or the developer menu's Shipment row), pick a mode, a side and how good the other players are,
// and you're one of a squad of four against four. The other seven are the owner's Meshy soldier
// (www/characters/soldier.glb: tools/characters/soldier_blender.py, a carbine in his hands, his own walk and run and
// Cal's stand, sprint, crouches, hit and deaths with the rifle held), each with a mind of his own:
//   · he finds his way through the maze (A* over a half-metre grid laid out from the containers' footprints, the path
//     pulled straight where the line is clear), runs between cover and slows to a walk, rifle up, near the enemy
//   · he sees you down a clear line (the stacks block it) in front of him, or hears you fire, or hears footsteps up
//     close; takes a moment to react (more for a Recruit, less for a Veteran) and fires in bursts, crouching
//     sometimes; hit, he flinches; how often he hits falls off with distance and if you're moving or crouched
//   · his squad shares what it knows (where they last saw you), so they hunt, flank and push the objective
// Modes:
//   Team Deathmatch  first squad to 40 kills (or the most in 10 minutes); back in 3 s, at a spawn away from the enemy
//   Search & Destroy rounds, one life each: the attackers plant a bomb at A (the maze) or B (the storage blocks), the
//                    defenders stop them or defuse it; first to 4 rounds, the sides swap at half time
//   Kill Confirmed   a kill drops dog tags: pick up the enemy's to score, your own squad's to deny it; first to 30
// And the rest: a score bar and timer, a killfeed, hit markers, medals (first blood, double and triple kills, a
// headshot, a longshot, revenge, a bomb planted or defused), killstreaks (3: a UAV shows the enemy on your minimap;
// 5: an airstrike: the fighter jet comes in low and the bombs walk across where they are; 7: an attack helicopter
// circles the yard and picks them off), the enemy's UAV against you, a minimap of the yard (the stacks, the sites,
// your squad, the enemy when they fire or a UAV is up), a scoreboard, spawn protection, health that comes back fast,
// cash and a result at the end. You play it in first person (as you left it when you go back out).
import * as THREE from 'three/webgpu';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
import { clone as skClone } from 'three/addons/utils/SkeletonUtils.js';
import { PORT, layoutOf } from './port.js';
import { ShipStreaks, STREAKS } from './shipStreaks.js';
import { ShipAI } from './shipAI.js';

export const MODES = {
  tdm: { name: 'Team Deathmatch', short: 'TDM', goal: 40, time: 600, respawn: 3, blurb: 'First squad to 40 kills' },
  snd: { name: 'Search & Destroy', short: 'S&D', goal: 4, time: 90, blurb: 'One life a round · plant or defuse the bomb · first to 4' },
  kc: { name: 'Kill Confirmed', short: 'KC', goal: 30, time: 600, respawn: 3, blurb: 'Collect the enemy’s dog tags · deny your squad’s' },
};
export const SKILL = {
  recruit: { name: 'Recruit', react: 0.85, acc: 0.6, burst: 0.7 },
  regular: { name: 'Regular', react: 0.5, acc: 1, burst: 1 },
  veteran: { name: 'Veteran', react: 0.3, acc: 1.35, burst: 1.2 },
};
export const TEAMS = [
  { name: 'Task Force', color: '#46a6ff', tint: 0xb4c6e6 },
  { name: 'Outlanders', color: '#ff5340', tint: 0xe8c49a },
];
const CALLSIGNS = ['Rook', 'Kestrel', 'Havoc', 'Brick', 'Jinx', 'Sparrow', 'Tank', 'Moth', 'Diesel', 'Nomad', 'Rusty', 'Flint', 'Vex', 'Badger', 'Cobalt', 'Wren'];
const CELL = 0.5, AGENT = 0.42;
const RUN = 4.3, WALK = 1.9, CROUCH = 1.0, SPRINT = 5.6;
// (v1.6.4) the ground speed each clip's planted feet move at (measured off the clips), so the feet keep up with the
// body: the sprint clip's short hunched stride only covers 3 m/s, and at a sprint's 5.6 the men skated along on it,
// so the run, at its own pace sped up, carries the sprint too
// (v1.6.4) where each death clip's legs give way (go, s) and where its lying pose ends before the stand-up key (end, s)
const DEATH_CLIP = { death: { go: 1.0, end: 2.9 }, death_back: { go: 1.15, end: 4.45 } };
const CLIP_SPEED = { walk: 1.25, run: 3.7, crouch_walk: 0.42 };
const SEE = 72, FOV = Math.cos(1.15), HEAR_SHOT = 32, HEAR_STEP = 6;
const DMG = 26, HEAD = 2.3, RPM = 760;
const PLANT = 4, DEFUSE = 6, FUSE = 35;
const clamp = (x, a, b) => x < a ? a : x > b ? b : x;
const wrap = a => Math.atan2(Math.sin(a), Math.cos(a));
const _v = new THREE.Vector3(), _w = new THREE.Vector3(), _o = new THREE.Vector3(), _d = new THREE.Vector3(), _a = new THREE.Vector3(), _b = new THREE.Vector3();
const _box = new THREE.Box3(), _m4 = new THREE.Matrix4();
const wrapA = a => Math.atan2(Math.sin(a), Math.cos(a));
// (v1.6.4) the carbine's axes in its own frame: the longest (the barrel), the thinnest (across it)
function gunAxes(gun) {
  const box = new THREE.Box3(), inv = new THREE.Matrix4().copy(gun.matrixWorld).invert(), m = new THREE.Matrix4();
  gun.updateMatrixWorld(true);
  gun.traverse(n => { if (!n.isMesh || !n.geometry) return; n.geometry.boundingBox || n.geometry.computeBoundingBox(); box.union(n.geometry.boundingBox.clone().applyMatrix4(m.multiplyMatrices(inv, n.matrixWorld))); });
  const e = box.isEmpty() ? [1, 0.2, 0.1] : [box.max.x - box.min.x, box.max.y - box.min.y, box.max.z - box.min.z];
  const long = e.indexOf(Math.max(...e)), thin = e.indexOf(Math.min(...e));
  return { long, thin: thin === long ? (long + 1) % 3 : thin };
}
// lying on its side: the barrel level at yaw `yaw`, its thinnest axis straight up
function restQuat(ax, yaw) {
  const A = ax || { long: 2, thin: 0 }, img = [null, null, null];
  img[A.long] = new THREE.Vector3(Math.cos(yaw), 0, Math.sin(yaw)); img[A.thin] = new THREE.Vector3(0, 1, 0);
  const k = 3 - A.long - A.thin; img[k] = (A.long + 1) % 3 === A.thin ? img[A.long].clone().cross(img[A.thin]) : img[A.thin].clone().cross(img[A.long]);
  return new THREE.Quaternion().setFromRotationMatrix(_m4.makeBasis(img[0], img[1], img[2]));
}

// ---------------------------------------------------------------- the yard as a grid (the port's own u, v frame)
export class YardGrid {
  constructor(footprints, toUV, site = PORT) {
    const W2 = site.W / 2, D2 = site.D / 2;
    this.u0 = -W2 + 0.5; this.u1 = W2 - 0.5; this.v0 = -D2 + 3; this.v1 = D2 - 0.6;
    this.nu = Math.ceil((this.u1 - this.u0) / CELL); this.nv = Math.ceil((this.v1 - this.v0) / CELL);
    const N = this.nu * this.nv;
    this.block = new Uint8Array(N);     // where a soldier can't stand (the footprints grown by his radius)
    this.top = new Float32Array(N);     // how high whatever stands in the cell is (for the lines of sight)
    this.boxes = [];
    for (const f of footprints) {
      const P = f.pts; let a = 1e9, b = -1e9, c = 1e9, d = -1e9;
      for (let k = 0; k < 4; k++) { const [u, v] = toUV(P[k * 2], P[k * 2 + 1]); a = Math.min(a, u); b = Math.max(b, u); c = Math.min(c, v); d = Math.max(d, v); }
      const h = f.top - site.padY; this.boxes.push([a, b, c, d, h]);
      this.fill(a - AGENT, b + AGENT, c - AGENT, d + AGENT, (i) => { this.block[i] = 1; });
      this.fill(a, b, c, d, (i) => { this.top[i] = Math.max(this.top[i], h); });
    }
    // the edges of the yard: the fence, the quay's edge
    for (let i = 0; i < this.nu; i++) for (const j of [0, this.nv - 1]) this.block[j * this.nu + i] = 1;
    for (let j = 0; j < this.nv; j++) for (const i of [0, this.nu - 1]) this.block[j * this.nu + i] = 1;
    this.heap = new Int32Array(N); this.g = new Float32Array(N); this.from = new Int32Array(N); this.mark = new Uint32Array(N); this.gen = 0; this.closed = new Uint32Array(N);
  }
  fill(a, b, c, d, f) {
    const i0 = Math.max(0, Math.floor((a - this.u0) / CELL)), i1 = Math.min(this.nu - 1, Math.floor((b - this.u0) / CELL));
    const j0 = Math.max(0, Math.floor((c - this.v0) / CELL)), j1 = Math.min(this.nv - 1, Math.floor((d - this.v0) / CELL));
    for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) f(j * this.nu + i);
  }
  cell(u, v) { const i = Math.floor((u - this.u0) / CELL), j = Math.floor((v - this.v0) / CELL); return i < 0 || j < 0 || i >= this.nu || j >= this.nv ? -1 : j * this.nu + i; }
  center(c) { return [this.u0 + (c % this.nu + 0.5) * CELL, this.v0 + (Math.floor(c / this.nu) + 0.5) * CELL]; }
  free(u, v) { const c = this.cell(u, v); return c >= 0 && !this.block[c]; }
  inside(u, v) { return u > this.u0 + 0.6 && u < this.u1 - 0.6 && v > this.v0 + 0.6 && v < this.v1 - 0.6; }
  // the nearest free cell to (u, v)
  nearestFree(u, v) {
    const c0 = this.cell(clamp(u, this.u0 + 1, this.u1 - 1), clamp(v, this.v0 + 1, this.v1 - 1));
    if (c0 >= 0 && !this.block[c0]) return this.center(c0);
    for (let r = 1; r < 40; r++) for (let dj = -r; dj <= r; dj++) for (let di = -r; di <= r; di++) {
      if (Math.max(Math.abs(di), Math.abs(dj)) !== r) continue;
      const i = (c0 % this.nu) + di, j = Math.floor(c0 / this.nu) + dj;
      if (i < 0 || j < 0 || i >= this.nu || j >= this.nv) continue;
      const c = j * this.nu + i; if (!this.block[c]) return this.center(c);
    }
    return [u, v];
  }
  // a clear line across the ground (walkable: no blocked cell on it)
  walkLine(u0, v0, u1, v1, occupied) {
    const L = Math.hypot(u1 - u0, v1 - v0), n = Math.ceil(L / (CELL * 0.5));
    for (let k = 1; k < n; k++) { const t = k / n, c = this.cell(u0 + (u1 - u0) * t, v0 + (v1 - v0) * t); if (c < 0 || this.block[c] || occupied?.has(c)) return false; }
    return true;
  }
  // a clear line of sight from a height h0 to h1 (above the quay): nothing taller than the line on the way
  sight(u0, v0, h0, u1, v1, h1) {
    const L = Math.hypot(u1 - u0, v1 - v0), n = Math.ceil(L / 0.3);
    for (let k = 1; k < n; k++) {
      const t = k / n, c = this.cell(u0 + (u1 - u0) * t, v0 + (v1 - v0) * t);
      if (c >= 0 && this.top[c] > h0 + (h1 - h0) * t) return false;
    }
    return true;
  }
  // A* from one point to another; the path pulled straight; [[u, v], ...] or null
  path(u0, v0, u1, v1, occupied) {
    const s = this.cell(...this.nearestFree(u0, v0)), e = this.cell(...this.nearestFree(u1, v1));
    if (s < 0 || e < 0) return null;
    if (s === e) return [this.center(e)];
    const nu = this.nu, G = this.g, F = this.from, M = this.mark, C = this.closed, H = this.heap, gen = ++this.gen;
    const ei = e % nu, ej = Math.floor(e / nu);
    const hf = c => { const di = Math.abs(c % nu - ei), dj = Math.abs(Math.floor(c / nu) - ej); return (di + dj + (1.4142 - 2) * Math.min(di, dj)); };
    const fs = new Float32Array(0); void fs;
    let n = 0; const fv = this._fv || (this._fv = new Float32Array(this.g.length));
    const push = c => { let i = n++; H[i] = c; while (i > 0) { const p = (i - 1) >> 1; if (fv[H[p]] <= fv[c]) break; H[i] = H[p]; i = p; } H[i] = c; };
    const pop = () => { const top = H[0], last = H[--n]; let i = 0; for (;;) { let l = i * 2 + 1; if (l >= n) break; if (l + 1 < n && fv[H[l + 1]] < fv[H[l]]) l++; if (fv[H[l]] >= fv[last]) break; H[i] = H[l]; i = l; } H[i] = last; return top; };
    G[s] = 0; M[s] = gen; F[s] = -1; fv[s] = hf(s); push(s);
    let found = false, iter = 0;
    while (n > 0 && iter++ < 40000) {
      const c = pop(); if (C[c] === gen) continue; C[c] = gen;
      if (c === e) { found = true; break; }
      const ci = c % nu, cj = Math.floor(c / nu);
      for (let dj = -1; dj <= 1; dj++) for (let di = -1; di <= 1; di++) {
        if (!di && !dj) continue;
        const i = ci + di, j = cj + dj; if (i < 0 || j < 0 || i >= nu || j >= this.nv) continue;
        const q = j * nu + i; if (this.block[q] || C[q] === gen) continue;
        if (di && dj && (this.block[cj * nu + i] || this.block[j * nu + ci])) continue;   // (no cutting a corner)
        const g = G[c] + (di && dj ? 1.4142 : 1) + (occupied?.has(q) ? 2 : 0);
        if (M[q] !== gen || g < G[q]) { M[q] = gen; G[q] = g; F[q] = c; fv[q] = g + hf(q); push(q); }
      }
    }
    if (!found) return null;
    const raw = []; for (let c = e; c !== -1; c = F[c]) raw.push(this.center(c));
    raw.reverse();
    // pulled straight: from each point, on to the furthest one in a clear line
    const out = []; let k = 0;
    while (k < raw.length - 1) {
      let best = k + 1;
      for (let m = Math.min(raw.length - 1, k + 40); m > k + 1; m--) if (this.walkLine(raw[k][0], raw[k][1], raw[m][0], raw[m][1], occupied)) { best = m; break; }
      out.push(raw[best]); k = best;
    }
    return out;
  }
}

// ---------------------------------------------------------------- the game
export class Shipment {
  constructor(G) {
    this.G = G; this.active = false; this.state = 'off';
    this.bots = []; this.tags = []; this.feed = []; this.pops = [];
    this.loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
    this.opts = { mode: 'tdm', team: 0, skill: 'regular' };
    this.terminal = null;
    this.site = PORT; this.grids = {};   // (v1.7.15: the yard you're playing at, or the nearest: five of them now, port.js)
    this.streaks = new ShipStreaks(this);   // (v1.5.7) the killstreaks you fly (shipStreaks.js)
  }
  // port frame <-> the world
  toWorld(u, v) { const s = this.site; return [s.cx + s.ax[0] * u - s.ay[0] * v, s.cz + s.ax[1] * u - s.ay[1] * v]; }
  toUV(x, z) { const s = this.site, dx = x - s.cx, dz = z - s.cz; return [dx * s.ax[0] + dz * s.ax[1], -(dx * s.ay[0] + dz * s.ay[1])]; }
  // (v1.7.15) the layout of the yard you're at: where the bomb sites are, which end the maze is
  get L() { return layoutOf(this.site); }
  get SITES() { return this.L.sites; }
  portOf(site) { return (this.G.ports || [this.G.port]).find(p => p?.site === site) || null; }
  // the nearest yard to (x, z) (not while a match is on)
  nearestSite(x, z) {
    let best = this.site, bd = 1e18;
    for (const p of this.G.ports || [this.G.port]) { if (!p) continue; const d = (p.site.cx - x) ** 2 + (p.site.cz - z) ** 2; if (d < bd) { bd = d; best = p.site; } }
    return best;
  }
  useSite(site) { if (this.active || site === this.site) return; this.site = site; this.grid = null; this.spawnPts = null; }
  gridReady() {
    if (!this.grid) {
      const fp = this.portOf(this.site)?.footprints; if (!fp) return null;
      this.grid = this.grids[this.site.id] ||= new YardGrid(fp, (x, z) => this.toUV(x, z), this.site);
    }
    return this.grid;
  }
  // ---------------------------------------------------------------- the terminal by the gate (interiors.js asks)
  termPos() { return this.toWorld(10.5, this.site.D / 2 + 2.6); }   // (outside the fence, beside the gate)
  promptFor(me) {
    if (me.vehicle) return null;
    if (this.active) {
      const P = this.plantPrompt(me); if (P) return P;
      return null;
    }
    this.useSite(this.nearestSite(me.x, me.z));
    const [x, z] = this.termPos();
    if (Math.hypot(me.x - x, me.z - z) < 2.4) return { text: 'SHIPMENT · 4v4 mini-game', act: 'shipment' };
    return null;
  }
  act(p) {
    if (p.act === 'shipment') { this.openMenu(); return true; }
    if (p.act === 'snd-plant' || p.act === 'snd-defuse') { this.startPlant(p.act === 'snd-plant'); return true; }
    return false;
  }
  // the marker: a lit ring on the ground and a sign over it (built when the port's near)
  updateTerminal() {
    const G = this.G, c0 = G.camera.position;
    this.useSite(this.nearestSite(c0.x, c0.z));
    const [x, z] = this.termPos(), c = c0, near = Math.hypot(c.x - x, c.z - z) < 300;
    if (!near && !this.terminal) return;
    if (!this.terminal) {
      const g = new THREE.Group();
      const ring = new THREE.Mesh(new THREE.RingGeometry(1.1, 1.45, 40).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0xffb020, transparent: true, opacity: 0.75, depthWrite: false, blending: THREE.AdditiveBlending }));
      ring.position.y = 0.06; g.add(ring);
      const cv = document.createElement('canvas'); cv.width = 512; cv.height = 192; const x2 = cv.getContext('2d');
      x2.fillStyle = 'rgba(14,18,22,.92)'; x2.fillRect(0, 0, 512, 192); x2.strokeStyle = '#ffb020'; x2.lineWidth = 8; x2.strokeRect(6, 6, 500, 180);
      x2.fillStyle = '#ffb020'; x2.font = 'bold 92px Arial Black, Arial, sans-serif'; x2.textAlign = 'center'; x2.fillText('SHIPMENT', 256, 104);
      x2.fillStyle = '#e8edf2'; x2.font = 'bold 40px Arial, sans-serif'; x2.fillText('4v4 · TDM · S&D · KC', 256, 158);
      const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace;
      const sign = new THREE.Mesh(new THREE.PlaneGeometry(2.4, 0.9), new THREE.MeshBasicMaterial({ map: tex, side: THREE.DoubleSide }));
      sign.position.y = 2.6; g.add(sign);
      const post = new THREE.Mesh(new THREE.BoxGeometry(0.12, 2.2, 0.12), new THREE.MeshStandardMaterial({ color: 0x30353a, roughness: 0.6, metalness: 0.5 }));
      post.position.y = 1.1; g.add(post);
      g.position.set(x, this.site.padY, z); this.terminal = { g, ring, sign };
      G.scene.add(g);
    }
    const T = this.terminal; T.g.visible = near && !this.active;
    if (T.g.visible) { T.g.position.x = x; T.g.position.z = z; T.g.position.y = (G.tiles.ground(x, z) ?? this.site.padY); T.ring.material.opacity = 0.5 + 0.3 * Math.sin((G.time || 0) * 3); T.sign.lookAt(c.x, T.sign.getWorldPosition(_v).y, c.z); }
  }
  // ---------------------------------------------------------------- the menu
  css() {
    if (document.getElementById('shipCss')) return;
    const s = document.createElement('style'); s.id = 'shipCss';
    s.textContent = `
#shipMenu{position:fixed;inset:0;background:radial-gradient(ellipse at 50% 30%,rgba(30,38,46,.92),rgba(6,8,10,.97));z-index:60;display:flex;align-items:center;justify-content:center;font-family:'Arial Narrow',Arial,sans-serif;color:#e9eef2}
#shipMenu .box{width:min(760px,94vw);max-height:92vh;overflow:auto;padding:22px 26px;border:1px solid rgba(255,176,32,.5);background:rgba(10,13,16,.75);box-shadow:0 0 60px rgba(0,0,0,.6)}
#shipMenu h1{margin:0;font:900 44px 'Arial Black',Arial,sans-serif;letter-spacing:4px;color:#ffb020}#shipMenu h1 small{font-size:16px;color:#9aa6b0;letter-spacing:2px;margin-left:10px}
#shipMenu h2{font-size:13px;letter-spacing:3px;color:#9aa6b0;margin:16px 0 6px;text-transform:uppercase}
#shipMenu .row{display:flex;gap:8px;flex-wrap:wrap}
#shipMenu button{flex:1;min-width:150px;padding:12px 10px;border:1px solid #39424b;background:#161b20;color:#e9eef2;font:700 16px Arial,sans-serif;text-align:left;cursor:pointer}
#shipMenu button small{display:block;font-weight:400;font-size:12px;color:#8e9aa4;margin-top:4px}
#shipMenu button.on{border-color:#ffb020;background:#2a2312;box-shadow:inset 0 0 0 1px #ffb020}
#shipMenu .go{display:flex;gap:10px;margin-top:18px}#shipMenu .go button{text-align:center;font-size:20px;letter-spacing:2px}
#shipMenu .go .start{background:#ffb020;color:#111;border-color:#ffb020}
#shipHud{position:fixed;inset:0;pointer-events:none;z-index:30;font-family:'Arial Narrow',Arial,sans-serif;color:#fff;text-shadow:0 1px 2px #000}
#shipHud .bar{position:absolute;top:8px;left:50%;transform:translateX(-50%);display:flex;align-items:stretch;gap:0;font:800 20px Arial,sans-serif}
#shipHud .bar>div{padding:4px 12px;background:rgba(8,10,12,.88)}#shipHud .bar .t{min-width:70px;text-align:center;color:#ffd27a}
#shipHud .bar .s0{border-bottom:3px solid ${TEAMS[0].color}}#shipHud .bar .s1{border-bottom:3px solid ${TEAMS[1].color}}
#shipHud .alive{position:absolute;top:44px;left:50%;transform:translateX(-50%);font-size:14px;letter-spacing:3px;background:rgba(8,10,12,.55);padding:2px 10px}
#shipHud .feed{position:absolute;top:96px;right:10px;display:flex;flex-direction:column;align-items:flex-end;gap:3px;font:700 14px Arial,sans-serif}
#shipHud .feed div{background:rgba(8,10,12,.6);padding:3px 8px}
#shipHud .pops{position:absolute;top:58%;left:50%;transform:translateX(-50%);display:flex;flex-direction:column;align-items:center;gap:2px}
#shipHud .pops div{font:900 18px Arial,sans-serif;color:#ffe08a;animation:shipPop 1.6s ease-out forwards}
#shipHud .pops div.medal{font-size:22px;color:#fff;letter-spacing:2px}
@keyframes shipPop{0%{opacity:0;transform:scale(1.4)}12%{opacity:1;transform:scale(1)}80%{opacity:1}100%{opacity:0;transform:translateY(-14px)}}
#shipHud .msg{position:absolute;top:24%;left:50%;transform:translateX(-50%);font:900 34px 'Arial Black',Arial,sans-serif;letter-spacing:3px;text-align:center}
#shipHud .msg small{display:block;font:700 16px Arial,sans-serif;letter-spacing:1px;color:#cfd6dc;margin-top:6px}
#shipHud .prog{position:absolute;top:64%;left:50%;transform:translateX(-50%);width:240px;height:12px;background:rgba(0,0,0,.6);border:1px solid #ffb020}
#shipHud .prog i{display:block;height:100%;background:#ffb020;width:0}
#shipHud .snd{position:absolute;left:50%;top:50%;width:0;height:0}
#shipHud .snd i{position:absolute;left:-26px;top:-16px;width:52px;height:32px;filter:drop-shadow(0 0 4px rgba(255,40,20,.9));background:radial-gradient(ellipse at 50% 100%,rgba(255,60,40,.95),rgba(255,60,40,0) 70%);clip-path:polygon(0 100%,50% 0,100% 100%,50% 70%);transform-origin:26px 16px}
#shipHud .streak{position:absolute;top:244px;left:12px;font:700 13px Arial,sans-serif;background:rgba(8,10,12,.55);padding:4px 8px;line-height:1.5}
#shipHud .streak b{color:#ffb020}
#shipHud .btns{position:absolute;top:206px;left:12px;display:flex;gap:6px;pointer-events:auto}
#shipHud .btns button{background:rgba(8,10,12,.7);border:1px solid #4b555e;color:#fff;font:700 12px Arial,sans-serif;padding:6px 9px;letter-spacing:1px}
#shipBoard{position:fixed;left:50%;top:50%;transform:translate(-50%,-50%);z-index:61;min-width:min(620px,94vw);background:rgba(8,10,12,.92);border:1px solid #39424b;font:700 14px Arial,sans-serif;color:#e9eef2;padding:14px 18px;pointer-events:auto}
#shipBoard h3{margin:0 0 8px;font:900 22px 'Arial Black',Arial,sans-serif;letter-spacing:2px}
#shipBoard table{width:100%;border-collapse:collapse;margin-bottom:8px}#shipBoard td,#shipBoard th{padding:4px 6px;text-align:right}#shipBoard td:first-child,#shipBoard th:first-child{text-align:left}
#shipBoard tr.me td{color:#ffd27a}#shipBoard th{color:#8e9aa4;font-size:12px;letter-spacing:1px}
#shipBoard .go{display:flex;gap:8px;margin-top:10px}#shipBoard .go button{flex:1;padding:10px;font:800 16px Arial,sans-serif;border:1px solid #39424b;background:#161b20;color:#fff}#shipBoard .go .start{background:#ffb020;color:#111;border-color:#ffb020}
`;
    document.head.appendChild(s);
  }
  openMenu() {
    this.css(); if (document.getElementById('shipMenu')) return;
    const G = this.G, o = this.opts, el = document.createElement('div'); el.id = 'shipMenu'; el.dataset.pad = 'menu';   // (v1.6.4: the controller drives it: controller.js panel)
    const opt = (group, key, label, sub) => `<button data-g="${group}" data-k="${key}" class="${String(o[group]) === String(key) ? 'on' : ''}">${label}<small>${sub}</small></button>`;
    el.innerHTML = `<div class="box"><h1>SHIPMENT<small>${String(this.site.name).toUpperCase()} · 4v4</small></h1>
      <h2>Mode</h2><div class="row">${Object.entries(MODES).map(([k, m]) => opt('mode', k, m.name, m.blurb)).join('')}</div>
      <h2>Your squad</h2><div class="row">${TEAMS.map((t, i) => opt('team', i, `<span style="color:${t.color}">■</span> ${t.name}`, i ? 'The storage blocks end' : 'The maze end')).join('')}</div>
      <h2>The other players</h2><div class="row">${Object.entries(SKILL).map(([k, s]) => opt('skill', k, s.name, k === 'recruit' ? 'Slow to react, poor shots' : k === 'regular' ? 'A fair fight' : 'Quick and deadly')).join('')}</div>
      <div class="go"><button class="leave">BACK</button><button class="start">DEPLOY</button></div></div>`;
    el.addEventListener('click', e => {
      const b = e.target.closest('button'); if (!b) return;
      if (b.dataset.g) { o[b.dataset.g] = b.dataset.g === 'team' ? +b.dataset.k : b.dataset.k; el.querySelectorAll(`button[data-g="${b.dataset.g}"]`).forEach(x => x.classList.toggle('on', x === b)); G.audio?.tap?.('tile', 0.15, 2); return; }
      if (b.classList.contains('leave')) { el.remove(); return; }
      if (b.classList.contains('start')) { el.remove(); this.start(o); }
    });
    document.body.appendChild(el);
    el.querySelector('.start')?.focus({ preventScroll: true });   // (on a pad, Cross straight away deploys as last time)
  }
  // ---------------------------------------------------------------- loading the soldier
  loadSoldier() {
    if (this.tpl) return Promise.resolve(this.tpl);
    return this._load ||= new Promise((ok, no) => this.loader.load('characters/soldier.glb', g => {
      g.scene.traverse(n => { if (n.isMesh) { n.castShadow = true; n.receiveShadow = false; n.frustumCulled = false; } });
      this.tpl = g; ok(g);
    }, undefined, no));
  }
  makeBody(team, tint) {   // (v1.7.15: tint: a colour of its own, not a squad's: Trevor's security guards, trevor.js)
    const tpl = this.tpl, root = skClone(tpl.scene);
    const mats = this._mats ||= {};
    const rifleNode = root.getObjectByName('rifle'), inRifle = n => { for (let q = n; q; q = q.parent) if (q === rifleNode) return true; return false; };
    root.traverse(n => {
      if (!n.isMesh || inRifle(n)) return;   // (the carbine keeps its own gunmetal: a mesh of several parts is a group under it)
      const key = n.material.uuid + ':' + (tint ?? team);
      if (!mats[key]) { const m = n.material.clone(); m.color = new THREE.Color(tint ?? TEAMS[team].tint); mats[key] = m; }
      n.material = mats[key];
    });
    // (v1.6.4) the death clips' last key is the standing pose again: clamped there, a body sat back up at the end
    if (!tpl._trimmed) { tpl._trimmed = true; for (const c of tpl.animations) { const end = DEATH_CLIP[c.name]?.end; if (end) c.duration = Math.min(c.duration, end); } }
    const mixer = new THREE.AnimationMixer(root), acts = {};
    for (const c of tpl.animations) { const a = mixer.clipAction(c); acts[c.name] = a; if (/death|hit/.test(c.name)) { a.setLoop(THREE.LoopOnce); a.clampWhenFinished = true; } }
    const rifle = root.getObjectByName('rifle'), spine = root.getObjectByName('mixamorig:Spine1') || root.getObjectByName('mixamorigSpine1');
    // (v1.6.4) where the carbine sits in his hands, to put it back after he's dropped it dead (gunRest: how it lies)
    const gunHome = rifle ? { parent: rifle.parent, p: rifle.position.clone(), q: rifle.quaternion.clone(), s: rifle.scale.clone() } : null;
    if (rifle && !this._gunAxes) this._gunAxes = gunAxes(rifle);
    // a marker over a squad mate's head
    let tag = null;
    if (team === this.myTeam) {
      tag = new THREE.Sprite(new THREE.SpriteMaterial({ map: this.tagTex(), color: TEAMS[team].color, depthTest: false, transparent: true }));
      tag.scale.set(0.35, 0.35, 1); tag.position.y = 2.05; tag.renderOrder = 10; root.add(tag);
    }
    this.G.scene.add(root);
    return { root, mixer, acts, rifle, spine, tag, cur: null, gunHome };
  }
  tagTex() {
    if (this._tagTex) return this._tagTex;
    const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d');
    x.fillStyle = '#fff'; x.beginPath(); x.moveTo(32, 58); x.lineTo(8, 14); x.lineTo(56, 14); x.closePath(); x.fill();
    return (this._tagTex = new THREE.CanvasTexture(c));
  }
  // ---------------------------------------------------------------- start / end
  async start(o) {
    const G = this.G, me = G.brothers.me;
    if (this.active) this.end(true);
    if (!this.gridReady()) { G.hud?.toast?.('The port isn’t ready yet'); return; }
    G.hud?.toast?.('Deploying…', 2);
    try { await this.loadSoldier(); } catch (e) { console.warn('Soldier load failed', e); G.hud?.toast?.('Couldn’t load the soldiers'); return; }
    if (me.vehicle) { const v = G.brothers.vehicleOf(me); if (v) { v.player = false; v.parked = true; v.sp = 0; } me.vehicle = null; }
    const C = G.combat, B = G.brothers;
    this.saved = { x: me.x, z: me.z, weapon: B.b[B.active].weapon || null, foot: B.cam.foot, hp: me.hp };
    G.wanted?.clear?.(null);
    this.opts = { ...o }; this.mode = MODES[o.mode]; this.skill = SKILL[o.skill]; this.myTeam = o.team;
    this.active = true; this.state = 'live'; this.t = 0; this.score = [0, 0]; this.round = 0; this.rounds = [0, 0];
    this.attack = 0;      // (S&D: which team attacks)
    this.know = [null, null]; this.feed = []; this.pops = []; this.tags = []; this.firstBlood = false; this.bomb = null; this.uav = [0, 0]; this.strikes = [];
    this.gy = G.tiles.ground(this.site.cx, this.site.cz) ?? this.site.padY;
    // the squads: you and three, four against
    const names = CALLSIGNS.slice().sort(() => Math.random() - 0.5);
    this.me = { id: 'me', name: me.short || 'Cal', team: o.team, player: true, kills: 0, deaths: 0, score: 0, streak: 0, alive: true };
    this.bots.forEach(b => { this.holster(b); this.G.scene.remove(b.body.root); }); this.bots = []; this.clearCorpses();
    for (let i = 0; i < 7; i++) {
      const team = i < 3 ? o.team : 1 - o.team;
      const b = { id: 'b' + i, name: names[i], team, hp: 100, dead: false, gone: false, alpha: 1, x: 0, y: 0, z: 0, u: 0, v: 0, heading: 0, look: { h: 1 },
        kills: 0, deaths: 0, score: 0, streak: 0, path: null, pi: 0, repathT: Math.random() * 2, thinkT: Math.random() * 0.2, target: null, react: 0,
        burst: 0, fireT: 0, crouch: false, speed: 0, anim: null, deadT: 0, aimPitch: 0, hitT: 0, goal: null, plantT: 0, spawnT: 0 };
      b.body = this.makeBody(team);
      this.bots.push(b);
    }
    this.swapPrimary = 'carbine';
    this.saved.mag = C.s[B.active].mag;
    C.s[B.active].mag = { ...this.saved.mag, pistol: 15 };
    C.select('carbine'); B.cam.foot = 1; { const st = C.s[B.active]; st.mag.carbine = 30; st.reloadT = 0; }
    this.roles();
    this.streaks.reset();
    this.hudBuild();
    if (this.mode === MODES.snd) this.newRound(); else { for (const b of this.bots) this.spawn(b, true); this.spawnMe(true); }
    this.banner(this.mode.name.toUpperCase(), `${TEAMS[o.team].name} · ${this.mode.blurb}`, 3.5);
    G.audio?.raceGo?.();
  }
  end(silent = false) {
    const G = this.G, B = G.brothers, me = B.me, S = this.saved;
    if (!this.active) return;
    this.streaks.reset();
    this.active = false; this.state = 'off';
    for (const b of this.bots) { this.holster(b); G.scene.remove(b.body.root); }
    this.clearCorpses();
    for (const t of this.tags) G.scene.remove(t.m);
    for (const s of this.strikes) if (s.heli) G.scene.remove(s.heli);
    this.bots = []; this.tags = []; this.strikes = [];
    document.getElementById('shipHud')?.remove(); document.getElementById('shipBoard')?.remove();
    { const ck = document.getElementById('clock'); if (ck) ck.style.visibility = ''; }
    if (G.wanted?.hold?.kind === 'match') G.wanted.hold = null;
    G.falls?.reset?.(); B.actor[B.active].down = 0;
    if (S) { G.combat.s[B.active].mag = S.mag; B.cam.foot = S.foot; G.combat.select(S.weapon); }
    me.hp = 100;
    const [x, z] = this.toWorld(10, this.site.D / 2 + 4);
    me.x = x; me.z = z; me.y = G.tiles.ground(x, z) ?? me.y; me.heading = Math.PI / 2;
    if (!silent) G.hud?.toast?.('Back out of Shipment', 3);
  }
  // ---------------------------------------------------------------- spawning
  spawnPoints(team) {
    const g = this.grid, pts = [];
    for (let k = 0; k < 60; k++) {
      const u = -50 + (k % 10) * 11.2 + ((k * 7) % 5), v = -26 + Math.floor(k / 10) * 10.5;
      const [fu, fv] = g.nearestFree(u, v); pts.push([fu, fv]);
    }
    return pts;
  }
  enemiesOf(team) { const out = this.bots.filter(b => b.team !== team && !b.dead); if (this.me.team !== team && this.me.alive) out.push(this.meUnit()); return out; }
  friendsOf(team) { const out = this.bots.filter(b => b.team === team && !b.dead); if (this.me.team === team && this.me.alive) out.push(this.meUnit()); return out; }
  meUnit() { const me = this.G.brothers.me, [u, v] = this.toUV(me.x, me.z); const M = this.me; M.u = u; M.v = v; M.x = me.x; M.z = me.z; M.y = me.y; M.heading = me.heading; return M; }
  pickSpawn(team, first) {
    const g = this.grid, sd = this.mode === MODES.snd;
    if (first || sd) {
      // the squads' own ends: west (the maze) and east (the storage blocks); S&D: attackers at the gate, defenders at the quay
      let u, v;
      if (sd) { const att = team === this.attack; u = (Math.random() - 0.5) * 22 + 2; v = att ? 30 : -27; }
      else { u = (team === 0 ? -51 + Math.random() * 4 : 50 + Math.random() * 4) * this.L.flip; v = (Math.random() - 0.5) * 44; }
      return g.nearestFree(u, v);
    }
    const E = this.enemiesOf(team), F = this.friendsOf(team);
    let best = null, bs = -1e9;
    for (const [u, v] of this.spawnPts || (this.spawnPts = this.spawnPoints())) {
      let dmin = 1e9, seen = false;
      for (const e of E) { const d = Math.hypot(e.u - u, e.v - v); dmin = Math.min(dmin, d); if (d < 60 && g.sight(e.u, e.v, 1.6, u, v, 1.6)) seen = true; }
      let near = 0; for (const f of F) if (Math.hypot(f.u - u, f.v - v) < 16) near++;
      const s = Math.min(dmin, 45) + near * 4 - (seen ? 80 : 0) + Math.random() * 6;
      if (s > bs) { bs = s; best = [u, v]; }
    }
    return best || g.nearestFree(0, 0);
  }
  place(b, u, v) {
    b.u = u; b.v = v; const [x, z] = this.toWorld(u, v); b.x = x; b.z = z; b.y = this.gy;
  }
  spawn(b, first) {
    if (b.dead && b.body.root.visible) this.leaveCorpse(b);
    const [u, v] = this.pickSpawn(b.team, first);
    this.place(b, u, v); b.hp = 100; b.dead = false; b.gone = false; b.deadT = 0; b.path = null; b.target = null; b.react = 0; b.streak = 0; b.spawnT = 2; b.plantT = 0;
    b.fireT = 0; b.burst = 0; b.lostT = 0; b.repathT = 0; b.routeBomb = null;
    b.siteGo = null; b.hitT = 0; b.firedT = 0; b.crouchFight = undefined; b.facingWant = undefined; b.cover = null; b.phase = null; b.supp = 0; b.ammo = 30; b.reloadT = 0; b.holdAt = null; b.seenAt = null;
    b.heading = Math.atan2(-v, -u); b.body.root.visible = true; this.holster(b); b.slide = null; b.flinch = 0; this.play(b, 'idle', 0);
  }
  spawnMe(first) {
    const G = this.G, B = G.brothers, me = B.me, M = this.me;
    const [u, v] = this.pickSpawn(M.team, first), [x, z] = this.toWorld(u, v);
    me.x = x; me.z = z; me.y = this.gy; me.heading = Math.atan2(-this.toWorld(0, 0)[1] + z, -this.toWorld(0, 0)[0] + x) + Math.PI;
    B.cam.yaw = me.heading + Math.PI;
    me.hp = 100; M.alive = true; M.streak = 0; M.spawnT = 2; M.deadT = 0;
    if (G.wanted?.hold?.kind === 'match') G.wanted.hold = null;
    G.falls?.reset?.(); B.actor[B.active].down = 0;
  }
  // ---------------------------------------------------------------- S&D rounds
  newRound() {
    const G = this.G;
    this.round++; this.roundT = 0; this.bomb = null; this.state = 'pre'; this.preT = 4;
    if (this.round === 4) { this.attack = 1 - this.attack; this.banner('SWITCHING SIDES', '', 2.5); }
    for (const b of this.bots) { this.spawn(b, true); b.goal = null; }
    for (const t of this.tags) G.scene.remove(t.m); this.tags = [];
    this.spawnMe(true);
    const att = this.attack === this.me.team;
    this.siteGo = Math.random() < 0.5 ? 'A' : 'B';
    this.banner(`ROUND ${this.round}`, att ? 'ATTACK · plant the bomb at A or B' : 'DEFEND · protect sites A and B', 3.5);
  }
  roundOver(winner, why) {
    if (this.state === 'roundEnd') return;
    this.state = 'roundEnd'; this.rounds[winner]++; this.endT = 4.5;
    const mine = winner === this.me.team;
    this.banner(mine ? 'ROUND WON' : 'ROUND LOST', why, 4);
    this.G.audio?.raceFinish?.(mine ? 1 : 4);
    if (this.rounds[winner] >= this.mode.goal) { this.endT = 3; this.matchWinner = winner; }
  }
  // ---------------------------------------------------------------- the bomb
  quickSwap() {
    if (!this.active || this.state !== 'live' || !this.me.alive || this.plantJob) return;
    const combat = this.G.combat, current = combat.status();
    if (current?.key === 'pistol') combat.select(this.swapPrimary);
    else {
      if (current && !current.melee) this.swapPrimary = current.key;
      combat.select('pistol');
    }
  }
  plantPrompt(me) {
    if (this.mode !== MODES.snd || this.state !== 'live' || !this.me.alive || this.plantJob) return null;
    const [u, v] = this.toUV(me.x, me.z);
    if (this.me.team === this.attack && !this.bomb) {
      for (const [k, [su, sv]] of Object.entries(this.SITES)) if (Math.hypot(u - su, v - sv) < 3) return { text: `Plant the bomb at ${k}`, act: 'snd-plant', site: k };
    } else if (this.me.team !== this.attack && this.bomb && !this.bomb.defused) {
      if (Math.hypot(u - this.bomb.u, v - this.bomb.v) < 2.2) return { text: 'Defuse the bomb', act: 'snd-defuse' };
    }
    return null;
  }
  startPlant(plant) {
    const me = this.G.brothers.me, [u, v] = this.toUV(me.x, me.z);
    let site = null; if (plant) for (const [k, [su, sv]] of Object.entries(this.SITES)) if (Math.hypot(u - su, v - sv) < 3) site = k;
    this.plantJob = { plant, t: 0, u, v, site };
  }
  updatePlantJob(dt) {
    const J = this.plantJob; if (!J) return;
    const me = this.G.brothers.me, [u, v] = this.toUV(me.x, me.z);
    if (!this.me.alive || Math.hypot(u - J.u, v - J.v) > 1.2 || this.state !== 'live') { this.plantJob = null; return; }
    J.t += dt;
    if (J.plant && J.t >= PLANT) { this.plantJob = null; this.plantBomb(this.me, J.site, u, v); }
    else if (!J.plant && J.t >= DEFUSE) { this.plantJob = null; this.defuse(this.me); }
  }
  plantBomb(who, site, u, v) {
    if (this.bomb) return;
    this.bomb = { site, u, v, t: FUSE, by: who };
    const [x, z] = this.toWorld(u, v);
    const m = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.22, 0.3), new THREE.MeshStandardMaterial({ color: 0x3b4a2c, roughness: 0.7 }));
    const led = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.04, 0.08), new THREE.MeshBasicMaterial({ color: 0xff2010 })); led.position.y = 0.13; m.add(led);
    m.position.set(x, this.gy + 0.11, z); this.G.scene.add(m); this.bomb.m = m; this.bomb.led = led;
    who.score += 300; this.feedPush(`${this.nameOf(who)} planted the bomb at ${site}`, who.team);
    if (who === this.me) this.pop('BOMB PLANTED +300', true);
    this.banner('BOMB PLANTED', `Site ${site} · ${FUSE} seconds`, 2.5);
    this.G.audio?.checkpoint?.(false);
  }
  defuse(who) {
    if (!this.bomb) return;
    this.bomb.defused = true; who.score += 300;
    if (who === this.me) this.pop('DEFUSED +300', true);
    this.feedPush(`${this.nameOf(who)} defused the bomb`, who.team);
    this.roundOver(1 - this.attack, 'The bomb was defused');
  }
  // ---------------------------------------------------------------- damage, deaths
  nameOf(u) { return u === this.me ? this.me.name : u.name; }
  // (combat.js) a round from the player: where along it a soldier is hit
  rayHit(o, d, maxT, seg) {
    if (!this.active) return null;
    if (maxT > 3) this.nearMiss(o, d, maxT);
    let best = null, bt = maxT;
    for (const b of this.bots) {
      if (b.dead) continue;
      const dx = b.x - o.x, dz = b.z - o.z; if (dx * dx + dz * dz > (bt + 1) ** 2) continue;
      const k = b.crouch ? 0.72 : 1, gy = this.gy;
      const body = seg(o, d, _a.set(b.x, gy + 0.25, b.z), _b.set(b.x, gy + 1.3 * k, b.z), 0.28);
      const head = seg(o, d, _a.set(b.x, gy + 1.48 * k, b.z), _b.set(b.x, gy + 1.66 * k, b.z), 0.13);
      const hf = head != null && (body == null || head < body), t = hf ? head : body;
      if (t != null && t < bt) { bt = t; best = { t, s: b, head: hf }; }
    }
    return best;
  }
  // combat.js impact for a soldier hit by the player
  shotByPlayer(b, w, head, p, d) {
    if (b.dead || b.team === this.me.team) {
      if (!b.dead) this.G.combat?.fx?.puff?.(p, _w.set(-d.x, 0.4, -d.z), [0.5, 0.48, 0.45], 0.4, 0.05, 0.25, 0.4);
      return;
    }
    this.G.combat.fx.puff(p, _w.set(-d.x * 0.6, 0.3, -d.z * 0.6), [0.42, 0.02, 0.02], 0.85, 0.05, 0.32, 0.55);
    this.damage(b, (w.damage || 30) * (head ? (w.headMult || 2.5) : 1), this.me, head, w);
  }
  damage(b, dmg, by, head, w) {
    if (b.dead || b.spawnT > 0) return;
    b.hp -= dmg; b.hitT = 0.35; b.lastHitBy = by; b.hurtAt = this.G.time; b.supp = Math.min(1, (b.supp || 0) + 0.4);
    // (hit: he turns on whoever did it, and gets into cover from that side)
    if (by && !b.target) { const U = by === this.me ? this.meUnit() : by; b.target = by; b.lostT = 0.5; b.seenAt = [U.u, U.v]; b.react = this.skill.react * 0.5; b.coverLook = 0; }
    if (by === this.me) { const C = this.G.combat; C.hitMarkerT = 0.22; C.hitMarkerCrit = head || b.hp <= 0; this.G.audio?.tap?.('tile', head || b.hp <= 0 ? 0.24 : 0.15, head ? 2.6 : 1.9); }
    // (v1.6.4) where it came from, round his body: a death falls away from it, a flinch twists from it
    const U = by ? (by === this.me ? this.meUnit() : by) : null;
    b.hitRel = U ? wrapA(Math.atan2(U.v - b.v, U.u - b.u) - b.heading) : (Math.random() - 0.5) * 6;
    b.hitHead = !!head;
    if (b.hp <= 0) this.kill(b, by, head);
    // hit on the move he flinches and keeps going (the hit clip stood him still, his feet sliding); stood, the clip
    else if ((b.animSp || 0) > 1 || b.crouch) b.flinch = Math.min(1.3, (b.flinch || 0) + (head ? 1.1 : 0.8));
    else if (b.hp < 60 && Math.random() < 0.5) this.play(b, 'hit', 0.05, true);
    else b.flinch = Math.min(1.3, (b.flinch || 0) + 0.8);
  }
  // the player hit by a soldier
  hurtMe(dmg, from) {
    const G = this.G, me = G.brothers.me;
    if (!this.me.alive || this.me.spawnT > 0) return;
    this.me.lastHitBy = from;
    G.wanted.hurt(dmg, from.x, from.z, from.name);   // (where it came from: the hit marker points there)
    if (me.hp <= 0) this.kill(this.me, from, false);
  }
  // (wanted.js asks: the player down in a match)
  playerDied() { if (this.me?.alive) this.kill(this.me, this.me.lastHitBy || null, false); return true; }
  kill(victim, by, head) {
    const G = this.G, isMe = victim === this.me;
    if (isMe) {
      if (!this.me.alive) return;
      this.me.alive = false; this.me.deaths++; this.me.deadT = 0; this.me.streak = 0;
      const me = G.brothers.me; me.hp = 0;
      G.wanted.hold = { kind: 'match', t: 0 };
      G.falls?.reset?.(); G.falls?.start?.('dead', by?.x ?? me.x + 1, by?.z ?? me.z);
      this.plantJob = null;
      this.banner('KILLED', by ? `by ${by.name}` : '', 2.5);
    } else {
      victim.dead = true; victim.deaths++; victim.deadT = 0; victim.streak = 0; victim.target = null; victim.plantT = 0;
      // (v1.6.4) shot from in front he goes over backwards, from behind on his face, from the side either; a head shot
      // drops him quicker; he carries on the way he was going a step or two, pushed back from the shot, and the rifle
      // falls out of his hands
      const rel = victim.hitRel ?? 0, front = Math.cos(rel), clip = front > 0.25 ? 'death_back' : front < -0.25 ? 'death' : Math.random() < 0.5 ? 'death' : 'death_back';
      const A = victim.body.acts[clip]; if (A) A.timeScale = victim.hitHead ? 1.45 : 1.2 + Math.random() * 0.12;
      // (v1.6.4) in at the moment the legs go: both clips open with a second or more of standing (a stagger, a
      // straightening up), so a man shot stayed on his feet a second and a half and was barely down when he respawned
      this.play(victim, clip, 0.14, true); if (A) A.time = DEATH_CLIP[clip].go + Math.random() * 0.12;
      const run = Math.min(5, victim.animSp || 0) * 0.55, from = victim.heading + rel, push = by ? 1.3 : 2.2;
      victim.slide = { u: Math.cos(victim.heading) * run - Math.cos(from) * push, v: Math.sin(victim.heading) * run - Math.sin(from) * push };
      victim.fellBack = clip === 'death_back'; victim.gunT = victim.hitHead ? 0.15 : 0.3 + Math.random() * 0.2; victim.pooled = false; victim.flinch = 0;
    }
    const [vu, vv] = isMe ? this.toUV(G.brothers.me.x, G.brothers.me.z) : [victim.u, victim.v];
    if (by) {
      by.kills++; by.streak = (by.streak || 0) + 1;
      const pts = 100 + (head ? 50 : 0);
      by.score += pts;
      if (this.mode !== MODES.kc && this.mode !== MODES.snd) this.score[by.team]++;
      if (by === this.me) this.myKill(victim, head, vu, vv);
      else if (by.streak === 4) { this.uav[by.team] = 25; if (by.team !== this.me.team) this.banner('ENEMY UAV ONLINE', '', 2); }
    }
    this.feedPush(by ? `<b style="color:${TEAMS[by.team].color}">${this.nameOf(by)}</b> ${head ? '⌖' : '▸'} <b style="color:${TEAMS[victim.team].color}">${this.nameOf(victim)}</b>` : `<b style="color:${TEAMS[victim.team].color}">${this.nameOf(victim)}</b> died`);
    if (!this.firstBlood && by) { this.firstBlood = true; if (by === this.me) this.pop('FIRST BLOOD', true); }
    if (this.mode === MODES.kc) this.dropTag(victim, vu, vv);
  }
  myKill(victim, head, vu, vv) {
    const G = this.G, M = this.me, now = G.time;
    this.pop(`+${100 + (head ? 50 : 0)}`);
    if (head) this.pop('HEADSHOT', true);
    const d = Math.hypot(vu - M.u, vv - M.v); if (d > 38) this.pop('LONGSHOT', true);
    if (M.lastHitBy === victim && M.revengeOk) { this.pop('REVENGE', true); M.revengeOk = false; }
    M.multi = now - (M.lastKillT ?? -9) < 4 ? (M.multi || 1) + 1 : 1; M.lastKillT = now;
    if (M.multi === 2) this.pop('DOUBLE KILL', true); else if (M.multi === 3) this.pop('TRIPLE KILL', true); else if (M.multi >= 4) this.pop('MULTI KILL', true);
    // (v1.5.7) earned, they wait until you call them in and fly them (shipStreaks.js)
    for (const [k, S] of Object.entries(STREAKS)) if (M.streak === S.at) this.streaks.earn(k);
  }
  // ---------------------------------------------------------------- Kill Confirmed's dog tags
  dropTag(victim, u, v) {
    const [x, z] = this.toWorld(u, v);
    const m = new THREE.Mesh(new THREE.OctahedronGeometry(0.22), new THREE.MeshBasicMaterial({ color: TEAMS[victim.team].color, transparent: true, opacity: 0.9 }));
    m.position.set(x, this.gy + 0.9, z); this.G.scene.add(m);
    this.tags.push({ u, v, team: victim.team, m, t: 0 });
  }
  updateTags(dt) {
    for (let i = this.tags.length - 1; i >= 0; i--) {
      const T = this.tags[i]; T.t += dt; T.m.rotation.y += dt * 3; T.m.position.y = this.gy + 0.9 + Math.sin(T.t * 3) * 0.12;
      const units = [...this.bots.filter(b => !b.dead)]; if (this.me.alive) units.push(this.meUnit());
      let got = null; for (const s of units) if (Math.hypot(s.u - T.u, s.v - T.v) < 1.1) { got = s; break; }
      if (!got && T.t < 40) continue;
      this.G.scene.remove(T.m); this.tags.splice(i, 1);
      if (!got) continue;
      if (got.team !== T.team) { this.score[got.team]++; got.score += 50; if (got === this.me) this.pop('KILL CONFIRMED +50'); }
      else { got.score += 50; if (got === this.me) this.pop('KILL DENIED +50'); }
    }
  }
  // ---------------------------------------------------------------- killstreaks
  airstrike() {
    const G = this.G; this.pop('AIRSTRIKE INBOUND', true);
    const targets = this.bots.filter(b => b.team !== this.me.team && !b.dead).map(b => [b.u, b.v]);
    if (!targets.length) targets.push([0, 0]);
    // the jet over (flyovers.js's fighter, sent across the yard), the bombs walking across where they were
    const F = G.flyovers; F?.load?.('jet');
    const go = () => { if (!F?.models?.jet) return; F.plane = null; F.launch('jet'); const P = F.plane; const [x, z] = this.toWorld(0, 0); P.x = x - P.dx * 760; P.z = z - P.dz * 760; P.y = this.gy + 90; P.s = 0; };
    setTimeout(go, 600);
    targets.forEach(([u, v], i) => { for (let k = 0; k < 3; k++) this.strikes.push({ at: G.time + 3 + i * 0.35 + k * 0.18, u: u + (Math.random() - 0.5) * 5, v: v + (Math.random() - 0.5) * 5, kind: 'bomb' }); });
  }
  // (v1.5.7) the jet along a line you chose: from (u, v), heading (du, dv) in the yard's frame
  flyJet(u, v, du, dv) {
    const F = this.G.flyovers; F?.load?.('jet');
    const go = () => {
      if (!F?.models?.jet) return;
      F.plane = null; F.launch('jet'); const P = F.plane;
      const [x0, z0] = this.toWorld(u, v), [x1, z1] = this.toWorld(u + du, v + dv), dx = x1 - x0, dz = z1 - z0, l = Math.hypot(dx, dz) || 1;
      P.dx = dx / l; P.dz = dz / l; P.h = Math.atan2(P.dz, P.dx); P.roll = 0;
      const [cx, cz] = this.toWorld(u + du * 400, v + dv * 400);
      P.x = cx - P.dx * 760; P.z = cz - P.dz * 760; P.y = this.gy + 75; P.s = 0;
    };
    setTimeout(go, 400);
  }
  chopper(gunner = false) {
    const G = this.G; if (!gunner) this.pop('ATTACK HELICOPTER', true);
    const s = { kind: 'heli', at: G.time, until: G.time + (gunner ? 35 : 32), a: 0, fireT: 2, gunner };
    this.loader.load('props/aircraft/heli.glb', g => { if (!this.active || !this.strikes.includes(s)) return; s.heli = g.scene; s.rotor = g.scene.getObjectByName('spin'); s.tail = g.scene.getObjectByName('tail'); G.scene.add(g.scene); });
    this.strikes.push(s);
    return s;
  }
  takeDown(model) {
    const i = this.strikes.findIndex(s => s.heli === model);
    if (i < 0 || !model.visible) return null;
    const strike = this.strikes.splice(i, 1)[0];
    const [x, z] = this.toWorld(Math.cos(strike.a) * 34, Math.sin(strike.a) * 20);
    const [nextX, nextZ] = this.toWorld(Math.cos(strike.a + 0.022) * 34, Math.sin(strike.a + 0.022) * 20);
    this.G.scene.remove(model); model.visible = false;
    return new THREE.Vector3((nextX - x) * 10, 0, (nextZ - z) * 10);
  }
  updateStrikes(dt) {
    const G = this.G;
    for (let i = this.strikes.length - 1; i >= 0; i--) {
      const S = this.strikes[i];
      if (S.kind === 'bomb') {
        if (G.time < S.at) continue;
        const [x, z] = this.toWorld(S.u, S.v);
        G.audio?.explosion?.(x, this.gy + 0.5, z, 1.1, true);
        G.combat?.fx?.puff?.(_v.set(x, this.gy + 1, z), _w.set(0, 3, 0), [0.25, 0.22, 0.2], 0.9, 1.5, 6, 2.4);
        G.combat?.fx?.flash?.(_v.set(x, this.gy + 1, z), _w.set(0, 1, 0), 2.4);
        for (const b of this.bots) if (!b.dead && b.team !== this.me.team && Math.hypot(b.u - S.u, b.v - S.v) < 5.5) this.damage(b, 200, this.me, false);
        if (this.me.alive) { const M = this.meUnit(); const d = Math.hypot(M.u - S.u, M.v - S.v); if (d < 12) G.combat.s[G.brothers.active].shake += (12 - d) * 0.08; }
        this.strikes.splice(i, 1); continue;
      }
      // the helicopter: round the yard at 45 m, firing on the enemy (from up there they've nowhere to hide)
      if (G.time > S.until) { if (S.heli) G.scene.remove(S.heli); this.strikes.splice(i, 1); continue; }
      S.a += dt * 0.22;
      const [x, z] = this.toWorld(Math.cos(S.a) * 34, Math.sin(S.a) * 20);
      if (S.heli) { S.heli.position.set(x, this.gy + 42, z); S.heli.rotation.set(0, -(S.a + Math.PI / 2) + Math.PI, -0.12); if (S.rotor) S.rotor.rotation.y += dt * 26; if (S.tail) S.tail.rotation.z += dt * 120; }
      G.audio?.heli?.(0.7);
      if (!S.gunner && (S.fireT -= dt) <= 0) {
        S.fireT = 1.6;
        const E = this.bots.filter(b => b.team !== this.me.team && !b.dead);
        if (E.length) {
          const b = E[Math.floor(Math.random() * E.length)];
          G.combat.fx.tracer(_v.set(x, this.gy + 41, z), _w.set(b.x - x, this.gy + 1 - (this.gy + 41), b.z - z).normalize(), Math.hypot(b.x - x, 40, b.z - z));
          G.combat.sample?.('uzi', x, this.gy + 40, z, 0.6, 0.8);
          if (Math.random() < 0.55) this.damage(b, 60, this.me, false);
        }
      }
    }
  }
  // ---------------------------------------------------------------- the soldiers' minds
  // (v1.6.3) the new clip from its start at full weight, the old one faded out under it. crossFadeTo on to a clip
  // still fading out from the last change left the two weights short of one between them, and the body showed its
  // bind pose through (arms out): the flicker. And a clip held at least a fifth of a second (anim)
  play(b, name, fade = 0.2, once = false) {
    const B = b.body; if (B.cur === name && !once) return;
    const a = B.acts[name]; if (!a) return;
    const prev = B.cur && B.acts[B.cur] !== a ? B.acts[B.cur] : null;
    a.reset(); a.setEffectiveTimeScale(a.timeScale || 1); a.play();
    if (prev) { if (fade) a.crossFadeFrom(prev, fade, false); else prev.stop(); }
    B.cur = name; b.animAt = this.G.time;
  }
  occupiedLanes(b) {
    const cells = this.laneCells ??= new Set();
    cells.clear();
    const mark = (u, v) => this.grid.fill(u - 1, u + 1, v - 1, v + 1, c => cells.add(c));
    for (const mate of this.bots) {
      if (mate === b || mate.dead || mate.team !== b.team) continue;
      let u = mate.u, v = mate.v, remaining = 12;
      mark(u, v);
      if (mate.target && !mate.lostT) continue;
      for (let i = mate.pi; i < (mate.path?.length ?? 0) && remaining > 0; i++) {
        const [x, y] = mate.path[i], length = Math.hypot(x - u, y - v);
        const span = Math.min(remaining, length);
        for (let d = 0.5; d <= span; d += 0.5) mark(u + (x - u) * d / length, v + (y - v) * d / length);
        remaining -= span; u = x; v = y;
      }
    }
    return cells;
  }
  // a soldier fires at unit e
  fire(b, e, accK = 1) {
    const G = this.G, d = Math.hypot(e.u - b.u, e.v - b.v);
    if (b.team !== this.me.team) this.heard(b);
    b.firedT = 1.5;
    // the muzzle (the rifle's own: its local muzzle point, scaled with it)
    const R = b.body.rifle; let o;
    if (R) { R.updateWorldMatrix(true, false); o = _o.set(0, 0, 0.345).applyMatrix4(R.matrixWorld); } else o = _o.set(b.x, this.gy + 1.4, b.z);
    const ty = e === this.me ? G.brothers.me.y + 1.2 : this.gy + (e.crouch ? 0.8 : 1.15);
    const ex = e === this.me ? G.brothers.me.x : e.x, ez = e === this.me ? G.brothers.me.z : e.z;
    // hit or miss: falls off with range; harder if they're moving or crouched
    const moving = e === this.me ? (G.brothers.speedNow || 0) > 2 : e.speed > 1.5;
    let p = clamp(0.62 - d * 0.0085, 0.1, 0.62) * this.skill.acc * (moving ? 0.72 : 1) * (e.crouch ? 0.85 : 1) * (b.crouch ? 1.1 : 1);
    p *= accK;
    // (v1.5.9) behind cover, he's harder to hit: only the top of him shows
    if (e === this.me ? this.coverFor(this.meUnit(), b) : e.phase === 'out' || e.phase === 'in') p *= 0.7;
    const hit = Math.random() < p;
    if (!hit && e !== this.me) { e.supp = Math.min(1, (e.supp || 0) + 0.15); }
    const miss = hit ? 0 : 0.6 + Math.random() * 1.2, ma = Math.random() * Math.PI * 2;
    _d.set(ex + Math.cos(ma) * miss - o.x, ty + (hit ? 0 : (Math.random() - 0.3) * 0.8) - o.y, ez + Math.sin(ma) * miss - o.z);
    const L = _d.length(); _d.divideScalar(L);
    G.combat.fx.tracer(o, _d, L + (hit ? 0 : 6));
    G.combat.fx.flash(o, _d, 0.22);
    G.combat.sample(b.team === 0 ? 'carbine' : 'ak', o.x, o.y, o.z, e === this.me ? 0.75 : 0.5, 0.97 + Math.random() * 0.06);
    if (!hit) { if (e === this.me && L < 40 && Math.random() < 0.35) G.combat.sample('ricochet', ex + Math.cos(ma), ty, ez + Math.sin(ma), 0.35); return; }
    const head = Math.random() < 0.1, dmg = DMG * (head ? HEAD : 1) * (0.85 + Math.random() * 0.3);
    if (e === this.me) this.hurtMe(dmg, b);
    else { G.combat.fx.puff(_v.set(e.x, ty, e.z), _w.set(-_d.x, 0.3, -_d.z), [0.42, 0.02, 0.02], 0.8, 0.05, 0.3, 0.5); this.damage(e, dmg, b, head); }
  }
  // (v1.6.0) an explosion of yours (a sticky bomb, the drone's bomb, a grenade, a rocket): the enemy caught in it
  blast(pos, radius, dmg) {
    if (!this.active) return;
    for (const b of this.bots) {
      if (b.dead || b.team === this.me.team) continue;
      const d = Math.hypot(b.x - pos.x, this.gy + 1 - pos.y, b.z - pos.z); if (d > radius) continue;
      this.damage(b, dmg * (1 - d / radius) * 1.1 + 25, this.me, false);
    }
  }
  // (v1.5.9) is e's lower half behind something, seen from the shooter?
  coverFor(e, b) { return !this.grid.sight(b.u, b.v, 1.5, e.u, e.v, 0.6); }
  // (v1.5.9) an enemy's shot you heard: a marker round the crosshair points at it (if he's off the screen)
  heard(b) {
    const me = this.G.brothers.me, d = Math.hypot(b.x - me.x, b.z - me.z); if (d > 50 || !this.me.alive) return;
    const L = this.sounds ||= []; const prev = L.find(s => s.b === b); if (prev) { prev.t = 1.2; return; }
    L.push({ b, t: 1.2 }); if (L.length > 6) L.shift();
  }
  hudSound(dt) {
    const h = this.hud; if (!h) return;
    let box = h.querySelector('.snd'); if (!box) { box = document.createElement('div'); box.className = 'snd'; h.appendChild(box); }
    const L = this.sounds || [], cam = this.G.camera, me = this.G.brothers.me;
    cam.getWorldDirection(_w); const fl = Math.hypot(_w.x, _w.z) || 1, fx = _w.x / fl, fz = _w.z / fl, n = [];
    for (let i = L.length - 1; i >= 0; i--) {
      const S = L[i]; S.t -= dt; if (S.t <= 0 || S.b.dead) { L.splice(i, 1); continue; }
      _v.set(S.b.x, this.gy + 1.2, S.b.z).project(cam);
      if (_v.z < 1 && Math.abs(_v.x) < 0.85 && Math.abs(_v.y) < 0.85) continue;   // (on the screen: you can see where)
      // the direction of the shot round the view: straight ahead is up, to the right is right
      const wx = S.b.x - me.x, wz = S.b.z - me.z;
      n.push([Math.atan2(fx * wz - fz * wx, fx * wx + fz * wz), Math.min(1, S.t)]);
    }
    while (box.children.length < n.length) box.appendChild(document.createElement('i'));
    while (box.children.length > n.length) box.lastChild.remove();
    n.forEach(([a, o], k) => { const el = box.children[k]; el.style.transform = `rotate(${a * 180 / Math.PI}deg) translateY(-118px)`; el.style.opacity = o; });
  }
  // (v1.6.4) a dead man's first moments: the step or two he carries on and the push of the shot, slowing, not into
  // the steel; his rifle let go of, falling and turning to lie flat on its side; a pool spreading out under him
  corpseStep(b, dt) {
    const g = this.grid, S = b.slide;
    if (S) {
      const k = Math.exp(-dt * 3.2); S.u *= k; S.v *= k;
      const nu = b.u + S.u * dt, nv = b.v + S.v * dt;
      if (g.free(nu, nv)) { b.u = nu; b.v = nv; } else if (g.free(nu, b.v)) b.u = nu; else if (g.free(b.u, nv)) b.v = nv; else S.u = S.v = 0;
      const [x, z] = this.toWorld(b.u, b.v); b.x = x; b.z = z; b.body.root.position.set(x, this.gy, z);
      if (Math.abs(S.u) + Math.abs(S.v) < 0.05) b.slide = null;
    }
    const B = b.body, gun = B.rifle;
    if (gun && b.gunT != null && (b.gunT -= dt) <= 0 && !B.gunFree) {
      this.G.scene.attach(gun); B.gunFree = true;
      const [wx, wz] = this.toWorld(b.u + Math.cos(b.heading), b.v + Math.sin(b.heading)), [bx, bz] = this.toWorld(b.u, b.v);
      const f = b.fellBack ? -1 : 1, s = (Math.random() - 0.5) * 2;
      B.gunV = new THREE.Vector3((wx - bx) * f * 1.3 + (wz - bz) * s, 1.2 + Math.random() * 0.8, (wz - bz) * f * 1.3 - (wx - bx) * s);
      B.gunW = new THREE.Vector3((Math.random() - 0.5) * 9, (Math.random() - 0.5) * 6, (Math.random() - 0.5) * 9); B.gunRest = false;
    }
    if (B.gunFree && !B.gunRest && gun) {
      B.gunV.y -= 9.8 * dt; gun.position.addScaledVector(B.gunV, dt);
      gun.rotation.x += B.gunW.x * dt; gun.rotation.y += B.gunW.y * dt; gun.rotation.z += B.gunW.z * dt;
      if (gun.position.y < this.gy + 0.08 && B.gunV.y < 0) {
        // down: flat on its side, at the yaw it landed, its lowest point on the ground
        B.gunRest = true; gun.quaternion.copy(restQuat(this._gunAxes, Math.random() * Math.PI * 2));
        gun.updateMatrixWorld(true); const box = _box.setFromObject(gun); gun.position.y += this.gy + 0.004 - box.min.y;
        this.G.audio?.tap?.('tile', 0.12, 0.7);
      }
    }
    if (!b.pooled && b.deadT > 0.9 && this.G.gore?.pool) {
      b.pooled = true; const o = b.fellBack ? -0.85 : 0.85, [px, pz] = this.toWorld(b.u + Math.cos(b.heading) * o, b.v + Math.sin(b.heading) * o);
      this.G.gore.pool(px, this.gy + 0.012, pz, 0.7 + Math.random() * 0.4, 10);
    }
    if (b.deadT > 6 && gun && B.gunFree) gun.visible = false;
  }
  // the carbine back in his hands
  // (v1.6.4) a respawn reuses the soldier's body, so the one on the ground went with it at three seconds: a still copy
  // of him as he lies (and his rifle where it fell) stays a while, then sinks away; four at most
  leaveCorpse(b) {
    const B = b.body, G = this.G, list = this.corpses ||= [];
    const c = skClone(B.root); c.traverse(n => { if (n.isSprite) n.visible = false; });
    const parts = [c]; G.scene.add(c);
    if (B.gunFree && B.rifle) { const g = B.rifle.clone(); G.scene.add(g); parts.push(g); }
    list.push({ parts, t: 0, y: parts.map(o => o.position.y) });
    while (list.length > 4) this.dropCorpse(list.shift());
  }
  dropCorpse(k) { for (const o of k.parts) this.G.scene.remove(o); }
  tickCorpses(dt) {
    const list = this.corpses; if (!list?.length) return;
    for (let i = list.length - 1; i >= 0; i--) {
      const k = list[i]; k.t += dt;
      if (k.t > 8) { const f = Math.min(1, (k.t - 8) / 1.5); k.parts.forEach((o, j) => { o.position.y = k.y[j] - f * 0.45; }); }
      if (k.t > 9.5) { this.dropCorpse(k); list.splice(i, 1); }
    }
  }
  clearCorpses() { for (const k of this.corpses || []) this.dropCorpse(k); this.corpses = []; }
  holster(b) {
    const B = b.body, gun = B?.rifle, H = B?.gunHome; if (!gun || !H || !B.gunFree) return;
    H.parent.add(gun); gun.position.copy(H.p); gun.quaternion.copy(H.q); gun.scale.copy(H.s); gun.visible = true;
    B.gunFree = false; B.gunRest = false; b.gunT = null;
  }
  anim(b, sp, crouch) {
    let name = crouch ? (sp > 0.2 ? 'crouch_walk' : 'crouch') : sp > 2.6 ? 'run' : sp > 0.2 ? 'walk' : 'idle';
    if (b.hitT > 0.15 && b.body.cur === 'hit') name = 'hit';
    if (name !== b.body.cur && b.body.cur !== 'hit' && this.G.time - (b.animAt ?? -9) < 0.2) name = b.body.cur;   // (v1.6.3: held a beat)
    this.play(b, name, 0.18);
    const a = b.body.acts[name]; if (a && CLIP_SPEED[name]) a.timeScale = clamp(sp / CLIP_SPEED[name], 0.7, 1.55);
  }
  pose(b) {
    const [x, z] = this.toWorld(b.u, b.v); b.x = x; b.z = z;
    // (the soldier's model faces +Z; heading is the port frame's u, v direction, turned into the world's)
    const P = this.site, [wx, wz] = [P.ax[0] * Math.cos(b.heading) - P.ay[0] * Math.sin(b.heading), P.ax[1] * Math.cos(b.heading) - P.ay[1] * Math.sin(b.heading)];
    const R = b.body.root; R.position.set(x, this.gy, z); R.rotation.set(0, Math.atan2(wx, wz), 0);
    b.y = this.gy - (b.crouch ? 0.42 : 0);   // (the aim point for the player's lock-on: combat.js aims at y + 1.25)
  }
  // ---------------------------------------------------------------- per frame
  update(dt) {
    this.updateTerminal();
    if (!this.active || !dt) return;
    const G = this.G, M = this.me, me = G.brothers.me, g = this.grid;
    this.know ||= [null, null];
    this.t += dt;
    for (const k of [0, 1]) this.uav[k] = Math.max(0, this.uav[k] - dt);
    // you: inside the yard (the fence's gate stays shut while it's on), health back quickly, back after a death
    const [mu, mv] = this.toUV(me.x, me.z); M.u = mu; M.v = mv; M.crouch = !!G.parkour?.crouch;
    if (M.alive) {
      M.spawnT = Math.max(0, (M.spawnT || 0) - dt);
      if (!g.inside(mu, mv)) { const cu = clamp(mu, g.u0 + 0.8, g.u1 - 0.8), cv = clamp(mv, g.v0 + 0.8, g.v1 - 0.8); const [x, z] = this.toWorld(cu, cv); me.x = x; me.z = z; }
      if (me.hp > 0 && me.hp < 100 && G.time - (G.wanted.lastHurt ?? -9) > 4) me.hp = Math.min(100, me.hp + dt * 22);
      M.revengeOk = true;
    } else {
      M.deadT += dt;
      if (this.mode.respawn && M.deadT > this.mode.respawn && this.state === 'live') this.spawnMe(false);
    }
    if (me.vehicle) { const v = G.brothers.vehicleOf(me); if (v) { v.player = false; v.parked = true; } me.vehicle = null; }
    // the state of play
    if (this.state === 'pre') { this.preT -= dt; if (this.preT <= 0) this.state = 'live'; }
    if (this.state === 'live' || this.state === 'pre') {
      for (const b of this.bots) { if (this.state === 'pre') { this.anim(b, 0, false); this.pose(b); } else this.botStep(b, dt); }
      this.updatePlantJob(dt); this.updateTags(dt); this.updateStrikes(dt);
      const yk = !!G.input?.keys?.has('KeyY'); if (yk && !this._yk) this.streaks.use(); this._yk = yk;
      this.rules(dt);
    } else if (this.state === 'roundEnd') {
      for (const b of this.bots) if (!b.dead) { this.anim(b, 0, false); this.pose(b); }
      if ((this.endT -= dt) <= 0) { if (this.matchWinner != null) this.finish(this.matchWinner); else this.newRound(); }
    }
    this.streaks.update(dt);
    for (const b of this.bots) b.body.mixer.update(dt);
    this.tickCorpses(dt);
    // aim up or down at the target (the upper body)
    for (const b of this.bots) {
      const sp = b.body.spine; if (!sp || b.dead) continue;
      // (v1.6.4) into a run he leans on, and a round that hits him twists his chest from where it came from
      const lean = b.crouch ? 0 : clamp(((b.animSp || 0) - 2.2) * 0.07, 0, 0.2);
      if (lean > 0.005) sp.rotateX(lean);
      if (b.flinch > 0.01) { const f = b.flinch * b.flinch, r = b.hitRel ?? 0; sp.rotateX(-Math.cos(r) * f * 0.42); sp.rotateY(-Math.sin(r) * f * 0.5); sp.rotateZ(Math.sin(r) * f * 0.18); b.flinch = Math.max(0, b.flinch - dt * 4.5); }
      const T = b.target; let want = 0;
      if (T && !(T.dead || T.alive === false)) { const ty = T === M ? me.y + 1.2 : this.gy + 1.15, d = Math.hypot(T.u - b.u, T.v - b.v) || 1; want = clamp(Math.atan2(ty - (this.gy + (b.crouch ? 1.0 : 1.4)), d), -0.6, 0.6); }
      b.aimPitch += (want - b.aimPitch) * Math.min(1, dt * 8);
      if (Math.abs(b.aimPitch) > 0.01) sp.rotateX(-b.aimPitch);
    }
    if (this.bomb && !this.bomb.defused && this.state === 'live') {
      this.bomb.t -= dt; const on = (this.bomb.t % (this.bomb.t < 10 ? 0.5 : 1)) < 0.12; this.bomb.led.visible = on;
      if (on && !this.bomb.beep) { const [x, z] = this.toWorld(this.bomb.u, this.bomb.v); G.audio?.tap?.('tile', 0.2, 3.2); void x; void z; }
      this.bomb.beep = on;
      if (this.bomb.t <= 0) {
        const [x, z] = this.toWorld(this.bomb.u, this.bomb.v);
        G.audio?.explosion?.(x, this.gy + 0.5, z, 2, false);
        G.combat?.fx?.puff?.(_v.set(x, this.gy + 1, z), _w.set(0, 4, 0), [0.25, 0.2, 0.18], 0.9, 2, 10, 3);
        for (const b of this.bots) if (!b.dead && Math.hypot(b.u - this.bomb.u, b.v - this.bomb.v) < 8) this.kill(b, null, false);
        if (M.alive && Math.hypot(M.u - this.bomb.u, M.v - this.bomb.v) < 8) this.kill(M, null, false);
        G.scene.remove(this.bomb.m);
        this.roundOver(this.attack, 'The bomb went off');
      }
    }
    this.hudSound(dt); this.hudUpdate(dt);
  }
  rules(dt) {
    const mode = this.mode;
    if (this.state !== 'live') return;
    if (mode === MODES.snd) {
      this.roundT += dt;
      const alive = [0, 1].map(t => this.friendsOf(t).length);
      const def = 1 - this.attack;
      if (!this.bomb) {
        if (alive[this.attack] === 0) return this.roundOver(def, 'The attackers were wiped out');
        if (alive[def] === 0) return this.roundOver(this.attack, 'The defenders were wiped out');
        if (this.roundT > mode.time) return this.roundOver(def, 'Time ran out');
      } else if (!this.bomb.defused && alive[def] === 0) return this.roundOver(this.attack, 'The defenders were wiped out');
      return;
    }
    const w = this.score[0] >= mode.goal ? 0 : this.score[1] >= mode.goal ? 1 : null;
    if (w != null) return this.finish(w);
    if (this.t > mode.time) return this.finish(this.score[0] === this.score[1] ? -1 : this.score[0] > this.score[1] ? 0 : 1);
  }
  finish(winner) {
    const G = this.G, me = G.brothers.me, M = this.me;
    this.state = 'over'; this.lastWinner = winner;
    const win = winner === M.team, cashWon = win ? 500 : winner === -1 ? 250 : 150;
    me.cash = Math.round(((me.cash || 0) + cashWon) * 100) / 100;
    for (const b of this.bots) if (!b.dead) { this.anim(b, 0, false); }
    if (G.wanted?.hold?.kind !== 'match') G.wanted.hold = { kind: 'match', t: 0 };
    this.board(true, win ? 'VICTORY' : winner === -1 ? 'DRAW' : 'DEFEAT', `+£${cashWon}`);
    G.audio?.raceFinish?.(win ? 1 : 4);
  }
  // ---------------------------------------------------------------- the HUD
  hudBuild() {
    this.css(); document.getElementById('shipHud')?.remove();
    const h = document.createElement('div'); h.id = 'shipHud';
    h.innerHTML = `<div class="bar"><div class="s0"></div><div class="t"></div><div class="s1"></div></div><div class="alive"></div>
      <div class="feed"></div><div class="pops"></div><div class="msg" hidden></div><div class="prog" hidden><i></i></div>
      <div class="streak"></div><div class="btns"><button class="swap">SWAP</button><button class="sc">SCORES</button><button class="lv">LEAVE</button></div>`;
    h.querySelector('.swap').onclick = () => this.quickSwap();
    h.querySelector('.sc').onclick = () => this.toggleBoard();
    h.querySelector('.lv').onclick = () => this.end();
    document.body.appendChild(h); this.hud = h;
    const ck = document.getElementById('clock'); if (ck) ck.style.visibility = 'hidden';   // (the score bar sits where the clock is)
  }
  banner(t, sub, secs) { const m = this.hud?.querySelector('.msg'); if (!m) { this._banner = [t, sub, secs]; return; } m.innerHTML = `${t}${sub ? `<small>${sub}</small>` : ''}`; m.hidden = false; clearTimeout(this._mt); this._mt = setTimeout(() => { m.hidden = true; }, secs * 1000); }
  pop(t, medal = false) { const p = this.hud?.querySelector('.pops'); if (!p) return; const d = document.createElement('div'); d.textContent = t; if (medal) d.className = 'medal'; p.appendChild(d); setTimeout(() => d.remove(), 1700); if (medal) this.G.audio?.tap?.('tile', 0.2, 1.4); }
  feedPush(html, team) { this.feed.unshift({ html, t: 6 }); if (this.feed.length > 5) this.feed.length = 5; this._feedDirty = true; void team; }
  hudUpdate(dt) {
    const h = this.hud; if (!h) return;
    if (this._banner) { const [a, b, c] = this._banner; this._banner = null; this.banner(a, b, c); }
    const mine = this.me.team, other = 1 - mine, mode = this.mode, sd = mode === MODES.snd;
    const S = sd ? this.rounds : this.score;
    const left = sd ? Math.max(0, (this.bomb && !this.bomb.defused ? this.bomb.t : mode.time - (this.roundT || 0))) : Math.max(0, mode.time - this.t);
    const mm = Math.floor(left / 60), ss = Math.floor(left % 60);
    this._acc = (this._acc || 0) + dt;
    if (this._acc > 0.2) {
      this._acc = 0;
      h.querySelector('.s0').innerHTML = `<span style="color:${TEAMS[mine].color}">${TEAMS[mine].name.toUpperCase()}</span> ${S[mine]}`;
      h.querySelector('.s1').innerHTML = `${S[other]} <span style="color:${TEAMS[other].color}">${TEAMS[other].name.toUpperCase()}</span>`;
      h.querySelector('.s0').className = 's' + mine; h.querySelector('.s1').className = 's' + other;
      h.querySelector('.t').textContent = `${mm}:${String(ss).padStart(2, '0')}${this.bomb && !this.bomb.defused ? ' 💣' : ''}`;
      const al = h.querySelector('.alive');
      if (sd) { const a = [0, 1].map(t => this.friendsOf(t).length); al.hidden = false; al.innerHTML = `<span style="color:${TEAMS[mine].color}">${'●'.repeat(a[mine])}${'○'.repeat(4 - a[mine])}</span> · ROUND ${this.round} · ${mine === this.attack ? 'ATTACK' : 'DEFEND'} · <span style="color:${TEAMS[other].color}">${'●'.repeat(a[other])}${'○'.repeat(4 - a[other])}</span>`; }
      else al.innerHTML = `${mode.short} · FIRST TO ${mode.goal}${this.uav[mine] > 0 ? ' · <b style="color:#ffb020">UAV</b>' : ''}${this.uav[other] > 0 ? ' · <b style="color:#ff5340">ENEMY UAV</b>' : ''}`;
      const st = this.me.streak;
      const R = this.streaks.ready, key = `${st}|${R.join()}|${this.me.kills}|${this.me.deaths}`;
      if (key !== this._stKey) {
        this._stKey = key;
        const el = h.querySelector('.streak');
        el.innerHTML = `STREAK <b>${st}</b><br>${Object.values(STREAKS).map(S => st >= S.at ? `<b>✔ ${S.name}</b>` : `${S.at} · ${S.name}`).join('<br>')}<br>K ${this.me.kills} · D ${this.me.deaths}`
          + R.map(k => `<button class="use" data-k="${k}">▶ ${STREAKS[k].name.toUpperCase()}</button>`).join('');
        for (const b of el.querySelectorAll('button.use')) b.addEventListener('pointerdown', e => { e.stopPropagation(); e.preventDefault(); this.streaks.use(b.dataset.k); });
      }
    }
    if (this._feedDirty || this.feed.some(f => (f.t -= dt) <= 0)) { this.feed = this.feed.filter(f => f.t > 0); h.querySelector('.feed').innerHTML = this.feed.map(f => `<div>${f.html}</div>`).join(''); this._feedDirty = false; }
    const J = this.plantJob, pr = h.querySelector('.prog'), bp = this.bots.find(b => b.plantT > 0 && !b.dead && b.team === this.me.team);
    if (J) { pr.hidden = false; pr.firstChild.style.width = `${Math.min(100, J.t / (J.plant ? PLANT : DEFUSE) * 100)}%`; }
    else pr.hidden = true; void bp;
    if (!this.me.alive && this.mode === MODES.snd && this.state === 'live') { const m = h.querySelector('.msg'); if (m.hidden) { m.innerHTML = 'YOU’RE OUT<small>Waiting for the round to end</small>'; m.hidden = false; } }
  }
  toggleBoard() { if (!this.active) return; const B = document.getElementById('shipBoard'); if (B) B.remove(); else this.board(false); }
  board(final, title = 'SCORES', sub = '') {
    this.css(); document.getElementById('shipBoard')?.remove();
    const el = document.createElement('div'); el.id = 'shipBoard'; el.dataset.pad = 'menu';
    const all = [this.me, ...this.bots];
    const rows = t => all.filter(u => u.team === t).sort((a, b) => b.score - a.score).map(u => `<tr class="${u === this.me ? 'me' : ''}"><td>${this.nameOf(u)}</td><td>${u.score}</td><td>${u.kills}</td><td>${u.deaths}</td></tr>`).join('');
    const mvp = all.slice().sort((a, b) => b.score - a.score)[0];
    const S = this.mode === MODES.snd ? this.rounds : this.score;
    el.innerHTML = `<h3>${title} <small style="font-size:14px;color:#ffd27a">${sub}</small></h3>
      ${[this.me.team, 1 - this.me.team].map(t => `<table><tr><th style="color:${TEAMS[t].color}">${TEAMS[t].name.toUpperCase()} · ${S[t]}</th><th>SCORE</th><th>K</th><th>D</th></tr>${rows(t)}</table>`).join('')}
      ${final ? `<div>MVP: <b>${this.nameOf(mvp)}</b> · ${mvp.score}</div><div class="go"><button class="lv">LEAVE</button><button class="start">PLAY AGAIN</button></div>` : '<div class="go"><button class="cl">CLOSE</button></div>'}`;
    el.addEventListener('click', e => {
      const b = e.target.closest('button'); if (!b) return;
      if (b.classList.contains('cl')) el.remove();
      if (b.classList.contains('lv')) { el.remove(); this.end(); }
      if (b.classList.contains('start')) { el.remove(); this.start(this.opts); }
    });
    document.body.appendChild(el);
    el.querySelector(final ? '.start' : '.cl')?.focus({ preventScroll: true });
  }
  // (hud.js) the minimap while it's on: the yard, the stacks, the sites, your squad, the enemy when seen
  drawMini(c, S, dpr) {
    const G = this.G, me = G.brothers.me, g = this.grid; if (!g) return;
    const R = S / 2, sc = (S * 0.95) / 72, M = this.me;
    c.setTransform(dpr, 0, 0, dpr, 0, 0); c.clearRect(0, 0, S, S);
    c.save(); c.beginPath(); c.arc(R, R, R, 0, 7); c.clip();
    c.fillStyle = 'rgba(16,20,24,.92)'; c.fillRect(0, 0, S, S);
    const yaw = G.brothers.cam.yaw, [mu, mv] = this.toUV(me.x, me.z);
    // the view turns with you (your facing up)
    const fa = Math.atan2(Math.sin(yaw + Math.PI), Math.cos(yaw + Math.PI));   // (the world direction you look)
    const [fu, fv] = this.toUV(me.x + Math.cos(fa), me.z + Math.sin(fa)); const ang = Math.atan2(fv - mv, fu - mu);
    c.translate(R, R); c.rotate(-ang - Math.PI / 2); c.scale(sc, sc); c.translate(-mu, -mv);
    c.fillStyle = '#2a3036'; c.fillRect(g.u0, g.v0, g.u1 - g.u0, g.v1 - g.v0);
    c.fillStyle = '#123'; c.fillRect(g.u0 - 10, g.v0 - 14, g.u1 - g.u0 + 20, 11);   // (the water)
    for (const [a, b, cc, d, h] of g.boxes) { c.fillStyle = h > 6 ? '#6b7178' : h > 3 ? '#8d939a' : '#a9afb5'; c.fillRect(a, cc, b - a, d - cc); }
    if (this.mode === MODES.snd) for (const [k, [su, sv]] of Object.entries(this.SITES)) {
      c.fillStyle = 'rgba(255,176,32,.25)'; c.beginPath(); c.arc(su, sv, 3, 0, 7); c.fill();
      c.save(); c.translate(su, sv); c.rotate(ang + Math.PI / 2); c.fillStyle = '#ffb020'; c.font = 'bold 4px Arial'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(k, 0, 0); c.restore();
    }
    if (this.bomb && !this.bomb.defused) { c.fillStyle = (G.time % 0.6) < 0.3 ? '#ff2010' : '#ffb020'; c.beginPath(); c.arc(this.bomb.u, this.bomb.v, 1.2, 0, 7); c.fill(); }
    for (const t of this.tags) { c.fillStyle = TEAMS[t.team].color; c.fillRect(t.u - 0.6, t.v - 0.6, 1.2, 1.2); }
    const dot = (u, v, h, col, arrow) => {
      c.save(); c.translate(u, v); c.fillStyle = col;
      if (arrow) { c.rotate(h); c.beginPath(); c.moveTo(1.8, 0); c.lineTo(-1.2, 1.1); c.lineTo(-0.6, 0); c.lineTo(-1.2, -1.1); c.closePath(); c.fill(); }
      else { c.beginPath(); c.arc(0, 0, 1.1, 0, 7); c.fill(); }
      c.restore();
    };
    for (const b of this.bots) {
      if (b.dead) continue;
      if (b.team === M.team) dot(b.u, b.v, b.heading, TEAMS[b.team].color, true);
      else if (b.firedT > 0 || this.uav[M.team] > 0 || b.markT > 0) dot(b.u, b.v, 0, TEAMS[b.team].color, false);
    }
    dot(mu, mv, ang, '#ffffff', true);
    c.restore();
    c.strokeStyle = 'rgba(255,176,32,.7)'; c.lineWidth = 2; c.beginPath(); c.arc(R, R, R - 1, 0, 7); c.stroke();
  }
  // (combat.js) the enemy, for the lock-on
  enemies() { return this.bots.filter(b => !b.dead && b.team !== this.me.team); }
}
// (v1.5.9) the soldiers' minds: cover, suppression, squad roles, senses (shipAI.js)
Object.assign(Shipment.prototype, ShipAI, { PLANT, DEFUSE });
