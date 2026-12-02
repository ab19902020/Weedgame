// Cal talks (v0.93): his own lines in free roam, a young London street voice (Fish Audio; the script is
// www/data/vo/cal.json, the clips www/audio/cal/, made with tools/audio/fish_vo.py cal). He reacts to what's going on:
//   the police coming after him, keeping on at him, losing them or getting him; a race starting, a crash in it,
//   winning or losing; taking someone's car; robbing a till; someone squaring up and him putting them down; knocking
//   someone over; a heavy crash.
// Heard as the player's own voice (not placed in the world) through the dialogue bus, which ducks the rest of the mix
// while he talks (audio.js updateMix reads `speaking`). Only Cal is voiced: switched to Leon, nothing's said.
// A line of a kind isn't repeated until the others have been heard, and he doesn't talk over himself or chatter: at
// most a line every few seconds, each kind with its own cool-down.
const COOL = { chase_start: 20, chase: 14, escaped: 10, busted: 10, race_start: 30, race_crash: 8, race_win: 10, race_lose: 10, carjack: 20, robbery: 15, fight_start: 12, fight_win: 8, hit_ped: 10, crash: 12 };
export const GAP = 3.5;   // s between any two lines

// the next line of a kind: one not heard lately
export function chooseLine(lines, cat, recent = [], rand = Math.random) {
  let pool = lines.filter(l => l.cat === cat && !recent.includes(l.id));
  if (!pool.length) pool = lines.filter(l => l.cat === cat);
  return pool.length ? pool[Math.floor(rand() * pool.length)] : null;
}
// what the police chase says this frame: it's started, it's going on (and he's seen), it's over and how
export function chaseCue(was, level, phase, hold) {
  if (!was && level > 0) return 'chase_start';
  if (was > 0 && !level) return hold === 'busted' ? 'busted' : hold === 'wasted' ? null : 'escaped';
  if (level > 0 && phase === 'active') return 'chase';
  return null;
}

export class PlayerVoice {
  constructor(G) {
    this.G = G; this.lines = []; this.buf = new Map(); this.recent = []; this.cool = {}; this.gap = 0; this.cur = null;
    this.chaseWas = 0; this.chaseHold = null; this.raceState = null;
    fetch('data/vo/cal.json').then(r => r.ok ? r.json() : null).then(async d => {
      if (!d) return;
      const have = new Set(await fetch('audio/cal/index.json').then(r => r.ok ? r.json() : []).catch(() => []));
      this.lines = d.lines.filter(l => have.has(l.id)).map(({ id, cat, text }) => ({ id, cat, text }));
    }).catch(() => { });
    const ev = G.events, mine = e => e?.by === G.brothers?.me;
    ev?.on('tookVehicle', e => { if (e?.jacked && mine(e)) this.say('carjack', { delay: 0.4 }); });
    ev?.on('robbery', () => this.say('robbery', { delay: 0.3 }));
    ev?.on('pedHit', e => { if (e?.v?.player) this.say('hit_ped', { delay: 0.25 }); });
    ev?.on('impact', e => { if (e?.v?.player && e.speed > 11) this.say(G.racing?.race?.state === 'racing' ? 'race_crash' : 'crash', { delay: 0.35, chance: 0.6 }); });
  }
  get speaking() { return !!this.cur; }
  isCal() { return (this.G.brothers?.me?.short || 'Cal') === 'Cal'; }
  clip(id) {
    if (this.buf.has(id)) return this.buf.get(id);
    const A = this.G.audio?.ctx; if (!A) return Promise.resolve(null);
    const p = fetch('audio/cal/' + id + '.mp3').then(r => r.ok ? r.arrayBuffer() : Promise.reject(r.status)).then(b => A.decodeAudioData(b)).catch(() => null);
    this.buf.set(id, p); if (this.buf.size > 30) this.buf.delete(this.buf.keys().next().value);
    return p;
  }
  // Cal says a line of this kind (if he's the one you're playing, not talking already and it's not too soon)
  say(cat, { force = false, delay = 0, chance = 1 } = {}) {
    const au = this.G.audio; if (!au?.on || !this.lines.length || !this.isCal()) return false;
    if (!force && ((this.cool[cat] ?? 0) > 0 || this.gap > 0 || this.cur || Math.random() > chance)) return false;
    const line = chooseLine(this.lines, cat, this.recent); if (!line) return false;
    this.cool[cat] = COOL[cat] ?? 8; this.gap = GAP + delay; this.recent = [...this.recent, line.id].slice(-20);
    const cur = this.cur = { id: line.id, text: line.text };
    this.clip(line.id).then(b => {
      const A = au.ctx; if (!b || !A || this.cur !== cur) { if (this.cur === cur) this.cur = null; return; }
      const s = A.createBufferSource(), g = A.createGain(); s.buffer = b; g.gain.value = 1;
      s.connect(g); g.connect(au.bus?.dialogue || au.master);
      s.onended = () => { s.disconnect(); g.disconnect(); if (this.cur === cur) this.cur = null; };
      s.start(A.currentTime + delay); cur.src = s;
    });
    return true;
  }
  update(dt) {
    const G = this.G;
    for (const k in this.cool) this.cool[k] -= dt;
    if (this.gap > 0) this.gap -= dt;
    // the police
    const W = G.wanted;
    if (W) {
      const level = W.level ?? 0; if (level > 0) this.chaseHold = W.hold?.kind ?? this.chaseHold;
      const c = chaseCue(this.chaseWas, level, W.phase, this.chaseHold);
      if (c === 'chase') { if (Math.random() < dt / 6) this.say('chase'); }
      else if (c) this.say(c, { force: c !== 'escaped', delay: c === 'busted' ? 0.8 : 0.2 });
      if (!level) this.chaseHold = null;
      this.chaseWas = level;
    }
    // a race: the start, the result
    const R = G.racing?.race, st = R?.state ?? null;
    if (st !== this.raceState) {
      if (st === 'racing' && this.raceState === 'countdown') this.say('race_start', { force: true });
      if (st === 'finished' && R.result) this.say(R.result.place === 1 ? 'race_win' : 'race_lose', { force: true, delay: 0.6 });
      this.raceState = st;
    }
  }
}
