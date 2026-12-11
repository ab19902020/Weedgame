// Streams 256 m world tiles around a focus point in two LOD rings and keeps the
// collision / ground-height data the simulation needs for loaded tiles.
import * as THREE from 'three/webgpu';
import { atlasData, atlasTex, ATLAS_N } from './env.js';
import { terrainMaterial, groundMaterial, markingMaterial, structMaterial, buildingMaterial, treeMaterials, lampMaterial, waterMaterial } from './materials.js';
import { crownGeometry, trunkGeometry } from './vegetation.js';
import { dressCoastTile } from './coastRoads.js';
import { withTileFade } from './tileFade.js';
import { buildSurfaceIndex, sampleSurfaces, chooseSurface, terrainMeshHeight } from './drivingSurface.js';

const TILE = 256, NT = 65;

// A tile's trees, bushes and lamps: instanced meshes that take their instance matrices as vertex attributes
// (userData.attrInstancing: main.js), not three.js's uniform array. The uniform array's name and length are written
// into the shader (NodeBuffer_<id>, array<mat4x4, n>), so every tile's meshes needed brand-new shaders, built on the
// spot as each tile streamed in, and the whole array went up to the GPU again every frame though trees never move.
// As attributes, every tile's trees share one shader, and the matrices go up once (and again only when one changes).
function instances(geo, mat, n) { const im = new THREE.InstancedMesh(geo, mat, n); im.userData.attrInstancing = true; return im; }
// (v1.4.8) ...and kept when their tile goes, for the next tile in: three.js keys an instanced mesh's built shader to the
// mesh itself (RenderObject.getMaterialCacheKey adds the object's uuid), so every new tile's trees, bushes and lamps
// had their node graphs built again on the frame the tile came in (15-35 ms each on a desktop, more on a phone; the
// GPU program itself was shared). A mesh taken from the pool is already built. Pooled by geometry and material, in
// power-of-two sizes (a mesh draws only its count; the rest of its buffer is unused)
const POOL_MAX = 24;
function poolKey(geo, mat, cap) { return geo.id + ':' + mat.id + ':' + cap; }
export function takeInstances(pool, geo, mat, n) {
  let cap = 16; while (cap < n) cap *= 2;
  const im = pool.get(poolKey(geo, mat, cap))?.pop();
  if (!im) { const m = instances(geo, mat, cap); m.userData.poolCap = cap; m.count = n; return m; }
  im.count = n; im.visible = true; im.castShadow = false; im.receiveShadow = false; delete im.userData.tf;
  im.userData._cast = undefined;   // (perf.js: what it casts, read afresh)
  im.position.set(0, 0, 0); im.rotation.set(0, 0, 0); im.scale.set(1, 1, 1);
  im.updateMatrix(); im.matrixWorldNeedsUpdate = true;
  im.boundingBox = null; im.boundingSphere = null;
  im.instanceMatrix.clearUpdateRanges?.();
  im.instanceMatrix.needsUpdate = true;   // (all of it written again by the new tile)
  if (im.instanceColor) { im.instanceColor.clearUpdateRanges?.(); im.instanceColor.needsUpdate = true; }
  return im;
}
export function giveInstances(pool, im) {
  const cap = im.userData.poolCap; if (!cap) return false;
  const k = poolKey(im.geometry, im.material, cap), l = pool.get(k) || (pool.set(k, []), pool.get(k));
  if (l.length >= POOL_MAX) return false;
  im.removeFromParent(); l.push(im);
  return true;
}

// (v1.2.8) the station platforms and the added deck sources, onto out (Tiles.addDecks)
// the rendered road/pavement/deck heights under (px, pz) from tile t and the eight round it (vehicleGround)
function ringSurfaces(T, t, px, pz, out) {
  for (let dx = -1; dx <= 1; dx++) for (let dz = -1; dz <= 1; dz++) {
    const q = T.byNum?.get((t.ix + dx) * 100003 + t.iz + dz); if (!q) continue;
    const index = q.driveSurface ||= buildSurfaceIndex(q.data);
    sampleSurfaces(index, px - q.data.ox, pz - q.data.oz, out);
  }
}
// any of them within 2 m of the reference height (or any at all, without one)
function nearSurface(c, ref) {
  if (!Number.isFinite(ref)) return c.length > 0;
  for (let i = 0; i < c.length; i++) if (Math.abs(c[i] - ref) <= 2.0) return true;
  return false;
}
// (v1.7.10) a tile's drawn bridge decks (tileWorker deckLines: n, kind, width, then n points x y z, tile-local) with
// their bounds, for Tiles.ceiling
function deckIndex(D) {
  const out = []; if (!D) return out;
  for (let o = 0; o + 3 <= D.length;) {
    const n = D[o], hw = D[o + 2] / 2, p = (D.subarray || D.slice).call(D, o + 3, o + 3 + n * 3); o += 3 + n * 3;
    if (n < 2) continue;
    let x0 = Infinity, x1 = -Infinity, z0 = Infinity, z1 = -Infinity;
    for (let k = 0; k < p.length; k += 3) { x0 = Math.min(x0, p[k]); x1 = Math.max(x1, p[k]); z0 = Math.min(z0, p[k + 2]); z1 = Math.max(z1, p[k + 2]); }
    const m = hw + 0.5; out.push({ p, hw, x0: x0 - m, x1: x1 + m, z0: z0 - m, z1: z1 + m });
  }
  return out;
}
function moreDecks(T, x, z, out) {
  if (T.extraDecks) T.extraDecks(x, z, out);
  const P = T.deckProviders; if (P) for (let i = 0; i < P.length; i++) P[i](x, z, out);
  return out;
}
export class Tiles {
  constructor(scene, manifest, net, opts = {}) {
    this.scene = scene; this.manifest = manifest; this.net = net; this.renderer = opts.renderer || null; this.gpuReady = false;
    this.island = opts.island || null;
    this.extraFootprints = null;
    this.R0 = opts.r0 ?? 400; this.R1 = opts.r1 ?? 1150;
    this.exists = new Set(manifest.tiles);
    this.tiles = new Map();      // key -> {lod, group, data, slot}
    this.imPool = new Map();     // (v1.4.8) trees, bushes and lamps of tiles gone, for tiles coming (takeInstances)
    this.pending = new Map();    // key -> lod requested
    this.inflight = 0; this.maxInflight = opts.inflight ?? 3;
    this.freeSlots = Array.from({ length: 256 }, (_, i) => i);
    this.mats = {
      terrain: terrainMaterial(), ground: groundMaterial(), mark: markingMaterial(), struct: structMaterial(), water: waterMaterial(),
      building: buildingMaterial(), lamp: lampMaterial(), ...treeMaterials(),
    };
    // (v1.7.2) every tile material dissolves in by its mesh's fade (tileFade.js): tiles fade in, not pop in
    for (const k in this.mats) withTileFade(this.mats[k]);
    this.fadeOn = false;   // (app.js: on once play has started; while loading or after a teleport they come in whole)
    this.airFade = 1;      // (droneSky.js: the whole street layer, dissolved out high up where the far map takes over)
    this.shadows = !!opts.shadows;
    this.colGrid = new Map();    // 32 m cells -> [tileKey, buildingIndex]
    this.listeners = [];
    this.workers = [];
    const nW = opts.workers ?? 2;
    for (let i = 0; i < nW; i++) {
      const w = new Worker(opts.workerUrl || 'worker.js');
      w.onmessage = ev => this.onResult(ev.data);
      w.postMessage({
        type: 'init', pts: net.pts, pstart: net.pstart, pcount: net.pcount, width: net.width, flags: net.flags, cls: net.cls, dead: net.dead,
        pav: net.pav, lanesF: net.lanesF, lanesB: net.lanesB, cutA: net.cutA, cutB: net.cutB, ctrlA: net.ctrlA, ctrlB: net.ctrlB,
        classes: net.classes, crossings: net.crossings, ea: net.ea, eb: net.eb, rise: net.rise, addedBridges: net.addedBridges, merged: net.mergedBridges,
        shoulder: net.shoulder, strip: net.strip, barriers: net.barriers,
        slabs: [...(net.slabRange || new Map())].flatMap(([e, rs]) => rs.flatMap(r => [e, r[0], r[1]])), connector: net.connector,
        bays: (net.busBays || []).flatMap(b => [b.e, b.s, b.side, b.laneW, b.served ? 1 : 0]),
        approaches: net.controllers.flatMap(c => c.approaches.map(a => [a[0], a[1], a[2]])),
        driveCls: net.classes.map((c, i) => [c, i]).filter(([c]) => !/footway|path|pedestrian|steps|cycleway|bridleway|corridor/.test(c)).map(([, i]) => i),
        platforms: opts.platforms || [], railLines: opts.railLines || [],
      });
      this.workers.push(w);
    }
    this.wi = 0;
    this.base = opts.base || 'world/';
    this.loaded = 0; this.errors = 0;
    this._m = new THREE.Matrix4(); this._q = new THREE.Quaternion(); this._s = new THREE.Vector3();
    this._p = new THREE.Vector3(); this._c = new THREE.Color(); this._up = new THREE.Vector3(0, 1, 0);
    this._lcPos = new THREE.Vector2();
    this._aslotPool = [];
    this.buildShared();
  }
  buildShared() {
    // tree geometries (leaf-card crowns, forked trunks: vegetation.js)
    this.crownGeo = crownGeometry();
    this.bushGeo = crownGeometry(16);   // shrubs and hedge bushes (tileWorker plantings), same leaf material; few cards: there are thousands
    this.trunkGeo = trunkGeometry();
    // street lamp: pole + arm + head (lampHead attribute = 1 on the luminaire); pole extends 1.2 m underground so slopes never show a gap
    const parts = [];
    const pole = new THREE.CylinderGeometry(0.07, 0.1, 8.7, 6).translate(0, 3.15, 0);
    const arm = new THREE.BoxGeometry(1.3, 0.08, 0.08).translate(-0.6, 7.45, 0);
    const head = new THREE.BoxGeometry(0.7, 0.12, 0.3).translate(-1.2, 7.35, 0);
    for (const [g, v] of [[pole, 0], [arm, 0], [head, 1]]) {
      const gg = g.toNonIndexed(); gg.setAttribute('lampHead', new THREE.Float32BufferAttribute(new Float32Array(gg.attributes.position.count).fill(v), 1)); parts.push(gg);
    }
    this.lampGeo = mergeGeos(parts);
    this.lampHeadGeo = parts[2];
    // (v1.7.11/v1.8.2) far tiles' lamps: full lamp with 2 m underground footing so it stands firmly on coarser far terrain
    { const farPole = new THREE.CylinderGeometry(0.07, 0.1, 9.5, 6).translate(0, 2.75, 0).toNonIndexed();
      farPole.setAttribute('lampHead', new THREE.Float32BufferAttribute(new Float32Array(farPole.attributes.position.count), 1));
      this.lampFarGeo = mergeGeos([farPole, parts[1], parts[2]]); }
    // (v1.7.11) and their trees: the map's trees drawn on far tiles too (before, only on the tiles in full detail, so
    // they sprang up and vanished as the detail ring moved with you), with a lighter crown and a plain trunk
    this.farCrownGeo = crownGeometry(24);
    this.farTrunkGeo = new THREE.CylinderGeometry(0.11, 0.2, 1, 5, 1, true).translate(0, 0.5, 0);
  }
  key(ix, iz) { return ix + '_' + iz; }
  // look: optional { x, z } camera forward (unit) and { vx, vz } travel velocity (m/s) for look-ahead priority
  update(fx, fz, look = null) {
    this.fx = fx; this.fz = fz; this._look = look;
    this.drain(this.drainMs ?? 4);
    this.fadeTick();
    const want = new Map();
    // (v1.6.3) flying (app.js sets this.air: height above the ground, ground speed): from up there the street detail
    // of the near ring can't be seen, and swapping it in and out under a fast plane was most of the pop-in. Over
    // 80 m it shrinks, over 200 m (above any roof here) it's the lighter tiles everywhere; and the queue looks much further ahead
    const air = this.air, agl = air ? air.agl : 0;
    const R0 = !air ? this.R0 : agl > 200 ? 0 : agl > 80 ? 260 : this.R0;
    this.maxInflight = air ? 6 : (this.inflight0 ??= this.maxInflight);
    const r = Math.ceil(this.R1 / TILE) + 1, cx = Math.floor(fx / TILE), cz = Math.floor(fz / TILE);
    for (let ix = cx - r; ix <= cx + r; ix++) for (let iz = cz - r; iz <= cz + r; iz++) {
      const k = this.key(ix, iz); if (!this.exists.has(k) && !this.island?.isCoastTile(k)) continue;
      const d = Math.hypot((ix + 0.5) * TILE - fx, (iz + 0.5) * TILE - fz);
      const cur = this.tiles.get(k);
      const hyst = cur ? 60 : 0;
      if (d < R0 + (R0 && cur && cur.lod === 0 ? hyst : 0)) want.set(k, [0, d]);
      else if (d < this.R1 + hyst) want.set(k, [1, d]);
    }
    // unload
    for (const [k, t] of this.tiles) if (!want.has(k)) this.unload(k);
    // request order: the near ring first, then tiles in front of the camera and along the direction of travel
    // (projected ~4 s ahead), tiles behind last
    const ahead = air ? 9 : 4, ax = fx + (look?.vx || 0) * ahead, az = fz + (look?.vz || 0) * ahead, lx = look?.x || 0, lz = look?.z || 0;
    const score = (k, d) => {
      const [ix, iz] = k.split('_').map(Number), tx = (ix + 0.5) * TILE, tz = (iz + 0.5) * TILE;
      const da = Math.hypot(tx - ax, tz - az), cos = d > 1 ? ((tx - fx) * lx + (tz - fz) * lz) / d : 1;
      return Math.min(d, da) * (1.25 - 0.45 * cos) - (d < 300 ? 1e5 : 0);
    };
    const todo = [...want].filter(([k, [lod]]) => { const t = this.tiles.get(k); return (!t || t.lod !== lod) && this.pending.get(k) !== lod; })
      .map(e => [e[0], e[1], score(e[0], e[1][1])]).sort((a, b) => a[2] - b[2]);
    let coastBuilt = 0;
    for (const [k, [lod]] of todo) {
      if (!this.exists.has(k) && this.island?.isCoastTile(k)) {
        // Generate at most 1 coastal tile per frame (or 4 while booting) so shoreline streaming never hitches
        if (coastBuilt >= (this.tiles.size < 6 ? 4 : 1)) continue;
        coastBuilt++;
        const [ix, iz] = k.split('_').map(Number);
        const d = this.island.buildTileData(ix, iz, lod);
        this.pending.set(k, lod);
        const q = this.ready || (this.ready = []);
        const dup = q.findIndex(x => x.key === k);
        if (dup >= 0) q[dup] = d; else q.push(d);
        continue;
      }
      if (this.inflight >= this.maxInflight) break;
      this.pending.set(k, lod); this.inflight++;
      this.workers[this.wi++ % this.workers.length].postMessage({ type: 'tile', key: k, lod, url: this.base + 'tiles/' + k + '.bin' });
    }
    this.want = want;
  }
  get busy() { return this.inflight > 0; }
  // (v1.7.2) the tiles fading in, and the whole layer's fade high up (tileFade.js): 0.7 s from nothing to whole
  fadeTick() {
    const now = performance.now(), A = this.airFade;
    for (const t of this.tiles.values()) {
      if (t.fade < 1) t.fade = Math.min(1, (now - t.born) / 700);
      if (t.treeFade < 1) this.fadeTrees(t, Math.min(1, (now - t.born) / 900));
      const tf = t.fade * A; if (t.group.userData.tf !== tf) t.group.userData.tf = tf;
    }
  }
  fadeTrees(t, f) {
    t.treeFade = f;
    for (const m of [t.treeMesh?.crowns, t.treeMesh?.trunks, t.bushMesh]) if (m) { if (f < 1) m.userData.tf = f; else delete m.userData.tf; }
  }
  // drawn in full (its far stand-ins can go: farCity.js): faded in, and the street layer not fading out
  solid(t) { return t.fade >= 1 && this.airFade >= 0.999 && t.group.visible; }
  // A finished tile from a worker. Building it into meshes takes the main thread a few milliseconds, and several can
  // arrive within one frame when moving fast (the stutter when driving), so they wait in a queue and the frame
  // loop adds them at most one per frame during play, prioritized in the direction of travel (drain()).
  onResult(d) {
    this.inflight--;
    if (d.error) { if (this.pending.get(d.key) === d.lod) this.pending.delete(d.key); this.errors++; console.error('tile', d.key, d.error); return; }
    const w = this.want && this.want.get(d.key);
    if (w && w[0] !== d.lod) { if (this.pending.get(d.key) === d.lod) this.pending.delete(d.key); return; }
    if (performance.now() - (this.lastDrain || 0) > 2500) { this.apply(d); return; }
    const q = this.ready || (this.ready = []);
    const dup = q.findIndex(x => x.key === d.key);
    if (dup >= 0) q[dup] = d; else q.push(d);
  }
  drain(budgetMs = 4) {
    this.lastDrain = performance.now();
    const q = this.ready; if (!q || !q.length) return;
    const t0 = performance.now(), fx = this.fx, fz = this.fz, look = this._look;
    const vx = look?.vx || 0, vz = look?.vz || 0, sp = Math.hypot(vx, vz);
    const lx = sp > 2 ? vx / sp : (look?.x || 0), lz = sp > 2 ? vz / sp : (look?.z || 0);
    const ahead = this.air ? 8 : 3.5, ax = fx + vx * ahead, az = fz + vz * ahead;
    const prio = d => {
      const tx = d.ox + 128, tz = d.oz + 128, dx = tx - fx, dz = tz - fz, dist = Math.hypot(dx, dz);
      const da = Math.hypot(tx - ax, tz - az), cos = dist > 1 ? (dx * lx + dz * lz) / dist : 1;
      return d.lod * 2e4 + Math.min(dist, da) * (1.25 - 0.45 * cos) - (dist < 260 ? 1e5 : 0);
    };
    q.sort((a, b) => prio(a) - prio(b));
    // During active play cap to 1 tile mesh commit per frame so driving fast or racing never triggers micro-stutters.
    // While booting/loading initial ground under the player, allow fast batching.
    // (v1.6.3: flying, a plane crosses a tile every few seconds: up to three a frame, in 8 ms, so they keep up)
    const maxCommits = Math.max(this.maxCommitsPerFrame ?? (this.tiles.size < 6 ? 12 : 1), this.air ? 3 : 1);
    const budget = this.tiles.size < 6 ? 60 : Math.max(budgetMs, this.air ? 8 : 0);
    let n = 0;
    while (q.length && n < maxCommits && (n === 0 || performance.now() - t0 < budget)) {
      const item = q.shift();
      if (this.apply(item)) n++;
    }
  }
  apply(d) {
    if (this.pending.get(d.key) === d.lod) this.pending.delete(d.key);
    const w = this.want && this.want.get(d.key);
    if (!w || w[0] !== d.lod) return false; // stale
    if(this.island?.coastRoads)dressCoastTile(d,this.island.coastRoads);
    const old = this.tiles.get(d.key), oldTrees = !!old?.treeMesh;
    const slot = old ? old.slot : this.freeSlots.shift();
    if (old) this.disposeTile(old, true);
    const t = { key: d.key, lod: d.lod, slot, data: d, group: new THREE.Group(), ix: d.ix, iz: d.iz };
    // (v1.7.2) fading in: a tile new to view from nothing; one swapping to full detail, just what it adds (its trees)
    const fresh = this.fadeOn && performance.now() - (this.lastDrain || 0) < 2500;
    // ((v1.7.11) not when its far trees were already standing there: they'd dip out and fade back)
    t.fade = fresh && !old ? 0 : 1; t.treeFade = fresh && old && old.lod === 1 && d.lod === 0 && !oldTrees ? 0 : 1; t.born = performance.now();
    t.group.userData.tf = t.fade * this.airFade;
    t.group.position.set(d.ox, 0, d.oz);
    t.group.matrixAutoUpdate = false; t.group.updateMatrix();
    // Keep gameplay landcover intact. Coastal shale and cliff faces have their own
    // atlas colours. Roads stamped into the terrain take precedence over both.
    const cover = d.shoreCover ? d.lc.slice() : d.lc;
    if (d.shoreCover) for (let k = 0; k < cover.length; k++) {
      if (d.shoreCover[k] && (cover[k] === 18 || cover[k] === 19)) cover[k] = d.shoreCover[k];
    }
    // landcover into atlas
    const sx = (slot % 16) * 128, sy = Math.floor(slot / 16) * 128;
    for (let r = 0; r < 128; r++) atlasData.set(cover.subarray(r * 128, r * 128 + 128), (sy + r) * ATLAS_N + sx);
    // upload only this tile's 128x128 block once the atlas is on the GPU (re-uploading all 4 MB per tile caused hitches)
    if (this.renderer && this.gpuReady) {
      const sc = this._lcScratch || (this._lcScratch = Object.assign(new THREE.DataTexture(new Uint8Array(128 * 128), 128, 128, THREE.RedFormat), { magFilter: THREE.NearestFilter, minFilter: THREE.NearestFilter }));
      sc.image.data.set(cover); sc.needsUpdate = true;
      try { this.renderer.initTexture(sc); this.renderer.copyTextureToTexture(sc, atlasTex, null, this._lcPos.set(sx, sy)); } catch (e) { atlasTex.needsUpdate = true; }
    } else atlasTex.needsUpdate = true;
    // terrain
    const tg = new THREE.BufferGeometry();
    tg.setAttribute('position', new THREE.BufferAttribute(d.terrain.position, 3));
    tg.setAttribute('normal', new THREE.BufferAttribute(d.terrain.normal, 3));
    const nv = d.terrain.position.length / 3;
    const pool = this._aslotPool, wantLen = nv * 2;
    let sl = null;
    for (let pi = pool.length - 1; pi >= 0; pi--) if (pool[pi].length === wantLen) { sl = pool.splice(pi, 1)[0]; break; }
    if (!sl) sl = new Float32Array(wantLen);
    const slx = slot % 16, sly = Math.floor(slot / 16);
    for (let i = 0; i < nv; i++) { sl[i * 2] = slx; sl[i * 2 + 1] = sly; }
    tg.setAttribute('aslot', new THREE.BufferAttribute(sl, 2));
    t._aslot = sl;
    tg.setIndex(new THREE.BufferAttribute(d.terrain.index, 1));
    tg.computeBoundingSphere();
    this.addMesh(t, tg, this.mats.terrain, { receive: true }).name = 'terrain';
    // buildings
    const bg = geoFrom(d.buildings, 'bA', 4);
    if (bg) this.addMesh(t, bg, this.mats.building, { cast: d.lod === 0 && this.budget?.shadow?.buildings !== false, receive: true }).name = 'buildings';
    // open water: a surface over the carved bed (lakes, rivers, brooks), drawn after the opaque world
    // (v1.4.9) off the mainland (the island's coast tiles), the old map's water over a bed below sea level is in the
    // sea: the ocean (island.js IslandOcean) draws it there, with its waves, surf and the boat's wake, so it's left out
    // here (its surface, at the old river's levels, stood up to 2 m over the sea in places, hiding the surf and, in the
    // shallows, a boat). Water over a bed above the sea (a river on the land) stays; swimming still uses the level grid.
    let wIdx = d.water?.index;
    if (wIdx && this.island) {
      const [ix, iz] = d.key.split('_').map(Number), sea = this.island.seaY, P = d.water.position, D = d.water.depth;
      if (!this.island.hasLand(ix, iz)) {
        const keep = [], under = v => P[v * 3 + 1] - D[v] < sea - 0.05;
        for (let i = 0; i < wIdx.length; i += 3) if (!(under(wIdx[i]) && under(wIdx[i + 1]) && under(wIdx[i + 2]))) keep.push(wIdx[i], wIdx[i + 1], wIdx[i + 2]);
        wIdx = keep.length ? new Uint32Array(keep) : null;
      }
    }
    if (d.water && wIdx) {
      const wg = new THREE.BufferGeometry();
      wg.setAttribute('position', new THREE.BufferAttribute(d.water.position, 3));
      const wn = new Float32Array(d.water.position.length); for (let i = 1; i < wn.length; i += 3) wn[i] = 1;
      wg.setAttribute('normal', new THREE.BufferAttribute(wn, 3));
      wg.setAttribute('wDepth', new THREE.BufferAttribute(d.water.depth, 1));
      wg.setIndex(new THREE.BufferAttribute(wIdx, 1));
      wg.computeBoundingSphere();
      const wm = this.addMesh(t, wg, this.mats.water, { receive: true });
      wm.renderOrder = 1;
    }
    const gg = geoFrom(d.ground, 'surf', 1); if (gg) this.addMesh(t, gg, this.mats.ground, { receive: true }).name = 'ground';
    const sg = geoFrom(d.struct, 'surf', 1); if (sg) t.structMesh = this.addMesh(t, sg, this.mats.struct, { cast: d.lod === 0 && this.budget?.shadow?.props !== false, receive: true });
    if (d.lod === 0) {
      const mg = geoFrom(d.markings, 'surf', 1); if (mg) this.addMesh(t, mg, this.mats.mark, { receive: true }).name = 'markings';
      this.addTrees(t, d.trees);

      if (d.bushes && d.bushes.length) this.addBushes(t, d.bushes);
      this.addSigns(t, d.signs);
      this.registerCollision(t);
      // road segments this tile carries on a deck over sagging ground (tileWorker.js): ground() rides on them
      if (d.decks && d.decks.length && this.net) { const m = this.net.sagDeck || (this.net.sagDeck = new Map()); for (const j of d.decks) m.set(j, (m.get(j) || 0) + 1); }
    }
    else if (d.trees?.length && this.budget?.farTrees !== false) this.addTrees(t, d.trees, true);
    this.addLamps(t,d.lamps || []);
    if (t.treeFade < 1) this.fadeTrees(t, 0);
    this.scene.add(t.group);
    this.tiles.set(d.key, t); (this.byNum ||= new Map()).set(d.ix * 100003 + d.iz, t); this._lt = null;
    this.loaded++;
    for (const f of this.listeners) f('load', t);
    return true;
  }
  addMesh(t, geo, mat, o = {}) {
    const m = new THREE.Mesh(geo, mat);
    m.castShadow = this.shadows && !!o.cast; m.receiveShadow = this.shadows && !!o.receive;
    m.matrixAutoUpdate = false;
    t.group.add(m);
    return m;
  }
  // Exact rendered height of tile t's terrain mesh at tile-local (x, z) — matches both 65x65 LOD0 and 17x17 LOD1 triangles
  meshGround(t, x, z) {
    const y = terrainMeshHeight(t?.data?.terrain, x, z);
    return Number.isFinite(y) ? y : null;
  }
  // (far: a far tile's, drawn only: nothing to hit, topple or hide, so no t.trees or treeData; trunks sunk deeper
  // into the coarser ground so no tree ever floats on hills or embankments)
  addTrees(t, tr, far = false) {
    const n = tr.length / 4; if (!n) return;
    const crowns = takeInstances(this.imPool, far ? this.farCrownGeo : this.crownGeo, this.mats.crown, n);
    const trunks = takeInstances(this.imPool, far ? this.farTrunkGeo : this.trunkGeo, this.mats.trunk, n);
    const sink = far ? 1.15 : 0.45;
    const seaMin = t.data?.coastal ? (this.island?.seaY ?? 0) + 0.35 : -Infinity;
    const m = this._m, q = this._q, s = this._s, p = this._p, col = this._c, up = this._up;
    // half-tints (shader multiplies by 2): oak, lime, plane, copper beech, yew
    const PAL = [[0.44, 0.64, 0.34], [0.56, 0.72, 0.33], [0.48, 0.67, 0.39], [0.74, 0.38, 0.31], [0.28, 0.54, 0.32]];
    if (!far) t.trees = [];
    // (per tree, tile-local, for the Blender-grown trees drawn near you, nearTrees.js: x, y, z, height, yaw, species,
    // hash, crown radius)
    const TD = far ? null : (t.treeData = new Float32Array(n * 8));
    let k = 0;
    for (let i = 0; i < n; i++) {
      const x = tr[i * 4], z = tr[i * 4 + 2], code = tr[i * 4 + 3];
      if (!Number.isFinite(x) || !Number.isFinite(z)) continue;
      const my = this.meshGround(t, x, z);
      const y = my != null ? my : tr[i * 4 + 1];
      if (!Number.isFinite(y) || y < seaMin) continue;
      const kind = Math.floor(code % 10), hTag = Math.floor(code / 10);
      const r = hash(x * 13.1 + z * 7.7);
      let H = kind === 1 ? 11 + r * 8 : kind === 2 ? 5 + r * 4 : kind === 3 ? 9 + r * 6 : 8 + r * 6;
      if (hTag > 2) H = hTag;
      const si = kind === 1 ? (r < 0.45 ? 2 : 1) : kind === 2 ? (r < 0.22 ? 3 : 0) : kind === 3 ? 4 : (r < 0.12 ? 3 : 0);
      const cw = H * (si === 4 ? 0.22 + r * 0.05 : 0.30 + r * 0.1);
      let sx = cw, sy = cw * (si === 4 ? 1.55 : si === 1 ? 0.86 : 1.02), sz = cw * (si === 1 ? 1.14 : 1);
      if (kind === 2) { sx *= 1.18; sy *= 0.78; sz *= 1.18; }
      q.setFromAxisAngle(up, r * 6.28);
      m.compose(p.set(x, y + H - sy * 0.9, z), q, s.set(sx, sy, sz)); crowns.setMatrixAt(k, m);
      const trunkH = Math.max(1.1, H - sy * (si === 4 ? 0.55 : 1.05));
      m.compose(p.set(x, y - sink, z), q, s.set(0.85 + H / 18, trunkH + sink - 0.15, 0.85 + H / 18)); trunks.setMatrixAt(k, m);
      col.setRGB(PAL[si][0], PAL[si][1], PAL[si][2]);
      crowns.setColorAt(k, col);
      // Keep compacted source data synced with grounded y so breakables.js & nearTrees.js share exact ground heights
      tr[k * 4] = x; tr[k * 4 + 1] = y; tr[k * 4 + 2] = z; tr[k * 4 + 3] = code;
      if (!far) {
        t.trees.push([x + t.data.ox, z + t.data.oz, H]);
        TD[k * 8] = x; TD[k * 8 + 1] = y; TD[k * 8 + 2] = z; TD[k * 8 + 3] = H; TD[k * 8 + 4] = r * 6.28; TD[k * 8 + 5] = si; TD[k * 8 + 6] = r; TD[k * 8 + 7] = cw;
      }
      k++;
    }
    if (!far && k < n) t.treeData = TD.subarray(0, k * 8);
    crowns.count = k; trunks.count = k;
    crowns.instanceMatrix.needsUpdate = true;
    trunks.instanceMatrix.needsUpdate = true;
    if (crowns.instanceColor) crowns.instanceColor.needsUpdate = true;
    crowns.castShadow = trunks.castShadow = !far && this.shadows && this.budget?.shadow?.trees !== false;
    crowns.receiveShadow = this.shadows;
    crowns.computeBoundingSphere(); trunks.computeBoundingSphere();
    t.group.add(crowns, trunks);
    // breakables.js topples young trees by rewriting their instances, interiors.js hides those inside a building it
    // opens: trunk0 keeps where each trunk stood, so the near trees can follow (nearTrees.js)
    t.treeMesh = { crowns, trunks, trunk0: trunks.instanceMatrix.array.slice() };
  }
  // shrubs and leafy hedges: [x, y, z, sx, sy, sz, yaw, tint] from the worker; tints as for tree species
  addBushes(t, b) {
    const n = b.length / 8, q = this.budget?.bushes ?? 1;
    const keep = q >= 1 ? n : Math.floor(n * q); if (!keep) return;
    const im = takeInstances(this.imPool, this.bushGeo, this.mats.crown, keep);
    t.bushMesh = im; t.bushPos = [];
    const seaMin = t.data?.coastal ? (this.island?.seaY ?? 0) + 0.35 : -Infinity;
    const m = this._m, qq = this._q, s = this._s, p = this._p, col = this._c, up = this._up;
    // half-tints: shrub green, fresh green, dark privet/laurel (hedges), copper-leaved, gorse, flowering
    const PAL = [[0.44, 0.66, 0.34], [0.58, 0.76, 0.35], [0.34, 0.58, 0.30], [0.70, 0.43, 0.34], [0.88, 0.78, 0.24], [0.86, 0.46, 0.58]];   // + gorse yellow, blossom pink
    let k = 0;
    for (let i = 0; i < n && k < keep; i++) {
      if (q < 1 && b[i * 8 + 7] !== 2 && (i * 0.6180339887 % 1) > q) continue;
      const bx = b[i * 8], bz = b[i * 8 + 2], sy = b[i * 8 + 4];
      if (!Number.isFinite(bx) || !Number.isFinite(bz)) continue;
      const my = this.meshGround(t, bx, bz);
      const by = my != null ? my + sy * 0.65 - 0.14 : b[i * 8 + 1];
      if (!Number.isFinite(by) || (my != null && my < seaMin)) continue;
      p.set(bx, by, bz);   // tile-local, grounded onto rendered terrain mesh
      qq.setFromAxisAngle(up, -b[i * 8 + 6]);
      m.compose(p, qq, s.set(b[i * 8 + 3] * 0.5, sy, b[i * 8 + 5] * 0.5));
      im.setMatrixAt(k, m);
      // breakables.js flattens shrubs a car drives through: world x, z, radius, instance
      t.bushPos.push(p.x + t.data.ox, p.z + t.data.oz, Math.max(b[i * 8 + 3], b[i * 8 + 5]) * 0.42, k);
      const c = PAL[b[i * 8 + 7] | 0] || PAL[0], v = 0.9 + ((i * 0.754877666) % 1) * 0.2;
      im.setColorAt(k, col.setRGB(c[0] * v, c[1] * v, c[2] * v));
      k++;
    }
    im.count = k;
    im.instanceMatrix.needsUpdate = true;
    if (im.instanceColor) im.instanceColor.needsUpdate = true;
    // shrubs only cast shadows on high quality (GTAO grounds them otherwise): the shadow pass doubles their cost
    im.castShadow = this.shadows && q >= 1; im.receiveShadow = true;
    im.computeBoundingSphere();
    t.group.add(im);
  }
  addLamps(t, lp) {
    const n = lp.length / 4; if (!n) return;
    const im = takeInstances(this.imPool, t.lod ? this.lampFarGeo : this.lampGeo, this.mats.lamp, n);
    const seaMin = t.data?.coastal ? (this.island?.seaY ?? 0) + 0.3 : -Infinity;
    const m = this._m, q = this._q, s = this._s.set(1, 1, 1), p = this._p, up = this._up;
    t.lamps = [];
    let k = 0;
    for (let i = 0; i < n; i++) {
      const x = lp[i * 4], rawY = lp[i * 4 + 1], z = lp[i * 4 + 2], a = lp[i * 4 + 3];
      if (!Number.isFinite(x) || !Number.isFinite(z)) continue;
      const my = this.meshGround(t, x, z);
      let y = rawY;
      if (my != null) {
        if (my < seaMin) continue;
        // Never allow a street lamp to float above the rendered terrain mesh (e.g. near bridges, carved verges, or LOD1 coarsening)
        if (!Number.isFinite(y) || y > my + 0.45) y = my + 0.18;
        else if (y < my - 0.15) y = my + 0.05;
      }
      if (!Number.isFinite(y)) continue;
      // arm points towards the road: local -x arm; heading a = direction from lamp to road
      q.setFromAxisAngle(up, -a + Math.PI);
      m.compose(p.set(x, y, z), q, s); im.setMatrixAt(k, m);
      lp[k * 4] = x; lp[k * 4 + 1] = y; lp[k * 4 + 2] = z; lp[k * 4 + 3] = a;
      t.lamps.push([x + t.data.ox - Math.cos(a) * -1.2, y + 7.3, z + t.data.oz - Math.sin(a) * -1.2]);
      k++;
    }
    im.count = k;
    im.instanceMatrix.needsUpdate = true;
    im.computeBoundingSphere();
    t.group.add(im);
    t.lampMesh = im;
  }
  addSigns(t, signs) {
    const S = signs.data, n = Math.floor(S.length / 7); if (!n || !this.signAtlas) return;
    t.signs = [];
    const A = this.signAtlas, pos = [], uvs = [], nor = [];
    // a quad a-b-c-d (counter-clockwise seen from where it faces), its UV rectangle and normal
    const quad = (a, b, c, d, uv, nm, flip = false) => {
      pos.push(...a, ...b, ...c, ...a, ...c, ...d);
      let [u0, v0, u1, v1] = uv; if (flip) [u0, u1] = [u1, u0];
      uvs.push(u0, v0, u1, v0, u1, v1, u0, v0, u1, v1, u0, v1);
      for (let k = 0; k < 6; k++) nor.push(nm[0], nm[1], nm[2]);
    };
    const g = (uv, k) => [uv[0] + k, uv[1], uv[2] + k, uv[3]];   // floor(u) carries how the sign glows (signs.js GLOW)
    for (let i = 0; i < n; i++) {
      const x0 = S[i * 7], z0 = S[i * 7 + 1], x1 = S[i * 7 + 2], z1 = S[i * 7 + 3];
      const base = S[i * 7 + 4], dy = S[i * 7 + 5], h = S[i * 7 + 6];
      if (!(h > 0.15)) continue;
      // (a TechZone's frontage reads TechZone whatever the map called the unit: techShop.js sets signText)
      const uvr = A.alloc(this.signText ? this.signText(signs.text[i], x0 + t.data.ox, z0 + t.data.oz, x1 + t.data.ox, z1 + t.data.oz) : signs.text[i]);
      if (!uvr) continue;
      t.signs.push(uvr.slot);
      const dx = x1 - x0, dz = z1 - z0, l = Math.hypot(dx, dz); if (l < 0.4) continue;
      const tx = dx / l, tz = dz / l, nx = dz / l, nz = -dx / l;
      const kind = uvr.sign, G = uvr.glow;
      // how far each kind stands off the wall, and how deep its box is
      const off = 0.08, th = kind === 'lightbox' ? 0.15 : kind === 'neon' ? 0.035 : kind === 'board' ? 0.05 : 0;
      const y0 = t.data.hmin + base + dy, y1 = y0 + h;
      const P = (s, o, y) => [x0 + tx * s + nx * o, y, z0 + tz * s + nz * o];
      const [u0, v0, u1, v1] = uvr.uv;
      const o = off + (th || 0.035);
      // winding: the street side is B-A-D
      const front = (sa, sb, ya, yb, ua, va, ub, vb, oo = o) => {
        const Aa = P(sa, oo, ya), B = P(sb, oo, ya), C = P(sb, oo, yb), D = P(sa, oo, yb);
        pos.push(...B, ...Aa, ...D, ...B, ...D, ...C);
        uvs.push(ua + G, va, ub + G, va, ub + G, vb, ua + G, va, ub + G, vb, ua + G, vb);
        for (let k = 0; k < 6; k++) nor.push(nx, 0, nz);
      };
      const ASP = 8, eu = 1 / 2048, ev = 1 / 4096;
      if (kind === 'glass') {
        // gilding on the shop window, below the fascia, off-centre from the door
        const tw = Math.min(l * 0.75, 4), hq = tw / ASP, sc = Math.max(tw / 2 + 0.15, Math.min(l - tw / 2 - 0.15, l * 0.4));
        const yc = t.data.hmin + base + dy * 0.52;
        front(sc - tw / 2, sc + tw / 2, yc - hq / 2, yc + hq / 2, u0, v0, u1, v1, off - 0.03);
      } else {
        // the name keeps the painted board's shape (8:1) in the middle; the board's own colour carries on to
        // either end of a longer fascia (it was stretched to fit, and squashed on a narrow one)
        let tw = Math.min(l, h * ASP), hp = h;
        if (l < h * 6) { hp = l / 6; tw = l; }
        if (kind === 'raised') { tw = Math.min(tw, l * 0.86); hp = Math.min(hp, tw / ASP); }   // letters, no board: a margin of fascia each side
        const s0 = (l - tw) / 2, s1 = s0 + tw, ym0 = y0 + (h - hp) / 2, ym1 = ym0 + hp;
        front(s0, s1, ym0, ym1, u0, v0, u1, v1);
        if (th) {
          // (the slot's left-most column is the board's plain colour: signs.js)
          const pu = u0 + eu, pv = (v0 + v1) / 2;
          if (s1 < l - 1e-3) front(s1, l, ym0, ym1, pu, pv, pu, pv);
          if (s0 > 1e-3) front(0, s0, ym0, ym1, pu, pv, pu, pv);
          if (ym0 > y0 + 1e-3) { front(0, l, y0, ym0, pu, pv, pu, pv); front(0, l, ym1, y1, pu, pv, pu, pv); }
          // the box: a lightbox's dark metal sides, a board's own colour
          const side = kind === 'lightbox' || kind === 'neon' ? A.solid('dark') : [pu, pv, pu, pv];
          quad(P(l, off, y0), P(0, off, y0), P(0, off, y1), P(l, off, y1), side, [-nx, 0, -nz]);
          quad(P(0, off, y1), P(l, off, y1), P(l, o, y1), P(0, o, y1), side, [0, 1, 0]);
          quad(P(0, o, y0), P(l, o, y0), P(l, off, y0), P(0, off, y0), side, [0, -1, 0]);
          quad(P(0, off, y0), P(0, o, y0), P(0, o, y1), P(0, off, y1), side, [-tx, 0, -tz]);
          quad(P(l, o, y0), P(l, off, y0), P(l, off, y1), P(l, o, y1), side, [tx, 0, tz]);
        }
      }
      // Glazed end bay, away from the central entrance and any lettering on the glass.
      if(uvr.poster && l>4.6 && dy>1.95 && kind!=='glass'){
        const size=uvr.canopy ? .96 : Math.min(.72,l*.115);
        const centre=Math.min(l*.2,1.35);
        const bottom=y0-dy+1.36-size*.5;
        const [a,b,c,d]=g(uvr.poster,1);
        quad(P(centre+size/2,.024,bottom),P(centre-size/2,.024,bottom),
          P(centre-size/2,.024,bottom+size),P(centre+size/2,.024,bottom+size),[a,b,c,d],[nx,0,nz]);
      }
      // a projecting sign at one end of the frontage: an emblem on an iron bracket, readable from both ways
      if (uvr.blade && l > 3) {
        const bs = Math.max(0.5, Math.min(0.78, h * 1.7)), end = uvr.seed & 1 ? l - 0.18 : 0.18;
        const yt = kind === 'glass' ? y1 : y1 + 0.02, yb = yt - bs - 0.06, o0 = 0.16, o1 = o0 + bs;
        const Pp = (o2, y, ds = 0) => P(end + ds, o2, y), iron = A.solid('iron');
        // the bracket: a bar out from the wall over the panel, and a short stay
        const bw = 0.025;
        const Q = (o2, y, ds) => [x0 + tx * (end + ds) + nx * o2, y, z0 + tz * (end + ds) + nz * o2];
        quad(Q(0.02, yt + 0.05, -bw), Q(o1 + 0.06, yt + 0.05, -bw), Q(o1 + 0.06, yt + 0.05, bw), Q(0.02, yt + 0.05, bw), iron, [0, 1, 0]);
        quad(Q(0.02, yt, bw), Q(o1 + 0.06, yt, bw), Q(o1 + 0.06, yt + 0.05, bw), Q(0.02, yt + 0.05, bw), iron, [tx, 0, tz]);
        quad(Q(o1 + 0.06, yt, -bw), Q(0.02, yt, -bw), Q(0.02, yt + 0.05, -bw), Q(o1 + 0.06, yt + 0.05, -bw), iron, [-tx, 0, -tz]);
        const bu = g(uvr.blade.uv, Math.max(G, 1));
        // both faces, each reading the right way round (one face's u runs the other way)
        quad(Pp(o1, yb, 0.008), Pp(o0, yb, 0.008), Pp(o0, yt - 0.06, 0.008), Pp(o1, yt - 0.06, 0.008), bu, [tx, 0, tz]);
        quad(Pp(o0, yb, -0.008), Pp(o1, yb, -0.008), Pp(o1, yt - 0.06, -0.008), Pp(o0, yt - 0.06, -0.008), bu, [-tx, 0, -tz]);
      }
    }
    if (!pos.length) return;
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    geo.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
    geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
    const m = new THREE.Mesh(geo, A.material);
    t.group.add(m);
  }
  // rebuild a tile's shop signs (after signText changes)
  refreshSigns(t) {
    if (!t?.data?.signs || !this.signAtlas) return;
    for (const m of [...t.group.children]) if (m.isMesh && m.material === this.signAtlas.material) { t.group.remove(m); m.geometry.dispose(); }
    if (t.signs) for (const sl of t.signs) this.signAtlas.free(sl);
    t.signs = null;
    this.addSigns(t, t.data.signs);
  }
  registerCollision(t) {
    const b = t.data.buildings; const col = b.col, P = b.colPts;
    t.col = { col, P, meta: b.colMeta || null, roof: b.colRoof || null };
    const cells = new Set();
    for (let i = 0; i < col.length / 4; i++) {
      const s = col[i * 4], n = col[i * 4 + 1];
      let x0 = 1e9, z0 = 1e9, x1 = -1e9, z1 = -1e9;
      for (let k = 0; k < n; k++) { const x = P[(s + k) * 2], z = P[(s + k) * 2 + 1]; x0 = Math.min(x0, x); x1 = Math.max(x1, x); z0 = Math.min(z0, z); z1 = Math.max(z1, z); }
      for (let cx = Math.floor(x0 / 32); cx <= Math.floor(x1 / 32); cx++) for (let cz = Math.floor(z0 / 32); cz <= Math.floor(z1 / 32); cz++) {
        const k = cx * 65536 + cz; let l = this.colGrid.get(k); if (!l) this.colGrid.set(k, l = []); l.push(t.key, i);
        cells.add(k);
      }
    }
    t.colCells = cells.size ? [...cells] : null;
  }
  unregisterCollision(t) {
    if (!t.col) return;
    const keys = t.colCells || this.colGrid.keys();
    for (const k of keys) {
      const l = this.colGrid.get(k); if (!l) continue;
      let j = 0; for (let i = 0; i < l.length; i += 2) if (l[i] !== t.key) { l[j++] = l[i]; l[j++] = l[i + 1]; }
      l.length = j; if (!j) this.colGrid.delete(k);
    }
    t.colCells = null; t.col = null;
  }
  // iterate building footprints near (x,z): cb(points Float32Array, start, n, top, base, meta, index, roof)
  // (meta: the tile's per-building Float32Array, 9 a building, tileWorker.js colMeta; roof: 7 a building colRoof; null for walls and resorts)
  buildingsNear(x, z, r, cb) {
    const seen = new Set();
    for (let cx = Math.floor((x - r) / 32); cx <= Math.floor((x + r) / 32); cx++) for (let cz = Math.floor((z - r) / 32); cz <= Math.floor((z + r) / 32); cz++) {
      const l = this.colGrid.get(cx * 65536 + cz); if (!l) continue;
      for (let i = 0; i < l.length; i += 2) {
        const id = l[i] + ':' + l[i + 1]; if (seen.has(id)) continue; seen.add(id);
        const t = this.tiles.get(l[i]); if (!t || !t.col) continue;
        const c = t.col.col, bi = l[i + 1];
        if (this.razed && this.razed.get(t.col.P)?.has(c[bi * 4])) continue;   // (v1.5.5: flattened by a crashing aircraft, wreckage.js)
        if (cb(t.col.P, c[bi * 4], c[bi * 4 + 1], c[bi * 4 + 2], c[bi * 4 + 3], t.col.meta, bi, t.col.roof) === false) return;
      }
    }
    if (this.extraFootprints) {
      const R = r + 32;
      for (let i = 0; i < this.extraFootprints.length; i++) {
        const f = this.extraFootprints[i], P = f.pts;
        if (Math.abs(P[0] - x) > R && Math.abs(P[4] - x) > R) continue;
        if (Math.abs(P[1] - z) > R && Math.abs(P[5] - z) > R) continue;
        if (cb(P, 0, 4, f.top, f.base) === false) return;
      }
    }
  }
  // (v1.7.10) the hollowed footprint (a road through a building: tileWorker.js passage) that (x, z) is in at about y
  passageAt(x, z, y) {
    let hit = null;
    this.buildingsNear(x, z, 1, (P, s, n, top, base) => {
      if (top > -9000 || n < 3 || base > y + 2.5 || -10000 - top < y + 1) return;
      if (pointInRing(P, s, n, x, z)) { hit = { P, s, n, top: -10000 - top, base }; return false; }
    });
    return hit;
  }
  // the footprint (x, z) is inside: { P, s, n, top, base } or null
  buildingAt(x, z, y = -1e9) {
    let hit = null;
    this.buildingsNear(x, z, 1, (P, s, n, top, base) => { if (y > top || n === 2) return; if (pointInRing(P, s, n, x, z)) { hit = { P, s, n, top, base }; return false; } });
    return hit;
  }
  insideBuilding(x, z, y = -1e9) {
    let hit = null;
    this.buildingsNear(x, z, 1, (P, s, n, top, base) => {
      if (top <= -9000 || n < 3 || y > top) return;
      if (pointInRing(P, s, n, x, z)) { hit = { top, base }; return false; }
    });
    return hit;
  }
  // (v1.8.3) Exact 3D line-of-sight wall/building/terrain blocker: tests EVERY building edge & standalone wall
  // intersecting segment (ax,ay,az)->(bx,by,bz) so bullets and AI sight can NEVER pass through solid walls.
  rayBlocked(ax, ay, az, bx, by, bz) {
    const dx = bx - ax, dy = by - ay, dz = bz - az;
    const L = Math.hypot(dx, dz);
    // 1. Check terrain hills/embankments along the ray (every 1.2 m)
    const steps = Math.max(1, Math.ceil(Math.hypot(dx, dy, dz) / 1.2));
    for (let k = 1; k < steps; k++) {
      const f = k / steps;
      const g = this.terrain?.(ax + dx * f, az + dz * f);
      if (g != null && ay + dy * f < g + 0.08) return true;
    }
    // 2. Gather every building/wall in the 32 m grid cells crossed by the segment bounding box
    const x0 = Math.min(ax, bx) - 1, x1 = Math.max(ax, bx) + 1;
    const z0 = Math.min(az, bz) - 1, z1 = Math.max(az, bz) + 1;
    const yMin = Math.min(ay, by), yMax = Math.max(ay, by);
    const hitsRing = (P, s, n, top, base, meta, bi, roof) => {
      if (top <= -9000 || yMin > top || yMax < base - 0.5) return false;
      // Either endpoint inside a solid building below its roof -> blocked!
      if (n >= 3) {
        if (ay <= roofSurfaceY(base, top, meta, roof, bi, ax, az) && pointInRing(P, s, n, ax, az)) return true;
        if (by <= roofSurfaceY(base, top, meta, roof, bi, bx, bz) && pointInRing(P, s, n, bx, bz)) return true;
      }
      if (L < 1e-4) return false;
      // Exact 2D segment-segment intersection against every wall edge of the polygon / standalone wall
      for (let i = 0, j = n - 1; i < n; j = i++) {
        if (n === 2 && i === 0) continue;
        const cx = P[(s + j) * 2], cz = P[(s + j) * 2 + 1];
        const ex = P[(s + i) * 2] - cx, ez = P[(s + i) * 2 + 1] - cz;
        const den = dx * ez - dz * ex;
        if (Math.abs(den) < 1e-9) continue;
        const qx = cx - ax, qz = cz - az;
        const t = (qx * ez - qz * ex) / den;
        if (t <= 0.002 || t >= 0.998) continue;
        const u = (qx * dz - qz * dx) / den;
        if (u < -0.002 || u > 1.002) continue;
        const iy = ay + dy * t;
        const ix = ax + dx * t, iz = az + dz * t;
        const wallTop = n >= 3 ? roofSurfaceY(base, top, meta, roof, bi, ix, iz) : top;
        if (iy <= wallTop && iy >= base - 0.5) return true;
      }
      return false;
    };
    const seen = new Set();
    for (let cx = Math.floor(x0 / 32); cx <= Math.floor(x1 / 32); cx++) {
      for (let cz = Math.floor(z0 / 32); cz <= Math.floor(z1 / 32); cz++) {
        const l = this.colGrid.get(cx * 65536 + cz); if (!l) continue;
        for (let i = 0; i < l.length; i += 2) {
          const id = l[i] + ':' + l[i + 1]; if (seen.has(id)) continue; seen.add(id);
          const t = this.tiles.get(l[i]); if (!t || !t.col) continue;
          const c = t.col.col, bi = l[i + 1];
          if (this.razed && this.razed.get(t.col.P)?.has(c[bi * 4])) continue;
          if (hitsRing(t.col.P, c[bi * 4], c[bi * 4 + 1], c[bi * 4 + 2], c[bi * 4 + 3], t.col.meta, bi, t.col.roof)) return true;
        }
      }
    }
    if (this.extraFootprints) {
      for (let i = 0; i < this.extraFootprints.length; i++) {
        const f = this.extraFootprints[i], P = f.pts;
        if (hitsRing(P, 0, 4, f.top, f.base, null, 0, null)) return true;
      }
    }
    return false;
  }
  // (v1.7.13) a body of radius r stood at (x, z) touches no building or wall: inside a footprint, or within r of one
  // of its edges, is a touch (a point test alone let half a person stand in a wall). Hollow passages don't count
  bodyClear(x, z, r = 0.34) {
    // (its own walk of the collision grid, without buildingsNear's per-call Set and string keys: called for every
    // pedestrian several times a second; a footprint met twice across a cell edge is only tested twice)
    const r2 = r * r;
    const touch = (P, s, n, top) => {
      if (top <= -9000) return false;
      if (n > 2 && pointInRing(P, s, n, x, z)) return true;
      for (let i = 0, j = n - 1; i < n; j = i++) {
        if (n === 2 && i === 0) continue;
        const ax = P[(s + j) * 2], az = P[(s + j) * 2 + 1], bx = P[(s + i) * 2], bz = P[(s + i) * 2 + 1];
        const ex = bx - ax, ez = bz - az, L2 = ex * ex + ez * ez;
        const t = L2 > 1e-9 ? Math.max(0, Math.min(1, ((x - ax) * ex + (z - az) * ez) / L2)) : 0;
        const dx = ax + ex * t - x, dz = az + ez * t - z;
        if (dx * dx + dz * dz < r2) return true;
      }
      return false;
    };
    for (let cx = Math.floor((x - r) / 32); cx <= Math.floor((x + r) / 32); cx++) for (let cz = Math.floor((z - r) / 32); cz <= Math.floor((z + r) / 32); cz++) {
      const l = this.colGrid.get(cx * 65536 + cz); if (!l) continue;
      for (let i = 0; i < l.length; i += 2) {
        const t = this.tiles.get(l[i]); if (!t || !t.col) continue;
        const c = t.col.col, bi = l[i + 1];
        if (this.razed && this.razed.get(t.col.P)?.has(c[bi * 4])) continue;
        if (touch(t.col.P, c[bi * 4], c[bi * 4 + 1], c[bi * 4 + 2])) return false;
      }
    }
    if (this.extraFootprints) for (const f of this.extraFootprints) {
      const P = f.pts, R = r + 32;
      if (Math.abs(P[0] - x) > R && Math.abs(P[4] - x) > R) continue;
      if (Math.abs(P[1] - z) > R && Math.abs(P[5] - z) > R) continue;
      if (touch(P, 0, 4, f.top)) return false;
    }
    return true;
  }
  // (by number, and the last one found first: thousands of height lookups a frame used to build a string key each)
  tileAt(x, z) {
    const ix = Math.floor(x / TILE), iz = Math.floor(z / TILE), lt = this._lt;
    if (lt && lt.ix === ix && lt.iz === iz) return lt;
    const t = this.byNum?.get(ix * 100003 + iz); if (t) this._lt = t;
    return t;
  }
  // terrain height (matches LOD0 terrain triangles) or null when not loaded
  terrain(x, z) {
    const t = this.tileAt(x, z); if (!t) return null;
    const H = t.data.heights, lx = x - t.data.ox, lz = z - t.data.oz;
    const gx = Math.max(0, Math.min(NT - 1.0001, lx / 4)), gz = Math.max(0, Math.min(NT - 1.0001, lz / 4));
    const i = Math.floor(gx), j = Math.floor(gz), fu = gx - i, fv = gz - j;
    const h00 = H[j * NT + i], h10 = H[j * NT + i + 1], h01 = H[(j + 1) * NT + i], h11 = H[(j + 1) * NT + i + 1];
    return fu >= fv ? h00 + fu * (h10 - h00) + fv * (h11 - h10) : h00 + fv * (h01 - h00) + fu * (h11 - h01);
  }
  // water surface level at (x, z) in m, or null where there is no open water (tile level grid, 4 m)
  waterLevel(x, z) {
    const t = this.tileAt(x, z);
    if (!t) {
      if (this.island) {
        const k = this.key(Math.floor(x / TILE), Math.floor(z / TILE));
        if (!this.exists.has(k) && !this.island.isCoastTile(k)) return this.island.seaY;
      }
      return null;
    }
    if (t.data.coastal && this.island) {
      const g = this.terrain(x, z);
      if (g != null && g < this.island.seaY + 0.05) return this.island.seaY;
      return null;
    }
    if (!t.data.wl) return null;
    const W = t.data.wl, lx = x - t.data.ox, lz = z - t.data.oz;
    const gx = Math.max(0, Math.min(NT - 1.0001, lx / 4)), gz = Math.max(0, Math.min(NT - 1.0001, lz / 4));
    const i = Math.floor(gx), j = Math.floor(gz), fu = gx - i, fv = gz - j;
    let s = 0, w = 0;
    for (let b = 0; b < 2; b++) for (let a = 0; a < 2; a++) {
      const v = W[(j + b) * NT + i + a]; if (v === 32767) continue;
      const k = (a ? fu : 1 - fu) * (b ? fv : 1 - fv) + 1e-4; s += v * k; w += k;
    }
    if (!w) return null;
    // only where the landcover says water (the grid's level extends a little under the banks)
    return this.landcover(x, z) === 4 || this.landcover(x + 2, z) === 4 || this.landcover(x - 2, z) === 4 || this.landcover(x, z + 2) === 4 || this.landcover(x, z - 2) === 4 ? s / w / 100 : null;
  }
  landcover(x, z) {
    const t = this.tileAt(x, z); if (!t) return 0;
    const lx = Math.floor((x - t.data.ox) / 2), lz = Math.floor((z - t.data.oz) / 2);
    return t.data.lc[Math.min(127, Math.max(0, lz)) * 128 + Math.min(127, Math.max(0, lx))];
  }
  // Exact vehicle contact with the streamed mesh, including decks owned by adjacent tiles and analytical bridge/ramp decks.
  vehicleGround(x,z,ref) {
    const t=this.tileAt(x,z); if(!t)return null;
    const candidates=this._vehicleSurfaces ||= []; candidates.length=0;
    // (v1.2.8: the ring and the near test are plain functions now, not two closures made for every wheel every frame)
    ringSurfaces(this,t,x,z,candidates);
    // Always include analytical bridge decks, approach slabs, connectors, and sagDecks so a micro-seam at a bridge joint can never drop a wheel
    if(this.net?.decks){
      const decks=this._vDecks ||= [];
      this.net.decks(x,z,decks);
      moreDecks(this,x,z,decks);
      for(let i=0;i<decks.length;i++)candidates.push(decks[i]);
    }
    // If a wheel lands on a tiny seam/gutter between road and pavement polygons (even underneath an
    // overhead flyover deck), probe 28 cm around the contact patch so it never falls into -0.25 m sunk terrain.
    if(t.lod===0 && !nearSurface(candidates,ref)){
      ringSurfaces(this,t,x+0.28,z,candidates); ringSurfaces(this,t,x-0.28,z,candidates); ringSurfaces(this,t,x,z+0.28,candidates); ringSurfaces(this,t,x,z-0.28,candidates);
    }
    const rawH=this.terrain(x,z);
    let ground=terrainMeshHeight(t.data.terrain,x-t.data.ox,z-t.data.oz) ?? rawH;
    if(t.lod===0 && ground!=null && rawH!=null && rawH-ground>0.14 && !nearSurface(candidates,ref)){
      const c=this.landcover(x,z);
      if(c===1||c===2||c===3||c===8||c===10||c===12){
        ground=rawH+(c===2||c===12?0.17:c===1?0.05:c===10?0.07:0);
      }
    }
    // Distant low-LOD tiles omit the detailed road polygons. Use the network only
    // as a fallback there, not over an actual kerb or rendered deck in the near ring.
    if(t.lod!==0 && !candidates.length)return this.ground(x,z,ref);
    return chooseSurface(ground,candidates,ref);
  }
  // (v1.2.8) more walkable/drivable decks: the station platforms (extraDecks, set once by stations.js) and the
  // sources added once each by addDecks (the karting venues, the skatepark). Those two used to wrap extraDecks in
  // turn, each wrapping it again whenever it found the other on top: two more layers every frame, so every wheel's
  // and every foot's ground query got slower the longer the game ran (a kart race: 9 ms a frame in car physics).
  addDecks(fn) { const P = this.deckProviders ||= []; if (!P.includes(fn)) P.push(fn); }
  moreDecks(x, z, out) { return moreDecks(this, x, z, out); }
  // (v1.7.10) the underside of whatever is overhead at (x,z) well above a road at height ref: a bridge deck as drawn
  // (road, rail or foot: the tile's deckLines, taken as 1.2 m deep), or the hill over a tunnel; null if open sky.
  // The chase camera stays under it (player.js followCam), so driving under a bridge or through a tunnel the view
  // isn't lost inside the deck or the hillside.
  ceiling(x, z, ref) {
    let best = Infinity;
    const ix = Math.floor(x / TILE), iz = Math.floor(z / TILE);
    for (let dx = -1; dx <= 1; dx++) for (let dz = -1; dz <= 1; dz++) {
      const t = this.byNum?.get((ix + dx) * 100003 + iz + dz); if (!t || !t.data) continue;
      const L = t._ceilLines || (t._ceilLines = deckIndex(t.data.deckLines));
      const lx = x - t.data.ox, lz = z - t.data.oz;
      for (let q = 0; q < L.length; q++) {
        const d = L[q]; if (lx < d.x0 || lx > d.x1 || lz < d.z0 || lz > d.z1) continue;
        const P = d.p;
        for (let k = 0; k + 5 < P.length; k += 3) {
          const ax = P[k], az = P[k + 2], vx = P[k + 3] - ax, vz = P[k + 5] - az, L2 = vx * vx + vz * vz || 1e-6;
          let f = ((lx - ax) * vx + (lz - az) * vz) / L2; if (f < -0.02 || f > 1.02) continue; f = Math.max(0, Math.min(1, f));
          if (Math.hypot(ax + vx * f - lx, az + vz * f - lz) > d.hw + 0.4) continue;
          const y = P[k + 1] + (P[k + 4] - P[k + 1]) * f;
          if (y > ref + 3.2 && y - 1.2 < best) best = y - 1.2;
        }
      }
    }
    // (a road through a building the map hollows for it: tileWorker.js passage) under its roof
    this.buildingsNear(x, z, 1, (P, s, n, top, base) => {
      if (top > -9000 || n < 3 || base > ref + 2.5) return;
      const roof = -10000 - top;
      if (roof > ref + 3.2 && roof - 0.6 < best && pointInRing(P, s, n, x, z)) best = roof - 0.6;
    });
    const tun = this.net?.tunnelAt?.(x, z);
    if (tun != null && Math.abs(tun - ref) < 2.5) { const g = this.terrain(x, z); if (g != null && g > ref + 3.2) best = Math.min(best, g - 0.5, tun + 5.2); }
    return best < Infinity ? best : null;
  }
  // walkable/drivable surface height near current y (handles pavements, roads, bridges/flyovers)
  ground(x, z, curY = null) {
    const t = this.tileAt(x, z);
    const g = this.terrain(x, z);
    const c = this.landcover(x, z);
    const lift = c === 2 || c === 12 ? 0.17 : c === 1 ? 0.05 : c === 10 ? 0.07 : 0;
    let y = g == null ? null : g + lift;
    const decks = this.net.decks(x, z, this._decks || (this._decks = []));
    const inferredDecks = decks.length;
    moreDecks(this, x, z, decks);   // station platforms (stations.js), the karting venues, the skatepark
    // On LOD0 tiles, read the actual rendered road/pavement/path/plaza/deck triangles so pedestrians,
    // props, and characters stand flush on aligned kerbs, embankments, and bridge approaches.
    if (t && t.lod === 0) {
      const cands = this._groundSurfaces ||= []; cands.length = 0;
      for (let dx = -1; dx <= 1; dx++) for (let dz = -1; dz <= 1; dz++) {
        const q = this.byNum?.get((t.ix + dx) * 100003 + t.iz + dz); if (!q || q.lod !== 0) continue;
        const index = q.driveSurface ||= buildSurfaceIndex(q.data);
        sampleSurfaces(index, x - q.data.ox, z - q.data.oz, cands);
      }
      const drawnCount = cands.length;
      for (let i = 0; i < decks.length; i++) {
        // Width-based network decks extend beyond some actual bridge edges.
        // Keep the drawn pavement as support there, while retaining separate
        // levels and explicit platform/skatepark surfaces.
        let matched = false;
        if (i < inferredDecks) for (let j = 0; j < drawnCount; j++) {
          if (Math.abs(cands[j] - decks[i]) < 1.1) { matched = true; break; }
        }
        if (!matched) cands.push(decks[i]);
      }
      if (cands.length) {
        const meshH = terrainMeshHeight(t.data.terrain, x - t.data.ox, z - t.data.oz) ?? y;
        if (curY == null && y != null) {
          // Spawn on ground level by default: accept road/pavement/embankment triangles on the
          // ground level without jumping up onto an overhead flyover.
          let n = 0;
          for (let i = 0; i < cands.length; i++) {
            const v = cands[i];
            if (v <= y + 1.5 && v >= y - 1.5) cands[n++] = v;
          }
          cands.length = n;
          if (n) return chooseSurface(meshH, cands, y);
        } else {
          const ref = curY == null ? (y ?? cands[0]) : curY;
          const picked = chooseSurface(meshH, cands, ref, 0.25);
          if (picked != null) return picked;
        }
      }
    }
    if (decks.length) {
      const ref = curY == null ? (y ?? 0) : curY;
      let best = y, bd = y == null ? 1e9 : Math.abs(ref - y);
      for (const d of decks) { const dd = Math.abs(ref - d); if (dd < bd && d < ref + 1.6) { bd = dd; best = d; } }
      if (curY == null && decks.length) best = y; // spawn on ground by default
      y = best;
    }
    return y;
  }
  unload(k) {
    const t = this.tiles.get(k); if (!t) return;
    this.disposeTile(t, false);
    this.tiles.delete(k); { const [ix, iz] = k.split('_').map(Number); this.byNum?.delete(ix * 100003 + iz); } this._lt = null;
    for (const f of this.listeners) f('unload', t);
  }
  disposeTile(t, keepSlot) {
    this.scene.remove(t.group);
    const kept = this._kept ||= []; kept.length = 0;
    t.group.traverse(o => { if (o.isMesh && o.geometry !== this.crownGeo && o.geometry !== this.trunkGeo && o.geometry !== this.lampGeo && o.geometry !== this.lampHeadGeo && o.geometry !== this.lampFarGeo && o.geometry !== this.farCrownGeo && o.geometry !== this.farTrunkGeo && o.geometry !== this.bushGeo) o.geometry.dispose(); if (o.isInstancedMesh) { if (o.userData.poolCap) kept.push(o); else o.dispose(); } });
    for (const o of kept) if (!giveInstances(this.imPool, o)) o.dispose();   // (pooled for the next tile: takeInstances)
    kept.length = 0;
    if (t._aslot && this._aslotPool.length < 32) { this._aslotPool.push(t._aslot); t._aslot = null; }
    if (t.signs && this.signAtlas) for (const s of t.signs) this.signAtlas.free(s);
    this.unregisterCollision(t);
    if (t.lod === 0 && t.data?.decks && this.net && this.net.sagDeck) for (const j of t.data.decks) { const n = (this.net.sagDeck.get(j) || 0) - 1; if (n > 0) this.net.sagDeck.set(j, n); else this.net.sagDeck.delete(j); }
    t.treeMesh = null; t.bushMesh = null; t.lampMesh = null; t.bushPos = null; t.trees = null; t.lamps = null; t.driveSurface = null;
    if (!keepSlot && t.slot != null) this.freeSlots.push(t.slot);
  }
}

export function pointInRing(P, s, n, x, z) {
  let inside = false;
  for (let i = 0, j = n - 1; i < n; j = i++) {
    const xi = P[(s + i) * 2], zi = P[(s + i) * 2 + 1], xj = P[(s + j) * 2], zj = P[(s + j) * 2 + 1];
    if ((zi > z) !== (zj > z) && x < (xj - xi) * (z - zi) / (zj - zi) + xi) inside = !inside;
  }
  return inside;
}
// (v1.8.3) Exact roof surface height at world (x, z) for a building with optional colMeta (9/bldg) & colRoof (7/bldg).
// Follows real gable, hip, pyramidal, and skillion roof slopes instead of treating pitched houses as flat ridge-high boxes.
export function roofSurfaceY(base, top, meta, roof, bi, x, z) {
  const wallH = meta && bi != null && bi >= 0 && bi * 9 + 8 < meta.length ? meta[bi * 9 + 8] : 0;
  const eave = wallH > 0.2 ? base + wallH : top;
  if (!roof || bi == null || bi < 0 || bi * 7 + 6 >= roof.length) return eave > 0 ? Math.min(top, eave) : top;
  const o = bi * 7, type = roof[o];
  if (!type) return top;
  const cx = roof[o + 1], cz = roof[o + 2], ang = roof[o + 3], L = roof[o + 4], W = roof[o + 5], rh = roof[o + 6];
  if (L <= 0.1 || W <= 0.1 || rh <= 0.05) return eave;
  const c = Math.cos(ang), sn = Math.sin(ang);
  const dx = x - cx, dz = z - cz;
  // Local roof coordinates matching tileWorker.js addRoof: u along ridge (L), v across slope (W)
  const u = dx * c + dz * sn;
  const v = -dx * sn + dz * c;
  const l = L * 0.5, w = W * 0.5;
  if (type === 4) { // skillion / mono-pitch
    const k = Math.max(0, Math.min(1, (v + w) / (2 * w)));
    return eave + rh * k;
  }
  if (type === 1) { // gabled
    const kv = Math.max(0, Math.min(1, 1 - Math.abs(v) / w));
    return eave + rh * kv;
  }
  // hipped (2) / pyramidal (3)
  const ridge = type === 3 ? 0 : Math.max(0, l - w);
  const kv = 1 - Math.abs(v) / w;
  const ku = l - ridge > 0.05 ? 1 - Math.max(0, Math.abs(u) - ridge) / (l - ridge) : 1;
  return eave + rh * Math.max(0, Math.min(1, Math.min(kv, ku)));
}
function hash(x) { const s = Math.sin(x) * 43758.5453; return s - Math.floor(s); }
function geoFrom(o, name, size) {
  if (!o || !o.count) return null;
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(o.position, 3));
  g.setAttribute('normal', new THREE.BufferAttribute(o.normal, 3));
  g.setAttribute('uv', new THREE.BufferAttribute(o.uv, 2));
  if (o.extra) g.setAttribute(name, new THREE.BufferAttribute(o.extra, size));
  g.computeBoundingSphere();
  return g;
}
export function mergeGeos(list) {
  const out = new THREE.BufferGeometry();
  for (const name of Object.keys(list[0].attributes)) {
    const arrs = list.map(g => g.attributes[name].array), size = list[0].attributes[name].itemSize;
    const total = arrs.reduce((a, b) => a + b.length, 0), arr = new Float32Array(total);
    let o = 0; for (const a of arrs) { arr.set(a, o); o += a.length; }
    out.setAttribute(name, new THREE.BufferAttribute(arr, size));
  }
  out.computeBoundingSphere();
  return out;
}

