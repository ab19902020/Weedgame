// Handcrafted coastal resort architecture: luxury seaside hotels (with colonnaded porticos,
// balconies, illuminated fascia signs, infinity pool decks & loungers) and upscale seafront
// restaurants (with panoramic windows, striped awnings, timber dining decks & umbrellas).
// Every resort registers a full multi-floor / fine-dining enterable interior with G.interiors
// and solid exterior collision footprints with G.tiles.
import * as THREE from 'three/webgpu';
import { COASTAL_SITES } from './island.js';

function signTexture(title, subtitle, bgHex, accentHex) {
  const cv = document.createElement('canvas');
  cv.width = 512; cv.height = 128;
  const c = cv.getContext('2d');
  c.fillStyle = bgHex;
  c.fillRect(0, 0, 512, 128);
  c.strokeStyle = accentHex;
  c.lineWidth = 6;
  c.strokeRect(8, 8, 496, 112);
  c.fillStyle = '#fdf8ec';
  c.font = 'bold 34px Georgia, serif';
  c.textAlign = 'center';
  c.textBaseline = 'middle';
  c.fillText(title, 256, 50, 468);
  c.fillStyle = accentHex;
  c.font = '600 18px GCSans,system-ui, sans-serif';
  c.fillText(subtitle.toUpperCase(), 256, 92, 460);
  const t = new THREE.CanvasTexture(cv);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

export class CoastalResorts {
  constructor(G) {
    this.G = G;
    this.island = G.island;
    this.group = new THREE.Group();
    this.group.name = 'coastalResorts';
    G.scene.add(this.group);
    this.resorts = [];
    this.footprints = []; // { pts: Float32Array(8), top, base }
    this._built = false;

    this.mats = {
      sandstone: new THREE.MeshStandardNodeMaterial({ color: 0xe8dec8, roughness: 0.78 }),
      timber: new THREE.MeshStandardNodeMaterial({ color: 0x9c6e44, roughness: 0.72 }),
      glass: Object.assign(new THREE.MeshStandardNodeMaterial({ color: 0x2c4d5e, roughness: 0.28, metalness: 0.0 }), { envMapIntensity: 0.32 }),
      glassNight: new THREE.MeshStandardNodeMaterial({ color: 0xffe4a8, emissive: 0xffc864, emissiveIntensity: 0.85, roughness: 0.2 }),
      pool: new THREE.MeshStandardNodeMaterial({ color: 0x1fc7d4, emissive: 0x0b5d6c, emissiveIntensity: 0.35, roughness: 0.14, metalness: 0.1 }),
      white: new THREE.MeshStandardNodeMaterial({ color: 0xf7f5ef, roughness: 0.6 }),
      darkTrim: new THREE.MeshStandardNodeMaterial({ color: 0x26323d, roughness: 0.45, metalness: 0.3 }),
      gold: new THREE.MeshStandardNodeMaterial({ color: 0xdcb45c, roughness: 0.35, metalness: 0.75 }),
    };

    this.init();
  }

  init() {
    if (this._built || !this.island) return;
    this._built = true;
    const interiorSites = [];

    for (const s of COASTAL_SITES) {
      // Compute exact level pad height on the coast (matching IslandModel.sampleCoast)
      const sc = this.island.sampleCoast(s.cx, s.cz, [s]);
      const baseY = sc.padY ?? sc.y;
      // Building local origin o = front-left corner of the W x D footprint
      const ox = s.cx - s.ax[0] * (s.W / 2) - s.ay[0] * (s.D / 2);
      const oz = s.cz - s.ax[1] * (s.W / 2) - s.ay[1] * (s.D / 2);
      const heading = Math.atan2(-s.ay[1], -s.ay[0]); // facing outward from front door

      const siteRec = {
        id: s.id,
        kind: s.kind,
        food: s.food || (s.kind === 'hotel' ? 'hotelbar' : 'seaside'),
        name: s.name,
        street: s.street,
        district: s.district,
        coastal: true,
        accent: s.accent,
        base: +baseY.toFixed(2),
        wall: s.wall,
        lv: s.lv,
        floorH: s.floorH,
        o: [+ox.toFixed(2), +oz.toFixed(2)],
        ax: s.ax,
        ay: s.ay,
        W: s.W,
        D: s.D,
        doorX: s.doorX,
        door: {
          x: +(ox + s.ax[0] * s.doorX).toFixed(2),
          z: +(oz + s.ax[1] * s.doorX).toFixed(2),
          wall: 0.35,
          heading: +heading.toFixed(4),
        },
        seed: s.seed,
        lvT: s.lv,
      };
      interiorSites.push(siteRec);

      // Register solid exterior footprint (4 corners in world XZ) for car/ped collision
      const toW = (lx, ly) => [ox + s.ax[0] * lx + s.ay[0] * ly, oz + s.ax[1] * lx + s.ay[1] * ly];
      const c0 = toW(0, 0), c1 = toW(s.W, 0), c2 = toW(s.W, s.D), c3 = toW(0, s.D);
      this.footprints.push({
        id: s.id,
        pts: new Float32Array([c0[0], c0[1], c1[0], c1[1], c2[0], c2[1], c3[0], c3[1]]),
        base: baseY,
        top: baseY + s.wall + 2.5,
      });

      const grp = this._buildExterior(s, ox, oz, baseY);
      this.group.add(grp);
      this.resorts.push({ site: siteRec, cfg: s, group: grp, cx: s.cx, cz: s.cz, baseY });
    }

    // Hook into G.tiles so buildingsNear / insideBuilding include coastal resorts
    if (this.G.tiles) {
      this.G.tiles.extraFootprints = this.footprints;
    }
    // Register all 8 coastal hotels & seaside restaurants as enterable interiors
    if (this.G.interiors) {
      this.G.interiors.addSites(interiorSites);
    }
  }

  _buildExterior(s, ox, oz, baseY) {
    const g = new THREE.Group();
    g.matrixAutoUpdate = false;
    // Transform local (lx, ly_up, lz_depth) into world via (ax, up, ay)
    g.matrix.set(
      s.ax[0], 0, s.ay[0], ox,
      0, 1, 0, baseY,
      s.ax[1], 0, s.ay[1], oz,
      0, 0, 0, 1
    );
    g.matrixWorldNeedsUpdate = true;

    const { W, D, wall, lv, floorH } = s;
    const isHotel = s.kind === 'hotel';
    const stuccoMat = new THREE.MeshStandardNodeMaterial({ color: s.stucco || 0xf7f3ea, roughness: 0.72 });
    const accentMat = new THREE.MeshStandardNodeMaterial({ color: s.accent || 0x1c7ea8, roughness: 0.55 });
    const roofMat = new THREE.MeshStandardNodeMaterial({ color: s.roof || 0x3b6e8c, roughness: 0.65 });
    const winMeshes = [];

    const addBox = (w, h, d, x, y, z, mat, cast = true) => {
      const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
      m.position.set(x, y, z);
      m.castShadow = cast && this.G.renderer?.shadowMap?.enabled;
      m.receiveShadow = this.G.renderer?.shadowMap?.enabled;
      g.add(m);
      return m;
    };

    // 1. Wide sunlit limestone promenade plinth extending out in front and to the sea-view terrace behind
    addBox(W + 10, 0.5, D + 14, W / 2, -0.15, D / 2 + 1.0, this.mats.sandstone, false);

    // 2. Main building stucco shell + subterranean foundation skirt (so zero floating corners!)
    addBox(W, wall + 1.2, D, W / 2, (wall - 1.2) / 2, D / 2, stuccoMat, true);

    // 3. Architectural roof parapet + gently pitched coastal hip/terrace roof
    addBox(W + 0.9, 0.45, D + 0.9, W / 2, wall + 0.22, D / 2, this.mats.sandstone, true);
    addBox(W - 0.8, 0.95, D - 0.8, W / 2, wall + 0.85, D / 2, roofMat, true);

    // 4. Grand entrance portico with coastal colonnade pillars
    const portW = isHotel ? 7.4 : 5.2, portD = 2.6, portH = 3.2;
    addBox(portW, 0.36, portD, s.doorX, portH, -portD / 2, this.mats.sandstone, true);
    addBox(portW + 0.3, 0.22, portD + 0.3, s.doorX, portH + 0.25, -portD / 2, accentMat, false);
    for (const sx of [-portW / 2 + 0.35, portW / 2 - 0.35]) {
      addBox(0.42, portH, 0.42, s.doorX + sx, portH / 2, -portD + 0.35, this.mats.white, true);
    }
    // Glowing recessed entrance doorway framing
    addBox(2.4, 2.55, 0.16, s.doorX, 1.32, -0.05, this.mats.darkTrim, false);
    winMeshes.push(addBox(1.9, 2.35, 0.18, s.doorX, 1.28, -0.06, this.mats.glass, false));

    // 5. Panoramic windows & upper-storey balconies (front & ocean-view rear!)
    const cols = Math.max(4, Math.floor((W - 2.4) / 3.4));
    const span = (W - 2.4) / cols;
    for (let fl = 0; fl < lv; fl++) {
      const wy = fl * floorH + (fl === 0 ? 1.65 : 1.75);
      const wh = fl === 0 ? 2.15 : 1.95;
      // Horizontal sandstone stringcourse between floors
      if (fl > 0) addBox(W + 0.35, 0.22, D + 0.35, W / 2, fl * floorH, D / 2, this.mats.sandstone, false);

      for (let i = 0; i < cols; i++) {
        const wx = 1.2 + (i + 0.5) * span;
        // Front windows (skip over front door on ground floor)
        if (!(fl === 0 && Math.abs(wx - s.doorX) < 2.3)) {
          addBox(span * 0.68 + 0.18, wh + 0.18, 0.16, wx, wy, -0.04, this.mats.darkTrim, false);
          winMeshes.push(addBox(span * 0.68, wh, 0.18, wx, wy, -0.06, this.mats.glass, false));
        }
        // Sea-view rear windows
        addBox(span * 0.74 + 0.18, wh + 0.18, 0.16, wx, wy, D + 0.04, this.mats.darkTrim, false);
        winMeshes.push(addBox(span * 0.74, wh, 0.18, wx, wy, D + 0.06, this.mats.glass, false));
      }

      // Upper-storey luxury sea-view & front balconies on hotels
      if (isHotel && fl > 0) {
        for (const [bz, dir] of [[-0.95, -1], [D + 0.95, 1]]) {
          addBox(W - 1.2, 0.18, 1.8, W / 2, fl * floorH + 0.06, bz, this.mats.sandstone, true);
          // Glass balustrade + sleek rail
          addBox(W - 1.3, 0.95, 0.08, W / 2, fl * floorH + 0.62, bz + dir * 0.85, this.mats.glass, false);
          addBox(W - 1.2, 0.08, 0.12, W / 2, fl * floorH + 1.12, bz + dir * 0.85, this.mats.gold, false);
        }
      }
    }

    // 6. Crisp illuminated hotel / restaurant signboard above entrance
    const bgHex = isHotel ? '#163144' : '#243a47';
    const accHex = isHotel ? '#f0c96d' : '#f29f6d';
    const stex = signTexture(s.name, isHotel ? `${s.district} · Luxury Hotel` : `${s.district} · Coastal Dining`, bgHex, accHex);
    const signMat = new THREE.MeshBasicNodeMaterial({ map: stex });
    const signW = Math.min(W * 0.65, 9.6), signH = 2.0;
    const signY = isHotel ? wall - 0.1 : portH + 0.95;
    const signMesh = new THREE.Mesh(new THREE.PlaneGeometry(signW, signH), signMat);
    signMesh.position.set(s.doorX, signY, isHotel ? -0.15 : -portD - 0.05);
    signMesh.rotation.y = Math.PI; // face -Z (local -ay = outward front)
    g.add(signMesh);

    // 7. Sea-view rear terrace: Luxury Infinity Pool (hotels) or Sunlit Coastal Dining Deck (restaurants)
    const deckD = isHotel ? 10.0 : 8.5;
    addBox(W + 4, 0.35, deckD, W / 2, 0.16, D + deckD / 2, this.mats.timber, false);
    if (isHotel) {
      // Sparkling turquoise infinity swimming pool + coping + sun loungers & umbrellas!
      const pw = Math.min(W * 0.58, 13), pd = 5.4;
      addBox(pw + 0.8, 0.3, pd + 0.8, W / 2, 0.25, D + deckD * 0.55, this.mats.white, false);
      addBox(pw, 0.34, pd, W / 2, 0.27, D + deckD * 0.55, this.mats.pool, false);
      for (let lx = 2.2; lx < W - 2.0; lx += 3.8) {
        if (Math.abs(lx - W / 2) < pw / 2 + 1.2) continue;
        addBox(0.85, 0.28, 2.0, lx, 0.48, D + deckD * 0.55, this.mats.white, false);
        addBox(0.1, 2.4, 0.1, lx + 0.7, 1.5, D + deckD * 0.55, this.mats.timber, false);
        addBox(2.3, 0.14, 2.3, lx + 0.7, 2.7, D + deckD * 0.55, accentMat, true);
      }
    } else {
      // Striped seafront restaurant awning + outdoor dining tables & coastal umbrellas!
      addBox(W - 1.2, 0.16, 3.2, W / 2, 3.15, D + 1.6, accentMat, true);
      for (let tx = 2.6; tx <= W - 2.6; tx += 3.6) {
        addBox(1.3, 0.76, 1.3, tx, 0.72, D + 5.0, this.mats.white, false);
        addBox(0.09, 2.4, 0.09, tx, 1.55, D + 5.0, this.mats.timber, false);
        addBox(2.5, 0.14, 2.5, tx, 2.75, D + 5.0, accentMat, true);
      }
    }

    g.userData.winMeshes = winMeshes;
    return g;
  }

  update(cam, me) {
    const insideId = me?.inside ?? null;
    const night = this.G.U?.night?.value ?? 0;
    const wMat = night > 0.35 ? this.mats.glassNight : this.mats.glass;
    for (const r of this.resorts) {
      const d = Math.hypot(r.cx - cam.x, r.cz - cam.z);
      const show = d < 1150 && insideId !== r.site.id;
      r.group.visible = show;
      if (show && r._nightMat !== wMat) {
        r._nightMat = wMat;
        for (const m of r.group.userData.winMeshes) m.material = wMat;
      }
    }
  }
}
