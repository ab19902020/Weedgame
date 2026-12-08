// usage: node tools/characters/apply-atlas-uv.mjs <rigged.glb> <rebake out>_uv.json <out.glb>
// Puts the re-packed UVs (rebake.py's <out>_uv.json: per triangle, each corner's position and new UV) on to the
// rigged GLB, splitting vertices where the new layout gives one vertex two UVs. Everything else (skin, rig) as it was.
import { NodeIO } from '@gltf-transform/core';
import fs from 'node:fs';
const [inp, uvjson, out] = process.argv.slice(2);
const io = new NodeIO(), doc = await io.read(inp), R = JSON.parse(fs.readFileSync(uvjson));
const prim = doc.getRoot().listMeshes()[0].listPrimitives()[0];
const idx = prim.getIndices().getArray(), P = prim.getAttribute('POSITION').getArray();
const sems = prim.listSemantics(), attrs = Object.fromEntries(sems.map(s => [s, prim.getAttribute(s)]));
if (R.length * 3 !== idx.length) throw new Error('triangle count differs');
const key = new Map(), newIdx = new Uint32Array(idx.length), src = []; let bad = 0;
for (let t = 0; t < R.length; t++) {
  const tri = R[t];
  for (let c = 0; c < 3; c++) {
    const vi = idx[t * 3 + c], gx = P[vi * 3], gy = P[vi * 3 + 1], gz = P[vi * 3 + 2];
    // glTF (x, y, z) is Blender (x, -z, y): find the Blender corner at this position
    let best = -1, bd = 1e9;
    for (let k = 0; k < 3; k++) { const [bx, by, bz] = tri[k]; const d = (bx / 100 - gx) ** 2 + (by / 100 + gz) ** 2 + (bz / 100 - gy) ** 2; if (d < bd) { bd = d; best = k; } }
    if (bd > 1e-8) bad++;
    const u = tri[best][3], v = tri[best][4], k = vi + ':' + u.toFixed(6) + ':' + v.toFixed(6);
    let ni = key.get(k); if (ni == null) { ni = src.length; key.set(k, ni); src.push([vi, u, v]); }
    newIdx[t * 3 + c] = ni;
  }
}
console.log('corners off', bad, 'vertices', P.length / 3, '->', src.length);
for (const s of sems.filter(s => s !== 'TANGENT')) {
  const a = attrs[s], n = a.getElementSize(), A = a.getArray(), B = new A.constructor(src.length * n);
  src.forEach(([vi, u, v], i) => { if (s === 'TEXCOORD_0') { B[i * 2] = u; B[i * 2 + 1] = v; } else for (let j = 0; j < n; j++) B[i * n + j] = A[vi * n + j]; });
  a.setArray(B);
}
prim.getIndices().setArray(newIdx);
// (the tangents were for the old layout: the renderer works them out from the new UVs instead)
const tg = prim.getAttribute('TANGENT'); if (tg) { prim.setAttribute('TANGENT', null); tg.dispose(); }
await io.write(out, doc);
