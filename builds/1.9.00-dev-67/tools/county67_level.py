#!/usr/bin/env python3
"""county67_level.py IN_DIR OUT_DIR: brings ChatGPT's gun sounds to the level of the game's own guns (quarter-second level about -15 dB,
no late start) and removes the dip in volume where a background loop starts again. Mono 32 kHz Ogg, like the originals."""
import sys, os, subprocess, numpy as np
A, B = sys.argv[1:3]; SR = 32000; os.makedirs(B, exist_ok=True)
def rd(f): return np.frombuffer(subprocess.run(['ffmpeg', '-v', 'error', '-i', f, '-ac', '1', '-ar', str(SR), '-f', 'f32le', '-'], capture_output=True, check=True).stdout, 'f4').copy()
def wr(f, x): subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'f32le', '-ac', '1', '-ar', str(SR), '-i', '-', '-c:a', 'libvorbis', '-q:a', '4', f], input=x.astype('f4').tobytes(), check=True)
db = lambda v: 20 * np.log10(v + 1e-9)
def level(x): i = int(np.argmax(np.abs(x) > np.abs(x).max() * .2)); return db(np.sqrt((x[i:i + SR // 4] ** 2).mean()))
for k in ('pistol', 'rifle', 'pump'):
    x = rd(f'{A}/{k}.ogg'); i = max(0, int(np.argmax(np.abs(x) > np.abs(x).max() * .2)) - int(.001 * SR)); x = x[i:]; a = level(x)
    lo, hi = 0, 24
    for _ in range(18):
        g = (lo + hi) / 2; y = .8 * np.tanh(x * 10 ** (g / 20) / .8); lo, hi = (g, hi) if level(y) < -15 else (lo, g)
    y[-SR // 20:] *= np.linspace(1, 0, SR // 20); wr(f'{B}/{k}.ogg', y); print(k, f'{a:.1f} -> {level(y):.1f} dB, starts {i / SR * 1000:.0f} ms earlier, peak {db(np.abs(y).max()):.1f}')
for k in ('works', 'bus', 'drop'):
    x = rd(f'{A}/{k}.ogg'); r = np.sqrt((x ** 2).mean()); w = SR // 5; e = np.array([np.sqrt((x[j:j + w] ** 2).mean()) for j in range(0, len(x) - w, w)]); ok = np.where(e > r * .7)[0]
    a, b = ok[0] * w, (ok[-1] + 1) * w; y = x[a:b]; n = int(1.2 * SR); q = np.linspace(0, np.pi / 2, n); z = y[:-n].copy(); z[:n] = y[:n] * np.sin(q) + y[-n:] * np.cos(q); z *= r * 1.12 / np.sqrt((z ** 2).mean()); wr(f'{B}/{k}.ogg', z)
    print(k, f'{len(x) / SR:.1f} s -> {len(z) / SR:.1f} s, level at the join {db(np.sqrt((np.r_[z[-w // 2:], z[:w // 2]] ** 2).mean())):.1f}, all {db(np.sqrt((z ** 2).mean())):.1f}')
