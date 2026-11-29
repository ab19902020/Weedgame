// The shop-sign atlas (src/signs.js): the whole 2048 x 4096 canvas goes to the GPU once; after that only the bands of
// rows painted since are copied in, at most every quarter second, the mipmaps rebuilt once per flush.
import test from 'node:test';
import assert from 'node:assert/strict';

// (the lettering is painted on a canvas: a stand-in that accepts every call is enough here)
const any = new Proxy(function () {}, { get: (t, k) => k === 'width' ? 10 : k === Symbol.toPrimitive ? () => 0 : any, apply: () => any, set: () => true });
globalThis.document ||= { createElement: () => ({ width: 0, height: 0, getContext: () => any }) };
const { SignAtlas } = await import('../../../src/signs.js');

function renderer() {
  const R = { copies: [], copyTextureToTexture(src, dst, region, at) { R.copies.push({ y: at.y, h: src.image.height, mips: dst.generateMipmaps }); } };
  return R;
}
const later = A => { A.flushT -= 1000; };   // (a quarter of a second on)

test('the whole atlas goes up the first time, then only the rows painted since', () => {
  const A = new SignAtlas(), R = renderer();
  const v0 = A.tex.version;
  A.flush(R);
  assert.equal(A.tex.version, v0 + 1, 'the whole canvas, once');
  assert.equal(R.copies.length, 0);
  // before that upload has happened, new boards ride along with it
  A.alloc('Corner Shop'); later(A); A.flush(R);
  assert.equal(A.tex.version, v0 + 1); assert.equal(R.copies.length, 0);
  A.tex.onUpdate();   // (the renderer uploaded it)
  // a board in the first row: one band, its foot at the atlas's bottom-first row
  A.alloc('Kebab Palace'); later(A); A.flush(R);
  assert.equal(A.tex.version, v0 + 1, 'no second whole upload');
  assert.equal(R.copies.length, 1);
  assert.equal(R.copies[0].h, 8 * 42);
  assert.equal(R.copies[0].y, 4096 - 8 * 42);
  assert.equal(R.copies[0].mips, true, 'mipmaps rebuilt');
  assert.equal(A.tex.generateMipmaps, true, 'and the flag left as it was');
});

test('a quarter of a second of new boards goes up together, in as few bands as cover them', () => {
  const A = new SignAtlas(), R = renderer();
  A.flush(R); A.tex.onUpdate();
  // 6 slots a row: 70 boards fill rows 0 to 11 (slot 0 is the flat colours)
  for (let i = 0; i < 70; i++) A.alloc('Shop ' + i);
  A.flush(R);
  assert.equal(R.copies.length, 0, 'held for the quarter second');
  later(A); A.flush(R);
  assert.equal(R.copies.length, 2, 'rows 0-7 and 8-15');
  assert.deepEqual(R.copies.map(c => c.mips), [false, true], 'mipmaps once, after the last band');
  assert.deepEqual(R.copies.map(c => c.y), [4096 - 8 * 42, 4096 - 16 * 42]);
  // nothing new: nothing sent
  later(A); A.flush(R); assert.equal(R.copies.length, 2);
});

test('rows near the end of the atlas are copied in a band that stays inside it', () => {
  const A = new SignAtlas(), R = renderer();
  A.flush(R); A.tex.onUpdate();
  A.rows.add(96); A.dirty = true; later(A); A.flush(R);
  assert.equal(R.copies.length, 1);
  assert.ok(R.copies[0].y >= 0, `band at ${R.copies[0].y}`);
  assert.equal(R.copies[0].y, 4096 - 97 * 42);
});

test('with boards scattered over many rows, or no renderer to copy with, the whole canvas goes instead', () => {
  const A = new SignAtlas(), R = renderer();
  A.flush(R); A.tex.onUpdate();
  const v = A.tex.version;
  for (const r of [0, 10, 20, 30, 40, 50, 60, 70]) A.rows.add(r);
  A.dirty = true; later(A); A.flush(R);
  assert.equal(R.copies.length, 0); assert.equal(A.tex.version, v + 1);
  A.tex.onUpdate();
  A.rows.add(3); A.dirty = true; later(A); A.flush(null);
  assert.equal(A.tex.version, v + 2);
});
