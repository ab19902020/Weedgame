// Car customisation catalogue & GPU slot table (v0.75):
// 32 automotive paints, 6 finishes (Solid, Metallic, Pearlescent, Matte, Satin, Chrome),
// 12 pearlescent sheen tints, 5 two-tone patterns, 8 wheel/rim finishes, 4 window tints,
// and 10 underglow neon colours (including Rainbow Pulse).
//
// Zero extra vertex buffers: customised instanced cars encode their slot (1..15) in iState.z
// alongside the siren bit (`st.z = siren + slot * 2`), and shaders read `uCustA/B/C[slot]`.
import * as THREE from 'three/webgpu';
import {
  float, vec2, vec3, vec4, int, mix, step, smoothstep, abs, max, min, dot, pow, sin, cos, exp,
  texture, attribute, positionGeometry, positionWorld, cameraPosition, normalize,
} from 'three/tsl';
import { U } from './env.js';

export const CUSTOM_PAINTS = [
  // Classic & OEM
  { name: 'Championship White', hex: 0xf4f5f0, cat: 'Classic' },
  { name: 'Obsidian Black',     hex: 0x121316, cat: 'Classic' },
  { name: 'Nardo Grey',         hex: 0x7c828a, cat: 'Classic' },
  { name: 'Cream Ivory',        hex: 0xe6dcc8, cat: 'Classic' },
  { name: 'Frozen Silver',      hex: 0xc8cdd4, cat: 'Classic' },
  { name: 'Gunmetal Titanium',  hex: 0x3b4048, cat: 'Classic' },
  // Sport & Racing
  { name: 'Guards Red',         hex: 0xc8141c, cat: 'Sport' },
  { name: 'Papaya Orange',      hex: 0xf26419, cat: 'Sport' },
  { name: 'Canary Yellow',      hex: 0xf5c400, cat: 'Sport' },
  { name: 'Acid Lime',          hex: 0x7ce018, cat: 'Sport' },
  { name: 'Miami Blue',         hex: 0x00a8e8, cat: 'Sport' },
  { name: 'Bayside Blue',       hex: 0x1552c8, cat: 'Sport' },
  { name: 'British Racing Green', hex: 0x0d4a2b, cat: 'Sport' },
  { name: 'Candy Apple Red',    hex: 0xa80a1e, cat: 'Sport' },
  // Luxury & Metallic
  { name: 'Royal Navy',         hex: 0x10254a, cat: 'Metallic' },
  { name: 'Emerald Pearl',      hex: 0x0b6e4f, cat: 'Metallic' },
  { name: 'Ruby Wine',          hex: 0x6b0f26, cat: 'Metallic' },
  { name: 'Sunset Gold',        hex: 0xd49b24, cat: 'Metallic' },
  { name: 'Copper Bronze',      hex: 0x9e5428, cat: 'Metallic' },
  { name: 'Champagne Pearl',    hex: 0xcfb997, cat: 'Metallic' },
  { name: 'Racing Teal',        hex: 0x0a7e8c, cat: 'Metallic' },
  { name: 'Deep Indigo',        hex: 0x1f1e5a, cat: 'Metallic' },
  // Pearlescent & Custom
  { name: 'Midnight Purple',    hex: 0x3a145c, cat: 'Custom' },
  { name: 'Violet Haze',        hex: 0x7a28c8, cat: 'Custom' },
  { name: 'Cherry Blossom',     hex: 0xe85a9c, cat: 'Custom' },
  { name: 'Rose Gold',          hex: 0xd48a84, cat: 'Custom' },
  { name: 'Cobalt Electric',    hex: 0x1f75fe, cat: 'Custom' },
  { name: 'Mint Pistachio',     hex: 0x52d6a0, cat: 'Custom' },
  { name: 'Burnt Sienna',       hex: 0x8f3218, cat: 'Custom' },
  { name: 'Olive Drab',         hex: 0x4b5732, cat: 'Custom' },
  { name: 'Lava Crimson',       hex: 0xe62e00, cat: 'Custom' },
  { name: 'Arctic Ice',         hex: 0x9ed8f2, cat: 'Custom' },
];

export const PAINT_FINISHES = [
  { id: 0, name: 'Solid Gloss',  rough: 0.24, metal: 0.14, coat: 0.80, coatRough: 0.08, cost: 150 },
  { id: 1, name: 'Metallic',     rough: 0.22, metal: 0.54, coat: 0.88, coatRough: 0.07, cost: 300 },
  { id: 2, name: 'Pearlescent',  rough: 0.19, metal: 0.40, coat: 0.94, coatRough: 0.06, cost: 550 },
  { id: 3, name: 'Matte',        rough: 0.76, metal: 0.05, coat: 0.00, coatRough: 0.60, cost: 350 },
  { id: 4, name: 'Satin',        rough: 0.44, metal: 0.28, coat: 0.18, coatRough: 0.34, cost: 400 },
  { id: 5, name: 'Chrome',       rough: 0.10, metal: 0.88, coat: 0.96, coatRough: 0.04, cost: 850 },
];

export const PEARL_COLOURS = [
  { name: 'Solar Gold',      hex: 0xffd24c },
  { name: 'Aqua Cyan',       hex: 0x2ef2ff },
  { name: 'Electric Violet', hex: 0xb04cff },
  { name: 'Hot Magenta',     hex: 0xff3ca6 },
  { name: 'Emerald',         hex: 0x22e88a },
  { name: 'Ice Blue',        hex: 0x7ac8ff },
  { name: 'Crimson Flame',   hex: 0xff3b30 },
  { name: 'Liquid Silver',   hex: 0xe8eef5 },
  { name: 'Sunset Orange',   hex: 0xff7b24 },
  { name: 'Neon Lime',       hex: 0xa6ff2e },
  { name: 'Rose Pearl',      hex: 0xff9ec4 },
  { name: 'Deep Indigo',     hex: 0x4b5cff },
];

export const TWO_TONE_MODES = [
  { id: 0, name: 'Single Colour',         cost: 0 },
  { id: 1, name: 'Roof & Pillars',        cost: 250 },
  { id: 2, name: 'Upper / Lower Split',   cost: 300 },
  { id: 3, name: 'Bonnet & Roof',         cost: 320 },
  { id: 4, name: 'Front / Rear Split',    cost: 300 },
  { id: 5, name: 'Front → Rear Gradient', cost: 420 },
  { id: 6, name: 'Top → Bottom Gradient', cost: 420 },
];

export const RIM_STYLES = [
  { id: 0, name: 'Stock Rims',       design: -1, rim: 0,    cost: 0 },
  { id: 1, name: '5-Spoke Sport',    design: 0,  rim: 0.72, cost: 300 },
  { id: 2, name: '10-Spoke Mesh',    design: 1,  rim: 0.74, cost: 380 },
  { id: 3, name: '8-Spoke Deep',     design: 2,  rim: 0.70, cost: 340 },
  { id: 4, name: 'Forged Y-Spoke',   design: 3,  rim: 0.76, cost: 480 },
  { id: 5, name: 'Multi-Spoke Drift',design: 4,  rim: 0.74, cost: 520 },
];

export const TUNE_UPGRADES = [
  { key: 'engine',     name: 'Engine',     stages: ['Stock', 'ECU Remap', 'Sport Intake', 'Forged Block', 'Twin-Turbo', 'Race Spec'],    costs: [0, 400, 850, 1500, 2400, 3800] },
  { key: 'exhaust',    name: 'Exhaust',    stages: ['Stock', 'Sport Box', 'Cat-Back', 'Titanium Dual', 'Straight Pipe', 'Inconel Race'], costs: [0, 280, 600, 1100, 1750, 2600] },
  { key: 'brakes',     name: 'Brakes',     stages: ['Stock', 'Grooved', 'Sport Pads', '6-Pot Brembo', 'Carbon-Ceramic', 'GT3 Track'],    costs: [0, 300, 650, 1150, 1900, 2900] },
  { key: 'suspension', name: 'Suspension', stages: ['Stock', 'Sport Springs', 'Dampers', 'Coilovers', 'Track Swaybars', 'Active Race'],  costs: [0, 320, 700, 1250, 2000, 3100] },
  { key: 'tyres',      name: 'Tyres',      stages: ['Stock', 'Street Grip', 'Sport Compound', 'Semi-Slick', 'Track Cup', 'Race Slicks'], costs: [0, 320, 680, 1200, 1950, 2950] },
];

export const PLATE_STYLES = [
  { id: 0, name: 'UK Standard',    frontBg: '#f2f3ee', rearBg: '#f0c418', fg: '#14161a', band: '#1246a8', bandText: 'UK', cost: 0 },
  { id: 1, name: 'Classic Black',  frontBg: '#121316', rearBg: '#121316', fg: '#dce2ec', band: null,      bandText: '',   cost: 220 },
  { id: 2, name: 'Green EV Strip', frontBg: '#f2f3ee', rearBg: '#f0c418', fg: '#14161a', band: '#129e4f', bandText: 'UK', cost: 180 },
  { id: 3, name: 'Carbon 4D',      frontBg: '#1d222b', rearBg: '#1d222b', fg: '#f8fafc', band: '#e63946', bandText: '4D', cost: 320 },
  { id: 4, name: 'Private Gold',   frontBg: '#d8a628', rearBg: '#d8a628', fg: '#101216', band: '#181b22', bandText: 'GB', cost: 450 },
];

export function formatPlateText(str) {
  if (typeof str !== 'string') return '';
  return str.toUpperCase().replace(/[^A-Z0-9 ]/g, '').replace(/\s+/g, ' ').trim().slice(0, 8);
}

export function makePlateTexture(text, styleId = 0, isRear = false) {
  if (typeof document === 'undefined') return null;
  const st = PLATE_STYLES[styleId] || PLATE_STYLES[0];
  const cv = document.createElement('canvas');
  cv.width = 256; cv.height = 64;
  const ctx = cv.getContext('2d');
  if (!ctx) return null;
  // Background fill
  ctx.fillStyle = isRear ? st.rearBg : st.frontBg;
  ctx.fillRect(0, 0, 256, 64);
  // Subtle metallic bevel border
  ctx.strokeStyle = 'rgba(0,0,0,0.42)';
  ctx.lineWidth = 4;
  ctx.strokeRect(2, 2, 252, 60);
  // Optional UK / EV / 4D side band
  let textX = 128;
  if (st.band) {
    ctx.fillStyle = st.band;
    ctx.fillRect(4, 4, 28, 56);
    ctx.fillStyle = '#ffffff';
    ctx.font = '800 13px system-ui,sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(st.bandText || 'UK', 18, 44);
    textX = 142;
  }
  // Plate text
  const label = formatPlateText(text) || 'GC 24 PRO';
  ctx.fillStyle = st.fg;
  ctx.font = '900 36px "Arial Narrow",system-ui,sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(label, textX, 34, st.band ? 212 : 238);
  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

export function defaultTune() {
  return { engine: 0, brakes: 0, suspension: 0, exhaust: 0, tyres: 0 };
}

export function sanitizeTune(t) {
  if (!t || typeof t !== 'object') return null;
  const lv = v => Math.max(0, Math.min(5, (typeof v === 'number' && Number.isFinite(v)) ? (v | 0) : 0));
  const out = { engine: lv(t.engine), brakes: lv(t.brakes), suspension: lv(t.suspension), exhaust: lv(t.exhaust), tyres: lv(t.tyres) };
  return (out.engine || out.brakes || out.suspension || out.exhaust || out.tyres) ? out : null;
}

export const WHEEL_PAINTS = [
  { id: 0, name: 'Stock Silver', hex: 0xc2c6cc, rgb: [0.58, 0.60, 0.63], metal: 0.78, rough: 0.26, cost: 0 },
  { id: 1, name: 'Gloss Black',  hex: 0x16171a, rgb: [0.025, 0.026, 0.03], metal: 0.32, rough: 0.18, cost: 200 },
  { id: 2, name: 'Gunmetal',     hex: 0x4a4f57, rgb: [0.16, 0.17, 0.19], metal: 0.72, rough: 0.28, cost: 200 },
  { id: 3, name: 'Rally Gold',   hex: 0xd8a828, rgb: [0.72, 0.46, 0.05], metal: 0.82, rough: 0.22, cost: 280 },
  { id: 4, name: 'Satin Bronze', hex: 0x8f5b34, rgb: [0.38, 0.20, 0.08], metal: 0.74, rough: 0.34, cost: 280 },
  { id: 5, name: 'Pure White',   hex: 0xf0f2f5, rgb: [0.85, 0.87, 0.90], metal: 0.18, rough: 0.22, cost: 220 },
  { id: 6, name: 'Chrome',       hex: 0xe6edf5, rgb: [0.88, 0.91, 0.95], metal: 0.96, rough: 0.10, cost: 350 },
  { id: 7, name: 'Crimson Red',  hex: 0xc81822, rgb: [0.62, 0.04, 0.05], metal: 0.45, rough: 0.22, cost: 260 },
];

export const WINDOW_TINTS = [
  { id: 0, name: 'Stock Glass', val: 0.0,  cost: 0 },
  { id: 1, name: 'Light Smoke', val: 0.35, cost: 120 },
  { id: 2, name: 'Dark Smoke',  val: 0.68, cost: 220 },
  { id: 3, name: 'Limo Black',  val: 0.96, cost: 320 },
];

export const NEON_COLOURS = [
  { id: 0,  name: 'Off',            hex: null,     cost: 0 },
  { id: 1,  name: 'Electric Blue',  hex: 0x0088ff, cost: 450 },
  { id: 2,  name: 'Acid Green',     hex: 0x22ff33, cost: 450 },
  { id: 3,  name: 'Hot Pink',       hex: 0xff1a9c, cost: 450 },
  { id: 4,  name: 'Crimson Red',    hex: 0xff1a1a, cost: 450 },
  { id: 5,  name: 'Cyber Purple',   hex: 0x9922ff, cost: 450 },
  { id: 6,  name: 'Solar Gold',     hex: 0xffcc00, cost: 450 },
  { id: 7,  name: 'Ice White',      hex: 0xe8f4ff, cost: 450 },
  { id: 8,  name: 'Aqua Cyan',      hex: 0x00f0ff, cost: 450 },
  { id: 9,  name: 'Sunset Orange',  hex: 0xff5500, cost: 450 },
  { id: 10, name: 'Rainbow Pulse',  hex: 0xff00ff, rainbow: true, cost: 750 },
];

export const SPOILER_STYLES = [
  { id: 0, name: 'Stock Boot',        cost: 0 },
  { id: 1, name: 'Carbon Lip',        cost: 280 },
  { id: 2, name: 'Street Sport Wing', cost: 480 },
  { id: 3, name: 'GT3 Track Wing',    cost: 750 },
  { id: 4, name: 'Twin-Blade Drift',  cost: 920 },
];

export const STANCE_MODES = [
  { id: 0, name: 'Stock Height',   dy: 0,      cost: 0 },
  { id: 1, name: 'Street Drop',    dy: -0.045, cost: 300 },
  { id: 2, name: 'Slammed',        dy: -0.085, cost: 480 },
  { id: 3, name: 'Off-Road Lift',  dy: 0.095,  cost: 420 },
];

export const STRIPE_MODES = [
  { id: 0, name: 'No Stripes',       cost: 0 },
  { id: 1, name: 'Twin Le Mans',     cost: 340 },
  { id: 2, name: 'Side Speed Line',  cost: 280 },
];

export const HEADLIGHT_TINTS = [
  { id: 0, name: 'OEM Warm',      hex: 0xfff4dd, cost: 0 },
  { id: 1, name: 'Ice Xenon',     hex: 0xc8ebff, cost: 240 },
  { id: 2, name: 'Rally Yellow',  hex: 0xffd23a, cost: 260 },
  { id: 3, name: 'Cyber Blue',    hex: 0x38a8ff, cost: 300 },
  { id: 4, name: 'Demon Red',     hex: 0xff3040, cost: 360 },
];

export function defaultCustom(paintHex = 0xe8e8e8) {
  return {
    paint: paintHex,
    secondary: 0x121316,
    twoTone: 0,
    finish: 0,
    pearl: 0x2ef2ff,
    wheel: 0,
    rimStyle: 0,
    tint: 0,
    neon: 0,
    plateText: '',
    plateStyle: 0,
    spoiler: 0,
    stance: 0,
    stripe: 0,
    headlight: 0,
  };
}

export function sanitizeCustom(c, fallbackPaint = 0xe8e8e8) {
  if (!c || typeof c !== 'object') return null;
  const num = (v, d) => (typeof v === 'number' && Number.isFinite(v)) ? v : d;
  return {
    paint: num(c.paint, fallbackPaint) & 0xffffff,
    secondary: num(c.secondary, 0x121316) & 0xffffff,
    twoTone: Math.max(0, Math.min(TWO_TONE_MODES.length - 1, num(c.twoTone, 0) | 0)),
    finish: Math.max(0, Math.min(PAINT_FINISHES.length - 1, num(c.finish, 0) | 0)),
    pearl: num(c.pearl, 0x2ef2ff) & 0xffffff,
    wheel: Math.max(0, Math.min(WHEEL_PAINTS.length - 1, num(c.wheel, 0) | 0)),
    rimStyle: Math.max(0, Math.min(RIM_STYLES.length - 1, num(c.rimStyle, 0) | 0)),
    tint: Math.max(0, Math.min(WINDOW_TINTS.length - 1, num(c.tint, 0) | 0)),
    neon: Math.max(0, Math.min(NEON_COLOURS.length - 1, num(c.neon, 0) | 0)),
    plateText: formatPlateText(c.plateText || ''),
    plateStyle: Math.max(0, Math.min(PLATE_STYLES.length - 1, num(c.plateStyle, 0) | 0)),
    spoiler: Math.max(0, Math.min(SPOILER_STYLES.length - 1, num(c.spoiler, 0) | 0)),
    stance: Math.max(0, Math.min(STANCE_MODES.length - 1, num(c.stance, 0) | 0)),
    stripe: Math.max(0, Math.min(STRIPE_MODES.length - 1, num(c.stripe, 0) | 0)),
    headlight: Math.max(0, Math.min(HEADLIGHT_TINTS.length - 1, num(c.headlight, 0) | 0)),
  };
}

// ------------------------------------------------------------------ 16-slot GPU DataTexture table (v0.80 WebGPU fix)
// Uses 1 tiny 16x3 RGBA8 DataTexture (192 bytes) instead of 3 uniformArrays so vehicleMaterial stays strictly
// inside Android WebGPU's BindGroupLayout uniform/storage buffer limits!
export const CUSTOM_SLOTS = 16;
const custData = new Uint8Array(CUSTOM_SLOTS * 3 * 4);
export const custTex = new THREE.DataTexture(custData, CUSTOM_SLOTS, 3, THREE.RGBAFormat, THREE.UnsignedByteType);
custTex.minFilter = THREE.NearestFilter;
custTex.magFilter = THREE.NearestFilter;
custTex.generateMipmaps = false;
custTex.needsUpdate = true;

const _col = new THREE.Color();
let _nextSlot = 1;

export function resetCustomSlots() {
  _nextSlot = 1;
}

const byte = v => Math.max(0, Math.min(255, Math.round(v * 255)));

export function registerCustomSlot(v) {
  const c = v?.custom;
  if (!c) return 0;
  if (_nextSlot >= CUSTOM_SLOTS) return 0;
  const slot = _nextSlot++;
  const setPx = (row, r, g, b, a) => {
    const idx = (row * CUSTOM_SLOTS + slot) * 4;
    if (custData[idx] !== r || custData[idx + 1] !== g || custData[idx + 2] !== b || custData[idx + 3] !== a) {
      custData[idx] = r; custData[idx + 1] = g; custData[idx + 2] = b; custData[idx + 3] = a;
      custTex.needsUpdate = true;
    }
  };
  _col.setHex(c.secondary ?? 0x121316);
  setPx(0, byte(_col.r), byte(_col.g), byte(_col.b), (c.twoTone || 0) & 255);
  _col.setHex(c.pearl ?? 0x2ef2ff);
  setPx(1, byte(_col.r), byte(_col.g), byte(_col.b), (c.finish || 0) & 255);
  const tintVal = WINDOW_TINTS[c.tint || 0]?.val ?? 0;
  setPx(2, byte(tintVal), (c.wheel || 0) & 255, (c.stripe || 0) & 255, 255);
  return slot;
}

// Shared TSL helper for two-tone mask + racing stripes + pearlescent + finish parameters on any car body.
// `slotF`: float slot index (0 = stock, 1..15 = customised).
// `lp`: model-space position (+x forward, +y up, z across).
// `beltY`, `roofY`, `halfW`: approximate car dimensions in model space.
export function customBodyNodes(slotF, lp, normalW, beltY, roofY, halfW) {
  const u = slotF.clamp(0, CUSTOM_SLOTS - 1).add(0.5).div(CUSTOM_SLOTS);
  const A = texture(custTex, vec2(u, float(1 / 6)));
  const B = texture(custTex, vec2(u, float(3 / 6)));
  const C = texture(custTex, vec2(u, float(5 / 6)));
  const isCust = step(0.5, slotF);
  const mode = A.w.mul(255.0);
  const fin = B.w.mul(255.0);
  const stripe = C.z.mul(255.0);

  // Two-tone masks:
  const mRoof = smoothstep(beltY.sub(0.02), beltY.add(0.06), lp.y);
  const midY = beltY.mul(0.58);
  const mSplit = smoothstep(midY.add(0.04), midY.sub(0.04), lp.y);
  const mTop = smoothstep(halfW.mul(0.68), halfW.mul(0.56), abs(lp.z)).mul(smoothstep(beltY.mul(0.65), beltY.mul(0.82), lp.y));
  const mRear = smoothstep(0.15, -0.15, lp.x);
  const mGradX = smoothstep(1.9, -1.9, lp.x);
  const mGradY = smoothstep(roofY, float(0.28), lp.y);

  const isM1 = step(0.5, mode).mul(step(mode, 1.5));
  const isM2 = step(1.5, mode).mul(step(mode, 2.5));
  const isM3 = step(2.5, mode).mul(step(mode, 3.5));
  const isM4 = step(3.5, mode).mul(step(mode, 4.5));
  const isM5 = step(4.5, mode).mul(step(mode, 5.5));
  const isM6 = step(5.5, mode);
  // Racing stripes (1: Twin Le Mans bonnet/roof stripes, 2: Side speed stripe along lower doors)
  const az = abs(lp.z);
  const sLeMans = step(0.5, stripe).mul(step(stripe, 1.5)).mul(step(0.04, az)).mul(step(az, 0.22));
  const sSide = step(1.5, stripe).mul(step(halfW.mul(0.72), az)).mul(smoothstep(0.32, 0.36, lp.y)).mul(smoothstep(0.56, 0.52, lp.y));
  const twoToneMix = isM1.mul(mRoof).add(isM2.mul(mSplit)).add(isM3.mul(mTop)).add(isM4.mul(mRear)).add(isM5.mul(mGradX)).add(isM6.mul(mGradY)).add(sLeMans).add(sSide).min(1).mul(isCust);

  // Finish IDs: 0 solid, 1 metallic, 2 pearlescent, 3 matte, 4 satin, 5 chrome
  const f1 = step(0.5, fin).mul(step(fin, 1.5));
  const f2 = step(1.5, fin).mul(step(fin, 2.5));
  const f3 = step(2.5, fin).mul(step(fin, 3.5));
  const f4 = step(3.5, fin).mul(step(fin, 4.5));
  const f5 = step(4.5, fin);

  const rough = float(0.24).add(f1.mul(-0.02)).add(f2.mul(-0.05)).add(f3.mul(0.52)).add(f4.mul(0.20)).add(f5.mul(-0.14));
  const metal = float(0.14).add(f1.mul(0.40)).add(f2.mul(0.26)).add(f3.mul(-0.09)).add(f4.mul(0.14)).add(f5.mul(0.74));
  const coat  = float(0.80).add(f1.mul(0.08)).add(f2.mul(0.14)).add(f3.mul(-0.80)).add(f4.mul(-0.62)).add(f5.mul(0.16));
  const coatRough = float(0.08).add(f3.mul(0.52)).add(f4.mul(0.26)).add(f5.mul(-0.04));

  // Fresnel pearlescent colour shift (visible at grazing angles on finish === 2)
  const vDir = normalize(cameraPosition.sub(positionWorld));
  const ndv = max(dot(normalW, vDir), 0);
  const pearlFactor = pow(float(1).sub(ndv), 1.85).mul(0.72).mul(f2).mul(isCust);

  return {
    isCust,
    secCol: A.xyz,
    twoToneMix,
    pearlCol: B.xyz,
    pearlFactor,
    rough,
    metal,
    coat,
    coatRough,
    tint: C.x.mul(isCust),
    isChrome: f5.mul(isCust),
  };
}

// ------------------------------------------------------------------ Underglow Neon Mesh & Shader
// Unit quad lying on the ground just beneath the car (scaled to L x W per instance).
// Renders a glowing neon perimeter ring + soft ground bounce pool in a single instanced draw call.
export function neonGeometry() {
  const g = new THREE.PlaneGeometry(1, 1);
  g.rotateX(-Math.PI / 2);
  return g;
}

export function neonMaterial() {
  const m = new THREE.MeshBasicNodeMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    fog: false,
  });
  m.polygonOffset = true;
  m.polygonOffsetFactor = -3;
  m.polygonOffsetUnits = -3;

  const p = positionGeometry;
  const col = attribute('iNeon', 'vec4'); // rgb = linear neon colour, w = rainbow flag (0/1)
  // Smooth rounded-capsule SDF matching the complete car underbody inside the ground-flush 1.38L x 1.52W quad.
  // Solid saturated glow directly beneath the full chassis + smooth Gaussian spill onto the surrounding tarmac.
  const halfExt = vec2(0.34, 0.30);
  const dVec = vec2(abs(p.x), abs(p.z)).sub(halfExt).max(0.0);
  const dist = dVec.length();
  const solidBody = smoothstep(0.055, 0.0, dist);
  const spill = exp(dist.mul(dist).mul(-42.0)).mul(0.86);
  const halo = exp(dist.mul(-9.5)).mul(0.38);
  // Feather smoothly to 0 well before the quad boundary so edges are never visible
  const edgeFade = smoothstep(0.49, 0.33, max(abs(p.x), abs(p.z)));
  const glow = max(solidBody, max(spill, halo)).min(1.0).mul(edgeFade);

  // Rainbow Pulse mode (w > 0.5): smooth cycling spectrum around the car
  const phase = U.t.mul(1.8).add(p.x.mul(1.2));
  const rain = vec3(
    sin(phase).mul(0.5).add(0.5),
    sin(phase.add(2.094)).mul(0.5).add(0.5),
    sin(phase.add(4.188)).mul(0.5).add(0.5),
  );
  const finalCol = mix(col.xyz, rain, step(0.5, col.w));
  const boost = mix(float(0.95), float(1.55), U.night);

  m.colorNode = finalCol.mul(boost);
  m.opacityNode = glow.mul(mix(float(0.76), float(0.96), U.night));
  return m;
}
