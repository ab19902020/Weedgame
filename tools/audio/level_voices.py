#!/usr/bin/env python3
"""Voice levelling (v0.93): every recorded line to -16 LUFS. fish_vo.py's loudnorm can't meter a clip under a few
seconds properly (EBU R128's gate needs time), so some short lines came out as much as 6 dB quiet. Each clip more
than 2 LU from -16 is re-gained (a straight gain, then a limiter at -1.5 dBFS), the lip sync is unaffected.

  python3 tools/audio/level_voices.py            # www/audio/{vo,barks,radio_dj,news,cal}
"""
import os, re, subprocess, sys
from concurrent.futures import ThreadPoolExecutor
ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
TARGET, TOL = -16.0, 2.0


def level(path):
    e = subprocess.run(['ffmpeg', '-hide_banner', '-nostats', '-i', path, '-af', 'ebur128', '-f', 'null', '-'], capture_output=True, text=True).stderr
    s = e[e.rfind('Summary:'):]; I = float(re.search(r' I:\s+(-?[\d.]+)', s).group(1))
    # (too short to gate: the loudest 400 ms block instead)
    if I < -60: I = max(float(x) for x in re.findall(r'M:\s*(-?[\d.]+)', e) if float(x) > -70)
    return I


def fix(path):
    I = level(path)
    if abs(I - TARGET) <= TOL: return None
    tmp = path[:-4] + '.tmp.mp3'
    subprocess.run(['ffmpeg', '-loglevel', 'error', '-y', '-i', path, '-af', f'volume={TARGET - I:.2f}dB,alimiter=limit=0.84:level=false', '-ar', '44100', '-ac', '1', '-b:a', '64k', tmp], check=True)
    os.replace(tmp, path); return os.path.relpath(path, ROOT), round(I, 1), round(level(path), 1)


def main():
    files = [os.path.join(ROOT, 'www/audio', d, f) for d in ('vo', 'barks', 'radio_dj', 'news', 'cal') for f in sorted(os.listdir(os.path.join(ROOT, 'www/audio', d))) if f.endswith('.mp3')]
    with ThreadPoolExecutor(8) as ex: done = [r for r in ex.map(fix, files) if r]
    for f, a, b in done: print(f'  {a:6.1f} -> {b:6.1f}  {f}')
    print(len(done), 'of', len(files), 're-levelled')


if __name__ == '__main__':
    main()
