// (v1.7.19) Almost every house, and the shops, offices and warehouses, open: walk up to the front door, Enter, and you're
// in. interiors.json holds the few hundred places made by hand-picked rules (tools/interiors/pick.mjs); the rest are made
// here as you go, from what each tile already knows about its buildings (tileWorker.js colMeta: what it is, its storey
// height, where its front door is painted and which way it faces, its seed). Each is an ordinary site for interiors.js,
// its rooms planned and furnished from its seed (interiorPlan.js) like the hand-picked ones: the same house is the same
// inside every time you go back.
//
// Only the ones near you are real sites (made as you walk within reach of their doors, let go once you're well away), so
// the list the rest of the game walks stays short. They're quiet: no glowing ring at the door (just the door), not on
// the maps, not lit up as you pass (showcase), and their doors open (not locked for a break-in, breakInData.js).
import { HOME_KINDS } from './breakInData.js';

const CELL = 64, NEAR = 26, DROP = 230;
const inRing = (P, s, n, x, z) => { let c = false; for (let i = 0, j = n - 1; i < n; j = i++) { const xi = P[(s + i) * 2], zi = P[(s + i) * 2 + 1], xj = P[(s + j) * 2], zj = P[(s + j) * 2 + 1]; if ((zi > z) !== (zj > z) && x < (xj - xi) * (z - zi) / (zj - zi) + xi) c = !c; } return c; };
const area = (P, s, n) => { let a = 0; for (let i = 0, j = n - 1; i < n; j = i++) a += P[(s + j) * 2] * P[(s + i) * 2 + 1] - P[(s + i) * 2] * P[(s + j) * 2 + 1]; return Math.abs(a / 2); };

// the biggest rectangle of 0.5 m cells inside a footprint, in a frame (u along ax, v along ay) about (x0, z0)
export function inscribedIn(P, s, n, x0, z0, ax, ay) {
  let u0 = 1e9, u1 = -1e9, v0 = 1e9, v1 = -1e9;
  for (let k = 0; k < n; k++) { const dx = P[(s + k) * 2] - x0, dz = P[(s + k) * 2 + 1] - z0, u = dx * ax[0] + dz * ax[1], v = dx * ay[0] + dz * ay[1]; u0 = Math.min(u0, u); u1 = Math.max(u1, u); v0 = Math.min(v0, v); v1 = Math.max(v1, v); }
  const g = Math.max(0.5, Math.sqrt((u1 - u0) * (v1 - v0) / 6000));
  const nu = Math.max(1, Math.round((u1 - u0) / g)), nv = Math.max(1, Math.round((v1 - v0) / g));
  if (nu * nv > 40000) return null;
  const hgt = new Array(nu).fill(0); let best = { A: 0 };
  for (let j = 0; j < nv; j++) {
    for (let i = 0; i < nu; i++) { const u = u0 + (i + 0.5) * g, v = v0 + (j + 0.5) * g; hgt[i] = inRing(P, s, n, x0 + ax[0] * u + ay[0] * v, z0 + ax[1] * u + ay[1] * v) ? hgt[i] + 1 : 0; }
    const st = [];
    for (let i = 0; i <= nu; i++) {
      const h = i < nu ? hgt[i] : 0; let start = i;
      while (st.length && st[st.length - 1][1] >= h) { const [si, sh] = st.pop(); const A = sh * (i - si); if (A > best.A) best = { A, i0: si, i1: i, j1: j + 1, j0: j + 1 - sh }; start = si; }
      st.push([start, h]);
    }
  }
  if (!best.A) return null;
  return { u0: u0 + best.i0 * g, u1: u0 + best.i1 * g, v0: v0 + best.j0 * g, v1: v0 + best.j1 * g };
}

// what a building is, from its class (tileWorker.js), size and storeys, or null: not one we open
export function kindOf(cls, shop, A, lvT, neighbours) {
  if ((cls === 1 || cls === 2) && !shop) {
    if (A < 32 || A > 280) return null;
    if (lvT <= 1) return A >= 45 ? 'bungalow' : null;
    if (cls === 2 || neighbours >= 2) return 'terrace';
    if (neighbours === 1) return 'semi';
    return A >= 80 ? 'detached' : 'cottage';
  }
  if ((cls === 7 || shop) && A >= 45 && A <= 700) return 'shop';
  if (cls === 6 && A >= 250 && A <= 4000) return 'office';
  if (cls === 8 && A >= 500 && A <= 7000) return 'warehouse';
  return null;
}
export const why = { last: '' };   // (the last reason one wasn't made: for the probes)
const MIN = { terrace: [3.4, 5.5], semi: [4.6, 5.5], detached: [6, 6], bungalow: [4.5, 5.5], cottage: [4.6, 5], shop: [4.5, 5], office: [10, 8], warehouse: [14, 14] };
const CAP = { office: [40, 28], warehouse: [70, 60], shop: [22, 22] };

// a site (interiors.js) for building i of a tile, or null. P/s/n: its footprint; meta: tileWorker colMeta (9 a building)
export function siteFor(tileKey, i, P, s, n, top, base, meta, neighbours = 0) {
  const m = i * 9, code = meta[m] | 0, cls = code & 31, shop = (code & 32) !== 0 || code >= 64, floorH0 = meta[m + 1], wallH = meta[m + 8];
  if (!(wallH > 2) || n < 3) return (why.last = 'wall'), null;
  const A = area(P, s, n), lvT = Math.max(1, Math.min(4, Math.round(wallH / Math.max(2.4, floorH0 || 2.7))));
  let kind = kindOf(cls, shop, A, lvT, neighbours); if (!kind) return (why.last = 'kind' + cls + ':' + Math.round(A)), null;
  // the front door: where the street front's door is painted (houses), else the middle of the front wall
  let dx = meta[m + 2], dz = meta[m + 3], nx = meta[m + 4], nz = meta[m + 5];
  if (!(nx || nz)) {
    const f = meta[m + 7] | 0; if (f < 0 || f >= n) return (why.last = 'front'), null;
    const x0 = P[(s + f) * 2], z0 = P[(s + f) * 2 + 1], x1 = P[(s + (f + 1) % n) * 2], z1 = P[(s + (f + 1) % n) * 2 + 1], L = Math.hypot(x1 - x0, z1 - z0); if (L < 2.4) return (why.last = 'short'), null;
    dx = (x0 + x1) / 2; dz = (z0 + z1) / 2; nx = (z1 - z0) / L; nz = -(x1 - x0) / L;
    if (inRing(P, s, n, dx + nx * 0.4, dz + nz * 0.4)) { nx = -nx; nz = -nz; }
  }
  // the interior's frame (interiors.js): x along the front (ax), y inwards (ay), right-handed
  const ay = [-nx, -nz], ax = [ay[1], -ay[0]];
  const r = inscribedIn(P, s, n, dx, dz, ax, ay); if (!r) return (why.last = 'rect'), null;
  const inset = kind === 'office' || kind === 'warehouse' ? 0.5 : 0.3;
  let u0 = r.u0 + inset, u1 = r.u1 - inset, v0 = r.v0 + inset, v1 = r.v1 - inset;
  // (its front has to be at the front wall, the door in it: a rectangle found off at the back of an L is no good)
  if (v0 > 2.2 || u0 > -0.5 || u1 < 0.5) return (why.last = 'off' + [v0, u0, u1].map(v => v.toFixed(1))), null;
  const cap = CAP[kind]; if (cap) { if (u1 - u0 > cap[0]) { const c = Math.max(u0 + cap[0] / 2, Math.min(u1 - cap[0] / 2, 0)); u0 = c - cap[0] / 2; u1 = c + cap[0] / 2; } v1 = Math.min(v1, v0 + cap[1]); }
  const W = u1 - u0, D = v1 - v0, [mw, md] = MIN[kind];
  let house2 = kind === 'terrace' || kind === 'semi' || kind === 'detached' || kind === 'cottage';
  // (a narrow two-storey house too small for its own kind's plan: laid out as a terrace's, which fits down to 3.4 m)
  if ((W < mw || D < md) && house2 && W >= 3.4 && D >= 6) kind = 'terrace';
  else if (W < mw || D < md) return (why.last = 'small' + kind + W.toFixed(1) + 'x' + D.toFixed(1)), null;
  const lv = kind === 'bungalow' || kind === 'shop' || kind === 'warehouse' ? 1 : kind === 'office' ? Math.min(2, lvT) : 2;
  const floorH = lv === 1 ? Math.max(2.6, Math.min(kind === 'warehouse' ? 10 : 4.2, wallH - 0.3)) : Math.max(2.55, Math.min(3.1, wallH / Math.max(2, lvT)));
  // (v1.7.23) the door in where the street front's door is painted (tileWorker.js: meta's door point is local x = -u0),
  // not a second one beside it: the plan lays its hall out round it (interiorPlan.js house) and the door outside
  // (interiors.js outsideBits) goes over the painted one
  const painted = (cls === 1 || cls === 2) && !shop && (meta[m + 4] !== 0 || meta[m + 5] !== 0);
  const doorX = painted ? Math.max(0.55, Math.min(W - 0.55, -u0)) : house2 && W < 8.5 ? 1.375 : W / 2;
  const o = [dx + ax[0] * u0 + ay[0] * v0, dz + ax[1] * u0 + ay[1] * v0];
  // the door outside: from the interior's front out through the wall
  const px = o[0] + ax[0] * doorX, pz = o[1] + ax[1] * doorX;
  let d = 0; while (d < 6 && inRing(P, s, n, px - ay[0] * d, pz - ay[1] * d)) d += 0.1;
  const [ti, tj] = tileKey.split('_').map(Number);
  const r4 = v => +v.toFixed(4);
  return {
    id: 1e6 + ((ti + 200) * 400 + (tj + 200)) * 4096 + i, auto: true, kind, name: '', street: '', district: '', bkey: tileKey, bi: -1 - i,
    base: +base.toFixed(2), wall: +wallH.toFixed(2), lv, lvT, floorH: +floorH.toFixed(2), o: o.map(v => +v.toFixed(2)), ax: ax.map(r4), ay: ay.map(r4),
    W: +W.toFixed(2), D: +D.toFixed(2), doorX: +doorX.toFixed(2), paint: painted && -u0 > 0.3 && -u0 < W - 0.3 ? +(-u0).toFixed(2) : null,
    door: { x: +(px - ay[0] * (d + 0.7)).toFixed(2), z: +(pz - ay[1] * (d + 0.7)).toFixed(2), wall: +d.toFixed(2), heading: +Math.atan2(ay[1], ay[0]).toFixed(4) },
    seed: (meta[m + 6] * 7919 + i * 104729 + 1) % 2147483647 | 0,
  };
}

export class AutoSites {
  static siteFor = siteFor; static why = why;
  constructor(G, I) {
    this.G = G; this.I = I; this.grid = new Map(); this.live = new Map(); this.byTile = new Map(); this.t = 0; this.queue = [];
    const T = G.tiles; if (!T?.listeners) return;
    T.listeners.push((ev, t) => { if (ev === 'load') this.queue.push(t); else if (ev === 'unload') this.unload(t); });
    for (const t of T.tiles?.values?.() || []) this.queue.push(t);
  }
  // a tile in: its buildings' doors into the grid (a cheap pass: just where each door is)
  index(t) {
    if (!t.col || !t.col.meta || this.byTile.has(t.key)) return;
    const { col, meta } = t.col, list = [];
    for (let i = 0; i < col.length / 4 && i * 9 < meta.length; i++) {
      const m = i * 9, code = meta[m] | 0, cls = code & 31; if (!(meta[m + 8] > 2)) continue;
      if (!((cls === 1 || cls === 2 || cls === 6 || cls === 7 || cls === 8) || (code & 32))) continue;
      // (roughly where it is: its first corner; the door's own place comes when it's made)
      const P = t.col.P, s = col[i * 4], x = meta[m + 4] || meta[m + 5] ? meta[m + 2] : P[s * 2], z = meta[m + 4] || meta[m + 5] ? meta[m + 3] : P[s * 2 + 1];
      const k = Math.floor(x / CELL) * 65536 + Math.floor(z / CELL); let l = this.grid.get(k); if (!l) this.grid.set(k, l = []);
      const e = { t: t.key, i, x, z }; l.push(e); list.push([k, e]);
    }
    this.byTile.set(t.key, list);
  }
  unload(t) {
    const list = this.byTile.get(t.key); if (!list) return;
    for (const [k, e] of list) { const l = this.grid.get(k); if (l) { const j = l.indexOf(e); if (j >= 0) l.splice(j, 1); if (!l.length) this.grid.delete(k); } }
    this.byTile.delete(t.key);
  }
  neighbours(t, i) {
    const { col, P } = t.col, s = col[i * 4], n = col[i * 4 + 1]; let c = 0;
    const seen = new Set();
    for (let k = 0; k < n; k++) {
      const x = P[(s + k) * 2], z = P[(s + k) * 2 + 1];
      this.G.tiles.buildingsNear(x, z, 0.6, (P2, s2, n2) => {
        if (P2 === P && s2 === s) return;
        const id = s2 + ':' + n2; if (seen.has(id)) return;
        for (let q = 0; q < n2; q++) if (Math.abs(P2[(s2 + q) * 2] - x) < 0.6 && Math.abs(P2[(s2 + q) * 2 + 1] - z) < 0.6) { seen.add(id); c++; return; }
      });
      if (c >= 2) break;
    }
    return c;
  }
  // a site by its id (a save made inside one, before its street's been walked again): made now if its tile's in
  resolve(id) {
    if (!(id >= 1e6) || !this.I.ready) return null;
    const k = id - 1e6, i = k % 4096, q = Math.floor(k / 4096), ti = Math.floor(q / 400) - 200, tj = q % 400 - 200, key = ti + '_' + tj;
    const t = this.G.tiles.tiles.get(key); if (!t?.col?.meta) return null;
    const { col, P, meta } = t.col; if (i * 4 >= col.length) return null;
    const cls = (meta[i * 9] | 0) & 31;
    const site = siteFor(key, i, P, col[i * 4], col[i * 4 + 1], col[i * 4 + 2], col[i * 4 + 3], meta, (cls === 1 || cls === 2) ? this.neighbours(t, i) : 0);
    if (!site || site.id !== id) return null;
    site.street = this.G.roadName?.(site.door.x, site.door.z) || ''; site.district = this.G.districtAt?.(site.door.x, site.door.z)?.name || '';
    this.I.addSites([site]); this.live.set(id, { t: key, i, x: site.door.x, z: site.door.z, done: true });
    return this.I.byId.get(id) || null;
  }
  // (twice a second) the doors within reach made into sites; the ones left far behind let go
  update(dt, me) {
    const I = this.I; if (!I.ready) return;
    if (this.queue.length) { const t = this.queue.shift(); if (this.G.tiles.tiles.get(t.key) === t) this.index(t); }
    if ((this.t -= dt) > 0) return; this.t = 0.5;
    const add = [], T = this.G.tiles;
    for (let cx = Math.floor((me.x - NEAR) / CELL); cx <= Math.floor((me.x + NEAR) / CELL); cx++) for (let cz = Math.floor((me.z - NEAR) / CELL); cz <= Math.floor((me.z + NEAR) / CELL); cz++) {
      for (const e of this.grid.get(cx * 65536 + cz) || []) {
        if (e.done || Math.abs(e.x - me.x) > NEAR || Math.abs(e.z - me.z) > NEAR) continue;
        e.done = true;
        const t = T.tiles.get(e.t); if (!t?.col) continue;
        const { col, P, meta } = t.col, s = col[e.i * 4], n = col[e.i * 4 + 1];
        if (T.razed?.get(P)?.has(s)) continue;   // (flattened by a crashing aircraft)
        // (not one that's already a place of its own: a hand-picked site's rooms inside this footprint)
        if (I.sites.some(q => !q.auto && Math.abs(q.o[0] - e.x) < 80 && Math.abs(q.o[1] - e.z) < 80 && inRing(P, s, n, q.o[0] + q.ax[0] * q.W / 2 + q.ay[0] * q.D / 2, q.o[1] + q.ax[1] * q.W / 2 + q.ay[1] * q.D / 2))) continue;
        const code = meta[e.i * 9] | 0, cls = code & 31;
        const site = siteFor(e.t, e.i, P, s, n, col[e.i * 4 + 2], col[e.i * 4 + 3], meta, (cls === 1 || cls === 2) ? this.neighbours(t, e.i) : 0);
        if (!site || I.byId.has(site.id)) continue;
        site.street = this.G.roadName?.(site.door.x, site.door.z) || '';
        site.district = this.G.districtAt?.(site.door.x, site.door.z)?.name || '';
        this.live.set(site.id, e); add.push(site);
      }
    }
    if (add.length) I.addSites(add);
    // let go of the ones well behind you (not the one you're in, nor one built: interiors.js lets that go first)
    const IN = I.at?.(me);
    for (const [id, e] of this.live) {
      if (Math.abs(e.x - me.x) < DROP && Math.abs(e.z - me.z) < DROP) continue;
      const site = I.byId.get(id); if (!site || IN?.site === site || I.built.has(id)) continue;
      I.removeSite(site); this.live.delete(id); e.done = false;
    }
  }
}
export const isAutoHome = s => !!s?.auto && HOME_KINDS.has(s.kind);
