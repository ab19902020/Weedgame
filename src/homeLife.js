// Life at home (v0.93), in any house you're in (the radio and the sofa's telly are interiors.js and homeTV.js):
//  - the bed: sleep. Through the night it's morning (07:00) when you wake, by day a few hours go by; you wake with
//    full health and a clear head, and the game's saved
//  - the fridge: something out of it (health back); once in a while, it doesn't refill itself straight away
// The pub's jukebox and a home's radio are the radio (radio.js); the sofa is homeTV.js.
export const BED = /^bed\d$/, FRIDGE = /^fridge\d?$/;
export const WAKE = 7, NAP = 3;
const SNACKS = ['a cold slice of pizza', 'last night\'s curry, cold', 'a yoghurt (two days out of date, fine)', 'a ham sandwich', 'a can of Coke and some cheese', 'a bowl of cereal'];
const pick = a => a[Math.floor(Math.random() * a.length)];
// hours to sleep from this hour: through the night to 07:00, by day a nap
export function sleepHours(h) {
  if (h >= 19 || h < WAKE) return ((WAKE - h) % 24 + 24) % 24 || 24;
  return NAP;
}

export class HomeLife {
  constructor(G, interiors) { this.G = G; this.I = interiors; this.fridgeAt = new Map(); }
  // the thing you're by: { item, kind }
  near(IN, me) {
    const P = IN.plan, [lx, ly] = this.I.toLocal(IN.site, me.x, me.z);
    for (const it of P.items) {
      const k = BED.test(it.type) ? 'bed' : FRIDGE.test(it.type) ? 'fridge' : null; if (!k) continue;
      const lv = P.levels[it.lv]; if (Math.abs(me.y - (IN.floor0 + (lv?.h || 0))) > 0.9) continue;
      // (next to it: within its own half-size and a step)
      const r = k === 'bed' ? Math.max(it.w, it.d) / 2 + 0.7 : 1.1;
      if (Math.hypot(lx - it.x, ly - it.y) < r) return { item: it, kind: k };
    }
    return null;
  }
  prompt(IN, me) {
    const n = this.near(IN, me); if (!n) return null;
    if (n.kind === 'bed') { const h = this.G.world.hours(); return { text: h >= 19 || h < WAKE ? 'Sleep till morning' : 'Have a nap', act: 'sleep', site: IN.site }; }
    return { text: 'Raid the fridge', act: 'fridge', site: IN.site };
  }
  act(p) {
    const G = this.G, me = G.brothers.me, IN = this.I.at(me); if (!IN) return false;
    if (p.act === 'sleep') {
      if ((G.wanted?.level ?? 0) > 0) { G.hud?.toast?.('You can\'t sleep with the police after you', 3); return true; }
      const h = G.world.hours(), hrs = sleepHours(h);
      this.I.fadeOut(() => {
        G.world.s.t += hrs * 3600;   // (forward: the weather's clock and the day carry on from there)
        me.hp = 100; me.drunk = 0;
        G.save?.now?.();
        const w = G.world.hours(), hh = String(Math.floor(w)).padStart(2, '0'), mm = String(Math.floor(w % 1 * 60)).padStart(2, '0');
        G.hud?.toast?.(`${me.short} slept ${Math.round(hrs)} hours · ${hh}:${mm} · health full · game saved`, 4);
      });
      return true;
    }
    if (p.act === 'fridge') {
      const last = this.fridgeAt.get(p.site.id) ?? -1e9;
      if (G.time - last < 300) { G.hud?.toast?.('Nothing left in there but ketchup', 2.5); return true; }
      this.fridgeAt.set(p.site.id, G.time);
      me.hp = Math.min(100, (me.hp ?? 100) + 25);
      G.hud?.toast?.(`${me.short} has ${pick(SNACKS)} · health ${Math.round(me.hp)}`, 3);
      return true;
    }
    return false;
  }
}
