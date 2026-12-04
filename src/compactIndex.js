// (v1.2.8) Compact indexes for the road network: lists of numbers kept in a few typed arrays instead of an array per
// node or per map cell. Before, the network's adjacency (outD, outW, inD: an array per node, 61 thousand nodes) and
// its spatial grid (a Map of 55 thousand cells, an array each) were 650 thousand small objects the garbage
// collector walked on every full collection; as typed arrays they're a dozen, and nothing to walk.


// Adj: per-node lists in one array (compressed sparse rows). get(n) gives node n's list as a new plain array (as it
// was: map, filter, push, concat all as before); in a hot loop read off/list directly, with nothing made:
//   for (let i = adj.off[n], e = adj.off[n + 1]; i < e; i++) { const h = adj.list[i]; ... }
export class Adj {
  constructor(off, list) { this.off = off; this.list = list; this.length = off.length - 1; }
  // pairs (node, value) in the order they should be listed per node (a stable counting sort keeps that order)
  static fromPairs(nNodes, nodes, vals, count) {
    const off = new Uint32Array(nNodes + 1);
    for (let i = 0; i < count; i++) off[nodes[i] + 1]++;
    for (let i = 0; i < nNodes; i++) off[i + 1] += off[i];
    const list = new Int32Array(count), pos = off.slice(0, nNodes);
    for (let i = 0; i < count; i++) list[pos[nodes[i]]++] = vals[i];
    return new Adj(off, list);
  }
  // from a list per node (as the arrays were)
  static from(lists) {
    let k = 0; for (const l of lists) k += l.length;
    const nodes = new Int32Array(k), vals = new Int32Array(k); k = 0;
    lists.forEach((l, n) => { for (const v of l) { nodes[k] = n; vals[k++] = v; } });
    return Adj.fromPairs(lists.length, nodes, vals, k);
  }
  get(n) { const a = this.off[n], b = this.off[n + 1]; if (!(b > a)) return []; const r = new Array(b - a); for (let i = a; i < b; i++) r[i - a] = this.list[i]; return r; }
  count(n) { return (this.off[n + 1] - this.off[n]) || 0; }
}

// CellGrid: integer cell key -> a list of numbers, as an open-addressed hash over the cells and the lists in one array.
// find(key) gives the cell's index (or -1), its list is items[off[c] .. off[c + 1]); get(key) gives that as a view
// (or undefined, as a Map's get did), and for..of gives [key, list] as a Map did.
export class CellGrid {
  constructor(map, Items = Int32Array) {
    const n = map.size; let total = 0;
    for (const l of map.values()) total += l.length;
    this.keys = new Float64Array(n); this.off = new Uint32Array(n + 1); this.items = new Items(total); this.size = n;
    let c = 0, o = 0;
    for (const [k, l] of map) { this.keys[c] = k; this.off[c] = o; for (let i = 0; i < l.length; i++) this.items[o++] = l[i]; c++; }
    this.off[n] = o;
    let cap = 16; while (cap < n * 2) cap *= 2;
    this.mask = cap - 1; this.table = new Int32Array(cap).fill(-1);
    for (let i = 0; i < n; i++) { let h = slot(this.keys[i]) & this.mask; while (this.table[h] >= 0) h = (h + 1) & this.mask; this.table[h] = i; }
  }
  find(k) {
    const T = this.table, K = this.keys, m = this.mask;
    for (let h = slot(k) & m; ; h = (h + 1) & m) { const c = T[h]; if (c < 0) return -1; if (K[c] === k) return c; }
  }
  has(k) { return this.find(k) >= 0; }
  get(k) { const c = this.find(k); return c < 0 ? undefined : this.items.subarray(this.off[c], this.off[c + 1]); }
  *[Symbol.iterator]() { for (let c = 0; c < this.size; c++) yield [this.keys[c], this.items.subarray(this.off[c], this.off[c + 1])]; }
}
function slot(k) { const x = Math.imul((k | 0) ^ ((k / 4294967296) | 0), 0x9e3779b1); return (x ^ (x >>> 15)) >>> 0; }
