// (v1.2) The shape of a hole a car knocks through a building's wall, and the pocket behind it the car can drive into.
// No three.js here: buildingDamage.js builds the hole's broken edges and the room behind it from these, carPhysics.js
// asks pocketContact where the car may go, the building shader (materials.js buildingBreach) cuts the same outline
// out of the façade, and the unit tests load it.
//
// A breach lives in its wall's frame: al along the wall (t = (nz, -nx)), vy up from the foot of the wall, ac out from
// the wall's face (n, outward; negative inside the building). Its outline is a ragged arch: jagged sides that wander
// in and out with height, and a broken top that sags towards the corners.

// half width of the hole at height vy on one side (side: -1 left, 1 right) — the same sums as the shader
export function jagHalfW(hw, vy, s, side) {
  return hw * (1 + 0.12 * Math.sin(vy * 5.1 + s * 40 + side * 2.1) + 0.06 * Math.sin(vy * 13.7 + s * 90 + side * 1.3));
}
// the hole's top at a point al along the wall
export function jagTop(hh, hw, al, s) {
  const q = al / Math.max(hw, 0.1);
  // An arched lintel, a diagonal shear, or a centre section collapsed in steps.
  const profile = s < 1/3 ? 1 - 0.24 * Math.min(1.4, q*q)
    : s < 2/3 ? 0.91 + Math.max(-1, Math.min(1, q)) * 0.19
    : Math.abs(q) < 0.42 ? 0.76 : 0.99;
  return hh * profile * (1 + 0.08 * Math.sin(al * 4.3 + s * 17) + 0.05 * Math.sin(al * 11.9 + s * 53));
}
// (v1.2.2) a hole blown by a rocket or a grenade, off the ground: a ragged round hole (kind 2), hw across and hh high,
// its foot y0 up the wall. Its edge at angle th round its middle, as a share of its radius:
export function blastR(th, s) { const lobes = s < 1/3 ? 2 : s < 2/3 ? 3 : 4;
  return 0.97 + 0.19 * Math.cos(th * lobes + s * 8) + 0.065 * Math.sin(th * 11 + s * 90); }
// (v1.2.9) a blast's hole is cut brick by brick, not as a smooth curve: whether a brick has gone is decided at its
// middle (stretcher bond: courses of 75 mm, bricks 225 mm long, every other course half a brick along), with a little
// of its own luck (cellHash), so the edge steps along the courses and the odd brick hangs on or has gone, as broken
// brickwork does. The building shader (materials.js breachAt) does the same sums. al along the wall, vyH up from the
// hole's foot (b.y0)
export const BRICK_L = 0.225, BRICK_H = 0.075, CELL_JIT = 0.22;
export function cellHash(i, j, s) { const x = Math.sin(i * 1.731 + j * 3.117 + s * 13.37) * 137.53; return x - Math.floor(x); }
export function brickCell(al, vyH, L = BRICK_L, H = BRICK_H) {
  const c = Math.floor(vyH / H), st = (c & 1) ? L / 2 : 0, k = Math.floor((al + st) / L);
  return [(k + 0.5) * L - st, (c + 0.5) * H, k, c];
}
// the blast's outline itself, at (al, vyH), pushed out by jit (a share of its size)
export function blastIn(b, al, vyH, jit = 0) {
  if (b.kind === 2) { const ex = al / b.hw, ey = (vyH - b.hh / 2) / (b.hh / 2); return Math.hypot(ex, ey) < blastR(Math.atan2(ey, ex), b.s) + jit; }
  const side = al >= 0 ? 1 : -1;
  return vyH > -0.6 && Math.abs(al) < jagHalfW(b.hw, vyH, b.s, side) * (1 + jit) && vyH < jagTop(b.hh, b.hw, al, b.s) * (1 + jit * 0.5);
}
// is the point (al, vy) on the wall inside the hole (or the doorway it took with it)?
export function inBreach(b, al, vy) {
  if (b.door && Math.abs(al - b.door.al) < b.door.hw && vy > -0.2 && vy < b.door.h) return true;
  if (b.kind >= 2) {
    const [ca, cv, k, c] = brickCell(al, vy - (b.y0 || 0));
    return blastIn(b, ca, cv, (cellHash(k, c, b.s) - 0.5) * CELL_JIT);
  }
  const side = al >= 0 ? 1 : -1;
  return vy > -0.6 && Math.abs(al) < jagHalfW(b.hw, vy, b.s, side) && vy < jagTop(b.hh, b.hw, al, b.s);
}
// the outline as points (al, vy), up the left side, across the top and down the right, every ~step metres
export function outline(b, step = 0.12) {
  const pts = [], s = b.s;
  if (b.kind === 2) {   // (round the blown hole, closed)
    const n = Math.max(24, Math.ceil(Math.PI * (b.hw + b.hh / 2) / step));
    for (let k = 0; k < n; k++) { const th = k / n * Math.PI * 2, r = blastR(th, s); pts.push([b.hw * r * Math.cos(th), b.y0 + b.hh / 2 + b.hh / 2 * r * Math.sin(th)]); }
    return pts;
  }
  // Trace the boundary used by collision and the façade, including overhangs at
  // a stepped lintel. Intersections are shared by the two neighbouring cells.
  const nx = Math.ceil(b.hw * 2.5 / step), ny = Math.ceil(b.hh * 1.32 / step);
  const vertex = (i,j) => [b.hw * 2.5 * (i/nx - 0.5), b.hh * 1.32 * j/ny];
  const open = (p) => Math.abs(p[0]) < jagHalfW(b.hw,p[1],s,p[0]>=0?1:-1) && p[1] < jagTop(b.hh,b.hw,p[0],s);
  const grid = Array.from({length:ny+1}, (_,j) => Array.from({length:nx+1}, (_,i) => open(vertex(i,j))));
  const points = new Map(), links = new Map();
  const edge = (i,j,di,dj) => {
    const key = (j*(nx+1)+i)*2 + dj;
    if (!points.has(key)) {
      const start = grid[j][i];
      let a=vertex(i,j), b=vertex(i+di,j+dj);
      for (let n=0; n<10; n++) {
        const mid=[(a[0]+b[0])/2,(a[1]+b[1])/2];
        if (open(mid) === start) a=mid; else b=mid;
      }
      points.set(key, [(a[0]+b[0])/2,(a[1]+b[1])/2]);
    }
    return key;
  };
  for(let j=0;j<ny;j++) for(let i=0;i<nx;i++) {
    const a=grid[j][i], b=grid[j][i+1], c=grid[j+1][i+1], d=grid[j+1][i], ends=[];
    if(a!==b) ends.push(edge(i,j,1,0));
    if(b!==c) ends.push(edge(i+1,j,0,1));
    if(c!==d) ends.push(edge(i,j+1,1,0));
    if(d!==a) ends.push(edge(i,j,0,1));
    for(let k=0;k<ends.length;k+=2) {
      const u=ends[k], v=ends[k+1];
      if(!links.has(u)) links.set(u,[]);
      if(!links.has(v)) links.set(v,[]);
      links.get(u).push(v); links.get(v).push(u);
    }
  }
  // Start at the left jamb on the ground and follow the connected opening.
  let id = [...links.keys()].filter(k=>points.get(k)[1]===0).sort((a,b)=>points.get(a)[0]-points.get(b)[0])[0];
  let previous;
  while(id !== undefined) {
    pts.push(points.get(id));
    const next=links.get(id).find(k=>k!==previous);
    previous=id; id=next;
  }
  return pts;
}

// How big a hole: from the car (width W, length L, height H, m), how squarely it hit (cosA: 1 head on) and how fast
// (closing speed, m/s). Below 8 m/s a wall takes it. Up to 13 m/s the bricks go in at bumper height; harder than that
// the car goes through, the hole as wide as it is and as tall as its roof.
export const BREACH_SPEED = 8, THROUGH_SPEED = 13;
// floats a building in a tile's colMeta (tileWorker.js): class, storey height, door x z, door normal x z, seed, front wall, wall height
export const META_N = 9;
export function breachSize(W, L, H, cosA, speed) {
  if (speed < BREACH_SPEED) return null;
  const c = Math.max(0, Math.min(1, cosA)), sA = Math.sqrt(1 - c * c);
  const eff = Math.min(W * c + L * sA * 0.55, W + 1.4);            // a glancing hit opens a longer, lower gash
  const hw = Math.max(0.55, Math.min(2.2, eff / 2 + 0.2 + (speed - BREACH_SPEED) * 0.025));
  const through = speed >= THROUGH_SPEED && c > 0.55;
  const hh = through ? Math.max(1.6, Math.min(2.45, H + 0.35 + (speed - THROUGH_SPEED) * 0.02)) : Math.min(1.05, 0.62 + (speed - BREACH_SPEED) * 0.08);
  return { hw, hh, through };
}

// How big a hole a blast at distance d (m) from a wall blows in it: power 1 a rocket, less a grenade. null if none.
export function blastSize(power, d) {
  const k = power * (1 - d / 3.2);
  if (k < 0.22) return null;
  // (v1.2.9) smaller than it was (a rocket's was near enough 4 m across and two storeys high): about the size of a
  // window at a grenade, a doorway-and-a-half at a rocket; another on the same spot opens it up further
  const hw = Math.max(0.6, Math.min(1.6, 0.55 + 0.95 * k));
  return { hw, hh: hw * 1.4 };
}

// Where a car may go once the hole is there. b: { cx, cz, nx, nz, tx, tz, hwIn, D } (D: how far in the pocket runs,
// hwIn: its half width). For a point (x, z) of the car inside the building's outline: null if the pocket has nothing
// to say about it (the building's own walls hold it), FREE if it's in the pocket, or the push [nx, nz, depth] that
// puts it back in the pocket (or back out through the wall beside the hole); a push off the room's far side carries
// the breach as a 4th element (buildingDamage.punchOut: a fast car goes on through the house).
export const FREE = Object.freeze(['free']);
export function pocketContact(b, x, z) {
  const dx = x - b.cx, dz = z - b.cz, al = dx * b.tx + dz * b.tz, ac = dx * b.nx + dz * b.nz;
  if (ac > 0.3 || -ac > b.D + 1.5 || Math.abs(al) > b.hwIn + 1.2) return null;
  const inX = b.hwIn - Math.abs(al), inZ = b.D + ac;
  if (inX >= 0 && inZ >= 0) return FREE;
  let best = null;
  const take = (nx, nz, d, back) => { if (!best || d < best[2]) best = back ? [nx, nz, d, b] : [nx, nz, d]; };
  if (inZ < 0) take(b.nx, b.nz, -inZ, true);                                 // the room's back wall (4th: the hole, a car may go on through it)
  if (inX < 0) {
    const sg = al >= 0 ? 1 : -1;
    take(-sg * b.tx, -sg * b.tz, -inX);                                      // the jamb / the room's side wall
    if (-ac < 0.45) take(b.nx, b.nz, Math.max(0, -ac) + 0.01);              // still in the wall beside the hole: out
  }
  return best;
}
