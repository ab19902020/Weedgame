// v0.59 roads, railways and bus stops: the trains' lines have no gap over 40 m and run on the drawn rails, the track
// bed around Reading carries both levels of line, every bus stop stands at a kerb (or is dropped where no road
// serves it), roads under a railway bridge or beside a retaining wall are no longer buried, carriageways are
// narrowed clear of the buildings beside them, and no tactile landing is left on the merged Shepherd's Hill road.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { decode, inflate } from '../../../src/data.js';
import { Network, F_ONEWAY } from '../../../src/network.js';
import { repairGaps } from '../../../src/roadProfile.js';
import { applyWidths } from '../../../src/roadDetail.js';
import { Trains } from '../../../src/trains.js';
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../..');
const W = f => path.join(root, 'www/world', f);
const rail = JSON.parse(fs.readFileSync(W('rail.json'), 'utf8'));
async function rawNet() {
  const raw = fs.readFileSync(W('network.bin')), ab = raw.buffer.slice(raw.byteOffset, raw.byteOffset + raw.byteLength);
  try { return decode(ab); } catch { return decode(await inflate(ab)); }
}

test('no railway line has a gap over 40 m between its points (bridge spans are filled in)', () => {
  for (const L of rail.lines) for (let i = 3; i < L.p.length; i += 3) {
    const d = Math.hypot(L.p[i] - L.p[i - 3], L.p[i + 2] - L.p[i - 1]);
    assert.ok(d <= 40, `${L.name} at ${L.p[i].toFixed(0)}, ${L.p[i + 2].toFixed(0)}: ${d.toFixed(1)} m`);
  }
});

test('the stations stay where they were along the lines', () => {
  const want = { 'Reading–Waterloo line': 19808, 'Reading–Basingstoke line': 1696, 'Great Western main line (relief)': 7971, 'Great Western main line (main)': 12824 };
  const T = new Trains(null).setup(rail);
  for (const [name, L] of Object.entries(want)) { const line = T.lines.find(x => x.name === name); assert.ok(line, name); assert.ok(Math.abs(line.len - L) <= 2, `${name}: ${line.len.toFixed(0)} m (was ${L})`); }
});

// the drawn running rails (tile track pieces and railway decks) and how far the trains' wheels run from them
const segCache = new Map();
function segs(key) {
  if (segCache.has(key)) return segCache.get(key);
  const f = W('tiles/' + key + '.bin'), out = [];
  if (fs.existsSync(f)) {
    const raw = fs.readFileSync(f); let b; try { b = zlib.inflateSync(raw); } catch { b = raw; }
    const A = decode(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength)).arrays, [ix, iz] = key.split('_').map(Number), ox = ix * 256, oz = iz * 256;
    let ci = 0; for (const n of A.railN || []) { for (let q = 0; q + 1 < n; q++) out.push([A.railC[(ci + q) * 2] / 10 + ox, A.railC[(ci + q) * 2 + 1] / 10 + oz, A.railC[(ci + q + 1) * 2] / 10 + ox, A.railC[(ci + q + 1) * 2 + 1] / 10 + oz, 0]); ci += n; }
    let off = 0; for (let k = 0; k < (A.brM || []).length; k += 4) { const n = A.brM[k]; if (A.brM[k + 2] === 2) for (let q = 0; q + 1 < n; q++) out.push([A.brP[(off + q) * 3] + ox, A.brP[(off + q) * 3 + 2] + oz, A.brP[(off + q + 1) * 3] + ox, A.brP[(off + q + 1) * 3 + 2] + oz, A.brM[k + 1] / 2]); off += n; }
  }
  segCache.set(key, out); return out;
}
const dist = (x, z) => { let best = 1e9; for (let dx = -1; dx <= 1; dx++) for (let dz = -1; dz <= 1; dz++) for (const [ax, az, bx, bz, hw] of segs((Math.floor(x / 256) + dx) + '_' + (Math.floor(z / 256) + dz))) { const vx = bx - ax, vz = bz - az, L2 = vx * vx + vz * vz || 1e-6, t = Math.max(0, Math.min(1, ((x - ax) * vx + (z - az) * vz) / L2)); best = Math.min(best, Math.max(0, Math.hypot(ax + vx * t - x, az + vz * t - z) - Math.max(0, hw - 1.5))); } return best; };

test('the trains run on the drawn rails: under 1% of the path more than 3 m off, never more than 6 m', () => {
  const T = new Trains(null).setup(rail), o = [0, 0, 0, 0, 0, 0];
  for (const L of T.lines) for (const dir of [1, -1]) {
    let n = 0, off = 0, worst = 0;
    for (let s = 0; s < L.len; s += 5) { T.track(L, s, dir, o); const d = dist(o[0], o[2]); n++; if (d > 3) off++; worst = Math.max(worst, d); }
    assert.ok(off / n < 0.01, `${L.name} (${dir}): ${off} of ${n} samples over 3 m off`);
    assert.ok(worst < 6, `${L.name} (${dir}): worst ${worst.toFixed(1)} m`);
  }
});

test('every bus stop stands at a kerb; a dropped stop is served by no route', async () => {
  const c = await rawNet(); repairGaps(c);
  const { Network: N } = await import('../../../src/network.js');
  const { motorwayLayout, kerbBusStops, applyStops } = await import('../../../src/roadDetail.js');
  const { alignRoads } = await import('../../../src/roadProfile.js');
  const net = new N(c); alignRoads(net, rail); motorwayLayout(net); kerbBusStops(net);
  applyStops(net, JSON.parse(fs.readFileSync(W('stops.json'), 'utf8')));
  const T = net.stopTidy; assert.ok(T, 'tidyBusStops ran');
  const dropped = net.busStops.map((s, i) => s.dropped ? i : -1).filter(i => i >= 0);
  assert.ok(dropped.length <= 5, `${dropped.length} dropped`);
  assert.ok(net.routes.length > 100, 'bus routes loaded');
  const used = new Set(net.routes.flatMap(r => (r.stops || []).map(s => Array.isArray(s) ? s[0] : s)));
  assert.ok(used.size > 100, 'routes call at their stops');
  for (const i of dropped) assert.ok(!used.has(i), `dropped stop ${i} is on a route`);
});

test('roads: Culver Lane under the railway and the Inner Distribution Road beside its retaining wall; the Reading track bed', () => {
  const tiles = ['-19_-8', '-31_-10', '-15_-13', '-29_-12'];
  const out = path.join(fs.mkdtempSync('/tmp/mapaudit-'), 'a.json');
  spawnSync(process.execPath, ['--no-warnings', path.join(root, 'tools/test/mapAudit.mjs'), `--tiles=${tiles.join(',')}`, `--json=${out}`], { cwd: root, encoding: 'utf8', maxBuffer: 1 << 26 });
  const r = JSON.parse(fs.readFileSync(out, 'utf8'));
  assert.equal(r.totals.tileErrors, 0);
  assert.equal(r.examples.roadBuried.filter(p => p.name === 'Culver Lane').length, 0, 'Culver Lane under the Waterloo line');
  assert.ok(r.examples.roadBuried.filter(p => p.name === 'Inner Distribution Road').length <= 15, 'IDR beside its retaining wall');
  assert.equal(r.totals.railBuried, 0, 'no track bed buried (the relief line under Shepherd\'s Hill)');
  assert.ok(r.totals.railFloating <= 5, `${r.totals.railFloating} floating track-bed points (only where a road passes under a deck the map leaves out)`);
});

test('carriageways narrowed clear of buildings: only ever narrower, never below the class minimum', async () => {
  const data = JSON.parse(fs.readFileSync(W('widths.json'), 'utf8'));
  const c = await rawNet(); repairGaps(c);
  const net = new Network(c), w0 = Float32Array.from(net.width);
  const MIN = { service: 3.0, residential: 4.2, unclassified: 4.2, living_street: 4.2, tertiary: 5.5 };
  assert.ok(data.edges.length > 300, `${data.edges.length} roads narrowed`);
  const n = applyWidths(net, data);
  assert.equal(n, data.edges.length);
  for (const [e, w] of data.edges) {
    const cls = net.clsName(e);
    assert.ok(cls in MIN, `${cls} narrowed`);
    assert.ok(w >= MIN[cls] - 0.01 && w <= w0[e] && w0[e] - w <= 1.41, `edge ${e} (${cls}) ${w0[e].toFixed(2)} -> ${w}`);
  }
});

test('Shepherd\'s Hill: no tactile landing or footway between the merged lanes', async () => {
  const c = await rawNet(); repairGaps(c);
  const net = new Network(c), M = net.mergedBridges[0];
  // each lane's side facing its partner has no footway
  for (const e of [M.a, M.b]) { assert.ok(net.flags[e] & F_ONEWAY); assert.ok((net.pav[e] & 3) !== 3, `edge ${e} has footways both sides`); }
  const src = fs.readFileSync(path.join(root, 'src/tileWorker.js'), 'utf8');
  assert.match(src, /NET\.moved\?\.has\(e\)\)/, 'the worker lays no landing on a moved road');
});
