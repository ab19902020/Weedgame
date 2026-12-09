// Enterable Car Customisation Garages & Tuning Showrooms (v0.76):
// 11 drive-in workshop & showroom buildings across Green County Island with real interiors
// (chequered showroom floor, 2-post lift pillars, tool chests, tyre racks, workbenches, LED light bars).
// Supports 32 paints, 6 finishes (Solid, Metallic, Pearlescent + 12 sheens, Matte, Satin, Chrome),
// two-tone & smooth colour gradients, 6 custom rim styles + 8 rim colours, 4 window tints,
// 10 underglow neon colours (incl. Rainbow Pulse), and 5-stage Engine / Exhaust / Brakes / Suspension
// tuning with live Speed / Accel / Handling / Braking / Class ratings.
import * as THREE from 'three/webgpu';
import { positionLocal, positionWorld, sin, mix, vec3, float, fract, smoothstep } from 'three/tsl';
import { lightPool } from './materials.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { F_DRIVE } from './network.js';
import { cash, spend } from './food.js';
import { carRatings } from './carPhysics.js';
import {
  CUSTOM_PAINTS, METAL_PAINTS, CHAMELEON_PAINTS, PAINT_FINISHES, PEARL_COLOURS, TWO_TONE_MODES,
  RIM_STYLES, WHEEL_PAINTS, WINDOW_TINTS, NEON_COLOURS, TUNE_UPGRADES, TYRE_SMOKES, HORN_STYLES,
  PLATE_STYLES, SPOILER_STYLES, STANCE_MODES, STRIPE_MODES, HEADLIGHT_TINTS, KIT_PAINTS, RIM_LIPS,
  formatPlateText, defaultCustom, defaultTune, sanitizeTune,
} from './carCustom.js';
import { GARAGE_PLOTS } from './garageSites.js';
import { KIT_STYLES, kitName } from './bodyKits.js';

// (v1.2.6) a rim paint's swatch: machined faces over the paint, neo-chrome's oil slick, candy over chrome, and the
// car's own colours for the colour-matched ones
function rimSwatch(r, paint, secondary, sw) {
  const c = r.mode === 3 ? sw(paint) : r.mode === 4 ? sw(secondary ?? 0x121316) : sw(r.hex);
  if (r.mode === 1) return `conic-gradient(${c} 0 12%,#c9ccd1 12% 25%,${c} 25% 37%,#c9ccd1 37% 50%,${c} 50% 62%,#c9ccd1 62% 75%,${c} 75% 87%,#c9ccd1 87%)`;
  if (r.mode === 2) return 'linear-gradient(135deg,#6a3cc8,#2f7de0 30%,#25c4b0 55%,#e0b040 80%,#c84a8a)';
  if (r.mode === 5) return `radial-gradient(circle at 35% 30%,#fff,${c} 35%,#000 110%)`;
  return c;
}
// a two-tone style's swatch, in the car's two colours
function twoToneSwatch(id, a, b) {
  return [a, `linear-gradient(180deg,${b} 45%,${a} 45%)`, `linear-gradient(180deg,${a} 55%,${b} 55%)`, `linear-gradient(180deg,${b} 35%,${a} 35%)`,
    `linear-gradient(90deg,${a} 50%,${b} 50%)`, `linear-gradient(90deg,${a},${b})`, `linear-gradient(180deg,${a},${b})`,
    `linear-gradient(135deg,${a},${b})`, `linear-gradient(90deg,${b},${a} 35%,${a} 65%,${b})`][id] || a;
}

export const GARAGE_SEEDS = [
  { id: 'garage-woodley',   name: 'Woodley Mod Shop',         district: 'Woodley',         x: -2820, z: -2140, accent: 0x00d4ff },
  { id: 'garage-reading',   name: 'Reading Customs',          district: 'Reading',         x: -7310, z: -2360, accent: 0xff3b6b },
  { id: 'garage-bracknell', name: 'Bracknell Paint & Body',   district: 'Bracknell',       x:  7880, z:  1660, accent: 0xffb800 },
  { id: 'garage-wokingham', name: 'Wokingham Auto Works',     district: 'Wokingham',       x:  1960, z:  2290, accent: 0x22e88a },
  { id: 'garage-earley',    name: 'Earley Spray & Glow',      district: 'Earley',          x: -3910, z:  -420, accent: 0x9944ff },
  { id: 'garage-caversham', name: 'Caversham Bridge Customs', district: 'Caversham',       x: -7540, z: -3860, accent: 0x00e5ff },
  { id: 'garage-winnersh',  name: 'Winnersh Tuning Garage',   district: 'Winnersh',        x: -1190, z:   380, accent: 0xff6b2b },
  { id: 'garage-twyford',   name: 'Twyford Village Motors',   district: 'Twyford',         x:  -520, z: -4120, accent: 0x38d9a9 },
  { id: 'garage-westread',  name: 'Reading West Customs',     district: 'Reading West',    x: -8720, z: -2140, accent: 0xff4081 },
  { id: 'garage-shinfield', name: 'Shinfield Coachworks',     district: 'Shinfield',       x: -5280, z:  2620, accent: 0xffd43b },
  { id: 'garage-riviera',   name: 'Riviera Coastal Customs',  district: 'Sonning Riviera', x: -4350, z: -5740, accent: 0x00c8ff },
];

const hexCSS = h => '#' + (h & 0xffffff).toString(16).padStart(6, '0');
// (v1.2.6) the turntable: its centre in the bay (local metres across, front to back) and the height of its top
const TURNTABLE_Z = 0.7, TURNTABLE_TOP = 0.085;
const BAY_W = 7.25, BAY_FZ = -6.0, BAY_BZ = 7.4;   // (the workshop's half width, front and back: _buildBayMesh)
// (v1.7.7) the forecourt: its half width, the spacing of its surveyed levels, and the kerb line out at the street
const FORE_HW = 7.6, FORE_STEP = 0.45;
const kerbOf = s => s.plot ? 12.3 : 10.2;
// the forecourt's height (world) at (lx, lz), or the ground under it (arr = F.lo): bilinear in its surveyed grid
// of levels (Garage._foreProfile)
function foreAt(F, lz, lx = 0, arr = F.h) {
  const t = Math.min(F.n - 1, Math.max(0, (lz - F.z0) / F.step)), i = Math.min(F.n - 2, t | 0), f = t - i;
  const u = Math.min(F.m - 1, Math.max(0, (lx - F.x0) / F.dx)), j = Math.min(F.m - 2, u | 0), g = u - j, m = F.m;
  const a = arr[i * m + j], b = arr[i * m + j + 1], c = arr[(i + 1) * m + j], d = arr[(i + 1) * m + j + 1];
  return (a + (b - a) * g) * (1 - f) + (c + (d - c) * g) * f;
}

// Each garage stands on a surveyed plot (garageSites.js, tools/world/place_garages.mjs): an empty yard beside a real
// road in its district's industrial estate, never in the town centre. The seed point is only a fallback for a
// garage the tool found no plot for (snapped to the nearest ordinary road, as before v0.87).
export function resolveGarages(net) {
  const out = [];
  for (const g of GARAGE_SEEDS) {
    const p = GARAGE_PLOTS[g.id];
    if (p) {
      out.push({
        ...g, x: p.x, z: p.z, y: p.y, roadX: p.roadX, roadZ: p.roadZ, ang: p.ang,
        nx: -Math.sin(p.ang), nz: Math.cos(p.ang), off: p.off, street: p.street || '', area: p.area || g.district, plot: true,
      });
      continue;
    }
    const snap = net?.nearest?.(g.x, g.z, 260, e => !net.dead?.[e] && (net.flags[e] & F_DRIVE) && !/motorway/.test(net.clsName(e)));
    if (snap) {
      const nx = -snap.dz, nz = snap.dx;
      const hw = (net.width[snap.e] || 7) * 0.5;
      const off = hw + 6.4;
      const bx = snap.x + nx * off, bz = snap.z + nz * off;
      const ang = Math.atan2(snap.dz, snap.dx);
      out.push({
        ...g,
        x: bx, z: bz, y: snap.y,
        roadX: snap.x, roadZ: snap.z,
        ang, nx, nz, off,
      });
    } else {
      out.push({ ...g, y: 40, roadX: g.x, roadZ: g.z, ang: 0, nx: 0, nz: 1, off: 10 });
    }
  }
  return out;
}

export class Garage {
  constructor(G) {
    this.G = G;
    this.sites = resolveGarages(G.net);
    this.near = new Map();
    this.at = null;
    this.open = false;
    this.activeVehicle = null;
    this.origCustom = null;
    this.origPaint = null;
    this.origTune = null;
    this.origPose = null;
    this.draft = null;
    this.draftTune = null;
    this.tab = 'paint';
    this.orbitYaw = 0.65;
    this.orbitPitch = 0.22;
    this.orbitDist = 4.9;
    this.group = new THREE.Group();
    this.group.name = 'custom garages';
    G.scene?.add(this.group);

    const M = (c, o = {}) => new THREE.MeshStandardNodeMaterial({ color: c, roughness: 0.52, ...o });
    this.mats = {
      wallOut: M(0x282d37, { roughness: 0.62 }),
      wallIn:  M(0xd8dde4, { roughness: 0.72 }),
      trim:    M(0x14171e, { roughness: 0.36, metalness: 0.38 }),
      roof:    M(0x1b2029, { roughness: 0.55 }),
      shutter: M(0x525a68, { roughness: 0.42, metalness: 0.45 }),
      floorA:  M(0x22262e, { roughness: 0.36, metalness: 0.12 }),
      floorB:  M(0xcfd5de, { roughness: 0.38, metalness: 0.10 }),
      lift:    M(0x1f62b5, { roughness: 0.35, metalness: 0.55 }),
      toolRed: M(0xc81e24, { roughness: 0.35, metalness: 0.45 }),
      tyre:    M(0x191a1d, { roughness: 0.88 }),
      bench:   M(0x7c5c3e, { roughness: 0.75 }),
      steel:   M(0x8a929e, { roughness: 0.32, metalness: 0.75 }),
      led:     new THREE.MeshBasicNodeMaterial({ color: 0xf4f9ff }),
      chrome:  M(0xd8e0e8, { roughness: 0.16, metalness: 0.92 }),
      hazard:  M(0xf5b800, { roughness: 0.45, metalness: 0.15 }),
      blue:    M(0x1e64c8, { roughness: 0.35, metalness: 0.55 }),
      screen:  new THREE.MeshBasicNodeMaterial({ color: 0x22e8ff }),
      apron:   M(0x1b1e26, { roughness: 0.85, metalness: 0.04 }),
    };
    this.boxGeo = new THREE.BoxGeometry(1, 1, 1);
    this.cylGeo = new THREE.CylinderGeometry(0.5, 0.5, 1, 14);
    this._signMats = new Map();
    this._buildUI();
  }

  _signMat(site) {
    if (this._signMats.has(site.id)) return this._signMats.get(site.id);
    if (typeof document === 'undefined') return this.mats.trim;
    const c = document.createElement('canvas');
    c.width = 512; c.height = 96;
    const g = c.getContext('2d');
    const hex = '#' + (site.accent >>> 0).toString(16).padStart(6, '0');
    g.fillStyle = '#0d1018';
    g.fillRect(0, 0, 512, 96);
    // Motorsport chequered corner accents
    for (let x = 0; x < 3; x++) for (let y = 0; y < 6; y++) {
      g.fillStyle = (x + y) % 2 ? '#e8edf5' : '#181d28';
      g.fillRect(6 + x * 14, 6 + y * 14, 14, 14);
      g.fillRect(506 - (x + 1) * 14, 6 + y * 14, 14, 14);
    }
    g.strokeStyle = hex;
    g.lineWidth = 4;
    g.strokeRect(4, 4, 504, 88);
    g.fillStyle = '#ffffff';
    g.font = 'bold 30px GCSans,system-ui, -apple-system, sans-serif';
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.fillText((site.name || 'CUSTOMS').toUpperCase(), 256, 36);
    g.fillStyle = hex;
    g.font = 'bold 16px GCSans,system-ui, -apple-system, sans-serif';
    g.fillText('SPRAY BOOTH  ·  PERFORMANCE  ·  TUNING', 256, 70);
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    const mat = new THREE.MeshBasicNodeMaterial({ map: tex });
    this._signMats.set(site.id, mat);
    return mat;
  }

  // ---------------------------------------------------------------- Enterable 3D Garage Showroom
  // (v1.6.4) the bay's floor and turntable as a surface to drive and walk on (tiles.js addDecks): the floor is raised
  // to the highest ground in the plot, and without it the car went by the land under it, so where that dipped it
  // drove in sunk into the floor (and sat in it till the menu stood it on the turntable)
  // (v1.7.7) and the forecourt too, laid to its surveyed levels (_foreProfile). It was a flat slab at the floor's
  // height that the car drove under, on the land beneath: where the floor stands above the road (up to a metre, on a
  // slope) it went in sunk into the slab to the sills. None while the plot is being surveyed (_survey), or the
  // survey would find its own surfaces: entering the menu raised the floor 9 cm each time, the car with it.
  _hookDecks() {
    const T = this.G.tiles; if (this._decksHooked || !T?.addDecks) return;
    this._decksHooked = true;
    T.addDecks((x, z, out) => {
      if (this._surveying) return out;
      for (const s of this.sites) {
        const dx = x - s.x, dz = z - s.z;
        if (dx * dx + dz * dz > 256 || !this.near.has(s.id) || !Number.isFinite(s.y)) continue;
        const c = Math.cos(s.ang), sn = Math.sin(s.ang), lx = dx * c + dz * sn, lz = -dx * sn + dz * c;
        if (Math.abs(lx) <= BAY_W - 0.2 && lz >= BAY_FZ - 0.15 && lz <= BAY_BZ - 0.2) out.push(s.y + (lx * lx + (lz - TURNTABLE_Z) ** 2 < 9 ? TURNTABLE_TOP : 0.035));
        else if (s.fore && Math.abs(lx) <= FORE_HW && lz >= s.fore.z0 && lz < BAY_FZ - 0.15) out.push(foreAt(s.fore, lz, lx));
      }
      return out;
    });
  }
  refreshNear(pos) {
    const G = this.G;
    this._hookDecks();
    const groundY = (x, z, fallback) => {
      const h = G.tiles?.heightAt?.(x, z);
      return Number.isFinite(h) ? h : fallback;
    };
    for (const s of this.sites) {
      const d = Math.hypot(s.x - pos.x, s.z - pos.z);
      if (d < 260 && !this.near.has(s.id)) {
        this._surveying = true;
        try { s.y = this._floorLevel(s, groundY(s.x, s.z, s.y)); } finally { this._surveying = false; }
        s.fore = null; s._fine = false; this._survey(s);
        const grp = this._buildBayMesh(s);
        grp.position.set(s.x, s.y, s.z);
        grp.rotation.y = -s.ang;
        this.group.add(grp);
        this.near.set(s.id, grp);
      } else if (d > 310 && this.near.has(s.id)) {
        const grp = this.near.get(s.id);
        this.group.remove(grp); this._dispose(grp);   // (v1.7.7: its merged geometry was left on the GPU)
        this.near.delete(s.id);
        s._fine = false;
      }
    }
  }

  // (v1.7.7) the plot's levels: the floor (_floorLevel, only ever raised), the forecourt's profile (_foreProfile) and
  // how far down the foundations go to meet the land round the walls (_footLevel); true if they moved enough to
  // rebuild the workshop (_rebuild). The first survey, 260 m out, has only the coarse land to go by: it's done again
  // once the ground round the plot is loaded in full (update) and on entering the menu.
  _survey(s) {
    const T = this.G.tiles; if (!T?.ground || !Number.isFinite(s.y)) return false;
    this._surveying = true;
    try {
      const y = this._floorLevel(s, s.y), raised = y > s.y + 0.004;
      if (raised) s.y = y;
      const F = this._foreProfile(s), foot = this._footLevel(s), old = s.fore;
      let moved = raised || !old || !F || old.h.length !== F.h.length || Math.abs((s.foot ?? foot) - foot) > 0.05;
      if (!moved) for (let i = 0; i < F.h.length; i++) if (Math.abs(F.h[i] - old.h[i]) > 0.02) { moved = true; break; }
      if (F) s.fore = F;
      s.foot = foot;
      return moved;
    } finally { this._surveying = false; }
  }
  // the forecourt's levels, on a grid every FORE_STEP from the kerb to the door and every 1.27 m across: down each
  // line a straight ramp from the kerb's height there (the pavement's, or the road's, which can fall away across the
  // plot on a hillside) to the bay floor's at the door, lifted 4 cm clear of any ground or pavement on it, with
  // slopes of at most 1 in 5 up to and down from anything it has to clear, and across it no steeper than 1 in 6;
  // and the ground under each point, for the retaining skirts round its edges (_buildBayMesh)
  _foreProfile(s) {
    const T = this.G.tiles, c = Math.cos(s.ang), sn = Math.sin(s.ang), z0 = -kerbOf(s), z1 = BAY_FZ;
    const n = Math.max(2, Math.ceil((z1 - z0) / FORE_STEP)) + 1, step = (z1 - z0) / (n - 1), m = 13, dx = 2 * FORE_HW / (m - 1), door = s.y + 0.035;
    const need = new Float32Array(n * m), lo = new Float32Array(n * m), h = new Float32Array(n * m);
    for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) {
      const lz = z0 + i * step, lx = -FORE_HW + j * dx;
      const y = T.ground(s.x + lx * c - lz * sn, s.z + lx * sn + lz * c, door), ok = Number.isFinite(y) && Math.abs(y - door) < 2.6;
      need[i * m + j] = ok ? y + 0.04 : door; lo[i * m + j] = ok ? y : door - 0.3;
    }
    for (let j = 0; j < m; j++) {
      const a = need[j];
      for (let i = 0; i < n; i++) {
        let y = a + (door - a) * i / (n - 1);
        for (let k = 0; k < n; k++) y = Math.max(y, need[k * m + j] - 0.2 * Math.abs(i - k) * step);
        h[i * m + j] = y;
      }
    }
    const row = new Float32Array(m);
    for (let i = 0; i < n; i++) {
      for (let j = 0; j < m; j++) { let y = h[i * m + j]; for (let k = 0; k < m; k++) y = Math.max(y, h[i * m + k] - 0.16 * Math.abs(j - k) * dx); row[j] = y; }
      h.set(row, i * m);
    }
    h.fill(door, (n - 1) * m);
    return { z0, step, n, x0: -FORE_HW, dx, m, h, lo };
  }
  // the lowest ground just outside the walls (sides and back)
  _footLevel(s) {
    const T = this.G.tiles, c = Math.cos(s.ang), sn = Math.sin(s.ang);
    let low = s.y;
    const at = (lx, lz) => { const h = T.ground(s.x + lx * c - lz * sn, s.z + lx * sn + lz * c, s.y); if (Number.isFinite(h) && h > s.y - 3.5 && h < low) low = h; };
    for (let k = 0; k <= 8; k++) { const lz = BAY_FZ + (BAY_BZ - BAY_FZ) * k / 8; at(-BAY_W - 0.4, lz); at(BAY_W + 0.4, lz); }
    for (let k = 1; k < 8; k++) at(-BAY_W + 2 * BAY_W * k / 8, BAY_BZ + 0.4);
    return low;
  }
  // build a garage's workshop again (its levels moved), in place of the one standing
  _rebuild(s) {
    const old = this.near.get(s.id); if (!old) return;
    const grp = this._buildBayMesh(s);
    grp.position.set(s.x, s.y, s.z);
    grp.rotation.y = -s.ang;
    grp.userData.openAmt = old.userData.openAmt || 0;
    this.group.remove(old); this._dispose(old);
    this.group.add(grp);
    this.near.set(s.id, grp);
  }
  _dispose(grp) {
    grp.traverse(o => { if (o.isMesh && o.geometry !== this.boxGeo && o.geometry !== this.cylGeo) o.geometry.dispose(); });
  }

  // (v1.2.6) the floor's height: the highest ground, road or car-park surface anywhere inside the building's footprint
  // (it was the ground at the plot's centre only, so where the land or a car park's surface rose across the plot it
  // came up through the floor and the car on the turntable looked sunk into it); a little under it is allowed for
  _floorLevel(s, y0) {
    const T = this.G.tiles; if (!T?.ground || !Number.isFinite(y0)) return y0;
    const c = Math.cos(s.ang), sn = Math.sin(s.ang);
    let top = -Infinity;
    for (let i = 0; i <= 6; i++) for (let j = 0; j <= 6; j++) {
      const lx = -6.8 + 13.6 * i / 6, lz = -5.6 + 12.6 * j / 6;
      const h = T.ground(s.x + lx * c - lz * sn, s.z + lx * sn + lz * c, y0 + 0.5);
      if (Number.isFinite(h) && h < y0 + 1.2 && h > top) top = h;
    }
    return Math.max(y0, top + 0.005);
  }

  // ---------------------------------------------------------------- The workshop (v0.88)
  // A proper customs garage inside the plot's footprint (x: -7.25..7.25 across, z: -6..7.4 front to back, the
  // drive-in front facing the road at -z): an industrial unit in ribbed metal cladding with a lit sign, an office
  // window strip, a personnel door and floodlights; inside, a polished epoxy floor with the shop's logo and bay lines,
  // an LED turntable under the car with a light ring above it, a steel roof truss with LED panels, a tool wall,
  // a tyre rack and rim display, parts shelving, a paint-mixing station with its tins, a wall screen and the shop's
  // graphics and banners. Every static part is merged per material: ~20 draw calls a garage, built only within
  // 260 m (refreshNear).
  _shopTex(s, kind) {
    const key = s.id + ':' + kind;
    this._texCache ||= new Map();
    if (this._texCache.has(key)) return this._texCache.get(key);
    if (typeof document === 'undefined') { this._texCache.set(key, null); return null; }
    const hex = '#' + (s.accent >>> 0).toString(16).padStart(6, '0');
    const c = document.createElement('canvas'), g = c.getContext('2d');
    if (kind === 'floor') {
      c.width = c.height = 1024;
      g.fillStyle = '#1b1f26'; g.fillRect(0, 0, 1024, 1024);
      for (let i = 0; i < 2600; i++) { g.fillStyle = `rgba(255,255,255,${Math.random() * 0.05})`; g.fillRect(Math.random() * 1024, Math.random() * 1024, 2, 2); }
      // bay outline in hazard yellow and the turntable's printed ring and logo
      g.strokeStyle = '#e8b400'; g.lineWidth = 10; g.setLineDash([46, 22]); g.strokeRect(150, 120, 724, 790); g.setLineDash([]);
      g.strokeStyle = hex; g.lineWidth = 14; g.beginPath(); g.arc(512, 540, 330, 0, 7); g.stroke();
      g.globalAlpha = 0.16; g.fillStyle = hex; g.font = 'italic 900 120px GCSans,system-ui,sans-serif'; g.textAlign = 'center';
      g.fillText((s.name || 'CUSTOMS').split(' ')[0].toUpperCase(), 512, 980); g.globalAlpha = 1;
    } else if (kind === 'graphic') {
      c.width = 1024; c.height = 256;
      g.fillStyle = '#e6eaef'; g.fillRect(0, 0, 1024, 256);
      g.fillStyle = hex; g.beginPath(); g.moveTo(0, 256); g.lineTo(380, 40); g.lineTo(470, 40); g.lineTo(90, 256); g.fill();
      g.fillStyle = '#14171e'; g.beginPath(); g.moveTo(120, 256); g.lineTo(500, 40); g.lineTo(1024, 40); g.lineTo(1024, 256); g.fill();
      g.fillStyle = hex; g.fillRect(500, 40, 524, 10);
      g.fillStyle = '#fff'; g.font = 'italic 900 92px GCSans,system-ui,sans-serif'; g.textAlign = 'right';
      g.fillText((s.name || 'CUSTOMS').toUpperCase(), 1000, 170, 520);
      g.fillStyle = 'rgba(255,255,255,.7)'; g.font = '800 30px GCSans,system-ui,sans-serif'; g.fillText('PAINT · WHEELS · PERFORMANCE', 1000, 222, 520);
    } else if (kind === 'screen') {
      c.width = 512; c.height = 288;
      const gr = g.createLinearGradient(0, 0, 512, 288); gr.addColorStop(0, '#05080d'); gr.addColorStop(1, hex);
      g.fillStyle = gr; g.fillRect(0, 0, 512, 288);
      g.strokeStyle = 'rgba(255,255,255,.25)'; for (let i = 0; i < 12; i++) { g.beginPath(); g.moveTo(0, 40 + i * 20); g.lineTo(512, 10 + i * 24); g.stroke(); }
      g.fillStyle = '#fff'; g.font = 'italic 900 54px GCSans,system-ui,sans-serif'; g.textAlign = 'center'; g.fillText('DYNO', 256, 130);
      g.font = '800 26px GCSans,system-ui,sans-serif'; g.fillText('POWER RUN READY', 256, 180);
    } else if (kind === 'apron') {
      // (v0.90b) the forecourt: brushed concrete, entry arrows, a hatched threshold at the door, a drainage grate, the
      // shop's name painted on the ground (the top of the apron box: x across, the far edge at the door)
      c.width = 1024; c.height = 512;
      g.fillStyle = '#6d6b66'; g.fillRect(0, 0, 1024, 512);
      for (let i = 0; i < 5000; i++) { const v = 80 + Math.random() * 60 | 0; g.fillStyle = `rgba(${v},${v},${v - 4},.25)`; g.fillRect(Math.random() * 1024, Math.random() * 512, 2, 2); }
      g.strokeStyle = 'rgba(40,40,40,.35)'; g.lineWidth = 2; for (let x = 0; x < 1024; x += 170) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, 512); g.stroke(); }
      // threshold hatching and the drainage grate along the door
      for (let x = 290; x < 734; x += 26) { g.fillStyle = '#e8b400'; g.save(); g.translate(x, 18); g.rotate(-0.6); g.fillRect(0, 0, 10, 60); g.restore(); }
      g.fillStyle = '#2a2b2d'; g.fillRect(290, 78, 444, 18); g.fillStyle = '#4a4b4d'; for (let x = 294; x < 730; x += 9) g.fillRect(x, 80, 4, 14);
      // the lane: white edge lines and two arrows pointing in
      g.fillStyle = 'rgba(240,240,236,.9)'; g.fillRect(300, 100, 8, 412); g.fillRect(716, 100, 8, 412);
      const arrow = y => { g.beginPath(); g.moveTo(512, y); g.lineTo(462, y + 60); g.lineTo(494, y + 60); g.lineTo(494, y + 140); g.lineTo(530, y + 140); g.lineTo(530, y + 60); g.lineTo(562, y + 60); g.closePath(); g.fill(); };
      arrow(150); arrow(330);
      g.save(); g.translate(170, 300); g.rotate(-Math.PI / 2); g.fillStyle = hex; g.globalAlpha = 0.85; g.font = 'italic 900 64px GCSans,system-ui,sans-serif'; g.textAlign = 'center'; g.fillText((s.name || 'CUSTOMS').split(' ')[0].toUpperCase(), 0, 0); g.restore();
      g.globalAlpha = 1;
    } else if (kind === 'menu') {
      c.width = 512; c.height = 112;
      g.fillStyle = '#0b0e14'; g.fillRect(0, 0, 512, 112); g.fillStyle = hex; g.fillRect(0, 0, 12, 112); g.fillRect(500, 0, 12, 112);
      g.fillStyle = '#fff'; g.font = 'italic 900 40px GCSans,system-ui,sans-serif'; g.textAlign = 'center'; g.fillText('RECEPTION', 256, 52);
      g.fillStyle = 'rgba(255,255,255,.75)'; g.font = '700 22px GCSans,system-ui,sans-serif'; g.fillText('PAINT · WRAPS · WHEELS · TUNING · NEON', 256, 90);
    } else if (kind === 'totem') {
      c.width = 256; c.height = 1024;
      g.fillStyle = '#0b0e14'; g.fillRect(0, 0, 256, 1024);
      for (let x = 0; x < 4; x++) for (let y = 0; y < 3; y++) { g.fillStyle = (x + y) % 2 ? '#e8edf5' : '#181d28'; g.fillRect(64 + x * 32, 40 + y * 32, 32, 32); }
      g.fillStyle = hex; g.fillRect(0, 170, 256, 10);
      g.save(); g.translate(128, 600); g.rotate(-Math.PI / 2); g.fillStyle = '#fff'; g.font = 'italic 900 92px GCSans,system-ui,sans-serif'; g.textAlign = 'center'; g.fillText((s.name || 'CUSTOMS').toUpperCase(), 0, 30, 780); g.restore();
      g.fillStyle = hex; g.fillRect(0, 960, 256, 64); g.fillStyle = '#0b0e14'; g.font = '900 30px GCSans,system-ui,sans-serif'; g.textAlign = 'center'; g.fillText('OPEN 24/7', 128, 1002);
    } else if (kind === 'flag') {
      c.width = 128; c.height = 512;
      g.fillStyle = hex; g.fillRect(0, 0, 128, 512); g.fillStyle = '#0b0e14'; g.fillRect(0, 380, 128, 132);
      g.save(); g.translate(64, 200); g.rotate(-Math.PI / 2); g.fillStyle = '#fff'; g.font = 'italic 900 52px GCSans,system-ui,sans-serif'; g.textAlign = 'center'; g.fillText('CUSTOMS', 0, 18); g.restore();
    } else if (kind === 'peg') {
      c.width = 512; c.height = 256;
      g.fillStyle = '#3a4048'; g.fillRect(0, 0, 512, 256);
      g.fillStyle = '#23272d'; for (let y = 8; y < 256; y += 16) for (let x = 8; x < 512; x += 16) g.fillRect(x, y, 3, 3);
      g.strokeStyle = '#c9ced6'; g.lineWidth = 6;
      for (let i = 0; i < 14; i++) { const x = 24 + i * 34; g.beginPath(); g.moveTo(x, 40 + (i % 3) * 10); g.lineTo(x, 120 + (i % 4) * 14); g.stroke(); }
      g.fillStyle = '#c81e24'; for (let i = 0; i < 6; i++) g.fillRect(30 + i * 78, 170, 46, 54);
    }
    const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 4;
    this._texCache.set(key, tex);
    return tex;
  }

  _buildBayMesh(s) {
    const g = new THREE.Group();
    const parts = new Map();   // material key -> geometries
    const put = (key, geo) => { let l = parts.get(key); if (!l) parts.set(key, l = []); l.push(geo); };
    const add = (w, h, d, x, y, z, key, ry = 0) => { const b = new THREE.BoxGeometry(w, h, d); if (ry) b.rotateY(ry); b.translate(x, y, z); put(key, b); };
    const addCyl = (dia, h, x, y, z, key, rx = 0, rz = 0, seg = 14) => { const c = new THREE.CylinderGeometry(dia / 2, dia / 2, h, seg); if (rx) c.rotateX(rx); if (rz) c.rotateZ(rz); c.translate(x, y, z); put(key, c); };
    const addRing = (r, tube, x, y, z, key) => { const t = new THREE.TorusGeometry(r, tube, 6, 48); t.rotateX(Math.PI / 2); t.translate(x, y, z); put(key, t); };
    const W = BAY_W, FZ = BAY_FZ, BZ = BAY_BZ, H = 5.2;
    // (v1.7.7) the forecourt's surface (the group's frame: the floor at 0), from its surveyed levels (_foreProfile)
    const F = s.fore, K = kerbOf(s);
    const fy = (lz, lx = 0) => F ? foreAt(F, lz, lx) - s.y : 0.07, fbot = (lz, lx = 0) => F ? Math.min(foreAt(F, lz, lx, F.lo), foreAt(F, lz, lx)) - s.y - 0.3 : -0.3;
    const rows = (za, zb) => { const zs = [za]; if (F) for (let i = 0; i < F.n; i++) { const z = F.z0 + i * F.step; if (z > za + 0.02 && z < zb - 0.02) zs.push(z); } zs.push(zb); return zs; };
    const cols = (xa, xb) => { const xs = [xa]; if (F) for (let j = 0; j < F.m; j++) { const x = F.x0 + j * F.dx; if (x > xa + 0.02 && x < xb - 0.02) xs.push(x); } xs.push(xb); return xs; };
    const mesh = (pos, nor, uv, idx) => { const b = new THREE.BufferGeometry(); b.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); b.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); b.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); b.setIndex(idx); return b; };
    // a sheet lying on the forecourt from xa to xb and za to zb (+lift), facing up
    const lay = (xa, xb, za, zb, lift, key, uvAt = () => [0.5, 0.5]) => {
      const zs = rows(za, zb), xs = cols(xa, xb), w = xs.length, pos = [], nor = [], uv = [], idx = [], e = 0.05;
      zs.forEach((z, i) => xs.forEach((x, j) => {
        const sx = (fy(z, x + e) - fy(z, x - e)) / (2 * e), sz = (fy(z + e, x) - fy(z - e, x)) / (2 * e), l = Math.hypot(sx, 1, sz);
        pos.push(x, fy(z, x) + lift, z); nor.push(-sx / l, 1 / l, -sz / l); uv.push(...uvAt(x, z));
        if (i && j) { const a = (i - 1) * w + j - 1, b = a + 1, c = a + w, d = c + 1; idx.push(a, c, b, b, c, d); }
      }));
      put(key, mesh(pos, nor, uv, idx));
    };
    // retaining skirts under the forecourt's edges, from its surface down past the ground: along a side at x (side:
    // -1 faces -x), and across its kerb edge at z (facing the street)
    const skirt = (x, side, za, zb) => {
      const zs = rows(za, zb), pos = [], nor = [], uv = [], idx = [];
      zs.forEach((z, i) => {
        pos.push(x, fy(z, x) - 0.004, z, x, fbot(z, x), z); nor.push(side, 0, 0, side, 0, 0); uv.push(0.5, 0.5, 0.5, 0.5);
        if (i) { const a = 2 * (i - 1); if (side < 0) idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); else idx.push(a, a + 2, a + 1, a + 1, a + 2, a + 3); }
      });
      put('plinth', mesh(pos, nor, uv, idx));
    };
    const kerbFace = (z, xa, xb) => {
      const xs = cols(xa, xb), pos = [], nor = [], uv = [], idx = [];
      xs.forEach((x, j) => {
        pos.push(x, fy(z, x) - 0.004, z, x, fbot(z, x), z); nor.push(0, 0, -1, 0, 0, -1); uv.push(0.5, 0.5, 0.5, 0.5);
        if (j) { const a = 2 * (j - 1); idx.push(a, a + 2, a + 1, a + 2, a + 3, a + 1); }
      });
      put('plinth', mesh(pos, nor, uv, idx));
    };

    // ---------------- exterior shell: ribbed cladding, roof, parapet, office strip, sign, floodlights
    add(0.3, H, BZ - FZ, -W, H / 2, (BZ + FZ) / 2, 'clad');
    add(0.3, H, BZ - FZ, W, H / 2, (BZ + FZ) / 2, 'clad');
    add(2 * W + 0.3, H, 0.3, 0, H / 2, BZ, 'clad');
    add(2.9, H, 0.4, -5.85, H / 2, FZ, 'clad'); add(2.9, H, 0.4, 5.85, H / 2, FZ, 'clad');
    add(8.8, 0.8, 0.4, 0, H - 0.4, FZ, 'clad');
    add(2 * W + 0.6, 0.35, BZ - FZ + 0.6, 0, H + 0.12, (BZ + FZ) / 2, 'roof');
    add(2 * W + 0.7, 0.55, 0.12, 0, H + 0.45, FZ - 0.3, 'trim'); add(0.12, 0.55, BZ - FZ + 0.6, -W - 0.3, H + 0.45, (BZ + FZ) / 2, 'trim'); add(0.12, 0.55, BZ - FZ + 0.6, W + 0.3, H + 0.45, (BZ + FZ) / 2, 'trim');
    // (v0.90b: the accent band runs along the walls and the front panels either side, never across the doorway)
    add(2.9, 0.16, 0.06, -5.85, 1.0, FZ - 0.24, 'accent'); add(2.9, 0.16, 0.06, 5.85, 1.0, FZ - 0.24, 'accent');
    add(0.06, 0.16, BZ - FZ, -W - 0.17, 1.0, (BZ + FZ) / 2, 'accent'); add(0.06, 0.16, BZ - FZ, W + 0.17, 1.0, (BZ + FZ) / 2, 'accent');
    // office window strip and personnel door on the side wall
    add(0.08, 1.1, 5.2, W + 0.17, 3.3, 3.2, 'window'); add(0.1, 0.12, 5.4, W + 0.2, 2.7, 3.2, 'trim');
    add(0.08, 2.2, 1.0, W + 0.17, 1.1, -3.6, 'trim'); add(0.06, 0.5, 0.4, W + 0.21, 1.9, -3.6, 'window');
    // Exterior cantilevered entrance canopy with recessed LED downlights
    add(14.9, 0.28, 2.5, 0, H - 0.15, FZ - 1.25, 'trim');
    add(14.95, 0.1, 0.12, 0, H - 0.24, FZ - 2.5, 'accent');
    for (const lx of [-5.2, -1.8, 1.8, 5.2]) add(0.85, 0.06, 0.42, lx, H - 0.31, FZ - 1.35, 'led');
    // floodlights on the corners
    for (const fx of [-W - 0.2, W + 0.2]) { add(0.12, 0.12, 0.5, fx, H - 0.6, FZ - 0.1, 'steel'); add(0.42, 0.26, 0.2, fx, H - 0.75, FZ - 0.4, 'trim'); add(0.36, 0.2, 0.02, fx, H - 0.75, FZ - 0.51, 'led'); }
    // ---------------- (v0.90b) the frontage, done like a real customs shop
    // a stone plinth along the front panels and the sides, capped
    add(2.95, 0.62, 0.12, -5.85, 0.31, FZ - 0.26, 'plinth'); add(2.95, 0.62, 0.12, 5.85, 0.31, FZ - 0.26, 'plinth');
    add(3.0, 0.05, 0.2, -5.85, 0.64, FZ - 0.28, 'steel'); add(3.0, 0.05, 0.2, 5.85, 0.64, FZ - 0.28, 'steel');
    add(0.12, 0.62, BZ - FZ, -W - 0.2, 0.31, (BZ + FZ) / 2, 'plinth'); add(0.12, 0.62, BZ - FZ, W + 0.2, 0.31, (BZ + FZ) / 2, 'plinth');
    // the door opening: a steel portal frame, guide rails for the shutter, the shutter's housing box above, and an
    // LED strip in the shop's colour round the opening
    add(0.22, 4.45, 0.3, -4.42, 2.22, FZ - 0.3, 'trim'); add(0.22, 4.45, 0.3, 4.42, 2.22, FZ - 0.3, 'trim');
    add(9.06, 0.26, 0.3, 0, 4.5, FZ - 0.3, 'trim');
    add(0.08, 4.2, 0.12, -4.28, 2.1, FZ - 0.12, 'steel'); add(0.08, 4.2, 0.12, 4.28, 2.1, FZ - 0.12, 'steel');
    add(8.9, 0.55, 0.62, 0, 4.86, FZ - 0.12, 'trim');
    add(0.05, 4.3, 0.05, -4.55, 2.2, FZ - 0.47, 'accentGlow'); add(0.05, 4.3, 0.05, 4.55, 2.2, FZ - 0.47, 'accentGlow'); add(9.15, 0.05, 0.05, 0, 4.66, FZ - 0.47, 'accentGlow');
    // left panel: the reception window, framed and glazed, with a menu board lit beside it
    add(2.3, 2.1, 0.06, -5.85, 2.25, FZ - 0.24, 'window');
    add(2.45, 0.1, 0.14, -5.85, 1.15, FZ - 0.28, 'trim'); add(2.45, 0.1, 0.14, -5.85, 3.35, FZ - 0.28, 'trim');
    add(0.1, 2.3, 0.14, -7.03, 2.25, FZ - 0.28, 'trim'); add(0.1, 2.3, 0.14, -4.67, 2.25, FZ - 0.28, 'trim'); add(0.06, 2.1, 0.1, -5.85, 2.25, FZ - 0.28, 'trim');
    add(2.3, 0.5, 0.04, -5.85, 3.75, FZ - 0.25, 'graphic');
    // right panel: the side door (steel, with a vision panel), a small canopy and a lit sign over it
    add(1.05, 2.15, 0.08, 5.85, 1.1, FZ - 0.26, 'steel'); add(0.3, 0.55, 0.02, 5.85, 1.55, FZ - 0.31, 'window'); add(0.04, 0.04, 0.22, 5.5, 1.05, FZ - 0.36, 'chrome');
    add(1.6, 0.08, 0.9, 5.85, 2.45, FZ - 0.7, 'trim'); add(1.5, 0.03, 0.04, 5.85, 2.41, FZ - 1.13, 'led');
    add(1.6, 0.36, 0.04, 5.85, 2.82, FZ - 0.26, 'graphic');
    // wall lanterns throwing light up and down the cladding
    for (const lx of [-7.0, -4.75, 4.75, 7.0]) { add(0.16, 0.36, 0.16, lx, 3.9, FZ - 0.35, 'trim'); add(0.1, 0.04, 0.1, lx, 4.1, FZ - 0.35, 'led'); add(0.1, 0.04, 0.1, lx, 3.7, FZ - 0.35, 'led'); }
    // on the roof: air-conditioning units and the access ladder up the side
    for (const ax of [-4.5, -2.6]) { add(1.4, 0.8, 0.9, ax, H + 0.7, 3.5, 'steel'); addCyl(0.6, 0.05, ax, H + 1.12, 3.5, 'trim'); }
    for (let r = 0; r < 14; r++) add(0.04, 0.04, 0.46, W + 0.42, 0.4 + r * 0.38, 5.2, 'steel');
    add(0.05, H + 1.0, 0.05, W + 0.42, (H + 1.0) / 2, 4.95, 'steel'); add(0.05, H + 1.0, 0.05, W + 0.42, (H + 1.0) / 2, 5.45, 'steel');
    // the street: a lit totem sign at the kerb, feather flags in the shop's colour, planters
    // (v1.7.7: each stood on the forecourt's surface where it is, its base run down a little into it for the slope)
    { const tz = -(s.plot ? 11.4 : 9.6), tx = 6.55, ty = fy(tz, tx);
      add(1.3, 0.55, 0.7, tx, ty + 0.025, tz, 'plinth'); add(0.9, 4.4, 0.36, tx, ty + 2.5, tz, 'trim');
      const tot = new THREE.PlaneGeometry(0.78, 3.2); tot.rotateY(Math.PI); tot.translate(tx, ty + 2.75, tz - 0.185); put('totem', tot);   // (facing the street, -z)
      const tot2 = new THREE.PlaneGeometry(0.78, 3.2); tot2.translate(tx, ty + 2.75, tz + 0.185); put('totem', tot2);
      add(0.92, 0.06, 0.38, tx, ty + 4.72, tz, 'accentGlow');
      for (const fx of [-6.9, -4.9]) { const ry = fy(tz + 0.4, fx); addCyl(0.05, 4.2, fx, ry + 2.1, tz + 0.4, 'steel', 0, 0, 6); const fl = new THREE.PlaneGeometry(0.62, 2.5); fl.rotateY(Math.PI); fl.translate(fx - 0.33, ry + 2.9, tz + 0.4); put('accent', fl);   /* (read from the street) */ addCyl(0.36, 0.16, fx, ry + 0.03, tz + 0.4, 'trim'); }
      for (const px of [-7.0, 7.0]) { const py = fy(FZ - 1.2, px); add(1.2, 0.75, 0.6, px, py + 0.18, FZ - 1.2, 'plinth'); add(1.1, 0.05, 0.5, px, py + 0.57, FZ - 1.2, 'tyre'); for (let k = 0; k < 3; k++) addCyl(0.36, 0.5, px - 0.35 + k * 0.35, py + 0.82, FZ - 1.2, 'shrub', 0, 0, 7); }
    }
    // neon pillars beside the doors
    add(0.14, 3.6, 0.14, -W, 2.6, FZ - 0.24, 'accent'); add(0.14, 3.6, 0.14, W, 2.6, FZ - 0.24, 'accent');
    // forecourt: the drive-in apron out to the kerb, hazard bumpers, bollards, drums and a tyre stack. (v1.7.7) The
    // apron is laid to the surveyed levels, a ramp where the floor stands above or below the street (the deck the car
    // drives on: _hookDecks), on retaining skirts down its sides and its kerb edge to the ground; it runs on over the
    // door's threshold to the floor, where the old slab left a strip open to the ground under the building
    const fv = (x, z) => [(x + FORE_HW) / (2 * FORE_HW), 1 - (z + K) / (FZ + K)];   // (as the box's top face had it: the street at v = 1)
    lay(-FORE_HW, FORE_HW, -K, FZ + 0.2, 0, 'apron', fv);
    skirt(-FORE_HW, -1, -K, FZ + 0.2); skirt(FORE_HW, 1, -K, FZ + 0.2); kerbFace(-K, -FORE_HW, FORE_HW);
    lay(-4.39, -4.21, -9.8, -6.2, 0.012, 'hazard'); lay(4.21, 4.39, -9.8, -6.2, 0.012, 'hazard');
    add(0.26, 4.4, 0.56, -4.35, 2.2, FZ + 0.02, 'hazard'); add(0.26, 4.4, 0.56, 4.35, 2.2, FZ + 0.02, 'hazard');
    { const at = (x, z) => fy(z, x) - 0.04;
      for (const bx of [-4.65, 4.65]) { addCyl(0.22, 1.03, bx, at(bx, -6.75) + 0.52, -6.75, 'hazard'); addCyl(0.24, 0.14, bx, at(bx, -6.75) + 1.06, -6.75, 'trim'); }
      addCyl(0.62, 1.0, -6.1, at(-6.1, -6.75) + 0.5, -6.75, 'toolRed'); addCyl(0.62, 1.0, -6.8, at(-6.8, -6.65) + 0.5, -6.65, 'blue');
      for (let k = 0; k < 3; k++) addCyl(0.74, 0.28, 6.25, at(6.25, -6.72) + 0.18 + k * 0.29, -6.72, 'tyre'); }
    // (v1.7.7) foundations down to the land round the walls: the floor stands level with the plot's highest ground
    // (_floorLevel), and where the land falls away from it the building hung over a gap
    { const d = Math.min(3.8, Math.max(0, s.y - (Number.isFinite(s.foot) ? s.foot : s.y)) + 0.3);
      add(0.5, d, BZ - FZ + 0.25, -W - 0.05, -d / 2, (BZ + FZ) / 2 + 0.125, 'plinth'); add(0.5, d, BZ - FZ + 0.25, W + 0.05, -d / 2, (BZ + FZ) / 2 + 0.125, 'plinth');
      add(2 * W + 0.6, d, 0.5, 0, -d / 2, BZ + 0.05, 'plinth'); }

    // ---------------- inside: walls, graphics, floor, turntable
    add(0.06, 4.6, BZ - FZ - 0.6, -W + 0.19, 2.35, (BZ + FZ) / 2, 'wallIn'); add(0.06, 4.6, BZ - FZ - 0.6, W - 0.19, 2.35, (BZ + FZ) / 2, 'wallIn');
    add(2 * W - 0.4, 4.6, 0.06, 0, 2.35, BZ - 0.19, 'wallIn');
    add(0.04, 0.12, BZ - FZ - 0.6, -W + 0.23, 0.12, (BZ + FZ) / 2, 'trim'); add(0.04, 0.12, BZ - FZ - 0.6, W - 0.23, 0.12, (BZ + FZ) / 2, 'trim');
    // LED wall strips
    add(0.04, 0.06, BZ - FZ - 0.8, -W + 0.24, 4.2, (BZ + FZ) / 2, 'accentGlow'); add(0.04, 0.06, BZ - FZ - 0.8, W - 0.24, 4.2, (BZ + FZ) / 2, 'accentGlow');
    add(2 * W - 0.6, 0.06, 0.04, 0, 4.2, BZ - 0.24, 'accentGlow');
    // epoxy floor (one plane with the printed logo and bay lines)
    const floor = new THREE.PlaneGeometry(2 * W - 0.4, BZ - FZ - 0.4); floor.rotateX(-Math.PI / 2); floor.translate(0, 0.035, (BZ + FZ) / 2); put('floor', floor);
    // (v1.2.6) a concrete slab under it, down past the ground: the floor is set level with the highest ground or
    // car-park surface in the plot (refreshNear), so nothing outside pokes up through it, and its edge shows as a step
    add(2 * W - 0.4, 0.9, BZ - FZ - 0.4, 0, 0.03 - 0.45, (BZ + FZ) / 2, 'plinth');
    // the LED turntable under the car
    addCyl(6.0, 0.05, 0, TURNTABLE_TOP - 0.025, TURNTABLE_Z, 'turn', 0, 0, 48);
    addRing(3.0, 0.045, 0, 0.09, 0.7, 'accentGlow'); addRing(2.2, 0.02, 0, 0.09, 0.7, 'led');

    // ---------------- overhead: steel roof truss, LED panels, the light ring over the car, extraction ducts
    for (const tz of [-4.2, -1.0, 2.2, 5.4]) { add(2 * W - 0.4, 0.22, 0.18, 0, H - 0.5, tz, 'steel'); add(2 * W - 0.4, 0.06, 0.06, 0, H - 0.85, tz, 'steel'); for (let tx = -6; tx <= 6; tx += 1.5) add(0.05, 0.4, 0.05, tx, H - 0.68, tz, 'steel', 0); }
    for (const lx of [-4.6, 4.6]) for (const lz of [-3.4, 0.7, 4.6]) add(1.6, 0.06, 0.8, lx, H - 0.9, lz, 'led');
    addRing(2.6, 0.06, 0, H - 1.0, 0.7, 'led'); addRing(2.62, 0.03, 0, H - 0.93, 0.7, 'accentGlow');
    for (let k = 0; k < 4; k++) add(0.04, 0.9, 0.04, Math.cos(k * Math.PI / 2) * 2.6, H - 0.55, 0.7 + Math.sin(k * Math.PI / 2) * 2.6, 'steel');
    add(0.55, 0.42, 12.2, -6.4, H - 0.4, 0.7, 'steel'); // left spray extraction duct
    add(0.55, 0.42, 12.2, 6.4, H - 0.4, 0.7, 'steel'); // right spray extraction duct

    // (v1.2.6) no 2-post lift either side of the bay: its posts stood right beside the car and hid it from the side

    // ---------------- left wall: the tool wall
    add(0.04, 1.6, 4.6, -W + 0.24, 2.3, -2.4, 'peg');
    add(0.76, 1.15, 1.65, -6.48, 0.68, -3.1, 'toolRed'); add(0.78, 0.08, 1.68, -6.48, 1.28, -3.1, 'chrome');
    add(0.76, 1.45, 1.35, -6.48, 0.82, -1.5, 'toolRed'); add(0.78, 0.08, 1.38, -6.48, 1.56, -1.5, 'chrome');
    for (let k = 0; k < 6; k++) add(0.02, 0.04, 1.2, -6.09, 0.35 + k * 0.17, -1.5, 'chrome');
    // Cylindrical blue air compressor tank
    addCyl(0.54, 1.25, -6.42, 0.65, 4.2, 'blue', Math.PI / 2, 0); add(0.32, 0.34, 0.42, -6.42, 1.05, 4.2, 'trim');
    // Diagnostic ECU tuning trolley with glowing cyan screen
    add(0.55, 1.05, 0.65, -6.35, 0.62, -4.6, 'trim'); add(0.08, 0.46, 0.62, -6.2, 1.36, -4.6, 'trim'); add(0.04, 0.38, 0.54, -6.15, 1.36, -4.6, 'screenGlow');
    // shop graphic along the left wall
    const gL = new THREE.PlaneGeometry(6.4, 1.6); gL.rotateY(Math.PI / 2); gL.translate(-W + 0.23, 3.25, 3.4); put('graphic', gL);

    // ---------------- right wall: tyre rack, Wall-mounted chrome alloy wheel display board, parts shelving
    add(0.5, 2.2, 2.6, 6.55, 1.1, -3.4, 'steel');
    for (let sh = 0; sh < 3; sh++) { add(0.55, 0.05, 2.6, 6.55, 0.15 + sh * 0.75, -3.4, 'steel'); for (let k = 0; k < 4; k++) addCyl(0.66, 0.24, 6.5, 0.5 + sh * 0.75, -4.4 + k * 0.66, 'tyre', 0, Math.PI / 2, 12); }
    add(0.1, 1.5, 4.2, W - 0.26, 2.7, 0.4, 'trim'); add(0.14, 0.08, 4.0, W - 0.3, 3.5, 0.4, 'led');
    for (let r = 0; r < 2; r++) for (let k = 0; k < 4; k++) {
      const rz = -0.9 + k * 0.88, ry = 2.35 + r * 0.72;
      addCyl(0.58, 0.18, W - 0.36, ry, rz, 'tyre', 0, Math.PI / 2, 14); addCyl(0.44, 0.22, W - 0.37, ry, rz, (r + k) % 3 ? 'chrome' : 'gold', 0, Math.PI / 2, 14);
    }
    add(0.72, 2.25, 2.6, 6.45, 1.22, 4.4, 'steel'); for (let k = 0; k < 4; k++) add(0.5, 0.3, 0.5, 6.45, 0.4 + k * 0.55, 3.8 + (k % 2) * 0.9, k % 2 ? 'blue' : 'toolRed');

    // ---------------- back wall: paint-mixing station, spray gun locker, the wall screen
    add(5.4, 0.92, 0.88, -1.2, 0.56, 6.55, 'bench'); add(5.44, 0.07, 0.9, -1.2, 1.04, 6.55, 'chrome');
    add(3.8, 0.52, 0.42, -1.2, 2.85, 6.85, 'toolRed'); // upper spray-gun locker
    const tins = ['toolRed', 'blue', 'hazard', 'accent', 'gold', 'chrome'];
    for (let row = 0; row < 3; row++) { add(3.2, 0.04, 0.32, -1.2, 1.5 + row * 0.38, 6.95, 'steel'); for (let p = 0; p < 9; p++) addCyl(0.2, 0.26, -2.6 + p * 0.35, 1.66 + row * 0.38, 6.95, tins[(p + row) % tins.length], 0, 0, 10); }
    const scr = new THREE.PlaneGeometry(2.4, 1.35); scr.rotateY(Math.PI); scr.translate(4.1, 2.6, BZ - 0.24); put('screen', scr);
    add(2.56, 1.5, 0.06, 4.1, 2.6, BZ - 0.2, 'trim');
    const gB = new THREE.PlaneGeometry(6.0, 1.5); gB.rotateY(Math.PI); gB.translate(-1.2, 3.9, BZ - 0.23); put('graphic', gB);
    // banners hanging from the truss
    for (const bx of [-3.4, 3.4]) add(1.2, 1.7, 0.02, bx, H - 1.75, 5.4, 'accent');

    // ---------------- merge per material
    const mats = this._bayMats(s);
    for (const [key, list] of parts) {
      const geo = mergeGeometries(list, false);
      list.forEach(x => x.dispose());
      const m = new THREE.Mesh(geo, mats[key] || this.mats.trim);
      m.name = 'garage:' + key; m.matrixAutoUpdate = true;
      m.castShadow = key === 'clad' || key === 'roof'; m.receiveShadow = true;
      g.add(m);
    }
    // the animated roller shutter (opens smoothly as you drive up) and the illuminated sign stay separate
    this._bayMats(s); const shutter = new THREE.Mesh(this.boxGeo, this.mats.shutterSlat || this.mats.shutter);
    shutter.scale.set(8.6, 4.15, 0.16); shutter.position.set(0, 2.25, FZ + 0.08); shutter.name = 'garage:shutter';
    g.add(shutter);
    g.userData.shutter = shutter;
    g.userData.openAmt = 0;
    const back = new THREE.Mesh(this.boxGeo, this.mats.trim); back.scale.set(9.4, 1.48, 0.3); back.position.set(0, 6.42, FZ - 0.22); g.add(back);
    const signBoard = new THREE.Mesh(this.boxGeo, this._signMat(s));
    signBoard.scale.set(9.0, 1.24, 0.06); signBoard.position.set(0, 6.42, FZ - 0.39); signBoard.name = 'garage:sign';
    g.add(signBoard);
    return g;
  }

  // the workshop's materials (shared by every garage, apart from the accent-coloured and printed ones)
  _bayMats(s) {
    const M = this.mats;
    if (!M.clad) {
      // ribbed metal cladding: vertical ribs every 0.3 m, from the local position (no texture)
      const clad = new THREE.MeshStandardNodeMaterial({ roughness: 0.55, metalness: 0.45 });
      const p = positionLocal, rib = sin(p.x.add(p.z).mul(Math.PI * 2 / 0.3)).mul(0.5).add(0.5);
      clad.colorNode = mix(vec3(0.045, 0.05, 0.058), vec3(0.085, 0.09, 0.1), rib);
      M.clad = clad;
      M.turn = new THREE.MeshStandardNodeMaterial({ color: 0x2a2f38, roughness: 0.2, metalness: 0.65 });
      // (v1.2.6) the car's underglow lights the turntable and the floor round it, as it does the road (materials.js)
      M.turn.emissiveNode = lightPool(positionWorld).mul(0.4);
      M.gold = new THREE.MeshStandardNodeMaterial({ color: 0xd8a828, roughness: 0.2, metalness: 0.9 });
      M.window = new THREE.MeshStandardNodeMaterial({ color: 0x1d2a36, roughness: 0.06, metalness: 0.6, emissive: 0x2b3a46 });
      M.peg0 = new THREE.MeshStandardNodeMaterial({ color: 0x3a4048, roughness: 0.6 });
      // (v0.90b) the frontage: a stone plinth, the shutter housing, a steel door, planter soil and shrubs
      const pl = new THREE.MeshStandardNodeMaterial({ roughness: 0.85 }); { const q = positionLocal, blk = sin(q.y.mul(Math.PI * 2 / 0.22)).abs().pow(0.15).mul(0.25).add(0.75); pl.colorNode = vec3(0.42, 0.4, 0.37).mul(blk); } M.plinth = pl;
      M.housing = new THREE.MeshStandardNodeMaterial({ color: 0x2b3038, roughness: 0.4, metalness: 0.55 });
      M.door = new THREE.MeshStandardNodeMaterial({ color: 0x3b4350, roughness: 0.45, metalness: 0.5 });
      M.soil = new THREE.MeshStandardNodeMaterial({ color: 0x2a1f16, roughness: 1 });
      M.shrub = new THREE.MeshStandardNodeMaterial({ color: 0x2e5a26, roughness: 0.9 });
      // the roller shutter: horizontal slats every 9 cm in the world, so they stay put as it rolls up
      const sh = new THREE.MeshStandardNodeMaterial({ roughness: 0.38, metalness: 0.6 }); { const q = positionWorld, sl = fract(q.y.div(0.09)); sh.colorNode = vec3(0.5, 0.53, 0.58).mul(smoothstep(0.0, 0.12, sl).mul(float(1).sub(smoothstep(0.82, 1.0, sl))).mul(0.35).add(0.65)); } M.shutterSlat = sh;
    }
    this._accentMats ||= new Map();
    let A = this._accentMats.get(s.id);
    if (!A) {
      const tex = k => this._shopTex(s, k);
      const fl = tex('floor'), gr = tex('graphic'), sc = tex('screen'), pg = tex('peg');
      A = {
        accent: new THREE.MeshStandardNodeMaterial({ color: s.accent, roughness: 0.4, metalness: 0.2 }),
        accentGlow: new THREE.MeshBasicNodeMaterial({ color: s.accent }),
        floor: (() => { const m = new THREE.MeshStandardNodeMaterial({ map: fl || null, color: fl ? 0xffffff : 0x1b1f26, roughness: 0.16, metalness: 0.25 }); m.emissiveNode = lightPool(positionWorld).mul(0.4); return m; })(),
        graphic: new THREE.MeshStandardNodeMaterial({ map: gr || null, color: gr ? 0xffffff : 0xe6eaef, roughness: 0.6 }),
        screen: sc ? new THREE.MeshBasicNodeMaterial({ map: sc }) : M.screen,
        peg: pg ? new THREE.MeshStandardNodeMaterial({ map: pg, roughness: 0.7 }) : M.peg0,
        apron: tex('apron') ? new THREE.MeshStandardNodeMaterial({ map: (() => { const t = tex('apron'); t.center.set(0.5, 0.5); t.rotation = Math.PI; return t; })(), roughness: 0.78 }) : M.apron,   // (turned: the box's top face runs from the street to the door)
        menu: tex('menu') ? new THREE.MeshBasicNodeMaterial({ map: tex('menu') }) : M.led,
        totem: tex('totem') ? new THREE.MeshBasicNodeMaterial({ map: tex('totem'), side: THREE.DoubleSide }) : M.led,
        flag: tex('flag') ? new THREE.MeshStandardNodeMaterial({ map: tex('flag'), side: THREE.DoubleSide, roughness: 0.8 }) : M.trim,
      };
      this._accentMats.set(s.id, A);
    }
    return {
      clad: M.clad, roof: M.roof, trim: M.trim, wallIn: M.wallIn, apron: M.apron, hazard: M.hazard, led: M.led,
      steel: M.steel, chrome: M.chrome, toolRed: M.toolRed, blue: M.blue, tyre: M.tyre, bench: M.bench, lift: M.lift,
      screenGlow: M.screen, turn: M.turn, gold: M.gold, window: M.window, plinth: M.plinth, housing: M.housing, door: M.door, soil: M.soil, shrub: M.shrub, ...A,
    };
  }

  // ---------------------------------------------------------------- Per-frame update
  update(dt) {
    const G = this.G, B = G.brothers;
    if (!B?.me) return;
    const me = B.me, v = B.vehicleOf(me);
    // (v1.7.9) the tyre-smoke list: the colour picked puffs off the rear tyres in the bay, as if it were doing a burnout
    const av = this.activeVehicle;
    if (av && this.draft?.smoke && this.menuStack?.[this.menuStack.length - 1]?.key === 'smoke' && (this._puffT = (this._puffT || 0) - dt) <= 0) {
      this._puffT = 0.06;
      const c = Math.cos(av.heading), sn = Math.sin(av.heading), L = (av.def?.L || 4.4) * 0.33, W = (av.def?.W || 1.8) * 0.42;
      for (const side of [-1, 1]) G.tyreFx?.puff(av.x - c * L - sn * W * side, (av.y || 0) + 0.3, av.z - sn * L + c * W * side, -c * 0.8, -sn * 0.8, 0, this.draft.smoke);
    }
    if ((this._nearT = (this._nearT || 0) - dt) <= 0) {
      this._nearT = 0.65;
      this.refreshNear(me);
    }

    // Smoothly roll open nearby garage doors as the player approaches (< 22 m) so you drive straight in
    const px = v ? v.x : me.x, pz = v ? v.z : me.z;
    // (v1.7.7) once the ground round a garage is loaded in full (its tiles at LOD 0), its levels are surveyed again
    // and it's rebuilt if they moved (_survey: the first look, 260 m out, had only the coarse land to go by)
    if ((this._fineT = (this._fineT || 0) - dt) <= 0) {
      this._fineT = 0.5;
      const T = G.tiles;
      for (const s of this.sites) {
        if (s._fine || !this.near.has(s.id) || Math.hypot(s.x - px, s.z - pz) > 160) continue;
        const c = Math.cos(s.ang), sn = Math.sin(s.ang), k = kerbOf(s);
        const lod0 = (lx, lz) => T?.tileAt?.(s.x + lx * c - lz * sn, s.z + lx * sn + lz * c)?.lod === 0;
        if (!(lod0(0, 0) && lod0(-FORE_HW, -k) && lod0(FORE_HW, -k) && lod0(-BAY_W, BAY_BZ) && lod0(BAY_W, BAY_BZ))) continue;
        s._fine = true;
        if (this._survey(s)) this._rebuild(s);
      }
    }
    for (const [id, grp] of this.near) {
      const sh = grp.userData?.shutter;
      if (!sh) continue;
      const d = Math.hypot(grp.position.x - px, grp.position.z - pz);
      const target = (d < 22 || (this.open && this.at?.id === id)) ? 1 : 0;
      const cur = grp.userData.openAmt || 0;
      const next = cur + (target - cur) * Math.min(1, dt * 4.2);
      grp.userData.openAmt = next;
      const h = 4.15 * (1 - next * 0.90);
      sh.scale.y = Math.max(0.24, h);
      sh.position.y = 4.72 - h * 0.5;
    }

    if (this.open) {
      if (!v || v !== this.activeVehicle) { this.close(false); return; }
      v.sp = 0;
      if (v.ph) { v.ph.v = 0; v.ph.vx = 0; v.ph.vz = 0; }
      if (this.autoOrbit) this.orbitYaw += dt * 0.20;
      this._updateCamera(v);
      return;
    }

    this.at = null;
    if (v && !v.burnt && Math.abs(v.sp || 0) < 2.6 && v.model !== 'bus' && v.model !== 'busS') {
      for (const s of this.sites) {
        if (Math.hypot(s.x - v.x, s.z - v.z) < 9.5) { this.at = s; break; }
      }
    }
    this._updatePrompt();
  }

  _updateCamera(v) {
    const cam = this.G.camera;
    if (!cam) return;
    // (v0.91) zoom: out to 6.6 m the camera backs off; beyond that (the walls are close) the lens widens instead
    const want = this.orbitDist, r = Math.min(want, 6.6);
    const fov = Math.min(88, 2 * Math.atan(Math.tan((50 * Math.PI / 180) / 2) * want / r) * 180 / Math.PI);
    // and the car is centred in the open part of the screen, right of the menu dock (and clear of the top bar), by
    // shifting the lens; with the menu hidden it's centred on the whole screen
    const W = typeof innerWidth !== 'undefined' ? innerWidth : 1280, H = typeof innerHeight !== 'undefined' ? innerHeight : 720, dockW = this._menuHidden || !this._panel ? 0 : (this._panel.getBoundingClientRect().right || 0);
    const offX = -dockW / 2, offY = this._menuHidden ? 0 : H * 0.07;   // (a positive offset lifts the car clear of the stats panel)
    if (Math.abs(cam.fov - fov) > 0.05) cam.fov = fov;
    if (cam.setViewOffset) cam.setViewOffset(W, H, offX, offY, W, H);
    const cy = Math.sin(this.orbitPitch) * r;
    const ch = Math.cos(this.orbitPitch) * r;
    const ang = (v.heading || 0) + this.orbitYaw;
    const cx = v.x + Math.cos(ang) * ch;
    const cz = v.z + Math.sin(ang) * ch;
    // Zoomed-out framing: entire car from bumper to bumper sits cleanly in the open upper 75% above the bottom dock
    cam.position.set(cx, (v.y || 0) + 0.82 + cy, cz);
    cam.lookAt(v.x, (v.y || 0) + 0.34, v.z);
  }

  // ---------------------------------------------------------------- Open / Close / Apply
  enter() {
    const G = this.G, v = G.brothers?.vehicleOf(G.brothers.me);
    if (!v || !this.at) return false;
    this.open = true;
    this.activeVehicle = v;
    this.origPaint = v.paint;
    this.origCustom = v.custom ? { ...v.custom } : null;
    this.origTune = v.tune && typeof v.tune === 'object' ? { ...v.tune } : v.tune;
    this.origPose = { x: v.x, y: v.y, z: v.z, heading: v.heading };

    // Gently stage the car neatly inside the illuminated showroom bay for crisp colour/rim preview
    const s = this.at;
    // (v1.2.6) re-level the floor now the ground round it is loaded in full, and stand the car on the turntable's top
    // (8.5 cm up, where its tyres touch: v.y is the car's ground), not 3.5 cm above it, nor in the ground under it
    // (v1.7.7: with its own floor out of the survey, which raised it 9 cm every time; the forecourt is laid again too)
    if (this.near.has(s.id) && Number.isFinite(s.y) && this._survey(s)) this._rebuild(s);
    v.x = s.x - TURNTABLE_Z * Math.sin(s.ang); v.z = s.z + TURNTABLE_Z * Math.cos(s.ang);   // (on the turntable's centre)
    if (Number.isFinite(s.y)) v.y = s.y + TURNTABLE_TOP;
    v.heading = s.ang + Math.PI * 0.5;
    if (v.ph) { v.ph.v = 0; v.ph.vx = 0; v.ph.vz = 0; v.ph.w = 0; }

    this.draft = v.custom ? { ...defaultCustom(v.paint ?? 0xe8e8e8), ...v.custom } : defaultCustom(v.paint ?? 0xe8e8e8);
    this.draft.paint = v.paint ?? this.draft.paint;
    this.draftTune = (v.tune && typeof v.tune === 'object') ? { ...defaultTune(), ...v.tune } : defaultTune();
    this.tab = 'paint';
    this.menuStack = [{ key: 'root', hi: 0 }]; this.hi = 0;
    this.camPresetIdx = 0;
    this.autoOrbit = true;
    this.orbitYaw = 0.68;
    this.orbitPitch = 0.23;
    this.orbitDist = Math.max(7.4, Math.min(9.5, (v.def?.L || 4.5) * 1.75));   // (v0.91: further out, the whole car in view)
    this._fov0 = this.G.camera?.fov; this._menuHidden = false; this._root?.classList.remove('menuHidden'); if (typeof document !== 'undefined') document.body?.classList.add('inGarage');
    v.camInside = false;
    v.sp = 0;
    if (this._promptBtn) this._promptBtn.style.display = 'none';
    this._applyDraftLive();
    this._renderPanel();
    if (this._root) this._root.style.display = 'block';
    if (typeof document !== 'undefined') document.body?.classList.add('modshop-on');   // (the game HUD steps aside)
    return true;
  }

  _applyDraftLive() {
    const v = this.activeVehicle;
    if (!v || !this.draft) return;
    v.paint = this.draft.paint;
    v.custom = { ...this.draft };
    v.tune = sanitizeTune(this.draftTune) || undefined;
  }

  calcCost() {
    if (!this.draft) return 0;
    const o = this.origCustom || defaultCustom(this.origPaint ?? 0xe8e8e8);
    const ot = (this.origTune && typeof this.origTune === 'object') ? this.origTune : defaultTune();
    let total = 0;
    if (this.draft.paint !== (this.origPaint ?? o.paint)) total += 180;
    if (this.draft.finish !== o.finish) total += PAINT_FINISHES[this.draft.finish]?.cost || 200;
    if (this.draft.finish === 2 && this.draft.pearl !== o.pearl) total += 120;
    if (this.draft.twoTone !== o.twoTone || (this.draft.twoTone > 0 && this.draft.secondary !== o.secondary)) {
      total += TWO_TONE_MODES[this.draft.twoTone]?.cost || 250;
    }
    if (this.draft.rimStyle !== (o.rimStyle || 0)) total += RIM_STYLES[this.draft.rimStyle]?.cost || 300;
    if (this.draft.wheel !== o.wheel) total += WHEEL_PAINTS[this.draft.wheel]?.cost || 200;
    if (this.draft.tint !== o.tint) total += WINDOW_TINTS[this.draft.tint]?.cost || 150;
    if (this.draft.neon !== o.neon) total += NEON_COLOURS[this.draft.neon]?.cost || 450;
    if ((this.draft.plateText || '') !== (o.plateText || '')) total += 250;
    if ((this.draft.plateStyle || 0) !== (o.plateStyle || 0)) total += PLATE_STYLES[this.draft.plateStyle]?.cost || 180;
    if ((this.draft.spoiler || 0) !== (o.spoiler || 0)) total += SPOILER_STYLES[this.draft.spoiler]?.cost || 0;
    if ((this.draft.stance || 0) !== (o.stance || 0)) total += STANCE_MODES[this.draft.stance]?.cost || 0;
    if ((this.draft.stripe || 0) !== (o.stripe || 0)) total += STRIPE_MODES[this.draft.stripe]?.cost || 0;
    if ((this.draft.headlight || 0) !== (o.headlight || 0)) total += HEADLIGHT_TINTS[this.draft.headlight]?.cost || 0;
    if ((this.draft.kitPaint || 0) !== (o.kitPaint || 0)) total += KIT_PAINTS[this.draft.kitPaint]?.cost || 0;
    if ((this.draft.rimLip || 0) !== (o.rimLip || 0)) total += RIM_LIPS[this.draft.rimLip]?.cost || 0;
    if ((this.draft.smoke || 0) !== (o.smoke || 0)) total += TYRE_SMOKES[this.draft.smoke]?.cost || 0;
    if ((this.draft.horn || 0) !== (o.horn || 0)) total += HORN_STYLES[this.draft.horn]?.cost || 0;
    // Performance tuning upgrade costs (Engine, Exhaust, Brakes, Suspension, Tyres)
    if (this.draftTune) {
      for (const u of TUNE_UPGRADES) {
        const cur = this.draftTune[u.key] | 0, prev = ot[u.key] | 0;
        if (cur > prev) total += u.costs[cur] - u.costs[prev];
      }
    }
    const v = this.activeVehicle;
    if (v?.dmg && v.dmg.some(x => x > 0.05)) total += 150;
    return total;
  }

  applyAndClose() {
    const v = this.activeVehicle, me = this.G.brothers?.me;
    if (!v) return this.close(false);
    const cost = this.calcCost();
    const bal = me ? cash(me) : 0;
    const charge = Math.min(cost, Math.max(0, bal));
    if (me && charge > 0) spend(me, charge);
    v.paint = this.draft.paint;
    v.custom = { ...this.draft };
    v.tune = sanitizeTune(this.draftTune) || undefined;
    if (v.dmg) v.dmg = [0, 0, 0, 0];
    if (v.flat) v.flat = null;
    v.hp = 100; v.smoke = 0; v.burning = false; v.burnt = false; v.engineK = null; v.engineDead = false;
    this.G.save?.now?.();
    const rt = carRatings(v.model, v.tune);
    this.G.hud?.toast?.(`${this.at?.name || 'Garage'} · Saved! Class ${rt.cls} · ${rt.hp} HP · ${rt.vmaxMph} mph`, 3.5);
    this.close(true);
  }

  resetStock() {
    if (!this.activeVehicle) return;
    this.draft = defaultCustom(this.origPaint ?? 0xe8e8e8);
    this.draftTune = defaultTune();
    this._applyDraftLive();
    this._renderPanel();
  }

  close(keep = false) {
    const v = this.activeVehicle;
    if (typeof document !== 'undefined') document.body?.classList.remove('inGarage');
    { const cam = this.G.camera; if (cam?.clearViewOffset) { cam.clearViewOffset(); if (this._fov0) cam.fov = this._fov0; cam.updateProjectionMatrix(); } }
    if (v) {
      if (!keep) {
        v.paint = this.origPaint;
        v.custom = this.origCustom;
        v.tune = this.origTune;
      }
      if (this.origPose) {
        v.x = this.origPose.x; v.y = this.origPose.y; v.z = this.origPose.z; v.heading = this.origPose.heading;
      }
    }
    this.open = false;
    this.activeVehicle = null;
    this.origPose = null;
    if (this._root) this._root.style.display = 'none';
    if (typeof document !== 'undefined') document.body?.classList.remove('modshop-on');
  }

  _camPresets() {
    return [
      { name: '3/4 Orbit', yaw: 0.68, pitch: 0.23, dist: 8.2, auto: true },
      { name: 'Side',      yaw: Math.PI * 0.5, pitch: 0.14, dist: 8.0, auto: false },
      { name: 'Front',     yaw: 0.08, pitch: 0.15, dist: 7.0, auto: false },
      { name: 'Rear',      yaw: Math.PI - 0.30, pitch: 0.18, dist: 7.0, auto: false },
      { name: 'Wheels',    yaw: 1.18, pitch: 0.09, dist: 4.8, auto: false },
      { name: 'Low',       yaw: 0.9, pitch: 0.05, dist: 8.4, auto: true },
    ];
  }

  _cycleCamPreset() {
    this._setCamPreset(((this.camPresetIdx || 0) + 1) % this._camPresets().length);
    this._renderPanel();
  }

  // (v0.91) hide the menu and the stats to see the whole car (the top bar stays, to bring them back)
  toggleMenu(on = !this._menuHidden) { this._menuHidden = on; this._root?.classList.toggle('menuHidden', on); this._renderPanel(); }
  _nudgeZoom(delta) {
    this.orbitDist = Math.max(3.5, Math.min(13, (this.orbitDist || 7.4) + delta));
  }

  // ---------------------------------------------------------------- GTA-style Mod Shop UI (v0.88)
  // A left-hand menu (banner, breadcrumb, list or colour grid, description, Back / Buy), a live stats panel
  // (fitted vs. preview), and a slim top bar (cash, camera, zoom, spin, exit). Highlighting an item previews it on
  // the car; tapping it again (or Enter / Buy) buys and fits it there and then, as in GTA. Leaving a menu puts back
  // whatever was only being previewed. Keyboard: arrows, Enter, Backspace / Escape.
  _buildUI() {
    if (typeof document === 'undefined' || !document.body) return;
    const btn = document.createElement('button');
    btn.id = 'gc-garage-prompt';
    btn.style.cssText = 'position:fixed;left:50%;bottom:24%;transform:translateX(-50%);z-index:45;display:none;padding:11px 22px;border-radius:999px;border:2px solid #00e5ff;background:rgba(12,18,28,.9);color:#fff;font:700 15px/1.2 GCSans,system-ui,sans-serif;box-shadow:0 6px 24px rgba(0,229,255,.35);cursor:pointer;backdrop-filter:blur(8px);';
    btn.onclick = () => this.enter();
    document.body.appendChild(btn);
    this._promptBtn = btn;

    if (!document.getElementById('gc-modshop-css')) {
      const st = document.createElement('style');
      st.id = 'gc-modshop-css';
      st.textContent = `
body.modshop-on #hud,body.modshop-on #gcRadioButton,body.modshop-on #gcRadioNow,body.modshop-on .reticle,body.modshop-on #reticle{display:none!important}
#gc-garage-ui{--acc:#00e5ff;font-family:GCSans,system-ui,-apple-system,"Segoe UI",sans-serif;color:#f2f5fa}
#gc-garage-ui button{font-family:inherit}
#gc-garage-dock{position:absolute;left:max(10px,env(safe-area-inset-left));top:10px;bottom:10px;width:min(340px,42vw);display:flex;flex-direction:column;pointer-events:auto;background:rgba(8,10,14,.86);border-radius:6px;overflow:hidden;box-shadow:0 18px 40px rgba(0,0,0,.55);backdrop-filter:blur(10px)}
.ms-banner{position:relative;height:clamp(54px,13vh,84px);display:flex;flex-direction:column;justify-content:center;padding:0 14px;background:linear-gradient(115deg,var(--acc),#0b0e14 92%);overflow:hidden}
.ms-banner::after{content:"";position:absolute;inset:0;background:repeating-linear-gradient(135deg,rgba(255,255,255,.07) 0 10px,transparent 10px 22px)}
.ms-banner b{position:relative;z-index:1;font:italic 900 clamp(18px,3.4vh,26px)/1 GCSans,system-ui,sans-serif;letter-spacing:-.5px;text-transform:uppercase;text-shadow:0 2px 0 rgba(0,0,0,.35)}
.ms-banner small{position:relative;z-index:1;margin-top:4px;font-size:10.5px;font-weight:800;letter-spacing:.14em;text-transform:uppercase;opacity:.85}
.ms-crumb{display:flex;justify-content:space-between;align-items:center;padding:7px 12px;background:#000;font-size:11.5px;font-weight:800;letter-spacing:.08em;text-transform:uppercase;color:#cfd8e6}
.ms-crumb span:last-child{color:#8b98aa}
.ms-list{flex:1;overflow-y:auto;scrollbar-width:thin;padding:2px 0}
.ms-row{display:flex;align-items:center;gap:9px;width:100%;min-height:36px;padding:6px 12px;border:0;background:transparent;color:#eef2f8;font-size:13.5px;font-weight:700;text-align:left;cursor:pointer}
.ms-row:nth-child(even){background:rgba(255,255,255,.025)}
.ms-row .ms-name{flex:1;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.ms-row .ms-price{font-size:12.5px;font-weight:800;color:#9fe8b8;white-space:nowrap}
.ms-row .ms-price.no{color:#ff6b6b}
.ms-row .ms-tick{font-size:13px;color:var(--acc)}
.ms-row .ms-sw{width:18px;height:18px;border-radius:3px;box-shadow:inset 0 0 0 1px rgba(255,255,255,.35)}
.ms-row.on{background:#f2f5fa!important;color:#0b0e14}
.ms-row.on .ms-price{color:#0b6e3a}.ms-row.on .ms-price.no{color:#c0182a}.ms-row.on .ms-tick{color:#0b0e14}
.ms-row .ms-arrow{opacity:.55;font-size:12px}
.ms-head{padding:8px 12px 3px;font-size:10px;font-weight:900;letter-spacing:.12em;text-transform:uppercase;color:#7f8ea3}
.ms-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(42px,1fr));gap:6px;padding:4px 12px 8px}
.ms-cell{position:relative;aspect-ratio:1;border-radius:5px;border:2px solid transparent;cursor:pointer;box-shadow:inset 0 0 0 1px rgba(255,255,255,.22),0 2px 6px rgba(0,0,0,.4)}
.ms-cell.on{border-color:#fff;box-shadow:0 0 0 2px var(--acc),0 4px 14px rgba(0,0,0,.6);transform:scale(1.06)}
.ms-cell.fit::after{content:"✓";position:absolute;right:2px;bottom:0;font:900 12px/1 GCSans,system-ui;color:#fff;text-shadow:0 1px 3px #000}
.ms-desc{padding:8px 12px;min-height:38px;background:rgba(255,255,255,.05);font-size:12px;line-height:1.35;color:#c7d1df;border-top:1px solid rgba(255,255,255,.08)}
.ms-desc b{color:#fff}
.ms-foot{display:flex;gap:6px;padding:8px 10px;background:#000}
.ms-btn{flex:1;padding:10px 8px;border-radius:4px;border:1px solid rgba(255,255,255,.2);background:rgba(255,255,255,.07);color:#fff;font-size:13px;font-weight:900;letter-spacing:.04em;text-transform:uppercase;cursor:pointer}
.ms-btn.go{border:0;background:var(--acc);color:#061018}
.ms-btn.go:disabled{background:#3b4350;color:#9aa4b2;cursor:default}
.ms-input{display:flex;gap:8px;align-items:center;padding:8px 12px}
.ms-input input{flex:1;min-width:0;background:#0b0e14;border:2px solid var(--acc);border-radius:4px;color:#fff;font:900 16px/1.2 monospace;letter-spacing:2px;text-transform:uppercase;padding:7px 9px;outline:none}
.ms-plate{padding:6px 10px;border-radius:4px;font:900 14px/1 monospace;letter-spacing:1.6px;border:2px solid rgba(0,0,0,.45);white-space:nowrap}
body.inGarage #wheel,body.inGarage #speedo,body.inGarage #touch,body.inGarage #btns{display:none!important}
#gc-garage-ui.menuHidden #gc-garage-dock,#gc-garage-ui.menuHidden #gc-garage-stats{display:none}
#gc-garage-stats{position:absolute;right:max(12px,env(safe-area-inset-right));bottom:12px;width:min(300px,34vw);pointer-events:auto;background:rgba(8,10,14,.82);border-radius:6px;padding:10px 12px;box-shadow:0 12px 30px rgba(0,0,0,.5);backdrop-filter:blur(10px)}
.st-top{display:flex;justify-content:space-between;align-items:baseline;margin-bottom:6px}
.st-top b{font:italic 900 15px/1 GCSans,system-ui;text-transform:uppercase}
.st-cls{font:900 12px/1 GCSans,system-ui;padding:4px 7px;border-radius:3px;background:var(--acc);color:#061018}
.st-row{display:grid;grid-template-columns:86px 1fr;align-items:center;gap:8px;margin:5px 0;font-size:10.5px;font-weight:800;letter-spacing:.06em;text-transform:uppercase;color:#c6d0de}
.st-bar{position:relative;height:7px;background:rgba(255,255,255,.13);border-radius:1px;overflow:hidden}
.st-bar i{position:absolute;top:0;bottom:0;left:0}
.st-sub{margin-top:6px;font-size:11px;color:#9aa7b8;font-weight:700}
#gc-garage-top{position:absolute;top:10px;right:max(12px,env(safe-area-inset-right));display:flex;gap:6px;align-items:center;pointer-events:auto;flex-wrap:wrap;justify-content:flex-end;max-width:54vw}
.tp{padding:8px 11px;border-radius:4px;border:1px solid rgba(255,255,255,.18);background:rgba(8,10,14,.8);color:#fff;font-size:12px;font-weight:800;cursor:pointer;backdrop-filter:blur(8px)}
.tp.cash{color:#7cf0a4;cursor:default}.tp.on{background:var(--acc);color:#061018;border-color:transparent}
#gc-garage-toast{position:absolute;left:50%;top:18%;transform:translateX(-50%);padding:10px 18px;border-radius:4px;background:rgba(8,10,14,.9);font-weight:900;font-size:14px;letter-spacing:.04em;text-transform:uppercase;opacity:0;transition:opacity .25s;pointer-events:none}
@media (max-height:420px){.ms-row{min-height:32px;font-size:12.5px}.ms-desc{min-height:30px;font-size:11px}#gc-garage-stats{width:min(250px,30vw);padding:8px 10px}.st-row{margin:3px 0}}
`;
      document.head.appendChild(st);
    }

    const root = document.createElement('div');
    root.id = 'gc-garage-ui';
    root.style.cssText = 'position:fixed;inset:0;z-index:85;display:none;pointer-events:none;';

    // Full-screen orbit drag surface behind the panels
    const drag = document.createElement('div');
    drag.style.cssText = 'position:absolute;inset:0;pointer-events:auto;touch-action:none;cursor:grab;';
    let dragging = false, lx = 0, ly = 0;
    drag.addEventListener('pointerdown', e => { dragging = true; this.autoOrbit = false; lx = e.clientX; ly = e.clientY; drag.setPointerCapture?.(e.pointerId); });
    drag.addEventListener('pointermove', e => {
      if (!dragging) return;
      this.orbitYaw -= (e.clientX - lx) * 0.008;
      this.orbitPitch = Math.max(0.05, Math.min(0.58, this.orbitPitch + (e.clientY - ly) * 0.006));
      lx = e.clientX; ly = e.clientY;
    });
    drag.addEventListener('pointerup', () => { dragging = false; });
    drag.addEventListener('pointercancel', () => { dragging = false; });
    drag.addEventListener('wheel', e => this._nudgeZoom(e.deltaY > 0 ? 0.4 : -0.4), { passive: true });

    const dock = document.createElement('div'); dock.id = 'gc-garage-dock';
    const stats = document.createElement('div'); stats.id = 'gc-garage-stats';
    const top = document.createElement('div'); top.id = 'gc-garage-top';
    const toast = document.createElement('div'); toast.id = 'gc-garage-toast';
    root.append(drag, dock, stats, top, toast);
    document.body.appendChild(root);
    this._root = root; this._panel = dock; this._stats = stats; this._topBar = top; this._toastEl = toast;

    addEventListener('keydown', e => {
      if (e.target && (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA')) return;
      if (!this.open) { if ((e.key === 'e' || e.key === 'E') && this.at) this.enter(); return; }
      const M = this._menuNow; if (!M) return;
      const n = M.items.length, cols = M.grid ? this._gridCols || 5 : 1;
      if (e.key === 'ArrowDown') { this._highlight(Math.min(n - 1, this.hi + cols)); e.preventDefault(); }
      else if (e.key === 'ArrowUp') { this._highlight(Math.max(0, this.hi - cols)); e.preventDefault(); }
      else if (e.key === 'ArrowRight' && M.grid) this._highlight(Math.min(n - 1, this.hi + 1));
      else if (e.key === 'ArrowLeft' && M.grid) this._highlight(Math.max(0, this.hi - 1));
      else if (e.key === 'Enter') this._activate(this.hi);
      else if (e.key === 'Backspace' || e.key === 'Escape') { this._back(); e.preventDefault(); }
    });
  }

  _updatePrompt() {
    if (!this._promptBtn) return;
    if (this.at && !this.open) {
      this._promptBtn.textContent = `🔧 ${this.G.padActive ? '△' : 'E'} Enter Garage · ${this.at.name}`;
      this._promptBtn.style.display = 'block';
    } else {
      this._promptBtn.style.display = 'none';
    }
  }

  _toast(msg, bad = false) {
    const t = this._toastEl; if (!t) { this.G.hud?.toast?.(msg); return; }
    t.textContent = msg; t.style.color = bad ? '#ff6b6b' : '#7cf0a4'; t.style.opacity = '1';
    clearTimeout(this._toastT); this._toastT = setTimeout(() => { t.style.opacity = '0'; }, 1500);
  }

  // ---- menu model
  _fitted() { return { c: this.origCustom || defaultCustom(this.origPaint ?? 0xe8e8e8), t: (this.origTune && typeof this.origTune === 'object') ? { ...defaultTune(), ...this.origTune } : defaultTune(), paint: this.origPaint }; }
  _resetPreview() {
    const f = this._fitted();
    // (in place: the menu's preview closures hold on to these objects)
    const nd = { ...defaultCustom(f.paint ?? 0xe8e8e8), ...f.c, paint: f.paint ?? f.c.paint };
    if (this.draft) { for (const k of Object.keys(this.draft)) delete this.draft[k]; Object.assign(this.draft, nd); } else this.draft = nd;
    if (this.draftTune) { for (const k of Object.keys(this.draftTune)) delete this.draftTune[k]; Object.assign(this.draftTune, f.t); } else this.draftTune = { ...f.t };
    this._applyDraftLive();
  }

  _menu(key) {
    const d = this.draft, f = this._fitted(), fc = f.c, ft = f.t, fpaint = f.paint ?? fc.paint;
    const money = n => n ? `£${n.toLocaleString()}` : 'FREE';
    const sw = hex => hexCSS(hex);
    const pick = (label, isFit, price, preview, extra = {}) => ({ label, fit: isFit, price: isFit ? 0 : price, preview, ...extra });
    const list = (title, items, extra = {}) => ({ title, items, ...extra });
    if (key === 'root') {
      const damaged = this.activeVehicle?.dmg?.some(x => x > 0.05);
      return list(this.at?.name || 'Mod Shop', [
        ...(damaged ? [{ label: 'Repair Bodywork', price: 150, desc: 'Panels, glass, tyres and engine back to new.', action: 'repair', icon: '🧰' }] : []),
        { label: 'Respray', enter: 'respray', icon: '🎨', desc: 'Primary and secondary colours, paint type, pearlescent and two-tone.' },
        { label: 'Livery', enter: 'livery', icon: '🏁', desc: 'Stripes, camo and fades in your secondary colour.' },
        { label: 'Wheels', enter: 'wheels', icon: '🛞', desc: 'Rim designs and rim colours.' },
        { label: 'Body & Aero', enter: 'body', icon: '🏎️', desc: 'Spoilers, ride height and headlight colour.' },
        { label: 'Windows', enter: 'windows', icon: '🪟', desc: 'Window tint.' },
        { label: 'Neon Underglow', enter: 'neon', icon: '💡', desc: 'Underbody neon kits.' },
        { label: 'Plates', enter: 'plate', icon: '🪪', desc: 'Custom registration and plate style.' },
        { label: '⚡ Performance', enter: 'perf', icon: '', desc: 'Engine, gearbox, turbo, exhaust, suspension, brakes, tyres and weight.' },
        { label: 'Armour', enter: 'up:armour', icon: '🛡️', desc: 'Plating that soaks up crash, gunfire and blast damage.' },
        // (v1.7.9) kit for the street, used any time, not only in a race
        { label: 'Nitrous', enter: 'up:nitrous', icon: '🧪', desc: 'A bottle you fire on any road with B or Circle; it fills itself again between shots.' },
        { label: 'Tyre Smoke', enter: 'smoke', icon: '💨', desc: 'Coloured smoke off the tyres in a burnout or a drift.' },
        { label: 'Horn', enter: 'horn', icon: '📯', desc: 'Twin-tones, air horns and tunes. Each plays as you pick it.' },
      ], { cam: 0 });
    }
    if (key === 'respray') return list('Respray', [
      { label: 'Primary Colour', enter: 'p-type', desc: 'Pick a paint type, then a colour.' },
      { label: 'Secondary Colour', enter: 's-col', desc: 'Used by two-tone styles and liveries.' },
      { label: 'Two-Tone Style', enter: 'twotone', desc: 'Where the secondary colour goes.' },
      ...(d.finish === 2 || fc.finish === 2 ? [{ label: 'Pearlescent Sheen', enter: 'pearl', desc: 'The colour that shimmers at an angle.' }] : []),
    ], { cam: 0 });
    if (key === 'p-type') return list('Paint Type', PAINT_FINISHES.map(fn => ({
      label: fn.name, enter: fn.id === 7 ? 'p-cham' : fn.id === 9 ? 'p-carbon' : (fn.id === 5 || fn.id === 8) ? `p-metal:${fn.id}` : `p-col:${fn.id}`,
      fitMark: fc.finish === fn.id, desc: `<b>${fn.name}</b> · ${fn.desc} · from £${fn.cost}`,
    })), { cam: 0 });
    if (key.startsWith('p-col:')) {
      const id = +key.split(':')[1], fn = PAINT_FINISHES[id];
      return list(fn.name, CUSTOM_PAINTS.map(p => pick(p.name, fpaint === p.hex && fc.finish === id, fn.cost, () => { d.paint = p.hex; d.finish = id; }, { swatch: sw(p.hex), group: p.cat })), { grid: true, cam: 0 });
    }
    if (key.startsWith('p-metal:')) {
      const id = +key.split(':')[1], fn = PAINT_FINISHES[id];
      return list(fn.name, METAL_PAINTS.map(p => pick(p.name, fpaint === p.hex && fc.finish === id, fn.cost, () => { d.paint = p.hex; d.finish = id; }, { swatch: `linear-gradient(135deg,${sw(p.hex)},#fff 48%,${sw(p.hex)})` })), { grid: true, cam: 0 });
    }
    if (key === 'p-cham') return list('Chameleon', CHAMELEON_PAINTS.map(p => pick(p.name, fpaint === p.hex && fc.finish === 7 && fc.pearl === p.shift, PAINT_FINISHES[7].cost, () => { d.paint = p.hex; d.pearl = p.shift; d.finish = 7; },
      { swatch: `linear-gradient(135deg,${sw(p.hex)} 25%,${sw(p.shift)} 75%)`, desc: `<b>${p.name}</b> · flips between two colours as the light catches it` })), { grid: true, cam: 0 });
    if (key === 'p-carbon') return list('Carbon Fibre', [
      ['Black Carbon', 0x121316], ['Red Weave', 0x6b0f16], ['Blue Weave', 0x10254a], ['Green Weave', 0x0d3a22], ['Gold Weave', 0x6b5212]].map(([n, hex]) =>
      pick(n, fpaint === hex && fc.finish === 9, PAINT_FINISHES[9].cost, () => { d.paint = hex; d.finish = 9; }, { swatch: `repeating-linear-gradient(45deg,#111 0 3px,${sw(hex)} 3px 6px)` })), { grid: true, cam: 0 });
    if (key === 's-col') return list('Secondary Colour', CUSTOM_PAINTS.map(p => pick(p.name, fc.secondary === p.hex, 150, () => { d.secondary = p.hex; if (!d.twoTone && !d.stripe) d.twoTone = 1; }, { swatch: sw(p.hex), group: p.cat })), { grid: true, cam: 0 });
    if (key === 'pearl') return list('Pearlescent Sheen', PEARL_COLOURS.map(p => pick(p.name, fc.pearl === p.hex && fc.finish === 2, 120, () => { d.pearl = p.hex; d.finish = 2; }, { swatch: `radial-gradient(circle at 30% 30%,#fff,${sw(p.hex)} 55%)` })), { grid: true, cam: 0 });
    if (key === 'twotone') return list('Two-Tone Style', TWO_TONE_MODES.map(m => pick(m.name, (fc.twoTone || 0) === m.id, m.cost, () => { d.twoTone = m.id; },
      { swatch: twoToneSwatch(m.id, sw(d.paint ?? fpaint), sw(d.secondary ?? fc.secondary ?? 0x121316)) })), { cam: 0 });
    if (key === 'livery') return list('Livery', STRIPE_MODES.map(m => pick(m.name, (fc.stripe || 0) === m.id, m.cost, () => { d.stripe = m.id; },
      { desc: m.id ? `<b>${m.name}</b> · sprayed in your secondary colour (Respray › Secondary Colour)` : 'Plain body' })), { cam: 0 });
    if (key === 'wheels') return list('Wheels', [
      { label: 'Rim Design', enter: 'rims', desc: 'Sport, mesh, forged, multi-piece, wire, turbofan, deep-dish and concave designs.' },
      { label: 'Rim Colour', enter: 'rimcol', desc: 'Paint, machine, chrome or colour-match the rims.' },
      { label: 'Rim Lip', enter: 'rimlip', desc: 'Finish the outer lip on its own: polished, black, gold, chrome or body colour.' },
    ], { cam: 4 });
    if (key === 'rims') return list('Rim Design', RIM_STYLES.map(r => pick(r.name, (fc.rimStyle || 0) === r.id, r.cost, () => { d.rimStyle = r.id; })), { cam: 4 });
    if (key === 'rimcol') return list('Rim Colour', WHEEL_PAINTS.map(r => pick(r.name, (fc.wheel || 0) === r.id, r.cost, () => { d.wheel = r.id; }, { swatch: rimSwatch(r, fpaint, fc.secondary, sw) })), { grid: true, cam: 4 });
    if (key === 'rimlip') return list('Rim Lip', RIM_LIPS.map(m => pick(m.name, (fc.rimLip || 0) === m.id, m.cost, () => { d.rimLip = m.id; },
      { swatch: [null, 'linear-gradient(135deg,#9aa0a8,#fff 50%,#9aa0a8)', '#0b0c0e', 'linear-gradient(135deg,#a86e1c,#f5d27a 50%,#a86e1c)', sw(fpaint), 'linear-gradient(135deg,#c8ccd2,#fff 45%,#8a9099)'][m.id] || 'linear-gradient(135deg,#555,#999)' })), { cam: 4 });
    if (key === 'body') return list('Body & Aero', [
      { label: 'Body Kits', enter: 'kits', desc: 'Lips, skirts, splitters, diffusers, widebody and rally kits, and a signature kit made for this car.' },
      { label: 'Kit & Wing Finish', enter: 'kitpaint', desc: 'Spray the kit and wing to match the car, or carbon, gloss black or the two-tone colour.' },
      { label: 'Spoilers', enter: 'spoiler', desc: 'Lips and wings.' },
      { label: 'Ride Height', enter: 'stance', desc: 'Drop it or lift it.' },
      { label: 'Headlights', enter: 'lights', desc: 'Xenon and coloured headlight bulbs.' },
    ], { cam: 0 });
    if (key === 'kits') {
      const model = this.activeVehicle?.model || '';
      return list('Body Kits', KIT_STYLES.map(m => { const n = kitName(m.id, model); return pick(n, (fc.kit || 0) === m.id, m.cost, () => { d.kit = m.id; }, { desc: `<b>${n}</b> · ${m.desc}${m.id ? ' · sprayed to match (Kit & Wing Finish)' : ''}` }); }), { cam: 1 });
    }
    if (key === 'kitpaint') return list('Kit & Wing Finish', KIT_PAINTS.map(m => pick(m.name, (fc.kitPaint || 0) === m.id, m.cost, () => { d.kitPaint = m.id; },
      { swatch: [sw(fpaint), `linear-gradient(135deg,${sw(fpaint)} 50%,#111 50%)`, 'repeating-linear-gradient(45deg,#0c0d10 0 3px,#2a2d33 3px 6px)', '#0b0c0e', sw(fc.secondary ?? 0x121316)][m.id], desc: `<b>${m.name}</b> · ${m.desc}` })), { cam: 1 });
    if (key === 'spoiler') return list('Spoilers', SPOILER_STYLES.map(m => pick(m.name, (fc.spoiler || 0) === m.id, m.cost, () => { d.spoiler = m.id; })), { cam: 3 });
    if (key === 'stance') return list('Ride Height', STANCE_MODES.map(m => pick(m.name, (fc.stance || 0) === m.id, m.cost, () => { d.stance = m.id; })), { cam: 1 });
    if (key === 'lights') return list('Headlights', HEADLIGHT_TINTS.map(m => pick(m.name, (fc.headlight || 0) === m.id, m.cost, () => { d.headlight = m.id; }, { swatch: sw(m.hex) })), { cam: 2 });
    if (key === 'windows') return list('Window Tint', WINDOW_TINTS.map(m => pick(m.name, (fc.tint || 0) === m.id, m.cost, () => { d.tint = m.id; }, { swatch: `rgba(10,12,16,${0.15 + m.val * 0.85})` })), { cam: 1 });
    if (key === 'neon') return list('Neon Underglow', NEON_COLOURS.map(m => pick(m.name, (fc.neon || 0) === m.id, m.cost, () => { d.neon = m.id; },
      { swatch: m.rainbow ? 'linear-gradient(135deg,#ff0066,#ffcc00,#00ff88,#00aaff,#aa00ff)' : m.hex != null ? sw(m.hex) : 'repeating-linear-gradient(45deg,#333 0 4px,#222 4px 8px)' })), { grid: true, cam: 5 });
    if (key === 'smoke') return list('Tyre Smoke', TYRE_SMOKES.map(m => pick(m.name, (fc.smoke || 0) === m.id, m.cost, () => { d.smoke = m.id; },
      { swatch: m.mix ? `linear-gradient(90deg,${m.mix.map(sw).join(',')})` : `radial-gradient(circle at 40% 40%,#fff8,${sw(m.hex)} 60%)`, desc: `<b>${m.name}</b> · ${m.id ? 'puffs off the rear tyres when they spin or slide' : 'the usual grey-white'}` })), { grid: true, cam: 3 });
    if (key === 'horn') return list('Horn', HORN_STYLES.map(m => pick(m.name, (fc.horn || 0) === m.id, m.cost, () => { d.horn = m.id; this.G.audio?.hornPreview?.(m.id); },
      { desc: `<b>${m.name}</b> · ${m.id ? (m.len ? 'plays its tune once a press' : 'sounds for as long as you hold it') : 'the car\'s own horn'}` })), { cam: 0 });
    if (key === 'plate') return list('Plates', [
      { input: true },
      // (for a controller, with no keyboard: a fresh UK-style registration each time it's highlighted)
      pick('Random Registration', false, 250, () => { const L = 'ABCDEFGHJKLMNOPRSTUVWXYZ', r = () => L[Math.floor(Math.random() * L.length)], dd = () => String(Math.floor(Math.random() * 10)); d.plateText = r() + r() + dd() + dd() + ' ' + r() + r() + r(); }, { desc: 'A new registration, UK style' }),
      ...PLATE_STYLES.map(st => pick(st.name, (fc.plateStyle || 0) === st.id, st.cost, () => { d.plateStyle = st.id; if (!d.plateText) d.plateText = 'GC 24 PRO'; }, { swatch: st.rearBg })),
    ], { cam: 3 });
    if (key === 'perf') return list('⚡ Performance', TUNE_UPGRADES.filter(u => u.key !== 'armour').map(u => ({
      label: `${u.icon} ${u.name}`, enter: `up:${u.key}`, sub: u.stages[ft[u.key] | 0], desc: `<b>Fitted:</b> ${u.stages[ft[u.key] | 0]} · ${u.desc[ft[u.key] | 0]}`,
    })), { cam: 0 });
    if (key.startsWith('up:')) {
      const u = TUNE_UPGRADES.find(x => x.key === key.slice(3));
      return list(u.name, u.stages.map((sname, lv) => pick(sname, (ft[u.key] | 0) === lv, u.costs[lv], () => { this.draftTune[u.key] = lv; }, { desc: `<b>${sname}</b> · ${u.desc[lv]}` })),
        { cam: u.key === 'exhaust' ? 3 : u.key === 'brakes' || u.key === 'tyres' ? 4 : 0 });
    }
    return list('Mod Shop', []);
  }

  _openMenu(key, push = true) {
    if (push) this.menuStack.push({ key, hi: 0 });
    const M = this._menu(key);
    // start on the fitted item
    const at = this.menuStack[this.menuStack.length - 1];
    if (push) { const i = M.items.findIndex(it => it.fit || it.fitMark); at.hi = i >= 0 ? i : (M.items[0]?.input ? 1 : 0); }
    this.hi = at.hi;
    if (M.cam != null && M.cam !== this.camPresetIdx) this._setCamPreset(M.cam);
    this._resetPreview();
    const it = M.items[this.hi]; if (it?.preview) { it.preview(); this._applyDraftLive(); }
    this._renderPanel();
  }

  _highlight(i) {
    const M = this._menuNow; if (!M || !M.items[i] || M.items[i].input) return;
    this.hi = i; this.menuStack[this.menuStack.length - 1].hi = i;
    this._resetPreview();
    const it = M.items[i]; if (it.preview) { it.preview(); this._applyDraftLive(); }
    this._renderPanel();
  }

  // move the highlight by a step (controller.js): up / down a row (a grid's row), left / right along a grid's row;
  // `jump` moves by a whole page in a list
  padMove(dx, dy, jump = false) {
    const M = this._menuNow; if (!M || !M.items.length) return;
    const n = M.items.length, cols = M.grid ? Math.max(1, this._gridCols || 5) : 1;
    const step = jump ? dy : M.grid ? (dy ? dy * cols : dx) : (dy || 0);
    if (!step) return;
    let i = Math.max(0, Math.min(n - 1, this.hi + step));
    while (M.items[i]?.input && i > 0 && i < n - 1) i += Math.sign(step);
    if (M.items[i]?.input) return;
    this._highlight(i);
  }

  _activate(i) {
    const M = this._menuNow, it = M?.items[i]; if (!it || it.input) return;
    if (i !== this.hi) { this._highlight(i); return; }   // first tap previews, second tap buys / opens
    if (it.enter) { this._openMenu(it.enter); return; }
    if (it.action === 'repair') { this._buy(150, () => this._repair(), 'Repaired'); return; }
    if (!it.preview) return;
    if (it.fit) { this._toast('Already fitted'); return; }
    this._buy(it.price || 0, null, `${it.label} fitted`);
  }

  _buy(price, extra, msg) {
    const me = this.G.brothers?.me, bal = me ? cash(me) : 0;
    if (price > bal) { this._toast(`Need £${price.toLocaleString()}`, true); return false; }
    if (me && price > 0) spend(me, price);
    extra?.();
    // what's previewed is now fitted
    this.origPaint = this.draft.paint;
    this.origCustom = { ...this.draft };
    this.origTune = sanitizeTune(this.draftTune) || undefined;
    this._applyDraftLive();
    this.G.save?.now?.();
    this.G.audio?.ui?.('buy');
    this._toast(price ? `${msg} · £${price.toLocaleString()}` : msg);
    this._renderPanel();
    return true;
  }

  _repair() {
    const v = this.activeVehicle; if (!v) return;
    if (v.dmg) v.dmg = [0, 0, 0, 0];
    if (v.flat) v.flat = null;
    v.hp = 100; v.smoke = 0; v.eng = 0; v.burning = false; v.burnt = false; v.engineK = null; v.engineDead = false;
  }

  _back() {
    if (this.menuStack.length <= 1) { this.exitShop(); return; }
    this.menuStack.pop();
    this._openMenu(this.menuStack[this.menuStack.length - 1].key, false);
  }

  // leave the shop: anything only being previewed goes back to what's fitted
  exitShop() {
    this._resetPreview();
    const v = this.activeVehicle;
    if (v) { const rt = carRatings(v.model, v.tune); this.G.hud?.toast?.(`${this.at?.name || 'Garage'} · Class ${rt.cls} · ${rt.hp} HP · ${rt.vmaxMph} mph`, 3); }
    this.close(true);
  }

  _setCamPreset(i) {
    const presets = this._camPresets();
    this.camPresetIdx = i;
    const p = presets[i];
    this.orbitYaw = p.yaw; this.orbitPitch = p.pitch; this.orbitDist = p.dist; this.autoOrbit = p.auto;
  }

  _renderPanel() {
    const p = this._panel;
    if (!this.draft || !this.activeVehicle) return;
    if (!this.menuStack?.length) this.menuStack = [{ key: 'root', hi: 0 }];
    const M = this._menuNow = this._menu(this.menuStack[this.menuStack.length - 1].key);
    if (!p) return;
    const acc = '#' + ((this.at?.accent ?? 0x00e5ff) >>> 0).toString(16).padStart(6, '0');
    this._root.style.setProperty('--acc', acc);
    const me = this.G.brothers?.me, bal = me ? Math.floor(cash(me)) : 0;
    const crumbs = this.menuStack.length;
    const it = M.items[this.hi];

    // ---- left: banner, breadcrumb, list / grid, description, back / buy
    let html = `<div class="ms-banner"><b>${(this.at?.name || 'Customs').replace(/&/g, '&amp;')}</b><small>${this.at?.area || this.at?.district || 'Green County'}${this.at?.street ? ' · ' + this.at.street : ''}</small></div>`;
    html += `<div class="ms-crumb"><span>${M.title}</span><span>${M.items.filter(x => !x.input).length ? (this.hi + 1 - (M.items[0]?.input ? 1 : 0)) + ' / ' + M.items.filter(x => !x.input).length : ''}</span></div>`;
    html += `<div class="ms-list">`;
    const priceTag = x => x.fit ? '<span class="ms-tick">✔</span>' : x.price != null && x.preview ? `<span class="ms-price${x.price > bal ? ' no' : ''}">${x.price ? '£' + x.price.toLocaleString() : 'FREE'}</span>` : '';
    if (M.grid) {
      let group = null, open = false;
      M.items.forEach((x, i) => {
        if (x.group !== group) { if (open) html += '</div>'; group = x.group; if (group) html += `<div class="ms-head">${group}</div>`; html += '<div class="ms-grid">'; open = true; }
        html += `<div class="ms-cell${i === this.hi ? ' on' : ''}${x.fit ? ' fit' : ''}" data-i="${i}" title="${x.label}" style="background:${x.swatch}"></div>`;
      });
      if (open) html += '</div>';
    } else {
      M.items.forEach((x, i) => {
        if (x.input) {
          const st = PLATE_STYLES[this.draft.plateStyle || 0] || PLATE_STYLES[0];
          html += `<div class="ms-input"><span class="ms-plate" style="background:${st.rearBg};color:${st.fg}">${formatPlateText(this.draft.plateText) || 'GC 24 PRO'}</span><input maxlength="8" placeholder="GC 24 PRO" value="${(this.draft.plateText || '').replace(/"/g, '')}"></div>`;
          return;
        }
        html += `<button class="ms-row${i === this.hi ? ' on' : ''}" data-i="${i}">${x.swatch ? `<i class="ms-sw" style="background:${x.swatch}"></i>` : ''}${x.icon ? `<span>${x.icon}</span>` : ''}<span class="ms-name">${x.label}</span>${x.sub ? `<span class="ms-price" style="color:inherit;opacity:.7">${x.sub}</span>` : ''}${x.fitMark ? '<span class="ms-tick">✔</span>' : ''}${priceTag(x)}${x.enter ? '<span class="ms-arrow">›</span>' : ''}</button>`;
      });
    }
    html += `</div>`;
    const desc = it ? (it.desc || (it.preview ? `<b>${it.label}</b>${it.fit ? ' · fitted' : ''}` : '')) : '';
    html += `<div class="ms-desc">${desc}</div>`;
    const canBuy = it && !it.enter && (it.preview || it.action) && !it.fit;
    const goLabel = !it ? 'Select' : it.enter ? 'Open' : it.fit ? 'Fitted' : it.action === 'repair' ? 'Repair £150' : `Buy ${it.price ? '£' + it.price.toLocaleString() : ''}`.trim();
    if (this.G.padActive) html += `<div class="ms-desc" style="min-height:0;padding:5px 12px;font-size:11px;color:#9aa7b8">✕ Select · ○ Back · △ Camera · ▢ Spin · R-stick Orbit · L2/R2 Zoom · Options Exit</div>`;
    html += `<div class="ms-foot"><button class="ms-btn" data-a="back">${crumbs > 1 ? '‹ Back' : 'Exit'}</button><button class="ms-btn go" data-a="go" ${it && (it.enter || canBuy) ? '' : 'disabled'}>${goLabel}</button></div>`;
    p.innerHTML = html;
    p.querySelectorAll('[data-i]').forEach(el => { el.onclick = () => this._activate(+el.dataset.i); });
    p.querySelector('[data-a="back"]').onclick = () => this._back();
    p.querySelector('[data-a="go"]').onclick = () => { if (this._menuNow.items[this.hi]?.enter) this._openMenu(this._menuNow.items[this.hi].enter); else this._activate(this.hi); };
    const inp = p.querySelector('.ms-input input');
    if (inp) {
      inp.oninput = () => { this.draft.plateText = formatPlateText(inp.value); const pl = p.querySelector('.ms-plate'); if (pl) pl.textContent = this.draft.plateText || 'GC 24 PRO'; this._applyDraftLive(); };
      inp.onchange = () => { const f = this._fitted(); if ((this.draft.plateText || '') !== (f.c.plateText || '')) this._buy(250, null, 'Plate registered'); };
    }
    const cur = p.querySelector('.ms-row.on, .ms-cell.on'); cur?.scrollIntoView?.({ block: 'nearest' });
    const g = p.querySelector('.ms-grid'); if (g) { const w = g.clientWidth || 300; this._gridCols = Math.max(1, Math.floor((w + 6) / 48)); }

    // ---- stats: fitted (white) vs preview (green gain / red loss)
    const v = this.activeVehicle, f = this._fitted();
    const R0 = carRatings(v.model, sanitizeTune(f.t)), R1 = carRatings(v.model, sanitizeTune(this.draftTune));
    const bar = (label, a, b) => {
      const lo = Math.min(a, b), hi = Math.max(a, b);
      return `<div class="st-row"><span>${label}</span><div class="st-bar"><i style="width:${lo}%;background:#f2f5fa"></i>${b !== a ? `<i style="left:${lo}%;width:${hi - lo}%;background:${b > a ? '#3ee08a' : '#ff4d5e'}"></i>` : ''}</div></div>`;
    };
    const arm = (this.draftTune.armour | 0) * 15;
    this._stats.innerHTML = `<div class="st-top"><b>${(v.def?.name || v.model || 'Car')}</b><span class="st-cls">CLASS ${R1.cls}</span></div>`
      + bar('Top Speed', R0.speed, R1.speed) + bar('Acceleration', R0.accel, R1.accel) + bar('Braking', R0.braking, R1.braking) + bar('Traction', R0.handling, R1.handling)
      + `<div class="st-sub">${R1.hp} HP · ${R1.vmaxMph} mph${arm ? ` · Armour −${arm}% damage` : ''}</div>`;

    // ---- top bar: cash, camera, zoom, spin, exit
    const camNames = this._camPresets().map(c => c.name);
    this._topBar.innerHTML = `<span class="tp cash">£${bal.toLocaleString()}</span>`
      + `<button class="tp" data-t="cam">🎥 ${camNames[this.camPresetIdx || 0]}</button>`
      + `<button class="tp" data-t="out" aria-label="Zoom out">− Zoom</button><button class="tp" data-t="in" aria-label="Zoom in">+</button>`
      + `<button class="tp${this._menuHidden ? ' on' : ''}" data-t="hide">${this._menuHidden ? '☰ Show menu' : '👁 View car'}</button>`
      + `<button class="tp${this.autoOrbit ? ' on' : ''}" data-t="spin">${this.autoOrbit ? '⟳ Spin: On' : '⟳ Spin: Off'}</button>`
      + `<button class="tp" data-t="x">✕</button>`;
    const T = this._topBar;
    T.querySelector('[data-t="cam"]').onclick = () => this._cycleCamPreset();
    T.querySelector('[data-t="out"]').onclick = () => this._nudgeZoom(1.1);
    T.querySelector('[data-t="in"]').onclick = () => this._nudgeZoom(-1.1);
    T.querySelector('[data-t="hide"]').onclick = () => this.toggleMenu();
    T.querySelector('[data-t="spin"]').onclick = () => { this.autoOrbit = !this.autoOrbit; this._renderPanel(); };
    T.querySelector('[data-t="x"]').onclick = () => this.exitShop();
  }
}
