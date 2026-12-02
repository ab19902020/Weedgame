// The banks (v0.91; interiors.json kind 'bank', interiorPlan.js bank()): the people in a branch, drawn with the street's
// crowd. Tellers behind the glass at each window in the bank's colours, a security guard by the doors, an advisor
// at the enquiries desk, the manager in the back office; customers queuing behind the rope, at the windows, at the
// cash machines and waiting on the sofas. A customer served at a window leaves and the next in the queue steps up.
// The vault is the job (later): P.bank.vault and P.bank.loot mark it.
import { People } from './characters.js';
import { bankColour } from './interiorPlan.js';

const mulberry = a => () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
const HELLO = ['Good morning, how can I help?', 'Next customer, please.', 'Hello there. Window three is free.', 'Can I help you with anything today?', 'Welcome to the branch.'];
const GUARD = ['Morning.', 'Mind how you go.', 'Queue’s on the left, sir.', 'Everything alright?'];
const pick = a => a[Math.floor(Math.random() * a.length)];

export class Banks {
  constructor(G, interiors) { this.G = G; this.I = interiors; }
  people(b) {
    if (b.people) return b.people;
    const s = b.site, P = b.plan, K = P.bank, I = this.I, R = mulberry(s.seed || s.id || 1), out = [];
    if (!K) return (b.people = out);
    const toW = (x, y) => I.toWorld(s, x, y), head = (dx, dy) => Math.atan2(s.ax[1] * dx + s.ay[1] * dy, s.ax[0] * dx + s.ay[0] * dy);
    const brand = bankColour(s.name, R);
    const person = (id, sp, look, extra = {}) => { const [x, z] = toW(sp.x, sp.y), h = head(sp.dx, sp.dy); const a = { id: `${id}-${s.id}`, x, y: extra.seated ? b.floor0 + 0.45 - 0.87 * (look.h || 1) : b.floor0, z, heading: h, base: h, look, visible: true, speed: 0, speedNow: 0, t: R() * 9, phase: R() * 6, pose: 'idle', lx: sp.x, ly: sp.y, ...extra }; out.push(a); return a; };
    const staffLook = () => ({ ...People.randomLook(R, { work: true }), top: brand, cap: false, hood: false, bag: false, umbrella: 0, carrier: false });
    K.tellers.forEach((sp, k) => person('teller' + k, sp, staffLook(), { staff: true, teller: k }));
    person('guard', K.guard, { ...People.randomLook(R, { work: true }), top: 0x1b1f2a, legs: 0x1b1f2a, cap: true, umbrella: 0, carrier: false }, { staff: true, guard: true });
    person('advisor', K.advisor, staffLook(), { staff: true, advisor: true });
    person('manager', K.manager, { ...staffLook(), top: 0x2a2d33 }, { staff: true, manager: true });
    // customers: at about half the windows, a few in the queue, someone at a cash machine, someone waiting
    const cust = (id, sp, extra) => person(id, sp, { ...People.randomLook(R), umbrella: 0 }, { customer: true, ...extra });
    K.windows.forEach((sp, k) => { if (R() < 0.55) cust('atwin' + k, sp, { atWindow: k, wait: 6 + R() * 14 }); });
    const nq = Math.min(K.queue.length, 1 + Math.floor(R() * 3));
    for (let k = 0; k < nq; k++) cust('queue' + k, K.queue[k], { queue: k });
    if (K.atms?.length && R() < 0.8) cust('atm', K.atms[0], { atm: true, wait: 5 + R() * 10 });
    (P.seats || []).slice(0, 1 + Math.floor(R() * 2)).forEach((sp, k) => cust('seat' + k, sp, { seated: true, pose: 'seated' }));
    return (b.people = out);
  }
  update(dt, b, me) {
    const G = this.G, people = this.people(b), K = b.plan.bank; if (!K) return;
    const s = b.site, I = this.I, head = (dx, dy) => Math.atan2(s.ax[1] * dx + s.ay[1] * dy, s.ax[0] * dx + s.ay[0] * dy);
    const inside = me.inside === s.id;
    const walk = (a, tx, ty, sp = 1.0) => {
      const dx = tx - a.lx, dy = ty - a.ly, d = Math.hypot(dx, dy);
      if (d < 0.05) { a.lx = tx; a.ly = ty; a.speedNow = 0; a.pose = a.seated ? 'seated' : 'idle'; [a.x, a.z] = I.toWorld(s, a.lx, a.ly); return true; }
      const k = Math.min(d, sp * dt); a.lx += dx / d * k; a.ly += dy / d * k; a.heading = head(dx, dy); a.pose = 'walk'; a.speedNow = sp; a.phase = (a.phase + dt * 3.4) % 6.283;
      [a.x, a.z] = I.toWorld(s, a.lx, a.ly); return false;
    };
    // (v0.93, bankJobs.js) a hold-up: hands up behind the glass, everyone else down on the floor, for two minutes
    const held = b.robbedAt != null && G.time - b.robbedAt < 120;
    for (const a of people) {
      a.t += dt;
      if (held && !a.gone) { a.pose = a.staff && !a.guard ? 'hands' : 'shelter'; a.speedNow = 0; if (inside) a.heading = Math.atan2(me.z - a.z, me.x - a.x); continue; }
      if (a.staff) {
        const near = inside && Math.hypot(me.x - a.x, me.z - a.z) < 3.2;
        if (near) a.heading = Math.atan2(me.z - a.z, me.x - a.x); else a.heading += (a.base - a.heading) * Math.min(1, dt * 2);
        a.pose = a.teller != null && people.some(c => c.atWindow === a.teller && !c.leaving) ? (a.t % 9 < 6 ? 'talk' : 'idle') : a.manager ? (a.t % 20 < 7 ? 'phone' : 'idle') : 'idle';
        if (near && (a.guard || a.teller != null) && !b._greet?.has(a.id)) { (b._greet ??= new Set()).add(a.id); G.hud?.toast?.('“' + (G.barks?.line?.(a, a.guard ? 'bank_guard' : 'bank_hello') || pick(a.guard ? GUARD : HELLO)) + '”', 2.2); }
        continue;
      }
      // customers
      if (a.leaving) {
        if (walk(a, s.plan.exit.x, 0.6, 1.15)) { a.leaving = false; a.visible = false; a.gone = true; a.respawn = 8 + Math.random() * 20; }
        continue;
      }
      if (a.gone) {   // a while later, someone new joins the back of the queue
        a.respawn -= dt; if (a.respawn > 0) continue;
        const free = K.queue.findIndex((q, i) => !people.some(c => c !== a && !c.gone && c.queue === i));
        if (free < 0) { a.respawn = 5; continue; }
        a.gone = false; a.visible = true; a.atWindow = null; a.atm = false; a.seated = false; a.queue = free; a.look = { ...People.randomLook(Math.random), umbrella: 0 };
        a.lx = s.plan.exit.x; a.ly = 0.6; continue;
      }
      if (a.atWindow != null) {
        const w = K.windows[a.atWindow];
        if (!walk(a, w.x, w.y)) continue;
        a.heading = head(w.dx, w.dy); a.pose = a.t % 7 < 4 ? 'talk' : 'idle';
        a.wait = (a.wait ?? 10) - dt; if (a.wait <= 0) { a.leaving = true; a.atWindow = null; }
        continue;
      }
      if (a.queue != null) {
        const q = K.queue[a.queue]; walk(a, q.x, q.y, 0.9);
        if (a.speedNow === 0) a.heading = head(q.dx, q.dy);
        // the front of the queue steps up to a free window; the rest shuffle forward
        if (a.queue === 0) {
          const free = K.windows.findIndex((w, i) => !people.some(c => c !== a && !c.gone && c.atWindow === i));
          if (free >= 0 && a.speedNow === 0) { a.queue = null; a.atWindow = free; a.wait = 8 + Math.random() * 14; }
        } else if (!people.some(c => c !== a && !c.gone && c.queue === a.queue - 1)) a.queue--;
        continue;
      }
      if (a.atm) { a.pose = a.t % 6 < 4 ? 'phone' : 'idle'; a.wait -= dt; if (a.wait <= 0) { a.atm = false; a.leaving = true; } continue; }
      if (a.seated) { a.pose = 'seated'; a.speedNow = 0; if (a.t % 30 < 0.02) a.heading = a.base; }
    }
  }
}
