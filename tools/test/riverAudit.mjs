// River navigability audit: runs the real tile worker (src/tileWorker.js) over every tile with open water and builds
// the world's water on a 4 m grid as the game sees it (tiles.js waterLevel: the level grid where the landcover says
// water, within 2 m; the bed is the carved terrain the worker returns). A cell is navigable for a hull of DRAFT m
// (default 0.35: the jet ski's 0.25 and some swell) where the water's that deep. It reports the connected stretches
// of navigable water by size, and for the biggest river (or the one through --at x,z) its extent and every place
// where its water (landcover) carries on but the navigable channel doesn't: the chokes a boat would ground on.
// Usage: node tools/test/riverAudit.mjs [--draft 0.35] [--at x,z] [--out report.json]
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { decode, inflate } from '../../src/data.js';

const arg = (k, d) => { const i = process.argv.indexOf('--' + k); return i < 0 ? d : process.argv[i + 1]; };
const DRAFT = Number(arg('draft', 0.35)), TILE = 256, NT = 65;
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const load = async f => { const raw = fs.readFileSync(path.join(root, f)); const ab = raw.buffer.slice(raw.byteOffset, raw.byteOffset + raw.byteLength); try { return decode(ab); } catch { return decode(await inflate(ab)); } };
const man = JSON.parse(fs.readFileSync(path.join(root, 'www/world/manifest.json'), 'utf8'));
const keys = man.tiles.map(t => typeof t === 'string' ? t : t.key || (t.i + '_' + t.j));
// the tiles with water: any level cell and any water landcover
const wet = [];
for (const k of keys) {
  const { arrays: A } = await load('www/world/tiles/' + k + '.bin');
  if (!A.wl || !A.lc || !A.lc.some(c => c === 4) || !A.wl.some(v => v !== 32767)) continue;
  wet.push(k);
}
console.log('tiles with water', wet.length, 'of', keys.length);
// the worker, as roadClearance.mjs runs it
const { Network } = await import('../../src/network.js');
const { repairGaps, alignRoads } = await import('../../src/roadProfile.js');
const { cleanSignals, motorwayLayout, kerbBusStops, applyStops, barriers, applyWidths } = await import('../../src/roadDetail.js');
const { Trains } = await import('../../src/trains.js');
const { Stations } = await import('../../src/stations.js');
const c = await load('www/world/network.bin');
const added = repairGaps(c); cleanSignals(c);
const net = new Network(c); net.addedBridges = added;
const rail = JSON.parse(fs.readFileSync(path.join(root, 'www/world/rail.json'), 'utf8'));
alignRoads(net, rail);
const stations = new Stations({ trains: Object.assign(new Trains(null).setup(rail), { ready: true }) });
motorwayLayout(net); kerbBusStops(net); applyStops(net, JSON.parse(fs.readFileSync(path.join(root, 'www/world/stops.json'), 'utf8'))); barriers(net);
if (fs.existsSync(path.join(root, 'www/world/widths.json'))) applyWidths(net, JSON.parse(fs.readFileSync(path.join(root, 'www/world/widths.json'), 'utf8')));
const results = [];
globalThis.self = { postMessage: o => results.push(o) };
globalThis.fetch = async url => { const b = fs.readFileSync(path.join(root, 'www', url)); return { ok: true, json: async () => JSON.parse(b.toString('utf8')), arrayBuffer: async () => b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength) }; };
await import(process.env.WORKER || '../../src/tileWorker.js');
self.onmessage({ data: {
  type: 'init', pts: net.pts, pstart: net.pstart, pcount: net.pcount, width: net.width, flags: net.flags, cls: net.cls,
  pav: net.pav, lanesF: net.lanesF, lanesB: net.lanesB, cutA: net.cutA, cutB: net.cutB, ctrlA: net.ctrlA, ctrlB: net.ctrlB,
  classes: net.classes, crossings: net.crossings, ea: net.ea, eb: net.eb, rise: net.rise, addedBridges: net.addedBridges, merged: net.mergedBridges,
  shoulder: net.shoulder, strip: net.strip, barriers: net.barriers,
  slabs: [...(net.slabRange || new Map())].flatMap(([e, rs]) => rs.flatMap(r => [e, r[0], r[1]])), connector: net.connector,
  bays: (net.busBays || []).flatMap(b => [b.e, b.s, b.side, b.laneW, b.served ? 1 : 0]),
  approaches: net.controllers.flatMap(cc => cc.approaches.map(a => [a[0], a[1], a[2]])),
  driveCls: net.classes.map((cl, i) => [cl, i]).filter(([cl]) => !/footway|path|pedestrian|steps|cycleway|bridleway|corridor/.test(cl)).map(([, i]) => i),
  platforms: stations.footprints(), railLines: rail.lines.map(L => ({ p: L.p, off: L.off })),
} });
// the world's 4 m cells: key -> [level, bed, water(lc)]
const cell = new Map(), K = (i, j) => (i + 50000) * 100000 + (j + 50000), I = k => Math.floor(k / 100000) - 50000, J = k => k % 100000 - 50000;
let n = 0;
for (const key of wet) {
  results.length = 0;
  await self.onmessage({ data: { type: 'tile', url: 'world/tiles/' + key + '.bin', key, lod: 0 } });
  const out = results[0]; if (!out || out.error || !out.wl) continue;
  const H = out.heights, W = out.wl, L = out.lc, ox = out.ox, oz = out.oz;
  const lcAt = (x, z) => L[Math.min(127, Math.max(0, Math.floor(z / 2))) * 128 + Math.min(127, Math.max(0, Math.floor(x / 2)))];
  // cell centres (the level grid's own nodes, every 4 m; 64 per tile, the 65th is the next tile's first)
  for (let j = 0; j < NT - 1; j++) for (let i = 0; i < NT - 1; i++) {
    const v = W[j * NT + i]; if (v === 32767) continue;
    const x = i * 4, z = j * 4;
    const water = [[0, 0], [2, 0], [-2, 0], [0, 2], [0, -2]].some(([a, b]) => lcAt(x + a, z + b) === 4);
    if (!water) continue;
    cell.set(K(Math.round((x + ox) / 4), Math.round((z + oz) / 4)), [v / 100, H[j * NT + i]]);
  }
  if (++n % 100 === 0) console.log('built', n);
}
// (--dump file: every water cell as Float32 x, z, level, bed, for a look at the map)
if (arg('dump')) { const f = new Float32Array(cell.size * 4); let q = 0; for (const [k, c] of cell) { f[q++] = I(k) * 4; f[q++] = J(k) * 4; f[q++] = c[0]; f[q++] = c[1]; } fs.writeFileSync(arg('dump'), Buffer.from(f.buffer)); }
// connected stretches of navigable water (8-neighbour)
const nav = k => { const c = cell.get(k); return c && c[0] - c[1] >= DRAFT; };
const comp = new Map(), comps = [];
for (const k of cell.keys()) {
  if (comp.has(k) || !nav(k)) continue;
  const id = comps.length, st = [k], info = { id, cells: 0, x0: 1e9, x1: -1e9, z0: 1e9, z1: -1e9, lvMin: 1e9, lvMax: -1e9 };
  comp.set(k, id);
  while (st.length) {
    const q = st.pop(), i = I(q), j = J(q), c = cell.get(q);
    info.cells++; info.x0 = Math.min(info.x0, i * 4); info.x1 = Math.max(info.x1, i * 4); info.z0 = Math.min(info.z0, j * 4); info.z1 = Math.max(info.z1, j * 4);
    info.lvMin = Math.min(info.lvMin, c[0]); info.lvMax = Math.max(info.lvMax, c[0]);
    for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) { const r = K(i + a, j + b); if (!comp.has(r) && nav(r)) { comp.set(r, id); st.push(r); } }
  }
  comps.push(info);
}
comps.sort((a, b) => b.cells - a.cells);
console.log('navigable stretches', comps.length);
for (const c of comps.slice(0, 15)) console.log(JSON.stringify({ ...c, km2: +(c.cells * 16 / 1e6).toFixed(3), spanX: c.x1 - c.x0, spanZ: c.z1 - c.z0 }));
// the chokes: water cells that aren't navigable but touch two or more different big stretches
const big = new Set(comps.filter(c => c.cells >= 200).map(c => c.id)), chokes = [];
for (const [k, c] of cell) {
  if (nav(k)) continue;
  const i = I(k), j = J(k), near = new Set();
  for (let a = -3; a <= 3; a++) for (let b = -3; b <= 3; b++) { const id = comp.get(K(i + a, j + b)); if (id != null && big.has(id)) near.add(id); }
  if (near.size >= 2) chokes.push({ x: i * 4, z: j * 4, level: +c[0].toFixed(2), bed: +c[1].toFixed(2), depth: +(c[0] - c[1]).toFixed(2), joins: [...near] });
}
console.log('chokes between big stretches', chokes.length);
for (const c of chokes.slice(0, 40)) console.log(JSON.stringify(c));
const OUT = arg('out'); if (OUT) fs.writeFileSync(OUT, JSON.stringify({ comps: comps.slice(0, 200), chokes }, null, 1));
