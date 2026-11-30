#!/usr/bin/env python3
"""Offline render of the player's engine sound as src/audio.js plays it (the two nearest rpm loops, equal-power
crossfade, each re-pitched to the rpm), over a full-throttle pull through first and second gear, to a WAV and a
few numbers: how much of the sound is a narrow high tone (the "whine": the strongest 1-6 kHz peak over the median
of that band, dB) and the spectral centroid. Compares pitch mappings:

  python3 tools/audio/engine_sim.py <bank.ogg> <cues.json> <out.wav> [mapping] [pitch factor] [redline]
  mapping: linear (rpm / loop rpm, the v0.65 game) or v66 (src/engineVoice.js)
"""
import sys, json, subprocess
import numpy as np
SR = 22050
sys.path.insert(0, __import__('os').path.dirname(__file__))
from engine_voice_ref import sound_rpm, rate_for   # (the mapping, mirrored from src/engineVoice.js)

def load(p):
    raw = subprocess.run(['ffmpeg', '-v', 'error', '-i', p, '-ac', '1', '-ar', str(SR), '-f', 'f32le', '-'], capture_output=True, check=True).stdout
    return np.frombuffer(raw, dtype=np.float32)

def trace(redline, secs=6.0):
    # first gear to the shift point in about 2.2 s, a dip, second gear on up (a typical car in the game)
    t = np.arange(int(secs * SR)) / SR; rpm = np.empty_like(t)
    for i, x in enumerate(t):
        if x < 0.3: rpm[i] = 900 + x / 0.3 * (redline * 0.42 - 900)
        elif x < 2.5: rpm[i] = redline * 0.42 + (x - 0.3) / 2.2 * (redline * 0.93 - redline * 0.42)
        elif x < 2.7: rpm[i] = redline * 0.93 - (x - 2.5) / 0.2 * redline * 0.33
        else: rpm[i] = redline * 0.6 + (x - 2.7) / 3.3 * redline * 0.33
    return rpm

def render(buf, cues, mapping, pf, redline):
    loops = [(r, buf[int(cues['r%d' % r][0] * SR):int((cues['r%d' % r][0] + cues['r%d' % r][1]) * SR)]) for r in cues_rpms]
    rpm = trace(redline); out = np.zeros_like(rpm); ph = [0.0] * len(loops)
    for i, r in enumerate(rpm):
        s = sound_rpm(r, mapping)
        k = 0
        while k < len(loops) - 2 and s > loops[k + 1][0]: k += 1
        a, b = loops[k], loops[k + 1]; f = min(1, max(0, (s - a[0]) / (b[0] - a[0])))
        for j, (L, g) in enumerate(((a, np.cos(f * np.pi / 2)), (b, np.sin(f * np.pi / 2)))):
            idx = k + j; rate = rate_for(r, s, L[0], pf, mapping)
            ph[idx] = (ph[idx] + rate) % len(L[1]); out[i] += g * L[1][int(ph[idx])]
    return out, rpm

def whine(x):
    n = 2048; w = np.hanning(n); peaks = []; cents = []
    f = np.fft.rfftfreq(n, 1 / SR); band = (f > 1000) & (f < 6000)
    for s in range(0, len(x) - n, n // 2):
        S = np.abs(np.fft.rfft(x[s:s + n] * w)) + 1e-9
        peaks.append(20 * np.log10(S[band].max() / np.median(S[band]))); cents.append((S * f).sum() / S.sum())
    return float(np.mean(peaks)), float(np.mean(cents))

if __name__ == '__main__':
    bank, cj, out = sys.argv[1:4]; mapping = sys.argv[4] if len(sys.argv) > 4 else 'linear'
    pf = float(sys.argv[5]) if len(sys.argv) > 5 else 1.0; redline = float(sys.argv[6]) if len(sys.argv) > 6 else 6300
    C = json.load(open(cj)); cues_rpms = C['rpm']; buf = load(bank)
    x, rpm = render(buf, C['cues'], mapping, pf, redline)
    x = x / (np.abs(x).max() + 1e-9) * 0.8
    import wave; wv = wave.open(out, 'wb'); wv.setnchannels(1); wv.setsampwidth(2); wv.setframerate(SR); wv.writeframes((x * 32767).astype(np.int16).tobytes()); wv.close()
    wh, ce = whine(x)
    print('%-8s %-6s pf %.2f  whine %.1f dB  centroid %.0f Hz' % (bank.split('/')[-1].split('.')[0], mapping, pf, wh, ce))
