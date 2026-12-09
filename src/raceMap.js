// The race on the minimap and the Road Atlas (hud.js), in the style of the big open-world racers:
//   the route ahead as a glowing ribbon (dark edge, bright core, a white centre line), the next checkpoints as
//   numbered badges (the next one big and pulsing, with a ring sweeping out from it, the two after small), the
//   finish as a chequered flag, and the other cars as dots in their own paint.
// Coordinates: the minimap draws in world units through a rotated, scaled context (X/Z identity, 1/scale per px);
// the atlas passes X(), Z() to screen pixels. Both go through `P` here.
const TAU = Math.PI * 2;
const hex = n => '#' + (n >>> 0).toString(16).padStart(6, '0').slice(-6);
const idx = (V, i) => V.loop ? ((i % V.n) + V.n) % V.n : Math.max(0, Math.min(V.n - 1, i));

// the chequered flag, drawn upright at (0,0) in a context already scaled to pixels
function chequerFlag(c, r) {
  c.lineCap = 'round'; c.strokeStyle = '#1b1d20'; c.lineWidth = r * 0.22;
  c.beginPath(); c.moveTo(-r * 0.55, r * 0.95); c.lineTo(-r * 0.55, -r * 0.95); c.stroke();
  const w = r * 1.3, h = r * 0.95, n = 4, m = 3, x0 = -r * 0.5, y0 = -r * 0.95;
  for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) {
    c.fillStyle = (i + j) % 2 ? '#15171a' : '#ffffff';
    const wave = Math.sin(i * 0.9 + performance.now() / 260) * r * 0.06;
    c.fillRect(x0 + i * w / n, y0 + j * h / m + wave, w / n + 0.4, h / m + 0.4);
  }
}
// a numbered checkpoint badge, drawn upright at (0,0) in pixels
function badge(c, r, text, main, pulse) {
  if (main) {
    // a ring sweeping out from it
    const k = (performance.now() / 1100) % 1;
    c.beginPath(); c.arc(0, 0, r * (1 + k * 1.4), 0, TAU); c.lineWidth = r * 0.22 * (1 - k); c.strokeStyle = `rgba(80,225,255,${(0.75 * (1 - k)).toFixed(3)})`; c.stroke();
  }
  const g = c.createLinearGradient(0, -r, 0, r);
  g.addColorStop(0, main ? '#5df0ff' : '#e8f6fb'); g.addColorStop(1, main ? '#0a86d6' : '#8fb3c4');
  c.beginPath(); c.arc(0, 0, r * (main ? 1 + pulse * 0.08 : 1), 0, TAU);
  c.fillStyle = g; c.fill(); c.lineWidth = r * 0.2; c.strokeStyle = '#08202c'; c.stroke();
  c.lineWidth = r * 0.1; c.strokeStyle = 'rgba(255,255,255,0.9)'; c.stroke();
  c.fillStyle = main ? '#ffffff' : '#0b2a38'; c.font = `italic 900 ${Math.round(r * (text.length > 1 ? 1.05 : 1.25))}px GCSans,system-ui`;
  c.textAlign = 'center'; c.textBaseline = 'middle';
  if (main) { c.lineWidth = r * 0.16; c.strokeStyle = 'rgba(4,40,70,0.8)'; c.strokeText(text, 0, r * 0.06); }
  c.fillText(text, 0, r * 0.06);
}

// draw the race: c the context, P(x, z) -> [px, pz] (or identity), px: size of a screen pixel in context units,
// rot: the minimap's rotation (badges are drawn upright), span: how far along the route to draw (line points)
export function drawRace(c, race, { P = (x, z) => [x, z], px = 1, rot = 0, ahead = 160, behind = 10, whole = false } = {}) {
  const V = race.V, me = race.me, n = V.n, t = performance.now() / 1000;
  if (V.type === 'p2p') {
    // an A to B: no set route (the sat nav's is drawn under this), just the finish flag and the others
    const [x, z] = P(V.dest.x, V.dest.z), kk = (t / 1.1) % 1;
    c.save(); c.translate(x, z); c.rotate(rot); c.scale(px, px);
    c.beginPath(); c.arc(0, 0, 13 * (1 + kk * 1.3), 0, TAU); c.lineWidth = 2.6 * (1 - kk); c.strokeStyle = `rgba(255,214,80,${(0.8 * (1 - kk)).toFixed(3)})`; c.stroke();
    c.beginPath(); c.arc(0, 0, 13, 0, TAU); c.fillStyle = 'rgba(255,255,255,0.92)'; c.fill(); c.lineWidth = 2; c.strokeStyle = '#08202c'; c.stroke();
    chequerFlag(c, 8.5); c.restore();
    cars(c, race, P, px); return;
  }
  // ---- the route: a glowing ribbon
  const from = whole ? 0 : me.i - behind, to = whole ? (V.loop ? n : n - 1) : me.i + ahead;
  c.save(); c.lineJoin = c.lineCap = 'round';
  c.beginPath();
  for (let k = from, first = true; k <= to; k += 2) { const j = idx(V, k), [x, z] = P(V.X[j], V.Z[j]); first ? c.moveTo(x, z) : c.lineTo(x, z); first = false; }
  if (whole && V.loop) c.closePath();
  c.lineWidth = 11 * px; c.strokeStyle = 'rgba(6,14,28,0.55)'; c.stroke();
  c.lineWidth = 7 * px; c.strokeStyle = '#ff7a1e'; c.stroke();
  c.lineWidth = 3.2 * px; c.strokeStyle = '#ffd04a'; c.stroke();
  c.setLineDash([6 * px, 9 * px]); c.lineDashOffset = -t * 30 * px; c.lineWidth = 1.2 * px; c.strokeStyle = 'rgba(255,255,255,0.9)'; c.stroke(); c.setLineDash([]);
  c.restore();
  // ---- the checkpoints: the next three (all of them on the whole map), the finish as a chequered flag
  const cps = V.checkpoints, lastLap = me.lap === V.laps - 1, pulse = 0.5 + 0.5 * Math.sin(t * 5);
  const list = [];
  if (whole) cps.forEach((ci, k) => { if (k >= me.cp || !V.loop) list.push([ci, k]); });
  else for (let k = me.cp; k < Math.min(cps.length, me.cp + 3); k++) list.push([cps[k], k]);
  for (let q = list.length - 1; q >= 0; q--) {
    const [ci, k] = list[q], [x, z] = P(V.X[ci], V.Z[ci]), main = k === me.cp, finish = k === cps.length - 1 && (lastLap || !V.loop);
    c.save(); c.translate(x, z); c.rotate(rot); c.scale(px, px);
    if (finish) {
      if (main) { const kk = (t / 1.1) % 1; c.beginPath(); c.arc(0, 0, 12 * (1 + kk * 1.3), 0, TAU); c.lineWidth = 2.6 * (1 - kk); c.strokeStyle = `rgba(255,214,80,${(0.8 * (1 - kk)).toFixed(3)})`; c.stroke(); }
      c.beginPath(); c.arc(0, 0, main ? 12 : 9, 0, TAU); c.fillStyle = 'rgba(255,255,255,0.92)'; c.fill(); c.lineWidth = 2; c.strokeStyle = '#08202c'; c.stroke();
      chequerFlag(c, main ? 8 : 6);
    } else badge(c, main ? 11 : 7, String(k + 1), main, pulse);
    c.restore();
  }
  cars(c, race, P, px);
}
// the other cars, in their own paint
function cars(c, race, P, px) {
  const me = race.me;
  for (const r of race.racers) {
    if (r === me || !r.v || r.v.hidden) continue;
    const [x, z] = P(r.v.x, r.v.z);
    c.beginPath(); c.arc(x, z, 4.2 * px, 0, TAU); c.fillStyle = hex(r.v.paint ?? 0xffffff); c.fill(); c.lineWidth = 1.6 * px; c.strokeStyle = '#ffffff'; c.stroke();
  }
}
