// (v1.7.15) Mick: the man who wants cars out of people's garages.
//
// There's no app that opens garage doors any more. A while into the game an unknown number rings: Mick. He's got your
// number from somebody, heard you can get cars. There's a nice one sat in a garage on the side of a house
// (houseGarages.js), he's had the door's fob copied, and he'll pay for it delivered clean to his lock-up (one of the
// yards by the body shops: carOrders.js DROPS). Say yes and it's a job like Dex's (carOrders.js, kind 'garage': the
// route, the door opening for you, the delivery, the money). The first three he rings you with himself, a while after
// the last one's done; after that he says to ring him when you want work, and from the phone's Contacts he tells you
// if he's got one today (one a game day at most, and not every day).
// A garage you've had a car out of on one of his jobs: you keep the fob (houseGarages.js known), and can go back to it
// any time, job or not, for whatever's in there next. What you take off the job is yours to keep.
import { CATALOGUE } from './dealerData.js';

const DAY = 86400;
const FIRST = 300;              // seconds of free play before his first call
const AGAIN = 3 * 3600;         // game time between his own calls (the first three jobs)
const RECALL = 6 * 60;          // a missed call: he tries again this much later (game seconds, at 1 game min a real second ~)
const OFFERED = 3;              // jobs he rings you with before it's 'ring me'
const PRESTIGE = CATALOGUE.prestige.filter(c => c.model !== 'rangerover' && c.model !== 'hyperw16');
const money = n => '£' + Math.round(n).toLocaleString('en-GB');
const pick = a => a[Math.floor(Math.random() * a.length) % a.length];

export class Mick {
  constructor(G) { this.G = G; this.freeT = 0; this._t = 1; }
  get me() { return this.G.brothers.me; }
  get S() { const me = this.me; return (me.mick ||= { calls: 0, jobs: 0, done: 0, next: 0, day: -1, asked: -1, offer: null }); }
  get day() { return Math.floor((this.G.world.time || 0) / DAY); }
  // his job on the go (carOrders' active order, if it's his)
  job() { const o = this.G.carOrders?.active; return o?.from === 'mick' ? o : null; }
  // a garage for a job: one you've not been in yet if there is one, a fair drive from where you are
  garageFor() {
    const H = this.G.houseGarages, me = this.me; if (!H) return null;
    const ok = H.list.filter(g => Math.hypot(g.x - me.x, g.z - me.z) > 350 && H.stocked(g) && !g.order);
    const fresh = ok.filter(g => !H.known(g));
    return pick(fresh.length ? fresh : ok) || null;
  }
  // the job itself: a car, the garage, the money, his lock-up
  makeOffer() {
    const g = this.garageFor(); if (!g) return null;
    const c = pick(PRESTIGE), O = this.G.carOrders, o = O.base(c, 'garage');
    o.from = 'mick'; o.garage = g.id; o.x = g.doorX; o.z = g.doorZ;
    o.where = `In a garage on ${g.street || g.area}, ${g.area}`;
    o.drop = O.dropFor(o.x, o.z); if (o.drop) o.drop.name = o.drop.name.replace(/^Dex's lock-up/, 'Mick’s lock-up');
    o.pay = Math.round(o.pay * 1.2 / 50) * 50;
    o.line = `${c.name} in a garage on ${g.street || g.area}. ${money(o.pay)}`;
    return o;
  }
  // ---------------------------------------------------------------- the calls
  // he rings with a job (the first three)
  ringWithJob() {
    const G = this.G, S = this.S, o = this.makeOffer(); if (!o) return false;
    const first = !G.calls.knows('mick'), g = G.houseGarages.byId.get(o.garage);
    const lines = first ? [
      ['them', 'Alright. You don’t know me. Name’s Mick.'],
      ['me', 'Who gave you this number?'],
      ['them', 'A mate of a mate. Word is you can get cars. Nice ones.'],
      ['them', `There’s a ${o.name} sat in a garage on ${g.street || g.area}, over ${g.area}. Owner’s away.`],
      ['them', 'I’ve had the fob for the door copied. Get there, the door comes up for you.'],
      ['them', `Bring it to ${o.drop?.name || 'my lock-up'}. Not a scratch on it and it’s ${money(o.pay)}.`],
      ['them', 'You in?'],
    ] : [
      ['them', pick(['Mick. Got another one for you.', 'It’s Mick. You free?', 'Mick here. Another motor going begging.'])],
      ['them', `${o.name}. Garage on ${g.street || g.area}, ${g.area}. Same as before: the fob’s sorted.`],
      ['them', `${o.drop?.name || 'The lock-up'}. ${money(o.pay)} if it’s clean.`],
      ['them', 'Well?'],
    ];
    S.offer = o; S.calls++;
    G.calls.ring('mick', lines, {
      unknown: 'Unknown number',
      onAnswer: () => G.calls.meet('mick'),
      onMiss: () => { S.offer = null; S.next = G.world.time + RECALL; },
      choice: [
        ['I’m in', () => { this.take(o); return [['me', 'Go on then.'], ['them', S.jobs + 1 >= OFFERED ? 'Good lad. Do this and after, you ring me when you want work.' : 'Good lad. Don’t keep me waiting.']]; }],
        ['Not now', () => { S.offer = null; S.next = G.world.time + AGAIN; return [['me', 'Not today, Mick.'], ['them', 'Your loss. I’ll be in touch.']]; }],
      ],
    });
    return true;
  }
  take(o) {
    const G = this.G, O = G.carOrders, S = this.S;
    S.offer = null; S.jobs++; S.day = this.day;
    O.S.list = O.S.list.filter(q => q.id !== o.id); O.S.list.push(o);
    O.accept(o.id);
  }
  // you ring him (Contacts)
  dial() {
    const G = this.G, S = this.S, day = this.day;
    G.calls.dial('mick', () => {
      if (this.job()) return [['me', 'Mick.'], ['them', 'You’ve still got my motor. Get it to the lock-up, then we’ll talk.']];
      if (S.jobs < OFFERED) return [['me', 'Mick. Got anything?'], ['them', 'Don’t ring me, I’ll ring you. I’ve got your number.']];
      // one a day at most, and not every day
      const ready = S.day !== day && hash(day * 7 + 3) < 0.65;
      if (!ready) { S.asked = day; return [['me', 'Mick. Got anything?'], ['them', pick(['Nothing today. Try me tomorrow.', 'Quiet today, son. Tomorrow.', 'Nothing worth the bother today. Ring me tomorrow.'])]]; }
      const o = this.makeOffer();
      if (!o) return [['me', 'Mick. Got anything?'], ['them', 'Nothing today. Try me tomorrow.']];
      S.offer = o;
      const g = G.houseGarages.byId.get(o.garage);
      this._dialOffer = o;
      return [['me', 'Mick. Got anything?'], ['them', `As it goes. ${o.name}, garage on ${g.street || g.area}, ${g.area}. Fob’s sorted.`], ['them', `${o.drop?.name || 'The lock-up'}. ${money(o.pay)}. Want it?`]];
    }, {
      onEnd: () => { this._dialOffer = null; },
      choice: () => { const o = this._dialOffer; return o ? [
        ['Yes', () => { this.take(o); this._dialOffer = null; return [['me', 'Yeah, I’ll have it.'], ['them', 'Good lad.']]; }],
        ['No', () => { S.offer = null; this._dialOffer = null; return [['me', 'Not this one.'], ['them', 'Suit yourself.']]; }],
      ] : null; },
    });
  }
  // a job done (carOrders.deliver)
  delivered(o) {
    const S = this.S; S.done++;
    S.next = this.G.world.time + AGAIN * (0.7 + Math.random() * 0.6);
    if (S.done === OFFERED) this.G.hud?.toast?.('Mick: “Nice work. Ring me when you want another.” · Contacts', 4.5);
  }
  // ---------------------------------------------------------------- per frame
  update(dt) {
    const G = this.G, me = this.me; if (!me || !G.calls) return;
    if ((this._t -= dt) > 0) return; this._t = 1;
    const S = this.S;
    if (S.jobs >= OFFERED || this.job() || G.calls.busy() || S.offer) return;
    if (!G.calls.free(me)) return;
    if (S.calls === 0) { this.freeT += 1; if (this.freeT < FIRST) return; }
    else if (G.world.time < S.next) return;
    this.ringWithJob();
  }
}
function hash(n) { n = Math.imul(n ^ 0x9e3779b9, 2654435761); n ^= n >>> 15; n = Math.imul(n, 0x85ebca6b); return ((n ^ n >>> 13) >>> 0) / 4294967296; }
