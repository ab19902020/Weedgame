// Racing feel helpers (v0.56): small pure functions shared by the input, the car physics, the racing drivers and the
// race screen, kept here so the unit tests (tools/test/unit/race-feel.test.mjs) can pin them down.
const clamp = (x, a, b) => x < a ? a : x > b ? b : x;

// a first-order low-pass with time constant tau (s): frame-rate independent
export const lowPass = (prev, x, dt, tau) => tau <= 0 ? x : dt <= 0 ? prev : prev + (x - prev) * (1 - Math.exp(-dt / tau));

// a stick or tilt deadzone with the rest of the travel rescaled to 0..1, then a gentle expo (k = 0 linear, 1 cubic):
// small movements are fine corrections, the edge is still full lock
export function shapeAxis(x, dead = 0.08, k = 0.35) {
  const a = Math.abs(x); if (a <= dead) return 0;
  const t = Math.min(1, (a - dead) / (1 - dead));
  return Math.sign(x) * ((1 - k) * t + k * t * t * t);
}

// the "1-euro" filter (Casiez et al.), for tilt: heavy smoothing when the phone is held still (no sensor jitter in the
// wheel), almost none when it's turned quickly (no lag in a swerve). State object carried between calls.
export function oneEuro(st, x, dt, minCut = 1.2, beta = 0.6, dCut = 1.0) {
  if (st.x == null || !(dt > 0)) { st.x = x; st.dx = 0; return x; }
  const a = cut => { const r = 2 * Math.PI * cut * dt; return r / (r + 1); };
  const dx = (x - st.x) / dt; st.dx += (dx - st.dx) * a(dCut);
  const c = minCut + beta * Math.abs(st.dx);
  st.x += (x - st.x) * a(c);
  return st.x;
}

// how much a wall's friction takes off a car scraping it: a glancing touch (the car moving mostly along the wall)
// slides along it keeping its speed, a square hit still stops it. vn: closing speed into the wall (< 0), vt: speed
// along it. Returns the Coulomb coefficient for the contact impulse.
export function wallFriction(vn, vt) {
  const ang = Math.atan2(Math.abs(vn), Math.abs(vt) + 1e-6);     // 0 sliding along it .. pi/2 straight into it
  const k = clamp((ang - 0.2) / (0.75 - 0.2), 0, 1);           // under ~11 degrees glancing, over ~43 square on
  return 0.08 + (0.35 - 0.08) * k * k * (3 - 2 * k);
}
// and its bounce: a glancing hit springs the car off the wall a little (so it doesn't grind along stuck to it)
export const wallBounce = (vn, vt) => { const g = 1 - (wallFriction(vn, vt) - 0.08) / 0.27; return 0.12 + 0.13 * g; };

// grip coming back after the handbrake is let go: from the locked rear's 0.42 up to full over about a third of a
// second, so a handbrake slide hooks up smoothly instead of snapping straight
export const handbrakeRecover = (g, dt, held) => held ? 0.42 : Math.min(1, g + dt * (1 - 0.42) / 0.35);

// rubber-banding for the racing drivers: a smooth catch-up when well behind you and a lift when well ahead, never more
// than 5% either way (and never above what the corners allow: the pace scales the line's speed profile, which the
// grip already caps). gap: rival's progress minus yours (m).
// ((v1.7.5) the lift when ahead only 2% now: a rival that got away from you held back for you to catch it)
export const rubberBand = gap => gap < 0 ? 1 - 0.05 * Math.tanh(gap / 220) : 1 - 0.02 * Math.tanh(gap / 260);

// (v1.6.5) a race rival's engine: its tier's (a Champion's car pulls about 14% harder than yours, a Rookie's a little
// less), more again when it has dropped behind you (up to +9% at ~250 m back), and only a touch less when it leads
// you, so a good lap is needed to beat the top tiers and a mistake gets punished. gap: its progress minus yours (m)
export const aiPower = (skill, gap) => (1 + (skill - 1) * 1.2) * (gap < 0 ? 1 + 0.09 * Math.tanh(-gap / 160) : 1 - 0.025 * Math.tanh(gap / 200));
// and its tyres: a Champion's about 6% grippier than yours, a Rookie's about 3% less; a touch more when well behind
export const aiGrip = (skill, gap) => (1 + (skill - 1) * 0.5) * (gap < 0 ? 1 + 0.025 * Math.tanh(-gap / 200) : 1);

// clamp frame dt spikes so physics and racing AI never receive huge steps during a hitch
export function clampDt(dt, maxDt = 0.05) {
  return !(dt > 0) ? 0 : dt > maxDt ? maxDt : dt;
}

// did a car going from (px, pz) to (x, z) this frame pass through a checkpoint? A gate is the line across the road at
// line point i (perpendicular to the line there), as wide as the road and a margin each side; crossing it forwards
// counts wherever along the gate (at any speed: it's a swept segment test, not a radius), and so does being right at it.
export function crossedGate(V, i, px, pz, x, z, margin = 6) {
  const n = V.n, a = V.loop ? (i - 1 + n) % n : Math.max(0, i - 1), b = V.loop ? (i + 1) % n : Math.min(n - 1, i + 1);
  let tx = V.X[b] - V.X[a], tz = V.Z[b] - V.Z[a]; const l = Math.hypot(tx, tz) || 1; tx /= l; tz /= l;
  const hw = (V.HW[i] || 4) + margin, gx = V.X[i], gz = V.Z[i];
  const prox = (V.HW[i] || 4) + 3;
  const s0 = (px - gx) * tx + (pz - gz) * tz, s1 = (x - gx) * tx + (z - gz) * tz;     // along the line (behind < 0)
  const l1 = -(x - gx) * tz + (z - gz) * tx;
  if (!V.mx && Math.hypot(x - gx, z - gz) < prox) return true;
  // Swept plane crossing: handles arbitrary high-speed frame steps (even during a hitch) and starting right on the plane
  if (s0 <= 0 && s1 >= 0 && s1 > s0) {
    const f = s0 / (s0 - s1), l0 = -(px - gx) * tz + (pz - gz) * tx, lc = l0 + (l1 - l0) * f;
    if (Math.abs(lc) <= hw) return true;
  }
  // Swept segment-to-gate proximity: catches a high-speed pass starting on or behind the gate plane
  // whose segment cuts through the gate disc without triggering on cars already past it or driving backwards.
  const dx = x - px, dz = z - pz, seg2 = dx * dx + dz * dz;
  if (!V.mx && seg2 > 1e-6 && (dx * tx + dz * tz) > 0 && s0 <= 0) {
    const t = clamp(((gx - px) * dx + (gz - pz) * dz) / seg2, 0, 1);
    const cx = px + dx * t, cz = pz + dz * t;
    if ((cx - gx) * (cx - gx) + (cz - gz) * (cz - gz) < prox * prox) return true;
  }
  return false;
}

// Swept checkpoint test combining segment-gate intersection with bounded on-route pass fallback
export function checkSweptCheckpoint(V, me, px, pz, x, z) {
  const cpi = V.checkpoints[me.cp];
  if (crossedGate(V, cpi, px, pz, x, z)) return true;
  const past = V.loop ? ((me.i - cpi) % V.n + V.n) % V.n : me.i - cpi;
  return past > 0 && past < 40 && me.off < (V.HW[me.i] || 4) + 14;
}

// a race's view of the town: what happens to each vehicle when a race clears the streets. 'keep' the racers, yours,
// the brothers' own cars and anything parked off the route; 'remove' ordinary moving traffic; 'hide' (until it's
// over) the services, buses and cabs, and any car parked on the racing line itself.
export function clearAction(o, keep, onLine) {
  if (keep.has(o) || o.player || o.owner || o.free || o.hidden || o.racer) return 'keep';
  if (o.parked && (o.kind === 'parked' || !o.persistent)) return onLine ? 'hide' : 'keep';
  if ((o.kind === 'traffic' || o.retiredCrew) && !o.persistent && !o.busData) return 'remove';
  return 'hide';
}
// is (x, z) on the racing line (within the road's half-width plus a margin of a line point)? Coarse grid, built once
export function lineIndex(V, cell = 40) {
  const m = new Map();
  for (let i = 0; i < V.n; i++) { const k = Math.floor(V.X[i] / cell) + ',' + Math.floor(V.Z[i] / cell); let a = m.get(k); if (!a) m.set(k, a = []); a.push(i); }
  return { cell, m };
}
export function onLine(V, L, x, z, margin = 1.5) {
  const cx = Math.floor(x / L.cell), cz = Math.floor(z / L.cell);
  for (let dx = -1; dx <= 1; dx++) for (let dz = -1; dz <= 1; dz++) {
    const a = L.m.get((cx + dx) + ',' + (cz + dz)); if (!a) continue;
    for (const i of a) { const r = (V.HW[i] || 4) + margin; if ((V.X[i] - x) ** 2 + (V.Z[i] - z) ** 2 < r * r) return true; }
  }
  return false;
}

// slipstream strength 0..1 behind a car: within 4..24 m behind it and inside its wake (wider further back)
// (v1.6.1) the slingshot: tucked into a tow long enough to charge it (`charge`, 0..1), pull out of it with the car still
// close (`a` metres ahead of you along your heading, `l` across: alongside or just behind it, out of its wake to one
// side) and it pays out, as strong as the charge; dropping back out of the tow pays nothing
export const SLING_T = 1.6;
export function slingOut(a, l, charge) { return charge > 0.45 && a > -3 && a < 14 && Math.abs(l) > 1.1 ? charge : 0; }

export function draftFactor(a, l) {
  if (a < 4 || a > 24) return 0;
  const w = 1.2 + (a - 4) * 0.045;
  if (Math.abs(l) > w) return 0;
  return (1 - (a - 4) / 20) * (1 - (Math.abs(l) / w) ** 2);
}

// (v0.96) keeping the field together rival against rival: a little quicker (up to 3.5%) when a long way behind the car
// in front, so a rival dropped by the one ahead closes back up and races it. gapAhead: metres to the car in front.
export const packBand = gapAhead => 1 + 0.035 * Math.tanh(Math.max(0, gapAhead - 30) / 160);

// (v0.96) how good a generated circuit is to race (lower is better): how much of it runs back down roads it has
// already used (head-on reuse), its about-turns, and how far its length is from about 3.2 km. line: [[x, y, z, hw]]
export function layoutScore(line, length) {
  const P = line, n = P.length, cell = 10, m = new Map();
  for (let i = 0; i < n; i++) { const k = Math.floor(P[i][0] / cell) + ',' + Math.floor(P[i][2] / cell); let a = m.get(k); if (!a) m.set(k, a = []); a.push(i); }
  let reuse = 0, probes = 0;
  for (let i = 0; i < n; i += 2) {
    probes++; const p = P[i], cx = Math.floor(p[0] / cell), cz = Math.floor(p[2] / cell); let hit = false;
    for (let dx = -1; dx <= 1 && !hit; dx++) for (let dz = -1; dz <= 1 && !hit; dz++) for (const j of m.get((cx + dx) + ',' + (cz + dz)) || []) {
      const di = Math.min(Math.abs(i - j), n - Math.abs(i - j));
      if (di > 30 && (P[j][0] - p[0]) ** 2 + (P[j][2] - p[2]) ** 2 < 49) { hit = true; break; }
    }
    if (hit) reuse++;
  }
  let rev = 0;
  for (let i = 3; i + 3 < n; i += 2) {
    const h1 = Math.atan2(P[i][2] - P[i - 3][2], P[i][0] - P[i - 3][0]), h2 = Math.atan2(P[i + 3][2] - P[i][2], P[i + 3][0] - P[i][0]);
    if (Math.abs(Math.atan2(Math.sin(h2 - h1), Math.cos(h2 - h1))) > 2.1) rev++;
  }
  return reuse / Math.max(1, probes) * 12 + rev * 0.8 + Math.abs(Math.log(Math.max(1, length) / 3200)) * 2;
}
