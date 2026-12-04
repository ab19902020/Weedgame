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
  (v1.2.5) turbo 496171 editboy23, 659544 mikejedw; ferrari 241083; v12 112075 cheesepuff, 564373; diesel 448217 Evilmikie
  (v1.3.3) super 457560 florianreichelt, 112076 cheesepuff, 564373 JaimeLopes, 797835 modusmogulus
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
    # (v1.2.5) the rpm points below are where each recording's tracked frequency sits (tools/audio/engine_track.py),
    # put on a common scale ('cyl': the factor from rpm to the tracked frequency, f = rpm * cyl / 120) so the bank
    # spans idle to the top of what the recording reaches
    'turbo': {      # 496171 "Import car revs on Chassis Dyno with Turbo" by editboy23 (a slow pull to the limiter)
        'cyl': 9,
        'loops': [
            (1350, '496171', 1.5, 100.0, 0.8),     # (idling on the rollers)
            (1850, '496171', 3.19, 139.0, 0.25),
            (2200, '496171', 13.4, 167.0, 0.6),
            (2700, '496171', 19.99, 200.0, 0.3),
            (3200, '496171', 21.67, 238.0, 0.28),
            (3700, '496171', 22.63, 279.0, 0.25),
            (4300, '496171', 23.35, 324.0, 0.25),
            (4800, '496171', 24.07, 361.0, 0.25),
            (5400, '496171', 25.03, 403.0, 0.22),
        ],
        'shots': [('blip', '496171', 2.3, 5.2), ('bov', '659544', 0.0, 2.6)],   # (659544 "Turbo Spooling and Blow Off" by mikejedw)
    },
    'ferrari': {    # 241083 "Ferrari 360 Spider - engine sound" (revved standing: its idle and the climbs of its blips)
        'cyl': 4.5,
        'loops': [
            (950, '241083', 22.0, 36.0, 0.9),
            (1850, '241083', 11.11, 69.0, 0.22),
            (2350, '241083', 11.59, 88.0, 0.22),
            (2950, '241083', 13.5, 110.0, 0.6),
            (4100, '241083', 14.95, 153.0, 0.25),
            (4900, '241083', 7.75, 183.0, 0.3),
            (5750, '241083', 5.35, 216.0, 0.2),
            (7500, '241083', 8.71, 281.0, 0.18),
        ],
        'shots': [('blip', '241083', 14.3, 18.0), ('start', '241083', 0.0, 3.2)],
    },
    'v12': {        # 112075 "Lambo idle and rev" by cheesepuff; 564373 "Lambo Start Up Sound" (its start)
        'cyl': 6.6,
        'loops': [
            (1000, '112075', 9.0, 55.0, 1.0),
            (1300, '112075', 28.4, 72.0, 0.5),
            (1450, '112075', 26.7, 80.0, 0.35),
            (2200, '112075', 42.55, 121.0, 0.4),
            (2550, '112075', 47.6, 140.0, 0.5),
            (2850, '112075', 33.9, 156.0, 0.7),
            (3550, '112075', 50.0, 194.0, 0.2),
            (3800, '112075', 55.5, 208.0, 0.3),
        ],
        'shots': [('blip', '112075', 48.8, 52.6), ('start', '564373', 0.6, 5.5)],
    },
    # (v1.3.3) a supercar's first gear from idle to the limiter in one clean pull, so the top of the rev range is the
    # engine's own and not a lower loop sped up: 457560 "Acceleration of a Sports Car Engine like Ferrari or
    # Lamborghini" by florianreichelt (firing like a five: 50 Hz at a 1,200 rpm idle to 322 Hz at 7,700); a Lambo's
    # rev (112076 cheesepuff) and start (564373), and the overrun crackle (797835)
    'super': {
        'cyl': 5,
        'loops': [
            (1200, '457560', 0.35, 50.0, 0.5),
            (2150, '457560', 0.98, 89.0, 0.2),
            (2950, '457560', 1.38, 124.0, 0.2),
            (3750, '457560', 1.86, 157.0, 0.2),
            (4350, '457560', 2.08, 181.0, 0.18),
            (4900, '457560', 2.37, 203.0, 0.2),
            (5400, '457560', 2.72, 225.0, 0.18),
            (6100, '457560', 2.97, 253.0, 0.18),
            (6650, '457560', 3.17, 277.0, 0.18),
            (7200, '457560', 3.37, 299.0, 0.16),
            (7700, '457560', 3.55, 320.0, 0.14),
        ],
        'shots': [('blip', '112076', 1.0, 4.9), ('start', '564373', 0.6, 5.5), ('pops', '797835', 0.0, 11.3)],
    },
    'diesel': {     # 448217 "vw diesel engine" by Evilmikie (idle and revs)
        'cyl': 7.5,
        'loops': [
            (950, '448217', 32.5, 60.0, 1.0),
            (1200, '448217', 23.0, 76.0, 0.8),
            (1300, '448217', 82.5, 81.0, 1.0),
            (1650, '448217', 25.85, 104.0, 0.3),
            (1850, '448217', 50.59, 115.0, 0.22),
            (2150, '448217', 49.2, 133.0, 0.18),
        ],
        'shots': [('blip', '448217', 35.0, 38.0), ('start', '448217', 14.6, 17.8)],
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
    def path(s):
        for f in sorted(os.listdir(raw)):
            if f == s + '.mp3' or f.startswith(s + '_') or f.startswith(s + '.'): return os.path.join(raw, f)
        raise FileNotFoundError(s)
    get = lambda s: src.setdefault(s, load(path(s)))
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
