// (v1.7.21) Out through the window. In any building you can walk into, stand at a window in an outside wall and it's
// "Jump out of the window": Cal goes through it, the glass bursting out ahead of him in a shower, and he's out on the
// side of the building, falling from that floor's sill (parkour.js has him from there: a ground-floor window's a hop
// down, from upstairs he lands in a roll, and from higher than that it hurts). The family, the shop, whoever: left
// behind. Not out of a prison's windows (barred), nor the casino's or Sonning's (their own buildings).
//
// The windows are the plan's own (interiorPlan.js lv.walls: an outside wall's openings of kind 'window'), so the one
// you see from inside is the one you go through.

const REACH = 0.85;   // (how close to the glass: within this of the wall's face, and along it within the opening)

// the window you're at, in the building you're in, or null
export function windowAt(I, IN, me) {
  const s = IN?.site, P = IN?.plan; if (!s || !P?.levels || s.prison || s.kind === 'casino' || s.kind === 'estate') return null;
  const [lx, ly] = I.toLocal(s, me.x, me.z), hRel = me.y - IN.floor0, li = P.levelAt(hRel + 0.3), lv = P.levels[li];
  if (!lv?.walls) return null;
  let best = null, bd = REACH;
  for (const w of lv.walls) {
    if (!w.outer) continue;
    const along = w.o === 'h' ? lx : ly, across = w.o === 'h' ? ly : lx, d = Math.abs(across - w.c);
    if (d >= bd) continue;
    for (const o of w.open) {
      if (o.kind !== 'window' || o.cover || o.b - o.a < 0.45 || along < o.a + 0.1 || along > o.b - 0.1) continue;
      if (o.top - o.bot < 0.7 || o.bot > 1.4) continue;   // (a high little window, a skylight: not one you get through)
      bd = d; best = { w, o, lv, li, along };
    }
  }
  if (!best) return null;
  // outward, in the plan's frame: the front (y0) is -y, the back (y1) +y, the sides -x and +x
  const { w, o } = best, out = w.outer === 'y0' ? [0, -1] : w.outer === 'y1' ? [0, 1] : w.outer === 'x0' ? [-1, 0] : [1, 0];
  const mid = (o.a + o.b) / 2, at = w.o === 'h' ? [mid, w.c] : [w.c, mid];
  const [wx, wz] = I.toWorld(s, at[0], at[1]);
  const nx = s.ax[0] * out[0] + s.ay[0] * out[1], nz = s.ax[1] * out[0] + s.ay[1] * out[1];
  return { opening:o, x: wx, z: wz, nx, nz, sill: IN.floor0 + best.lv.h + o.bot, top: IN.floor0 + best.lv.h + o.top, w: o.b - o.a, upstairs: best.lv.i > 0, site: s, d: bd };
}

// through it: the glass out ahead of him, and him out after it
export function jumpOut(G, I, win) {
  const B = G.brothers, me = B.me, D = G.breakables?.debris;
  const wall = (win.site.door?.wall ?? 0.3) + 0.35;   // (out past the outside face of the wall)
  const gx = win.x + win.nx * wall, gz = win.z + win.nz * wall, gy = (win.sill + win.top) / 2;
  // the pane bursting outwards, the frame's splinters with it
  const fresh=!win.opening?.broken;
  if(win.opening){
    win.opening.broken=true;
    win.opening.removePane?.();
    delete win.opening.removePane;
  }
  if (D && fresh) {
    for(let j=-2;j<=2;j++){
      const offset=j*Math.min(.21,win.w*.18);
      D.burst('glass',4,gx-win.nz*offset,gy+.18*Math.cos(j),gz+win.nx*offset,
        win.nx*3-win.nz*j,1.8-.22*Math.abs(j),win.nz*3+win.nx*j,1.15);
    }
    D.burst('glass', 26, gx, gy, gz, win.nx * 4.5, 1.5, win.nz * 4.5, 2.2);
    D.burst('glass', 10, gx, gy - 0.3, gz, win.nx * 2, 0.5, win.nz * 2, 1.2);
    D.burst('splinter', 3, gx, gy, gz, win.nx * 3, 1.2, win.nz * 3, 1.5, [0.92, 0.92, 0.9]);
  }
  if(fresh) G.breakables?.sound?.('glass', gx, gz, 1);
  G.haptics?.rumble?.(0.55, 0.45, 160);
  // out he goes: from the sill, moving outwards and up a little, as if he'd dived through it
  me.inside = null; I.showVeg?.();
  me.x = win.x + win.nx * (wall + 0.25); me.z = win.z + win.nz * (wall + 0.25); me.y = win.sill + 0.15;
  me.heading = Math.atan2(win.nz, win.nx);
  B.vel.x = win.nx * 4.2; B.vel.z = win.nz * 4.2;
  B.cam.yaw = me.heading + Math.PI; B.cam.pitch = Math.max(B.cam.pitch ?? 0.2, 0.2);
  const PK = G.parkour;
  if (PK) { PK.stop?.(); PK.air = true; PK.airT = 0; PK.vy = 2.2; PK.peak = me.y; }
  const a = B.actor?.[B.active]; if (a) { a.x = me.x; a.y = me.y; a.z = me.z; a.heading = me.heading; }
  // (anyone who saw that: the neighbours hear the glass go)
  if(fresh) G.peds?.disturb?.(gx, gz, 30, 'gun');
  G.events?.emit?.('windowJump', { x: gx, z: gz, site: win.site, upstairs: win.upstairs });
}
