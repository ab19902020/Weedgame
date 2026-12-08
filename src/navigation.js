import { F_DRIVE, F_ONEWAY, F_ROUNDABOUT } from './network.js';

const storageKey = 'green-county-waypoint-v1';
export const distanceLabel = m => m < 402 ? Math.round(m / .9144) + ' yd' : (m / 1609.344).toFixed(1) + ' mi';

const SNAP_RADII = [120, 420, 1400, 4500, 16000];

function options(net, snap, walk) {
  const edge = snap.e, forward = edge * 2;
  const list = [{ h: forward, s: snap.s }];
  if (walk || !(net.flags[edge] & F_ONEWAY)) list.push({ h: forward + 1, s: net.len[edge] - snap.s });
  return list;
}

// Find up to `maxK` distinct nearby eligible road/walk edges, expanding across the entire island if needed
// so off-road waypoints (beaches, parks, fields, hills, resorts, sea) always connect to the main network.
function snapCandidates(net, x, z, eligible, maxK = 4) {
  const out = [];
  const used = new Set();
  const filter = e => !used.has(e) && eligible(e);
  for (const r of SNAP_RADII) {
    while (out.length < maxK) {
      const hit = net.nearest(x, z, r, filter);
      if (!hit) break;
      used.add(hit.e);
      out.push(hit);
      if (out.length === 1 && hit.d < 45) return out;
    }
    if (out.length) break;
  }
  // Extra fallback candidate further out in case the closest lane is an isolated farm/estate stub
  if (out.length === 1) {
    const backup = net.nearest(x, z, Math.max(600, out[0].d + 500), filter);
    if (backup) out.push(backup);
  }
  return out;
}

function appendSpan(add, x0, z0, x1, z1, offroad = false, stepM = 8) {
  const dist = Math.hypot(x1 - x0, z1 - z0);
  if (dist < 0.05) {
    add(x1, z1, offroad);
    return;
  }
  const steps = Math.max(1, Math.ceil(dist / stepM));
  for (let i = 1; i <= steps; i++) {
    const f = i / steps;
    add(x0 + (x1 - x0) * f, z0 + (z1 - z0) * f, offroad);
  }
}

function buildDirectOffroadRoute(me, pin) {
  const pts = [];
  let length = 0;
  const add = (x, z, offroad = true) => {
    const p = pts.at(-1), step = p ? Math.hypot(x - p.x, z - p.z) : 0;
    if (p && step < 0.01) return;
    length += step;
    pts.push({ x, z, d: length, offroad });
  };
  add(me.x, me.z, true);
  appendSpan(add, me.x, me.z, pin.x, pin.z, true, 8);
  const turns = [];
  if (length > 18) turns.push({ d: 0, cue: 'Head cross-country', name: pin.name });
  turns.push({ d: length, cue: 'Arrive', name: pin.name });
  return { pts, turns, length, offroad: true };
}

// Clip both end streets at the projected positions, and seamlessly bridge off-road starts/destinations
// (beaches, fields, coastal hotels, islands, woods) so waypoints work anywhere on the map.
export function makeRoute(net, me, pin, walk) {
  if (!me || !pin || !Number.isFinite(pin.x) || !Number.isFinite(pin.z)) return null;
  const directDist = Math.hypot(pin.x - me.x, pin.z - me.z);
  if (directDist < 18) return buildDirectOffroadRoute(me, pin);

  const eligible = e => walk ? net.walkable(e) : !!(net.flags[e] & F_DRIVE);
  const starts = net ? snapCandidates(net, me.x, me.z, eligible) : [];
  const ends = net ? snapCandidates(net, pin.x, pin.z, eligible) : [];
  if (!starts.length || !ends.length) return buildDirectOffroadRoute(me, pin);

  // When both ends are far off-road and closer to each other than to any road (e.g. walking along a beach),
  // guide directly across the sand/grass instead of detouring inland to tarmac and back.
  if (starts[0].d > 35 && ends[0].d > 35 && directDist < (starts[0].d + ends[0].d) * 0.9) {
    return buildDirectOffroadRoute(me, pin);
  }

  let best = null, bestStart = null, bestEnd = null, cost = Infinity;
  const offSpeed = walk ? 1.35 : 9;
  function consider(legs, st, en) {
    const roadCost = legs.reduce((sum, [h, a, b]) => sum + (b - a) / (walk ? 1.4 : Math.max(4, net.speed[h >> 1] / 3.6)), 0);
    const total = roadCost + (st.d + en.d) / offSpeed;
    if (total < cost) {
      best = legs;
      bestStart = st;
      bestEnd = en;
      cost = total;
    }
  }

  for (const start of starts) {
    for (const end of ends) {
      for (const a of options(net, start, walk)) {
        for (const b of options(net, end, walk)) {
          if (a.h === b.h && a.s <= b.s) {
            consider([[a.h, a.s, b.s]], start, end);
            continue;
          }
          const first = net.len[a.h >> 1] - a.s, last = b.s;
          if ((first + last) / (walk ? 1.4 : 50) + (start.d + end.d) / offSpeed >= cost) continue;
          const path = net.route(net.endNode(a.h), net.startNode(b.h), { walk });
          if (path) consider([[a.h, a.s, net.len[a.h >> 1]], ...path.map(h => [h, 0, net.len[h >> 1]]), [b.h, 0, b.s]], start, end);
        }
      }
      if (best) break;
    }
    if (best) break;
  }

  if (!best) return buildDirectOffroadRoute(me, pin);

  const pts = [], turns = [];
  let length = 0, previous;
  const add = (x, z, offroad = false) => {
    const p = pts.at(-1), step = p ? Math.hypot(x - p.x, z - p.z) : 0;
    if (p && step < 0.01) return;
    length += step;
    pts.push({ x, z, d: length, offroad });
  };

  const firstLeg = best[0];
  const roadEntry = net.at(firstLeg[0], firstLeg[1], []);
  const startGap = Math.hypot(roadEntry[0] - me.x, roadEntry[2] - me.z);
  if (startGap > 7) {
    add(me.x, me.z, true);
    appendSpan(add, me.x, me.z, roadEntry[0], roadEntry[2], true, 8);
    if (startGap > 24) turns.push({ d: length, cue: 'Join road', name: net.roadName(firstLeg[0] >> 1) });
  }

  for (const [h, a, b] of best) {
    if (b - a < 0.01) continue;
    const e = h >> 1, s = net.pstart[e], n = net.pcount[e], reversed = h & 1;
    const first = net.at(h, a, []), last = net.at(h, b, []);
    if (previous) {
      const angle = Math.atan2(previous[3] * first[4] - previous[4] * first[3], previous[3] * first[3] + previous[4] * first[4]);
      const circle = !!(net.flags[e] & F_ROUNDABOUT);
      const cue = circle && !previous.circle ? 'Enter roundabout' : !circle && previous.circle ? 'Exit roundabout' :
        !circle && Math.abs(angle) > 0.60 ? (Math.abs(angle) > 2.7 ? 'Turn around' : angle > 0 ? 'Turn right' : 'Turn left') : '';
      if (cue) turns.push({ d: length, cue, name: net.roadName(e) });
    }
    add(first[0], first[2], false);
    for (let k = 0; k < n; k++) {
      const j = s + (reversed ? n - 1 - k : k), d = reversed ? net.len[e] - net.cum[j] : net.cum[j];
      if (d > a && d < b) add(net.pts[j * 3], net.pts[j * 3 + 2], false);
    }
    add(last[0], last[2], false);
    previous = last;
    previous.circle = !!(net.flags[e] & F_ROUNDABOUT);
  }

  if (!pts.length) add(bestEnd.x, bestEnd.z, false);

  const lastPt = pts.at(-1);
  const endGap = Math.hypot(pin.x - lastPt.x, pin.z - lastPt.z);
  if (endGap > 5) {
    if (endGap > 20) turns.push({ d: length, cue: 'Head off-road', name: pin.name });
    appendSpan(add, lastPt.x, lastPt.z, pin.x, pin.z, true, 8);
  }

  turns.push({ d: length, cue: 'Arrive', name: pin.name });
  return { pts, turns, length, hasOffroad: startGap > 7 || endGap > 5 };
}

export class Navigation {
  constructor(net) {
    this.net = net;
    this.pin = null;
    try {
      const p = JSON.parse(localStorage.getItem(storageKey));
      if (p && Number.isFinite(p.x) && Number.isFinite(p.z) && typeof p.name === 'string') this.pin = p;
    } catch {}
  }

  set(pin) {
    this.pin = pin;
    this.route = null;
    this.anchor = null;
    this.progress = 0;
    try {
      if (pin) localStorage.setItem(storageKey, JSON.stringify(pin));
      else localStorage.removeItem(storageKey);
    } catch {}
  }

  update(me) {
    if (!this.pin) return;
    const walk = !me.vehicle, now = performance.now();
    const plan = () => {
      this.route = makeRoute(this.net, me, this.pin, walk);
      this.progress = 0;
      this.walk = walk;
      this.anchor = { x: me.x, z: me.z };
      this.planned = now;
    };
    if (!this.anchor || this.walk !== walk || (!this.route && now - this.planned > 2000 && Math.hypot(me.x - this.anchor.x, me.z - this.anchor.z) > 15)) {
      plan();
    }
    if (!this.route) return;
    let best = Infinity, along = 0, onOffroadSeg = false;
    const { pts, length } = this.route;
    for (let i = 1; i < pts.length; i++) {
      const a = pts[i - 1], b = pts[i], dx = b.x - a.x, dz = b.z - a.z;
      const denom = dx * dx + dz * dz;
      const t = denom > 1e-6 ? Math.max(0, Math.min(1, ((me.x - a.x) * dx + (me.z - a.z) * dz) / denom)) : 0;
      const gap = Math.hypot(me.x - a.x - t * dx, me.z - a.z - t * dz);
      if (gap < best) {
        best = gap;
        along = a.d + t * (b.d - a.d);
        onOffroadSeg = !!(a.offroad || b.offroad);
      }
    }
    const maxGap = onOffroadSeg ? (walk ? 65 : 110) : (walk ? 18 : 30);
    if (best > maxGap && pts.length > 1 && now - this.planned > 2500) {
      plan();
      return;
    }
    this.progress = along;
    const end = pts.at(-1);
    const arriveR = walk ? 10 : 15;
    if (
      Math.hypot(me.x - this.pin.x, me.z - this.pin.z) < arriveR ||
      (length - along < 12 && Math.hypot(me.x - end.x, me.z - end.z) < 12)
    ) {
      this.set(null);
      return 'Waypoint reached';
    }
  }

  instruction() {
    if (!this.pin) return '';
    if (!this.route) return 'Head towards ' + (this.pin.name || 'waypoint');
    const turn = this.route.turns.find(t => t.d > this.progress + 3) || this.route.turns.at(-1);
    return turn.cue + ' in ' + distanceLabel(Math.max(0, turn.d - this.progress)) + (turn.name ? ' · ' + turn.name : '');
  }

  draw(c, X, Z, unit = 1, rotation = 0) {
    if (!this.pin) return;
    c.save();
    if (this.route) {
      const pts = this.route.pts;
      const col = this.colour || '#5df4c2';
      c.lineJoin = c.lineCap = 'round';

      // Continuous dark casing beneath both road and off-road route legs
      c.beginPath();
      let started = false;
      for (let i = 1; i < pts.length; i++) {
        const a = pts[i - 1], b = pts[i];
        if (b.d < this.progress) continue;
        if (!started) {
          const span = Math.max(1e-4, b.d - a.d);
          const t = Math.max(0, Math.min(1, (this.progress - a.d) / span));
          c.moveTo(X(a.x + t * (b.x - a.x)), Z(a.z + t * (b.z - a.z)));
          started = true;
        }
        c.lineTo(X(b.x), Z(b.z));
      }
      c.strokeStyle = '#173a39';
      c.lineWidth = 7 * unit;
      c.stroke();

      // Road segments solid, off-road / beach segments crisp dashed
      let segOff = null;
      const flush = () => {
        if (segOff === null) return;
        c.setLineDash(segOff ? [7 * unit, 6 * unit] : []);
        c.strokeStyle = col;
        c.lineWidth = 4 * unit;
        c.stroke();
      };
      for (let i = 1; i < pts.length; i++) {
        const a = pts[i - 1], b = pts[i];
        if (b.d < this.progress) continue;
        const isOff = !!b.offroad;
        const span = Math.max(1e-4, b.d - a.d);
        const t = segOff === null ? Math.max(0, Math.min(1, (this.progress - a.d) / span)) : 0;
        const sx = X(a.x + t * (b.x - a.x)), sz = Z(a.z + t * (b.z - a.z));
        if (segOff !== isOff) {
          flush();
          c.beginPath();
          c.moveTo(sx, sz);
          segOff = isOff;
        }
        c.lineTo(X(b.x), Z(b.z));
      }
      flush();
      c.setLineDash([]);
    }
    const x = X(this.pin.x), z = Z(this.pin.z);
    c.translate(x, z); c.rotate(rotation); c.scale(unit, unit); c.fillStyle = '#30414f'; c.strokeStyle = '#fff4c6'; c.lineWidth = 2;
    c.beginPath(); c.moveTo(0, 0); c.bezierCurveTo(-2, -4, -9, -9, -9, -14); c.arc(0, -14, 9, Math.PI, 0); c.bezierCurveTo(9, -9, 2, -4, 0, 0); c.fill(); c.stroke();
    c.strokeStyle = '#ffde88'; c.lineWidth = 2; c.strokeRect(-3.6, -17.6, 7.2, 7.2); c.fillStyle = '#ffde88'; c.fillRect(-3.6, -17.6, 3.6, 3.6); c.fillRect(0, -14, 3.6, 3.6); c.restore();
  }
}
