// Voices in the street (v0.69): what people say as you pass, when you bump into them, honk at them, knock them
// down or start shooting, and the police on the loudhailer and the radio in a pursuit. The lines are Fish Audio
// recordings (tools/audio/fish_vo.py barks; the script, with each line's kind and the speaker's sex, is
// www/data/vo/barks.json, the clips www/audio/barks/). A clip is fetched and decoded the first time it's wanted (a
// few dozen are kept), played from the person through a panner into the outdoor sound, and while it plays their
// mouth moves with its lip-sync track (people.draw reads p.mouth; humans.js drops the jaw).
// how open the mouth is at t seconds into a line: its lip-sync track, a digit 0-9 every 25th of a second
export function mouthAt(track, t) {
  if (!track || !(t >= 0)) return 0;
  const f = t * 25, i = Math.floor(f); if (i >= track.length) return 0;
  const a = (track.charCodeAt(i) - 48) / 9, b = i + 1 < track.length ? (track.charCodeAt(i + 1) - 48) / 9 : 0;
  return Math.max(0, Math.min(1, a + (b - a) * (f - i)));
}

// how long before another line of the same kind, and before anyone says anything unprompted
const COOL = { greet: 5, chat: 7, rain: 25, cow: 14, horn: 2.5, bump: 2, hit: 2, flee: 3.5, police_chase: 6, police_radio: 16, police_foot: 3.5,
  police_shots: 4, police_hit: 1.5, shot: 1.5, fire_crew: 4, medic: 5, food_hello: 0, food_thanks: 0, food_ready: 0, pub_order: 0, guard_attack: 7, guard_flee: 2.5, guard_bank: 20 };
export const AMBIENT_GAP = [6, 13];     // seconds between unprompted lines near you on foot
const KEEP = 40;                        // decoded clips held

// a line for this kind of moment from someone of this sex, not one heard lately
export function chooseBark(lines, cat, female, recent = [], rand = Math.random) {
  const sex = female ? 'f' : 'm';
  let pool = lines.filter(l => l.cat === cat && (l.sex === sex || cat.startsWith('police')) && !recent.includes(l.id));
  if (!pool.length) pool = lines.filter(l => l.cat === cat && (l.sex === sex || cat.startsWith('police')));
  if (!pool.length) pool = lines.filter(l => l.cat === cat);   // (none in this voice: anyone's)
  return pool.length ? pool[Math.floor(rand() * pool.length)] : null;
}
// what someone near you on foot might say unprompted
export function ambientKind({ d, cowOn, rain }, rand = Math.random) {
  if (cowOn && d < 12 && rand() < 0.55) return 'cow';
  if (rain > 0.4 && rand() < 0.3) return 'rain';
  if (d < 5.5 && rand() < 0.55) return 'greet';
  return 'chat';
}

export class Barks {
  constructor(G) {
    this.G = G; this.lines = []; this.lips = {}; this.buf = new Map(); this.loading = new Map();
    this.cool = {}; this.recent = []; this.talking = []; this.ambT = 8; this.copT = 4; this.radioT = 12;
    fetch('data/vo/barks.json').then(r => r.ok ? r.json() : null).then(async d => {
      if (!d) return;
      const have = new Set(await fetch('audio/barks/index.json').then(r => r.ok ? r.json() : []).catch(() => []));
      this.lines = d.lines.filter(l => have.has(l.id)).map(({ id, cat, sex, text }) => ({ id, cat, sex, text }));
      this.lips = await fetch('audio/barks/lipsync.json').then(r => r.ok ? r.json() : {}).catch(() => ({}));
    }).catch(() => { });
    // (v0.94) the police when it goes off: someone shooting at them or near them, one of them hit
    const nearestCop = (x, z, not) => {
      const W = G.wanted, c = [...(W?.foot || []).filter(o => !o.dead && !o.gone), ...(W?.units || []).filter(u => !u.dead), ...(G.peds?.list || []).filter(p => p.officer && !p.dead)]
        .filter(o => o !== not).map(o => [o, Math.hypot(o.x - x, o.z - z)]).filter(([, d]) => d < 40).sort((a, b) => a[1] - b[1])[0];
      return c?.[0];
    };
    G.events?.on('copShot', e => { const me = G.brothers?.me; if (!me) return; const o = nearestCop(me.x, me.z, e?.p); if (o) this.say(o, 'police_shots', { gain: 1.3 }); });
    G.events?.on('gunfire', e => { if (!(G.wanted?.level > 0) || Math.random() > 0.35) return; const o = nearestCop(e.x, e.z); if (o) this.say(o, 'police_shots', { gain: 1.3 }); });
  }
  clip(id) {
    if (this.buf.has(id)) { const b = this.buf.get(id); this.buf.delete(id); this.buf.set(id, b); return Promise.resolve(b); }
    if (this.loading.has(id)) return this.loading.get(id);
    const A = this.G.audio?.ctx; if (!A) return Promise.resolve(null);
    const p = fetch('audio/barks/' + id + '.mp3').then(r => r.arrayBuffer()).then(b => A.decodeAudioData(b)).then(b => {
      this.loading.delete(id); this.buf.set(id, b);
      while (this.buf.size > KEEP) this.buf.delete(this.buf.keys().next().value);
      return b;
    }).catch(() => { this.loading.delete(id); return null; });
    this.loading.set(id, p); return p;
  }
  // someone (a person, an officer, a police car: anything with x, y, z) says a line of this kind
  say(who, cat, { force = false, gain = 1, radio = false } = {}) {
    const au = this.G.audio; if (!au?.on || !this.lines.length || !who) return false;
    if (!force && (this.cool[cat] ?? 0) > 0) return false;
    if (this.talking.some(t => t.who === who)) return false;
    const me = this.G.brothers?.me; if (me && Math.hypot(who.x - me.x, who.z - me.z) > 45) return false;
    const line = chooseBark(this.lines, cat, !!who.look?.female, this.recent); if (!line) return false;
    this.cool[cat] = COOL[cat] ?? 3; this.recent = [...this.recent, line.id].slice(-30);
    const t = { who, id: line.id, t0: null, dur: 0 }; this.talking.push(t);
    this.clip(line.id).then(b => {
      if (!b || !au.ctx) { this.talking = this.talking.filter(x => x !== t); return; }
      const A = au.ctx, s = A.createBufferSource(), g = A.createGain();
      s.buffer = b; g.gain.value = 0.9 * gain;
      let out;
      if (radio) out = au.bus?.voiceDry || au.master;   // the police radio in your own car: heard in the cabin
      else {
        const pan = A.createPanner(); pan.panningModel = 'equalpower'; pan.distanceModel = 'inverse'; pan.refDistance = 4; pan.rolloffFactor = 1.1;
        au.setPos(pan, who.x, (who.y ?? 0) + 1.6, who.z); // (indoors the outdoor buses are muted: a shopkeeper or a teller goes to the dry voice bus, still placed)
        g.connect(pan); pan.connect(this.G.brothers?.me?.inside ? au.bus?.voiceDry || au.master : au.bus?.voice || au.outdoors); t.pan = pan;
      }
      s.connect(g); if (out) g.connect(out);
      s.onended = () => { s.disconnect(); g.disconnect(); t.pan?.disconnect(); this.talking = this.talking.filter(x => x !== t); if (who.mouth != null) who.mouth = 0; };
      t.t0 = A.currentTime; t.dur = b.duration; s.start();
    });
    return line;
  }
  // (v0.93) a staff member's line, voiced: what they say (for the caption), or null if there's no recording to hand
  line(who, cat) { const l = this.say(who, cat, { force: true }); return l ? l.text : null; }
  update(dt) {
    for (const k in this.cool) this.cool[k] -= dt;
    const G = this.G, au = G.audio, A = au?.ctx;
    // mouths and the moving speakers' positions
    for (const t of this.talking) {
      if (t.t0 == null || !A) continue;
      const el = A.currentTime - t.t0;
      if (t.who.look) t.who.mouth = mouthAt(this.lips[t.id], el);
      if (t.pan) au.setPos(t.pan, t.who.x, (t.who.y ?? 0) + 1.6, t.who.z);
    }
    if (!au?.on || !this.lines.length) return;
    const me = G.brothers?.me; if (!me) return;
    // unprompted: someone near you on foot
    if ((this.ambT -= dt) <= 0) {
      this.ambT = AMBIENT_GAP[0] + Math.random() * (AMBIENT_GAP[1] - AMBIENT_GAP[0]);
      if (!me.vehicle && !me.inside) {
        const list = (G.peds?.list || []).filter(p => !p.dead && !p.officer && !p.impact && !p.fallT && p.reactPose !== 'flee' && !p.awaitingMedic)
          .map(p => [p, Math.hypot(p.x - me.x, p.z - me.z)]).filter(([, d]) => d > 1.5 && d < 14);
        if (list.length) {
          const [p, d] = list[Math.floor(Math.random() * list.length)];
          this.say(p, ambientKind({ d, rain: G.world?.cur?.rain ?? 0 }));
        }
      }
    }
    // the police in a pursuit: the loudhailer from a car close behind, officers on foot shouting, the radio
    const W = G.wanted; if (!W || !(W.level > 0)) return;
    if ((this.copT -= dt) <= 0) {
      this.copT = 3 + Math.random() * 3;
      if (me.vehicle) { const u = (W.units || []).filter(u => !u.dead).map(u => [u, Math.hypot(u.x - me.x, u.z - me.z)]).filter(([, d]) => d < 45).sort((a, b) => a[1] - b[1])[0]; if (u) this.say(u[0], 'police_chase', { gain: 1.6 }); }
      else { const o = (W.foot || []).filter(o => !o.dead && !o.gone).map(o => [o, Math.hypot(o.x - me.x, o.z - me.z)]).filter(([, d]) => d < 25).sort((a, b) => a[1] - b[1])[0]; if (o) this.say(o[0], 'police_foot', { gain: 1.3 }); }
    }
    if (me.vehicle && (this.radioT -= dt) <= 0) { this.radioT = 14 + Math.random() * 12; if (!quiet) this.say({ x: me.x, y: me.y, z: me.z }, 'police_radio', { gain: 0.45, radio: true }); }
  }
}
