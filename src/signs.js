// Shop, pub and takeaway signs. One shared atlas, one material, one mesh per tile (tiles.js addSigns): every
// board's lettering is painted into a slot here, and the kind of sign rides in the UVs (floor(u) = how it glows),
// so a lightbox, a neon, a signwritten board and cut-out raised letters all draw in the same call.
// Lettering uses the device's own fonts through CSS generic families (no font files are shipped: docs/SOURCES.md);
// condensed, rounded, outlined, extruded and neon looks are drawn procedurally on top so they read the same anywhere.
import * as THREE from 'three/webgpu';
import { texture, uv, float, step, mix, floor, uniform, positionWorld, cameraPosition, length, smoothstep, screenCoordinate, interleavedGradientNoise } from 'three/tsl';
import { U } from './env.js';
import { fasciaBrand, brandStyle, dress } from './brands.js';

export const signFar = uniform(1e5);

// 336 x 42 slots, 6 x 97 = 582 of them (Reading's centre needs ~400); painted at 256 x 32 and scaled.
// Slot 0 holds flat colours (bracket iron, lightbox rims); projecting-sign emblems pack 8 to a slot (42 x 42 each).
const W = 2048, H = 4096, SW = 336, SH = 42, COLS = Math.floor(W / SW), ROWS = Math.floor(H / SH), K = SW / 256;
const FALLBACK = { bg: '#16324F', fg: '#F4F0E6', weight: 700, track: '0px', serif: false, italic: false, upper: false, bar: null, barColor: '#ffffff', mark: null, font: 'sans', sign: 'board', tag: '' };
// how each kind of sign glows: floor(u) of its UVs (the texture repeats, so u + n samples the same texel)
export const GLOW = { board: 0, raised: 1, glass: 1, lightbox: 2, neon: 3 };
const BLADE_BASE = 1 << 20;
// a partial update carries this many rows of slots (2048 x 336, under 3 MB) and is copied into the atlas on the GPU
const BAND = 8;
// flat-colour texels in slot 0: iron, rim white, dark, brass
const SOLID = { iron: 4, rim: 12, dark: 20, brass: 28 };

const FAMILY = {
  sans: 'Helvetica, Arial, Roboto, "Liberation Sans", sans-serif',
  serif: 'Georgia, "Times New Roman", "Noto Serif", "Liberation Serif", serif',
  slab: '"Roboto Slab", Rockwell, "Courier New", "Courier Prime", serif',
  script: '"Brush Script MT", "Segoe Script", "Dancing Script", cursive',
  cond: '"Arial Narrow", "Roboto Condensed", "Liberation Sans Narrow", sans-serif-condensed, sans-serif',
  round: '"Arial Rounded MT Bold", "Varela Round", Nunito, Verdana, sans-serif',
  black: '"Arial Black", Impact, Roboto, "Liberation Sans", sans-serif',
  mono: '"Courier New", "Roboto Mono", "Liberation Mono", monospace',
};
const SQUEEZE = { cond: 0.8, black: 0.92 };

function hex(c) { const n = parseInt(String(c).slice(1), 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255]; }
function shade(c, f) { const [r, g, b] = hex(c); const ch = v => Math.max(0, Math.min(255, Math.round(v * f))); return `rgb(${ch(r)}, ${ch(g)}, ${ch(b)})`; }
function tint(c, t, to = 255) { const [r, g, b] = hex(c); const ch = v => Math.round(v + (to - v) * t); return `rgb(${ch(r)}, ${ch(g)}, ${ch(b)})`; }
function lum(c) { const [r, g, b] = hex(c); return (0.299 * r + 0.587 * g + 0.114 * b) / 255; }
function hash(s) { let h = 2166136261; for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619); return h >>> 0; }
function fontOf(b, size) {
  const style = b.italic ? 'italic' : 'normal';
  return `${style} ${b.weight || 700} ${size}px ${FAMILY[b.font] || (b.serif ? FAMILY.serif : FAMILY.sans)}`;
}

// Campaigns share three reserved atlas slots. Each shop needs only one extra quad.
const displays = [
  [/barber|salon|hair|nail|beauty/i,'shears','WALK INS','WELCOME','#123850','#ff8664'],
  [/coffee|caf[eé]|espresso|brunch/i,'cup','HOUSE','BLEND','#612c22','#ffc975'],
  [/florist|flower|garden/i,'flower','FRESH','BLOOMS','#153e32','#ff92ad'],
  [/baker|loaf|deli|sandwich/i,'loaf','BAKED','TODAY','#a63d21','#ffda88'],
  [/pizza|pizzeria/i,'slice','PIZZA','TO GO','#ae212d','#ffe864'],
  [/record|vinyl|music/i,'vinyl','NEW','RELEASES','#34184f','#fd7da4'],
  [/book(?!maker)|stationery/i,'book','JUST','IN','#254a8a','#ffb254'],
  [/optician|eyewear/i,'frames','NEW','FRAMES','#0d3643','#68ded7'],
  [/pet|groom/i,'paw','PET','TREATS','#50428c','#f8b15f'],
  [/pharm|chemist/i,'cross','ASK','INSIDE','#0e614e','#95e8c9'],
  [/phone|mobile|tech|repair/i,'phone','REPAIR','DESK','#162557','#54ecfc'],
  [/cycle|bike/i,'cycle','BIKE','SERVICE','#16322c','#d1fc61'],
  [/pub|tavern|inn/i,'pint','CASK','ALES','#361d22','#f4be63'],
  [/fish|chippy/i,'fish','FISH','& CHIPS','#114582','#67dcec'],
  [/grill|chicken|kebab|burger|spice|wok|noodle/i,'flame','HOT','FOOD','#771d1d','#ffad37'],
  [/grocer|market|food|stores|mart|convenience/i,'basket','FRESH','PICKS','#21573d','#ffce55'],
  [/hardware|letting|estate|property/i,'key','ENQUIRE','INSIDE','#192c47','#f6b342'],
  [/laundry|launderette|cleaners/i,'drop','WASH','& FOLD','#134880','#7ce7ff'],
  [/tattoo|ink/i,'star','NEW','FLASH','#262029','#e59191'],
  [/wine|off licence/i,'leaf','WINE','CLUB','#501836','#f3ba89'],
  [/sport|shoe|clothing|fashion/i,'star','NEW','SEASON','#232338','#ff7036'],
  [/news|paper/i,'book','DAILY','PAPERS','#923833','#f9c86e'],
  [/charity|hospice/i,'smile','DONATE','HERE','#4e3584','#e29df1'],
  [/restaurant|takeaway|diner/i,'fork','ORDER','HERE','#15364a','#ff9351']
];
function campaign(b) {
  if(b.pub)return 12;
  const match=displays.findIndex(d=>d[0].test(b.label));
  return match>=0?match:b.eat==='cafe'?1:b.eat?23:-1;
}
function poster(p,i,x,y){
  const [,icon,top,bottom,bg,accent]=displays[i];
  p.save();p.translate(x,y);
  p.fillStyle=bg;p.fillRect(0,0,SH,SH);
  p.fillStyle=accent;
  p.beginPath();p.arc(21,12,10,0,Math.PI*2);p.fill();
  mark(p,icon,21,12,7,bg,false);
  p.fillRect(3,12,5,1);p.fillRect(34,12,5,1);
  p.textAlign='center';p.textBaseline='middle';p.font='900 8px sans-serif';
  p.fillStyle='#fff9e9';p.fillText(top,21,27,36);
  p.fillStyle=accent;p.fillText(bottom,21,35,36);
  p.restore();
}
export class SignAtlas {
  constructor() {
    this.canvas = document.createElement('canvas'); this.canvas.width = W; this.canvas.height = H;
    this.ctx = this.canvas.getContext('2d');
    this.free_ = Array.from({ length: COLS * ROWS - 1 }, (_, i) => i + 1);   // (slot 0: the flat colours)
    this.tex = new THREE.CanvasTexture(this.canvas);
    this.tex.colorSpace = THREE.SRGBColorSpace; this.tex.anisotropy = 8;
    this.tex.wrapS = THREE.RepeatWrapping;
    const m = new THREE.MeshStandardNodeMaterial({ roughness: 0.38, metalness: 0 });
    const t = texture(this.tex, uv()), c = t.rgb, g = floor(uv().x);
    m.colorNode = c;
    // painted board 0.45 at night (the street lights), raised letters 0.7 (halo-lit), lightbox 1.6, neon 2.6 and
    // a little by day too
    const night = float(.52).add(step(.5,g).mul(.38)).add(step(1.5,g).mul(.52)).add(step(2.5,g).mul(.76));
    const day = float(.065).add(step(1.5, g).mul(.12)).add(step(2.5, g).mul(0.38));
    m.emissiveNode = c.mul(mix(day, night, U.night));
    const signDist = length(positionWorld.xz.sub(cameraPosition.xz));
    const signFade = float(1).sub(smoothstep(signFar.sub(35), signFar, signDist));
    const signDith = step(interleavedGradientNoise(screenCoordinate.xy), signFade);
    m.opacityNode = t.a.mul(signDith); m.alphaTest = 0.4; m.side = THREE.DoubleSide;   // raised letters, gilding on the glass and emblems are cut out
    this.material = m;
    this.dirty = true; this.rows = new Set();
    // (the whole atlas goes up once; after that only the rows painted since the last flush: flush())
    this.tex.onUpdate = () => { this.onGpu = true; this.fullPending = false; };
    this.byText = new Map(); this.slotText = new Map(); this.refs = new Map();
    this.blades = new Map(); this.bladeOf = new Map(); this.bladeFree = [];
    const p = this.ctx;
    this.posters=[];
    for(let row=0;row<Math.ceil(displays.length/8);row++){
      const slot=this.free_.pop(), y=Math.floor(slot/COLS)*SH;
      for(let j=0;j<8 && row*8+j<displays.length;j++){
        const x=(slot%COLS)*SW+j*SH;
        poster(p,row*8+j,x,y);
        this.posters.push([(x+.5)/W,1-(y+SH-.5)/H,(x+SH-.5)/W,1-(y+.5)/H]);
      }
    }
    for (const [k, col] of [['iron', '#141416'], ['rim', '#F4F2EC'], ['dark', '#2A2B2E'], ['brass', '#B08D3C']]) { p.fillStyle = col; p.fillRect(SOLID[k] - 4, 0, 8, SH); }
  }
  solid(k) { const u = SOLID[k] / W, v = 1 - (SH / 2) / H; return [u, v, u, v]; }
  free_count() { return this.free_.length; }
  // boards with the same name share one painted slot (counted, so it's freed when the last goes)
  alloc(text) {
    if (!text) return null;
    const hit = this.byText.get(text);
    if (hit) { this.refs.set(hit.slot, this.refs.get(hit.slot) + 1); return hit; }
    const slot = this.free_.shift(); if (slot == null) { this.misses = (this.misses || 0) + 1; return null; }
    const [label, bid] = text.split('\u0000');   // (a fascia's name comes with its brand's id)
    const b = dress((bid ? brandStyle(+bid, label) : null) || fasciaBrand(label, true) || { ...FALLBACK, label });
    const ad=campaign(b);
    if(ad>=0 && !b.mark && !b.pub){
      b.mark=displays[ad][1];
      if(b.id>=128 && hash(label)%3!==0)b.blade=true;
    }
    const cx = (slot % COLS) * SW, cy = Math.floor(slot / COLS) * SH, p = this.ctx;
    p.save(); p.beginPath(); p.rect(cx, cy, SW, SH); p.clip(); p.clearRect(cx, cy, SW, SH);
    p.translate(cx, cy); p.scale(K, K); paintSign(p, 256, 32, b.label || label, b); p.restore();
    this.dirty = true; this.rows.add(Math.floor(slot / COLS));
    const sign = GLOW[b.sign] != null ? b.sign : 'board';
    const r = { slot, poster:this.posters[ad], uv: [cx / W, 1 - (cy + SH) / H, (cx + SW) / W, 1 - cy / H], sign, glow: GLOW[sign], canopy: !!b.canopy, pub: !!b.pub, blade: null, seed: hash(label) };
    // a projecting sign's emblem, where the shop has one and the atlas has room to spare
    if (b.blade && !b.canopy && this.free_.length > 60) r.blade = this.allocBlade(label, b);
    this.byText.set(text, r); this.slotText.set(slot, text); this.refs.set(slot, 1);
    return r;
  }
  allocBlade(label, b) {
    let sub = this.bladeFree.shift();
    if (sub == null) {
      const slot = this.free_.shift(); if (slot == null) return null;
      for (let k = 0; k < 8; k++) this.bladeFree.push(slot * 8 + k);
      this.blades.set(slot, 0); sub = this.bladeFree.shift();
    }
    const slot = sub >> 3, k = sub & 7, cx = (slot % COLS) * SW + k * SH, cy = Math.floor(slot / COLS) * SH, p = this.ctx;
    this.blades.set(slot, this.blades.get(slot) + 1);
    p.save(); p.beginPath(); p.rect(cx, cy, SH, SH); p.clip(); p.clearRect(cx, cy, SH, SH);
    p.translate(cx, cy); p.scale(K, K); paintEmblem(p, 32, label, b); p.restore();
    this.dirty = true; this.rows.add(Math.floor(slot / COLS));
    return { id: BLADE_BASE + sub, uv: [(cx + 0.5) / W, 1 - (cy + SH - 0.5) / H, (cx + SH - 0.5) / W, 1 - (cy + 0.5) / H] };
  }
  free(slot) {
    if (slot >= BLADE_BASE) {
      const sub = slot - BLADE_BASE, s = sub >> 3; this.bladeFree.push(sub);
      const n = (this.blades.get(s) || 1) - 1; this.blades.set(s, n);
      if (n <= 0) { this.blades.delete(s); this.bladeFree = this.bladeFree.filter(q => (q >> 3) !== s); this.free_.push(s); }
      return;
    }
    const n = (this.refs.get(slot) || 1) - 1;
    if (n > 0) { this.refs.set(slot, n); return; }
    this.refs.delete(slot); const t = this.slotText.get(slot); this.slotText.delete(slot);
    if (t != null) { const r = this.byText.get(t); this.byText.delete(t); if (r?.blade) this.free(r.blade.id); }
    this.free_.push(slot);
  }
  // New boards reach the GPU. The first time that's the whole atlas (2048 x 4096, 32 MB); after that it's only the
  // bands of rows painted since (each copied into the atlas on the GPU, the mipmaps rebuilt once), where sending the
  // whole canvas again for every tile that streamed in held a phone's main thread for tens of milliseconds at a time.
  // (What's painted inside a quarter of a second goes up together: a tile's boards arrive over a few frames.)
  flush(R) {
    if (!this.dirty) return;
    const now = performance.now();
    if (this.onGpu && now - (this.flushT || 0) < 250) return;
    this.dirty = false; this.flushT = now;
    const rows = [...this.rows].sort((a, b) => a - b); this.rows.clear();
    if (this.fullPending) return;   // (the whole canvas is still to go up: it takes these rows with it)
    const bands = [];
    for (const r of rows) if (!bands.length || r >= bands.at(-1) + BAND) bands.push(Math.min(r, ROWS - BAND));
    if (!this.onGpu || !R?.copyTextureToTexture || !bands.length || bands.length > 6) { this.full(); return; }
    try {
      if (!this.band) {
        this.band = document.createElement('canvas'); this.band.width = W; this.band.height = BAND * SH;
        this.bandTex = new THREE.CanvasTexture(this.band); this.bandTex.colorSpace = THREE.SRGBColorSpace;
        this.bandTex.generateMipmaps = false; this.bandTex.minFilter = this.bandTex.magFilter = THREE.LinearFilter;
        this._at = new THREE.Vector2();
      }
      const bc = this.band.getContext('2d'), hB = BAND * SH, mips = this.tex.generateMipmaps;
      bands.forEach((r, k) => {
        const y0 = r * SH;
        bc.clearRect(0, 0, W, hB); bc.drawImage(this.canvas, 0, y0, W, hB, 0, 0, W, hB);
        this.bandTex.needsUpdate = true;
        // (the atlas is stored bottom row first, as the canvas is flipped going up: the band's foot lands at H - y1)
        this.tex.generateMipmaps = mips && k === bands.length - 1;
        try { R.copyTextureToTexture(this.bandTex, this.tex, null, this._at.set(0, H - (y0 + hB))); } finally { this.tex.generateMipmaps = mips; }
      });
    } catch (e) { console.warn('sign atlas: partial update', e); this.full(); }
  }
  full() { this.fullPending = true; this.tex.needsUpdate = true; }
}

// ---------------------------------------------------------------- painting
function fit(p, b, text, maxW, size, min = 8) {
  const sq = SQUEEZE[b.font] || 1;
  p.font = fontOf(b, size); p.letterSpacing = b.track || '0px';
  while (p.measureText(text).width * sq > maxW && size > min) { size -= 0.5; p.font = fontOf(b, size); }
  return { size, sq, w: Math.min(maxW, p.measureText(text).width * sq) };
}
// one line of lettering, centred on (cx, cy): fill, with an optional outline, drop shadow, extrusion and neon glow
function letters(p, text, cx, cy, b, o) {
  const sq = SQUEEZE[b.font] || 1;
  p.save(); p.translate(cx, cy); p.scale(sq, 1);
  p.textAlign = 'center'; p.textBaseline = 'middle'; p.lineJoin = 'round';
  if (o.extrude) for (let i = o.extrude; i >= 1; i--) { p.fillStyle = o.side; p.fillText(text, i * 0.7 / sq, i * 0.8); }
  if (o.shadow) { p.fillStyle = o.shadow; p.fillText(text, 1.1 / sq, 1.3); }
  if (o.glow) {
    p.shadowColor = o.glow; p.shadowBlur = 7; p.strokeStyle = o.glow; p.lineWidth = 2.4; p.strokeText(text, 0, 0);
    p.shadowBlur = 3; p.strokeText(text, 0, 0); p.shadowBlur = 0;
    p.strokeStyle = tint(o.glow.startsWith('#') ? o.glow : '#ffffff', 0.65); p.lineWidth = 1; p.strokeText(text, 0, 0);
    p.restore(); return;
  }
  if (o.outline) { p.strokeStyle = o.outline; p.lineWidth = o.outlineW || 2; p.strokeText(text, 0, 0); }
  if (o.round) { p.strokeStyle = o.fill; p.lineWidth = 1.4; p.strokeText(text, 0, 0); }   // softened corners
  p.fillStyle = o.fill; p.fillText(text, 0, 0);
  p.restore();
}
function gilt(p, y0, y1) {
  const g = p.createLinearGradient(0, y0, 0, y1);
  g.addColorStop(0, '#FFF1B8'); g.addColorStop(0.45, '#E3B654'); g.addColorStop(0.55, '#B8862E'); g.addColorStop(1, '#F2D27A');
  return g;
}
function rrect(p, x, y, w, h, r) { p.beginPath(); p.moveTo(x + r, y); p.arcTo(x + w, y, x + w, y + h, r); p.arcTo(x + w, y + h, x, y + h, r); p.arcTo(x, y + h, x, y, r); p.arcTo(x, y, x + w, y, r); p.closePath(); }

function paintSign(p, w, h, text, b) {
  const kind = GLOW[b.sign] != null ? b.sign : 'board';
  const label = b.upper ? String(text).toUpperCase() : String(text);
  const v = hash(label + b.id) % 4, tag = b.tag || '';
  const light = lum(b.fg) > 0.55;
  let left = 6, right = 6;
  const markSize = 23;
  // the board itself
  if (kind === 'board' || kind === 'lightbox' || kind === 'neon') {
    if (kind === 'neon') {
      p.fillStyle = shade(b.bg, 0.22); p.fillRect(0, 0, w, h);
      p.fillStyle = 'rgba(255,255,255,0.04)'; for (let x = 0; x < w; x += 8) p.fillRect(x, 0, 1, h);   // the dark backboard's planks
      p.shadowColor = b.fg; p.shadowBlur = 5; p.strokeStyle = b.fg; p.lineWidth = 1.2;
      rrect(p, 2.5, 2.5, w - 5, h - 5, v & 1 ? 6 : 2); p.stroke(); p.shadowBlur = 0;
    } else {
      p.fillStyle = b.bg; p.fillRect(0, 0, w, h);
      if (kind === 'lightbox') {
        // backlit: brighter in the middle, a pale rim round the face
        const g = p.createRadialGradient(w / 2, h / 2, 2, w / 2, h / 2, w * 0.55);
        g.addColorStop(0, 'rgba(255,255,255,0.22)'); g.addColorStop(1, 'rgba(0,0,0,0.08)');
        p.fillStyle = g; p.fillRect(0, 0, w, h);
        p.strokeStyle = tint(b.bg, 0.35); p.lineWidth = 1.5; p.strokeRect(1.5, 1.5, w - 3, h - 3);
      } else {
        // a painted timber board: a moulding, a signwriter's line, or a raised panel
        const gloss = p.createLinearGradient(0, 0, 0, h);
        gloss.addColorStop(0, 'rgba(255,255,255,0.16)'); gloss.addColorStop(0.5, 'rgba(255,255,255,0)'); gloss.addColorStop(1, 'rgba(0,0,0,0.22)');
        p.fillStyle = gloss; p.fillRect(0, 0, w, h);
        // (visual/aerial-buildings-kestrel: the folded metal return's shadow along the bottom, a highlight along the top)
        p.fillStyle = 'rgba(0,0,0,0.38)'; p.fillRect(0, h - 2, w, 2); p.fillStyle = 'rgba(255,255,255,0.32)'; p.fillRect(1, 1, w - 2, 1);
        if (v === 0 || b.pub) {
          p.strokeStyle = shade(b.bg, 0.5); p.lineWidth = 2.5; p.strokeRect(1.25, 1.25, w - 2.5, h - 2.5);
          p.strokeStyle = tint(b.bg, 0.25); p.lineWidth = 0.8; p.strokeRect(3, 3, w - 6, h - 6);
          if (b.pub) { p.strokeStyle = gilt(p, 0, h); p.lineWidth = 0.9; p.strokeRect(4.5, 4.5, w - 9, h - 9); }
        } else if (v === 1) {
          p.strokeStyle = b.fg; p.globalAlpha = 0.55; p.lineWidth = 0.8; rrect(p, 4, 3.5, w - 8, h - 7, 5); p.stroke(); p.globalAlpha = 1;
        } else if (v === 2) {
          p.fillStyle = tint(b.bg, 0.08); rrect(p, 5, 4, w - 10, h - 8, h / 2 - 4); p.fill();
          p.strokeStyle = shade(b.bg, 0.6); p.lineWidth = 1; p.stroke();
        } else {
          p.fillStyle = shade(b.bg, 0.7); p.fillRect(0, 0, w, 2.5); p.fillRect(0, h - 2.5, w, 2.5);
        }
      }
    }
    if (b.bar) { p.fillStyle = b.barColor || '#ffffff'; const bh = Math.max(3, Math.round(h * 0.13)); p.fillRect(0, b.bar === 'top' ? 0 : h - bh, w, bh); }
  }
  // Decorative end panels stay clear of the shop name.
  if(kind!=='glass' && kind!=='raised' && !b.pub && !b.bar) {
    const ad=campaign(b), accent=ad>=0?displays[ad][5]:b.fg;
    p.save(); p.fillStyle=accent; p.globalAlpha=.86;
    if(v===0 || v===2){
      for(let i=0;i<3;i++){
        const x=w-9-i*4;
        p.beginPath();p.moveTo(x,7);p.lineTo(x+2,7);p.lineTo(x-4,25);p.lineTo(x-6,25);p.fill();
      }
      right=26;
    }else{
      p.fillRect(w-11,6,2,h-12);p.fillRect(w-15,10,1,h-20);right=20;
    }
    p.restore();
  }
  // a pictogram at the left end
  if (b.mark && kind !== 'glass') { mark(p, b.mark, 6 + markSize / 2, h / 2, markSize * 0.42, kind === 'neon' ? b.fg : b.fg, kind === 'neon'); left = 8 + markSize; }
  else if (b.pub && kind === 'board') { left = right = 18; ornament(p, 9, h / 2, b); ornament(p, w - 9, h / 2, b); }
  // the name, and a line under it
  const maxW = w - left - right - 4, cx = left + (w - left - right) / 2;
  const two = tag && kind !== 'glass' && kind !== 'raised';
  const nameH = two ? h * 0.62 : h;
  const base = kind === 'glass' ? 15 : b.font === 'script' ? (two ? 19 : 25) : (two ? 16 : 22);
  const f = fit(p, b, label, maxW, base, 6);
  const cy = two ? nameH * 0.56 + 1 : h / 2 + (b.bar === 'bottom' ? -1.5 : 0) + (b.font === 'script' ? 1 : 0);
  if (kind === 'neon') letters(p, label, cx, cy, b, { glow: b.fg });
  else if (kind === 'raised') {
    // cut-out letters standing off the fascia: a solid side for their depth, a soft halo shadow
    letters(p, label, cx, cy, b, { fill: b.fg, extrude: 2, side: shade(b.fg, 0.45), outline: shade(b.fg, 0.35), outlineW: 1.2, round: b.font === 'round' });
  } else if (kind === 'glass') {
    glassArc(p, label, w, h, b);
  } else {
    const gold = b.pub && light && (hash(label) & 1);
    letters(p, label, cx, cy, b, {
      width:maxW, fill: gold ? gilt(p, cy - f.size / 2, cy + f.size / 2) : b.fg,
      shadow: kind === 'board' ? (light ? 'rgba(0,0,0,0.45)' : 'rgba(255,255,255,0.22)') : null,
      outline: gold ? shade('#6B4A12', 1) : (kind === 'lightbox' && light ? shade(b.bg, 0.45) : (v === 3 ? shade(b.bg, 0.5) : null)), outlineW: 1.4,
      round: b.font === 'round',
    });
  }
  if (two) {
    const tb = { ...b, font: b.font === 'script' ? 'serif' : b.font === 'black' ? 'sans' : b.font, italic: false, weight: 600, track: '1px' };
    fit(p, tb, tag, maxW, 7.5, 5);
    if (kind === 'neon') letters(p, tag, cx, h * 0.8, tb, { glow: tint(b.fg, 0.2) });
    else letters(p, tag, cx, h * 0.8, tb, { fill: b.pub && light ? '#E9CF85' : tint(b.fg, 0.08, 128) });
  }
  p.letterSpacing = '0px';
  // the left-most column is the board's plain colour: tiles.js carries it on along a longer fascia and round the box
  if (kind !== 'raised' && kind !== 'glass') { p.fillStyle = kind === 'neon' ? shade(b.bg, 0.22) : b.bg; p.fillRect(0, 0, 1.6, h); }
}
// gilding on the window: the name in an arc, with a dark keyline so it reads against the glass
function glassArc(p, label, w, h, b) {
  const tb = { ...b };
  const f = fit(p, tb, label, w * 0.86, 15, 7);
  const col = gilt(p, h * 0.1, h * 0.9);
  const n = label.length;
  if (n > 24) { letters(p, label, w / 2, h / 2, tb, { fill: col, outline: '#1A1208', outlineW: 1.6 }); return; }
  const R = w * 0.75, total = f.w, cx = w / 2, cy = h / 2 + R - 3;
  p.save(); p.textAlign = 'center'; p.textBaseline = 'middle'; p.lineJoin = 'round';
  let a = -total / R / 2;
  for (const ch of label) {
    const cw = p.measureText(ch).width * f.sq;
    const ang = a + cw / R / 2;
    p.save(); p.translate(cx + Math.sin(ang) * R, cy - Math.cos(ang) * R); p.rotate(ang); p.scale(f.sq, 1);
    p.strokeStyle = '#1A1208'; p.lineWidth = 2.4; p.strokeText(ch, 0, 0);
    p.fillStyle = col; p.fillText(ch, 0, 0); p.restore();
    a += cw / R;
  }
  p.restore();
}
function ornament(p, x, y, b) {
  p.save(); p.fillStyle = gilt(p, y - 5, y + 5);
  p.beginPath(); p.moveTo(x, y - 5); p.lineTo(x + 3, y); p.lineTo(x, y + 5); p.lineTo(x - 3, y); p.closePath(); p.fill();
  p.fillRect(x - 6, y - 0.4, 12, 0.8); p.restore();
}
// the round or shield-shaped emblem on a projecting sign: the shop's pictogram, or its initials
function paintEmblem(p, s, label, b) {
  const v = hash(label) % 3, m = s / 2;
  p.save();
  p.fillStyle = b.bg; p.strokeStyle = b.fg; p.lineWidth = 1.6;
  p.beginPath();
  if (v === 0) p.arc(m, m, m - 1.5, 0, Math.PI * 2);
  else if (v === 1) rrect(p, 1.5, 1.5, s - 3, s - 3, 4);
  else { p.moveTo(2, 2); p.lineTo(s - 2, 2); p.lineTo(s - 2, s * 0.55); p.quadraticCurveTo(s - 2, s - 3, m, s - 1); p.quadraticCurveTo(2, s - 3, 2, s * 0.55); p.closePath(); }
  p.fill(); p.stroke();
  if (b.mark) mark(p, b.mark, m, m, s * 0.28, b.fg, b.sign === 'neon');
  else {
    const words = String(label).replace(/^the\s+/i, '').split(/[\s&-]+/).filter(Boolean);
    const ini = (words.length > 1 ? words[0][0] + words[1][0] : (words[0] || '?').slice(0, 2)).toUpperCase();
    const eb = { ...b, italic: false, weight: 800 };
    fit(p, eb, ini, s - 9, 14, 6);
    letters(p, ini, m, m + 1, eb, { fill: b.fg });
  }
  p.restore();
}
// simple original pictograms
function mark(p, kind, x, y, r, col, neon) {
  p.save(); p.translate(x, y);
  p.fillStyle = col; p.strokeStyle = col; p.lineWidth = Math.max(1, r * 0.22); p.lineCap = 'round'; p.lineJoin = 'round';
  if (neon) { p.shadowColor = col; p.shadowBlur = 5; }
  const P = () => p.beginPath();
  const circle=(a,b,d)=>{P();p.arc(a*r,b*r,d*r,0,Math.PI*2);p.stroke();};
  const path=(...v)=>{P();p.moveTo(v[0]*r,v[1]*r);for(let i=2;i<v.length;i+=2)p.lineTo(v[i]*r,v[i+1]*r);p.stroke();};
  switch (kind) {
    case 'shears': circle(-.56,.54,.29);circle(.56,.54,.29);path(-.36,.32,.75,-.88);path(.36,.32,-.75,-.88);break;
    case 'cup': circle(.61,.08,.31);p.fillRect(-.85,-.24,1.43,.82);path(-.95,.83,.82,.83);for(const i of [-.5,0,.44])path(i,-.55,i+.08,-.89);break;
    case 'flower': for(let i=0;i<6;i++){p.rotate(Math.PI/3);P();p.ellipse(0,.62*r,.22*r,.36*r,0,0,Math.PI*2);p.fill();}circle(0,0,.09);break;
    case 'loaf': P();p.ellipse(0,0,r,.61*r,-.5,0,Math.PI*2);p.stroke();for(const i of [-.45,0,.45])path(i-.15,-.34-i*.48,i+.04,-.1-i*.48);break;
    case 'vinyl': circle(0,0,.89);circle(0,0,.32);P();p.arc(0,0,.61*r,.2,1.6);p.stroke();break;
    case 'book': path(-.9,-.72,0,-.43,.9,-.72,.9,.58,0,.86,-.9,.58,-.9,-.72);path(0,-.43,0,.86);break;
    case 'frames': circle(-.55,0,.4);circle(.55,0,.4);path(-.15,-.1,.15,-.1);break;
    case 'phone': rrect(p,-.56*r,-.93*r,1.12*r,1.86*r,.2*r);p.stroke();path(-.1,.61,.1,.61);break;
    case 'cycle': circle(-.65,.3,.34);circle(.65,.3,.34);path(-.65,.3,-.23,-.36,.39,-.36,.65,.3);path(-.23,-.36,0,.3,.39,-.36,.3,-.65,.61,-.65);break;
    case 'pint': path(-.65,-.88,.65,-.88,.43,.88,-.43,.88,-.65,-.88);path(-.54,-.42,.54,-.42);break;
    case 'fish': P();p.ellipse(-.21*r,0,.72*r,.5*r,0,0,Math.PI*2);p.stroke();path(.51,0,.96,-.44,.96,.44,.51,0);circle(-.51,-.08,.035);break;
    case 'basket': P(); p.moveTo(-r, -r * 0.2); p.lineTo(r, -r * 0.2); p.lineTo(r * 0.7, r * 0.8); p.lineTo(-r * 0.7, r * 0.8); p.closePath(); p.stroke(); P(); p.arc(0, -r * 0.2, r * 0.6, Math.PI, 0); p.stroke(); break;
    case 'cross': p.fillRect(-r * 0.3, -r, r * 0.6, r * 2); p.fillRect(-r, -r * 0.3, r * 2, r * 0.6); break;
    case 'bean': P(); p.ellipse(0, 0, r * 0.65, r, 0.5, 0, Math.PI * 2); p.fill(); p.strokeStyle = 'rgba(0,0,0,0.45)'; P(); p.moveTo(-r * 0.2, -r * 0.8); p.quadraticCurveTo(r * 0.3, 0, -r * 0.1, r * 0.8); p.stroke(); break;
    case 'star': P(); for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, rr = i & 1 ? r * 0.45 : r; p.lineTo(Math.cos(a) * rr, Math.sin(a) * rr); } p.closePath(); p.fill(); break;
    case 'smile': P(); p.arc(0, 0, r, 0, Math.PI * 2); p.stroke(); p.fillRect(-r * 0.45, -r * 0.4, r * 0.25, r * 0.3); p.fillRect(r * 0.2, -r * 0.4, r * 0.25, r * 0.3); P(); p.arc(0, r * 0.05, r * 0.55, 0.2, Math.PI - 0.2); p.stroke(); break;
    case 'drumstick': P(); p.ellipse(-r * 0.15, -r * 0.2, r * 0.65, r * 0.8, -0.7, 0, Math.PI * 2); p.fill(); p.fillRect(r * 0.15, r * 0.2, r * 0.25, r * 0.7); P(); p.arc(r * 0.45, r * 0.95, r * 0.18, 0, Math.PI * 2); p.arc(r * 0.15, r * 0.95, r * 0.18, 0, Math.PI * 2); p.fill(); break;
    case 'fork': p.fillRect(-r * 0.1, -r * 0.1, r * 0.2, r * 1.1); for (const dx of [-0.45, -0.15, 0.15, 0.45]) p.fillRect(dx * r - r * 0.06, -r, r * 0.12, r * 0.7); p.fillRect(-r * 0.5, -r * 0.35, r, r * 0.25); break;
    case 'flame': P(); p.moveTo(0, -r); p.quadraticCurveTo(r, -r * 0.1, r * 0.55, r * 0.6); p.quadraticCurveTo(0, r * 1.1, -r * 0.55, r * 0.6); p.quadraticCurveTo(-r * 0.9, 0, 0, -r); p.fill(); break;
    case 'slice': P(); p.moveTo(0, r); p.lineTo(-r * 0.8, -r * 0.6); p.quadraticCurveTo(0, -r * 1.05, r * 0.8, -r * 0.6); p.closePath(); p.fill(); p.fillStyle = 'rgba(0,0,0,0.35)'; for (const [a, b2] of [[-0.2, -0.3], [0.25, -0.1], [0, 0.35]]) { P(); p.arc(a * r, b2 * r, r * 0.13, 0, Math.PI * 2); p.fill(); } break;
    case 'bed': p.fillRect(-r, 0, r * 2, r * 0.4); p.fillRect(-r, -r * 0.6, r * 0.2, r * 1.4); p.fillRect(r * 0.8, 0, r * 0.2, r * 0.8); P(); p.arc(-r * 0.45, -r * 0.2, r * 0.25, 0, Math.PI * 2); p.fill(); break;
    case 'drop': P(); p.moveTo(0, -r); p.quadraticCurveTo(r * 0.9, r * 0.1, 0, r); p.quadraticCurveTo(-r * 0.9, r * 0.1, 0, -r); p.fill(); break;
    case 'leaf': P(); p.moveTo(-r * 0.8, r * 0.8); p.quadraticCurveTo(-r * 0.8, -r, r * 0.9, -r * 0.9); p.quadraticCurveTo(r * 0.8, r * 0.8, -r * 0.8, r * 0.8); p.fill(); break;
    case 'snow': for (let i = 0; i < 3; i++) { p.save(); p.rotate(i * Math.PI / 3); P(); p.moveTo(0, -r); p.lineTo(0, r); p.stroke(); p.restore(); } break;
    case 'paw': P(); p.ellipse(0, r * 0.35, r * 0.5, r * 0.4, 0, 0, Math.PI * 2); p.fill(); for (const [a, b2] of [[-0.6, -0.25], [-0.22, -0.65], [0.22, -0.65], [0.6, -0.25]]) { P(); p.arc(a * r, b2 * r, r * 0.2, 0, Math.PI * 2); p.fill(); } break;
    case 'key': P(); p.arc(-r * 0.45, 0, r * 0.45, 0, Math.PI * 2); p.stroke(); p.fillRect(0, -r * 0.1, r, r * 0.2); p.fillRect(r * 0.6, 0, r * 0.15, r * 0.4); break;
    default: P(); p.arc(0, 0, r * 0.6, 0, Math.PI * 2); p.fill();
  }
  p.restore();
}
