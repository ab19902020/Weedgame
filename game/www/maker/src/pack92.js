// The head as one small file for the game: numbers in short form. The game's own reader is open92() in its faces92.js.
// "HD92", length of the JSON, JSON, then for each level of detail: position int16 x3 (1/16000 m from between the eyes), normal int8 x3, bones uint8 x2 (head, neck), picture uint16 x2, shut eye int16 x3 and open jaw int16 x3 (1/200000 m, first level only), triangles uint16.
export function pack(h, extra = {}) {
  const parts = [], enc = new TextEncoder(), o = [0, h.at.eye, h.at.eyeZ]; let size = 0; const add = a => { const at = size, u = new Uint8Array(a.buffer, a.byteOffset, a.byteLength); parts.push(u); size += u.length; if (size % 4) { const p = new Uint8Array(4 - size % 4); parts.push(p); size += p.length; } return at; };
  const lods = h.lods.map((l, k) => {
    const n = l.verts, p = new Int16Array(n * 3), q = new Int8Array(n * 3), b = new Uint8Array(n * 2), t = new Uint16Array(n * 2), c = v => Math.max(-32767, Math.min(32767, Math.round(v)));
    for (let i = 0; i < n * 3; i++) { p[i] = c((l.pos[i] - o[i % 3]) * 16000); q[i] = Math.round(Math.max(-1, Math.min(1, l.nor[i])) * 127); } for (let i = 0; i < n * 2; i++) { b[i] = Math.round(Math.max(0, Math.min(1, l.bone[i])) * 255); t[i] = Math.round(Math.max(0, Math.min(1, l.uv[i])) * 65535); }
    const r = { n, solid: l.solid, face: l.face, tris: l.tris, p: add(p), q: add(q), b: add(b), t: add(t) }; if (!k) { const m = a => { const s = new Int16Array(n * 3); for (let i = 0; i < n * 3; i++) s[i] = c(a[i] * 200000); return add(s); }; r.shut = m(l.blink); r.open = m(l.jaw); } r.i = add(Uint16Array.from(l.idx)); return r;
  });
  const near = a => a.map(v => Math.round(v * 1e5) / 1e5), at = Object.fromEntries(Object.entries(h.at).map(([k, v]) => [k, Array.isArray(v) ? near(v) : near([v])[0]])), head = enc.encode(JSON.stringify({ v: 1, lods, tone: near(h.tone), hair: near(h.hair), bald: h.bald, at, ...extra })), n = head.length + 3 & ~3, out = new Uint8Array(8 + n + size);
  out.set(enc.encode('HD92')); new DataView(out.buffer).setUint32(4, n, true); out.fill(32, 8, 8 + n); out.set(head, 8); let a = 8 + n; for (const p of parts) { out.set(p, a); a += p.length; } return out.buffer;
}
