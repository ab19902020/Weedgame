// Enterable Car Customisation Garages & Tuning Showrooms (v0.76):
// 11 drive-in workshop & showroom buildings across Green County Island with real interiors
// (chequered showroom floor, 2-post lift pillars, tool chests, tyre racks, workbenches, LED light bars).
// Supports 32 paints, 6 finishes (Solid, Metallic, Pearlescent + 12 sheens, Matte, Satin, Chrome),
// two-tone & smooth colour gradients, 6 custom rim styles + 8 rim colours, 4 window tints,
// 10 underglow neon colours (incl. Rainbow Pulse), and 5-stage Engine / Exhaust / Brakes / Suspension
// tuning with live Speed / Accel / Handling / Braking / Class ratings.
import * as THREE from 'three/webgpu';
import { F_DRIVE } from './network.js';
import { cash, spend } from './food.js';
import { carRatings } from './carPhysics.js';
import {
  CUSTOM_PAINTS, PAINT_FINISHES, PEARL_COLOURS, TWO_TONE_MODES,
  RIM_STYLES, WHEEL_PAINTS, WINDOW_TINTS, NEON_COLOURS, TUNE_UPGRADES,
  PLATE_STYLES, SPOILER_STYLES, STANCE_MODES, STRIPE_MODES, HEADLIGHT_TINTS,
  formatPlateText, defaultCustom, defaultTune, sanitizeTune,
} from './carCustom.js';
import { GARAGE_PLOTS } from './garageSites.js';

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
    g.font = 'bold 30px system-ui, -apple-system, sans-serif';
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.fillText((site.name || 'CUSTOMS').toUpperCase(), 256, 36);
    g.fillStyle = hex;
    g.font = 'bold 16px system-ui, -apple-system, sans-serif';
    g.fillText('SPRAY BOOTH  ·  PERFORMANCE  ·  TUNING', 256, 70);
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    const mat = new THREE.MeshBasicNodeMaterial({ map: tex });
    this._signMats.set(site.id, mat);
    return mat;
  }

  // ---------------------------------------------------------------- Enterable 3D Garage Showroom
  refreshNear(pos) {
    const G = this.G;
    const groundY = (x, z, fallback) => {
      const h = G.tiles?.heightAt?.(x, z);
      return Number.isFinite(h) ? h : fallback;
    };
    for (const s of this.sites) {
      const d = Math.hypot(s.x - pos.x, s.z - pos.z);
      if (d < 260 && !this.near.has(s.id)) {
        const y = groundY(s.x, s.z, s.y);
        s.y = y;
        const grp = this._buildBayMesh(s);
        grp.position.set(s.x, y, s.z);
        grp.rotation.y = -s.ang;
        this.group.add(grp);
        this.near.set(s.id, grp);
      } else if (d > 310 && this.near.has(s.id)) {
        const grp = this.near.get(s.id);
        this.group.remove(grp);
        this.near.delete(s.id);
      }
    }
  }

  _buildBayMesh(s) {
    const g = new THREE.Group();
    const accentMat = new THREE.MeshBasicNodeMaterial({ color: s.accent });
    const glowPadMat = new THREE.MeshBasicNodeMaterial({ color: s.accent, transparent: true, opacity: 0.58 });
    const add = (w, h, d, x, y, z, mat) => {
      const m = new THREE.Mesh(this.boxGeo, mat);
      m.scale.set(w, h, d);
      m.position.set(x, y, z);
      g.add(m);
      return m;
    };
    const addCyl = (dia, h, x, y, z, mat, rx = 0, rz = 0) => {
      const m = new THREE.Mesh(this.cylGeo, mat);
      m.scale.set(dia, h, dia);
      m.position.set(x, y, z);
      if (rx) m.rotation.x = rx;
      if (rz) m.rotation.z = rz;
      g.add(m);
      return m;
    };

    // Spacious enterable showroom hall: 14.4 m wide (x: -7.2..+7.2), 13.4 m deep (z: -6.0..+7.4), 5.2 m tall
    // Generous clearance so the zoomed-out full-car orbit camera never clips into interior walls!
    add(14.6, 0.14, 13.6, 0, 0.03, 0.7, this.mats.floorA);
    // Exterior forecourt drive-in apron, running out to the kerb of the road the plot fronts (a surveyed plot sits
    // further back than the old roadside snap, so the forecourt stretches to meet the carriageway)
    // (plot: carriageway edge is 12.6 m in front of the workshop centre: 1.6 m pavement + 4.6 m forecourt + 6.4 m)
    const apronFront = s.plot ? 12.3 : 10.2;
    add(15.2, 0.10, apronFront - 6.0, 0, 0.02, -(apronFront + 6.0) / 2, this.mats.apron);
    add(0.18, 0.02, 3.6, -4.3, 0.08, -8.0, this.mats.hazard);
    add(0.18, 0.02, 3.6,  4.3, 0.08, -8.0, this.mats.hazard);
    for (let ix = -3; ix <= 3; ix++) {
      for (let iz = -2; iz <= 3; iz++) {
        if ((ix + iz) & 1) add(1.9, 0.03, 1.9, ix * 1.95, 0.11, iz * 1.95 + 0.4, this.mats.floorB);
      }
    }
    // Glowing drive-in showroom guide border around the turntable bay
    add(7.6, 0.03, 0.14, 0, 0.13, -3.4, glowPadMat);
    add(7.6, 0.03, 0.14, 0, 0.13,  3.8, glowPadMat);
    add(0.14, 0.03, 7.3, -3.8, 0.13, 0.2, glowPadMat);
    add(0.14, 0.03, 7.3,  3.8, 0.13, 0.2, glowPadMat);

    // Side & rear walls (clean light interior skin + dark exterior cladding + interior accent stripe)
    add(0.35, 5.2, 13.4, -7.25, 2.6, 0.7, this.mats.wallOut);
    add(0.35, 5.2, 13.4,  7.25, 2.6, 0.7, this.mats.wallOut);
    add(14.6, 5.2, 0.35,  0,    2.6, 7.4, this.mats.wallOut);
    // Exterior architectural ribbed pilasters & lower wainscot trim
    for (const pz of [-4.2, 0.6, 5.4]) {
      add(0.22, 5.2, 0.45, -7.48, 2.6, pz, this.mats.trim);
      add(0.22, 5.2, 0.45,  7.48, 2.6, pz, this.mats.trim);
    }
    // Light interior wall panels so car paints & metallics reflect cleanly inside
    add(0.08, 4.5, 12.8, -7.02, 2.3, 0.7, this.mats.wallIn);
    add(0.08, 4.5, 12.8,  7.02, 2.3, 0.7, this.mats.wallIn);
    add(14.0, 4.5, 0.08,  0,    2.3, 7.18, this.mats.wallIn);
    // Neon racing stripe around interior walls
    add(0.10, 0.20, 12.8, -6.96, 1.45, 0.7, accentMat);
    add(0.10, 0.20, 12.8,  6.96, 1.45, 0.7, accentMat);
    add(14.0, 0.20, 0.10,  0,    1.45, 7.12, accentMat);

    // Front portal piers + animated full-height roller shutter door (opens smoothly as you drive up!)
    add(3.0, 5.2, 0.45, -5.8, 2.6, -5.95, this.mats.wallOut);
    add(3.0, 5.2, 0.45,  5.8, 2.6, -5.95, this.mats.wallOut);
    add(0.26, 4.4, 0.56, -4.35, 2.2, -5.98, this.mats.hazard); // doorway safety bumper left
    add(0.26, 4.4, 0.56,  4.35, 2.2, -5.98, this.mats.hazard); // doorway safety bumper right
    add(8.8, 0.56, 0.50, 0,   4.95, -5.95, this.mats.trim); // shutter housing lintel
    const shutter = add(8.6, 4.15, 0.16, 0, 2.25, -5.92, this.mats.shutter);
    g.userData.shutter = shutter;
    g.userData.openAmt = 0;

    // Exterior cantilevered entrance canopy with recessed LED downlights
    add(14.9, 0.28, 2.5, 0, 5.05, -7.25, this.mats.trim);
    add(14.95, 0.10, 0.12, 0, 4.96, -8.50, accentMat);
    for (const lx of [-5.2, -1.8, 1.8, 5.2]) {
      add(0.85, 0.06, 0.42, lx, 4.89, -7.35, this.mats.led);
    }

    // Roof + exterior fascia + neon roof trim + illuminated canvas "CUSTOMS · SPRAY & TUNE" sign lightbox
    add(15.0, 0.45, 14.0, 0, 5.35, 0.7, this.mats.roof);
    add(15.1, 0.24, 14.1, 0, 5.66, 0.7, this.mats.trim);
    add(15.15, 0.14, 0.14, 0, 5.48, -6.32, accentMat);
    add(0.14, 0.14, 14.0, -7.52, 5.48, 0.7, accentMat);
    add(0.14, 0.14, 14.0,  7.52, 5.48, 0.7, accentMat);
    add(9.4, 1.48, 0.30, 0, 6.42, -6.22, this.mats.trim);
    const signBoard = new THREE.Mesh(this.boxGeo, this._signMat(s));
    signBoard.scale.set(9.0, 1.24, 0.06);
    signBoard.position.set(0, 6.42, -6.39);
    g.add(signBoard);
    // Glowing neon side pillars on exterior entrance
    add(0.14, 3.6, 0.14, -7.25, 2.6, -6.24, accentMat);
    add(0.14, 3.6, 0.14,  7.25, 2.6, -6.24, accentMat);

    // Exterior Forecourt Props (flanking entrance outside the drive-in lane)
    // Safety bollards
    for (const bx of [-4.65, 4.65]) {
      addCyl(0.22, 0.95, bx, 0.52, -6.75, this.mats.hazard);
      addCyl(0.24, 0.14, bx, 0.98, -6.75, this.mats.trim);
    }
    // Oil drums outside left pier
    addCyl(0.62, 0.92, -6.1, 0.50, -6.75, this.mats.toolRed);
    addCyl(0.62, 0.92, -6.8, 0.50, -6.65, this.mats.blue);
    // Exterior racing slick tyre stack outside right pier
    for (let k = 0; k < 3; k++) {
      addCyl(0.74, 0.28, 6.25, 0.20 + k * 0.29, -6.72, this.mats.tyre);
    }

    // Real Workshop Interior Props (tucked neatly along the perimeter so the car bay stays wide open):
    // 1) 2-post hydraulic car lift columns flanking the bay with hazard base plates & folded lift arms
    add(0.38, 4.2, 0.44, -4.55, 2.15, 0.4, this.mats.lift);
    add(0.38, 4.2, 0.44,  4.55, 2.15, 0.4, this.mats.lift);
    add(0.78, 0.10, 0.78, -4.55, 0.15, 0.4, this.mats.hazard);
    add(0.78, 0.10, 0.78,  4.55, 0.15, 0.4, this.mats.hazard);
    add(0.52, 0.65, 0.52, -4.55, 0.75, 0.4, this.mats.trim); // left carriage
    add(0.52, 0.65, 0.52,  4.55, 0.75, 0.4, this.mats.trim); // right carriage
    add(9.4,  0.22, 0.28, 0,    4.22, 0.4, this.mats.lift);
    // 2) Red rolling mechanic tool chests, air compressor & diagnostic computer trolley along left wall
    add(0.76, 1.15, 1.65, -6.48, 0.68, -2.1, this.mats.toolRed);
    add(0.78, 0.08, 1.68, -6.48, 1.28, -2.1, this.mats.chrome); // stainless worktop
    add(0.76, 1.45, 1.35, -6.48, 0.82,  2.0, this.mats.toolRed);
    add(0.78, 0.08, 1.38, -6.48, 1.56,  2.0, this.mats.chrome);
    // Cylindrical blue air compressor tank
    addCyl(0.54, 1.25, -6.42, 0.65, 4.2, this.mats.blue, Math.PI / 2, 0);
    add(0.32, 0.34, 0.42, -6.42, 1.05, 4.2, this.mats.trim); // motor head
    // Diagnostic ECU tuning trolley with glowing cyan screen
    add(0.55, 1.05, 0.65, -6.35, 0.62, -4.2, this.mats.trim);
    add(0.08, 0.46, 0.62, -6.20, 1.36, -4.2, this.mats.trim);
    add(0.04, 0.38, 0.54, -6.15, 1.36, -4.2, this.mats.screen);
    // 3) Rear workbench with steel pegboard, overhead spray cabinet & colourful metallic paint mixing tins
    add(5.4, 0.92, 0.88, 0, 0.56, 6.55, this.mats.bench);
    add(5.44, 0.07, 0.90, 0, 1.04, 6.55, this.mats.chrome);
    add(5.0, 1.15, 0.08, 0, 1.85, 7.02, this.mats.steel);
    add(3.8, 0.52, 0.42, 0, 2.85, 6.85, this.mats.toolRed); // upper spray-gun locker
    for (let p = 0; p < 6; p++) {
      addCyl(0.22, 0.30, -1.5 + p * 0.6, 1.22, 6.45, p % 3 === 0 ? this.mats.toolRed : p % 3 === 1 ? this.mats.blue : this.mats.hazard);
    }
    // 4) Stacked spare tyres, parts shelving & wall-mounted alloy rim showcase along the right wall
    for (let k = 0; k < 3; k++) {
      addCyl(0.72, 0.30, 6.35, 0.26 + k * 0.32, -2.0, this.mats.tyre);
      addCyl(0.72, 0.30, 6.35, 0.26 + k * 0.32, -0.9, this.mats.tyre);
    }
    // Wall-mounted chrome alloy wheel display board
    add(0.10, 1.25, 3.8, 6.92, 2.55, -1.4, this.mats.trim);
    add(0.14, 0.08, 3.6, 6.88, 3.22, -1.4, this.mats.led);
    for (let r = 0; r < 4; r++) {
      const rz = -2.75 + r * 0.90;
      addCyl(0.58, 0.20, 6.82, 2.55, rz, this.mats.tyre, 0, Math.PI / 2);
      addCyl(0.42, 0.24, 6.80, 2.55, rz, this.mats.chrome, 0, Math.PI / 2);
    }
    add(0.72, 2.25, 2.6, 6.45, 1.22, 2.8, this.mats.steel); // parts shelving rack
    // 5) Overhead bright white showroom LED strip lights + galvanized extraction ducting
    for (const lx of [-4.2, -2.1, 0.0, 2.1, 4.2]) {
      add(0.24, 0.09, 10.2, lx, 5.04, 0.7, this.mats.led);
    }
    add(0.55, 0.42, 12.2, -6.55, 4.82, 0.7, this.mats.steel); // left spray extraction duct
    add(0.55, 0.42, 12.2,  6.55, 4.82, 0.7, this.mats.steel); // right spray extraction duct

    return g;
  }

  // ---------------------------------------------------------------- Per-frame update
  update(dt) {
    const G = this.G, B = G.brothers;
    if (!B?.me) return;
    const me = B.me, v = B.vehicleOf(me);
    if ((this._nearT = (this._nearT || 0) - dt) <= 0) {
      this._nearT = 0.65;
      this.refreshNear(me);
    }

    // Smoothly roll open nearby garage doors as the player approaches (< 22 m) so you drive straight in
    const px = v ? v.x : me.x, pz = v ? v.z : me.z;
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
    const r = this.orbitDist;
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
    v.x = s.x; v.z = s.z;
    if (Number.isFinite(s.y)) v.y = s.y + 0.12;
    v.heading = s.ang + Math.PI * 0.5;
    if (v.ph) { v.ph.v = 0; v.ph.vx = 0; v.ph.vz = 0; v.ph.w = 0; }

    this.draft = v.custom ? { ...defaultCustom(v.paint ?? 0xe8e8e8), ...v.custom } : defaultCustom(v.paint ?? 0xe8e8e8);
    this.draft.paint = v.paint ?? this.draft.paint;
    this.draftTune = (v.tune && typeof v.tune === 'object') ? { ...defaultTune(), ...v.tune } : defaultTune();
    this.tab = 'paint';
    this.camPresetIdx = 0;
    this.autoOrbit = true;
    this.orbitYaw = 0.68;
    this.orbitPitch = 0.23;
    this.orbitDist = Math.max(5.8, Math.min(7.2, (v.def?.L || 4.5) * 1.40));
    v.camInside = false;
    v.sp = 0;
    if (this._promptBtn) this._promptBtn.style.display = 'none';
    this._applyDraftLive();
    this._renderPanel();
    if (this._root) this._root.style.display = 'block';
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
    v.hp = 100; v.smoke = 0; v.burning = false; v.burnt = false;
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
  }

  _cycleCamPreset() {
    const presets = [
      { name: '3/4 Orbit', yaw: 0.68, pitch: 0.23, dist: 6.2, auto: true },
      { name: 'Side',      yaw: Math.PI * 0.5, pitch: 0.14, dist: 6.0, auto: false },
      { name: 'Front',     yaw: 0.08, pitch: 0.15, dist: 5.6, auto: false },
      { name: 'Rear Plate',yaw: Math.PI - 0.10, pitch: 0.16, dist: 4.9, auto: false },
      { name: 'Wheels',    yaw: 1.18, pitch: 0.09, dist: 4.8, auto: false },
    ];
    this.camPresetIdx = ((this.camPresetIdx || 0) + 1) % presets.length;
    const p = presets[this.camPresetIdx];
    this.orbitYaw = p.yaw;
    this.orbitPitch = p.pitch;
    this.orbitDist = p.dist;
    this.autoOrbit = p.auto;
    this._renderPanel();
  }

  _nudgeZoom(delta) {
    this.orbitDist = Math.max(4.2, Math.min(7.8, (this.orbitDist || 6.2) + delta));
  }

  // ---------------------------------------------------------------- Unobstructed Bottom-Dock Showroom UI
  _buildUI() {
    if (typeof document === 'undefined' || !document.body) return;
    const btn = document.createElement('button');
    btn.id = 'gc-garage-prompt';
    btn.style.cssText = 'position:fixed;left:50%;bottom:24%;transform:translateX(-50%);z-index:45;display:none;padding:11px 22px;border-radius:999px;border:2px solid #00e5ff;background:rgba(12,18,28,.9);color:#fff;font:700 15px/1.2 system-ui,sans-serif;box-shadow:0 6px 24px rgba(0,229,255,.35);cursor:pointer;backdrop-filter:blur(8px);';
    btn.onclick = () => this.enter();
    document.body.appendChild(btn);
    this._promptBtn = btn;

    const root = document.createElement('div');
    root.id = 'gc-garage-ui';
    root.style.cssText = 'position:fixed;inset:0;z-index:85;display:none;pointer-events:none;font-family:system-ui,-apple-system,sans-serif;color:#f3f6fb;';

    // Full-screen transparent orbit drag surface behind the floating pills & bottom dock
    const drag = document.createElement('div');
    drag.style.cssText = 'position:absolute;inset:0;pointer-events:auto;touch-action:none;cursor:grab;';
    let dragging = false, lx = 0, ly = 0;
    drag.addEventListener('pointerdown', e => {
      dragging = true; this.autoOrbit = false; lx = e.clientX; ly = e.clientY;
      drag.setPointerCapture?.(e.pointerId);
    });
    drag.addEventListener('pointermove', e => {
      if (!dragging) return;
      this.orbitYaw -= (e.clientX - lx) * 0.008;
      this.orbitPitch = Math.max(0.05, Math.min(0.58, this.orbitPitch + (e.clientY - ly) * 0.006));
      lx = e.clientX; ly = e.clientY;
    });
    drag.addEventListener('pointerup', () => { dragging = false; });
    drag.addEventListener('pointercancel', () => { dragging = false; });

    // Top-left compact live car ratings pill
    const topLeft = document.createElement('div');
    topLeft.style.cssText = 'position:absolute;top:12px;left:12px;width:min(230px,42vw);pointer-events:auto;background:rgba(10,14,22,.76);backdrop-filter:blur(12px);border:1px solid rgba(255,255,255,.15);border-radius:12px;padding:8px 10px;box-shadow:0 8px 24px rgba(0,0,0,.42);';

    // Top-right compact actions bar
    const topRight = document.createElement('div');
    topRight.style.cssText = 'position:absolute;top:12px;right:12px;pointer-events:auto;display:flex;align-items:center;gap:6px;flex-wrap:wrap;justify-content:flex-end;';

    // Bottom slim glass dock (leaves >75% of screen completely open for the car!)
    const dock = document.createElement('div');
    dock.id = 'gc-garage-dock';
    dock.style.cssText = 'position:absolute;left:12px;right:12px;bottom:10px;max-height:178px;pointer-events:auto;background:linear-gradient(180deg,rgba(14,19,30,.86),rgba(8,12,20,.92));backdrop-filter:blur(16px);border:1px solid rgba(255,255,255,.18);border-radius:16px;display:flex;flex-direction:column;box-shadow:0 14px 36px rgba(0,0,0,.6);overflow:hidden;';

    root.append(drag, topLeft, topRight, dock);
    document.body.appendChild(root);
    this._root = root;
    this._topLeft = topLeft;
    this._topRight = topRight;
    this._panel = dock;

    addEventListener('keydown', e => {
      if (e.target && (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA')) return;
      if (e.key === 'e' || e.key === 'E') { if (!this.open && this.at) this.enter(); }
      else if (e.key === 'Escape' && this.open) this.close(false);
    });
  }

  _updatePrompt() {
    if (!this._promptBtn) return;
    if (this.at && !this.open) {
      this._promptBtn.textContent = `🔧 Enter Garage · ${this.at.name}`;
      this._promptBtn.style.display = 'block';
    } else {
      this._promptBtn.style.display = 'none';
    }
  }

  _renderPanel() {
    const p = this._panel, tl = this._topLeft, tr = this._topRight;
    if (!p || !tl || !tr || !this.draft || !this.activeVehicle) return;
    const d = this.draft, dtune = this.draftTune;
    const cost = this.calcCost();
    const bal = this.G.brothers?.me ? Math.floor(cash(this.G.brothers.me)) : 0;
    const baseR = carRatings(this.activeVehicle.model, this.origTune);
    const curR = carRatings(this.activeVehicle.model, sanitizeTune(dtune));
    const camNames = ['3/4', 'Side', 'Front', 'Plate', 'Wheels'];

    // --- Top-Left Compact Live Car Rating Pill ---
    const statRow = (label, val, base) => {
      const diff = val - base;
      const delta = diff > 0 ? `<span style="color:#38f09c;margin-left:3px">+${diff}</span>` : '';
      return `<div style="display:flex;align-items:center;gap:5px;margin:2px 0"><span style="width:32px;font-size:9px;color:#9cb3cc;font-weight:800">${label}</span><div style="flex:1;height:4px;border-radius:2px;background:rgba(255,255,255,.14);overflow:hidden"><div style="width:${val}%;height:100%;background:linear-gradient(90deg,#00c8ff,#22e88a)"></div></div><span style="width:36px;text-align:right;font-size:9.5px;font-weight:800">${val}${delta}</span></div>`;
    };
    tl.innerHTML = `<div style="display:flex;justify-content:space-between;align-items:baseline;margin-bottom:3px"><span style="font-size:12px;font-weight:800;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${this.at?.name || 'Custom Garage'}</span><span style="font-size:10px;font-weight:900;color:#00e5ff;margin-left:6px">CLASS ${curR.cls}</span></div>`
      + `<div style="font-size:10px;color:#b8cde2;margin-bottom:4px">${curR.hp} HP · ${curR.vmaxMph} mph · Drag to spin</div>`
      + statRow('SPD', curR.speed, baseR.speed)
      + statRow('ACC', curR.accel, baseR.accel)
      + statRow('HND', curR.handling, baseR.handling)
      + statRow('BRK', curR.braking, baseR.braking);

    // --- Top-Right Compact Action Bar (with Zoom -/+ & Camera Presets) ---
    tr.innerHTML = '';
    const cashPill = document.createElement('div');
    cashPill.style.cssText = 'padding:7px 11px;border-radius:9px;background:rgba(10,14,22,.78);backdrop-filter:blur(10px);border:1px solid rgba(255,255,255,.16);font-size:12px;font-weight:800;color:#5df4c2;';
    cashPill.textContent = `£${bal.toLocaleString()}`;

    const zoomOut = document.createElement('button');
    zoomOut.textContent = '🔍−';
    zoomOut.title = 'Zoom out';
    zoomOut.style.cssText = 'padding:7px 9px;border-radius:9px;border:1px solid rgba(255,255,255,.2);background:rgba(10,14,22,.78);color:#fff;font-size:12px;font-weight:700;cursor:pointer;';
    zoomOut.onclick = () => this._nudgeZoom(0.65);

    const zoomIn = document.createElement('button');
    zoomIn.textContent = '🔍+';
    zoomIn.title = 'Zoom in';
    zoomIn.style.cssText = 'padding:7px 9px;border-radius:9px;border:1px solid rgba(255,255,255,.2);background:rgba(10,14,22,.78);color:#fff;font-size:12px;font-weight:700;cursor:pointer;';
    zoomIn.onclick = () => this._nudgeZoom(-0.65);

    const spinBtn = document.createElement('button');
    spinBtn.textContent = this.autoOrbit ? '⟳ Spin: On' : '⟳ Spin: Off';
    spinBtn.style.cssText = `padding:7px 10px;border-radius:9px;border:1px solid ${this.autoOrbit ? '#00e5ff' : 'rgba(255,255,255,.2)'};background:${this.autoOrbit ? 'rgba(0,229,255,.22)' : 'rgba(10,14,22,.78)'};color:#fff;font-size:11.5px;font-weight:700;cursor:pointer;`;
    spinBtn.onclick = () => { this.autoOrbit = !this.autoOrbit; this._renderPanel(); };

    const camBtn = document.createElement('button');
    camBtn.textContent = `🎥 ${camNames[this.camPresetIdx || 0]}`;
    camBtn.style.cssText = 'padding:7px 10px;border-radius:9px;border:1px solid rgba(255,255,255,.2);background:rgba(10,14,22,.78);color:#fff;font-size:12px;font-weight:700;cursor:pointer;backdrop-filter:blur(10px);';
    camBtn.onclick = () => this._cycleCamPreset();

    const resetBtn = document.createElement('button');
    resetBtn.textContent = 'Reset';
    resetBtn.style.cssText = 'padding:7px 10px;border-radius:9px;border:1px solid rgba(255,255,255,.2);background:rgba(10,14,22,.78);color:#d4e0ef;font-weight:700;font-size:12px;cursor:pointer;backdrop-filter:blur(10px);';
    resetBtn.onclick = () => this.resetStock();

    const applyBtn = document.createElement('button');
    applyBtn.textContent = cost > 0 ? `Apply (£${Math.min(cost, bal).toLocaleString()})` : 'Apply & Exit';
    applyBtn.style.cssText = 'padding:7px 13px;border-radius:9px;border:0;background:linear-gradient(135deg,#00c8ff,#00e5a0);color:#06131c;font-weight:800;font-size:12.5px;cursor:pointer;box-shadow:0 4px 16px rgba(0,229,160,.35);';
    applyBtn.onclick = () => this.applyAndClose();

    const closeX = document.createElement('button');
    closeX.textContent = '✕';
    closeX.style.cssText = 'width:31px;height:31px;border-radius:9px;border:1px solid rgba(255,255,255,.18);background:rgba(10,14,22,.82);color:#fff;font-size:13px;font-weight:800;cursor:pointer;';
    closeX.onclick = () => this.close(false);

    tr.append(cashPill, zoomOut, zoomIn, spinBtn, camBtn, resetBtn, applyBtn, closeX);

    // --- Bottom Slim Glass Dock (AAA Motorsport Mod Shop Style) ---
    p.innerHTML = '';
    const tabs = document.createElement('div');
    tabs.style.cssText = 'display:flex;gap:6px;padding:7px 10px 6px;border-bottom:1px solid rgba(255,255,255,.10);overflow-x:auto;scrollbar-width:none;';
    for (const [id, label] of [
      ['paint', '🎨 Paint'], ['finish', '✨ Finish'], ['twotone', '🌗 2-Tone / Grad'],
      ['aero', '🏎️ Body & Aero'], ['wheels', '🛞 Wheels & Tint'], ['plate', '🪪 Plate'],
      ['neon', '💡 Neon'], ['tune', '⚡ Performance'],
    ]) {
      const tb = document.createElement('button');
      tb.textContent = label;
      const on = this.tab === id;
      tb.style.cssText = `flex:0 0 auto;padding:6px 12px;border-radius:999px;border:1.5px solid ${on ? '#00e5ff' : 'rgba(255,255,255,.14)'};background:${on ? 'linear-gradient(135deg,rgba(0,200,255,.32),rgba(0,229,160,.22))' : 'rgba(255,255,255,.06)'};color:${on ? '#fff' : '#b7c6db'};font-size:11.5px;font-weight:800;cursor:pointer;white-space:nowrap;`;
      tb.onclick = () => {
        this.tab = id;
        if (id === 'plate') { this.orbitYaw = Math.PI - 0.12; this.orbitPitch = 0.16; this.orbitDist = 4.9; this.autoOrbit = false; this.camPresetIdx = 3; }
        this._renderPanel();
      };
      tabs.appendChild(tb);
    }
    p.appendChild(tabs);

    // Single-row horizontal scrollable tray (compact so the whole car stays 100% visible above!)
    const tray = document.createElement('div');
    tray.style.cssText = 'padding:8px 10px 10px;display:flex;align-items:stretch;gap:8px;overflow-x:auto;scrollbar-width:thin;min-height:92px;';

    const addSwatch = (it, sel, onPick) => {
      const b = document.createElement('button');
      b.title = it.name;
      b.style.cssText = `flex:0 0 auto;width:68px;min-height:58px;border-radius:11px;border:2px solid ${sel ? '#00e5ff' : 'rgba(255,255,255,.2)'};background:${it.rainbow ? 'linear-gradient(135deg,#ff0066,#ffcc00,#00ff88,#00aaff,#aa00ff)' : (it.hex != null ? `linear-gradient(160deg,${hexCSS(it.hex)},${hexCSS(it.hex)}cc)` : '#1a1f28')};cursor:pointer;position:relative;box-shadow:${sel ? '0 0 12px rgba(0,229,255,.55)' : 'inset 0 1px 0 rgba(255,255,255,.25)'};`;
      b.innerHTML = `<span style="position:absolute;inset:auto 3px 4px 3px;font-size:9.5px;font-weight:800;color:#fff;text-shadow:0 1px 4px #000;overflow:hidden;white-space:nowrap;text-overflow:ellipsis">${it.name.split(' ')[0]}</span>`;
      b.onclick = () => { onPick(it); this._applyDraftLive(); this._renderPanel(); };
      tray.appendChild(b);
    };

    const addPill = (label, sel, onPick, sub = '') => {
      const b = document.createElement('button');
      b.style.cssText = `flex:0 0 auto;padding:9px 13px;border-radius:11px;border:1.5px solid ${sel ? '#00e5ff' : 'rgba(255,255,255,.16)'};background:${sel ? 'linear-gradient(160deg,rgba(0,229,255,.26),rgba(0,229,160,.14))' : 'rgba(255,255,255,.06)'};color:#fff;font-size:12px;font-weight:800;cursor:pointer;white-space:nowrap;text-align:left;display:flex;flex-direction:column;justify-content:center;`;
      b.innerHTML = `<div>${label}</div>${sub ? `<div style="font-size:10px;color:${sel ? '#7ff6d4' : '#8fa6c2'};margin-top:3px;font-weight:700">${sub}</div>` : ''}`;
      b.onclick = () => { onPick(); this._applyDraftLive(); this._renderPanel(); };
      tray.appendChild(b);
    };

    const addDivider = (label) => {
      const el = document.createElement('div');
      el.style.cssText = 'flex:0 0 auto;display:flex;align-items:center;font-size:10px;font-weight:800;text-transform:uppercase;letter-spacing:.08em;color:#7fd8ff;border-left:1px solid rgba(255,255,255,.16);padding:0 4px 0 10px;margin-left:2px;white-space:nowrap;';
      el.textContent = label;
      tray.appendChild(el);
    };

    if (this.tab === 'paint') {
      for (const it of CUSTOM_PAINTS) addSwatch(it, it.hex === d.paint, x => { d.paint = x.hex; });
    } else if (this.tab === 'finish') {
      for (const it of PAINT_FINISHES) addPill(it.name, it.id === d.finish, () => { d.finish = it.id; }, it.cost ? `£${it.cost}` : 'Stock');
      if (d.finish === 2) {
        addDivider('Pearl Sheen');
        for (const it of PEARL_COLOURS) addSwatch(it, it.hex === d.pearl, x => { d.pearl = x.hex; });
      }
    } else if (this.tab === 'twotone') {
      for (const it of TWO_TONE_MODES) addPill(it.name, it.id === d.twoTone, () => { d.twoTone = it.id; }, it.cost ? `£${it.cost}` : 'Single');
      if (d.twoTone > 0) {
        addDivider('Secondary');
        for (const it of CUSTOM_PAINTS) addSwatch(it, it.hex === d.secondary, x => { d.secondary = x.hex; });
      }
    } else if (this.tab === 'aero') {
      for (const it of SPOILER_STYLES) addPill(it.name, it.id === (d.spoiler || 0), () => { d.spoiler = it.id; }, it.cost ? `£${it.cost}` : 'Stock');
      addDivider('Stance');
      for (const it of STANCE_MODES) addPill(it.name, it.id === (d.stance || 0), () => { d.stance = it.id; }, it.cost ? `£${it.cost}` : 'Stock');
      addDivider('Racing Stripes');
      for (const it of STRIPE_MODES) addPill(it.name, it.id === (d.stripe || 0), () => { d.stripe = it.id; }, it.cost ? `£${it.cost}` : 'None');
      addDivider('Headlights');
      for (const it of HEADLIGHT_TINTS) addSwatch(it, it.id === (d.headlight || 0), x => { d.headlight = x.id; });
    } else if (this.tab === 'wheels') {
      for (const it of RIM_STYLES) addPill(it.name, it.id === (d.rimStyle || 0), () => { d.rimStyle = it.id; }, it.cost ? `£${it.cost}` : 'Stock');
      addDivider('Rim Paint');
      for (const it of WHEEL_PAINTS) addSwatch(it, it.id === d.wheel, x => { d.wheel = x.id; });
      addDivider('Window Tint');
      for (const it of WINDOW_TINTS) addPill(it.name, it.id === d.tint, () => { d.tint = it.id; }, it.cost ? `£${it.cost}` : 'Stock');
    } else if (this.tab === 'plate') {
      const curSt = PLATE_STYLES[d.plateStyle || 0] || PLATE_STYLES[0];
      const inpWrap = document.createElement('div');
      inpWrap.style.cssText = 'flex:0 0 auto;display:flex;align-items:center;gap:8px;background:rgba(255,255,255,.07);border:1px solid rgba(255,255,255,.22);border-radius:11px;padding:6px 10px;';
      // Live miniature UK plate preview
      const prev = document.createElement('div');
      prev.style.cssText = `padding:5px 10px;border-radius:5px;background:${curSt.rearBg};color:${curSt.fg};font:900 13px/1 monospace;letter-spacing:1.4px;border:2px solid rgba(0,0,0,.45);min-width:86px;text-align:center;`;
      prev.textContent = formatPlateText(d.plateText) || 'GC 24 PRO';
      const inp = document.createElement('input');
      inp.type = 'text';
      inp.maxLength = 8;
      inp.placeholder = 'GC 24 PRO';
      inp.value = d.plateText || '';
      inp.style.cssText = 'width:112px;background:rgba(0,0,0,.45);border:1.5px solid #00e5ff;border-radius:7px;color:#fff;font:900 14px/1.2 monospace;letter-spacing:1.5px;text-transform:uppercase;padding:6px 8px;outline:none;';
      inp.oninput = () => {
        d.plateText = formatPlateText(inp.value);
        prev.textContent = d.plateText || 'GC 24 PRO';
        this._applyDraftLive();
      };
      inpWrap.append(prev, inp);
      tray.appendChild(inpWrap);
      addDivider('Plate Style');
      for (const st of PLATE_STYLES) addPill(st.name, st.id === (d.plateStyle || 0), () => { d.plateStyle = st.id; if (!d.plateText) d.plateText = 'GC 24 PRO'; }, st.cost ? `£${st.cost}` : 'Stock');
    } else if (this.tab === 'neon') {
      for (const it of NEON_COLOURS) addSwatch(it, it.id === d.neon, x => { d.neon = x.id; });
    } else if (this.tab === 'tune') {
      const META = {
        engine:     { icon: '⚡', tag: '+HP / +MPH' },
        exhaust:    { icon: '🔥', tag: '+SOUND / +HP' },
        brakes:     { icon: '🛑', tag: '+STOPPING' },
        suspension: { icon: '🔧', tag: '+CORNERING' },
        tyres:      { icon: '🛞', tag: '+GRIP / +BRK' },
      };
      for (const u of TUNE_UPGRADES) {
        const curLv = dtune[u.key] | 0;
        const m = META[u.key] || { icon: '⚙️', tag: '+PERF' };
        const card = document.createElement('div');
        card.style.cssText = 'flex:0 0 auto;background:linear-gradient(160deg,rgba(255,255,255,.09),rgba(255,255,255,.03));border:1.5px solid rgba(255,255,255,.16);border-radius:12px;padding:7px 10px;min-width:228px;display:flex;flex-direction:column;justify-content:space-between;gap:5px;';
        const nextCost = curLv < 5 ? `Next £${u.costs[curLv + 1].toLocaleString()}` : 'MAXED';
        const segs = Array.from({ length: 5 }, (_, k) => `<i style="flex:1;height:4px;border-radius:2px;background:${k < curLv ? 'linear-gradient(90deg,#00c8ff,#22e88a)' : 'rgba(255,255,255,.14)'}"></i>`).join('');
        card.innerHTML = `<div style="display:flex;justify-content:space-between;align-items:center;gap:6px"><span style="font-size:11.5px;font-weight:900;color:#fff">${m.icon} ${u.name}</span><span style="font-size:9px;font-weight:800;color:#38f09c;background:rgba(34,232,138,.14);padding:2px 6px;border-radius:999px">${m.tag}</span></div>`
          + `<div style="display:flex;justify-content:space-between;align-items:center;font-size:10px;color:#b8cde2"><b>${u.stages[curLv]}</b><span style="color:#ffd24c;font-weight:800">${nextCost}</span></div>`
          + `<div style="display:flex;gap:3px">${segs}</div>`;
        const row = document.createElement('div');
        row.style.cssText = 'display:grid;grid-template-columns:repeat(6,1fr);gap:3px;';
        for (let lv = 0; lv <= 5; lv++) {
          const b = document.createElement('button');
          const sel = lv === curLv;
          b.style.cssText = `padding:5px 2px;border-radius:6px;border:1.5px solid ${sel ? '#22e88a' : 'rgba(255,255,255,.14)'};background:${sel ? 'rgba(34,232,138,.28)' : 'rgba(255,255,255,.06)'};color:#fff;font-size:10px;font-weight:800;cursor:pointer;`;
          b.textContent = lv === 0 ? 'STK' : `S${lv}`;
          b.title = `${u.stages[lv]} (£${u.costs[lv]})`;
          b.onclick = () => { dtune[u.key] = lv; this._applyDraftLive(); this._renderPanel(); };
          row.appendChild(b);
        }
        card.appendChild(row);
        tray.appendChild(card);
      }
    }
    p.appendChild(tray);
  }
}
