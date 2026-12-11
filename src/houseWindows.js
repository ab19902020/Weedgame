// (v1.7.21 / v1.8.2) In & out through house windows!
// - Inside any enterable building: stand at an outside-wall window and press Jump (□ / Space) or Use (△ / E)
//   to dive/climb OUT through it, bursting the glass ahead of you.
// - Outside any enterable building: stand beside a ground-floor window and press Jump (□ / Space) or Use (△ / E)
//   to smash and climb straight IN through the window into the room.
// Not prison windows (barred), casino, or Sonning's custom shell.

const REACH_IN = 1.15;   // inside distance to glass
const REACH_OUT = 1.55;  // outside distance to wall face

// Inside -> Out: the window you're standing at, or null
export function windowAt(I, IN, me) {
  const s = IN?.site, P = IN?.plan;
  if (!s || !P?.levels || s.prison || s.kind === 'casino' || s.kind === 'estate') return null;
  const [lx, ly] = I.toLocal(s, me.x, me.z), hRel = me.y - IN.floor0, li = P.levelAt(hRel + 0.3), lv = P.levels[li];
  if (!lv?.walls) return null;
  let best = null, bd = REACH_IN;
  for (const w of lv.walls) {
    if (!w.outer) continue;
    const along = w.o === 'h' ? lx : ly, across = w.o === 'h' ? ly : lx, d = Math.abs(across - w.c);
    if (d >= bd) continue;
    for (const o of w.open) {
      if (o.kind !== 'window' || o.cover || o.b - o.a < 0.45 || along < o.a - 0.15 || along > o.b + 0.15) continue;
      if (o.top - o.bot < 0.7 || o.bot > 1.45) continue;
      bd = d; best = { w, o, lv, li, along };
    }
  }
  if (!best) return null;
  const { w, o } = best, out = w.outer === 'y0' ? [0, -1] : w.outer === 'y1' ? [0, 1] : w.outer === 'x0' ? [-1, 0] : [1, 0];
  const mid = (o.a + o.b) / 2, at = w.o === 'h' ? [mid, w.c] : [w.c, mid];
  const [wx, wz] = I.toWorld(s, at[0], at[1]);
  const nx = s.ax[0] * out[0] + s.ay[0] * out[1], nz = s.ax[1] * out[0] + s.ay[1] * out[1];
  return { x: wx, z: wz, nx, nz, sill: IN.floor0 + best.lv.h + o.bot, top: IN.floor0 + best.lv.h + o.top, w: o.b - o.a, upstairs: best.lv.i > 0, site: s, d: bd };
}

// Outside -> In: nearest ground-floor window of a nearby enterable house/building
export function windowOutsideAt(I, me) {
  if (!I?.sites?.length || !me || me.inside != null) return null;
  const G = I.G;
  let best = null, bd = REACH_OUT;
  for (const s of I.sites) {
    if (!s || s.razed || s.prison || s.kind === 'casino' || s.kind === 'estate') continue;
    // Locked for-sale buyable homes must be purchased before climbing in
    if (s.buyableHome && G?.buyableHomes && !G.buyableHomes.isOwned(s.buyableHome)) continue;
    if (!s.o || !s.ax || !s.ay) continue;
    const cx = s.o[0] + s.ax[0] * s.W * 0.5 + s.ay[0] * s.D * 0.5;
    const cz = s.o[1] + s.ax[1] * s.W * 0.5 + s.ay[1] * s.D * 0.5;
    if (Math.hypot(me.x - cx, me.z - cz) > Math.max(s.W, s.D) * 0.75 + 4) continue;
    const [lx, ly] = I.toLocal(s, me.x, me.z);
    // Must be just outside the building box, not far away
    if (lx < -2.2 || lx > s.W + 2.2 || ly < -2.2 || ly > s.D + 2.2) continue;
    const P = s.plan;
    const lv = P?.levels?.[0];
    if (!lv?.walls) continue;
    for (const w of lv.walls) {
      if (!w.outer) continue;
      const along = w.o === 'h' ? lx : ly;
      const across = w.o === 'h' ? ly : lx;
      // Only match when standing on the OUTSIDE side of this outer wall
      const outSign = (w.outer === 'y0' || w.outer === 'x0') ? -1 : 1;
      const distOut = (across - w.c) * outSign;
      if (distOut < -0.25 || distOut >= bd) continue;
      for (const o of w.open) {
        if (o.kind !== 'window' || o.cover || o.b - o.a < 0.45 || along < o.a - 0.15 || along > o.b + 0.15) continue;
        if (o.top - o.bot < 0.7 || o.bot > 1.55) continue;
        bd = Math.max(0.05, distOut);
        const out = w.outer === 'y0' ? [0, -1] : w.outer === 'y1' ? [0, 1] : w.outer === 'x0' ? [-1, 0] : [1, 0];
        const mid = (o.a + o.b) / 2;
        const at = w.o === 'h' ? [mid, w.c] : [w.c, mid];
        const inLocal = [at[0] - out[0] * 0.75, at[1] - out[1] * 0.75];
        const [wx, wz] = I.toWorld(s, at[0], at[1]);
        const [inX, inZ] = I.toWorld(s, inLocal[0], inLocal[1]);
        const nx = s.ax[0] * out[0] + s.ay[0] * out[1];
        const nz = s.ax[1] * out[0] + s.ay[1] * out[1];
        best = { x: wx, z: wz, inX, inZ, nx, nz, sill: o.bot, top: o.top, site: s, d: bd };
      }
    }
  }
  return best;
}

// Inside -> Out: burst through the glass onto the street/garden
export function jumpOut(G, I, win) {
  const B = G.brothers, me = B.me, D = G.breakables?.debris;
  const wall = (win.site.door?.wall ?? 0.3) + 0.35;
  const gx = win.x + win.nx * wall, gz = win.z + win.nz * wall, gy = (win.sill + win.top) / 2;
  if (D) {
    D.burst('glass', 26, gx, gy, gz, win.nx * 4.5, 1.5, win.nz * 4.5, 2.2);
    D.burst('glass', 10, gx, gy - 0.3, gz, win.nx * 2, 0.5, win.nz * 2, 1.2);
    D.burst('splinter', 3, gx, gy, gz, win.nx * 3, 1.2, win.nz * 3, 1.5, [0.92, 0.92, 0.9]);
  }
  G.breakables?.sound?.('glass', gx, gz, 1);
  G.haptics?.rumble?.(0.55, 0.45, 160);
  me.inside = null; I.showVeg?.();
  me.x = win.x + win.nx * (wall + 0.25); me.z = win.z + win.nz * (wall + 0.25); me.y = win.sill + 0.15;
  me.heading = Math.atan2(win.nz, win.nx);
  B.vel.x = win.nx * 4.2; B.vel.z = win.nz * 4.2;
  B.cam.yaw = me.heading + Math.PI; B.cam.pitch = Math.max(B.cam.pitch ?? 0.2, 0.2);
  const PK = G.parkour;
  if (PK) { PK.stop?.(); PK.air = true; PK.airT = 0; PK.vy = 2.2; PK.peak = me.y; }
  const a = B.actor?.[B.active]; if (a) { a.x = me.x; a.y = me.y; a.z = me.z; a.heading = me.heading; }
  G.peds?.disturb?.(gx, gz, 30, 'gun');
  G.events?.emit?.('windowJump', { x: gx, z: gz, site: win.site, upstairs: win.upstairs, dir: 'out' });
}

// Outside -> In: smash & climb straight through the ground-floor window into the room
export function jumpIn(G, I, win) {
  const B = G.brothers, me = B.me, D = G.breakables?.debris, s = win.site;
  const b = I.ensure(s);
  const gx = win.x, gz = win.z, gy = b.floor0 + (win.sill + win.top) * 0.5;
  if (D) {
    D.burst('glass', 24, gx, gy, gz, -win.nx * 3.8, 1.2, -win.nz * 3.8, 2.0);
    D.burst('splinter', 3, gx, gy, gz, -win.nx * 2.5, 1.0, -win.nz * 2.5, 1.3, [0.92, 0.92, 0.9]);
  }
  G.breakables?.sound?.('glass', gx, gz, 1);
  G.haptics?.rumble?.(0.5, 0.4, 150);
  me.inside = s.id;
  I.hideVeg?.(s);
  me.x = win.inX; me.z = win.inZ; me.y = b.floor0;
  me.heading = Math.atan2(-win.nz, -win.nx);
  B.vel.x = -win.nx * 2.4; B.vel.z = -win.nz * 2.4;
  B.cam.yaw = me.heading + Math.PI; B.cam.pitch = 0.2; B.cam.dist = 2.2;
  const a = B.actor?.[B.active]; if (a) { a.x = me.x; a.y = me.y; a.z = me.z; a.heading = me.heading; }
  G.hud?.toast?.(`${s.title || s.name || 'House'} · climbed in through window`, 2.2);
  G.peds?.disturb?.(gx, gz, 25, 'gun');
  G.events?.emit?.('windowJump', { x: gx, z: gz, site: s, upstairs: false, dir: 'in' });
}
