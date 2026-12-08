// Buying things in a shop (v0.93): at the till, without a weapon out, the shopkeeper serves you (with one out it's
// still "Rob the till": robbery.js). Food and drink put health back (a meal deal more than a bag of crisps); water
// and coffee sober you up a bit; and there are scratchcards. The till's menu also offers the bare-handed robbery.
import { Counter, money } from './counter.js';
import { cash, spend } from './food.js';

// [name, price, health, sober (units off), note]
export const SHOP_ITEMS = [
  ['Meal deal', 3.5, 30, 0, 'Sandwich, crisps and a drink'], ['Energy drink', 1.99, 15, 0, 'Wings not included'],
  ['Chocolate bar', 1.1, 10, 0, ''], ['Crisps', 1.0, 8, 0, 'Prawn cocktail'], ['Bottle of water', 0.95, 5, 2, 'Sobers you up a bit'],
  ['Coffee', 2.2, 5, 3, 'Sobers you up'], ['Sausage roll', 1.6, 18, 0, 'Still warm, allegedly'],
];
// the scratchcards: [chance, prize] rows, checked in order. The £2 card pays back about 88p in the pound, the £5 about 92p.
export const CARDS = {
  lucky: { name: 'Lucky 7s scratchcard', price: 2, rows: [[0.00005, 10000], [0.001, 200], [0.006, 50], [0.025, 10], [0.06, 4], [0.14, 2]] },
  big: { name: 'Big Money scratchcard', price: 5, rows: [[0.00002, 50000], [0.0008, 1000], [0.005, 100], [0.03, 25], [0.08, 10], [0.15, 5]] },
};
export function scratch(card, rand = Math.random) {
  let r = rand();
  for (const [p, prize] of card.rows) { if (r < p) return prize; r -= p; }
  return 0;
}
export function cardReturn(card) { return card.rows.reduce((a, [p, prize]) => a + p * prize, 0) / card.price; }

export class Shopping {
  constructor(G, interiors) { this.G = G; this.I = interiors; this.counter = new Counter(G); }
  open(IN) {
    const G = this.G, me = G.brothers.me, s = IN.site, rob = this.I.rob;
    const buy = it => () => {
      if (!spend(me, it[1])) return 'Not enough cash on you';
      me.hp = Math.min(100, (me.hp ?? 100) + it[2]);
      if (it[3]) me.drunk = Math.max(0, (me.drunk || 0) - it[3]);
      return `${it[0]} · ${money(it[1])}${it[2] ? ` · health ${Math.round(me.hp)}` : ''}`;
    };
    const card = c => () => {
      if (!spend(me, c.price)) return 'Not enough cash on you';
      const win = scratch(c);
      if (win) { me.cash = Math.round((cash(me) + win) * 100) / 100; G.audio?.packUi?.('crowd', win >= 100 ? 0.5 : 0.25); if (win >= 1000) G.hud?.banner?.(`Scratchcard jackpot: ${money(win)}!`, 'clear', 5); }
      return win ? `Winner! ${money(win)}` : 'No luck. Try again?';
    };
    this.counter.show({
      title: s.name || 'Shop', sub: 'Anything else?',
      stats: () => [`On you ${money(cash(me))}`, `Health ${Math.round(me.hp ?? 100)}`],
      rows: () => [
        ...SHOP_ITEMS.map(it => ({ label: it[0], sub: [it[2] ? `+${it[2]} health` : '', it[4]].filter(Boolean).join(' · '), price: it[1], disabled: cash(me) < it[1], act: buy(it) })),
        ...Object.values(CARDS).map(c => ({ label: c.name, sub: `Top prize ${money(c.rows[0][1])}`, price: c.price, disabled: cash(me) < c.price, act: card(c) })),
        { label: 'Rob the till', sub: 'Bare-handed: they might not have it', price: '', danger: true, wide: true, act: () => { rob.start(IN); return 'close'; } },
      ],
      near: () => this.I.at(me) === IN && !!rob.tillAt(IN, me),
    });
    const clerk = rob.people(IN)[0]; if (clerk) G.barks?.say?.(clerk, 'shop_hello', { force: true });
  }
}
