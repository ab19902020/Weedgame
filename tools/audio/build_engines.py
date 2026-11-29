"""Engine banks from real recordings under load (www/sfx/<bank>.ogg + src/<bank>Cues.json), for src/audio.js.

The older banks (engine_bank*.py) rebuild every rpm from an idle; these are cut from the engine actually pulling at
each rpm: a dyno run or an acceleration through the gears, so the bark, the induction roar and the rasp at high
revs are the engine's own.

For each rpm point a slice is taken where the recording passes through that rpm, its firing frequency tracked
across the slice (tools/audio/engine_track.py) and the slice time-warped so the frequency holds steady (a sweep
flattened into a held note), then cut to a whole number of firing cycles and crossfaded end into start so it loops
without a seam. Levels are evened out across the bank (the game shapes the loudness by throttle and rpm), with a
gentle rise towards the top. The game crossfades the two nearest loops and fine-tunes their rate (src/audio.js).

  python3 tools/audio/build_engines.py <raw dir> <bank> www/sfx/<bank>.ogg src/<bank>Cues.json
Sources (Freesound, CC0 1.0; www/sfx/CREDITS.txt):
  sport4  183654 "DynoJet Scion FR-S" by dezoris (2.0-litre flat-four on a rolling road, 1,900 to 7,400 rpm)
          797835 "Car Antilag (No cleanup, 32float)" by modusmogulus (pops and crackle on the overrun)
  v8s     585215 "Car Engine: Maserati GranTurismo Switch to Sport Mode and Launch" by myeclecticself (idle, launch)
          339703 "Audi V8 Acceleration Sound" by FFKoenigsegg2001 (pulling through the gears, 2,000 to 3,500 rpm)
          385935 "S012_Engine_Backfire_Mono.wav" by Pól (a backfire)
"""
import sys, os, json, subprocess, tempfile
import numpy as np
sys.path.insert(0, os.path.dirname(__file__))
from engine_track import track

SR = 44100


def load(path):
    raw = subprocess.run(['ffmpeg', '-v', 'error', '-i', path, '-ac', '1', '-ar', str(SR), '-f', 'f32le', '-'], capture_output=True, check=True).stdout
    return np.frombuffer(raw, dtype=np.float32).copy()


# bank: rpm points, each (source, centre time s, firing frequency near there Hz, slice length s), cylinders,
# one-shots (name, source, start, end)
BANKS = {
    'sport4': {
        'cyl': 4,
        'loops': [
            (1300, '183654', 1.05, 43.3, 0.9),     # (the idle on the rollers)
            (2000, '183654', 4.2, 66.5, 0.6),
            (2600, '183654', 6.4, 86.0, 0.5),
            (3300, '183654', 9.2, 111.0, 0.45),    # (the tracker halved this stretch: the engine's at ~112 Hz)
            (4000, '183654', 11.5, 134.0, 0.4),
            (4800, '183654', 14.1, 160.0, 0.4),
            (5600, '183654', 16.6, 186.0, 0.35),
            (6400, '183654', 19.3, 213.0, 0.35),
            (7200, '183654', 22.0, 239.5, 0.32),
        ],
        'shots': [('pops', '797835', 0.0, 11.3)],
    },
    'v8s': {
        'cyl': 8,
        'loops': [
            (850, '585215', 4.5, 56.2, 1.0),       # the Maserati's idle
            (1300, '585215', 14.0, 85.5, 0.7),
            (2000, '339703', 7.35, 128.5, 0.45),
            (2450, '339703', 12.2, 161.0, 0.45),
            (3000, '339703', 8.1, 199.5, 0.4),
            (3400, '339703', 2.6, 225.0, 0.32),
        ],
        'shots': [('start', '585215', 7.9, 10.0), ('backfire', '385935', 0.0, 0.5)],
    },
}


def flatten(seg, f_est):
    """time-warp a slice so its firing frequency holds steady: returns (steady slice, its frequency)"""
    t, f, r, c = track(seg[::2], sr=SR // 2, fmin=f_est * 0.8, fmax=f_est * 1.25, hop=0.01, win=0.12, jump=2.0)
    if len(t) < 4:
        return seg, f_est
    a, b = np.polyfit(t, f, 1)                                  # (a straight line through the slice's pitch)
    ts = np.arange(len(seg)) / SR
    inst = np.clip(a * ts + b, f_est * 0.7, f_est * 1.4)
    phase = np.cumsum(inst) / SR                                 # cycles elapsed at each source sample
    fm = float(np.mean(inst))
    n_out = int(phase[-1] / fm * SR)
    want = np.arange(n_out) * fm / SR                            # equal steps of phase
    return np.interp(want, phase, seg).astype(np.float32), fm


def loop(seg, f0, length):
    """a whole number of firing cycles, its tail crossfaded into its head (equal power)"""
    n_cyc = max(4, round(f0 * length)); L = int(round(n_cyc * SR / f0)); X = min(int(0.06 * SR), L // 4)
    if len(seg) < L + X:
        L = len(seg) - X
    body = seg[:L].copy(); tail = seg[L:L + X]
    k = np.linspace(0, np.pi / 2, X)
    body[:X] = body[:X] * np.sin(k) + tail * np.cos(k)
    return body


def main(raw, bank, out_ogg, out_json):
    B = BANKS[bank]; src = {}
    get = lambda s: src.setdefault(s, load(os.path.join(raw, s + '.mp3')))
    parts, cues, pos = [], {}, 0.0
    gap = np.zeros(int(0.05 * SR), dtype=np.float32)
    rms_target = 0.16
    for i, (rpm, s, tc, f0, ln) in enumerate(B['loops']):
        x = get(s); a = int(max(0, tc - ln / 2 - 0.15) * SR); b = int(min(len(x) / SR, tc + ln / 2 + 0.25) * SR)
        steady, fm = flatten(x[a:b], f0)
        lp = loop(steady, fm, ln)
        lp = lp / (np.sqrt(np.mean(lp ** 2)) + 1e-9) * rms_target * (0.8 + 0.4 * i / max(1, len(B['loops']) - 1))
        # (the loop plays back at the bank's rpm: a measured frequency off the nominal is corrected by resampling)
        want = rpm / 60 * B['cyl'] / 2
        if abs(fm / want - 1) > 0.01:
            n = int(len(lp) * fm / want); lp = np.interp(np.linspace(0, len(lp) - 1, n), np.arange(len(lp)), lp).astype(np.float32)
        # (each loop is stored with its own end before it and its own start after it, so the encoder sees one
        # continuous wave across the loop point: no click where it wraps)
        pad = int(0.04 * SR)
        cues['r%d' % rpm] = [round(pos + pad / SR, 6), round(len(lp) / SR, 6)]
        parts += [lp[-pad:], lp, lp[:pad]]; pos += (len(lp) + 2 * pad) / SR
        print(f'{bank} r{rpm}: source {s} at {tc:.2f} s, {fm:.1f} Hz (wanted {want:.1f}), {len(lp) / SR:.3f} s')
    for name, s, t0, t1 in B['shots']:
        x = get(s)[int(t0 * SR):int(t1 * SR)].copy()
        n = int(0.01 * SR); x[:n] *= np.linspace(0, 1, n); m = int(0.08 * SR); x[-m:] *= np.linspace(1, 0, m)
        x = x / (np.max(np.abs(x)) + 1e-9) * 0.85
        cues[name] = [round(pos, 5), round(len(x) / SR, 5)]; parts += [x, gap]; pos += (len(x) + len(gap)) / SR
    y = np.concatenate(parts); y = y / max(1.0, np.max(np.abs(y)) / 0.95)
    with tempfile.NamedTemporaryFile(suffix='.f32') as f:
        f.write(y.astype(np.float32).tobytes()); f.flush()
        subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'f32le', '-ar', str(SR), '-ac', '1', '-i', f.name, '-c:a', 'libvorbis', '-q:a', '5', out_ogg], check=True)
    json.dump({'rpm': [l[0] for l in B['loops']], 'cyl': B['cyl'], 'cues': cues}, open(out_json, 'w'), indent=1)
    print('wrote', out_ogg, f'{os.path.getsize(out_ogg) / 1024:.0f} KB', out_json)


if __name__ == '__main__':
    main(*sys.argv[1:5])
