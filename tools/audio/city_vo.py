#!/usr/bin/env python3
"""Local voices for every city: records scripts/street_cities.py with Fish Audio, trims and levels each line, makes its
lip-sync track, and adds it to the street's lines (data/vo/barks.json, audio/barks).
  python3 tools/audio/city_vo.py WWW [WORKDIR]      # WWW: the game's www folder; lines already recorded are kept
"""
import json, os, sys, re, shutil, subprocess
from concurrent.futures import ThreadPoolExecutor
H = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, H); sys.path.insert(0, os.path.join(H, 'scripts'))
import fish_vo as F, street_cities as S
www = sys.argv[1]; work = sys.argv[2] if len(sys.argv) > 2 else '/tmp/city_vo'; os.makedirs(work, exist_ok=True)
OUT = os.path.join(www, 'audio/barks'); jobs = S.lines()

def level(path):
    """integrated loudness of a clip (short ones: its mean level)"""
    e = subprocess.run(['ffmpeg', '-hide_banner', '-i', path, '-af', 'ebur128', '-f', 'null', '-'], capture_output=True, text=True).stderr
    m = re.findall(r'I:\s+(-?[\d.]+) LUFS', e); v = float(m[-1]) if m else -70
    if v < -60:
        e = subprocess.run(['ffmpeg', '-hide_banner', '-i', path, '-af', 'volumedetect', '-f', 'null', '-'], capture_output=True, text=True).stderr
        m = re.findall(r'mean_volume: (-?[\d.]+)', e); v = float(m[-1]) if m else -20
    return v

def one(l):
    raw = os.path.join(work, l['id'] + '.mp3'); out = os.path.join(OUT, l['id'] + '.mp3')
    if os.path.exists(out): return l['id'], 'have'
    if not os.path.exists(raw) and not F.tts(f"[{l['tag']}] {l['text']}", l['voice'], raw): return l['id'], 'FAILED'
    try:
        trim = 'silenceremove=start_periods=1:start_threshold=-45dB:start_silence=0.05,areverse,silenceremove=start_periods=1:start_threshold=-45dB:start_silence=0.12,areverse'
        w = os.path.join(work, l['id'] + '.wav'); subprocess.run(['ffmpeg', '-loglevel', 'error', '-y', '-i', raw, '-af', trim, '-ar', '44100', '-ac', '1', w], check=True)
        g = max(-18, min(18, -16 - level(w)))
        subprocess.run(['ffmpeg', '-loglevel', 'error', '-y', '-i', w, '-af', f'volume={g:.1f}dB,alimiter=limit=0.84:attack=3:release=60', '-ar', '44100', '-ac', '1', '-b:a', '56k', out], check=True); os.remove(w)
    except Exception as e: return l['id'], 'FAILED ' + str(e)[:90]
    return l['id'], 'ok'

bad = []; n = 0
with ThreadPoolExecutor(int(os.environ.get('N', 6))) as ex:
    for i, r in ex.map(one, jobs):
        n += 1
        if r.startswith('FAILED'): bad.append(i); print(i, r, flush=True)
        if n % 60 == 0: print(n, 'of', len(jobs), flush=True)
B = os.path.join(www, 'data/vo/barks.json'); d = json.load(open(B)); mine = {l['id'] for l in jobs}
d['lines'] = [l for l in d['lines'] if l['id'] not in mine] + [l for l in jobs if l['id'] not in bad]
json.dump(d, open(B, 'w'), ensure_ascii=False, separators=(',', ':'))
have = sorted({f[:-4] for f in os.listdir(OUT) if f.endswith('.mp3')}); json.dump(have, open(os.path.join(OUT, 'index.json'), 'w'))
P = os.path.join(OUT, 'lipsync.json'); lip = json.load(open(P))
with ThreadPoolExecutor(4) as ex:
    for i, t in zip([l['id'] for l in jobs if l['id'] not in bad], ex.map(lambda l: F.lipsync(os.path.join(OUT, l['id'] + '.mp3')), [l for l in jobs if l['id'] not in bad])): lip[i] = t
json.dump(lip, open(P, 'w'), separators=(',', ':'))
print('recorded', len(jobs) - len(bad), 'failed', len(bad), 'in all', len(have))
