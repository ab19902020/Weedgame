// Wildlife and pets in the game: wildlifeSim.js decides who is where and what they are doing from the map, the
// hour, the weather and the people about; this feeds it the game world, draws the animals (wildlifeModels.js)
// and keeps the dogs' leads in their people's hands. (The simulation says when each animal calls, sim.calls;
// they will play once real recordings of them are in the sound bank: the game plays recorded sound only.)
import { roofAt } from './roofs.js';
import * as THREE from 'three/webgpu';
import { WildSim } from './wildlifeSim.js';
import { AnimalRenderer, MODELS, COATS } from './wildlifeModels.js';

const TILE = 256, TCELL = 16;
const LEADS = 24;

export class Wildlife {
  constructor(G, camInfo) {
    this.G = G; this.camInfo = camInfo;
    const T = G.tiles, net = G.net, q = G.quality;
    const big = new Set(net.classes.map((c, i) => (/motorway|trunk|primary/.test(c) ? i : -1)).filter(i => i >= 0));
    const tmp = { x: 0, z: 0 };
    this.W = {
      lc: (x, z) => { const t = T.tileAt(x, z); return t && t.data && t.data.lc ? T.landcover(x, z) : null; },
      ground: (x, z, y) => T.ground(x, z, y ?? null),
      water: (x, z) => T.waterLevel(x, z),
      // (v0.87) open sea, not the headlands, beaches and cliffs that now run out past the mapped land
      sea: (x, z) => !!G.island && G.island.isSea(x, z),
      trees: (x, z, r) => this.trees(x, z, r),
      treesLoaded: (x, z) => { const t = T.tileAt(x, z); return !!(t && t.trees); },
      busy: (x, z) => G.peds.busy(x, z),
      bigRoad: (x, z, r) => !!net.nearest(x, z, r, e => big.has(net.cls[e])),
      blocked: (x, z, y) => { if (T.insideBuilding(x, z, y)) return true; const r = roofAt(G, x, z); return r != null && (y == null || y < r); },   // (v1.7.21: and Sonning, the side garages: roofs.js)
      // (v1.7.21) the top of whatever's built at (x, z), or null: a bird's flight goes over it
      roof: (x, z) => { const b = T.buildingAt(x, z), r = roofAt(G, x, z); return b ? Math.max(b.top, r ?? -1e9) : r; },
      visible: (x, y, z, r) => camInfo.visible(x, y, z, r),
      time: () => G.world.time, clock: () => G.world.hours(), rain: () => G.world.cur.rain,
      wind: () => { const w = G.U.wind.value; tmp.x = w.x; tmp.z = w.y; return tmp; },
      focus: () => this.focus(),
      peds: () => G.peds.list, cars: () => G.traffic.list,
    };
    this.sim = new WildSim(this.W, { max: q === 'low' ? 18 : q === 'medium' ? 30 : 80, drawScale: q === 'low' ? 0.75 : 1, seed: (Math.random() * 1e9) | 0 });
    this.R = new AnimalRenderer(G.scene, G.renderer.shadowMap.enabled);
    // the dogs' leads: two thin pieces each, sagging a little between the hand and the collar
    const lg = new THREE.CylinderGeometry(0.006, 0.006, 1, 4, 1, true); lg.translate(0, 0.5, 0);
    this.leads = new THREE.InstancedMesh(lg, new THREE.MeshStandardNodeMaterial({ color: 0x3a2418, roughness: 0.7 }), LEADS * 2);
    this.leads.count = 0; this.leads.frustumCulled = false; this.leads.name = 'dog-leads';
    G.scene.add(this.leads);
    this.m = new THREE.Matrix4(); this.q = new THREE.Quaternion(); this.v = new THREE.Vector3(); this.s = new THREE.Vector3(); this.up = new THREE.Vector3(0, 1, 0);
    this.err = 0;
  }
  focus() {
    const B = this.G.brothers, me = B.me, v = B.vehicleOf(me);
    const f = this._f || (this._f = {});
    f.x = me.x; f.y = me.y; f.z = me.z; f.speed = B.speedNow || 0; f.vehicle = !!v || !!this.G.transit?.ride; f.vspeed = v ? Math.abs(v.sp || 0) : this.G.transit?.ride ? 10 : 0;
    return f;
  }
  // trees within r of (x, z): [x, z, H, groundY] from the tiles' tree lists (tiles.js addTrees), on a 16 m grid
  trees(x, z, r) {
    const T = this.G.tiles, out = [];
    for (let tx = Math.floor((x - r) / TILE); tx <= Math.floor((x + r) / TILE); tx++) for (let tz = Math.floor((z - r) / TILE); tz <= Math.floor((z + r) / TILE); tz++) {
      const t = T.tiles.get(T.key(tx, tz)); if (!t || !t.trees || !t.trees.length) continue;
      let g = t._wild;
      if (!g || g.src !== t.trees || g.n !== t.trees.length) g = t._wild = this.treeGrid(t, tx * TILE, tz * TILE);
      const c0 = Math.max(0, Math.floor((x - r - g.ox) / TCELL)), c1 = Math.min(15, Math.floor((x + r - g.ox) / TCELL));
      const d0 = Math.max(0, Math.floor((z - r - g.oz) / TCELL)), d1 = Math.min(15, Math.floor((z + r - g.oz) / TCELL));
      for (let j = d0; j <= d1; j++) for (let i = c0; i <= c1; i++) for (const k of g.cells[j * 16 + i]) {
        const e = t.trees[k];
        if ((e[0] - x) ** 2 + (e[1] - z) ** 2 > r * r) continue;
        out.push([e[0], e[1], e[2], g.y[k]]);
      }
    }
    return out;
  }
  treeGrid(t, ox, oz) {
    const cells = Array.from({ length: 256 }, () => []);
    t.trees.forEach((e, k) => { const i = Math.min(15, Math.max(0, Math.floor((e[0] - ox) / TCELL))), j = Math.min(15, Math.max(0, Math.floor((e[1] - oz) / TCELL))); cells[j * 16 + i].push(k); });
    // the foot of each trunk (tiles.js places the tree there)
    const y = new Float32Array(t.trees.length), D = t.data.trees;
    for (let k = 0; k < y.length; k++) y[k] = D && D.length >= (k + 1) * 4 ? D[k * 4 + 1] : (this.G.tiles.terrain(t.trees[k][0], t.trees[k][1]) ?? 0);
    return { src: t.trees, n: t.trees.length, ox, oz, cells, y };
  }

  update(dt) {
    if (this.err > 3) return;
    this.sim.abundance = /^Realistic/.test(this.G.hud?.menu?.settings?.wildlife || '') ? 0 : 1;
    try {
      this.sim.update(dt);
      for (const a of this.G.prison?.dogs || []) if (a.dead && a.roll < 1) a.roll = Math.min(1, a.roll + dt * 4.5);
      for (const a of this.G.trevor?.dogs || []) if (a.dead && a.roll < 1) a.roll = Math.min(1, a.roll + dt * 4.5);
    } catch (e) { this.err++; console.warn('wildlife', e); }
  }
  // ---------------------------------------------------------------- (v1.2.8) shooting them
  // every animal near enough to be hit: the sim's, and the prison's dogs when the prison is about
  targets() {
    const P = this.G.prison, T = this.G.trevor?.dogs;   // (v1.7.15: and the dogs at a port on one of Trevor's jobs)
    const p = P?.dogs?.length && P.group?.visible ? P.dogs : null;
    if (!T?.length) return p ? this.sim.list.concat(p) : this.sim.list;
    return this.sim.list.concat(p ? p.concat(T) : T);
  }
  // the body as a capsule: centre height above a.y, half length along the heading, radius (metres)
  body(a) {
    const [model, , bs] = this.modelOf(a), def = MODELS[model], o = def?.o || {}, sc = a.scale * bs;
    const R = o.R || 0.05, W = o.W || R, L = o.L || 0.1, leg = o.leg || 0;
    if (a.dead) return { c: W * sc + (a.lift || 0), h: L * sc, r: Math.max(0.1, R * sc * 1.2), sc, R, W, leg, L };
    return { c: (leg + R) * sc + (a.lift || 0), h: L * sc, r: Math.max(0.1, R * sc * 1.25), sc, R, W, leg, L };
  }
  // the nearest animal along a ray from o (unit d), within maxT: { t, a } or null. hitSeg(o, d, A, B, r) -> t
  rayHit(o, d, maxT, hitSeg) {
    let best = null, bt = maxT;
    const A = this._ra ||= new THREE.Vector3(), B = this._rb ||= new THREE.Vector3();
    for (const a of this.targets()) {
      if (a.gone || a.hidden || a.state === 'under') continue;
      const dx = a.x - o.x, dz = a.z - o.z; if (dx * dx + dz * dz > (bt + 2) ** 2) continue;
      const b = this.body(a), ch = Math.cos(a.heading), sh = Math.sin(a.heading), y = a.y + b.c;
      A.set(a.x - ch * b.h, y, a.z - sh * b.h); B.set(a.x + ch * b.h, y, a.z + sh * b.h);
      const t = hitSeg(o, d, A, B, b.r);
      if (t != null && t < bt) { bt = t; best = a; }
    }
    return best ? { t: bt, a: best } : null;
  }
  isBird(a) { const k = MODELS[this.modelOf(a)[0]]?.kind; return k === 'bird' || k === 'raptor' || k === 'waterbird'; }
  // hurt an animal (damage as the guns count it): small ones die of anything, a deer or dog of a round, a cow of two.
  // p: where it was hit; dx, dz: the way the round or blow was going. Returns true if that killed it.
  hurt(a, dmg, p, dx, dz, how = 'shot') {
    if (!a || a.dead) { if (a && p) this.bleed(a, p, dx, dz, 0.5); return false; }
    const b = this.body(a), size = b.L * b.sc;
    a.hp ??= size > 0.75 ? 70 : size > 0.28 ? 30 : 1;
    a.hp -= dmg;
    if (p) this.bleed(a, p, dx, dz, 1);
    if (a.hp > 0) {   // hit but up: it bolts
      this.sim.bang(a.x - dx, a.z - dz, 4, 2);
      return false;
    }
    if (a.handler !== undefined && !this.sim.list.includes(a)) this.killPrisonDog(a);
    else this.sim.kill(a, dx, dz, how === 'blast' ? 3 : 1);
    if (a.key === 'dog') this.sim.say?.(a, 'yelp', 1);
    this.G.events?.emit?.('animalKilled', { key: a.key, x: a.x, z: a.z, owned: !!(a.owner || a.handler), how });
    return true;
  }
  killPrisonDog(a) {
    a.dead = true; a.mode = 8; a.amp = 0; a.speed = 0; a.wag = 0; a.look = 0; a.pitch = 0; a.roll = 0;
    if (a.handler && a.handler.dog === a) a.handler.dog = null;
  }
  // blood (feathers too, for a bird) where the round went in, and a stain on the ground under it
  bleed(a, p, dx, dz, k) {
    const G = this.G, fx = G.combat?.fx, D = G.breakables?.debris; if (!fx) return;
    const l = Math.hypot(dx, dz) || 1, ux = dx / l, uz = dz / l, bird = this.isBird(a), small = this.body(a).L * this.body(a).sc < 0.15;
    const v = this.v.set(ux * 1.4, 0.6, uz * 1.4);
    fx.puff(p, v, [0.32, 0.02, 0.018], 0.85 * k, 0.05, small ? 0.22 : 0.4, 0.6);
    D?.burst?.('grit', bird ? 2 : 4, p.x, p.y, p.z, ux * 1.6, 1.2, uz * 1.6, 0.5, [0.3, 0.02, 0.02]);
    if (bird) {   // a burst of feathers in the bird's own colour, drifting down
      const c = this.modelOf(a)[1], h = Array.isArray(c) && typeof c[0] === 'number' ? c[0] : 0x8a8580, col = [(h >> 16 & 255) / 255, (h >> 8 & 255) / 255, (h & 255) / 255];
      fx.puff(p, this.v.set(ux * 0.6, 0.9, uz * 0.6), [col[0] * 0.9 + 0.1, col[1] * 0.9 + 0.1, col[2] * 0.9 + 0.1], 0.9, 0.06, small ? 0.35 : 0.6, 1.6);
      D?.burst?.('grit', 6, p.x, p.y, p.z, ux, 0.8, uz, 0.9, [0.6, 0.58, 0.55]);
    }
    const g = G.tiles.ground(a.x, a.z, a.y + 0.5);
    if (g != null && k >= 1 && Math.abs(g - a.y) < 1.5) fx.hole(this.v.set(a.x + ux * 0.2, g + 0.02, a.z + uz * 0.2), this.up, small ? 0.12 : 0.3, [0.22, 0.015, 0.012]);
  }
  // a blast at pos: everything within the radius dies, everything for a long way round bolts
  blast(pos, radius) {
    this.sim.bang(pos.x, pos.z, 8, 5);
    for (const a of [...this.targets()]) {
      if (a.dead || a.gone || a.hidden) continue;
      const dx = a.x - pos.x, dz = a.z - pos.z, d = Math.hypot(dx, dz, (a.y - pos.y) * 0.7);
      if (d > radius) continue;
      this.hurt(a, 300 * (1 - d / radius) + 40, this.v.set(a.x, a.y + this.body(a).c, a.z).clone(), dx, dz, 'blast');
    }
  }
  // a punch, kick or knife: the nearest animal in front within reach. Returns it if one was hit
  melee(me, reach, dmg, how) {
    const fx = Math.cos(me.heading), fz = Math.sin(me.heading); let best = null, bd = reach;
    for (const a of this.targets()) {
      if (a.dead || a.gone || a.hidden || a.fl) continue;
      const dx = a.x - me.x, dz = a.z - me.z, d = Math.hypot(dx, dz); if (d > bd || d < 0.05 || Math.abs(a.y - me.y) > 1.2) continue;
      if ((dx * fx + dz * fz) / d < 0.4) continue; bd = d; best = a;
    }
    if (best) this.hurt(best, dmg, this.v.set(best.x, best.y + this.body(best).c, best.z).clone(), fx, fz, how);
    return best;
  }
  modelOf(a) {
    if (a._m) return a._m;
    return (a._m = this.pick(a));
  }
  pick(a) {
    if (a.key === 'dog') { const D = COATS.dog[Math.floor(a.breed * COATS.dog.length) % COATS.dog.length]; return [D.model, D.c, D.s || 1]; }
    const model = a.key;
    let coat;
    if (typeof a.coat === 'string') coat = COATS[a.coat][0];
    else { const L = COATS[model]; coat = L[(a.coat != null ? a.coat : Math.floor(a.seed * L.length)) % L.length]; }
    return [model, coat, 1];
  }
  draw(cam) {
    if (this.err > 3) return;
    try {
      const R = this.R, sim = this.sim, ds = sim.drawScale, info = this.camInfo;
      R.begin();
      for (const a of this.targets()) {   // (v0.95: and the prison's dogs; v1.7.15: Trevor's)
        if (a.hidden || a.gone) continue;
        const dx = a.x - cam.x, dz = a.z - cam.z, dy = a.y - cam.y, d = Math.sqrt(dx * dx + dz * dz + dy * dy), far = a.S.draw * ds;
        if (d > far) continue;
        const [model, coat, bs] = this.modelOf(a), def = MODELS[model]; if (!def) continue;
        const size = (def.o.L || 0.3) * 2 * a.scale * bs + 0.5;
        if (!info.visible(a.x, a.y + size * 0.4, a.z, size)) continue;
        const fade = Math.min(1, (far - d) / (far * 0.08));
        let y = a.y + (a.lift || 0);
        if (a.swimming && !a.fl) y -= ((def.o.leg || 0) + (def.o.R || 0.1) * 0.75) * a.scale * bs;
        const dt = Math.min(0.05, this.G.dt || 0.016), ek = 1 - Math.exp(-10 * dt);
        a._drop = a._drop == null ? (a.drop || 0) : a._drop + ((a.drop || 0) - a._drop) * ek;
        a._pitch = a._pitch == null ? (a.pitch || 0) : a._pitch + ((a.pitch || 0) - a._pitch) * ek;
        a._look = a._look == null ? (a.look || 0) : a._look + ((a.look || 0) - a._look) * ek;
        const o = this.o || (this.o = {});
        o.x = a.x; o.y = y; o.z = a.z; o.heading = a.heading; o.phase = a.phase; o.amp = a.amp; o.mode = a.mode; o.scale = a.scale * bs * fade;
        o.coat = coat; o.seed = a.seed; o.drop = a._drop; o.wag = a.wag; o.look = a._look; o.pitch = a._pitch; o.plain = a.plain;
        if (a.dead) {   // (v1.2.8) over on its side: the shader rolls it about its middle (drop) and lifts it by its half-width (wag)
          const P = def.o, R0 = P.R || 0.05;
          o.mode = 8; o.amp = 0; o.pitch = 0; o.drop = (P.leg || 0) + R0; o.wag = P.W || R0; o.look = 1.45 * (a.roll ?? 1);
          o.y = a.y;
        }
        R.add(model, o);
      }
      for (const n of sim.nests) {
        if (Math.hypot(n.x - cam.x, n.z - cam.z) > 90 * ds || !info.visible(n.x, n.y, n.z, 0.5)) continue;
        const o = this.o || (this.o = {});
        o.x = n.x; o.y = n.y; o.z = n.z; o.heading = n.heading; o.phase = 0; o.amp = 0; o.mode = 0; o.scale = 1; o.coat = COATS[n.model][0]; o.seed = n.seed;
        o.drop = 0; o.wag = 0; o.look = 0; o.pitch = 0; o.plain = false;
        R.add(n.model, o);
      }
      // (v1.2.8) behind the loading screen, while the street characters are warmed (app.js), a dog stands in front of the
      // camera: every animal and bird shares one material, so its shaders (the scene's and the sun's shadow maps') are
      // built then, not when the first animal of the day walks into view
      const G = this.G, wk = G._rigWarm || 0;
      const D = COATS.dog?.[0];
      if (G.loading?.active && wk > 0 && wk < 12 && D && G.camera) {
        const f = G.camera.getWorldDirection(this._wf ||= new THREE.Vector3()), fl = Math.hypot(f.x, f.z) || 1;
        const o = this.o || (this.o = {}), x = cam.x + f.x / fl * 3.5, z = cam.z + f.z / fl * 3.5;
        o.x = x; o.z = z; o.y = G.tiles?.ground?.(x, z, cam.y) ?? cam.y - 1.6; o.heading = 0; o.phase = 0; o.amp = 0; o.mode = 0; o.scale = 1;
        o.coat = D.c; o.seed = 0.5; o.drop = 0; o.wag = 0; o.look = 0; o.pitch = 0; o.plain = false;
        R.add(D.model, o);
      }
      R.end();
      this.drawLeads(cam);
    } catch (e) { this.err++; console.warn('wildlife', e); }
  }
  drawLeads(cam) {
    let n = 0;
    const L = this.leads, m = this.m, v = this.v, q = this.q, s = this.s;
    const seg = (ax, ay, az, bx, by, bz) => {
      v.set(bx - ax, by - ay, bz - az); const len = v.length(); if (len < 1e-3) return;
      q.setFromUnitVectors(this.up, v.multiplyScalar(1 / len));
      m.compose(v.set(ax, ay, az), q, s.set(1, len, 1)); L.setMatrixAt(n++, m);
    };
    for (const a of this.sim.list) {
      if (a.key !== 'dog' || a.offLead || a.gone || n >= LEADS * 2) continue;
      const o = a.owner; if (!o || o.gone) continue;
      if (Math.hypot(a.x - cam.x, a.z - cam.z) > 60) continue;
      const [model, , bs] = this.modelOf(a), P = MODELS[model].o, sc = a.scale * bs;
      const oh = o.heading || 0, side = a.side || 1;
      // from the hand on the dog's side to the collar behind its head
      const hx = o.x + Math.sin(oh) * 0.3 * side + Math.cos(oh) * 0.08, hz = o.z - Math.cos(oh) * 0.3 * side + Math.sin(oh) * 0.08, hy = (o.y || 0) + 0.82;
      const fwd = P.L * 0.85 * sc, cx = a.x + Math.cos(a.heading) * fwd, cz = a.z + Math.sin(a.heading) * fwd, cy = a.y + (P.leg + P.R * 1.55) * sc - (a.mode === 2 ? a.drop * sc : 0);
      const gap = Math.hypot(hx - cx, hy - cy, hz - cz), sag = Math.max(0.02, (1.9 - gap) * 0.3);
      const mx = (hx + cx) / 2, my = (hy + cy) / 2 - sag, mz = (hz + cz) / 2;
      seg(hx, hy, hz, mx, my, mz); seg(mx, my, mz, cx, cy, cz);
    }
    L.count = n; L.visible = n > 0;
    if (n) L.instanceMatrix.needsUpdate = true;
  }
}
