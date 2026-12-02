// Voiceover lines by ID (v0.60, the Chapter 1 opening). The script is www/data/vo/chapter1_opening.json (built from
// the spec's appendix by tools/story/build_vo.mjs). A line plays its recording, www/audio/vo/<id>.mp3, when that file
// exists; when it doesn't (no recordings ship yet: the developer generates them with their own audio API) the
// subtitle shows for a time worked out from the length of the line.
// v0.69: every line is recorded (Fish Audio, tools/audio/fish_vo.py), so subtitles are off: a line shows as text only
// when its recording is missing or fails. Each recording has a lip-sync track (www/audio/vo/lipsync.json: the mouth
// opening 25 times a second, a digit 0-9 a frame); mouth() reads it at the playing time, for the speaker's face.

// how long a line stays up without its recording: a speaking pace of about 2.6 words a second (a touch slower for
// the punctuation), never less than 1.6 s, plus a beat to read it
export function fallbackSeconds(text) {
  const t = String(text || '').trim(); if (!t) return 0;
  const words = t.split(/\s+/).length, stops = (t.match(/[.,!?…]/g) || []).length;
  return Math.max(1.6, Math.min(9, 0.5 + words / 2.6 + stops * 0.12));
}
// the speaker's name as shown over the subtitle
export const SPEAKER_NAMES = { DEZ: 'Dez', KEZ: 'Kez', BRIAN: 'Brian', SMUDGE: 'Smudge', POLICE: 'Police', R1: 'Customer', R2: 'Customer', R3: 'Customer', R4: 'Customer', R5: 'Jase', R6: 'Customer' };

export class VoicePlayer {
  // opts: { base: 'audio/vo/', fetchJson, makeAudio, el (subtitle element), now }
  constructor(opts = {}) {
    this.base = opts.base ?? 'audio/vo/';
    this.lines = new Map(); this.ready = false;
    this.subtitles = opts.subtitles ?? false;   // (always shown for a line with no recording)
    this.lips = {};
    this.el = opts.el || null;
    this.route = opts.route || null;   // (v0.93: the game's mixer takes each line's <audio>: audio.js routeMedia)
    this.makeAudio = opts.makeAudio || (src => (typeof Audio !== 'undefined' ? new Audio(src) : null));
    this.missing = new Set();     // ids whose recording failed to load (not tried again)
    this.cur = null;              // { id, line, t, dur, audio, done }
    this.queue = [];
    this.volume = 1;
    this.log = [];                // every line played, for tests and the report: { id, mode }
  }
  load(json) {
    for (const l of json.lines || []) this.lines.set(l.id, l);
    this.profiles = json.profiles || {};
    this.ready = true; return this;
  }
  async fetch(url = 'data/vo/chapter1_opening.json') {
    try { const r = await fetch(url); if (r.ok) this.load(await r.json()); } catch (e) { console.warn('vo script', e); }
    // an optional list of the recordings there are (www/audio/vo/index.json: ["PUB_001", ...]); without it every
    // line's file is tried once
    try { const r = await fetch(this.base + 'index.json'); if (r.ok) { const ids = await r.json(); if (Array.isArray(ids)) this.available = new Set(ids); } } catch { }
    try { const r = await fetch(this.base + 'lipsync.json'); if (r.ok) this.lips = await r.json(); } catch { }
    return this;
  }
  line(id) { return this.lines.get(id) || null; }
  // the speaker of the line playing, and how open their mouth is (0-1) right now
  get speaker() { return this.cur?.line?.speaker || null; }
  mouth(speaker) {
    const q = this.cur; if (!q || q.mode !== 'audio' || (speaker && q.line?.speaker !== speaker)) return 0;
    return mouthAt(this.lips[q.id], q.audio && Number.isFinite(q.audio.currentTime) ? q.audio.currentTime : q.t);
  }
  get busy() { return !!this.cur || this.queue.length > 0; }
  // play a line (or a list in order); resolves when it (the last) has finished
  play(ids) {
    const list = Array.isArray(ids) ? ids : [ids];
    return new Promise(res => {
      list.forEach((id, i) => this.queue.push({ id, done: i === list.length - 1 ? res : null }));
      if (!list.length) res();
      if (!this.cur) this.next();
    });
  }
  // stop everything (a skipped cutscene, a failed mission); pending promises resolve
  stop() {
    const all = [this.cur, ...this.queue].filter(Boolean); this.queue = []; this.cur = null;
    for (const q of all) { try { q.audio?.pause(); } catch { } q.done?.(); }
    this.show(null);
  }
  next() {
    const q = this.queue.shift(); if (!q) { this.cur = null; this.show(null); return; }
    const line = this.lines.get(q.id) || { id: q.id, speaker: '', text: '' };
    q.line = line; q.t = 0; q.dur = fallbackSeconds(line.text); q.mode = 'subtitle';
    // the recording, if there is one: the line lasts as long as it does (the timer still bounds it)
    if (!this.missing.has(q.id) && (!this.available || this.available.has(q.id)) && !this.noAudio) {
      const a = this.makeAudio(this.base + q.id + '.mp3');
      if (a) {
        q.audio = a; a.volume = this.volume; this.route?.(a);
        a.addEventListener?.('error', () => { this.missing.add(q.id); if (this.cur === q) { q.audio = null; q.mode = 'subtitle'; this.show(q.line); } });
        a.addEventListener?.('loadedmetadata', () => { if (this.cur === q && isFinite(a.duration) && a.duration > 0) { q.dur = a.duration + 0.15; q.mode = 'audio'; this.show(q.line); } });
        a.addEventListener?.('ended', () => { if (this.cur === q) q.t = q.dur; });
        const p = a.play?.(); if (p && p.catch) p.catch(() => { });
      }
    }
    this.cur = q; this.log.push({ id: q.id, mode: 'pending' });
    this.show(line);
  }
  update(dt) {
    const q = this.cur; if (!q) return;
    q.t += dt;
    if (q.t >= q.dur) {
      const last = this.log[this.log.length - 1]; if (last && last.id === q.id) last.mode = q.mode;
      q.done?.(); this.next();
    }
  }
  show(line) {
    const el = this.el; if (!el) return;
    // the text only when the line has no recording playing (or the player asked for subtitles)
    const voiced = this.cur?.line === line && (this.cur.mode === 'audio' || this.cur.audio && !this.missing.has(this.cur.id));
    if (!line || !line.text || voiced && !this.subtitles) { el.hidden = true; return; }
    el.hidden = false;
    el.innerHTML = `<b>${esc(SPEAKER_NAMES[line.speaker] || line.speaker)}</b> ${esc(line.text)}`;
    el.dataset.speaker = line.speaker;
  }
}
// a lip-sync track's value at time t (seconds): 25 frames a second, eased between frames
export function mouthAt(track, t) {
  if (!track || !(t >= 0)) return 0;
  const f = t * 25, i = Math.floor(f); if (i >= track.length) return 0;
  const a = (track.charCodeAt(i) - 48) / 9, b = i + 1 < track.length ? (track.charCodeAt(i + 1) - 48) / 9 : 0;
  return Math.max(0, Math.min(1, a + (b - a) * (f - i)));
}
const esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
