// (v1.5.5) Paint for the aircraft and the boats: every colour the car resprays have (carCustom.js CUSTOM_PAINTS and
// the metals), on the helicopter, the two planes, the Leonida, the yacht and the speedboat.
//
// The Meshy models are one texture each, its body colour baked in among the glass, the tyres, the decals and the
// trim. The paint goes on in the shader: a texel is body if its colour's close to the model's own body colour
// (BODY below, sampled from each texture: its hue, and a brightness not too far off it); those texels take the paint,
// kept as light or dark as they were against the body colour (so the panel lines, the shading and the dirt stay),
// and everything else is left as it was. The speedboat (modelled in Blender, tools/boats/boats_blender.py) has named
// materials: its gelcoat takes the paint. One uniform per painted craft: a new colour costs nothing.
import * as THREE from 'three/webgpu';
import { uniform, vec3, vec4, float, dot, mix, smoothstep, materialColor, materialMetalness, materialRoughness, length, texture } from 'three/tsl';
import { CUSTOM_PAINTS, METAL_PAINTS } from './carCustom.js';

// (v1.7.4) the candies: a deep tint over a metal flake, glossy (metal and rough: the finish the body texels take)
export const CANDY_PAINTS = [
  { name: 'Candy Green Metallic', hex: 0x14b04a, metal: 0.82, rough: 0.13 }, { name: 'Candy Lime Metallic', hex: 0x5fd21e, metal: 0.8, rough: 0.14 },
  { name: 'Candy Apple Metallic', hex: 0xb40c22, metal: 0.82, rough: 0.13 }, { name: 'Candy Blue Metallic', hex: 0x1848d0, metal: 0.82, rough: 0.13 },
  { name: 'Candy Purple Metallic', hex: 0x7a28c8, metal: 0.8, rough: 0.14 }, { name: 'Candy Tangerine Metallic', hex: 0xf06010, metal: 0.8, rough: 0.14 },
].map(p => ({ ...p, cat: 'Candy Metallics' }));
export const CRAFT_PAINTS = [...CANDY_PAINTS, ...CUSTOM_PAINTS, ...METAL_PAINTS.map(p => ({ ...p, cat: 'Metals' }))];
export const CANDY_GREEN = 0x14b04a;
// each Meshy model's body colour (sRGB), how close in hue a texel must be (the colour's share of each channel), and
// the brightness either side of it that still counts as body
export const BODY = {
  heli: { ref: [0.99, 0.84, 0.03], tol: 0.13, lo: 0.2, hi: 1.8 },
  jet: { ref: [0.18, 0.22, 0.31], tol: 0.05, lo: 0.45, hi: 1.9 },
  lightplane: { ref: [1, 1, 0.99], tol: 0.035, lo: 0.5, hi: 1.3 },
  leonida: { ref: [0.06, 0.11, 0.14], tol: 0.08, lo: 0.35, hi: 2.6 },
  yacht: { ref: [0.94, 0.94, 0.94], tol: 0.035, lo: 0.45, hi: 1.3 },
};
// the materials of the speedboat's that are its paint
const NAMED = { speedboat: ['gelcoat'] };
export const PAINT_PRICE = { lightplane: 4500, heli: 6500, jet: 9500, speedboat: 1800, leonida: 2200, yacht: 12000, jetski: 900 };

const lin = c => c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
const LUM = vec3(0.2126, 0.7152, 0.0722);

// the body test and the recolour, on the material's own colour (its colour times its map). (v1.7.2) A craft wearing a
// livery over its model's own colours (LIVERY below) is tested on the colours it came with (cls, its original map),
// and shows the livery where it isn't painted
function painted(B, col, on, cls) {
  const r = B.ref.map(lin), lr = r[0] * 0.2126 + r[1] * 0.7152 + r[2] * 0.0722, s = r[0] + r[1] + r[2] + 1e-3;
  const base = materialColor, c = base.rgb, k = cls ? texture(cls).setUpdateMatrix(true).rgb : c;
  const l = dot(k, LUM), q = l.div(Math.max(lr, 1e-4));
  const cn = k.div(k.r.add(k.g).add(k.b).add(1e-3)), d = length(cn.sub(vec3(r[0] / s, r[1] / s, r[2] / s)));
  const w = float(1).sub(smoothstep(B.tol, B.tol * 1.8, d)).mul(smoothstep(B.lo * 0.8, B.lo, q)).mul(float(1).sub(smoothstep(B.hi, B.hi * 1.15, q))).mul(on);
  return { color: vec4(mix(c, col.mul(q.min(1.3)), w), base.a), w };
}
// (v1.7.2) A livery repainted over a Meshy model's own texture (the jet: navy with orange bolts and eagles, now a stealth
// fighter's two-tone grey: tools/vehicles/jet_livery.py), put on the loaded model's materials before it's used: the
// map's pixels swapped (its UV transform and settings kept), the original kept as the respray's body test (classMap)
const LIVERY = { jet: { url: 'props/aircraft/jet_livery.jpg', roughness: 0.62, metalness: 0.18 } };
const liveryImg = {};
export function withLivery(kind, root) {
  const L = LIVERY[kind]; if (!L) return Promise.resolve(root);
  const img = liveryImg[kind] ||= new Promise(res => new THREE.ImageLoader().load(L.url, res, undefined, () => res(null)));
  return img.then(im => {
    if (!im) return root;
    root.traverse(o => {
      if (!o.isMesh) return;
      for (const m of [].concat(o.material)) {
        if (!m?.map || m.userData.classMap) continue;
        const t = m.map.clone(); t.source = new THREE.Source(im); t.needsUpdate = true;
        m.userData.classMap = m.map; m.map = t;
        // (a stealth fighter's coating: matt, with a faint metallic sheen in the light, not the model's own gloss)
        if (m.roughnessMap) { m.roughnessMap = null; m.metalnessMap = null; }
        m.roughness = L.roughness; m.metalness = L.metalness; m.needsUpdate = true;
      }
    });
    return root;
  });
}
// a node material in place of a loaded one, its maps and settings carried over
export function nodeCopy(m) {
  const n = new THREE.MeshStandardNodeMaterial();
  for (const k of ['name', 'map', 'normalMap', 'normalScale', 'roughnessMap', 'metalnessMap', 'roughness', 'metalness', 'aoMap', 'aoMapIntensity',
    'emissive', 'emissiveMap', 'emissiveIntensity', 'transparent', 'opacity', 'alphaTest', 'side', 'vertexColors', 'depthWrite', 'envMapIntensity']) {
    const v = m[k]; if (v === undefined) continue;
    if (v && typeof v.clone === 'function' && !v.isTexture) n[k] = v.clone(); else n[k] = v;
  }
  n.color.copy(m.color || new THREE.Color(1, 1, 1));
  return n;
}

// make a model (cloned for this one craft) paintable: { set(hex or null) } (null: as it came from the yard)
export function paintable(root, kind) {
  const col = uniform(new THREE.Color(1, 1, 1)), on = uniform(0), B = BODY[kind], names = NAMED[kind];
  // (v1.7.4) the paint's finish on the body: how far toward its metal and gloss (0 for a plain colour: the model's own)
  const fin = uniform(0), metal = uniform(0.5), rough = uniform(0.4);
  const named = [], done = new Map();
  root.traverse(o => {
    if (!o.isMesh || !o.material) return;
    const swap = m => {
      if (done.has(m)) return done.get(m);
      let out = m;
      if (B && m.map) {
        out = nodeCopy(m); const P = painted(B, col, on, m.userData.classMap), k = P.w.mul(fin);
        out.colorNode = P.color;
        out.metalnessNode = mix(materialMetalness, metal, k); out.roughnessNode = mix(materialRoughness, rough, k);
      }
      else if (names?.includes(m.name)) { out = m.clone(); named.push({ m: out, c0: m.color.clone() }); }
      done.set(m, out); return out;
    };
    o.material = Array.isArray(o.material) ? o.material.map(swap) : swap(o.material);
  });
  const _c = new THREE.Color();
  return {
    kind, hex: null,
    set(hex) {
      this.hex = hex ?? null;
      if (hex == null) { on.value = 0; fin.value = 0; for (const n of named) n.m.color.copy(n.c0); return; }
      const F = CRAFT_PAINTS.find(p => p.hex === hex && p.metal != null);
      fin.value = F ? 1 : 0; if (F) { metal.value = F.metal; rough.value = F.rough; }
      _c.setHex(hex);   // (Color.setHex takes sRGB and stores it linear: the shader's working space)
      col.value.copy(_c); on.value = 1;
      for (const n of named) n.m.color.copy(_c);
    },
  };
}
export const paintName = hex => hex == null ? 'Factory finish' : CRAFT_PAINTS.find(p => p.hex === hex)?.name || '#' + hex.toString(16).padStart(6, '0');

// the paint picker: a panel of swatches in their families (the respray shop's), Factory first; pick(hex|null)
export function paintPanel(title, cur, price, pick, close) {
  const el = document.createElement('div');
  el.className = 'craftPaint'; el.dataset.pad = 'menu'; el.setAttribute('role', 'dialog'); el.setAttribute('aria-label', title);
  const cats = [...new Set(CRAFT_PAINTS.map(p => p.cat))];
  const sw = p => `<button class="cpSw${p.hex === cur ? ' on' : ''}" data-hex="${p.hex}" title="${p.name}" aria-label="${p.name}" style="background:#${p.hex.toString(16).padStart(6, '0')}"></button>`;
  el.innerHTML = `<div class="cpHead"><b>${title}</b><span>${price ? `£${price.toLocaleString('en-GB')} a respray` : 'Included with your purchase: pick any'}</span><button data-close>Close</button></div>
    <div class="cpBody"><button class="cpFactory${cur == null ? ' on' : ''}" data-hex="">Factory finish</button>
    ${cats.map(c => `<h4>${c}</h4><div class="cpRow">${CRAFT_PAINTS.filter(p => p.cat === c).map(sw).join('')}</div>`).join('')}</div>
    <div class="cpFoot">${paintName(cur)}</div>`;
  el.addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b) return; e.stopPropagation();
    if (b.dataset.close != null) { close(); return; }
    if (b.dataset.hex == null) return;
    const hex = b.dataset.hex === '' ? null : +b.dataset.hex;
    if (pick(hex) === false) return;
    el.querySelectorAll('.on').forEach(x => x.classList.remove('on')); b.classList.add('on');
    el.querySelector('.cpFoot').textContent = paintName(hex);
  });
  for (const t of ['pointerdown', 'pointermove', 'touchstart', 'touchmove', 'wheel']) el.addEventListener(t, e => e.stopPropagation(), { passive: true });
  (document.getElementById('hud') || document.body).append(el);
  return el;
}

// the colours you've chosen (saved on the brother: items.craftPaint), and every painted model to keep in step
export const CRAFT_NAMES = { lightplane: 'Skylark 172', heli: 'Kingfisher H-5', jet: 'Kestrel F-9', speedboat: 'Sports boat', leonida: 'Leonida Nexus', yacht: 'Azure Odyssey', jetski: 'Jet ski' };
export class CraftPaint {
  constructor(G) { this.G = G; this.handles = []; this.panel = null; }
  colour(kind, b = this.G.brothers?.me) {
    // (v1.7.4) your helicopter (the one on Sonning House's helipad) comes in candy green metallic: once, over whatever
    // it had; a respray after that sticks
    if (kind === 'heli' && b?.items && !b.items.heliCandy) { b.items.heliCandy = 1; (b.items.craftPaint ??= {}).heli = CANDY_GREEN; }
    return b?.items?.craftPaint?.[kind] ?? null;
  }
  // a model's been made for one of them: paint it the colour that one is
  add(root, kind) { const h = paintable(root, kind); h.set(this.colour(kind)); this.handles.push(h); return h; }
  apply(kind) { const c = this.colour(kind); for (const h of this.handles) if (h.kind === kind) h.set(c); }
  // which can be painted: the aircraft you own, and the boats (anyone's to take out)
  list() {
    const F = this.G.flight, out = [];
    for (const t of ['lightplane', 'heli', 'jet']) if (F?.owned?.(t)) out.push(t);
    out.push('speedboat', 'leonida', 'yacht');
    return out;
  }
  // (v1.6.8) new: just bought (flight.js), its colour chosen free (as many tries as you like before you close it)
  open(kind, { new: fresh = false } = {}) {
    this.close();
    const G = this.G, me = G.brothers.me, price = fresh ? 0 : PAINT_PRICE[kind] || 2000;
    this.panel = paintPanel(`${fresh ? 'Choose your colour' : 'Respray'} · ${CRAFT_NAMES[kind]}`, this.colour(kind), price, hex => {
      if (hex === this.colour(kind)) return;
      if (price && !G.flight?.pay?.(price)) { G.hud?.toast?.('Not enough money'); return false; }
      me.items ??= {}; (me.items.craftPaint ??= {})[kind] = hex;
      this.apply(kind); G.haptics?.select?.(); G.save?.now?.();
      G.hud?.toast?.(`${CRAFT_NAMES[kind]}: ${paintName(hex)}`, 2);
    }, () => this.close());
  }
  close() { this.panel?.remove(); this.panel = null; }
}
