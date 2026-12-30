// The rules of playing together, without any network code: players, worlds (up to 8 in one county), parties with a lead,
// friend requests, invites, game proposals (the lead picks, friends accept, everybody starts at the same moment).
// Every player has send(object) and sendState(buffer). See PROTOCOL.md.
import crypto from 'node:crypto';

export const PROTO = 1;
export const LIMITS = { world: 8, party: 8, friends: 200, blocks: 200, pending: 20, pendingMs: 7 * 864e5, propMs: 30e3, startMs: 4000, resumeMs: 90e3, quietMs: 4000, loadMs: 20e3, args: 600, event: 4096, far: 450 };
const WHY = new Set(['name', 'cheating', 'spoiling', 'other']);
const B32 = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const sha = (s) => crypto.createHash('sha256').update(s).digest();
const b32 = (buf, n) => { let o = '', v = 0, b = 0; for (const x of buf) { v = (v << 8) | x; b += 8; while (b >= 5 && o.length < n) { b -= 5; o += B32[(v >> b) & 31]; } v &= (1 << b) - 1; if (o.length >= n) break; } return o; };
const rnd = (n) => b32(crypto.randomBytes(n), n);

// ---- names: letters, digits, space, - and _ ; nothing rude, also not with digits for letters or spaces between
const BAD = ['fuck', 'shit', 'cunt', 'nigg', 'fagg', 'paki', 'rape', 'rapist', 'hitler', 'nazi', 'wank', 'twat', 'bitch', 'whore', 'slut', 'penis', 'vagina', 'pussy', 'cock', 'dick', 'porn', 'retard', 'spastic', 'tranny', 'kike', 'chink', 'coon', 'gook', 'pedo', 'paedo', 'nonce', 'suicide', 'killyourself', 'kys', 'isis', 'admin', 'moderator'];
const OKAY = /scunthorpe|peacock|hancock|dickens|dickson|cockney|raccoon|grape|drape/g;
export function cleanName(s, fallback) {
  s = String(s ?? '').normalize('NFKC').replace(/[^\p{L}\p{N} _-]/gu, '').replace(/\s+/g, ' ').trim().slice(0, 16);
  const flat = s.toLowerCase().replace(/[013457$@]/g, (c) => ({ 0: 'o', 1: 'i', 3: 'e', 4: 'a', 5: 's', 7: 't', $: 's', '@': 'a' })[c]).replace(/[^\p{L}]/gu, '').replace(OKAY, '');
  if (s.replace(/[ _-]/g, '').length < 2 || BAD.some((b) => flat.includes(b))) return fallback;
  return s;
}
// how somebody looks: small numbers only
function cleanLook(l) { const o = {}; if (l && typeof l === 'object') for (const k of ['skin', 'hair', 'jacket', 'cast']) { const v = l[k] | 0; if (v >= 0 && v < 256) o[k] = v; } return o; }

export class Party63 {
  constructor({ now = Date.now, limits = {}, log = () => {}, store = null } = {}) {
    this.now = now; this.L = { ...LIMITS, ...limits }; this.log = log; this.store = store;
    this.users = new Map(); // id -> player (online, or lost for less than resumeMs)
    this.byCode = new Map();
    this.worlds = new Map(); // code -> world
    this.parties = new Map();
    this.pending = new Map(Object.entries(store?.load?.() || {})); // friend code -> [{k:'freq'|'fadd', code, name, at}]
    this.reports = new Map(); // id -> Map(reporter id -> time)
    this.nextParty = 1; this.stats = { peak: 0, starts: 0 };
  }

  // ---------------------------------------------------------------- who
  static ids(secret) { const h = sha('rtc63:' + secret); return { id: h.toString('hex', 0, 20), code: b32(h.subarray(20), 8), bid: b32(sha('b63:' + h.toString('hex')), 10) }; }

  hello(m, link) {
    if (m.v !== PROTO) return { err: 'old' };
    if (typeof m.secret !== 'string' || !/^[0-9a-f]{32,64}$/.test(m.secret)) return { err: 'bad' };
    const { id, code, bid } = Party63.ids(m.secret); let u = this.users.get(id); const now = this.now();
    if (u) { // the same player again: after a drop, or from a second phone (the old link closes)
      const old = u.link; u.link = link; u.lost = 0; if (old && old !== link) old.close(4001, 'elsewhere');
    } else { u = { id, code, bid, link, world: null, n: 0, party: null, lost: 0, friends: new Set(), blocks: new Set(), open: true, busy: null, stateN: 0, x: 0, z: 0 }; this.users.set(id, u); this.byCode.set(code, u); }
    u.name = cleanName(m.name, 'Player ' + (parseInt(id.slice(0, 6), 16) % 9000 + 1000)); u.look = cleanLook(m.look); u.open = m.open !== false;
    u.friends = new Set(list(m.friends, this.L.friends)); u.blocks = new Set(list(m.blocks, this.L.blocks)); u.at = now;
    if (!u.party) this.newParty(u);
    this.stats.peak = Math.max(this.stats.peak, this.online());
    this.send(u, { t: 'welcome', v: PROTO, code, name: u.name, time: now, max: this.L.world });
    const p = this.pending.get(code); if (p) { for (const q of p) if (now - q.at < this.L.pendingMs) this.send(u, q.k === 'freq' ? { t: 'freq', code: q.code, name: q.name } : { t: 'fadd', code: q.code, name: q.name }); this.pending.set(code, p.filter((q) => q.k === 'freq' && now - q.at < this.L.pendingMs)); this.save(); }
    if (u.world) { this.send(u, this.worldMsg(u.world, u)); this.cast(u.world, { t: 'back', n: u.n }, u); }
    this.sendParty(u.party); this.presence(u); this.tellFriends(u);
    if (u.party.prop) this.send(u, this.propMsg(u.party, u));
    if (u.game) this.send(u, { t: 'ghost', id: u.game.id, n: u.game.host.n });
    return { u };
  }
  online() { let n = 0; for (const u of this.users.values()) if (!u.lost) n++; return n; }
  send(u, m) { if (u && !u.lost && u.link) u.link.send(m); }
  cast(w, m, but, only) { for (const u of w.who.values()) if (u !== but && (!only || only.has(u.n)) && !this.shut(u, but)) this.send(u, m); }
  shut(a, b) { return !!(a && b && a !== b && (a.blocks.has(b.bid) || b.blocks.has(a.bid))); }

  drop(u, link) { if (u.link !== link) return; u.link = null; u.lost = this.now(); if (u.world) this.cast(u.world, { t: 'lag', n: u.n }, u); this.tellFriends(u); }
  bye(u) { this.leaveWorld(u, true); this.leaveParty(u, true); this.users.delete(u.id); if (this.byCode.get(u.code) === u) this.byCode.delete(u.code); u.gone = true; this.tellFriends(u); }

  // ---------------------------------------------------------------- friends: each phone keeps its own list; the server only passes on, and shows
  // who is on only when both have each other
  mutual(a, b) { return a.friends.has(b.code) && b.friends.has(a.code) && !this.shut(a, b); }
  where(u) { return u.world ? { on: 1, world: u.world.pub ? 'public' : 'private', n: u.world.who.size, max: this.L.world, room: u.open && u.world.who.size < this.L.world && u.party.who.size < this.L.party ? 1 : 0, busy: u.busy } : { on: 1, room: u.open && u.party.who.size < this.L.party ? 1 : 0 }; }
  presence(u) { const o = {}; for (const c of u.friends) { const f = this.byCode.get(c); if (f && !f.lost && this.mutual(u, f)) o[c] = { name: f.name, ...this.where(f) }; } this.send(u, { t: 'friends', on: o }); }
  tellFriends(u) { for (const c of u.friends) { const f = this.byCode.get(c); if (f && f !== u && this.mutual(u, f)) this.send(f, { t: 'friend', code: u.code, name: u.name, ...(u.lost || u.gone ? { on: 0 } : this.where(u)) }); } }
  save() { this.store?.save?.(Object.fromEntries([...this.pending].filter(([, v]) => v.length))); }
  who(u, m) { return m.n ? u.world?.who.get(m.n | 0) : typeof m.code === 'string' ? this.byCode.get(m.code.toUpperCase().replace(/[^A-Z2-9]/g, '')) : null; }
  post(code, q) { const l = (this.pending.get(code) || []).filter((o) => !(o.k === q.k && o.code === q.code)); if (l.length >= this.L.pending) l.shift(); l.push({ ...q, at: this.now() }); this.pending.set(code, l); if (this.pending.size > 2e4) this.pending.delete(this.pending.keys().next().value); this.save(); }

  freq(u, m) {
    const f = this.who(u, m), code = f?.code || String(m.code || '').toUpperCase().replace(/[^A-Z2-9]/g, '');
    if (code === u.code) return this.err(u, 'self'); if (code.length !== 8) return this.err(u, 'code');
    if (f && this.shut(u, f)) return this.send(u, { t: 'ok', k: 'freq' }); // no hint that one is blocked
    if (this.pending.get(u.code)?.some((q) => q.k === 'freq' && q.code === code)) return this.facc(u, { code });
    this.post(code, { k: 'freq', code: u.code, name: u.name }); if (f && !f.lost) this.send(f, { t: 'freq', code: u.code, name: u.name }); this.send(u, { t: 'ok', k: 'freq', name: f && m.n ? f.name : undefined });
  }
  facc(u, m) {
    const l = this.pending.get(u.code) || [], q = l.find((o) => o.k === 'freq' && o.code === m.code); if (!q) return this.err(u, 'gone');
    this.pending.set(u.code, l.filter((o) => o !== q)); this.save(); u.friends.add(q.code); this.send(u, { t: 'fadd', code: q.code, name: q.name });
    const f = this.byCode.get(q.code); if (f) f.friends.add(u.code); if (f && !f.lost) { this.send(f, { t: 'fadd', code: u.code, name: u.name }); this.presence(f); } else this.post(q.code, { k: 'fadd', code: u.code, name: u.name });
    this.presence(u);
  }
  fdec(u, m) { const l = this.pending.get(u.code); if (l) { this.pending.set(u.code, l.filter((o) => !(o.k === 'freq' && o.code === m.code))); this.save(); } }
  fdel(u, m) { const f = this.byCode.get(m.code); if (f && this.mutual(u, f)) this.send(f, { t: 'friend', code: u.code, on: 0 }); u.friends.delete(m.code); }

  block(u, m) {
    const f = this.who(u, m); if (!f || f === u) return; u.blocks.add(f.bid); u.friends.delete(f.code); this.send(u, { t: 'blocked', b: f.bid, name: f.name, code: m.code });
    if (u.party === f.party && u.party.who.size > 1) this.leaveParty(u); if (u.world && u.world === f.world) { this.send(u, { t: 'gone', n: f.n }); this.send(f, { t: 'gone', n: u.n }); } this.tellFriends(u);
  }
  unblock(u, m) { u.blocks.delete(String(m.b)); }
  report(u, m) {
    const f = this.who(u, m); if (!f || f === u || !WHY.has(m.why)) return; const r = this.reports.get(f.id) || new Map(); r.set(u.id, this.now()); this.reports.set(f.id, r);
    this.store?.report?.({ at: new Date(this.now()).toISOString(), who: f.bid, name: f.name, why: m.why, by: u.bid, times: r.size }); this.send(u, { t: 'ok', k: 'report' });
  }
  out(u) { const r = this.reports.get(u.id); if (!r) return false; const t = this.now() - 864e5; let n = 0; for (const x of r.values()) if (x > t) n++; return n >= 5; } // five different players in a day: no open worlds for the rest of it

  // ---------------------------------------------------------------- worlds
  newWorld(pub, code) { if (!code) do code = rnd(6); while (this.worlds.has(code)); const w = { code, pub: !!pub, who: new Map(), seed: crypto.randomInt(1, 2 ** 31), at: this.now(), env: null, host: 0 }; this.worlds.set(code, w); return w; }
  room(w) { return this.L.world - w.who.size; }
  worldMsg(w, u) { return { t: 'world', code: w.pub ? undefined : w.code, pub: w.pub ? 1 : 0, you: u.n, host: w.host, seed: w.seed, env: w.env, who: [...w.who.values()].filter((o) => !this.shut(u, o)).map((o) => this.card(o)) }; }
  card(u) { return { n: u.n, name: u.name, look: u.look, party: u.party?.id, lost: u.lost ? 1 : undefined, busy: u.busy || undefined }; }
  enter(u, w) {
    if (u.world === w) return true; if (this.room(w) < 1) return false; this.leaveWorld(u); let n = 1; while (w.who.has(n)) n++; u.n = n; u.world = w; w.who.set(n, u); if (!w.host) w.host = n;
    this.send(u, this.worldMsg(w, u)); this.cast(w, { t: 'join', ...this.card(u) }, u); this.tellFriends(u); return true;
  }
  leaveWorld(u, quiet) {
    const w = u.world; if (!w) return; this.leaveGame(u); w.who.delete(u.n); this.cast(w, { t: 'gone', n: u.n }, u); u.world = null; if (!quiet) this.send(u, { t: 'left' });
    if (!w.who.size) this.worlds.delete(w.code); else if (w.host === u.n) { w.host = Math.min(...[...w.who.values()].filter((o) => !o.lost).map((o) => o.n), 99); if (w.host === 99) w.host = [...w.who.keys()][0]; this.cast(w, { t: 'host', n: w.host }); }
    u.n = 0;
  }
  // the whole party goes along
  moveParty(p, w) { for (const o of p.who.values()) if (o.world !== w && !this.enter(o, w)) this.err(o, 'full'); this.sendParty(p); }
  needRoom(p, w) { let n = 0; for (const o of p.who.values()) if (o.world !== w) n++; return n; }
  create(u, m) { if (u.party.lead !== u) return this.err(u, 'lead'); this.moveParty(u.party, this.newWorld(!!m.pub && !this.out(u))); }
  quick(u) {
    const p = u.party; if (p.lead !== u) return this.err(u, 'lead'); for (const o of p.who.values()) if (this.out(o)) return this.err(u, 'reported'); let b = null;
    for (const w of this.worlds.values()) { if (!w.pub || w === u.world || this.room(w) < p.who.size) continue; let bad = false; for (const o of w.who.values()) for (const q of p.who.values()) if (this.shut(o, q)) bad = true; if (!bad && (!b || w.who.size > b.who.size)) b = w; }
    this.moveParty(p, b || this.newWorld(true));
  }
  join(u, m) { // with a room code
    const code = String(m.room || '').toUpperCase().replace(/[^A-Z2-9]/g, ''); let w = this.worlds.get(code);
    // back: this server was started again and forgot everybody; the first of the group to return opens the same room, the old lead leads again
    if (!w && m.back && code.length === 6 && !u.world) { w = this.newWorld(false, code); w.back = this.now(); }
    if (!w) return this.err(u, 'room'); if (w.pub) return this.err(u, 'room');
    for (const o of w.who.values()) if (o.blocks.has(u.bid)) return this.err(u, 'room'); if (w === u.world) return; if (this.room(w) < 1) return this.err(u, 'full');
    const host = w.who.get(w.host) || [...w.who.values()][0]; if (host && host.party.who.size < this.L.party) this.joinParty(u, host.party); this.enter(u, w);
    if (m.back && m.lead && w.back && this.now() - w.back < 60e3 && !w.led) { w.led = 1; u.party.lead = u; } this.sendParty(u.party);
  }
  joinFriend(u, m) { const f = this.byCode.get(m.code); if (!f || f.lost || !this.mutual(u, f)) return this.err(u, 'off'); if (!f.open) return this.err(u, 'shut'); if (f.party.who.size >= this.L.party || (f.world && this.room(f.world) < 1)) return this.err(u, 'full'); if (!f.world) this.enter(f, this.newWorld(false)); this.joinParty(u, f.party); this.enter(u, f.world); this.sendParty(u.party); }

  // ---------------------------------------------------------------- party: one lead, who picks
  newParty(u) { const p = { id: this.nextParty++, lead: u, who: new Map([[u.id, u]]), prop: null, game: null, asked: new Map() }; this.parties.set(p.id, p); u.party = p; return p; }
  sendParty(p) { const who = [...p.who.values()].map((o) => ({ n: o.n, name: o.name, lead: o === p.lead ? 1 : undefined, lost: o.lost ? 1 : undefined, busy: o.busy || undefined })); for (const o of p.who.values()) this.send(o, { t: 'party', id: p.id, lead: p.lead === o ? 1 : 0, who, room: o.world && !o.world.pub ? o.world.code : undefined }); }
  joinParty(u, p) { if (u.party === p) return true; if (p.who.size >= this.L.party) return false; this.leaveParty(u, true); p.who.set(u.id, u); u.party = p; p.asked.delete(u.id); if (u.world) this.cast(u.world, { t: 'card', ...this.card(u) }, u); if (p.prop) this.send(u, this.propMsg(p, u)); this.tellFriends(u); return true; }
  leaveParty(u, quiet) {
    const p = u.party; if (!p) return; this.leaveGame(u); p.who.delete(u.id); u.party = null; if (p.prop) { p.prop.yes.delete(u); p.prop.no.delete(u); }
    if (!p.who.size) this.parties.delete(p.id); else { if (p.lead === u) { p.lead = [...p.who.values()].find((o) => !o.lost) || [...p.who.values()][0]; if (p.prop) this.endProp(p, 'left'); } this.sendParty(p); if (p.prop) this.check(p); }
    if (!quiet) { this.newParty(u); this.sendParty(u.party); if (u.world) this.cast(u.world, { t: 'card', ...this.card(u) }, u); }
  }
  pinv(u, m) {
    const f = this.who(u, m), p = u.party; if (!f || f === u || f.lost) return this.err(u, 'off'); if (this.shut(u, f)) return this.send(u, { t: 'ok', k: 'pinv', name: f.name }); if (!m.n && !this.mutual(u, f)) return this.err(u, 'off'); if (f.party === p) return; if (p.who.size >= this.L.party) return this.err(u, 'full');
    const last = p.asked.get(f.id); if (last && this.now() - last < 10e3) return this.err(u, 'wait'); p.asked.set(f.id, this.now()); if (!u.world) this.enter(u, this.newWorld(false)); this.send(f, { t: 'pinv', id: p.id, name: u.name, size: p.who.size }); this.send(u, { t: 'ok', k: 'pinv', name: f.name });
  }
  pacc(u, m) { const p = this.parties.get(m.id | 0); if (!p || !p.asked.has(u.id) || this.now() - p.asked.get(u.id) > 120e3) return this.err(u, 'gone'); const w = p.lead.world; if (p.who.size >= this.L.party || (w && u.world !== w && this.room(w) < 1)) return this.err(u, 'full'); this.joinParty(u, p); if (w) this.enter(u, w); this.sendParty(p); }
  pdec(u, m) { const p = this.parties.get(m.id | 0); if (p?.asked.has(u.id)) { p.asked.set(u.id, this.now() + 50e3); this.send(p.lead, { t: 'pno', name: u.name }); } } // not again for a minute
  mate(u, m) { for (const o of u.party.who.values()) if (o !== u && ((m.n && o.n === (m.n | 0)))) return o; return null; }
  pkick(u, m) { if (u.party.lead !== u) return this.err(u, 'lead'); const o = this.mate(u, m); if (!o) return; const w = o.world; this.leaveParty(o); if (w && !w.pub && w === u.world) this.leaveWorld(o); this.send(o, { t: 'kicked' }); }
  plead(u, m) { if (u.party.lead !== u) return this.err(u, 'lead'); const o = this.mate(u, m); if (!o || o.lost) return; if (u.party.prop) this.endProp(u.party, 'left'); u.party.lead = o; this.sendParty(u.party); }

  // ---------------------------------------------------------------- the lead picks a game, the others say yes, all start together
  propMsg(p, u) { const q = p.prop; return { t: 'prop', id: q.id, g: q.g, a: q.a, by: p.lead.name, ms: Math.max(0, q.ends - this.now()), yes: [...q.yes].map((o) => o.n), no: [...q.no].map((o) => o.n), you: q.yes.has(u) ? 1 : q.no.has(u) ? -1 : 0, of: p.who.size }; }
  pick(u, m) {
    const p = u.party; if (p.lead !== u) return this.err(u, 'lead'); if (typeof m.g !== 'string' || !/^[a-z0-9:_-]{1,40}$/i.test(m.g)) return this.err(u, 'bad'); const a = m.a ?? null; if (JSON.stringify(a).length > this.L.args) return this.err(u, 'bad');
    if (!u.world) this.moveParty(p, this.newWorld(false)); if (p.prop) this.endProp(p, 'new'); p.prop = { id: rnd(6), g: m.g, a, yes: new Set([u]), no: new Set(), ends: this.now() + this.L.propMs }; for (const o of p.who.values()) this.send(o, this.propMsg(p, o)); this.check(p);
  }
  ans(u, m) { const p = u.party, q = p.prop; if (!q || q.id !== m.id || u === p.lead) return; q.yes.delete(u); q.no.delete(u); (m.yes ? q.yes : q.no).add(u); for (const o of p.who.values()) this.send(o, this.propMsg(p, o)); this.check(p); }
  go(u) { const p = u.party; if (p.lead !== u || !p.prop) return; this.start(p); }
  cancel(u) { const p = u.party; if (p.lead === u && p.prop) this.endProp(p, 'cancel'); }
  endProp(p, why) { const id = p.prop.id; p.prop = null; for (const o of p.who.values()) this.send(o, { t: 'propend', id, why }); }
  check(p) { const q = p.prop; if (!q) return; const on = [...p.who.values()].filter((o) => !o.lost); if (on.every((o) => q.yes.has(o) || q.no.has(o))) { if (q.yes.size > 1 || on.length === 1) this.start(p); else this.endProp(p, 'no'); } }
  start(p) {
    const q = p.prop; p.prop = null; const who = [...q.yes].filter((o) => !o.lost && o.world); for (const o of who) this.leaveGame(o); const g = (p.game = { id: q.id, g: q.g, a: q.a, seed: crypto.randomInt(1, 2 ** 31), who: new Set(who), host: p.lead, at: this.now() + this.L.startMs }); this.stats.starts++;
    for (const o of who) { o.game = g; o.busy = q.g; } for (const o of p.who.values()) this.send(o, g.who.has(o) ? { t: 'start', id: g.id, g: g.g, a: g.a, seed: g.seed, at: g.at, host: g.host.n, who: who.map((x) => x.n) } : { t: 'propend', id: g.id, why: 'started' });
    for (const o of who) { this.cast(o.world, { t: 'card', ...this.card(o) }, o); this.tellFriends(o); } this.sendParty(p);
  }
  leaveGame(u) { const g = u.game; if (!g) return; g.who.delete(u); u.game = null; u.busy = null; for (const o of g.who) this.send(o, { t: 'gleft', id: g.id, n: u.n, name: u.name }); if (g.host === u && g.who.size) this.gameHost(g); if (u.world) this.cast(u.world, { t: 'card', ...this.card(u) }, u); if (u.party) { if (!g.who.size && u.party.game === g) u.party.game = null; this.sendParty(u.party); } this.tellFriends(u); }

  // ---------------------------------------------------------------- what is passed straight on
  ev(u, m) {
    if (!u.world || typeof m.k !== 'string' || m.k.length > 16) return; let only = null; if (m.s === 'g') { if (!u.game) return; only = new Set([...u.game.who].map((o) => o.n)); } else if (m.s === 'p') only = new Set([...u.party.who.values()].map((o) => o.n)); if (Array.isArray(m.to)) { const t = new Set(m.to.slice(0, 8).map((n) => n | 0)); only = only ? new Set([...only].filter((n) => t.has(n))) : t; }
    this.cast(u.world, { t: 'ev', n: u.n, k: m.k, d: m.d, s: m.s === 'g' || m.s === 'p' ? m.s : undefined }, u, only);
  }
  env(u, m) { const w = u.world; if (!w || w.host !== u.n || JSON.stringify(m.d ?? null).length > 300) return; w.env = m.d; this.cast(w, { t: 'env', d: m.d }, u); }
  // a position: [1][x f32][z f32]... goes out as [1][n][x][z]...; to players far away only now and then
  state(u, buf) { u.heard = this.now();
    const w = u.world; if (!w || buf.length < 10 || buf.length > 160 || w.who.size < 2) return; const x = buf.readFloatLE(1), z = buf.readFloatLE(5); if (!Number.isFinite(x + z)) return; u.x = x; u.z = z; u.stateN++; let out = null;
    for (const o of w.who.values()) { if (o === u || o.lost || !o.link || this.shut(o, u)) continue; if (Math.hypot(o.x - u.x, o.z - u.z) > this.L.far && o.game !== u.game && u.stateN % 8) continue; if (Math.hypot(o.x - u.x, o.z - u.z) > this.L.far && u.stateN % 4) continue; if (!out) { out = Buffer.allocUnsafe(buf.length + 1); out[0] = 1; out[1] = u.n; buf.copy(out, 2, 1); } o.link.sendState(out); }
  }
  err(u, k) { this.send(u, { t: 'err', k }); }

  msg(u, m) { u.heard = this.now();
    switch (m.t) {
      case 'ping': return this.send(u, { t: 'pong', c: +m.c || 0, s: this.now() });
      case 'freq': case 'facc': case 'fdec': case 'fdel': case 'block': case 'unblock': case 'report': case 'create': case 'quick': case 'join': case 'pinv': case 'pacc': case 'pdec': case 'pkick': case 'plead': case 'pick': case 'ans': case 'go': case 'cancel': case 'ev': case 'env': return this[m.t](u, m);
      case 'fjoin': return this.joinFriend(u, m);
      case 'leave': if (u.party.who.size > 1) this.leaveParty(u); return this.leaveWorld(u);
      case 'pleave': if (u.party.who.size > 1) this.leaveParty(u); return;
      case 'gleave': return this.leaveGame(u);
      case 'open': u.open = !!m.on; return this.tellFriends(u);
      case 'me': u.name = cleanName(m.name, u.name); u.look = cleanLook(m.look ?? u.look); if (u.world) this.cast(u.world, { t: 'card', ...this.card(u) }, u); this.send(u, { t: 'me', name: u.name }); this.sendParty(u.party); return this.tellFriends(u);
      case 'bye': return this.bye(u);
    }
  }
  // whoever is heard best runs the game (the rivals, the zombies) from now on
  gameHost(g) { const L = [...g.who].filter((o) => !o.lost).sort((a, b) => (b.heard || 0) - (a.heard || 0)), h = L[0] || [...g.who][0]; if (h === g.host) return; g.host = h; for (const o of g.who) this.send(o, { t: 'ghost', id: g.id, n: h.n }); }
  // a phone that runs a game and goes quiet (tunnel, call, screen off) must not stop it for the others
  quiet() { const now = this.now(); for (const p of this.parties.values()) { const g = p.game, h = g?.host; if (!h || g.who.size < 2) continue; const q = now - Math.max(h.heard || 0, g.at); if (h.lost ? now - h.lost > 1500 : q > (now - g.at < this.L.loadMs ? 3 : 1) * this.L.quietMs) if ([...g.who].some((o) => o !== h && !o.lost && now - (o.heard || 0) < this.L.quietMs / 2)) this.gameHost(g); } }
  tick() { this.quiet(); const now = this.now(); for (const u of [...this.users.values()]) if (u.lost && now - u.lost > this.L.resumeMs) this.bye(u); for (const p of this.parties.values()) if (p.prop && now > p.prop.ends) { if (p.prop.yes.size > 1) this.start(p); else this.endProp(p, 'time'); } for (const [k, r] of this.reports) { for (const [i, t] of r) if (now - t > 864e5) r.delete(i); if (!r.size) this.reports.delete(k); } }
}
function list(a, max) { return Array.isArray(a) ? a.slice(0, max).filter((x) => typeof x === 'string' && x.length < 16) : []; }
