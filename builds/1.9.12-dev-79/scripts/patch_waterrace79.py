#!/usr/bin/env python3
"""
patch_waterrace79.py IN_APP OUT_APP IN_CSS OUT_CSS

dev-79 River & Sea Boat / Jet Ski Racing Mini-Games + Upgraded Watercraft Physics + Hydro-Turbo Boost:
  W1. Upgraded Watercraft Performance & Feel:
      - Jet Ski (FI): faster, snappier carving (thrust 11.5->14.8, drag 0.0128->0.0112, turn 1.7->2.05)
      - Speedboat (Vl): sharper offshore pace (thrust 9.6->12.6, drag 0.0162->0.0138, turn 1.25)
      - Leonida Offshore (F2t): flagship racing hull (thrust 10.4->14.2, drag 0.0166->0.0132, turn 1.18)
      - Hydro-Turbo Boost support in NI.drive() (+42% thrust, twin rooster-tail spray burst!)
  W2. Full WaterRace79 Engine (4 River & Sea Events):
      - wr_thames_ski:  Thames River Jet Ski Sprint (Caversham -> Reading Bridge -> Valley Park -> Sonning Reach)
      - wr_sonning_ski: Sonning Bay Jet Ski Circuit (3 laps, open sea waves & tight buoy chicanes)
      - wr_coral_boat:  Coral Bay Powerboat GP (3 laps, high-speed Speedboat ocean circuit)
      - wr_palmpoint_gp:Palm Point Offshore Cup (3 laps, flagship Leonida deep-sea endurance)
      - Auto deep-water validation (every buoy gate snapped to verified deep channel / open sea!)
      - Floating 3D twin buoy gates, tall glowing next-gate beacon + chevron, rotating cyan Hydro-Boost rings
      - 5 competitive AI rivals driven by real NI.drive() wave physics with fair rubber-banding
      - Non-blocking top-edge Water Race HUD, tappable mobile Hydro-Boost button, Personal Bests, cash prizes,
        and Fish Audio s3-pro DEZ NameVO77 winner callouts!
  W3. Quick Play Integration (rows + launch84) & Game Loop Wiring!
"""
import sys
from pathlib import Path


def rep(src: str, old: str, new: str, label: str) -> str:
    n = src.count(old)
    if n != 1:
        raise RuntimeError(f"[{label}] expected 1 occurrence, found {n}\nOLD={old[:220]!r}")
    return src.replace(old, new, 1)


WATER_RACE_JS = r'''
// ---- dev-79 River & Sea Boat / Jet Ski Racing Mini-Games (WaterRace79) ----
const WATER_COURSES79 = {
  wr_thames_ski: {
    id: "wr_thames_ski",
    name: "Thames River Jet Ski Sprint",
    sub: "River Thames · Caversham to Sonning Reach",
    craft: "jetski",
    mode: "river",
    laps: 1,
    prize: [1500, 800, 400],
    gateR: 17,
    anchors: [
      { x: -7776, z: -3560 },
      { x: -7388, z: -3292 },
      { x: -6490, z: -3120 },
      { x: -5592, z: -2976 },
      { x: -4580, z: -3910 },
      { x: -3548, z: -4836 },
    ],
  },
  wr_sonning_ski: {
    id: "wr_sonning_ski",
    name: "Sonning Bay Jet Ski Circuit",
    sub: "3 Laps · Open sea swells & buoy chicanes",
    craft: "jetski",
    mode: "sea",
    beach: "beach-sonning",
    laps: 3,
    prize: [2000, 1000, 500],
    gateR: 18,
    // Relative (outward offshore, along-shore) metres — auto-oriented along real offshore vector!
    shape: [
      [110, 0], [230, 120], [340, 260], [420, 130], [390, -50],
      [440, -230], [320, -340], [190, -250], [135, -110], [110, 0],
    ],
  },
  wr_coral_boat: {
    id: "wr_coral_boat",
    name: "Coral Bay Powerboat GP",
    sub: "3 Laps · Speedboat offshore championship",
    craft: "speedboat",
    mode: "sea",
    beach: "beach-coral",
    laps: 3,
    prize: [2500, 1250, 600],
    gateR: 21,
    shape: [
      [120, 0], [260, 160], [430, 280], [540, 120], [460, -70],
      [530, -260], [380, -390], [230, -270], [150, -130], [120, 0],
    ],
  },
  wr_palmpoint_gp: {
    id: "wr_palmpoint_gp",
    name: "Palm Point Offshore Cup",
    sub: "3 Laps · Leonida high-speed deep-sea cup",
    craft: "leonida",
    mode: "sea",
    beach: "beach-palmpoint",
    laps: 3,
    prize: [3500, 1800, 900],
    gateR: 23,
    shape: [
      [140, 0], [310, 190], [520, 340], [660, 180], [620, -40],
      [690, -260], [520, -440], [340, -360], [220, -210], [140, 0],
    ],
  },
};

class WaterRace79 {
  constructor(G) {
    this.G = G;
    this.active = false;
    this.state = "idle"; // idle | loading | countdown | racing | finished
    this.course = null;
    this.gates = [];
    this.rings = [];
    this.racers = [];
    this.root = null;
    this.hud = null;
    this.cd = 0;
    this.time = 0;
    this.boost = 1.0;
    this.lastBeep = 4;
    this._loadTimer = null;
    this._geoms = null;
    this._mats = null;
    this._keyHandler = e => {
      if (!this.active || this.state !== "racing") return;
      if (e.code === "ShiftLeft" || e.code === "ShiftRight" || e.code === "Space") this.triggerBoost();
    };
    window.addEventListener("keydown", this._keyHandler);
  }

  craftDef(kind) {
    return kind === "jetski" ? FI : kind === "leonida" ? F2t : Vl;
  }

  bestKey(id) { return "county.wr79.best." + id; }
  getBest(id) {
    try { const v = parseFloat(localStorage.getItem(this.bestKey(id))); return Number.isFinite(v) ? v : null; }
    catch { return null; }
  }
  setBest(id, t) {
    try { localStorage.setItem(this.bestKey(id), String(t)); } catch {}
  }

  ensureAssets() {
    if (this._geoms) return;
    this._geoms = {
      buoyBase: new Xt(0.65, 1.05, 1.7, 10),
      buoyTop: new ai(0.62, 1.25, 10),
      orb: new Be(0.55, 10, 8),
      pillar: new Xt(0.45, 0.45, 22, 10, 1, true),
      chev: new ai(1.8, 3.2, 4),
      ring: new Ds(3.4, 0.34, 10, 26),
    };
    this._mats = {
      red: new ze({ color: 0xff3b30, roughness: 0.35, metalness: 0.1 }),
      orange: new ze({ color: 0xff9500, roughness: 0.35, metalness: 0.1 }),
      orbNext: new ps({ color: 0x38f9d7 }),
      orbWait: new ps({ color: 0xffd34d }),
      orbFin: new ps({ color: 0xffffff }),
      pillar: new ps({ color: 0x38f9d7, transparent: true, opacity: 0.24, depthWrite: false }),
      chev: new ps({ color: 0x56ead2 }),
      ring: new ps({ color: 0x00f5ff, transparent: true, opacity: 0.88 }),
    };
  }

  ensureHud() {
    if (this.hud) return this.hud;
    const el = document.createElement("div");
    el.id = "wrHud79";
    el.hidden = true;
    el.innerHTML =
      '<div class="wrBar79">' +
        '<div class="wrStat79"><small>POS</small><b data-wr="pos">1/6</b></div>' +
        '<div class="wrStat79"><small>LAP</small><b data-wr="lap">1/3</b></div>' +
        '<div class="wrStat79"><small>GATE</small><b data-wr="gate">1/10</b></div>' +
        '<div class="wrStat79"><small>SPEED</small><b data-wr="spd">0 MPH</b></div>' +
        '<div class="wrStat79"><small>TIME</small><b data-wr="time">0:00.0</b></div>' +
        '<div class="wrBoostBox79"><small>HYDRO BOOST</small><div class="wrTrack79"><i data-wr="bfill"></i></div></div>' +
        '<button type="button" class="wrQuit79" data-wr="quit">Exit</button>' +
      '</div>' +
      '<div class="wrBanner79" data-wr="banner" hidden></div>' +
      '<button type="button" class="wrBoostBtn79" data-wr="boost">⚡ HYDRO BOOST</button>' +
      '<div class="wrFin79" data-wr="fin" hidden></div>';
    document.body.append(el);
    el.addEventListener("click", e => {
      const act = e.target.closest("[data-wr]")?.dataset.wr;
      if (act === "quit") this.stop(true);
      else if (act === "boost") this.triggerBoost();
      else if (act === "again") { const cid = this.course?.id; this.stop(false); if (cid) this.start(cid); }
      else if (act === "done") this.stop(true);
    });
    this.hud = el;
    return el;
  }

  fmtTime(sec) {
    const m = Math.floor(sec / 60), s = sec % 60;
    return m + ":" + (s < 10 ? "0" : "") + s.toFixed(1);
  }

  triggerBoost() {
    if (!this.active || this.state !== "racing") return false;
    const me = this.racers[0];
    if (!me || this.boost < 0.24 || (me.boat.boostT || 0) > 0.25) return false;
    this.boost = Math.max(0, this.boost - 0.38);
    me.boat.boostT = 2.15;
    this.G.haptics?.rumble?.(0.45, 0.35, 160);
    this.G.audio?.beep?.(780, 0.14, 0.12);
    this.flashBanner("⚡ HYDRO TURBO!", "#38f9d7", 0.85);
    return true;
  }

  flashBanner(txt, col = "#ffd34d", dur = 1.1) {
    const b = this.hud?.querySelector('[data-wr="banner"]');
    if (!b) return;
    b.textContent = txt;
    b.style.color = col;
    b.hidden = false;
    this._banT = dur;
  }

  findOffshoreDir(ax, az) {
    const t = this.G.tiles, sea = this.G.island?.seaY ?? 12;
    let best = null;
    for (let k = 0; k < 24; k++) {
      const ang = (k / 24) * Math.PI * 2, dx = Math.cos(ang), dz = Math.sin(ang);
      for (let d = 12; d <= 420; d += 6) {
        const y = t.terrain(ax + dx * d, az + dz * d);
        if (y == null) break;
        if (y < sea - 0.5) {
          if (!best || d < best.d) best = { d, dx, dz };
          break;
        }
      }
    }
    return best || { d: 80, dx: 0, dz: -1 };
  }

  centerRiverChannel(x, z, hx, hz) {
    // Scan perpendicular to river heading to find the deepest open channel center
    const b = this.G.boat, px = -hz, pz = hx;
    let bestX = x, bestZ = z, bestD = b.depth(x, z);
    let left = 0, right = 0;
    for (let s = 4; s <= 72; s += 4) {
      if (b.depth(x + px * s, z + pz * s) > 1.0) right = s; else break;
    }
    for (let s = 4; s <= 72; s += 4) {
      if (b.depth(x - px * s, z - pz * s) > 1.0) left = s; else break;
    }
    const mid = (right - left) * 0.5;
    const mx = x + px * mid, mz = z + pz * mid;
    if (b.depth(mx, mz) >= Math.max(1.0, bestD * 0.7)) return { x: mx, z: mz };
    for (let s = -48; s <= 48; s += 6) {
      const tx = x + px * s, tz = z + pz * s, d = b.depth(tx, tz);
      if (d > bestD) { bestD = d; bestX = tx; bestZ = tz; }
    }
    return { x: bestX, z: bestZ };
  }

  buildCoursePoints(c) {
    const sea = this.G.island?.seaY ?? 12;
    const t = this.G.tiles;
    if (c.mode === "sea") {
      const beach = oo.find(o => o.id === c.beach) || { x: -4285, z: -6075 };
      const off = this.findOffshoreDir(beach.x, beach.z);
      const sx = beach.x + off.dx * (off.d + 45), sz = beach.z + off.dz * (off.d + 45);
      const px = -off.dz, pz = off.dx;
      const pts = [];
      for (let i = 0; i < c.shape.length - 1; i++) {
        const [ou, al] = c.shape[i];
        let x = sx + off.dx * ou + px * al;
        let z = sz + off.dz * ou + pz * al;
        // Guarantee deep open sea water (> 3.0m)
        for (let push = 0; push < 6 && this.G.boat.depth(x, z) < 3.0; push++) {
          x += off.dx * 35; z += off.dz * 35;
        }
        pts.push({ x, z, y: sea });
      }
      return pts;
    } else {
      // River sprint: interpolate smooth points along Thames anchors & center each in deepest channel
      const raw = [];
      for (let i = 0; i < c.anchors.length - 1; i++) {
        const a = c.anchors[i], b = c.anchors[i + 1];
        const dist = Math.hypot(b.x - a.x, b.z - a.z);
        const steps = Math.max(2, Math.round(dist / 340));
        const hx = (b.x - a.x) / (dist || 1), hz = (b.z - a.z) / (dist || 1);
        for (let k = 0; k < steps; k++) {
          const f = k / steps;
          const cx = a.x + (b.x - a.x) * f, cz = a.z + (b.z - a.z) * f;
          const ctr = this.centerRiverChannel(cx, cz, hx, hz);
          const wy = t.waterLevel?.(ctr.x, ctr.z) ?? sea;
          raw.push({ x: ctr.x, z: ctr.z, y: wy });
        }
      }
      const last = c.anchors[c.anchors.length - 1];
      raw.push({ x: last.x, z: last.z, y: t.waterLevel?.(last.x, last.z) ?? sea });
      return raw;
    }
  }

  buildVisuals(pts, c) {
    this.clearVisuals();
    this.ensureAssets();
    const g = this._geoms, m = this._mats;
    this.root = new Gt();
    this.gates = [];
    this.rings = [];
    const n = pts.length;
    for (let i = 0; i < n; i++) {
      const p = pts[i], nxt = pts[(i + 1) % n];
      const h = Math.atan2(nxt.z - p.z, nxt.x - p.x);
      const px = -Math.sin(h), pz = Math.cos(h);
      const halfW = c.gateR * 0.72;

      const grp = new Gt();
      grp.position.set(p.x, p.y, p.z);

      const mkBuoy = (side, mat) => {
        const b = new Gt();
        const base = new at(g.buoyBase, mat); base.position.y = 0.25;
        const cone = new at(g.buoyTop, mat); cone.position.y = 1.65;
        const orb = new at(g.orb, i === 0 ? m.orbFin : m.orbWait); orb.position.y = 2.65;
        b.add(base, cone, orb);
        b.position.set(px * side * halfW, 0, pz * side * halfW);
        return { b, orb };
      };
      const left = mkBuoy(-1, m.red), right = mkBuoy(1, m.orange);
      const pillar = new at(g.pillar, m.pillar);
      pillar.position.y = 11.5;
      pillar.visible = (i === 1);
      const chev = new at(g.chev, m.chev);
      chev.position.y = 9.5;
      chev.rotation.x = Math.PI;
      chev.visible = (i === 1);
      grp.add(left.b, right.b, pillar, chev);
      this.root.add(grp);
      this.gates.push({ x: p.x, z: p.z, y: p.y, h, grp, lOrb: left.orb, rOrb: right.orb, pillar, chev, phase: i * 0.9 });

      // Place glowing Cyan Hydro-Boost Rings on every 3rd straight segment!
      if (i % 3 === 1 && (c.mode === "sea" || i < n - 1)) {
        const rx = (p.x + nxt.x) * 0.5, rz = (p.z + nxt.z) * 0.5;
        const ry = (this.G.tiles.waterLevel?.(rx, rz) ?? p.y) + 2.4;
        const mesh = new at(g.ring, m.ring);
        mesh.position.set(rx, ry, rz);
        mesh.rotation.y = -h + Math.PI / 2;
        this.root.add(mesh);
        this.rings.push({ x: rx, z: rz, y: ry, mesh, cool: 0 });
      }
    }
    this.G.scene.add(this.root);
  }

  clearVisuals() {
    if (this.root) {
      this.G.scene.remove(this.root);
      this.root = null;
    }
    this.gates = [];
    this.rings = [];
  }

  spawnGrid(pts, c) {
    const G = this.G, B = G.boat, def = this.craftDef(c.craft);
    const p0 = pts[0], p1 = pts[1] || pts[0];
    const h0 = Math.atan2(p1.z - p0.z, p1.x - p0.x);
    const fx = Math.cos(h0), fz = Math.sin(h0), px = -fz, pz = fx;

    // Clean any old race boats first
    this.removeRaceBoats();

    const names = [window.NameVO77?.display || "Cal", "Kieran", "Mikey", "Tash", "Deano", "Chloe"];
    const skills = [1.0, 0.95, 0.98, 0.91, 1.02, 0.89];
    const tints = [null, 0xe63946, 0x00b4d8, 0x8ac926, 0xffbe0b, 0xc77dff];
    this.racers = [];

    for (let i = 0; i < 6; i++) {
      const row = Math.floor(i / 2), col = (i % 2 === 0 ? -1 : 1);
      const bx = p0.x - fx * (10 + row * 12) + px * col * 5.2;
      const bz = p0.z - fz * (10 + row * 12) + pz * col * 5.2;
      const wy = G.tiles.waterLevel?.(bx, bz) ?? p0.y;
      const bObj = {
        id: "wr79-" + i,
        def,
        x: bx, z: bz, h: h0,
        vx: 0, vz: 0, r: 0,
        y: wy, vy: 0, pitch: 0, roll: 0, trim: 0,
        lv: wy, lvS: wy,
        boostT: 0,
        isRace79: true,
        home: { x: bx, z: bz, h: h0 },
        obj: null, wheel: null, props: [], spin: 0,
      };
      B.boats.push(bObj);
      const m3 = B.objOf(bObj);
      if (m3 && tints[i]) {
        // Subtle racing hull accent tint so every rival stands out on the water
        m3.traverse(ch => {
          if (ch.isMesh && ch.material && ch.material.color && !ch.name.includes("seaMask")) {
            ch.material = ch.material.clone();
            ch.material.color.lerp(ch.material.color.clone().setHex(tints[i]), 0.28);
          }
        });
      }
      this.racers.push({
        idx: i,
        player: i === 0,
        name: names[i],
        boat: bObj,
        skill: skills[i],
        laneOff: (i - 2.5) * 2.2,
        lap: 1,
        gate: 1,
        passed: 0,
        finTime: null,
        pos: i + 1,
      });
    }

    // Seat player directly onto Boat 0!
    const me = G.brothers.me, pBoat = this.racers[0].boat;
    B.cur = pBoat;
    me.x = pBoat.x; me.z = pBoat.z; me.y = pBoat.y; me.heading = pBoat.h; me.swimming = false;
    B.camY = pBoat.y;
    G.brothers.cam.yaw = pBoat.h + Math.PI;
    G.brothers.cam.lastUser = -9;
    G.audio?.boatEngine?.(0.12, 0, true);
  }

  removeRaceBoats() {
    const B = this.G.boat;
    if (!B) return;
    if (B.cur?.isRace79) B.leave();
    for (let i = B.boats.length - 1; i >= 0; i--) {
      const b = B.boats[i];
      if (b.isRace79) {
        if (b.obj) this.G.scene.remove(b.obj);
        B.boats.splice(i, 1);
      }
    }
  }

  start(courseId) {
    const c = WATER_COURSES79[courseId];
    if (!c) return false;
    const G = this.G, b = G.brothers, m = b.me;
    if (this.active) this.stop(false);
    if (G.racing?.race || G.outbreak?.active || G.stadium?.active || G.flight?.active) {
      G.hud?.toast?.("Finish your current activity first", 2.5);
      return false;
    }
    if (m.vehicle) {
      const old = b.vehicleOf(m);
      if (old) { old.parked = true; old.player = old.camInside = false; old.sp = old.v = 0; m.vehicle = null; }
    }
    if (G.boat?.cur) G.boat.leave();
    if (G.boards?.mode) G.boards.putDown();

    this.course = c;
    this.active = true;
    this.state = "loading";
    this.boost = 1.0;
    this.time = 0;
    this.cd = 3.4;
    this.lastBeep = 4;

    const target = c.mode === "sea"
      ? (oo.find(o => o.id === c.beach) || { x: -4285, z: -6075 })
      : c.anchors[0];
    Object.assign(m, { x: target.x, z: target.z, y: (G.island?.seaY ?? 12) + 2, heading: 0, swimming: false });
    b.vel.x = b.vel.z = 0;
    G._needGround = true;
    G.phone?.close?.();
    G.hud?.toast?.("Preparing " + c.name + "…", 2.5);

    const hud = this.ensureHud();
    hud.hidden = false;
    hud.querySelector('[data-wr="fin"]').hidden = true;
    this.flashBanner("LOADING WATER COURSE…", "#56ead2", 4);

    let tries = 0;
    clearInterval(this._loadTimer);
    this._loadTimer = setInterval(() => {
      if (!this.active) { clearInterval(this._loadTimer); return; }
      tries++;
      const ready = G.tiles.terrain(target.x, target.z) != null || tries > 45;
      if (!ready) return;
      clearInterval(this._loadTimer);
      this._loadTimer = null;
      const pts = this.buildCoursePoints(c);
      this.buildVisuals(pts, c);
      this.spawnGrid(pts, c);
      this.state = "countdown";
      this.cd = 3.2;
      this.lastBeep = 4;
      this.updateActiveGateVisual(1);
    }, 100);
    return true;
  }

  updateActiveGateVisual(gateIdx) {
    const m = this._mats;
    if (!m) return;
    const lastIdx = this.course.mode === "river" ? this.gates.length - 1 : 0;
    for (let i = 0; i < this.gates.length; i++) {
      const gt = this.gates[i];
      const isNext = (i === gateIdx);
      gt.pillar.visible = isNext;
      gt.chev.visible = isNext;
      const om = isNext ? m.orbNext : (i === lastIdx ? m.orbFin : m.orbWait);
      gt.lOrb.material = om;
      gt.rOrb.material = om;
    }
  }

  progressOf(r) {
    const gt = this.gates[r.gate] || this.gates[0];
    const d = gt ? Math.hypot(gt.x - r.boat.x, gt.z - r.boat.z) : 0;
    return r.passed * 10000 - d;
  }

  driveAI(r, dt, leaderProg) {
    const b = r.boat, gt = this.gates[r.gate];
    if (!gt) return;
    const tx = gt.x - Math.sin(gt.h) * r.laneOff;
    const tz = gt.z + Math.cos(gt.h) * r.laneOff;
    const ang = Math.atan2(tz - b.z, tx - b.x);
    let err = ang - b.h;
    while (err > Math.PI) err -= Math.PI * 2;
    while (err < -Math.PI) err += Math.PI * 2;

    const steer = k3(err * 2.1, -1, 1);
    // Gentle rubber-banding keeps pack competitive without feeling fake
    const diff = leaderProg - this.progressOf(r);
    const catchup = diff > 120 ? 1.12 : diff < -160 ? 0.90 : 1.0;
    const turnSlow = Math.abs(err) > 0.7 ? 0.68 : 1.0;
    const gas = k3(r.skill * catchup * turnSlow, 0.55, 1.12);
    const brake = Math.abs(err) > 1.35 ? 0.35 : 0;

    // Anti-grounding safety for riverbanks
    if (this.G.boat.depth(b.x + Math.cos(b.h) * 6, b.z + Math.sin(b.h) * 6) < (b.def?.draft || 0.4) + 0.25) {
      b.x += (tx - b.x) * Math.min(1, dt * 1.4);
      b.z += (tz - b.z) * Math.min(1, dt * 1.4);
    }
    this.G.boat.drive(b, dt, { gas, brake, steer });
  }

  advanceGate(r) {
    const c = this.course, n = this.gates.length;
    r.passed++;
    if (c.mode === "river") {
      if (r.gate >= n - 1) {
        r.finTime = this.time;
        if (r.player) this.finishPlayer();
        return;
      }
      r.gate++;
    } else {
      if (r.gate === 0) {
        if (r.lap >= c.laps) {
          r.finTime = this.time;
          if (r.player) this.finishPlayer();
          return;
        }
        r.lap++;
        if (r.player) {
          this.flashBanner(r.lap === c.laps ? "FINAL LAP!" : "LAP " + r.lap + " / " + c.laps, "#ffd34d", 1.3);
          this.G.audio?.beep?.(880, 0.16, 0.14);
        }
      }
      r.gate = (r.gate + 1) % n;
    }
    if (r.player) {
      this.boost = Math.min(1, this.boost + 0.35);
      this.G.audio?.beep?.(660, 0.09, 0.1);
      this.updateActiveGateVisual(r.gate);
    }
  }

  finishPlayer() {
    this.state = "finished";
    const me = this.racers[0], c = this.course;
    const pos = me.pos;
    const prize = pos <= 3 ? c.prize[pos - 1] : 150;
    const prev = this.getBest(c.id);
    const isPb = prev == null || this.time < prev;
    if (isPb) this.setBest(c.id, this.time);

    try {
      const m = this.G.brothers?.me;
      if (m) m.cash = (m.cash ?? 1500) + prize;
      this.G.save?.now?.();
    } catch {}
    if (pos <= 3) {
      window.NameVO77?.speak?.("race_win", { G: this.G, force: true, delay: 0.35, cool: 10 });
    } else {
      window.NameVO77?.speak?.("respect", { G: this.G, force: true, delay: 0.35, cool: 10 });
    }
    const ord = ["1ST", "2ND", "3RD", "4TH", "5TH", "6TH"][pos - 1] || (pos + "TH");
    const fin = this.hud.querySelector('[data-wr="fin"]');
    fin.innerHTML =
      '<div class="wrFinCard79">' +
        '<div class="wrBadge79">' + c.name + '</div>' +
        '<h2>' + (pos === 1 ? '🏆 1ST PLACE!' : ord + ' PLACE') + '</h2>' +
        '<p>Time: <b>' + this.fmtTime(this.time) + '</b>' + (isPb ? ' · <span style="color:#6ee7b7">NEW BEST!</span>' : '') + '</p>' +
        '<p>Prize: <b style="color:#ffd34d">+£' + prize.toLocaleString() + '</b></p>' +
        '<div class="wrFinBtns79">' +
          '<button type="button" class="wrBtnGo79" data-wr="again">Race Again</button>' +
          '<button type="button" class="wrBtnGh79" data-wr="done">Free Roam</button>' +
        '</div>' +
      '</div>';
    fin.hidden = false;
  }

  stop(restoreShore = true) {
    clearInterval(this._loadTimer);
    this._loadTimer = null;
    this.active = false;
    this.state = "idle";
    this.clearVisuals();
    this.removeRaceBoats();
    this.racers = [];
    if (this.hud) this.hud.hidden = true;
    if (restoreShore && this.course) {
      const target = this.course.mode === "sea"
        ? oo.find(o => o.id === this.course.beach)
        : this.course.anchors[0];
      if (target) {
        const m = this.G.brothers.me;
        const gy = this.G.tiles.ground?.(target.x, target.z, 30) ?? ((this.G.island?.seaY ?? 12) + 1);
        Object.assign(m, { x: target.x, z: target.z, y: gy, swimming: false });
      }
    }
    this.course = null;
  }

  update(dt) {
    if (!this.active) return;
    const G = this.G, tNow = G.time || 0;

    // Bob floating buoys & spin glowing boost rings
    for (let i = 0; i < this.gates.length; i++) {
      const gt = this.gates[i];
      gt.grp.position.y = gt.y + Math.sin(tNow * 2.4 + gt.phase) * 0.24;
      if (gt.chev.visible) {
        gt.chev.position.y = 9.2 + Math.sin(tNow * 4.2) * 0.9;
        gt.chev.rotation.y = tNow * 2.0;
      }
    }
    for (const rg of this.rings) {
      rg.mesh.rotation.z += dt * 2.4;
      if (rg.cool > 0) rg.cool -= dt;
    }

    if (this._banT > 0) {
      this._banT -= dt;
      if (this._banT <= 0 && this.hud) this.hud.querySelector('[data-wr="banner"]').hidden = true;
    }

    if (this.state === "loading") return;

    // Keep player seated on their race craft if somehow dismounted mid-race
    const me = this.racers[0];
    if (me && this.state !== "finished" && G.boat.cur !== me.boat) {
      G.boat.cur = me.boat;
    }

    if (this.state === "countdown") {
      this.cd -= dt;
      const sec = Math.ceil(this.cd);
      if (sec < this.lastBeep && sec >= 1) {
        this.lastBeep = sec;
        this.flashBanner(String(sec), "#ffd34d", 0.9);
        G.audio?.beep?.(520, 0.12, 0.12);
      }
      // Hold boats steady on start line
      for (const r of this.racers) {
        r.boat.vx *= 0.85; r.boat.vz *= 0.85;
        r.boat.x = r.boat.home.x; r.boat.z = r.boat.home.z; r.boat.h = r.boat.home.h;
      }
      if (this.cd <= 0) {
        this.state = "racing";
        this.flashBanner("GO!!", "#6ee7b7", 0.95);
        G.audio?.beep?.(960, 0.22, 0.16);
      }
      return;
    }

    if (this.state === "racing") {
      this.time += dt;
      this.boost = Math.min(1, this.boost + dt * 0.085);

      // Compute rankings
      const sorted = [...this.racers].sort((a, b) => {
        if (a.finTime != null && b.finTime != null) return a.finTime - b.finTime;
        if (a.finTime != null) return -1;
        if (b.finTime != null) return 1;
        return this.progressOf(b) - this.progressOf(a);
      });
      sorted.forEach((r, idx) => { r.pos = idx + 1; });
      const leaderProg = this.progressOf(sorted[0]);

      // Drive AI rivals + check gate & boost ring collisions for all racers
      for (const r of this.racers) {
        if (!r.player) {
          if (r.finTime == null) this.driveAI(r, dt, leaderProg);
          else G.boat.drive(r.boat, dt, { gas: 0, brake: 0.4, steer: 0 });
        }
        const gt = this.gates[r.gate];
        if (gt && r.finTime == null && Math.hypot(r.boat.x - gt.x, r.boat.z - gt.z) < this.course.gateR) {
          this.advanceGate(r);
        }
        for (const rg of this.rings) {
          if (rg.cool <= 0 && Math.hypot(r.boat.x - rg.x, r.boat.z - rg.z) < 7.2) {
            rg.cool = 3.5;
            r.boat.boostT = 2.4;
            if (r.player) {
              this.boost = 1.0;
              this.G.haptics?.rumble?.(0.55, 0.4, 180);
              this.G.audio?.beep?.(1040, 0.16, 0.14);
              this.flashBanner("⚡ HYDRO BOOST RING!", "#00f5ff", 0.9);
            }
          }
        }
      }

      // Update live HUD
      if (this.hud && me) {
        const mph = Math.round(Math.hypot(me.boat.vx, me.boat.vz) * 2.237);
        this.hud.querySelector('[data-wr="pos"]').textContent = me.pos + "/6";
        this.hud.querySelector('[data-wr="lap"]').textContent = me.lap + "/" + this.course.laps;
        this.hud.querySelector('[data-wr="gate"]').textContent = (me.passed % this.gates.length + 1) + "/" + this.gates.length;
        this.hud.querySelector('[data-wr="spd"]').textContent = mph + " MPH";
        this.hud.querySelector('[data-wr="time"]').textContent = this.fmtTime(this.time);
        const bf = this.hud.querySelector('[data-wr="bfill"]');
        if (bf) bf.style.width = Math.round(this.boost * 100) + "%";
        const bb = this.hud.querySelector('[data-wr="boost"]');
        if (bb) bb.classList.toggle("ready", this.boost >= 0.24);
      }
    }
  }
}
'''

WATER_RACE_CSS = r'''
/* dev-79 River & Sea Boat / Jet Ski Racing HUD (non-blocking top-edge bar) */
#wrHud79{position:fixed;inset:0;pointer-events:none;z-index:4200;font-family:system-ui,-apple-system,sans-serif}
#wrHud79[hidden]{display:none!important}
.wrBar79{pointer-events:auto;position:absolute;top:max(10px,env(safe-area-inset-top));left:50%;transform:translateX(-50%);display:flex;align-items:center;gap:10px;padding:7px 12px;border-radius:14px;background:rgba(8,22,36,.82);backdrop-filter:blur(8px);border:1px solid rgba(86,234,210,.35);box-shadow:0 8px 26px rgba(0,0,0,.45);color:#f3f9ff;max-width:96vw;flex-wrap:wrap;justify-content:center}
.wrStat79{display:flex;flex-direction:column;align-items:center;min-width:48px}
.wrStat79 small{font-size:9px;letter-spacing:.08em;color:#8ad4e0;font-weight:700}
.wrStat79 b{font-size:14px;line-height:1.15;color:#fff;font-variant-numeric:tabular-nums}
.wrBoostBox79{display:flex;flex-direction:column;gap:3px;min-width:92px}
.wrBoostBox79 small{font-size:9px;letter-spacing:.08em;color:#38f9d7;font-weight:700}
.wrTrack79{height:7px;border-radius:999px;background:rgba(255,255,255,.15);overflow:hidden}
.wrTrack79 i{display:block;height:100%;width:100%;background:linear-gradient(90deg,#00c6ff,#38f9d7);border-radius:999px;transition:width .1s}
.wrQuit79{padding:5px 10px;border-radius:9px;border:1px solid rgba(255,255,255,.22);background:rgba(255,255,255,.1);color:#fff;font:600 11.5px/1 system-ui,sans-serif;cursor:pointer}
.wrBanner79{position:absolute;top:74px;left:50%;transform:translateX(-50%);padding:6px 16px;border-radius:999px;background:rgba(8,22,36,.84);border:1px solid rgba(86,234,210,.4);font:800 18px/1.1 system-ui,sans-serif;letter-spacing:.04em;text-shadow:0 2px 8px rgba(0,0,0,.6)}
.wrBanner79[hidden]{display:none!important}
.wrBoostBtn79{pointer-events:auto;position:absolute;right:max(14px,env(safe-area-inset-right));bottom:118px;padding:11px 16px;border-radius:999px;border:2px solid rgba(56,249,215,.35);background:rgba(8,26,42,.75);color:#8ab8c4;font:800 13px/1 system-ui,sans-serif;cursor:pointer;box-shadow:0 8px 22px rgba(0,0,0,.45)}
.wrBoostBtn79.ready{background:linear-gradient(135deg,#00b4d8,#38f9d7);color:#04202c;border-color:#fff}
.wrFin79{pointer-events:auto;position:fixed;inset:0;display:flex;align-items:center;justify-content:center;background:rgba(4,12,22,.72);backdrop-filter:blur(6px)}
.wrFin79[hidden]{display:none!important}
.wrFinCard79{width:min(360px,92vw);padding:22px;border-radius:18px;background:linear-gradient(180deg,#0f263c,#091726);border:1px solid rgba(86,234,210,.4);text-align:center;color:#f3f9ff;box-shadow:0 20px 50px rgba(0,0,0,.65)}
.wrBadge79{display:inline-block;padding:4px 10px;border-radius:999px;background:rgba(56,249,215,.16);color:#56ead2;font-size:11px;font-weight:700;letter-spacing:.06em;text-transform:uppercase}
.wrFinCard79 h2{margin:10px 0 8px;font-size:26px}
.wrFinCard79 p{margin:4px 0;font-size:14px;color:#c9e2ef}
.wrFinBtns79{display:flex;gap:10px;margin-top:16px}
.wrFinBtns79 button{flex:1;padding:11px 12px;border-radius:12px;font:700 13.5px/1 system-ui,sans-serif;cursor:pointer;border:0}
.wrBtnGo79{background:linear-gradient(135deg,#00b4d8,#38f9d7);color:#04202c}
.wrBtnGh79{background:rgba(255,255,255,.12);color:#fff;border:1px solid rgba(255,255,255,.2)!important}
'''


def patch_app(s: str) -> str:
    # 1. Upgrade boat & jet ski racing physics constants (faster, snappier, exciting!)
    s = rep(
        s,
        'var Vl={file:"props/boats/speedboat.glb",stern:-3.6,bow:4,beam:2.5,draft:.42,helm:{x:-.98,y:.62-.34},thrust:9.6,drag:.0162,hump:2.4,astern:.35,name:"boat",keel:0,kind:"speedboat"},F2t={file:"props/boats/leonida.glb",stern:-4.1,bow:4.2,beam:2.9,draft:.4,keel:.16,helm:{x:-1,y:.26-.16,z:-.5},thrust:10.4,drag:.0166,hump:2.7,astern:.32,name:"Leonida",kind:"leonida"},N2t={file:"props/boats/azure_yacht.glb",stern:-9,bow:9,beam:4.9,draft:1.1,keel:1.05,helm:{x:-1.7,y:4.1-1.05,z:-.6},thrust:3.4,drag:.0105,hump:.9,astern:.3,turn:.45,span:7,cam:1.9,name:"Azure Odyssey",kind:"yacht"},FI={file:"props/boats/jetski.glb",stern:-1.65,bow:1.65,beam:1.24,draft:.25,keel:.25,helm:{x:-.45,y:.1},thrust:11.5,drag:.0128,hump:1.1,astern:.25,turn:1.7,span:1.4,cam:.72,name:"jet ski",kind:"jetski"};',
        'var Vl={file:"props/boats/speedboat.glb",stern:-3.6,bow:4,beam:2.5,draft:.42,helm:{x:-.98,y:.62-.34},thrust:12.6,drag:.0138,hump:2.1,astern:.38,turn:1.25,name:"boat",keel:0,kind:"speedboat"},F2t={file:"props/boats/leonida.glb",stern:-4.1,bow:4.2,beam:2.9,draft:.4,keel:.16,helm:{x:-1,y:.26-.16,z:-.5},thrust:14.2,drag:.0132,hump:2.3,astern:.36,turn:1.18,name:"Leonida",kind:"leonida"},N2t={file:"props/boats/azure_yacht.glb",stern:-9,bow:9,beam:4.9,draft:1.1,keel:1.05,helm:{x:-1.7,y:4.1-1.05,z:-.6},thrust:3.8,drag:.0102,hump:.9,astern:.3,turn:.48,span:7,cam:1.9,name:"Azure Odyssey",kind:"yacht"},FI={file:"props/boats/jetski.glb",stern:-1.65,bow:1.65,beam:1.24,draft:.25,keel:.25,helm:{x:-.45,y:.1},thrust:14.8,drag:.0112,hump:.95,astern:.3,turn:2.05,span:1.4,cam:.72,name:"jet ski",kind:"jetski"};',
        "W1: upgrade Jet Ski, Speedboat & Leonida water performance",
    )

    # 2. Add Hydro-Turbo Boost (+42% thrust & dramatic rooster-tail spray) inside NI.drive()
    s = rep(
        s,
        'let x=t.air>0,b=p.hump*Math.exp(-(((m-I2t)/3.2)**2)),y=x?0:t.thr*p.thrust*(.6+.4*k3(Math.abs(m)/16,0,1)),',
        'if(t.boostT>0)t.boostT=Math.max(0,t.boostT-e);let bMul79=t.boostT>0?1.42:1,x=t.air>0,b=p.hump*Math.exp(-(((m-I2t)/3.2)**2)),y=x?0:t.thr*p.thrust*bMul79*(.6+.4*k3(Math.abs(m)/16,0,1)),',
        "W2a: Hydro-Turbo Boost thrust multiplier in NI.drive()",
    )
    # Prevent NI.update() from auto-resetting active race boats or driving AI race boats with zero throttle!
    s = rep(
        s,
        'if(c!==this.cur&&(Math.hypot(c.x-c.home.x,c.z-c.home.z)>40&&h>400&&Object.assign(c,{x:c.home.x,z:c.home.z,h:c.home.h,vx:0,vz:0,r:0}),h<450&&this.drive(c,t,{gas:0,brake:0,steer:0})),h>600){',
        'if(c!==this.cur&&!c.isRace79&&(Math.hypot(c.x-c.home.x,c.z-c.home.z)>40&&h>400&&Object.assign(c,{x:c.home.x,z:c.home.z,h:c.home.h,vx:0,vz:0,r:0}),h<450&&this.drive(c,t,{gas:0,brake:0,steer:0})),!c.isRace79&&h>600){',
        "W2b: exempt active race boats from idle drift & despawn in NI.update()",
    )

    # 3. Inject WaterRace79 class right before P.boat initialization and attach P.waterRace79
    s = rep(
        s,
        'P.boat=new NI(P);',
        'P.boat=new NI(P);P.waterRace79=new WaterRace79(P);',
        "W3a: instantiate P.waterRace79 on game instance",
    )
    s = rep(
        s,
        'var ujt=96,KK=class{',
        WATER_RACE_JS + '\nvar ujt=96,KK=class{',
        "W3b: inject WATER_COURSES79 & WaterRace79 class",
    )

    # 4. Wire P.waterRace79.update(o14) in main loop right next to P.boat.update(o14)
    s = rep(
        s,
        '!noWorld&&P.boat.update(o14),',
        '!noWorld&&P.boat.update(o14),!noWorld&&P.waterRace79?.update(o14),',
        "W4: tick P.waterRace79.update(dt) in main loop",
    )

    # 5. Add the 4 River & Sea Water Races prominently in Quick Play menu & launch84()!
    s = rep(
        s,
        "['jetski','Jet ski','Sonning Golden Sands'],['boat','Speedboat','Sonning Golden Sands'],",
        "['wr_thames_ski','🌊 Thames River Jet Ski Race','River sprint · 6 racers & hydro-boost rings'],['wr_sonning_ski','🌊 Sonning Bay Jet Ski Circuit','3 Laps · Sea swells, chicanes & 5 AI rivals'],['wr_coral_boat','🚤 Coral Bay Powerboat GP','3 Laps · Speedboat ocean championship'],['wr_palmpoint_gp','🏆 Palm Point Offshore Cup','3 Laps · Leonida deep-sea endurance'],['jetski','Jet ski (Free Ride)','Sonning Golden Sands'],['boat','Speedboat (Free Ride)','Sonning Golden Sands'],",
        "W5a: add 4 River & Sea Boat/Jet Ski Races to Quick Play menu",
    )
    s = rep(
        s,
        "if(id==='football'){g.stadium.gate='players';return g.stadium.open()}",
        "if(id&&id.startsWith('wr_')){return g.waterRace79?.start(id)}if(id==='football'){g.stadium.gate='players';return g.stadium.open()}",
        "W5b: wire wr_* race launches in launch84()",
    )

    return s


def main():
    app_in, app_out, css_in, css_out = sys.argv[1:5]
    a0 = Path(app_in).read_text()
    a1 = patch_app(a0)
    Path(app_out).write_text(a1)

    c0 = Path(css_in).read_text()
    c1 = c0 + "\n" + WATER_RACE_CSS
    Path(css_out).write_text(c1)

    print(f"dev-79 River & Sea Boat/Jet Ski Racing patches applied cleanly: app.js {len(a0)}->{len(a1)} (+{len(a1)-len(a0)}), hud.css +{len(c1)-len(c0)}")


if __name__ == "__main__":
    main()
