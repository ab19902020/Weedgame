// (v1.2.8) the road network's adjacency and grid kept compact (compactIndex.js); interior plans made on demand
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { Adj, CellGrid } from '../../../src/compactIndex.js';

test('Adj keeps each node\'s list in the order it was given, and get() gives a plain array', () => {
  const lists = [[4, 2], [], [7], [1, 9, 3]];
  const A = Adj.from(lists);
  lists.forEach((l, n) => assert.deepEqual(A.get(n), l));
  assert.ok(Array.isArray(A.get(0)));
  assert.deepEqual(A.get(0).map(x => x * 0.5), [2, 1]);   // (a typed view would have truncated these)
  assert.deepEqual(A.get(99), []);
  assert.equal(A.count(3), 3);
  const seen = []; for (let i = A.off[3]; i < A.off[4]; i++) seen.push(A.list[i]); assert.deepEqual(seen, [1, 9, 3]);
});

test('CellGrid answers as the Map did, negative cells included', () => {
  const m = new Map();
  for (let cx = -40; cx < 40; cx += 3) for (let cz = -40; cz < 40; cz += 7) m.set(cx * 65536 + cz, [cx, cz, cx + cz]);
  const g = new CellGrid(m);
  for (const [k, l] of m) assert.deepEqual([...g.get(k)], l);
  assert.equal(g.get(12345678), undefined);
  assert.equal(g.find(-1 * 65536 - 1), -1);
  let n = 0; for (const [k, l] of g) { assert.deepEqual([...l], m.get(k)); n++; } assert.equal(n, m.size);
});

test('the network builds its adjacency and grid compactly', () => {
  const s = readFileSync(new URL('../../../src/network.js', import.meta.url), 'utf8');
  assert.ok(/this\.outD = Adj\.fromPairs/.test(s) && /this\.inD = Adj\.fromPairs/.test(s) && /this\.grid = new CellGrid\(grid\)/.test(s));
  assert.ok(!/Array\.from\(\{ length: this\.nNodes \}, \(\) => \[\]\)/.test(s));
});

test('interior plans are made on demand; the street keeps only the door details', () => {
  const s = readFileSync(new URL('../../../src/interiors.js', import.meta.url), 'utf8');
  assert.ok(/lazyPlan\(s\);/.test(s) && /s\.front = \{ w: plan\.frontW/.test(s));
  assert.ok(!/s\.plan\.frontW/.test(s));
});

test('characters keep only model and clips; actions made when first played', () => {
  const s = readFileSync(new URL('../../../src/riggedPeople.js', import.meta.url), 'utf8');
  // (v1.2.9: with the shared fighting clips added for the street roles)
  assert.ok(/this\.templates\.set\(role, \{ scene: asset\.scene, animations: asset\.animations\.concat\(/.test(s));
  assert.ok(!/Object\.fromEntries\(asset\.animations\.map/.test(s));
});
