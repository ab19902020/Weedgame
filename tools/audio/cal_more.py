#!/usr/bin/env python3
"""Records scripts/cal_more59.py with Fish Audio and adds it to the main character's lines (data/vo/cal.json, audio/cal).
  python3 tools/audio/cal_more.py WWW WORKDIR      # lines already recorded are kept; clips are 24 kbit/s mono Opus"""
import json, os, sys, re, subprocess
from concurrent.futures import ThreadPoolExecutor
H = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, H); sys.path.insert(0, os.path.join(H, 'scripts'))
import fish_vo as F
which = os.environ.get('SCRIPT', 'cal_more59'); S = __import__(which); street = hasattr(S, 'CAST')
www, work = sys.argv[1], sys.argv[2]; os.makedirs(work, exist_ok=True); D = 'barks' if street else 'cal'; OUT = os.path.join(www, 'audio', D); jobs = S.lines()
def level(path):
    e = subprocess.run(['ffmpeg', '-hide_banner', '-i', path, '-af', 'ebur128', '-f', 'null', '-'], capture_output=True, text=True).stderr
    m = re.findall(r'I:\s+(-?[\d.]+) LUFS', e); v = float(m[-1]) if m else -70
    if v < -60:
        e = subprocess.run(['ffmpeg', '-hide_banner', '-i', path, '-af', 'volumedetect', '-f', 'null', '-'], capture_output=True, text=True).stderr
        m = re.findall(r'mean_volume: (-?[\d.]+)', e); v = float(m[-1]) if m else -20
    return v
TRIM = 'silenceremove=start_periods=1:start_threshold=-45dB:start_silence=0.05,areverse,silenceremove=start_periods=1:start_threshold=-45dB:start_silence=0.12,areverse'
FX = {'police_radio': 'highpass=f=420,lowpass=f=3200,acompressor=threshold=-20dB:ratio=6:attack=5:release=60,', 'police_chase': 'highpass=f=280,lowpass=f=3800,'}   # down a radio, through a loudhailer
def one(l):
    raw = os.path.join(work, l['id'] + '.mp3'); out = os.path.join(work, l['id'] + '.opus'); w = os.path.join(work, l['id'] + '.wav')
    try:
        if not os.path.exists(raw) and not F.tts(f"[{l['tag']}] {l['text']}", S.VOICE if not street else l['voice'], raw): return l['id'], 'FAILED'
        if not os.path.exists(out) or street and not os.path.exists(out + '.lip'):
            subprocess.run(['ffmpeg', '-nostdin', '-loglevel', 'error', '-y', '-i', raw, '-af', TRIM, '-ar', '48000', '-ac', '1', w], check=True); g = max(-18, min(18, -16 - level(w)))
            subprocess.run(['ffmpeg', '-nostdin', '-loglevel', 'error', '-y', '-i', w, '-af', FX.get(l['cat'], '') + f'volume={g:.1f}dB,alimiter=limit=0.84:attack=3:release=60', '-ac', '1', '-c:a', 'libopus', '-b:a', '24k', '-vbr', 'on', '-application', 'audio', out], check=True)
            if street: open(out + '.lip', 'w').write(json.dumps(F.lipsync(out)))
            os.remove(w)
    except Exception as e: return l['id'], 'FAILED ' + str(e)[:90]
    return l['id'], 'ok'
bad = []; n = 0
with ThreadPoolExecutor(int(os.environ.get('N', 6))) as ex:
    for i, r in ex.map(one, jobs):
        n += 1
        if r != 'ok': bad.append(i); print(i, r, flush=True)
        if n % 50 == 0: print(n, 'of', len(jobs), flush=True)
print('recorded', len(jobs) - len(bad), 'failed', len(bad), flush=True)
if '--add' in sys.argv:
    def put(f, d, **k):
        if os.path.exists(f): os.unlink(f)   # these files are hard links into an earlier build
        json.dump(d, open(f, 'w'), ensure_ascii=False, separators=(',', ':'))
    good = [l for l in jobs if l['id'] not in bad]
    for l in good:
        o = os.path.join(OUT, l['id'] + '.opus')
        if os.path.exists(o): os.unlink(o)
        open(o, 'wb').write(open(os.path.join(work, l['id'] + '.opus'), 'rb').read())
    B = os.path.join(www, f'data/vo/{D}.json'); d = json.load(open(B)); mine = {l['id'] for l in jobs}; d['lines'] = [l for l in d['lines'] if l['id'] not in mine] + good; put(B, d)
    put(os.path.join(OUT, 'index.json'), sorted(f[:-5] for f in os.listdir(OUT) if f.endswith('.opus')))
    if street:
        P = os.path.join(OUT, 'lipsync.json'); L = json.load(open(P)); L.update({l['id']: json.load(open(os.path.join(work, l['id'] + '.opus.lip'))) for l in good}); put(P, L)
    print('added', len(good), 'to', D)
