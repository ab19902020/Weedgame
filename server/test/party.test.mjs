import test from 'node:test';
import assert from 'node:assert/strict';
import { WebSocket } from 'ws';
import { serve } from '../server.mjs';
import { cleanName, Party63 } from '../party.mjs';

const hex = (i) => String(i).padStart(32, 'a').replace(/[^0-9a-f]/g, '0'), wait = (ms) => new Promise((r) => setTimeout(r, ms));
class Bot {
  constructor(port, i, o = {}) { this.port = port; this.secret = hex(i); this.o = { name: 'Bot ' + i, ...o }; this.in = []; this.bin = []; this.w = []; }
  on() { return new Promise((ok, no) => { this.ws = new WebSocket('ws://127.0.0.1:' + this.port); this.ws.on('open', () => this.say({ t: 'hello', v: 1, secret: this.secret, ...this.o })); this.ws.on('message', (d, b) => { if (b) return this.bin.push(d); const m = JSON.parse(d); this.in.push(m); if (m.t === 'welcome') { this.code = m.code; ok(this); } if (m.t === 'fadd') this.o.friends = [...(this.o.friends || []), m.code]; for (const w of [...this.w]) if (w.f(m)) { this.w.splice(this.w.indexOf(w), 1); w.ok(m); } }); this.ws.on('close', (c) => { this.closed = c; }); this.ws.on('error', no); }); }
  say(m) { this.ws.send(JSON.stringify(m)); return this; }
  get(t, f = () => true, ms = 1500) { const h = this.in.find((m) => m.t === t && !m.seen && f(m)); if (h) { h.seen = 1; return Promise.resolve(h); } return new Promise((ok, no) => { const w = { f: (m) => m.t === t && f(m) && (m.seen = 1), ok }; this.w.push(w); setTimeout(() => { if (this.w.includes(w)) { this.w.splice(this.w.indexOf(w), 1); no(new Error(this.o.name + ' waited for ' + t + '; got ' + JSON.stringify(this.in.slice(-5)))); } }, ms); }); }
  none(t, ms = 150) { this.in = this.in.filter((m) => m.t !== t); return wait(ms).then(() => assert.equal(this.in.filter((m) => m.t === t).length, 0, 'no ' + t)); }
  pos(x, z) { const b = Buffer.alloc(20); b[0] = 1; b.writeFloatLE(x, 1); b.writeFloatLE(z, 5); this.ws.send(b); }
  off() { this.ws.close(); return wait(40); }
}
let S, next = 1; const bot = (o) => new Bot(S.port, next++, o).on(), bots = (n) => Promise.all(Array.from({ length: n }, () => bot()));
test.before(async () => { S = await serve({ port: 0, log: () => {}, limits: { resumeMs: 700, startMs: 100, propMs: 900 }, perIp: 400 }); });
test.after(() => S.close());
const friends = async (a, b) => { a.say({ t: 'freq', code: b.code }); const q = await b.get('freq'); b.say({ t: 'facc', code: q.code }); await a.get('fadd'); await b.get('fadd'); };
const party = async (n) => { const l = await bots(n); for (const b of l.slice(1)) { await friends(l[0], b); l[0].say({ t: 'pinv', code: b.code }); const i = await b.get('pinv'); b.say({ t: 'pacc', id: i.id }); await b.get('world'); await l[0].get('party', (m) => m.who.some((w) => w.name === b.o.name)); } return l; };

test('names', () => { assert.equal(cleanName('  Cal   Ward ', 'x'), 'Cal Ward'); assert.equal(cleanName('<b>Zed</b>', 'x'), 'bZedb'); for (const n of ['f u c k', 'Sh1t head', 'N4zi', '', 'a', '###']) assert.equal(cleanName(n, 'x'), 'x', n); for (const n of ['Scunthorpe', 'Peacock', 'Dickens', 'Zoë 7']) assert.notEqual(cleanName(n, 'x'), 'x', n); });
test('old version and rubbish are turned away', async () => { const b = new Bot(S.port, 9999); b.o.v = 0; b.on().catch(() => {}); await wait(120); assert.equal(b.in[0].k, 'old'); assert.equal(b.closed, 4002); const c = await bot(); c.ws.send('{{{'); c.ws.send(JSON.stringify({ t: 'constructor' })); c.ws.send('null'); c.say({ t: 'ping', c: 5 }); assert.equal((await c.get('pong')).c, 5); });
test('the code belongs to the secret', async () => { const a = await bot(), c = a.code; await a.off(); await a.on(); assert.equal(a.code, c); assert.match(c, /^[A-Z2-9]{8}$/); });

test('friends: ask, accept, see who is on, only when both agree', async () => {
  const [a, b] = await bots(2); a.say({ t: 'freq', code: b.code.toLowerCase().replace(/(....)/, '$1-') }); const q = await b.get('freq'); assert.equal(q.name, a.o.name); a.in = []; b.say({ t: 'facc', code: q.code });
  assert.equal((await a.get('fadd')).code, b.code); await b.get('fadd'); assert.equal((await b.get('friends', (m) => m.on[a.code])).on[a.code].on, 1); await b.off(); assert.equal((await a.get('friend', (m) => m.on === 0)).code, b.code);
  const c = await bot({ friends: [a.code] }); await c.get('friends', (m) => !Object.keys(m.on).length); // one-sided: nothing shown
  c.say({ t: 'facc', code: a.code }); assert.equal((await c.get('err')).k, 'gone'); // nobody asked
});
test('a request waits for somebody who is off', async () => { const [a, b] = await bots(2); await b.off(); await wait(1300); a.say({ t: 'freq', code: b.code }); await a.get('ok'); await b.on(); await b.get('freq', (m) => m.code === a.code); await a.off(); await wait(1300); b.say({ t: 'facc', code: a.code }); await b.get('fadd'); await a.on(); assert.equal((await a.get('fadd')).code, b.code); });

test('private room: code, join, who is there, leave', async () => {
  const [a, b, c] = await bots(3); a.say({ t: 'create' }); const w = await a.get('world'); assert.match(w.code, /^[A-Z2-9]{6}$/); assert.equal(w.you, 1); b.say({ t: 'join', room: w.code.toLowerCase() }); const v = await b.get('world'); assert.equal(v.who.length, 2); assert.equal(v.seed, w.seed); assert.equal((await a.get('join')).name, b.o.name);
  assert.equal((await b.get('party', (m) => m.who.length === 2)).lead, 0); c.say({ t: 'join', room: 'AAAAAA' }); assert.equal((await c.get('err')).k, 'room'); b.say({ t: 'leave' }); assert.equal((await a.get('gone')).n, 2); await b.get('left');
});
test('no more than eight', async () => { const l = await bots(9); l[0].say({ t: 'create' }); const w = await l[0].get('world'); for (const b of l.slice(1, 8)) { b.say({ t: 'join', room: w.code }); await b.get('world'); } l[8].say({ t: 'join', room: w.code }); assert.equal((await l[8].get('err')).k, 'full'); });
test('open worlds fill up before a new one is made', async () => { const l = await bots(4); for (const b of l) { b.say({ t: 'quick' }); const w = await b.get('world'); b.wn = w.who.length; assert.equal(w.code, undefined); } assert.deepEqual(l.map((b) => b.wn), [1, 2, 3, 4]); // a friend made inside
  l[1].say({ t: 'freq', n: 3 }); const q = await l[2].get('freq'); l[2].say({ t: 'facc', code: q.code }); await l[1].get('fadd'); await l[2].get('fadd'); for (const b of l) b.say({ t: 'leave' }); await wait(60); });

test('the lead picks, friends accept, all start together', async () => {
  const [a, b, c] = await party(3); b.say({ t: 'pick', g: 'race:richfield' }); assert.equal((await b.get('err')).k, 'lead'); a.say({ t: 'pick', g: 'race:richfield', a: { car: 'supra' } });
  const p = await b.get('prop'); assert.equal(p.by, a.o.name); assert.equal(p.g, 'race:richfield'); assert.equal(p.a.car, 'supra'); b.say({ t: 'ans', id: p.id, yes: 1 }); await a.get('prop', (m) => m.yes.length === 2); c.say({ t: 'ans', id: p.id, yes: 1 });
  const s = await Promise.all([a, b, c].map((x) => x.get('start'))); assert.equal(new Set(s.map((m) => m.seed + ':' + m.at + ':' + m.who.join())).size, 1); assert.deepEqual(s[0].who, [1, 2, 3]); assert.equal(s[0].host, 1);
  b.say({ t: 'ev', s: 'g', k: 'lap', d: { n: 1 } }); const e = await a.get('ev'); assert.deepEqual([e.n, e.k, e.d.n, e.s], [2, 'lap', 1, 'g']); await c.get('ev');
  a.say({ t: 'gleave' }); assert.equal((await b.get('ghost')).n, 2); await b.get('gleft'); await c.get('ghost');
});
test('one says no: the others start; all say no: nothing; time runs out; the lead need not wait', async () => {
  const [a, b, c] = await party(3); const ask = async () => { a.say({ t: 'pick', g: 'swarm' }); const p = await b.get('prop', (m) => m.you === 0); await c.get('prop', (m) => m.id === p.id); return p.id; };
  let id = await ask(); b.say({ t: 'ans', id, yes: 0 }); c.say({ t: 'ans', id, yes: 1 }); assert.deepEqual((await a.get('start')).who, [1, 3]); assert.equal((await b.get('propend')).why, 'started');
  id = await ask(); b.say({ t: 'ans', id, yes: 0 }); c.say({ t: 'ans', id, yes: 0 }); assert.equal((await a.get('propend')).why, 'no');
  id = await ask(); b.say({ t: 'ans', id, yes: 1 }); assert.deepEqual((await a.get('start', () => true, 2500)).who, [1, 2]); id = await ask(); b.say({ t: 'ans', id, yes: 1 }); await a.get('prop', (m) => m.id === id && m.yes.length === 2); a.say({ t: 'go' }); await b.get('start', (m) => m.id === id); id = await ask(); a.say({ t: 'cancel' }); await b.get('propend', (m) => m.why === 'cancel');
});
test('the lead goes: somebody else leads; the lead hands over; kick', async () => { const [a, b, c] = await party(3); a.say({ t: 'plead', n: 2 }); await b.get('party', (m) => m.lead === 1); b.say({ t: 'pkick', n: 3 }); await c.get('kicked'); await c.get('left'); b.say({ t: 'pleave' }); await a.get('party', (m) => m.lead === 1 && m.who.length === 1); });
test('a drop: back within the time keeps the place; too late loses it', async () => {
  const [a, b] = await party(2); a.say({ t: 'pick', g: 'kart' }); const p = await b.get('prop'); b.say({ t: 'ans', id: p.id, yes: 1 }); await b.get('start'); await b.off(); assert.equal((await a.get('lag')).n, 2); b.in = []; await b.on(); const w = await b.get('world'); assert.equal(w.you, 2); assert.equal((await a.get('back')).n, 2); await b.off(); assert.equal((await a.get('gone', () => true, 2500)).n, 2); });
test('a second phone with the same player closes the first', async () => { const a = await bot(), b = new Bot(S.port, 0); b.secret = a.secret; await b.on(); await wait(60); assert.equal(a.closed, 4001); assert.equal(b.code, a.code); b.say({ t: 'ping', c: 1 }); await b.get('pong'); });

test('positions: to the others, with who it is; seldom to far away', async () => {
  const [a, b, c] = await party(3); c.pos(9000, 0); b.pos(10, 0); await wait(50); for (const x of [a, b, c]) x.bin = []; for (let i = 0; i < 40; i++) { a.pos(i, 0); await wait(4); } await wait(60);
  assert.ok(b.bin.length >= 38, 'near ' + b.bin.length); assert.equal(b.bin[0][1], 1); assert.equal(b.bin.at(-1).readFloatLE(2), 39); assert.equal(b.bin[0].length, 21); assert.ok(c.bin.length >= 3 && c.bin.length <= 14, 'far ' + c.bin.length); assert.equal(a.bin.length, 0);
});
test('blocked: not seen, no invites, no shared open world', async () => {
  const [a, b] = await bots(2); a.say({ t: 'quick' }); await a.get('world'); b.say({ t: 'quick' }); const w = await b.get('world'); assert.equal(w.who.length, 2); b.say({ t: 'block', n: w.who.find((x) => x.name === a.o.name).n }); const k = await b.get('blocked'); await a.get('gone'); a.in = []; b.bin = []; a.pos(1, 1); a.say({ t: 'ev', k: 'hi' }); await wait(60); assert.equal(b.bin.length, 0); await b.none('ev');
  a.say({ t: 'freq', code: b.code }); await b.none('freq'); await b.off(); await wait(1300); b.o.blocks = [k.b]; await b.on(); b.say({ t: 'quick' }); const v = await b.get('world', (m) => m.who.length === 1); assert.equal(v.who.length, 1); for (const x of [a, b]) x.say({ t: 'leave' }); await wait(40);
});
test('five different reports in a day: no open worlds', async () => { const l = await bots(6), t = l[0]; t.say({ t: 'create' }); const w = await t.get('world'); for (const b of l.slice(1)) { b.say({ t: 'join', room: w.code }); await b.get('world'); b.say({ t: 'report', n: 1, why: 'cheating' }); await b.get('ok'); } for (const b of l) b.say({ t: 'leave' }); await wait(60); t.say({ t: 'quick' }); assert.equal((await t.get('err')).k, 'reported'); });
test('flooding is cut off, others go on', async () => { const [a, b] = await bots(2); for (let i = 0; i < 700; i++) a.say({ t: 'ping', c: i }); await wait(250); assert.equal(a.closed, 1008); b.say({ t: 'ping', c: 2 }); await b.get('pong'); });
test('the world keeps its host and its weather', async () => { const [a, b] = await party(2); b.say({ t: 'env', d: { h: 1 } }); a.say({ t: 'env', d: { h: 21.5, w: 'rain' } }); assert.equal((await b.get('env')).d.h, 21.5); a.say({ t: 'leave' }); assert.equal((await b.get('host')).n, 2); });
test('thousands of steps at random leave nothing behind', () => {
  let t = 0; const P = new Party63({ now: () => t, limits: { resumeMs: 1000 } }), L = [], r = ((s) => () => (s = (s * 16807) % 2147483647) / 2147483647)(7), pick = (a) => a[Math.floor(r() * a.length)];
  const mk = (i) => { const l = { i, last: null, u: null, props: null, send(m) { if (m.t === 'prop') this.prop = m; if (m.t === 'pinv') this.inv = m.id; if (m.t === 'freq') this.fr = m.code; }, sendState() {}, close() {} }; return l; };
  for (let i = 0; i < 40; i++) { const l = mk(i); l.sec = hex(5e6 + i); L.push(l); }
  for (let k = 0; k < 30000; k++) {
    t += 40; const l = pick(L); if (!l.u || l.u.gone) { const x = P.hello({ v: 1, secret: l.sec, name: 'P' + l.i, friends: L.filter((o) => o.u).map((o) => o.u.code).slice(0, 20) }, l); l.u = x.u; continue; } if (l.u.lost) { P.hello({ v: 1, secret: l.sec, name: 'P' + l.i, friends: [...l.u.friends] }, l); continue; } const o = pick(L), u = l.u;
    const a = [() => P.create(u, {}), () => P.quick(u), () => P.msg(u, { t: 'leave' }), () => P.msg(u, { t: 'pleave' }), () => o.u && P.pinv(u, { code: o.u.code }), () => l.inv && P.pacc(u, { id: l.inv }), () => P.pick(u, { g: 'race:x' }), () => l.prop && P.ans(u, { id: l.prop.id, yes: r() < 0.7 }), () => P.go(u), () => P.leaveGame(u), () => P.drop(u, l), () => o.u && P.msg(u, { t: 'fjoin', code: o.u.code }), () => P.pkick(u, { n: 1 + Math.floor(r() * 8) }), () => P.plead(u, { n: 1 + Math.floor(r() * 8) }), () => o.u && r() < 0.05 && P.block(u, { code: o.u.code }), () => u.blocks.clear(), () => P.state(u, Buffer.alloc(20, 1)), () => P.ev(u, { k: 'x', s: 'g' })]; pick(a)(); P.tick();
    for (const w of P.worlds.values()) { assert.ok(w.who.size > 0 && w.who.size <= 8); assert.ok(w.who.has(w.host)); for (const [n, x] of w.who) assert.ok(x.world === w && x.n === n); }
    for (const p of P.parties.values()) { assert.ok(p.who.size > 0 && p.who.size <= 8); assert.ok(p.who.has(p.lead.id)); for (const x of p.who.values()) assert.equal(x.party, p); if (p.prop) assert.ok(p.prop.yes.has(p.lead)); } for (const x of P.users.values()) { assert.ok(x.party); if (x.game) assert.ok(x.game.who.has(x) && x.game.who.has(x.game.host)); }
  }
  for (const l of L) if (l.u && !l.u.gone && !l.u.lost) P.drop(l.u, l); t += 5000; P.tick(); P.tick(); assert.deepEqual([P.users.size, P.worlds.size, P.parties.size, P.byCode.size], [0, 0, 0, 0]);
});

test('a game goes on when the phone that runs it drops out or goes quiet, and comes back as a guest', () => {
  let t = 1e6; const P = new Party63({ now: () => t }), mk = (i) => { const l = { got: [], send: (m) => l.got.push(m), close() {} }; l.u = P.hello({ v: 1, secret: String(i).repeat(32), name: 'N' + i }, l).u; return l; }, a = mk(1), b = mk(2), c = mk(3);
  P.msg(a.u, { t: 'create' }); const code = a.u.world.code; for (const l of [b, c]) P.msg(l.u, { t: 'join', room: code }); assert.equal(a.u.party.who.size, 3);
  P.msg(a.u, { t: 'pick', g: 'swarm' }); const id = b.got.findLast((m) => m.t === 'prop').id; for (const l of [b, c]) P.msg(l.u, { t: 'ans', id, yes: 1 }); assert.equal(a.u.game.host, a.u); const g = a.u.game, run = (s, who) => { for (let i = 0; i < s * 2; i++) { t += 500; for (const l of who) P.msg(l.u, { t: 'ping', c: 1 }); P.tick(); } };
  run(30, [a, b, c]); assert.equal(g.host, a.u); P.drop(a.u, a); run(1, [b, c]); assert.equal(g.host, a.u); run(2, [b, c]); assert.notEqual(g.host, a.u); const h = g.host === b.u ? b : c, o = h === b ? c : b; assert.equal(o.got.findLast((m) => m.t === 'ghost').n, h.u.n);
  const a2 = { got: [], send: (m) => a2.got.push(m), close() {} }; P.hello({ v: 1, secret: '1'.repeat(32), name: 'N1' }, a2); assert.equal(a2.got.findLast((m) => m.t === 'ghost').n, h.u.n); run(5, [a, b, c]); assert.equal(g.host, h.u);
  run(3, [a, o]); assert.equal(g.host, h.u); run(3, [a, o]); assert.notEqual(g.host, h.u); // quiet, but still connected
});

test('the server was started again: everybody drops back into the same room, the old lead leads', async () => {
  const R = await serve({ port: 0, log: () => {}, limits: {}, perIp: 400 }), l = []; for (let i = 0; i < 3; i++) { const b = new Bot(R.port, 800 + i); l.push(b); await b.on(); }
  const [a, b, c] = l; b.say({ t: 'join', room: 'ABCDE2', back: 1 }); assert.equal((await b.get('world')).code, 'ABCDE2');
  a.say({ t: 'join', room: 'abcde2', back: 1, lead: 1 }); assert.equal((await a.get('world')).who.length, 2); assert.equal((await a.get('party', (m) => m.who.length === 2)).lead, 1);
  c.say({ t: 'join', room: 'ABCDE2', back: 1, lead: 1 }); assert.equal((await c.get('world')).who.length, 3); assert.equal((await c.get('party', (m) => m.who.length === 3)).lead, 0); // only one takes the lead back
  const d = new Bot(R.port, 805); await d.on(); d.say({ t: 'join', room: 'ZZZZZ9' }); assert.equal((await d.get('err')).k, 'room'); d.say({ t: 'join', room: 'ZZ', back: 1 }); assert.equal((await d.get('err')).k, 'room'); R.close();
});
