// (v1.5.4) Where it's coming from. When the police are after you (or the other squad in the Shipment mini-game):
//   · a red wedge round the middle of the screen points to whoever just shot you, fading over a second and a half
//     (one per shooter: a burst from the same place keeps the one wedge lit)
//   · chevrons on a ring round the middle point to the police near you that you can't see on screen: the officers
//     on foot (within 90 m), the cars after you (within 160 m) and the helicopter; blinking blue and red, and big,
//     bright red ones for anyone with a gun on you
//   · a red marker over the head of an officer on screen who's aiming at you
// One canvas over the game at CSS-pixel resolution, drawn only while there's something to show (cleared once after).
const TAU = Math.PI * 2;
const wrap = a => Math.atan2(Math.sin(a), Math.cos(a));

export class Threats {
  constructor(G) {
    this.G = G; this.hits = []; this.drawn = false;
    const c = this.cv = document.createElement('canvas');
    c.id = 'threats'; c.style.cssText = 'position:fixed;inset:0;width:100%;height:100%;pointer-events:none;z-index:25';
    document.body.appendChild(c); this.x = c.getContext('2d');
    this._v = null;
  }
  // wanted.js hurt(): a hit from (x, z)
  hit(x, z) {
    if (x == null || z == null || !isFinite(x)) return;
    const t = this.G.time;
    for (const h of this.hits) if (Math.hypot(h.x - x, h.z - z) < 3) { h.x = x; h.z = z; h.t = t; return; }
    this.hits.push({ x, z, t });
    if (this.hits.length > 6) this.hits.shift();
  }
  // everyone after you: [{x, y, z, kind: 'foot'|'car'|'heli'|'soldier', aim}]
  list() {
    const G = this.G, W = G.wanted, me = G.brothers.me, out = this._list || (this._list = []);
    out.length = 0;
    if (W?.level) {
      for (const o of W.foot) { if (o.dead || o.gone) continue; if (Math.hypot(o.x - me.x, o.z - me.z) < 90) out.push({ x: o.x, y: o.y, z: o.z, kind: 'foot', aim: o.pose === 'aim' }); }
      for (const v of W.units) { if (v.hidden || v.dead) continue; if (Math.hypot(v.x - me.x, v.z - me.z) < 160) out.push({ x: v.x, y: v.y, z: v.z, kind: 'car', aim: false }); }
      const H = G.heli; if (H?.up && H.mode === 'police') out.push({ x: H.p.x, y: H.p.y, z: H.p.z, kind: 'heli', aim: H.sees?.(me.x, me.y + 1.5, me.z) });
    }
    const S = G.shipment;
    if (S?.active && S.me?.alive) for (const b of S.bots) if (!b.dead && b.team !== S.me.team && b.target === S.me && b.firedT > 0) out.push({ x: b.x, y: S.gy, z: b.z, kind: 'soldier', aim: true });
    for (const g of G.trevor?.guards || []) if (!g.dead && g.state === 'combat' && g.firedT > 0) out.push({ x: g.x, y: g.y, z: g.z, kind: 'soldier', aim: true });   // (v1.7.15: trevor.js)
    G.royale?.threats?.(out);   // (v1.7.22: Drop Zone, royale.js)
    return out;
  }
  update() {
    const G = this.G, t = G.time, cv = this.cv;
    this.hits = this.hits.filter(h => t - h.t < 1.6);
    const L = (G.wanted?.level || G.shipment?.active || G.royale?.active) ? this.list() : null;
    if (!this.hits.length && !L?.length) { if (this.drawn) { this.x.clearRect(0, 0, cv.width, cv.height); this.drawn = false; } return; }
    const w = innerWidth, h = innerHeight;
    if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; }
    const c = this.x; c.clearRect(0, 0, w, h); this.drawn = true;
    const cam = G.camera, me = G.brothers.me, cx = w / 2, cy = h / 2, R = Math.min(w, h) * 0.2;
    const fwd = cam.getWorldDirection(this._v || (this._v = cam.position.clone())), fa = Math.atan2(fwd.z, fwd.x);
    const vfov = cam.fov * Math.PI / 180, hfov = 2 * Math.atan(Math.tan(vfov / 2) * (w / h));
    const ang = (x, z) => wrap(Math.atan2(z - me.z, x - me.x) - fa);
    // the hits: red wedges
    for (const H of this.hits) {
      const a = ang(H.x, H.z), k = 1 - (t - H.t) / 1.6;
      c.save(); c.translate(cx, cy); c.rotate(a - Math.PI / 2);
      const g = c.createRadialGradient(0, 0, R - 14, 0, 0, R + 16);
      g.addColorStop(0, 'rgba(255,30,20,0)'); g.addColorStop(0.45, `rgba(255,30,20,${0.85 * k})`); g.addColorStop(1, 'rgba(255,30,20,0)');
      c.fillStyle = g; c.beginPath(); c.arc(0, 0, R + 16, -0.32, 0.32); c.arc(0, 0, R - 14, 0.32, -0.32, true); c.closePath(); c.fill();
      c.fillStyle = `rgba(255,60,40,${k})`; c.beginPath(); c.moveTo(R + 22, 0); c.lineTo(R + 10, -8); c.lineTo(R + 10, 8); c.closePath(); c.fill();
      c.restore();
    }
    if (!L) return;
    // the police (and soldiers): off screen, a chevron on the ring; on screen, a marker over anyone aiming at you
    const blink = Math.floor(performance.now() / 260) % 2, v = this._p || (this._p = cam.position.clone());
    let n = 0;
    for (const T of L) {
      const a = ang(T.x, T.z), off = Math.abs(a) > hfov / 2 * 0.92;
      if (!off) {
        if (!T.aim) continue;
        v.set(T.x, T.y + (T.kind === 'heli' ? 1 : 2.15), T.z).project(cam);
        if (v.z > 1) continue;
        const sx = (v.x + 1) / 2 * w, sy = (1 - v.y) / 2 * h, pulse = 0.65 + 0.35 * Math.sin(t * 12);
        c.fillStyle = `rgba(255,40,30,${pulse})`; c.strokeStyle = 'rgba(0,0,0,.6)'; c.lineWidth = 2;
        c.beginPath(); c.moveTo(sx, sy + 7); c.lineTo(sx - 8, sy - 7); c.lineTo(sx + 8, sy - 7); c.closePath(); c.stroke(); c.fill();
        continue;
      }
      if (++n > 10) break;
      const d = Math.hypot(T.x - me.x, T.z - me.z), near = 1 - Math.min(1, d / (T.kind === 'car' ? 160 : 90));
      const s = (T.aim ? 11 : 7) + near * 4, rr = R + 34;
      c.save(); c.translate(cx, cy); c.rotate(a - Math.PI / 2); c.translate(rr, 0);
      c.fillStyle = T.aim ? `rgba(255,40,30,${0.75 + 0.25 * Math.sin(t * 12)})` : blink ^ (n & 1) ? 'rgba(255,60,60,.85)' : 'rgba(70,120,255,.85)';
      c.strokeStyle = 'rgba(0,0,0,.55)'; c.lineWidth = 2;
      c.beginPath(); c.moveTo(s, 0); c.lineTo(-s * 0.6, -s * 0.8); c.lineTo(-s * 0.15, 0); c.lineTo(-s * 0.6, s * 0.8); c.closePath(); c.stroke(); c.fill();
      if (T.kind === 'heli') { c.rotate(Math.PI / 2 - a); c.fillStyle = '#fff'; c.font = '700 10px GCSans,system-ui'; c.textAlign = 'center'; c.fillText('HELI', 0, -s - 4); }
      c.restore();
    }
  }
}
