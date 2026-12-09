// The in-car and home radio. One media element, no decoded album in memory (the playing track is held compressed,
// see load()). Independent per-device tuning; the music stations play live (they run on while you're away, in a
// shuffled order), the talk station is picked up where you left it. Assets are local to www/radio in the APK.
//
// Loudness (v0.64, remastered v0.93): every track was measured with ffmpeg's EBU R128 meter (integrated loudness, LUFS), and its gain
// takes it to -14 LUFS (talk to -15). The gains are applied in a Web Audio chain, not on the media element, whose
// volume can't go above 1 (so the quieter songs, needing more than 1, used to stay quiet), and the chain runs through
// a broadcast-style compressor and a limiter, as a real station's does, so a song's quiet intro and loud chorus sit
// closer together and nothing clips. Tracks: [title, file in www/radio, gain, measured LUFS].
const T = {
  'the-united-road.mp3': ['The United Road (2026 Studio Remaster)', -14.0],
  'feel-it.mp3': ['Feel It', -13.9],
  'manchester-trap.mp3': ['Manchester Is Red (UK Trap Remix)', -13.9],
  'red-devil.mp3': ['Red Devil (Take Me Home, United Road)', -14.0],
  'national-anthem.mp3': ['National Anthem', -14.0],
  'rashford-remix.mp3': ['Rashford Is Red (Remix)', -13.9],
  'under-my-skin.mp3': ['Under My Skin', -14.0],
  'manchester-is-red.mp3': ['Manchester Is Red (Remastered)', -14.0],
  'magic.mp3': ['Magic (Remix)', -14.0],
  'oh-ah-cantona.mp3': ['Oh Ah Cantona', -13.9],
  'still-holding.mp3': ['Still Holding', -14.0],
  'manchester-red.mp3': ['Manchester Red (Remastered)', -13.9],
  'red-side.mp3': ['Red Side Indie Anthem (Remix)', -13.9],
  'the-wolves.mp3': ['The Wolves (Remix)', -13.9],
  'dont-tap-glass.mp3': ['Don\'t Tap the Glass', -13.9],
  'theo-von.m4a': ['Theo Von – Childhood Stories', -16.1],
  // Trap Daily station tracks (v0.79)
  'trap-favourite-little-sin.mp3': ['Favourite Little Sin', -14.0],
  'trap-gold-static-century.mp3': ['Gold Static Century (Remix)', -13.9],
  'trap-calm-down-remix.mp3': ['Littlethegr8 – Calm Down (Remix)', -14.0],
  'trap-hardest-prison-freestyle.mp3': ['Mazza_l20 – Hardest Prison Freestyle (Remix)', -13.8],
  'trap-patterned.mp3': ['Patterned', -14.0],
  'trap-real-on-road.mp3': ['Rawetugz – Real On Road (Remastered)', -14.0],
  'trap-real-on-road-v2.mp3': ['Rawetugz – Real On Road (VIP Remix)', -14.0],
  'trap-two-phones-anthem.mp3': ['Two Phones Anthem', -14.0],
  'trap-invincible-rawetugz.mp3': ['Invincible Rawetugz (Remix)', -13.9],
  'trap-turn-back-time.mp3': ['Turn Back Time (Remix)', -13.9],
  // Talking History (v0.72): Dr Edmund Hale on Henry VIII, four episodes (tools/audio/fish_vo.py history)
  'history/ep1.mp3': ['Ep. 1 – The Rotting King', -16.9],
  'history/ep2.mp3': ['Ep. 2 – Divorced, Beheaded, Died', -16.9],
  'history/ep3.mp3': ['Ep. 3 – Boiled, Hacked and Spiked', -16.9],
  'history/ep4.mp3': ['Ep. 4 – Blood at Reading Abbey', -16.9],
  // BLC Berkshire (v0.99.4): Clive Thorncroft and Fliss Barnaby's phone-in, five episodes (tools/audio/fish_vo.py blc)
  'blc/ep1.mp3': ['Ep. 1 – Tax Me Harder, Daddy', -16],
  'blc/ep2.mp3': ['Ep. 2 – The Earth Is Flat (Says Darren)', -16],
  'blc/ep3.mp3': ['Ep. 3 – They Are Among Us (In Didcot)', -16],
  'blc/ep4.mp3': ['Ep. 4 – Cycle Lanes of Doom', -16],
  'blc/ep5.mp3': ['Ep. 5 – Election Special: The Hustings', -16],
};
// (v0.93: every file is now mastered to these, tools/audio/master_music.py, so the gains below come out at about 1)
export const TARGET_LUFS = -14, TALK_LUFS = -16;
export const gainFor = (lufs, target = TARGET_LUFS) => +Math.pow(10, (target - lufs) / 20).toFixed(3);
const track = (f, target) => [T[f][0], f, gainFor(T[f][1], target), T[f][1]];
const songs = fs => fs.map(f => track(f, TARGET_LUFS));
export const STATIONS = [
  { id: 'music', name: 'United Road FM', short: 'UNITED ROAD', icon: '♫', color: '#e7b958', kind: 'MUSIC', tag: 'Everything, all day, with Gaz', dj: 'radio_dj', djWho: 'Gaz on the mic', tracks: songs(['the-united-road.mp3', 'feel-it.mp3', 'manchester-trap.mp3', 'red-devil.mp3', 'national-anthem.mp3', 'rashford-remix.mp3', 'under-my-skin.mp3', 'manchester-is-red.mp3', 'magic.mp3', 'oh-ah-cantona.mp3', 'still-holding.mp3', 'manchester-red.mp3', 'red-side.mp3', 'the-wolves.mp3', 'dont-tap-glass.mp3',
    // (v0.93: and the Trap Daily songs, each with Gaz's intros; the second Invincible is the same recording as the first, so it's left to Trap Daily)
    'trap-favourite-little-sin.mp3', 'trap-gold-static-century.mp3', 'trap-calm-down-remix.mp3', 'trap-hardest-prison-freestyle.mp3', 'trap-patterned.mp3', 'trap-real-on-road.mp3', 'trap-real-on-road-v2.mp3', 'trap-two-phones-anthem.mp3', 'trap-invincible-rawetugz.mp3', 'trap-turn-back-time.mp3']) },
  // (v0.99.4) Shart Berkshire: the feel-good station, Kev and Tash between the songs (www/data/vo/shart_dj.json)
  { id: 'shart', name: 'Shart Berkshire', short: 'SHART', icon: '♥', color: '#ff5c8a', kind: 'MUSIC', tag: 'Turn up the feel-good (and crack a window)', dj: 'shart_dj', djWho: 'Kev & Tash', tracks: songs(['feel-it.mp3', 'under-my-skin.mp3', 'magic.mp3', 'still-holding.mp3', 'dont-tap-glass.mp3', 'the-wolves.mp3', 'red-side.mp3', 'national-anthem.mp3', 'trap-favourite-little-sin.mp3', 'trap-turn-back-time.mp3']) },
  { id: 'trap', name: 'Trap Daily', short: 'TRAP DAILY', icon: '🔥', color: '#b44cff', kind: 'MUSIC', tag: 'UK Trap, Drill & Street Anthems 24/7', tracks: songs(['trap-favourite-little-sin.mp3', 'trap-gold-static-century.mp3', 'trap-calm-down-remix.mp3', 'trap-hardest-prison-freestyle.mp3', 'trap-patterned.mp3', 'trap-real-on-road.mp3', 'trap-real-on-road-v2.mp3', 'trap-two-phones-anthem.mp3', 'trap-invincible-rawetugz.mp3', 'trap-turn-back-time.mp3']) },
  { id: 'remix', name: 'Red Remix Radio', short: 'REMIX', icon: '⚡', color: '#ff4f5e', kind: 'MUSIC', tag: 'Remixes and trap', tracks: songs(['manchester-trap.mp3', 'rashford-remix.mp3', 'magic.mp3', 'red-side.mp3', 'the-wolves.mp3']) },
  { id: 'terrace', name: 'Terrace FM', short: 'TERRACE', icon: '★', color: '#5ec8ff', kind: 'MUSIC', tag: 'Anthems from the stands', tracks: songs(['the-united-road.mp3', 'red-devil.mp3', 'national-anthem.mp3', 'manchester-is-red.mp3', 'oh-ah-cantona.mp3', 'manchester-red.mp3']) },
  { id: 'podcast', name: 'Green County Talk', short: 'TALK', icon: '◉', color: '#7be08f', kind: 'PODCAST', tag: 'Talk, picked up where you left it', tracks: [track('theo-von.m4a', TALK_LUFS)] },
  // (v0.99.4) BLC Berkshire: talk radio, two presenters from either side, callers, conspiracies and politicians
  { id: 'blc', name: 'BLC Berkshire', short: 'BLC', icon: '☎', color: '#3d7bff', kind: 'PODCAST', tag: "Berkshire's Loudest Conversation: Clive & Fliss, Two Sides, No Middle", tracks: ['blc/ep1.mp3', 'blc/ep2.mp3', 'blc/ep3.mp3', 'blc/ep4.mp3', 'blc/ep5.mp3'].map(f => track(f, TALK_LUFS)) },
  { id: 'history', name: 'Talking History', short: 'HISTORY', icon: '⚔', color: '#c9a0ff', kind: 'PODCAST', tag: 'Dr Edmund Hale: Henry VIII, the gruesome bits', tracks: ['history/ep1.mp3', 'history/ep2.mp3', 'history/ep3.mp3', 'history/ep4.mp3'].map(f => track(f, TALK_LUFS)) },
  { id: 'off', name: 'Radio off', short: 'OFF', icon: '⏻', color: '#8892a0', kind: 'OFF', tag: '', tracks: [] },
];
const byId = id => STATIONS.find(s => s.id === id);
// the wheel: the stations round a ring, the first at the top, clockwise. A stick pointing out of the middle picks the
// slot it points at (screen y down)
export function slotAngle(i, n = STATIONS.length) { return -Math.PI / 2 + i * 2 * Math.PI / n; }
export function stationFromStick(x, y, n = STATIONS.length) {
  if (Math.hypot(x, y) < .45) return null;
  const a = Math.atan2(y, x); let best = 0, bd = 9;
  for (let i = 0; i < n; i++) { let d = Math.abs(a - slotAngle(i, n)) % (2 * Math.PI); d = Math.min(d, 2 * Math.PI - d); if (d < bd) { bd = d; best = i; } }
  return STATIONS[best].id;
}
// what a radio plays when you get to it: a car picks up the station it (or you) last had on; a home's radio is off
// until you go over and switch it on (v0.93: it used to come on by itself as you walked in)
export function startStation(key, devices = new Map(), last = 'off') {
  if (String(key).startsWith('home:')) return 'off';
  return devices.get(key) || last || 'off';
}
export function nextTrack(index, count, dir = 1) { return count ? ((index + dir) % count + count) % count : 0; }
// a shuffled running order for a music station: every song once before any comes round again
// (v0.95) a new game starts on songs you haven't heard lately: the station's shuffle with the ones played in recent
// sessions (newest last in `recent`) moved to the back, in the order they were heard
export function freshOrder(files, recent = [], rand = Math.random) {
  const o = shuffleOrder(files.length, rand), heard = new Map(recent.map((f, i) => [f, i]));
  return [...o.filter(i => !heard.has(files[i])), ...o.filter(i => heard.has(files[i])).sort((a, b) => heard.get(files[a]) - heard.get(files[b]))];
}
// a better random than Math.random for the shuffle, where the browser has one
const cryptoRand = () => { try { return crypto.getRandomValues(new Uint32Array(1))[0] / 4294967296; } catch { return Math.random(); } };
export function shuffleOrder(n, rand = Math.random) { const o = [...Array(n).keys()]; for (let i = n - 1; i > 0; i--) { const j = Math.floor(rand() * (i + 1)); [o[i], o[j]] = [o[j], o[i]]; } return o; }
// a live station keeps playing while you're away: where it has got to after `elapsed` seconds (durations seen so
// far, else about three and a half minutes a song)
export const SONG_GUESS = 210;
export function advanceLive(pos, elapsed, count, durOf) {
  if (!count || !(elapsed > 0)) return pos; let { index, time } = pos; time += elapsed;
  for (let n = 0; n < 200; n++) { const d = durOf(index) || SONG_GUESS; if (time < d - 1) break; time -= d; index = nextTrack(index, count, 1); }
  return { index, time: Math.max(0, time) };
}
// ---------------------------------------------------------------- the presenter (v0.69)
// United Road FM has a host, Gaz (Fish Audio voice, tools/audio/fish_vo.py radio; the script is
// www/data/vo/radio_dj.json, the clips www/audio/radio_dj/). Between songs he usually says what's next, and now and
// then first has a bit of chat: a joke, a station ident, or something about the weather, the time of day or a police
// chase going on. A link plays through the same media element and Web Audio chain as the songs.
export const DJ_CHANCE = 0.8, DJ_CHAT = 0.45;
export function pickLink(dj, songKey, ctx = {}, rand = Math.random, recent = []) {
  if (!dj) return [];
  const by = k => dj.filter(l => l.kind === k && !recent.includes(l.id));
  const pick = a => a.length ? a[Math.floor(rand() * a.length)].id : null;
  const out = [];
  if (rand() < DJ_CHAT) {
    const cond = ctx.chase ? 'chase' : ctx.rain > 0.3 ? 'rain' : ctx.hour >= 22 || ctx.hour < 5 ? 'night' : ctx.hour >= 6 && ctx.hour < 10 ? 'morning' : ctx.sunny ? 'sun' : null;
    const r = rand(), kind = cond && r < 0.4 ? cond : r < 0.8 ? 'joke' : 'ident';
    const c = pick(by(kind)) || pick(by('joke')); if (c) out.push(c);
  }
  // (v0.99.4: a presenter with no line for this song says something to bring any song in)
  const s = pick(dj.filter(l => l.kind === 'song' && l.song === songKey && !recent.includes(l.id))) || pick(dj.filter(l => l.kind === 'song' && l.song === songKey)) || pick(by('next'));
  if (s) out.push(s);
  return out;
}
const DJ_GAIN = 1.26;
// ---------------------------------------------------------------- Green County News (v0.72, v0.99)
// Alan Whitlock reads silly local headlines (and the weather, when it's worth a mention) and hands over to Danny
// Rourke on the crime desk. The script is www/data/vo/news.json, the clips www/audio/news/. What you get up to makes
// the news: a car-jacking, a till robbery, a hit and run, a killing and the hunt for whoever did it, and how that ended
// (got away, arrested, in hospital).
// v0.99: no news station any more. A short bulletin plays between songs on every music station, every few songs, and
// sooner when you've been up to something: always in order, the opener, a headline, the weather if it's worth it,
// the hand-over, the crime desk (your own handiwork first), the sign-off.
export const CRIME_KEEP = 15 * 60;   // seconds a crime stays newsworthy
export const NEWS_EVERY = 3;         // songs between bulletins (any station: the count carries across)
export const newsDue = (songs, crimes = 0) => songs >= NEWS_EVERY || (crimes > 0 && songs >= 1);
export function pickBulletin(news, ctx = {}, rand = Math.random, recent = [], crimes = []) {
  if (!news?.length) return [];
  const by = k => news.filter(l => l.kind === k && !recent.includes(l.id)), all = k => news.filter(l => l.kind === k);
  const pick = k => { const a = by(k).length ? by(k) : all(k); return a.length ? a[Math.floor(rand() * a.length)].id : null; };
  const out = [], push = id => { if (id && !out.includes(id)) out.push(id); };
  push(pick('open')); push(pick('story'));
  const w = ctx.rain > 0.3 ? 'weather_rain' : ctx.hour >= 22 || ctx.hour < 5 ? 'weather_night' : ctx.sunny ? 'weather_sun' : null;
  if (w && rand() < 0.5) push(pick(w));
  push(pick('handover'));
  if (crimes.length) for (const c of crimes.slice(0, 2)) push(pick('live_' + c)); else push(pick('crime'));
  push(pick('close'));
  return out;
}
// what changed in the police chase since last time: a manhunt starting, or ending and how
export function chaseNews(was, level, hold) {
  if (!was && level > 0) return 'killing';
  if (was > 0 && !level) return hold === 'busted' ? 'busted' : hold === 'wasted' ? 'wasted' : 'escaped';
  return null;
}   // the clips are levelled to -16 LUFS; the songs play at -14

// how loud the radio plays under everything else: under a story line, a phone call or a cutscene it ducks down
export function duckFor(G) { return G?.calVoice?.speaking ? 0.6 : 1; }
const store = { get(k, d) { try { const v = localStorage.getItem('greenCounty.radio.' + k); return v == null ? d : JSON.parse(v); } catch { return d; } }, set(k, v) { try { localStorage.setItem('greenCounty.radio.' + k, JSON.stringify(v)); } catch { } } };
const fmt = v => Math.floor(v / 60) + ':' + String(Math.floor(v % 60)).padStart(2, '0');

export class GameRadio {
  constructor(G) {
    this.G = G; this.devices = new Map(); this.context = null; this.current = 'off'; this.selected = 'off'; this.opened = false; this.openedBy = null;
    this.volume = store.get('volume2', .7); this.last = store.get('last', 'music'); if (!byId(this.last)) this.last = 'music';   // (v0.99: the news station's gone)
    this.songsSinceNews = 1;
    // per station: position (index along its running order, time into the track), when it was last left, its order
    this.pos = {}; this.leftAt = {}; this.order = {}; this.durs = new Map();
    this.heard = store.get('heard', {});   // (v0.95) per station, the songs played in recent sessions (newest last)
    for (const s of STATIONS) { this.pos[s.id] = { index: 0, time: 0 }; this.order[s.id] = s.kind === 'MUSIC' ? freshOrder(s.tracks.map(t => t[1]), this.heard[s.id] || [], cryptoRand) : [...s.tracks.keys()]; }
    this.resume = this.pos;   // (older name)
    this.fade = 0; this.fadeTo = 0; this.duck = 1;
    this.audio = new Audio(); this.audio.preload = 'metadata';
    // (v1.7.7) the music plays out of the element itself, not through the game's Web Audio graph: that graph is drawn
    // on one real-time thread with the engines, the gunfire and the reverbs, in small buffers, and when that thread ran
    // late the song crackled and stuttered however well the game's frames were coming. The element's own output has
    // the platform's deep media buffers. (The tracks are mastered to -14 LUFS, so their gains are about 1 anyway: the
    // element's volume, which can only cut, loses nearly nothing.) localStorage gc.radioGraph = 1 puts the old chain back.
    this.noGraph = (() => { try { return localStorage.getItem('gc.radioGraph') !== '1'; } catch (e) { return true; } })();
    this._vol = -1;
    this.audio.addEventListener('ended', () => { if (this.current === 'off') return; if (this.link) this.linkNext(); else if (!this.startLink()) this.skip(1); });
    this.recentLinks = [];
    this.crimes = []; this.recentNews = []; this.chaseWas = 0; this.chaseHold = null;
    fetch('data/vo/news.json').then(r => r.ok ? r.json() : null).then(d => d && fetch('audio/news/index.json').then(r => r.ok ? r.json() : []).then(ids => { const have = new Set(ids); this.news = d.lines.filter(l => have.has(l.id)).map(({ id, kind, voice }) => ({ id, kind, voice })); })).catch(() => { });
    const ev = G.events, me = () => G.brothers?.me;
    ev?.on('tookVehicle', e => { if (e?.jacked && e.by === me()) this.crime('carjack'); });
    ev?.on('pedHit', e => { if (e?.v?.player) this.crime('hitrun'); });
    ev?.on('robbery', () => this.crime('robbery'));
    // each music station's presenters (v0.99.4: Gaz on United Road FM, Kev and Tash on Shart Berkshire)
    this.djs = {};
    for (const set of new Set(STATIONS.map(s => s.dj).filter(Boolean)))
      fetch('data/vo/' + set + '.json').then(r => r.ok ? r.json() : null).then(d => d && fetch('audio/' + set + '/index.json').then(r => r.ok ? r.json() : []).then(ids => { const have = new Set(ids); this.djs[set] = d.lines.filter(l => have.has(l.id)).map(({ id, kind, song }) => ({ id, kind, song })); if (set === 'radio_dj') this.dj = this.djs[set]; })).catch(() => { });
    this.audio.addEventListener('playing', () => { if (this.status === 'Press Play to start audio') { this.status = ''; this.refresh(); } });
    this.audio.addEventListener('error', () => { this.status = 'Audio unavailable — install the radio asset pack'; this.refresh(); });
    this.audio.addEventListener('loadedmetadata', () => {
      const p = this.pos[this.current]; if (!p || this.link) return;
      if (Number.isFinite(this.audio.duration)) this.durs.set(this.current + ':' + p.index, this.audio.duration);
      if (p.time > 0) this.audio.currentTime = Math.min(p.time, Math.max(0, this.audio.duration - .2));
    });
    this.buildUi();
    addEventListener('keydown', e => {
      if (e.repeat) return; const typing = e.target.closest?.('input,textarea,select');
      if (typing) return;
      // (v0.95) U as the pad's left: a tap is the neon (input.js reads it on the key coming up), a hold opens the wheel
      if (e.code === 'KeyU') { e.preventDefault(); clearTimeout(this._uT); if (this.opened && this.openedBy !== 'holdkey') { this.close(); this._uSkip = true; return; } this._uSkip = false; this._uT = setTimeout(() => { if (!this.opened && this.device()) this.open('holdkey'); }, 280); }
      else if ((e.code === 'BracketLeft' || e.code === 'BracketRight') && this.context && !this.blocked) { e.preventDefault(); this.cycle(e.code === 'BracketRight' ? 1 : -1); }
      else if (this.opened) {
        if (e.code === 'Escape') this.close();
        else if (e.code === 'ArrowLeft' || e.code === 'ArrowRight') this.step(e.code === 'ArrowRight' ? 1 : -1);
        else if (e.code === 'ArrowUp' || e.code === 'ArrowDown') this.nudgeVolume(e.code === 'ArrowUp' ? 1 : -1);
        else if (e.code === 'Enter' || e.code === 'Space') { this.tune(this.selected); this.close(); }
      }
    });
    addEventListener('keyup', e => {
      if (e.code !== 'KeyU') return; clearTimeout(this._uT);
      if (this.opened && this.openedBy === 'holdkey') { this.tune(this.selected); this.close(); return; }
      if (!this._uSkip && !this.opened && this.G.brothers?.me?.vehicle) this.G.input?.pressed?.add?.('neon');   // (a tap, in a car: the underglow)
      this._uSkip = false;
    });
    document.addEventListener('visibilitychange', () => { if (document.hidden) this.audio.pause(); else if (this.context && !this.manualPause) this.play(); });
  }
  // ---------------------------------------------------------------- sound
  // the Web Audio chain, made once the game's audio context is running (after the first touch or key): track gain ->
  // compressor -> make-up -> limiter -> radio volume. Until then the element's own volume is used.
  graph() {
    if (this.g) return this.g;
    const A = this.G.audio?.ctx; if (!A || A.state !== 'running' || !A.createMediaElementSource) return null;
    try {
      const src = A.createMediaElementSource(this.audio), trackG = A.createGain(), comp = A.createDynamicsCompressor(), makeup = A.createGain(), lim = A.createDynamicsCompressor(), vol = A.createGain();
      // gentle broadcast levelling: from 12 dB under the target level, 3.5:1, slow enough not to pump the beat
      comp.threshold.value = -26; comp.knee.value = 12; comp.ratio.value = 3.5; comp.attack.value = 0.012; comp.release.value = 0.35;
      makeup.gain.value = 1.55;
      lim.threshold.value = -2; lim.knee.value = 0; lim.ratio.value = 20; lim.attack.value = 0.001; lim.release.value = 0.1;
      // (v0.93: into the game's radio bus, so it's mixed with everything else and goes through the master limiter)
      src.connect(trackG); trackG.connect(comp); comp.connect(makeup); makeup.connect(lim); lim.connect(vol); vol.connect(this.G.audio.bus?.radio || A.destination);
      this.audio.volume = 1;
      return this.g = { A, trackG, vol, comp };
    } catch (e) { console.warn('radio graph', e); this.g = null; this.noGraph = true; return null; }
  }
  trackOf(id = this.current) { const s = byId(id), p = this.pos[id]; return s && p && s.tracks.length ? s.tracks[this.order[id][p.index % s.tracks.length]] : null; }
  setVolume() {
    const t = this.trackOf(), gain = this.link ? DJ_GAIN : t?.[2] ?? 1;
    // (through the radio bus, the master volume is applied there; only without the Web Audio chain is it applied here)
    const master = this.G.audio?.bus?.radio && this.g ? 1 : this.G.audio?.mix?.master ?? 1;
    const level = this.volume * master * (this.attenuation ?? 1) * this.fade * this.duck;
    const g = this.noGraph ? null : this.graph();
    if (g) { const now = g.A.currentTime; g.trackG.gain.setTargetAtTime(gain, now, 0.05); g.vol.gain.setTargetAtTime(level * level, now, 0.04); }
    // (no Web Audio yet: the element's volume, which can't boost, so the gain is only allowed to cut)
    else {
      const v = Math.max(0, Math.min(1, level * level * Math.min(1, gain)));
      if (Math.abs(v - this._vol) > 0.002 || (v === 0) !== (this._vol === 0)) { this.audio.volume = v; this._vol = v; }   // (only when it moves)
    }
  }
  setExternalVolume(v) {
    this.volume = Math.max(0, Math.min(1, Number.isFinite(v) ? v : 0.75));
    store.set('volume2', this.volume);
    const r = this.el?.querySelector('input'); if (r) r.value = String(this.volume);
    this.setVolume();
  }
  nudgeVolume(dir) { this.volume = Math.max(0, Math.min(1, Math.round((this.volume + dir * 0.1) * 10) / 10)); store.set('volume2', this.volume); const r = this.el.querySelector('input'); if (r) r.value = String(this.volume); this.setVolume(); this.refresh(); }
  // ---------------------------------------------------------------- where it plays
  device() {
    const me = this.G.brothers?.me; if (!me) return null;
    if (me.vehicle) { const v = this.G.brothers.vehicleOf(me); return v && v.def?.wheels !== 2 ? 'car:' + v.id : null; }
    const IN = this.G.interiors?.at(me); return IN?.plan?.items?.some(i => i.type === 'radio' || i.type === 'jukebox') ? 'home:' + IN.site.id : null;   // (a home's radio, a pub's jukebox: both off till you put them on)
  }
  savePosition() { const p = this.pos[this.current]; if (this.link) { if (p) p.time = 0; return; } if (p && Number.isFinite(this.audio.currentTime) && !this.audio.error && this.audio.readyState > 0) p.time = this.audio.currentTime; }
  leave() { if (this.current !== 'off') { this.savePosition(); this.leftAt[this.current] = performance.now(); } }
  setContext(key) {
    if (key === this.context) return; this.leave(); this.close();
    // (leaving the car: the sound fades out over a moment rather than stopping dead)
    if (!key && !this.audio.paused) { this.fadeTo = 0; this.stopAfterFade = true; } else this.audio.pause();
    this.context = key; this.manualPause = false; this.current = 'off';
    if (key) { this.stopAfterFade = false; this.tune(startStation(key, this.devices, this.last)); } else this.refresh();
  }
  // something the player did that the news will pick up (one of a kind pending at a time)
  crime(kind) { const t = performance.now() / 1000; this.crimes = this.crimes.filter(c => c.kind !== kind && t - c.t < CRIME_KEEP); this.crimes.push({ kind, t }); }
  takeCrimes() { const t = performance.now() / 1000, c = this.crimes.filter(c => t - c.t < CRIME_KEEP).map(c => c.kind); this.crimes = []; return c; }
  newsCtx() { const W = this.G.world; return { rain: W?.cur?.rain ?? 0, hour: W?.hours?.() ?? 12, sunny: (W?.cur?.cover ?? 1) < 0.4 && (W?.day ?? 1) > 0.5 }; }
  newsClip(id) { const l = this.news?.find(l => l.id === id); return { url: 'audio/news/' + id + '.mp3', who: l?.voice === 'CRIME' ? 'News · Danny Rourke, crime desk' : 'News · Alan Whitlock' }; }
  update() {
    this.setContext(this.device());
    const W = this.G.wanted; if (W) { if (W.level > 0) this.chaseHold = W.hold?.kind ?? this.chaseHold; const c = chaseNews(this.chaseWas, W.level ?? 0, this.chaseHold); if (c) { this.crime(c); if (!W.level) this.chaseHold = null; } this.chaseWas = W.level ?? 0; }
    const H = this.G.hud, blocked = !H.menu.el.hidden || !H.el('map').hidden || !H.el('dev').hidden || H.wheelOpen || this.G.interiors?.homeTV?.seated || this.G.interiors?.games?.open || document.hidden;
    this.blocked = blocked; this.button.hidden = !this.context || blocked; if (blocked && this.opened) this.close();
    if (this.context?.startsWith('home:')) { const me = this.G.brothers.me, IN = this.G.interiors.at(me), it = IN?.plan.items.find(i => i.type === 'radio' || i.type === 'jukebox'); if (it) { const [x, z] = this.G.interiors.toLocal(IN.site, me.x, me.z); this.attenuation = Math.max(.12, 1 - Math.hypot(x - it.x, z - it.y) / 13); } } else this.attenuation = 1;
    const now = performance.now(), dt = Math.min(.1, Math.max(0, (now - (this._t || now)) / 1000)); this._t = now;
    this.fade += Math.sign(this.fadeTo - this.fade) * Math.min(Math.abs(this.fadeTo - this.fade), dt / (this.fadeTo > this.fade ? .7 : .45));
    if (this.stopAfterFade && this.fade <= 0.001) { this.audio.pause(); this.stopAfterFade = false; }
    const d = duckFor(this.G); this.duck += (d - this.duck) * Math.min(1, dt * (d < this.duck ? 8 : 2));
    if (this.nowT > 0 && (this.nowT -= dt) <= 0) this.now.classList.remove('show');
    if (this.opened) this.refreshProgress();
    this.setVolume();
  }
  // ---------------------------------------------------------------- tuning
  toggle() { if (this.opened) this.close(); else this.open('button'); }
  open(by = 'button') {
    if (this.opened || this.blocked || !this.device()) return;
    this.setContext(this.device()); this.opened = true; this.openedBy = by; this.selected = this.current; this.el.hidden = false;
    const I = this.G.input; I.release(); I.keys.clear(); I.held.clear(); I.pressed.clear(); this.refresh();
  }
  close() { if (this.opened) { const I = this.G.input; I.release(); I.pressed.clear(); I.keys.clear(); I.held.clear(); } this.opened = false; this.openedBy = null; this.el.hidden = true; }
  select(id) { if (id && byId(id) && id !== this.selected) { this.selected = id; this.refresh(); } }
  step(dir) { const i = STATIONS.findIndex(s => s.id === this.selected); this.select(STATIONS[nextTrack(i, STATIONS.length, dir)].id); }
  // the next or previous station without opening the wheel ([ and ], a tap of the D-pad's left)
  cycle(dir) { const i = Math.max(0, STATIONS.findIndex(s => s.id === this.current)); this.tune(STATIONS[nextTrack(i, STATIONS.length, dir)].id); }
  tune(id) {
    const s = byId(id); if (!this.context || !s) return;
    if (id === this.current && id !== 'off') { this.manualPause = false; this.play(); this.refresh(); return; }
    this.leave(); this.audio.pause(); this.stopAfterFade = false; this.link = null;
    this.current = id; this.selected = id; this.devices.set(this.context, id); this.last = id; store.set('last', id); this.manualPause = false; this.status = '';
    // (v0.95: the first time a station's heard in a session it's joined partway through its freshest song, as you'd
    // tune in to live radio; after that it's played on while you were away)
    if (s.kind === 'MUSIC' && this.leftAt[id] == null && !this.pos[id].joined) { const p = this.pos[id]; p.joined = true; p.index = 0; p.time = 15 + cryptoRand() * 90; }
    else if (s.kind === 'MUSIC') { const p = this.pos[id], away = this.leftAt[id] != null ? (performance.now() - this.leftAt[id]) / 1000 : 0; Object.assign(p, advanceLive(p, away, s.tracks.length, i => this.durs.get(id + ':' + i))); }
    this.fade = 0; this.fadeTo = id === 'off' ? 0 : 1;
    if (id !== 'off') this.load(); else this.now.classList.remove('show');
    this.refresh();
  }
  // The phone's asset server (Main.java) can't serve part of a file, and a media element can't seek in a file served
  // whole: each track is read into memory first (a few MB; compressed, not decoded) and played from there, so
  // resuming part-way through and the talk station's back-30-seconds work. Missing files fall back to the plain URL,
  // which fails into the "install the radio asset pack" message.
  load() {
    const t = this.trackOf(); if (!t) return;
    const file = t[1], url = 'radio/' + file, tok = this.loadTok = (this.loadTok || 0) + 1, type = file.endsWith('.mp3') ? 'audio/mpeg' : 'audio/mp4';
    const start = src => { if (tok !== this.loadTok) return; this.audio.src = src; this.fade = Math.min(this.fade, .05); this.fadeTo = 1; this.setVolume(); this.play(); this.announce(); };
    fetch(url).then(r => { if (!r.ok) throw new Error('HTTP ' + r.status); return r.blob(); }).then(b => { if (tok !== this.loadTok) return; if (this.blobUrl) URL.revokeObjectURL(this.blobUrl); this.blobUrl = URL.createObjectURL(b.type === type ? b : new Blob([b], { type })); start(this.blobUrl); }).catch(() => start(url));
  }
  play() {
    if (this.current === 'off' || !this.context || this.manualPause || document.hidden) return;
    const A = this.G.audio?.ctx; if (A && A.state === 'suspended') A.resume().catch(() => { });
    // (a play() cut short by switching station isn't a blocked start: only say so when the browser refused it)
    this.setVolume(); this.audio.play().catch(e => { if (e?.name === 'AbortError') return; this.status = 'Press Play to start audio'; this.refresh(); });
  }
  pauseToggle() { if (this.current === 'off') return; if (this.audio.paused) { this.manualPause = false; this.play(); } else { this.manualPause = true; this.audio.pause(); } this.refresh(); }
  // a song finished on a music station: on to the next song, but first the news if it's due, then (United Road FM)
  // Gaz's link into it
  startLink() {
    const s = byId(this.current), p = this.pos[this.current]; if (s?.kind !== 'MUSIC' || !p || !s.tracks.length) return false;
    p.index = nextTrack(p.index, s.tracks.length, 1); p.time = 0;
    if (p.index === 0) this.order[s.id] = shuffleOrder(s.tracks.length);
    this.songsSinceNews++;
    const news = this.news?.length && newsDue(this.songsSinceNews, this.crimes.length) ? pickBulletin(this.news, this.newsCtx(), Math.random, this.recentNews, this.takeCrimes()) : [];
    if (news.length) { this.songsSinceNews = 0; this.recentNews = [...this.recentNews, ...news].slice(-40); }
    const W = this.G.world, song = this.trackOf()[1].replace(/\.\w+$/, '');
    const djl = s.dj && this.djs?.[s.dj];
    const ids = djl?.length && Math.random() < DJ_CHANCE ? pickLink(djl, song, { rain: W?.cur?.rain ?? 0, hour: W?.hours?.() ?? 12, sunny: (W?.cur?.cover ?? 1) < 0.4 && (W?.day ?? 1) > 0.5, chase: (this.G.wanted?.level ?? 0) > 0 }, Math.random, this.recentLinks) : [];
    if (!ids.length && !news.length) { this.load(); this.refresh(); return true; }
    this.recentLinks = [...this.recentLinks, ...ids].slice(-24);
    this.link = { clips: [...news.map(id => this.newsClip(id)), ...ids.map(id => ({ url: 'audio/' + s.dj + '/' + id + '.mp3', who: s.djWho || 'Gaz on the mic' }))], i: -1 }; this.linkNext(); return true;
  }
  linkNext() {
    const L = this.link; if (!L) return;
    if (++L.i >= L.clips.length) { this.link = null; this.load(); this.refresh(); return; }
    const tok = this.loadTok = (this.loadTok || 0) + 1, clip = L.clips[L.i];
    const start = src => { if (tok !== this.loadTok || this.link !== L) return; this.audio.src = src; this.fadeTo = 1; this.setVolume(); this.play(); if (L.i === 0 || clip.who !== L.clips[L.i - 1].who) this.announceDj(clip.who); this.refresh(); };
    fetch(clip.url).then(r => { if (!r.ok) throw new Error('HTTP ' + r.status); return r.blob(); }).then(b => { if (this.blobUrl) URL.revokeObjectURL(this.blobUrl); this.blobUrl = URL.createObjectURL(new Blob([b], { type: 'audio/mpeg' })); start(this.blobUrl); })
      .catch(() => { if (this.link !== L) return; if ((L.fails = (L.fails || 0) + 1) < 4) { this.linkNext(); return; } this.link = null; this.load(); });   // (a missing clip: on to the next, or the song)
  }
  announceDj(who = 'Gaz on the mic') {
    const s = byId(this.current); if (!s) return; this.onAir = who;
    this.now.style.setProperty('--c', s.color);
    this.now.innerHTML = `<i>🎙</i><div><small></small><b></b></div>`; this.now.querySelector('small').textContent = s.name; this.now.querySelector('b').textContent = who;
    this.now.classList.add('show'); this.nowT = 3.5;
  }
  skip(dir) {
    const s = byId(this.current), p = this.pos[this.current]; if (!s?.tracks.length || !p) return;
    if (this.link) { this.link = null; if (dir > 0) { this.load(); this.refresh(); return; } }
    if (s.kind === 'PODCAST' && dir < 0 && this.audio.readyState > 0) { this.audio.currentTime = Math.max(0, this.audio.currentTime - 30); return; }
    p.index = nextTrack(p.index, s.tracks.length, dir); p.time = 0;
    if (s.kind === 'MUSIC' && p.index === 0 && dir > 0) this.order[s.id] = shuffleOrder(s.tracks.length);
    this.manualPause = false; this.status = ''; this.load(); this.refresh();
  }
  // ---------------------------------------------------------------- screen
  buildUi() {
    const style = document.createElement('style'); style.textContent = `
      #gcRadioButton{position:fixed;z-index:35;left:50%;top:12px;transform:translateX(-50%);padding:8px 14px;border:1px solid #ffffff50;border-radius:18px;background:#10151ddd;color:white;font:600 12px GCSans,system-ui;max-width:38vw;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;pointer-events:auto}
      #gcRadioWheel{position:fixed;inset:0;z-index:900;display:flex;align-items:center;justify-content:center;background:radial-gradient(circle at 50% 50%,#0b111bcc,#05080ef0 70%);pointer-events:auto;touch-action:none;font:14px GCSans,system-ui;color:#fff}
      #gcRadioWheel[hidden],#gcRadioButton[hidden]{display:none!important}
      #gcRadioWheel .rw{display:flex;align-items:center;gap:min(4vw,28px);max-width:96vw}
      #gcRadioWheel .ring{--R:min(36vh,30vw,150px);width:calc(var(--R)*2 + 76px);aspect-ratio:1;position:relative;flex:none}
      #gcRadioWheel .ring::before{content:'';position:absolute;inset:34px;border-radius:50%;border:2px solid #ffffff22;background:radial-gradient(circle,#ffffff08,#ffffff02 60%,transparent 61%)}
      #gcRadioWheel .slot{position:absolute;left:50%;top:50%;width:64px;height:64px;margin:-32px 0 0 -32px;border-radius:50%;border:2px solid var(--c);background:#101722e8;color:var(--c);display:grid;place-items:center;align-content:center;gap:1px;padding:0;font:900 22px/1 GCSans,system-ui;transition:transform .12s,box-shadow .12s,background .12s}
      #gcRadioWheel .slot.sel{background:var(--c);color:#0c1118;border-color:#fff;box-shadow:0 0 0 4px #ffffff30,0 0 26px var(--c);transform:scale(1.22)}
      #gcRadioWheel .slot em{font:800 7.5px GCSans,system-ui;letter-spacing:.08em;font-style:normal;color:#dfe6ee}#gcRadioWheel .slot.sel em{color:#0c1118}
      #gcRadioWheel .slot.on::after{content:'';position:absolute;bottom:-7px;width:8px;height:8px;border-radius:50%;background:#7be08f;box-shadow:0 0 6px #7be08f}
      #gcRadioWheel .mid{position:absolute;left:50%;top:50%;transform:translate(-50%,-50%);width:calc(var(--R)*1.2);text-align:center;pointer-events:none}
      #gcRadioWheel .mid small{display:block;font:800 9px GCSans,system-ui;letter-spacing:.18em;color:var(--c,#e7b958)}#gcRadioWheel .mid b{display:block;font:900 17px GCSans,system-ui;margin:3px 0}#gcRadioWheel .mid i{display:block;font-style:normal;font-size:11px;color:#c3ccd8;line-height:1.3}
      #gcRadioWheel .side{width:min(40vw,260px);display:grid;gap:7px;text-align:left}
      #gcRadioWheel .side h2{margin:0;font:900 13px GCSans,system-ui;letter-spacing:.2em;color:#e7b958}
      #gcRadioWheel .np{background:#ffffff0c;border-radius:12px;padding:9px 11px}#gcRadioWheel .np small{color:#9fb0c3;font-size:10px;letter-spacing:.1em;text-transform:uppercase}#gcRadioWheel .np b{display:block;font:700 13px GCSans,system-ui;margin:2px 0 6px;min-height:1.2em}
      #gcRadioWheel progress{width:100%;height:4px;accent-color:#e7b958}#gcRadioWheel .radio-time{font:600 10px ui-monospace,monospace;color:#b6c3d2;margin-top:2px}
      #gcRadioWheel .vol{display:flex;align-items:center;gap:8px;font-size:11px;color:#c3ccd8}#gcRadioWheel .vol input{flex:1;accent-color:#e7b958}#gcRadioWheel .vol output{width:34px;text-align:right;font:700 11px ui-monospace,monospace}
      #gcRadioWheel .radio-transport{display:flex;gap:6px}#gcRadioWheel .radio-transport button,#gcRadioWheel .radio-close{flex:1;background:#25364a;color:white;border:1px solid #ffffff30;border-radius:8px;padding:8px 6px;font:600 11px GCSans,system-ui}
      #gcRadioWheel .hint{font-size:10px;color:#8797aa;line-height:1.4}
      #gcRadioNow{position:fixed;z-index:34;left:max(14px,env(safe-area-inset-left));bottom:max(128px,calc(env(safe-area-inset-bottom) + 118px));display:flex;gap:9px;align-items:center;max-width:min(62vw,340px);padding:7px 12px 7px 8px;border-radius:12px;background:#0d1219d9;border-left:3px solid var(--c,#e7b958);color:#fff;font:12px GCSans,system-ui;pointer-events:none;opacity:0;transform:translateX(-12px);transition:opacity .35s,transform .35s}
      #gcRadioNow.show{opacity:1;transform:none}#gcRadioNow i{font-style:normal;font-size:18px;width:30px;height:30px;display:grid;place-items:center;border-radius:8px;background:var(--c,#e7b958);color:#18202b}
      #gcRadioNow small{display:block;font:800 9px GCSans,system-ui;letter-spacing:.12em;text-transform:uppercase;color:var(--c,#e7b958)}#gcRadioNow b{display:block;font:600 13px GCSans,system-ui;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
      body.racing #gcRadioNow{display:none}
      @media (max-height:420px){#gcRadioWheel .ring{--R:min(33vh,140px)}#gcRadioWheel .slot{width:54px;height:54px;margin:-27px 0 0 -27px;font-size:20px}}`;
    document.head.append(style);
    this.button = document.createElement('button'); this.button.id = 'gcRadioButton'; this.button.hidden = true; this.button.textContent = '♫ Radio'; this.button.onclick = () => this.toggle(); document.body.append(this.button);
    this.now = document.createElement('div'); this.now.id = 'gcRadioNow'; document.body.append(this.now);
    this.el = document.createElement('div'); this.el.id = 'gcRadioWheel'; this.el.hidden = true; this.el.setAttribute('role', 'dialog'); this.el.setAttribute('aria-label', 'Radio station wheel');
    const slots = STATIONS.map((s, i) => `<button class="slot" data-id="${s.id}" aria-label="${s.name}" style="left:${(50 + 39 * Math.cos(slotAngle(i))).toFixed(2)}%;top:${(50 + 39 * Math.sin(slotAngle(i))).toFixed(2)}%;--c:${s.color}">${s.icon}<em>${s.short}</em></button>`).join('');
    this.el.innerHTML = `<div class="rw"><div class="ring">${slots}<div class="mid"><small></small><b></b><i></i></div></div>
      <div class="side"><h2>RUN THE COUNTY RADIO</h2><div class="np"><small>Now playing</small><b class="radio-track"></b><progress max="1" value="0"></progress><div class="radio-time"></div></div>
      <label class="vol">Volume <input type="range" min="0" max="1" step=".1"><output></output></label>
      <div class="radio-transport"><button data-action="prev">⏮</button><button data-action="pause">⏯</button><button data-action="next">⏭</button></div>
      <div class="hint">Controller: hold ◀ and point a stick, let go to tune · ▲▼ volume · L1/R1 skip (a tap of ◀ is the neon)<br>Keys: hold U for the wheel, let go to tune · [ ] station · ↑↓ volume (a tap of U is the neon)</div><button class="radio-close">Close</button></div></div>`;
    this.el.querySelectorAll('.slot').forEach(b => { b.onclick = () => { this.tune(b.dataset.id); this.close(); }; b.onpointerenter = () => this.select(b.dataset.id); });
    // (a finger dragged round the ring picks a station, lifting it tunes, as with the stick)
    const ring = this.el.querySelector('.ring');
    ring.addEventListener('pointermove', e => { if (!e.buttons && e.pointerType !== 'mouse') return; const r = ring.getBoundingClientRect(), x = e.clientX - r.left - r.width / 2, y = e.clientY - r.top - r.height / 2; if (Math.hypot(x, y) > r.width * 0.18) this.select(stationFromStick(x, y, STATIONS.length) || this.selected); });
    this.el.querySelector('[data-action=prev]').onclick = () => this.skip(-1);
    this.el.querySelector('[data-action=next]').onclick = () => this.skip(1);
    this.el.querySelector('[data-action=pause]').onclick = () => this.pauseToggle();
    this.el.querySelector('.radio-close').onclick = () => this.close();
    const vol = this.el.querySelector('input'); vol.value = String(this.volume); vol.oninput = e => { this.volume = Number(e.target.value); store.set('volume2', this.volume); this.setVolume(); this.refresh(); };
    document.body.append(this.el);
  }
  // a card with the station and song, for a few seconds when a song starts or you get in
  announce() {
    const s = byId(this.current), t = this.trackOf(); if (!s || !t) return;
    // (remember it: the next sessions put it at the back of the shuffle)
    if (s.kind === 'MUSIC') { const h = (this.heard[s.id] ||= []).filter(f => f !== t[1]); h.push(t[1]); this.heard[s.id] = h.slice(-Math.max(3, Math.floor(s.tracks.length * 0.6))); store.set('heard', this.heard); }
    this.now.style.setProperty('--c', s.color);
    this.now.innerHTML = `<i>${s.icon}</i><div><small></small><b></b></div>`; this.now.querySelector('small').textContent = s.name; this.now.querySelector('b').textContent = t[0];
    this.now.classList.add('show'); this.nowT = 4.5;
  }
  refresh() {
    const s = byId(this.current), sel = byId(this.selected) || s, t = this.trackOf();
    this.button.textContent = s.id === 'off' ? '♫ Radio' : '♫ ' + s.name;
    this.el.querySelectorAll('.slot').forEach(b => { b.classList.toggle('sel', b.dataset.id === this.selected); b.classList.toggle('on', b.dataset.id === this.current && s.id !== 'off'); b.setAttribute('aria-pressed', String(b.dataset.id === this.current)); });
    const mid = this.el.querySelector('.mid'); mid.style.setProperty('--c', sel.color);
    mid.querySelector('small').textContent = sel.id === this.current ? (sel.id === 'off' ? '' : 'PLAYING') : sel.kind === 'OFF' ? '' : 'TUNE TO';
    mid.querySelector('b').textContent = sel.name; mid.querySelector('i').textContent = sel.id === this.current && t ? t[0] : sel.tag;
    this.el.querySelector('.radio-track').textContent = this.status || (this.link && this.onAir ? s.name + ' · ' + this.onAir : t ? s.name + ' · ' + t[0] : 'Radio off');
    this.el.querySelector('.vol output').textContent = Math.round(this.volume * 100) + '%';
    this.refreshProgress();
  }
  refreshProgress() {
    const a = this.audio, ok = this.current !== 'off' && Number.isFinite(a.duration) && a.duration > 0;
    this.el.querySelector('.radio-time').textContent = ok ? fmt(a.currentTime) + ' / ' + fmt(a.duration) : '';
    this.el.querySelector('progress').value = ok ? a.currentTime / a.duration : 0;
  }
}
