// Mission start markers, GTA-style (v0.60): the main story's at the pub (Dez's work) and the first mission of each
// side quest, each defined in www/data/story/chapter1_opening.json (id, type main / side / activity, icon, colour,
// a world position or an interior site's front door, trigger radius, the mission it starts, when it's shown, a
// label). Each is an icon on the minimap and the Road Atlas, and in the world a glowing ring on the ground, a short
// column of light and a floating icon you can see from down the street in any weather (no fog on them). Walk into
// the ring and "Start mission" comes up; Use (or stepping into its centre) starts it. While a mission is on, the
// other markers hide; they come back when it ends or fails. Races and the other activities keep their own entry
// points (the race gantries); nothing in free roam waits on these.
import * as THREE from 'three/webgpu';
import { float, vec3, uv, pow, sin } from 'three/tsl';
import { U } from '../env.js';

// is a marker shown? (st: { active: mission id or null, done: Set of completed missions, hidden: Set, hideAll })
export function markerVisible(m, st) {
  if (st.hideAll || st.hidden?.has(m.id)) return false;
  const vis = m.visible || {};
  if (vis.removeWhenComplete !== false && st.done?.has(m.mission)) return false;
  if (st.active && (vis.hideWhileOtherMission !== false)) return false;   // (its own mission running too: it's under way)
  return true;
}
// standing in its ring: the prompt; at its centre (a third of the radius): it starts
export function markerTrigger(m, x, z, onFoot = true) {
  if (!m.pos || !onFoot) return null;
  const d = Math.hypot(m.pos.x - x, m.pos.z - z);
  return d < m.radius * 0.33 ? 'enter' : d < m.radius ? 'prompt' : null;
}

function iconTexture(icon, colour) {
  const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d');
  g.beginPath(); g.arc(64, 64, 54, 0, 7); g.fillStyle = 'rgba(10,12,16,0.85)'; g.fill();
  g.lineWidth = 9; g.strokeStyle = colour; g.stroke();
  g.fillStyle = colour; g.font = '900 70px system-ui, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(icon, 64, 68);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}
// the icon on a 2D map (minimap and atlas)
// (v1.2.8) each icon is drawn once into a small bitmap and stamped from then on: the minimap redraws about 30 times a
// second, and the circles and text drawn fresh every time cost a third of a millisecond a frame
const ICONS = new Map(), ICON_PX = 64;
function iconBitmap(icon, colour) {
  const key = icon + '|' + colour; let cv = ICONS.get(key); if (cv) return cv;
  if (typeof document === 'undefined') return null;
  cv = document.createElement('canvas'); cv.width = cv.height = ICON_PX;
  const g = cv.getContext('2d'), R = ICON_PX / 2 - 1, r = R / 1.11;   // (the ring's stroke reaches past the radius)
  g.beginPath(); g.arc(ICON_PX / 2, ICON_PX / 2, r, 0, 7); g.fillStyle = '#0d1014'; g.fill();
  g.lineWidth = Math.max(1, r * 0.22); g.strokeStyle = colour; g.stroke();
  g.fillStyle = colour; g.font = `900 ${Math.round(r * 1.25)}px system-ui`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(icon, ICON_PX / 2, ICON_PX / 2 + r * 0.06);
  ICONS.set(key, cv); return cv;
}
export function drawMarkerIcon(c, x, z, m, r, alpha = 1, rot = 0) {
  const bm = iconBitmap(m.icon, m.colour);
  c.save(); c.globalAlpha = alpha;
  if (bm) {
    const h = r * 1.11; c.translate(x, z); if (rot) c.rotate(rot);
    c.drawImage(bm, -h, -h, h * 2, h * 2);
  } else {
    if (rot) { c.translate(x, z); c.rotate(rot); c.translate(-x, -z); }
    c.beginPath(); c.arc(x, z, r, 0, 7); c.fillStyle = '#0d1014'; c.fill();
    c.lineWidth = Math.max(1, r * 0.22); c.strokeStyle = m.colour; c.stroke();
    c.fillStyle = m.colour; c.font = `900 ${Math.round(r * 1.25)}px system-ui`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(m.icon, x, z + r * 0.06);
  }
  c.restore();
}

export class Markers {
  constructor(story, defs) {
    this.S = story; this.G = story.G; this.defs = defs.map(d => ({ ...d, pos: d.at ? { x: d.at[0], z: d.at[1] } : null }));
    this.meshes = new Map(); this.prompt = null; this.hidden = new Set(); this.hideAll = false;
    this.ringGeo = new THREE.RingGeometry(0.82, 1, 48).rotateX(-Math.PI / 2);
    this.discGeo = new THREE.CircleGeometry(0.82, 40).rotateX(-Math.PI / 2);
    this.beamGeo = new THREE.CylinderGeometry(0.75, 1, 7, 24, 1, true);
    this.iconGeo = new THREE.PlaneGeometry(1.5, 1.5);
  }
  byId(id) { return this.defs.find(d => d.id === id); }
  // a marker on an interior site: its front door, once the sites are in
  resolve() {
    const I = this.G.interiors; if (!I?.ready) return;
    for (const m of this.defs) if (m.site != null && !m.pos) { const s = I.byId.get(m.site); if (s) m.pos = { x: s.dx, z: s.dz, site: s }; }
  }
  state() { const S = this.S; return { active: S.activeMission, done: S.done, hidden: this.hidden, hideAll: this.hideAll }; }
  visible() { const st = this.state(); return this.defs.filter(m => m.pos && markerVisible(m, st)); }
  mats(m) {
    if (m._mats) return m._mats;
    const col = new THREE.Color(m.colour);
    const ring = new THREE.MeshBasicNodeMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, fog: false });
    ring.colorNode = vec3(col.r, col.g, col.b).mul(1.6); ring.opacityNode = sin(U.t.mul(3)).mul(0.2).add(0.75);
    const disc = new THREE.MeshBasicNodeMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, fog: false });
    disc.colorNode = vec3(col.r, col.g, col.b); disc.opacityNode = float(0.22);
    const beam = new THREE.MeshBasicNodeMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, fog: false });
    beam.colorNode = vec3(col.r, col.g, col.b).mul(1.3); beam.opacityNode = pow(float(1).sub(uv().y), float(1.7)).mul(0.55).mul(sin(U.t.mul(2.2)).mul(0.12).add(0.88));
    const icon = new THREE.MeshBasicNodeMaterial({ map: iconTexture(m.icon, m.colour), transparent: true, depthWrite: false, fog: false, side: THREE.DoubleSide });
    return (m._mats = { ring, disc, beam, icon });
  }
  build(m) {
    const G = this.G, M = this.mats(m), g = new THREE.Group(); g.name = 'marker ' + m.id;
    const r = m.type === 'main' ? Math.max(1.6, m.radius * 0.45) : Math.max(1.4, m.radius * 0.35);
    const ring = new THREE.Mesh(this.ringGeo, M.ring); ring.scale.setScalar(r); ring.position.y = 0.06;
    const disc = new THREE.Mesh(this.discGeo, M.disc); disc.scale.setScalar(r); disc.position.y = 0.05;
    const beam = new THREE.Mesh(this.beamGeo, M.beam); beam.scale.set(r * 0.8, 1, r * 0.8); beam.position.y = 3.5;
    const icon = new THREE.Mesh(this.iconGeo, M.icon); icon.position.y = 3.2; icon.renderOrder = 5;
    for (const o of [ring, disc, beam, icon]) { o.frustumCulled = false; o.castShadow = false; o.receiveShadow = false; }
    g.add(disc, ring, beam, icon); g.userData = { icon, ring, r };
    const y = G.tiles.ground(m.pos.x, m.pos.z); g.position.set(m.pos.x, y ?? 0, m.pos.z); g.visible = y != null;
    G.scene.add(g); this.meshes.set(m.id, g); return g;
  }
  drop(id) { const g = this.meshes.get(id); if (g) { this.G.scene.remove(g); this.meshes.delete(id); } }
  update(dt) {
    const G = this.G, me = G.brothers.me; this.resolve();
    const vis = new Set(this.visible().map(m => m.id));
    const cam = G.camera;
    for (const m of this.defs) {
      if (!m.pos) continue;
      const d = Math.hypot(m.pos.x - me.x, m.pos.z - me.z);
      let g = this.meshes.get(m.id);
      if (vis.has(m.id) && d < 900 && !g) g = this.build(m);
      else if (g && (!vis.has(m.id) || d > 1100)) { this.drop(m.id); g = null; }
      if (!g) continue;
      if (!g.visible) { const y = G.tiles.ground(m.pos.x, m.pos.z); if (y != null) { g.position.y = y; g.visible = true; } }
      // the icon faces the camera, bobs, and grows with distance so it stays readable
      const ic = g.userData.icon, k = Math.max(1, d / 40);
      ic.quaternion.copy(cam.quaternion); ic.scale.setScalar(Math.min(6, k)); ic.position.y = 3.2 + Math.sin(G.time * 2) * 0.15 + (k - 1) * 0.5;
      g.userData.ring.scale.setScalar(g.userData.r * (1 + Math.sin(G.time * 3) * 0.04));
    }
    // Also animate dynamic story zones & numbered drop beacons (drop-1..drop-10, zone)
    for (const [id, g] of this.meshes) {
      if (this.defs.some(m => m.id === id)) continue;
      const d = Math.hypot(g.position.x - me.x, g.position.z - me.z);
      if (!g.visible) { const y = G.tiles.ground(g.position.x, g.position.z); if (y != null) { g.position.y = y; g.visible = true; } }
      const ic = g.userData.icon, k = Math.max(1, d / 38);
      ic.quaternion.copy(cam.quaternion); ic.scale.setScalar(Math.min(5.5, k)); ic.position.y = 3.2 + Math.sin(G.time * 2.4 + d * 0.05) * 0.16 + (k - 1) * 0.45;
      g.userData.ring.scale.setScalar(g.userData.r * (1 + Math.sin(G.time * 3.2) * 0.05));
    }
    // the prompt: on foot (or just stepped out) in a visible marker's ring
    this.prompt = null;
    if (!me.vehicle && me.inside == null && !this.S.busy) {
      for (const m of this.defs) {
        if (!vis.has(m.id)) continue;
        const t = markerTrigger(m, me.x, me.z, true);
        if (t) { this.prompt = { marker: m, text: 'Start mission · ' + (m.label || m.mission), enter: t === 'enter' }; break; }
      }
    }
  }
  // the minimap (world units, already transformed) and the atlas (screen units)
  drawMini(c, me, scale, reach, rot = 0) {
    const L = this.visible();
    for (const m of L) {
      let x = m.pos.x, z = m.pos.z; const dx = x - me.x, dz = z - me.z, d = Math.hypot(dx, dz);
      // off the edge: pinned to the rim, GTA-style, so you always know which way the story is
      if (d > reach * 0.9) { x = me.x + dx / d * reach * 0.9; z = me.z + dz / d * reach * 0.9; }
      drawMarkerIcon(c, x, z, m, (m.type === 'main' ? 9 : 7.5) / scale, d > reach * 0.9 ? 0.8 : 1, rot);
    }
    // Active open-order drops (1..10): draw all in-range drops + pin the selected/nearest drop to the rim
    const drops = this.S.activeDrops;
    if (drops?.length) {
      const selN = this.S.selectedDropN;
      for (const dr of drops) {
        let x = dr.x, z = dr.z; const dx = x - me.x, dz = z - me.z, d = Math.hypot(dx, dz);
        const isSel = dr.n === selN, off = d > reach * 0.9;
        if (off && !isSel) {
          // Rim-pin off-screen drops at slightly smaller size so you can see where every cluster lies
          x = me.x + dx / d * reach * 0.92; z = me.z + dz / d * reach * 0.92;
          drawMarkerIcon(c, x, z, { icon: String(dr.n), colour: '#f5c518' }, 6.5 / scale, 0.72, rot);
          continue;
        }
        if (off) { x = me.x + dx / d * reach * 0.9; z = me.z + dz / d * reach * 0.9; }
        const rad = (isSel ? 9.5 : 8) / scale;
        if (isSel) {
          c.save(); c.beginPath(); c.arc(x, z, rad * 1.38, 0, 7); c.strokeStyle = '#5df4c2'; c.lineWidth = 2.2 / scale; c.stroke(); c.restore();
        }
        drawMarkerIcon(c, x, z, { icon: String(dr.n), colour: isSel ? '#5df4c2' : '#f5c518' }, rad, off ? 0.88 : 1, rot);
      }
    }
  }
  drawMap(c, X, Z, s, W, H) {
    for (const m of this.visible()) {
      const x = X(m.pos.x), z = Z(m.pos.z); if (x < -30 || x > W + 30 || z < -30 || z > H + 30) continue;
      drawMarkerIcon(c, x, z, m, m.type === 'main' ? 13 : 11);
      if (s >= 0.03 && m.label) { c.font = '800 12px system-ui'; c.textAlign = 'left'; c.textBaseline = 'middle'; c.lineJoin = 'round'; c.strokeStyle = 'rgba(10,12,16,0.85)'; c.lineWidth = 4; c.strokeText(m.label, x + 17, z); c.fillStyle = m.colour; c.fillText(m.label, x + 17, z); }
    }
    // Active open-order drops (1..10): all remaining drops clearly marked on the Road Atlas
    const drops = this.S.activeDrops;
    if (drops?.length) {
      const selN = this.S.selectedDropN;
      for (const dr of drops) {
        const x = X(dr.x), z = Z(dr.z); if (x < -40 || x > W + 40 || z < -40 || z > H + 40) continue;
        const isSel = dr.n === selN, r = isSel ? 14 : 11.5;
        if (isSel) {
          c.save(); c.beginPath(); c.arc(x, z, r + 5, 0, 7); c.strokeStyle = 'rgba(10,12,16,0.8)'; c.lineWidth = 5; c.stroke();
          c.strokeStyle = '#5df4c2'; c.lineWidth = 2.6; c.stroke(); c.restore();
        }
        drawMarkerIcon(c, x, z, { icon: String(dr.n), colour: isSel ? '#5df4c2' : '#f5c518' }, r);
        if (s >= 0.045 || isSel) {
          const label = `Drop #${dr.n} · ${dr.road || dr.name}`;
          c.font = `${isSel ? 800 : 700} ${isSel ? 12 : 11}px system-ui`;
          c.textAlign = 'left'; c.textBaseline = 'middle'; c.lineJoin = 'round';
          c.strokeStyle = 'rgba(10,12,16,0.9)'; c.lineWidth = 4; c.strokeText(label, x + r + 5, z);
          c.fillStyle = isSel ? '#5df4c2' : '#f5c518'; c.fillText(label, x + r + 5, z);
        }
      }
    }
  }
}
