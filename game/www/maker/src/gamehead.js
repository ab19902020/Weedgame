// The person on screen as a head for Run the County: skin, eyes, mouth and hair down to the collar, one picture for all of it, light enough for a phone.
// Made after Photohuman's own "Save as 3D model" (src/export/model.js, MIT, (c) 2026 Shawn Wilkinson), which writes whole people of 300,000 triangles and more; the body, clothes and hands are the game's own.
import { Baker } from './export/bake.js';
import { Reader, surfaces, compact, rebuilt, arrange, unwrap, attribute } from './export/surface.js';
import { grow, sheet, follows, roots, SHEET, budget } from './export/cards.js';
import { MeshoptSimplifier as MS } from '../vendor/meshopt_simplifier.js';
const { min, max, abs, hypot, round, PI } = Math, clamp = (x, a = 0, b = 1) => min(b, max(a, x)), lin = c => c <= .04045 ? c / 12.92 : ((c + .055) / 1.055) ** 2.4;
/** Where the parts lie in the picture (2048 x 1024): [x, y, w, h] in shares. */
export const AT = { skin: [0, 0, .5, 1], hair: [.5, 0, .5, .625], eyes: [.5, .625, .1875, .375], mouth: [.6875, .625, .3125, .375] };
const LIT = 'o.diffuse*o.albedo+o.specular';

const load = blob => createImageBitmap(blob, { colorSpaceConversion: 'none', premultiplyAlpha: 'none' });

/** engine: Photohuman's, somebody on screen. Resolves to { head, atlas, normal }: numbers and geometry, and two pictures as Blobs. */
export const makeHead = (engine, o) => engine.alone(() => make(engine, o || {}));
async function make(engine, { onProgress = () => {}, size = 1024, near = [10500, 1400, 900], hairK = .34, far = 1500 } = {}) {
  const gl = engine.gl, H = engine.human, eyes = engine.eyes, rest = async f => { if (f != null) onProgress(f); await new Promise(r => setTimeout(r)); if (gl.isContextLost()) throw new Error('graphics context lost'); };
  await engine.settled(60000); await MS.ready; for (let i = 0; i < 9 && gl.getError(); i++);
  const keep = { expr: H.expr.slice(), pose: H.pose.slice(), root: H.root.slice(), fingers: H.fingers.slice() }, reader = new Reader(engine), baker = new Baker(engine), dress = engine.clothes, rings = engine.earrings; engine.photo = true;
  try {
    const X = H.exprIndex, base = new Float32Array(H.expr.length), lids = clamp(engine.params.eyes?.lids || 0, -.5, .6); for (const s of ['_l', '_r']) if (lids > 0) base[X['eyes_closed' + s]] = lids; else base[X['upper_lid_raiser' + s]] = -lids * 1.5;
    const stand = expr => { H.expr.set(expr); H.update(); eyes?.update?.(engine, 0); H.update(); eyes?.mouth?.update?.(engine, 0); engine._frame(64, 64, null); };
    H.cloth?.rest?.(); H.pose.fill(0); H.root = [0, 0, 0]; H.fingers.fill(0); gl.disable(gl.BLEND); stand(base); engine.glasses?.update?.(engine, 0); if (rings) { engine.photo = false; rings.ready(); engine.photo = true; }
    const mat = n => engine.materials.find(m => m.name === n && m.prog?.SHADE.src), on = m => m && (!m.visible || m.visible(engine)), parts = n => on(mat(n)) ? surfaces(engine, mat(n)) : [];
    const J = H.jointIndex, joint = n => [H.joints[J[n] * 3], H.joints[J[n] * 3 + 1], H.joints[J[n] * 3 + 2]], jh = joint('head'), jn = joint('neck'), eyeY = (H.eyes[0][1] + H.eyes[1][1]) / 2;
    const flat = (s, w, h, own, at = [0, 0, 1, 1]) => {
      const c = compact(s.idx, s.lo), all = reader.read(s), take = (a, k, from) => { const o = new Float32Array(from.length * k); from.forEach((v, i) => { for (let j = 0; j < k; j++) o[i * k + j] = a[v * k + j]; }); return o; }; let from = c.from, idx = c.idx, uv;
      if (own) uv = own(take(all.P, 3, from)); else { const u = arrange(take(all.U, 2, from), idx, w * at[2], 5) || unwrap(take(all.P, 3, from), idx, round(w * at[2]), round(h * at[3]), 5); from = u.from.map(v => c.from[v]); idx = u.idx; uv = u.uv; }
      for (let i = 0; i < uv.length; i += 2) { uv[i] = at[0] + clamp(uv[i]) * at[2]; uv[i + 1] = at[1] + clamp(uv[i + 1]) * at[3]; } return { s, from, idx, uv, P: take(all.P, 3, from), N: take(all.N, 3, from), take };
    };
    const job = (f, look, front) => ({ surface: f.s, mesh: rebuilt(gl, f.s, f.from, f.idx, f.uv), look, flat: front }), bake = async (list, w, h, opt) => { try { return await baker.bake(list, w, h, { rest: () => rest(), ...opt }); } finally { list.forEach(j => j.mesh.free()); } };
    const partNo = n => H.meta.materials.indexOf(n), geoOf = f => i => H.a.rGeo[f.s.lo + f.from[i]];

    // ---- skin of the head and neck, with the roots of the hair painted on ----
    const skins = parts('skin'), headS = skins.find(s => s.vals.uPart === partNo('skinHead')), head = flat(headS, size, size); await rest(.05);
    const pSkin = await bake([job(head, 'o.albedo')], size, size, { paint: await roots(engine, head, geoOf(head), baker.dark, () => rest()) }); await rest(.4);
    // ---- the inside of the mouth, half open, with the light that gets in ----
    let mouth = null, pMouth = null; if (mat('mouth')) { const open = base.slice(); for (const [k, v] of [['jaw_drop', .6], ['lip_corner_puller_l', .5], ['lip_corner_puller_r', .5]]) if (k in X) open[X[k]] = v; stand(open); const s = parts('mouth')[0]; stand(base); if (s) { mouth = flat(s, 512, 512); stand(open); pMouth = await bake([job(mouth, 'o.albedo*o.diffuse')], 512, 512); stand(base); } } await rest(.48);
    // ---- eyes from the front ----
    const eyeS = parts('eyes'); let eyeF = [], kind = [], pEyes = null; for (const s of eyeS) s.vals.uSoftC = [0, 0, 0]; if (eyeS.length) {
      const S = 768, disc = e => P => { const c = H.eyes[e], uv = new Float32Array(P.length / 3 * 2); for (let i = 0; i < uv.length / 2; i++) { const x = P[i * 3] - c[0], y = P[i * 3 + 1] - c[1], z = P[i * 3 + 2] - c[2], l = hypot(x, y, z), r = .49 * (Math.acos(clamp(z / l, -1, 1)) / (118 * PI / 180)) ** .65, m = hypot(x, y) || 1; uv[i * 2] = .5 + x / m * r; uv[i * 2 + 1] = .5 - y / m * r; } return uv; };
      kind = eyeS.map(s => { const k = attribute(gl, s, 2); return k && k.some(v => v > .5) ? 'rim' : 'ball'; }); eyeF = eyeS.map((s, i) => flat(s, S, S, kind[i] === 'ball' ? disc(s.vals.uPart) : null, [s.vals.uPart ? .5 : 0, kind[i] === 'ball' ? 0 : .5, .5, .5])); pEyes = await bake(eyeF.map(f => job(f, LIT, true)), S, S);
    } await rest(.58);
    // ---- hair in strips ----
    const middle = [0, eyeY + .02, jh[2] + .02], pass = async (k, wide) => { budget.k = k; budget.wide = wide; const out = []; for (const n of ['scalp', 'sides', 'edge', 'beard', 'brows', 'lashes']) { stand(base); const h = grow(engine, n, middle, baker.dark); if (h) out.push(h); await rest(); } budget.k = budget.wide = 1; return out; };
    const hair = await pass(hairK, 1.5), thin = await pass(hairK * .085, 3); await rest(.72);

    // ---- a shut eye and an open jaw: how far each point moves ----
    const look = (...L) => { const e = base.slice(); for (const [k, v] of L) if (k in X) e[X[k]] = v; return e; }, blink = look(['eyes_closed_l', 1], ['eyes_closed_r', 1], ['upper_lid_raiser_l', 0], ['upper_lid_raiser_r', 0]), jaw = look(['jaw_drop', .55], ['lower_lip_depressor_l', .15], ['lower_lip_depressor_r', .15]);
    const rims = eyeF.filter((f, i) => kind[i] === 'rim'), moving = [head, mouth, ...rims].filter(Boolean); for (const f of moving) f.D = []; for (const h of [...hair, ...thin]) h.D = [];
    for (const e of [blink, jaw]) { stand(e); const seen = new Map(); for (const f of moving) { let r = seen.get(f.s); if (!r) seen.set(f.s, r = reader.read(f.s)); const P = f.take(r.P, 3, f.from); for (let i = 0; i < P.length; i++) P[i] -= f.P[i]; f.D.push(P); } for (const h of [...hair, ...thin]) if (/beard|brows|lashes/.test(h.name)) { const P = h.shape(); for (let i = 0; i < P.length; i++) P[i] -= h.X[i]; h.D.push(P); } await rest(); } stand(base); await rest(.78);

    // ---- glasses: plain colours, each kept in a small square of the picture ----
    const specs = [], glass = engine.glasses, dots = []; if (glass) for (const s of parts('glasses')) {
      const r = reader.read(s), T = attribute(gl, s, 2); if (!T) continue; const g = glass.look, n = s.hi - s.lo, by = {}, tint = g.uTint.slice(0, 3), dark = 1 - (tint[0] + tint[1] + tint[2]) / 3, b = g.uBody, m = g.uPaint[3] > .5 ? g.uPaint : g.uMetal, body = b.slice(0, 3).map((v, i) => b[3] === 1 ? v * .55 + g.uMark[i] * .45 : v), M = { 0: body, 3: body, 1: m.slice(0, 3).map(v => v * .8), 2: [.45, .42, .38], 4: [.45, .42, .38] };
      const take = (idx, T, r, of, k) => { for (let i = 0; i < idx.length; i += 3) { const c = k ?? round(T[(idx[i] - of.lo) * 4 + 3]) % 16; if (!M[c] && k == null) continue; for (let cp = 0; cp < of.copies; cp++) for (let q = 0; q < 3; q++) (by[c] ||= []).push(idx[i + q] - of.lo + cp * (of.hi - of.lo)); } for (const c in by) { const w = compact(by[c]), P = new Float32Array(w.from.length * 3), N = P.slice(); w.from.forEach((v, i) => { for (let q = 0; q < 3; q++) { P[i * 3 + q] = r.P[v * 3 + q]; N[i * 3 + q] = r.N[v * 3 + q]; } }); const at = dots.length; dots.push(k == null ? M[c] : tint.map(v => v * .05)); specs.push({ P, N, idx: w.idx, dot: at }); delete by[c]; } };
      take(s.idx, T, r, s); if (dark > .3 && glass.lens) { const L = { ...s, ...whole(gl, glass.lens) }; take(L.idx, null, reader.read(L), L, 9); } // dark lenses only: clear ones cost light and show nothing
    } const DOT = 14; for (const f of specs) { f.uv = new Float32Array(f.P.length / 3 * 2); for (let i = 0; i < f.uv.length; i += 2) { f.uv[i] = 1 - (f.dot * DOT + DOT / 2) / (size * 2); f.uv[i + 1] = 1 - DOT / 2 / size; } }

    // ---- which bone each point follows: [chest, neck, head] ----
    const under = (J, W, o) => { let a = 0, b = 0; for (let k = 0; k < 4; k++) { const j = J[o + k], w = W[o + k] / 255; if (!w) continue; if (j === H.jointIndex.neck) b += w; else if (/head|eye|jaw/.test(H.meta.joints[j])) a += w; } return [a, b]; };
    const onFace = h => /beard|brows|lashes/.test(h.name), G = { pos: [], nor: [], uv: [], bone: [], blink: [], jaw: [], idx: [] }, put = (f, idx, at, bone) => { // the points of a part that its triangles still use
      const to = new Map(), n0 = G.pos.length / 3; let n = 0; for (const v of idx) { let k = to.get(v); if (k === undefined) { to.set(v, k = n++); for (let c = 0; c < 3; c++) { G.pos.push(f.P[v * 3 + c]); G.nor.push(f.N[v * 3 + c]); G.blink.push(f.D?.[0]?.[v * 3 + c] || 0); G.jaw.push(f.D?.[1]?.[v * 3 + c] || 0); } G.uv.push(at[0] + f.uv[v * 2] * at[2], at[1] + f.uv[v * 2 + 1] * at[3]); G.bone.push(...bone(v)); } G.idx.push(n0 + k); }
    };
    const less = (f, idx, tris, err, keepY) => { // fewer triangles; how the face moves and where the picture lies count too
      if (idx.length / 3 <= tris) return idx; const n = f.P.length / 3, A = new Float32Array(n * 11), lock = new Uint8Array(n); for (let i = 0; i < n; i++) { for (let c = 0; c < 3; c++) { A[i * 11 + c] = f.N[i * 3 + c] * .35; A[i * 11 + 3 + c] = (f.D?.[0]?.[i * 3 + c] || 0) * 30; A[i * 11 + 6 + c] = (f.D?.[1]?.[i * 3 + c] || 0) * 12; } A[i * 11 + 9] = f.uv[i * 2] * .4; A[i * 11 + 10] = f.uv[i * 2 + 1] * .4; if (keepY && f.P[i * 3 + 1] < keepY) lock[i] = 0; }
      return MS.simplifyWithAttributes(Uint32Array.from(idx), f.P, 3, A, 11, new Array(11).fill(1), lock, round(tris) * 3, err, [])[0];
    };
    const low = jn[1] - .055; // below this the game's own clothes cover everything
    const cut = (f, y) => { const o = []; for (let t = 0; t < f.idx.length; t += 3) if (max(f.P[f.idx[t] * 3 + 1], f.P[f.idx[t + 1] * 3 + 1], f.P[f.idx[t + 2] * 3 + 1]) > y) o.push(f.idx[t], f.idx[t + 1], f.idx[t + 2]); return Uint32Array.from(o); };
    const headBone = v => { const g = geoOf(head)(v), [a, b] = under(H.a.skinIdx, H.a.skinWgt, g * 4); return [a, b]; }, whole = () => [1, 0], hairBone = h => v => { const w = follows(h.X[v * 3 + 1], H); return [w, (1 - w) * .3]; };
    const skinIdx = cut(head, low), hairPart = h => ({ P: h.X, N: h.N, uv: h.U, D: h.D.length ? h.D : null }), lod = (skin, eye, mou, hairs) => {
      for (const k in G) G[k] = []; put(head, less(head, skinIdx, skin, .02), AT.skin, headBone); eyeF.forEach((f, i) => put(f, less(f, f.idx, kind[i] === 'ball' ? eye / 2 : max(24, eye / 8), .05), AT.eyes, whole)); if (mouth && mou) put(mouth, less(mouth, mouth.idx, mou, .05), AT.mouth, whole); for (const f of specs) put(f, less(f, f.idx, hairs === hair ? 2600 / specs.length : 260 / specs.length, .02), [0, 0, 1, 1], whole); const solid = G.idx.length / 3; let face = 0;
      for (const h of hairs.slice().sort((a, b) => onFace(b) - onFace(a))) { put(hairPart(h), h.idx, AT.hair, onFace(h) ? whole : hairBone(h)); if (onFace(h)) face = G.idx.length / 3; } return { solid, face: max(solid, face), tris: G.idx.length / 3, verts: G.pos.length / 3, pos: Float32Array.from(G.pos), nor: Float32Array.from(G.nor), uv: Float32Array.from(G.uv), bone: Float32Array.from(G.bone), blink: Float32Array.from(G.blink), jaw: Float32Array.from(G.jaw), idx: Uint32Array.from(G.idx) };
    };
    const lods = [lod(near[0], near[1], near[2], hair), lod(far, 120, 0, thin.filter(h => !/lashes/.test(h.name)))]; await rest(.86);

    // ---- one picture ----
    const W = size * 2, Hh = size, cv = new OffscreenCanvas(W, Hh), cx = cv.getContext('2d', { willReadFrequently: true }), place = async (b, a, src) => { if (!b) return; const im = b instanceof Blob ? await load(b) : b; cx.drawImage(im, a[0] * W, a[1] * Hh, a[2] * W, a[3] * Hh); };
    cx.imageSmoothingQuality = 'high'; await place(pSkin.color, AT.skin); let gloss = null; if (pSkin.orm) { const c = new OffscreenCanvas(size, size), x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(await load(pSkin.orm), 0, 0, size, size); gloss = x.getImageData(0, 0, size, size).data; } await place(pMouth?.color, AT.mouth); await place(pEyes?.color, AT.eyes);
    if (hair.length) { const px = sheet(hair); { // hair without holes in its colour: smaller copies of the picture would mix black in
      const c = new OffscreenCanvas(SHEET, SHEET); c.getContext('2d').putImageData(new ImageData(new Uint8ClampedArray(px.buffer), SHEET, SHEET), 0, 0); cx.drawImage(c, AT.hair[0] * W, 0, AT.hair[2] * W, AT.hair[3] * Hh); } }
    const all = cx.getImageData(0, 0, W, Hh), d = all.data; // the colour of see-through pixels gets lost when a canvas is drawn; it comes back from the strip's own column
    if (hair.length) { const x0 = AT.hair[0] * W | 0, h1 = AT.hair[3] * Hh | 0; for (let y = 0; y < h1; y++) for (let x = x0; x < W; x++) { const o = (y * W + x) * 4; if (d[o + 3] > 40) continue; let best = -1; for (let r = 1; r < 14 && best < 0; r++) { if (x - r >= x0 && d[o - r * 4 + 3] > 90) best = o - r * 4; else if (x + r < W && d[o + r * 4 + 3] > 90) best = o + r * 4; } if (best >= 0) for (let c = 0; c < 3; c++) d[o + c] = d[best + c]; } }
    if (gloss) for (let y = 0; y < Hh; y++) for (let x = 0; x < size; x++) { const o = (y * W + x) * 4, k = .45 + .55 * gloss[(y * size + x) * 4] / 255; for (let c = 0; c < 3; c++) d[o + c] *= c ? k : k ** .8; } // folds and gaps stay dark: the game has no such shading of its own
    const mean = (x0, y0, x1, y1, ok) => { const s = [0, 0, 0]; let n = 0; for (let y = y0 | 0; y < y1; y += 2) for (let x = x0 | 0; x < x1; x += 2) { const o = (y * W + x) * 4; if (!ok(d[o + 3])) continue; for (let c = 0; c < 3; c++) s[c] += lin(d[o + c] / 255); n++; } return s.map(v => v / (n || 1)); };
    dots.forEach((c, i) => { for (let y = Hh - DOT; y < Hh; y++) for (let x = W - (i + 1) * DOT; x < W - i * DOT; x++) { const o = (y * W + x) * 4; for (let q = 0; q < 3; q++) { const v = Math.max(0, Math.min(1, c[q])); d[o + q] = 255 * (v <= .0031308 ? v * 12.92 : 1.055 * v ** (1 / 2.4) - .055); } d[o + 3] = 255; } });
    // the tone of the skin: cheeks and neck, by where those points lie in the picture
    const tone = [0, 0, 0]; let tn = 0; for (let i = 0; i < head.P.length / 3; i++) { const x = abs(head.P[i * 3]), y = head.P[i * 3 + 1] - eyeY, z = head.P[i * 3 + 2]; if (!((y < -.03 && y > -.055 && x > .03 && x < .05 && z > jh[2] + .05) || (y < -.15 && y > -.18 && z > jn[2] + .02 && x < .04))) continue; const o = (min(Hh - 1, head.uv[i * 2 + 1] * Hh | 0) * W + min(size - 1, head.uv[i * 2] * size | 0)) * 4; for (let c = 0; c < 3; c++) tone[c] += lin(d[o + c] / 255); tn++; } for (let c = 0; c < 3; c++) tone[c] /= tn || 1;
    let hairC = hair.length ? mean(AT.hair[0] * W, 0, W, .4 * Hh, a => a > 128) : tone; if (!(hairC[0] + hairC[1] + hairC[2] > 1e-4)) hairC = mean(AT.hair[0] * W, 0, W, AT.hair[3] * Hh, a => a > 24); if (!(hairC[0] + hairC[1] + hairC[2] > 1e-4)) hairC = [.03, .022, .017]; await rest(.92);
    const out = new OffscreenCanvas(W, Hh), oc = out.getContext('2d'); oc.putImageData(all, 0, 0); // alpha goes into a picture of its own: a canvas forgets the colour where nothing shows
    const A = oc.createImageData(size, size), solidA = out; for (let y = 0; y < Hh; y++) for (let x = 0; x < W; x++) { const o = (y * W + x) * 4 + 3; if (x >= size && y < AT.hair[3] * Hh) { const q = (y * size + x - size) * 4; A.data[q] = A.data[q + 1] = A.data[q + 2] = d[o]; A.data[q + 3] = 255; } d[o] = 255; } oc.putImageData(all, 0, 0);
    const ac = new OffscreenCanvas(size, size); ac.getContext('2d').putImageData(A, 0, 0); // how much of a strip is hair
    const color = await solidA.convertToBlob({ type: 'image/webp', quality: .93 }), ah = Math.round(size * AT.hair[3]), ah2 = new OffscreenCanvas(size, ah); ah2.getContext('2d').drawImage(ac, 0, 0); const alpha = await ah2.convertToBlob({ type: 'image/webp', quality: .96 });
    let rough = null; if (gloss) { const rs = 512, rc = new OffscreenCanvas(rs, rs), rx = rc.getContext('2d'), ri = rx.createImageData(rs, rs), step = size / rs; for (let y = 0; y < rs; y++) for (let x = 0; x < rs; x++) { const v = gloss[((y * step | 0) * size + (x * step | 0)) * 4 + 1], o = (y * rs + x) * 4; ri.data[o] = ri.data[o + 1] = ri.data[o + 2] = v; ri.data[o + 3] = 255; } rx.putImageData(ri, 0, 0); rough = await rc.convertToBlob({ type: 'image/webp', quality: .90 }); } await rest(1);
    let top = -9, chin = 9, wide = 0, front = -9, back = 9; for (let i = 0; i < head.P.length / 3; i++) { const y = head.P[i * 3 + 1], z = head.P[i * 3 + 2], x = head.P[i * 3]; top = max(top, y); if (y > jh[1] + .03) { wide = max(wide, abs(x)); front = max(front, z); back = min(back, z); } if (abs(x) < .01 && z > jh[2] + .07 && y > jh[1] - .06) chin = min(chin, y); }
    return { v: 1, lods, color, alpha, norm: pSkin.normal || null, rough, tone, hair: hairC, bald: !hair.some(h => h.name === 'scalp' || h.name === 'sides'), at: { eye: eyeY, eyeZ: (H.eyes[0][2] + H.eyes[1][2]) / 2, head: jh, neck: jn, top, chin, wide, front, back, low } };
  } finally {
    budget.k = budget.wide = 1; H.expr.set(keep.expr); H.pose.set(keep.pose); H.root = keep.root; H.fingers.set(keep.fingers); engine.photo = false; if (dress) { dress.still = false; dress.cover(); } if (rings) rings.jolt = true;
    if (!gl.isContextLost()) { reader.dispose(); baker.dispose(); H.update(); eyes?.update?.(engine, 0); H.update(); gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.enable(gl.DEPTH_TEST); gl.depthMask(true); } engine.reset = true; engine.prevVP = null;
  }
}
/** A mesh kept as {vao, count} with 16-bit triangles, as surfaces() would give it (from Photohuman's src/export/model.js). */
function whole(gl, m) { gl.bindVertexArray(m.vao); const raw = new Uint16Array(m.count); gl.getBufferSubData(gl.ELEMENT_ARRAY_BUFFER, 0, raw); gl.bindVertexArray(null); const idx = Uint32Array.from(raw); let lo = Infinity, hi = 0; for (const i of idx) { lo = Math.min(lo, i); hi = Math.max(hi, i); } return { vao: m.vao, idx, lo, hi: hi + 1, copies: 1 }; }
