// Cal talks (v0.93): his own lines in free roam, a young London street voice (Fish Audio; the script is
// www/data/vo/cal.json, the clips www/audio/cal/, made with tools/audio/fish_vo.py cal). He reacts to what's going on:
//   the police coming after him, keeping on at him, losing them or getting him; a race starting, a crash in it,
//   winning or losing; taking someone's car; robbing a till; someone squaring up and him putting them down; knocking
//   someone over; a heavy crash. (v0.94) And the small stuff: muttering to himself walking down the street or
//   cruising, flat out, a police car going by when he's not wanted, getting hurt, his car catching fire, rain,
//   ordering food, putting someone down for good.
// (v1.2) And a few lines from the telly and the films everyone grew up on, said at the right moment: "Lovely jubbly"
// when he's away with the money, "You were only supposed to blow the bloody doors off" when a rocket goes off or he
// puts a car through someone's front door, "Computer says no" when he's nicked (cal.json: the lines with a `quote`).
// Heard as the player's own voice (not placed in the world) through the dialogue bus, which ducks the rest of the mix
// while he talks (audio.js updateMix reads `speaking`). Only Cal is voiced: switched to Leon, nothing's said.
// A line of a kind isn't repeated until the others have been heard, and he doesn't talk over himself or chatter: at
// most a line every few seconds, each kind with its own cool-down.
const COOL = { chase_start: 20, chase: 14, escaped: 10, busted: 10, race_start: 30, race_crash: 8, race_win: 10, race_lose: 10, carjack: 20, robbery: 15, fight_start: 12, fight_win: 8, hit_ped: 10, crash: 12,
  walk: 35, drive: 40, fast: 30, hurt: 6, car_fire: 15, see_police: 60, rain: 150, food: 20, kill: 15, cash_attack: 12, cash_rammed: 8, cash_stop: 20, cash_open: 20, cash_dye: 20, boom: 12, breach: 10,
  match_start: 20, match_kill: 7, match_win: 10, match_lose: 10, streak: 8, takeoff: 30, landing: 20, skydive: 20, chute: 15, swim: 90, garage: 60, catch: 10, nitro: 12 };
export const GAP = 3.5;   // s between any two lines

// (v0.99) lines that only make sense in some situations: one is picked only when it fits what's going on (`c`: on
// foot or in something, a car or a pushbike, the weather, the time of day, the fuel, a stinger out across the road)
export const FITS = [
  [/helicopter/i, c => c.heli],                                   // (v1.5.3: the police helicopter's up, heli.js)
  [/stinger/i, c => c.stinger],
  [/Left, left|Through the gap|Don't crash|boxing me in/i, c => c.inCar],
  [/walk past|Don't look at them/i, c => !c.inCar],
  [/Windows down/i, c => c.car && !c.rain],
  [/petrol station/i, c => c.car && c.fuel < 0.4],
  [/Nice day|peak today|Lovely day/i, c => c.day && !c.rain],
  [/Bare people out|everyone at today/i, c => c.day],
  [/Smells like rain/i, c => !c.rain],
  [/Bonnet|Insurance|write-off|bent now|paintwork|Who parks|Indicators/i, c => c.car],
  [/motor|speed cameras|she's flying|clear road|cruise|Smooth, man/i, c => c.motor],
];
export const fits = (line, c) => !c || FITS.every(([re, f]) => !re.test(line.text) || f(c));
// the next line of a kind: one not heard lately, that fits
export function chooseLine(lines, cat, recent = [], rand = Math.random, ctx = null, match = null) {
  const ok = l => l.cat === cat && fits(l, ctx) && (!match || match.test(l.text));
  let pool = lines.filter(l => ok(l) && !recent.includes(l.id));
  if (!pool.length) pool = lines.filter(ok);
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
    this.chaseWas = 0; this.chaseHold = null; this.raceState = null; this.hp = 100; this.lookT = 2; this.fireOf = null;
    fetch('data/vo/cal.json').then(r => r.ok ? r.json() : null).then(async d => {
      if (!d) return;
      const have = new Set(await fetch('audio/cal/index.json').then(r => r.ok ? r.json() : []).catch(() => []));
      this.lines = d.lines.filter(l => have.has(l.id)).map(({ id, cat, text }) => ({ id, cat, text }));
    }).catch(() => { });
    const ev = G.events, mine = e => e?.by === G.brothers?.me;
    ev?.on('tookVehicle', e => { if (e?.jacked && mine(e)) this.say('carjack', { delay: 0.4 }); });
    ev?.on('robbery', () => { this.robT = G.time ?? 0; this.say('robbery', { delay: 0.3 }); });
    // (v1.2) his rocket going off; his car through a building's wall
    ev?.on('explosion', e => { if (e?.by === 'player') this.say('boom', { delay: 0.7, chance: 0.75 }); });
    ev?.on('buildingBreach', e => { if (e?.player) this.say('breach', { force: true, delay: 0.6 }); });
    ev?.on('pedHit', e => { if (e?.v?.player) this.say('hit_ped', { delay: 0.25 }); });
    ev?.on('pedKilled', e => { if (e?.by === 'player' && e.how === 'shot') this.say('kill', { delay: 0.6, chance: 0.35 }); });
    // (in a race: a rival's car into you is "move, you muppet"; a wall is just a crash)
    ev?.on('impact', e => { if (!e?.v?.player || e.speed <= 11) return; const racing = G.racing?.race?.state === 'racing'; this.say(racing && e.car ? 'race_crash' : 'crash', { delay: 0.35, chance: racing ? 0.5 : 0.6 }); });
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
  // what's going on, for the lines that only fit some situations
  ctx() {
    const G = this.G, me = G.brothers?.me, v = me?.vehicle ? G.brothers.vehicleOf?.(me) : null, W = G.world, B = G.wanted?.block;
    return { inCar: !!v, car: !!v && v.def?.wheels !== 2, motor: !!v && !/^(bicycle|bmx)$/.test(v.model), fuel: v?.fuel ?? 1,
      rain: (W?.cur?.rain ?? 0) > 0.3, day: (W?.day ?? 1) > 0.5, stinger: !!(v && B?.strip && (B.out ?? 0) > 0.2), heli: !!G.heli?.up && G.heli.dist() < 600 };
  }
  // someone else has the floor: a story scene, a line of it, a phone call
  busy() { return !!this.G.episodes?.scene; }   // (v1.7.6: a story scene's own lines carry it, episodes.js)
  // Cal says a line of this kind (if he's the one you're playing, not talking already and it's not too soon)
  say(cat, { force = false, delay = 0, chance = 1, match = null } = {}) {
    const au = this.G.audio; if (!au?.on || !this.lines.length || !this.isCal() || this.busy()) return false;
    if (!force && ((this.cool[cat] ?? 0) > 0 || this.gap > 0 || this.cur || Math.random() > chance)) return false;
    if (force && this.cur) return false;   // (never over himself)
    const line = chooseLine(this.lines, cat, this.recent, Math.random, this.ctx(), match); if (!line) return false;
    this.cool[cat] = COOL[cat] ?? 8; this.gap = GAP + delay; this.recent = [...this.recent, line.id].slice(-20);
    const cur = this.cur = { id: line.id, text: line.text };
    this.clip(line.id).then(b => {
      const A = au.ctx; if (!b || !A || this.cur !== cur) { if (this.cur === cur) this.cur = null; return; }
      const s = A.createBufferSource(), g = A.createGain(); s.buffer = b; g.gain.value = 1;
      s.connect(g); g.connect(au.bus?.dialogue || au.master);
      s.onended = () => { s.disconnect(); g.disconnect(); if (this.cur === cur) this.cur = null; };
      s.start(A.currentTime + delay); cur.src = s; cur.g = g;
    });
    return true;
  }
  edges(G, me) {
    const E = this.ed || (this.ed = {});
    const S = G.shipment, sOn = !!S?.active, sSt = sOn ? S.state : null;
    if (sSt === 'live' && E.ship !== 'live') this.say('match_start', { force: true, delay: 1.2, chance: 0.85 });
    if (sSt === 'over' && E.ship !== 'over' && S.lastWinner != null) this.say(S.lastWinner === S.me?.team ? 'match_win' : 'match_lose', { force: true, delay: 1.0 });
    const k = sOn ? S.me?.kills ?? 0 : 0;
    if (sSt === 'live' && k > (E.kills ?? 0)) this.say('match_kill', { delay: 0.35, chance: 0.45 });
    E.ship = sSt; E.kills = k;
    const F = G.flight, fly = !!(F?.active && F.st), ground = fly ? !!F.st.onGround : true;
    if (fly && E.fly && E.ground && !ground) this.say('takeoff', { delay: 1.5, chance: 0.8 });
    if (fly && E.fly && !E.ground && ground && !F.st.crashed) this.say('landing', { delay: 0.8, chance: 0.8 });
    E.fly = fly; E.ground = ground;
    const P = G.parachute?.state ?? null;
    if (P === 'fall' && E.chute !== 'fall') this.say('skydive', { force: true, delay: 0.6, chance: 0.85 });
    if (P === 'canopy' && E.chute !== 'canopy') this.say('chute', { delay: 2.2, chance: 0.75 });
    E.chute = P;
    const sw = !!me?.swimming;
    if (sw && !E.swim) this.say('swim', { delay: 0.7, chance: 0.6 });
    E.swim = sw;
    const gar = !!G.garage?.open;
    if (gar && !E.gar) this.say('garage', { delay: 1.4, chance: 0.7 });
    E.gar = gar;
    const fish = G.fishing?.caught ?? null;
    if (fish && fish !== E.fish) this.say('catch', { force: true, delay: 0.5 });
    E.fish = fish;
    const R = G.racing?.race, pr = R?.state === 'racing' ? (R.me ?? R.racers?.find?.(r => r.player)) : null, nb = (pr?.boostT ?? 0) > 0;
    if (nb && !E.nitro) this.say('nitro', { delay: 0.1, chance: 0.4 });
    E.nitro = nb;
  }
  update(dt) {
    const G = this.G;
    // (v0.99) a story line or a phone call starting over him: he stops (a quick fade), never talks across it
    const c0 = this.cur; if (c0 && this.busy()) {
      this.cur = null;
      try { const A = G.audio?.ctx; if (c0.g && A) { c0.g.gain.setTargetAtTime(0, A.currentTime, 0.05); c0.src?.stop(A.currentTime + 0.3); } else c0.src?.stop(); } catch { }
    }
    for (const k in this.cool) this.cool[k] -= dt;
    if (this.gap > 0) this.gap -= dt;
    // the police
    const W = G.wanted;
    if (W) {
      const level = W.level ?? 0; if (level > 0) this.chaseHold = W.hold?.kind ?? this.chaseHold;
      const c = chaseCue(this.chaseWas, level, W.phase, this.chaseHold);
      if (c === 'chase') { if (Math.random() < dt / 6) this.say('chase'); }
      // (v1.2) away from the police with a robbery's takings: Del Boy's verdict
      else if (c === 'escaped' && (G.time ?? 0) - (this.robT ?? -1e9) < 300) { this.robT = -1e9; this.say('robbery', { force: true, delay: 0.4, match: /jubbly|millionaires|Loadsamoney/ }); }
      else if (c) this.say(c, { force: c !== 'escaped', delay: c === 'busted' ? 0.8 : 0.2 });
      if (!level) this.chaseHold = null;
      this.chaseWas = level;
    }
    // (v0.94) the small stuff, when nothing else is going on
    const me = G.brothers?.me, racing = G.racing?.race && G.racing.race.state !== 'finished';
    if (me) {
      const hp = me.hp ?? 100;
      // (the hurt lines are all about being shot: a punch or a fall isn't one)
      if (hp < this.hp - 4 && hp > 0 && G.time - (W?.shotT ?? -99) < 1) this.say('hurt', { delay: 0.15, chance: 0.6 });
      // a stinger pulled across in front of him: said as it happens
      const blk = W?.block; if (blk?.strip && (blk.out ?? 0) > 0.3 && this.stingerOf !== blk && me.vehicle) { this.stingerOf = blk; this.say('chase', { force: true, match: /stinger/i }); }
      this.hp = hp;
      const v = me.vehicle ? G.brothers.vehicleOf?.(me) : null;
      if (v?.fire && !v.fire.exploded && this.fireOf !== v) { this.fireOf = v; this.say('car_fire', { force: true, delay: 0.3 }); }
      if (!v?.fire) this.fireOf = null;
      // (v0.99: and not in a story mission, whose own lines carry the scene: no small talk between them)
      const free = !(W?.level > 0) && !racing && !me.inside && !G.phone?.open;
      if (free) {
        const sp = Math.abs(v?.sp ?? v?.v ?? 0);
        if (!v) { if ((G.brothers.speedNow ?? 1) > 0.4 && Math.random() < dt / 30) this.say('walk'); }
        else if (sp > 38) { if (Math.random() < dt / 8) this.say('fast'); }
        else if (sp > 6 && Math.random() < dt / 40) this.say('drive');
        if ((G.world?.cur?.rain ?? 0) > 0.5 && !v && Math.random() < dt / 30) this.say('rain');
        // a police car or an officer close by, and him with nothing to hide (for once)
        if ((this.lookT -= dt) <= 0) {
          this.lookT = 2;
          const near = (G.traffic?.list || []).some(u => (u.kind === 'police' || u.law) && !u.dead && u !== v && Math.hypot(u.x - me.x, u.z - me.z) < 18)
            || (G.peds?.list || []).some(p => p.officer && !p.dead && Math.hypot(p.x - me.x, p.z - me.z) < 10);
          if (near) this.say('see_police', { chance: 0.5 });
        }
      }
    }
    // (v1.6.4) the rest of his day: a shipment match, flying, skydiving, a swim, the garage, a catch, nitro
    this.edges(G, me);
    // a race: the start, the result
    const R = G.racing?.race, st = R?.state ?? null;
    if (st !== this.raceState) {
      if (st === 'racing' && this.raceState === 'countdown') this.say('race_start', { force: true });
      if (st === 'finished' && R.result) { const res = R.result, won = res.medals ? res.medal === 'gold' : res.place === 1; this.say(won ? 'race_win' : 'race_lose', { force: true, delay: 0.6 }); }
      this.raceState = st;
    }
  }
}
