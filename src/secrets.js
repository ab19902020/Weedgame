// (v1.7.14) The secrets: little things in the world for people to come across, and say "oh, that's interesting".
//   Taken (ufo.js): stand in the beam of the thing over Barkham Wood on the right night and it takes you.
//   The truth is out there: a quest that follows. A text from a number you don't know ("You were taken too"), a
//     crop circle that wasn't there before in a field off Wood Lane, something warm and metal lying in the middle of
//     it after dark, and a meeting at night on the high ground by Nine Mile Ride. They come back for what's theirs.
//   Gnome King: twelve garden gnomes hidden in back gardens across the county (secretSites.js). Find one and there's a
//     note under it; find all twelve and the King pays out.
//   Old Sonny: something long-necked comes up out of the Thames below Sonning now and then at dusk and dawn, looks
//     round, and goes back down. Get close enough to swear you saw it.
// What's been found goes in Cal's own record (me.secrets: saved with him). The Secrets app on the phone (phone.js)
// counts them, gives a hint for the ones still to find, and keeps the stranger's texts.
import * as THREE from 'three/webgpu';
import { GNOMES, CROP, HILL, RIVER } from './secretSites.js';
import { distanceLabel } from './navigation.js';
import { cash } from './food.js';

export const SECRETS = [
  { id: 'ufo', name: 'Taken', hint: 'Some nights, something hangs over Barkham Wood. Get under it.' },
  { id: 'truth', name: 'The truth is out there', hint: 'Somebody else saw it too. Keep your phone on.' },
  { id: 'gnomes', name: 'Gnome King', hint: 'Twelve little men in back gardens, all over the county.' },
  { id: 'river', name: 'Old Sonny', hint: 'Watch the Thames below Sonning when the sun’s low.' },
];
export const GNOME_PRIZE = 25000, TRUTH_PRIZE = 15000;
const esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const money = n => '£' + Math.round(n).toLocaleString('en-GB');
const smooth = t => t * t * (3 - 2 * t);

// a garden gnome, half a metre tall: boots, blue coat and belt, a white beard, a pink face and nose, a red hat
function gnomeMesh() {
  const g = new THREE.Group(), M = c => new THREE.MeshStandardNodeMaterial({ color: c, roughness: 0.55, metalness: 0 });
  const add = (geo, mat, x, y, z) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.castShadow = true; g.add(m); return m; };
  const boot = M(0x2a2018), coat = M(0x2b5fb3), belt = M(0x1a1410), skin = M(0xf2b8a0), beard = M(0xf4f2ee), hat = M(0xd2232a), buckle = M(0xe0c050);
  add(new THREE.BoxGeometry(0.07, 0.05, 0.11), boot, -0.045, 0.025, 0.02); add(new THREE.BoxGeometry(0.07, 0.05, 0.11), boot, 0.045, 0.025, 0.02);
  add(new THREE.CylinderGeometry(0.1, 0.13, 0.2, 14), coat, 0, 0.15, 0);
  add(new THREE.CylinderGeometry(0.104, 0.108, 0.03, 14), belt, 0, 0.2, 0); add(new THREE.BoxGeometry(0.035, 0.03, 0.01), buckle, 0, 0.2, 0.106);
  add(new THREE.SphereGeometry(0.075, 14, 10), skin, 0, 0.33, 0);
  add(new THREE.SphereGeometry(0.02, 8, 6), skin, 0, 0.33, 0.075);
  const b = add(new THREE.ConeGeometry(0.075, 0.15, 12), beard, 0, 0.26, 0.035); b.rotation.x = Math.PI; b.scale.z = 0.7;
  add(new THREE.ConeGeometry(0.085, 0.22, 14), hat, 0, 0.47, -0.01).rotation.x = -0.12;
  for (const s of [-1, 1]) { const arm = add(new THREE.CylinderGeometry(0.025, 0.03, 0.13, 8), coat, s * 0.115, 0.17, 0.02); arm.rotation.z = s * 0.35; }
  return g;
}
// the crop circle: a ring of rings, flattened stalks pale against the field (a canvas, drawn once)
function cropTexture() {
  const S = 1024, c = document.createElement('canvas'); c.width = c.height = S; const x = c.getContext('2d'), m = S / 2;
  x.clearRect(0, 0, S, S); x.strokeStyle = x.fillStyle = 'rgba(232,214,150,0.92)';
  const ring = (cx, cy, r, w) => { x.lineWidth = w; x.beginPath(); x.arc(cx, cy, r, 0, Math.PI * 2); x.stroke(); };
  const disc = (cx, cy, r) => { x.beginPath(); x.arc(cx, cy, r, 0, Math.PI * 2); x.fill(); };
  ring(m, m, 470, 22); ring(m, m, 400, 10); disc(m, m, 90); ring(m, m, 160, 16);
  for (let i = 0; i < 7; i++) {
    const a = i / 7 * Math.PI * 2, cx = m + Math.cos(a) * 290, cy = m + Math.sin(a) * 290;
    disc(cx, cy, 34 + (i % 2) * 14); ring(cx, cy, 70, 8);
    x.lineWidth = 9; x.beginPath(); x.moveTo(m + Math.cos(a) * 160, m + Math.sin(a) * 160); x.lineTo(cx - Math.cos(a) * 70, cy - Math.sin(a) * 70); x.stroke();
  }
  // the flattened stalks lie swirled: a fine sweep over the light
  x.globalCompositeOperation = 'source-atop'; x.strokeStyle = 'rgba(180,160,96,0.35)'; x.lineWidth = 2;
  for (let r = 20; r < 480; r += 7) { x.beginPath(); x.arc(m, m, r, r * 0.02, r * 0.02 + Math.PI * 1.7); x.stroke(); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t;
}

export class Secrets {
  constructor(G) {
    this.G = G; this.gn = new Map(); this.crop = null; this.disc = null; this.sonny = null; this.sonnyT = 40 + Math.random() * 60; this._t = 0; this.marker = null;
    G.events?.on?.('abducted', () => this.abducted());
  }
  get me() { return this.G.brothers.me; }
  get S() { return (this.me.secrets ||= { found: {}, gnomes: [], truth: 0, texts: [] }); }
  found(id) { return !!this.S.found[id]; }
  count() { return SECRETS.filter(s => this.found(s.id)).length; }
  // a secret found: a banner the first time, and it's kept
  find(id, delay = 400) {
    const S = this.S; if (S.found[id]) return;
    S.found[id] = this.G.world.time;
    const s = SECRETS.find(q => q.id === id);
    setTimeout(() => this.G.hud.banner(`Secret found: ${s?.name || id} · ${this.count()} of ${SECRETS.length}`, 'mission', 5), delay);
    this.G.haptics?.rumble?.(0.3, 0.5, 300);
    this.G.save?.now?.();
  }
  // a text from the number you don't know: on the screen as it comes, and kept in the app
  text(body) {
    const S = this.S; S.texts.push({ t: this.G.world.time, body }); if (S.texts.length > 12) S.texts.shift();
    this.G.hud.toast(`💬 Unknown number: “${body}”`, 7);
    this.G.audio?.play?.('phone_text', this.me.x, this.me.y, this.me.z);
    this.G.haptics?.tick?.();
    this.G.save?.now?.();
  }
  night() { return (this.G.U?.night?.value ?? 0) > 0.5; }
  // ---------------------------------------------------------------- Taken, and the stranger's quest
  abducted() {
    this.find('ufo', 6800);
    if (!this.S.truth) setTimeout(() => { if (!this.S.truth) { this.S.truth = 1; this.text(`You were taken too. I saw the light. There’s a mark in the field off ${CROP.road || 'Wood Lane'} that wasn’t there yesterday. Go after dark.`); this.G.hud.nav?.set?.({ x: CROP.x, z: CROP.z, name: 'The field' }); } }, 14000);
  }
  truthStep(px, pz, onFoot) {
    const G = this.G, S = this.S;
    if (S.truth === 1 || S.truth === 2) this.cropShow(true);
    if (S.truth === 1) {
      const d = Math.hypot(px - CROP.x, pz - CROP.z);
      this.discShow(d < 260);
      if (d < 4.5 && onFoot) {
        if (!this.night()) { if (!this._dayNote) { this._dayNote = true; G.hud.toast('Just a pattern in the grass. Whatever was here only shows after dark', 3.5); } return; }
        S.truth = 2; this.discShow(false);
        G.hud.banner('A disc of dull metal, warm in your hand, humming very faintly', 'mission', 4.5);
        setTimeout(() => { this.text(`You found it. Don’t show anyone. Bring it up to the high ground by ${HILL.road || 'Nine Mile Ride'}. Night only.`); G.hud.nav?.set?.({ x: HILL.x, z: HILL.z, name: 'The high ground' }); }, 6000);
        G.save?.now?.();
      }
    } else if (S.truth === 2) {
      this.discShow(false);
      const d = Math.hypot(px - HILL.x, pz - HILL.z);
      this.markerAt(d < 400 ? HILL : null);
      if (d < 22) {
        if (!this.night()) { if (!this._dayNote2) { this._dayNote2 = true; G.hud.toast('Nobody here. Come back after dark', 3); } return; }
        S.truth = 3; this.markerAt(null);
        G.ufo?.overhead?.(HILL.x, HILL.z);
        G.hud.banner('The disc in your pocket goes hot. Look up', 'mission', 4);
        setTimeout(() => {
          const me = this.me; me.cash = Math.round((cash(me) + TRUTH_PRIZE) * 100) / 100;
          this.text(`They have what they came for. There’s ${money(TRUTH_PRIZE)} in your pocket that wasn’t there before. Thank you. — a friend`);
          this.find('truth'); G.hud.nav?.set?.(null);
        }, 14000);
        G.save?.now?.();
      }
    } else { this.markerAt(null); this.discShow(false); this.cropShow(S.truth >= 3 && Math.hypot(px - CROP.x, pz - CROP.z) < 900); }
  }
  cropShow(on) {
    const G = this.G;
    if (on && !this.crop) {
      const g = G.tiles?.ground?.(CROP.x, CROP.z, CROP.y + 3); if (g == null) return;
      // laid over the ground as it lies: a grid that follows the field
      const R = 21, N = 28, geo = new THREE.PlaneGeometry(R * 2, R * 2, N, N).rotateX(-Math.PI / 2), p = geo.attributes.position;
      for (let i = 0; i < p.count; i++) { const x = CROP.x + p.getX(i), z = CROP.z + p.getZ(i); p.setY(i, (G.tiles.ground(x, z, CROP.y + 3) ?? g) + 0.09); }
      geo.computeVertexNormals();
      const mat = new THREE.MeshStandardNodeMaterial({ map: cropTexture(), transparent: true, depthWrite: false, roughness: 1, polygonOffset: true, polygonOffsetFactor: -2 });
      const m = new THREE.Mesh(geo, mat); m.position.set(CROP.x, 0, CROP.z); m.renderOrder = 2; m.receiveShadow = true;
      G.scene.add(m); this.crop = m;
    } else if (!on && this.crop) { this.crop.removeFromParent(); this.crop.geometry.dispose(); this.crop.material.map?.dispose(); this.crop.material.dispose(); this.crop = null; }
  }
  // the disc in the middle: faintly lit after dark
  discShow(on) {
    const G = this.G;
    if (on && !this.disc) {
      const y = G.tiles?.ground?.(CROP.x, CROP.z, CROP.y + 3); if (y == null) return;
      const g = new THREE.Group();
      const d = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 0.03, 24), new THREE.MeshStandardNodeMaterial({ color: 0x8c949c, metalness: 0.9, roughness: 0.3, emissive: 0x2a9fd6, emissiveIntensity: 0.6 }));
      d.position.y = 0.03; g.add(d);
      const glow = new THREE.Mesh(new THREE.CircleGeometry(1.4, 24).rotateX(-Math.PI / 2), new THREE.MeshBasicNodeMaterial({ color: 0x7fd8ff, transparent: true, opacity: 0.25, depthWrite: false, blending: THREE.AdditiveBlending }));
      glow.position.y = 0.04; g.add(glow); this.discGlow = glow;
      g.position.set(CROP.x, y + 0.08, CROP.z); G.scene.add(g); this.disc = g;
    } else if (!on && this.disc) { this.disc.removeFromParent(); this.disc.traverse(n => { if (n.isMesh) { n.geometry.dispose(); n.material.dispose(); } }); this.disc = null; }
    if (this.disc) { this.disc.visible = this.night(); this.discGlow.material.opacity = 0.18 + 0.12 * Math.sin(this.G.time * 3); }
  }
  markerAt(p) {
    const G = this.G;
    if (!p) { if (this.marker) { this.marker.removeFromParent(); this.marker.traverse(n => { if (n.isMesh) { n.geometry.dispose(); n.material.dispose(); } }); this.marker = null; } return; }
    if (!this.marker) {
      const geo = new THREE.CylinderGeometry(1.4, 1.4, 30, 20, 1, true).translate(0, 15, 0);
      const m = new THREE.Mesh(geo, new THREE.MeshBasicNodeMaterial({ color: 0x7fffa0, transparent: true, opacity: 0.1, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, fog: false }));
      m.frustumCulled = false; this.marker = m; G.scene.add(m);
    }
    this.marker.position.set(p.x, (G.tiles.ground?.(p.x, p.z) ?? p.y ?? 0), p.z); this.marker.visible = this.night();
  }
  // ---------------------------------------------------------------- the gnomes
  gnomesStep(px, pz, onFoot) {
    const G = this.G, S = this.S;
    GNOMES.forEach((q, i) => {
      const id = 'g' + i, d = Math.hypot(px - q.x, pz - q.z), have = S.gnomes.includes(id);
      let m = this.gn.get(id);
      if (!have && d < 140 && !m) {
        const y = G.tiles?.ground?.(q.x, q.z, (q.y ?? 0) + 3); if (y == null) return;
        m = gnomeMesh(); m.position.set(q.x, y, q.z); m.rotation.y = Math.PI / 2 - q.face; G.scene.add(m); this.gn.set(id, m);
      } else if (m && (have || d > 200)) { m.removeFromParent(); m.traverse(n => { if (n.isMesh) { n.geometry.dispose(); n.material.dispose(); } }); this.gn.delete(id); m = null; }
      if (m && !have && onFoot && d < 1.3) {
        S.gnomes.push(id);
        const n = S.gnomes.length;
        G.audio?.play?.('cash', q.x, q.y, q.z);
        if (n === 1) G.hud.banner('A garden gnome, and a note tucked under it: “There are twelve of us. Find us all and the King will make it worth your while.”', 'mission', 7);
        else if (n < GNOMES.length) G.hud.banner(`Garden gnome ${n} of ${GNOMES.length}`, 'mission', 3);
        else {
          const me = this.me; me.cash = Math.round((cash(me) + GNOME_PRIZE) * 100) / 100;
          G.hud.banner(`All twelve gnomes! The Gnome King pays out: ${money(GNOME_PRIZE)}`, 'mission', 6);
          this.find('gnomes');
        }
        G.save?.now?.();
      }
    });
  }
  // ---------------------------------------------------------------- Old Sonny, in the Thames
  sonnyStep(dt, px, pz) {
    const G = this.G, h = G.world.hours(), low = (h > 19 && h < 21.6) || (h > 4.6 && h < 6.8), d = Math.hypot(px - RIVER.x, pz - RIVER.z);
    const Y = this.sonny;
    if (!Y) {
      if (!low || d > 420 || G.racing?.race) return;
      if ((this.sonnyT -= dt) > 0) return;
      this.sonnyT = 90 + Math.random() * 140;
      const lv = G.tiles?.waterLevel?.(RIVER.x, RIVER.z); if (lv == null) return;
      const g = new THREE.Group(), mat = new THREE.MeshStandardNodeMaterial({ color: 0x24302a, roughness: 0.45, metalness: 0.05 });
      const add = (geo, x, y, z) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); g.add(m); return m; };
      add(new THREE.SphereGeometry(1.3, 16, 10), -2.6, -0.5, 0).scale.set(1.5, 0.7, 0.9);    // the back
      add(new THREE.SphereGeometry(0.9, 14, 8), -5.6, -0.55, 0).scale.set(1.4, 0.55, 0.7);   // a second hump
      // the neck: a curve of segments up out of the water, and the head
      const neck = new THREE.Group(); g.add(neck); this.neck = neck;
      for (let i = 0; i < 9; i++) { const k = i / 8, s = new THREE.Mesh(new THREE.SphereGeometry(0.42 - k * 0.16, 12, 8), mat); s.position.set(Math.sin(k * 1.2) * 1.4, k * 3.6, 0); neck.add(s); }
      const head = new THREE.Mesh(new THREE.SphereGeometry(0.36, 12, 8), mat); head.scale.set(1.9, 0.8, 0.85); head.position.set(1.4 * Math.sin(1.2) + 0.45, 3.75, 0); neck.add(head);
      for (const s of [-1, 1]) { const e = new THREE.Mesh(new THREE.SphereGeometry(0.06, 6, 4), new THREE.MeshBasicNodeMaterial({ color: 0xd8e870 })); e.position.set(head.position.x + 0.32, 3.86, s * 0.22); neck.add(e); }
      const ang = Math.atan2(pz - RIVER.z, px - RIVER.x);
      g.position.set(RIVER.x, lv, RIVER.z); g.rotation.y = -ang + Math.PI / 2 + (Math.random() - 0.5);
      G.scene.add(g); this.sonny = { g, t: 0, lv };
      return;
    }
    Y.t += dt;
    const T = Y.t, up = T < 4 ? smooth(T / 4) : T < 11 ? 1 : T < 15 ? 1 - smooth((T - 11) / 4) : 0;
    Y.g.position.y = Y.lv - 4.6 + up * 4.4;
    if (this.neck) this.neck.rotation.y = Math.sin(T * 0.6) * 0.5;
    if (up > 0.6 && d < 160) this.find('river');
    if (T > 15.5) { Y.g.removeFromParent(); Y.g.traverse(n => { if (n.isMesh) { n.geometry.dispose(); n.material.dispose(); } }); this.sonny = null; this.neck = null; }
  }
  // ---------------------------------------------------------------- per frame
  update(dt) {
    const G = this.G, me = this.me; if (!me || !dt) return;
    const car = G.brothers.vehicleOf(me), px = car ? car.x : me.x, pz = car ? car.z : me.z, onFoot = !car && !me.inside;
    this.sonnyStep(dt, px, pz);
    if ((this._t -= dt) > 0) return; this._t = 0.2;
    this.gnomesStep(px, pz, onFoot);
    this.truthStep(px, pz, onFoot);
  }
  // ---------------------------------------------------------------- the Secrets app (phone.js)
  phone() {
    const S = this.S, me = this.me, n = this.count();
    const rows = SECRETS.map(s => { const f = this.found(s.id); return `<div class="phRow"><span>${f ? '✓ ' + esc(s.name) : '???'}<small style="white-space:normal">${f ? 'Found' : esc(s.hint)}</small></span></div>`; }).join('');
    const left = GNOMES.map((g, i) => ({ g, i })).filter(({ i }) => !S.gnomes.includes('g' + i));
    const gnomes = S.gnomes.length && left.length ? `<h4 class="phH">Gnomes · ${S.gnomes.length} of ${GNOMES.length}</h4><div class="phList">${left.map(({ g }) => `<div class="phRow"><span>Somewhere in ${esc(g.area || 'the county')}<small>a back garden${g.street ? ' off ' + esc(g.street) : ''} · ${distanceLabel(Math.hypot(g.x - me.x, g.z - me.z))}</small></span></div>`).join('')}</div>` : '';
    const texts = S.texts.length ? `<h4 class="phH">Unknown number</h4><div class="phList">${S.texts.slice().reverse().map(t => `<div class="phRow"><span>${esc(t.body)}</span></div>`).join('')}</div>` : '';
    return `<div class="phApp-head secrets"><b>Secrets</b><span>${n} of ${SECRETS.length} found</span></div>
      <p class="phNote">Things people say they’ve seen round here. Some of them are even true.</p>
      <div class="phList">${rows}</div>${gnomes}${texts}`;
  }
}
