// (v1.3.4) The car dealerships: sixteen round the county, of three kinds (dealerData.js), each on a plot that
// tools/world/place_dealers.mjs found beside a real road (dealerSites.js).
//   - Prestige & performance: a glass showroom under a floating roof, three cars on turntables inside and the rest on a
//     porcelain-tiled forecourt, the headline car (the W16 hypercar) up on a podium at the front. Pay by card.
//   - Approved used: a showroom and its preparation workshop behind a tarmac forecourt of everyday cars in painted bays.
//   - The back-street lot: a portakabin, chain-link, bunting and a row of tired old bangers. Cash only; you can haggle.
// The buildings are Blender models (tools/dealers/build_dealers.py, props/dealers/*.glb); the forecourt is laid here,
// on a plane fitted to the land (gently falling, as forecourts do, and never under the ground), with aprons down to
// the land round it and a ramp up to the showroom's level floor at its door. The forecourt, the floor, the turntables
// and the podium are decks (tiles.addDecks): you walk and drive on them. The walls, the fence and the street furniture
// are footprints (tiles.extraFootprints): you don't walk or drive through them.
//
// The cars for sale are parked cars (traffic.js) with a listing (forSale): you can't get in one until it's yours. Walk
// up to one and the prompt offers it (F / Enter / Triangle, or E, or the button); the buy panel shows the car (year,
// miles, colour, what it'll do) and its price, and browses the rest of the lot. Bought, it's yours as any car you've
// had (saved, the keys in it); a showroom car is brought round to the handover bay first. Each lot's stock is the
// same for everyone on the same game day and changes every few days (DEALER_TIERS restockDays); what you've bought is
// remembered (me.dealerSold) until the stock changes.
import * as THREE from 'three/webgpu';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { DEALER_PLOTS } from './dealerSites.js';
import { DEALER_TIERS, DEALER_SEEDS, CATALOGUE, rng, priceFor } from './dealerData.js';
import { MODELS } from './vehicles.js';
import { carRatings } from './carPhysics.js';
import { seatVehiclePose } from './drivingSurface.js';
import { cash, spend } from './food.js';
import { money } from './counter.js';

const BUILD_R = 640, DROP_R = 860;     // a dealer is built when the camera comes this near, taken down beyond
const SIDE_AP = 3.0, FRONT_AP = 1.4;   // the aprons round the forecourt: down (or up) to the land at the sides and the
                                       // back, and over the pavement to the road in front
const LIFT = 0.07;                     // the forecourt's least height over the ground under it
const REACH = 1.5;                     // how near a car you must be (from its sides) to look at it
const smooth = t => { t = Math.max(0, Math.min(1, t)); return t * t * (3 - 2 * t); };
const D2R = Math.PI / 180;

// each kind's layout in the lot's frame (x along the road, z away from it: the road is at -z; build_dealers.py uses the
// same). floor: the showroom's level plinth (the model's y = 0); ramps: where the forecourt rises to its doors; slots: the
// cars (a: degrees, 0 = nose to the road, + turns the nose towards +x; on: turntable / podium / floor / the forecourt);
// handover: where a showroom car is brought round to; walls: footprints [x0, z0, x1, z1, height] (the lamp columns,
// flagpoles and the like are found in the model itself: its fc_lamp*, fc_flag* nodes...)
const LAYOUT = {
  prestige: {
    glb: 'props/dealers/prestige.glb', court: 'prestige', edge: 0x2b2c2f,
    floor: { x0: -16.95, x1: 16.95, z0: 3.05, z1: 15.95 }, floorLift: 0.15,
    ramps: [{ x0: -2.6, x1: 2.6, z0: 0.2 }],
    podium: { x: -11.0, z: -9.6, r: 2.9, h: 0.32 },
    turntables: [[-10.2, 9.3], [0.0, 9.9], [10.2, 9.3]], ttR: 2.75, ttH: 0.1,
    slots: [
      { x: -11.0, z: -9.6, a: 32, on: 'podium', star: true },
      { x: -10.2, z: 9.3, a: 38, on: 'turn', inside: true }, { x: 0.0, z: 9.9, a: -28, on: 'turn', inside: true }, { x: 10.2, z: 9.3, a: -38, on: 'turn', inside: true },
      { x: -5.2, z: -10.6, a: -16 }, { x: 5.8, z: -10.6, a: 16 }, { x: 11.6, z: -10.6, a: 16 },
      { x: -12.8, z: -2.5, a: -10 }, { x: -7.2, z: -2.5, a: -10 }, { x: 7.2, z: -2.5, a: 10 }, { x: 12.8, z: -2.5, a: 10 },
    ],
    handover: { x: 0.8, z: -5.0, a: 0 },
    walls: [[-16.8, 3.2, -1.75, 3.7, 6], [1.75, 3.2, 16.8, 3.7, 6], [-16.8, 3.2, -16.35, 15.8, 6], [16.35, 3.2, 16.8, 15.8, 6], [-16.8, 15.35, 16.8, 15.8, 6],
      [11.4, 14.6, 14.9, 15.4, 1.1], [11.5, 12.5, 12.4, 14.6, 1.1], [12.4, 11.95, 14.9, 12.7, 1.1],   // (the reception desk)
      [-14.9, 11.4, -11.5, 12.4, 0.9], [-14.9, 13.9, -11.5, 14.9, 0.9], [-13.7, 12.65, -12.7, 13.65, 0.45],   // (the lounge)
      [-16.75, -15.2, -15.85, -12.8, 6.6], [-17.9, -11.25, -17.1, 2.9, 1.2], [17.1, -11.25, 17.9, 2.9, 1.2]],   // (the totem, the hedges)
  },
  motors: {
    glb: 'props/dealers/motors.glb', court: 'tarmac', edge: 0xb9b6ae, bays: true,
    floor: { x0: -19.8, x1: 19.8, z0: 2.75, z1: 13.8 }, floorLift: 0.12,
    ramps: [{ x0: -8.7, x1: -4.4, z0: 0.6 }, { x0: 7.5, x1: 11.5, z0: 0.4 }],   // (the showroom's door, the workshop's)
    slots: [
      { x: -14.5, z: 8.0, a: 32, on: 'floor', inside: true }, { x: -1.6, z: 8.3, a: -32, on: 'floor', inside: true },
      ...[-15.6, -12.0, -8.4, -4.8, 5.0, 8.6, 12.2, 15.8].map(x => ({ x, z: -10.5, a: 0 })),
      ...[-16.2, -12.6, -2.6, 1.0, 4.6, 13.8, 17.3].map(x => ({ x, z: -2.2, a: 0 })),
    ],
    handover: { x: 9.5, z: -1.6, a: 0 },
    walls: [[-19.8, 2.85, -8.2, 3.3, 5.6], [-4.9, 2.85, 7.3, 3.3, 6.6], [11.7, 2.85, 19.8, 3.3, 6.6], [-19.8, 2.85, -19.35, 13.8, 5.6], [19.35, 2.85, 19.8, 13.8, 6.6],
      [-19.8, 13.35, 19.8, 13.8, 6.6], [5.35, 3.0, 5.85, 13.6, 6.6], [0.5, 11.8, 4.7, 12.7, 1.1], [-17.4, 11.6, -15.6, 12.4, 0.8], [-12.4, 11.6, -10.6, 12.4, 0.8],
      [17.9, 11.7, 19.4, 13.4, 1.1], [7.3, 7.7, 7.9, 8.6, 4], [11.1, 7.7, 11.7, 8.6, 4], [-19.45, -14.3, -18.35, -10.9, 7.1]],
  },
  lot: {
    glb: 'props/dealers/lot.glb', court: 'lot', fence: true,
    slots: [
      { x: -10.2, z: -5.8, a: 0, star: true }, { x: -6.0, z: -5.8, a: 0 }, { x: -1.8, z: -5.8, a: 0 }, { x: 5.8, z: -5.8, a: 0 }, { x: 10.0, z: -5.8, a: 0 },
      { x: -10.2, z: 2.9, a: 0 }, { x: -6.0, z: 2.9, a: 0 }, { x: -1.8, z: 2.9, a: 0 }, { x: 2.4, z: 2.9, a: 0 },
    ],
    walls: [[5.9, 5.3, 13.3, 9.1, 3.0], [-13.35, -9.1, -9.85, -8.9, 2.7], [-13.0, 8.2, -11.7, 9.3, 0.9], [2.2, 8.4, 3.8, 9.6, 1.4], [-3.8, 8.6, -2.3, 9.7, 1.0]],
  },
};
const FENCE = { x: 13.9, zf: -9.7, zb: 9.9, h: 2.25 };
// (v1.7.1) the showrooms' glazing, drawn here (the model's own glass is left out) pane by pane, so that each can be shot
// out (or driven through, or blown in), and the entrance doors, which slide open for anyone coming. A pane runs from
// (a0, b0) to (a1, b1) in the lot's frame, y0..y1 over the floor; `wall`: it stops you while it's whole. `replace`: the
// walls (LAYOUT.walls) the panes stand in for; `solid`: what's left of those walls (the corners, the portal, the
// columns). `strip`: the model's frames across the doorway, taken out (a0, a1, b0, b1, y1)
const span = (lo, hi, cuts) => { const xs = [lo, ...cuts.filter(x => x > lo + 0.3 && x < hi - 0.3), hi].sort((p, q) => p - q); return xs.slice(1).map((x, i) => [xs[i], x]); };
const PJ = []; for (let x = -16.38; x < 16.4; x += 2.4) PJ.push(+x.toFixed(2));
LAYOUT.prestige.glazing = {
  replace: [0, 1, 2],
  solid: [[-16.8, 3.2, -16.38, 3.7, 6], [-2.3, 3.2, -1.75, 3.7, 6], [1.75, 3.2, 2.3, 3.7, 6], [16.38, 3.2, 16.8, 3.7, 6], [-16.8, 15.4, -16.35, 15.8, 6],
    ...[-11, -5.5, 5.5, 11].map(x => [x - 0.12, 3.25, x + 0.12, 3.65, 6]), [-16.8, 9.38, -16.35, 9.62, 6]],
  panes: [
    ...[...span(-16.38, -2.25, [...PJ, -11, -5.5]), ...span(2.25, 16.38, [...PJ, 5.5, 11])].map(([a0, a1]) => ({ a0, b0: 3.44, a1, b1: 3.44, y0: 0, y1: 6, wall: true })),
    { a0: -2.25, b0: 3.44, a1: 2.25, b1: 3.44, y0: 4.25, y1: 6 },
    ...span(3.6, 15.4, [5.8, 8.2, 9.5, 10.8, 13.2]).map(([b0, b1]) => ({ a0: -16.58, b0, a1: -16.58, b1, y0: 0, y1: 6, wall: true })),
  ],
  doors: { b: 3.41, y1: 3.66, leaves: [[-1.72, -0.02, -1], [0.02, 1.72, 1]] },
  strip: [-1.74, 1.74, 3.2, 3.5, 3.67],
};
const MB = []; for (let i = 0; i <= 16; i++) MB.push(+(-19.5 + 25 * i / 16).toFixed(3));
LAYOUT.motors.glazing = {
  replace: [0, 1],
  solid: [[-19.8, 2.85, -19.5, 3.3, 5.6], [5.5, 2.85, 7.3, 3.3, 6.6], [-8.2, 2.85, -8.08, 3.3, 5.6], [-5.02, 2.85, -4.9, 3.3, 5.6]],
  panes: [
    ...[...span(-19.5, -8.1, MB), ...span(-5.0, 5.5, MB)].map(([a0, a1]) => ({ a0, b0: 3.06, a1, b1: 3.06, y0: 0.08, y1: 3.84, wall: true })),
    { a0: -8.1, b0: 3.06, a1: -5.0, b1: 3.06, y0: 2.75, y1: 3.84 },
  ],
  doors: { b: 3.0, y1: 2.55, leaves: [[-8.08, -6.56, -1], [-6.54, -5.02, 1]] },
  strip: [-8.08, -5.02, 2.86, 3.26, 3.95],
};
const ALARM_S = 40;   // how long a showroom's alarm sounds once it's broken into

// colour names for the listings (nearest of these to the car's paint)
const COLOURS = [[0x0d0e10, 'black'], [0xe9e9e6, 'white'], [0xc9ccd0, 'silver'], [0x6e7378, 'grey'], [0x3a3f45, 'dark grey'], [0x1b4fd0, 'blue'], [0x14234a, 'midnight blue'],
  [0x2b3f63, 'blue'], [0xc8161d, 'red'], [0x7a1d1d, 'burgundy'], [0x4a2430, 'aubergine'], [0xf2b705, 'yellow'], [0xff6a00, 'orange'], [0x0f3a24, 'racing green'],
  [0x2e7d32, 'green'], [0x2e3a2a, 'olive'], [0xb8a27a, 'beige'], [0x00a6c7, 'turquoise'], [0x8fb8a8, 'seafoam'], [0xb8452f, 'rust red'], [0xa6a6a6, 'faded silver'],
  [0x5e1a1a, 'maroon'], [0x29452f, 'bottle green'], [0x46607a, 'faded blue'], [0x9e3a32, 'faded red'], [0xc9b48a, 'champagne'], [0xe0ddd2, 'cream'], [0xc9a43a, 'mustard']];
const colourName = hex => { let best = '', bd = 1e9; const r = hex >> 16 & 255, g = hex >> 8 & 255, b = hex & 255;
  for (const [c, n] of COLOURS) { const d = (r - (c >> 16 & 255)) ** 2 + (g - (c >> 8 & 255)) ** 2 + (b - (c & 255)) ** 2; if (d < bd) { bd = d; best = n; } } return best; };
const miles = m => Math.round(m).toLocaleString('en-GB') + ' miles';

// ------------------------------------------------------------------ canvas art (signs, flags, price cards)
function canvas(w, h, draw) { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); return c; }
function texOf(c, repeat = false) { const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; if (repeat) t.wrapS = t.wrapT = THREE.RepeatWrapping; return t; }
// text fitted to a width: the largest size up to px that fits
function fitText(g, text, x, y, maxW, px, font, align = 'center') {
  let s = px; g.font = font.replace('#', s);
  while (s > 8 && g.measureText(text).width > maxW) { s -= 2; g.font = font.replace('#', s); }
  g.textAlign = align; g.fillText(text, x, y); return s;
}
function spaced(g, text, x, y, px, font, spacing, align = 'center') {
  g.font = font.replace('#', px); const chars = [...text]; const w = chars.reduce((s, c) => s + g.measureText(c).width, 0) + spacing * (chars.length - 1);
  let cx = align === 'center' ? x - w / 2 : x; g.textAlign = 'left';
  for (const c of chars) { g.fillText(c, cx, y); cx += g.measureText(c).width + spacing; }
  return w;
}
// a crest for the prestige lots: a shield with the initials
function crest(g, cx, cy, s, init) {
  g.save(); g.translate(cx, cy); g.scale(s, s);
  const gr = g.createLinearGradient(0, -50, 0, 60); gr.addColorStop(0, '#f3dc9b'); gr.addColorStop(0.5, '#c9a24f'); gr.addColorStop(1, '#8a6a2a');
  g.beginPath(); g.moveTo(-40, -48); g.lineTo(40, -48); g.lineTo(40, 6); g.quadraticCurveTo(38, 40, 0, 58); g.quadraticCurveTo(-38, 40, -40, 6); g.closePath();
  g.fillStyle = gr; g.fill(); g.lineWidth = 4; g.strokeStyle = '#1b1c1f'; g.stroke();
  g.beginPath(); g.moveTo(-31, -39); g.lineTo(31, -39); g.lineTo(31, 4); g.quadraticCurveTo(29, 31, 0, 46); g.quadraticCurveTo(-29, 31, -31, 4); g.closePath();
  g.fillStyle = '#16181c'; g.fill();
  g.fillStyle = '#e9cf86'; g.font = 'bold 34px Georgia, "Times New Roman", serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(init, 0, 2);
  g.restore(); g.textBaseline = 'alphabetic';
}
const initials = name => name.split(/\s+/).filter(w => /^[A-Z]/.test(w)).slice(0, 2).map(w => w[0]).join('');

// every sign of a dealer, by the name of the sign in its model (sign_<kind>): a canvas, and whether it glows at night
function signArt(seed, tier, kind) {
  const N = seed.name, U = N.toUpperCase();
  if (tier === 'prestige') {
    if (kind === 'fascia') return canvas(2048, 166, (g, w, h) => {
      g.fillStyle = '#2a2d31'; g.fillRect(0, 0, w, h);
      g.fillStyle = '#ece6d8'; spaced(g, U, w / 2, h * 0.66, 84, '300 #px "Helvetica Neue", Arial, sans-serif', 26);
      g.fillStyle = '#c9a24f'; g.fillRect(w / 2 - 300, h * 0.8, 600, 3);
    });
    if (kind === 'wall') return canvas(1024, 86, (g, w, h) => {
      g.clearRect(0, 0, w, h); g.fillStyle = '#d9b867'; spaced(g, U, w / 2, h * 0.72, 54, '300 #px "Helvetica Neue", Arial, sans-serif', 14);
    });
    if (kind === 'totem') return canvas(264, 1020, (g, w, h) => {
      g.fillStyle = '#23262a'; g.fillRect(0, 0, w, h);
      crest(g, w / 2, 150, 1.55, initials(N));
      g.fillStyle = '#ece6d8'; const words = U.split(' ');
      words.forEach((wd, i) => fitText(g, wd, w / 2, 330 + i * 64, w - 30, 46, '300 #px "Helvetica Neue", Arial, sans-serif'));
      g.fillStyle = '#c9a24f'; g.fillRect(w / 2 - 50, 330 + words.length * 64 - 30, 100, 3);
      g.fillStyle = '#b9b3a6'; ['SALES', 'SERVICE', 'FINANCE', 'PART EXCHANGE'].forEach((t, i) => fitText(g, t, w / 2, 700 + i * 58, w - 40, 30, '#px "Helvetica Neue", Arial, sans-serif'));
      g.fillStyle = '#c9a24f'; fitText(g, seed.area.toUpperCase(), w / 2, 960, w - 40, 26, '#px "Helvetica Neue", Arial, sans-serif');
    });
    if (kind === 'flag') return canvas(512, 256, (g, w, h) => {
      g.fillStyle = '#16181c'; g.fillRect(0, 0, w, h); crest(g, 120, 128, 1.5, initials(N));
      g.fillStyle = '#ece6d8'; fitText(g, U, 330, 140, 300, 40, '300 #px "Helvetica Neue", Arial, sans-serif');
      g.fillStyle = '#c9a24f'; g.fillRect(0, h - 22, w, 10);
    });
  }
  if (tier === 'motors') {
    if (kind === 'fascia') return canvas(2048, 146, (g, w, h) => {
      g.fillStyle = '#eceef0'; g.fillRect(0, 0, w, h);
      g.fillStyle = '#1f5fbf'; fitText(g, U, w * 0.42, h * 0.72, w * 0.62, 96, 'italic 900 #px Arial, sans-serif');
      g.fillStyle = '#2a2f36'; fitText(g, 'APPROVED USED CARS', w * 0.86, h * 0.64, w * 0.25, 46, '800 #px Arial, sans-serif');
    });
    if (kind === 'wall') return canvas(1536, 124, (g, w, h) => {
      g.fillStyle = '#1f5fbf'; g.fillRect(0, 0, w, h); g.fillStyle = '#ffffff'; fitText(g, 'Welcome to ' + N, w / 2, h * 0.68, w - 80, 64, '700 #px Arial, sans-serif');
    });
    if (kind === 'prep') return canvas(1280, 109, (g, w, h) => {
      g.fillStyle = '#1f5fbf'; g.fillRect(0, 0, w, h); g.fillStyle = '#ffffff'; fitText(g, 'VEHICLE PREPARATION CENTRE', w / 2, h * 0.7, w - 60, 62, '800 #px Arial, sans-serif');
    });
    if (kind === 'pylon') return canvas(624, 660, (g, w, h) => {
      g.fillStyle = '#f2f4f6'; g.fillRect(0, 0, w, h);
      g.fillStyle = '#1f5fbf'; g.fillRect(0, 0, w, 150); g.fillStyle = '#fff';
      const words = U.split(' '); const top = words.slice(0, Math.ceil(words.length / 2)).join(' '), bot = words.slice(Math.ceil(words.length / 2)).join(' ');
      fitText(g, top, w / 2, 68, w - 40, 64, 'italic 900 #px Arial, sans-serif'); fitText(g, bot, w / 2, 132, w - 40, 54, 'italic 900 #px Arial, sans-serif');
      g.fillStyle = '#20252b'; fitText(g, 'APPROVED USED', w / 2, 240, w - 50, 64, '900 #px Arial, sans-serif');
      g.fillStyle = '#4a525c'; ['HPI checked · 12 months MOT', 'Warranty on every car', 'Finance available', 'Part exchange welcome'].forEach((t, i) => fitText(g, t, w / 2, 320 + i * 58, w - 60, 40, '700 #px Arial, sans-serif'));
      g.fillStyle = '#1f5fbf'; g.fillRect(40, 572, w - 80, 66); g.fillStyle = '#fff'; fitText(g, 'OPEN 7 DAYS', w / 2, 622, w - 100, 46, '900 #px Arial, sans-serif');
    });
    if (kind === 'flag') return canvas(128, 512, (g, w, h) => {
      g.fillStyle = '#1f5fbf'; g.fillRect(0, 0, w, h); g.save(); g.translate(w / 2 + 16, h * 0.55); g.rotate(-Math.PI / 2);
      g.fillStyle = '#fff'; fitText(g, 'APPROVED USED', 0, 0, h * 0.8, 52, '900 #px Arial, sans-serif'); g.restore();
    });
  }
  if (tier === 'lot') {
    if (kind === 'roof') return canvas(1340, 280, (g, w, h) => {
      g.fillStyle = '#f4f1e6'; g.fillRect(0, 0, w, h);
      for (let i = 0; i < 300; i++) { g.fillStyle = `rgba(90,70,40,${Math.random() * 0.05})`; g.fillRect(Math.random() * w, Math.random() * h, 2 + Math.random() * 30, 1 + Math.random() * 4); }
      g.fillStyle = '#d7261e'; g.save(); g.translate(w / 2, h * 0.52); g.rotate(-0.012); fitText(g, U, 0, 0, w - 70, 150, '900 #px Impact, "Arial Black", sans-serif'); g.restore();
      g.fillStyle = '#16181b'; fitText(g, 'CHEAP CARS  ·  CASH PAID  ·  ' + seed.area.toUpperCase(), w / 2, h * 0.86, w - 90, 54, '900 #px Impact, "Arial Black", sans-serif');
    });
    if (kind === 'board') return canvas(760, 370, (g, w, h) => {
      g.fillStyle = '#f7d21c'; g.fillRect(0, 0, w, h);
      const lines = [['CHEAP CARS', '#16181b', 92], ['CASH ONLY', '#d7261e', 84], ['PART-EX WELCOME', '#16181b', 52], ['NO TIME WASTERS!', '#d7261e', 44]];
      let y = 92; lines.forEach(([t, c, s], i) => { g.fillStyle = c; g.save(); g.translate(w / 2, y); g.rotate((i % 2 ? 1 : -1) * 0.018); fitText(g, t, 0, 0, w - 50, s, '900 #px Impact, "Arial Black", sans-serif'); g.restore(); y += s + 14; });
    });
  }
  return null;
}

// a price card's face: drawn into a cell of the lot's card atlas
function drawCard(g, x, y, w, h, tier, L) {
  g.save(); g.translate(x, y);
  const name = L.item.name, yr = L.year + ' · ' + Math.round(L.miles).toLocaleString('en-GB') + ' mi';
  if (tier === 'prestige') {
    g.fillStyle = '#121418'; g.fillRect(0, 0, w, h); g.strokeStyle = '#c9a24f'; g.lineWidth = 4; g.strokeRect(6, 6, w - 12, h - 12);
    g.fillStyle = '#e8e2d4'; fitText(g, name.toUpperCase(), w / 2, 44, w - 30, 22, '600 #px Arial, sans-serif'); fitText(g, yr, w / 2, 74, w - 30, 20, '#px Arial, sans-serif');
    g.fillStyle = '#d9b867'; fitText(g, money(L.price), w / 2, 128, w - 30, 46, '300 #px Georgia, serif');
  } else if (tier === 'motors') {
    g.fillStyle = '#ffffff'; g.fillRect(0, 0, w, h); g.fillStyle = '#1f5fbf'; g.fillRect(0, 0, w, 34);
    g.fillStyle = '#fff'; fitText(g, 'APPROVED USED', w / 2, 25, w - 20, 22, '900 #px Arial, sans-serif');
    g.fillStyle = '#222'; fitText(g, name, w / 2, 62, w - 20, 22, '700 #px Arial, sans-serif'); fitText(g, yr, w / 2, 88, w - 20, 19, '#px Arial, sans-serif');
    g.fillStyle = '#c81d25'; fitText(g, money(L.price), w / 2, 140, w - 20, 46, '900 #px Arial, sans-serif');
  } else {
    g.fillStyle = '#c8f02a'; g.fillRect(0, 0, w, h);
    g.fillStyle = '#121212'; fitText(g, money(L.price), w / 2, 92, w - 16, 84, '900 #px Impact, "Arial Black", sans-serif');
    fitText(g, L.year + '  ' + (L.item.model === 'vwt1' ? 'PROJECT' : 'LONG MOT'), w / 2, 138, w - 20, 30, '900 #px Impact, "Arial Black", sans-serif');
  }
  g.restore();
}

// does segment (ax, az)-(bx, bz) cross the box at (x, z), turned h, half-sizes hl (along h) and hw?
function segHitsBox(ax, az, bx, bz, x, z, h, hl, hw) {
  const c = Math.cos(h), s = Math.sin(h);
  const p0 = (ax - x) * c + (az - z) * s, q0 = -(ax - x) * s + (az - z) * c, p1 = (bx - x) * c + (bz - z) * s, q1 = -(bx - x) * s + (bz - z) * c;
  let t0 = 0, t1 = 1;
  for (const [p, d, e] of [[p0, p1 - p0, hl], [q0, q1 - q0, hw]]) {
    if (Math.abs(d) < 1e-9) { if (Math.abs(p) > e) return false; continue; }
    let u0 = (-e - p) / d, u1 = (e - p) / d; if (u0 > u1) [u0, u1] = [u1, u0];
    t0 = Math.max(t0, u0); t1 = Math.min(t1, u1); if (t0 > t1) return false;
  }
  return true;
}
// does it cross a footprint's quad (its four corners, in order)?
function segHitsQuad(ax, az, bx, bz, P) {
  const cross = (x1, z1, x2, z2, x3, z3, x4, z4) => {
    const d = (x2 - x1) * (z4 - z3) - (z2 - z1) * (x4 - x3); if (Math.abs(d) < 1e-12) return false;
    const t = ((x3 - x1) * (z4 - z3) - (z3 - z1) * (x4 - x3)) / d, u = ((x3 - x1) * (z2 - z1) - (z3 - z1) * (x2 - x1)) / d;
    return t >= 0 && t <= 1 && u >= 0 && u <= 1;
  };
  for (let i = 0; i < 4; i++) { const j = (i + 1) % 4; if (cross(ax, az, bx, bz, P[i * 2], P[i * 2 + 1], P[j * 2], P[j * 2 + 1])) return true; }
  return false;
}

// (v1.7.1) a model's triangles wholly inside a box (a0, a1 along the road, b0, b1 away from it, under y1) taken out
function stripBox(geo, [a0, a1, b0, b1, y1]) {
  const g = geo.index ? geo.toNonIndexed() : geo; if (g !== geo) geo.dispose();
  const P = g.attributes.position.array, n = P.length / 9, keep = [];
  const inside = i => P[i] > a0 && P[i] < a1 && P[i + 2] > b0 && P[i + 2] < b1 && P[i + 1] < y1;
  for (let t = 0; t < n; t++) { const i = t * 9; if (!(inside(i) && inside(i + 3) && inside(i + 6))) keep.push(t); }
  if (keep.length === n) return g;
  const out = new THREE.BufferGeometry();
  for (const k of Object.keys(g.attributes)) {
    const A = g.attributes[k], sz = A.itemSize, src = A.array, dst = new Float32Array(keep.length * 3 * sz);
    keep.forEach((t, j) => dst.set(src.subarray(t * 3 * sz, (t + 1) * 3 * sz), j * 3 * sz));
    out.setAttribute(k, new THREE.Float32BufferAttribute(dst, sz));
  }
  g.dispose(); return out;
}
// ------------------------------------------------------------------ a dealer
class Site {
  constructor(D, id, p) {
    const seed = DEALER_SEEDS.find(s => s.id === id);
    this.D = D; this.id = id; this.p = p; this.seed = seed; this.tier = p.tier; this.T = DEALER_TIERS[p.tier]; this.L = LAYOUT[p.tier];
    this.name = seed.name; this.area = p.area || seed.area;
    this.x = p.x; this.z = p.z; this.hx = p.hx; this.hd = p.d / 2;
    this.dx = Math.cos(p.ang); this.dz = Math.sin(p.ang); this.nx = -this.dz; this.nz = this.dx;
    this.R = Math.hypot(this.hx + SIDE_AP, this.hd + SIDE_AP) + 1;
    this.ready = false; this.built = false; this.group = null; this.cars = []; this.foot = [];
  }
  w(a, b) { return [this.x + this.dx * a + this.nx * b, this.z + this.dz * a + this.nz * b]; }
  local(x, z) { const vx = x - this.x, vz = z - this.z; return [vx * this.dx + vz * this.dz, vx * this.nx + vz * this.nz]; }
  // a heading (world) for a car whose nose points a degrees off the road (towards +x)
  heading(a) { const s = Math.sin(a * D2R), c = -Math.cos(a * D2R); return Math.atan2(this.dz * s + this.nz * c, this.dx * s + this.nx * c); }
  // ---------------------------------------------------------------- the ground: a plane fitted to the land
  prepare() {
    const T = this.D.G.tiles; if (!T) return false;
    const P = [];
    for (let b = -this.hd; b <= this.hd + 0.01; b += 2) for (let a = -this.hx; a <= this.hx + 0.01; a += 2) {
      const [x, z] = this.w(a, b), y = T.terrain(x, z); if (y == null) return false;
      // (the pavement, a path, any paved polygon on the lot: ground() has them, and the forecourt goes over them)
      let g = y; const gg = T.ground(x, z); if (gg != null && gg < y + 0.4) g = Math.max(y, gg);
      P.push([a, b, y, g]);
    }
    // least squares y = c0 + c1 a + c2 b, its falls kept to what a forecourt has (2% along the road, 3.5% front to back;
    // a back-street yard 3% and 5%)
    let n = 0, sa = 0, sb = 0, sy = 0, saa = 0, sbb = 0, sab = 0, say = 0, sby = 0;
    for (const [a, b, y] of P) { n++; sa += a; sb += b; sy += y; saa += a * a; sbb += b * b; sab += a * b; say += a * y; sby += b * y; }
    const ma = sa / n, mb = sb / n, my = sy / n, caa = saa / n - ma * ma, cbb = sbb / n - mb * mb, cab = sab / n - ma * mb, cay = say / n - ma * my, cby = sby / n - mb * my;
    const det = caa * cbb - cab * cab || 1;
    let c1 = (cay * cbb - cby * cab) / det, c2 = (cby * caa - cay * cab) / det;
    const s1 = this.tier === 'lot' ? 0.03 : 0.02, s2 = this.tier === 'lot' ? 0.05 : 0.035;
    c1 = Math.max(-s1, Math.min(s1, c1)); c2 = Math.max(-s2, Math.min(s2, c2));
    let c0 = my - c1 * ma - c2 * mb, lift = -1e9;
    for (const [a, b, , g] of P) lift = Math.max(lift, g + LIFT - (c0 + c1 * a + c2 * b));
    c0 += lift;
    this.c0 = c0; this.c1 = c1; this.c2 = c2;
    const L = this.L;
    if (L.floor) {
      // the showroom's floor: level, a step up from the forecourt all along its front, and clear of the land under it
      // (on a slope its back is cut into the ground: the model's plinth goes down 1.8 m)
      const F = L.floor; let top = -1e9;
      for (const a of [F.x0, F.x1]) top = Math.max(top, this.plane(a, F.z0));
      for (let b = F.z0; b <= F.z1; b += 2) for (let a = F.x0; a <= F.x1; a += 2) { const [x, z] = this.w(a, b), y = T.terrain(x, z); if (y != null) top = Math.max(top, y + 0.05); }
      this.floorY = top + L.floorLift;
    } else this.floorY = this.plane(0, 0);
    if (L.podium) this.podY = this.fy(L.podium.x, L.podium.z) + L.podium.h;
    // the margin round the sides and the back: as narrow as the drop to the land beside it allows (a slope of 1 in 4
    // at most), from a metre to three
    let drop = 0;
    for (let b = -this.hd; b <= this.hd + 0.01; b += 2) for (const sd of [-1, 1]) { const [x, z] = this.w(sd * (this.hx + 1.5), b), y = T.terrain(x, z); if (y != null) drop = Math.max(drop, this.fy(sd * this.hx, b) - y); }
    for (let a = -this.hx; a <= this.hx + 0.01; a += 2) { const [x, z] = this.w(a, this.hd + 1.5), y = T.terrain(x, z); if (y != null) drop = Math.max(drop, this.fy(a, this.hd) - y); }
    this.sideW = Math.max(1, Math.min(SIDE_AP, drop * 4));
    this.ready = true;
    return true;
  }
  plane(a, b) { return this.c0 + this.c1 * a + this.c2 * b; }
  // the forecourt's height at (a, b) on the lot, the ramp up to the showroom's door included
  fy(a, b) {
    let y = this.plane(a, b);
    const F = this.L.floor;
    if (F) for (const R of this.L.ramps) if (b > R.z0 && b <= F.z0 + 0.01 && a > R.x0 - 1 && a < R.x1 + 1) {
      const t = smooth((b - R.z0) / (F.z0 - R.z0)), s = a < R.x0 ? 1 - (R.x0 - a) : a > R.x1 ? 1 - (a - R.x1) : 1;
      y += (this.floorY - y) * t * smooth(s);
    }
    return y;
  }
  // what's underfoot at world (x, z): the floor, a turntable, the podium, the forecourt, its margins (or nothing)
  surface(x, z) { const [a, b] = this.local(x, z); return this.surfAt(a, b, x, z); }
  // the same at (a, b) on the lot (world x, z for the land)
  surfAt(a, b, x, z) {
    const L = this.L, F = L.floor;
    if (F && a >= F.x0 && a <= F.x1 && b >= F.z0 && b <= F.z1) {
      if (L.turntables) for (const [tx, tz] of L.turntables) if ((a - tx) ** 2 + (b - tz) ** 2 < L.ttR * L.ttR) return this.floorY + L.ttH;
      return this.floorY;
    }
    if (L.podium) { const P = L.podium; if ((a - P.x) ** 2 + (b - P.z) ** 2 < P.r * P.r) return this.podY; }
    const front = b < -this.hd, ex = Math.max(0, Math.abs(a) - this.hx), ez = front ? -this.hd - b : Math.max(0, b - this.hd);
    if (ex === 0 && ez === 0) return this.fy(a, b);
    // the front strip down to the pavement (the way in from the road), the margin down to the land at the sides and back
    let t = front ? Math.max(ez / FRONT_AP, ex / this.sideW) : Math.max(ex, ez) / this.sideW;
    if (t > 1.0001) return null;
    t = Math.min(1, t);
    const ca = Math.max(-this.hx, Math.min(this.hx, a)), cb = Math.max(-this.hd, Math.min(this.hd, b));
    const ye = this.fy(ca, cb), T = this.D.G.tiles.terrain(x, z); if (T == null) return null;
    // (its outer edge just over the land, so that edge is the margin's clean outline, not where the land cuts it)
    const target = front && ex === 0 ? T + 0.1 : T + 0.04;
    return ye + (target - ye) * t;
  }
  decks(x, z, out) {
    if (!this.ready || Math.abs(x - this.x) > this.R || Math.abs(z - this.z) > this.R) return;
    const y = this.surface(x, z); if (y != null) out.push(y);
  }
}

// ------------------------------------------------------------------ the dealers
export class Dealers {
  constructor(G) {
    this.G = G;
    this.sites = Object.entries(DEALER_PLOTS).map(([id, p]) => new Site(this, id, p));
    this.src = {}; this.loading = {};
    this.open = false; this.focus = null; this.sel = null;
    this.mats = null;
    this.hooked = false;
    this._t = 0;
    if (typeof document !== 'undefined') this.buildUI();
  }
  // the map's legend (mapBlips.js) and the dev menu
  // (at the pavement in front of the lot: where the map's pin and the dev menu's teleport put you)
  list() { return this.sites.map(S => { const [x, z] = S.w(0, -S.hd - 0.9); return { id: S.id, name: S.name, x, z, tier: S.tier, area: S.area, street: S.p.street, kind: S.T.name }; }); }
  hook() {
    const T = this.G.tiles; if (!T || this.hooked) return;
    this.hooked = true;
    const fn = (x, z, out) => { for (const S of this.sites) if (S.ready) S.decks(x, z, out); return out; };
    if (T.addDecks) T.addDecks(fn);
    else { const prev = T.extraDecks; T.extraDecks = (x, z, out) => { if (prev) prev(x, z, out); return fn(x, z, out); }; }
  }
  // ---------------------------------------------------------------- materials (made once)
  materials() {
    if (this.mats) return this.mats;
    const TL = new THREE.TextureLoader(), tex = (f, srgb = true, rep = true) => { const t = TL.load('props/dealers/' + f); if (srgb) t.colorSpace = THREE.SRGBColorSpace; if (rep) t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; return t; };
    const S = (o) => new THREE.MeshStandardNodeMaterial(o);
    this.mats = {
      prestige: S({ map: tex('forecourt_prestige.jpg'), roughnessMap: tex('forecourt_prestige_mr.jpg', false), roughness: 1, metalness: 0 }),
      tarmac: S({ map: tex('tarmac.jpg'), roughness: 0.92, metalness: 0 }),
      lot: S({ map: tex('lot_tarmac.jpg'), roughness: 0.95, metalness: 0 }),
      glass: S({ color: 0x1a2731, roughness: 0.03, metalness: 0.9, transparent: true, opacity: 0.3, depthWrite: false, side: THREE.DoubleSide }),
      lightwarm: new THREE.MeshBasicNodeMaterial({ color: new THREE.Color(0xfff1d6).multiplyScalar(1.6) }),
      lightcool: new THREE.MeshBasicNodeMaterial({ color: new THREE.Color(0xeef4ff).multiplyScalar(1.6) }),
      screen: new THREE.MeshBasicNodeMaterial({ map: texOf(canvas(512, 288, (g, w, h) => { const gr = g.createLinearGradient(0, 0, w, h); gr.addColorStop(0, '#0d1b2e'); gr.addColorStop(1, '#2d5d8f'); g.fillStyle = gr; g.fillRect(0, 0, w, h);
        g.strokeStyle = 'rgba(255,255,255,0.75)'; g.lineWidth = 5; g.beginPath(); g.moveTo(90, 190); g.bezierCurveTo(140, 120, 360, 110, 430, 175); g.lineTo(440, 200); g.lineTo(80, 205); g.closePath(); g.stroke();
        g.fillStyle = 'rgba(255,255,255,0.85)'; g.font = '300 26px Arial'; g.textAlign = 'center'; g.fillText('EXPERIENCE  PERFORMANCE', w / 2, 255); })) }),
      line: S({ color: 0xf2f2ee, roughness: 0.6 }),
      yellow: S({ color: 0xf2c619, roughness: 0.6 }),
      edgeDark: S({ color: 0x2b2c2f, roughness: 0.35 }),
      edgeLight: S({ color: 0xb9b6ae, roughness: 0.85 }),
      margin: S({ color: 0xa9a59c, roughness: 0.93, metalness: 0 }),
      podium: S({ color: 0x17191c, roughness: 0.15 }),
      steel: S({ color: 0xc2c6ca, roughness: 0.3, metalness: 0.95 }),
      dark: S({ color: 0x24272b, roughness: 0.4, metalness: 0.5 }),
      concrete: S({ color: 0xa19f98, roughness: 0.92 }),
      wood: S({ color: 0x7d5a35, roughness: 0.85 }),
      chain: S({ map: tex('chainlink.png'), color: 0xc8cccc, roughness: 0.45, metalness: 0.7, alphaTest: 0.45, side: THREE.DoubleSide }),
      wire: S({ color: 0x7a7f84, roughness: 0.5, metalness: 0.7 }),
      pennant: S({ vertexColors: true, roughness: 0.7, side: THREE.DoubleSide }),
      pole: S({ color: 0x9aa0a6, roughness: 0.4, metalness: 0.8 }),
    };
    return this.mats;
  }
  load(tier) {
    if (this.src[tier] || this.loading[tier]) return;
    this.loading[tier] = true;
    new GLTFLoader().load(LAYOUT[tier].glb, g => { this.src[tier] = g.scene; this.loading[tier] = false; }, undefined, e => { console.warn('dealer model', tier, e); this.loading[tier] = false; });
  }
  // ---------------------------------------------------------------- the frame
  update(dt) {
    const G = this.G; if (!G.tiles) return;
    this.hook();
    const cam = G.camera.position;
    // build and take down by distance (one build a frame at most)
    let did = false;
    for (const S of this.sites) {
      const d = Math.hypot(cam.x - S.x, cam.z - S.z);
      if (d < BUILD_R + 200 && !S.ready && G.time >= (S.retry || 0) && !S.prepare()) S.retry = G.time + 0.5;   // (the land not in yet)
      if (S.ready && !S.built && d < BUILD_R && !did) {
        this.load(S.tier);
        if (this.src[S.tier]) { this.build(S); did = true; }
      } else if (S.built && d > DROP_R) this.drop(S);
      if (S.ready && !S.built && d > DROP_R + 400) S.ready = false;   // (the land may have reloaded differently: worked out again next time)
    }
    for (const S of this.sites) if (S.built && S.foot.length && G.tiles.extraFootprints !== S.fpArr) this.addFoot(S);   // (another system replaced the list)
    for (const S of this.sites) if (S.built && S.panes) this.glazingTick(S, dt, cam);
    // the signs glow after dark
    this._t -= dt;
    if (this._t <= 0) { this._t = 1; const n = G.U?.night?.value ?? 0; for (const S of this.sites) if (S.built) for (const m of S.signMats) m.emissiveIntensity = 0.05 + n * 0.9; }
    if (this.open) { this.tickPanel(dt); return; }
    this.findFocus();
  }
  // ---------------------------------------------------------------- building a dealer
  build(S) {
    const G = this.G, M = this.materials(), L = S.L;
    S.built = true; S.signMats = []; S.disposables = [];
    const g = S.group = new THREE.Group(); g.name = 'dealer-' + S.id;
    // the model: cloned, the forecourt pieces stood on the forecourt, the dealer's own signs and flags, then one mesh a
    // material
    const root = this.src[S.tier].clone(true);
    root.updateMatrixWorld(true);
    S.posts = [];
    root.traverse(o => {
      if (!/^fc_/.test(o.name) || o.parent !== root) return;
      o.position.y = S.fy(o.position.x, o.position.z) - S.floorY;
      if (/^fc_(lamp|flag|feather|flood|cone)/.test(o.name)) S.posts.push([o.position.x, o.position.z, /cone/.test(o.name) ? 0.8 : 6]);   // (you walk round them)
    });
    root.updateMatrixWorld(true);
    const signTex = {}, signMat = kind => {
      if (signTex[kind] !== undefined) return signTex[kind];
      const c = signArt(S.seed, S.tier, kind); if (!c) return (signTex[kind] = null);
      const t = texOf(c); t.flipY = false; S.disposables.push(t);   // (the model's UVs are glTF's: v runs down the image)
      const transparent = S.tier === 'prestige' && kind === 'wall';
      const m = new THREE.MeshStandardNodeMaterial({ map: t, emissiveMap: t, emissive: 0xffffff, emissiveIntensity: 0.05, roughness: 0.5, metalness: 0, transparent, alphaTest: transparent ? 0.3 : 0, side: THREE.DoubleSide });
      S.signMats.push(m); S.disposables.push(m);
      return (signTex[kind] = m);
    };
    const flagMat = (() => { const c = signArt(S.seed, S.tier, 'flag'); if (!c) return null; const t = texOf(c); t.flipY = false; S.disposables.push(t); const m = new THREE.MeshStandardNodeMaterial({ map: t, roughness: 0.8, side: THREE.DoubleSide }); S.disposables.push(m); return m; })();
    const buckets = new Map();
    root.traverse(o => {
      if (!o.isMesh) return;
      const nm = o.name, mn = o.material?.name || '';
      let mat = o.material;
      const sk = nm.match(/sign_(\w+?)(?:_\d+)?$/);
      if (sk) mat = signMat(sk[1]) || mat;
      else if (/flag/.test(nm) && flagMat) mat = flagMat;
      else if (mn === 'glass') { if (L.glazing) return; mat = M.glass; }   // (v1.7.1: the glazing's drawn pane by pane: glazing())
      else if (mn === 'lightwarm') mat = M.lightwarm;
      else if (mn === 'lightcool') mat = M.lightcool;
      else if (mn === 'screen') mat = M.screen;
      let geo = o.geometry.clone().applyMatrix4(o.matrixWorld);
      for (const k of Object.keys(geo.attributes)) if (k !== 'position' && k !== 'normal' && k !== 'uv') geo.deleteAttribute(k);
      if (L.glazing?.strip) geo = stripBox(geo, L.glazing.strip);   // (the frames across the doorway: the doors slide there now)
      if (!geo.attributes.uv) geo.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(geo.attributes.position.count * 2), 2));
      if (!buckets.has(mat)) buckets.set(mat, []);
      buckets.get(mat).push(geo);
    });
    for (const [mat, geos] of buckets) {
      const geo = mergeGeometries(geos, false); geos.forEach(x => x.dispose()); if (!geo) continue;
      const m = new THREE.Mesh(geo, mat);
      const light = mat === M.glass || mat === M.lightwarm || mat === M.lightcool || mat === M.screen;
      m.castShadow = !light; m.receiveShadow = !light;
      g.add(m); S.disposables.push(geo);
    }
    if (L.glazing) this.glazing(S, g);
    // the forecourt, its edging, the bays; the podium; the fence and the bunting
    this.court(S, g);
    if (L.podium) this.podium(S, g);
    if (L.fence) this.fence(S, g);
    g.position.set(S.x, S.floorY, S.z); g.rotation.y = -S.p.ang;
    G.scene.add(g);
    // walls you don't walk through
    this.footprints(S);
    // the stock
    this.stock(S);
  }
  drop(S) {
    const G = this.G;
    for (const v of S.cars) if (v.forSale && G.traffic.byId.has(v.id)) G.traffic.remove(v);
    S.cars = [];
    if (S.group) { G.scene.remove(S.group); S.group.traverse(o => { if (o.isMesh && o.geometry) o.geometry.dispose(); }); }
    for (const d of S.disposables || []) d.dispose?.();
    if (S.cardTex) S.cardTex.dispose(); if (S.cardMat) S.cardMat.dispose();
    S.group = null; S.built = false; S.cards = null; S.cardTex = null; S.cardMat = null;
    S.panes = null; S.doors = null; S.glassGeo = null; S.alarm = 0; S.raided = false;
    this.removeFoot(S);
    if (this.focus && this.focus.site === S) this.focus = null;
  }
  // ---------------------------------------------------------------- (v1.7.1) the glazing, the doors, breaking in
  glazing(S, g) {
    const Z = S.L.glazing, M = this.mats, pos = [];
    S.panes = Z.panes.map(p => {
      const q = { ...p, i: pos.length / 3, broken: false };
      const A = [p.a0, p.y0, p.b0], B = [p.a1, p.y0, p.b1], C = [p.a1, p.y1, p.b1], D = [p.a0, p.y1, p.b0];
      pos.push(...A, ...B, ...C, ...A, ...C, ...D);
      return q;
    });
    const geo = S.glassGeo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.computeVertexNormals();
    const m = new THREE.Mesh(geo, M.glass); m.renderOrder = 2; m.frustumCulled = false; g.add(m); S.disposables.push(geo);
    // the doors: a frameless glass leaf each, a brushed rail along its foot and head, a long pull handle; they slide apart
    S.doors = []; S.doorOpen = 0;
    const D = Z.doors, frame = M.steel;
    for (const [a0, a1, side] of D.leaves) {
      const w = a1 - a0, leaf = new THREE.Group(), cx = (a0 + a1) / 2;
      const pane = new THREE.Mesh(new THREE.PlaneGeometry(w, D.y1 - 0.06), M.glass); pane.position.set(cx, D.y1 / 2, D.b); pane.renderOrder = 2;
      const foot = new THREE.Mesh(new THREE.BoxGeometry(w, 0.06, 0.05), frame); foot.position.set(cx, 0.03, D.b);
      const head = new THREE.Mesh(new THREE.BoxGeometry(w, 0.05, 0.05), frame); head.position.set(cx, D.y1 - 0.025, D.b);
      const hx = side > 0 ? a0 + 0.22 : a1 - 0.22;
      const handle = new THREE.Mesh(new THREE.BoxGeometry(0.03, 1.0, 0.03), frame); handle.position.set(hx, 1.25, D.b - 0.08);
      leaf.add(pane, foot, head, handle);
      for (const o of leaf.children) S.disposables.push(o.geometry);
      leaf.userData = { side, w };
      g.add(leaf); S.doors.push(leaf);
    }
    const [da, db] = [(D.leaves[0][0] + D.leaves[D.leaves.length - 1][1]) / 2, D.b];
    S.doorAt = S.w(da, db);
  }
  glazingTick(S, dt, cam) {
    const G = this.G, B = G.brothers, me = B?.me;
    if (Math.hypot(cam.x - S.x, cam.z - S.z) > 140) return;
    // the doors: open for anyone (on foot or in a car) within a few metres, either side
    let want = 0;
    const [dx, dz] = S.doorAt, near = (x, z) => Math.hypot(x - dx, z - dz) < 4.2;
    if (me && near(me.x, me.z)) want = 1;
    if (!want) for (const p of G.peds?.list || []) if (p && !p.dead && Math.abs(p.x - dx) < 4.2 && near(p.x, p.z)) { want = 1; break; }
    S.doorOpen += Math.sign(want - S.doorOpen) * Math.min(Math.abs(want - S.doorOpen), dt / 0.9);
    const k = smooth(S.doorOpen);
    for (const leaf of S.doors) leaf.position.x = leaf.userData.side * leaf.userData.w * 0.96 * k;
    // the alarm: the cars' horns in turn, while it lasts
    if (S.alarm > G.time) {
      S.beepT = (S.beepT || 0) - dt;
      if (S.beepT <= 0) { S.beepT = 0.75; const [x, z] = S.w(0, 8); G.audio?.play?.('Car_Horn', x, S.floorY + 1, z, 0.32); }
    }
    // a car driven into a pane goes through it
    const v = B?.vehicleOf?.(me);
    if (v && Math.abs(v.sp || 0) > 4.5 && Math.hypot(v.x - S.x, v.z - S.z) < S.R + 6) {
      const h = v.heading, fx = Math.cos(h) * Math.sign(v.sp), fz = Math.sin(h) * Math.sign(v.sp), reach = v.def.L / 2 + 0.7;
      const [a, b] = S.local(v.x + fx * reach, v.z + fz * reach);
      for (const q of S.panes) {
        if (q.broken || !q.wall) continue;
        const along = q.b0 === q.b1 ? a : b, across = q.b0 === q.b1 ? b - q.b0 : a - q.a0, lo = q.b0 === q.b1 ? q.a0 : q.b0, hi = q.b0 === q.b1 ? q.a1 : q.b1;
        if (Math.abs(across) < 0.75 && along > lo - v.def.W / 2 && along < hi + v.def.W / 2) {
          const y = (v.y || S.floorY) + 0.8, [px, pz] = q.b0 === q.b1 ? S.w(Math.max(lo, Math.min(hi, along)), q.b0) : S.w(q.a0, Math.max(lo, Math.min(hi, along)));
          this.shatter(S, q, { x: px, y, z: pz }, { x: fx, y: 0, z: fz }, Math.abs(v.sp));
        }
      }
    }
  }
  // combat.js: the nearest pane a shot hits before tMax (t a little short of the glass: its footprint's behind)
  glassHit(o, d, tMax) {
    let best = null, bt = tMax;
    for (const S of this.sites) {
      if (!S.built || !S.panes || Math.hypot(o.x - S.x, o.z - S.z) > bt + S.R) continue;
      const [oa, ob] = S.local(o.x, o.z), oy = o.y - S.floorY, da = d.x * S.dx + d.z * S.dz, db = d.x * S.nx + d.z * S.nz;
      for (const q of S.panes) {
        if (q.broken) continue;
        const ea = q.a1 - q.a0, eb = q.b1 - q.b0, den = da * eb - db * ea; if (Math.abs(den) < 1e-9) continue;
        const t = ((q.a0 - oa) * eb - (q.b0 - ob) * ea) / den, u = ((q.a0 - oa) * db - (q.b0 - ob) * da) / den;
        if (t <= 0.05 || t >= bt || u < 0 || u > 1) continue;
        const y = oy + d.y * t; if (y < q.y0 || y > q.y1) continue;
        bt = t; best = { t: Math.max(0.05, t - 0.3), S, q };
      }
    }
    return best;
  }
  shatter(S, q, p, d, force = 3) {
    if (!q || q.broken) return;
    const G = this.G; q.broken = true;
    const A = S.glassGeo.attributes.position; A.array.fill(0, q.i * 3, q.i * 3 + 18); A.needsUpdate = true;
    if (q.fp) { const i = S.foot.indexOf(q.fp); if (i >= 0) S.foot.splice(i, 1); const arr = G.tiles?.extraFootprints, j = arr ? arr.indexOf(q.fp) : -1; if (j >= 0) arr.splice(j, 1); q.fp = null; }
    // the pane comes down in a shower: from where it was hit, and all down its height
    const D = G.breakables?.debris, k = Math.min(2.5, 1 + force / 10);
    if (D) {
      D.burst('glass', Math.round(28 * k), p.x, p.y, p.z, d.x * 2.2 * k, 0.6, d.z * 2.2 * k, 1.8);
      for (let n = 0; n < 4; n++) {
        const u = Math.random(), [x, z] = S.w(q.a0 + (q.a1 - q.a0) * u, q.b0 + (q.b1 - q.b0) * u), y = S.floorY + q.y0 + (q.y1 - q.y0) * Math.random();
        D.burst('glass', Math.round(10 * k), x, y, z, d.x * 1.2, -0.5, d.z * 1.2, 1.4);
      }
    }
    G.breakables?.sound?.('glass', p.x, p.z, 1);
    this.alarm(S, 'a break-in at the car dealer’s');
  }
  // an explosion close by: every pane within reach goes
  blast(x, y, z, r = 10) {
    for (const S of this.sites) {
      if (!S.built || !S.panes || Math.hypot(x - S.x, z - S.z) > S.R + r) continue;
      for (const q of S.panes) {
        if (q.broken) continue;
        const [px, pz] = S.w((q.a0 + q.a1) / 2, (q.b0 + q.b1) / 2), dd = Math.hypot(px - x, pz - z);
        if (dd < r) { const n = Math.max(0.1, dd); this.shatter(S, q, { x: px, y: S.floorY + (q.y0 + q.y1) / 2, z: pz }, { x: (px - x) / n, y: 0, z: (pz - z) / n }, 12); }
      }
    }
  }
  // the alarm goes, the staff are gone, and someone's rung the police; the cars can be had now (raided)
  alarm(S, what) {
    const G = this.G, first = !(S.alarm > G.time);
    S.alarm = G.time + ALARM_S;
    if (!first) return;
    if (!S.raided) { S.raided = true; if (this.open && this.siteOf(this.sel) === S) this.closePanel(); }
    G.peds?.disturb?.(S.x, S.z, 45, 'gun');
    G.wanted?.reportIn?.(S.x, S.z, 1, what, 5);
    G.hud?.toast?.('The alarm’s going: the police are on their way', 2.6);
  }
  raided(v) { const S = this.siteOf(v); return !!S?.raided; }
  // player.js: a car for sale got into without paying: off the lot, and stolen
  taken(v) {
    const G = this.G, S = this.siteOf(v), L = v.forSale; if (!S || !L) return;
    v.forSale = null; v.dealer = null;
    const me = G.brothers?.me;
    if (me) { const rec = (me.dealerSold ||= {}), r = rec[S.id]; rec[S.id] = r && r.p === L.period ? { p: r.p, s: [...new Set([...r.s, L.slot])] } : { p: L.period, s: [L.slot] }; }
    this.cards(S);
    this.alarm(S, 'a car stolen from the dealer’s');
  }
  // the panel's Steal: no money changes hands; the alarm goes and you're in it
  steal() {
    const G = this.G, v = this.sel, S = this.siteOf(v); if (!S || !v?.forSale) return;
    this.closePanel();
    const B = G.brothers, me = B.me;
    if (!B?.toggleVehicle || me.vehicle || me.inside) return;
    v.parked = true; v.occupied = false; v.hidden = false;
    B.toggleVehicle(v);
  }
  // the forecourt: a grid over the lot, its front strip and its margins (surfAt), the texture laid in the lot's frame.
  // The forecourt's paving runs out over the front strip to the pavement; the margins are plain concrete
  court(S, g) {
    const M = this.mats, L = S.L, hx = S.hx, hd = S.hd, Y0 = S.floorY, W = S.sideW;
    const xs = [], zs = [], add = (arr, v) => { if (!arr.some(u => Math.abs(u - v) < 0.05)) arr.push(v); };
    for (let a = -hx; a < hx - 0.01; a += 1.5) add(xs, a);
    for (const a of [hx, -hx - W, hx + W, -hx - W / 2, hx + W / 2]) add(xs, a);
    for (let b = -hd; b < hd - 0.01; b += 1.5) add(zs, b);
    for (const b of [hd, hd + W, hd + W / 2, -hd - FRONT_AP, -hd - FRONT_AP / 2, -hd + 0.3]) add(zs, b);
    for (const R of L.ramps || []) for (let b = R.z0; b < L.floor.z0; b += 0.5) add(zs, b);
    xs.sort((p, q) => p - q); zs.sort((p, q) => p - q);
    const rep = S.tier === 'prestige' ? 7.2 : S.tier === 'motors' ? 6 : 10;
    const pos = [], uv = [], H = [];
    for (let j = 0; j < zs.length; j++) for (let i = 0; i < xs.length; i++) {
      const a = xs[i], b = zs[j], [x, z] = S.w(a, b);
      let y = S.surfAt(a, b, x, z);
      // (the floor's footprint, the podium: the forecourt goes on under them)
      const F = L.floor; if (F && a > F.x0 + 0.01 && a < F.x1 - 0.01 && b > F.z0 + 0.01 && b < F.z1 - 0.01) y = Math.min(S.fy(a, b), S.floorY) - 0.05;
      if (L.podium && (a - L.podium.x) ** 2 + (b - L.podium.z) ** 2 < L.podium.r ** 2) y = S.fy(a, b);
      H.push(y);
      pos.push(a, (y ?? Y0) - Y0, b); uv.push(a / rep, b / rep);
    }
    const nx = xs.length, inner = [], outer = [];
    for (let j = 0; j + 1 < zs.length; j++) for (let i = 0; i + 1 < nx; i++) {
      const k = j * nx + i, q = [k, k + 1, k + nx + 1, k + nx];
      if (q.some(v => H[v] == null)) continue;
      const ca = (xs[i] + xs[i + 1]) / 2, cb = (zs[j] + zs[j + 1]) / 2;
      (Math.abs(ca) < hx && cb < hd ? inner : outer).push(q[0], q[2], q[1], q[0], q[3], q[2]);
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    geo.setIndex([...inner, ...outer]); geo.addGroup(0, inner.length, 0); geo.addGroup(inner.length, outer.length, 1); geo.computeVertexNormals();
    const m = new THREE.Mesh(geo, [M[L.court], S.tier === 'lot' ? M.lot : M.margin]); m.receiveShadow = true; g.add(m); S.disposables.push(geo);
    // edging round the lot (granite for prestige, a concrete kerb for approved used) and the painted bays
    const strips = [], put = (arr, a0, b0, a1, b1, w, lift = 0.012) => {
      const dx = a1 - a0, db = b1 - b0, l = Math.hypot(dx, db) || 1, px = -db / l * w / 2, pz = dx / l * w / 2, n = Math.max(1, Math.ceil(l / 2));
      for (let k = 0; k < n; k++) {
        const t0 = k / n, t1 = (k + 1) / n, A = [a0 + dx * t0, b0 + db * t0], Bq = [a0 + dx * t1, b0 + db * t1];
        const P = [[A[0] + px, A[1] + pz], [Bq[0] + px, Bq[1] + pz], [Bq[0] - px, Bq[1] - pz], [A[0] - px, A[1] - pz]].map(([a, b]) => [a, S.fy(a, b) - Y0 + lift, b]);
        arr.push(P);
      }
    };
    const quads = (list, mat) => {
      if (!list.length) return;
      const p = [], u = [];
      for (const P of list) { for (const k of [0, 2, 1, 0, 3, 2]) { p.push(...P[k]); u.push(P[k][0] * 0.5, P[k][2] * 0.5); } }
      const gg = new THREE.BufferGeometry(); gg.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); gg.setAttribute('uv', new THREE.Float32BufferAttribute(u, 2)); gg.computeVertexNormals();
      const mm = new THREE.Mesh(gg, mat); mm.receiveShadow = true; g.add(mm); S.disposables.push(gg);
    };
    if (L.edge) {
      const e = 0.32, zb = L.floor ? L.floor.z0 : hd;
      put(strips, -hx, -hd + e / 2, hx, -hd + e / 2, e, 0.015);
      put(strips, -hx + e / 2, -hd + e, -hx + e / 2, hd, e, 0.015);
      put(strips, hx - e / 2, -hd + e, hx - e / 2, hd, e, 0.015);
      quads(strips, L.edge === 0x2b2c2f ? M.edgeDark : M.edgeLight);
      void zb;
    }
    if (L.bays) {
      const lines = [], hatch = [];
      for (const s of L.slots) if (!s.inside) { put(lines, s.x - 1.8, s.z - 2.6, s.x - 1.8, s.z + 2.6, 0.1); put(lines, s.x + 1.8, s.z - 2.6, s.x + 1.8, s.z + 2.6, 0.1); }
      const H2 = L.handover; put(hatch, H2.x - 1.6, H2.z - 2.6, H2.x + 1.6, H2.z - 2.6, 0.12); put(hatch, H2.x - 1.6, H2.z + 2.6, H2.x + 1.6, H2.z + 2.6, 0.12);
      put(hatch, H2.x - 1.6, H2.z - 2.6, H2.x - 1.6, H2.z + 2.6, 0.12); put(hatch, H2.x + 1.6, H2.z - 2.6, H2.x + 1.6, H2.z + 2.6, 0.12);
      for (let k = -2; k <= 2; k++) put(hatch, H2.x - 1.5, H2.z + k - 0.9, H2.x + 1.5, H2.z + k + 0.9, 0.1);
      quads(lines, M.line); quads(hatch, M.yellow);
    }
  }
  // the headline car's podium: a dark gloss drum in a brushed steel band, its base hidden in the forecourt
  podium(S, g) {
    const M = this.mats, P = S.L.podium, top = S.podY - S.floorY, bot = S.fy(P.x, P.z) - S.floorY - 0.3;
    const add = (geo, mat, y) => { const m = new THREE.Mesh(geo, mat); m.position.set(P.x, y, P.z); m.castShadow = m.receiveShadow = true; g.add(m); S.disposables.push(geo); };
    add(new THREE.CylinderGeometry(P.r, P.r + 0.05, top - bot - 0.03, 64), M.steel, (top - 0.03 + bot) / 2);
    add(new THREE.CylinderGeometry(P.r - 0.12, P.r - 0.12, 0.03, 64), M.podium, top - 0.015);
    add(new THREE.TorusGeometry(P.r + 0.02, 0.018, 6, 72).rotateX(Math.PI / 2), M.lightcool, S.fy(P.x, P.z) - S.floorY + 0.05);
  }
  // the back-street lot's fence (chain-link on concrete posts, three strands of barbed wire over it) and its bunting
  fence(S, g) {
    const M = this.mats, Y0 = S.floorY, F = FENCE, at = (a, b) => S.fy(a, b) - Y0;
    const runs = [[[-F.x, F.zf], [-F.x, F.zb]], [[-F.x, F.zb], [F.x, F.zb]], [[F.x, F.zb], [F.x, F.zf]]];
    const cp = [], cu = [], posts = [], wires = [];
    const box = (arr, a, b, y0, y1, s) => arr.push([a, b, y0, y1, s]);
    for (const [[a0, b0], [a1, b1]] of runs) {
      const l = Math.hypot(a1 - a0, b1 - b0), n = Math.round(l / 3);
      let u0 = 0;
      for (let k = 0; k < n; k++) {
        const t0 = k / n, t1 = (k + 1) / n, A = [a0 + (a1 - a0) * t0, b0 + (b1 - b0) * t0], Bq = [a0 + (a1 - a0) * t1, b0 + (b1 - b0) * t1];
        const ya = at(...A), yb = at(...Bq), u1 = u0 + l / n;
        cp.push(A[0], ya + 0.04, A[1], Bq[0], yb + 0.04, Bq[1], Bq[0], yb + F.h, Bq[1], A[0], ya + 0.04, A[1], Bq[0], yb + F.h, Bq[1], A[0], ya + F.h, A[1]);
        cu.push(u0, 0, u1, 0, u1, F.h, u0, 0, u1, F.h, u0, F.h);
        u0 = u1;
        box(posts, A[0], A[1], ya - 0.3, ya + F.h + 0.42, 0.13);
        for (const h of [F.h + 0.1, F.h + 0.22, F.h + 0.34]) wires.push([A[0], ya + h, A[1], Bq[0], yb + h, Bq[1]]);
      }
      box(posts, a1, b1, at(a1, b1) - 0.3, at(a1, b1) + F.h + 0.42, 0.15);
    }
    const geoC = new THREE.BufferGeometry(); geoC.setAttribute('position', new THREE.Float32BufferAttribute(cp, 3)); geoC.setAttribute('uv', new THREE.Float32BufferAttribute(cu, 2)); geoC.computeVertexNormals();
    const mc = new THREE.Mesh(geoC, M.chain); mc.castShadow = true; g.add(mc); S.disposables.push(geoC);
    const boxes = (list, mat) => {
      const gs = list.map(([a, b, y0, y1, s]) => new THREE.BoxGeometry(s, y1 - y0, s).translate(a, (y0 + y1) / 2, b));
      const geo = mergeGeometries(gs); gs.forEach(x => x.dispose()); const m = new THREE.Mesh(geo, mat); m.castShadow = m.receiveShadow = true; g.add(m); S.disposables.push(geo);
    };
    boxes(posts, M.concrete);
    const rods = (list, r, mat) => {
      const gs = list.map(([ax, ay, az, bx, by, bz]) => { const v = new THREE.Vector3(bx - ax, by - ay, bz - az), l = v.length(); const c = new THREE.CylinderGeometry(r, r, l, 5); c.translate(0, l / 2, 0);
        c.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), v.normalize())); c.translate(ax, ay, az); return c; });
      const geo = mergeGeometries(gs); gs.forEach(x => x.dispose()); const m = new THREE.Mesh(geo, mat); g.add(m); S.disposables.push(geo);
    };
    rods(wires, 0.008, M.wire);
    // bunting: scaffold poles at the corners, strings across the front and corner to corner, pennants all along
    const poles = [[-13.55, -9.55], [13.55, -9.55], [-13.55, 9.55], [13.55, 9.55]], PH = 4.7;
    rods(poles.map(([a, b]) => [a, at(a, b) - 0.2, b, a, at(a, b) + PH + 0.1, b]), 0.024, M.pole);
    const strings = [[0, 1, 0.8], [0, 3, 1.3], [1, 2, 1.3], [2, 3, 0.8]], line = [], pp = [], pc = [];
    const COLS = [0xd8261c, 0xf2c619, 0x1f5fbf, 0x2f9a3e, 0xf5f5f0, 0xf26a10].map(c => new THREE.Color(c));
    let ci = 0;
    for (const [i, j, sag] of strings) {
      const [a0, b0] = poles[i], [a1, b1] = poles[j], y0 = at(a0, b0) + PH, y1 = at(a1, b1) + PH, l = Math.hypot(a1 - a0, b1 - b0);
      const pt = t => [a0 + (a1 - a0) * t, y0 + (y1 - y0) * t - sag * 4 * t * (1 - t), b0 + (b1 - b0) * t];
      const n = Math.ceil(l / 0.9);
      for (let k = 0; k < n; k++) line.push([...pt(k / n), ...pt((k + 1) / n)]);
      const m = Math.floor(l / 0.42);
      for (let k = 1; k < m; k++) {
        const t = k / m, w = 0.11 / l, A = pt(t - w), Bq = pt(t + w), C = pt(t); C[1] -= 0.3;
        pp.push(...A, ...Bq, ...C); const col = COLS[ci++ % COLS.length]; for (let q = 0; q < 3; q++) pc.push(col.r, col.g, col.b);
      }
    }
    rods(line, 0.006, M.wire);
    const geoP = new THREE.BufferGeometry(); geoP.setAttribute('position', new THREE.Float32BufferAttribute(pp, 3)); geoP.setAttribute('color', new THREE.Float32BufferAttribute(pc, 3)); geoP.computeVertexNormals();
    const mp = new THREE.Mesh(geoP, M.pennant); g.add(mp); S.disposables.push(geoP);
  }
  // ---------------------------------------------------------------- footprints (tiles.extraFootprints)
  footprints(S) {
    const L = S.L, out = [], Y = S.floorY;
    const rect = (a0, b0, a1, b1, h, base = Y - 2) => {
      const P = [[a0, b0], [a1, b0], [a1, b1], [a0, b1]].map(([a, b]) => S.w(a, b));
      out.push({ pts: new Float32Array(P.flat()), top: Y + h, base, dealer: S.id });
    };
    const Z = L.glazing, skip = new Set(Z?.replace || []);
    for (const [a0, b0, a1, b1, h] of [...(L.walls || []).filter((w, i) => !skip.has(i)), ...(Z?.solid || [])]) {
      // (long walls in lengths of 12 m at most)
      const n = Math.max(1, Math.ceil(Math.max(a1 - a0, b1 - b0) / 12)), alongA = a1 - a0 >= b1 - b0;
      for (let k = 0; k < n; k++) alongA ? rect(a0 + (a1 - a0) * k / n, b0, a0 + (a1 - a0) * (k + 1) / n, b1, h) : rect(a0, b0 + (b1 - b0) * k / n, a1, b0 + (b1 - b0) * (k + 1) / n, h);
    }
    for (const [a, b, h] of S.posts || []) rect(a - 0.2, b - 0.2, a + 0.2, b + 0.2, h);
    // (v1.7.1) a pane of glass stops you while it's whole (shatter() takes it out)
    for (const q of S.panes || []) {
      if (!q.wall || q.broken) continue;
      if (q.b0 === q.b1) rect(q.a0, q.b0 - 0.25, q.a1, q.b0 + 0.25, q.y1); else rect(q.a0 - 0.22, q.b0, q.a0 + 0.22, q.b1, q.y1);
      q.fp = out[out.length - 1];
    }
    if (L.fence) {
      const F = FENCE, t = 0.12;
      for (let b = F.zf; b < F.zb; b += 6) { rect(-F.x - t, b, -F.x + t, Math.min(F.zb, b + 6), 2.6); rect(F.x - t, b, F.x + t, Math.min(F.zb, b + 6), 2.6); }
      for (let a = -F.x; a < F.x; a += 7) rect(a, F.zb - t, Math.min(F.x, a + 7), F.zb + t, 2.6);
    }
    // the cars' plinths aren't walls; the turntables and the podium are decks
    S.foot = out;
    this.addFoot(S);
  }
  addFoot(S) {
    const T = this.G.tiles;
    const arr = (T.extraFootprints ||= []);
    for (const f of S.foot) if (!arr.includes(f)) arr.push(f);
    S.fpArr = arr;
  }
  removeFoot(S) {
    const T = this.G.tiles, arr = T?.extraFootprints;
    if (arr && S.foot.length) { const set = new Set(S.foot); for (let i = arr.length - 1; i >= 0; i--) if (set.has(arr[i])) arr.splice(i, 1); }
    S.foot = []; S.fpArr = null;
  }
  // ---------------------------------------------------------------- the stock
  period(S) { return Math.floor((this.G.world?.time ?? Date.now() / 1000) / 86400 / S.T.restockDays); }
  sold(S) { const me = this.G.brothers?.me, r = me?.dealerSold?.[S.id]; return r && r.p === this.period(S) ? new Set(r.s) : new Set(); }
  // the listings this period: one a slot (the same for everyone on the same game day)
  listings(S) {
    const per = this.period(S), r = rng(S.id + ':' + per), cat = CATALOGUE[S.tier], L = S.L;
    const star = cat.find(c => c.star), rest = cat.filter(c => !c.star);
    const shuffle = a => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
    const others = L.slots.filter(s => !s.star).length;
    const must = rest.filter(c => c.always), opt = rest.filter(c => !c.always);
    let pool = shuffle(opt.slice());
    while (pool.length < others - must.length) pool = pool.concat(shuffle(opt.slice()));
    pool = must.concat(pool).slice(0, others);
    // (the dearest go inside, on the turntables)
    const inside = L.slots.filter(s => s.inside).length;
    pool.sort((p, q) => q.price - p.price);
    const ins = pool.slice(0, inside), outs = shuffle(pool.slice(inside));
    const out = [];
    L.slots.forEach((s, k) => {
      const item = s.star && star ? star : s.inside ? ins.shift() : outs.shift();
      if (!item || !MODELS[item.model]) return;
      const year = item.years[0] + Math.floor(r() * (item.years[1] - item.years[0] + 1));
      const yt = item.years[1] > item.years[0] ? (year - item.years[0]) / (item.years[1] - item.years[0]) : 0.5;
      // (older, further: the miles follow the year, with some spread)
      let m = item.miles[1] - (item.miles[1] - item.miles[0]) * Math.max(0, Math.min(1, yt * 0.7 + r() * 0.3 + (r() - 0.5) * 0.2));
      m = S.tier === 'lot' ? Math.round(m / 100) * 100 : S.tier === 'prestige' ? Math.round(m / 10) * 10 : Math.round(m);
      const paint = item.paints[Math.floor(r() * item.paints.length)];
      out.push({ slot: k, item, year, miles: m, paint, price: priceFor(S.tier, item, year, m, r), colour: colourName(paint), period: per, site: S.id });
    });
    return out;
  }
  slotPose(S, s) {
    const [x, z] = S.w(s.x, s.z);
    const y = s.on === 'turn' ? S.floorY + S.L.ttH : s.on === 'podium' ? S.podY : s.on === 'floor' ? S.floorY : S.fy(s.x, s.z);
    return { x, z, y, heading: S.heading(s.a + (S.tier === 'lot' ? ((s.x * 7.3 + s.z * 3.1) % 7) - 3.5 : 0)) };
  }
  stock(S) {
    const G = this.G, sold = this.sold(S);
    S.cars = []; S.list = this.listings(S);
    for (const Lst of S.list) {
      if (sold.has(Lst.slot)) continue;
      const s = S.L.slots[Lst.slot], P = this.slotPose(S, s);
      // (a car already standing there, yours perhaps, bought here last time: the slot stays empty)
      if (G.traffic.list.some(v => !v.dead && Math.abs(v.x - P.x) < 3 && Math.abs(v.z - P.z) < 3 && Math.hypot(v.x - P.x, v.z - P.z) < 2.6)) continue;
      const id = `sale-${S.id}-${Lst.slot}-${Lst.period}`; if (G.traffic.byId.has(id)) continue;
      const v = G.traffic.add({ id, kind: 'parked', model: Lst.item.model, paint: Lst.paint, x: P.x, y: P.y, z: P.z, heading: P.heading, parked: true });
      v.forSale = Lst; Lst.v = v; v.dealer = S.id; v.fuel = S.tier === 'lot' ? 0.18 + ((Lst.slot * 0.37) % 0.3) : 1;
      if (!seatVehiclePose(G.tiles, v, v.def)) v.y = P.y;
      S.cars.push(v);
    }
    this.cards(S);
  }
  // the price cards: a card on a stake (a stand, at the prestige lot) at each car's nose, the lot's cards in one atlas
  cards(S) {
    const M = this.mats, g = S.group; if (!g) return;
    if (S.cards) { for (const m of S.cards) { g.remove(m); m.geometry.dispose(); } S.cards = null; }
    if (S.cardTex) { S.cardTex.dispose(); S.cardTex = null; }
    if (S.cardMat) { S.cardMat.dispose(); S.cardMat = null; }
    const live = S.cars.filter(v => v.forSale && !v.dead);
    if (!live.length) return;
    const CW = 256, CH = 160, cols = 4, rows = 6;
    const c = canvas(CW * cols, CH * rows, (gg) => {
      live.forEach((v, i) => drawCard(gg, (i % cols) * CW, Math.floor(i / cols) * CH, CW, CH, S.tier, v.forSale));
      gg.fillStyle = S.tier === 'prestige' ? '#121418' : S.tier === 'motors' ? '#ffffff' : '#c8f02a'; gg.fillRect((cols - 1) * CW, (rows - 1) * CH, CW, CH);   // (the backs)
    });
    const tex = S.cardTex = texOf(c);
    const cardMat = S.cardMat = new THREE.MeshStandardNodeMaterial({ map: tex, roughness: 0.6, emissiveMap: tex, emissive: 0xffffff, emissiveIntensity: 0.08 });
    const pos = [], uv = [], posts = [];
    const cw = S.tier === 'prestige' ? 0.64 : 0.56, ch = cw * CH / CW, hy = S.tier === 'prestige' ? 0.92 : 0.82;
    live.forEach((v, i) => {
      const s = S.L.slots[v.forSale.slot], L = v.def.L;
      const fa = Math.sin(s.a * D2R), fb = -Math.cos(s.a * D2R);   // the car's forward in the lot's frame
      const off = s.on === 'turn' ? S.L.ttR + 0.45 : s.on === 'podium' ? S.L.podium.r + 0.5 : L / 2 + 0.55;
      const a = s.x + fa * off, b = s.z + fb * off;
      const y0 = (s.on === 'turn' || s.on === 'floor' ? S.floorY : S.fy(a, b)) - S.floorY;
      const ra = -fb, rb = fa;   // (the card's right as seen from in front: across the car)
      const u0 = (i % cols) / cols, v1 = 1 - Math.floor(i / cols) / rows, u1 = u0 + 1 / cols, v0 = v1 - 1 / rows;
      const bu0 = (cols - 1) / cols, bv1 = 1 / rows;
      const tl = (k) => [a + ra * cw / 2 * k, 0, b + rb * cw / 2 * k];
      const L0 = tl(1), R0 = tl(-1), yb = y0 + hy - ch / 2, yt = y0 + hy + ch / 2;
      // front (facing the way the car faces), back (blank)
      const f = [[L0[0], yb, L0[2]], [R0[0], yb, R0[2]], [R0[0], yt, R0[2]], [L0[0], yt, L0[2]]].map(p => [p[0] + fa * 0.012, p[1], p[2] + fb * 0.012]);
      for (const k of [0, 1, 2, 0, 2, 3]) pos.push(...f[k]);
      uv.push(u0, v0, u1, v0, u1, v1, u0, v0, u1, v1, u0, v1);
      const bk = [[R0[0], yb, R0[2]], [L0[0], yb, L0[2]], [L0[0], yt, L0[2]], [R0[0], yt, R0[2]]].map(p => [p[0] - fa * 0.012, p[1], p[2] - fb * 0.012]);
      for (const k of [0, 1, 2, 0, 2, 3]) pos.push(...bk[k]);
      uv.push(bu0 + 0.01, 0.01, bu0 + 0.2, 0.01, bu0 + 0.2, bv1 - 0.01, bu0 + 0.01, 0.01, bu0 + 0.2, bv1 - 0.01, bu0 + 0.01, bv1 - 0.01);
      posts.push(new THREE.BoxGeometry(0.035, hy - ch / 2, 0.035).translate(a, y0 + (hy - ch / 2) / 2, b));
      posts.push(new THREE.BoxGeometry(cw + 0.04, ch + 0.04, 0.02).applyMatrix4(new THREE.Matrix4().makeRotationY(Math.atan2(fa, fb))).translate(a, y0 + hy, b));
    });
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); geo.computeVertexNormals();
    const mc = new THREE.Mesh(geo, cardMat);
    const pg = mergeGeometries(posts); posts.forEach(x => x.dispose());
    const mp = new THREE.Mesh(pg, S.tier === 'lot' ? M.wood : S.tier === 'prestige' ? M.steel : M.dark); mp.castShadow = true;
    g.add(mc, mp); S.cards = [mc, mp];
  }
  // ---------------------------------------------------------------- looking at a car
  findFocus() {
    const G = this.G, me = G.brothers?.me; let best = null, bd = REACH;
    const busy = !me || me.vehicle || me.inside || G.garage?.open || G.racing?.race || G.drone?.active || G.fishing?.active || G.transit?.ride;
    if (!busy) for (const S of this.sites) {
      if (!S.built || S.raided || Math.abs(me.x - S.x) > S.R + 4 || Math.abs(me.z - S.z) > S.R + 4) continue;   // (v1.7.1: nobody to sell it you now)
      for (const v of S.cars) {
        if (!v.forSale || v.dead || v.burnt || (v.fire && !v.fire.out)) continue;   // (one that's been set alight isn't for sale)
        const c = Math.cos(v.heading), s = Math.sin(v.heading), rx = me.x - v.x, rz = me.z - v.z;
        const f = Math.abs(rx * c + rz * s) - v.def.L / 2, side = Math.abs(-rx * s + rz * c) - v.def.W / 2;
        const d = Math.max(f, side, 0);
        if (d < bd && Math.abs((me.y ?? v.y) - v.y) < 1.6) { bd = d; best = v; }
      }
    }
    this.focus = best; this.focusD = bd;
    this.updatePrompt();
  }
  // the use button (F, Enter, Triangle) is for the car for sale in front of you, unless a car you can get into is nearer
  // (hud.js labels the button by it)
  claims(near) {
    if (!this.focus || this.open) return false;
    if (!near) return true;
    const me = this.G.brothers.me;
    return Math.hypot(near.x - me.x, near.z - me.z) - near.def.W / 2 >= this.focusD - 0.2;
  }
  // player.js: the use button
  use() { if (!this.claims(this.G.brothers.nearestVehicle?.())) return false; this.openPanel(this.focus); return true; }
  siteOf(v) { return this.sites.find(S => S.id === v?.dealer); }
  // ---------------------------------------------------------------- buying
  canPay(S, price) {
    const me = this.G.brothers.me, c = cash(me), b = me.bank || 0;
    return S.T.pay === 'cash' ? c + 1e-6 >= price : c + b + 1e-6 >= price;
  }
  buy() {
    const G = this.G, v = this.sel, S = this.siteOf(v), L = v?.forSale; if (!S || !L) return;
    const me = G.brothers.me, price = L.price;
    if (!this.canPay(S, price)) { this.flash(S.T.pay === 'cash' ? 'Not enough cash on you' : 'Not enough money', true); return; }
    if (S.T.pay === 'cash') spend(me, price);
    else { const fromBank = Math.min(me.bank || 0, price); me.bank = Math.round(((me.bank || 0) - fromBank) * 100) / 100; if (price - fromBank > 0) spend(me, price - fromBank); }
    // yours: kept and saved like any car you've had, the keys in it
    v.forSale = null; v.owner = me.short; v.dealer = null; v.persistent = true; v.bought = true;
    G.save?.markVehicle ? G.save.markVehicle(v) : (v.free = true);
    const rec = (me.dealerSold ||= {}), r = rec[S.id];
    rec[S.id] = r && r.p === L.period ? { p: r.p, s: [...new Set([...r.s, L.slot])] } : { p: L.period, s: [L.slot] };
    // a showroom car is brought round to the handover bay
    const slot = S.L.slots[L.slot];
    if (slot.inside && S.L.handover) {
      const H = S.L.handover, [x, z] = S.w(H.x, H.z), clear = !G.traffic.list.some(o => o !== v && !o.dead && Math.hypot(o.x - x, o.z - z) < 2.8);
      const P = clear ? H : { x: H.x + 4, z: H.z };
      const [px, pz] = S.w(P.x, P.z); v.x = px; v.z = pz; v.y = S.fy(P.x, P.z); v.heading = S.heading(H.a);
      seatVehiclePose(G.tiles, v, v.def);
    }
    this.cards(S);
    G.hud?.banner?.(`SOLD · ${L.item.name} · ${money(price)}`, 'clear', 4);
    this.closePanel();
    // (v1.4.6) handed the keys and sat straight in it, engine running: drive it away. (Before, you walked to it
    // yourself, and it was easy to end up at the wrong car)
    const B = G.brothers;
    if (B?.toggleVehicle && !me.vehicle && !me.inside) {
      v.free = true; v.parked = true; v.occupied = false; v.hidden = false;
      B.toggleVehicle(v);
      if (me.vehicle === v.id) { v.paidFor = true; G.hud?.toast?.(slot.inside ? 'It’s yours: they brought it round to the front. Drive it away' : 'It’s yours: keys in, engine running. Drive it away', 5); return; }
    }
    G.hud?.toast?.(slot.inside ? 'It’s yours. They’ve brought it round to the front: the keys are in it' : 'It’s yours: the keys are in it', 5);
  }
  haggle() {
    const v = this.sel, S = this.siteOf(v), L = v?.forSale; if (!S || !L || S.tier !== 'lot') return;
    if (L.haggled) { this.flash('"I’ve told you, that’s my best price"', true); return; }
    L.haggled = true;
    const r = rng(L.site + L.slot + L.period + 'h')();
    if (r < 0.6) {
      const off = Math.max(50, Math.round(L.price * (0.07 + r * 0.14) / 25) * 25); L.price = Math.max(195, L.price - off);
      this.flash(`"Go on then, ${money(L.price)} cash and it’s yours"`); this.cards(S);
    } else this.flash('"Do I look like a charity? Price is the price"', true);
    this.renderPanel();
  }
  // ---------------------------------------------------------------- the prompt and the panel
  buildUI() {
    if (!document.body) return;
    const btn = this.promptBtn = document.createElement('button');
    btn.id = 'gc-dealer-prompt';
    btn.style.cssText = 'position:fixed;left:50%;bottom:24%;transform:translateX(-50%);z-index:45;display:none;padding:11px 22px;border-radius:999px;border:2px solid #d8b25a;background:rgba(12,14,18,.9);color:#fff;font:700 15px/1.2 GCSans,system-ui,sans-serif;box-shadow:0 6px 24px rgba(0,0,0,.4);cursor:pointer;backdrop-filter:blur(8px);max-width:92vw;white-space:nowrap;overflow:hidden;text-overflow:ellipsis';
    btn.onclick = () => this.use();
    document.body.appendChild(btn);
    const st = document.createElement('style'); st.id = 'gc-dealer-css';
    st.textContent = `
body.dealer-on #hud,body.dealer-on #gcRadioButton,body.dealer-on #gcRadioNow,body.dealer-on .reticle,body.dealer-on #reticle,body.dealer-on #wheel,body.dealer-on #speedo,body.dealer-on #touch,body.dealer-on #btns{display:none!important}
#gc-dealer{position:fixed;inset:0;z-index:86;display:none;pointer-events:none;font-family:GCSans,system-ui,-apple-system,"Segoe UI",sans-serif;color:#f2f5fa}
#gc-dealer .dk{position:absolute;left:max(12px,env(safe-area-inset-left));top:12px;bottom:12px;width:min(380px,46vw);display:flex;flex-direction:column;pointer-events:auto;background:rgba(9,10,13,.9);border-radius:8px;overflow:hidden;box-shadow:0 18px 40px rgba(0,0,0,.55);backdrop-filter:blur(10px)}
#gc-dealer .bn{position:relative;padding:14px 16px 12px;background:linear-gradient(120deg,var(--acc),#0b0d11 95%)}
#gc-dealer .bn b{display:block;font:var(--hf);letter-spacing:var(--hs);text-transform:uppercase;text-shadow:0 2px 0 rgba(0,0,0,.35)}
#gc-dealer .bn small{display:block;margin-top:5px;font-size:11px;font-weight:700;letter-spacing:.08em;text-transform:uppercase;opacity:.86}
#gc-dealer .bd{flex:1;overflow-y:auto;padding:14px 16px;scrollbar-width:thin}
#gc-dealer .nm{font:800 clamp(18px,3.2vh,24px)/1.15 GCSans,system-ui,sans-serif}
#gc-dealer .meta{margin-top:6px;font-size:13px;color:#c8d0dc;font-weight:600}
#gc-dealer .spec{margin-top:4px;font-size:12.5px;color:#9aa6b6}
#gc-dealer .pr{margin:14px 0 10px;font:var(--pf);color:var(--acc)}
#gc-dealer .pr s{font-size:.5em;color:#8b95a3;margin-left:8px}
#gc-dealer .row{display:grid;grid-template-columns:96px 1fr 54px;align-items:center;gap:8px;margin:6px 0;font-size:11px;font-weight:800;letter-spacing:.06em;text-transform:uppercase;color:#c6d0de}
#gc-dealer .bar{height:7px;background:rgba(255,255,255,.12);border-radius:2px;overflow:hidden}#gc-dealer .bar i{display:block;height:100%;background:var(--acc)}
#gc-dealer .row span:last-child{text-align:right;color:#fff}
#gc-dealer .note{margin-top:12px;font-size:12px;line-height:1.4;color:#aeb8c6}
#gc-dealer .pay{margin-top:10px;font-size:12.5px;font-weight:700;color:#d6dde8}
#gc-dealer .pay.no{color:#ff7a7a}
#gc-dealer .ft{display:flex;flex-wrap:wrap;gap:6px;padding:10px 12px;background:#000}
#gc-dealer .b{flex:1;min-width:64px;padding:11px 8px;border-radius:5px;border:1px solid rgba(255,255,255,.2);background:rgba(255,255,255,.07);color:#fff;font:900 13px/1 GCSans,system-ui,sans-serif;letter-spacing:.04em;text-transform:uppercase;cursor:pointer}
#gc-dealer .b.go{flex:2.2;border:0;background:var(--acc);color:#0b0d11}
#gc-dealer .b.st{flex:.9;border-color:rgba(255,90,90,.55);color:#ff9a9a}
#gc-dealer .b.go:disabled{background:#3b4350;color:#9aa4b2;cursor:default}
#gc-dealer .hint{padding:0 12px 10px;background:#000;font-size:11px;color:#7f8b9b}
#gc-dealer .cnt{position:absolute;right:14px;top:14px;font-size:11px;font-weight:800;opacity:.8}
#gc-dealer .fl{position:absolute;left:50%;top:16%;transform:translateX(-50%);padding:10px 18px;border-radius:5px;background:rgba(9,10,13,.92);font-weight:800;font-size:14px;opacity:0;transition:opacity .25s;white-space:nowrap}
@media (max-height:440px){#gc-dealer .bd{padding:10px 12px}#gc-dealer .row{margin:3px 0}#gc-dealer .note{display:none}}
`;
    document.head.appendChild(st);
    const root = this.root = document.createElement('div'); root.id = 'gc-dealer';
    root.innerHTML = '<div class="dk"><div class="bn"><b></b><small></small><div class="cnt"></div></div><div class="bd"></div><div class="ft"></div><div class="hint"></div></div><div class="fl"></div>';
    document.body.appendChild(root);
    // (in the capture phase, ahead of the game's keys: while the panel's open, the keys are the panel's alone)
    addEventListener('keydown', e => {
      if (e.target && (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA')) return;
      if (!this.open) { if ((e.key === 'e' || e.key === 'E') && !e.repeat && this.focus && !this.G.garage?.at && this.use()) e.stopPropagation(); return; }
      if (/^F\d+$/.test(e.key)) return;   // (F11, F12...)
      e.stopPropagation();
      if (e.repeat && !/^Arrow/.test(e.key)) return;
      if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') { this.browse(-1); e.preventDefault(); }
      else if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') { this.browse(1); e.preventDefault(); }
      else if (e.key === 'Enter') { this.buy(); e.preventDefault(); }
      else if (e.key === 'h' || e.key === 'H') this.haggle();
      else if (e.key === 'x' || e.key === 'X') { this.steal(); e.preventDefault(); }
      else if (e.key === 'Escape' || e.key === 'Backspace' || e.key === 'f' || e.key === 'F') { this.closePanel(); e.preventDefault(); }
    }, true);
  }
  updatePrompt() {
    const b = this.promptBtn; if (!b) return;
    const v = this.focus;
    if (v && !this.open) {
      const S = this.siteOf(v), L = v.forSale, k = this.G.padActive ? '△' : 'F';
      const txt = `🔑 ${k} View · ${L.year} ${L.item.name} · ${money(L.price)}`;
      if (b.textContent !== txt) b.textContent = txt;
      b.style.borderColor = S?.T.blip || '#d8b25a';
      b.style.display = 'block';
    } else if (b.style.display !== 'none') b.style.display = 'none';
  }
  openPanel(v) {
    const G = this.G, S = this.siteOf(v); if (!S || !this.root) return;
    this.open = true; this.sel = v; this.orbit = 0; this._viewOf = null; this._fov0 = G.camera.fov;
    const st = { prestige: ['#d8b25a', 'italic 400 clamp(19px,3.4vh,26px)/1.05 Georgia,"Times New Roman",serif', '.06em', '300 clamp(30px,6vh,44px)/1 Georgia,serif'],
      motors: ['#3d8bff', 'italic 900 clamp(18px,3.4vh,25px)/1 GCSans,system-ui,sans-serif', '-.01em', '900 clamp(30px,6vh,42px)/1 GCSans,system-ui,sans-serif'],
      lot: ['#ffb020', '900 clamp(20px,3.6vh,28px)/1 Impact,"Arial Black",sans-serif', '.02em', '900 clamp(32px,6.4vh,46px)/1 Impact,"Arial Black",sans-serif'] }[S.tier];
    const R = this.root.style; R.setProperty('--acc', st[0]); R.setProperty('--hf', st[1]); R.setProperty('--hs', st[2]); R.setProperty('--pf', st[3]);
    this.root.style.display = 'block'; document.body.classList.add('dealer-on');
    if (this.promptBtn) this.promptBtn.style.display = 'none';
    this.renderPanel();
  }
  closePanel() {
    const G = this.G; if (!this.open) return;
    this.open = false; this.sel = null;
    for (const k of ['use', 'horn', 'map', 'phone']) G.input?.pressed?.delete(k);   // (nothing pressed meanwhile goes through after)
    if (this.root) this.root.style.display = 'none';
    document.body.classList.remove('dealer-on');
    const cam = G.camera; if (cam.clearViewOffset) cam.clearViewOffset(); if (this._fov0) { cam.fov = this._fov0; cam.updateProjectionMatrix(); }
  }
  browse(k) {
    const S = this.siteOf(this.sel); if (!S) return;
    const cars = S.cars.filter(v => v.forSale && !v.dead); if (!cars.length) return;
    const i = cars.indexOf(this.sel); this.sel = cars[(i + k + cars.length) % cars.length];
    this.renderPanel();
  }
  flash(t, bad = false) {
    const e = this.root?.querySelector('.fl'); if (!e) { this.G.hud?.toast?.(t); return; }
    e.textContent = t; e.style.color = bad ? '#ff8080' : '#9ff0b8'; e.style.opacity = '1';
    clearTimeout(this._fl); this._fl = setTimeout(() => { e.style.opacity = '0'; }, 2200);
  }
  renderPanel() {
    const v = this.sel, S = this.siteOf(v), L = v?.forSale; if (!S || !L || !this.root) { this.closePanel(); return; }
    const G = this.G, me = G.brothers.me, q = s => this.root.querySelector(s);
    q('.bn b').textContent = S.name; q('.bn small').textContent = `${S.T.name} · ${S.area}`;
    const cars = S.cars.filter(c => c.forSale && !c.dead); q('.cnt').textContent = `${cars.indexOf(v) + 1} / ${cars.length}`;
    const R = carRatings(L.item.model);
    const bar = (label, val, txt) => `<div class="row"><span>${label}</span><div class="bar"><i style="width:${Math.max(4, Math.min(100, val))}%"></i></div><span>${txt}</span></div>`;
    const note = { prestige: 'Supplied with a full valet, a fresh service and our 12-month prestige warranty. Delivered to your door or collected from the showroom.',
      motors: 'Every car HPI-clear, with 12 months’ MOT and a 3-month warranty. Part exchange and finance welcome.',
      lot: 'Sold as seen. No warranty, no refunds, cash only. Starts first time (usually).' }[S.tier];
    const c = cash(me), b = me.bank || 0, ok = this.canPay(S, L.price);
    const pay = S.T.pay === 'cash' ? `Cash only · you have ${money(c)} on you` : `Card or cash · ${money(b)} in the bank, ${money(c)} on you`;
    q('.bd').innerHTML = `<div class="nm">${L.year} ${L.item.name}</div>
      <div class="meta">${miles(L.miles)} · ${L.colour[0].toUpperCase() + L.colour.slice(1)}</div>
      <div class="spec">${L.item.spec.replace(/[\d,]+ bhp/, R.hp.toLocaleString('en-GB') + ' bhp')}</div>
      <div class="pr">${money(L.price)}</div>
      ${bar('Top speed', R.speed, R.vmaxMph + ' mph')}${bar('Power', R.accel, R.hp + ' bhp')}${bar('Handling', R.handling, R.handling)}${bar('Braking', R.braking, R.braking)}${bar('Class', R.overall, R.cls)}
      <div class="note">${note}</div><div class="pay${ok ? '' : ' no'}">${pay}${ok ? '' : ' · not enough'}</div>`;
    const ft = q('.ft'); ft.innerHTML = '';
    const mk = (label, fn, cls = '') => { const e = document.createElement('button'); e.className = 'b ' + cls; e.textContent = label; e.onclick = fn; ft.appendChild(e); return e; };
    mk('◀', () => this.browse(-1));
    const go = mk(ok ? `Buy ${money(L.price)}` : 'Can’t afford', () => this.buy(), 'go'); go.disabled = !ok;
    mk('▶', () => this.browse(1));
    if (S.tier === 'lot') mk(L.haggled ? 'Haggled' : 'Haggle', () => this.haggle());
    mk('Steal', () => this.steal(), 'st');
    mk('Leave', () => this.closePanel());
    q('.hint').textContent = G.padActive ? '← → browse · ✕ buy' + (S.tier === 'lot' ? ' · □ haggle' : '') + ' · R2 steal · ○ leave' : '← → browse · Enter buy' + (S.tier === 'lot' ? ' · H haggle' : '') + ' · X steal · Esc leave';
  }
  // controller.js: the pad while the panel's open
  pad(tap, B) {
    if (tap(B.LEFT) || tap(B.L1)) this.browse(-1); else if (tap(B.RIGHT) || tap(B.R1)) this.browse(1);
    else if (tap(B.X)) this.buy(); else if (tap(B.SQ)) this.haggle(); else if (B.R2 != null && tap(B.R2)) this.steal(); else if (tap(B.O) || tap(B.TRI)) this.closePanel();
  }
  // the camera goes round the car on show, framed right of the panel
  tickPanel(dt) {
    const G = this.G, v = this.sel;
    if (!v || v.dead || !v.forSale) { this.closePanel(); return; }
    this.orbit += dt * 0.35;
    const cam = G.camera, L = v.def.L;
    if (this._viewOf !== v) { this._viewOf = v; this._view = this.viewAngle(v, Math.max(5.2, L * 1.2 + 1.5)); }
    const r = this._view.r;
    const W = innerWidth, H = innerHeight, dock = this.root.querySelector('.dk').getBoundingClientRect().right || 0;
    if (cam.setViewOffset) cam.setViewOffset(W, H, -dock / 2, 0, W, H);
    const a = this._view.th + Math.sin(this.orbit) * 0.22;
    cam.position.set(v.x + Math.cos(a) * r, (v.y || 0) + 1.6, v.z + Math.sin(a) * r);
    cam.lookAt(v.x, (v.y || 0) + 0.6, v.z);
  }
  // where round the car to look from (an angle and a distance): its front three-quarters if nothing's in the way (the
  // cars beside it, you, the showroom's walls), from on the lot (the street's lamp posts aren't known here), else the
  // clearest view there is
  viewAngle(v, R) {
    const G = this.G, S = this.siteOf(v), me = G.brothers.me, Y = S?.floorY ?? v.y;
    const near = G.traffic.list.filter(o => o !== v && !o.dead && Math.abs(o.x - v.x) < R + 6 && Math.abs(o.z - v.z) < R + 6);
    const walls = (S?.foot || []).filter(f => f.top - Y > 2);
    let best = { th: v.heading + 0.6, r: R }, bs = -1e9;
    for (let k = 0; k < 48; k++) for (const f of [1, 0.85, 0.72]) {
      const th = v.heading + k * Math.PI / 24, rel = Math.abs(Math.atan2(Math.sin(th - v.heading), Math.cos(th - v.heading))), r = R * f;
      const cx = v.x + Math.cos(th) * r, cz = v.z + Math.sin(th) * r;
      let sc = Math.cos(rel - 0.62) * 2 - (1 - f) * 3;
      if (S) { const [ca, cb] = S.local(cx, cz); if (cb < -S.hd - 0.8 || Math.abs(ca) > S.hx + 0.5 || cb > S.hd + 0.5) sc -= 2.5; }
      // (the car beside it: the line of sight to its middle and to its two ends)
      for (const o of near) for (const e of [0, -0.4, 0.4]) {
        const tx = v.x + Math.cos(v.heading) * v.def.L * e, tz = v.z + Math.sin(v.heading) * v.def.L * e;
        if (segHitsBox(cx, cz, tx, tz, o.x, o.z, o.heading, o.def.L / 2 + 0.25, o.def.W / 2 + 0.25)) sc -= e === 0 ? 4 : 1.5;
      }
      if (me && !me.vehicle && segHitsBox(cx, cz, v.x, v.z, me.x, me.z, 0, 0.45, 0.45)) sc -= 2.5;
      for (const w of walls) if (segHitsQuad(cx, cz, v.x, v.z, w.pts)) sc -= 3;
      if (sc > bs) { bs = sc; best = { th, r }; }
    }
    return best;
  }
}
