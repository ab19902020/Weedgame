// Car customisation catalogue & GPU slot table (v0.75):
// 32 automotive paints, 6 finishes (Solid, Metallic, Pearlescent, Matte, Satin, Chrome),
// 12 pearlescent sheen tints, 5 two-tone patterns, 8 wheel/rim finishes, 4 window tints,
// and 10 underglow neon colours (including Rainbow Pulse).
//
// Zero extra vertex buffers: customised instanced cars encode their slot (1..15) in iState.z
// alongside the siren bit (`st.z = siren + slot * 2`), and shaders read `uCustA/B/C[slot]`.
import * as THREE from 'three/webgpu';
import {
  float, vec2, vec3, vec4, int, mix, step, smoothstep, abs, max, min, dot, pow, sin, cos, exp, fract,
  texture, attribute, positionGeometry, positionWorld, cameraPosition, normalize,
} from 'three/tsl';
import { U } from './env.js';

// The respray palette (v0.88): ~90 named colours in hue families, shared by every paint type (Classic gloss,
// Metallic, Matte, Pearlescent, Candy, Satin...); the type is the finish. Metals and colour-shift Chameleons have
// their own lists below.
const P = (cat, list) => list.map(([name, hex]) => ({ name, hex, cat }));
export const CUSTOM_PAINTS = [
  ...P('Whites & Silvers', [['Championship White', 0xf4f5f0], ['Frost White', 0xeef2f6], ['Cream Ivory', 0xe6dcc8], ['Pearl White', 0xf2efe6], ['Frozen Silver', 0xc8cdd4], ['Moonbeam Silver', 0xaab2ba], ['Nardo Grey', 0x7c828a], ['Cement Grey', 0x9a9a94], ['Gunmetal Titanium', 0x3b4048], ['Graphite', 0x2b2e33]]),
  ...P('Blacks', [['Obsidian Black', 0x121316], ['Jet Black', 0x08090b], ['Midnight Blue-Black', 0x0e1420], ['Black Cherry', 0x1d0a10], ['Smoked Carbon', 0x1c1e21]]),
  ...P('Reds', [['Guards Red', 0xc8141c], ['Candy Apple Red', 0xa80a1e], ['Rosso Corsa', 0xd40000], ['Lava Crimson', 0xe62e00], ['Ruby Wine', 0x6b0f26], ['Maroon', 0x4a0d14], ['Cardinal Red', 0x9c1a26], ['Salmon Pink', 0xe8806c], ['Racing Scarlet', 0xff2a2a]]),
  ...P('Oranges & Browns', [['Papaya Orange', 0xf26419], ['Lamborghini Arancio', 0xff7a00], ['Burnt Sienna', 0x8f3218], ['Copper Bronze', 0x9e5428], ['Saddle Brown', 0x6b3a1e], ['Chocolate', 0x3e2316], ['Desert Tan', 0xb89a6c], ['Sand Beige', 0xd6c4a0], ['Rust Orange', 0xa4461c]]),
  ...P('Yellows & Golds', [['Canary Yellow', 0xf5c400], ['Giallo Modena', 0xffd800], ['Taxi Yellow', 0xf6b20a], ['Sunset Gold', 0xd49b24], ['Champagne Pearl', 0xcfb997], ['Mustard', 0xc99a1e], ['Lemon Zest', 0xf2f05a]]),
  ...P('Greens', [['British Racing Green', 0x0d4a2b], ['Emerald Pearl', 0x0b6e4f], ['Acid Lime', 0x7ce018], ['Verde Mantis', 0x5ac21c], ['Mint Pistachio', 0x52d6a0], ['Olive Drab', 0x4b5732], ['Army Green', 0x3d4a2a], ['Forest Green', 0x1f4d2a], ['Sea Foam', 0x7ec8a8], ['Racing Teal', 0x0a7e8c]]),
  ...P('Blues', [['Miami Blue', 0x00a8e8], ['Bayside Blue', 0x1552c8], ['Royal Navy', 0x10254a], ['Cobalt Electric', 0x1f75fe], ['Arctic Ice', 0x9ed8f2], ['Le Mans Blue', 0x1e3f8c], ['Petrol Blue', 0x1d4f63], ['Sky Blue', 0x6fb4ea], ['Ultramarine', 0x2a2fb8], ['Deep Indigo', 0x1f1e5a], ['Turquoise', 0x14c2c2]]),
  ...P('Purples & Pinks', [['Midnight Purple', 0x3a145c], ['Violet Haze', 0x7a28c8], ['Plum', 0x5a1f4a], ['Lavender', 0xb49ae0], ['Cherry Blossom', 0xe85a9c], ['Rose Gold', 0xd48a84], ['Hot Pink', 0xff2f92], ['Magenta', 0xc4139a], ['Ultraviolet', 0x5b2be8]]),
  ...P('Neon & Fluoro', [['Fluoro Yellow', 0xe6ff00], ['Fluoro Green', 0x39ff14], ['Fluoro Orange', 0xff5f00], ['Fluoro Pink', 0xff1493], ['Electric Cyan', 0x00f0ff], ['Laser Blue', 0x1e90ff]]),
  ...P('Utility & Worn', [['Primer Grey', 0x8a8c88], ['Workshop Grey', 0x5c5f63], ['Faded Red', 0x9a4a42], ['Faded Blue', 0x5a6e88], ['Sun-bleached Green', 0x7a8a62], ['Matte Khaki', 0x8a7f5a], ['Police Blue', 0x1b2c5c], ['Ambulance Yellow', 0xd9e021]]),
];

// Metals (GTA's "Metals"): bright metal flake / chrome-like colours, sprayed with the Brushed or Chrome finish
export const METAL_PAINTS = [
  { name: 'Polished Chrome', hex: 0xe6edf5 }, { name: 'Brushed Steel', hex: 0xa9b0b7 }, { name: 'Brushed Aluminium', hex: 0xc9cfd4 },
  { name: 'Black Chrome', hex: 0x2a2d31 }, { name: 'Pure Gold', hex: 0xd8a828 }, { name: 'Brushed Gold', hex: 0xb8922e },
  { name: 'Rose Chrome', hex: 0xd49a8e }, { name: 'Bronze', hex: 0x8f5b34 }, { name: 'Copper', hex: 0xb56a3c },
  { name: 'Titanium', hex: 0x7d8288 }, { name: 'Blue Chrome', hex: 0x3f7fd8 }, { name: 'Red Chrome', hex: 0xc0282e },
];

// Chameleon colour-shift pairs: face-on colour and the colour it flips to at a grazing angle
export const CHAMELEON_PAINTS = [
  { name: 'Monochrome', hex: 0xd8dde4, shift: 0x14161a }, { name: 'Night & Day', hex: 0x1a1d40, shift: 0xffb02e },
  { name: 'Sunset Flip', hex: 0xff4a1c, shift: 0x8a2be2 }, { name: 'Oil Slick', hex: 0x0f3d4a, shift: 0x9c27b0 },
  { name: 'Toxic', hex: 0x39ff14, shift: 0x1a237e }, { name: 'Electric Ice', hex: 0x00e5ff, shift: 0xe040fb },
  { name: 'Phoenix', hex: 0xffc400, shift: 0xd50000 }, { name: 'Aurora', hex: 0x00c896, shift: 0x7c4dff },
  { name: 'Bubblegum', hex: 0xff80ab, shift: 0x40c4ff }, { name: 'Emerald Gold', hex: 0x0b6e4f, shift: 0xd4af37 },
  { name: 'Cosmic Purple', hex: 0x4a148c, shift: 0x00e676 }, { name: 'Venom', hex: 0x1b5e20, shift: 0xc6ff00 },
];

// Paint types / finishes (the shader's finish ids, carCustom.customBodyNodes): GTA-style "Classic, Metallic, Pearlescent,
// Matte, Metals, Chrome" plus Satin, Candy, Chameleon colour-shift, Brushed metal, Carbon fibre and Frosted metallic
export const PAINT_FINISHES = [
  { id: 0,  name: 'Classic Gloss',     rough: 0.24, metal: 0.14, coat: 0.80, coatRough: 0.08, cost: 150, desc: 'Deep single-stage gloss' },
  { id: 1,  name: 'Metallic',          rough: 0.22, metal: 0.54, coat: 0.88, coatRough: 0.07, cost: 300, desc: 'Fine metal flake under clear coat' },
  { id: 2,  name: 'Pearlescent',       rough: 0.19, metal: 0.40, coat: 0.94, coatRough: 0.06, cost: 550, desc: 'A second colour shimmers at an angle' },
  { id: 3,  name: 'Matte',             rough: 0.76, metal: 0.05, coat: 0.00, coatRough: 0.60, cost: 350, desc: 'Flat, no shine' },
  { id: 4,  name: 'Satin',             rough: 0.44, metal: 0.28, coat: 0.18, coatRough: 0.34, cost: 400, desc: 'Soft low sheen' },
  { id: 5,  name: 'Chrome',            rough: 0.10, metal: 0.88, coat: 0.96, coatRough: 0.04, cost: 850, desc: 'Mirror finish' },
  { id: 6,  name: 'Candy',             rough: 0.12, metal: 0.62, coat: 1.00, coatRough: 0.03, cost: 700, desc: 'Tinted lacquer over silver: deep and wet' },
  { id: 7,  name: 'Chameleon',         rough: 0.18, metal: 0.50, coat: 0.95, coatRough: 0.05, cost: 1200, desc: 'Colour-shift: flips colour round the body' },
  { id: 8,  name: 'Brushed Metal',     rough: 0.34, metal: 0.95, coat: 0.15, coatRough: 0.30, cost: 900, desc: 'Grained bare metal' },
  { id: 9,  name: 'Carbon Fibre Wrap', rough: 0.30, metal: 0.20, coat: 0.90, coatRough: 0.06, cost: 1100, desc: 'Woven carbon under gloss resin' },
  { id: 10, name: 'Frosted Metallic',  rough: 0.58, metal: 0.70, coat: 0.05, coatRough: 0.50, cost: 650, desc: 'Matte metal flake' },
  // (v0.91)
  { id: 11, name: 'Metal Flake',       rough: 0.20, metal: 0.74, coat: 0.95, coatRough: 0.06, cost: 750, desc: 'Big glittering flakes that catch the light' },
  { id: 12, name: 'Liquid Metal',      rough: 0.04, metal: 0.98, coat: 0.98, coatRough: 0.03, cost: 1400, desc: 'Poured mercury: a flawless mirror in the colour' },
  { id: 13, name: 'Satin Metallic',    rough: 0.38, metal: 0.64, coat: 0.30, coatRough: 0.34, cost: 600, desc: 'Metal flake under a soft satin lacquer' },
  { id: 14, name: 'Holographic',       rough: 0.16, metal: 0.64, coat: 0.98, coatRough: 0.04, cost: 1600, desc: 'A rainbow that runs round the body as you move' },
];

export const PEARL_COLOURS = [
  { name: 'Solar Gold',      hex: 0xffd24c }, { name: 'Aqua Cyan',       hex: 0x2ef2ff }, { name: 'Electric Violet', hex: 0xb04cff },
  { name: 'Hot Magenta',     hex: 0xff3ca6 }, { name: 'Emerald',         hex: 0x22e88a }, { name: 'Ice Blue',        hex: 0x7ac8ff },
  { name: 'Crimson Flame',   hex: 0xff3b30 }, { name: 'Liquid Silver',   hex: 0xe8eef5 }, { name: 'Sunset Orange',   hex: 0xff7b24 },
  { name: 'Neon Lime',       hex: 0xa6ff2e }, { name: 'Rose Pearl',      hex: 0xff9ec4 }, { name: 'Deep Indigo',     hex: 0x4b5cff },
  { name: 'Copper Glow',     hex: 0xe07a3c }, { name: 'Champagne',       hex: 0xf0d9a8 }, { name: 'Teal Pearl',      hex: 0x1fc7b0 },
  { name: 'Blood Orange',    hex: 0xff4d1a }, { name: 'Lilac',           hex: 0xc9a2ff }, { name: 'Graphite Pearl',  hex: 0x6b7480 },
  { name: 'Ocean Blue',      hex: 0x1f6fff }, { name: 'Pure Gold',       hex: 0xffc400 }, { name: 'Mint',            hex: 0x8cffd2 },
  { name: 'Ruby',            hex: 0xd4145a }, { name: 'Bronze',          hex: 0xc08a4a }, { name: 'Snow',            hex: 0xffffff },
];

export const TWO_TONE_MODES = [
  { id: 0, name: 'Single Colour',         cost: 0 },
  { id: 1, name: 'Roof & Pillars',        cost: 250 },
  { id: 2, name: 'Upper / Lower Split',   cost: 300 },
  { id: 3, name: 'Bonnet & Roof',         cost: 320 },
  { id: 4, name: 'Front / Rear Split',    cost: 300 },
  { id: 5, name: 'Front → Rear Gradient', cost: 420 },
  { id: 6, name: 'Top → Bottom Gradient', cost: 420 },
  // (v1.2.6) the fades are laid over the car's own length and height, and blended in a perceptual colour space
  { id: 7, name: 'Diagonal Fade',         cost: 460 },
  { id: 8, name: 'Shadow Fade (Ends)',    cost: 460 },
];

// (v1.2.6) what the body kit and the spoiler are finished in: by default the car's own paint, the same colour, finish,
// two-tone and fade as the body (bodyKits.js, vehicles.js kitPaintMaterial)
export const KIT_PAINTS = [
  { id: 0, name: 'Body Colour',      cost: 0,   desc: 'Sprayed to match the car: colour, finish and two-tone' },
  { id: 1, name: 'Carbon Accents',   cost: 350, desc: 'Body-colour panels, carbon lips, splitter and diffuser' },
  { id: 2, name: 'Full Carbon',      cost: 650, desc: 'Every kit part in bare gloss carbon weave' },
  { id: 3, name: 'Gloss Black',      cost: 180, desc: 'Piano black kit and wing' },
  { id: 4, name: 'Secondary Colour', cost: 220, desc: 'Kit and wing in the two-tone colour' },
];

// (v1.2.6) the rim's outer lip, finished on its own (the barrel and step of a multi-piece wheel)
export const RIM_LIPS = [
  { id: 0, name: 'Matched Lip',     cost: 0 },
  { id: 1, name: 'Polished Lip',    cost: 180 },
  { id: 2, name: 'Gloss Black Lip', cost: 160 },
  { id: 3, name: 'Gold Lip',        cost: 220 },
  { id: 4, name: 'Body Colour Lip', cost: 200 },
  { id: 5, name: 'Chrome Lip',      cost: 240 },
];

export const RIM_STYLES = [
  { id: 0, name: 'Stock Rims',       design: -1, rim: 0,    cost: 0 },
  { id: 1, name: '5-Spoke Sport',    design: 0,  rim: 0.72, cost: 300 },
  { id: 2, name: '10-Spoke Mesh',    design: 1,  rim: 0.74, cost: 380 },
  { id: 3, name: '8-Spoke Deep',     design: 2,  rim: 0.70, cost: 340 },
  { id: 4, name: 'Forged Y-Spoke',   design: 3,  rim: 0.76, cost: 480 },
  { id: 5, name: 'Multi-Spoke Drift',design: 4,  rim: 0.74, cost: 520 },
  // (v0.91) designs 5.. are described by carModel.js RIM_DESIGNS (spokes, width, twist, taper, split, mesh, holes)
  { id: 6,  name: 'Turbine Fan',      design: 5,  rim: 0.76, cost: 560 },
  { id: 7,  name: 'Split 5-Spoke',    design: 6,  rim: 0.75, cost: 520 },
  { id: 8,  name: 'Aero Disc',        design: 7,  rim: 0.74, cost: 600 },
  { id: 9,  name: 'Cross Mesh',       design: 8,  rim: 0.76, cost: 640 },
  { id: 10, name: 'Star 6',           design: 9,  rim: 0.74, cost: 420 },
  { id: 11, name: 'Directional 7',    design: 10, rim: 0.76, cost: 580 },
  { id: 12, name: 'Deep Dish 4',      design: 11, rim: 0.66, cost: 500 },
  { id: 13, name: 'Concave 20',       design: 12, rim: 0.77, cost: 700 },
  { id: 14, name: 'Steelie',          design: 13, rim: 0.70, cost: 180 },
  { id: 15, name: 'Twin 6-Spoke',     design: 14, rim: 0.76, cost: 560 },
  { id: 16, name: 'Rally 6',          design: 15, rim: 0.72, cost: 460 },
  // (v1.2.6) custom wheels after the classics of the aftermarket (generic designs, no maker's marks): the cross-laced
  // mesh on a bolted two-piece lip, the race turbofan disc, the wire wheel, the slotted muscle-car dish, the tapered
  // five-spoke drag wheel, the eight-spoke rally wheel, the stepped-lip three-piece, the forged race six-spoke, and the
  // current concave split-spoke, floating-spoke and directional forged faces
  { id: 17, name: 'Lattice Mesh 2-Piece', design: 16, rim: 0.80, cost: 820 },
  { id: 18, name: 'Race Turbofan',        design: 17, rim: 0.78, cost: 760 },
  { id: 19, name: 'Laced Wire',           design: 18, rim: 0.76, cost: 900 },
  { id: 20, name: 'Muscle 5-Slot',        design: 19, rim: 0.72, cost: 520 },
  { id: 21, name: 'Drag Torque 5',        design: 20, rim: 0.74, cost: 560 },
  { id: 22, name: 'Classic 8-Spoke Rally', design: 21, rim: 0.70, cost: 480 },
  { id: 23, name: 'Stepped Lip 3-Piece',  design: 22, rim: 0.80, cost: 980 },
  { id: 24, name: 'Forged Race 6',        design: 23, rim: 0.78, cost: 760 },
  { id: 25, name: 'Concave Split 10',     design: 24, rim: 0.80, cost: 880 },
  { id: 26, name: 'Floating Spoke 5',     design: 25, rim: 0.80, cost: 840 },
  { id: 27, name: 'Directional Blade 10', design: 26, rim: 0.80, cost: 860 },
  { id: 28, name: 'Deep Dish Banana 4',   design: 27, rim: 0.70, cost: 640 },
];

// Performance and protection upgrades (v0.88): every category a ladder of named parts, each with what it does.
// `stages[0]` is the factory part. The first five keep their 0..5 levels (saved games, racing.js, carPhysics.js).
export const TUNE_UPGRADES = [
  { key: 'engine', name: 'Engine', icon: '⚡', tag: '+POWER', stages: ['Stock', 'ECU Remap', 'Sport Intake', 'Forged Block', 'Twin-Turbo', 'Race Spec'], costs: [0, 400, 850, 1500, 2400, 3800],
    desc: ['Factory engine management', 'Remapped fuel and ignition: +9% power', 'Cold-air intake and ported head: +18% power', 'Forged pistons and rods take more boost: +27% power', 'Twin-turbo conversion: +36% power, revs higher', 'Fully built race engine: +45% power, 750 rpm more'] },
  { key: 'exhaust', name: 'Exhaust', icon: '🔥', tag: '+SOUND', stages: ['Stock', 'Sport Box', 'Cat-Back', 'Titanium Dual', 'Straight Pipe', 'Inconel Race'], costs: [0, 280, 600, 1100, 1750, 2600],
    desc: ['Quiet factory system', 'Freer-flowing back box, a deeper note', 'Stainless cat-back system: louder, +11% power', 'Lightweight titanium twin exits', 'Straight-through pipes: loud, pops and bangs', 'Inconel race manifold and pipes: +27% power'] },
  { key: 'transmission', name: 'Transmission', icon: '⚙️', tag: '+ACCEL', stages: ['Stock', 'Street', 'Sport', 'Race', 'Sequential'], costs: [0, 500, 1100, 1900, 3200],
    desc: ['Factory gearbox', 'Short-shift kit and uprated clutch', 'Close-ratio sport gearbox', 'Race gearbox with a lightened flywheel', 'Sequential dog-box: an extra gear, instant shifts'] },
  { key: 'turbo', name: 'Turbo', icon: '🌀', tag: '+BOOST', stages: ['None', 'Turbo Tuning'], costs: [0, 2500],
    desc: ['Naturally aspirated', 'Turbocharger with intercooler and blow-off valve: +14% power'] },
  { key: 'suspension', name: 'Suspension', icon: '🔧', tag: '+HANDLING', stages: ['Stock', 'Lowered', 'Street', 'Sport', 'Competition', 'Active Race'], costs: [0, 320, 700, 1250, 2000, 3100],
    desc: ['Factory springs and dampers', 'Lowering springs: sits lower, corners flatter', 'Uprated street dampers', 'Adjustable sport coilovers', 'Competition coilovers and anti-roll bars', 'Active race suspension: lowest and flattest'] },
  { key: 'brakes', name: 'Brakes', icon: '🛑', tag: '+STOPPING', stages: ['Stock', 'Street', 'Sport', '6-Pot Big Brake', 'Carbon-Ceramic', 'Race'], costs: [0, 300, 650, 1150, 1900, 2900],
    desc: ['Factory brakes', 'Grooved discs and fast-road pads', 'Sport calipers and braided lines', 'Six-piston big brake kit', 'Carbon-ceramic discs: no fade', 'Full race brakes: shortest stops'] },
  { key: 'tyres', name: 'Tyres', icon: '🛞', tag: '+GRIP', stages: ['Stock', 'Street Grip', 'Sport Compound', 'Semi-Slick', 'Track Cup', 'Race Slicks'], costs: [0, 320, 680, 1200, 1950, 2950],
    desc: ['Economy tyres', 'Grippier road tyres', 'Sport compound', 'Road-legal semi-slicks', 'Track-day cup tyres', 'Race slicks: most grip, shortest stops'] },
  { key: 'weight', name: 'Weight Reduction', icon: '🪶', tag: '-KG', stages: ['Stock', 'Stripped Interior', 'Carbon Panels', 'Full Race Shell'], costs: [0, 600, 1400, 2600],
    desc: ['Full trim and kit', 'Rear seats and sound deadening out: -4%', 'Carbon bonnet, boot and doors: -8%', 'Seam-welded race shell: -12%'] },
  // (v1.7.9) nitrous for the street: B or Circle in your own car, any time, not only in a race (streetNos.js). The
  // bottle fills itself again between shots
  { key: 'nitrous', name: 'Nitrous', icon: '🧪', tag: '+NOS', stages: ['None', 'Single Shot Kit', 'Twin Bottles', 'Direct Port'], costs: [0, 1800, 3200, 5200],
    desc: ['No nitrous', 'A 10 lb bottle in the boot: a 2.5 s shot, full again in 30 s', 'Twin bottles: a 3.5 s shot, full again in 24 s', 'Direct-port injection: a harder 4.5 s shot, full again in 18 s'] },
  { key: 'armour', name: 'Armour', icon: '🛡️', tag: '+TOUGH', stages: ['None', 'Armour 20%', 'Armour 40%', 'Armour 60%', 'Armour 80%', 'Armour 100%'], costs: [0, 500, 1000, 1750, 2750, 4000],
    desc: ['No armour', 'Takes 15% less damage', 'Takes 30% less damage', 'Takes 45% less damage', 'Takes 60% less damage', 'Takes 75% less damage (a little heavier)'] },
];
// highest level of each upgrade
export const TUNE_MAX = Object.fromEntries(TUNE_UPGRADES.map(u => [u.key, u.stages.length - 1]));
// how much of a hit a car takes with its armour (1 = all of it)
export const armourK = v => 1 - 0.15 * Math.max(0, Math.min(5, (v?.tune && typeof v.tune === 'object' ? v.tune.armour | 0 : 0)));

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
  // (the plate's own shape, 520 x 112 mm, at 1 px a millimetre: the lettering isn't stretched or squashed on the car)
  const W = 520, H = 112, cv = document.createElement('canvas');
  cv.width = W; cv.height = H;
  const ctx = cv.getContext('2d');
  if (!ctx) return null;
  ctx.fillStyle = isRear ? st.rearBg : st.frontBg;
  ctx.fillRect(0, 0, W, H);
  // a thin dark edge, as a pressed plate's rim
  ctx.strokeStyle = 'rgba(0,0,0,0.45)';
  ctx.lineWidth = 6;
  ctx.strokeRect(3, 3, W - 6, H - 6);
  // the UK / EV / 4D side band
  let x0 = 14, x1 = W - 14;
  if (st.band) {
    ctx.fillStyle = st.band;
    ctx.fillRect(6, 6, 50, H - 12);
    ctx.fillStyle = '#ffffff';
    ctx.font = '800 22px GCSans,system-ui,sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(st.bandText || 'UK', 31, H - 30);
    x0 = 64;
  }
  // the registration, as big as it'll go inside the plate (shrunk to fit, never cut off at an edge)
  const label = formatPlateText(text) || 'GC 24 PRO';
  ctx.fillStyle = st.fg;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  let size = 80;
  const font = s => `900 ${s}px "Arial Narrow","Roboto Condensed",system-ui,sans-serif`;
  ctx.font = font(size);
  const room = x1 - x0, wide = ctx.measureText(label).width;
  if (wide > room) { size = Math.max(40, Math.floor(size * room / wide)); ctx.font = font(size); }
  ctx.fillText(label, (x0 + x1) / 2, H / 2 + 3, room);
  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  return tex;
}

export function defaultTune() {
  return Object.fromEntries(TUNE_UPGRADES.map(u => [u.key, 0]));
}

export function sanitizeTune(t) {
  if (!t || typeof t !== 'object') return null;
  const out = {};
  let any = false;
  for (const u of TUNE_UPGRADES) {
    const v = t[u.key];
    out[u.key] = Math.max(0, Math.min(u.stages.length - 1, (typeof v === 'number' && Number.isFinite(v)) ? (v | 0) : 0));
    if (out[u.key]) any = true;
  }
  return any ? out : null;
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
  { id: 8, name: 'Matte Black',  hex: 0x1e1f22, rgb: [0.03, 0.03, 0.035], metal: 0.10, rough: 0.70, cost: 220 },
  { id: 9, name: 'Electric Blue', hex: 0x1f6fff, rgb: [0.03, 0.16, 0.85], metal: 0.55, rough: 0.22, cost: 280 },
  { id: 10, name: 'Lime Green',  hex: 0x7ce018, rgb: [0.20, 0.75, 0.02], metal: 0.45, rough: 0.24, cost: 280 },
  { id: 11, name: 'Candy Purple', hex: 0x7a28c8, rgb: [0.19, 0.02, 0.58], metal: 0.60, rough: 0.20, cost: 300 },
  // (v0.91)
  { id: 12, name: 'Bronze Gold',     hex: 0xb8863a, rgb: [0.48, 0.25, 0.04], metal: 0.86, rough: 0.24, cost: 300 },
  { id: 13, name: 'Rose Gold',       hex: 0xd49a8e, rgb: [0.66, 0.32, 0.27], metal: 0.86, rough: 0.20, cost: 320 },
  { id: 14, name: 'Anodised Red',    hex: 0xb0101c, rgb: [0.44, 0.005, 0.012], metal: 0.80, rough: 0.18, cost: 300 },
  { id: 15, name: 'Candy Blue',      hex: 0x1440c8, rgb: [0.007, 0.05, 0.58], metal: 0.78, rough: 0.16, cost: 300 },
  { id: 16, name: 'Teal',            hex: 0x139a94, rgb: [0.007, 0.32, 0.29], metal: 0.55, rough: 0.22, cost: 280 },
  { id: 17, name: 'Fluoro Orange',   hex: 0xff5f00, rgb: [1.0, 0.11, 0.0], metal: 0.30, rough: 0.24, cost: 280 },
  { id: 18, name: 'Racing Yellow',   hex: 0xf5c400, rgb: [0.91, 0.55, 0.0], metal: 0.35, rough: 0.22, cost: 280 },
  { id: 19, name: 'Hot Pink',        hex: 0xff2f92, rgb: [1.0, 0.03, 0.29], metal: 0.40, rough: 0.22, cost: 280 },
  { id: 20, name: 'Polished Alloy',  hex: 0xd8dde2, rgb: [0.70, 0.73, 0.76], metal: 0.95, rough: 0.12, cost: 260 },
  { id: 21, name: 'Satin Grey',      hex: 0x6a6f76, rgb: [0.14, 0.16, 0.18], metal: 0.55, rough: 0.48, cost: 220 },
  { id: 22, name: 'Brushed Titanium', hex: 0x8a8f94, rgb: [0.25, 0.27, 0.29], metal: 0.90, rough: 0.34, cost: 320 },
  { id: 23, name: 'Matte White',     hex: 0xe8eaec, rgb: [0.80, 0.82, 0.84], metal: 0.05, rough: 0.72, cost: 240 },
  { id: 24, name: 'Black Chrome',    hex: 0x2a2d31, rgb: [0.04, 0.045, 0.05], metal: 0.98, rough: 0.08, cost: 380 },
  { id: 25, name: 'Mint Green',      hex: 0x52d6a0, rgb: [0.08, 0.67, 0.36], metal: 0.40, rough: 0.22, cost: 280 },
  // (v1.2.6) special finishes (`mode`, carModel.js wheelMaterial): 1 machined (a bright cut face over painted pockets
  // and spoke sides), 2 neo-chrome (an oil-slick sweep of colour with the angle), 3 the car's own paint, 4 the car's
  // two-tone colour, 5 candy over chrome (a deep tint with chrome under it)
  { id: 26, name: 'Machined Black',    hex: 0x16171a, rgb: [0.02, 0.021, 0.024], metal: 0.4, rough: 0.2, cost: 360, mode: 1 },
  { id: 27, name: 'Machined Gunmetal', hex: 0x4a4f57, rgb: [0.12, 0.13, 0.15], metal: 0.7, rough: 0.26, cost: 360, mode: 1 },
  { id: 28, name: 'Machined Red',      hex: 0xa8121c, rgb: [0.4, 0.01, 0.015], metal: 0.5, rough: 0.2, cost: 380, mode: 1 },
  { id: 29, name: 'Body Colour',       hex: 0xffffff, rgb: [0.8, 0.8, 0.8], metal: 0.45, rough: 0.2, cost: 320, mode: 3 },
  { id: 30, name: 'Two-Tone Colour',   hex: 0x888888, rgb: [0.3, 0.3, 0.3], metal: 0.45, rough: 0.2, cost: 320, mode: 4 },
  { id: 31, name: 'Neo Chrome',        hex: 0x6a3cc8, rgb: [0.5, 0.3, 0.6], metal: 0.97, rough: 0.08, cost: 520, mode: 2 },
  { id: 32, name: 'Candy Red Chrome',  hex: 0xc0101c, rgb: [0.55, 0.004, 0.01], metal: 0.95, rough: 0.07, cost: 480, mode: 5 },
  { id: 33, name: 'Candy Green Chrome', hex: 0x10a040, rgb: [0.006, 0.36, 0.05], metal: 0.95, rough: 0.07, cost: 480, mode: 5 },
  { id: 34, name: 'Gold Chrome',       hex: 0xe8b84a, rgb: [0.8, 0.52, 0.12], metal: 0.98, rough: 0.06, cost: 520 },
  { id: 35, name: 'Matte Bronze',      hex: 0x7a5030, rgb: [0.27, 0.15, 0.06], metal: 0.6, rough: 0.6, cost: 300 },
  { id: 36, name: 'Hyper Silver',      hex: 0x9aa0a8, rgb: [0.36, 0.38, 0.41], metal: 0.92, rough: 0.16, cost: 340 },
  { id: 37, name: 'Satin Black',       hex: 0x1a1b1e, rgb: [0.022, 0.023, 0.026], metal: 0.25, rough: 0.45, cost: 220 },
];

export const WINDOW_TINTS = [
  { id: 0, name: 'Stock Glass', val: 0.0,  cost: 0 },
  { id: 1, name: 'Light Smoke', val: 0.35, cost: 120 },
  { id: 2, name: 'Dark Smoke',  val: 0.68, cost: 220 },
  { id: 3, name: 'Limo Black',  val: 0.96, cost: 320 },
  { id: 4, name: 'Pure Black',  val: 0.99, cost: 380 },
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
  { id: 11, name: 'Mint Glow',      hex: 0x3dffb0, cost: 450 },
  { id: 12, name: 'Lava Orange',    hex: 0xff3d00, cost: 450 },
  { id: 13, name: 'Royal Violet',   hex: 0x6a00ff, cost: 450 },
  { id: 14, name: 'Lemon Yellow',   hex: 0xf5ff1a, cost: 450 },
  { id: 15, name: 'Ultra Blue',     hex: 0x2040ff, cost: 450 },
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

// Liveries & stripes, sprayed in the secondary colour (shader: customBodyNodes)
export const STRIPE_MODES = [
  { id: 0, name: 'No Livery',          cost: 0 },
  { id: 1, name: 'Twin Le Mans',       cost: 340 },
  { id: 2, name: 'Side Speed Line',    cost: 280 },
  { id: 3, name: 'Offset Rally Stripe', cost: 320 },
  { id: 4, name: 'Bonnet Blackout',    cost: 260 },
  { id: 5, name: 'Pinstripe',          cost: 220 },
  { id: 6, name: 'Chequered Roof',     cost: 420 },
  { id: 7, name: 'Splinter Camo',      cost: 650 },
  { id: 8, name: 'Tiger Stripes',      cost: 600 },
  { id: 9, name: 'Lower Fade',         cost: 380 },
];

export const HEADLIGHT_TINTS = [
  { id: 0, name: 'OEM Warm',      hex: 0xfff4dd, cost: 0 },
  { id: 1, name: 'Ice Xenon',     hex: 0xc8ebff, cost: 240 },
  { id: 2, name: 'Rally Yellow',  hex: 0xffd23a, cost: 260 },
  { id: 3, name: 'Cyber Blue',    hex: 0x38a8ff, cost: 300 },
  { id: 4, name: 'Demon Red',     hex: 0xff3040, cost: 360 },
  { id: 5, name: 'Emerald Green', hex: 0x30ff80, cost: 320 },
  { id: 6, name: 'Purple Haze',   hex: 0xb040ff, cost: 340 },
];

// (v1.7.9) the colour of the smoke off your tyres when they spin or slide (skidmarks.js); 'mix' puffs red, white and blue
export const TYRE_SMOKES = [
  { id: 0, name: 'Stock White', hex: 0xc7c7cc, cost: 0 },
  { id: 1, name: 'Black', hex: 0x1a1a1c, cost: 300 },
  { id: 2, name: 'Red', hex: 0xff2a2a, cost: 400 },
  { id: 3, name: 'Orange', hex: 0xff7a1a, cost: 400 },
  { id: 4, name: 'Yellow', hex: 0xffe02a, cost: 400 },
  { id: 5, name: 'Lime', hex: 0x6dff2a, cost: 400 },
  { id: 6, name: 'Blue', hex: 0x2a7aff, cost: 400 },
  { id: 7, name: 'Purple', hex: 0xa040ff, cost: 400 },
  { id: 8, name: 'Pink', hex: 0xff4fb0, cost: 400 },
  { id: 9, name: 'Union Jack', hex: null, mix: [0xe02030, 0xf2f2f2, 0x1e46c8], cost: 650 },
];
// (v1.7.9) the horn (audio.js customHorn): each a little synthesiser patch, the stock one the car's own recording
export const HORN_STYLES = [
  { id: 0, name: 'Stock Horn', cost: 0 },
  { id: 1, name: 'Sports Twin-Tone', cost: 250, notes: [[659, 523]], wave: 'square', len: 0 },
  { id: 2, name: 'Truck Air Horn', cost: 450, notes: [[185, 233, 277]], wave: 'sawtooth', len: 0 },
  { id: 3, name: 'Clown', cost: 300, notes: [[880], [660]], wave: 'triangle', len: 0.14 },
  { id: 4, name: 'Jingle', cost: 600, notes: [[523], [659], [784], [1047], [784], [1047]], wave: 'square', len: 0.12 },
  { id: 5, name: 'Low Rumble', cost: 350, notes: [[110, 138]], wave: 'sawtooth', len: 0 },
  { id: 6, name: 'Two-Note Fanfare', cost: 500, notes: [[392, 494], [523, 659]], wave: 'sawtooth', len: 0.22 },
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
    kit: 0,
    stance: 0,
    stripe: 0,
    headlight: 0,
    kitPaint: 0,
    rimLip: 0,
    smoke: 0,
    horn: 0,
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
    kit: Math.max(0, Math.min(5, num(c.kit, 0) | 0)),   // (bodyKits.js KIT_STYLES; 5: the car's own signature kit)
    stance: Math.max(0, Math.min(STANCE_MODES.length - 1, num(c.stance, 0) | 0)),
    stripe: Math.max(0, Math.min(STRIPE_MODES.length - 1, num(c.stripe, 0) | 0)),
    headlight: Math.max(0, Math.min(HEADLIGHT_TINTS.length - 1, num(c.headlight, 0) | 0)),
    kitPaint: Math.max(0, Math.min(KIT_PAINTS.length - 1, num(c.kitPaint, 0) | 0)),
    rimLip: Math.max(0, Math.min(RIM_LIPS.length - 1, num(c.rimLip, 0) | 0)),
    smoke: Math.max(0, Math.min(TYRE_SMOKES.length - 1, num(c.smoke, 0) | 0)),
    horn: Math.max(0, Math.min(HORN_STYLES.length - 1, num(c.horn, 0) | 0)),
  };
}

// ------------------------------------------------------------------ 16-slot GPU DataTexture table (v0.80 WebGPU fix)
// Uses 1 tiny 16x3 RGBA8 DataTexture (192 bytes) instead of 3 uniformArrays so vehicleMaterial stays strictly
// inside Android WebGPU's BindGroupLayout uniform/storage buffer limits!
export const CUSTOM_SLOTS = 16;
// (v1.2.6) 16x4: row 0 the two-tone colour and pattern, 1 the pearl colour and finish, 2 tint, rim paint, livery and
// rim lip, 3 the car's own paint (for body-colour rims) and its kit finish. The colours are stored as sRGB bytes and
// decoded in the shader: stored linear (as they were), a dark colour lost nearly all its precision (0x121316 came
// out as 2/255) and a fade into it banded and went muddy.
export const CUSTOM_ROWS = 4;
const custData = new Uint8Array(CUSTOM_SLOTS * CUSTOM_ROWS * 4);
export const custTex = new THREE.DataTexture(custData, CUSTOM_SLOTS, CUSTOM_ROWS, THREE.RGBAFormat, THREE.UnsignedByteType);
custTex.minFilter = THREE.NearestFilter;
custTex.magFilter = THREE.NearestFilter;
custTex.generateMipmaps = false;
custTex.needsUpdate = true;

let _nextSlot = 1;

export function resetCustomSlots() {
  _nextSlot = 1;
}

const byte = v => Math.max(0, Math.min(255, Math.round(v * 255)));
// (a hex colour's sRGB bytes)
export const srgbBytes = hex => [(hex >> 16) & 255, (hex >> 8) & 255, hex & 255];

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
  setPx(0, ...srgbBytes(c.secondary ?? 0x121316), (c.twoTone || 0) & 255);
  setPx(1, ...srgbBytes(c.pearl ?? 0x2ef2ff), (c.finish || 0) & 255);
  const tintVal = WINDOW_TINTS[c.tint || 0]?.val ?? 0;
  setPx(2, byte(tintVal), (c.wheel || 0) & 255, (c.stripe || 0) & 255, (c.rimLip || 0) & 255);
  setPx(3, ...srgbBytes(v.paint ?? c.paint ?? 0xe8e8e8), (c.kitPaint || 0) & 255);
  return slot;
}

// sRGB to linear, in the shader (the exact curve)
export const srgbToLinear = c => mix(c.div(12.92), pow(c.add(0.055).div(1.055).max(0), vec3(2.4)), step(vec3(0.04045), c));
// (v1.2.6) mix two linear colours through OKLab, the way the eye sees colour: a fade from red into black or blue
// passes through deep red and violet, not the dull brown-grey a straight RGB mix gives at its middle
const cbrt = x => pow(x.max(0), float(1 / 3));
function toOklab(c) {
  const l = cbrt(dot(c, vec3(0.4122214708, 0.5363325363, 0.0514459929)));
  const m = cbrt(dot(c, vec3(0.2119034982, 0.6806995451, 0.1073969566)));
  const s = cbrt(dot(c, vec3(0.0883024619, 0.2817188376, 0.6299787005)));
  const lms = vec3(l, m, s);
  return vec3(dot(lms, vec3(0.2104542553, 0.7936177850, -0.0040720468)), dot(lms, vec3(1.9779984951, -2.4285922050, 0.4505937099)), dot(lms, vec3(0.0259040371, 0.7827717662, -0.8086757660)));
}
function fromOklab(k) {
  const l = dot(k, vec3(1, 0.3963377774, 0.2158037573)), m = dot(k, vec3(1, -0.1055613458, -0.0638541728)), s = dot(k, vec3(1, -0.0894841775, -1.2914855480));
  const lms = vec3(l.mul(l).mul(l), m.mul(m).mul(m), s.mul(s).mul(s));
  return vec3(dot(lms, vec3(4.0767416621, -3.3077115913, 0.2309699292)), dot(lms, vec3(-1.2684380046, 2.6097574011, -0.3413193965)), dot(lms, vec3(-0.0041960863, -0.7034186147, 1.7076147010))).max(0);
}
export const paintMix = (a, b, t) => fromOklab(mix(toOklab(a), toOklab(b), t));

// Shared TSL helper for two-tone mask + racing stripes + pearlescent + finish parameters on any car body.
// `slotF`: float slot index (0 = stock, 1..15 = customised).
// `lp`: model-space position (+x forward, +y up, z across).
// `beltY`, `roofY`, `halfW`: approximate car dimensions in model space; `halfL` half its length (the fades run over
// the car's own length, v1.2.6), `sillY` the bottom of the body's side.
export function customBodyNodes(slotF, lp, normalW, beltY, roofY, halfW, halfL = float(2.25), sillY = float(0.3)) {
  const u = slotF.clamp(0, CUSTOM_SLOTS - 1).add(0.5).div(CUSTOM_SLOTS);
  const A = texture(custTex, vec2(u, float(1 / 8)));
  const B = texture(custTex, vec2(u, float(3 / 8)));
  const C = texture(custTex, vec2(u, float(5 / 8)));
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
  // (v1.2.6) the fades run over the car's own length and height (they ran over a fixed 3.8 m and from a fixed 28 cm,
  // so a long car's nose and tail were solid colour and a short one's fade was cut off), on an eased curve with a
  // fine dither so they don't band; the colours meet in OKLab (paintMix)
  const dith = fract(sin(dot(lp.mul(431.7), vec3(12.9898, 78.233, 37.719))).mul(43758.5453)).sub(0.5).mul(0.018);
  const ease = t => { const c = t.clamp(0, 1); return c.mul(c).mul(c.mul(c.mul(6).sub(15)).add(10)); };   // (smootherstep)
  const ux = halfL.sub(lp.x).div(halfL.mul(2)).add(dith);                        // 0 at the nose, 1 at the tail
  const uy = roofY.sub(lp.y).div(roofY.sub(sillY).max(0.3)).add(dith);           // 0 at the roof, 1 at the sills
  const mGradX = ease(ux.sub(0.12).div(0.76));
  const mGradY = ease(uy.sub(0.06).div(0.9));
  const mDiag = ease(ux.mul(0.6).add(uy.mul(0.55)).sub(0.12).div(0.95));
  const mEnds = ease(abs(ux.sub(0.5)).mul(2).sub(0.25).div(0.75));

  const isM1 = step(0.5, mode).mul(step(mode, 1.5));
  const isM2 = step(1.5, mode).mul(step(mode, 2.5));
  const isM3 = step(2.5, mode).mul(step(mode, 3.5));
  const isM4 = step(3.5, mode).mul(step(mode, 4.5));
  const isM5 = step(4.5, mode).mul(step(mode, 5.5));
  const isM6 = step(5.5, mode).mul(step(mode, 6.5));
  const isM7 = step(6.5, mode).mul(step(mode, 7.5));
  const isM8 = step(7.5, mode);
  // Liveries in the secondary colour (STRIPE_MODES): 1 twin Le Mans, 2 side speed line, 3 offset rally stripe,
  // 4 bonnet blackout, 5 pinstripe, 6 chequered roof, 7 splinter camo, 8 tiger stripes, 9 lower fade
  const az = abs(lp.z);
  const isS = k => step(k - 0.5, stripe).mul(step(stripe, k + 0.5));
  const upper = smoothstep(beltY.mul(0.78), beltY.mul(0.9), lp.y);
  const sLeMans = isS(1).mul(step(0.04, az)).mul(step(az, 0.22));
  const sSide = isS(2).mul(step(halfW.mul(0.72), az)).mul(smoothstep(0.32, 0.36, lp.y)).mul(smoothstep(0.56, 0.52, lp.y));
  const sRally = isS(3).mul(step(0.10, lp.z)).mul(step(lp.z, 0.36)).mul(upper);
  const sBonnet = isS(4).mul(step(0.55, lp.x)).mul(upper).mul(step(az, halfW.mul(0.78)));
  const sPin = isS(5).mul(step(halfW.mul(0.7), az)).mul(smoothstep(0.012, 0.0, abs(lp.y.sub(beltY.mul(0.86)))));
  const cx = step(0.5, fract(lp.x.mul(2.2))), cz = step(0.5, fract(lp.z.mul(2.2)));
  const chk = cx.add(cz).sub(cx.mul(cz).mul(2));   // chequers: one square wave XOR the other
  const sChk = isS(6).mul(mRoof).mul(chk);
  // camo: angular splinter patches from quantised value noise of the body position
  const cell = vec2(lp.x.mul(2.6).add(lp.y.mul(1.3)), lp.z.mul(2.6).sub(lp.y.mul(0.9)));
  const camoN = fract(sin(dot(cell.floor(), vec2(12.9898, 78.233))).mul(43758.5453));
  const camoN2 = fract(sin(dot(cell.mul(1.9).add(3.7).floor(), vec2(39.346, 11.135))).mul(24634.6345));
  const sCamo = isS(7).mul(step(0.55, camoN).max(step(0.72, camoN2)));
  const tig = sin(lp.x.mul(9.0).add(sin(lp.y.mul(7.0).add(lp.z.mul(3.0))).mul(1.6)));
  const sTiger = isS(8).mul(step(0.55, tig)).mul(step(0.18, lp.y));
  const sFade = isS(9).mul(smoothstep(beltY.mul(0.62), beltY.mul(0.22), lp.y));
  const livery = sLeMans.add(sSide).add(sRally).add(sBonnet).add(sPin).add(sChk).add(sCamo).add(sTiger).add(sFade);
  const twoToneMix = isM1.mul(mRoof).add(isM2.mul(mSplit)).add(isM3.mul(mTop)).add(isM4.mul(mRear)).add(isM5.mul(mGradX)).add(isM6.mul(mGradY)).add(isM7.mul(mDiag)).add(isM8.mul(mEnds)).add(livery).min(1).mul(isCust);

  // Finish IDs: 0 gloss, 1 metallic, 2 pearlescent, 3 matte, 4 satin, 5 chrome, 6 candy, 7 chameleon,
  // 8 brushed metal, 9 carbon fibre, 10 frosted metallic
  const isF = k => step(k - 0.5, fin).mul(step(fin, k + 0.5));
  const f1 = isF(1), f2 = isF(2), f3 = isF(3), f4 = isF(4), f5 = isF(5), f6 = isF(6), f7 = isF(7), f8 = isF(8), f9 = isF(9), f10 = isF(10);
  const f11 = isF(11), f12 = isF(12), f13 = isF(13), f14 = isF(14);   // (v0.91) metal flake, liquid metal, satin metallic, holographic

  const rough = float(0.24).add(f1.mul(-0.02)).add(f2.mul(-0.05)).add(f3.mul(0.52)).add(f4.mul(0.20)).add(f5.mul(-0.14))
    .add(f6.mul(-0.12)).add(f7.mul(-0.06)).add(f8.mul(0.10)).add(f9.mul(0.06)).add(f10.mul(0.34))
    .add(f11.mul(-0.04)).add(f12.mul(-0.20)).add(f13.mul(0.14)).add(f14.mul(-0.08));
  const metal = float(0.14).add(f1.mul(0.40)).add(f2.mul(0.26)).add(f3.mul(-0.09)).add(f4.mul(0.14)).add(f5.mul(0.74))
    .add(f6.mul(0.48)).add(f7.mul(0.36)).add(f8.mul(0.81)).add(f9.mul(0.06)).add(f10.mul(0.56))
    .add(f11.mul(0.60)).add(f12.mul(0.84)).add(f13.mul(0.50)).add(f14.mul(0.50));
  const coat  = float(0.80).add(f1.mul(0.08)).add(f2.mul(0.14)).add(f3.mul(-0.80)).add(f4.mul(-0.62)).add(f5.mul(0.16))
    .add(f6.mul(0.20)).add(f7.mul(0.15)).add(f8.mul(-0.65)).add(f9.mul(0.10)).add(f10.mul(-0.75))
    .add(f11.mul(0.15)).add(f12.mul(0.18)).add(f13.mul(-0.50)).add(f14.mul(0.18));
  const coatRough = float(0.08).add(f3.mul(0.52)).add(f4.mul(0.26)).add(f5.mul(-0.04)).add(f6.mul(-0.05)).add(f8.mul(0.22)).add(f10.mul(0.42)).add(f13.mul(0.26)).add(f12.mul(-0.05));

  // Angle-dependent colour: pearlescent shimmer at grazing angles; chameleon flips right across the body
  const vDir = normalize(cameraPosition.sub(positionWorld));
  const ndv = max(dot(normalW, vDir), 0);
  const graze = float(1).sub(ndv);
  // carbon weave (2x2 twill from the body's own coordinates) and brushed-metal grain along the car
  const wu = lp.x.add(lp.y).mul(38.0), wv = lp.x.sub(lp.y).add(lp.z).mul(38.0);
  const weave = step(0.5, fract(wu.mul(0.5)).sub(fract(wv.mul(0.5))).abs()).mul(0.55).add(fract(wu).mul(0.25)).add(0.2);
  const grain = fract(sin(lp.y.mul(410.0).add(lp.z.mul(173.0))).mul(43758.5453)).mul(0.35).add(0.65);
  const carbonCol = mix(vec3(0.010, 0.011, 0.013), vec3(0.055, 0.058, 0.064), weave);
  // (v0.91) metal flake: coarse flakes, a few in each patch catching the light bright white; holographic: a rainbow
  // whose hue runs with the viewing angle and along the body
  const fq = lp.mul(260).floor(), flk = fract(sin(dot(fq, vec3(12.9898, 78.233, 37.719))).mul(43758.5453));
  const sparkle = step(0.9, flk).mul(fract(flk.mul(91.7)).mul(0.6).add(0.4));
  const hue = fract(graze.mul(1.4).add(lp.x.mul(0.22)).add(lp.y.mul(0.3)));
  const rainbow = vec3(cos(hue.mul(6.2832)), cos(hue.add(0.333).mul(6.2832)), cos(hue.add(0.667).mul(6.2832))).mul(0.5).add(0.5);
  const secCol = srgbToLinear(A.xyz), pearlRGB = srgbToLinear(B.xyz);
  const pearlCol = mix(mix(mix(mix(pearlRGB, carbonCol, f9), pearlRGB.mul(grain.mul(1.2)), f8), vec3(0.97), f11), rainbow, f14);
  const pearlFactor = pow(graze, 1.85).mul(0.72).mul(f2)
    .add(sparkle.mul(0.75).mul(f11))
    .add(graze.mul(0.55).add(0.35).mul(f14))
    .add(smoothstep(0.08, 0.75, graze).mul(0.96).mul(f7))
    .add(f9.mul(0.92))
    .add(f8.mul(0.55))
    .mul(isCust);

  return {
    isCust,
    secCol,
    twoToneMix,
    // the body's colour: its own paint and the two-tone colour met in OKLab (v1.2.6)
    mixPaint: base => paintMix(base, secCol, twoToneMix),
    pearlCol,
    pearlFactor,
    rough,
    metal,
    coat,
    coatRough,
    tint: C.x.mul(isCust),
    isChrome: f5.max(f8.mul(0.6)).mul(isCust),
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
  // (v0.90) a soft oval: an elliptical Gaussian centred under the car (the quad is 1.5 L x 1.75 W, so the car's
  // footprint is about 0.67 x 0.57 of it). Bright and even under the body, falling smoothly away round it, with no
  // corners anywhere, and faded to nothing well inside the quad's edge.
  const e = vec2(p.x.div(0.36), p.z.div(0.31));
  const r2 = dot(e, e);
  const core = exp(r2.mul(-1.6));
  const spill = exp(r2.sqrt().mul(-2.4)).mul(0.45);
  const edgeFade = smoothstep(0.5, 0.36, max(abs(p.x), abs(p.z)));
  const glow = max(core, spill).min(1.0).mul(edgeFade);

  // Rainbow Pulse mode (w > 0.5): smooth cycling spectrum around the car
  const phase = U.t.mul(1.8).add(p.x.mul(1.2));
  const rain = vec3(
    sin(phase).mul(0.5).add(0.5),
    sin(phase.add(2.094)).mul(0.5).add(0.5),
    sin(phase.add(4.188)).mul(0.5).add(0.5),
  );
  const finalCol = mix(col.xyz, rain, step(0.5, col.w));
  const boost = mix(float(0.55), float(0.8), U.night);   // (v1.7.11: softer, it glared)

  m.colorNode = finalCol.mul(boost);
  m.opacityNode = glow.mul(mix(float(0.5), float(0.62), U.night));
  return m;
}

// ------------------------------------------------------------------ Neon tubes (v0.89)
// The underglow kit itself: four glowing tubes under the sills and bumpers, in unit car space (length along x,
// width along z, both 1), placed on the sprung body so they ride with it. Shares the light pool's iNeon colours.
export function neonTubeGeometry() {
  const parts = [];
  const tube = (lx, lz, x, z) => { const g = new THREE.BoxGeometry(lx, 0.022, lz); g.translate(x, 0, z); parts.push(g); };
  tube(0.78, 0.012, 0, 0.44); tube(0.78, 0.012, 0, -0.44);      // sills
  tube(0.01, 0.66, 0.41, 0); tube(0.01, 0.66, -0.41, 0);        // under the bumpers
  const P = [], N = [];
  for (const g of parts) { const n = g.toNonIndexed(); P.push(...n.attributes.position.array); N.push(...n.attributes.normal.array); }
  const out = new THREE.BufferGeometry();
  out.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
  out.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3));
  return out;
}

export function neonTubeMaterial() {
  const m = new THREE.MeshBasicNodeMaterial({ fog: false });
  const col = attribute('iNeon', 'vec4');
  const p = positionGeometry;
  const phase = U.t.mul(1.8).add(p.x.mul(6.0));
  const rain = vec3(sin(phase).mul(0.5).add(0.5), sin(phase.add(2.094)).mul(0.5).add(0.5), sin(phase.add(4.188)).mul(0.5).add(0.5));
  m.colorNode = mix(col.xyz, rain, step(0.5, col.w)).mul(2.2).min(1.0).add(0.15);
  return m;
}
