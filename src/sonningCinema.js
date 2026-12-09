// (v1.7.12) Sonning House's cinema: sit in one of its recliners and the screen plays the owner's own episodes (the
// South Park ones and All or Something, homeTV.js's lists, the same files the living-room TV in Woodley plays). The
// picture's a plane on the screen's face (model.py: a dark 16:9 screen, 5.4 m by 3.04, its face at z 26.585), sized
// to each film's own shape (two of them are portrait); the menu's the game's panel of buttons (touch, or the pad).
import * as THREE from 'three/webgpu';
import { series, southPark } from './homeTV.js';

export const SCREEN = { x: 3.0, y: 1.97, z: 26.575, w: 5.4, h: 3.04 };   // (plan metres, from the house's origin)

export class SonningCinema {
  constructor(estate) { this.E = estate; this.panel = null; this.video = null; this.screen = null; }
  get open() { return !!this.panel; }
  show() {
    if (this.panel) return;
    const p = this.panel = document.createElement('section'); p.id = 'homeTV'; p.ariaLabel = 'Cinema'; p.dataset.pad = 'menu';
    p.addEventListener('pointerdown', e => e.stopPropagation());
    document.body.append(p);
    this.menu();
  }
  close() {
    this.stop();
    this.panel?.remove(); this.panel = null;
  }
  button(label, fn) { const b = document.createElement('button'); b.textContent = label; b.onclick = fn; this.panel.append(b); return b; }
  clearButtons() { this.panel.replaceChildren(); }
  menu() {
    this.clearButtons();
    for (const name of Object.keys(series)) this.button(name, () => this.list(name));
    this.button('Stand up', () => this.E.stand());
  }
  list(name) {
    this.seriesName = name; this.clearButtons();
    series[name].forEach(([title], i) => this.button(title, () => this.play(i)));
    this.button('Back', () => this.menu());
  }
  stop() {
    const v = this.video; this.video = null;
    if (v) { v.onended = v.onerror = v.onpause = v.onplay = v.onloadedmetadata = null; v.pause(); v.removeAttribute('src'); v.load(); v.remove(); }
    if (this.screen) { this.screen.removeFromParent(); this.screen.material.map?.dispose(); this.screen.material.dispose(); this.screen.geometry.dispose(); this.screen = null; }
  }
  play(i) {
    this.stop(); this.clearButtons();
    const eps = series[this.seriesName], [title, file] = eps[i], v = this.video = document.createElement('video');
    v.playsInline = true; v.preload = 'metadata'; v.hidden = true;
    v.src = (eps === southPark ? 'assets/home/episodes/' : 'assets/home/united/') + file + '.mp4';
    this.panel.append(v);
    const tex = new THREE.VideoTexture(v); tex.colorSpace = THREE.SRGBColorSpace;
    const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: tex, toneMapped: false }));
    m.position.set(SCREEN.x, SCREEN.y, SCREEN.z); m.rotation.y = Math.PI; m.scale.set(SCREEN.w, SCREEN.h, 1);
    m.renderOrder = 3; this.E.group.add(m); this.screen = m;
    // (fitted to the film's own shape, letterboxed in the screen's)
    v.onloadedmetadata = () => {
      const a = (v.videoWidth || 16) / (v.videoHeight || 9), A = SCREEN.w / SCREEN.h;
      m.scale.set(a > A ? SCREEN.w : SCREEN.h * a, a > A ? SCREEN.w / a : SCREEN.h, 1);
    };
    const pause = this.button('Pause', () => { if (v.paused) v.play().catch(() => {}); else v.pause(); });
    v.onpause = () => pause.textContent = 'Play'; v.onplay = () => pause.textContent = 'Pause';
    const next = () => this.play((i + 1) % eps.length);
    v.onended = next; v.onerror = () => { if (this.video === v) pause.textContent = title + ' unavailable'; };
    this.button('Previous', () => this.play((i + eps.length - 1) % eps.length)); this.button('Next', next);
    this.button('Episodes', () => { this.stop(); this.list(this.seriesName); }); this.button('Stand up', () => this.E.stand());
    v.play().catch(() => { pause.textContent = 'Play'; });
  }
}
