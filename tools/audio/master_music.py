#!/usr/bin/env python3
"""Mastering the radio (v0.72): every song to the same loudness, every talk programme to the same loudness.

Each file is measured (EBU R128) and then normalised in a second pass with ffmpeg's loudnorm, in linear mode where
the file allows it (a straight gain, so the mix and its dynamics are untouched), with a true-peak ceiling so nothing
clips after MP3 encoding:

  music  -14 LUFS integrated, -1 dBTP     (the streaming services' reference)
  talk   -16 LUFS integrated, -2.5 dBTP   (speech sits a little under music and still sounds as loud)

The masters are read from source-assets/supplied/radio-masters (every track as supplied, under its name in
www/radio); the results go to www/radio. (Talking History's episodes are mastered in place; run them with --force
only after making them again.) Afterwards every
output is measured again and listed, and radio.js's track table should carry those figures.

  python3 tools/audio/master_music.py            # master everything that isn't already
  python3 tools/audio/master_music.py --force    # again from the masters
"""
import json, os, re, subprocess, sys
from concurrent.futures import ThreadPoolExecutor

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
OLD = 'source-assets/supplied/radio-masters'
MUSIC, TALK = (-14.0, -1.0), (-16.0, -2.5)
# (master, output in www/radio, kind)
TRACKS = [(f'{OLD}/{f}', f, 'talk' if f.endswith('.m4a') else 'music') for f in sorted(os.listdir(os.path.join(ROOT, OLD)))] + \
    [(f'www/radio/history/{e}.mp3', f'history/{e}.mp3', 'talk') for e in ('ep1', 'ep2', 'ep3', 'ep4')]


def ff(*a, **k): return subprocess.run(['ffmpeg', '-hide_banner', '-nostats', *a], capture_output=True, text=True, **k)


def measure(path):
    e = ff('-i', path, '-af', 'ebur128=peak=true', '-f', 'null', '-').stderr; s = e[e.rfind('Summary:'):]
    g = lambda k: float(re.search(k + r':\s+(-?[\d.]+)', s).group(1))
    return {'I': g(' I'), 'LRA': g('LRA'), 'TP': g('Peak')}


def master(src, out, kind):
    I, TP = MUSIC if kind == 'music' else TALK
    src, dst = os.path.join(ROOT, src), os.path.join(ROOT, 'www/radio', out)
    os.makedirs(os.path.dirname(dst), exist_ok=True)
    tmp = dst + '.tmp' + os.path.splitext(dst)[1]
    p1 = ff('-i', src, '-af', f'loudnorm=I={I}:TP={TP}:LRA=20:print_format=json', '-f', 'null', '-').stderr
    blk = lambda t: json.loads(re.findall(r'\{[^{}]*"input_i"[^{}]*\}', t)[-1])
    m = blk(p1)
    af = (f"loudnorm=I={I}:TP={TP}:LRA=20:linear=true:measured_I={m['input_i']}:measured_TP={m['input_tp']}:"
          f"measured_LRA={m['input_lra']}:measured_thresh={m['input_thresh']}:offset={m['target_offset']}:print_format=json")
    codec = ['-c:a', 'libmp3lame', '-q:a', '2'] if dst.endswith('.mp3') else ['-c:a', 'aac', '-b:a', '128k']
    # (talk: mono, and a sample-peak limiter after the levelling, since a speech codec at a low bit rate overshoots)
    if kind == 'talk': af += ',alimiter=limit=0.63:attack=2:release=60:level=false'; codec = ['-ac', '1'] + (['-c:a', 'libmp3lame', '-b:a', '80k'] if dst.endswith('.mp3') else ['-c:a', 'aac', '-b:a', '96k'])
    p2 = ff('-y', '-i', src, '-af', af, '-ar', '44100', '-map_metadata', '0', *codec, tmp)
    if p2.returncode: raise SystemExit(p2.stderr[-800:])
    how = blk(p2.stderr).get('normalization_type')
    os.replace(tmp, dst)
    return out, kind, how, measure(dst)


def main():
    force = '--force' in sys.argv
    todo = [t for t in TRACKS if os.path.exists(os.path.join(ROOT, t[0])) and (force or not os.path.exists(os.path.join(ROOT, 'www/radio', t[1])))]
    with ThreadPoolExecutor(6) as ex:
        for out, kind, how, m in ex.map(lambda t: master(*t), todo):
            print(f"{m['I']:6.1f} LUFS  TP {m['TP']:5.1f}  LRA {m['LRA']:4.1f}  {how:7}  {kind:5}  {out}")


if __name__ == '__main__':
    main()
