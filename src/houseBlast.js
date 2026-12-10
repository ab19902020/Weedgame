// (v1.7.21) A rocket into a house. combat.js detonate calls blast() for every rocket and grenade that goes off.
//   - whoever's inside the house it hit is killed: the family seen through the windows (or anyone in it you can't
//     see yet: the house is left empty when you go in, gutted);
//   - keep putting rockets into it and down it comes: the third hit on the same house (a house, a bungalow, a shop,
//     anything under wreckage.js BIG_AREA and BIG_TOP) flattens it, as an aircraft coming down on it does. A bigger
//     building (flats, offices) only takes the holes (buildingDamage.js).
// While a house lies flattened its door's gone (interiors.js skips a razed site); when the rubble's cleared away
// (wreckage.js clear, well behind you) it stands again.
import { pointInRing } from './tiles.js';
import { footprint, flattens } from './wreckage.js';
import { lived } from './breakInData.js';

const HITS_TO_RAZE = 3, NEAR = 2.5;

export class HouseBlast {
  constructor(G) { this.G = G; this.hits = new WeakMap(); }

  // the building a blast at pos went off in or against: its footprint (inside it, or within NEAR of its walls)
  hitAt(pos) {
    let hit = null;
    this.G.tiles.buildingsNear?.(pos.x, pos.z, 12, (P, s, n, top, base, meta) => {
      if (n < 3 || !meta || pos.y > top + 2 || pos.y < base - 2) return;
      const inside = pointInRing(P, s, n, pos.x, pos.z), f = footprint(P, s, n);
      const dx = pos.x - f.cx, dz = pos.z - f.cz;
      const ox = Math.max(0, Math.abs(dx * f.ax + dz * f.az) - f.hx), oz = Math.max(0, Math.abs(-dx * f.az + dz * f.ax) - f.hz);
      const d = inside ? -1 : Math.hypot(ox, oz);
      if (d < NEAR && (!hit || d < hit.d)) hit = { P, s, n, top, base, f, d, inside };
    });
    return hit;
  }
  // the enterable places in that building (the middle of each site's plan inside its footprint)
  sitesIn(hit) {
    const I = this.G.interiors, out = [];
    for (const s of I?.sites || []) {
      if (s.prison || s.brothersHome || s.kind === 'casino' || s.kind === 'estate') continue;
      if (Math.abs(s.dx - hit.f.cx) > 40 || Math.abs(s.dz - hit.f.cz) > 40) continue;
      const [cx, cz] = I.toWorld(s, s.W / 2, s.D / 2);
      if (pointInRing(hit.P, hit.s, hit.n, cx, cz)) out.push(s);
    }
    return out;
  }

  blast(pos, radius, dmg) {
    const G = this.G, I = G.interiors;
    if (!I || dmg < 150) return null;   // (a rocket or a grenade, not a car going up)
    const hit = this.hitAt(pos); if (!hit) return null;
    const sites = this.sitesIn(hit), me = G.brothers.me, IN = I.at?.(me);
    // everyone inside dies: a rocket through the front of a house leaves nobody standing in it
    let killed = 0; const small = flattens(hit.f, hit.top, hit.base);
    for (const s of sites) {
      const b = I.built.get(s.id);
      if (b) {
        for (const a of [...I.peopleOf(b)]) {
          if (a.gone || a.dead) continue;
          const dx = a.x - pos.x, dz = a.z - pos.z, d = Math.hypot(dx, dz), dir = Math.atan2(dz, dx);
          const lethal = small || d < radius * 1.2;   // (a house: all of it; a big building: the rooms round the blast)
          I.hurt.shot(a);
          G.peds.hurt?.(a, dir, 'shot', lethal ? 1000 : dmg * 0.5, { s: 1.6, push: 3, zone: 'torso', big: true, by: 'player', how: 'explosion' });
          if (a.dead) killed++;
        }
        if (lived(s) && (killed || small)) s.gutted = true;   // (a house is gutted whoever's blast got them first: combat's own, or this)
      } else if (lived(s) && small) s.gutted = true;   // (the family you never saw: gone when you go in)
    }
    // and again and again: it comes down
    if (!small || !G.wreckage) return { hit, killed };
    let m = this.hits.get(hit.P); if (!m) this.hits.set(hit.P, m = new Map());
    const n = (m.get(hit.s) || 0) + 1; m.set(hit.s, n);
    if (n < HITS_TO_RAZE) return { hit, killed, n };
    // (not with you in it)
    if (IN && sites.includes(IN.site)) return { hit, killed, n };
    m.delete(hit.s);
    for (const s of sites) {
      s.razed = true; s.gutted = true;
      const b = I.built.get(s.id); if (b) I.drop?.(b);
      const nb = I.near.get(s.id); if (nb) I.dropNear(s.id, nb);
      if (s.auto) I.removeSite(s);
    }
    const R = G.wreckage.raze(hit, 1.2);
    if (R) R.sites = sites.filter(s => !s.auto);
    G.events?.emit?.('houseFlattened', { x: hit.f.cx, z: hit.f.cz, sites: sites.length });
    return { hit, killed, n, razed: true };
  }
}
