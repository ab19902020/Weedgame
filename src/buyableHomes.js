// (v1.8.1) 28 Pre-Built Buyable Homes across Berkshire + all 6 Coasts (built in Blender 5.1.2).
// - 6 Grand Coastal Villas (one on EVERY coast: Sonning Bay Riviera, Holyport Marina,
//   Caversham Crags, Theale Sunset Cove, Bracknell Point, Shinfield Coral Bay) with level
//   sea-view terraces, infinity pool decks, double garages, and coastal road connections.
// - 22 Inland Buyable Homes across the whole county (2 in Reading town centre, 2 in Woodley,
//   + 18 across Caversham Heights, Caversham, Emmer Green, Reading West, East Reading, Earley,
//   Lower Earley, Winnersh, Wokingham, Bracknell, Twyford, Shinfield, Binfield, Arborfield,
//   Hurst, Charvil, Spencers Wood, Sonning Eye), each replacing an existing road-facing
//   residential site (zero road overlap!).
// - Every single property is 100% enterable with Sonning-grade luxury interiors (`kind: 'nice'`),
//   walkable multi-storey rooms, sofas you can sit on with working live TV + Games Console
//   (homeTV.js), jumpable windows (houseWindows.js), destructible via rockets/blasts
//   (houseBlast.js), functional garages with animated up-and-over doors, and full save/load.
import * as THREE from 'three/webgpu';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
import { BUYABLE_HOMES, homeById, homeBySiteId } from './buyableHomeSites.js';
import { cash } from './food.js';

const NEAR = 320;
const FAR = 460;

// Reference dimensions of our Blender 5.1.2 GLB archetypes (matching tools/homes/build_homes_blender.py)
const STYLE_REF = {
  coastal_villa: { file: 'coastal_villa.glb', W: 16.0, D: 12.0, H: 7.0 },
  executive_mansion: { file: 'executive_mansion.glb', W: 12.0, D: 9.0, H: 6.8 },
  modern_detached: { file: 'modern_detached.glb', W: 10.0, D: 8.0, H: 6.4 },
  georgian_townhouse: { file: 'georgian_townhouse.glb', W: 7.5, D: 8.5, H: 7.4 },
  heritage_cottage: { file: 'heritage_cottage.glb', W: 9.0, D: 7.0, H: 5.6 },
};

const money = n => '£' + Math.round(+n || 0).toLocaleString('en-GB');
const esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const addCash = (b, amt) => { if (!b) return; b.cash = Math.round((cash(b) + amt) * 100) / 100; };

function makeNodeMaterial(m) {
  const mn = (m?.name || '').replace(/\.\d+$/, '');
  if (mn === 'lamp_glow') {
    return new THREE.MeshBasicNodeMaterial({ name: mn, color: 0xffe49e });
  }
  if (mn === 'glass') {
    return new THREE.MeshStandardNodeMaterial({
      name: mn, color: 0x1a2c38, roughness: 0.08, metalness: 0.8,
      transparent: true, depthWrite: false, opacity: 0.62, side: THREE.DoubleSide,
    });
  }
  if (mn === 'water') {
    return new THREE.MeshStandardNodeMaterial({
      name: mn, color: 0x1ca3b8, roughness: 0.1, metalness: 0.15,
    });
  }
  return new THREE.MeshStandardNodeMaterial({
    name: mn,
    map: m?.map || null,
    color: m?.color ? m.color.clone() : new THREE.Color(0xd8d4cc),
    roughness: m?.roughness ?? 0.78,
    metalness: m?.metalness ?? 0.05,
  });
}

function makeBoardTex(name, price, owned) {
  if (typeof document === 'undefined') return null;
  const c = document.createElement('canvas');
  c.width = 512; c.height = 256;
  const g = c.getContext('2d');
  g.fillStyle = owned ? '#15472d' : '#12315c';
  g.fillRect(0, 0, 512, 256);
  g.strokeStyle = owned ? '#69e8a2' : '#f2c96b';
  g.lineWidth = 10;
  g.strokeRect(12, 12, 488, 232);
  g.fillStyle = owned ? '#7ff2b4' : '#f2c96b';
  g.font = 'bold 34px system-ui, sans-serif';
  g.textAlign = 'center';
  g.fillText(owned ? 'OWNED RESIDENCE' : 'FOR SALE', 256, 66);
  g.fillStyle = '#ffffff';
  g.font = 'bold 36px Georgia, serif';
  g.fillText(name, 256, 136, 460);
  g.fillStyle = '#dce8f5';
  g.font = '700 32px system-ui, sans-serif';
  g.fillText(owned ? 'Welcome Home' : money(price), 256, 200);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

// Right-handed transform matrix placing Blender GLB (+Z = front door, +Y = up) aligned to outward street normal (fx, fz)
function buildBasisMatrix(cx, baseY, cz, fx, fz, sx = 1, sy = 1, sz = 1) {
  const len = Math.hypot(fx, fz) || 1;
  const nx = fx / len, nz = fz / len;
  // Right-handed X axis: colX × colY = colZ => rx = nz, rz = -nx (det = nz^2 + nx^2 = +1)
  const rx = nz, rz = -nx;
  const m = new THREE.Matrix4();
  m.set(
    rx * sx, 0, nx * sz, cx,
    0, sy, 0, baseY,
    rz * sx, 0, nz * sz, cz,
    0, 0, 0, 1
  );
  return m;
}

export class BuyableHomes {
  constructor(G) {
    this.G = G;
    this.homes = BUYABLE_HOMES.map(h => ({ ...h }));
    this.owned = new Set();
    this.garageOpen = new Map(); // homeId -> { want: 0|1, cur: 0..1 }
    this.instances = new Map();  // homeId -> { group, shell, garage, doorObj, boardMesh, baseY }
    this.templates = new Map();  // file -> Promise<THREE.Group>
    this.group = new THREE.Group();
    this.group.name = 'buyable-homes';
    G.scene?.add(this.group);

    this.coastalSiteRecs = [];
    this.coastalFootprints = [];
    this._coastalRegistered = false;
    this._inlandHooked = false;
    this._t = 0;

    // Register garage floors as drivable decks
    G.tiles?.addDecks?.((x, z, out) => {
      for (const h of this.homes) {
        if (!h.garage) continue;
        const inst = this.instances.get(h.id);
        if (!inst) continue;
        const dx = x - h.garage.x, dz = z - h.garage.z;
        if (dx * dx + dz * dz < 16) out.push((inst.garageY ?? inst.baseY) + 0.08);
      }
    });

    this.registerCoastalVillas();
  }

  // ---- Persistence (save.js) --------------------------------------------------------
  serialize() {
    return [...this.owned];
  }

  deserialize(saved) {
    if (!Array.isArray(saved)) return;
    this.owned = new Set(saved.filter(id => !!homeById(id)));
    for (const id of this.owned) {
      this._refreshBoard(id);
    }
  }

  isOwned(id) {
    return this.owned.has(id);
  }

  isOwnedSite(siteId) {
    const h = homeBySiteId(siteId);
    return !!(h && this.owned.has(h.id));
  }

  // ---- Register the 6 Coastal Villas with G.interiors & G.tiles ---------------------
  registerCoastalVillas() {
    if (this._coastalRegistered) return;
    this._coastalRegistered = true;
    const G = this.G;
    const coastalHomes = this.homes.filter(h => h.coastal);
    for (const h of coastalHomes) {
      let baseY = h.baseY ?? 40;
      if (G.island?.sampleCoast) {
        const sc = G.island.sampleCoast(h.cx, h.cz);
        baseY = sc.padY ?? sc.y ?? baseY;
      }
      h.baseY = +baseY.toFixed(2);
      const heading = Math.atan2(-h.ay[1], -h.ay[0]);
      const siteRec = {
        id: h.siteId,
        kind: 'nice',
        name: h.name,
        title: h.name,
        street: h.street,
        district: h.district,
        coastal: true,
        buyableHome: h.id,
        price: h.price,
        base: h.baseY,
        wall: h.wall,
        lv: h.lv,
        floorH: h.floorH || 3.2,
        o: h.o,
        ax: h.ax,
        ay: h.ay,
        W: h.W,
        D: h.D,
        doorX: h.W / 2,
        door: {
          x: h.doorX,
          z: h.doorZ,
          wall: 0.35,
          heading: +heading.toFixed(4),
        },
        seed: h.seed,
        lvT: h.lv,
      };
      this.coastalSiteRecs.push(siteRec);

      const toW = (lx, ly) => [h.o[0] + h.ax[0] * lx + h.ay[0] * ly, h.o[1] + h.ax[1] * lx + h.ay[1] * ly];
      const c0 = toW(0, 0), c1 = toW(h.W, 0), c2 = toW(h.W, h.D), c3 = toW(0, h.D);
      this.coastalFootprints.push({
        id: h.siteId,
        pts: new Float32Array([c0[0], c0[1], c1[0], c1[1], c2[0], c2[1], c3[0], c3[1]]),
        base: h.baseY,
        top: h.baseY + h.wall + 2.0,
      });
    }

    if (G.tiles) {
      G.tiles.extraFootprints = [...(G.tiles.extraFootprints || []), ...this.coastalFootprints];
    }
    if (G.interiors?.addSites) {
      G.interiors.addSites(this.coastalSiteRecs);
    }
  }

  // Upgrade the 22 inland residential sites in G.interiors once interiors.json has loaded
  upgradeInlandSites() {
    const I = this.G.interiors;
    if (!I?.sites?.length) return;
    let upgraded = 0;
    for (const s of I.sites) {
      const h = homeBySiteId(s.id);
      if (!h || h.coastal) continue;
      if (s.buyableHome === h.id) continue;
      s.kind = 'nice';
      s.name = h.name;
      s.title = h.name;
      s.buyableHome = h.id;
      s.price = h.price;
      s.grow = false;
      delete s._plan; // regenerate fresh luxury 'nice' plan (L-sofa + 16:9 HomeTV + island + freebath + jumpable windows)
      upgraded++;
    }
    if (upgraded > 0) this._inlandHooked = true;
  }

  // ---- Buying, Selling, Garages, Dev Grant ------------------------------------------
  buy(id, free = false) {
    const h = homeById(id);
    if (!h) return false;
    if (this.owned.has(id)) {
      this.G.hud?.toast?.(`${h.name} is already yours`);
      return true;
    }
    const me = this.G.brothers?.me;
    if (!free && cash(me) < h.price) {
      this.G.hud?.toast?.(`${h.name} is ${money(h.price)} (you have ${money(cash(me))})`, 3);
      return false;
    }
    if (!free && me) addCash(me, -h.price);
    this.owned.add(id);
    this._refreshBoard(id);
    this.G.save?.now?.();
    this.G.hud?.banner?.(`Purchased ${h.name} · ${h.district}`, 'clear', 4);
    return true;
  }

  grantAll() {
    for (const h of this.homes) {
      this.owned.add(h.id);
      this._refreshBoard(h.id);
    }
    this.G.save?.now?.();
    this.G.hud?.toast?.(`All ${this.homes.length} Berkshire & Coastal homes are now yours`, 3.5);
  }

  toggleGarage(id) {
    const h = homeById(id);
    if (!h?.garage) return false;
    if (!this.owned.has(id)) {
      this.G.hud?.toast?.(`Buy ${h.name} to use its garage`, 2.5);
      return false;
    }
    const st = this.garageOpen.get(id) || { want: 0, cur: 0 };
    st.want = st.want ? 0 : 1;
    this.garageOpen.set(id, st);
    this.G.hud?.toast?.(`${h.name} garage ${st.want ? 'opening' : 'closing'}`, 2);
    return true;
  }

  teleportTo(id) {
    const h = homeById(id);
    if (!h) return;
    // Place cleanly outside the front door facing the house
    const fx = -h.ay[0], fz = -h.ay[1];
    this.G.teleport?.(h.doorX + fx * 3.0, h.doorZ + fz * 3.0);
    this.G.hud?.toast?.(`${h.name} · ${h.district}`, 2.5);
  }

  // ---- Prompts & Actions (called from interiors.js) ---------------------------------
  promptFor(me) {
    if (!me || me.inside) return null;
    for (const h of this.homes) {
      const dDoor = Math.hypot(me.x - h.doorX, me.z - h.doorZ);
      if (dDoor < 3.0) {
        const site = this.G.interiors?.byId?.get(h.siteId);
        if (site?.razed) return { text: `${h.name} · destroyed (rebuilding)`, act: 'none' };
        if (!this.owned.has(h.id)) {
          return { text: `Buy ${h.name} · ${money(h.price)}`, act: 'buyHome', homeId: h.id };
        }
        return { text: `Enter ${h.name}`, act: 'enter', site };
      }
      if (h.garage) {
        const dGar = Math.hypot(me.x - h.garage.doorX, me.z - h.garage.doorZ);
        if (dGar < 3.4) {
          if (!this.owned.has(h.id)) return { text: `Garage locked · ${h.name} for sale`, act: 'none' };
          const st = this.garageOpen.get(h.id);
          return { text: st?.want ? 'Close garage door' : 'Open garage door', act: 'buyHomeGarage', homeId: h.id };
        }
      }
    }
    return null;
  }

  act(p) {
    if (p?.act === 'buyHome') { this.buy(p.homeId); return true; }
    if (p?.act === 'buyHomeGarage') { this.toggleGarage(p.homeId); return true; }
    return false;
  }

  // ---- Blender 5.1.2 GLB Loader & Streaming -----------------------------------------
  loadTemplate(file) {
    if (this.templates.has(file)) return this.templates.get(file);
    const L = new GLTFLoader();
    L.setMeshoptDecoder(MeshoptDecoder);
    const p = L.loadAsync('assets/homes/' + file).then(gltf => {
      const root = gltf.scene;
      const swap = new Map();
      root.traverse(o => {
        if (!o.isMesh) return;
        const m = o.material;
        let nm = swap.get(m);
        if (!nm) { nm = makeNodeMaterial(m); swap.set(m, nm); }
        o.material = nm;
        o.castShadow = !!this.G.renderer?.shadowMap?.enabled;
        o.receiveShadow = !!this.G.renderer?.shadowMap?.enabled;
      });
      return root;
    }).catch(e => {
      console.warn('BuyableHomes GLB load failed:', file, e);
      return null;
    });
    this.templates.set(file, p);
    return p;
  }

  _groundAt(x, z, fallback = null) {
    const g = this.G.tiles?.ground?.(x, z);
    if (Number.isFinite(g)) return g;
    const t = this.G.tiles?.terrain?.(x, z);
    if (Number.isFinite(t)) return t;
    return fallback;
  }

  _spawnInstance(h) {
    if (this.instances.has(h.id)) return;
    let baseY;
    if (h.coastal) {
      baseY = h.baseY ?? 40;
    } else {
      const toW = (lx, ly) => [h.o[0] + h.ax[0] * lx + h.ay[0] * ly, h.o[1] + h.ax[1] * lx + h.ay[1] * ly];
      const pts = [[h.x, h.z], [h.doorX, h.doorZ], toW(0, 0), toW(h.W, 0), toW(h.W, h.D), toW(0, h.D)];
      const samples = pts.map(([px, pz]) => this._groundAt(px, pz)).filter(Number.isFinite);
      if (!samples.length) return;
      const centreY = this._groundAt(h.x, h.z, samples[0]);
      const minCornerY = Math.min(...samples);
      // Keep doorway flush with street while clamping against steep drop-offs (sealed by 2.4 m Blender foundation skirt)
      baseY = Math.min(centreY, minCornerY + 0.65);
    }
    if (!Number.isFinite(baseY)) return;

    const grp = new THREE.Group();
    grp.name = `home-${h.id}`;
    this.group.add(grp);

    const garageY = h.garage
      ? (h.coastal ? baseY : this._groundAt(h.garage.x, h.garage.z, baseY))
      : baseY;
    const rec = { group: grp, shell: null, garage: null, doorObj: null, boardMesh: null, baseY, garageY };
    this.instances.set(h.id, rec);

    // 1. Estate agent For Sale / Owned sign cleanly grounded at its own street coordinate
    const fx = -h.ay[0], fz = -h.ay[1];
    const sx = h.ax[0], sz = h.ax[1];
    const signX = h.doorX + fx * 1.45 + sx * Math.min(2.2, h.W * 0.35);
    const signZ = h.doorZ + fz * 1.45 + sz * Math.min(2.2, h.W * 0.35);
    const signY = h.coastal ? baseY : this._groundAt(signX, signZ, baseY);
    const signGrp = new THREE.Group();
    const postMat = new THREE.MeshStandardNodeMaterial({ color: 0x22262c, roughness: 0.55, metalness: 0.3 });
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 2.3, 8), postMat);
    post.position.y = 0.75; // extends 0.4 m underground so sign post never floats
    const bTex = makeBoardTex(h.name, h.price, this.owned.has(h.id));
    const boardMat = new THREE.MeshBasicNodeMaterial({ map: bTex || null, color: bTex ? 0xffffff : 0x1a4888, side: THREE.DoubleSide });
    const board = new THREE.Mesh(new THREE.PlaneGeometry(1.15, 0.58), boardMat);
    board.position.y = 1.65;
    signGrp.add(post, board);
    signGrp.position.set(signX, signY, signZ);
    signGrp.rotation.y = Math.atan2(fx, fz);
    grp.add(signGrp);
    rec.boardMesh = board;

    // 2. Load Blender 5.1.2 architectural house shell
    const ref = STYLE_REF[h.style] || STYLE_REF.modern_detached;
    this.loadTemplate(ref.file).then(tpl => {
      if (!tpl || !this.instances.has(h.id)) return;
      const shell = tpl.clone(true);
      const scaleX = (h.W + 0.24) / ref.W;
      const scaleZ = (h.D + 0.24) / ref.D;
      const scaleY = Math.max(h.wall || ref.H, 5.4) / ref.H;
      shell.matrixAutoUpdate = false;
      shell.matrix.copy(buildBasisMatrix(h.x, baseY, h.z, fx, fz, scaleX, scaleY, scaleZ));
      shell.matrixWorldNeedsUpdate = true;
      grp.add(shell);
      rec.shell = shell;
    });

    // 3. Load Blender 5.1.2 garage annex + driveway apron grounded to the garage's own terrain height
    if (h.garage) {
      const gFile = h.garage.double ? 'garage_double.glb' : 'garage_single.glb';
      const gfx = Math.cos(h.garage.face), gfz = Math.sin(h.garage.face);
      const driveLen = Math.max(4, Math.min(18, h.garage.drive || 8));
      const driveW = h.garage.double ? 6.2 : 3.8;
      const driveMat = new THREE.MeshStandardNodeMaterial({ color: 0x6b6762, roughness: 0.88 });
      const driveMesh = new THREE.Mesh(new THREE.BoxGeometry(driveW, 0.36, driveLen), driveMat);
      driveMesh.matrixAutoUpdate = false;
      const dCx = h.garage.doorX + gfx * (driveLen * 0.5);
      const dCz = h.garage.doorZ + gfz * (driveLen * 0.5);
      const driveY = h.coastal ? garageY : Math.min(garageY, this._groundAt(dCx, dCz, garageY));
      driveMesh.matrix.copy(buildBasisMatrix(dCx, driveY - 0.14, dCz, gfx, gfz, 1, 1, 1));
      driveMesh.matrixWorldNeedsUpdate = true;
      grp.add(driveMesh);

      this.loadTemplate(gFile).then(tpl => {
        if (!tpl || !this.instances.has(h.id)) return;
        const gModel = tpl.clone(true);
        gModel.matrixAutoUpdate = false;
        gModel.matrix.copy(buildBasisMatrix(h.garage.x, garageY, h.garage.z, gfx, gfz, 1, 1, 1));
        gModel.matrixWorldNeedsUpdate = true;
        let doorObj = null;
        gModel.traverse(o => { if (o.name === 'garage_door') doorObj = o; });
        if (doorObj) doorObj.userData.y0 = doorObj.position.y;
        grp.add(gModel);
        rec.garage = gModel;
        rec.doorObj = doorObj;
      });
    }
  }

  _refreshBoard(id) {
    const rec = this.instances.get(id);
    const h = homeById(id);
    if (!rec?.boardMesh || !h) return;
    const tex = makeBoardTex(h.name, h.price, this.owned.has(id));
    if (tex) {
      rec.boardMesh.material.map?.dispose?.();
      rec.boardMesh.material.map = tex;
      rec.boardMesh.material.needsUpdate = true;
    }
  }

  _despawnInstance(id) {
    const rec = this.instances.get(id);
    if (!rec) return;
    this.group.remove(rec.group);
    this.instances.delete(id);
  }

  update(dt) {
    if (!this._inlandHooked) this.upgradeInlandSites();
    const cam = this.G.camera?.position;
    if (!cam) return;
    const insideId = this.G.brothers?.me?.inside;

    // Stream Blender 5.1.2 house exteriors & garages around camera
    this._t -= dt;
    if (this._t <= 0) {
      this._t = 0.4;
      for (const h of this.homes) {
        const d = Math.hypot(h.x - cam.x, h.z - cam.z);
        if (d < NEAR) this._spawnInstance(h);
        else if (d > FAR && this.instances.has(h.id)) this._despawnInstance(h.id);
      }
    }

    // Sync shell visibility (hide while player is inside or while razed by rockets!) and garage doors
    for (const [id, rec] of this.instances) {
      const h = homeById(id);
      const site = h ? this.G.interiors?.byId?.get(h.siteId) : null;
      if (rec.shell) {
        rec.shell.visible = insideId !== h.siteId && !site?.razed;
      }
      if (rec.doorObj) {
        const st = this.garageOpen.get(id);
        const want = st?.want || 0;
        const cur = st ? (st.cur += (want - st.cur) * Math.min(1, dt * 4.5)) : 0;
        rec.doorObj.position.y = (rec.doorObj.userData.y0 ?? 1.1) + cur * 2.1;
      }
    }
  }

  // ---- Road Atlas Map Blips (mapBlips.js) -------------------------------------------
  blips() {
    return this.homes.map(h => {
      const owned = this.owned.has(h.id);
      const garLabel = h.garage ? (h.garage.double ? ' · double garage' : ' · garage') : '';
      const coastLabel = h.coastal ? 'Coastal villa · ' : '';
      return {
        id: 'bhome_' + h.id,
        cat: owned ? 'safe' : 'houses',
        icon: owned ? 'nice' : 'home',
        x: h.doorX,
        z: h.doorZ,
        name: h.name,
        big: owned || h.coastal,
        sub: owned
          ? `Your house · ${h.district}${garLabel}`
          : `${coastLabel}For sale · ${money(h.price)} · ${h.district}${garLabel}`,
        act: owned
          ? { label: 'Fast travel', run: () => { this.G.hud?.toggleMap?.(false); this.teleportTo(h.id); } }
          : { label: 'Set route', run: () => { this.G.hud?.toggleMap?.(false); this.G.hud?.nav?.set?.({ x: h.doorX, z: h.doorZ, name: h.name }); this.G.hud?.toast?.(`Route set: ${h.name}`); } },
      };
    });
  }

  // ---- Phone App: Berkshire & Coastal Homes (phone.js) ------------------------------
  phone() {
    const ownedList = this.homes.filter(h => this.owned.has(h.id));
    const coastalList = this.homes.filter(h => h.coastal && !this.owned.has(h.id));
    const inlandList = this.homes.filter(h => !h.coastal && !this.owned.has(h.id));

    const renderCard = (h) => {
      const isMine = this.owned.has(h.id);
      const gar = h.garage ? (h.garage.double ? ' · Double garage' : ' · Garage') : '';
      const st = this.garageOpen.get(h.id);
      return `<div class="phRace ${isMine ? 'on' : ''}">
        <b>${esc(h.name)}</b>
        <span>${esc(h.district)}${h.coastal ? ' · Coast' : ''} · ${h.W.toFixed(0)}×${h.D.toFixed(0)} m${gar} · ${isMine ? 'Owned' : money(h.price)}</span>
        <div class="phSeg">
          ${isMine
            ? `<button data-act="homes" data-arg="go:${h.id}">Travel</button>${h.garage ? `<button data-act="homes" data-arg="gar:${h.id}">${st?.want ? 'Close garage' : 'Open garage'}</button>` : ''}<button data-act="homes" data-arg="route:${h.id}">Route</button>`
            : `<button data-act="homes" data-arg="buy:${h.id}">Buy ${money(h.price)}</button><button data-act="homes" data-arg="route:${h.id}">Route</button>`}
        </div>
      </div>`;
    };

    return `<div class="phApp-head estate"><b>Homes</b><span>${ownedList.length} / ${this.homes.length} owned · Berkshire &amp; all 6 coasts</span></div>
      ${ownedList.length ? `<p class="phNote">Your homes</p>${ownedList.map(renderCard).join('')}` : ''}
      ${coastalList.length ? `<p class="phNote">Coastal Villas (all 6 coasts)</p>${coastalList.map(renderCard).join('')}` : ''}
      ${inlandList.length ? `<p class="phNote">Berkshire Homes (Reading, Woodley &amp; County)</p>${inlandList.map(renderCard).join('')}` : ''}`;
  }

  phoneAct(arg) {
    const [k, id] = String(arg || '').split(':');
    const h = homeById(id);
    if (!h) return;
    if (k === 'buy') { this.buy(id); this.G.phone?.render?.(true); }
    else if (k === 'go') { this.G.phone?.toggle?.(false); this.teleportTo(id); }
    else if (k === 'gar') { this.toggleGarage(id); this.G.phone?.render?.(true); }
    else if (k === 'route') {
      this.G.hud?.nav?.set?.({ x: h.doorX, z: h.doorZ, name: h.name });
      this.G.hud?.toast?.(`Route set: ${h.name}`);
      this.G.phone?.toggle?.(false);
    }
  }
}
